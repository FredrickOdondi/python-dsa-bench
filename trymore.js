// The ends of the four newest science projects: a bar for loans, a bakery, a road map to make safer, and a bean sorter.
// Inlined after trylearn.js. Every number comes from the learner's own models (R.lab) or the project's file.

// ---------- the sums, held against pandas in check-kit.mjs ----------
const loanSum = (people, bar, extra) => people.reduce((n, [chance, amount, paid]) => (chance > bar ? { made: n.made + amount * (paid ? extra : -1), yes: n.yes + 1, bad: n.bad + (paid ? 0 : 1), missed: n.missed } : { ...n, missed: n.missed + paid }), { made: 0, yes: 0, bad: 0, missed: 0 });
const breadDay = (bake, wanted) => { const sold = Math.min(bake, wanted); return { sold, stale: bake - sold, without: wanted - sold, made: 60 * sold - 40 * bake }; };
const inShift = (hour, from, long) => (hour - from + 24) % 24 < long;

// ---------- the loans: one bar to slide ----------
function tryLoans(R, box) {
  const L = R.lab, names = tableOf(R.more).map((r, i) => [L.ask[i] * 100, +r.amount, r.name]), lims = [[0, 102], [0, 64]];
  let bar = 50, extra = 20; const thousand = (v) => `${v < 0 ? "-" : ""}${Math.abs(Math.round(v))}`;
  const M = tryPage(box, { lims, start: [], label: "Loans as pins. The chance of paying back goes across and the size of the loan goes up. A bar you can slide splits them into yes and no.", nums: [["made", "thousand made on the 180 you know"], ["box", "thousand made on the 80 locked away"]],
    play: { say: "Slide the bar. Everyone to the right of it gets a loan. Green paid back and red never did. The yellow pins are the ten people waiting.", xlabel: "Chance of paying back, %", ylabel: "Asked for, thousands", goals: [{ say: "With 20% on top, find a bar that makes more than 230 thousand on the 180 you know.", when: "best" }, { say: "Ask for only 10% on top, and still make money on them.", when: "kind" }] },
    controls: chooser("m-i", "On top", [["10", "10%"], ["20", "20%"], ["30", "30%"], ["50", "50%"]], "20") + slider("m-x", `<span id="m-xn"></span>`, 0, 98, 1, bar) });
  const pins = (list) => list.map(([c, a]) => [c * 100, a]), known = pins(L.known);
  const draw = () => {
    const a = loanSum(L.known, bar / 100, extra / 100), b = loanSum(L.locked, bar / 100, extra / 100), yes = names.filter((n) => n[0] > bar), need = Math.round(100 / (1 + extra / 100));
    M.show([{ t: "dots", p: known, cs: L.known.map((k) => (k[2] ? PINS.cool : PINS.sick)), dim: known.map((k) => k[0] <= bar), tips: L.known.map((k) => `${k[1]} thousand, ${Math.round(k[0] * 100)}% sure: ${k[2] ? "paid back" : "never paid"}`), r: 3.6 }, { t: "dots", p: names.map((n) => [n[0], n[1]]), cs: names.map(() => "#ffd84a"), tips: names.map((n) => `${n[2]}: ${Math.round(n[0])}%`), r: 5 }, { t: "cords", p: [[[bar, 0], [bar, 64]]], cs: ["#ffffff"] }, { t: "dots", p: [[bar, 32]], c: "#ffffff", r: 7 }], { tiles: [[0, 0, bar, 64, "#8a93a3"], [bar, 0, 102, 64, PINS.cool]] });
    M.set("made", thousand(a.made)); M.set("box", thousand(b.made)); $("m-x").value = bar; $("m-xn").textContent = `Lend when the chance is over ${bar}%`; pressed("m-i", extra);
    M.tell(`${a.bad} of your ${a.yes} loans never come back, and you turned away ${a.missed} ${a.missed === 1 ? "person" : "people"} who would have paid. At ${extra}% on top, a loan is only worth it if you're about ${need}% sure. ${yes.length ? `Today you'd say yes to ${yes.map((n) => n[2]).join(", ")}.` : "Today you'd say no to everybody."}`);
    if (extra === 20 && a.made > 230) M.win("best"); if (extra === 10 && a.made > 0 && a.yes) M.win("kind"); M.goals();
  };
  const move = (x) => { bar = Math.round(keepIn(x, [0, 98])); draw(); };
  M.grips(() => [[bar, 32, 15]]); M.drag((x, y, far) => (Math.abs(x - bar) < 8 || far(bar, 32) < 60 ? 0 : null), (_, x) => move(x));
  $("m-x").addEventListener("input", (e) => move(+e.target.value)); onChoose("m-i", (v) => { extra = +v; draw(); }); draw();
}

// ---------- the crashes: bumps that stay, or a car that watches for four hours ----------
function tryBlackspots(R, box) {
  const rows = tableOf(R.file).map((r, i) => ({ at: [+r.east, +r.north], hour: +r.hour, hurt: +r.hurt, spot: R.lab.spot[i] })), REACH = 1.2, SHIFT = 4, lims = [[0, 16.4], [0, 9.4]], C = { "-1": "#8a93a3", 0: "#f2a33a", 1: "#2f9e6e", 2: "#f0593e", 3: "#5b8def" }, FIX = ["#d99a00", "#a03fb0", "#0f8fb3", "#3a4458"], K = ["a", "b", "c", "d"], START = [[1.5, 8], [4, 8], [11.5, 8], [14.5, 8]];
  let kind = "bumps", from = 6, sel = 0, bumps = START.map((q) => [...q]), car = [8, 5], touched = false; const clock = (h) => `${h % 12 || 12} ${h % 24 < 12 ? "am" : "pm"}`;
  const M = tryPage(box, { lims, start: [], label: "A map of 150 crashes, and things you can place on it to make the roads safer.", nums: [["hurt", "hurt people within reach"], ["share", "of everybody hurt that year"]],
    play: { say: "Drag things onto the map. The ring around each one shows what it reaches: 1.2 kilometres. Speed bumps work all day. The police car only watches for four hours, so the clock matters too.", xlabel: "Kilometres east", ylabel: "Kilometres north", goals: [{ say: "Place the four speed bumps so they cover 100 hurt people or more.", when: "bumps" }, { say: "Put the police car in the right place at the right time, and cover 25 or more in one shift.", when: "car" }] },
    controls: chooser("m-k", "You have", [["bumps", "4 speed bumps"], ["car", "1 police car"]], kind) + chooser("m-w", "Hold bump", K.map((k, i) => [String(i), k]), "0") + slider("m-h", `<span id="m-hn"></span>`, 0, 23, 1, from) + slider("m-x", "East", 0.2, 16.2, 0.1, 1.5) + slider("m-y", "North", 0.2, 9.2, 0.1, 8) });
  const draw = () => {
    const isCar = kind === "car", posts = isCar ? [car] : bumps, on = rows.map((r) => !isCar || inShift(r.hour, from, SHIFT)), who = rows.map((r, i) => { if (!on[i]) return -1; const d = posts.map((p) => Math.hypot(p[0] - r.at[0], p[1] - r.at[1])), k = d.indexOf(Math.min(...d)); return d[k] <= REACH ? k : -1; }), hit = rows.filter((_, i) => who[i] >= 0), sum = hit.reduce((n, r) => n + r.hurt, 0), held = posts[isCar ? 0 : sel];
    const ring = (p) => Array.from({ length: 28 }, (_, i) => [i, i + 1].map((k) => [keepIn(p[0] + Math.cos((k * Math.PI) / 14) * REACH, lims[0]), keepIn(p[1] + Math.sin((k * Math.PI) / 14) * REACH, lims[1])]));
    M.show([{ t: "cords", p: posts.flatMap(ring), cs: posts.flatMap((_, i) => Array(28).fill(FIX[i])) }, { t: "cords", p: rows.flatMap((r, i) => (who[i] >= 0 ? [[r.at, posts[who[i]]]] : [])), cs: who.filter((w) => w >= 0).map((w) => FIX[w]) }, { t: "dots", p: rows.map((r) => r.at), cs: rows.map((r) => C[r.spot]), dim: rows.map((_, i) => !on[i]), tips: rows.map((r) => `${clock(r.hour)}: ${r.hurt} hurt`), r: 3.8 }, { t: "dots", p: posts, cs: posts.map((_, i) => FIX[i]), names: isCar ? ["car"] : K, r: 8 }]);
    M.set("hurt", sum); M.set("share", `${Math.round((sum / 226) * 100)}%`); pressed("m-k", kind); pressed("m-w", sel); $("m-w").hidden = isCar; $("m-h").closest("label").hidden = !isCar; $("m-h").value = from; $("m-hn").textContent = `Shift: ${clock(from)} to ${clock(from + SHIFT)}`; $("m-x").value = held[0]; $("m-y").value = held[1];
    const busy = Object.entries(hit.reduce((n, r) => ((n[r.spot] = (n[r.spot] || 0) + 1), n), {})).sort((a, b) => b[1] - a[1])[0];
    M.tell(!hit.length ? (isCar ? "Nothing happens near the car in these hours. Move it, or turn the clock." : "No crash is within reach yet. Drag a bump to a crowded place.") : isCar ? `${hit.length} ${hit.length === 1 ? "crash" : "crashes"} near the car between ${clock(from)} and ${clock(from + SHIFT)}. ${busy[0] === "2" ? "The bend is a night problem." : busy[0] === "1" ? "This road is a morning problem." : busy[0] === "0" ? "This road is an evening problem." : "The faint pins happened at other hours."}` : `${hit.length} crashes are covered. ${busy[0] === "2" ? "The bend is long, so one bump can't cover it all." : ""} The grey ones are bad luck, and hardly worth a bump.`);
    if (touched && !isCar && sum >= 100) M.win("bumps"); if (touched && isCar && sum >= 25) M.win("car"); M.goals();
  };
  const put = (i, x, y) => { touched = true; const q = [+keepIn(x, [0.2, 16.2]).toFixed(1), +keepIn(y, [0.2, 9.2]).toFixed(1)]; if (kind === "car") car = q; else { sel = i; bumps[i] = q; } draw(); }, held = () => (kind === "car" ? car : bumps[sel]);
  M.grips(() => (kind === "car" ? [car] : bumps).map((q) => [...q, 13])); M.drag((x, y, far) => { const d = (kind === "car" ? [car] : bumps).map((q) => far(...q)), i = d.indexOf(Math.min(...d)); return d[i] < 45 ? i : null; }, put);
  $("m-x").addEventListener("input", (e) => put(sel, +e.target.value, held()[1])); $("m-y").addEventListener("input", (e) => put(sel, held()[0], +e.target.value)); $("m-h").addEventListener("input", (e) => { touched = true; from = +e.target.value; draw(); });
  onChoose("m-k", (v) => { kind = v; draw(); }); onChoose("m-w", (v) => { sel = +v; draw(); }); draw();
}

// A figure of its own in the stage frame, with a loop that stops when the learner leaves.
function tryRig(box, plan, tall, view) {
  const svg = box.querySelector(".d-fig svg"), P = fitProjection([...boxCorners(plan, -10, 0), ...tall], DS.w, DS.h, { pad: 14, ...view }), back = `<g class="col enamel">${benchPlate({ ...plan, r: 7 }, P)}</g>`, T = (DT.stage = { show() {} }); let raf = 0; svg.setAttribute("viewBox", `0 0 ${DS.w} ${DS.h}`);
  return { P, paint: (inner) => onBench(svg, back, inner), stop: () => cancelAnimationFrame(raf),
    run: (ms, f, then) => { cancelAnimationFrame(raf); if (still.matches) { f(1); return then?.(); } const t0 = performance.now(), go = (now) => { if (T !== DT.stage || !DT.open || !svg.isConnected) return; const t = Math.min(1, Math.max(0, (now - t0) / ms)); f(t); if (t < 1) raf = requestAnimationFrame(go); else then?.(); }; raf = requestAnimationFrame(go); } };
}

// ---------- the bakery: bake first, then find out who comes ----------
const LOAF = 5, RACK = { cols: 10, rows: 5, w: 31, h: 30 };
const loafShape = (x, z) => [[-11.5, 0], [11.5, 0], [12, 9], [13.6, 12.5], [11, 17], [5, 19], [-5, 19], [-11, 17], [-13.6, 12.5], [-12, 9]].map(([a, b]) => [x + a, z + b]);
function drawBakery(P, { loaves, gone, stale, without, sign, sub }) {
  const o = [], { cols, rows, w, h } = RACK, W = (cols * w) / 2 + 6, z0 = 12, top = z0 + rows * h, wood = "#a8713c";
  // the back, the feet and the sides of the rack
  o.push(cast([[{ x: -W - 6, y: -20, w: 2 * W + 12, d: 34, r: 1 }, 60]], P, { on: { x: -182, y: -36, w: 364, d: 96 } }), tint("#5b3b20", boxXZ(-W, 4, 2 * W, top + 2, -20, -16, P)), tint(wood, boxXZ(-W - 6, 0, 6, top + 8, -20, 14, P)));
  for (let r = 0; r < rows; r++) {
    const z = z0 + r * h; o.push(tint(wood, boxXZ(-W, z - 5, 2 * W, 5, -18, 14, P)));
    // a lip with a brass pin at each end, so the loaves can't slide off
    for (let c = 0; c < cols; c++) { const i = r * cols + c; if (i >= loaves) break; if (i < gone) continue; const x = -W + 6 + w * (c + 0.5); o.push(tint(stale ? "#8d8479" : "#dc9a4a", slabXZ(loafShape(x, z), -12, 10, P)) + `<path d="${[-5, 1, 7].map((d) => segment([x + d - 3, 10.1, z + 12], [x + d, 10.1, z + 16.4], P)).join("")}" fill="none" stroke="${stale ? "#5d564d" : "#8a5118"}" stroke-width="1.5" stroke-linecap="round"/>`); }
    o.push(tint("#c98d4e", boxXZ(-W, z - 5, 2 * W, 6, 14, 16, P)), ball(iso([-W + 4, 16.3, z - 2], P), 1.5, BRASS, P.scale), ball(iso([W - 4, 16.3, z - 2], P), 1.5, BRASS, P.scale));
  }
  o.push(tint(wood, boxXZ(W, 0, 6, top + 8, -20, 14, P)), tint("#e5533d", boxXZ(-W - 10, top + 8, 2 * W + 20, 26, -22, 18, P, frontText(-W + 82, 18.3, top + 15, sign, 17, P) + frontText(W - 78, 18.3, top + 15.5, sub, 15, P))));
  // everybody who went home with nothing stands in front
  for (let i = 0; i < Math.min(16, Math.ceil(without / LOAF)); i++) { const x = -W + 14 + i * 20; o.push(tint("#5b8def", S(cylinder(x, 44, 6, 0, 15, P, 16), { tone: "hi" })), ball(iso([x, 44, 20.5], P), 5.4, "#e7b48a", P.scale)); }
  return o.join("");
}
function tryBread(R, box) {
  const days = R.lab.days, DAY = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], GOALS = [{ say: "Get within 5 loaves of what people wanted." }, { say: "Keep the shop open for seven days, then see who made more." }], won = new Set(), W = (RACK.cols * RACK.w) / 2, money = (v) => Math.round(v).toLocaleString("en-US");
  let k = 0, bake = 120, open = false, busy = false, mine = 0, its = 0, n = 0;
  box.innerHTML = `<p class="c-say">It's 4 in the morning. You know the day and the rain, and nothing else. Bake, open the shop, and see who comes. Each loaf in the picture stands for five, and so does each person who went home with nothing. These are the 60 days your model had never seen, and it bakes next door.</p><div class="d-two wide"><div class="d-left"><p class="c-say" id="k-day"></p>${slider("k-bake", `<span id="k-n"></span>`, 0, 250, 5, bake)}<div class="bar"><button class="btn primary" id="k-go">Open the shop</button></div><div class="d-nums"><p><b data-c="mine"></b><span>shillings you made</span></p><p><b data-c="its"></b><span>shillings your model made</span></p></div>${TOLD}<p class="c-label">Can you do these?</p><ul class="d-goals"></ul><div class="c-after"></div></div><div class="d-right">${stageHtml("A bakery rack. Loaves leave it as people buy them, stale ones stay behind, and people who got nothing stand in front.")}</div></div>`;
  const rig = tryRig(box, { x: -182, y: -36, w: 364, d: 96 }, [[-W - 16, -20, 200], [W + 16, -20, 200]], { azimuth: 74, elevation: 18 }), $c = (c) => box.querySelector(`[data-c="${c}"]`), tell = (t) => { box.querySelector(".d-told").innerHTML = say(t); };
  const show = (t) => {
    const [date, day, , rain, wanted] = days[k], d = breadDay(bake, wanted);
    rig.paint(drawBakery(rig.P, { loaves: Math.ceil(bake / LOAF), gone: open ? Math.floor((d.sold * t) / LOAF) : 0, stale: open && t === 1 && d.stale > 0, without: open && t === 1 ? d.without : 0, sign: `${DAY[day].slice(0, 3).toUpperCase()} ${date.toUpperCase()}`, sub: open ? `${Math.round(d.sold * t)} SOLD` : `RAIN: ${rain} MM` }));
    $("k-day").innerHTML = `<b>${DAY[day]}, ${date}.</b> ${rain ? `${rain} millimetres of rain.` : "No rain."}`; $("k-n").textContent = `Bake ${bake} loaves`; $("k-bake").value = bake; $("k-bake").disabled = open; $c("mine").textContent = money(mine); $c("its").textContent = money(its); $("k-go").textContent = open && !busy ? "Next morning" : "Open the shop"; $("k-go").disabled = busy;
  };
  const goals = () => { goalList(box, GOALS, won); const end = box.querySelector(".c-after"); if (won.size === 2 && !end.innerHTML) end.innerHTML = `<p class="c-say"><b>You did both.</b> The model isn't cleverer than you. It just remembers 240 days at once, and it never feels lucky.</p>`; };
  const close = () => {
    const [, , , , wanted, guess] = days[k], a = breadDay(bake, wanted), b = breadDay(guess, wanted); mine += a.made; its += b.made; n++; busy = false; show(1); if (Math.abs(bake - wanted) <= 5) won.add(0); if (n >= 7) won.add(1);
    tell(`People wanted ${wanted}. ${a.stale ? `${a.stale} of yours went stale.` : a.without ? `${a.without} people went home with nothing.` : "You baked exactly enough."} Your model baked ${guess}${Math.abs(guess - wanted) < Math.abs(bake - wanted) ? ", and that was closer." : Math.abs(guess - wanted) > Math.abs(bake - wanted) ? ". You were closer!" : ", just as close as you."} ${n % 7 === 0 ? `That's ${n} days. ${mine > its ? `You're ${money(mine - its)} ahead of it.` : mine === its ? "You made the same." : `It's ${money(its - mine)} ahead of you.`}` : ""}`); goals();
  };
  $("k-bake").addEventListener("input", (e) => { if (open) return; bake = +e.target.value; show(0); });
  $("k-go").addEventListener("click", () => { if (busy) return; if (open) { open = false; k = (k + 1) % days.length; tell(""); return show(0); } open = busy = true; tell(""); rig.run(1500, show, close); });
  show(0); goals();
}

// ---------- the beans: choose what the machine may measure ----------
const BEAN = { k: { name: "kidney", c: "#b23a34" }, p: { name: "pinto", c: "#dba36a" }, b: { name: "butter", c: "#f3ead0" } }, BINS = ["k", "p", "b"], BINX = { k: -112, p: 0, b: 112 }, SENSE = ["length", "width", "thick", "weight", "dark"];
const beanShape = (x, z, s) => [[-6, 0], [-4.6, 3.4], [-1.6, 4.4], [1.6, 4.4], [4.6, 3.4], [6, 0], [5, -2.8], [2.6, -3], [0, -1.7], [-2.6, -3], [-5, -2.8]].map(([a, b]) => [x + a * s, z + b * s]);
function drawSorter(P, { on, flying, landed, roll }) {
  const o = [], w = 172, bean = (k, x, z, y, wrong) => tint(BEAN[k].c, slabXZ(beanShape(x, z, k === "b" ? 1.2 : k === "k" ? 1.05 : 0.95), y - 4, y, P)) + (wrong ? `<path d="${pathOf(Array.from({ length: 14 }, (_, i) => iso([x + Math.cos((i * Math.PI) / 7) * 8.6, y + 0.4, z + Math.sin((i * Math.PI) / 7) * 7], P)), true)}" fill="none" stroke="#ff3b4e" stroke-width="2"/>` : "");
  // the belt on its legs, at the back
  o.push(cast([[{ x: -w, y: -42, w: 2 * w, d: 30, r: 3 }, 10, 40]], P, { on: { x: -184, y: -52, w: 368, d: 92 } }));
  for (const x of [-150, -50, 50, 146]) o.push(tint(STEEL, boxXZ(x, 0, 6, 84, -34, -28, P)));
  o.push(tint(STEEL, S(slabOf({ x: -w, y: -42, w: 2 * w, d: 30, r: 3 }, 84, 7, P, 4, 0.6), { tone: "mid" })), tint(DARK, S(slabOf({ x: -w + 3, y: -39, w: 2 * w - 6, d: 24, r: 2 }, 91, 1.6, P, 3, 0.3), { tone: "mid", crease: "none" })));
  const marks = []; for (let x = -w + 8 + (roll % 14); x < w - 6; x += 14) marks.push(segment([x, -38, 92.8], [x, -16, 92.8], P)); o.push(tint("#97a3b6", `<g opacity=".5">${Ln(marks.join(""), { tone: "lo" })}</g>`));
  // five eyes over the belt: lit when they may look
  const arch = SENSE.map((s, i) => { const x = -132 + i * 66, c = on[i] ? "#ffd84a" : "#a9b3c4"; return { back: tint(STEEL, boxXZ(x - 3, 91, 6, 40, -41, -38, P)), front: tint(c, boxXZ(x - 29, 122, 58, 20, -42, -12, P, frontText(x, -11.7, 128.2, s.toUpperCase(), 9.6, P))) + ball(iso([x, -14, 118.5], P), 3, on[i] ? "#ffef9a" : "#3a4150", P.scale) }; });
  o.push(arch.map((a) => a.back).join(""), flying.filter((f) => !f.down).map((f) => bean(f.k, f.x, 98, -24)).join(""), arch.map((a) => a.front).join(""));
  // three glass bins in front
  for (const b of BINS) {
    const x = BINX[b], mine = landed.filter((l) => l.to === b);
    o.push(tint("#2a3140", boxXZ(x - 52, 4, 104, 58, -6, -3, P)), tint(STEEL, boxXZ(x - 54, 0, 108, 5, -6, 24, P)));
    mine.forEach((l, i) => { const row = Math.floor(i / 8), c = i % 8; o.push(bean(l.k, x - 44.5 + c * 12.4 + (row % 2) * 2, 20 + row * 8.2, 10, l.k !== b)); });
    o.push(`<path class="hd-glass" d="${pathOf([[x - 52, 5], [x + 52, 5], [x + 52, 62], [x - 52, 62]].map(([a, z]) => iso([a, 22, z], P)), true)}"/>`, tint(BEAN[b].c, boxXZ(x - 34, 1, 68, 14, 24, 27, P, frontText(x, 27.3, 4.6, BEAN[b].name.toUpperCase(), 8.6, P))));
  }
  o.push(flying.filter((f) => f.down).map((f) => bean(f.k, f.x, f.z, f.y)).join(""));
  return o.join("");
}
function tryBeans(R, box) {
  const L = R.lab, kinds = [...L.kind], on = [false, false, false, true, false], won = new Set(), GOALS = [{ say: "Get 55 or more right with only two measurements." }, { say: "Switch on four, and do worse than the best three." }]; let landed = [], flying = [], roll = 0, busy = false, score = null;
  box.innerHTML = `<p class="c-say">Choose what the machine may measure, then send the 60 locked beans through. It drops each bean where it thinks it belongs. A red ring means it was wrong.</p><div class="d-two wide"><div class="d-left"><div class="d-pick" id="s-on" role="group" aria-label="Measure"><span>Measure</span>${SENSE.map((s, i) => `<button class="btn" data-v="${i}">${s}</button>`).join("")}</div><div class="bar"><button class="btn primary" id="s-go">Send the beans through</button></div><div class="d-nums"><p><b data-c="right"></b><span>of 60 in the right bin</span></p><p><b data-c="used"></b><span>measurements for each bean</span></p></div>${TOLD}<p class="c-label">Can you do these?</p><ul class="d-goals"></ul><div class="c-after"></div></div><div class="d-right">${stageHtml("A bean sorter: a belt under five measuring eyes, and three glass bins for kidney, pinto and butter beans.")}</div></div>`;
  const rig = tryRig(box, { x: -184, y: -52, w: 368, d: 92 }, [[-172, -30, 146], [172, -30, 146]], { azimuth: 74, elevation: 20 }), $c = (c) => box.querySelector(`[data-c="${c}"]`), best = {}, tell = (t) => { box.querySelector(".d-told").innerHTML = say(t); };
  const draw = () => { rig.paint(drawSorter(rig.P, { on, flying, landed, roll })); $c("right").textContent = score ?? "–"; $c("used").textContent = on.filter(Boolean).length; $("s-on").querySelectorAll("button").forEach((b, i) => { b.setAttribute("aria-pressed", on[i]); b.disabled = busy; }); $("s-go").disabled = busy || !on.some(Boolean); };
  const goals = () => { goalList(box, GOALS, won); const end = box.querySelector(".c-after"); if (won.size === 2 && !end.innerHTML) end.innerHTML = `<p class="c-say"><b>You found both.</b> Every extra measurement brings its own noise. The right three beat the wrong four.</p>`; };
  const send = () => {
    const key = on.map(Number).join(""), says = [...L.says[key]], used = on.filter(Boolean).length, FLY = 900, GAP = 50, all = FLY + GAP * 59; busy = true; score = null; tell("");
    rig.run(all, (t) => {
      landed = []; flying = []; roll = t * 700;
      kinds.forEach((k, i) => { const u = (t * all - i * GAP) / FLY, to = says[i], x = BINX[to]; if (u >= 1) return landed.push({ k, to }); if (u < 0) return; if (u < 0.7) flying.push({ k, x: lerp(-166, x, u / 0.7) }); else { const v = (u - 0.7) / 0.3; flying.push({ k, x, down: true, y: lerp(-14, 10, v), z: 98 - 72 * v * v }); } });
      score = landed.filter((l) => l.k === l.to).length; draw();
    }, () => {
      busy = false; best[used] = Math.max(best[used] || 0, score); draw(); const names = SENSE.filter((_, i) => on[i]), wrong = landed.filter((l) => l.k !== l.to), pair = wrong.filter((l) => l.k !== "b" && l.to !== "b").length;
      tell(`${score} right with ${names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : `only ${names[0]}`}. ${!wrong.length ? "Not one slip." : pair > wrong.length / 2 ? "Most slips are kidney and pinto beans mixed up." : "Butter beans are in most of the slips."} ${Object.keys(best).length > 1 ? `Your best so far: ${Object.entries(best).map(([n, s]) => `${s} with ${n}`).join(", ")}.` : ""}`);
      if (used === 2 && score >= 55) won.add(0); if (used === 4 && score < 60) won.add(1); goals();
    });
  };
  onChoose("s-on", (v) => { if (busy) return; on[+v] = !on[+v]; landed = []; score = null; tell(on.some(Boolean) ? "" : "Switch one on first. A machine that measures nothing can't tell anything apart."); draw(); }); $("s-go").addEventListener("click", send); draw(); goals();
}
Object.assign(TRY, { loans: tryLoans, bread: tryBread, blackspots: tryBlackspots, beans: tryBeans });
