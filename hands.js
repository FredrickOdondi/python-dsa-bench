// "Learn it by hand": lists, loops and dictionaries the other way round. The learner moves things, and Python writes it down.
// When they've done the same thing three times, their lines fold into a loop. Inlined after hands-stage.js and before home.js.
const HD = { stage: null, at: null, turn: 0, timers: [], done: [], cm: null };
try { HD.done = JSON.parse(localStorage.getItem("dsa-bench:hands") || "[]"); } catch {}
const handsDone = () => HAND_LIST.filter((r) => HD.done.includes(r.id)).length;
function hideHands() { HD.turn++; HD.timers.forEach(clearTimeout); HD.timers = []; HD.stage?.stop(); HD.stage = null; HD.cm = null; }
const handsPage = () => `<section class="hd"><header class="hd-top"><h1>Do it by hand</h1><p>Lists, loops, brackets, objects, and what the little marks mean. You move things with your own hands, and Python writes down what you did.</p><div id="hd-map" role="group" aria-label="Rounds"></div></header><div id="hd-body"></div></section>`;
function startHands() { openRound(HD.at || (HAND_LIST.find((r) => !HD.done.includes(r.id)) || HAND_LIST[0]).id, false); }
function drawMap() {
  $("hd-map").innerHTML = HAND_PARTS.map((name, p) => `<div class="hd-part"><span>${name}</span><div>${HAND_LIST.filter((r) => r.part === p).map((r) => `<button data-r="${r.id}" aria-label="${esc(r.title)}${HD.done.includes(r.id) ? ", done" : ""}" title="${esc(r.title)}"${r.id === HD.at ? ' aria-current="step"' : ""}${HD.done.includes(r.id) ? " data-done" : ""}>${HD.done.includes(r.id) ? "✓" : HAND_LIST.indexOf(r) + 1}</button>`).join("")}</div></div>`).join("");
  $("hd-map").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => openRound(b.dataset.r)));
  const on = $("hd-map").querySelector("[aria-current]"), row = $("hd-map"); if (row.scrollWidth > row.clientWidth) row.scrollLeft = on.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft - row.clientWidth / 2;
}
const NAMED = { "say-list": () => saysRound("say-list"), "say-loop": () => saysRound("say-loop"), "say-dict": () => saysRound("say-dict"), fill: fillRound, reach: reachRound, change: changeRound, fold: foldRound, be: beRound, inout: billRound, label: labelRound, ask: askRound, count: countRound, choose: chooseRound };
function openRound(id, scroll = true) {
  hideHands(); HD.at = id; const r = HAND_LIST.find((x) => x.id === id), mates = HAND_LIST.filter((x) => x.part === r.part); drawMap();
  $("hd-body").innerHTML = `<div class="hd-grid"${/^(be|inout|reach|ask|(say|br|ob|cc)-.*)$/.test(id) ? " data-code" : ""}><div class="hd-say"><p class="c-count">${HAND_PARTS[r.part]}${mates.length > 1 ? `, round ${mates.indexOf(r) + 1} of ${mates.length}` : ""}</p><h2 tabindex="-1">${esc(r.title)}</h2><div id="hd-text"></div></div>
    <div class="hd-stage"><figure class="iso-figure"><div class="iso-plate"><svg class="iso-svg" id="hd-svg" role="group" aria-label="The stall"></svg></div></figure></div>
    <div class="hd-play"><div id="hd-ctl"></div><div id="hd-told" aria-live="polite"></div><div class="bar" id="hd-next"></div>${/^say/.test(id) ? '<div id="hd-paper"></div>' : ""}<div id="hd-help"></div></div>
    <div class="hd-code"><p class="c-label" id="hd-name">Your hands wrote this</p><ol id="hd-lines"></ol>${/^say/.test(id) ? "" : '<div id="hd-paper"></div>'}</div></div>`;
  $("hd-svg").onclick = $("hd-svg").onkeydown = null; NAMED[id](); if (scroll) { window.scrollTo({ top: Math.max(0, $("hd-map").getBoundingClientRect().top + scrollY - 80) }); $("hd-body").querySelector("h2").focus({ preventScroll: true }); }
}
// ---------- what every round uses ----------
const hdSoon = (f, ms) => { const turn = HD.turn; if (still.matches) ms = Math.min(ms, 60); HD.timers.push(setTimeout(() => turn === HD.turn && $("hd-body") && f(), ms)); };
const hdText = (...t) => { $("hd-text").innerHTML = t.map((x) => `<p class="c-say">${say(x)}</p>`).join(""); };
const hdTell = (t, ok) => { $("hd-told").innerHTML = t ? `<p class="hd-verdict"${ok === undefined ? "" : ` data-ok="${ok}"`}>${say(t)}</p>` : ""; if (t && ok !== undefined && narrow()) $("hd-told").scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" }); };
const hdPaper = (lines) => { $("hd-paper").innerHTML = lines && lines.length ? `<p class="c-label">It printed</p>${paper(lines.join("\n"))}` : ""; };
function hdLines(list, { on = 0, fresh = 0, tap = null, extra = () => "" } = {}) {
  $("hd-lines").innerHTML = list.map((l, i) => `<li${on === i + 1 ? ' data-on=""' : ""}${fresh && i >= list.length - fresh ? ' data-fresh=""' : ""}>${tap ? `<button data-line="${i + 1}" aria-label="Line ${i + 1}: ${esc(l.trim())}"><b>${i + 1}</b><code>${paint(l)}</code></button>` : `<b>${i + 1}</b><code>${paint(l)}</code>${extra(l, i)}`}</li>`).join("");
  if (tap) $("hd-lines").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => tap(+b.dataset.line)));
  const box = $("hd-lines"); if (fresh) box.scrollTop = box.scrollHeight;
}
const hdButtons = (html, act) => { $("hd-ctl").innerHTML = html; $("hd-ctl").querySelectorAll("button[data-a]").forEach((b) => b.addEventListener("click", () => act(b.dataset.a, b.dataset.v, b))); };
const foodButton = (f, a = "food") => `<button class="btn hd-food" data-a="${a}" data-v="${f}" style="--c:${FOOD_COLOR[f] || "#8a93a3"}"><i></i>${f}</button>`;
const hdStage = (o) => handStage($("hd-svg"), o);
function hdWin(text) {
  const n = HAND_LIST.findIndex((r) => r.id === HD.at), r = HAND_LIST[n], next = HAND_LIST[n + 1], had = HD.done.includes(r.id), all = () => HAND_LIST.every((x) => HD.done.includes(x.id));
  if (!had) { HD.done.push(r.id); try { localStorage.setItem("dsa-bench:hands", JSON.stringify(HD.done)); } catch {} drawMap(); renderNav(); }
  hdTell(text, true); $("hd-ctl").innerHTML = $("hd-help").innerHTML = "";
  const practice = [["py-loops", "Practise loops"], ["py-dicts", "Practise dictionaries"], ["py-objects", "Practise objects"]];
  $("hd-next").innerHTML = next ? `<button class="btn primary" id="hd-go">Next: ${esc(next.title)}</button>${r.id === "say-br" ? `<a class="btn" href="#py-loops-practice">Practise brackets in loops</a>` : ""}` : practice.map(([id, t], i) => `<a class="btn${i ? "" : " primary"}" href="#${id}-practice">${t}</a>`).join("");
  $("hd-go")?.addEventListener("click", () => openRound(next.id)); $("hd-go")?.focus({ preventScroll: true });
  if (narrow()) $("hd-told").scrollIntoView({ block: "center", behavior: still.matches ? "auto" : "smooth" });
  if (!had && (!next || next.part !== r.part)) hdSoon(() => openParty({ head: all() ? "You did all of it by hand" : `${HAND_PARTS[r.part]}: done`, title: next ? ["A row of things, each with a number.", "One thing after another, until none are left.", "A name on every drawer.", "Order, name, or every one of them.", "Make, pick, do. Or no bracket at all.", "Facts, jobs, and a whole team of robots."][r.part] : "You know what every little mark is for", count: `${handsDone()} of ${HAND_LIST.length} rounds done`, next: "", act: () => (next ? openRound(next.id) : (location.hash = "py-loops-practice")), label: next ? `Next: ${next.title}` : "Practise with real tasks", stay: "Stay here" }), 900);
}

// ---------- lists ----------
function fillRound() {
  const T = hdStage({}); let list = [], lines = ["shelf = []"];
  hdText("This shelf is empty. In Python an empty list is `[]`.", `Put these on, in this order: **${FILL_WANT.join(", ")}**. Watch the line your hand writes.`.replaceAll("**", ""));
  const draw = (fresh = 1) => { T.set({ items: list }); hdLines(lines, { fresh }); $("hd-ctl").querySelector('[data-a="undo"]').disabled = !list.length; };
  hdButtons(`<div class="hd-row">${["chai", "samosa", "mandazi", "juice"].map((f) => foodButton(f)).join("")}</div><button class="btn" data-a="undo">Take the last one off</button>`, (a, f) => {
    if (a === "food" && list.length > 5) return hdTell("The shelf is full. Take one off.", false);
    const m = shelfMove(list, a === "undo" ? ["pop"] : ["append", f]); list = m.list; lines.push(m.line); draw();
    const wrong = list.findIndex((x, i) => x !== FILL_WANT[i]), n = list.length - 1;
    if (wrong >= 0) return hdTell(wrong < FILL_WANT.length ? `Number ${wrong} should be ${FILL_WANT[wrong]}. Take the last one off.` : "That's one too many. Take the last one off.", false);
    if (list.length < FILL_WANT.length) return hdTell(a === "undo" ? "`.pop()` takes the last one off." : `${f} went on the end and got number ${n}.${n === 0 ? " Python counts from 0." : ""}`);
    hdWin(`Four things, in order, with chai on there twice. A list doesn't mind. You can also write the whole shelf at once.`); lines = [`shelf = ${listText(list)}`]; $("hd-name").textContent = "The same shelf, in one line"; hdLines(lines, { fresh: 1 });
  }); draw(0);
}
function reachRound() {
  const list = REACH.shelf, n = list.length, queue = [...REACH.asks]; let busy = false, shown = 0; const total = queue.length;
  hdText("Every place has a number under it. The number says how many steps it is from the start.", "Tap the thing this line means.");
  const T = hdStage({ tap: (_, i) => answer(i) }), base = (more) => ({ items: list, pick: { shelf: !busy }, ...more });
  const ask = () => { busy = false; T.set(base()); hdTell(""); $("hd-next").innerHTML = ""; $("hd-name").textContent = `Which one is it? ${total - queue.length + 1} of ${total}`; hdLines([`shelf[${queue[0]}]`], { fresh: 1 }); hdButtons(`<button class="btn" data-a="none">There's nothing there</button>`, () => answer(null)); };
  const answer = (got) => {
    if (busy) return; busy = true; const i = queue.shift(), k = reachPlace(n, i), ok = got === k, back = i < 0, path = back ? Array.from({ length: -i + 1 }, (_, s) => n - s) : Array.from({ length: i + 1 }, (_, s) => s); $("hd-ctl").innerHTML = "";
    if (!ok) queue.push(i);
    path.forEach((p, s) => hdSoon(() => T.set(base({ tag: { name: s === 0 ? (back ? "the end" : "the start") : back ? "back" : "walk", val: `${s} ${s === 1 ? "step" : "steps"}`, i: p, up: s < path.length - 1 }, mark: s === path.length - 1 && k !== null ? [k, ok] : null, back: back ? n : 0 })), s * 480));
    hdSoon(() => {
      const why = k === null ? `Count ${i} steps and you walk off the end. The last number is ${n - 1}. Python stops with an \`IndexError\`.` : back ? `A minus counts back from the end. One step back is the last one: ${list[k]}.` : i === 0 ? `No steps at all. You're already there: ${list[k]}.` : `${i} ${i === 1 ? "step" : "steps"} from the start: ${list[k]}.${i === 1 && !ok ? " Number 1 is the second thing, because the first is number 0." : ""}`;
      if (ok && !queue.length) return hdWin(`${why} You got them all. The number is steps, not “which one”.`);
      hdTell(`${ok ? "Yes." : "Not that one."} ${why}`, ok); $("hd-next").innerHTML = `<button class="btn primary" id="hd-go">${ok ? "Next one" : "I see. Next one"}</button>`; $("hd-go").addEventListener("click", ask); $("hd-go").focus({ preventScroll: true });
    }, path.length * 480 + 150);
  }; ask();
}
function changeRound() {
  let c = 0, items, lines, place = null, over = false, uid = 0; const T = hdStage({ tap: (_, i) => { if (!over) { place = i; draw(); } } }), item = (name) => ({ name, id: `c${uid++}` }), names = () => items.map((x) => x.name);
  const begin = () => { items = CHANGES[c].from.map(item); lines = [`shelf = ${listText(names())}`]; place = null; over = false; $("hd-next").innerHTML = ""; hdText(CHANGES[c].say, "Tap a place on the shelf, then choose what to do there."); hdTell(""); draw(1); };
  const goal = () => `<p class="hd-goal"><span>Make it look like this</span>${CHANGES[c].want.map((f, i) => `<b style="--c:${FOOD_COLOR[f]}"><i>${i}</i>${f}</b>`).join("")}</p>`;
  const draw = (fresh = 0) => {
    T.set({ items, pick: { shelf: !over }, mark: place === null ? null : [place, true] }); hdLines(lines, { fresh });
    hdButtons(`${goal()}${over ? `<button class="btn" data-a="again">Put it back and try again</button>` : place === null ? "" : `<div class="hd-acts"><p><span>Put this in its place</span>${["juice", "chapati"].map((f) => foodButton(f, "swap")).join("")}</p><p><span>Squeeze this in before it</span>${["juice", "chapati"].map((f) => foodButton(f, "in")).join("")}</p><p><button class="btn" data-a="out">Take ${esc(names()[place])} out</button></p></div>`}`, (a, f) => {
      if (a === "again") return begin(); const m = shelfMove(names(), a === "out" ? ["out", place] : [a, place, f]), at = place;
      if (a === "out") items.splice(at, 1); else if (a === "swap") items[at] = item(f); else items.splice(at, 0, item(f));
      lines.push(m.line); over = true; place = null; const ok = String(m.list) === String(CHANGES[c].want); draw(1);
      const did = a === "out" ? "Taking one out makes everything behind it move down a number." : a === "swap" ? `Only number ${at} changed. Everything else stayed where it was.` : `Everything from number ${at} moved up one to make room.`;
      if (!ok) return hdTell(`${did} That isn't the shelf we want yet.`, false);
      if (++c < CHANGES.length) { $("hd-ctl").innerHTML = ""; hdTell(did, true); $("hd-next").innerHTML = `<button class="btn primary" id="hd-go">Next job</button>`; $("hd-go").addEventListener("click", begin); } else hdWin(`${did} Swap, take out, squeeze in: that's nearly everything people do to a list.`);
    });
  }; begin();
}

// ---------- loops ----------
// Runs a list of moments: [line to light, scene, printed lines]
function hdPlay(code, list, T, done, ms = 620) { list.forEach(([on, scene, out], i) => hdSoon(() => { hdLines(code, { on }); T.set(scene); hdPaper(out); }, i * ms)); hdSoon(done, list.length * ms); }
const loopMoments = (names, tag, { closed = 0 } = {}) => [...names.flatMap((v, i) => [[2, { items: names, tag: { name: tag, val: pyLit(v), i } }, names.slice(0, i).map(String)], [3, { items: names, tag: { name: tag, val: pyLit(v), i } }, names.slice(0, i + 1).map(String)]]), [2, { items: names, tag: { name: tag, val: pyLit(names.at(-1)), i: names.length - 1, up: true } }, names.map(String)], ...(closed ? [[closed, { items: names, tag: { name: tag, val: pyLit(names.at(-1)), i: names.length - 1, up: true } }, [...names.map(String), "Closed"]]] : [])];
function foldRound() {
  let names = [...LOOP_SHELF], k = 0, lines = [`shelf = ${listText(names)}`], stepNo = 0; const loop = () => [`shelf = ${listText(names)}`, "for food in shelf:", "    print(food)"];
  hdText("Print everything on the shelf. For now, do it by hand: tap each one, starting at 0.");
  const T = hdStage({ tap: (_, i) => { if (stepNo) return; if (i !== k) return hdTell(`Start at the start. Number ${k} is next.`, false); lines.push(`print(shelf[${i}])`); k++; T.set({ items: names, pick: { shelf: k < 3 }, tag: { name: "you", val: names[i], i } }); hdLines(lines, { fresh: 1 }); hdPaper(names.slice(0, k)); hdTell(""); if (k === 3) hdSoon(what, 500); } });
  const what = () => { stepNo = 1; hdTell("You wrote the same line three times. Nearly the same."); hdButtons(`<p class="hd-q">Tap the only part that changes.</p><div class="hd-row hd-bits">${["print(", "shelf[0]", ")"].map((t, i) => `<button class="btn" data-a="bit" data-v="${i}"><code>${esc(t)}</code></button>`).join("")}</div>`, (_, v) => { if (v !== "1") return hdTell("That part is the same on all three lines. Look for what's different.", false); hdTell("Yes. The job stays the same, and the thing you're holding changes. So give that thing a name: `food`.", true); hdButtons(`<button class="btn primary" data-a="fold">Fold my lines into a loop</button>`, fold); }); };
  const fold = () => { hdTell(""); $("hd-ctl").innerHTML = ""; $("hd-lines").classList.add("hd-folding"); hdSoon(() => { $("hd-lines").classList.remove("hd-folding"); $("hd-name").textContent = "The same three lines, folded"; hdLines(loop(), { fresh: 2 }); hdPaper([]); hdTell("Read it out loud: for each food in the shelf, print the food."); hdButtons(`<button class="btn primary" data-a="run">Run the loop</button>`, run); }, 750); };
  const run = () => { $("hd-ctl").innerHTML = ""; hdTell("Watch the yellow tag. `food` is whatever it points at."); hdPlay(loop(), loopMoments(names, "food"), T, () => {
    if (names.length > 3) return hdWin("The shelf grew, and your code didn't. Five things or five thousand, it's still two lines.");
    hdTell("The tag moved by itself. Now make the shelf longer. How much code will you have to add?"); hdButtons(`<button class="btn primary" data-a="more">Put juice and chapati on too</button>`, () => { names = [...names, "juice", "chapati"]; hdLines(loop(), { fresh: 0 }); hdPaper([]); T.set({ items: names }); hdTell("Same loop. Nothing to add."); hdButtons(`<button class="btn primary" data-a="run">Run it again</button>`, run); });
  }, names.length > 3 ? 460 : 640); };
  T.set({ items: names, pick: { shelf: true } }); hdLines(lines);
}
function beRound() {
  const names = LOOP_SHELF, n = names.length, asks = beLoop(n); let q = 0, on = 1, held = null, up = false, out = [], slips = 0;
  hdText("Now you're Python. Nobody else moves the tag, and nobody else picks the next line.", "Two kinds of question: which line runs next, and what is `food` now?");
  const T = hdStage({ tap: (_, i) => asks[q]?.ask === "item" && item(i) });
  const draw = () => { const a = asks[q], line = a?.ask === "line"; T.set({ items: names, pick: { shelf: a && !line }, tag: held === null ? null : { name: "food", val: pyLit(names[held]), i: held, up } }); hdLines(LOOP_CODE, { on, tap: line ? pick : null }); $("hd-lines").toggleAttribute("data-ask", line); hdPaper(out); $("hd-name").className = "hd-q"; $("hd-name").innerHTML = a ? say(line ? "Which line runs next? Tap it." : "`food` moves. What does it point at now? Tap it on the shelf.") : "The whole program"; };
  const no = (t) => { slips++; hdTell(t, false); };
  const item = (i) => { const a = asks[q]; if (i !== a.want) return no(held === null ? "The loop starts at the start of the shelf, at number 0." : i <= held ? `It has already been there. The tag only moves forward, one place at a time.` : "One place at a time. It can't jump."); held = i; up = false; q++; hdTell(`\`food\` is now ${pyLit(names[i])}.`, true); draw(); };
  const pick = (l) => {
    const a = asks[q], end = a.i >= n; if (l !== a.want) return no(a.want === 3 ? `The tag has just moved, so now it does the inside line, with \`food\` as ${pyLit(names[held])}.` : a.want === 4 ? "The shelf has no more, so the loop is over. Python goes on to the first line that isn't pushed in." : l === 4 ? "Not yet! After the inside line, Python goes back up to `for` and asks: is there another one?" : l === 3 ? held === null ? "`food` doesn't point at anything yet. Line 2 has to give it something first." : `That would print ${names[held]} again. It goes back to line 2 first, to move the tag.` : "That line has already run. Python keeps going down, unless a loop sends it back.");
    on = l; q++; if (l === 3) out.push(names[held]); if (l === 4) out.push("Closed"); up = l === 2 && end ? true : up;
    if (q === asks.length) { draw(); return hdWin(`${slips ? "Done." : "Not one slip."} Go to \`for\`, move the tag, do the inside line, back up to \`for\`. When there's nothing left, carry on below.`); }
    hdTell(l === 3 ? `It printed ${names[held]}.` : end ? "Is there another one? No. The tag stays where it was, and the loop ends." : "Is there another one? Yes.", true); draw();
  }; draw();
}
const BILL_WORDS = { zero: "total = 0", add: "total = total + price", show: "print(total)" };
function billRound() {
  const where = { zero: true, add: true, show: false }, won = new Set(), T = hdStage({ shelfName: "prices" }); let busy = false; $("hd-name").textContent = "The till's program";
  hdText("This bill is 3 + 5 + 2, and the till says 2. Something sits in the wrong place.", "Lines that are pushed in happen for every price. Lines at the left edge happen once. Move them in and out, run it, and get all three of these.");
  const code = () => billCode(where), keyOf = (l) => Object.keys(BILL_WORDS).find((k) => BILL_WORDS[k] === l.trim());
  const list = () => `<ul class="d-goals hd-papers">${BILL_GOALS.map((g, i) => `<li${won.has(i) ? ' data-ok=""' : ""}><b>${won.has(i) ? "✓" : ""}</b><span>${esc(g.say)} It prints ${g.paper.join(", ")}.</span></li>`).join("")}</ul>`;
  const lines = (on) => { hdLines(code(), { on, extra: (l) => { const k = keyOf(l); return k && !busy ? `<button class="btn hd-move" data-k="${k}" aria-label="${where[k] ? "Move out of" : "Move into"} the loop: ${esc(l.trim())}">${where[k] ? "Move out" : "Move in"}</button>` : ""; } }); $("hd-lines").querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => { const k = b.dataset.k; where[k] = !where[k]; hdTell(""); hdPaper([]); lines(); T.set({ items: BILL, jar: { total: 0, none: true } }); $("hd-lines").querySelector(`[data-k="${k}"]`)?.focus({ preventScroll: true }); })); };
  const ctl = () => hdButtons(`${list()}<button class="btn primary" data-a="run">Run it</button>`, run);
  const run = () => {
    const r = billRun(where); if (r.error) return hdTell("Nothing is inside the loop now. Python stops before it starts, with an `IndentationError`: it wanted at least one line pushed in after `for`.", false);
    busy = true; hdTell(""); $("hd-ctl").querySelector('[data-a="run"]').disabled = true;
    const scene = ([, p, t]) => ({ items: BILL, tag: p === null ? null : { name: "price", val: BILL[p], i: p }, jar: { total: t ?? 0, none: t === null } });
    r.steps.forEach((s, i) => hdSoon(() => { lines(s[0]); T.set(scene(s)); hdPaper(r.paper.slice(0, s[3])); }, i * 430));
    hdSoon(() => {
      busy = false; lines(); const g = BILL_GOALS.findIndex((x) => String(x.paper) === String(r.paper)); if (g >= 0) won.add(g); ctl();
      const why = g === 0 ? "`total` starts at 0 once, grows for every price, and is printed once when the loop is over." : g === 1 ? "The print is inside now, so you see the total grow." : g === 2 ? "`total` goes back to 0 for every price, so it only ever holds one." : where.add ? "It went back to 0 for every price, so only the last one was left. Where should the 0 go?" : "The adding happened once, after the loop, when `price` was still 2. It has to happen for every price.";
      if (won.size === 3) return hdWin(`${why} That's all three. Before you write a loop, ask of every line: once, or every time?`); hdTell(why, g >= 0);
    }, r.steps.length * 430 + 100);
  }; lines(); ctl(); T.set({ items: BILL, jar: { total: 0, none: true } });
}

// ---------- dictionaries ----------
function labelRound() {
  const T = hdStage({ cabinet: true, shelf: false }); let d = [], food = "chai", cost = 30, lines = ["price = {}"], last = false;
  const words = () => (last ? ["Now chai goes up to 35. Put 35 in the chai drawer, and watch what happens to the 30."] : ["A shelf gives things numbers. These drawers have names. In Python that's a dictionary, and an empty one is `{}`.", `Fill in the price list: ${LABEL_WANT.map(([k, v]) => `${k} ${v}`).join(", ")}.`]);
  const ctl = () => { hdButtons(`<div class="hd-acts"><p><span>Name on the drawer</span>${LABEL_WANT.map(([f]) => foodButton(f)).join("")}</p><p><span>What goes in it</span>${[10, 30, 35, 50].map((v) => `<button class="btn" data-a="cost" data-v="${v}">${v}</button>`).join("")}</p></div><button class="btn primary" data-a="put">Put ${cost} in the ${food} drawer</button>`, act); $("hd-ctl").querySelectorAll('[data-a="food"],[data-a="cost"]').forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === food || b.dataset.v === String(cost))); };
  const act = (a, v) => {
    if (a === "food") food = v; if (a === "cost") cost = +v; if (a !== "put") { ctl(); $("hd-ctl").querySelector(`[data-a="${a}"][data-v="${v}"]`).focus({ preventScroll: true }); return; }
    const had = d.find(([k]) => k === food); d = setDrawer(d, food, cost); lines.push(`price[${pyLit(food)}] = ${cost}`); T.set({ drawers: d, open: food }); hdLines(lines, { fresh: 1 });
    const right = (last ? PRICE : LABEL_WANT).find(([k]) => k === food)[1], done = (last ? PRICE : LABEL_WANT).every(([k, x]) => d.some(([a2, b2]) => a2 === k && b2 === x));
    if (done && last) { hdWin("The 35 took the place of the 30. One name, one drawer, always. Here's the whole cabinet in one line."); $("hd-name").textContent = "The same drawers, in one line"; hdLines([`price = ${dictText(PRICE)}`], { fresh: 1 }); return; }
    if (done) { last = true; hdText(...words()); return hdTell("Three names, three prices. The order doesn't matter, because you never count to them.", true); }
    hdTell(cost !== right ? `The list says ${food} is ${right}. Put ${right} in the same drawer.` : had ? `Same drawer, new number.` : `There was no ${food} drawer, so Python made one.`, cost === right);
  }; hdText(...words()); ctl(); hdLines(lines); T.set({ drawers: d });
}
function askRound() {
  const queue = DICT_ASKS.map((_, i) => i), total = queue.length; let busy = false; hdText("You know the name, and you want what's in the drawer.", "What does this line give you? Tap a drawer, or one of the answers.");
  const T = hdStage({ cabinet: true, shelf: false, tap: (_, k) => answer(["open", k]) }), left = () => new Set(queue).size;
  const ask = () => { busy = false; const a = DICT_ASKS[queue[0]]; hdTell(""); $("hd-next").innerHTML = ""; T.set({ drawers: PRICE, pick: { drawers: true } }); $("hd-name").textContent = `What does it give you? ${total - left() + 1} of ${total}`; hdLines([a.ask], { fresh: 1 }); hdButtons(`<div class="hd-row"><button class="btn" data-a="ans" data-v="error">Python stops</button><button class="btn" data-a="ans" data-v="0"><code>0</code></button><button class="btn" data-a="ans" data-v="True"><code>True</code></button></div>`, (_, v) => answer(["ans", v])); };
  const answer = ([k, v]) => {
    if (busy) return; busy = true; const i = queue.shift(), a = DICT_ASKS[i], ok = a[k] === v; if (!ok) queue.push(i); $("hd-ctl").innerHTML = ""; T.set({ drawers: PRICE, open: a.open });
    if (ok && !queue.length) return hdWin(a.yes); hdTell(`${ok ? "Yes." : "Not that."} ${a.yes}`, ok); $("hd-next").innerHTML = `<button class="btn primary" id="hd-go">${ok ? "Next one" : "I see. Next one"}</button>`; $("hd-go").addEventListener("click", ask); $("hd-go").focus({ preventScroll: true });
  }; ask();
}
function countRound() {
  let d = [], i = 0, lines = [`orders = ${listText(ORDERS)}`, "count = {}"], hand = true, open = null; const T = hdStage({ cabinet: true, shelfName: "orders", drawersName: "count", tap: (_, k) => hand && put(k) });
  hdText("Six orders came in. How many of each? The tag shows the order you're on.", "If that food has a drawer, tap the drawer to add 1. If it hasn't, make one.");
  const scene = (more) => ({ items: ORDERS, drawers: d, open, pick: { drawers: hand }, tag: { name: "food", val: pyLit(ORDERS[Math.min(i, 5)]), i: Math.min(i, 5) }, ...more });
  const put = (k) => {
    const f = ORDERS[i], has = d.some(([a]) => a === f); if (k === null && has) return hdTell(`There's already a drawer for ${f}. Tap it.`, false); if (k !== null && k !== f) return hdTell(`The tag is on ${f}, and that's the ${k} drawer.`, false);
    lines.push(countLine(d, f)); d = countOne(d, f); open = f; i++; hdLines(lines, { fresh: 1 }); hdTell(has ? `One more ${f}: that's ${d.find(([a]) => a === f)[1]}.` : `First ${f} of the day. New drawer, with 1 in it.`, true); if (i === 4) { hand = false; T.set(scene({ tag: { name: "food", val: pyLit(f), i: 3 } })); $("hd-ctl").innerHTML = ""; return hdSoon(what, 900); } T.set(scene());
  };
  const what = () => { hdTell(""); hdButtons(`<p class="hd-q">Stop there. What do you ask yourself every single time?</p><div class="hd-col">${["Is this the last order?", "Is there a drawer for it already?", "Which food sells best?"].map((t, k) => `<button class="btn" data-a="q" data-v="${k}">${t}</button>`).join("")}</div>`, (_, v) => { if (v !== "1") return hdTell("You didn't need that to fill the drawers. What did you check before you tapped?", false); hdTell("That's the `if`. Yes: add 1. No: make the drawer with 1 in it. And the going round is a loop.", true); hdButtons(`<button class="btn primary" data-a="fold">Fold it into a loop</button>`, () => { hdTell(""); $("hd-ctl").innerHTML = ""; $("hd-lines").classList.add("hd-folding"); hdSoon(() => { $("hd-lines").classList.remove("hd-folding"); $("hd-name").textContent = "Your counting, folded"; hdLines(COUNT_CODE, { fresh: 5 }); d = []; open = null; T.set({ items: ORDERS, drawers: [] }); hdButtons(`<button class="btn primary" data-a="run">Run all six</button>`, run); }, 750); }); }); };
  const run = () => {
    $("hd-ctl").innerHTML = ""; const list = []; let c = []; ORDERS.forEach((f, k) => { const has = c.some(([a]) => a === f), tag = { name: "food", val: pyLit(f), i: k }, was = c; c = countOne(c, f); list.push([3, { items: ORDERS, drawers: was, tag }], [has ? 5 : 7, { items: ORDERS, drawers: c, open: f, tag }]); });
    hdPlay(COUNT_CODE, list, T, () => { hdLines(COUNT_CODE); T.set({ items: ORDERS, drawers: c }); hdWin("Chai 3, samosa 2, mandazi 1. People also write the last four lines as one: `count[food] = count.get(food, 0) + 1`. Take what's there, or 0, and add 1."); }, 620);
  };
  hdButtons(`<button class="btn" data-a="new">Make a new drawer for it</button>`, () => hand && put(null)); hdLines(lines); T.set(scene());
}

// ---------- which one? ----------
function chooseRound() {
  const queue = CHOOSE.map((_, i) => i), total = queue.length, NAMES = { list: "A list", dict: "A dictionary", loop: "A loop" }; let busy = false; $("hd-name").textContent = "What it looks like in Python";
  hdText("Nobody tells you which one to use. You find out by asking what the job needs.");
  const ask = () => { busy = false; const c = CHOOSE[queue[0]]; hdTell(""); $("hd-next").innerHTML = ""; $("hd-lines").innerHTML = ""; HD.stage?.stop(); hdStage({ shelfName: "?" }).set({ items: [] }); hdButtons(`<p class="hd-q big">${esc(c.q)}</p><div class="hd-col">${Object.entries({ list: "in order, found by number", loop: "the same job for each one", dict: "found by name" }).map(([k, t]) => `<button class="btn" data-a="pick" data-v="${k}"><b>${NAMES[k]}</b> ${t}</button>`).join("")}</div><p class="hd-count">${total - new Set(queue).size + 1} of ${total}</p>`, (_, v) => answer(v)); };
  const answer = (v) => {
    if (busy) return; busy = true; const i = queue.shift(), c = CHOOSE[i], ok = v === c.a; if (!ok) queue.push(i); HD.stage?.stop(); const name = c.go ? c.line.split(" in ")[1].slice(0, -1) : /^\w+/.exec(c.line)[0], T = hdStage({ cabinet: !!c.drawers, shelf: !!c.shelf, shelfName: name, drawersName: name }); hdLines([c.line, ...(c.go ? [`    print(${c.go})`] : [])], { fresh: 1 });
    $("hd-ctl").innerHTML = `<p class="hd-q big">${esc(c.q)}</p>`;
    if (c.go) c.shelf.forEach((x, k) => hdSoon(() => T.set({ items: c.shelf, tag: { name: c.go, val: pyLit(x), i: k } }), k * 650)); else T.set({ items: c.shelf, drawers: c.drawers, open: c.open, mark: c.shelf ? [c.at, true] : null });
    if (ok && !queue.length) return hdWin(`${c.why} Order: a list. Name: a dictionary. Every one of them: a loop.`);
    hdTell(`${ok ? "Yes." : `Better: ${NAMES[c.a].toLowerCase()}.`} ${c.why}`, ok); $("hd-next").innerHTML = `<button class="btn primary" id="hd-go">Next one</button>`; $("hd-go").addEventListener("click", ask); $("hd-go").focus({ preventScroll: true });
  }; ask();
}

// ---------- say it in Python: they write the line, real Python runs it, and the stall does what it says ----------
const plainJs = (v) => (!v || v[0] === "N" ? "None" : v[0] === "b" ? (v[1] ? "True" : "False") : v[0] === "r" ? "…" : v[1]);
function sceneOf(trace, k) {
  const s = trace.steps[Math.min(k + 1, trace.steps.length - 1)], vars = s.f[0]?.v || {}, big = (seq0) => seq0.some((v) => typeof v === "number" && v > 11), get = (n) => { const v = vars[n], e = v && v[0] === "r" && s.h[v[1]]; return e ? e : null; }, seq = ["shelf", "prices", "orders", "cheap"].map(get).find((e) => e && e[0] === "list"), dict = ["price", "count"].map(get).find((e) => e && e[0] === "dict");
  let tag = null, open = null; for (let i = 0; i <= Math.min(k, trace.steps.length - 1); i++) { const t = trace.steps[i].t; if (t && t.k === "for" && t.lap) { const v = vars[t.target]; if (v) tag = { name: t.target, val: v[0] === "s" ? pyLit(v[1]) : plainJs(v), i: Math.min(t.end ? t.lap - 2 : t.lap - 1, 5), up: !!t.end }; } }
  const drawers = dict ? dict[1].slice(0, 4).map(([a, b]) => [String(plainJs(a)), plainJs(b)]) : []; if (tag && dict) open = drawers.some(([a]) => pyLit(a) === tag.val) ? JSON.parse(tag.val) : null;
  const tens = big(drawers.map((d) => d[1])), total = vars.total && (vars.total[0] === "i" || vars.total[0] === "f") ? vars.total[1] : null;
  return { items: seq ? seq[1].slice(0, 6).map((x) => { const v = plainJs(x); return typeof v === "number" && (v > 9 || v < 1 || v % 1) ? String(v) : v; }) : [], drawers, open: tag?.up ? null : open, tag: seq && !vars.cheap ? tag : null, ...(vars.total ? { jar: { total: Math.max(0, Math.min(11, (total ?? 0) / (tens ? 10 : 1))), say: total, none: total === null } } : {}) };
}
function saysRound(id) {
  const list = SAY[id]; let k = 0, T, cm = null, tries = 0;
  const begin = () => {
    const t = list[k], setup = t.setups[0], lines = setup ? setup.split("\n") : []; HD.stage?.stop(); $("hd-svg").onclick = $("hd-svg").onkeydown = null; tries = 0; if (t.machine) { T = makerStage($("hd-svg")); T.set({ fn: t.machine }); } else if (!t.robots) T = hdStage({ cabinet: !!t.cabinet || /\{/.test(setup), shelf: /\[/.test(setup) || !!t.names, shelfName: /(\w+) = \[/.exec(setup)?.[1] || t.names?.[0], drawersName: /(\w+) = \{/.exec(setup)?.[1] || t.cabinet }); else robots(null); hdText(t.say.replace(/\n/g, " ")); $("hd-body").querySelector(".c-count").textContent = `${HAND_PARTS[HAND_LIST.find((r) => r.id === id).part]}, job ${k + 1} of ${list.length}`;
    $("hd-name").textContent = t.blank ? "After yours, Python will try this" : "This has already run"; hdLines(t.blank ? t.then[0].split("\n") : lines); hdPaper([]); hdTell(""); $("hd-next").innerHTML = "";
    $("hd-ctl").innerHTML = `<div class="d-editor"><textarea id="hd-in" rows="3" spellcheck="false" autocapitalize="off" aria-label="Write your Python here"></textarea></div><div class="bar p-bar"><button class="btn primary" id="hd-run">Run it</button><span id="hd-status" role="status"></span></div>`;
    $("hd-help").innerHTML = `<div class="p-help"><details><summary>Give me a nudge</summary><p class="c-say">${say(t.nudge)}</p></details><details id="hd-show" hidden><summary>Show me one way to write it</summary><p class="c-say">Read it, close it, then write it yourself.</p>${codeBlock(t.sol)}</details></div>`;
    const ta = $("hd-in"); cm = HD.cm = null;
    if (window.CodeMirror) { cm = HD.cm = CodeMirror.fromTextArea(ta, { mode: "python", lineNumbers: true, firstLineNumber: lines.length + 1, indentUnit: 4, tabSize: 4, viewportMargin: Infinity, matchBrackets: true, autoCloseBrackets: true, styleActiveLine: true, lineWrapping: true, extraKeys: { "Ctrl-Enter": () => run(), "Cmd-Enter": () => run(), Tab: (c) => (c.somethingSelected() ? c.indentSelection("add") : c.replaceSelection("    ")), "Shift-Tab": (c) => c.indentSelection("subtract") } }); cm.prior = setup ? setup + "\n" : ""; cm.setSize(null, null); comfortEditor(cm, () => `${id.replace("-", "_")}_${k + 1}.py`); setTimeout(() => { if (HD.cm === cm) { cm.refresh(); if (!narrow()) cm.focus(); } }, 40); }
    $("hd-run").addEventListener("click", run);
    if (!t.robots && !t.machine) T.set(opening(setup)); loadPython().catch(() => {});
  };
  // Robots: before anything has run they stand as the setup built them; afterwards every moment is a real one.
  const robots = (trace) => {
    const t = list[k], crew = [...t.setups[0].matchAll(/^(\w+) = Robot\("(\w+)"\)/gm)].map((m) => ({ t: m[1], n: m[2], p: 3 })), rest = obStep(crew, t.blank ? { Cup: { m: [] } } : { Robot: { m: ["__init__", "charge"] } }), real = trace ? trace.steps.filter((s) => s.k && Object.keys(s.k).length) : [];
    HD.stage?.stop(); T = botStage($("hd-svg"), { steps: [rest, ...real] }); T.set({ step: rest, team: /^team = /m.test(t.setups[0]) }); return { rest, real };
  };
  const robotScene = (trace, i, rest) => { const s = trace.steps[Math.min(i + 1, trace.steps.length - 1)], ok = s.k && Object.keys(s.k).length, top = s.f.at(-1), self = top.v.self?.[1], tag = Object.entries(s.f[0].v).find(([, v]) => v[0] === "r" && v[1] === self)?.[0]; return ok ? { step: s, team: !!s.f[0].v.team, over: tag ? { [tag]: OB_SELF } : undefined, lamps: top.q ? { on: { [top.q.split(".")[0]]: { [top.q.split(".")[1]]: "now" } }, miss: new Set() } : undefined } : { step: rest }; };
  // the stall before they write anything, read straight from the setup's own text
  const opening = (setup) => { const lit = (n) => { const m = new RegExp(`^${n} = (.+)$`, "m").exec(setup); return m ? JSON.parse(m[1].replace(/'/g, '"')) : null; }, d = lit("price") || lit("count"); return { items: lit("shelf") || lit("prices") || lit("orders") || [], drawers: d ? Object.entries(d) : [], ...(lit("total") !== null ? { jar: { total: 0 } } : {}) }; };
  const run = async () => {
    const t = list[k], turn = HD.turn, code = (cm ? cm.getValue() : $("hd-in").value).replace(/\s+$/, ""), skip = t.setups[0] ? t.setups[0].split("\n").length : 0, btn = $("hd-run"); if (!code.trim()) return hdTell("Write a line first.", false); if (btn.disabled) return;
    btn.disabled = true; hdTell(""); hdPaper([]); $("hd-next").innerHTML = ""; $("hd-status").textContent = pyLoaded() ? "" : "Getting Python ready. The first time takes a moment…";
    try {
      const py = await loadPython(); if (turn !== HD.turn || t !== list[k]) return; $("hd-status").textContent = "";
      const go = (src) => { const f = py.globals.get("run_trace"), r = JSON.parse(f(src, true)); f.destroy?.(); return r; }, mine = t.setups.map((_, n) => go(sayProgram(t, n, code))), right = t.setups.map((_, n) => go(sayProgram(t, n, t.sol))), bots = t.robots ? robots(mine[0]) : null, v = judgeSay(t, mine, right), at = mine[0].steps.findIndex((s) => s.l > skip && s.e === "line");
      const steps = at < 0 ? [] : mine[0].steps.map((s, i) => [s, i]).slice(at, at + 40).filter(([s]) => s.e === "line"), ms = Math.max(200, Math.min(620, 5200 / Math.max(1, steps.length))); let lit = null; const light = (l) => { if (!cm) return; if (lit !== null) cm.removeLineClass(lit, "background", "hd-run"); lit = l; if (l !== null) cm.addLineClass(l, "background", "hd-run"); };
      deskRun(cm); steps.forEach(([s, i], n) => hdSoon(() => { const own = s.l - skip - 1; light(own >= 0 && cm && own < cm.lineCount() ? own : null); T.set(t.machine ? makerScene(mine[0], i, t.machine, code.split("\n").at(-1)) : bots ? robotScene(mine[0], i, bots.rest) : sceneOf(mine[0], i)); const o = mine[0].steps.slice(0, i + 2).reduce((a, x) => x.o ?? a, "").trimEnd(); hdPaper(o ? o.split("\n") : []); }, n * ms));
      hdSoon(() => { light(null); btn.disabled = false; verdict(t, v, mine, right, skip); }, steps.length * ms + 150);
    } catch (err) { console.error(err); if (turn === HD.turn) { btn.disabled = false; $("hd-status").textContent = "Python couldn't load. Check your connection and press Run again."; } }
  };
  const verdict = (t, v, mine, right, skip) => {
    deskMood(cm, v.ok);
    if (!v.ok) {
      if (++tries > 1) $("hd-show").hidden = false; const name = (r, tr) => { const s = tr.steps.at(-1), v = s.f[0].v[r], e = v && v[0] === "r" && s.h[v[1]]; if (!v) return null; if (e && e[0] === "obj") return Object.entries(e[2]).map(([n, x]) => `${n} ${plainJs(x)}`).join(", ") || "blank"; if (r === "team") return e[1].map((x) => s.h[x[1]]?.[2]).map((o) => `${plainJs(o?.name)} ${plainJs(o?.power)}`).join(", "); return pyRepr(s.f[0].v[r], s).replaceAll("'", '"'); }, one = (x) => (x ? `\`${x.replace(/\n/g, "`, `")}\`` : "nothing");
      return hdTell(v.error ? `Python stopped: ${v.error}` : v.k ? "That works here, but only here. Python tried it with different things in it, and it went wrong. Ask Python for the answer instead of typing it yourself." : v.off ? (name(v.off, mine[0]) === null ? `Nothing is called \`${v.off}\` afterwards. Tie something to that name.` : `Afterwards \`${v.off}\` should be \`${name(v.off, right[0])}\`. Yours is \`${name(v.off, mine[0])}\`.`) : `It should print ${one(v.want)}. Yours printed ${one(v.out)}.`, false);
    }
    if (k + 1 < list.length) { hdTell("That's right. It also works on a different set of things: Python just tried.", true); $("hd-next").innerHTML = `<button class="btn primary" id="hd-go">Next job</button>`; $("hd-go").addEventListener("click", () => { k++; begin(); }); $("hd-go").focus({ preventScroll: true }); if (narrow()) $("hd-told").scrollIntoView({ block: "center" }); }
    else hdWin({ "say-list": "You can build a shelf, reach into it, and change it, from an empty page.", "say-loop": "Every, once at the end, a total, and only some of them. Most loops you'll ever write are one of these four.", "say-dict": "File it, find it, go through it, count with it. That's dictionaries.", "say-br": "Square, curly, round and none, each in its place, and nobody told you which.", "say-ob": "You used a blueprint, built from it, looped over a team, and wrote one of your own from an empty page.", "say-cc": "One mark to tie, two to ask, a colon to open, and `return` to hand it back. You just wrote two functions from an empty page." }[id]);
  }; begin();
}
