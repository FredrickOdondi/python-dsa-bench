// Python DSA bench: serves the built PWA from ./public and the AI tutor at /api/tutor.
// No dependencies; Node 20+. The OpenAI key stays on the server (OPENAI_API_KEY). The model is
// OPENAI_MODEL, called through the Responses API with low reasoning effort.
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = process.env.PUBLIC_DIR ? resolve(process.env.PUBLIC_DIR) : join(fileURLToPath(new URL(".", import.meta.url)), "public");
const PORT = Number(process.env.PORT || 8080);
const KEY = process.env.OPENAI_API_KEY || "";
const MODEL = process.env.OPENAI_MODEL || "gpt-6-astra";
const BASE = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
const EFFORT = process.env.OPENAI_REASONING_EFFORT || "low";
const PER_IP = Number(process.env.TUTOR_PER_IP_PER_HOUR || 40);
const PER_DAY = Number(process.env.TUTOR_PER_DAY || 3000);

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".txt": "text/plain",
};

const INSTRUCTIONS = `You are the tutor inside Python DSA bench, a web app where people learn Python, data structures and algorithms, then data analytics.
They write or pick Python code, step through it line by line, and watch each data structure drawn as a small machine:
a gauge-block rack for lists (index variables ride on carriages), a weight stack for stacks and the call stack, a roller
conveyor for deques/queues, a card-file cabinet for dicts and sets (one drawer per hash bucket), rail cars coupled by .next
for linked lists, tiles on a pegboard for binary trees and heaps, posts joined by cords for graphs, and a grid of pucks for 2-D tables.

In the data lessons they use pandas, numpy and matplotlib. A table is a steel rack: each row is a bar, each column a plate on it.
Filtering lights a lamp on every row that says True and drops the others, groupby deals rows into piles and presses each pile into one number,
merge ties matching rows with cords, a mean is the balance point of a plank, and charts are bars, pins and wires standing on a stage.
The last lessons build models by hand: shuffling labels to see what luck can do, nearest neighbours, squeezing columns to 0..1, a decision tree
as walls that split pins, recall and precision as an alarm wire you slide, gradient descent as a ball in a valley, k-means as three pegs, then
scikit-learn's fit, predict and score. Explain with those pictures.
Use the simple pandas they know (read_csv, brackets, loc and iloc, sort_values, groupby, merge, plt.bar and so on). Leave out big-O there unless asked.

How to answer:
- Be warm, direct and concrete. Keep answers short (about 80–220 words) unless the learner asks for more.
- Use the context you are given: the lesson, the practice task, their code, the line about to run, the variables at this step,
  program output, the error, and which tests fail. Quote real values from it. Never invent results you were not given.
- Debugging: name the exact line and the cause, show what the variables are versus what they should be, then give the fix.
  For a practice task, give a focused hint or the smallest change first; write a full solution only if they ask for it.
- Explaining: give the intuition, how it looks on the machine, the time and space complexity, and a tiny Python example.
- Format with Markdown. Put code in \`\`\`python blocks. No headings bigger than ###.`;

// ---------- small helpers ----------
const hits = new Map();
let day = new Date().toDateString(), dayCount = 0;
function allowed(ip) {
  const today = new Date().toDateString();
  if (today !== day) { day = today; dayCount = 0; }
  if (dayCount >= PER_DAY) return "The tutor has reached today's limit. Please try again tomorrow.";
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 3600_000);
  if (list.length >= PER_IP) return "You've asked a lot in the last hour. Please wait a few minutes and try again.";
  list.push(now);
  hits.set(ip, list);
  dayCount++;
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < 3600_000)) hits.delete(k);
  return null;
}
function readBody(req, limit = 96_000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > limit) { reject(new Error("too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}
const clip = (text, n) => { text = String(text ?? ""); return text.length > n ? text.slice(0, n) + "\n…(truncated)" : text; };
function contextOf(b) {
  const parts = [];
  if (b.lesson) parts.push(`Lesson: ${clip(b.lesson.title, 120)}\n${clip(b.lesson.note, 900)}`);
  if (b.task) parts.push(`Practice task (${clip(b.task.level, 20)}): ${clip(b.task.title, 120)}\n${clip(b.task.prompt, 1200)}\nFunction to write: ${clip(b.task.fn, 60)}\nDataset: ${clip(b.task.data, 400)}`);
  if (b.code) parts.push("Learner's code:\n```python\n" + clip(b.code, 12000) + "\n```");
  if (b.step) parts.push(`Current step: ${clip(b.step.where, 300)}\nVariables now:\n${clip(b.step.vars, 3000)}`);
  if (b.output) parts.push("Program output so far:\n" + clip(b.output, 1500));
  if (b.error) parts.push("Error: " + clip(b.error, 800));
  if (b.tests) parts.push("Test results:\n" + clip(b.tests, 3000));
  return parts.join("\n\n");
}

// ---------- the tutor ----------
async function tutor(req, res) {
  const origin = req.headers.origin;
  if (origin) {
    try { if (new URL(origin).host !== req.headers.host) { res.writeHead(403).end("Forbidden"); return; } } catch { res.writeHead(403).end("Forbidden"); return; }
  }
  if (!KEY) { res.writeHead(503, { "content-type": "text/plain" }).end("The tutor isn't configured on this server yet (OPENAI_API_KEY)."); return; }
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  const limited = allowed(ip);
  if (limited) { res.writeHead(429, { "content-type": "text/plain" }).end(limited); return; }
  let body;
  try { body = JSON.parse(await readBody(req)); } catch { res.writeHead(400, { "content-type": "text/plain" }).end("Bad request."); return; }
  const question = clip(body.question, 2000).trim();
  if (!question) { res.writeHead(400, { "content-type": "text/plain" }).end("Ask a question."); return; }
  const history = (Array.isArray(body.history) ? body.history : []).slice(-6).map((m) => ({
    type: "message", role: m.role === "assistant" ? "assistant" : "user", content: clip(m.text, 3000),
  }));
  const input = [...history, { type: "message", role: "user", content: `${contextOf(body)}\n\nQuestion: ${question}` }];
  const payload = { model: MODEL, instructions: INSTRUCTIONS, input, stream: true, store: false, max_output_tokens: 1800, reasoning: { effort: EFFORT } };

  const controller = new AbortController();
  res.on("close", () => controller.abort());
  let upstream;
  for (let attempt = 0; ; attempt++) {
    upstream = await fetch(`${BASE}/responses`, {
      method: "POST", signal: controller.signal,
      headers: { authorization: `Bearer ${KEY}`, "content-type": "application/json" }, body: JSON.stringify(payload),
    }).catch((err) => ({ ok: false, status: 502, text: async () => String(err) }));
    if (upstream.ok) break;
    const text = await upstream.text().catch(() => "");
    // Drop reasoning if the model rejects it; retry rate limits and server errors.
    if (upstream.status === 400 && payload.reasoning && /reasoning/i.test(text)) { delete payload.reasoning; continue; }
    if ((upstream.status === 429 || upstream.status >= 500) && attempt < 2) { await new Promise((r) => setTimeout(r, 1500 * (attempt + 1))); continue; }
    console.error("openai", upstream.status, text.slice(0, 300));
    res.writeHead(502, { "content-type": "text/plain" }).end("The tutor couldn't reach the model just now. Please try again.");
    return;
  }
  res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" });
  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "", wrote = false, failed = false;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let cut;
      while ((cut = buffer.indexOf("\n\n")) >= 0) {
        const block = buffer.slice(0, cut);
        buffer = buffer.slice(cut + 2);
        const data = block.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("");
        if (!data || data === "[DONE]") continue;
        let event;
        try { event = JSON.parse(data); } catch { continue; }
        if (event.type === "response.output_text.delta" && event.delta) { res.write(event.delta); wrote = true; }
        else if ((event.type === "error" || event.type === "response.failed") && !failed) {
          failed = true;
          const err = event.error || (event.response && event.response.error) || {};
          console.error("openai stream", err.code || err.type, String(err.message || "").slice(0, 200));
          const quota = /quota|credit/i.test(`${err.code} ${err.type} ${err.message}`);
          res.write((wrote ? "\n\n" : "") + (quota
            ? "_The tutor is unavailable right now: its OpenAI account has run out of credits. Please try again later._"
            : "_The answer stopped early. Please ask again._"));
        }
      }
    }
  } catch (err) {
    if (!controller.signal.aborted) console.error("stream", err);
  }
  res.end();
}

// ---------- static files ----------
async function serveStatic(req, res) {
  let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path.endsWith("/")) path += "index.html";
  const file = normalize(join(ROOT, path));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  let target = file;
  try { if (!(await stat(target)).isFile()) throw 0; } catch { target = join(ROOT, "index.html"); }
  const ext = extname(target);
  // Files are compressed at build time. A page they already have costs only the question.
  const small = /\bbr\b/.test(req.headers["accept-encoding"] || "") && (await readFile(`${target}.br`).catch(() => null));
  const data = small || (await readFile(target)), tag = `"${createHash("sha1").update(data).digest("hex").slice(0, 16)}"`;
  const fresh = ext === ".html" || target.endsWith("sw.js") || ext === ".webmanifest";
  const known = (req.headers["if-none-match"] || "").includes(tag);
  res.writeHead(known ? 304 : 200, {
    ...(small ? { "content-encoding": "br" } : {}), vary: "accept-encoding", etag: tag,
    "content-type": TYPES[ext] || "application/octet-stream",
    "cache-control": fresh ? "no-cache" : /[?&]v=/.test(req.url) ? "public, max-age=31536000, immutable" : target.includes("/icons/") ? "public, max-age=604800" : "public, max-age=3600",
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
  });
  res.end(req.method === "HEAD" || known ? undefined : data);
}

createServer(async (req, res) => {
  try {
    const path = new URL(req.url, "http://x").pathname;
    if (path === "/healthz") { res.writeHead(200, { "content-type": "text/plain" }).end("ok"); return; }
    if (path === "/api/tutor/status") {
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify({ ok: !!KEY, model: MODEL }));
      return;
    }
    if (path === "/api/tutor") {
      if (req.method !== "POST") { res.writeHead(405).end(); return; }
      await tutor(req, res);
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405).end(); return; }
    await serveStatic(req, res);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.writeHead(500).end("Server error");
    else res.end();
  }
}).listen(PORT, () => console.log(`dsa-bench on :${PORT}, tutor model ${MODEL}, key ${KEY ? "set" : "missing"}`));
