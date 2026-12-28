// Runs every variant of every warm-up card through real Python. Returns the cards, their traces and anything untrue.
import { pythonJobs } from "./python.mjs";
import { CARDS } from "./warm-cards.mjs";

const PY = (here) => `
import sys, json, re
sys.path.insert(0, ${JSON.stringify(here)})
import tracer
def run(j):
    t = json.loads(tracer.run_trace(j["code"], True))
    out = ""
    for s in t["steps"]:
        out = s.get("o", out)
    return {"out": re.sub(r"0x[0-9a-f]{6,}", "0x10f3a2c50", out).rstrip("\\n"), "err": re.sub(r" \\(/[^)]*\\)", "", t["error"]) if t["error"] else None, "steps": len(t["steps"]), "trace": t if j["keep"] else None}
print(json.dumps([run(j) for j in json.load(sys.stdin)]))
`;
export async function compileWarm(here, lessons) {
  const jobs = [], problems = [], review = [], traces = {};
  const job = (code, keep = false) => jobs.push({ code, keep }) - 1;
  const swap = (code, line, text) => code.split("\n").map((l, k) => (k + 1 === line ? text : l)).join("\n");
  const plan = CARDS.map((c) => c.variants.map((v) => c.kind === "print" ? { main: job(v.code, true) }
    : c.kind === "bug" ? { main: job(v.code, true), fixed: job(v.moved || swap(v.code, v.line, v.fix)) }
    : { main: job(v.code.replace("____", v.right), true), wrong: v.wrong.map((w) => job(v.code.replace("____", w))) }));
  const R = await pythonJobs(["-I", "-c", PY(here)], jobs);
  const forever = (r) => /^Stopped after/.test(r.err || "");
  const said = (r) => (forever(r) ? "It never stops" : r.err ? (r.out ? r.out.replace(/\n/g, ", ") + ", then an error" : "An error") : r.out || "Nothing");
  const cards = CARDS.map((c, n) => {
    if (!lessons.includes(c.lesson)) problems.push(`${c.id}: no lesson ${c.lesson}`);
    if (!c.why) problems.push(`${c.id}: no why`);
    const variants = c.variants.map((v, k) => {
      const at = plan[n][k], r = R[at.main], key = `${c.id}/${k}`, bad = (m) => problems.push(`${key}: ${m}`);
      if (r.steps > 60 && !forever(r)) bad(`${r.steps} steps is too long to replay`);
      if (forever(r)) r.trace.steps = r.trace.steps.slice(0, 14);
      traces[key] = r.trace;
      const err = r.err || undefined;
      if (c.kind === "print") {
        const right = said(r);
        if (new Set([right, ...v.wrong]).size !== v.wrong.length + 1) bad(`right answer ${JSON.stringify(right)} clashes with ${JSON.stringify(v.wrong)}`);
        if (v.wrong.length < 2) bad("too few wrong answers");
        review.push(`${key} [${right.replace(/\n/g, "⏎")}]  ${v.wrong.map((w) => w.replace(/\n/g, "⏎")).join(" | ")}`);
        return { code: v.code, right, wrong: v.wrong, err };
      }
      if (c.kind === "bug") {
        const f = R[at.fixed], want = f.out;
        if (f.err) bad("the fix fails: " + f.err);
        if (v.want && v.want !== want) bad(`wants ${v.want}, fixed program prints ${want}`);
        if (!r.err && r.out === want) bad("nothing is wrong with it");
        review.push(`${key} L${v.line} says ${said(r).replace(/\n/g, "⏎")}, should be ${want.replace(/\n/g, "⏎")}`);
        return { code: v.code, line: v.line, fix: v.fix, moved: v.moved, want, got: said(r), err };
      }
      if (r.err) bad("the right piece fails: " + r.err);
      const outs = at.wrong.map((j) => R[j]);
      outs.forEach((o, i) => { if (!o.err && o.out === r.out) bad(`"${v.wrong[i]}" works too`); });
      if (new Set([v.right, ...v.wrong]).size !== v.wrong.length + 1) bad("repeated piece");
      review.push(`${key} [${v.right}] → ${r.out.replace(/\n/g, "⏎")}   ${v.wrong.map((w, i) => `${w} → ${said(outs[i]).replace(/\n/g, "⏎")}`).join(" | ")}`);
      return { code: v.code, right: v.right, wrong: v.wrong, want: r.out, does: outs.map((o) => (forever(o) ? "It never stops." : o.err || (o.out ? o.out : "Nothing at all."))) };
    });
    return { id: c.id, lesson: c.lesson, kind: c.kind, why: c.why, variants };
  });
  for (const id of lessons) { const n = cards.filter((c) => c.lesson === id).length; if (n < 5) problems.push(`${id}: only ${n} cards`); }
  return { cards, traces, problems, review };
}
