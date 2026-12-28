// "Do it by hand": the rounds on brackets and on objects. Inlined after hands.js.
// Three shapes, three colours, everywhere: [ ] blue, { } pink, ( ) yellow.
const brName = (b) => (b ? `\`${BR_NAME[b]}\`` : "no brackets"), brAloud = { "[]": "Square brackets", "{}": "Curly brackets", "()": "Round brackets", "": "No brackets" };
const brButton = (b) => `<button class="btn hd-br" data-a="br" data-v="${b}" aria-label="${brAloud[b]}">${b ? `<code data-b="${b}">${BR_NAME[b]}</code>` : "No brackets"}</button>`;
const brCard = (open) => { $("hd-help").innerHTML = `<details class="br-card"${open ? " open" : ""}><summary>The bracket card</summary><ul>${BR_CARD.map(([b, x, y]) => `<li><code data-b="${b}">${BR_NAME[b]}</code><span><b>${x}</b> ${y}</span></li>`).join("")}</ul><p class="c-say">Look at what's just before the bracket. That decides it.</p></details>`; };
// The program, with the brackets chosen so far. at: the place being asked about; wrong: what was just tried there; tap: every pair can be tapped.
function brLines(code, picks, { at = -1, wrong = null, tap = null, on = 0, head = [] } = {}) {
  let n = 0; const open = [], bit = (i, side) => {
    const hole = i === at && wrong === null, b = i === at && wrong !== null ? wrong : picks[i], cls = i === at ? (hole ? "br hole" : "br bad") : "br";
    if (hole) return `<i class="${cls}">?</i>`; if (b === undefined) return `<i class="br later">·</i>`; if (!b) return i === at ? `<i class="${cls}"> </i>` : side ? "" : " ".repeat(brGap(code, i) ? 1 : 0);
    return tap ? `<button class="${cls}" data-pair="${i}" data-b="${b}" aria-label="${brAloud[b]}, pair ${i + 1}">${b[side]}</button>` : `<i class="${cls}" data-b="${b}">${b[side]}</i>`;
  };
  const rows = code.map((line) => { let out = "", run = ""; const flush = () => { out += paint(run); run = ""; }; for (const c of line) { if (c === "«") { flush(); open.push(n); out += bit(n++, 0); } else if (c === "»") { flush(); out += bit(open.pop(), 1); } else run += c; } flush(); return out; });
  $("hd-lines").innerHTML = [...head.map((l) => paint(l)), ...rows].map((h, i) => `<li${on === i + 1 ? ' data-on=""' : i < head.length ? ' data-past=""' : ""}><b>${i + 1}</b><code>${h || " "}</code></li>`).join("");
  if (tap) $("hd-lines").querySelectorAll("[data-pair]").forEach((b) => { const all = () => $("hd-lines").querySelectorAll(`[data-pair="${b.dataset.pair}"]`); b.addEventListener("click", () => tap(+b.dataset.pair)); b.addEventListener("pointerenter", () => all().forEach((x) => x.classList.add("both"))); b.addEventListener("pointerleave", () => all().forEach((x) => x.classList.remove("both"))); });
}
const brGap = (code, i) => { let n = -1; for (const l of code) for (let k = 0; k < l.length; k++) if (l[k] === "«" && ++n === i) return /\w/.test(l[k - 1] || "") && l[k - 1] !== " "; return false; };
const hdAsk = (t) => { $("hd-name").className = "hd-q"; $("hd-name").innerHTML = say(t); }, hdLabel = (t) => { $("hd-name").className = "c-label"; $("hd-name").textContent = t; };
const pySays = (err, text) => { $("hd-paper").innerHTML = err ? `<p class="c-label">Python says</p>${paper(text || err)}` : ""; };

// One engine for every round that asks "which bracket?". list: the lines; open(c): sets the scene; finish(c, then): shows it working.
function bracketRound(list, { choices, head = [], open, finish, ask, win, again = true }) {
  const queue = list.map((_, i) => i), total = list.length; let picks, c, slip, busy;
  const start = () => { c = list[queue[0]]; picks = []; slip = false; busy = false; $("hd-next").innerHTML = ""; hdTell(""); hdPaper([]); open(c); draw(); };
  const wants = () => [].concat(c.want), nos = () => (Array.isArray(c.no) ? c.no : [c.no]), yeses = () => [].concat(c.yes);
  const draw = (wrong = null) => { const at = picks.length; hdAsk(ask(c, at)); brLines(c.code, picks, { at, wrong, head }); hdButtons(`<div class="hd-row">${choices.map(brButton).join("")}</div><p class="hd-count">${total - new Set(queue).size + 1} of ${total}</p>`, (_, v) => pick(v)); };
  const pick = (v) => {
    if (busy) return; const at = picks.length;
    if (v !== wants()[at]) { slip = true; const [err, why] = nos()[at][v]; draw(v); pySays(/Error/.test(err) && err); hdTell(why, false); $("hd-ctl").querySelector(`[data-v="${v}"]`)?.focus({ preventScroll: true }); return; }
    picks.push(v); pySays(""); const why = yeses()[at];
    if (picks.length < wants().length) { draw(); hdTell(why, true); $("hd-ctl").querySelector("button")?.focus({ preventScroll: true }); return; }
    busy = true; hdLabel("The whole line"); if (c.code.length > 1) hdLabel("The whole program"); brLines(c.code, picks, { head }); $("hd-ctl").innerHTML = ""; hdTell(why, true);
    const i = queue.shift(); if (slip && again) queue.push(i);
    finish(c, putBrackets(c.code, picks), () => { const last = !queue.length, text = `${why}${c.end ? ` ${c.end}` : ""}`; if (last) return hdWin(`${c.end || why} ${win}`); hdTell(text, true); $("hd-next").innerHTML = `<button class="btn primary" id="hd-go">Next one</button>`; $("hd-go").addEventListener("click", start); $("hd-go").focus({ preventScroll: true }); });
  };
  start();
}
function brMakeRound() {
  let T; hdText("There are three kinds of bracket, and each has its own work. Two of them make things.", "Pick a bracket and see what Python does with it.");
  bracketRound(BR_MAKE, { choices: BRACKETS.slice(0, 3), ask: (c) => c.say, win: "Things in a row: square. Names with something in them: curly.",
    open: (c) => { HD.stage?.stop(); T = hdStage({ cabinet: !!c.drawers, shelf: !!c.items, drawersName: c.code[0].split(" ")[0] }); T.set({ items: [], drawers: [], ends: false }); brCard(true); },
    finish: (c, code, then) => { T.set({ items: c.items || [], drawers: c.drawers || [] }); if (!c.after) return hdSoon(then, 700); hdSoon(() => { hdLines([...code, c.then], { fresh: 1 }); T.set({ items: c.items ? c.after : [], drawers: c.drawers ? c.after : [], open: c.drawers && c.after[0][0] }); hdSoon(then, 700); }, 900); } });
}
function brUseRound() {
  let T; const T0 = () => { HD.stage?.stop(); T = hdStage({ cabinet: true }); T.set({ items: SHELF3, drawers: PRICE3 }); };
  hdText("The shelf and the drawers are made now. This time there's a name just before the bracket.", "That changes everything. After a name you're not making a thing. You're using one.");
  bracketRound(BR_USE, { choices: BRACKETS.slice(0, 3), head: BR_SETUP, ask: (c) => c.say, win: "After a name: square picks something out, round does a job, and curly never happens.",
    open: () => { T0(); brCard(true); },
    finish: (c, _, then) => { T.set({ items: c.add ? [...SHELF3, c.add] : SHELF3, drawers: c.fill ? [...PRICE3, c.fill] : PRICE3, mark: c.pick === undefined ? null : [c.pick, true], open: c.open || c.fill?.[0] }); hdPaper(c.out); hdSoon(then, 800); } });
}
const BR_PLAY = {
  shelf: () => loopMoments(SHELF3, "food"),
  price: () => PRICE3.flatMap(([k], i) => { const out = (n) => PRICE3.slice(0, n).map((x) => x.join(" ")); return [[2, { drawers: PRICE3 }, out(i)], [3, { drawers: PRICE3, open: k }, out(i + 1)]]; }),
  range: () => SHELF3.flatMap((f, i) => { const out = (n) => SHELF3.slice(0, n).map((x, k) => `${k} ${x}`), at = { items: SHELF3, tag: { name: "i", val: i, i } }; return [[2, at, out(i)], [3, { ...at, mark: [i, true] }, out(i + 1)]]; }),
  count: () => { let d = []; return [[2, { items: ORDERS3, drawers: [] }, []], ...ORDERS3.flatMap((f, i) => { const tag = { name: "food", val: pyLit(f), i }, was = d; d = countOne(d, f); return [[3, { items: ORDERS3, drawers: was, tag }, []], [4, { items: ORDERS3, drawers: d, open: f, tag }, []]]; }), [5, { items: ORDERS3, drawers: countOne(countOne(countOne([], "chai"), "samosa"), "chai") }, ["{'chai': 2, 'samosa': 1}"]]]; },
};
function brLoopRound() {
  let T; hdText("Now whole loops. Every place that might want a bracket is marked. Sometimes the answer is none.", "Ask what this bracket is for: make something, pick something, or do something?");
  bracketRound(BR_LOOP, { choices: BRACKETS, again: false, ask: (c, at) => c.ask[at], win: "Make, pick, do. If it's none of those, there's no bracket.",
    open: (c) => { HD.stage?.stop(); T = hdStage({ cabinet: /price|count/.test(c.play), shelf: c.play !== "price", shelfName: c.play === "count" ? "orders" : "shelf", drawersName: c.play }); T.set(c.play === "range" ? { items: SHELF3 } : c.play === "count" ? { items: ORDERS3, drawers: [] } : { items: [], ends: false }); brCard(false); },
    finish: (c, code, then) => hdPlay(code, BR_PLAY[c.play](), T, () => { hdLines(code); then(); }, 520) });
}
function brFixRound() {
  let k = 0, T, found; hdText("These loops have one bad bracket each. Python's message is a clue, once you know what the words mean.", "Tap the bracket that's wrong.");
  const begin = () => {
    const c = BR_FIX[k], cab = /price|count/.exec(c.code.join("")), row = /^(shelf|orders) = /.exec(c.code[0]); found = false; HD.stage?.stop(); T = hdStage({ cabinet: !!cab, shelf: !!row, shelfName: row?.[1], drawersName: cab?.[0] });
    T.set({ items: row ? (row[1] === "orders" ? ORDERS3 : SHELF3) : [], drawers: cab?.[0] === "price" ? PRICE3 : [], ends: c.want === "{}" ? "row" : true }); $("hd-next").innerHTML = ""; hdTell(""); brCard(false);
    c.error ? pySays(true, `TypeError: ${c.error}`) : hdPaper([c.out]); hdAsk(`Which bracket is wrong? ${k + 1} of ${BR_FIX.length}`); brLines(c.code, c.has, { tap: hit }); hdButtons(`<button class="btn" data-a="hint">What does that message mean?</button>`, () => hdTell(c.hint)); if (!c.error) $("hd-ctl").querySelector("button").textContent = "Give me a clue";
  };
  const hit = (i) => { const c = BR_FIX[k]; if (found) return; if (i !== c.bad) return hdTell(`Those ${brName(c.has[i])} are fine. ${c.hint}`, false); found = true; brLines(c.code, c.has, { at: i, wrong: c.has[i] }); hdAsk("That's the one. What should it be?"); hdTell(""); hdButtons(`<div class="hd-row">${BRACKETS.filter((b) => b !== c.has[i]).map(brButton).join("")}</div>`, (_, v) => fix(v)); };
  const fix = (v) => {
    const c = BR_FIX[k]; if (v !== c.want) return hdTell(v === "{}" ? "Curly makes drawers. Nothing here needs making." : v === "" ? "This one does need brackets. Is it picking something out, or doing a job?" : v === "()" ? "Round means: do a job. Is there a job here?" : "Square makes a row, or picks something out. Is that what happens here?", false);
    const right = c.has.map((b, i) => (i === c.bad ? v : b)), code = putBrackets(c.code, right); brLines(c.code, right); hdLabel("Mended"); $("hd-ctl").innerHTML = ""; hdTell(c.why, true); hdPaper([]);
    const shown = k === 1 ? PRICE3.map((x) => String(x[1])) : k === 3 ? ["{'chai': 1, 'samosa': 1}"] : SHELF3; if (k === 3) T.set({ items: ORDERS3, drawers: [["chai", 1], ["samosa", 1]] }); else if (k === 1) PRICE3.forEach(([f], i) => hdSoon(() => T.set({ drawers: PRICE3, open: f }), i * 420)); else SHELF3.forEach((f, i) => hdSoon(() => T.set({ items: SHELF3, tag: { name: k === 2 ? "i" : "food", val: k === 2 ? i : pyLit(f), i } }), i * 420));
    hdSoon(() => { hdPaper(shown); if (++k === BR_FIX.length) return hdWin(`${c.why} When Python says “subscriptable”, look at your square brackets. When it says “callable”, look at your round ones.`); $("hd-next").innerHTML = `<button class="btn primary" id="hd-go">Next one</button>`; $("hd-go").addEventListener("click", begin); $("hd-go").focus({ preventScroll: true }); }, 1300);
  }; begin();
}

// ---------- objects ----------
const OB_SELF = ["self", "#ffd84a"], OB_OTHER = ["other", "#b583ee"], OB_TAG = ["robot", "#ffd84a"], obStage = (steps, tap) => { HD.stage?.stop(); return botStage($("hd-svg"), { steps, tap }); };
const crewStep = (crew, m = ["__init__", "charge"]) => obStep(crew.map(([t, n, p]) => ({ t, n, p })), { Robot: { m } });
function obBuildRound() {
  let who = 0, bot = null, bots = [], lines = [...OB_BLANK, ""], closed = false; const full = crewStep([["pip", "Pip", 3], ["zed", "Zed", 3], ["kit", "Kit", 3]], ["__init__"]), T = obStage([full]), show = (m, more = {}) => T.set({ step: obStep(bots, { Robot: { m } }), ...more });
  hdText("On the wall is a blueprint called `Robot`. There's nothing on it yet.", "Build two robots by hand, Pip and then Zed. Each one needs its name written on and 3 power.");
  const ctl = () => hdButtons(`<p class="hd-q">${OB_CREW[who][1]}</p><div class="hd-row"><button class="btn" data-a="new">Build a robot</button><button class="btn" data-a="name">Write “${OB_CREW[who][1]}” on it</button><button class="btn" data-a="power">Give it 3 power</button></div>`, act);
  const act = (a) => {
    const [t, n] = OB_CREW[who], [l0, l1, l2] = obHand(t, n); if (closed) return;
    if (a === "new") { if (bot) return hdTell(`You've just built ${n}. It still needs ${bot.n ? "power" : "its facts"}.`, false); bot = { t }; bots.push(bot); lines.push(l0); hdTell(`One robot, tied to the name \`${t}\`. It's blank. It knows nothing about itself.`); }
    else if (!bot) return hdTell("There's no robot to write on yet. Build one first.", false);
    else if (a === "name") { if (bot.n) return hdTell("It has its name already.", false); bot.n = n; lines.push(l1); hdTell(`The dot means “on this robot”. So \`${t}.name\` is the name on ${n}.`); }
    else { if (bot.p) return hdTell("It has 3 power already.", false); bot.p = 3; lines.push(l2); hdTell(`3 power, on ${n} and on nobody else.`); }
    show([], { fresh: { [t]: a === "name" ? ["name"] : a === "power" ? ["power"] : [] } }); hdLines(lines, { fresh: 1 });
    if (bot.n && bot.p) { bot = null; if (++who < OB_CREW.length) { hdTell(`${n} is ready. Now do the same for Zed.`, true); return ctl(); } closed = true; hdSoon(what, 700); }
  };
  const what = () => { hdTell("You did the same three things twice."); hdButtons(`<p class="hd-q">What was different the second time?</p><div class="hd-col">${["Which robot I was working on, and its name", "The words power and name", "The number 3"].map((t, i) => `<button class="btn" data-a="q" data-v="${i}">${t}</button>`).join("")}</div>`, (_, v) => { if (v !== "0") return hdTell("Look at the lines again. That part is the same both times.", false); hdTell("So the blueprint needs a word for “the robot I'm working on”. Python's word is `self`. The name is different each time too, so it's handed in through the brackets.", true); hdButtons(`<button class="btn primary" data-a="fold">Write my steps on the blueprint</button>`, fold); }); };
  const fold = () => { hdTell(""); $("hd-ctl").innerHTML = ""; $("hd-lines").classList.add("hd-folding"); hdSoon(() => { $("hd-lines").classList.remove("hd-folding"); hdLabel("Your steps, on the blueprint"); lines = [...ROBOT, "", ...OB_CREW.map(([t, n]) => `${t} = Robot("${n}")`)]; hdLines(lines, { fresh: 7 }); show(["__init__"], { lamps: { on: { Robot: { __init__: "now" } }, miss: new Set() } }); hdTell("Where you wrote `pip.name`, it now says `self.name`. `__init__` is the job Python does by itself every time you build one."); hdButtons(`<button class="btn primary" data-a="kit">Build Kit too</button>`, kit); }, 750); };
  const kit = () => { bots.push({ t: "kit", n: "Kit", p: 3 }); lines.push('kit = Robot("Kit")'); hdLines(lines, { fresh: 1 }); show(["__init__"], { lamps: { on: { Robot: { __init__: "now" } }, miss: new Set() }, over: { kit: OB_SELF } }); hdSoon(() => hdWin("One line, and Kit came out with a name and 3 power. While Kit was being built, `self` was Kit. A class is your own steps, written down once."), 900); };
  show([]); hdLines(lines); ctl();
}
function obSelfRound() {
  let k = 0, power = Object.fromEntries(OB_TEAM.map(([t, , p]) => [t, p])), part = "self", busy = false; const now = () => crewStep(OB_TEAM.map(([t, n]) => [t, n, power[t]]), ["__init__", "charge", "give"]), T = obStage([now()], (_, t) => tap(t));
  hdText("Three robots, one blueprint. When a job runs, it has to know whose job it is.", "Read the line that's running, then tap the robot.");
  const ask = () => { const w = OB_WHO[k], body = w.other ? GIVE : CHARGE; busy = false; part = "self"; $("hd-next").innerHTML = ""; hdTell(""); hdAsk("Who is `self`? Tap the robot."); hdLines([...body.map((l) => l.slice(4)), "", w.call], { on: body.length + 2 }); T.set({ step: now(), pick: "bots" }); };
  const lit = () => { const w = OB_WHO[k]; return { lamps: { on: { Robot: { [w.other ? "give" : "charge"]: "now" } }, miss: new Set() } }; };
  const tap = (t) => {
    const w = OB_WHO[k]; if (busy) return; const want = w[part];
    if (t !== want) return hdTell(part === "self" ? `Look in front of the dot: \`${w.call}\`. Whoever stands there is \`self\`.` : `\`other\` is whoever was handed over, inside the brackets: \`${w.call}\`.`, false);
    if (part === "self" && w.other) { part = "other"; T.set({ step: now(), pick: "bots", over: { [w.self]: OB_SELF }, ...lit() }); hdAsk("And who is `other`?"); return hdTell(`Yes. ${w.self} stands in front of the dot, so \`self\` is ${w.self}.`, true); }
    busy = true; for (const b in w.by) power[b] += w.by[b]; T.set({ step: now(), over: { [w.self]: OB_SELF, ...(w.other ? { [w.other]: OB_OTHER } : {}) }, fresh: Object.fromEntries(Object.keys(w.by).map((b) => [b, ["power"]])), ...lit() });
    const why = w.other ? `\`self\` is ${w.self}, who now has ${power[w.self]}. \`other\` is ${w.other}, who now has ${power[w.other]}.` : `\`self.power\` was ${w.self}'s power, so only ${w.self} changed. It has ${power[w.self]} now.`;
    if (++k === OB_WHO.length) return hdWin(`${why} In front of the dot: \`self\`. Inside the brackets: everybody else.`); hdTell(why, true); $("hd-next").innerHTML = `<button class="btn primary" id="hd-go">Next line</button>`; $("hd-go").addEventListener("click", ask); $("hd-go").focus({ preventScroll: true });
  }; ask();
}
function obFactRound() {
  let T; const base = [["pip", "Pip", 3], ["zed", "Zed", 3]], m = ["__init__", "charge", "give"], room = crewStep([...base, ["kit", "Kit", 3]], m);
  hdText("After the dot there's either a fact or a job.", "A fact is something the robot has. You read it, so it takes no brackets. A job is something it does, and the round brackets are the button.");
  bracketRound(OB_FACTS, { choices: BRACKETS, ask: (c) => c.say, win: "Has it: no brackets. Does it: round ones.",
    open: () => { T = obStage([room]); T.set({ step: crewStep(base, m) }); $("hd-help").innerHTML = ""; },
    finish: (c, _, then) => { const by = c.by || {}, crew = [...base.map(([t, n, p]) => [t, n, p + (by[t] || 0)]), ...(c.build ? [c.build] : [])], job = /\.(\w+)/.exec(c.code[0])?.[1]; T.set({ step: crewStep(crew, m), fresh: Object.fromEntries(Object.keys(by).map((b) => [b, ["power"]])), lamps: c.want ? { on: { Robot: { [c.build ? "__init__" : job]: "now" } }, miss: new Set() } : undefined, over: c.build ? { kit: OB_SELF } : c.by ? { pip: OB_SELF } : undefined }); hdPaper(c.out ? [c.out] : []); if (c.out) $("hd-paper").querySelector(".c-label").textContent = "You get"; hdSoon(then, 800); } });
}
function obClimbRound() {
  const step = obStep([{ t: "pip", n: "Pip", p: 3 }, { t: "mop", n: "Mop", p: 3, c: "Cleaner" }], { Robot: { m: ["__init__", "charge", "hello"] }, Cleaner: { b: ["Robot"], m: ["clean", "hello"] } }), T = obStage([step], (_, c) => answer(c)), queue = OB_CLIMB.map((_, i) => i), total = queue.length; let busy = false;
  hdText("A `Cleaner` is a kind of `Robot`: `class Cleaner(Robot):`. Its blueprint hangs from the other one, and only says what's different.", "A robot is told to do something. Which blueprint has the steps Python will use? Tap it.");
  const ask = () => { busy = false; const c = OB_CLIMB[queue[0]]; hdTell(""); $("hd-next").innerHTML = ""; hdAsk(`Whose steps does Python use? ${total - new Set(queue).size + 1} of ${total}`); hdLines([c.ask]); T.set({ step, pick: "plans", over: { [c.bot]: OB_SELF } }); hdButtons(`<button class="btn" data-a="none">Nobody knows how</button>`, () => answer(null)); };
  const answer = (got) => {
    if (busy) return; busy = true; const i = queue.shift(), c = OB_CLIMB[i], ok = got === c.who, job = c.ask.split(".")[1].slice(0, -2), start = c.bot === "mop" ? "Cleaner" : "Robot", path = c.who === start ? [c.who] : start === "Cleaner" ? ["Cleaner", c.who] : ["Robot"]; if (!ok) queue.push(i); $("hd-ctl").innerHTML = "";
    path.forEach((p, n) => hdSoon(() => T.set({ step, over: { [c.bot]: OB_SELF }, lamps: { on: p === c.who ? { [p]: { [job]: "now" } } : {}, miss: new Set(path.slice(0, n + 1).filter((x) => x !== c.who)) } }), n * 650));
    hdSoon(() => { if (ok && !queue.length) return hdWin(`${c.yes} Start at the robot's own blueprint, climb up, stop at the first one that knows.`); hdTell(`${ok ? "Yes." : "Not that."} ${c.yes}`, ok); $("hd-next").innerHTML = `<button class="btn primary" id="hd-go">${ok ? "Next one" : "I see. Next one"}</button>`; $("hd-go").addEventListener("click", ask); $("hd-go").focus({ preventScroll: true }); }, path.length * 650);
  }; ask();
}
function obTeamRound() {
  let crew = OB_CREW5, i = 0, power = crew.map((c) => c[2]), lines = [teamLine(crew)]; const now = (p = power) => crewStep(crew.map(([t, n], k) => [t, n, p[k]])), T = obStage([now(), crewStep(OB_CREW5B)]);
  hdText("A list can hold robots too. The blue brackets are the list, and the robots are the things in it.", "Go along the team. Charge a robot if it has less than 3 power. Leave the others.");
  const at = (k, more) => T.set({ step: now(), team: true, over: { [crew[k][0]]: OB_TAG }, ...more });
  const ctl = () => { at(i); hdButtons(`<p class="hd-q">You're at ${crew[i][1]}.</p><div class="hd-row"><button class="btn" data-a="do" data-v="1">Charge it</button><button class="btn" data-a="do" data-v="0">Leave it</button></div>`, (_, v) => act(v === "1")); };
  const act = (charge) => {
    const [t, n] = crew[i], low = power[i] < 3; if (charge !== low) return hdTell(low ? `${n} has ${power[i]}. That's less than 3, so charge it.` : `${n} has ${power[i]}. That's enough.`, false);
    if (charge) { power[i]++; lines.push(`${t}.charge()`); hdLines(lines, { fresh: 1 }); hdTell(`\`${t}.charge()\`: ${n} has ${power[i]} now.`, true); at(i, { fresh: { [t]: ["power"] } }); } else hdTell(`${n} was fine, so you wrote nothing.`, true);
    if (++i < crew.length) hdSoon(ctl, charge ? 650 : 250); else { $("hd-ctl").innerHTML = ""; hdSoon(what, 800); }
  };
  const what = () => { T.set({ step: now(), team: true }); hdTell(""); hdButtons(`<p class="hd-q">What did you ask yourself at every robot?</p><div class="hd-col">${["What's its name?", "Is this the last one?", "Has it got less than 3 power?"].map((t, k) => `<button class="btn" data-a="q" data-v="${k}">${t}</button>`).join("")}</div>`, (_, v) => { if (v !== "2") return hdTell("That didn't decide whether you charged it. What did?", false); hdTell("That's the `if`. Going along is the `for`. And the robot you're at needs a name for the moment: `robot`.", true); hdButtons(`<button class="btn primary" data-a="fold">Fold it into a loop</button>`, fold); }); };
  const fold = () => { hdTell(""); $("hd-ctl").innerHTML = ""; hdLabel("Your round, folded"); hdLines([teamLine(crew), ...OB_LOOP], { fresh: 3 }); hdTell("Look at the brackets. Square to make the team. None in the `for` line. None after `power`, because it's a fact. Round after `charge`, because it's a job."); hdButtons(`<button class="btn primary" data-a="new">Send in a new team</button>`, () => { crew = OB_CREW5B; power = crew.map((c) => c[2]); T.set({ step: now(), team: true }); const code = [teamLine(crew), ...OB_LOOP]; hdLines(code); $("hd-ctl").innerHTML = ""; hdTell("Different robots, same three lines."); hdSoon(() => run(code), 900); }); };
  const run = (code) => { let was = crew.map((c) => c[2]); const list = teamRun(crew); list.forEach(([l, k, p, up], n) => hdSoon(() => { hdLines(code, { on: l + 1 }); T.set({ step: now(p), team: true, over: up ? undefined : { [crew[k][0]]: OB_TAG }, fresh: String(p) !== String(was) ? { [crew[k][0]]: ["power"] } : undefined }); was = p; }, n * 560)); hdSoon(() => { hdLines(code); hdWin("Ada and Bix were low, so they each got one. Cog was left alone. You never wrote a robot's name inside the loop, and that's why it works for any team."); }, list.length * 560); };
  hdLines(lines); ctl();
}
Object.assign(NAMED, { "br-make": brMakeRound, "br-use": brUseRound, "br-loop": brLoopRound, "br-fix": brFixRound, "say-br": () => saysRound("say-br"), "ob-build": obBuildRound, "ob-self": obSelfRound, "ob-fact": obFactRound, "ob-climb": obClimbRound, "ob-team": obTeamRound, "say-ob": () => saysRound("say-ob") });
