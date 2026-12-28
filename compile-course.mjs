// Runs everything in course.mjs through real Python and returns what the page needs. Any claim that isn't true stops the build.
import * as kit from "./vendor/anatomy/kit/iso-kit.mjs";
import { look } from "./look.mjs";
import { python } from "./python.mjs";
import { readFileSync } from "node:fs";
import { COURSE } from "./course.mjs";
import { BUILD_HINTS } from "./build-hints.mjs";

// One hint for every line of the puzzle, and none that gives the code away.
function hintsFor(L, bad) {
  const h = BUILD_HINTS[L.id] || [], flat = (t) => t.replace(/\s+/g, "");
  if (h.length !== L.build.lines.length) bad(`build has ${L.build.lines.length} lines but ${h.length} hints`);
  h.forEach((t, i) => { if (L.build.lines.some((l) => flat(t).includes(flat(l)))) bad(`build hint ${i + 1} gives the code away`); });
  return h;
}

const PY = (here) => `
import sys, json, re
sys.path.insert(0, ${JSON.stringify(here)})
import tracer
def run(code, learn=False):
    t = json.loads(tracer.run_trace(code, learn))
    out = ""
    for s in t["steps"]:
        out = s.get("o", out)
    return {"out": re.sub(r"0x[0-9a-f]{6,}", "0x10f3a2c50", out).rstrip("\\n"), "err": re.sub(r" \\(/[^)]*\\)", "", t["error"]) if t["error"] else None, "trace": t if learn else None}
print(json.dumps([run(j["code"], j.get("learn", False)) for j in json.load(sys.stdin)]))
`;
export function compileCourse(here) {
  const jobs = [], problems = [];
  const job = (code, learn) => jobs.push({ code, learn }) - 1;
  // split each apart line into its parts, with their places
  const plan = COURSE.map((L) => ({
    guess: L.feel.guess ? job(L.feel.guess) : null,
    changed: L.feel.taps ? job(L.feel.taps.replace(new RegExp(`(?<![\\w])${L.feel.from}(?![\\w])`, "g"), L.feel.to)) : null,
    better: L.feel.better ? [job(L.feel.taps), job(L.feel.better)] : null,
    run: job(L.run.code, true),
    apart: L.apart.map((A) => {
      const lines = A.program.split("\n"), text = lines[A.line - 1];
      let at = 0;
      const places = A.parts.map((x) => {
        while (at < text.length && text[at] === " " && !x.t.startsWith(" ")) at++;
        if (text.slice(at, at + x.t.length) !== x.t) problems.push(`${L.id}: part "${x.t}" isn't at column ${at} of "${text}"`);
        const start = at;
        at += x.t.length;
        return start;
      });
      if (text.slice(at).trim()) problems.push(`${L.id}: "${text}" has leftover "${text.slice(at)}"`);
      const ok = job(A.program);
      return { ok, parts: A.parts.map((x, k) => {
        if (x.to === undefined) return null;
        let rest = text.slice(places[k] + x.t.length);
        const left = text.slice(0, places[k]);
        if (x.to === "" && rest.startsWith(" ") && !left.trim()) rest = rest.trimStart(); // pulling out the first word takes its space along
        const line = left + x.to + rest;
        return { line, job: job([...lines.slice(0, A.line - 1), line, ...lines.slice(A.line)].join("\n")) };
      }) };
    }),
    build: [L.build.lines, ...(L.build.alts || []).map((o) => o.map((i) => L.build.lines[i]))].map((ls) => job(ls.join("\n"))),
  }));
  const R = JSON.parse(python(["-I", "-c", PY(here)], JSON.stringify(jobs)));
  const forever = (r) => /^Stopped after/.test(r.err || "");
  const lib = new Function(...Object.keys(kit), "look", `${readFileSync(new URL("machines.js", import.meta.url), "utf8")}\n${readFileSync(new URL("course-quiz.js", import.meta.url), "utf8")}\nreturn { questionsFor };`)(...Object.values(kit), look);
  const review = [];
  const course = COURSE.map((L, n) => {
    const P = plan[n], bad = (m) => problems.push(`${L.id}: ${m}`);
    if (P.guess !== null) {
      const r = R[P.guess], want = L.feel.options[L.feel.answer];
      if (L.feel.forever) { if (!forever(r)) bad("guess should never stop"); }
      else if (want !== r.out && want !== (r.err || "").replace(/ on line \d+/, "")) bad(`guess says ${JSON.stringify(want)}, Python says ${JSON.stringify(r.out || r.err)}`);
    }
    if (P.better && R[P.better[0]].out !== R[P.better[1]].out) bad("the clumsy and the better version print different things");
    const feel = { ...L.feel };
    if (P.guess !== null) Object.assign(feel, feel.forever ? { forever: true } : R[P.guess].err ? { err: R[P.guess].err } : { out: R[P.guess].out });
    if (P.better) Object.assign(feel, { out: R[P.better[0]].out, outNew: R[P.changed].out });
    const trace = R[P.run].trace;
    if (trace.error) bad("run: " + trace.error);
    const qs = lib.questionsFor(trace.steps, L.run.ask);
    for (const a of L.run.ask) if (![...qs.keys()].some((i) => trace.steps[i].l === a[0])) bad(`no question at line ${a[0]}`);
    for (const [i, q] of qs) review.push(`${L.id} L${trace.steps[i].l}  ${L.run.code.split("\n")[trace.steps[i].l - 1].trim()}  →  ${q.mode === "next" ? "line " + q.line : q.options.map((o, k) => (k === q.answer ? `[${o.replace(/\n/g, "⏎")}]` : o)).join("  |  ")}`);
    const apart = L.apart.map((A, k) => {
      if (R[P.apart[k].ok].err) bad("apart program fails: " + R[P.apart[k].ok].err);
      return { ...A, out: R[P.apart[k].ok].out, parts: A.parts.map((x, j) => {
        const b = P.apart[k].parts[j];
        if (!b) return x;
        const r = R[b.job];
        if (!r.err && r.out === R[P.apart[k].ok].out) bad(`breaking "${x.t}" changes nothing`);
        const res = { ...x, line: b.line, ...(forever(r) ? { forever: true } : r.err ? { err: r.err } : {}), out: r.err ? "" : r.out };
        review.push(`${L.id} break ${JSON.stringify(x.t)} → ${JSON.stringify(b.line)}: ${r.err || "prints " + JSON.stringify(r.out)}   // ${x.broke}`);
        return res;
      }) };
    });
    const outs = P.build.map((j) => R[j]);
    outs.forEach((r) => { if (r.err || r.out !== outs[0].out) bad("build order gives " + (r.err || r.out)); });
    return { ...L, feel, run: { ...L.run, trace }, apart, build: { ...L.build, out: outs[0].out, hints: hintsFor(L, bad) } };
  });
  return { course, problems, review };
}
