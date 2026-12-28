// "Learn it by hand" writes Python for the learner. Every line it can write, and every answer it expects, is run here first.
import { readFileSync } from "node:fs"; import { join } from "node:path"; import { pythonJobs } from "./python.mjs";
export async function checkHands(here) {
  const K = new Function(`${readFileSync(join(here, "hands-core.js"), "utf8")}\n${readFileSync(join(here, "hands-more.js"), "utf8")}\n${readFileSync(join(here, "hands-codes.js"), "utf8")}\nreturn { BRACKETS, BR_MAKE, BR_USE, BR_SETUP, BR_LOOP, BR_FIX, putBrackets, SHELF3, ORDERS3, ROBOT, CHARGE, GIVE, OB_BLANK, OB_CREW, obHand, OB_TEAM, OB_WHO, OB_FACTS, OB_FAMILY, OB_CLIMB, OB_CREW5, OB_CREW5B, OB_LOOP, teamLine, teamRun, sayProgram, listText, dictText, pyLit, shelfMove, reachPlace, FILL_WANT, REACH, CHANGES, LOOP_SHELF, LOOP_CODE, beLoop, billCode, billRun, PRICE, LABEL_WANT, DICT_ASKS, ORDERS, COUNT_CODE, countLine, countOne, CHOOSE, SAY, judgeSay };`)();
  const problems = [], jobs = [], tests = [], add = (name, code, test) => { jobs.push(code); tests.push([name, test]); };
  const outOf = (t) => t.steps.reduce((o, s) => s.o ?? o, "").trimEnd(), same = (name, a, b) => { if (a !== b) problems.push(`hands ${name}: the page says ${a}, Python says ${b}`); };
  // the shelf: long walks of random moves, printed after every one
  let seed = 7; const rnd = (n) => (seed = (seed * 16807) % 2147483647) % n, foods = ["chai", "samosa", "mandazi", "chapati", "juice", "mango"];
  for (let w = 0; w < 40; w++) {
    let list = foods.slice(0, rnd(4) + 1); const lines = [`shelf = ${K.listText(list)}`], want = [];
    for (let i = 0; i < 9; i++) {
      const op = ["append", "pop", "out", "swap", "in"][list.length ? rnd(5) : 0], f = foods[rnd(6)], at = list.length ? rnd(list.length) : 0;
      const m = K.shelfMove(list, op === "append" ? [op, f] : op === "pop" ? [op] : op === "out" ? [op, at] : [op, at, f]); list = m.list; lines.push(m.line, "print(shelf)"); want.push(K.listText(list).replaceAll('"', "'"));
    }
    add(`shelf ${w}`, lines.join("\n"), (t) => same(`shelf ${w}`, want.join("\n"), outOf(t)));
  }
  for (const i of [...K.REACH.asks, -2, -4, -5, 2, 9]) add(`reach ${i}`, `shelf = ${K.listText(K.REACH.shelf)}\nprint(shelf[${i}])`, (t) => { const k = K.reachPlace(K.REACH.shelf.length, i); same(`shelf[${i}]`, k === null ? "IndexError" : K.REACH.shelf[k], t.error ? t.error.split(" ")[0] : outOf(t)); });
  for (const c of K.CHANGES) { const n = c.from.length, moves = [["append"], ["pop"], ...c.from.flatMap((_, i) => [["out", i], ...foods.flatMap((f) => [["swap", i, f], ["in", i, f]])])]; if (!moves.some((m) => m[0] !== "append" && String(K.shelfMove(c.from, m).list) === String(c.want))) problems.push(`hands: ${c.say} needs more than one move (${n})`); }
  // the loop: the lines Python really runs, in order
  add("be", K.LOOP_CODE.join("\n"), (t) => same("be the loop", [1, ...K.beLoop(K.LOOP_SHELF.length).filter((x) => x.ask === "line").map((x) => x.want)].join(), t.steps.filter((s) => s.e === "line").map((s) => s.l).join()));
  for (let b = 0; b < 8; b++) {
    const where = { zero: !!(b & 1), add: !!(b & 2), show: !!(b & 4) }, r = K.billRun(where);
    add(`bill ${b}`, r.code.join("\n"), (t) => { if (r.error) return same(`bill ${b}`, "IndentationError", String(t.error).split(" ")[0]); same(`bill ${b}`, r.paper.join("\n"), outOf(t)); same(`bill ${b} lines`, r.steps.map((s) => s[0]).join(), t.steps.filter((s) => s.e === "line").map((s) => s.l).join()); });
  }
  // the drawers
  const price = `price = ${K.dictText(K.PRICE)}`;
  add("label", `price = {}\n${[...K.LABEL_WANT, ["chai", 35]].map(([k, v]) => `price["${k}"] = ${v}`).join("\n")}\nprint(price)`, (t) => same("label", K.dictText(K.PRICE).replaceAll('"', "'"), outOf(t)));
  for (const a of K.DICT_ASKS) add(a.ask, `${price}\nprint(${a.ask})`, (t) => same(a.ask, a.open ? String(K.PRICE.find(([k]) => k === a.open)[1]) : a.ans === "error" ? "KeyError" : a.ans, t.error ? t.error.split(" ")[0] : outOf(t)));
  let d = []; const hand = ["count = {}"]; for (const f of K.ORDERS) { hand.push(K.countLine(d, f)); d = K.countOne(d, f); } const counted = K.dictText(d).replaceAll('"', "'");
  add("count by hand", hand.join("\n") + "\nprint(count)", (t) => same("count by hand", counted, outOf(t))); add("count loop", K.COUNT_CODE.join("\n") + "\nprint(count)", (t) => same("count loop", counted, outOf(t)));
  for (const c of K.CHOOSE) { const name = /^\w+/.exec(c.line)[0]; if (c.a === "loop") add(c.q, `${c.line.split(" in ")[1].slice(0, -1)} = ${K.listText(c.shelf)}\n${c.line}\n    print(${c.go})`, (t) => same(c.q, c.shelf.join("\n"), outOf(t))); else add(c.q, `${name} = ${c.shelf ? K.listText(c.shelf) : K.dictText(c.drawers)}\nprint(${c.line})`, (t) => same(c.q, String(c.shelf ? c.shelf[c.at] : c.drawers.find(([k]) => k === c.open)[1]), outOf(t))); }
  // brackets: every one of the four choices in every place, and what the page says it does
  const errOf = (t) => (t.error ? /^\w+/.exec(t.error)[0] : ""), judge = (name, says, want, rightOut) => (t) => { const e = errOf(t), o = outOf(t); if (says === "same" || says === "other") { if (e || (o === rightOut()) !== (says === "same")) problems.push(`hands ${name}: said ${says}, Python ${e || o}`); } else if (says === "bag" ? e : e !== says) problems.push(`hands ${name}: said ${says}, Python says ${e || "no error"}`); };
  const sockets = (name, c, head, tail, choices) => {
    const n = c.code.join("").split("«").length - 1, want = [].concat(c.want), no = Array.isArray(c.no) ? c.no : [c.no]; if (n !== want.length || no.length !== n) problems.push(`hands ${name}: ${n} places, ${want.length} answers`); let right = "";
    const prog = (picks) => [...head, ...K.putBrackets(c.code, picks), ...tail].join("\n");
    add(name, prog(want), (t) => { right = outOf(t); if (t.error) problems.push(`hands ${name}: the right one stops with ${t.error}`); if (c.out && ![].concat(c.out).every((x) => right.includes(x))) problems.push(`hands ${name}: prints ${right}`); });
    want.forEach((w, i) => { for (const b of choices) if (b !== w) { const said = no[i][b]; if (!said || !said[1]) { problems.push(`hands ${name}: nothing to say about ${b || "no brackets"} in place ${i + 1}`); continue; } add(name, prog(want.map((x, j) => (j === i ? b : x))), judge(`${name} place ${i + 1} with ${b || "none"}`, said[0], w, () => right)); } });
  };
  const three = K.BRACKETS.slice(0, 3), show = (c) => (c.want[0] === "[]" && / = \d/.test(c.code[0]) ? ["print(price)"] : /^(print|shelf\.append)/.test(c.code[0]) ? [] : []);
  for (const c of K.BR_MAKE) sockets(`make ${c.say}`, c, [], [c.then], three);
  for (const c of K.BR_USE) sockets(`use ${c.say}`, { ...c, out: c.code[0].startsWith("len") ? undefined : c.out }, K.BR_SETUP, show(c), three);
  for (const c of K.BR_LOOP) sockets(`loop ${c.name}`, c, [], [], K.BRACKETS);
  add("use len", [...K.BR_SETUP, "print(len(shelf))"].join("\n"), (t) => same("len", "3", outOf(t)));
  for (const c of K.BR_FIX) {
    const good = c.has.map((b, i) => (i === c.bad ? c.want : b)); add("fix", K.putBrackets(c.code, c.has).join("\n"), (t) => { if (c.error ? !String(t.error).endsWith(c.error) : t.error || outOf(t) !== c.out) problems.push(`hands fix: said ${c.error || c.out}, Python says ${t.error || outOf(t)}`); });
    add("fix", K.putBrackets(c.code, good).join("\n"), (t) => { if (t.error) problems.push(`hands fix: still stops, ${t.error}`); });
    c.has.forEach((b, i) => { if (i !== c.bad) for (const x of K.BRACKETS) if (x !== b) add("fix", K.putBrackets(c.code, c.has.map((y, j) => (j === i ? x : y))).join("\n"), (t) => { if (!t.error && !c.error && outOf(t) === "chai\nsamosa\nmandazi") problems.push("hands fix: another bracket fixes it too"); }); });
  }
  // objects: each robot's facts after each line, the blueprint Python uses, and the loop line by line
  const powers = (crew) => `print(${crew.map(([t]) => `${t}.power`).join(", ")})`, built = (crew) => crew.flatMap(([t, n, p]) => [`${t} = Robot("${n}")`, ...(p === undefined ? [] : [`${t}.power = ${p}`])]), whole = [...K.ROBOT, ...K.CHARGE, ...K.GIVE];
  add("build by hand", [...K.OB_BLANK, ...K.OB_CREW.flatMap(([t, n]) => K.obHand(t, n)), "print(pip.name, pip.power, zed.name, zed.power)"].join("\n"), (t) => same("build by hand", "Pip 3 Zed 3", outOf(t)));
  add("build", [...K.ROBOT, ...built(K.OB_CREW), "print(pip.name, pip.power, zed.name, zed.power)"].join("\n"), (t) => same("build", "Pip 3 Zed 3", outOf(t)));
  { const now = Object.fromEntries(K.OB_TEAM.map(([t, , p]) => [t, p])), lines = [...whole, ...built(K.OB_TEAM)], want = []; for (const w of K.OB_WHO) { for (const b in w.by) now[b] += w.by[b]; lines.push(w.call, powers(K.OB_TEAM)); want.push(Object.values(now).join(" ")); const [, a, b] = /^(\w+)\.\w+\((\w*)\)/.exec(w.call); if (a !== w.self || (b || undefined) !== w.other) problems.push(`hands: ${w.call} says self is ${w.self}`); } add("who", lines.join("\n"), (t) => same("who is self", want.join("\n"), outOf(t))); }
  for (const c of K.OB_FACTS) { sockets(`fact ${c.say}`, { ...c, out: undefined }, [...whole, ...built(K.OB_CREW)], [], K.BRACKETS); const line = K.putBrackets(c.code, [c.want])[0]; if (c.out) add(c.say, [...whole, ...built(K.OB_CREW), `print(${line})`].join("\n"), (t) => same(c.say, c.out, outOf(t))); else { const now = { pip: 3, zed: 3 }; for (const b in c.by || {}) now[b] += c.by[b]; add(c.say, [...whole, ...built(K.OB_CREW), line, "print(pip.power, zed.power)"].join("\n"), (t) => same(c.say, `${now.pip} ${now.zed}`, outOf(t))); } }
  for (const c of K.OB_CLIMB) add(c.ask, [...K.OB_FAMILY, `print(type(${c.bot}).${c.ask.split(".")[1].replace("()", "")}.__qualname__.split(".")[0])`, c.ask].join("\n"), (t) => same(c.ask, c.who || "AttributeError", c.who ? outOf(t) : errOf(t)));
  for (const crew of [K.OB_CREW5, K.OB_CREW5B]) { const head = [...K.ROBOT, ...K.CHARGE, ...built(crew), K.teamLine(crew)], run = K.teamRun(crew); add("team", [...head, ...K.OB_LOOP, powers(crew)].join("\n"), (t) => { same("team", run.at(-1)[2].join(" "), outOf(t)); same("team lines", run.map((x) => x[0]).join(), t.steps.filter((s) => s.e === "line" && s.l > head.length && s.l <= head.length + 3).map((s) => s.l - head.length).join()); }); }
  // say it: the model answer passes, an empty page and the usual mistakes don't
  const says = [];
  for (const [id, list] of Object.entries(K.SAY)) list.forEach((task, n) => { for (const [code, ok] of [[task.sol, true], ["", false], ...task.no.map((c) => [c, false])]) { const at = jobs.length; for (const k of [0, 1]) { add(`${id} ${n + 1}`, K.sayProgram(task, k, code), () => {}); add(`${id} ${n + 1}`, K.sayProgram(task, k, task.sol), () => {}); } says.push({ task, code, ok, at, name: `${id} ${n + 1}` }); } });
  const PY = `import sys, json\nsys.path.insert(0, ${JSON.stringify(here)})\nimport tracer\nprint(json.dumps([json.loads(tracer.run_trace(c, True)) for c in json.load(sys.stdin)]))`;
  const got = await pythonJobs(["-I", "-c", PY], jobs); got.forEach((t, i) => tests[i][1](t));
  for (const s of says) { const v = K.judgeSay(s.task, [got[s.at], got[s.at + 2]], [got[s.at + 1], got[s.at + 3]]); if (v.ok !== s.ok) problems.push(`hands ${s.name}: ${JSON.stringify(s.code)} ${s.ok ? `should pass: ${JSON.stringify(v)}` : "should not pass"}`); }
  return { problems, count: jobs.length, programs: jobs };
}
if (process.argv[1].endsWith("check-hands.mjs")) { const r = await checkHands(new URL(".", import.meta.url).pathname.replace(/\/$/, "")); console.log(r.count, "programs", r.problems.join("\n") || "all true"); }
