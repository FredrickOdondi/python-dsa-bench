// Runs everything in data-lessons.mjs and data-projects.mjs through real pandas and returns what the page needs.
// Any claim that isn't true stops the build.
import { pythonJobs } from "./python.mjs";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { DATA, TWINS } from "./data-lessons.mjs";
import { REPORTS, joinCells } from "./data-projects.mjs";

const PY = (here) => `
import sys, json, os
sys.path.insert(0, ${JSON.stringify(here)})
os.chdir(${JSON.stringify(join(here, "data"))})
import datatrace as d
out = []
for j in json.load(sys.stdin):
    if j["do"] == "run": out.append(json.loads(d.run_data(j["code"], j.get("check"))))
    else: out.append(d.answer_of(j["code"], j.get("var", "answer"), j.get("needs")))
print(json.dumps(out))
`;
export const combos = (knobs) => Object.entries(knobs).reduce((all, [k, vs]) => all.flatMap((c) => vs.map((_, i) => ({ ...c, [k]: i }))), [{}]);
export const fillIn = (code, knobs, pick) => code.replace(/\{\{(\w+)\}\}/g, (_, k) => knobs[k][pick[k]]);
const pickKey = (knobs, pick) => Object.keys(knobs).map((k) => pick[k]).join(".");
const show = (t) => String(t).replace(/`/g, "");

// Labelling the axes makes three nearly equal pictures. Where a play step has many versions, keep only the finished one.
function lastChart(s) {
  let n = s.steps.length; while (n > 1 && s.steps[n - 1].op === "chart" && s.steps[n - 2].op === "chart") n--;
  const steps = [...s.steps.slice(0, n - 1), { ...s.steps[n - 1], view: s.steps.at(-1).view, out: s.steps.at(-1).out }], used = [...new Set(steps.map((x) => x.view).filter((v) => v !== null && v !== undefined))];
  return { ...s, steps: steps.map((x) => ({ ...x, view: x.view === null || x.view === undefined ? x.view : used.indexOf(x.view) })), views: used.map((v) => s.views[v]) };
}
export async function compileData(here) {
  const problems = [], jobs = [], review = [];
  const run = (code, check) => jobs.push({ do: "run", code, check }) - 1, answer = (code, o) => jobs.push({ do: "answer", code, ...o }) - 1;
  const task = (t) => ({ want: answer(t.solution, { needs: t.needs }), start: run(t.starter) });
  const plan = DATA.map((L) => ({ ask: run(L.ask.code), watch: run(L.watch.code), play: L.play.knobs ? combos(L.play.knobs).map((p) => ({ p, j: run(fillIn(L.play.code, L.play.knobs, p)) })) : null, write: L.write.map(task), lab: L.play.lab ? run(L.play.lab) : null }));
  const twins = TWINS.map((t) => run(`import pandas as pd\nsales = pd.read_csv("sales.csv")\n${t.id === "join" ? 'costs = pd.read_csv("costs.csv")\n' : ""}out = ${t.line}`));
  const twinTest = run(`import pandas as pd
sales = pd.read_csv("sales.csv")
costs_t = pd.read_csv("costs.csv")
rows = sales.to_dict("records")
items = list(sales["item"])
costs = costs_t.to_dict("records")
${TWINS.map((t) => t.by).join("\n")}
ok = [seen == sales["item"].value_counts().to_dict(), sorted(r["qty"] for r in big) == sorted(sales[sales["qty"] > 12]["qty"]), [r["qty"] for r in rows] == list(sales.sort_values("qty")["qty"]), totals == sales.groupby("item")["qty"].sum().to_dict(), sum(1 for r in rows if "cost" in r) == len(sales.merge(costs_t, on="item"))]
print(all(ok))`);
  // reports: each step's cell runs after the model answers of the steps before it
  const reports = REPORTS.map((R) => { const done = []; return R.steps.map((s) => { const code = joinCells([...done, s.solution]), st = joinCells([...done, s.starter || "# nothing yet"]); done.push(s.solution); return { want: answer(code, { var: s.var, needs: s.needs }), run: run(code), start: run(st) }; }); });
  const labs = REPORTS.map((R) => (R.lab ? run(R.lab) : null));
  const res = await pythonJobs(["-I", "-c", PY(here)], jobs);
  // second pass: starters must not pass, model answers must
  const again = [], recheck = (id, code, want, ok) => again.push({ id, ok, do: "run", code, check: JSON.stringify(want) });
  const wantOf = (r, t) => (r.chart !== undefined ? { chart: r.chart, needs: t.needs || [], ...(t.ylim ? { ylim: t.ylim } : {}) } : { value: r.value, var: r.var, ...(t.loose === false ? {} : t.ordered ? {} : { loose: true }) });
  const slim = (r) => ({ steps: r.steps.map(({ l, ...s }) => ({ ...s, l })), views: r.views, out: r.out, ...(r.error ? { error: r.error } : {}) });

  const lessons = DATA.map((L, n) => {
    const P = plan[n], bad = (m) => problems.push(`${L.id}: ${m}`);
    const ask = res[P.ask], want = L.ask.options[L.ask.answer];
    if (ask.error) bad(`ask: ${ask.error}`);
    else if (!L.ask.fixed && ask.out.trim() !== want && ask.out.trim() !== L.ask.near && !want.includes(ask.out.trim())) bad(`ask says ${want}, Python says ${ask.out.trim()}`);
    const watch = res[P.watch]; if (watch.error) bad(`watch: ${watch.error}`);
    const qs = {};
    for (const q of L.watch.ask) {
      const hits = watch.steps.map((s, i) => [s, i]).filter(([s]) => s.span[0] === q.l && s.op === q.op), [s, i] = (q.when === "last" ? hits.at(-1) : hits[0]) || [];
      if (!s) { bad(`no step ${q.op} on line ${q.l}: ${watch.steps.filter((x) => x.span[0] === q.l).map((x) => x.op)}`); continue; }
      const v = watch.views[s.view], [how, a, b] = [q.get.split(":")[0], ...q.get.split(":").slice(1)];
      const got = String({ rows: () => v.n, n: () => v.n, cols: () => v.cols.length, ans: () => s.ans, lamps: () => v.rows.filter((r) => r.on).length, groups: () => new Set(v.rows.map((r) => r.g)).size, bars: () => v.marks.find((m) => m.b).b.length, pins: () => v.marks.find((m) => m.p).p.length, top: () => v.rows[0].c[v.cols.indexOf(a)], topcell: () => v.rows[0].c[+a], cell: () => v.rows[+a].c[v.cols.indexOf(b)], cellof: () => v.rows.find((r) => r.c.includes(a)).c[+b], text: () => q.get.slice(5) }[how]());
      if (q.no.includes(got)) bad(`${q.q}: ${got} is listed as wrong`);
      const options = [got, ...q.no], nums = options.every((o) => Number.isFinite(+o.replace(/,/g, "")));
      if (nums) options.sort((x, y) => +x.replace(/,/g, "") - +y.replace(/,/g, "")); else options.sort((x, y) => ((x.length * 7 + L.id.length) % 5) - ((y.length * 7 + L.id.length) % 5) || (x < y ? -1 : 1));
      qs[i] = { q: q.q, options, answer: options.indexOf(got) };
      review.push(`${L.id} L${q.l} ${q.op}: ${show(q.q)} → ${options.map((o) => (o === got ? `[${o}]` : o)).join(" | ")}`);
    }
    let play = L.play;
    if (P.play) {
      const all = P.play.map(({ p, j }) => ({ ...res[j], p, src: fillIn(L.play.code, L.play.knobs, p) })), tells = Object.entries(L.play.tell || {}), used = new Set();
      const goals = L.play.goals.map((g) => {
        const win = all.filter((r) => { try { return g.win(r, all); } catch { return false; } }).map((r) => pickKey(L.play.knobs, r.p));
        if (!win.length) bad(`nobody can reach “${g.say}”`); if (win.length > all.length / 2 && all.length > 2) bad(`“${g.say}” is won by ${win.length} of ${all.length}`);
        review.push(`${L.id} goal ${show(g.say)} → ${win.map((w) => w.split(".").map((k, i) => Object.values(L.play.knobs)[i][k]).join(" ")).join("  /  ")}`);
        return { say: g.say, win };
      });
      const runs = {};
      for (const r of all) {
        const vals = Object.keys(L.play.knobs).map((k) => L.play.knobs[k][r.p[k]]), joined = vals.join("|");
        const t = tells.find(([k]) => k === joined) || tells.filter(([k]) => k !== "" && (vals.length === 1 ? false : k.endsWith("|") ? joined.startsWith(k) || (k === "|" + vals.at(-1)) : k.startsWith("|") ? joined.endsWith(k) : joined.startsWith(k) && k.includes("|"))).sort((a, b) => b[0].length - a[0].length)[0];
        if (t) used.add(t[0]);
        const s = L.play.lean ? lastChart(slim(r)) : slim(r), first = s.steps.findIndex((x) => /\{\{/.test(L.play.code.split("\n").slice(x.span[0] - 1, x.span[2]).join("\n")));
        runs[pickKey(L.play.knobs, r.p)] = { ...s, from: Math.max(0, first), ...(t && t[1] ? { tell: t[1] } : {}) };
      }
      for (const [k, v] of tells) if (v && !used.has(k)) bad(`tell “${k}” never shows`);
      play = { ...L.play, goals, runs, tell: undefined };
    } else if (L.play.tool && L.play.file) {
      const [head, ...rows] = readFileSync(join(here, "data", L.play.file + ".csv"), "utf8").trim().split("\n").map((l) => l.trim().split(","));
      play = { ...L.play, points: rows.map((r) => [+r[head.indexOf(L.play.x)], L.play.y ? +r[head.indexOf(L.play.y)] : 0, ...(L.play.cls ? [r[head.indexOf(L.play.cls)] === L.play.yes ? 1 : 0] : [])]) };
    }
    if (P.lab !== null) { try { play = { ...play, lab: JSON.parse(res[P.lab].out) }; } catch { bad(`lab: ${res[P.lab].error || "odd output"}`); } }
    const write = L.write.map((t, k) => {
      const w = res[P.write[k].want], id = `${L.id}-w${k + 1}`;
      if (w.error) { bad(`task ${t.title}: ${w.error}`); return t; }
      if (t.chart && !w.chart) bad(`task ${t.title}: no chart`);
      const want = wantOf(w, t);
      recheck(id + " model", t.solution, want, true); recheck(id + " starter", t.starter, want, false);
      return { id, title: t.title, level: t.level, prompt: t.prompt, starter: t.starter, solution: t.solution, hint: t.hint, want, show: (() => { const r = res[P.write[k].start], at = r.steps.filter((x) => x.view !== null && x.view !== undefined).at(-1); return at ? r.views[at.view] : null; })() };
    });
    return { id: L.id, title: L.title, goal: L.goal, section: L.part, habit: L.habit, ask: { ...L.ask, trace: slim(ask) }, watch: { say: L.watch.say, ...(L.watch.quick ? { quick: L.watch.quick } : {}), ...(L.watch.end ? { end: L.watch.end } : {}), code: L.watch.code, trace: slim(watch), qs }, play, write };
  });
  const T = TWINS.map((t, i) => { const r = res[twins[i]]; if (r.error) problems.push(`twin ${t.id}: ${r.error}`); return { ...t, trace: slim(r) }; });
  if (res[twinTest].out.trim() !== "True") problems.push(`twins disagree: ${res[twinTest].error || res[twinTest].out}`);
  const labOf = (R, r) => { if (R.labels === "json") { try { return JSON.parse(r.out); } catch { problems.push(`report-${R.id} lab: ${r.error || "odd output"}`); return null; } } const rows = r.out.trim().split("\n"); if (r.error || rows.some((x) => !/^[01]+$/.test(x))) problems.push(`report-${R.id} lab: ${r.error || "odd output"}`); return rows; };
  const reportsOut = REPORTS.map((R, n) => ({
    ...R, ...(R.lab ? { lab: labOf(R, res[labs[n]]) } : {}), steps: R.steps.map((s, k) => {
      const J = reports[n][k], w = res[J.want], r = res[J.run], id = `report-${R.id}.${k + 1}`;
      if (s.chart && !w.chart) problems.push(`${id}: no chart`);
      if (w.error || r.error) { problems.push(`${id}: ${w.error || r.error}`); return s; }
      const want = wantOf(w, s), before = R.steps.slice(0, k).map((x) => x.solution);
      recheck(id + " model", joinCells([...before, s.solution]), want, true); recheck(id + " starter", joinCells([...before, s.starter || "# nothing yet"]), want, false);
      const finds = s.find; if (finds && finds.check) { /* a sentence for the wall, true of the data */ if (!new Function("r", "val", `return (${finds.check})`)(r, w.value)) problems.push(`${id}: the finding isn't true: ${String(JSON.stringify(w.value ?? r.views?.at(-1)?.marks)).slice(0, 700)}`); }
      review.push(`${id} → ${JSON.stringify(w.chart || w.value).slice(0, 170)}`);
      return { ...s, want, find: finds ? finds.say : null, view: r.views[r.steps.at(-1).view], ans: r.steps.at(-1).ans || null };
    }),
  }));
  const back = await pythonJobs(["-I", "-c", PY(here)], again);
  again.forEach((a, i) => { if (back[i].check.ok !== a.ok) problems.push(`${a.id}: ${a.ok ? "fails: " + back[i].check.msg : "already passes"}`); else if (!a.ok) review.push(`${a.id}: “${back[i].check.msg}”`); });
  const files = Object.fromEntries(readdirSync(join(here, "data")).filter((f) => f.endsWith(".csv")).map((f) => [f, readFileSync(join(here, "data", f), "utf8")]));
  return { lessons, twins: T, reports: reportsOut, files, problems, review, count: jobs.length + again.length };
}
