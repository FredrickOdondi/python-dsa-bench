// Runs every version of every project through real Python: the reference passes, last version's code doesn't,
// other right answers pass, typical mistakes fail with the words we expect. Examples shown to the learner come from these runs.
import { python } from "./python.mjs";
import { PROJECTS } from "./projects.mjs";

const RUN = (here) => `
import sys, json, faulthandler
faulthandler.dump_traceback_later(25, exit=True)  # stuck in our code: say where. No trace and a timeout: Python never got going.
sys.path.insert(0, ${JSON.stringify(here)})
sys.dont_write_bytecode = True
import tracer
def do(j):
    if j["do"] == "check":
        return json.loads(tracer.check_project(j["code"], json.dumps(j["spec"])))
    typed, track = iter(j["type"]), []
    return {**tracer._talk(j["code"], lambda said: next(typed, None), track=track), "track": track}
print(json.dumps([do(j) for j in json.load(sys.stdin)]))
`;

export function compileProjects(here, lessonIds) {
  const problems = [], jobs = [], push = (job) => jobs.push(job) - 1;
  const plan = PROJECTS.map((p) => p.steps.map((s, k) => {
    const spec = { cases: s.cases, needs: s.needs };
    const before = k === 0 || s.fresh ? "" : p.steps[k - 1].ref;
    const show = s.cases[0].player ? null : s.cases.find((c) => !c.asks).type;
    for (const id of [...(s.uses || []), s.link].filter(Boolean)) if (!lessonIds.includes(id)) problems.push(`${p.id} ${k + 1}: no lesson called ${id}`);
    return {
      at: `${p.id} ${k + 1}`, s, spec,
      ref: push({ do: "check", code: s.ref, spec }), empty: push({ do: "check", code: "", spec }), before: before ? push({ do: "check", code: before, spec }) : -1,
      alts: s.alts.map((code) => push({ do: "check", code, spec })), bad: s.bad.map(([code]) => push({ do: "check", code, spec })),
      sample: push({ do: "talk", code: s.ref, type: show || sampleFor(p, k) }), tool: s.tool ? push({ do: "talk", code: s.tool.code, type: s.tool.type }) : -1,
    };
  }));
  const pictures = PROJECTS.map((p) => (p.show ? push({ do: "talk", code: p.steps.at(-1).ref, type: p.show }) : -1));
  const out = JSON.parse(python(["-I", "-c", RUN(here)], JSON.stringify(jobs)));
  const passes = (rows) => rows.every((r) => r.ok), whys = (rows) => rows.filter((r) => !r.ok).map((r) => r.why).join(" | ");
  const review = [];
  for (const steps of plan) for (const x of steps) {
    if (!passes(out[x.ref])) problems.push(`${x.at}: the reference fails: ${whys(out[x.ref])}`);
    if (passes(out[x.empty])) problems.push(`${x.at}: an empty page passes`);
    if (x.before >= 0 && passes(out[x.before])) problems.push(`${x.at}: last version's code already passes`);
    x.alts.forEach((a, k) => { if (!passes(out[a])) problems.push(`${x.at}: right answer ${k + 1} is refused: ${whys(out[a])}`); });
    x.bad.forEach((b, k) => {
      const want = x.s.bad[k][1], why = whys(out[b]);
      if (want === null) return review.push(`${x.at} bad ${k + 1} (${passes(out[b]) ? "passes" : "fails"}): ${why}`);
      if (passes(out[b])) problems.push(`${x.at}: mistake ${k + 1} passes`);
      else if (!why.includes(want)) problems.push(`${x.at}: mistake ${k + 1} says "${why}", expected "${want}"`);
      review.push(`${x.at} bad ${k + 1}: ${why}`);
    });
    if (out[x.sample].status !== "done") problems.push(`${x.at}: the example ends as ${out[x.sample].status} ${out[x.sample].error || ""}`);
    if (x.tool >= 0 && out[x.tool].status !== "done") problems.push(`${x.at}: the tool's example ends as ${out[x.tool].status}`);
    if (x.before >= 0) review.push(`${x.at} last version: ${whys(out[x.before])}`);
  }
  // end: what the finished program holds after its example, for the picture on the home page
  const endOf = (i) => { if (pictures[i] < 0) return undefined; const { events, things, data, track } = out[pictures[i]]; return { events, things, data, track }; };
  const projects = PROJECTS.map(({ show, ...p }, i) => ({ ...p, end: endOf(i), steps: p.steps.map(({ alts, bad, ...s }, k) => ({ ...s, sample: out[plan[i][k].sample].events, tool: s.tool && { name: s.tool.name, say: s.tool.say, code: s.tool.code, events: out[plan[i][k].tool].events } })) }));
  return { projects, problems, review, count: jobs.length };
}
// An example conversation for the versions whose checks play a whole game (the random secret with seed 1 is 5).
function sampleFor(p, k) {
  if (p.id === "guess") return k === 4 ? ["10", "3", "5"] : k === 5 ? ["five", "3", "5"] : ["low", "high", "low", "yes"];
  return ["def", "while", "0", "for"];
}
