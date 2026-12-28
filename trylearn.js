// The ends of the scikit-learn projects: a rent map, a field that moves and warms up, and a scale that weighs words.
// Inlined after tryit.js. The numbers come from the same scikit-learn models the learner built (R.lab, made at build time).

// ---------- the rent: any flat, and what the forest and the line would ask for it ----------
function tryRent(R, box) {
  const known = tableOf(R.file).map((r) => [+r.km, +r.size, +r.rent]), ads = tableOf(R.more).map((r, i) => ({ name: r.flat, at: [+r.km, +r.size], ask: +r.asking, fair: R.lab.fair[i] })), lims = [[0, 18.4], [15, 124]];
  const BANDS = [[20, "#3b6fb5"], [26, "#4d9ac0"], [32, "#63b89a"], [40, "#a9c46c"], [48, "#e8c04f"], [56, "#ee9445"], [999, "#e0604a"]], band = (v) => BANDS.find((b) => v < b[0])[1];
  const line = (km, size) => R.lab.line[0] + R.lab.line[1] * size + R.lab.line[2] * km, forest = (km, size) => R.lab.forest[keepIn(Math.round((size - 18) / 3), [0, 34]) * 36 + keepIn(Math.round(km * 2) - 1, [0, 35])], ask = { forest, line };
  const paint = Object.fromEntries(["forest", "line"].map((k) => { const out = []; for (let s = 18; s <= 120; s += 3) for (let a = 1, from = 1; a <= 36; a++) if (a === 36 || band(ask[k]((a + 1) / 2, s)) !== band(ask[k](a / 2, s))) { out.push([from / 2 - 0.25, s - 1.5, a / 2 + 0.25, s + 1.5, band(ask[k](from / 2, s))]); from = a + 1; } return [k, out]; }));
  const q = [9, 60]; let how = "forest", touched = false; const near = (a) => Math.abs(a.at[0] - q[0]) < 0.45 && Math.abs(a.at[1] - q[1]) < 3;
  const M = tryPage(box, { lims, start: [], label: "A map of rents. Kilometres from town go across and size goes up. Twelve adverts stand on it, and one flat you can drag.", nums: [["forest", "thousand, says the forest"], ["line", "thousand, says the line"]],
    play: { say: "Drag the yellow flat. Blue is cheap and red is dear. The other pins are the adverts: the red ones ask too much, and the white ones are fair.", xlabel: "Kilometres from town", ylabel: "Square metres", goals: [{ say: "Find a flat under 40 square metres that should cost more than 35 thousand.", when: "small" }, { say: "Find a flat where the forest and the line are 10 thousand apart or more.", when: "apart" }] },
    controls: chooser("m-how", "Paint the map with", [["forest", "the forest"], ["line", "the line"]], how) + slider("m-x", "Kilometres from town", 0.5, 18, 0.1, q[0]) + slider("m-y", "Size", 18, 120, 1, q[1]) });
  const draw = () => {
    const a = forest(...q), b = line(...q), gap = a - b, ad = ads.find(near), like = known.filter((k) => Math.abs(k[0] - q[0]) < 1.2 && Math.abs(k[1] - q[1]) < 12);
    M.show([{ t: "dots", p: known, cs: known.map((k) => band(k[2])), dim: known.map(() => true), tips: known.map((k) => `${k[1]} square metres, ${k[0]} km: ${k[2]} thousand`), r: 2.6 }, { t: "dots", p: ads.map((x) => x.at), cs: ads.map((x) => (x.ask > x.fair * 1.2 ? PINS.sick : "#f4f6fa")), tips: ads.map((x) => `${x.name} asks ${x.ask} thousand. Fair is about ${Math.round(x.fair)}.`), r: 5 }, { t: "dots", p: [q], c: "#ffd84a", r: 7 }], { tiles: paint[how] });
    M.set("forest", Math.round(a)); M.set("line", Math.round(b)); $("m-x").value = q[0]; $("m-y").value = q[1]; pressed("m-how", how);
    M.tell(ad ? `This is where ${ad.name} stands. It asks ${ad.ask} thousand, and a fair rent is about ${Math.round(ad.fair)}. ${ad.ask > ad.fair * 1.2 ? "Too much." : "That's fair."}` : `${Math.round(q[1])} square metres, ${(+q[0]).toFixed(1)} km out. ${Math.abs(gap) < 3 ? "The two models agree here." : `The line says ${Math.round(Math.abs(gap))} thousand ${gap > 0 ? "less" : "more"}. It ${gap < 0 ? "asks too much here" : q[0] < 4 ? "can't see how fast rents climb near town" : "keeps on falling out here, and real rents don't"}.`} ${like.length ? `${like.length} known ${like.length === 1 ? "flat is" : "flats are"} close by.` : "No known flat is close by, so both are guessing."}`);
    if (touched && q[1] < 40 && a > 35) M.win("small"); if (touched && Math.abs(gap) >= 10) M.win("apart"); M.goals();
  };
  const move = (x, y) => { touched = true; q[0] = +keepIn(x, [0.5, 18]).toFixed(1); q[1] = Math.round(keepIn(y, [18, 120])); draw(); };
  M.grips(() => [[...q, 14]]); M.drag((x, y, far) => (far(...q) < 60 ? 0 : null), (_, x, y) => move(x, y));
  $("m-x").addEventListener("input", (e) => move(+e.target.value, q[1])); $("m-y").addEventListener("input", (e) => move(q[0], +e.target.value));
  onChoose("m-how", (v) => { how = v; draw(); }); draw();
}

// ---------- the crops: one field to drag, twelve farms, and a world that warms ----------
function tryCrops(R, box) {
  const NAMES = { m: "maize", t: "tea", r: "rice", s: "sorghum" }, C = { m: "#e8b92f", t: "#2f9e6e", r: "#5b8def", s: "#e8694a" }, lims = [[225, 2325], [10.75, 35.25]], farms = tableOf(R.more).map((r) => [+r.rain, +r.temp, r.farmer]);
  const spot = (rain, temp) => keepIn(Math.round((rain - 250) / 50), [0, 41]) * 49 + keepIn(Math.round(temp * 2) - 22, [0, 48]), says = (how, rain, temp) => R.lab[how].map[spot(rain, temp)], agree = (rain, temp) => +R.lab.near.sure[spot(rain, temp)];
  const paint = Object.fromEntries(["near", "tree"].map((how) => { const out = [], at = (i, j) => R.lab[how].map[i * 49 + j]; for (let i = 0; i < 42; i++) for (let j = 0, from = 0; j < 49; j++) if (j === 48 || at(i, j + 1) !== at(i, j)) { out.push([225 + i * 50, 10.75 + from / 2, 275 + i * 50, 11.25 + j / 2, C[at(i, j)]]); from = j + 1; } return [how, out]; }));
  const q = [900, 22]; let how = "near", warm = 0, touched = false;
  const M = tryPage(box, { lims, start: [], label: "A map of fields painted by the crop that does well there. Twelve farms stand on it, and one field you can drag.", nums: [["grow", "will do well here"], ["change", "of 12 farms must change crop"]],
    play: { say: "Drag the white field. Yellow is maize, green is tea, blue is rice and red is sorghum. The pins are the twelve farms you advised. Then warm the world up, and watch the farms move.", xlabel: "Rain in a year, mm", ylabel: "Temperature, °C", goals: [{ say: "Find a field where the neighbours can't agree: half of them or fewer pick the winner.", when: "split" }, { say: "Warm it up until three farmers or more have to change crop.", when: "warm" }] },
    controls: chooser("m-w", "Warmer by", [["0", "today"], ["1", "1 °C"], ["2", "2 °C"], ["3", "3 °C"], ["4", "4 °C"]], "0") + chooser("m-how", "Ask", [["near", "15 neighbours"], ["tree", "the best tree"]], how) + slider("m-x", "Rain", 250, 2300, 10, q[0]) + slider("m-y", "Temperature", 11, 35, 0.1, q[1]) });
  const draw = () => {
    const was = R.lab[how].farms[0], now = R.lab[how].farms[warm], change = farms.filter((_, i) => was[i] !== now[i]), crop = says(how, ...q), sure = agree(...q);
    M.show([...(warm ? [{ t: "cords", p: farms.map((f) => [[f[0], f[1]], [f[0], f[1] + warm]]), cs: farms.map((_, i) => (was[i] !== now[i] ? PINS.sick : "#8a93a3")) }] : []), { t: "dots", p: farms.map((f) => [f[0], f[1] + warm]), cs: [...now].map((c) => C[c]), tips: farms.map((f, i) => `${f[2]}: ${NAMES[now[i]]}${was[i] !== now[i] ? `, was ${NAMES[was[i]]}` : ""}`), r: 5.2 }, { t: "dots", p: [q], c: "#ffffff", r: 7 }], { tiles: paint[how] });
    M.set("grow", NAMES[crop][0].toUpperCase() + NAMES[crop].slice(1)); M.set("change", change.length); $("m-x").value = q[0]; $("m-y").value = q[1]; pressed("m-how", how); pressed("m-w", warm);
    const votes = how === "near" ? (sure >= 9 ? "Nearly all 15 neighbours agree." : sure >= 5 ? `About ${sure * 10}% of the neighbours agree.` : "The neighbours can't agree. Go and look before you plant.") : says("near", ...q) === crop ? "The neighbours say the same." : `The neighbours say ${NAMES[says("near", ...q)]}.`;
    M.tell(`${votes} ${warm ? (change.length ? `${warm} °C warmer, and ${change.map((f) => `${f[2]} moves to ${NAMES[now[farms.indexOf(f)]]}`).join(", ")}.` : `${warm} °C warmer, and nobody has to change yet.`) : ""}`);
    if (touched && how === "near" && sure < 5) M.win("split"); if (change.length >= 3) M.win("warm"); M.goals();
  };
  const move = (x, y) => { touched = true; q[0] = Math.round(keepIn(x, [250, 2300]) / 10) * 10; q[1] = +keepIn(y, [11, 35]).toFixed(1); draw(); };
  M.grips(() => [[...q, 14]]); M.drag((x, y, far) => (far(...q) < 60 ? 0 : null), (_, x, y) => move(x, y));
  $("m-x").addEventListener("input", (e) => move(+e.target.value, q[1])); $("m-y").addEventListener("input", (e) => move(q[0], +e.target.value));
  onChoose("m-how", (v) => { how = v; draw(); }); onChoose("m-w", (v) => { warm = +v; draw(); }); draw();
}

// ---------- the messages: a scale with a pan for each side, and a block for every word ----------
// The same sum MultinomialNB does: start with how common tricks are, then add the pull of every word it knows.
const scamWords = (lab, text) => (text.toLowerCase().match(/[\p{L}\p{N}_]{2,}/gu) || []).map((w) => ({ w, pull: Object.hasOwn(lab.words, w) ? lab.words[w] : null }));
const scamSum = (lab, words) => lab.start + words.reduce((n, x) => n + (x.pull || 0), 0), scamChance = (sum) => 1 / (1 + Math.exp(-sum));
const SCALE = { arm: 112, pivot: 128, drop: 88, red: PINS.sick, blue: PINS.well };
function drawScale(P, { tilt, blocks, chance, line }) {
  const { arm: L, pivot: zp, drop } = SCALE, o = [], c = Math.cos(tilt), s = Math.sin(tilt), on = (x, z) => [x * c + z * s, zp - x * s + z * c], arc = (r, a, b, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const t = lerp(a, b, i / n); return [Math.sin(t) * r, zp - Math.cos(t) * r]; });
  // the foot, the post and the dial the pointer sweeps
  o.push(cast([[{ x: -56, y: -17, w: 112, d: 34, r: 6 }, 6], [[0, 0, 6], 60]], P, { on: { x: -172, y: -34, w: 344, d: 68 } }), tint(STEEL, S(slabOf({ x: -56, y: -17, w: 112, d: 34, r: 6 }, 0, 6, P, 5, 0.8), { tone: "mid" }) + Dt([[-50, -11], [50, -11], [-50, 11], [50, 11]].map(([x, y]) => iso([x, y, 6], P)), { size: 0.7 })) + tint(BRASS, S(slabOf({ x: -13, y: -12, w: 26, d: 24, r: 5 }, 6, 5, P, 5, 0.7), { tone: "hi" })));
  o.push(tint(STEEL, S(cylinder(0, 0, 5.4, 11, zp - 14, P, 24), { tone: "mid" })) + tint(BRASS, S(cylinder(0, 0, 7.4, 60, 3, P, 24), { tone: "hi" }) + S(cylinder(0, 0, 7.4, zp - 10, 8, P, 24), { tone: "hi" })));
  const cut = lerp(-0.42, 0.42, line), face = (a, b, col) => tint(col, slabXZ([...arc(96, a, b), ...arc(80, b, a)], 7, 9, P));
  o.push(face(-0.46, cut, SCALE.blue) + face(cut, 0.46, SCALE.red) + tint("#f4f6fa", Ln(Array.from({ length: 11 }, (_, i) => { const t = lerp(-0.42, 0.42, i / 10), [a, b] = [[Math.sin(t) * 82, zp - Math.cos(t) * 82], [Math.sin(t) * (i % 5 ? 86 : 91), zp - Math.cos(t) * (i % 5 ? 86 : 91)]]; return segment([a[0], 9.1, a[1]], [b[0], 9.1, b[1]], P); }).join(""), { tone: "hi" })));
  // the beam, thick in the middle, and what hangs from it
  o.push(tint("#b5793f", slabXZ([[-L - 5, -2.5], [-12, -6], [12, -6], [L + 5, -2.5], [L + 5, 2.5], [12, 6], [-12, 6], [-L - 5, 2.5]].map(([x, z]) => on(x, z)), -5, 5, P)));
  const turn = lerp(-0.42, 0.42, chance), tip = [Math.sin(turn) * 90, zp - Math.cos(turn) * 90], side = [Math.cos(turn) * 2.6, Math.sin(turn) * 2.6];
  o.push(tint("#ffd84a", slabXZ([[-side[0], zp - side[1]], [side[0], zp + side[1]], tip], 10, 11.4, P)) + tint(BRASS, slabXZ(Array.from({ length: 20 }, (_, i) => [Math.cos(i * Math.PI / 10) * 6.6, zp + Math.sin(i * Math.PI / 10) * 6.6]), 5, 13, P)));
  for (const [k, sign] of [["real", -1], ["trick", 1]]) {
    const [ex, ez] = on(sign * L, 0), z = ez - drop, mine = blocks.filter((b) => (b.pull < 0) === (sign < 0)), col = k === "real" ? SCALE.blue : SCALE.red;
    o.push(tint(BRASS, slabXZ(Array.from({ length: 14 }, (_, i) => [ex + Math.cos(i * Math.PI / 7) * 3.6, ez + Math.sin(i * Math.PI / 7) * 3.6]), 5, 8, P)) + `<path d="${[-43, 43].map((dx) => segment([ex, 6, ez - 3], [ex + dx, 0, z + 8], P)).join("")}" fill="none" stroke="#97a3b6" stroke-width="1.3"/>`);
    o.push(tint(col, S(slabOf({ x: ex - 46, y: -20, w: 92, d: 40, r: 9 }, z - 2, 10, P, 6, 0.8), { tone: "hi" }) + frontText(ex, 20.2, z + 0.4, k === "real" ? "REAL" : "TRICK", 7, P)));
    const tall = [z + 8, z + 8], put = (b, x, w, i) => { const h = b.h, z0 = tall[i] + (b.up || 0); o.push(`<g${b.up ? ` opacity="${(1 - b.up / 46).toFixed(2)}"` : ""}>${tint(b.usual ? "#8a93a3" : col, boxXZ(x, z0, w, h, -11, 11, P, frontText(x + w / 2, 11.2, z0 + h / 2 - 2.4, b.w, fitText(b.w, w - 4, Math.min(8.4, h - 1)), P)))}</g>`); };
    for (const b of mine) if (b.usual) { put(b, ex - 41, 82, 0); tall[0] += b.h; tall[1] += b.h; } else { const i = tall[1] < tall[0] - 0.01 ? 1 : 0; put(b, ex - 41 + i * 41.5, 40.5, i); tall[i] += b.h; }
  }
  return o.join("");
}
// The scale in its frame. weigh() drops the blocks of a message on the pans and lets the beam swing until it's calm.
function scaleStage(box) {
  const svg = box.querySelector(".d-fig svg"), P = fitProjection([...boxCorners({ x: -172, y: -34, w: 344, d: 68 }, -13, 0), [-160, 0, 160], [160, 0, 160]], DS.w, DS.h, { pad: 14, azimuth: 74, elevation: 22 }), back = `<g class="col enamel">${benchPlate({ x: -172, y: -34, w: 344, d: 68, r: 7 }, P)}</g>`, T = (DT.stage = { show() {} });
  let tilt = 0, speed = 0, raf = 0, last = 0, shown = 0.5, line = 0.5, blocks = [];
  svg.setAttribute("viewBox", `0 0 ${DS.w} ${DS.h}`);
  const paint = (chance) => { onBench(svg, back, drawScale(P, { tilt, blocks, chance, line })); };
  const settle = (goal, chance) => {
    cancelAnimationFrame(raf); if (still.matches) { tilt = goal; shown = chance; blocks.forEach((b) => (b.up = 0)); return paint(chance); } last = performance.now();
    const go = (now) => {
      if (T !== DT.stage || !DT.open || !svg.isConnected) return; const dt = Math.min(0.03, Math.max(0, (now - last) / 1000)); last = now;
      speed += (90 * (goal - tilt) - 9 * speed) * dt; tilt += speed * dt; shown += (chance - shown) * Math.min(1, dt * 7); for (const b of blocks) b.up = Math.max(0, (b.up || 0) - 190 * dt);
      const calm = Math.abs(goal - tilt) < 0.0006 && Math.abs(speed) < 0.004 && Math.abs(shown - chance) < 0.002 && blocks.every((b) => !b.up); if (calm) { tilt = goal; shown = chance; return paint(chance); } paint(shown); raf = requestAnimationFrame(go);
    }; go(last);
  };
  return { weigh: (known, start, at) => {
    line = at; const old = new Map(blocks.map((b) => [b.id, b])), count = {}, sum = start + known.reduce((n, x) => n + x.pull, 0), room = [0, 0];
    // heavy blocks at the bottom; words that hardly pull stay off the pans
    const fit = known.filter((x) => Math.abs(x.pull) >= 0.15).sort((a, b) => Math.abs(b.pull) - Math.abs(a.pull)).filter((x) => (room[+(x.pull > 0)] += 1) <= 8), usual = Math.abs(start) < 0.05 ? [] : [{ id: "usual", w: start < 0 ? "most are real" : "most are tricks", pull: start, usual: true, h: 9.5 }];
    blocks = [...usual, ...fit.map((x) => { count[x.w] = (count[x.w] || 0) + 1; return { id: x.w + count[x.w] + (x.pull > 0), w: x.w, pull: x.pull, h: 8 + 2.8 * Math.abs(x.pull) }; })].map((b) => ({ ...b, up: old.has(b.id) || !old.size ? old.get(b.id)?.up || 0 : 46 }));
    settle(Math.tanh(sum / 4) * 0.2, scamChance(sum));
  } };
}
function tryScam(R, box) {
  const LAB = R.lab, tried = ["You won 5000! Open the link to claim it now", "Come home soon, mum is asking for you", "New job for you. Pay 1000 for the uniform first"], GOALS = [{ say: "Get a message that says “send” and “PIN” past the scale.", when: "past" }, { say: "Write three words or more that the scale has never seen.", when: "new" }], won = new Set();
  let text = tried[0], line = 0.9, touched = false;
  box.innerHTML = `<p class="c-say">Write any message. Every word it knows lands on a pan, and the harder a word pulls, the bigger its block.</p><div class="d-two wide"><div class="d-left"><label class="t-msg"><span>The message</span><textarea id="t-text" rows="2" maxlength="140" spellcheck="false" autocapitalize="sentences"></textarea></label><div class="d-pick" id="t-ready"><span>Or try one of these</span>${["A trick", "A real one", "The job trick"].map((t, i) => `<button class="btn" data-v="${i}">${t}</button>`).join("")}</div><p class="t-words" aria-label="How each word pulls"></p><div class="d-nums"><p><b data-c="chance"></b><span>likely to be a trick</span></p><p><b data-c="does"></b><span>what your filter does</span></p></div>${chooser("t-line", "Block it when it's over", [["0.5", "50% sure"], ["0.9", "90% sure, yours"]], "0.9")}${TOLD}<p class="c-label">Can you do these?</p><ul class="d-goals"></ul><div class="c-after"></div></div><div class="d-right">${stageHtml("A scale with two pans. Words that belong to real messages sit on the left, and words that belong to tricks sit on the right.")}</div></div>`;
  const scale = scaleStage(box), $c = (k) => box.querySelector(`[data-c="${k}"]`);
  const read = () => {
    const words = scamWords(LAB, text), sum = scamSum(LAB, words), chance = scamChance(sum), known = words.filter((x) => x.pull !== null), strange = words.length - known.length;
    box.querySelector(".t-words").innerHTML = words.map((x) => `<span data-side="${x.pull === null ? "new" : Math.abs(x.pull) < 0.15 ? "light" : x.pull > 0 ? "trick" : "real"}" style="--p:${Math.round(Math.min(1, Math.abs(x.pull || 0) / 2.4) * 60 + 14)}%">${esc(x.w)}</span>`).join("") || "<em>Nothing to weigh yet.</em>";
    $c("chance").textContent = `${Math.round(chance * 100)}%`; $c("does").textContent = chance > line ? "Block it" : "Let it in"; pressed("t-line", line);
    const top = [...known].sort((a, b) => (chance > 0.5 ? b.pull - a.pull : a.pull - b.pull))[0], strong = top && (chance > 0.5 ? top.pull > 0.15 : top.pull < -0.15);
    box.querySelector(".d-told").innerHTML = say(!words.length ? "Write something first." : !known.length ? `It has never seen ${words.length === 1 ? "that word" : "any of those words"}. With nothing to weigh, all it can say is that most messages are real.` : `${strong ? `“${top.w}” pulls hardest towards ${chance > 0.5 ? "a trick" : "a real message"}.` : "No word pulls very hard."} ${strange ? `It has never seen ${strange === 1 ? "1 of these words" : `${strange} of these words`}, so ${strange === 1 ? "it doesn't" : "they don't"} count.` : ""} ${chance > 0.5 && chance <= line ? "It looks like a trick, but not surely enough to block." : ""}`);
    const has = (w) => words.some((x) => x.w === w); if (touched && has("pin") && has("send") && chance <= line) won.add(0); if (touched && words.length >= 3 && !known.length) won.add(1);
    goalList(box, GOALS, won); const end = box.querySelector(".c-after"); if (won.size === 2 && !end.innerHTML) end.innerHTML = `<p class="c-say"><b>You found both.</b> People who send tricks do this too: they hide the bad words among friendly ones. That's why a filter has to keep learning.</p>`;
    scale.weigh(known, LAB.start, line);
  };
  $("t-text").value = text; $("t-text").addEventListener("input", (e) => { text = e.target.value; touched = true; read(); });
  onChoose("t-ready", (v) => { text = tried[+v]; $("t-text").value = text; read(); }); onChoose("t-line", (v) => { line = +v; read(); }); read();
}
Object.assign(TRY, { rent: tryRent, crops: tryCrops, scam: tryScam });
