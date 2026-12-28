// The machines of the scikit-learn lessons. Inlined after learn-core.js; the shared page, sliders and buttons are in models.js.
//   dials   a recipe with two numbers       forest  trees that vote, one by one       belt    a mango through two joined steps
//   turns   five parts, one test each       curve   an S you can bend                 teach   a scale that learns from your marks
//   boost   small trees added up            road    a line with room on both sides    reach   who can reach whom
//   shadow  a stick that catches shadows
const evenly = (yl, from) => { const w = ((yl[1] - yl[0]) * CW) / CH; return [from, from + w]; }; // an across-axis with the same scale as the up-axis

// ---------- the recipe: so much for each column ----------
function playDials(L, box) {
  const lab = L.play.lab, p = tableOf("goats.csv").map((r) => [+r.chest, +r.length, +r.kg]), lims = [[13, 57], [13, 57]]; let a = 0.2, b = 0.2, touched = false;
  const M = modelPage(L, box, { lims, start: [], label: "Sixty goats as pins, real weight across and your guess up. A wire joins each pin to the line where a perfect guess would be.", nums: [["off", "kg off, on a usual goat"], ["best", "kg off, the fitted model"]],
    controls: slider("m-a", `<span id="m-an"></span>`, 0, 1.5, 0.01, a) + slider("m-b", `<span id="m-bn"></span>`, 0, 1.5, 0.01, b) + `<code class="d-rule"></code><div class="bar"><button class="btn" id="m-fit">Let the model fit it</button></div>` });
  const draw = () => {
    const { start, guess, off } = recipe(p, a, b), y = guess.map((g) => keepIn(g, lims[1]));
    M.show([{ t: "line", p: [[13, 13], [57, 57]], c: "#5b8def" }, { t: "cords", p: p.map((g, i) => [[g[2], y[i]], [g[2], g[2]]]), cs: p.map((g, i) => (Math.abs(guess[i] - g[2]) > 3 ? PINS.sick : "#97a3b6")) }, { t: "dots", p: p.map((g, i) => [g[2], y[i]]), cs: p.map((g, i) => (Math.abs(guess[i] - g[2]) > 3 ? PINS.ask : PINS.warm)), tips: p.map((g, i) => `chest ${g[0]}, length ${g[1]}: really ${g[2]} kg, you say ${guess[i].toFixed(1)}`), r: 4 }]);
    M.set("off", off.toFixed(2)); M.set("best", lab.off.toFixed(2)); $("m-a").value = a; $("m-b").value = b; $("m-an").textContent = `Each cm of chest adds ${a.toFixed(2)} kg`; $("m-bn").textContent = `Each cm of length adds ${b.toFixed(2)} kg`;
    box.querySelector(".d-rule").innerHTML = paint(`kg = ${a.toFixed(2)} * chest + ${b.toFixed(2)} * length ${start < 0 ? "-" : "+"} ${Math.abs(start).toFixed(1)}`);
    const lean = p.reduce((n, g, i) => n + (g[2] - 34) * (guess[i] - g[2]), 0);
    M.tell(off <= lab.off + 0.005 ? "That's as good as a straight recipe gets. What's left is goats being goats." : off <= 1.5 ? "Close. Every pin is near the line now." : lean < 0 ? "The pins lie too flat: light goats get too much and heavy ones too little. Bigger numbers tilt them up." : "Too steep: heavy goats get far too much. Turn a number down.");
    if (touched && off <= 1.5) M.win("close"); if (touched && b === 0 && off <= 1.7) M.win("one"); M.goals();
  };
  const set = (f) => { M.stop(); touched = true; f(); draw(); };
  $("m-a").addEventListener("input", (e) => set(() => (a = +e.target.value))); $("m-b").addEventListener("input", (e) => set(() => (b = +e.target.value)));
  $("m-fit").addEventListener("click", () => { const [a0, b0] = [a, b]; touched = false; M.glide((t) => { a = lerp(a0, lab.a, t); b = lerp(b0, lab.b, t); draw(); }, null, 900); }); draw();
}

// ---------- the forest: every tree has its own map, and the vote is all of them on top of each other ----------
function playForest(L, box) {
  const lab = L.play.lab, known = tableOf("members.csv").map((r) => [+r.visits, +r.months, r.left === "yes" ? 1 : 0]), lims = [[-0.6, 20.6], [0.4, 36.6]], digit = (s, v, m) => "0123456789A".indexOf(s[v * 36 + m - 1]);
  let how = "one", tree = 1, n = 1, touched = false; const q = [6, 14];
  const says = (v, m) => (how === "one" ? digit(lab.trees[tree - 1], v, m) : lab.trees.slice(0, n).reduce((s, t) => s + digit(t, v, m), 0) / n) > 5;
  const M = modelPage(L, box, { lims, start: [], label: "A map of gym members: visits across, months up. It's painted by what the trees say. One yellow member can be dragged.", nums: [["yes", "say this member leaves"], ["right", "of 60 new members right"]],
    controls: chooser("m-how", "Look at", [["one", "one tree"], ["vote", "the vote"]], how) + `<label class="d-slide"><span id="m-name"></span><input type="range" id="m-n" min="1" max="40" step="1"></label>` + slider("m-x", "Visits a month", 0, 20, 1, q[0]) + slider("m-y", "Months a member", 1, 36, 1, q[1]) });
  let map = null; const tiles = () => { const out = []; for (let v = 0; v <= 20; v++) for (let m = 1, f = 1; m <= 36; m++) if (m === 36 || says(v, m) !== says(v, m + 1)) { out.push([v - 0.5, f - 0.5, v + 0.5, m + 0.5, says(v, m) ? PINS.warm : PINS.cool]); f = m + 1; } return out; };
  const draw = (fresh = true) => {
    if (fresh || !map) map = tiles(); const list = how === "one" ? [lab.trees[tree - 1]] : lab.trees.slice(0, n), yes = list.filter((t) => digit(t, ...q) > 5).length, right = how === "one" ? lab.alone[tree - 1] : lab.right[n - 1], share = yes / list.length;
    M.show([{ t: "dots", p: known, cs: known.map((k) => (k[2] ? PINS.warm : PINS.cool)), dim: known.map(() => true), tips: known.map((k) => `${k[0]} visits, ${k[1]} months: ${k[2] ? "left" : "stayed"}`), r: 2.7 }, { t: "dots", p: [q], c: "#ffd84a", r: 7 }], { tiles: map });
    M.set("yes", how === "one" ? (yes ? "Leaves" : "Stays") : `${yes} of ${n}`); box.querySelector('[data-c="yes"]').nextElementSibling.textContent = how === "one" ? "says this tree" : `${n === 1 ? "tree says" : "trees say"} this member leaves`; M.set("right", right);
    $("m-n").value = how === "one" ? tree : n; $("m-name").textContent = how === "one" ? `Tree number ${tree} of 40` : `${n} ${n === 1 ? "tree votes" : "trees vote"}`; $("m-x").value = q[0]; $("m-y").value = q[1]; pressed("m-how", how);
    M.tell(how === "one" ? `Tree ${tree} alone gets ${right} of 60. See the odd strips and boxes? It learned those from a few strange members in its pile. Move the slider: every tree has different ones.` : n < 5 ? "Only a few votes so far. Their odd ideas still show." : share >= 0.4 && share <= 0.6 ? "The trees can't agree about this member. That's worth knowing before you act on it." : "The odd strips are fading. What most trees agree on is left.");
    if (touched && how === "vote" && n >= 10 && share >= 0.4 && share <= 0.6) M.win("argue"); if (touched && how === "vote" && right >= 51) M.win("many"); M.goals();
  };
  const move = (x, y) => { touched = true; q[0] = Math.round(keepIn(x, [0, 20])); q[1] = Math.round(keepIn(y, [1, 36])); draw(false); };
  M.grips(() => [[...q, 14]]); M.drag((x, y, far) => (far(...q) < 60 ? 0 : null), (_, x, y) => move(x, y));
  $("m-x").addEventListener("input", (e) => move(+e.target.value, q[1])); $("m-y").addEventListener("input", (e) => move(q[0], +e.target.value));
  $("m-n").addEventListener("input", (e) => { touched = true; if (how === "one") tree = +e.target.value; else n = +e.target.value; draw(); }); onChoose("m-how", (v) => { how = v; touched = true; draw(); }); draw();
}

// ---------- the belt: the ruler, then the neighbours ----------
function drawBelt(P, { at, lift, card, votes, roll, told }) {
  const o = [], w = 168, wood = "#b5793f", blue = "#5b8def", grey = "#6b7488";
  // legs, the belt and the marks that run along it
  o.push(cast([[{ x: -w, y: -22, w: 2 * w, d: 44, r: 3 }, 12, 26]], P, { on: { x: -180, y: -40, w: 360, d: 80 } }));
  for (const x of [-140, 0, 140]) for (const y of [-19, 13]) o.push(tint(STEEL, S(slabOf({ x: x - 4, y, w: 8, d: 6, r: 1 }, 0, 26, P, 2, 0.4), { tone: "mid" })));
  o.push(tint(STEEL, S(slabOf({ x: -w, y: -22, w: 2 * w, d: 44, r: 3 }, 26, 8, P, 4, 0.6), { tone: "mid" })), tint(DARK, S(slabOf({ x: -w + 4, y: -17, w: 2 * w - 8, d: 34, r: 2 }, 34, 2, P, 3, 0.3), { tone: "mid", crease: "none" })));
  const marks = []; for (let x = -w + 8 + (((roll % 14) + 14) % 14); x < w - 6; x += 14) marks.push(segment([x, -16.4, 36], [x, 16.4, 36], P)); o.push(tint("#97a3b6", `<g opacity=".5">${Ln(marks.join(""), { tone: "lo" })}</g>`));
  o.push(tint(STEEL, S(slabOf({ x: -w, y: -22, w: 2 * w, d: 4, r: 1 }, 34, 4, P, 2, 0.4), { tone: "mid" })));
  // a gate: the back wall, then the front posts and the top once the card has been drawn
  const gate = (x, half, col, up, back) => (back ? tint(col, S(slabOf({ x: x - half, y: -26, w: 2 * half, d: 6, r: 1.4 }, 34 + up, 62, P, 3, 0.6), { tone: "mid" })) : [-half, half - 7].map((d) => tint(col, S(slabOf({ x: x + d, y: 18, w: 7, d: 4, r: 1 }, 34 + up, 40, P, 2, 0.5), { tone: "hi" }))).join("") + tint(col, S(slabOf({ x: x - half - 2, y: -27, w: 2 * half + 4, d: 53, r: 3 }, 74 + up, 24, P, 4, 0.8), { tone: "hi" })));
  const RX = -62, NX = 62, cardSvg = () => tint(wood, S(slabOf({ x: at - 21, y: -9, w: 42, d: 18, r: 2 }, 36, 5, P, 3, 0.5), { tone: "hi" })) + tint(card.fair ? "#ffd84a" : PAPER, boxXZ(at - 19, 41, 38, 28, -3, 3, P, frontText(at, 3.2, 58, card.top, fitText(card.top, 34, 7.6), P) + frontText(at, 3.2, 46, card.low, fitText(card.low, 34, 7.6), P)));
  o.push(`<g opacity="${(1 - lift * 0.55).toFixed(2)}">${gate(RX, 34, blue, lift * 46, true)}</g>`, gate(NX, 38, "#2f9e6e", 0, true), cardSvg());
  o.push(`<g opacity="${(1 - lift * 0.55).toFixed(2)}">${gate(RX, 34, blue, lift * 46, false)}${frontText(RX, 26.3, 85 + lift * 46, "RULER", 9.5, P)}${frontText(RX, 26.3, 77 + lift * 46, "StandardScaler", 6, P)}</g>`);
  o.push(gate(NX, 38, "#2f9e6e", 0, false) + frontText(NX, 26.3, 88, "5 NEIGHBOURS", 7.6, P)); for (let i = 0; i < 5; i++) o.push(ball(iso([NX - 24 + i * 12, 27, 80], P), 3.6, votes ? (votes[i] ? PINS.warm : PINS.cool) : grey, P.scale));
  o.push(tint(STEEL, S(slabOf({ x: -w, y: 18, w: 2 * w, d: 4, r: 1 }, 34, 4, P, 2, 0.4), { tone: "mid" })));
  // the sign at the end
  o.push(tint(STEEL, S(slabOf({ x: 141, y: -3, w: 5, d: 5, r: 1 }, 36, 66, P, 2, 0.4), { tone: "mid" })), tint(told === null ? grey : told ? PINS.warm : PINS.cool, boxXZ(114, 100, 58, 20, -4, 4, P, frontText(143, 4.2, 106, told === null ? "?" : told ? "RIPE" : "NOT YET", 9, P))));
  return o.join("");
}
function playBelt(L, box) {
  const Q = L.play, lab = Q.lab, won = new Set(), p = tableOf("mangoes.csv").map((r) => [+r.weight, +r.soft, r.state === "ripe" ? 1 : 0]), fair = (w, s) => [(w - lab.mean[0]) / lab.scale[0], (s - lab.mean[1]) / lab.scale[1]], fp = p.map((q) => fair(q[0], q[1])), lims = [[160, 420], [1, 9]];
  const voters = (w, s, ruler) => (ruler ? nearestTo(fp, ...fair(w, s), 5) : nearestTo(p, w, s, 5)).map((i) => p[i][2]).sort((a, b) => b - a), ripe = (v) => v.reduce((n, x) => n + x, 0) > 2;
  let w = 300, s = 7, ruler = true, at = -140, lift = 0, votes = null, told = null, done = false, raf = 0, roll = 0;
  box.innerHTML = `<p class="c-say">${say(Q.say)}</p><div class="d-two wide"><div class="d-left"><div class="d-nums"><p><b data-c="score"></b><span id="b-how"></span></p><p><b data-c="vote"></b><span>neighbours say ripe</span></p></div>${slider("m-x", `<span id="m-xn"></span>`, ...lims[0], 1, w)}${slider("m-y", `<span id="m-yn"></span>`, ...lims[1], 0.1, s)}<div class="bar"><button class="btn primary" id="m-go">Send it through</button><button class="btn" id="m-lift" aria-pressed="false"></button></div>${TOLD}<p class="c-label">Can you do these?</p><ul class="d-goals"></ul><div class="c-after"></div></div><div class="d-right">${stageHtml("A belt that carries a mango's numbers through two gates: a ruler, then five neighbours. A sign at the end says ripe or not yet.")}</div></div>`;
  const svg = box.querySelector(".d-fig svg"), plan = { x: -180, y: -40, w: 360, d: 80 }, P = fitProjection([...boxCorners(plan, -10, 0), [-62, 0, 150], [172, 0, 122]], DS.w, DS.h, { pad: 14, azimuth: 70, elevation: 26 }), back = `<g class="col enamel">${benchPlate({ ...plan, r: 7 }, P)}</g>`, T = (DT.stage = { show() {} }); svg.setAttribute("viewBox", `0 0 ${DS.w} ${DS.h}`);
  const draw = () => {
    const f = fair(w, s), past = ruler && at > -62, two = (v) => (v < 0 ? "-" : "") + Math.abs(v).toFixed(2);
    onBench(svg, back, drawBelt(P, { at, lift, votes, told, roll, card: { fair: past, top: past ? two(f[0]) : `${w} g`, low: past ? two(f[1]) : `soft ${niceNum(s)}` } }));
    box.querySelector('[data-c="score"]').textContent = `${ruler ? lab.in : lab.out} of 40`; $("b-how").textContent = `right, with the ruler ${ruler ? "in" : "out"}`; box.querySelector('[data-c="vote"]').textContent = votes ? `${votes.filter(Boolean).length} of 5` : "–";
    $("m-x").value = w; $("m-y").value = s; $("m-xn").textContent = `Weight: ${w} g`; $("m-yn").textContent = `Softness: ${niceNum(s)}`; $("m-lift").textContent = ruler ? "Lift the ruler out" : "Put the ruler back"; $("m-lift").setAttribute("aria-pressed", !ruler);
  };
  const tell = (t) => { box.querySelector(".d-told").innerHTML = say(t); }, goals = () => { goalList(box, Q.goals, won); if (won.size === Q.goals.length) dataNext(box.querySelector(".c-after"), "Now write it yourself", "write", "play"); };
  const run = (f, ms, then) => { cancelAnimationFrame(raf); if (still.matches) { f(1); draw(); return then?.(); } const t0 = performance.now(), go = (now) => { if (T !== DT.stage || !DT.open || !svg.isConnected) return; const t = Math.min(1, Math.max(0, (now - t0) / ms)); f(t); draw(); if (t < 1) raf = requestAnimationFrame(go); else then?.(); }; raf = requestAnimationFrame(go); };
  const end = () => {
    const mine = voters(w, s, ruler), other = ripe(voters(w, s, !ruler)), yes = mine.filter(Boolean).length; told = ripe(mine); done = true; draw(); const f = fair(w, s);
    tell(`${ruler ? `The ruler turned ${w} g into ${f[0].toFixed(2)} and soft ${niceNum(s)} into ${f[1].toFixed(2)}, so both count.` : "No ruler. Grams run into the hundreds and softness only goes up to 9, so weight decides nearly everything."} ${told === other ? `With the ruler ${ruler ? "out" : "in"}, the answer would be the same.` : `With the ruler ${ruler ? "out" : "in"}, it would say ${other ? "ripe" : "not yet"}.`}`);
    if (told !== other) won.add(0); if (ruler && (yes === 2 || yes === 3)) won.add(1); goals();
  };
  const send = () => { votes = null; told = null; done = false; tell(""); run((t) => { at = lerp(-140, 118, t); roll = t * 258; if (at > 62) votes = voters(w, s, ruler); }, 2300, end); };
  const back0 = () => { cancelAnimationFrame(raf); at = -140; votes = told = null; if (done) tell(""); done = false; draw(); };
  $("m-x").addEventListener("input", (e) => { w = +e.target.value; back0(); }); $("m-y").addEventListener("input", (e) => { s = +e.target.value; back0(); }); $("m-go").addEventListener("click", send);
  $("m-lift").addEventListener("click", () => { back0(); ruler = !ruler; const a = lift; run((t) => { lift = lerp(a, ruler ? 0 : 1, ease(t)); }, 420); }); draw(); goals();
}

// ---------- five turns ----------
function playTurns(L, box) {
  const lab = L.play.lab, ks = Object.keys(lab).map(Number), mean = (k) => meanOf(lab[k]), gap = (k) => Math.max(...lab[k]) - Math.min(...lab[k]), top = Math.max(...ks.map(mean)), lims = [[-1, 63], [0.66, 0.98]], COL = ["#f2a33a", "#2f9e6e", "#5b8def", "#d6559a", "#8a5cd6"];
  let k = 3, turn = -1; const seen = new Set([3]);
  const M = modelPage(L, box, { lims, start: [], label: "Neighbours asked go across and the share right goes up. Each setting gets five pins, one for each turn.", nums: [["mean", "mean of the five"], ["gap", "points between best and worst"]],
    controls: `<div class="d-turns" aria-hidden="true">${COL.map((c, i) => `<span style="--c:${c}"><b>${i + 1}</b><i></i></span>`).join("")}</div>` + slider("m-k", `<span id="m-name"></span>`, 1, 61, 2, k) + `<div class="bar"><button class="btn primary" id="m-go">Run the five turns</button><button class="btn" id="m-all">Let the search do it all</button></div>` });
  const draw = () => {
    const all = [...seen].sort((a, b) => a - b), now = turn >= 0 ? lab[k].slice(0, turn + 1) : [], done = seen.has(k) && turn < 0, faint = all.filter((x) => x !== k || turn >= 0);
    M.show([...(all.length > 1 ? [{ t: "line", p: all.map((x) => [x, mean(x)]), c: "#ffd84a" }] : []), ...(faint.length ? [{ t: "dots", p: faint.flatMap((x) => lab[x].map((y) => [x, y])), cs: faint.flatMap(() => COL), dim: faint.flatMap(() => COL.map(() => true)), r: 2.8 }] : []), { t: "dots", p: (done ? lab[k] : now).map((y) => [k, y]), cs: COL, r: 5, tips: lab[k].map((y, i) => `turn ${i + 1}: ${Math.round(y * 100)}%`) }, ...all.map((x) => ({ t: "dots", p: [[x, mean(x)]], c: "#ffd84a", r: x === k ? 5.4 : 3.6 }))]);
    M.set("mean", done ? `${(mean(k) * 100).toFixed(1)}%` : "–"); M.set("gap", done ? Math.round(gap(k) * 100) : "–"); $("m-k").value = k; $("m-name").textContent = `Ask ${k} ${k === 1 ? "neighbour" : "neighbours"}`; $("m-go").disabled = turn >= 0;
    box.querySelectorAll(".d-turns span").forEach((el, i) => { el.toggleAttribute("data-test", i === turn); el.querySelector("i").textContent = i === turn ? "test" : turn >= 0 ? "teach" : done ? `${Math.round(lab[k][i] * 100)}%` : ""; });
  };
  const finish = () => {
    turn = -1; seen.add(k); draw(); const won = mean(k) >= top - 1e-9;
    M.tell(won ? `${(mean(k) * 100).toFixed(1)}%. No setting has a better mean.` : gap(k) >= 0.15 ? `One lucky turn says ${Math.round(Math.max(...lab[k]) * 100)}% and one unlucky turn says ${Math.round(Math.min(...lab[k]) * 100)}%. Test only once and you could believe either.` : k > 41 ? "So many neighbours that they nearly always say the same thing: “stays”." : `${(mean(k) * 100).toFixed(1)}%. Try another setting and see if the yellow line goes up.`);
    if (gap(k) >= 0.15) M.win("far"); if (won) M.win("best"); M.goals();
  };
  const run = () => { halt(); turn = 0; M.tell("Each part is hidden once, while the other four teach."); draw(); if (still.matches) return finish(); const go = () => { if (turn >= 4) return finish(); turn++; draw(); later(go, 420); }; later(go, 420); };
  $("m-go").addEventListener("click", run); $("m-k").addEventListener("input", (e) => { halt(); turn = -1; k = +e.target.value; draw(); });
  $("m-all").addEventListener("click", () => { halt(); turn = -1; const best = ks.filter((x) => mean(x) >= top - 1e-9); ks.forEach((x) => seen.add(x)); k = best[0]; draw(); M.tell(`${ks.length} settings, five turns each: ${ks.length * 5} models. ${best.length > 1 ? `${best.join(" and ")} neighbours share first place` : `${best[0]} neighbours win`}, with ${(top * 100).toFixed(1)}%. Now find another setting that fools a single test.`); M.goals(); });
  draw(); M.tell("Three neighbours have had their five turns. One turn did worse than the rest: same model, unlucky part."); M.goals();
}

// ---------- the S curve ----------
function playCurve(L, box) {
  const lab = L.play.lab, p = tableOf("clinic.csv").map((r) => [+r.score, r.sick === "yes" ? 1 : 0]), lims = [[0, 100], [-0.09, 1.09]], LIM = [0.02, 0.6]; let mid = 35, steep = 0.05, touched = false;
  const M = modelPage(L, box, { lims, start: [], label: "120 people by test score. The sick stand at 1 and the well at 0. An S-shaped curve says how likely each score is to be sick.", nums: [["now", "surprise"], ["best", "the best curve"]],
    controls: slider("m-mid", `<span id="m-name"></span>`, 0, 100, 1, mid) + slider("m-steep", "How steep", ...LIM, 0.01, steep) + `<div class="bar"><button class="btn" id="m-fit">Let the model fit it</button></div>` });
  const nine = () => keepIn(mid + Math.log(9) / steep, [mid + 2, 99]), draw = () => {
    const off = surprise(p, mid, steep), miss = p.map(([x, y]) => Math.abs(y - curveAt(x, mid, steep))), bad = p.map((q, i) => i).filter((i) => miss[i] > 0.12);
    M.show([{ t: "cords", p: bad.map((i) => [p[i], [p[i][0], curveAt(p[i][0], mid, steep)]]), cs: bad.map((i) => (miss[i] > 0.7 ? "#ffd84a" : "#97a3b6")) }, { t: "line", p: Array.from({ length: 81 }, (_, i) => [i * 1.25, curveAt(i * 1.25, mid, steep)]), c: "#8a5cd6" }, { t: "rule", way: "h", at: 0.5, c: "#97a3b6", name: "half and half" }, { t: "dots", p, cs: p.map((q) => (q[1] ? PINS.sick : PINS.well)), tips: p.map((q) => `score ${q[0]}, ${q[1] ? "sick" : "well"}. The curve says ${Math.round(curveAt(q[0], mid, steep) * 100)}%.`), r: 3.6 }], { yt: [[0, "0"], [0.25, "25%"], [0.5, "50%"], [0.75, "75%"], [1, "100%"]] });
    M.set("now", off.toFixed(2)); M.set("best", lab.loss.toFixed(2)); $("m-mid").value = mid; $("m-steep").value = steep; $("m-name").textContent = `Half and half at a score of ${Math.round(mid)}`;
    const worst = miss.indexOf(Math.max(...miss)), sure = Math.round((1 - miss[worst]) * 100);
    M.tell(off <= lab.loss * 1.05 ? "That's as good as an S gets here. A few wires stay, because some scores really could be either." : `The worst wire: someone who scored ${p[worst][0]} was ${p[worst][1] ? "sick" : "well"}, and the curve gave that ${sure < 1 ? "less than a 1%" : `a ${sure}%`} chance.`);
    if (touched && off <= lab.loss * 1.05) M.win("best"); if (touched && off > 2) M.win("wrong"); M.goals();
  };
  const set = (f) => { M.stop(); touched = true; f(); draw(); };
  M.grips(() => [[mid, 0.5, 13], [nine(), curveAt(nine(), mid, steep), 10]]);
  M.drag((x, y, far) => { const a = far(mid, 0.5), b = far(nine(), curveAt(nine(), mid, steep)); return Math.min(a, b) > 55 ? null : a <= b ? 0 : 1; }, (which, x) => set(() => { if (which === 0) mid = Math.round(keepIn(x, lims[0])); else steep = +keepIn(Math.log(9) / Math.max(1, x - mid), LIM).toFixed(3); }));
  $("m-mid").addEventListener("input", (e) => set(() => (mid = +e.target.value))); $("m-steep").addEventListener("input", (e) => set(() => (steep = +e.target.value)));
  $("m-fit").addEventListener("click", () => { const [a, b] = [mid, steep]; touched = false; M.glide((t) => { mid = lerp(a, lab.mid, t); steep = lerp(b, lab.steep, t); draw(); }, null, 900); }); draw();
}

// ---------- the teacher: mark the messages, and the scale learns ----------
function playTeach(L, box) {
  const Q = L.play, won = new Set(), marks = Q.texts.map((t) => t[1]); let test = 0, lab = null;
  box.innerHTML = `<p class="c-say">${say(Q.say)}</p><div class="d-two wide"><div class="d-left"><ul class="t-list"></ul><div class="d-pick" id="t-test"><span>Now weigh a message it hasn't seen</span>${Q.tests.map((t, i) => `<button class="btn" data-v="${i}">${esc(t)}</button>`).join("")}</div><div class="d-nums"><p><b data-c="chance"></b><span>likely to be a trick</span></p><p><b data-c="free"></b><span>is where “free” pulls</span></p></div>${TOLD}<p class="c-label">Can you do these?</p><ul class="d-goals"></ul><div class="c-after"></div></div><div class="d-right">${stageHtml("A scale with two pans. Each word it knows from your messages is a block on the real side or the trick side.")}</div></div>`;
  const scale = scaleStage(box), list = box.querySelector(".t-list"), $c = (k) => box.querySelector(`[data-c="${k}"]`);
  const draw = () => {
    list.innerHTML = Q.texts.map(([t], i) => `<li><button data-k="${i}" data-side="${marks[i] ? "trick" : "real"}"><span>${esc(t)}</span><b>${marks[i] ? "Trick" : "Real"}</b></button></li>`).join(""); pressed("t-test", test);
    const both = new Set(marks).size === 2; if (!both) { $c("chance").textContent = "–"; $c("free").textContent = "–"; box.querySelector(".d-told").textContent = "It needs to see both kinds before it can tell them apart. Call at least one of them something else."; scale.weigh([], 0, 0.5); goalList(box, Q.goals, won); return; }
    lab = teachWords(Q.texts.map(([t], i) => [t, marks[i]])); const words = scamWords(lab, Q.tests[test]), known = words.filter((x) => x.pull !== null), chance = scamChance(scamSum(lab, words)), top = [...known].sort((a, b) => (chance > 0.5 ? b.pull - a.pull : a.pull - b.pull))[0], free = lab.words.free, strange = words.length - known.length;
    $c("chance").textContent = `${Math.round(chance * 100)}%`; $c("free").textContent = Math.abs(free) < 0.05 ? "Neither" : free > 0 ? "Trick" : "Real";
    box.querySelector(".d-told").innerHTML = say(`${top && Math.abs(top.pull) > 0.15 ? `“${top.w}” pulls hardest towards ${chance > 0.5 ? "a trick" : "a real message"}.` : "No word pulls very hard."} ${strange ? `${strange === 1 ? "There's 1 word" : `There are ${strange} words`} it has never seen.` : ""}`);
    if (free < -0.05) won.add(0); if (scamChance(scamSum(lab, scamWords(lab, Q.tests[2]))) > 0.5) { if (!won.has(1)) { won.add(1); test = 2; return draw(); } }
    scale.weigh(known, lab.start, 0.5); goalList(box, Q.goals, won); if (won.size === 2) { const end = box.querySelector(".c-after"); if (!end.innerHTML) { end.innerHTML = `<p class="c-say"><b>You found both.</b> It believes whatever you tell it. A model is only as good as the people who marked its examples.</p>`; dataNext(end, "Now write it yourself", "write", "play"); } }
  };
  list.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (!b) return; const k = +b.dataset.k; marks[k] = 1 - marks[k]; draw(); list.querySelector(`[data-k="${k}"]`).focus({ preventScroll: true }); }); onChoose("t-test", (v) => { test = +v; draw(); }); draw();
}

// ---------- small trees, one after another ----------
function playBoost(L, box) {
  const lab = L.play.lab, p = lab.train, lims = [[5.8, 21], [0, 80]], xs = Array.from({ length: 151 }, (_, i) => +(5.95 + i * 0.1).toFixed(2)); let rate = "1.0", n = 0, view = "trips", most = 0;
  const M = modelPage(L, box, { lims, start: [], label: "Trips as pins: the hour across, the minutes up. A yellow line is the guess, made of small trees added together.", nums: [["known", "minutes off, known trips"], ["new", "minutes off, new trips"]],
    controls: chooser("m-view", "Show", [["trips", "the trips"], ["left", "what's still wrong"]], view) + chooser("m-rate", "How much of each tree to add", [["1.0", "all of it"], ["0.3", "0.3 of it"], ["0.1", "0.1 of it"]], rate) + slider("m-n", `<span id="m-name"></span>`, 0, 150, 1, n) + `<div class="bar"><button class="btn primary" id="m-one">Add a tree</button><button class="btn" id="m-ten">Add ten</button></div>` });
  const steps = (f) => { const out = []; let y = null; for (const x of xs) { const v = f(x); if (y !== null && Math.abs(v - y) > 1e-9) out.push([x - 0.05, y], [x - 0.05, v]); else out.push([x, v]); y = v; } return out; };
  const draw = () => {
    const R = lab.rates[rate], guess = (x) => boostAt(lab, rate, n, x), next = R.trees[Math.min(n, 149)], low = Math.min(...R.new), at = R.new.indexOf(low), known = R.known[n], fresh = R.new[n];
    if (view === "trips") M.show([{ t: "dots", p, c: PINS.well, r: 3, tips: p.map(([x, y]) => `${Math.floor(x)}:${String(Math.round((x % 1) * 60)).padStart(2, "0")}, ${y} minutes`) }, { t: "line", p: steps(guess), c: "#ffd84a" }]);
    else M.show([{ t: "dots", p: p.map(([x, y]) => [x, y - guess(x)]), cs: p.map(([x, y]) => (y > guess(x) ? PINS.ask : PINS.cool)), r: 3, tips: p.map(([x, y]) => `${niceNum(+(y - guess(x)).toFixed(1))} minutes left over`) }, { t: "rule", way: "h", at: 0, c: "#97a3b6", name: "nothing left" }, ...(n < 150 ? [{ t: "line", p: steps((x) => (x <= next[0] ? next[1] : next[2])), c: "#8a5cd6" }] : [])], { ylim: [-40, 40], yt: ticksFor(-40, 40), ylabel: "Minutes still wrong" });
    M.set("known", known.toFixed(1)); M.set("new", fresh.toFixed(1)); $("m-n").value = n; $("m-name").textContent = `${n} small ${n === 1 ? "tree" : "trees"}`; pressed("m-view", view); pressed("m-rate", rate); $("m-one").disabled = $("m-ten").disabled = n >= 150;
    M.tell(view === "left" ? (n < 150 ? `The purple step is the next tree. It asks one question: before or after ${Math.floor(next[0])}:${String(Math.round((next[0] % 1) * 60) % 60).padStart(2, "0")}? Then it adds ${niceNum(+next[1].toFixed(1))} on one side and ${niceNum(+next[2].toFixed(1))} on the other.` : "No more trees in the box.") : !n ? "No trees yet, so the guess is the mean, the same all day." : n > at + 20 && fresh > low + 0.25 ? "It's learning single trips by heart now. Known trips keep improving, new ones got worse." : known > 9 ? "It has found the first big steps. There's plenty left over." : "Both rush hours are there.");
    if (n && n <= 40 && fresh < 8.5) M.win("good"); if (n > at && fresh > low + 0.4 && known < R.known[at] - 0.2) M.win("far"); M.goals();
  };
  const go = (to) => { M.stop(); const a = n; to = Math.min(150, to); if (to - a < 2) { n = to; return draw(); } M.glide((t) => { const v = Math.round(lerp(a, to, t)); if (v !== n) { n = v; draw(); } }, null, 700); };
  $("m-one").addEventListener("click", () => go(n + 1)); $("m-ten").addEventListener("click", () => go(n + 10)); $("m-n").addEventListener("input", (e) => { M.stop(); n = +e.target.value; draw(); }); onChoose("m-view", (v) => { view = v; draw(); }); onChoose("m-rate", (v) => { M.stop(); rate = v; draw(); }); draw();
}

// ---------- the road ----------
function playRoad(L, box) {
  const lab = L.play.lab, p = tableOf("notes.csv").map((r) => [+r.thread, +r.shine, r.kind === "real" ? 1 : 0]), yl = [0.3, 9.7], lims = [evenly(yl, -1.4), yl], X = [0, 16], y = [9, 4.4], span = [0.5, 9.5]; let touched = false;
  const M = modelPage(L, box, { lims, start: [], label: "Banknotes as pins, green for real and red for fake. A line runs between them, with a road that grows until it touches a note.", nums: [["wide", "mm wide, your road"], ["best", "mm wide, the best road"]],
    controls: slider("m-a", "Left end of the line", ...span, 0.1, y[0]) + slider("m-b", "Right end of the line", ...span, 0.1, y[1]) + `<div class="bar"><button class="btn" id="m-fit">Let the model build it</button></div>` });
  const draw = () => {
    const R = roadOf(p, [X[0], y[0]], [X[1], y[1]]), on = (x, d = 0) => (R.c + d - R.nx * x) / R.ny, bad = R.wrong.filter(Boolean).length, rim = R.half + 0.02, edge = p.map((_, i) => i).filter((i) => R.half && Math.abs(R.far[i]) <= rim + 0.03), tiles = [];
    if (R.half) for (let x = lims[0][0]; x < lims[0][1]; x += 0.1) { const a = Math.max(yl[0], on(x + 0.05, -R.half)), b = Math.min(yl[1], on(x + 0.05, R.half)); if (b > a) tiles.push([x - 0.004, a, x + 0.104, b, "#ffd84a"]); }
    // a slanting line leaves the wall at the top or the bottom, so its ends are worked out, not cut
    const line = (d) => { const at = [lims[0][0], lims[0][1]].map((x) => { const v = on(x, d); if (v >= yl[0] && v <= yl[1]) return [x, v]; const e = v > yl[1] ? yl[1] : yl[0]; return [(R.c + d - R.ny * e) / R.nx, e]; }); return at.every((q) => q[0] >= lims[0][0] - 1e-6 && q[0] <= lims[0][1] + 1e-6) ? at : null; };
    const edges = R.half ? [-R.half, R.half].map(line).filter(Boolean).map((q) => ({ t: "line", p: q, c: "#97a3b6" })) : [], main = line(0);
    M.show([...edges, ...(main ? [{ t: "line", p: main, c: "#ffd84a" }] : []), { t: "cords", p: edge.map((i) => [[p[i][0], p[i][1]], [p[i][0] - R.nx * R.far[i], p[i][1] - R.ny * R.far[i]]]), cs: edge.map(() => PINS.ask) }, { t: "dots", p, cs: p.map((q) => (q[2] ? PINS.cool : PINS.sick)), ring: R.wrong, tips: p.map((q) => `${q[2] ? "real" : "fake"}: thread ${q[0]}, shine ${q[1]}`), r: 4 }, ...(edge.length ? [{ t: "dots", p: edge.map((i) => p[i]), cs: edge.map((i) => (p[i][2] ? PINS.cool : PINS.sick)), r: 6 }] : [])], { tiles });
    M.set("wide", R.wide.toFixed(2)); M.set("best", lab.wide.toFixed(2)); $("m-a").value = y[0]; $("m-b").value = y[1];
    M.tell(bad ? `${bad} ${bad === 1 ? "note is" : "notes are"} on the wrong side, so there's no road yet. They have a red ring.` : R.wide >= lab.wide * 0.995 ? `The widest road there is. It rests on ${edge.length} notes, the big ones.` : `It splits every note. ${edge.length === 1 ? "One note stops" : `${edge.length} notes stop`} it from growing. Turn or move the line away from ${edge.length === 1 ? "it" : "them"}.`);
    if (touched && !bad && R.wide >= lab.wide * 0.9) M.win("wide"); if (touched && !bad && R.wide < lab.wide * 0.5) M.win("thin"); M.goals();
  };
  const set = (i, v) => { M.stop(); touched = true; y[i] = +keepIn(v, span).toFixed(2); draw(); };
  M.grips(() => X.map((x, i) => [x, y[i], 13])); M.drag((x, v, far) => { const d = X.map((a, i) => far(a, y[i])), i = d[0] < d[1] ? 0 : 1; return d[i] < 60 ? i : null; }, (i, x, v) => set(i, v));
  $("m-a").addEventListener("input", (e) => set(0, +e.target.value)); $("m-b").addEventListener("input", (e) => set(1, +e.target.value));
  $("m-fit").addEventListener("click", () => { const a = [...y], to = X.map((x) => (-lab.b - lab.w[0] * x) / lab.w[1]); touched = false; M.glide((t) => { y[0] = lerp(a[0], to[0], t); y[1] = lerp(a[1], to[1], t); draw(); }, null, 900); }); draw();
}

// ---------- who can reach whom ----------
function playReach(L, box) {
  const lab = L.play.lab, p = tableOf("river.csv").map((r) => [+r.east, +r.north]), yl = [0, 10], lims = [evenly(yl, -2.1), yl], COL = ["#f2a33a", "#2f9e6e", "#5b8def", "#d6559a", "#8a5cd6", "#1fa3b5", "#e0604a", "#a08a3a"], GREY = "#7b8494"; let eps = 0.5, need = 4, by = "reach", pick = p.findIndex((q) => q[0] < 2.2 && q[1] > 3 && q[1] < 5), touched = false;
  const M = modelPage(L, box, { lims, start: [], label: "A map of 103 homes. Homes in the same group have the same colour and are joined by wires. Gray homes are alone.", nums: [["groups", "groups"], ["alone", "homes left alone"]],
    controls: chooser("m-by", "Colour them with", [["reach", "DBSCAN, by reach"], ["pegs", "KMeans, 3 pegs"]], by) + slider("m-e", `<span id="m-en"></span>`, 0.2, 3, 0.1, eps) + slider("m-k", `<span id="m-kn"></span>`, 2, 10, 1, need) });
  const draw = () => {
    const R = reachGroups(p, eps, need), g = by === "reach" ? R.g : lab.pegs, cords = [], seen = new Set();
    if (by === "reach") p.forEach((a, i) => { if (R.g[i] < 0) return; R.near[i].filter((j) => j !== i && R.g[j] === R.g[i] && (R.core[i] || R.core[j])).sort((a1, b1) => Math.hypot(p[a1][0] - a[0], p[a1][1] - a[1]) - Math.hypot(p[b1][0] - a[0], p[b1][1] - a[1])).slice(0, 4).forEach((j) => { const key = i < j ? `${i}.${j}` : `${j}.${i}`; if (!seen.has(key)) { seen.add(key); cords.push([i, j]); } }); });
    const c = p[pick], ring = Array.from({ length: 49 }, (_, i) => [c[0] + eps * Math.cos((i * Math.PI) / 24), c[1] + eps * Math.sin((i * Math.PI) / 24)]), mine = R.near[pick].length;
    M.show([{ t: "cords", p: cords.map(([i, j]) => [p[i], p[j]]), cs: cords.map(([i]) => COL[g[i] % 8]) }, { t: "dots", p, cs: g.map((k) => (k < 0 ? GREY : COL[k % 8])), tips: g.map((k, i) => (k < 0 ? "alone" : `group ${k}`) + (by === "reach" ? `, reaches ${R.near[i].length - 1}` : "")), r: 3.6 }, ...(by === "reach" ? [{ t: "line", p: ring, c: "#ffd84a" }, { t: "dots", p: [c], c: "#ffd84a", r: 5.4 }] : [])]);
    M.set("groups", by === "reach" ? R.groups : 3); M.set("alone", by === "reach" ? R.alone : 0); $("m-e").value = eps; $("m-k").value = need; $("m-e").disabled = $("m-k").disabled = by === "pegs"; $("m-en").textContent = `Each home reaches ${eps.toFixed(1)} km`; $("m-kn").textContent = `It needs ${need} in reach, itself too`; pressed("m-by", by);
    M.tell(by === "pegs" ? "Every home goes to the nearest of three pegs. The river is cut up, and the loners are pushed into a group they don't belong to." : `The yellow home has ${mine} in reach, counting itself${R.core[pick] ? ", so it passes its group on." : R.g[pick] < 0 ? ". Too few, and nobody else can claim it: alone." : ". Too few to pass the group on, but a neighbour lets it in."} ${R.groups > 3 ? "The groups are still in bits. Reach further." : R.groups === 3 && R.alone <= 6 ? "River, village, town, and the loners left alone." : R.groups && R.groups < 3 && R.alone < 20 ? "Too far: separate places have melted together." : ""}`);
    if (touched && by === "reach" && R.groups === 3 && R.alone <= 6) M.win("three"); if (touched && by === "reach" && R.groups === 2 && R.alone < 10) M.win("melt"); M.goals();
  };
  M.drag((x, y, far) => { if (by !== "reach") return null; const d = p.map((q) => far(...q)), i = d.indexOf(Math.min(...d)); if (d[i] > 40) return null; pick = i; draw(); return 0; }, (_, x, y) => { const d = p.map((q) => Math.hypot(q[0] - x, q[1] - y)), i = d.indexOf(Math.min(...d)); if (i !== pick) { pick = i; draw(); } });
  $("m-e").addEventListener("input", (e) => { touched = true; eps = +e.target.value; draw(); }); $("m-k").addEventListener("input", (e) => { touched = true; need = +e.target.value; draw(); }); onChoose("m-by", (v) => { by = v; draw(); }); draw();
}

// ---------- the shadows ----------
function playShadow(L, box) {
  const lab = L.play.lab, rows = tableOf("goats.csv"), a = fairRuler(rows.map((r) => +r.chest)), b = fairRuler(rows.map((r) => +r.length)), p = a.map((x, i) => [x, b[i]]), yl = [-3, 3], lims = [evenly(yl, -(3 * CW) / CH), yl]; let turn = 100, touched = false;
  const M = modelPage(L, box, { lims, start: [], label: "Sixty goats as pins, and a yellow stick you can turn. Each goat's shadow falls straight onto the stick.", nums: [["keep", "of the spread kept"], ["lose", "lost"]],
    controls: slider("m-t", `<span id="m-name"></span>`, 0, 179, 1, turn) + `<div class="bar"><button class="btn" id="m-fit">Let PCA turn it</button></div>` });
  const draw = () => {
    const t = (turn * Math.PI) / 180, u = [Math.cos(t), Math.sin(t)], fall = p.map(([x, y]) => x * u[0] + y * u[1]), keep = shadowKeeps(p, t), long = Math.min(3.4, 2.9 / Math.max(0.01, Math.abs(u[1]))), pct = Math.round(keep * 100);
    M.show([{ t: "cords", p: p.map((q, i) => [q, [fall[i] * u[0], fall[i] * u[1]]]), cs: p.map(() => "#97a3b6") }, { t: "line", p: [[-long * u[0], -long * u[1]], [long * u[0], long * u[1]]], c: "#ffd84a" }, { t: "dots", p, c: PINS.well, r: 3.8, tips: rows.map((r) => `chest ${r.chest} cm, length ${r.length} cm`) }, { t: "dots", p: fall.map((f) => [f * u[0], f * u[1]]), c: "#2b2f38", r: 2.7, tips: fall.map((f) => `the one number: ${f.toFixed(2)}`) }]);
    M.set("keep", `${pct}%`); M.set("lose", `${100 - pct}%`); $("m-t").value = Math.round(turn); $("m-name").textContent = `Turned ${Math.round(turn)}°`;
    M.tell(keep >= 0.9 ? "Spread wide. One number now says how big a goat is, and hardly anything is lost." : keep <= 0.1 ? "Bunched up. Big goats and small goats cast nearly the same shadow, so this number tells you almost nothing." : "Turn it and watch the dark shadows spread out or bunch up.");
    if (touched && keep >= 0.9) M.win("keep"); if (touched && keep <= 0.1) M.win("lose"); M.goals();
  };
  const set = (v) => { M.stop(); touched = true; turn = ((Math.round(v) % 180) + 180) % 180; draw(); }, tip = () => { const t = (turn * Math.PI) / 180, l = Math.min(3.4, 2.9 / Math.max(0.01, Math.abs(Math.sin(t)))); return [Math.cos(t) * l, Math.sin(t) * l]; };
  M.grips(() => { const q = tip(); return [[...q, 13], [-q[0], -q[1], 13]]; }); M.drag((x, y, far) => { const q = tip(); return Math.min(far(...q), far(-q[0], -q[1])) < 60 ? 0 : null; }, (_, x, y) => { if (Math.hypot(x, y) > 0.3) set((Math.atan2(y, x) * 180) / Math.PI); });
  $("m-t").addEventListener("input", (e) => set(+e.target.value)); $("m-fit").addEventListener("click", () => { const a0 = turn, to = (Math.atan2(lab.way[1], lab.way[0]) * 180) / Math.PI; touched = false; M.glide((t) => { turn = lerp(a0, to, t); draw(); }, null, 900); }); draw();
}
const KIT_PLAY = { dials: playDials, forest: playForest, belt: playBelt, turns: playTurns, curve: playCurve, teach: playTeach, boost: playBoost, road: playRoad, reach: playReach, shadow: playShadow };
