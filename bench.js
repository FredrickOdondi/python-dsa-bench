// Python's workbench: one machine that shows any beginner program at work. Runs in the page after the kit and machines.js.
//   shelf    every value is a real thing: a weight (number), type tiles (text), a switch (True/False), an empty dish (None),
//            a slotted tray (list), a card box (dict), a case (an object of your own class)
//   tags     every name is a brass tag on the rail, tied by a cord to its value; two tags on one list share it
//   rooms    a function call puts a side bench in front, with its own tags, and clears it on return
//   printer  what print shows; signal: the last yes/no question; counter: which lap a loop is on
const TXT = 0.64; // advance of one engraved character, in font sizes
const wide = (text, size) => String(text).length * size * TXT;

function benchObject(v, step) {
  const kindOf = v[0];
  if (kindOf === "i" || kindOf === "f") { const text = label(v, step); return { kind: "num", text, w: Math.max(28, wide(text, 9) + 14), h: 19 }; }
  if (kindOf === "b") return { kind: "bool", on: v[1], text: v[1] ? "True" : "False", w: 44, h: 20 };
  if (kindOf === "N") return { kind: "none", text: "None", w: 40, h: 5 };
  if (kindOf === "s") {
    const raw = v[1].length > 16 ? v[1].slice(0, 15) + "…" : v[1];
    return raw.length <= 8 ? { kind: "str", chars: ["“", ...raw, "”"], text: raw, w: (raw.length + 2) * 9 + 4, h: 15 } : { kind: "long", text: "“" + raw + "”", w: wide(raw, 7) + 20, h: 15 };
  }
  const e = deref(v, step);
  if (!e) return { kind: "none", text: "?", w: 34, h: 5 };
  const item = (x) => { const t = x[0] === "s" ? "“" + x[1] + "”" : label(x, step); return t.length > 11 ? t.slice(0, 10) + "…" : t; };
  // a list of lists: a pigeonhole cabinet, rows down the side and columns along the bottom
  const rowsOf = e[0] === "list" && e[1].length && e[1].length <= 6 ? e[1].map((x) => deref(x, step)) : [];
  if (rowsOf.length && rowsOf.every((r) => r && r[0] === "list" && r[1].length && r[1].length <= 8 && r[1].every((x) => x[0] !== "r"))) {
    const grid = rowsOf.map((r) => r[1].map((x) => ({ t: item(x), k: benchObject(x, step).kind }))), cols = Math.max(...grid.map((r) => r.length));
    const cw = Math.max(16, ...grid.flat().map((c) => wide(c.t, 7) + 8));
    return { kind: "grid", grid, ids: e[1].map((x) => x[1]), cols, cw1: cw, w: cols * cw + 20, h: grid.length * 14 + 13 };
  }
  if (["list", "tuple", "set", "deque"].includes(e[0])) {
    const cells = e[1].slice(0, 7).map(item);
    if (e[1].length > 7) cells.push("+" + (e[1].length - 7));
    const cw = cells.map((t) => Math.max(17, wide(t, 6.6) + 8));
    const ck = e[1].slice(0, 7).map((x) => benchObject(x, step).kind);
    return { kind: "list", cells, cw, ck, slots: e[0] !== "set", w: Math.max(34, cw.reduce((a, b) => a + b, 0) + 8), h: 15 };
  }
  if (e[0] === "dict") {
    const cells = e[1].slice(0, 5).map(([k, x]) => [item(k), item(x)]);
    const cw = cells.map(([k, x]) => Math.max(28, Math.max(wide(k, 6.2), wide(x, 7)) + 9));
    return { kind: "dict", cells, cw, w: Math.max(38, cw.reduce((a, b) => a + b, 0) + 10), h: 27 };
  }
  if (e[0] === "obj") {
    const rows = Object.entries(e[2]).slice(0, 4).map(([k, x]) => `${k}  ${item(x)}`);
    return { kind: "obj", name: e[1], rows, w: Math.max(52, wide(e[1], 6.4) + 16, ...rows.map((r) => wide(r, 6.4) + 14)), h: 15 + rows.length * 9.5 };
  }
  return { kind: "none", text: "?", w: 34, h: 5 };
}

// A phone gets a bench of its own shape: the printer, lap counter and lamp stand in a row at the back, and names that
// don't fit on one shelf go on a second one in front. Everything is as big as before, and nothing is off the screen.
const phone = matchMedia("(max-width:560px)");
function shelvesOf(steps, limit, widthOf) {
  const seen = new Map(), out = new Map();
  steps.forEach((step) => step.f.forEach((f, d) => {
    const at = d === 0 ? "g" : f.q || f.n;
    if (!seen.has(at)) seen.set(at, { indent: d ? 26 : 0, w: new Map() });
    const names = seen.get(at).w;
    Object.entries(f.v).slice(0, 8).forEach(([name, v]) => names.set(name, Math.max(names.get(name) || 0, widthOf(name, v, step))));
  }));
  for (const [at, { indent, w }] of seen) {
    const row = new Map(); let x = indent, r = 0;
    for (const [name, wd] of w) { if (x > indent && x + wd > limit) { r++; x = indent; } row.set(name, r); x += wd; }
    out.set(at, { row, n: r + 1 });
  }
  return out;
}
function benchMachine(trace, slim = phone.matches) {
  const steps = trace.steps, works = steps.some((s) => s.k), wall = works ? planWall(steps, 0) : null;
  const GAP = works ? 14 : 11, ROW = works ? 162 : 112, SHELF = 15, RAILY = 43;
  const usesCond = steps.some((s) => s.t && s.t.cond !== undefined), usesLap = steps.some((s) => s.t && s.t.k === "for");
  const outs = [];
  let out = "";
  steps.forEach((s) => { if ("o" in s) out = s.o; outs.push(out); });
  const prints = out.trim().length > 0;
  // object keys: lists, dicts and objects keep their identity; plain values get a new key each time a tag is re-tied
  const plain = new Map();
  let fresh = 0;
  const calls = []; let callNo = 0;
  // In the workshop an object of the learner's own class is a robot.
  const thing = (v, step) => { const e = works && deref(v, step); return e && e[0] === "obj" && wall.of(e[1]) ? robotOf(e, step, wall.of(e[1])) : benchObject(v, step); };
  // Robots no tag points at: held by another robot, or in a list.
  const heldBy = (ids, step) => { const out = [], seen = new Set(ids), go = (v) => { const e = Array.isArray(v) && deref(v, step); if (!e || seen.has(v[1])) return; seen.add(v[1]); if (e[0] === "obj" && wall.of(e[1])) out.push(v); inside(e); }, inside = (e) => (e[0] === "obj" ? Object.values(e[2]) : e[0] === "dict" ? e[1].map(([, x]) => x) : e[1]).forEach(go); ids.forEach((id) => { const e = step.h[id]; if (e) inside(e); }); return out.slice(0, 5); };
  const shelves = slim ? shelvesOf(steps, works ? 244 : 222, (name, v, step) => Math.max(wide(name, 7.4) + 10, 24, thing(v, step).w) + GAP) : new Map(), oneShelf = { row: new Map(), n: 1 };
  const shelfOf = (f, r) => shelves.get(r === 0 ? "g" : f.q || f.n) || oneShelf, MAIN = shelfOf(null, 0).n;
  const layouts = steps.map((step, i) => {
    const frames = step.f.length > 3 ? [step.f[0], ...step.f.slice(-2)] : step.f;
    step.f.forEach((f, d) => { const pv = i > 0 ? steps[i - 1] : null; if (!calls[d] || !pv || !pv.f[d] || pv.f[d].n !== f.n || (pv.e === "return" && pv.f.length - 1 === d)) calls[d] = ++callNo; });
    const placed = new Map(), objs = [], tags = [], rooms = [];
    let right = 0, right0 = 0, slot = 0;
    frames.forEach((f, r) => {
      const depth = r === 0 ? 0 : step.f.length - frames.length + r;
      const fk = r === 0 ? "g" : `c${calls[depth]}`;
      const sh = shelfOf(f, r), x0 = r === 0 ? 0 : 26, y0 = slot * ROW, xs = Array(sh.n).fill(x0);
      let at = 0, x = x0, y = y0;
      slot += sh.n;
      Object.entries(f.v).slice(0, 8).forEach(([name, v]) => {
        at = sh.row.get(name) || 0; x = xs[at]; y = y0 + at * ROW;
        const tagW = Math.max(24, wide(name, 7.4) + 10), tkey = `${fk}:${name}`;
        const shared = v[0] === "r" && placed.has(v[1]);
        const o = shared ? null : thing(v, step);
        const w = Math.max(tagW, o ? o.w : 0), cx = x + w / 2;
        let okey, ox = cx, oy = y, oz = SHELF + 0.6;
        if (v[0] === "r") okey = "r" + v[1];
        else { const id = JSON.stringify(v), was = plain.get(tkey); if (!was || was.id !== id) plain.set(tkey, { id, key: "v" + fresh++ }); okey = plain.get(tkey).key; }
        if (shared) { const at = placed.get(v[1]); ox = at.row ? at.x : at.bot ? at.x + at.bot / 2 - 4 - (at.n = (at.n || 0) + 1) * 6 : at.x + (at.n = (at.n || 0) + 1) * 7; oy = at.y; oz = at.z || oz; }
        else { objs.push({ key: okey, type: "obj", x: cx, y, z: SHELF, h: o.h, ...o, sig: JSON.stringify(o) }); if (v[0] === "r") placed.set(v[1], { x: cx, y, bot: o.kind === "bot" ? o.w : 0 }); if (o.kind === "grid") o.ids.forEach((id, k) => placed.set(id, { x: cx + o.w / 2 - 3, y, z: SHELF + 11 + (o.grid.length - 1 - k) * 14 + 6, row: true })); }
        tags.push({ key: tkey, type: "tag", x: cx, y: y + RAILY, z: 0, h: 14, w: tagW, tx: ox, ty: oy, tz: oz, text: name, okey });
        x += w + GAP; xs[at] = x;
      });
      if (works) {
        // a robot that only another robot (or a list) holds stands beside its holder
        const named = Object.values(f.v).filter((v) => v[0] === "r").map((v) => v[1]);
        heldBy(named, step).forEach((v) => { if (placed.has(v[1])) return; const o = thing(v, step), cx = x + o.w / 2 + 2; objs.push({ key: "r" + v[1], type: "obj", x: cx, y, z: SHELF, ...o, sig: JSON.stringify(o) }); placed.set(v[1], { x: cx, y, bot: o.w }); x += o.w + GAP + 4; xs[at] = x; });
      }
      x = Math.max(...xs);
      if (r > 0) rooms.push({ key: "room" + fk, type: "room", shelves: sh.n, x: 0, y: y0, z: 0, h: 1, w: Math.max(110, x + 6), text: (f.q || f.n) + (f.n.includes("(") ? "" : "( )") });
      right = Math.max(right, x);
      if (r === 0) right0 = x;
    });
    return { objs, tags, rooms, right, right0, depth: slot };
  });
  const lapEnd = usesLap ? 40 : 0, gearEnd = usesCond ? (usesLap ? 69 : 23) : lapEnd, PW = 112, behind = slim && (prints || usesCond || usesLap);
  const W = Math.max(130, behind ? gearEnd + (prints ? PW + 8 : 0) : 0, wall ? wall.total + 4 : 0, ...layouts.map((l) => l.right0)), roomW = Math.max(110, ...layouts.map((l) => (l.depth > MAIN ? l.right : 0))), rowsMax = Math.max(1, ...layouts.map((l) => l.depth));
  const gear = (usesCond ? 40 : 0) + (usesLap ? 46 : 0), X0 = slim ? -16 : -16 - gear, GX = slim ? -4 : X0, PX = slim ? W - PW + 2 : W + 16;
  const tallest = Math.max(40, ...layouts.flatMap((l) => l.objs.filter((b) => b.y === 0).map((b) => SHELF + b.h + 8)));
  const linesMax = Math.min(6, out.trim().split("\n").length), paperTop = !prints ? 62 : slim ? 48 + linesMax * 9 : 100;
  // the back row stands far enough behind the shelf to be read over what's on it
  const GY = behind ? -Math.max(80, Math.min(118, 2 * (tallest - 12))) : 0, wallY = WALL_Y + (behind ? GY - 2 : 0), backY = works ? wallY - 18 : GY - 30;
  const BASE = { x: X0 - 12, y: backY, w: (prints && !slim ? PX + PW + 14 : W + 14) - X0 + 12, d: (MAIN - 1) * ROW + 60 - backY, r: 8 };
  // The wall stands high enough to read over the robots' heads.
  if (works) { const off = (W - 8 - wall.total) / 2; wall.plans.forEach((c) => (c.x += Math.max(0, off))); }
  const hasFamily = works && wall.plans.some((c) => c.base), WZ = !works ? 0 : behind ? Math.max(36, tallest - wallY / -2, prints ? paperTop - 26 : 0) : Math.max(36, tallest - 40), OVER = works ? WZ + Math.max(...wall.plans.map((c) => c.h)) + 8 : 0;
  const { P, height: H } = fitBox([...(works ? [[0, wallY, OVER + (hasFamily ? 9 : -4)], [W, wallY, OVER + (hasFamily ? 9 : -4)]] : []), ...boxCorners(BASE, -13, 0), [0, 0, tallest], [W, 0, tallest], [PX, GY - 10, paperTop], [PX + PW, GY - 10, paperTop], [X0, GY, usesCond ? 74 : slim ? 30 : 50],
    ...(rowsMax > MAIN ? boxCorners({ x: 0, y: (slim ? MAIN : rowsMax - 1) * ROW - 24, w: roomW + 24, d: 106 + (slim ? rowsMax - 1 - MAIN : 0) * ROW }, -13, 0) : [])], slim ? { width: 360, pad: 8, azimuth: 78, elevation: 27, min: 150, max: 560 } : { pad: 12, azimuth: 70, elevation: 27, min: 210, max: works ? 560 : 470 });
  const face = (x, y, z, text, size, tone = "hi", anchor = "middle") => faceTextSvg(sideMatrix([x, y], z, P, "left"), String(text), { size, tone, anchor });
  const lens = (cx, y, cz, r) => pathOf(Array.from({ length: 26 }, (_, k) => iso([cx + Math.cos(k / 26 * 6.2832) * r, y, cz + Math.sin(k / 26 * 6.2832) * r], P)), true);

  const D = { P, face, disc: lens, wallY };
  // a shelf for values with a tag rail in front: the main bench, and each room
  function station(x, y, w, name) {
    const shelf = { x: x - 6, y: y - 14, w: w + 12, d: 28, r: 2 };
    const o = [cast([[shelf, SHELF], [{ x: x - 10, y: y + RAILY - 4, w: w + 20, d: 8.6, r: 1 }, 4]], P), `<g class="col" style="--c:${MAT.wood}">`, S(slabOf(shelf, 0, SHELF, P, 3, 0.7), { tone: "mid", inner: Ln(sideSeam(shelf, 4, P, 3) + sideSeam(shelf, SHELF - 3, P, 3), { tone: "faint" }) }),
      Ln(planOutline(insetPlan(shelf, 2.6), SHELF, P, 3), { tone: "faint" }),
      Dt(corners(shelf, 5).map(([a, b]) => iso([a, b, SHELF], P)), { size: 0.5 }), "</g>",
      Mt("brass", [shelf.x + 7, shelf.x + shelf.w - 12].map((sx) => S(slabOf({ x: sx, y: shelf.y + shelf.d, w: 5, d: 0.9, r: 0.6 }, 1.4, SHELF - 2.8, P, 2), { tone: "mid" }) + Dt([4, SHELF - 4].map((z) => iso([sx + 2.5, shelf.y + shelf.d + 0.9, z], P)), { size: 0.55, tone: "hi" }))), `<g class="col" style="--c:${MAT.steel}">`,
      S(slabOf({ x: x - 6, y: y + RAILY - 2, w: w + 12, d: 4.6, r: 1 }, 0, 2.6, P, 2, 0.3), { tone: "mid" }),
      Dt(Array.from({ length: Math.max(2, Math.round(w / 40)) + 1 }, (_, k, a) => iso([x - 2 + k * (w + 4) / Math.max(2, Math.round(w / 40)), y + RAILY + 0.3, 2.6], P)), { size: 0.4 }), "</g>"];
    for (const ex of [x - 10, x + w + 6]) o.push(Mt("brass", S(slabOf({ x: ex, y: y + RAILY - 4, w: 4, d: 8.6, r: 1 }, 0, 5.4, P, 2, 0.4), { tone: "mid" })));
    if (name) {
      const pl = { x: x - 8, y: y + RAILY + 21, w: Math.max(44, wide(name, 7.4) + 14), d: 3, r: 0.8 };
      o.push(Mt("brass", S(slabOf(pl, 0, 11, P, 2, 0.4), { tone: "hi" }), face(pl.x + 6, pl.y + pl.d, 3, name, 7.4, "hi", "start")));
    }
    return o.join("");
  }
  function signalBack() {
    const x = GX + (usesLap ? 62 : 16), y = GY, box = { x: x - 11, y: y - 7, w: 22, d: 14, r: 2 };
    return [cast([[[x, y, 9], 3], [[x, y, 2.6], 40]], P), Mt("steel", S(cylinder(x, y, 9, 0, 3, P, 28), { tone: "mid" }), S(cylinder(x, y, 2.6, 3, 20, P, 16), { tone: "mid", crease: "none", lamp: 1 }), S(cylinder(x, y, 4, 20, 3, P, 18), { tone: "mid" })), `<g class="col slate" style="--c:${MAT.slate}">`,
      S(slabOf(box, 23, 46, P, 3, 0.7), { tone: "mid", inner: Ln(sideSeam(box, 46, P, 3), { tone: "faint" }) }),
      Mt("brass", S(cylinder(x, y, 3, 69, 3, P, 16), { tone: "mid" })), Dt([[-8.6, 26], [8.6, 26], [-8.6, 66], [8.6, 66]].map(([a, z]) => iso([x + a, y + 7, z], P)), { size: 0.4 }), "</g>"].join("");
  }
  const sigX = GX + (usesLap ? 62 : 16);
  const lapPlan = { x: GX - 2, y: GY - 8, w: 42, d: 18, r: 2.4 };
  const printer = { x: PX, y: GY - 20, w: PW - 6, d: 34, r: 3 };
  const back = [
    benchPlate(BASE, P, {}), prints ? cast([[printer, 34]], P, { on: BASE }) : "", works ? wallStands(wall, WZ, D) : "",
    ...Array.from({ length: MAIN }, (_, q) => station(0, q * ROW, W - 8, null)),
    usesLap ? cast([[lapPlan, 27]], P) + Mt("slate", S(slabOf(lapPlan, 0, 27, P, 4, 0.8), { tone: "mid", inner: Ln(sideSeam(lapPlan, 5, P, 4), { tone: "faint" }) }), Dt(corners(lapPlan, 3).map(([a, b]) => iso([a, b, 27], P)), { size: 0.45 })) + Mt("brass", S(cylinder(lapPlan.x + 35, GY + 1, 3.6, 27, 5, P, 20), { tone: "mid", inner: Ln(knurl(lapPlan.x + 35, GY + 1, 3.6, 27.6, 31.4, 14, P), { tone: "lo" }) })) : "",
    usesCond ? signalBack() : "",
  ].join("");

  function printerSvg(extra) {
    if (!prints) return "";
    const lines = extra.lines, shown = lines.slice(-6), top = 34 + 10 + shown.length * 9, o = [];
    const paper = { x: PX + 8, y: GY - 6, w: PW - 22, d: 0.8, r: 0.2 };
    o.push(S(slabOf({ x: PX + 4, y: GY - 9.5, w: PW - 14, d: 2.4, r: 0.6 }, 30, 7, P, 2), { tone: "mid" }));
    const sheet = [S(slabOf(paper, 30, top - 30, P, 1), { tone: "hi", lit: extra.fresh })];
    shown.forEach((t, k) => {
      const text = t.length > 21 ? t.slice(0, 20) + "…" : t;
      sheet.push(face(paper.x + 5, paper.y + paper.d, top - 9 - k * 9, text, Math.min(6.8, (paper.w - 9) / Math.max(1, text.length * TXT)), k === shown.length - 1 && extra.fresh ? "hi" : "mid", "start"));
    });
    o.push(`<g class="col sheet" style="--c:#f7f2e4">${sheet.join("")}</g>`);
    const front = { x: printer.x, y: GY - 4, w: printer.w, d: 20, r: 3 };
    o.push(S(slabOf(front, 0, 32, P, 4, 1), { tone: "mid", inner: Ln(sideSeam(front, 6, P, 4) + sideSeam(front, 25, P, 4), { tone: "faint" }) }));
    o.push(Ln(planOutline({ x: PX + 6, y: GY - 3, w: PW - 18, d: 2.4, r: 0.8 }, 32, P, 3), { tone: "lo" }));
    o.push(S(cylinder(PX + PW - 18, GY + 9, 3.4, 32, 3, P, 20), { tone: "mid" }), Ln(ring(PX + PW - 18, GY + 9, 1.8, 35, P, 14), { tone: "lo" }));
    o.push(Dt(corners(front, 3.4).map(([a, b]) => iso([a, b, 32], P)), { size: 0.45 }));
    const badge = { x: PX + 8, z: 12 };
    o.push(face(badge.x + 4, front.y + front.d, badge.z, "printer", 6.4, "hi", "start"));
    return tint("#e2574f", o.join(""));
  }
  function objectSvg(b, i) {
    const x = b.x, y = b.y, z = b.z, half = b.w / 2, o = [];
    const box = (plan, zz, h, opt = {}) => S(slabOf(plan, zz, h, P, opt.steps || 3, opt.bevel ?? 0.6), { tone: opt.tone || "hi", crease: "lo", lit: opt.lit ?? b.lit, inner: opt.inner || "" });
    if (b.kind === "bot") return alphaWrap(b.a ?? 1, robotSvg(b, D));
    if (z > SHELF + 1) o.push(`<path class="iso-halo" d="${haloOf({ x: x - half + 2, y: y - 7, w: b.w - 4, d: 14, r: 2 }, SHELF, 0.1, P)}" style="filter:blur(4px)"/>`);
    if (b.kind === "num") {
      const pl = { x: x - half, y: y - 9, w: b.w, d: 18, r: 3 };
      o.push(box(pl, z, b.h, { inner: Ln(sideSeam(pl, z + 3, P, 3), { tone: "faint" }) }), S(cylinder(x, y, 3, z + b.h, 2.6, P, 18), { tone: "hi", lit: b.lit }), S(cylinder(x, y, 5, z + b.h + 2.6, 2.4, P, 24), { tone: "hi", lit: b.lit }), face(x, y + 9, z + 6, b.text, 9));
    } else if (b.kind === "str" || b.kind === "long") {
      const tray = { x: x - half, y: y - 8, w: b.w, d: 16, r: 1.4 };
      o.push(box(tray, z, 3, { tone: "mid", lit: false, bevel: 0.3 }));
      if (b.kind === "str") b.chars.forEach((ch, k) => {
        const quote = k === 0 || k === b.chars.length - 1, tx = x - half + 2 + k * 9;
        o.push(box({ x: tx + 0.3, y: y - 5, w: 8.4, d: 10, r: 0.8 }, z + 3, quote ? 9 : 12, { steps: 2, bevel: 0.4, tone: quote ? "mid" : "hi", lit: b.lit && !quote }), face(tx + 4.5, y + 5, z + 6.4, ch === " " ? "·" : ch, 7.6, quote || ch === " " ? "mid" : "hi"));
      });
      else o.push(box({ x: x - half + 2, y: y - 5, w: b.w - 4, d: 10, r: 1 }, z + 3, 12, { steps: 2 }), face(x, y + 5, z + 6.6, b.text, 7));
    } else if (b.kind === "bool") {
      const pl = { x: x - half, y: y - 8, w: b.w, d: 16, r: 2 };
      o.push(box(pl, z, 15), face(x, y + 8, z + 4.4, b.text, 7.6), S(slabOf({ x: x - 9, y: y - 3, w: 18, d: 6, r: 2.6 }, z + 15, 1.4, P, 4), { tone: "mid" }), S(cylinder(x + (b.on ? 5 : -5), y, 2.4, z + 16.4, 6, P, 16), { tone: "hi", lit: b.lit }));
    } else if (b.kind === "none") {
      o.push(S(cylinder(x, y, 13, z, 4, P, 36, 0.5), { tone: "mid" }), Ln(ring(x, y, 10, z + 4, P, 32), { tone: "lo" }), faceTextSvg(topMatrix([x - 0.5, y + 2.4], z + 4, P), b.text, { size: 6.4, tone: "mid", anchor: "middle" }));
    } else if (b.kind === "list") {
      const pl = { x: x - half, y: y - 10, w: b.w, d: 20, r: 1.6 };
      o.push(box(pl, z, 3, { tone: "mid", lit: b.lit, bevel: 0.4 }), S(slabOf({ x: pl.x, y: y - 10, w: b.w, d: 2, r: 0.6 }, z + 3, 9, P, 2, 0.3), { tone: "mid" }));
      let cx = pl.x + 4;
      b.cells.forEach((t, k) => {
        const w = b.cw[k];
        o.push(S(slabOf({ x: cx - 0.7, y: y - 8, w: 1.4, d: 13, r: 0.4 }, z + 3, 5, P, 2), { tone: "lo", crease: "none" }));
        o.push(tint(KIND[b.ck[k]] || KIND.none, box({ x: cx + 1.4, y: y - 6.4, w: w - 2.8, d: 10, r: 1 }, z + 3, 11, { steps: 2, bevel: 0.4, lit: b.lit && k === b.cells.length - 1 }) + face(cx + w / 2, y + 3.6, z + 6, t, 6.6)));
        if (b.slots) o.push(faceTextSvg(topMatrix([cx + w / 2, y + 8.8], z + 3, P), String(k), { size: 4.6, tone: "mid", anchor: "middle" }));
        cx += w;
      });
      o.push(S(slabOf({ x: cx - 0.7, y: y - 8, w: 1.4, d: 13, r: 0.4 }, z + 3, 5, P, 2), { tone: "lo", crease: "none" }));
      if (!b.cells.length) o.push(face(x, y + 3, z + 5, "empty", 6, "mid"));
    } else if (b.kind === "grid") {
      const pl = { x: x - half, y: y - 8, w: b.w, d: 16, r: 1.6 }, R0 = b.grid.length;
      o.push(box(pl, z, b.h, { inner: Ln(sideSeam(pl, z + 9.5, P, 3), { tone: "faint" }) }), Dt(corners(pl, 3).map(([a, c]) => iso([a, c, z + b.h], P)), { size: 0.45 }));
      b.grid.forEach((row, r) => {
        const rz = z + 11 + (R0 - 1 - r) * 14;
        o.push(face(pl.x + 7, y + 8, rz + 4, r, 5.6, "hi"));
        row.forEach((c, k) => { const cx = pl.x + 14 + k * b.cw1; o.push(tint(KIND[c.k] || KIND.none, S(slabOf({ x: cx + 0.8, y: y + 8, w: b.cw1 - 1.6, d: 2.6, r: 0.6 }, rz, 12.4, P, 2, 0.3), { tone: "hi", crease: "lo", lit: b.lit }) + face(cx + b.cw1 / 2, y + 10.6, rz + 3.8, c.t, 7))); });
      });
      for (let k = 0; k < b.cols; k++) o.push(face(pl.x + 14 + (k + 0.5) * b.cw1, y + 8, z + 3, k, 5.6, "hi"));
    } else if (b.kind === "dict") {
      const pl = { x: x - half, y: y - 9, w: b.w, d: 18, r: 1.4 };
      o.push(box(pl, z, 2.6, { tone: "mid", bevel: 0.3 }), S(slabOf({ x: pl.x, y: y - 9, w: b.w, d: 2, r: 0.5 }, z + 2.6, 13, P, 2, 0.3), { tone: "mid" }));
      let cx = pl.x + 5;
      b.cells.forEach(([k, v], j) => {
        const w = b.cw[j], card = { x: cx + 1, y: y - 1, w: w - 2, d: 1.8, r: 0.4 };
        o.push(S(slabOf(card, z + 2.6, 23, P, 2), { tone: "hi", crease: "lo", lit: b.lit }), face(cx + w / 2, card.y + card.d, z + 18, k, 6.2, "mid"), Ln(segment([card.x, card.y + card.d, z + 15.6], [card.x + card.w, card.y + card.d, z + 15.6], P), { tone: "faint" }), face(cx + w / 2, card.y + card.d, z + 8.6, v, 7));
        cx += w;
      });
      o.push(S(slabOf({ x: pl.x, y: y + 7, w: b.w, d: 2, r: 0.5 }, z + 2.6, 3.4, P, 2, 0.3), { tone: "mid" }));
      if (!b.cells.length) o.push(face(x, y - 7, z + 8, "empty", 6, "mid"));
    } else if (b.kind === "obj") {
      const pl = { x: x - half, y: y - 9, w: b.w, d: 18, r: 2.4 };
      o.push(box(pl, z, b.h, { inner: Ln(sideSeam(pl, z + b.h - 11, P, 3), { tone: "lo" }) }), Dt(corners(pl, 3).map(([a, c]) => iso([a, c, z + b.h], P)), { size: 0.45 }), face(x, y + 9, z + b.h - 8.6, b.name, 6.4, "mid"));
      b.rows.forEach((r, k) => o.push(face(pl.x + 6, y + 9, z + b.h - 19 - k * 9.5, r, 6.4, "hi", "start")));
    }
    return alphaWrap(b.a ?? 1, tint(KIND[b.kind], o.join("")));
  }
  function tagSvg(t) {
    const o = [], x = t.x, y = t.y, plate = { x: x - t.w / 2, y: y - 1, w: t.w, d: 2.2, r: 1 };
    o.push(S(cylinder(x, y, 1.5, 2.6, 3.4, P, 14), { tone: "mid", crease: "none" }));
    o.push(S(slabOf(plate, 5, 12.5, P, 3, 0.4), { tone: "hi", crease: "lo", lit: t.lit }), Dt([iso([plate.x + 2.6, plate.y + plate.d, 15], P), iso([plate.x + plate.w - 2.6, plate.y + plate.d, 15], P)], { size: 0.45 }), face(x, plate.y + plate.d, 8.6, t.text, 7.4));
    return alphaWrap(t.a ?? 1, tint(KIND.tag, o.join("")));
  }
  function cordSvg(t) {
    const from = iso([t.x, t.y - 1, 17.5], P), to = iso([t.tx, t.ty + 10.6, t.tz], P), far = Math.abs(t.x - t.tx) > 3 || Math.abs(t.y - RAILY - t.ty) > 3;
    return alphaWrap(t.a ?? 1, `<g class="cord${far ? " far" : ""}">${wireSvg(from, to, { tone: t.lit ? "lit" : "hi", ends: "both", size: 1.8 })}</g>`);
  }

  function frames(i) {
    const L = layouts[i], prev = i > 0 ? layouts[i - 1] : null;
    const was = new Map(prev ? [...prev.objs, ...prev.tags].map((b) => [b.key, b]) : []);
    const bodies = [
      ...L.rooms.map((b) => ({ ...b })),
      ...L.objs.map((b) => { const w = was.get(b.key); return { ...b, lit: !!prev && (!w || w.sig !== b.sig) }; }),
      ...L.tags.map((b) => { const w = was.get(b.key); return { ...b, lit: !!prev && (!w || w.okey !== b.okey) }; }),
    ];
    const lamps = works ? planLamps(steps[i], wall) : null;
    if (works) bodies.forEach((b) => { if (b.kind !== "bot") return; const w = was.get(b.key); b.self = b.key === "r" + lamps.self; b.lit = !!prev && !w; b.fresh = w && w.cells ? b.cells.filter((c) => !w.cells.some((o) => o.key === c.key && o.t === c.t)).map((c) => c.key) : []; });
    const lines = outs[i].replace(/\n$/, "").split("\n").filter((_, k, a) => a.length > 1 || a[0]);
    let cond = null, lap = null;
    for (let k = i; k >= 0; k--) { const t = steps[k].t; if (cond === null && t && t.cond !== undefined) cond = { v: t.cond, now: k === i }; if (lap === null && t && t.k === "for") lap = { n: t.end ? null : t.lap, of: t.of, now: k === i, end: t.end }; }
    return { bodies, extra: { lines, fresh: i > 0 && outs[i] !== outs[i - 1], cond, lap, lamps, step: steps[i] } };
  }
  function draw(bodies, extra) {
    const o = [];
    if (works && extra.step.k) {
      const up = wall.plans.filter((c) => extra.step.k[c.name]);
      up.forEach((c) => o.push(planSvg(c, WZ, extra.step, extra.lamps, D)));
      up.filter((c) => c.base).forEach((c) => o.push(familySvg(c, wall.of(c.base), WZ, OVER, D)));
    }
    if (usesLap) {
      const y = lapPlan.y + lapPlan.d, lap = extra.lap, win = { x: lapPlan.x + 4, y: y - 0.4, w: 30, d: 1, r: 0.4 };
      const now = !!(lap && lap.now); o.push(`<g class="col${now ? "" : " slate"}" style="--c:${now ? "#ffd84a" : "#1d2735"}">${S(slabOf(win, 8.5, 13, P, 1), { tone: "hi", crease: "none", lamp: 1 })}${face(win.x + 15, win.y + win.d, 12, !lap ? "lap –" : lap.end ? "done" : `lap ${lap.n}`, 6.8, "hi")}</g>`);
    }
    if (usesCond) {
      for (const [z, v, t] of [[57, true, "True"], [38, false, "False"]]) {
        const on = extra.cond && extra.cond.v === v;
        o.push(`<path class="sig${on ? " on" : ""}${on && extra.cond.now ? " now" : ""}" d="${lens(sigX, GY + 7, z, 6)}"/>`, Mt("slate", face(sigX, GY + 7, z - 11.6, t, 5.4, on ? "hi" : "mid")));
      }
    }
    o.push(printerSvg(extra));
    const rows = [...new Set(bodies.map((b) => (b.type === "tag" ? Math.round((b.y - RAILY) / ROW) : Math.round(b.y / ROW))))].sort((a, b) => a - b);
    for (const r of rows) {
      const inRow = (b, off = 0) => Math.round((b.y - off) / ROW) === r;
      bodies.filter((b) => b.type === "room" && inRow(b)).forEach((b) => {
        const plan = { x: 6, y: b.y - 24, w: b.w + 14, d: 104 + (b.shelves - 1) * ROW, r: 6 };
        o.push(alphaWrap(b.a ?? 1, `<g class="col enamel" style="--c:#6d56b8">${benchPlate(plan, P, {})}${Array.from({ length: b.shelves }, (_, q) => station(26, b.y + q * ROW, b.w - 26, q === b.shelves - 1 ? b.text : null)).join("")}</g>`));
      });
      bodies.filter((b) => b.type === "obj" && inRow(b)).sort((a, b) => a.x - b.x).forEach((b) => o.push(objectSvg(b)));
      if (works) for (const b of bodies.filter((x) => x.kind === "bot" && inRow(x))) b.cells.forEach((c, k) => c.to.forEach((id) => { const to = bodies.find((x) => x.key === "r" + id && x.kind === "bot"); if (to && to !== b && (to.a ?? 1) > 0.5 && (b.a ?? 1) > 0.5) o.push(linkSvg(b, to, k, D)); }));
      const tags = bodies.filter((b) => b.type === "tag" && inRow(b, RAILY)).sort((a, b) => a.x - b.x);
      tags.forEach((t) => o.push(cordSvg(t)));
      tags.forEach((t) => o.push(tagSvg(t)));
    }
    return o.join("");
  }
  return {
    kinds: [...new Set(layouts.flatMap((l) => l.objs.flatMap((b) => [b.kind === "long" ? "str" : b.kind, ...(b.ck || (b.kind === "bot" ? b.cells.map((c) => c.kind) : [])).map((k) => (k === "long" ? "str" : k))])))],
    kind: "bench", name: "bench", title: works ? "The robot workshop" : "Python's workbench", P, width: slim ? 360 : 640, height: H, back, frames, draw,
    readout: (i) => { const n = layouts[i].tags.length; return `${n} ${n === 1 ? "tag" : "tags"}${steps[i].f.length > 1 ? " · inside " + steps[i].f[steps[i].f.length - 1].n : ""}`; },
    note: (i) => planNote(steps, i, wall),
    enter: { z: 34 }, exit: { z: 34 }, lerp: ["tx", "ty", "tz", "w"], hint: works ? "blueprints and objects" : "names are tags · values are things",
    caption: works ? "The robot workshop. Each blueprint on the wall is a class; its lamps show which method is running. Each robot is one object in its blueprint's colour, with its own values on its chest. The robot with lit eyes is self." : "Python's workbench. Tags on the rail are names; each cord leads to the value it's tied to. Lit parts just changed. A function call puts its own bench in front.",
  };
}

// Pieces wear the colours the same words have in the code.
function partColor(t) {
  const w = t.trim();
  if (!w) return "#8d93a1";
  if (/^["']|["']$/.test(w) || /^(Chai is ready|You owe)/.test(w)) return KIND.str;
  if (KW.test(w.split(" ")[0]) && !/^best/.test(w)) return KIND.bool;
  if (/^\[/.test(w)) return KIND.list;
  if (/^-?\d/.test(w)) return KIND.num;
  if (KW.test(w) || /^best is None/.test(w)) return KIND.bool;
  if (/^[^\w]+$/.test(w)) return KIND.list;
  return /^(print|str|len|int)/.test(w) ? KIND.dict : KIND.tag;
}
// One line of code taken apart: every piece is a block on two pins, and the chosen one is lifted out.
function lineRack(parts, { lifted = -1, lift = 1 } = {}) {
  const size = 12, blocks = [];
  let x = 0;
  parts.forEach((p, k) => { const text = /^ +$/.test(p.t) ? "␣".repeat(p.t.length) : p.t; const w = Math.max(15, wide(text, size) + 9); blocks.push({ k, text, x, w, can: p.to !== undefined }); x += w + 3; });
  const W = x - 3, PAD = Math.max(0, (330 - W) / 2), RAIL = { x: -14, y: -13, w: W + 28, d: 26, r: 3 };
  const { P, height } = fitBox([...boxCorners({ x: -26 - PAD, y: -21, w: W + 52 + PAD * 2, d: 44, r: 6 }, -13, 0), [0, 0, 60], [W, 0, 60]], { pad: 8, azimuth: 76, elevation: 24, min: 110, max: 300 });
  const o = [benchPlate({ x: -26, y: -21, w: W + 52, d: 44, r: 6 }, P, { h: 7 }), cast([[RAIL, 7]], P), Mt("steel", S(slabOf(RAIL, 0, 7, P, 3, 0.7), { tone: "mid", inner: Ln(sideSeam(RAIL, 3, P, 3), { tone: "faint" }) }))];
  const tick = topTicks(RAIL.x + 4, RAIL.x + RAIL.w - 4, 8, 5, RAIL.y + RAIL.d - 0.4, 7, [-2.4, -4], P);
  o.push(Ln(tick.minor, { tone: "lo" }), Ln(tick.major, { tone: "mid" }));
  for (const b of blocks) {
    const up = b.k === lifted ? 27 * lift : 0, z = 7 + up, plan = { x: b.x, y: -8, w: b.w, d: 16, r: 1.6 }, on = b.k === lifted, body = [];
    const pins = b.w > 20 ? [b.x + 5, b.x + b.w - 5] : [b.x + b.w / 2];
    if (up > 0.5) { body.push(...pins.map((px) => S(cylinder(px, 0, 1.6, 7, up, P, 14), { tone: "mid", crease: "none" }))); }
    body.push(S(slabOf(plan, z, 23, P, 3, 0.7), { tone: b.can || on ? "hi" : "mid", crease: "lo", lit: on, inner: Ln(sideSeam(plan, z + 3, P, 3), { tone: "faint" }) }));
    body.push(Dt(pins.map((px) => iso([px, 0, z + 23], P)), { size: 0.6 }), faceTextSvg(sideMatrix([b.x + b.w / 2, 8], z + 8, P, "left"), b.text, { size, tone: "hi", anchor: "middle" }));
    o.push(`<g class="piece" data-k="${b.k}">${tint(partColor(parts[b.k].t), body.join(""))}</g>`);
  }
  return { svg: o.join(""), height };
}
