// The stall for "Learn it by hand": a shelf with numbered places (a list), a yellow tag on a rail that moves from
// thing to thing (a loop), and a cabinet of drawers with names on (a dictionary). Inlined after rack.js.
// A scene says where everything should be; the stall moves there by itself.
const HX = -136, HP = 52, HB = 76, HR = 112; // first place, distance between places, height of the cabinet, height of the rail over the shelf
const FOOD_COLOR = { chai: "#c87f45", samosa: "#e3a53f", mandazi: "#b9743a", chapati: "#ecd9a4", juice: "#f0725f", mango: "#8fbf4d" };
const oval = (cx, cz, rx, rz, n = 16) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]; });
// Each food is cut from a few solid shapes: [outline, colour, back, front]. It returns how tall it is, for the tag above it.
const FOOD_ART = {
  chai: [[[[-15, 0], [15, 0], [13, 3.4], [-13, 3.4]], PAPER, -11, 11], [[[10, 8], [17, 9], [17, 20], [11, 21], [11, 18], [14, 17.4], [14, 12], [10, 11]], "#f3f0e6", -2, 2], [[[-8, 3.4], [8, 3.4], [11, 26], [-11, 26]], "#c87f45", -8, 8], [[[-11, 25], [11, 25], [11.4, 29], [-11.4, 29]], "#f3f0e6", -8.4, 8.4]],
  samosa: [[[[-18, 0], [18, 0], [2, 30], [-2, 30]], "#e3a53f", -8, 8], [[[-18, 0], [18, 0], [16, 5], [-16, 5]], "#b97a27", -9, 9]],
  mandazi: [[oval(-6, 9, 12, 9), "#a5642f", -10, 0], [oval(7, 8.4, 11, 8.4), "#b9743a", -4, 8], [oval(-1, 20, 10.5, 8), "#cd8a4b", -5, 7]],
  chapati: [0, 1, 2, 3].map((i) => [oval(i % 2 ? 1 : -1, 3 + i * 5.4, 18, 3, 14), i % 2 ? "#e2c27d" : "#f0dcaa", -9, 9]),
  juice: [[[[-9, 0], [9, 0], [9, 20], [4, 27], [4, 31], [-4, 31], [-4, 27], [-9, 20]], "#f0725f", -8, 8], [[[-9, 6], [9, 6], [9, 15], [-9, 15]], PAPER, -8.3, 8.3], [[[-5, 31], [5, 31], [5, 35], [-5, 35]], "#2f9e6e", -5, 5]],
  mango: [[oval(0, 12, 14, 12), "#8fbf4d", -9, 9], [[[0, 23], [8, 29], [3, 22]], "#2f9e6e", -1, 1]],
};
const HIGH = { chai: 29, samosa: 30, mandazi: 28, chapati: 22, juice: 35, mango: 27 };
function thingSvg(name, x, z, P) {
  const art = FOOD_ART[name]; if (art) return art.map(([pts, c, a, b]) => tint(c, slabXZ(pts.map(([u, v]) => [u + x, v + z]), a, b, P))).join("");
  if (typeof name === "number") return name > 9 ? "" : Array.from({ length: name }, (_, i) => tint(i % 2 ? "#e0b53c" : "#f2cc58", boxXZ(x - 13, z + i * 5, 26, 5, -9, 9, P))).join("");
  return tint(itemColor(name), boxXZ(x - 19, z, 38, 25, -3, 3, P, frontText(x, 3.3, z + 9.5, String(name), fitText(name, 33, 10), P)));
}
const highOf = (n) => HIGH[n] ?? (typeof n === "number" ? n * 5 : 25);

// The brackets themselves, as things: blue square ones hold a row, pink curly ones hold the drawers. side 1 opens, -1 closes.
function bookend(P, x, z, h, side, y = 0) { const w = 11, t = 4.6; return tint(KIND.list, slabXZ([[0, 0], [w, 0], [w, t], [t, t], [t, h - t], [w, h - t], [w, h], [0, h]].map(([u, v]) => [x + side * u, z + v]), y - 4, y + 4, P)); }
function braceEnd(P, x, z, h, side, y) {
  const pts = [[13, 0], [8, 1.6], [6.4, 6], [6.4, h / 2 - 9], [5, h / 2 - 3], [0, h / 2], [5, h / 2 + 3], [6.4, h / 2 + 9], [6.4, h - 6], [8, h - 1.6], [13, h]], d = (at) => pathOf(pts.map(([u, v]) => iso([x + side * u, at, z + v], P))), w = 5.4 * P.scale;
  return `<g class="hd-brace" style="--c:${KIND.dict}">${[0, 1.5, 3].map((k) => `<path class="deep" style="stroke-width:${(w + 1.6).toFixed(1)}" d="${d(y + k)}"/>`).join("")}<path style="stroke-width:${w.toFixed(1)}" d="${d(y + 4.4)}"/><path class="shine" style="stroke-width:${(w * 0.24).toFixed(1)}" d="${d(y + 4.5)}"/></g>`;
}
const sign = (P, x, z, h, name, y) => { const w = Math.max(54, name.length * 8.4 + 20); return tint(PAPER, boxXZ(x - w / 2, z, w, h, y, y + 2, P, `<g class="hd-name">${frontText(x, y + 2.3, z + h / 2 - 3.8, name, 11, P)}</g>`)); };
function drawStall(P, L, o) {
  const B = o.cabinet ? HB : 0, out = [], z = B + 28, put = (s) => out.push(s);
  if (o.cabinet) {
    put(tint("#8a5a33", boxXZ(-168, 0, 336, HB, -28, 17, P)));
    for (let i = 0; i < 4; i++) put(tint("#2a1c12", boxXZ(-162 + i * 82, 5, 78, 50, 16.6, 17.2, P)));
    // the dictionary's own name, over its drawers
    put(tint("#5e3c20", boxXZ(-162, 58, 324, 14, 17, 17.8, P))); put(sign(P, 0, 57.5, 15, o.drawersName, 18)); for (const x of [-154, 154]) put(ball(iso([x, 18.4, 65], P), 2.1, BRASS, P.scale));
  }
  if (o.cabinet && L.ends.d > 0.02) put(alphaWrap(L.ends.d, braceEnd(P, -186, 3, 50, 1, 18) + braceEnd(P, L.ends.dx, 3, 50, -1, 18)));
  if (o.shelf) {
    const beam = B + HR;
    for (const s of [-1, 1]) put(tint(STEEL, S(slabOf({ x: s * 172 - 4, y: -8, w: 8, d: 8, r: 1.4 }, B, HR + 6, P, 3, 0.5), { tone: "mid" })) + tint(BRASS, S(slabOf({ x: s * 172 - 6, y: -10, w: 12, d: 12, r: 2 }, B, 5, P, 3, 0.5), { tone: "hi" })));
    put(tint(STEEL, boxXZ(-174, beam, 348, 6, -6, 0, P)));
    // the canopy: a sloping striped roof with a scalloped edge, and the list's own name on it
    const n = 14, w = 368 / n, pt = (x, y, h) => iso([x, y, beam + h], P); for (let i = 0; i < n; i++) { const x = -184 + i * w, c = i % 2 ? "#f3ead4" : "#e5533d"; put(`<g style="fill:${c};stroke:#1b1410;stroke-width:.7;stroke-linejoin:round"><path d="${pathOf([pt(x, -34, 30), pt(x + w, -34, 30), pt(x + w, 10, 12), pt(x, 10, 12)], true)}"/><path style="fill:color-mix(in oklab,${c} 84%,#000)" d="${pathOf([[0, 12], [1, 12], [1, 5], [0.86, 1.6], [0.5, 0], [0.14, 1.6], [0, 5]].map(([u, v]) => pt(x + u * w, 10, v)), true)}"/></g>`); }
    put(`<path class="gl" d="${pathOf([pt(-184, -34, 30), pt(184, -34, 30), pt(184, 10, 12), pt(-184, 10, 12)], true)}"/>`);
    put(sign(P, 0, beam + 7, 17, o.shelfName, 11));
    put(tint("#a86a35", boxXZ(-166, B, 332, 28, -22, 16, P))); put(tint("#7d4b22", boxXZ(-163, B + 1.5, 326, 11.5, 16, 16.6, P))); for (const x of [-60, 48]) put(`<path class="hd-grain" d="${segment([x, -22, B + 28], [x, 16, B + 28], P)}"/>`); for (const x of [-161, 161]) put(ball(iso([x, 16.8, B + 21], P), 1.7, BRASS, P.scale));
  }
  if (o.shelf && L.ends.a > 0.02) put(alphaWrap(L.ends.a, bookend(P, -171, z, 62, 1, 2) + bookend(P, L.ends.x, z, 62, -1, 2)));
  const things = [...L.items.values()].sort((a, b) => a.x - b.x);
  for (const t of things) if (t.a > 0.02) put(alphaWrap(t.a, thingSvg(t.name, t.x, z + t.up, P) + (FOOD_ART[t.name] || typeof t.name === "number" ? tint(PAPER, boxXZ(t.x - 22, B + 14.5 + t.up, 44, 12.5, 16.6, 18.4, P, frontText(t.x, 18.7, B + 17.6 + t.up, String(t.name), fitText(t.name, 41, 9.6), P))) : "")));
  // the numbers belong to the places, so they stay when things move
  if (o.shelf && o.nums) for (const [i, n] of [...L.nums].sort((a, b) => a[0] - b[0])) if (n.a > 0.02) { const x = HX + i * HP, c = o.mark && o.mark[0] === i ? (o.mark[1] ? "#30a46c" : "#e5484d") : "#2a3140"; put(alphaWrap(n.a, tint(c, boxXZ(x - 15, B + 1, 30, 12.5, 16.6, 19, P, `<g class="hd-num">${frontText(x, 19.3, B + 3.6, o.back ? `${i}  ${i - o.back}` : String(i), o.back ? 9 : 11, P)}</g>`)))); }
  if (o.shelf && L.tag.a > 0.02) {
    const beam = B + HR, t = L.tag, name = o.tag?.name ?? t.name, val = o.tag?.val ?? t.val, wide2 = Math.max(48, 12 + 5.6 * Math.max(String(val ?? "").length, String(name).length)), low = z + 41 + t.lift, x = t.x;
    put(alphaWrap(t.a, tint("#ffd84a", boxXZ(x - 0.9, low + 24, 1.8, beam - low - 27, 2, 3.4, P)) + tint(BRASS, boxXZ(x - 12, beam - 9, 24, 9, -7, 4, P)) + [-6, 6].map((d) => ball(iso([x + d, 4.4, beam - 4.5], P), 2.3, "#5b6475", P.scale)).join("")
      + tint("#ffd84a", slabXZ([[x - wide2 / 2, low], [x - 5, low], [x, low - 6], [x + 5, low], [x + wide2 / 2, low], [x + wide2 / 2, low + 25], [x - wide2 / 2, low + 25]], 1, 6, P, frontText(x, 6.3, low + 14.6, String(name), 8.4, P) + (val === null || val === undefined ? "" : `<g class="hd-val">${frontText(x, 6.3, low + 4, String(val), 9.8, P)}</g>`)))));
  }
  if (o.cabinet) for (const d of [...L.drawers.values()].sort((a, b) => a.i - b.i)) if (d.a > 0.02) {
    const x = -161 + d.i * 82, y = 17.4 + d.open * 24, c = d.open > 0.5 && o.good !== false ? "#ffd84a" : "#c98b52", h = 48;
    put(alphaWrap(d.a, (d.open > 0.03 ? tint("#5e3c20", boxXZ(x + 3, 7, 70, h - 6, 17.4, y, P)) : "") + tint(c, boxXZ(x, 6, 76, h, y, y + 4, P, tint(PAPER, `<path class="x-front" d="${pathOf([[x + 5, 34], [x + 71, 34], [x + 71, 50], [x + 5, 50]].map(([u, v]) => iso([u, y + 4.1, v], P)), true)}"/>`) + frontText(x + 38, y + 4.3, 38, String(d.key), fitText(d.key, 60, 11), P) + [6.5, 69.5].map((u) => ball(iso([x + u, y + 4.4, 20], P), 1.8, BRASS, P.scale)).join("") + `<g class="hd-win"><path d="${pathOf([[x + 14, 9], [x + 62, 9], [x + 62, 31], [x + 14, 31]].map(([u, v]) => iso([u, y + 4.1, v], P)), true)}"/>${frontText(x + 38, y + 4.4, 14, String(d.value), fitText(d.value, 42, 16), P)}</g>`))));
  }
  if (o.jar) {
    const n = L.jar.n, x = 122, at = (u, v, y) => iso([x + u, y, v], P), lo = B + 28, hi = B + 90, wall = (q) => pathOf(q.map(([u, v, y]) => at(u, v, y)), true), glass = wall([[-21, lo, 13], [21, lo, 13], [21, hi, 13], [-21, hi, 13]]) + wall([[21, lo, 13], [21, lo, -13], [21, hi, -13], [21, hi, 13]]), rim = wall([[-23, hi, 15], [23, hi, 15], [23, hi, -15], [-23, hi, -15]]); put(`<path class="hd-glass" d="${wall([[-21, lo, -13], [21, lo, -13], [21, hi, -13], [-21, hi, -13]])}"/>`);
    for (let i = 0; i < Math.ceil(n - 0.01); i++) { const a = Math.min(1, n - i); put(alphaWrap(a, tint(i % 2 ? "#e0b53c" : "#f2cc58", boxXZ(x - 16, B + 28 + i * 5.2 + (1 - a) * 34, 32, 5.2, -9, 9, P)))); }
    put(`<path class="hd-glass" d="${glass}"/><path class="hd-glass rim" d="${rim}"/><path class="hd-shine" d="${segment([x - 15, 13, lo + 10], [x - 15, 13, hi - 10], P)}"/>` + tint(DARK, boxXZ(x - 27, B + 2, 54, 24, 16.6, 19, P, `<g class="hd-num">${frontText(x, 19.3, B + 16, "total", 8, P)}${frontText(x, 19.3, B + 5, o.jar.none ? "–" : String(o.jar.say ?? o.jar.total), 10.5, P)}</g>`)));
  }
  return out.join("");
}

// The stall on the page. set(scene) moves everything to where the scene says; tap(kind, key) hears the learner's hand.
function handStage(svg, { cabinet = false, shelf = true, tap = null, shelfName = "shelf", drawersName = "price" } = {}) {
  const high = cabinet && shelf ? 470 : cabinet ? 270 : 370, top = (cabinet ? HB : 0) + (shelf ? HR + 30 : 6), plan = { x: -186, y: -38, w: 372, d: 92 }, P = fitProjection([...boxCorners(plan, -10, 0), [-172, 0, top], [172, 0, top]], 640, high, { pad: 10, azimuth: 77, elevation: 20 });
  const back = `<g class="col enamel">${benchPlate({ ...plan, r: 7 }, P)}${cast([[{ x: -168, y: -28, w: 336, d: 45, r: 1 }, 56]], P, { on: plan })}</g>`, L = { items: new Map(), nums: new Map(), drawers: new Map(), tag: { x: HX, a: 0, lift: 16, name: "", val: null }, jar: { n: 0 }, ends: { a: 0, d: 0, x: -146, dx: -147 } }; let want = { items: [], drawers: [] }, raf = 0, last = 0;
  svg.setAttribute("viewBox", `0 0 640 ${high}`);
  const B = cabinet ? HB : 0, area = (x0, x1, z0, z1, y) => pathOf([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => iso([x, y, z], P)), true);
  const spots = () => (tap ? want.items.map((t, i) => [`shelf`, i, area(HX + i * HP - 25, HX + i * HP + 25, B, B + 66, 17), `Number ${i}: ${t.name ?? t}`]).filter(() => want.pick?.shelf) : []).concat(tap && want.pick?.drawers ? want.drawers.map((d, i) => ["drawer", d.key, area(-161 + i * 82, -85 + i * 82, 6, 54, 21), `The drawer called ${d.key}`]) : []);
  const paint = () => { const focus = document.activeElement?.dataset?.spot; svg.innerHTML = `${back}<g class="col enamel">${drawStall(P, L, { ...want, cabinet, shelf, shelfName, drawersName })}</g>${spots().map(([k, key, d, label]) => `<path class="hd-tap" role="button" tabindex="0" data-spot="${k}:${key}" aria-label="${esc(label)}" d="${d}"/>`).join("")}`; if (focus) svg.querySelector(`[data-spot="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true }); };
  const hit = (el) => { const s = el?.closest?.("[data-spot]")?.dataset.spot; if (s) { const [k, ...r] = s.split(":"); tap(k, k === "shelf" ? +r[0] : r.join(":")); } };
  if (tap) { svg.addEventListener("click", (e) => hit(e.target)); svg.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit(e.target); } }); }
  const step = (now) => {
    if (HD.stage !== T || !svg.isConnected) return; const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now; let busy = false;
    const go = (a, b, rate = 9) => { if (still.matches || Math.abs(a - b) < 0.004) return b; busy = true; return a + (b - a) * (1 - Math.exp(-dt * rate)); };
    const ids = new Map(want.items.map((t, i) => [t.id, i]));
    for (const [id, t] of L.items) { const i = ids.get(id), here = i !== undefined; t.x = go(t.x, here ? HX + i * HP : t.x, 8); t.up = go(t.up, here ? 0 : 44, here ? 7 : 5); t.a = go(t.a, here ? 1 : 0, 9); if (!here && t.a < 0.02) L.items.delete(id); }
    for (const [i, n] of L.nums) { n.a = go(n.a, i < want.items.length ? 1 : 0, 10); if (i >= want.items.length && n.a < 0.02) L.nums.delete(i); }
    for (const [k, d] of L.drawers) { const w = want.drawers.find((x) => x.key === k); d.a = go(d.a, w ? 1 : 0, 9); d.open = go(d.open, w && want.open === k ? 1 : 0, 8); if (!w && d.a < 0.02) L.drawers.delete(k); }
    const t = L.tag; if (want.tag) { if (t.a < 0.02) t.x = HX + (want.tag.i ?? 0) * HP; t.x = go(t.x, HX + (want.tag.i ?? 0) * HP, 6); t.name = want.tag.name; t.val = want.tag.val; } t.a = go(t.a, want.tag ? 1 : 0, 9); t.lift = go(t.lift, want.tag && !want.tag.up ? (want.items[want.tag.i] ? highOf(want.items[want.tag.i].name) - 34 : 0) : 14, 7);
    // the closing bracket always stands right after the last thing
    const E = L.ends, all = want.ends ?? true; E.a = go(E.a, all && want.nums ? 1 : 0, 9); E.d = go(E.d, all === true ? 1 : 0, 9); E.x = go(E.x, want.items.length ? HX + (want.items.length - 1) * HP + 37 : -146, 8); E.dx = go(E.dx, want.drawers.length ? -161 + (want.drawers.length - 1) * 82 + 93 : -147, 8);
    L.jar.n = go(L.jar.n, want.jar ? want.jar.total : 0, 8);
    paint(); if (busy) raf = requestAnimationFrame(step);
  };
  const T = { P, set(scene) {
    const seen = {}; want = { nums: shelf, ...scene, drawers: scene.drawers || [], items: (scene.items || []).map((x) => { const name = x.name ?? x; seen[name] = (seen[name] || 0) + 1; return { name, id: x.id ?? `${name}~${seen[name]}` }; }) };
    want.drawers = want.drawers.map(([key, value]) => ({ key: String(key), value }));
    want.items.forEach((t, i) => { if (!L.items.has(t.id)) L.items.set(t.id, { name: t.name, x: HX + i * HP, up: 40, a: 0 }); if (!L.nums.has(i)) L.nums.set(i, { a: 0 }); });
    want.drawers.forEach((d, i) => { const l = L.drawers.get(d.key); if (l) Object.assign(l, { value: d.value, i }); else L.drawers.set(d.key, { key: d.key, value: d.value, i, a: 0, open: 0 }); });
    cancelAnimationFrame(raf); last = performance.now(); step(last);
  }, stop: () => cancelAnimationFrame(raf) };
  HD.stage = T; return T;
}
