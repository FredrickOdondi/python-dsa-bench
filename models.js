// Models you can hold: the five machines of the last data section. Inlined after data.js.
//   near    a new mango on a wire to each of its nearest neighbours, which vote
//   tree    walls that split the riders; each side guesses what most of its pins are
//   alarm   a wire across the scores: everyone to the right sets it off
//   down    a ball in a valley that only feels the slope under it
//   groups  three pegs and the shoppers tied to them
const PINS = { warm: "#f2a33a", cool: "#2f9e6e", ask: "#f0593e", sick: "#e5484d", well: "#5b8def", a: "#f2a33a", b: "#2f9e6e", c: "#5b8def" };
const TOLD = `<p class="d-told" aria-live="polite"></p>`;
// The page every machine shares: what to do on the left, the chart stage on the right, sliders for the keyboard.
function modelPage(L, box, { nums, controls, label, lims, start }) {
  const Q = L.play, won = new Set(), [xl, yl] = lims;
  box.innerHTML = `<p class="c-say">${say(Q.say)}</p><div class="d-two wide"><div class="d-left"><div class="d-nums">${nums.map(([k, name]) => `<p><b data-c="${k}"></b><span>${name}</span></p>`).join("")}</div>${controls.includes("d-told") ? controls : controls + TOLD}<p class="c-label">Can you do these?</p><ul class="d-goals"></ul><div class="c-after"></div></div><div class="d-right">${stageHtml(label)}</div></div>`;
  const frame = (marks, more = {}) => ({ k: "chart", marks, xlim: xl, ylim: yl, xt: ticksFor(...xl), yt: ticksFor(...yl), title: "", xlabel: Q.xlabel, ylabel: Q.ylabel, legend: [], notes: [], ...more });
  const T = (DT.stage = stageIn(box, [frame(start)])), svg = box.querySelector(".d-fig svg"), S = chartXZ({ xlim: xl, ylim: yl });
  const at = (x, y) => iso([S.X(x), 6, S.Z(y)], T.P.chart), o = at(xl[0], yl[0]), ex = at(xl[1], yl[0]).map((v, i) => v - o[i]), ey = at(xl[0], yl[1]).map((v, i) => v - o[i]), det = ex[0] * ey[1] - ex[1] * ey[0];
  // from a place on the screen back to numbers on the axes
  const back = (e) => { const p = svgPoint(svg, e), d = [p[0] - o[0], p[1] - o[1]]; return [lerp(xl[0], xl[1], (d[0] * ey[1] - d[1] * ey[0]) / det), lerp(yl[0], yl[1], (ex[0] * d[1] - ex[1] * d[0]) / det)]; };
  let hold = null;
  const M = {
    T, at, won, frame, box, lims,
    grips: (list) => { T.over = () => list().map(([x, y, r = 12]) => { const [cx, cy] = at(x, y); return `<circle class="d-grip soft" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}"/>`; }).join(""); },
    show: (marks, more) => T.show(frame(marks, more), { animate: false }),
    set: (k, v) => { box.querySelector(`[data-c="${k}"]`).textContent = v; },
    tell: (t) => { const el = box.querySelector(".d-told"), h = say(t); if (el.innerHTML !== h) el.innerHTML = h; },
    win: (when) => { won.add(Q.goals.findIndex((g) => g.when === when)); },
    goals: () => { goalList(box, Q.goals, won); if (won.size === Q.goals.length && !Q.free) dataNext(box.querySelector(".c-after"), "Now write it yourself", "write", "play"); },
    // pick(x, y, px) says what was grabbed; move(what, x, y) follows it
    drag: (pick, move) => {
      svg.addEventListener("pointerdown", (e) => { const [x, y] = back(e), p = svgPoint(svg, e); hold = pick(x, y, (a, b) => { const q = at(a, b); return Math.hypot(q[0] - p[0], q[1] - p[1]); }); if (hold === null) return; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
      svg.addEventListener("pointermove", (e) => { if (hold !== null) move(hold, ...back(e)); });
      for (const ev of ["pointerup", "pointercancel"]) svg.addEventListener(ev, () => (hold = null));
    },
    // Glide from 0 to 1; stops by itself when the learner leaves or does something else.
    glide: (f, done, ms = 700) => { cancelAnimationFrame(M.raf); if (still.matches) { f(1); return done?.(); } const t0 = performance.now(), go = (now) => { if (T !== DT.stage || !DT.open) return; const t = Math.min(1, Math.max(0, (now - t0) / ms)); f(ease(t)); if (t < 1) M.raf = requestAnimationFrame(go); else done?.(); }; M.raf = requestAnimationFrame(go); },
    stop: () => cancelAnimationFrame(M.raf),
  };
  svg.style.touchAction = "none";
  return M;
}
const keepIn = (v, [a, b]) => Math.max(a, Math.min(b, v)), slider = (id, name, min, max, step, value) => `<label class="d-slide"><span>${name}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
const chooser = (id, name, list, on) => `<div class="d-pick" id="${id}" role="group" aria-label="${name}"><span>${name}</span>${list.map(([v, t]) => `<button class="btn" data-v="${v}" aria-pressed="${v === on}">${t}</button>`).join("")}</div>`;
const onChoose = (id, f) => $(id).addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) f(b.dataset.v); }), pressed = (id, v) => $(id).querySelectorAll("[data-v]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === String(v)));

// ---------- the nearest neighbours ----------
const nearestTo = (p, x, y, k) => p.map((q, i) => [Math.hypot(q[0] - x, q[1] - y), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, k).map((q) => q[1]);
function playNear(L, box) {
  const Q = L.play, p = Q.points, lims = [[0, 10], [0, 10]], q = [8, 8.5]; let k = 5, map = false, touched = false;
  const vote = (x, y, n) => { const yes = nearestTo(p, x, y, n).filter((i) => p[i][2]).length; return [yes, n - yes]; }, pins = { t: "dots", p, cs: p.map((d) => (d[2] ? PINS.warm : PINS.cool)) };
  const M = modelPage(L, box, { lims, start: [pins], label: "Forty mangoes as pins. Wires run from the new one to its nearest neighbours.", nums: [["yes", "say ripe"], ["no", "say not yet"]],
    controls: chooser("m-k", "Neighbours to ask", [1, 3, 5, 9, 15].map((n) => [String(n), n]), "5") + slider("m-x", "Softness", 0, 10, 0.1, q[0]) + slider("m-y", "Smell", 0, 10, 0.1, q[1]) + `<div class="bar"><button class="btn" id="m-map" aria-pressed="false">Paint every spot by its vote</button></div>` });
  // what the model would say everywhere: ask it at every little square
  const tiles = () => { const out = [], n = 40, m = 20; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const [a, b] = vote((i + 0.5) * 10 / n, (j + 0.5) * 10 / m, k); out.push([i * 10 / n, j * 10 / m, (i + 1) * 10 / n, (j + 1) * 10 / m, a > b ? PINS.warm : PINS.cool]); } return out; };
  let painted = null;
  const draw = () => {
    const ids = nearestTo(p, ...q, k), [a, b] = vote(...q, k), one = vote(...q, 1), nine = vote(...q, 9);
    M.show([pins, { t: "cords", p: ids.map((i) => [q, p[i]]), cs: ids.map((i) => (p[i][2] ? PINS.warm : PINS.cool)) }, { t: "dots", p: [q], c: PINS.ask, r: 6 }], { tiles: painted });
    M.set("yes", a); M.set("no", b); $("m-x").value = q[0]; $("m-y").value = q[1];
    const differ = one[0] > one[1] !== nine[0] > nine[1];
    M.tell(`${a > b ? "They say ripe" : "They say not yet"}, by ${Math.max(a, b)} to ${Math.min(a, b)}. ${differ ? `Ask 1 and it says ${one[0] ? "ripe" : "not yet"}. Ask 9 and it says ${nine[0] > nine[1] ? "ripe" : "not yet"}.` : "Asking 1 or asking 9 gives the same answer here."}`);
    if (touched && k === 5 && Math.abs(a - b) === 1) M.win("split"); if (touched && differ) M.win("differ"); M.goals();
  };
  const move = (x, y) => { touched = true; q[0] = +keepIn(x, lims[0]).toFixed(2); q[1] = +keepIn(y, lims[1]).toFixed(2); draw(); };
  M.grips(() => [[...q, 14]]); M.drag((x, y, far) => (far(...q) < 90 ? 0 : null), (_, x, y) => move(x, y));
  $("m-x").addEventListener("input", (e) => move(+e.target.value, q[1])); $("m-y").addEventListener("input", (e) => move(q[0], +e.target.value));
  onChoose("m-k", (v) => { k = +v; touched = true; pressed("m-k", v); painted = map ? tiles() : null; draw(); });
  $("m-map").addEventListener("click", () => { map = !map; $("m-map").setAttribute("aria-pressed", map); $("m-map").textContent = map ? "Wipe the paint off" : "Paint every spot by its vote"; painted = map ? tiles() : null; draw(); });
  draw();
}

// ---------- the tree of questions ----------
function playTree(L, box) {
  const Q = L.play, p = Q.points, lims = [[0, 25], [14, 72]], names = ["wait", "age"], whole = () => ({ x: [...lims[0]], y: [...lims[1]] });
  let leaves = [whole()], pick = 0, axis = 0, at = [15.5, 58.5], asked = [], touched = false, open = true;
  const M = modelPage(L, box, { lims, start: [], label: "Eighty riders as pins, and a wall that splits them in two.", nums: [["miss", "mistakes"], ["ask", "questions"]],
    controls: chooser("m-axis", "Ask about", [["0", "the wait"], ["1", "the age"]], "0") + `<label class="d-slide"><span id="m-name"></span><input type="range" id="m-at"></label><div class="bar"><button class="btn primary" id="m-keep">Keep this question</button><button class="btn" id="m-side">Split the other side</button><button class="btn" id="m-new">Start again</button></div><ol class="d-tree"></ol>` });
  const inside = (b, [x, y]) => x > b.x[0] && x <= b.x[1] && y > b.y[0] && y <= b.y[1];
  const cut = (b, ax, v) => [{ ...b, [ax ? "y" : "x"]: [(ax ? b.y : b.x)[0], v] }, { ...b, [ax ? "y" : "x"]: [v, (ax ? b.y : b.x)[1]] }];
  const judge = (b) => { const m = p.filter((q) => inside(b, q)), yes = m.filter((q) => q[2]).length; return { n: m.length, yes, says: yes * 2 >= m.length ? 1 : 0, wrong: Math.min(yes, m.length - yes) }; };
  const now = () => (open ? leaves.flatMap((b, i) => (i === pick ? cut(b, axis, at[axis]) : [b])) : leaves);
  // The questions read as sentences, from the walls round each room.
  const sentence = (b) => { const s = [], [x, y] = [b.x, b.y], whole2 = lims; if (x[0] > whole2[0][0]) s.push(`waited over ${Math.floor(x[0])} min`); if (x[1] < whole2[0][1]) s.push(`waited ${Math.floor(x[1])} min or less`); if (y[0] > whole2[1][0]) s.push(`older than ${Math.floor(y[0])}`); if (y[1] < whole2[1][1]) s.push(`${Math.floor(y[1])} or younger`); return s.join(", "); };
  const draw = () => {
    const rooms = now(), told = rooms.map(judge), wrong = told.reduce((n, t) => n + t.wrong, 0), n = asked.length + (open ? 1 : 0), b = leaves[pick];
    const ring = p.map((q) => { const t = told[rooms.findIndex((r) => inside(r, q))]; return t && t.says !== q[2]; });
    const wall = open ? { t: "line", p: axis ? [[b.x[0], at[1]], [b.x[1], at[1]]] : [[at[0], b.y[0]], [at[0], b.y[1]]], c: "#ffd84a" } : null;
    M.show([{ t: "dots", p, cs: p.map((q) => (q[2] ? PINS.warm : PINS.cool)), ring, r: 4 }, ...asked.map((w) => ({ t: "line", p: w, c: "#6b7488" })), ...(wall ? [wall] : [])], { tiles: rooms.map((r, i) => [r.x[0], r.y[0], r.x[1], r.y[1], told[i].says ? PINS.warm : PINS.cool]) });
    M.set("miss", wrong); M.set("ask", n);
    const s = $("m-at"), lim = axis ? b.y : b.x; s.disabled = !open; s.min = Math.ceil(lim[0]) + 0.5; s.max = Math.floor(lim[1]) - 0.5; s.step = 1; s.value = at[axis]; $("m-name").textContent = axis ? `Older than ${Math.floor(at[1])}?` : `Waited over ${Math.floor(at[0])} minutes?`;
    $("m-axis").querySelectorAll("button").forEach((x) => (x.disabled = !open)); $("m-keep").hidden = !open || asked.length > 1; $("m-side").hidden = !open || leaves.length < 2; pressed("m-axis", axis);
    box.querySelector(".d-tree").innerHTML = rooms.map((r, i) => `<li style="--c:${told[i].says ? PINS.warm : PINS.cool}">${esc(sentence(r).replace(/^./, (c) => c.toUpperCase()))}: <b>${told[i].says ? "comes back" : "doesn't"}</b> <span>(${told[i].n - told[i].wrong} of ${told[i].n} right)</span></li>`).join("");
    M.tell(!open ? "Two questions asked. Read the rules out loud: that's the whole model." : asked.length ? "Now split one of the two sides again." : "");
    if (touched && n === 1 && wrong <= 15) M.win("one"); if (touched && n === 2 && wrong <= 6) M.win("two"); M.goals();
  };
  const setAt = (v) => { const b = leaves[pick], lim = axis ? b.y : b.x; touched = true; at[axis] = Math.max(Math.ceil(lim[0]) + 0.5, Math.min(Math.floor(lim[1]) - 0.5, Math.round(v - 0.5) + 0.5)); draw(); };
  const middle = () => { const b = leaves[pick]; at = [b.x, b.y].map(([a, c]) => Math.floor((a + c) / 2) + 0.5); };
  M.grips(() => { if (!open) return []; const b = leaves[pick]; return [[axis ? (b.x[0] + b.x[1]) / 2 : at[0], axis ? at[1] : (b.y[0] + b.y[1]) / 2]]; });
  M.drag((x, y, far) => { if (!open) return null; const b = leaves[pick], near = axis ? far(keepIn(x, b.x), at[1]) : far(at[0], keepIn(y, b.y)); if (near < 40) return 0; const i = leaves.findIndex((r) => inside(r, [x, y])); if (i >= 0 && i !== pick) { pick = i; middle(); draw(); } return null; }, (_, x, y) => setAt(axis ? y : x));
  onChoose("m-axis", (v) => { axis = +v; draw(); }); $("m-at").addEventListener("input", (e) => setAt(+e.target.value));
  $("m-keep").addEventListener("click", () => { const b = leaves[pick]; asked.push(axis ? [[b.x[0], at[1]], [b.x[1], at[1]]] : [[at[0], b.y[0]], [at[0], b.y[1]]]); leaves = now(); if (asked.length > 1) open = false; else { pick = 0; axis = 1 - axis; middle(); } draw(); });
  $("m-side").addEventListener("click", () => { pick = (pick + 1) % leaves.length; middle(); draw(); });
  $("m-new").addEventListener("click", () => { leaves = [whole()]; asked = []; pick = 0; open = true; at = [15.5, 58.5]; draw(); });
  draw();
}

// ---------- the alarm ----------
function playAlarm(L, box) {
  const Q = L.play, W = 4, seen = {}, sick = Q.points.filter((q) => q[2]), lims = [[0, 100], [0, 16]]; let line = 50, touched = false;
  // people with nearly the same score stand on each other's shoulders, the sick ones at the bottom so they're easy to find
  const p = [...Q.points].sort((a, b) => b[2] - a[2] || a[0] - b[0]).map(([x, , s]) => { const c = Math.floor(x / W); seen[c] = (seen[c] || 0) + 1; return { x, s, at: [c * W + W / 2, seen[c] - 0.4] }; });
  const falseAt = (t) => Q.points.filter((q) => !q[2] && q[0] >= t).length, caughtAt = (t) => sick.filter((q) => q[0] >= t).length, all = Array.from({ length: 101 }, (_, t) => t);
  const leastFalse = Math.min(...all.filter((t) => caughtAt(t) === sick.length).map(falseAt)), mostCaught = Math.max(...all.filter((t) => !falseAt(t)).map(caughtAt));
  const M = modelPage(L, box, { lims, start: [], label: "120 people stacked by test score, and a wire you can slide. Everyone to its right sets off the alarm.", nums: [["hit", `sick, caught (of ${sick.length})`], ["lost", "sick, missed"], ["cry", "well, but alarmed"]],
    controls: slider("m-at", `<span id="m-name"></span>`, 0, 100, 1, line) + `<dl class="d-pair"><div><dt>Recall</dt><dd id="m-rec"></dd></div><div><dt>Precision</dt><dd id="m-pre"></dd></div></dl>` });
  const share = (a, b) => (b ? `<b>${Math.round((a / b) * 100)}%</b> <i style="--v:${a / b}"></i> <span>${a} of ${b}</span>` : `<b>–</b> <span>the alarm never rang</span>`);
  const draw = () => {
    const hit = caughtAt(line), cry = falseAt(line);
    M.show([{ t: "dots", p: p.map((q) => q.at), cs: p.map((q) => (q.s ? PINS.sick : PINS.well)), dim: p.map((q) => q.x < line), tips: p.map((q) => `score ${q.x}, ${q.s ? "sick" : "well"}`), r: 4.1 }, { t: "rule", way: "v", at: line, c: "#ffd84a", name: "the alarm" }], { tiles: line < 100 ? [[line, 0, 100, lims[1][1], "#ffd84a"]] : null });
    M.set("hit", hit); M.set("lost", sick.length - hit); M.set("cry", cry); $("m-at").value = line; $("m-name").textContent = `Ring the alarm at ${line} or more`; $("m-rec").innerHTML = share(hit, sick.length); $("m-pre").innerHTML = share(hit, hit + cry);
    M.tell(hit === sick.length ? `Nobody is missed. ${cry} healthy ${cry === 1 ? "person gets" : "people get"} a fright.` : !cry ? `Every alarm is real. ${sick.length - hit} sick people go home without help.` : "");
    if (touched && hit === sick.length && cry === leastFalse) M.win("all"); if (touched && !cry && hit === mostCaught) M.win("none"); M.goals();
  };
  const set = (v) => { touched = true; line = Math.round(keepIn(v, [0, 100])); draw(); };
  M.grips(() => [[line, 14.6]]); M.drag((x, y, far) => (far(line, keepIn(y, lims[1])) < 60 ? 0 : null), (_, x) => set(x)); $("m-at").addEventListener("input", (e) => set(+e.target.value)); draw();
}

// ---------- the valley ----------
function playDown(L, box) {
  const Q = L.play, p = Q.points, miss = (b) => meanOf(p.map(([x, y]) => (b * x - y) ** 2)), slope = (b) => meanOf(p.map(([x, y]) => 2 * (b * x - y) * x)), best = p.reduce((n, [x, y]) => n + x * y, 0) / p.reduce((n, [x]) => n + x * x, 0);
  const lims = [[-0.4, 9.2], [-40, 640]], curve = Array.from({ length: 61 }, (_, i) => { const b = lerp(...lims[0], i / 60); return [b, miss(b)]; }), rates = [["0.0005", "0.0005"], ["0.005", "0.005"], ["0.01", "0.01"], ["0.02", "0.02"], ["0.03", "0.03"], ["0.04", "0.04"]];
  let b = 1, from = 1, rate = "0.0005", path = [1], busy = false, walk = false;
  const M = modelPage(L, box, { lims, start: [], label: "A valley: how wrong each b is. A ball stands in it and an arrow shows which way is down.", nums: [["b", "b now"], ["slope", "slope here"], ["n", "steps taken"]],
    controls: chooser("m-rate", "Step size", rates, rate) + slider("m-from", `<span id="m-name"></span>`, 0, 9, 0.5, from) + `<code class="d-rule"></code><div class="bar"><button class="btn primary" id="m-step">Take a step</button><button class="btn" id="m-walk">Keep walking</button><button class="btn" id="m-new">Start again</button></div>` });
  const gone = () => b < lims[0][0] || b > lims[0][1], there = () => Math.abs(b - best) < 0.06;
  const draw = (ball = [b, miss(b)]) => {
    const s = slope(b), way = s > 0 ? -1 : 1, len = Math.min(1.1, 0.25 + Math.abs(s) / 260), tip = keepIn(b + way * len, lims[0]), steps = path.filter((x) => x >= lims[0][0] && x <= lims[0][1]).map((x) => [x, miss(x)]);
    M.show([{ t: "line", p: curve, c: "#5b8def" }, { t: "cords", p: path.slice(1).map((x, i) => [[path[i], miss(path[i])], [x, miss(x)]]).filter((c) => c.flat().every(Number.isFinite) && c.every((q) => q[0] >= lims[0][0] && q[0] <= lims[0][1] && q[1] <= lims[1][1])), cs: path.map(() => "#f0a08e") }, ...(busy || gone() || there() ? [] : [{ t: "line", p: [[b, miss(b)], [tip, miss(b) + s * (tip - b)]], c: "#ffd84a" }, { t: "dots", p: [[tip, miss(b) + s * (tip - b)]], c: "#ffd84a", r: 3.6 }]), { t: "dots", p: steps, c: "#f0a08e", r: 2.8 }, { t: "dots", p: [ball], c: PINS.ask, r: 6.5 }]);
    M.set("b", niceNum(+b.toFixed(2))); M.set("slope", niceNum(+s.toFixed(1))); M.set("n", path.length - 1); $("m-name").textContent = `Start from b = ${from}`;
    box.querySelector(".d-rule").innerHTML = paint(`b = ${niceNum(+b.toFixed(2))} - ${rate} * ${s < 0 ? `(${niceNum(+s.toFixed(1))})` : niceNum(+s.toFixed(1))}`);
    $("m-step").disabled = $("m-walk").disabled = busy || gone();
  };
  const after = () => {
    const n = path.length - 1;
    M.tell(gone() ? "You've climbed right out of the valley. Each step was so long that it landed higher up the other side." : there() ? `You're at the bottom, after ${n} ${n === 1 ? "step" : "steps"}. The slope is almost 0, so the steps die away by themselves.` : n >= 12 && Math.abs(path.at(-1) - path.at(-2)) < 0.12 ? "Tiny steps. You'll get there, but it will take a long time." : n > 1 && Math.sign(b - best) !== Math.sign(path.at(-2) - best) ? "You stepped right over the bottom. Now the slope points back the other way." : "");
    if (n && there() && n <= 6) M.win("quick"); if (gone()) M.win("fly"); M.goals();
  };
  const step = () => {
    if (gone()) return; const a = b, to = b - +rate * slope(b), ha = miss(a), hb = Math.min(miss(to), 900); busy = true;
    // the ball hops: up a little and over
    M.glide((t) => { b = a; draw([lerp(a, to, t), lerp(ha, hb, t) + Math.sin(Math.PI * t) * Math.min(90, 20 + Math.abs(to - a) * 60)]); }, () => { busy = false; b = to; path.push(b); draw(); after(); if (walk && !gone() && !there() && path.length < 41) later(step, still.matches ? 30 : 60); else walk = false; }, walk ? 260 : 650);
  };
  const reset = () => { M.stop(); halt(); busy = walk = false; b = from; path = [b]; M.tell(""); draw(); M.goals(); };
  $("m-step").addEventListener("click", () => { walk = false; step(); }); $("m-walk").addEventListener("click", () => { walk = true; step(); }); $("m-new").addEventListener("click", reset);
  onChoose("m-rate", (v) => { rate = v; pressed("m-rate", v); reset(); }); $("m-from").addEventListener("input", (e) => { from = +e.target.value; reset(); });
  M.grips(() => (busy || path.length > 1 ? [] : [[b, miss(b)]])); M.drag((x, y, far) => (!busy && path.length === 1 && far(b, miss(b)) < 45 ? 0 : null), (_, x) => { from = +(Math.round(keepIn(x, [0, 9]) * 2) / 2).toFixed(1); $("m-from").value = from; reset(); });
  draw(); M.goals();
}

// ---------- the pegs ----------
function playGroups(L, box) {
  const Q = L.play, p = Q.points, K = ["a", "b", "c"], lims = [[0, 24], [0, 22]], poor = Q.start; let pegs = poor.map((q) => [...q]), who = null, by = "none", turns = 0, next = "pick", sel = 0;
  const nearest = (P) => p.map(([x, y]) => P.map(([a, b]) => Math.hypot(a - x, b - y)).reduce((m, d, i, all) => (d < all[m] ? i : m), 0)), total = (P) => p.reduce((n, [x, y]) => n + Math.min(...P.map(([a, b]) => Math.hypot(a - x, b - y))), 0);
  const middles = (P, w) => P.map((q, i) => { const m = p.filter((_, j) => w[j] === i); return m.length ? [meanOf(m.map((s) => s[0])), meanOf(m.map((s) => s[1]))] : q; });
  // the best place for three pegs, found the same way from many starts
  let best = Infinity; for (let i = 0; i < p.length; i++) { let P = [p[i], p[(i * 7 + 5) % p.length], p[(i * 13 + 11) % p.length]]; for (let k = 0; k < 20; k++) P = middles(P, nearest(P)); best = Math.min(best, total(P)); }
  const M = modelPage(L, box, { lims, start: [], label: "48 shoppers as pins and three pegs. Each shopper is tied to its nearest peg.", nums: [["now", "total distance"], ["best", "best possible"]],
    controls: `<div class="bar"><button class="btn primary" id="m-pick">Everyone picks a peg</button><button class="btn" id="m-move">Move the pegs</button><button class="btn" id="m-new">Back to the poor places</button></div>` + TOLD + chooser("m-peg", "Hold a peg", K.map((k, i) => [String(i), k]), "0") + slider("m-x", "Across", 0, 24, 0.1, 3) + slider("m-y", "Up", 0, 22, 0.1, 10) });
  const draw = () => {
    M.show([...(who ? [{ t: "cords", p: p.map((q, j) => [q, pegs[who[j]]]), cs: who.map((i) => PINS[K[i]]) }] : []), { t: "dots", p, cs: p.map((_, j) => (who ? PINS[K[who[j]]] : "#9aa3b2")), r: 4 }, { t: "dots", p: pegs, cs: K.map((k) => PINS[k]), r: 8, names: K, tips: K.map((k) => `peg ${k}`) }]);
    M.set("now", who ? niceNum(+total(pegs).toFixed(0)) : "–"); M.set("best", niceNum(+best.toFixed(0))); $("m-x").value = pegs[sel][0]; $("m-y").value = pegs[sel][1]; pressed("m-peg", sel);
    $("m-pick").classList.toggle("primary", next === "pick"); $("m-move").classList.toggle("primary", next === "move"); $("m-move").disabled = !who;
  };
  const check = () => { if (by === "hand" && total(pegs) <= best * 1.1) M.win("hand"); M.goals(); };
  const drag = (i, x, y) => { M.stop(); by = "hand"; turns = 0; sel = i; pegs[i] = [keepIn(x, lims[0]), keepIn(y, lims[1])]; who = nearest(pegs); next = "move"; M.tell(""); draw(); check(); };
  $("m-pick").addEventListener("click", () => { M.stop(); const w = nearest(pegs), moved = who ? w.filter((x, j) => x !== who[j]).length : p.length; who = w; next = "move"; if (by === "none") by = "steps"; M.tell(moved ? (moved === p.length ? "Every shopper is tied to the nearest peg." : `${moved} ${moved === 1 ? "shopper" : "shoppers"} changed to a nearer peg.`) : "Nobody changed. Move the pegs once more to be sure."); draw(); });
  $("m-move").addEventListener("click", () => {
    M.stop(); const a = pegs.map((q) => [...q]), to = middles(pegs, who), far = Math.max(...a.map((q, i) => Math.hypot(q[0] - to[i][0], q[1] - to[i][1]))); turns++;
    if (far < 0.005) { M.tell(`Nothing moves any more, after ${turns - 1} ${turns === 2 ? "round" : "rounds"}. The pegs found the groups.`); if (by === "steps") M.win("settle"); return M.goals(); }
    $("m-move").disabled = $("m-pick").disabled = true;
    M.glide((t) => { pegs = a.map((q, i) => [lerp(q[0], to[i][0], t), lerp(q[1], to[i][1], t)]); draw(); $("m-move").disabled = $("m-pick").disabled = true; }, () => { pegs = to; next = "pick"; $("m-pick").disabled = false; M.tell("Each peg moved to the middle of its own shoppers. Now some may have a nearer peg."); draw(); });
  });
  $("m-new").addEventListener("click", () => { M.stop(); pegs = poor.map((q) => [...q]); who = null; by = "none"; turns = 0; next = "pick"; $("m-pick").disabled = false; M.tell(""); draw(); });
  onChoose("m-peg", (v) => { sel = +v; draw(); }); $("m-x").addEventListener("input", (e) => drag(sel, +e.target.value, pegs[sel][1])); $("m-y").addEventListener("input", (e) => drag(sel, pegs[sel][0], +e.target.value));
  M.grips(() => pegs.map((q) => [...q, 13])); M.drag((x, y, far) => { const d = pegs.map((q) => far(...q)), i = d.indexOf(Math.min(...d)); return d[i] < 45 ? i : null; }, drag);
  draw(); M.goals();
}
