// The AI tutor panel and PWA install. Inlined after app.js in the same block, so it sees state, $, esc and getCode.
const HOSTED = "https://dsa.72-60-215-34.sslip.io";
const tutor = { available: false, busy: false, history: [] };

// A small, safe Markdown renderer: everything is escaped first.
function md(text) {
  const blocks = [];
  let html = esc(text).replace(/```(\w*)\n?([\s\S]*?)(```|$)/g, (_, lang, code) => {
    blocks.push(`<pre><code>${code.replace(/\n$/, "")}</code></pre>`);
    return `\u0000${blocks.length - 1}\u0000`;
  });
  html = html
    .replace(/`([^`\n]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>")
    .replace(/(^|\s)_([^_\n]+)_(?=\s|$|[.,!?])/g, "$1<i>$2</i>")
    .replace(/^#{1,4} (.*)$/gm, "<b>$1</b>");
  const out = [];
  for (const para of html.split(/\n{2,}/)) {
    const lines = para.split("\n");
    if (lines.every((l) => /^\s*([-*]|\d+\.) /.test(l))) {
      const ordered = /^\s*\d+\./.test(lines[0]);
      out.push(`<${ordered ? "ol" : "ul"}>${lines.map((l) => `<li>${l.replace(/^\s*([-*]|\d+\.) /, "")}</li>`).join("")}</${ordered ? "ol" : "ul"}>`);
    } else out.push(/^\u0000\d+\u0000$/.test(para.trim()) ? para.trim() : `<p>${lines.join("<br>")}</p>`);
  }
  return out.join("").replace(/\u0000(\d+)\u0000/g, (_, k) => blocks[k]);
}

// What the tutor gets to see: the lesson or task, the code, this step, output, error and test results.
function tutorContext() {
  if (DT.open) { const c = DT.context && DT.code && $("d-text") ? DT.context() : { lesson: { title: dataTitle(DT.at), note: "Learning data analytics with pandas and matplotlib" } }, r = DT.last; if ($("d-text")) c.code = (DT.cm?.prior || "") + DT.code(); if (r) { c.output = (r.out || "").slice(-1500); if (r.error) c.error = r.error; c.tests = r.check; if (r.code !== DT.code()) c.note = "The code was edited after the last run."; } return c; }
  if (PJ.open) return projectContext();
  const steps = state.trace ? state.trace.steps : [];
  const step = steps[state.index];
  const ctx = { lesson: { title: state.lesson.title, note: state.lesson.note }, code: getCode() };
  if (state.task) ctx.task = { title: state.task.title, level: state.task.level, prompt: state.task.prompt, fn: state.task.fn || state.task.ask, data: state.task.data };
  if (step) {
    const top = step.f[step.f.length - 1];
    const where = step.e === "return" ? `${top ? top.n : "code"} is returning ${top && "r" in top ? pyRepr(top.r, step) : ""} (line ${step.l})` : `about to run line ${step.l}`;
    const vars = step.f.map((f) => `${f.n === "main" ? "global" : f.n + "()"}: ` + Object.entries(f.v).map(([n, v]) => `${n} = ${pyRepr(v, step).slice(0, 200)}`).join("; ")).join("\n");
    ctx.step = { where: `step ${state.index + 1} of ${steps.length}, ${where}`, vars };
    for (let k = state.index; k >= 0; k--) if ("o" in steps[k]) { ctx.output = steps[k].o.slice(-1500); break; }
    if (step.x) ctx.error = step.x;
  }
  if (state.trace && state.trace.error && !ctx.error) ctx.error = state.trace.error;
  if (getCode() !== state.tracedCode) ctx.note = "The code was edited after the last run, so the step and variables may be out of date.";
  if (state.lastCheck && state.lastCheck.id === (state.task && state.task.id)) {
    ctx.tests = state.lastCheck.error || state.lastCheck.rows.map((r) => `${r.ok ? "PASS" : "FAIL"} ${state.task.fn ? `${state.task.fn}(${r.src})` : r.src} expected ${r.want}${r.ok ? "" : `, got ${r.got}`}`).join("\n");
  }
  return ctx;
}

function quickQuestion(kind) {
  if (DT.open) return kind === "concept" ? "Explain the idea I need for this data task, without giving me the full answer." : "My code isn't right yet. What's wrong, and what should I look at?";
  if (PJ.open) return kind === "concept" ? "Explain the idea I need for this version, without writing the program for me." : "My program doesn't do what this version asks yet. What's wrong, and what should I look at?";
  const steps = state.trace ? state.trace.steps : [];
  const step = steps[state.index];
  if (kind === "concept") return state.task
    ? `Explain the idea I need for "${state.task.title}" without giving me the full solution.`
    : `Explain ${state.lesson.title}: the idea, how it shows on the machine, and its time and space complexity.`;
  if (kind === "step") return step ? `Explain what happens at this step (line ${step.l}) and why the variables have these values.` : "Explain what this code does, line by line.";
  return state.task ? "My solution isn't passing. What's wrong, and what should I change?" : "My code isn't doing what I expect. What's wrong and how do I fix it?";
}

function renderLog(streaming) {
  $("tutor-log").innerHTML = tutor.history.map((m, k) =>
    `<div class="msg ${m.role}">${m.role === "user" ? esc(m.text) : md(m.text) + (streaming && k === tutor.history.length - 1 ? '<span class="caret"></span>' : "")}</div>`).join("");
  $("tutor-log").scrollTop = $("tutor-log").scrollHeight;
}

async function ask(question) {
  question = question.trim();
  if (!question || tutor.busy) return;
  if (!tutor.available) { $("tutor-off").hidden = false; return; }
  tutor.busy = true;
  $("tutor-send").disabled = true;
  const history = tutor.history.slice(-6).map((m) => ({ role: m.role, text: m.text }));
  tutor.history.push({ role: "user", text: question }, { role: "assistant", text: "" });
  const answer = tutor.history[tutor.history.length - 1];
  renderLog(true);
  try {
    const res = await fetch("/api/tutor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question, history, ...tutorContext() }) });
    if (!res.ok || !res.body) { answer.text = (await res.text().catch(() => "")) || "The tutor couldn't answer just now."; return; }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let last = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      answer.text += decoder.decode(value, { stream: true });
      if (performance.now() - last > 60) { renderLog(true); last = performance.now(); }
    }
    if (!answer.text.trim()) answer.text = "The tutor didn't return an answer. Please try again.";
  } catch {
    answer.text = "Couldn't reach the tutor. Check your connection and try again.";
  } finally {
    tutor.busy = false;
    $("tutor-send").disabled = false;
    renderLog(false);
  }
}

$("tutor-form").addEventListener("submit", (e) => { e.preventDefault(); const q = $("tutor-q").value; $("tutor-q").value = ""; ask(q); });
$("tutor-q").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("tutor-form").requestSubmit(); } });
document.querySelectorAll("#tutor [data-ask]").forEach((b) => b.addEventListener("click", () => ask(quickQuestion(b.dataset.ask))));
$("tutor-clear").addEventListener("click", () => { tutor.history = []; renderLog(false); });
$("ask-tutor").addEventListener("click", () => {
  if (DT.open && !$("d-text")) { if (!dataOf(DT.at)) { location.hash = DATA[0].id; setTimeout(() => $("ask-tutor").click(), 400); return; } openData("write"); }
  if (state.inCourse && !PJ.open && !DT.open) { location.hash = state.lesson.id + "-practice"; setTimeout(() => $("ask-tutor").click(), 150); return; } $("tutor").scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "start" }); $("tutor-q").focus({ preventScroll: true }); });

fetch("/api/tutor/status", { cache: "no-store" })
  .then((r) => (r.ok ? r.json() : null))
  .then((s) => {
    tutor.available = !!(s && s.ok);
    $("tutor-model").textContent = s && s.model ? s.model : "";
    if (!tutor.available) {
      $("tutor-off").hidden = false;
      $("tutor-off").innerHTML = s ? "The tutor isn't switched on for this server yet." : `The tutor runs on the hosted app: <a href="${HOSTED}" target="_blank" rel="noopener">${HOSTED.replace("https://", "")}</a>`;
    }
  })
  .catch(() => {
    $("tutor-off").hidden = false;
    $("tutor-off").innerHTML = `The tutor runs on the hosted app: <a href="${HOSTED}" target="_blank" rel="noopener">${HOSTED.replace("https://", "")}</a>`;
  });

// ---------- PWA: offline service worker and install button ----------
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  // Saving everything for offline use waits until the page itself is up.
  setTimeout(() => { try { navigator.serviceWorker.register("sw.js").catch(() => {}); } catch {} }, PACKS ? 6000 : 0);
}
let installEvent = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvent = e; $("install").hidden = false; });
addEventListener("appinstalled", () => { $("install").hidden = true; installEvent = null; });
$("install").addEventListener("click", async () => { if (!installEvent) return; installEvent.prompt(); await installEvent.userChoice.catch(() => {}); installEvent = null; $("install").hidden = true; });
