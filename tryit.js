// The end of a data science project: the learner's own model as a machine. Inlined after models.js.
// It works from the same file and the same numbers as their report.
const tableOf = (file) => { const [head, ...rows] = DFILES[file].trim().split(/\r?\n/).map((l) => l.split(",")); return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]]))); };
const tryPage = (box, o) => { const M = modelPage({ play: { free: true, ...o.play } }, box, o); const goals = M.goals; M.goals = () => { goals(); const el = box.querySelector(".c-after"); if (M.won.size === o.play.goals.length && !el.innerHTML) el.innerHTML = `<p class="c-say"><b>You found both.</b> That's a model you built, and now you know where it bends.</p>`; }; return M; };
const spread = (v) => { const a = Math.min(...v), b = Math.max(...v); return (x) => (x - a) / (b - a); };

// ---------- the coffee: a new bag and its five nearest neighbours ----------
function tryCoffee(R, box) {
  const rows = tableOf(R.file), p = rows.map((r) => [+r.water, +r.weight, r.taste === "good" ? 1 : 0]), lims = [[6.5, 16], [100, 205]], fw = spread(p.map((q) => q[0])), fh = spread(p.map((q) => q[1]));
  const fair = p.map((q) => [fw(q[0]), fh(q[1])]), near = (x, y, how) => (how === "fair" ? nearestTo(fair, fw(x), fh(y), 5) : nearestTo(p, x, y, 5)), votes = (x, y, how) => near(x, y, how).filter((i) => p[i][2]).length;
  const paint = Object.fromEntries(["fair", "raw"].map((how) => { const n = 44, m = 26, [[a, b], [c, d]] = lims, out = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = [lerp(a, b, i / n), lerp(a, b, (i + 1) / n)], y = [lerp(c, d, j / m), lerp(c, d, (j + 1) / m)]; out.push([x[0], y[0], x[1], y[1], votes((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, how) > 2 ? PINS.warm : PINS.cool]); } return [how, out]; }));
  const q = [11.5, 160]; let how = "fair", touched = false;
  const M = tryPage(box, { lims, start: [], label: "72 bags of coffee as pins, and a new bag tied to its five nearest neighbours.", nums: [["yes", "say good"], ["no", "say plain"]],
    play: { say: "Drag the red bag. Its five nearest neighbours grade it. The paint shows what they'd say everywhere: orange is good, green is plain.", xlabel: "Percent water", ylabel: "Grams in 1,000 beans", goals: [{ say: "Find a bag they can't agree on: 3 votes to 2.", when: "split" }, { say: "Take the fair ruler away, and find a bag whose grade changes.", when: "ruler" }] },
    controls: chooser("m-how", "Ruler", [["fair", "fair, 0 to 1"], ["raw", "none"]], how) + slider("m-x", "Percent water", 7, 15.5, 0.1, q[0]) + slider("m-y", "Weight", 104, 199, 1, q[1]) });
  const draw = () => {
    const ids = near(...q, how), a = votes(...q, how), other = votes(...q, how === "fair" ? "raw" : "fair"), differ = a > 2 !== other > 2;
    M.show([{ t: "dots", p, cs: p.map((d) => (d[2] ? PINS.warm : PINS.cool)), tips: rows.map((r) => `bag ${r.bag}: ${r.taste}`), r: 4 }, { t: "cords", p: ids.map((i) => [q, p[i]]), cs: ids.map((i) => (p[i][2] ? PINS.warm : PINS.cool)) }, { t: "dots", p: [q], c: PINS.ask, r: 6.5 }], { tiles: paint[how] });
    M.set("yes", a); M.set("no", 5 - a); $("m-x").value = q[0]; $("m-y").value = q[1]; pressed("m-how", how);
    M.tell(`${a > 2 ? "Sell it as good" : "Sell it as plain"}. ${how === "raw" ? "With no ruler, only weight counts, so the paint lies in flat stripes." : ""} ${differ ? `${how === "raw" ? "With" : "Without"} the fair ruler, this bag would be ${other > 2 ? "good" : "plain"}.` : ""}`);
    if (touched && (a === 2 || a === 3)) M.win("split"); if (touched && how === "raw" && differ) M.win("ruler"); M.goals();
  };
  const move = (x, y) => { touched = true; q[0] = +keepIn(x, [7, 15.5]).toFixed(1); q[1] = Math.round(keepIn(y, [104, 199])); draw(); };
  M.grips(() => [[...q, 14]]); M.drag((x, y, far) => (far(...q) < 60 ? 0 : null), (_, x, y) => move(x, y));
  $("m-x").addEventListener("input", (e) => move(+e.target.value, q[1])); $("m-y").addEventListener("input", (e) => move(q[0], +e.target.value));
  onChoose("m-how", (v) => { how = v; touched = true; draw(); }); draw();
}

// ---------- the wells: how many, and where ----------
function tryWells(R, box) {
  const rows = tableOf(R.file), p = rows.map((r) => [+r.east, +r.north]), pump = [0.5, 0.5], km = p.map(([x, y]) => Math.hypot(x - pump[0], y - pump[1])), pace = km.reduce((n, d, i) => n + d * +rows[i].minutes, 0) / km.reduce((n, d) => n + d * d, 0);
  const K = ["a", "b", "c", "d", "e"], C = ["#f2a33a", "#2f9e6e", "#5b8def", "#c264c9", "#e07a5f"], lims = [[0, 6.2], [0, 4.6]], START = [[2, 2], [3, 2], [4, 2], [5, 2], [1, 2]];
  let wells = START.slice(0, 3).map((q) => [...q]), helped = false, busy = false; const seen = {};
  const nearest = (W) => p.map(([x, y]) => W.map(([a, b]) => Math.hypot(a - x, b - y)).reduce((m, d, i, all) => (d < all[m] ? i : m), 0)), walk = (W) => pace * meanOf(p.map(([x, y]) => Math.min(...W.map(([a, b]) => Math.hypot(a - x, b - y)))));
  const M = tryPage(box, { lims, start: [], label: "A map of 90 homes and the wells. Each home is tied to its nearest well.", nums: [["now", "minutes, the usual walk"], ["was", "minutes, to the old pump"]],
    play: { say: "Drag the wells, or let them walk by themselves. What if there were money for one more, or one less?", xlabel: "Kilometres east", ylabel: "Kilometres north", goals: [{ say: "Place three wells by hand so the usual walk is 11 minutes or less.", when: "hand" }, { say: "Let 2, 3 and 4 wells walk to their places. See how much each extra well is worth.", when: "count" }] },
    controls: chooser("m-n", "Wells", [1, 2, 3, 4, 5].map((n) => [String(n), n]), "3") + `<div class="bar"><button class="btn primary" id="m-walk">Let them walk</button><button class="btn" id="m-new">Back to a row</button></div>` + TOLD + chooser("m-w", "Hold a well", K.map((k, i) => [String(i), k]), "0") + slider("m-x", "East", 0, 6.2, 0.05, 2) + slider("m-y", "North", 0, 4.6, 0.05, 2) }); let sel = 0;
  const draw = () => {
    const who = nearest(wells);
    M.show([{ t: "cords", p: p.map((q, i) => [q, wells[who[i]]]), cs: who.map((i) => C[i]) }, { t: "dots", p, cs: who.map((i) => C[i]), r: 3.8 }, { t: "dots", p: [pump], c: "#8a93a3", r: 5.5, tips: ["the old pump"] }, { t: "dots", p: wells, cs: wells.map((_, i) => C[i]), r: 8.5, names: K.slice(0, wells.length), tips: wells.map((_, i) => `well ${K[i]}: ${who.filter((w) => w === i).length} homes`) }]);
    M.set("now", Math.round(walk(wells))); M.set("was", Math.round(pace * meanOf(km))); pressed("m-n", wells.length); pressed("m-w", sel); $("m-x").value = wells[sel][0]; $("m-y").value = wells[sel][1];
    $("m-w").querySelectorAll("button").forEach((b, i) => (b.hidden = i >= wells.length)); $("m-walk").disabled = busy;
  };
  const told = () => { const n = Object.keys(seen).sort(); return n.length ? `Usual walk: ${n.map((k) => `${seen[k].toFixed(1)} minutes with ${k} ${k === "1" ? "well" : "wells"}`).join(", ")}.` : ""; };
  const step = (left) => {
    const who = nearest(wells), a = wells.map((q) => [...q]), to = wells.map((q, i) => { const m = p.filter((_, j) => who[j] === i); return m.length ? [meanOf(m.map((s) => s[0])), meanOf(m.map((s) => s[1]))] : q; }), far = Math.max(...a.map((q, i) => Math.hypot(q[0] - to[i][0], q[1] - to[i][1])));
    if (far < 0.004 || !left) { busy = false; seen[wells.length] = walk(wells); draw(); M.tell(told()); if (["2", "3", "4"].every((k) => seen[k])) M.win("count"); return M.goals(); }
    M.glide((t) => { wells = a.map((q, i) => [lerp(q[0], to[i][0], t), lerp(q[1], to[i][1], t)]); draw(); }, () => { wells = to; step(left - 1); }, 420);
  };
  const set = (i, x, y) => { M.stop(); busy = false; sel = i; wells[i] = [keepIn(x, lims[0]), keepIn(y, lims[1])]; M.tell(""); draw(); if (!helped && wells.length === 3 && walk(wells) <= 11) M.win("hand"); else if (helped && !M.won.has(0) && wells.length === 3) M.tell("These wells found their own places. To do it by hand, put them back in a row first."); M.goals(); };
  const row = (n) => { M.stop(); busy = helped = false; sel = 0; wells = START.slice(0, n).map((q) => [...q]); M.tell(told()); draw(); M.goals(); };
  $("m-walk").addEventListener("click", () => { if (busy) return; busy = helped = true; step(40); }); $("m-new").addEventListener("click", () => row(wells.length)); onChoose("m-n", (v) => row(+v));
  onChoose("m-w", (v) => { sel = +v; draw(); }); $("m-x").addEventListener("input", (e) => set(sel, +e.target.value, wells[sel][1])); $("m-y").addEventListener("input", (e) => set(sel, wells[sel][0], +e.target.value));
  M.grips(() => wells.map((q) => [...q, 13])); M.drag((x, y, far) => { const d = wells.map((q) => far(...q)), i = d.indexOf(Math.min(...d)); return d[i] < 45 ? i : null; }, set);
  draw(); M.goals();
}

// ---------- the gym: any member, and what the tree would say ----------
function tryMembers(R, box) {
  const known = tableOf(R.file).slice(0, 180).map((r) => [+r.visits, +r.months, r.left === "yes" ? 1 : 0]), now = tableOf(R.more).map((r) => [+r.visits, +r.months, r.name]), lims = [[-0.7, 20.7], [-0.5, 37.5]], DEEP = ["1", "2", "10"];
  const says = (d, v, m) => R.lab[DEEP.indexOf(d)][v * 36 + (m - 1)] === "1", paint = (d) => { const out = []; for (let v = 0; v <= 20; v++) for (let m = 1, from = 1; m <= 36; m++) if (m === 36 || says(d, v, m + 1) !== says(d, v, m)) { out.push([v - 0.5, from - 0.5, v + 0.5, m + 0.5, says(d, v, from) ? PINS.sick : PINS.well]); from = m + 1; } return out; };
  const q = [4, 23]; let depth = "2", touched = false;
  const M = tryPage(box, { lims, start: [], label: "180 known members as faint pins, today's 20 members as bright ones, and one you can drag.", nums: [["say", "what the tree says"], ["calls", "calls to make today"]],
    play: { say: "Drag the yellow member anywhere. Red means call them, blue means leave them be. The bright pins are the 20 people on today's list, and the faint ones are the members the tree learned from.", xlabel: "Visits last month", ylabel: "Months since they joined", goals: [{ say: "Find somebody who came 3 times or fewer, but doesn't need a call.", when: "loyal" }, { say: "Let the tree ask 10 questions, and find a member it changes its mind about.", when: "deep" }] },
    controls: chooser("m-d", "Questions in a row", [["1", "1"], ["2", "2, yours"], ["10", "up to 10"]], depth) + slider("m-x", "Visits", 0, 20, 1, q[0]) + slider("m-y", "Months", 1, 36, 1, q[1]) });
  const draw = () => {
    const yes = says(depth, ...q), like = known.filter((k) => Math.abs(k[0] - q[0]) <= 2 && Math.abs(k[1] - q[1]) <= 4), gone = like.filter((k) => k[2]).length, calls = now.filter((n) => says(depth, n[0], n[1]));
    M.show([{ t: "dots", p: known, cs: known.map((k) => (k[2] ? PINS.sick : PINS.well)), dim: known.map(() => true), tips: known.map((k) => `${k[0]} visits, ${k[1]} months: ${k[2] ? "left" : "stayed"}`), r: 2.8 }, { t: "dots", p: now, cs: now.map((n) => (says(depth, n[0], n[1]) ? PINS.sick : PINS.well)), tips: now.map((n) => `${n[2]}: ${n[0]} visits, ${n[1]} months`), r: 4.8 }, { t: "dots", p: [q], c: "#ffd84a", r: 7 }], { tiles: paint(depth) });
    M.set("say", yes ? "Call" : "Leave be"); M.set("calls", calls.length); $("m-x").value = q[0]; $("m-y").value = q[1]; pressed("m-d", depth);
    const differ = says("2", ...q) !== says("10", ...q);
    M.tell(`${like.length ? `Of ${like.length} known ${like.length === 1 ? "member" : "members"} close to this one, ${gone} left.` : "No known member is close to this one, so the tree is only guessing."} ${depth === "10" ? (differ ? "With two questions it said the opposite." : "The thin strips are single people it learned by heart.") : ""} ${calls.length ? `Today: ${calls.map((c) => c[2]).join(", ")}.` : ""}`);
    if (touched && q[0] <= 3 && depth === "2" && !yes) M.win("loyal"); if (touched && depth === "10" && differ) M.win("deep"); M.goals();
  };
  const move = (x, y) => { touched = true; q[0] = Math.round(keepIn(x, [0, 20])); q[1] = Math.round(keepIn(y, [1, 36])); draw(); };
  M.grips(() => [[...q, 14]]); M.drag((x, y, far) => (far(...q) < 60 ? 0 : null), (_, x, y) => move(x, y));
  $("m-x").addEventListener("input", (e) => move(+e.target.value, q[1])); $("m-y").addEventListener("input", (e) => move(q[0], +e.target.value));
  onChoose("m-d", (v) => { depth = v; touched = true; draw(); }); draw();
}
const TRY = { coffee: tryCoffee, wells: tryWells, members: tryMembers };
