// Builds index.html: lessons, their pre-run traces, the anatomy kit, the instruments and the app in one page.
// node build.mjs            -> index.html
import { pythonJobs } from "./python.mjs";
import { compileWarm } from "./compile-warm.mjs";
import { ship } from "./ship.mjs";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ISO_CSS } from "./vendor/anatomy/kit/iso-kit.mjs";
import { checkHands } from "./check-hands.mjs"; import { checkCodes } from "./check-codes.mjs";
import { LIGHTS } from "./look.mjs";
import { kitScript } from "./vendor/anatomy/scripts/inline-kit.mjs";
import { LESSONS as DSA } from "./lessons.mjs";
import { TASKS as DSA_TASKS } from "./tasks.mjs";
import { NOTES } from "./lesson-notes.mjs";
import { COURSE_TASKS } from "./course-tasks.mjs";
import { COURSE as COURSE_SOURCE } from "./course.mjs";
import { stage } from "./stage.mjs";
import { warmStand } from "./warm-stand.mjs";
import { projectRigs } from "./project-rigs.mjs";
import { compileData } from "./compile-data.mjs";
import { checkLab } from "./check-lab.mjs";
import { checkKit } from "./check-kit.mjs";
import { checkWords, programsIn } from "./check-words.mjs"; import { checkBrackets, bracketKit } from "./check-brackets.mjs"; import { checkDataWords } from "./check-data-words.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(join(HERE, f), "utf8");
const MACHINES = read("look.mjs").split("\n// The two lights")[0].replace(/^export /m, "") + "\n" + read("machines.js");
const TRACER = read("tracer.py");

const COURSE_IDS = COURSE_SOURCE.map((c) => c.id), TASKS = [...COURSE_TASKS, ...DSA_TASKS];
// Practice tasks: expected answers come from running each reference solution; starters are pre-traced.
const BATCH = `
import sys, json
sys.path.insert(0, ${JSON.stringify(HERE)})
import tracer
out = []
for t in json.load(sys.stdin):
    spec = json.dumps({"fn": t["fn"], "tests": t["tests"], "check": t.get("check"), "prep": t.get("prep"), "post": t.get("post"), "cases": t.get("cases"), "want": t.get("want")})
    learn = t["lesson"].startswith("py-")
    ref = json.loads(tracer.check_task(t["solutionCode"], spec))
    mine = json.loads(tracer.check_task(t["starter"], spec))
    trace = json.loads(tracer.run_trace(t["starter"], learn))
    sol = json.loads(tracer.run_trace(t["solutionCode"]))
    out.append({"ref": ref, "starterPasses": sum(a == b for a, b in zip(mine["results"], ref["results"])), "trace": trace, "solSteps": len(sol["steps"]), "solError": sol["error"]})
print(json.dumps(out))
`;
// The long lists are each shared between four Pythons; the short parts go side by side.
// --pages reuses the last checked results, for work on the pages alone. A deploy always builds with every check.
const KEPT = join(tmpdir(), "dsa-bench-checked.json"), kept = (process.argv.includes("--pages") || process.argv.includes("--data")) && existsSync(KEPT) ? JSON.parse(readFileSync(KEPT, "utf8")) : null, now = {};
// --data: only the data lessons changed, so their checks run again and the rest is kept
const again = process.argv.includes("--data") ? ["data", "lab", "kit", "dataWords"] : [], once = async (name, f) => (now[name] = kept && name in kept && !again.includes(name) ? kept[name] : await f());
const [courseOut, projects] = await once("first", () => Promise.all([stage("course", HERE), stage("projects", HERE, [...COURSE_IDS, ...DSA.map((l) => l.id)])]));
const warmup = await once("warm", () => compileWarm(HERE, COURSE_IDS)), taskList = await once("tasks", () => pythonJobs(["-I", "-c", BATCH], TASKS));
// The Python course comes first. Everything it claims is run through real Python here.
const { course: COURSE, problems: courseProblems } = courseOut;
if (courseProblems.length) { console.error(courseProblems.join("\n")); process.exit(1); }
console.log(COURSE.length, "course lessons verified");
// "Do it by hand": every line it writes for the learner, and every answer it expects.
const [hands, codes] = await Promise.all([checkHands(HERE), checkCodes(HERE)]); hands.problems.push(...codes.problems); hands.count += codes.count;
if (hands.problems.length) { console.error(hands.problems.join("\n")); process.exit(1); }
console.log(hands.count, "hands-on programs verified");
// The daily warm-up: every variant of every card is run too, and its schedule is played through for months.
if (warmup.problems.length) { console.error(warmup.problems.join("\n")); process.exit(1); }
console.log(execFileSync(process.execPath, [join(HERE, "test-warm.mjs")]).toString().trim());
console.log(warmup.cards.length, "warm-up cards verified,", warmup.cards.reduce((n, c) => n + c.variants.length, 0), "variants");
writeFileSync(join(HERE, "warm-traces.json"), JSON.stringify(warmup.traces));
// The projects: every version, other right answers and typical mistakes are run; the machines are drawn.
if (projects.problems.length) { console.error(projects.problems.join("\n")); process.exit(1); }
console.log(projects.projects.length, "projects verified,", projects.projects.reduce((n, p) => n + p.steps.length, 0), "versions,", projects.count, "programs run");
writeFileSync(join(HERE, "project-rigs.json"), JSON.stringify(projectRigs()));
// Data analytics: every program, choice, task and report cell runs in real pandas, and so does every chart the lab can make.
const dataSet = await once("data", () => compileData(HERE)), lab = await once("lab", () => checkLab(HERE));
if (dataSet.problems.length || lab.problems.length) { console.error([...dataSet.problems, ...lab.problems].join("\n")); process.exit(1); }
console.log(dataSet.lessons.length, "data lessons and", dataSet.reports.length, "reports verified,", dataSet.count, "programs run;", lab.count, "lab charts match pandas");
const kit = await once("kit", () => checkKit(HERE, dataSet)); // the machines of the scikit-learn lessons do the same sums as scikit-learn
if (kit.problems.length) { console.error(kit.problems.join("\n")); process.exit(1); }
console.log(kit.count, "sums in the model machines match scikit-learn");
const { versions: _made, ...SKLEARN } = JSON.parse(read("data-sklearn.json")); // made by make-sklearn-names.py, the same way
const DATA_NAMES = { ...JSON.parse(read("data-names.json")).names, sk: SKLEARN }; // made by make-names.py inside the site's own Python
const dataWords = await once("dataWords", () => checkDataWords(HERE, dataSet, DATA_NAMES));
if (dataWords.problems.length) { console.error(dataWords.problems.join("\n")); process.exit(1); }
console.log(dataWords.words, "pandas, numpy and matplotlib words,", dataWords.learn, "from scikit-learn", `(${dataWords.models} models);`, dataWords.count, "uses in the data lessons match what was really there");
const COVERS = { market: 5, trips: 5, soda: 6, coffee: 4, wells: 6, members: 3, rent: 1, crops: 1, scam: 4, loans: 7, bread: 1, blackspots: 5, beans: 3 }, DATATRACE = read("datatrace.py"), REPORT_LIST = dataSet.reports.map((r) => ({ ...r, cover: r.steps[COVERS[r.id]].view }));
const LESSONS = [...COURSE.map((c) => ({ id: c.id, section: c.section || "Python from zero", title: c.title, big: c.habit.name, note: c.goal, code: c.run.code + "\n", course: true })), ...DSA];
const traces = {}, TRACE = `import sys, json\nsys.path.insert(0, ${JSON.stringify(HERE)})\nimport tracer\nprint(json.dumps([json.loads(tracer.run_trace(c)) for c in json.load(sys.stdin)]))`;
const dsaTraces = await once("dsa", () => pythonJobs(["-I", "-c", TRACE], DSA.map((l) => l.code)));
if (!kept || again.length) writeFileSync(KEPT, JSON.stringify(now));
for (const [k, lesson] of DSA.entries()) {
  traces[lesson.id] = dsaTraces[k];
  if (traces[lesson.id].error) console.warn(lesson.id, traces[lesson.id].error);
}

// The drop-down after a dot, held against real Python and against every program in the app.
const bracketSays = await checkBrackets(HERE, [...programsIn([COURSE, projects.projects, warmup.cards, dataSet.lessons, REPORT_LIST]), ...DSA.map((l) => l.code), ...TASKS.map((t) => `${t.setup}\n\n${t.solution}`), ...hands.programs, ...codes.programs]);
if (bracketSays.problems.length) { console.error(bracketSays.problems.join("\n")); process.exit(1); }
console.log(bracketSays.slips, "bracket slips noticed;", bracketSays.count, "programs,", bracketSays.marked, "marked, all of them really broken");
const words = checkWords(HERE, [...programsIn([COURSE, projects.projects, warmup.cards]), ...DSA.map((l) => l.code), ...TASKS.map((t) => `${t.setup}\n\n${t.solution}`)].filter((c) => !/import (pandas|numpy|matplotlib)|\b(pd|plt)\./.test(c)));
if (words.problems.length) { console.error(words.problems.join("\n")); process.exit(1); }
console.log(words.words, "drop-down words match Python;", words.count, "uses in our own programs are all offered");
const J = (x) => JSON.stringify(x).replace(/</g, "\\u003c");
const checked = Object.fromEntries(TASKS.map((t, i) => [t.id, taskList[i]]));
let problems = 0; const spotSlips = bracketKit(HERE).bracketReport;
const taskTraces = {};
const practice = TASKS.map((t) => {
  const c = checked[t.id];
  const bad = c.ref.error || c.ref.results.some((r) => r.startsWith("Error"));
  if (bad) { problems++; console.warn("SOLUTION FAILS", t.id, c.ref.error || c.ref.results.filter((r) => r.startsWith("Error"))); }
  if (c.starterPasses === t.tests.length) { problems++; console.warn("STARTER PASSES ALL", t.id); }
  if (t.bad && c.starterPasses) { problems++; console.warn("NOTHING TO MEND", t.id, c.starterPasses, "tests pass already"); }
  if (t.bad && !spotSlips(t.starter).length) { problems++; console.warn("THE EDITOR CAN'T SEE WHAT'S WRONG", t.id); }
  if (c.trace.error && !t.bad) { problems++; console.warn("STARTER TRACE", t.id, c.trace.error); }
  if (c.solError) console.warn("note: solution trace", t.id, c.solError);
  taskTraces[t.id] = c.trace;
  const { solution, setup, call, ...rest } = t;
  return { ...rest, expected: c.ref.results };
});
if (problems) { console.error(problems, "task problems"); process.exit(1); }
console.log(practice.length, "tasks verified");
writeFileSync(join(HERE, "task-traces.json"), JSON.stringify(taskTraces));

const CM = "https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16";

const CSS = `
*{box-sizing:border-box;min-width:0}
[hidden]{display:none!important}
html{color-scheme:dark}
body[data-theme="light"]{color-scheme:light}
body{margin:0;background:var(--anatomy-page);color:var(--anatomy-text);font:15px/1.55 Manrope,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased;overflow-x:clip}
.iso{--accent:#ffd84a;--accent-ink:#101418;--ui-mono:"JetBrains Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace;--anatomy-mono:var(--ui-mono);--line:#262626;--panel:#111}
.iso[data-theme="light"]{--line:#dededa;--panel:#fff}
a{color:inherit}
code,pre{font-family:var(--ui-mono)}*{font-variant-ligatures:none!important}
.top{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:22px clamp(16px,3vw,32px) 18px;border-bottom:1px solid var(--line)}
.top h1{margin:0;font-size:clamp(26px,3.4vw,40px);line-height:1.05;color:var(--anatomy-strong);font-weight:800;letter-spacing:-.01em}
.top p{margin:6px 0 0;max-width:62ch;color:var(--anatomy-text)}
#pick{display:none}
select,button,input{font:inherit}
select{min-height:44px;padding:0 12px;border-radius:8px;border:1px solid var(--line);background:var(--panel);color:var(--anatomy-strong);font-size:16px}
.app{display:grid;grid-template-columns:200px minmax(0,1.35fr) minmax(340px,1fr);min-height:calc(100vh - 110px)}
nav{border-right:1px solid var(--line);padding:16px 10px 40px;overflow:auto;max-height:calc(100vh - 110px);position:sticky;top:0}
nav .sec{margin-bottom:14px}
nav h3{margin:0 8px 4px;font-size:12px;font-weight:700;color:var(--anatomy-muted)}
nav a{display:block;padding:7px 8px;border-radius:6px;text-decoration:none;color:var(--anatomy-text);font-size:14px;line-height:1.3}
nav a:hover{background:var(--anatomy-face);color:var(--anatomy-strong)}
nav a[aria-current]{background:var(--accent);color:var(--accent-ink);font-weight:700}
.stage{padding:18px clamp(14px,2.4vw,28px) 60px;border-right:1px solid var(--line)}
.iso .enamel .col.sheet{--s0:#e4deca;--s1:#ece6d4;--s2:#f3eee0;--s3:#f7f2e4;--anatomy-top:#fff;--anatomy-hi:#26262a;--anatomy-mid:#6f6b60}
.c-run.long{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.c-run.long .c-code button{font-size:13.5px;gap:10px}
@media (max-width:560px){.c-fig .iso-plate-corners{display:none}.c-fig .iso-plate{padding-block:12px}}
.c-key{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:10px;font-size:14px}.c-key span{display:inline-flex;align-items:center;gap:7px}.c-key i{width:13px;height:13px;border-radius:3px}
/* python course */
body.course .stage,body.course .side{display:none}
#course{grid-column:2/-1;padding:20px clamp(16px,3vw,44px) 80px;max-width:1240px;width:100%}
body.course .top{padding-block:12px;align-items:center}body.course .top h1{font-size:22px}body.course .top p{display:none}
#course:not([data-beat="feel"]) .c-goal{display:none}#course:not([data-beat="feel"]) #c-head h2{font-size:28px;margin:0}#course:not([data-beat="feel"]) #c-beats{margin:12px 0 20px}
.c-count{margin:0;font-size:14px;color:var(--anatomy-muted)}
#c-head h2{margin:2px 0 8px;font-size:clamp(30px,3.6vw,46px);line-height:1.05;font-weight:800;letter-spacing:-.02em;color:var(--anatomy-strong)}
.c-goal{margin:0;max-width:60ch;font-size:18px;line-height:1.5}
#c-beats{display:flex;gap:6px;margin:24px 0 26px;border-bottom:1px solid var(--line);overflow-x:auto}
#c-beats button{display:flex;align-items:center;gap:9px;flex:none;min-height:48px;padding:0 14px 0 4px;border:0;border-bottom:3px solid transparent;margin-bottom:-1px;background:none;color:var(--anatomy-text);font:inherit;font-weight:700;cursor:pointer}
#c-beats b{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;border:1.5px solid var(--anatomy-mid);font-size:13px}
#c-beats [data-done] b{background:#30a46c;border-color:#30a46c;color:#fff}
#c-beats [aria-current]{color:var(--anatomy-strong);border-bottom-color:var(--accent)}
#c-beats [aria-current]:not([data-done]) b{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
#course :is(button,a):focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.c-say{margin:0 0 14px;max-width:62ch;font-size:17px;line-height:1.55}
.c-say code,.c-goal code,.c-habit code,#c-why h3 code,.c-verdict code{font-size:.92em;padding:1px 6px;border-radius:5px;background:var(--anatomy-face);color:var(--anatomy-strong)}
#course h3{margin:0 0 12px;font-size:21px;line-height:1.25;font-weight:800;color:var(--anatomy-strong)}
.c-label{margin:18px 0 6px;font-size:13.5px;font-weight:700;color:var(--anatomy-muted)}
.c-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px clamp(20px,4vw,56px);align-items:start}
.c-pre{margin:0 0 14px;padding:14px 0;border-radius:10px;background:var(--panel);border:1px solid var(--line);font:15.5px/1.75 var(--ui-mono);color:var(--anatomy-strong);overflow-x:auto}
.c-pre>span{display:block;padding:0 18px;white-space:pre;min-width:max-content}
.c-pre>span.on{background:#ffd84a2e;box-shadow:inset 3px 0 0 var(--accent)}
.t-k,.t-s,.t-n,.t-b,.t-c{font-style:normal}.t-k{color:#c792ea}.t-s{color:#c3e88d}.t-n{color:#f78c6c}.t-b{color:#ffcb6b}.t-c{color:var(--anatomy-muted)}
.iso[data-theme="light"] .t-k{color:#7a3e9d}.iso[data-theme="light"] .t-s{color:#3d7a1f}.iso[data-theme="light"] .t-n{color:#b5521f}.iso[data-theme="light"] .t-b{color:#8a5a00}
.spot{min-width:30px;min-height:30px;padding:0 5px;margin:-2px 0;border:1.5px dashed var(--accent);border-radius:6px;background:#ffd84a1f;color:inherit;font:inherit;line-height:1.5;cursor:pointer}
.iso[data-theme="light"] .spot{border-color:#a88200}
.spot[data-ok]{border-style:solid;border-color:#30a46c;background:#30a46c33}
.c-tally{margin:0 0 18px;font-size:17px}.c-tally b{font-size:44px;line-height:1;font-weight:800;color:var(--anatomy-strong);font-variant-numeric:tabular-nums}
.c-opts{display:grid;gap:8px;margin-bottom:16px}
.c-opt{min-height:50px;padding:10px 16px;border:1.5px solid var(--line);border-radius:10px;background:var(--panel);color:var(--anatomy-strong);font:inherit;font-size:16px;text-align:left;cursor:pointer;overflow-wrap:anywhere}
.c-opt.mono{font-family:var(--ui-mono)}
.c-opt:hover:not(:disabled){border-color:var(--accent)}.c-opt:disabled{cursor:default}
.c-opt[data-state="right"]{border-color:#30a46c;background:#30a46c26}.c-opt[data-state="wrong"]{border-color:#e5484d;background:#e5484d1f}
.c-verdict{margin:0 0 10px;font-size:18px;font-weight:800;line-height:1.4;color:#4cc38a}.c-verdict[data-ok="false"]{color:var(--anatomy-strong)}
.iso[data-theme="light"] .c-verdict[data-ok="true"]{color:#1f7a4d}
.c-hint{margin:0 0 14px;padding:2px 0 2px 14px;border-left:3px solid var(--accent);font-size:17px;line-height:1.5;color:var(--anatomy-text)}.c-hint strong{color:var(--anatomy-strong)}
.c-two [data-glow]{border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 45%,transparent);animation:c-glow 1.1s ease-in-out 3}@keyframes c-glow{50%{box-shadow:0 0 0 7px color-mix(in srgb,var(--accent) 12%,transparent)}}@media(prefers-reduced-motion:reduce){.c-two [data-glow]{animation:none}}
.c-val{font-family:var(--ui-mono);color:var(--anatomy-strong)}
.c-paper{display:grid;padding:12px 16px 14px;border-radius:3px 3px 0 0;background:#f6f3ea;color:#26262a;font:15px/1.65 var(--ui-mono);width:max-content;max-width:100%;min-width:200px;overflow-wrap:anywhere;clip-path:polygon(0 0,100% 0,100% calc(100% - 6px),95% 100%,90% calc(100% - 6px),85% 100%,80% calc(100% - 6px),75% 100%,70% calc(100% - 6px),65% 100%,60% calc(100% - 6px),55% 100%,50% calc(100% - 6px),45% 100%,40% calc(100% - 6px),35% 100%,30% calc(100% - 6px),25% 100%,20% calc(100% - 6px),15% 100%,10% calc(100% - 6px),5% 100%,0 calc(100% - 6px))}
.iso[data-theme="light"] .c-paper{background:#fffbe8;box-shadow:inset 0 0 0 1px #d9d2b8}
.c-paper.empty{color:#77746a}
.c-error{padding:12px 16px;border-radius:8px;background:#e5484d1f;border:1px solid #e5484d88;color:var(--anatomy-strong);font:15px/1.5 var(--ui-mono);overflow-wrap:anywhere}
.c-paper+.c-say,.c-error+.c-say{margin-top:12px}
.c-run{display:grid;grid-template-columns:minmax(300px,5fr) minmax(0,8fr);gap:16px 28px;align-items:start}
.c-run .c-fig{grid-column:2;grid-row:1/3;margin:0}.c-run .c-left{grid-column:1}.c-run .c-panel{grid-column:1}
.c-code{list-style:none;margin:0;padding:8px 0;border-radius:10px;background:var(--panel);border:1px solid var(--line);overflow-x:auto}
.c-code button{display:flex;gap:14px;width:100%;min-width:max-content;min-height:32px;align-items:center;padding:0 16px 0 10px;border:0;background:none;color:var(--anatomy-strong);font:15px/1.5 var(--ui-mono);text-align:left;white-space:pre}
.c-code em{font-style:normal;font-size:12.5px;color:var(--anatomy-muted);width:18px;text-align:right}
.c-code .now{background:#ffd84a2e;box-shadow:inset 3px 0 0 var(--accent)}
.c-code.asking button:not(:disabled){cursor:pointer}.c-code.asking button:not(:disabled):hover{background:#ffd84a40}
.c-code.asking{border-color:var(--accent);box-shadow:0 0 0 3px #ffd84a33}
.c-code [data-state="right"]{background:#30a46c33;box-shadow:inset 3px 0 0 #30a46c}.c-code [data-state="wrong"]{background:#e5484d26}
.c-panel{min-height:236px}
.c-panel .bar{margin-top:14px}
.tape{list-style:none;margin:0 0 8px;padding:0;display:grid;gap:3px}
.tape li{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 14px;font-size:15.5px;animation:rowin .3s calc(var(--k)*.42s) both}
.tape code{font-family:var(--ui-mono);color:var(--anatomy-text);overflow-wrap:anywhere}
.tape mark{background:#ffd84a;color:#101418;border-radius:4px;padding:1px 4px}
.tape span{font-size:13.5px;color:var(--anatomy-muted)}
.tape b{font-size:20px;color:var(--anatomy-strong)}
@keyframes rowin{from{opacity:0;transform:translateY(-6px)}}
.sig{fill:var(--anatomy-shade-0);stroke:var(--anatomy-mid);stroke-width:.7}.sig.on{fill:#a88f35}.sig.on.now{fill:#ffd84a;stroke:var(--anatomy-lit)}
.c-lines{display:flex;gap:8px;margin-bottom:10px}.c-lines .on{border-color:var(--accent);color:var(--anatomy-strong);box-shadow:inset 0 -3px 0 var(--accent)}
.c-rack{margin:0 0 12px}.c-rack .iso-plate{padding:12px}.piece{cursor:pointer}
.c-pieces{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:22px}
.c-pieces button{min-height:44px;min-width:44px;padding:0 12px;border:1.5px solid var(--line);border-radius:8px;background:var(--panel);color:var(--anatomy-strong);font:600 15.5px var(--ui-mono);cursor:pointer;white-space:pre}
.c-pieces [data-plain]{color:var(--anatomy-muted)}.c-pieces button:hover{border-color:var(--anatomy-mid)}.c-pieces [aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
#c-real .c-label:first-child{margin-top:0}
.c-pool{display:grid;gap:8px;justify-items:start}
.c-pool button{min-height:44px;padding:0 16px;border:1.5px solid var(--line);border-radius:8px;background:var(--panel);color:var(--anatomy-strong);font:15.5px var(--ui-mono);cursor:pointer;text-align:left;max-width:100%;overflow-wrap:anywhere}
.c-pool button:hover:not(:disabled){border-color:var(--accent)}.c-pool :disabled{opacity:.3;cursor:default}
.c-mine{margin:0 0 14px;padding:8px 0;min-height:230px;border-radius:10px;border:1px solid var(--line);background:var(--panel);font:15.5px/1.6 var(--ui-mono);color:var(--anatomy-strong)}
.c-mine li{padding:3px 10px 3px 40px}.c-mine{counter-reset:line}.c-mine li:not(.blank){position:relative;list-style:none;counter-increment:line}.c-mine li:not(.blank)::before{content:counter(line);position:absolute;left:0;width:26px;text-align:right;top:7px;color:var(--anatomy-muted);font-size:12.5px}
.c-mine li code{display:inline-block;vertical-align:middle;overflow-wrap:anywhere}.c-mine li span{display:inline-flex;gap:4px;float:right}.c-mine li{display:flow-root;display:list-item;min-height:44px;overflow:hidden}.c-mine{list-style-position:outside}
.c-mine li button{min-width:40px;min-height:36px;border:1px solid var(--line);border-radius:6px;background:var(--anatomy-page);color:var(--anatomy-text);cursor:pointer}.c-mine li button:disabled{opacity:.3}
.c-mine [data-bad]{background:#e5484d1f;box-shadow:inset 3px 0 0 #e5484d}.c-mine .blank{list-style:none;color:var(--anatomy-muted);font-family:Manrope,system-ui,sans-serif}
.c-habit{padding:28px 30px 30px;border-radius:14px;background:var(--accent);color:#101418}
.c-habit .c-label{margin:0 0 10px;color:#4a3f10}.c-habit h3{font-size:clamp(26px,3vw,38px)!important;line-height:1.08!important;color:#101418!important;letter-spacing:-.01em}.c-habit p:last-child{margin:0;font-size:17.5px;line-height:1.55}
.c-habit code{background:#10141814;color:inherit}
.c-habit[data-locked]{background:var(--anatomy-face);color:var(--anatomy-text)}.c-habit[data-locked] :is(h3,.c-label){color:var(--anatomy-strong)!important}
.c-tasks{display:grid;gap:10px;margin-bottom:16px}
.c-shelf{list-style:none;display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0}
.c-shelf a{display:block;padding:8px 13px;border-radius:8px;border:1px dashed var(--line);font-size:14px;text-decoration:none;color:var(--anatomy-muted)}
.c-shelf [data-got] a{border:1px solid var(--accent);background:#ffd84a1f;color:var(--anatomy-strong);font-weight:700}
.c-thought{display:flex;gap:10px;padding:40px 0}.c-thought i{width:18px;height:18px;border-radius:50%;background:var(--anatomy-mid)}
a.btn{display:inline-flex;align-items:center;text-decoration:none}
#c-foot{margin-top:18px}
@media (max-width:1180px){#course{grid-column:1/-1}}
@media (max-width:900px){.c-run,.c-run.long{grid-template-columns:minmax(0,1fr)}.c-run>*{grid-column:1!important;grid-row:auto!important}.c-two{grid-template-columns:minmax(0,1fr)}.c-panel{min-height:0}}
@media (max-width:560px){#c-beats button:not([aria-current]) span{display:none}#c-beats button{padding-right:4px}.c-code button{font-size:14px}.c-rack .iso-plate,.c-fig .iso-plate{padding-inline:6px}}
@media (prefers-reduced-motion:reduce){.tape li{animation:none}}
/* machines in colour: every tinted group mixes its own shades from --c */
.iso{--dimmed:#4b5160;--enamel:#245487}.iso[data-theme="light"]{--dimmed:#c9cdd6;--enamel:#8fb6dc}
.col{--anatomy-paper:color-mix(in oklab,var(--c) 82%,#000);--anatomy-face:var(--c);
  --s0:color-mix(in oklab,var(--c) 62%,#000);--s1:color-mix(in oklab,var(--c) 74%,#000);--s2:color-mix(in oklab,var(--c) 87%,#000);--s3:color-mix(in oklab,var(--c) 97%,#000);
  --anatomy-shade-0:var(--s0);--anatomy-shade-1:var(--s1);--anatomy-shade-2:var(--s2);--anatomy-shade-3:var(--s3);
  --anatomy-top:color-mix(in oklab,var(--c) 78%,#fff);--anatomy-lit-top:color-mix(in oklab,var(--c) 42%,#fff);
  --anatomy-hi:#1b1410;--anatomy-mid:color-mix(in oklab,var(--c) 34%,#120d08);--anatomy-lo:color-mix(in oklab,var(--c) 52%,#120d08);--anatomy-faint:color-mix(in oklab,var(--c) 70%,#120d08);--anatomy-dot:#1b1410}
.col .iso-solid[data-lit]>.iso-shade[data-shade="0"]{fill:color-mix(in oklab,var(--c) 84%,#fff)}.col .iso-solid[data-lit]>.iso-shade[data-shade="1"]{fill:color-mix(in oklab,var(--c) 78%,#fff)}
.col .iso-solid[data-lit]>.iso-shade[data-shade="2"]{fill:color-mix(in oklab,var(--c) 72%,#fff)}.col .iso-solid[data-lit]>.iso-shade[data-shade="3"]{fill:color-mix(in oklab,var(--c) 66%,#fff)}
.col .iso-solid[data-lit]>.iso-edge{stroke-width:1.3}
.enamel{--c:var(--enamel)}
/* one lamp, up on the left: a sheen over every solid, a bright line where a top meets a side, shadows on the bench */
.gl{fill:url(#lk-gl);stroke:none;pointer-events:none}.cast{fill:#050b16;opacity:.34;stroke:none}.iso[data-theme="light"] .cast{fill:#1c2f4d;opacity:.24}
.iso .enamel .col .iso-crease,.iso .col .iso-crease{stroke:color-mix(in oklab,var(--c) 38%,#fff);stroke-width:.9;opacity:.85}.iso .col .iso-edge{stroke:color-mix(in oklab,var(--c) 26%,#0d0a12);stroke-width:.8}.iso .col .iso-solid[data-lit]>.iso-edge{stroke:#fff;stroke-width:1.5}.iso[data-theme="light"] .col .iso-solid[data-lit]>.iso-edge{stroke:#14110d}
.mat{fill:color-mix(in oklab,var(--c) 92%,#fff);stroke:#0a1524;stroke-width:.8}.mat-g{fill:none;stroke:#fff;stroke-width:.5;opacity:.09}.mat-g.bold{opacity:.2}.iso[data-theme="light"] .mat{stroke:#3c5f86}.iso[data-theme="light"] .mat-g{opacity:.3}.iso[data-theme="light"] .mat-g.bold{opacity:.65}
.iso .enamel .col.slate{--anatomy-hi:#eef3fa;--anatomy-mid:color-mix(in oklab,var(--c) 45%,#fff);--anatomy-lo:color-mix(in oklab,var(--c) 66%,#fff);--anatomy-faint:color-mix(in oklab,var(--c) 80%,#fff);--anatomy-dot:#fff;--anatomy-top:color-mix(in oklab,var(--c) 82%,#fff)}.iso .enamel .slate .iso-crease{stroke:color-mix(in oklab,var(--c) 60%,#fff)}
.iso .blank{opacity:1}.blank :is(.iso-fill,.iso-shade,.iso-top,.gl){fill:none!important}.iso .blank .iso-edge{stroke:#8ea4c0!important;stroke-width:1.1;stroke-dasharray:4 4;opacity:.7}.iso[data-theme="light"] .blank .iso-edge{stroke:#5d7696!important}
.sig:not(.on){fill:#161f2e!important}
.rod{fill:none;stroke:#e9c25a;stroke-width:1.8;stroke-linecap:round}.rod.under{stroke:#0a1220;stroke-width:3.4;opacity:.75}.rod.hot{stroke:#fff;stroke-width:3}.iso[data-theme="light"] .rod{stroke:#b57f12}.iso[data-theme="light"] .rod.under{stroke:#fff;opacity:.8}.iso[data-theme="light"] .rod.hot{stroke:#d0450f}
.well{fill:#071224;fill-opacity:.38;stroke:#fff;stroke-opacity:.28;stroke-width:.7}.ballast{fill:#0a1626;fill-opacity:.42;stroke:none}.iso[data-theme="light"] .ballast{fill:#33527a;fill-opacity:.3}
.iso[data-theme="dark"] .enamel{--anatomy-top:color-mix(in oklab,var(--c) 90%,#fff);--anatomy-hi:#e8f0fa;--anatomy-mid:color-mix(in oklab,var(--c) 45%,#fff);--anatomy-lo:color-mix(in oklab,var(--c) 72%,#fff);--anatomy-faint:color-mix(in oklab,var(--c) 84%,#fff);--anatomy-dot:#fff}
.iso[data-theme="light"] .enamel{--s0:color-mix(in oklab,var(--c) 84%,#1c3a5e);--s1:color-mix(in oklab,var(--c) 92%,#1c3a5e);--s2:var(--c);--s3:color-mix(in oklab,var(--c) 90%,#fff);--anatomy-top:color-mix(in oklab,var(--c) 58%,#fff)}
.iso[data-theme="light"] .enamel[style]{--c:#b3a3e6!important}
.iso .enamel .col{--anatomy-hi:#1b1410;--anatomy-mid:color-mix(in oklab,var(--c) 34%,#120d08);--anatomy-lo:color-mix(in oklab,var(--c) 52%,#120d08);--anatomy-faint:color-mix(in oklab,var(--c) 70%,#120d08);--anatomy-dot:#1b1410;--s0:color-mix(in oklab,var(--c) 62%,#000);--s1:color-mix(in oklab,var(--c) 74%,#000);--s2:color-mix(in oklab,var(--c) 87%,#000);--s3:color-mix(in oklab,var(--c) 97%,#000);--anatomy-top:color-mix(in oklab,var(--c) 74%,#fff)}
.iso .enamel .enamel{--anatomy-top:color-mix(in oklab,var(--c) 88%,#fff)}.iso[data-theme="dark"] .enamel .enamel{--anatomy-hi:#f1ecff;--anatomy-mid:color-mix(in oklab,var(--c) 45%,#fff);--anatomy-lo:color-mix(in oklab,var(--c) 70%,#fff);--anatomy-faint:color-mix(in oklab,var(--c) 82%,#fff)}
.plan-lamp{fill:#12305c;stroke:#cfe0ff;stroke-width:.7}.plan-lamp[data-on="wait"]{fill:#a88f35}.plan-lamp[data-on="now"]{fill:#ffd84a;stroke:#fff}.plan-lamp[data-on="miss"]{fill:#ff8a3d;stroke:#fff}.plan-grid{opacity:.55}.p-chalk.now text{fill:#ffe37a!important;font-weight:700}.plan-held text{fill:#bcd6ff!important}
.bot-face path{fill:#eaf6ff}.bot-face .smile{fill:none;stroke:#eaf6ff;stroke-width:1.1;stroke-linecap:round}.bot-face[data-self="true"] path{fill:#ffd84a}.bot-face[data-self="true"] .smile{fill:none;stroke:#ffd84a}
.bot-link path{fill:none;stroke:var(--c);stroke-width:2.2;stroke-linecap:round}.bot-link .under{stroke:var(--anatomy-paper);stroke-width:4.4;opacity:.75}.bot-link circle{fill:var(--c);stroke:var(--anatomy-paper);stroke-width:.8}
.cord .iso-line{stroke-width:1.3}.cord .iso-line{stroke:var(--anatomy-strong)}.cord.far .iso-line{stroke:var(--accent);stroke-width:1.8}.iso[data-theme="light"] .cord.far .iso-line{stroke:#d0450f}
.c-pre .spot{margin:0;min-height:26px;line-height:1.3}
/* daily warm-up */
#warm{grid-column:2/-1;padding:20px clamp(16px,3vw,44px) 80px;max-width:1240px;width:100%}
@media (max-width:1180px){#warm{grid-column:1/-1}}
body.warm #ask-tutor{display:none}
#w-head h2{margin:2px 0 4px;font-size:clamp(26px,3vw,36px);line-height:1.1;font-weight:800;letter-spacing:-.02em;color:var(--anatomy-strong)}
#w-head p{margin:0;font-size:16px;color:var(--anatomy-text)}
.w-two{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:18px clamp(24px,3.4vw,52px);align-items:start;margin-top:22px}
#w-body h3{margin:0 0 12px;font-size:21px;line-height:1.35;font-weight:800;color:var(--anatomy-strong)}
#w-body h3 code{font-size:.9em;padding:1px 7px;border-radius:5px;background:var(--anatomy-face)}
#w-body .c-code{margin:0 0 14px}
#w-body .c-code .fixed{background:#30a46c33;box-shadow:inset 3px 0 0 #30a46c}#w-body .c-code del{color:var(--anatomy-muted)}
.w-gap{display:inline-block;min-width:5ch;padding:0 8px;border-radius:5px;border:1.5px dashed var(--accent);background:#ffd84a1f;color:var(--accent);text-align:center}
.iso[data-theme="light"] .w-gap{color:#6d5600}
.w-gap[data-ok]{border:0;background:#30a46c33;color:inherit}
.w-want{display:flex;flex-wrap:wrap;gap:6px 26px;margin:0 0 14px}.w-want .c-label{margin:0 0 6px}
.w-pair{grid-template-columns:repeat(2,minmax(0,1fr))}
.w-play{margin:18px 0 0}.w-play .c-say{min-height:52px;margin:12px 0 6px}
.w-play .iso-plate{padding:12px 8px}
#w-side .iso-plate{padding:38px 8px 34px}#w-side figure{margin:0}
.w-week{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:0;padding:0;list-style:none}
.w-week li{display:grid;justify-items:center;gap:5px;font-size:13px;color:var(--anatomy-muted)}
.w-week i{display:grid;place-items:center;width:100%;max-width:46px;height:34px;border-radius:7px;background:var(--anatomy-face);font-style:normal;font-weight:800;font-size:14px;color:var(--anatomy-muted)}
.w-week [data-hits] i{background:#9c5a26;color:#fff}.w-week [data-now]{color:var(--anatomy-strong);font-weight:700}.w-week [data-now] i{box-shadow:0 0 0 2px var(--accent)}
.w-streak{display:flex;align-items:baseline;gap:10px;margin:16px 0 12px;font-size:16px}.w-streak b{font-size:34px;line-height:1;font-weight:800;color:var(--anatomy-strong);font-variant-numeric:tabular-nums}
.w-from{margin:22px 0 0;font-size:14.5px;color:var(--anatomy-muted)}
.link-btn{padding:4px 0;border:0;background:none;color:var(--anatomy-strong);font:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer;min-height:32px}
.w-list{list-style:none;margin:0 0 20px;padding:0;border-top:1px solid var(--line)}
.w-list li{display:grid;grid-template-columns:26px minmax(0,1fr) auto;gap:4px 12px;align-items:baseline;padding:11px 2px;border-bottom:1px solid var(--line)}
.w-list b{color:#4cc38a}.w-list [data-ok="false"] b{color:#ff7b7b}.iso[data-theme="light"] .w-list b{color:#1f7a4d}.iso[data-theme="light"] .w-list [data-ok="false"] b{color:#b3262b}.w-list a{color:var(--anatomy-strong);font-weight:700;text-underline-offset:3px}.w-list span{font-size:14.5px;color:var(--anatomy-muted)}
#warm-link{display:inline-flex;align-items:center;gap:8px;text-decoration:none}#warm-link svg{width:13px;height:17px}
#warm-link[data-ready]::after{content:"";flex:none;width:8px;height:8px;border-radius:50%;background:var(--accent)}
nav a.w-nav{display:flex;justify-content:space-between;gap:8px;margin-bottom:12px;font-weight:700;color:var(--anatomy-strong)}nav a.w-nav[aria-current]{color:var(--accent-ink)}nav a.w-nav span{font-weight:600}
#warm :is(button,a):focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.w-glass{fill:#cfe3f5;fill-opacity:.2}.w-glass-line{fill:none;stroke:#eaf3fb;stroke-width:1;stroke-opacity:.85}.w-shine{fill:none;stroke:#fff;stroke-width:1.6;stroke-linecap:round;stroke-opacity:.75}
.iso[data-theme="light"] .w-glass{fill:#7ea6c9;fill-opacity:.22}.iso[data-theme="light"] .w-glass-line{stroke:#3f5f7d}
.w-stream{stroke:#c87f45;stroke-width:3.4;stroke-linecap:round}.w-stream.weak{stroke:#d9b48a}
.w-tongue{animation:lick 1.1s ease-in-out infinite alternate}@keyframes lick{from{transform:scale(.94,.88)}to{transform:scale(1.04,1.08)}}
.w-steam{fill:none;stroke:var(--anatomy-text);stroke-width:1.5;stroke-linecap:round;opacity:0;animation:steam 3.2s ease-in-out infinite}@keyframes steam{0%{opacity:0;transform:translateY(5px)}35%{opacity:.5}100%{opacity:0;transform:translateY(-9px)}}
@media (max-width:900px){.w-two{grid-template-columns:minmax(0,1fr);margin-top:14px}#w-side{order:-1}#warm:not([data-view="end"]) #w-side #w-streak{display:none}#warm[data-view="end"] #w-side{order:0}#w-side .iso-plate{padding:0}#w-side .iso-plate-corners{display:none}#w-side .iso-svg{max-height:210px}}

@media (prefers-reduced-motion:reduce){.w-tongue{animation:none}.w-steam{animation:none;opacity:.35}}
.c-tap{line-height:2.1}
/* lesson article */
#lesson-body{margin-top:34px;max-width:780px}
#lesson-body section{padding:22px 0;border-top:1px solid var(--line)}
#lesson-body h3{margin:0 0 10px;font-size:20px;font-weight:800;color:var(--anatomy-strong)}
#lesson-body p,#lesson-body li{font-size:16px;line-height:1.65;color:var(--anatomy-text)}
#lesson-body p{margin:0 0 12px}
#lesson-body ul,#lesson-body ol{margin:0;padding-left:22px;display:grid;gap:6px}
#lesson-body ol li::marker{font-weight:800;color:var(--accent)}
#lesson-body code{font-size:14px;background:var(--anatomy-face);padding:1px 6px;border-radius:4px;color:var(--anatomy-strong)}
#lesson-body pre{margin:6px 0 16px;padding:12px 14px;border-radius:8px;background:var(--panel);border:1px solid var(--line);overflow:auto}
#lesson-body pre code{background:none;padding:0;font-size:13.5px;line-height:1.6}
#lesson-body b{color:var(--anatomy-strong)}
#lesson-body .watch{background:linear-gradient(90deg,#ffd84a14,transparent);padding-left:16px;border-left:3px solid var(--accent);border-top:0;margin:8px 0;border-radius:0 8px 8px 0}
#lesson-body .tip{font-size:14px;color:var(--anatomy-muted);margin:10px 0 0}
#lesson-body .pit li::marker{content:"✗  ";color:#ff6b6b}
.cx{width:100%;border-collapse:collapse;font-size:15px}
.cx th{text-align:left;font-size:12.5px;font-weight:700;color:var(--anatomy-muted);padding:6px 10px;border-bottom:1px solid var(--line)}
.cx td{padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top;color:var(--anatomy-text)}
.cx td:nth-child(2) b{font-family:var(--ui-mono);font-size:14px;white-space:nowrap}
.quiz .q{padding:14px 16px;border:1px solid var(--line);border-radius:10px;background:var(--panel);margin-bottom:12px}
.quiz .qq{font-weight:700;color:var(--anatomy-strong)!important;margin-bottom:10px!important}
.opts{display:flex;flex-wrap:wrap;gap:8px}
.opt{min-height:44px;padding:8px 14px;border-radius:8px;border:1px solid var(--line);background:var(--anatomy-page);color:var(--anatomy-strong);font:inherit;font-size:15px;cursor:pointer;text-align:left}
.opt:hover:not(:disabled){border-color:var(--accent)}
.opt:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.opt:disabled{cursor:default}
.opt[data-state="right"]{border-color:#30a46c;background:#30a46c26}
.opt[data-state="wrong"]{border-color:#e5484d;background:#e5484d1f}
.quiz .why{margin:10px 0 0!important;font-size:15px}
#lesson-body .next .btn{display:inline-flex;align-items:center;text-decoration:none}
@media (max-width:600px){.cx{font-size:14px}.cx td,.cx th{padding:6px}}
/* autocomplete dropdown */
.CodeMirror-hints{z-index:50;max-height:300px;min-width:320px;max-width:min(520px,92vw);padding:4px;border-radius:10px;border:1px solid var(--line);background:var(--anatomy-card);box-shadow:0 14px 40px #0008;font:13px/1.4 var(--ui-mono);overflow-y:auto}
.CodeMirror-hint{display:grid;grid-template-columns:auto 1fr;column-gap:6px;padding:6px 9px;border-radius:6px;color:var(--anatomy-strong);white-space:normal;cursor:pointer}
.CodeMirror-hint .h-name{font-weight:700;color:#5fd49a}
.iso[data-theme="light"] .CodeMirror-hint .h-name{color:#1f8a55}
.CodeMirror-hint .h-sig{color:var(--anatomy-muted)}
.CodeMirror-hint .h-doc{grid-column:1/-1;font:12px/1.35 Manrope,system-ui,sans-serif;color:var(--anatomy-text)}
li.CodeMirror-hint-active{background:#ffd84a26;color:var(--anatomy-strong)}
li.CodeMirror-hint-active .h-doc{color:var(--anatomy-strong)}
.h-kind{font-style:normal;font:600 10.5px Manrope,system-ui,sans-serif;padding:1px 6px;border-radius:4px;margin-left:6px;background:var(--anatomy-face);color:var(--anatomy-muted)}
.h-kind[data-kind="variable"],.h-kind[data-kind="parameter"]{background:#30a46c26;color:#4cc38a}
.h-kind[data-kind="function"],.h-kind[data-kind="class"]{background:#6b9bff26;color:#8fb2ff}
.h-kind[data-kind="model"]{background:#f2a33a26;color:#f2b45c}.iso[data-theme="light"] .h-kind[data-kind="model"]{color:#8a5300}
.h-kind[data-kind="keyword"]{background:#c792ea26;color:#c792ea}
.iso[data-theme="light"] .h-kind[data-kind="variable"],.iso[data-theme="light"] .h-kind[data-kind="parameter"]{color:#1f7a4d}
.iso[data-theme="light"] .h-kind[data-kind="function"],.iso[data-theme="light"] .h-kind[data-kind="class"]{color:#2b4fbf}
.iso[data-theme="light"] .h-kind[data-kind="keyword"]{color:#7a3e9d}
.CodeMirror-hints .h-head{list-style:none;padding:4px 9px 6px;font:600 11.5px Manrope,system-ui,sans-serif;color:var(--anatomy-muted);border-bottom:1px solid var(--line);margin-bottom:4px}
/* editor comforts */
.CodeMirror-matchingbracket{color:#4cc38a!important;background:#30a46c33;outline:1px solid #30a46c88;border-radius:2px;font-weight:700}
.CodeMirror-nonmatchingbracket{color:#ff6b6b!important;background:#e5484d33;border-radius:2px}
.cm-ok{color:#5fd49a!important}
.iso[data-theme="light"] .cm-ok{color:#1f8a55!important}
.cm-wrong,.cm-wrong *{color:#ff7074!important}.cm-wrong{text-shadow:0 0 12px #ff4d52;background:#ff4d5222;border-radius:3px;text-decoration:underline wavy #ff6b6b;text-decoration-skip-ink:none;text-underline-offset:4px}
.iso[data-theme="light"] .cm-wrong,.iso[data-theme="light"] .cm-wrong *{color:#c4161c!important}.iso[data-theme="light"] .cm-wrong{text-shadow:none;background:#e5484d24}
.desk[data-fx] .cm-fresh{animation:wrong .5s ease-out}@keyframes wrong{0%{background:#ff4d5299}100%{background:#ff4d5222}}
.desk-foot code{font:600 .95em var(--ui-mono)}
.CodeMirror-activeline-background{background:#ffffff08}
.iso[data-theme="light"] .CodeMirror-activeline-background{background:#00000006}
body.wide .app{grid-template-columns:200px minmax(0,.85fr) minmax(0,1.5fr)}
body.wide .CodeMirror,body.wide .CodeMirror-scroll{min-height:72vh;max-height:none}
/* solved pop-up */
#solved{border:0;border-radius:16px;padding:34px 30px 26px;max-width:min(440px,calc(100vw - 32px));background:var(--anatomy-card);color:var(--anatomy-text);text-align:center;box-shadow:0 30px 80px #0009,0 0 0 1px var(--line);overflow:hidden}
#solved::backdrop{background:#000a;backdrop-filter:blur(3px)}
#solved[open]{animation:pop .45s cubic-bezier(.2,1.4,.4,1)}
@keyframes pop{from{transform:scale(.8);opacity:0}to{transform:none;opacity:1}}
.solved-badge{width:64px;height:64px;margin:0 auto 10px;border-radius:50%;display:grid;place-items:center;background:#30a46c;color:#fff;font-size:34px;font-weight:800;line-height:1}
#solved h2{margin:0;font-size:30px;color:var(--anatomy-strong);font-weight:800}
#solved-title{margin:6px 0 2px;font-size:17px;font-weight:700;color:var(--anatomy-strong)}
#solved-count{margin:0 0 18px;font-size:14px;color:var(--anatomy-muted)}
#solved .bar{justify-content:center}
#confetti{position:absolute;inset:0;pointer-events:none}
#confetti i{position:absolute;top:-12px;left:var(--x);width:8px;height:13px;background:var(--c);border-radius:2px;transform:rotate(var(--r));animation:fall 1.6s var(--d) ease-in forwards}
@keyframes fall{to{transform:translateY(520px) rotate(calc(var(--r) + 540deg));opacity:.2}}
@media (max-width:1180px){body.wide .app{grid-template-columns:minmax(0,.8fr) minmax(0,1.4fr)}}
@media (max-width:820px){body.wide .app{grid-template-columns:minmax(0,1fr)}body.wide .CodeMirror,body.wide .CodeMirror-scroll{min-height:70vh}}
@media (prefers-reduced-motion:reduce){#solved[open]{animation:none}#confetti{display:none}}
.head-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#tutor{border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:var(--panel);display:grid;gap:8px}
.tutor-head{display:flex;align-items:baseline;gap:8px}
.tutor-head h5{margin:0;font-size:14px;color:var(--anatomy-strong)}
#tutor-model{font:12px var(--ui-mono);color:var(--anatomy-muted)}
button.link{margin-left:auto;background:none;border:0;color:var(--anatomy-muted);font:inherit;font-size:13px;cursor:pointer;min-height:32px}
.quick{display:flex;flex-wrap:wrap;gap:6px}
.quick .btn{min-height:36px;font-size:13px;padding:0 10px}
#tutor-log{display:grid;gap:8px;max-height:52vh;overflow:auto}
#tutor-log:empty{display:none}
.msg{padding:9px 11px;border-radius:8px;font-size:14px;line-height:1.55;overflow-wrap:anywhere}
.msg.user{background:var(--anatomy-face);color:var(--anatomy-strong);justify-self:end;max-width:92%}
.msg.assistant{border:1px solid var(--line)}
.msg p{margin:0 0 8px}.msg p:last-child{margin:0}
.msg ul,.msg ol{margin:4px 0 8px;padding-left:20px}
.msg pre{margin:6px 0;padding:8px 10px;border-radius:6px;background:var(--anatomy-face);overflow:auto;font-size:12.5px}
.msg code{font-size:12.5px}
.msg :not(pre)>code{background:var(--anatomy-face);padding:0 4px;border-radius:3px}
.caret{display:inline-block;width:7px;height:14px;background:var(--accent);vertical-align:-2px;margin-left:2px;animation:blink 1s steps(2) infinite}
@keyframes blink{50%{opacity:0}}
#tutor-off{margin:0;font-size:13px;color:var(--anatomy-muted)}
#tutor-form{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:end}
#tutor-q{width:100%;min-height:44px;resize:vertical;padding:9px 10px;border-radius:8px;border:1px solid var(--line);background:var(--anatomy-page);color:var(--anatomy-strong);font-family:inherit;font-size:16px;line-height:1.4}
#tutor-q:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
@media (prefers-reduced-motion:reduce){.caret{animation:none}}
.tabs{display:flex;gap:4px;margin-bottom:14px;border-bottom:1px solid var(--line)}
.tabs button{min-height:44px;padding:0 16px;border:0;border-bottom:3px solid transparent;background:none;color:var(--anatomy-text);font:inherit;font-weight:700;cursor:pointer;margin-bottom:-1px}
.tabs button[aria-selected="true"]{color:var(--anatomy-strong);border-bottom-color:var(--accent)}
.tabs button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
#pcount{font:600 12px var(--ui-mono);color:var(--anatomy-muted);margin-left:4px}
#task-list{display:grid;gap:10px}
.tcard{display:grid;grid-template-columns:auto 1fr auto;gap:4px 12px;align-items:baseline;padding:14px 16px;border:1px solid var(--line);border-radius:8px;background:var(--panel);text-decoration:none;color:inherit}
.tcard:hover{border-color:var(--anatomy-mid)}
.tcard:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.tcard b{color:var(--anatomy-strong);font-size:16px}
.t-br{display:inline-flex;gap:6px;margin:0 0 0 1px;font:800 14px/1 var(--ui-mono);white-space:nowrap}.t-br i{font-style:normal}
.tcard p{grid-column:2/-1;margin:0;font-size:14px;color:var(--anatomy-text)}
.tcard .tick{font-size:13px;font-weight:700;color:#30a46c}
.chip{display:inline-block;padding:2px 9px;border-radius:4px;font-size:12.5px;font-weight:700;background:var(--anatomy-face);color:var(--anatomy-strong);margin-right:6px}
.chip[data-level="Warm-up"]{background:#30a46c26;color:#4cc38a}.chip[data-level="Core"]{background:#ffd84a26;color:var(--accent)}.chip[data-level="Stretch"]{background:#e5484d26;color:#ff6b6b}
.iso[data-theme="light"] .chip[data-level="Warm-up"]{color:#1f7a4d}.iso[data-theme="light"] .chip[data-level="Core"]{color:#7a5c00}.iso[data-theme="light"] .chip[data-level="Stretch"]{color:#b4232a}
.chip.ok{background:#30a46c;color:#fff}
#task-view h2{margin:10px 0 6px;font-size:clamp(24px,2.6vw,32px);line-height:1.1;color:var(--anatomy-strong);font-weight:800}
#task-back{font-size:14px;color:var(--anatomy-muted)}
#task-view p{max-width:68ch;margin:8px 0}
#task-view .data,#task-view .sig{font-size:14.5px}
#task-view code{font-size:13.5px;background:var(--anatomy-face);padding:1px 6px;border-radius:4px;color:var(--anatomy-strong)}
#task-view details{margin-top:8px;border:1px solid var(--line);border-radius:8px;padding:8px 12px;background:var(--panel)}
#task-view summary{cursor:pointer;font-weight:700;color:var(--anatomy-strong);min-height:28px}
#tsolcode{margin:8px 0;padding:10px 12px;border-radius:6px;background:var(--anatomy-face);font-size:13px;overflow:auto;max-height:360px;color:var(--anatomy-strong)}
.btn.check{background:#30a46c;border-color:#30a46c;color:#fff}
#results{border:1px solid var(--line);border-radius:8px;padding:10px 12px;background:var(--panel)}
#results h4{margin:0 0 8px;font-size:15px;color:var(--anatomy-strong)}
#results[data-all] h4{color:#4cc38a}
.iso[data-theme="light"] #results[data-all] h4{color:#1f7a4d}
#results .err{color:var(--anatomy-red);font:13px var(--ui-mono)}
.trow{display:grid;grid-template-columns:22px minmax(0,1fr);gap:2px 8px;padding:6px 0;border-top:1px solid var(--line);font:12.5px/1.5 var(--ui-mono)}
.trow .mk{font-weight:700}.trow[data-ok] .mk{color:#30a46c}.trow:not([data-ok]) .mk{color:var(--anatomy-red)}
.trow div{overflow-wrap:anywhere}.trow span{color:var(--anatomy-muted)}
nav .prog{float:right;font:600 11.5px var(--ui-mono);color:var(--anatomy-muted);margin-left:6px}
nav a[aria-current] .prog{color:var(--accent-ink)}
nav .overall{margin:0 8px 14px;font-size:13px;color:var(--anatomy-muted)}
nav .overall b{color:var(--anatomy-strong)}
.lesson-head{margin-bottom:4px}
.lesson-head h2{margin:0;font-size:clamp(24px,2.6vw,34px);line-height:1.1;color:var(--anatomy-strong);font-weight:800}
#lbig{display:inline-block;margin:10px 0 0;padding:3px 10px;border-radius:4px;background:var(--accent);color:var(--accent-ink);font-weight:700;font-size:14px}
#lnote{margin:10px 0 0;max-width:68ch}
#machines{display:grid;grid-template-columns:minmax(0,1fr)}
#machines .iso-figure{margin:22px 0 4px}
.iso{--studio:radial-gradient(90% 75% at 46% 34%,#31445f 0,#1f2d42 46%,#131c2a 100%)}.iso[data-theme="light"]{--studio:radial-gradient(90% 75% at 46% 34%,#fbfdff 0,#e2ecf7 50%,#c9d9ea 100%)}
.iso-plate{padding:44px 14px 40px;box-shadow:0 0 0 1px var(--line);border-radius:12px;background:var(--studio)}
.iso-plate-corner{color:#a9b9cf;font-size:11.5px}.iso-plate-corner[data-corner="fig"],.iso-plate-corner[data-corner="readout"]{color:#e3ebf5}.iso[data-theme="light"] .iso-plate-corner{color:#4a5f7b}.iso[data-theme="light"] :is(.iso-plate-corner[data-corner="fig"],.iso-plate-corner[data-corner="readout"]){color:#1d2f47}
.iso-plate-corners{inset:14px 16px}
.iso-plate-corner[data-corner="hint"]{max-width:46%;overflow:hidden;text-overflow:ellipsis}
.iso-plate-corner[data-corner="readout"]{max-width:52%;overflow:hidden;text-overflow:ellipsis}
.iso-legend{font-size:13px}
.empty{margin-top:28px;padding:40px 20px;border:1px dashed var(--line);border-radius:8px;text-align:center;color:var(--anatomy-muted)}
.side{padding:16px clamp(14px,2vw,22px) 60px;display:flex;flex-direction:column;gap:12px;position:sticky;top:0;align-self:start;max-height:100vh;overflow:auto}
.side>*{flex:none}
.bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.btn{min-height:40px;padding:0 14px;border-radius:8px;border:1px solid var(--line);background:var(--panel);color:var(--anatomy-strong);cursor:pointer;font-weight:600}
.btn:hover{border-color:var(--anatomy-mid)}
.btn:focus-visible,select:focus-visible,input:focus-visible,nav a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.btn.primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.btn:disabled{opacity:.6;cursor:progress}
#pystatus{font-size:12.5px;color:var(--anatomy-muted);margin-left:auto}
#pystatus[data-kind="ready"]::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:#30a46c;margin-right:6px}
#pystatus[data-kind="error"]{color:var(--anatomy-red)}
#edited{font-size:12.5px;color:var(--accent);font-weight:600}
.iso[data-theme="light"] #edited{color:#8a6a00}
.editor{border:1px solid var(--line);border-radius:8px;overflow:hidden;background:var(--panel)}
#code{width:100%;min-height:min(420px,60vh);border:0;padding:12px;background:var(--panel);color:var(--anatomy-strong);font:14px/1.55 var(--ui-mono);resize:vertical}
.CodeMirror{height:auto;min-height:min(420px,60vh);max-height:72vh;font:13.5px/1.6 var(--ui-mono);background:var(--panel);color:var(--anatomy-strong)}
.CodeMirror-scroll{min-height:min(420px,60vh);max-height:72vh}
.CodeMirror-gutters{background:var(--panel);border-right:1px solid var(--line)}
.CodeMirror-linenumber{color:var(--anatomy-muted)}
.CodeMirror-cursor{border-left:2px solid var(--accent)}
.CodeMirror-selected,.CodeMirror-focused .CodeMirror-selected{background:#ffd84a33}
.cm-now{background:#ffd84a2e;box-shadow:inset 3px 0 0 var(--accent)}
.cm-was{background:#ffffff0a}
.iso[data-theme="light"] .cm-now{background:#ffd84a66}
.iso[data-theme="light"] .cm-was{background:#0000000a}
.cm-s-default .cm-keyword{color:#c792ea}.cm-s-default .cm-def{color:#82aaff}.cm-s-default .cm-string{color:#c3e88d}.cm-s-default .cm-number{color:#f78c6c}.cm-s-default .cm-comment{color:#7c7c7c;font-style:italic}.cm-s-default .cm-builtin{color:#ffcb6b}.cm-s-default .cm-variable-2{color:#eeffff}.cm-s-default .cm-operator{color:#89ddff}.cm-s-default .cm-property{color:#b2ccd6}
.iso[data-theme="light"] .cm-s-default .cm-keyword{color:#7a3e9d}.iso[data-theme="light"] .cm-s-default .cm-def{color:#1f5fbf}.iso[data-theme="light"] .cm-s-default .cm-string{color:#3d7a1f}.iso[data-theme="light"] .cm-s-default .cm-number{color:#b5521f}.iso[data-theme="light"] .cm-s-default .cm-builtin{color:#8a5a00}.iso[data-theme="light"] .cm-s-default .cm-variable-2{color:#18181a}.iso[data-theme="light"] .cm-s-default .cm-operator{color:#0b6e8a}.iso[data-theme="light"] .cm-s-default .cm-property{color:#3b5563}
.transport{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.transport .btn{min-width:44px;min-height:44px;padding:0 12px}
#play{min-width:76px}
#scrub{flex:1 1 140px;accent-color:var(--accent);min-height:44px}
#stepno{font:12.5px var(--ui-mono);color:var(--anatomy-muted);min-width:96px;text-align:right}
#speed{min-height:44px}
#now{font-size:14px;padding:10px 12px;border-radius:8px;background:var(--anatomy-face);color:var(--anatomy-strong);display:grid;gap:4px}
#now .x{color:var(--anatomy-red);font-weight:600}
#err{padding:10px 12px;border-radius:8px;border:1px solid var(--anatomy-red);color:var(--anatomy-red);font:13px var(--ui-mono)}
h5{margin:4px 0 0;font-size:12px;font-weight:700;color:var(--anatomy-muted)}
#vars{display:grid;gap:8px}
.frame{border:1px solid var(--line);border-radius:8px;padding:8px 10px;background:var(--panel)}
.frame.cur{border-color:var(--anatomy-mid)}
.frame h4{margin:0 0 4px;font:600 12.5px var(--ui-mono);color:var(--anatomy-muted)}
.var{display:grid;grid-template-columns:minmax(60px,auto) 1fr;gap:10px;padding:2px 4px;border-radius:4px;font-size:13px;align-items:baseline}
.var .vn{font:600 13px var(--ui-mono);color:var(--anatomy-strong)}
.var code{overflow-wrap:anywhere;color:var(--anatomy-text)}
.var.chg{background:#ffd84a22}
.var.chg code{color:var(--anatomy-strong)}
.var.none{display:block;color:var(--anatomy-muted)}
#outwrap pre{margin:0;padding:10px 12px;border-radius:8px;background:#0a0a0a;color:#e6e6e6;font-size:13px;white-space:pre-wrap;max-height:160px;overflow:auto;border:1px solid var(--line)}
.iso[data-theme="light"] #outwrap pre{background:#18181a;color:#f2f2ef}
details.help{font-size:13.5px;border-top:1px solid var(--line);padding-top:10px}
details.help summary{cursor:pointer;font-weight:700;color:var(--anatomy-strong);min-height:32px}
details.help code{font-size:12.5px;background:var(--anatomy-face);padding:1px 5px;border-radius:4px}
details.help ul{padding-left:18px;margin:6px 0}
kbd{font:12px var(--ui-mono);border:1px solid var(--line);border-bottom-width:2px;border-radius:4px;padding:0 5px}
@media (max-width:1180px){.app{grid-template-columns:minmax(0,1.2fr) minmax(320px,1fr)}nav{display:none}#pick{display:block}}
@media (max-width:820px){.app{grid-template-columns:minmax(0,1fr)}.side{position:static;max-height:none}.stage{border-right:0;padding-bottom:12px}.CodeMirror,.CodeMirror-scroll{min-height:320px;max-height:60vh}body{padding-bottom:84px}.transport{position:fixed;left:0;right:0;bottom:0;z-index:20;padding:8px 12px calc(8px + env(safe-area-inset-bottom));background:var(--anatomy-page);border-top:1px solid var(--line);flex-wrap:nowrap}#scrub{flex:1 1 60px}#stepno,#speed{display:none}.transport .btn{min-width:42px;padding:0 8px}}
@media (max-width:560px){.iso-plate-corner[data-corner="hint"]{display:none}.iso-plate-corner[data-corner="readout"]{max-width:100%}}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto}}
`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Python DSA bench</title>
<meta name="claude:search" content="Learn Python from zero, then data structures and algorithms, by watching code move small isometric machines. 31 Python lessons, ten of them on objects and classes, have you predict each line before it runs, a daily warm-up brings back what you missed, and six projects take you from an empty page to a whole program. 28 lessons on sorting, trees, graphs and dynamic programming follow, with practice tasks, checks and a tutor. Then 19 lessons on data analytics with pandas and matplotlib, a drag-and-drop chart lab, three data projects, and eight lessons on models that learn: neighbours, decision trees, gradient descent, k-means and scikit-learn. Similar to Python Tutor.">
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#0b0b0b">
<link rel="icon" type="image/png" href="icons/favicon-64.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="DSA bench">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:ital,wght@0,400;0,600;0,700;1,400&family=Manrope:wght@400;600;700;800&display=swap">
<link rel="stylesheet" href="${CM}/codemirror.min.css">
<link rel="stylesheet" href="${CM}/addon/hint/show-hint.min.css">
<style>${ISO_CSS}${CSS}${read("projects.css")}${read("menu.css")}${read("typing.css")}${read("home.css")}${read("data.css")}${read("hands.css")}</style>
</head>
<body class="iso" data-theme="dark">
${LIGHTS}
<script>try{if(localStorage.getItem("dsa-bench:menu")==="folded")document.body.classList.add("folded")}catch{}</script>
<header class="top">
  <div class="top-name"><button id="fold" aria-controls="nav" aria-expanded="true" aria-label="Hide the lesson menu" title="Hide the lesson menu"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M9.5 4.5v15"/><path class="f-on" d="M5.6 8.5h1.6M5.6 11.5h1.6M5.6 14.5h1.6" stroke-linecap="round"/></svg></button><a class="brand" href="#home"><svg viewBox="0 0 28 28" aria-hidden="true"><path fill="#ffd84a" d="M14 2 26 8.500v11L14 26 2 19.500v-11Z"/><path fill="#e0a800" d="M14 14.500 26 8.500v11L14 26Z"/><path fill="#17130a" d="m7.500 11.600 4.600 5-4.600 1.500v-2l1.800-.6-1.800-2ZM16 18.700l4.500-2.300v1.900L16 20.600Z"/></svg>Python DSA bench</a></div>
  <div id="tabs" role="navigation" aria-label="Main"><a href="#home" data-tab="home">Home</a><a href="#python" data-tab="python">Python</a><a href="#projects" data-tab="projects">Projects</a><a href="#dsa" data-tab="dsa">Algorithms</a><a href="#data" data-tab="data">Data</a><a href="#warmup" data-tab="warmup" id="warm-link"><svg viewBox="0 0 13 17" aria-hidden="true"><path fill="#f2542d" d="M6.6 0C7 4 12.5 6 12.5 11a6 6 0 0 1-12 0C.5 8 2.600 6.600 3 4.500c1 .8 1.600 1.700 1.700 2.700C6 5.500 6.900 3 6.600 0Z"/><path fill="#ffd84a" d="M6.700 8c.2 2 2.600 2.700 2.600 5a2.800 2.800 0 0 1-5.600 0c0-1.500 1-2.100 1.300-3.200.6.400.8.900.8 1.400C6.500 10.300 6.900 9.200 6.700 8Z"/></svg>Warm-up</a></div>
  <div class="head-actions"><select id="pick" aria-label="Choose a lesson"></select><button class="btn" id="install" hidden>Install app</button><button class="btn" id="ask-tutor">Ask the tutor</button></div>
</header>
<p id="fetching" role="status">Loading…</p>
<div class="app">
  <nav id="nav" aria-label="Lessons"></nav>
  <main id="hub" hidden></main>
  <main id="course" hidden><header id="c-head"></header><div id="c-beats" role="group" aria-label="Steps of this lesson"></div><div id="c-body"></div></main>
  <main id="warm" hidden><header id="w-head"></header><div class="w-two"><div id="w-body"></div><aside id="w-side" aria-label="Your tea urn"></aside></div></main>
  <main id="project" hidden><header id="p-head"></header><div id="p-steps" role="group" aria-label="Versions of this program"></div><div id="p-body"></div></main>
  <main id="data" hidden></main>
  <main class="stage">
    <div class="tabs" role="tablist" aria-label="Lesson or practice">
      <button role="tab" id="tab-learn" aria-selected="true">Lesson</button>
      <button role="tab" id="tab-practice" aria-selected="false">Practice <span id="pcount"></span></button>
    </div>
    <div class="lesson-head" id="learn-pane"><h2 id="ltitle">Loading…</h2><p id="lbig"></p><p id="lnote"></p></div>
    <div id="practice-pane" hidden>
      <div id="task-list"></div>
      <article id="task-view" hidden>
        <a id="task-back" href="#">← All practice for this topic</a>
        <h2 id="ttitle"></h2>
        <p class="chips"><span id="tlevel" class="chip"></span><span id="tsolved" class="chip ok" hidden>Solved</span></p>
        <p id="tprompt"></p>
        <p class="data"><b>Dataset</b> <span id="tdata"></span></p>
        <p class="sig" id="tsig"></p>
        <details id="thint"><summary>Hint</summary><p id="thinttext"></p></details>
        <details id="tsol"><summary>Reference solution</summary><pre id="tsolcode"></pre><div class="bar"><button class="btn" id="tsolload">Load into editor</button><button class="btn" id="tsolcopy">Copy</button></div></details>
      </article>
    </div>
    <div id="machines"></div>
    <article id="lesson-body" aria-label="Lesson notes"></article>
  </main>
  <aside class="side" aria-label="Code and controls">
    <div class="bar">
      <button class="btn primary" id="run" title="Run (Ctrl/Cmd + Enter)">Run</button>
      <button class="btn check" id="check" hidden title="Check against the tests (Ctrl/Cmd + Shift + Enter)">Check answer</button>
      <button class="btn" id="reset" hidden>Reset code</button>
      <span id="edited" hidden>Edited · press Run</span>
      <span id="pystatus" data-kind="idle">Lessons play instantly · Python loads for your edits</span>
    </div>
    <div class="editor"><textarea id="code" spellcheck="false" aria-label="Python code"></textarea></div>
    <div id="err" hidden></div>
    <section id="results" hidden aria-live="polite"></section>
    <div class="transport" role="group" aria-label="Step through the code">
      <button class="btn" id="first" aria-label="First step">|◀</button>
      <button class="btn" id="prev" aria-label="Previous step">◀</button>
      <button class="btn primary" id="play" aria-pressed="false">Play</button>
      <button class="btn" id="next" aria-label="Next step">▶</button>
      <button class="btn" id="last" aria-label="Last step">▶|</button>
      <input type="range" id="scrub" min="0" max="0" value="0" aria-label="Step">
      <select id="speed" aria-label="Speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select>
      <span id="stepno"></span>
    </div>
    <div id="now" aria-live="polite"></div>
    <h5>Variables</h5>
    <div id="vars"></div>
    <div id="outwrap"><h5>Output</h5><pre id="out"></pre></div>
    <section id="tutor" aria-label="AI tutor">
      <div class="tutor-head"><h5>Tutor</h5><span id="tutor-model"></span><button class="link" id="tutor-clear">Clear</button></div>
      <div class="quick"><button class="btn" data-ask="concept">Explain this topic</button><button class="btn" data-ask="step">Explain this step</button><button class="btn" data-ask="debug">Why isn't my code working?</button></div>
      <div id="tutor-log" aria-live="polite"></div>
      <p id="tutor-off" hidden></p>
      <form id="tutor-form"><textarea id="tutor-q" rows="2" placeholder="Ask about this topic or your code. Enter sends, Shift+Enter for a new line."></textarea><button class="btn primary" id="tutor-send">Ask</button></form>
    </section>
    <details class="help">
      <summary>How to choose what gets drawn</summary>
      <p>The bench guesses from your variables: lists become a gauge-block rack, <code>deque</code> a conveyor, dicts and sets a card-file cabinet, objects with <code>.next</code> rail cars, objects with <code>.left</code>/<code>.right</code> a pegboard tree, and recursion shows the call stack. To pick exactly, add a comment line:</p>
      <ul>
        <li><code># viz: array(nums; i, j)</code> list with index carriages</li>
        <li><code># viz: stack(stack) queue(q) hash(seen)</code></li>
        <li><code># viz: linked(head) tree(root) heap(h)</code></li>
        <li><code># viz: graph(graph) grid(dp; r, c)</code></li>
      </ul>
      <p>Keys: <kbd>←</kbd> <kbd>→</kbd> step, <kbd>Space</kbd> play, <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Enter</kbd> run. Programs stop after 1,500 steps.</p>
    </details>
  </aside>
</div>
<dialog id="solved" aria-labelledby="solved-head">
  <div id="confetti" aria-hidden="true"></div>
  <p class="solved-badge" aria-hidden="true">✓</p>
  <h2 id="solved-head">Solved!</h2>
  <p id="solved-title"></p>
  <p id="solved-count"></p>
  <div class="bar"><button class="btn primary" id="solved-next"></button><button class="btn" id="solved-stay">Keep practising here</button></div>
</dialog>
<script src="${CM}/codemirror.min.js"></script>
<script src="${CM}/mode/python/python.min.js"></script>
<script src="${CM}/addon/edit/matchbrackets.min.js"></script>
<script src="${CM}/addon/edit/closebrackets.min.js"></script>
<script src="${CM}/addon/selection/active-line.min.js"></script>
<script src="${CM}/addon/hint/show-hint.min.js"></script>
<script type="module">
${kitScript().replace(/<\/script/gi, "<\\/script")}
{
const PACKS = null;
const LESSONS = ${J(LESSONS.map((l) => ({ ...l, notes: NOTES[l.id] || null })))};
const TRACES = ${J(traces)};
const TASKS = ${J(practice)};
const COURSE = ${J(COURSE)};
const TRACER = ${J(TRACER)};
const WARM = ${J(warmup.cards)};
const STAND = ${J(warmStand())};
const PROJECTS = ${J(projects.projects)};
const DATA = ${J(dataSet.lessons)};
const REPORTS = ${J(REPORT_LIST)};
const TWINS = ${J(dataSet.twins)};
const DFILES = ${J(dataSet.files)};
const DATA_ALL = ${J(DATA_NAMES)};
const DATATRACE = ${J([DATATRACE])};
${read("packs.js")}
${MACHINES}
${read("course-quiz.js")}
${read("works.js")}
${read("bench.js")}
${read("course.js")}
${read("warm-plan.js")}
${read("warm.js")}
${read("project-live.js")}
${read("projects.js")}
const TILL_VIEW = "640 384";
${read("rack.js")}
${read("lab-core.js")}
${read("data.js")}
${read("models.js")}
${read("tryit.js")}
${read("trylearn.js")}
${read("trymore.js")}
${read("learn-core.js")}
${read("kit-machines.js")}
${read("reports.js")}
${read("lab.js")}
${read("hands-core.js")}
${read("hands-more.js")}
${read("hands-codes.js")}
${read("hands-stage.js")}
${read("hands-robots.js")}
${read("hands-bench.js")}
${read("hands.js")}
${read("hands-brackets.js")}
${read("hands-cheats.js")}
${read("onward.js")}
${read("home.js")}
${read("app.js")}
${read("lesson-view.js")}
${read("names.js")}
${read("typing.js")}
${read("editor.js")}
${read("autocomplete.js")}
${read("kinds.js")}
${read("brackets.js")}
${read("data-words.js")}
${read("data-kinds.js")}
${read("learn-kinds.js")}
${read("tutor.js")}
}
</script>
</body>
</html>
`;

writeFileSync(join(HERE, "index.html"), html);
// dist/: the hosted app. Its home screen is made here from the page's own code, so it shows before any script arrives.
{
  const from = (src, args, give) => new Function(...Object.keys(args), `${src}\nreturn ${give};`)(...Object.values(args));
  const box = {}, esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const course = read("course.js"), line = (a, b) => course.slice(course.indexOf(a), course.indexOf(b));
  const { paint, say } = from(line("const say =", "const codeBlock"), { esc }, "{ paint, say }");
  const courseOf = (id) => COURSE.find((c) => c.id === id);
  const home = from(read("reports.js").slice(read("reports.js").indexOf("const reportCards")) + read("hands-core.js") + "\nconst handsDone = () => 0, hideHands = () => {};\n" + read("onward.js") + read("home.js"), { esc, say, paint, courseOf, COURSE, LESSONS, TASKS: practice, PROJECTS: projects.projects, TILL_VIEW: "640 384", DATA: dataSet.lessons, REPORTS: REPORT_LIST, DS: { w: 640, h: 420 }, dataEarned: () => false, dataDone: () => [], anyData: () => false, reportDone: () => false, cellsDone: () => 0, isData: () => false, dsaTasks: () => [], DSTEPS: [1, 2, 3, 4], beatsDone: () => [], habitEarned: () => false, projectDone: () => false, versionsDone: () => 0, warmLessons: () => [], tasksOf: () => [], state: { solved: new Set() }, $: () => box, document: {}, localStorage: { getItem: () => null }, still: {} }, "() => { hub.till = { total: 0 }; tellTill(null, -1); return homePage(); }")();
  const rigs = projectRigs(), T = rigs.till;
  const drawTill = from(`${kitScript()}\n{\n${MACHINES}\n${read("project-live.js")}\nvar give = drawTill;\n}`, {}, "give");
  ship({
    here: HERE, html, rigs, homeHtml: home.replace('id="h-code" aria-live="polite"></ol>', `id="h-code" aria-live="polite">${box.innerHTML}</ol>`),
    tillRest: drawTill({ ...T, printerFront: "\u0001", front: "\u0002" }, { drawer: 0, shown: "0", fresh: false, lines: [], goods: [] }),
    data: { LESSONS: LESSONS.map((l) => ({ ...l, notes: NOTES[l.id] || null })), TASKS: practice, COURSE, TRACES: traces, TRACER, WARM: warmup.cards, STAND: warmStand(), PROJECTS: projects.projects, DATA: dataSet.lessons, REPORTS: REPORT_LIST, TWINS: dataSet.twins, DFILES: dataSet.files, DATATRACE: [DATATRACE], DATA_ALL: DATA_NAMES },
    cssLibs: ["codemirror.min.css", "addon/hint/show-hint.min.css"].map((f) => `${CM}/${f}`),
    libs: ["codemirror.min.js", "mode/python/python.min.js", "addon/edit/matchbrackets.min.js", "addon/edit/closebrackets.min.js", "addon/selection/active-line.min.js", "addon/hint/show-hint.min.js"].map((f) => `${CM}/${f}`),
  });
}
console.log("wrote index.html", (html.length / 1024).toFixed(0) + " KB,", LESSONS.length, "lessons,", practice.length, "tasks; task-traces.json", (JSON.stringify(taskTraces).length / 1024).toFixed(0) + " KB");
execFileSync(process.execPath, ["--check", join(HERE, "dist", "app.js")], { stdio: "inherit" }); // stops the deploy if two files use one name
