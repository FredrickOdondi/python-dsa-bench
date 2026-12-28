// The data machines. Runs in the page after the kit and machines.js.
//   rack    a table: every row is a bar in a steel rack, every column a plate on it. Rows slide, fall out, pile up and get pressed together.
//   pair    two racks with cords between the rows that match
//   beam    one column of numbers as weights on a plank: it balances at the mean
//   chart   a chart built on a stage, read off the real figure: bars stand, pins stick, lines are wires
// Everything drawn comes from datatrace.py, which watches the real program run.
const DKIND = { n: KIND.num, s: KIND.str, b: KIND.bool, d: "#4aa8e0", i: "#d9b52e" }, STEEL = "#8b94a3", DARK = "#2a3140", BRASS = "#e0b53c", PAPER = "#f1ead6";
const ROW_COLORS = ["#5b8def", "#f0725f", "#4fc08d", "#f2a541", "#a27bea", "#38b6c9", "#ee79b3", "#9bb83a", "#7f8ba3", "#d98a5a", "#5fa8d3", "#c774d8"];
const DS = { w: 640, h: 420 }, PITCH = 17, BAR = 14, TAG = 20;
const shownText = (t, most = 16) => { t = String(t).replace(/^ +| +$/g, (x) => "·".repeat(x.length)); return t.length > most ? t.slice(0, most - 1) + "…" : t; };
const roomFor = (t, k) => (t.cols[k] === "message" && t.cols.length < 4 ? 46 : 16); // a message is no use cut short
const niceNum = (v) => { if (!Number.isFinite(v)) return ""; const a = Math.abs(v); return a >= 10000 ? Math.round(v).toLocaleString("en-US") : String(+v.toFixed(a >= 100 ? 0 : a >= 1 ? 2 : 3)); };

// A solid with any outline in the x–z plane, pushed out from y0 to y1: tilted planks, wedges, bars of any height.
function slabXZ(pts, y0, y1, P, extra = "") {
  const f = (y) => pathOf(pts.map(([x, z]) => iso([x, y, z], P)), true), o = [];
  let turn = 0; pts.forEach(([x, z], i) => { const [a, b] = pts[(i + 1) % pts.length]; turn += x * b - a * z; });
  pts.forEach(([x, z], i) => {
    const [a, b] = pts[(i + 1) % pts.length], dx = a - x, dz = b - z, nx = turn > 0 ? dz : -dz, nz = turn > 0 ? -dx : dx; // the way this edge faces
    if (nz <= 1e-6 && nx <= 1e-6) return;
    const up = nz >= nx * 0.6;
    if (!up && nx <= 0) return;
    o.push(`<path class="${up ? "x-top" : "x-side"}" d="${pathOf([iso([x, y0, z], P), iso([a, y0, b], P), iso([a, y1, b], P), iso([x, y1, z], P)], true)}"/>`);
  });
  return `<g class="xz">${o.join("")}<path class="x-front" d="${f(y1)}"/><path class="gl" d="${f(y1)}"/>${extra}</g>`;
}
const boxXZ = (x, z, w, h, y0, y1, P, extra) => slabXZ([[x, z], [x + w, z], [x + w, z + h], [x, z + h]], y0, y1, P, extra);
const frontText = (x, y, z, t, size, P, tone = "hi", anchor = "middle") => faceTextSvg(sideMatrix([x, y], z, P, "left"), t, { size, tone, anchor });

// ---------- the rack ----------
// One layout for a whole program, so the camera never moves while rows do.
function rackPlan(views) {
  const tables = views.flatMap((v) => (v.k === "df" ? [v] : v.k === "pair" ? [v.a, v.b] : [])), colW = {};
  for (const v of tables) v.cols.forEach((c, k) => {
    const key = (v.lone ? "~" : "") + c, texts = [v.lone || v.piles ? "" : c, ...v.rows.map((r) => shownText(r.c[k] ?? "", roomFor(v, k)))];
    colW[key] = Math.max(colW[key] || 0, 26, ...texts.map((t) => wide(t, 7) + 11), wide(c, 6.4) + 12);
  });
  const lamps = tables.some((v) => v.rows.some((r) => "on" in r));
  const head = TAG + 6 + (lamps ? 13 : 0);
  const width = (v) => head + v.cols.reduce((n, c) => n + colW[(v.lone ? "~" : "") + c] + 3, 0) + 5;
  const gaps = (v) => (v.group && !v.piles ? new Set(v.rows.map((r) => r.g)).size - 1 : 0) * 6;
  const slots = (v) => v.rows.length + (v.more ? 1 : 0);
  let W = 200, H = 5 * PITCH, pairW = 0;
  for (const v of views) {
    if (v.k === "df") { W = Math.max(W, width(v)); H = Math.max(H, slots(v) * PITCH + gaps(v)); }
    if (v.k === "pair") { pairW = Math.max(pairW, width(v.a) + width(v.b) + 54); H = Math.max(H, Math.max(slots(v.a), slots(v.b)) * PITCH); }
  }
  return { colW, lamps, head, width, W, H, pairW };
}
function rackState(v, L, title) {
  const S0 = { rows: [], cells: [], heads: [], racks: [], cords: [], out: 0 };
  const place = (t, x0, tag, name) => {
    const w = L.width(t), n = t.rows.length + (t.more ? 1 : 0), marks = [...new Set(t.rows.map((r) => r.g))], gap = t.group && !t.piles ? 6 : 0, H = L.H; // the rack keeps its size: fewer rows leave empty slots
    S0.racks.push({ key: tag + "rack", x: x0, w, h: H, name, sub: t.more ? `${t.piles || t.n} rows` : "" });
    let x = x0 + L.head; const at = [];
    t.cols.forEach((c, k) => { const cw = L.colW[(t.lone ? "~" : "") + c], lit = t.focus ? t.focus.includes(c) : false; at.push([x, cw]); if (c !== "" || !t.lone) S0.heads.push({ key: tag + "h:" + (t.lone ? "~" : "") + c, x, w: cw, z: H, text: c, kind: t.kinds[k], lit, dim: t.focus && !lit }); x += cw + 3; });
    t.rows.forEach((r, i) => {
      const z = H - (i + 1) * PITCH - gap * (t.group && !t.piles ? marks.indexOf(r.g) : 0), color = rowColor(t.group ? "g:" + r.g : r.id, r); // a pile keeps its colour once it is pressed
      S0.rows.push({ key: tag + r.id, x: x0, y: 0, z, w, color, lab: t.lone || t.piles ? "" : r.lab, lamp: "on" in r ? r.on : null, pile: r.pile, g: r.g, i });
      r.c.forEach((c, k) => { const lit = t.focus && t.focus.includes(t.cols[k]); S0.cells.push({ key: tag + r.id + "|" + t.cols[k], row: tag + r.id, x: at[k][0] - x0, w: at[k][1], text: c, most: roomFor(t, k), kind: t.kinds[k], level: levelOf(t, k, r.v[k]), dim: !!(t.focus && !lit), lit: !!lit, hole: c === "NaN" }); });
    });
    if (t.more) Object.assign(S0.racks.at(-1), { more: t.more, used: n });
    return { at, H, w };
  };
  if (v.k === "pair") {
    const total = L.width(v.a) + L.width(v.b) + 54, x0 = (L.W - total) / 2, xb = x0 + L.width(v.a) + 54;
    const A = place(v.a, x0, "", ""), B = place(v.b, xb, "R:", "");
    const ka = v.a.cols.indexOf(v.on), kb = v.b.cols.indexOf(v.on);
    v.links.forEach(([i, j]) => { const last = v.a.cols.length - 1; S0.cords.push({ from: [x0 + A.w + 1, A.H - (i + 1) * PITCH + BAR / 2], to: [xb - 1, B.H - (j + 1) * PITCH + BAR / 2], color: ROW_COLORS[j % ROW_COLORS.length] }); });
  } else place(v, (L.W - L.width(v)) / 2, "", title || "");
  return S0;
}
function rowColor(id, r) {
  if (id.startsWith("g:")) { const g = [...new Set(rowColor.groups || [])], k = g.indexOf(id.slice(2)); if (k >= 0) return ROW_COLORS[k % ROW_COLORS.length]; return itemColor(id); }
  const n = +id.split("+")[0].split(".")[1]; return "#4f6f9c" && ["#4d78b8", "#5b86c6"][Number.isFinite(n) ? n % 2 : 0];
}
function levelOf(t, k, v) {
  if (v === null || v === undefined || !t.span || t.kinds[k] !== "n") return null;
  const [lo, hi] = t.span[k], a = Math.min(0, lo ?? 0); return hi > a ? (v - a) / (hi - a) : 0;
}
const rackCache = new Map();
const cached = (key, make) => { let s = rackCache.get(key); if (s === undefined) { if (rackCache.size > 3000) rackCache.clear(); s = make(); rackCache.set(key, s); } return s; };
function drawRack(S0, P, plan, anim) {
  const o = [], at = (x, y, z) => { const a = iso([0, 0, 0], P), b = iso([x, y, z], P); return `translate(${(b[0] - a[0]).toFixed(1)} ${(b[1] - a[1]).toFixed(1)})`; }, pk = P.scale.toFixed(3);
  for (const r of S0.racks) {
    const w = r.w, h = r.h + 4, x = r.x;
    // two posts with holes, a dark back and a rail under every slot
    o.push(cast([[{ x: x - 9, y: -7, w: w + 18, d: 6, r: 1 }, 44], [{ x: x - 13, y: -12, w: 14, d: 16, r: 1.6 }, 6], [{ x: x + w - 1, y: -12, w: 14, d: 16, r: 1.6 }, 6]], P, { on: { x: x - 24, y: -26, w: w + 48, d: 74 } }));
    for (const px of [x - 9, x + w + 3]) o.push(tint(STEEL, S(slabOf({ x: px - 4, y: -12, w: 14, d: 16, r: 1.6 }, 0, 2.4, P, 3, 0.4), { tone: "mid" }) + S(slabOf({ x: px, y: -7, w: 6, d: 6, r: 0.8 }, 2.4, h + 20, P, 2, 0.3), { tone: "mid" }) + Dt(Array.from({ length: Math.floor((h + 14) / PITCH) }, (_, i) => iso([px + 3, -1, 12 + i * PITCH], P)), { size: 0.6 })) + tint(BRASS, S(slabOf({ x: px - 1, y: -8, w: 8, d: 8, r: 1.4 }, h + 22.4, 3, P, 3, 0.5), { tone: "mid" })));
    o.push(tint(DARK, S(slabOf({ x: x - 3, y: -5, w: w + 6, d: 3, r: 0.6 }, 5, h, P, 2, 0.2), { tone: "mid", crease: "none" })));
    const rails = []; for (let z = 7; z < h + 3; z += PITCH) rails.push(segment([x - 2, -2, z], [x + w + 2, -2, z], P)); o.push(tint(STEEL, `<g opacity=".5">${Ln(rails.join(""), { tone: "lo" })}</g>`));
  }
  const cells = new Map(); for (const c of S0.cells) (cells.get(c.row) || cells.set(c.row, []).get(c.row)).push(c);
  const drawRow = (r) => {
    const w = Math.round(r.w), f = [];
    f.push(cached(`f|${pk}|${w}|${r.color}|${r.pile ? 1 : 0}`, () => {
      const plan = { x: 0, y: 0, w, d: 11, r: 1.4 }, seams = r.pile ? [3, 5.5, 8, 10.5].map((z) => sideSeam(plan, z, P, 3)).join("") : sideSeam(plan, 2, P, 3);
      return tint(r.color, S(slabOf(plan, 0, BAR, P, 3, 0.6), { tone: "hi", inner: Ln(seams, { tone: "faint" }) }) + Dt([iso([w - 2.2, 11, BAR / 2], P)], { size: 0.6 }));
    }));
    f.push(cached(`t|${pk}|${r.lab}`, () => (r.lab === "" ? "" : tint(BRASS, S(slabOf({ x: 2.6, y: 11, w: TAG, d: 1, r: 2 }, 2.4, 9.2, P, 3, 0), { tone: "hi", crease: "none" }) + frontText(2.6 + TAG / 2, 12, 4.8, r.lab, fitText(r.lab, TAG - 3, 6.2), P)))));
    if (r.lampA > 0.02) f.push(`<g opacity="${r.lampA.toFixed(2)}"><path class="r-lamp" data-on="${!!r.lamp}" d="${pathOf(Array.from({ length: 18 }, (_, k) => iso([TAG + 10, 11.6, BAR / 2 + 0], P).map((v, i) => v)).map((_, k) => iso([TAG + 10 + 4 * Math.cos((k * Math.PI) / 9), 11.8, BAR / 2 + 4 * Math.sin((k * Math.PI) / 9)], P)), true)}"/></g>`);
    for (const c of (cells.get(r.key) || []).sort((a, b) => a.x - b.x)) {
      const cw = Math.round(c.w), lv = c.level === null ? "" : c.level.toFixed(2), t = shownText(c.text, c.most);
      const svg = cached(`c|${pk}|${cw}|${t}|${c.kind}|${lv}|${c.lit}|${c.hole}`, () => {
        const pl = { x: 0, y: 11, w: cw, d: 1.2, r: 1 };
        if (c.hole) return tint("#12151c", S(slabOf({ ...pl, d: 0.3 }, 1.6, 11, P, 2, 0), { tone: "hi", crease: "none" })) + `<g class="r-hole">${frontText(cw / 2, 11.4, 4.6, "empty", Math.min(6.2, cw / 3.6), P)}</g>`;
        const body = tint(c.kind === "i" ? BRASS : c.kind === "s" ? PAPER : c.kind === "d" ? "#cfe8f7" : c.kind === "b" ? "#e2d3f8" : "#fbe3d0", S(slabOf(pl, 1.6, 11, P, 2, 0), { tone: "hi", crease: "none", lit: c.lit }));
        const lev = lv === "" ? "" : `<path d="${pathOf([[1.5, 2.4], [1.5 + Math.max(0.8, (cw - 3) * c.level), 2.4], [1.5 + Math.max(0.8, (cw - 3) * c.level), 4.2], [1.5, 4.2]].map(([a, b]) => iso([a, 12.3, b], P)), true)}" fill="${heat(c.level)}"/>`;
        const odd = /^·|·$/.test(t);
        return body + lev + `<g class="${odd ? "r-odd" : ""}">${tint(PAPER, frontText(cw / 2, 12.3, lv === "" ? 4.6 : 5.4, t, fitText(t, cw - 4, 7.6), P))}</g>`;
      });
      const a = (c.a ?? 1) * (c.dim ? 1 - 0.68 * (c.dimA ?? 1) : 1);
      f.push(`<g transform="${at(c.x, 0, c.rise || 0)}"${a < 0.995 ? ` opacity="${a.toFixed(2)}"` : ""}>${svg}${c.flash > 0.02 ? `<path class="r-flash" style="opacity:${c.flash.toFixed(2)}" d="${pathOf([[0, 1.6], [cw, 1.6], [cw, 12.6], [0, 12.6]].map(([x, z]) => iso([x, 12.5, z], P)), true)}"/>` : ""}</g>`);
    }
    return `<g transform="${at(r.x, r.y, r.z + 7)}"${(r.a ?? 1) < 0.995 ? ` opacity="${(r.a ?? 1).toFixed(2)}"` : ""}>${f.join("")}</g>`;
  };
  // bars low in the rack are behind the ones above; anything pulled forward is in front of them all
  const still = S0.rows.filter((r) => r.y < 0.5).sort((a, b) => a.z - b.z), out = S0.rows.filter((r) => r.y >= 0.5).sort((a, b) => a.y - b.y || a.z - b.z);
  o.push(...still.map(drawRow));
  for (const r of S0.racks) if (r.more) { const z = 7 + r.h - r.used * PITCH; o.push(`<g class="r-more">${frontText(r.x + r.w / 2, 4, z + 4, `and ${r.more.toLocaleString("en-US")} more ${r.more === 1 ? "row" : "rows"}`, 7, P)}</g>`); }
  for (const h of S0.heads) o.push(alphaWrap((h.a ?? 1) * (h.dim ? 0.45 : 1), `<g transform="${at(h.x, 0, h.z + 9)}">${cached(`h|${pk}|${Math.round(h.w)}|${h.text}|${h.kind}|${h.lit}`, () => tint(DKIND[h.kind] || STEEL, S(slabOf({ x: 0, y: 2, w: Math.round(h.w), d: 9, r: 1.6 }, 0, 12, P, 3, 0.6), { tone: "hi", lit: h.lit, crease: "lo" }) + frontText(h.w / 2, 11, 3.6, h.text, fitText(h.text, h.w - 6, 6.6), P)))}</g>`));
  for (const r of S0.racks) if (r.name) o.push(cachedSign(r, P, pk, at));
  o.push(...out.map(drawRow));
  const cordA = S0.cordA ?? 1;
  if (S0.cords.length && cordA > 0.02) o.push(`<g opacity="${cordA.toFixed(2)}">${S0.cords.map((c) => { const a = iso([c.from[0], 11, c.from[1] + 7], P), b = iso([c.to[0], 11, c.to[1] + 7], P), m = (b[0] - a[0]) / 2, d = `M${a.map((n) => n.toFixed(1))}C${(a[0] + m).toFixed(1)} ${(a[1] + 6).toFixed(1)} ${(b[0] - m).toFixed(1)} ${(b[1] + 6).toFixed(1)} ${b.map((n) => n.toFixed(1))}`; return `<g class="bot-link" style="--c:${c.color}"><path class="under" d="${d}"/><path d="${d}"/><circle cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="2.6"/><circle cx="${b[0].toFixed(1)}" cy="${b[1].toFixed(1)}" r="2.6"/></g>`; }).join("")}</g>`);
  return o.join("");
}
function cachedSign(r, P, pk, at) {
  const t = r.name.length > 22 ? r.name.slice(0, 21) + "…" : r.name, w = Math.round(wide(t, 8) + 18);
  return `<g transform="${at(r.x + r.w / 2 - w / 2, 0, r.h + 25)}">${cached(`s|${pk}|${t}`, () => tint("#23549c", S(slabOf({ x: 0, y: -6, w, d: 6, r: 1.6 }, 0, 15, P, 3, 0.6), { tone: "hi" })) + `<g class="p-chalk">${frontText(w / 2, 0, 4.6, t, 8, P)}</g>`)}</g>`;
}
// From one table to the next: rows glide, leave by falling forward into the tray, or run together into the pile's result.
function tweenRack(A, B, t) {
  const e = ease(t), prev = new Map(A.rows.map((r) => [r.key, r])), next = new Map(B.rows.map((r) => [r.key, r])), rows = [], cells = [];
  const mergeTo = (r) => r.g !== undefined && next.get("g:" + r.g), splitFrom = (r) => r.key.startsWith("g:") && A.rows.filter((x) => x.g === r.key.slice(2));
  for (const r of B.rows) {
    const a = prev.get(r.key);
    if (a) { const far = Math.abs(a.z - r.z) > PITCH * 1.5; rows.push({ ...r, x: lerp(a.x, r.x, e), z: lerp(a.z, r.z, e), w: lerp(a.w, r.w, e), y: far ? Math.sin(Math.PI * Math.min(1, t)) * 5 * (r.z > a.z ? 1 : 0.4) : 0, color: e < 0.5 ? a.color : r.color, lab: r.lab, lamp: r.lamp ?? a.lamp, lampA: r.lamp === null ? (a.lamp === null ? 0 : 1 - e) : a.lamp === null ? Math.max(0, Math.min(1, t * 3 - r.i * 0.12)) : 1 }); }
    else { const from = splitFrom(r); rows.push(from && from.length ? { ...r, a: Math.max(0, (t - 0.55) / 0.45), lampA: 0 } : { ...r, x: r.x - 26 * (1 - e), a: Math.max(0, Math.min(1, t * 2.2 - r.i * 0.1)), lampA: r.lamp === null ? 0 : 1 }); }
  }
  const side = (k) => k.startsWith("R:"), quick = Math.max(0, 1 - t * 3.2);
  for (const r of A.rows) if (!next.has(r.key)) { if (side(r.key)) { if (quick > 0) rows.push({ ...r, a: quick, lampA: 0 }); continue; } const to = mergeTo(r); rows.push(to ? { ...r, x: lerp(r.x, to.x, e), z: lerp(r.z, to.z, e), a: 1 - Math.max(0, (t - 0.55) / 0.45), lampA: 0 } : { ...r, y: 34 * e, z: r.z * (1 - e * e) - 6 * e, a: 1 - Math.max(0, (t - 0.7) / 0.3), lampA: r.lamp === null ? 0 : 1 }); }
  const pc = new Map(A.cells.map((c) => [c.key, c])), nc = new Set(B.cells.map((c) => c.key));
  for (const c of B.cells) {
    const a = pc.get(c.key), old = prev.has(c.row);
    if (a) cells.push({ ...c, x: lerp(a.x, c.x, e), w: lerp(a.w, c.w, e), ...(t < 0.5 && a.text !== c.text ? { text: a.text, kind: a.kind, level: a.level, hole: a.hole } : {}), level: a.level === null || c.level === null ? (t < 0.5 ? a.level : c.level) : lerp(a.level, c.level, e), dim: a.dim || c.dim, dimA: lerp(a.dim ? 1 : 0, c.dim ? 1 : 0, e), flash: a.text !== c.text ? Math.sin(Math.PI * t) : 0 });
    else cells.push({ ...c, x: old ? c.x + 60 * (1 - e) : c.x, a: old ? (A.cords.length ? Math.max(0, Math.min(1, t * 2 - 0.6)) : Math.min(1, t * 1.6)) : 1, dimA: c.dim ? 1 : 0, flash: old ? Math.sin(Math.PI * t) * 0.8 : 0 });
  }
  for (const c of A.cells) if (!nc.has(c.key)) cells.push({ ...c, a: next.has(c.row) ? 1 - Math.min(1, t * 2) : 1, x: next.has(c.row) ? c.x + 30 * e : c.x, dimA: c.dim ? 1 : 0 });
  const mix = (x, y, f) => { const p = new Map(x.map((h) => [h.key, h])); return y.map((h) => (p.has(h.key) ? { ...h, ...f(p.get(h.key), h) } : { ...h, a: e })).concat(x.filter((h) => !y.some((k) => k.key === h.key)).map((h) => ({ ...h, a: side(h.key) ? quick : 1 - e }))); };
  return { rows, cells, heads: mix(A.heads, B.heads, (a, b) => ({ x: lerp(a.x, b.x, e), w: lerp(a.w, b.w, e), z: lerp(a.z, b.z, e) })), racks: B.racks.map((r) => { const a = A.racks.find((x) => x.key === r.key); return a ? { ...r, x: lerp(a.x, r.x, e), w: lerp(a.w, r.w, e), h: lerp(a.h, r.h, e) } : r; }).concat(t < 0.3 ? A.racks.filter((r) => !B.racks.some((x) => x.key === r.key)) : []), cords: B.cords.length ? B.cords : A.cords, cordA: B.cords.length ? (A.cords.length ? 1 : e) : 1 - e };
}
const restRack = (B) => ({ ...B, rows: B.rows.map((r) => ({ ...r, lampA: r.lamp === null ? 0 : 1 })), cordA: B.cords.length ? 1 : 0 });

// ---------- the balance beam ----------
function beamScene(v) {
  const lo = Math.min(...v.xs), hi = Math.max(...v.xs), pad = (hi - lo || 1) * 0.06, W = 330, a = v.lo ?? lo - pad, b = v.hi ?? hi + pad, X = (x) => -W / 2 + ((x - a) / (b - a)) * W;
  return { a, b, X, W, V: (px) => a + ((px + W / 2) / W) * (b - a) };
}
function drawBeam(v, P, { mean = v.mean, tilt = 0, median = v.median, held = -1 } = {}) {
  const G = beamScene(v), o = [], fx = G.X(mean), z0 = 46, L = G.W / 2 + 12, c = Math.cos(tilt), s = Math.sin(tilt), on = (x, z) => [fx + (x - fx) * c - (z - z0) * s, z0 + (x - fx) * s + (z - z0) * c];
  // the wedge the plank rests on, on its rail
  o.push(cast([[{ x: -L, y: -7, w: 2 * L, d: 18, r: 2 }, 22]], P, { on: { x: -196, y: -30, w: 392, d: 60 } }), tint(STEEL, S(slabOf({ x: -L, y: -7, w: 2 * L, d: 18, r: 2 }, 0, 11, P, 3, 0.6), { tone: "mid" })), cast([[{ x: fx - 17, y: -7, w: 34, d: 16, r: 1 }, 30]], P, { z: 11, on: { x: -L, y: -7, w: 2 * L, d: 18 } }));
  o.push(tint(v.mark === "median" ? "#8a93a4" : "#ffd84a", slabXZ([[fx - 17, 11], [fx + 17, 11], [fx + 1.6, z0 - 1], [fx - 1.6, z0 - 1]], -7, 9, P) + `<g>${frontText(fx, 9, 14, "mean", 8, P)}</g>`));
  const flat = [[-L, z0], [L, z0], [L, z0 + 7], [-L, z0 + 7]].map(([x, z]) => on(x, z));
  o.push(tint("#b5793f", slabXZ(flat, -10, 10, P)));
  const st = niceStep((G.b - G.a) / 6), ticks = [];
  for (let t = Math.ceil(G.a / st) * st; t <= G.b + 1e-9; t += st) { const p = on(G.X(t), z0 + 0.6), q = on(G.X(t), z0 + 3); ticks.push(pathOf([iso([p[0], 10, p[1]], P), iso([q[0], 10, q[1]], P)])); }
  o.push(tint("#b5793f", Ln(ticks.join(""), { tone: "hi" })));
  for (let t = Math.ceil(G.a / st) * st; t <= G.b + 1e-9; t += st) o.push(tint(STEEL, frontText(G.X(t), 11, 2.6, niceNum(t), 7.4, P)));
  // a weight for every value; equal or close ones stack
  const order = v.xs.map((x, i) => i).sort((i, j) => v.xs[i] - v.xs[j]), put = [], bw = Math.max(9, Math.min(17, G.W / v.xs.length / 1.2)), mid = v.xs.length % 2 ? [order[(v.xs.length - 1) / 2]] : [order[v.xs.length / 2 - 1], order[v.xs.length / 2]];
  for (const i of order) { const x = G.X(v.xs[i]); let h = 0; while (put.some((p) => p.h === h && Math.abs(p.x - x) < bw * 0.98)) h++; put.push({ i, x, h }); }
  put.sort((p, q) => p.h - q.h || p.x - q.x);
  for (const p of put) {
    const z = z0 + 7 + p.h * 14, pts = [[p.x - bw / 2, z], [p.x + bw / 2, z], [p.x + bw / 2, z + 13], [p.x - bw / 2, z + 13]].map(([x, y]) => on(x, y)), m = mid.includes(p.i), at = on(p.x, z + 4), t = niceNum(v.xs[p.i]);
    o.push(`<g class="b-w" data-w="${p.i}" data-tip="${esc(t)}">${tint(m && v.mark !== "mean" ? "#ffd84a" : heat((v.xs[p.i] - lo0(v)) / ((hi0(v) - lo0(v)) || 1)), slabXZ(pts, -6, 7, P) + frontText(at[0], 7, at[1], t, fitText(t, bw - 2.5, 6.4), P))}${held === p.i ? `<path class="r-flash" d="${pathOf(pts.map(([x, zz]) => iso([x, 7, zz], P)), true)}"/>` : ""}</g>`);
  }
  if (median !== null) { const top = Math.max(0, ...put.filter((p) => Math.abs(p.x - G.X(median)) < bw).map((p) => p.h + 1)), q = on(G.X(median), z0 + 7 + top * 14); o.push(flagAt(q[0], 0, q[1], 26, "median", P, v.mark === "median" ? "#ffd84a" : "#ee79b3")); }
  return o.join("");
}
const lo0 = (v) => Math.min(...v.xs), hi0 = (v) => Math.max(...v.xs);
const niceStep = (x) => { const p = 10 ** Math.floor(Math.log10(x)), m = x / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
function flagAt(x, y, z, h, name, P, color) {
  const w = wide(name, 7) + 8;
  return tint(color, S(cylinder(x, y, 1.1, z, h, P, 12), { tone: "mid", crease: "none" }) + S(slabOf({ x: x + 0.8, y: y - 1, w, d: 2, r: 0.6 }, z + h - 11, 11, P, 2, 0), { tone: "hi", lit: true }) + frontText(x + 0.8 + w / 2, y + 1, z + h - 8, name, 7, P));
}
const beamPoints = () => [...boxCorners({ x: -196, y: -30, w: 392, d: 60 }, -13, 0), [-150, 0, 128], [150, 0, 128]];

// ---------- the chart stage ----------
const CW = 320, CH = 158, CZ = 26;
const chartPoints = () => [...boxCorners({ x: -226, y: -34, w: 416, d: 74 }, -13, 0), [-190, 0, CZ + CH + 30], [170, 0, CZ + CH + 30]];
const hexOf = (c) => c;
// Every mark becomes parts with a name, so the next chart can move them instead of redrawing.
function chartState(v) {
  const s = { xlim: [...v.xlim], ylim: [...v.ylim], bars: [], dots: [], lines: [], springs: [], rules: [], cords: v.marks.filter((m) => m.t === "cords"), v };
  v.marks.forEach((m, i) => {
    if (m.b) m.b.forEach(([x, y, w, h, c], j) => s.bars.push({ key: m.ids ? m.ids[j] : `${m.t === "hist" ? "h" : "b"}${i}.${j}`, id: m.ids && m.ids[j], x, y, w, h, c, flat: m.t === "barh", hist: m.t === "hist", grow: 1 }));
    if (m.t === "dots") m.p.forEach(([x, y], j) => s.dots.push({ key: m.ids ? m.ids[j] : `d${i}.${j}`, id: m.ids && m.ids[j], x, y, c: m.cs ? m.cs[j] : m.c, ring: m.ring && m.ring[j], dim: m.dim && m.dim[j], tip: m.tips && m.tips[j], name: m.names && m.names[j], r: m.r ? m.r : m.s ? Math.max(1.6, Math.min(7, Math.sqrt(m.s[j]) / 2.2)) : m.p.length > 60 ? 2.8 : 4.2, a: 1 }));
    if (m.t === "line") { s.lines.push({ key: `l${i}`, p: m.p, c: m.c, on: 1 }); if (m.pins) m.p.forEach(([x, y], j) => s.dots.push({ key: m.ids ? m.ids[j] : `p${i}.${j}`, id: m.ids && m.ids[j], x, y, c: m.c, r: 3.4, a: 1 })); }
    if (m.t === "springs") m.p.forEach(([a, b], j) => s.springs.push({ key: `s${j}`, x: a[0], y0: a[1], y1: b[1], a: 1 }));
    if (m.t === "rule") s.rules.push({ key: `r${i}`, way: m.way, at: m.at, c: m.c, name: m.name, a: 1 });
  });
  return s;
}
function tweenChart(A, B, t) {
  const e = ease(t), m2 = (a, b) => a.map((x, i) => lerp(x, b[i], e));
  const mix = (x, y, same, enter, leave) => { const p = new Map(x.map((k) => [k.key, k])); return y.map((k, i) => (p.has(k.key) ? { ...k, ...same(p.get(k.key), k, i) } : { ...k, ...enter(k, i, y.length) })).concat(leave ? x.filter((k) => !y.some((q) => q.key === k.key)).map((k) => ({ ...k, ...leave(k) })) : []); };
  const late = (i, n) => ease(Math.max(0, Math.min(1, t * 1.7 - (i / Math.max(1, n)) * 0.7)));
  return {
    v: B.v, cords: B.cords, xlim: A ? m2(A.xlim, B.xlim) : B.xlim, ylim: A ? m2(A.ylim, B.ylim) : B.ylim,
    bars: mix(A ? A.bars : [], B.bars, (a, b) => ({ x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), w: lerp(a.w, b.w, e), h: lerp(a.h, b.h, e) }), (k, i, n) => (k.flat ? { w: k.w * late(i, n) } : { h: k.h * late(i, n) }), (k) => (k.flat ? { w: k.w * (1 - e), a: 1 - e } : { h: k.h * (1 - e), a: 1 - e })),
    dots: mix(A ? A.dots : [], B.dots, (a, b) => ({ x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), r: lerp(a.r, b.r, e) }), (k, i, n) => { const q = late(i, n); return { a: Math.min(1, q * 2), out: (1 - q) * 40 }; }, (k) => ({ a: 1 - e, out: 30 * e })),
    lines: mix(A ? A.lines : [], B.lines, (a, b) => (a.p.length === b.p.length ? { p: b.p.map((q, i) => m2(a.p[i], q)) } : { on: e }), () => ({ on: e }), (k) => ({ on: 1, a: 1 - e })),
    springs: mix(A ? A.springs : [], B.springs, (a, b) => ({ x: lerp(a.x, b.x, e), y0: lerp(a.y0, b.y0, e), y1: lerp(a.y1, b.y1, e) }), (k) => ({ y1: lerp(k.y0, k.y1, e), a: e }), (k) => ({ a: 1 - e })),
    rules: mix(A ? A.rules : [], B.rules, (a, b) => ({ at: lerp(a.at, b.at, e) }), () => ({ a: e }), (k) => ({ a: 1 - e })),
  };
}
const chartXZ = (s) => ({ X: (x) => -CW / 2 + ((x - s.xlim[0]) / (s.xlim[1] - s.xlim[0])) * CW, Z: (y) => CZ + ((y - s.ylim[0]) / (s.ylim[1] - s.ylim[0])) * CH });
function ball([x, y], r, color, k, extra = "") {
  const R = r * k;
  return `<g class="ball" style="--c:${color}"${extra}><circle class="b1" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${R.toFixed(1)}"/><circle class="b2" cx="${(x - R * 0.18).toFixed(1)}" cy="${(y - R * 0.2).toFixed(1)}" r="${(R * 0.72).toFixed(1)}"/><circle class="b3" cx="${(x - R * 0.34).toFixed(1)}" cy="${(y - R * 0.4).toFixed(1)}" r="${(R * 0.24).toFixed(1)}"/></g>`;
}
function springPath(x, z0, z1, P) {
  const n = Math.max(3, Math.min(11, Math.round(Math.abs(z1 - z0) / 4))), pts = [[x, z0]];
  for (let i = 0; i <= n * 6; i++) { const u = i / (n * 6), k = Math.min(1, u * 8, (1 - u) * 8); pts.push([x + 2.4 * k * Math.sin(u * n * 2 * Math.PI), z0 + (z1 - z0) * (0.08 + 0.84 * u) + 0]); }
  pts.push([x, z1]); return pathOf(pts.map(([a, z]) => iso([a, 5, z], P)));
}
function chartBack(v, P) {
  const o = [], x0 = -CW / 2, y = 0, brass = (s) => tint(BRASS, s), plate = (x, z, w, h, text, size, turned) => {
    const e = { x, y: 2, w, d: 1.6, r: 1.2 };
    return text ? brass(S(slabOf(e, z, h, P, 2, 0.3), { tone: "hi" })) + tint(BRASS, turned ? faceTextSvg(`${sideMatrix([x + w / 2 + size * 0.34, 3.6], z + h / 2, P, "left")} rotate(-90)`, text, { size: fitText(text, h - 8, size), tone: "hi", anchor: "middle" }) : frontText(x + w / 2, 3.6, z + h / 2 - size * 0.34, text, fitText(text, w - 10, size), P)) : `<g class="blank">${tint(STEEL, S(slabOf(e, z, h, P, 2, 0.3), { tone: "lo", crease: "none" }))}</g>`;
  };
  // legs, the paper wall in its steel frame
  for (const lx of [x0 - 8, CW / 2 + 2]) o.push(tint(STEEL, S(slabOf({ x: lx - 6, y: -16, w: 18, d: 30, r: 2 }, 0, 3, P, 3, 0.5), { tone: "mid" }) + S(slabOf({ x: lx, y: -8, w: 6, d: 7, r: 1 }, 3, CZ + CH + 4, P, 2, 0.4), { tone: "mid" })));
  o.push(tint(STEEL, S(slabOf({ x: x0 - 5, y: -6, w: CW + 10, d: 4, r: 1 }, CZ - 5, CH + 10, P, 2, 0.4), { tone: "mid", crease: "lo" })));
  o.push(`<g class="col sheet" style="--c:#f7f2e4">${S(slabOf({ x: x0, y: -2, w: CW, d: 1.6, r: 0.4 }, CZ, CH, P, 2, 0), { tone: "hi", crease: "none", lamp: 1 })}</g>`);
  // the sheet is held by a brass clip at each top corner and bolted into its frame
  o.push(tint(BRASS, [x0 + 12, CW / 2 - 24].map((x) => S(slabOf({ x, y: -2.4, w: 12, d: 3, r: 0.8 }, CZ + CH - 3.4, 7, P, 2, 0.3), { tone: "mid" })).join("") + Dt([[x0 - 2.6, CZ + 2], [x0 - 2.6, CZ + CH + 2], [CW / 2 + 2.6, CZ + 2], [CW / 2 + 2.6, CZ + CH + 2]].map(([x, z]) => iso([x, -2, z], P)), { size: 1.1, tone: "hi" })));
  o.push(plate(-Math.max(90, Math.min(CW - 10, wide(v.title || "", 10) + 26)) / 2, CZ + CH + 9, Math.max(90, Math.min(CW - 10, wide(v.title || "", 10) + 26)), 17, v.title, 10));
  o.push(plate(x0 - 58, CZ + 14, 14, CH - 28, v.ylabel, 8.4, true));
  return o.join("");
}
function chartGrid(s, P) {
  const { X, Z } = chartXZ(s), v = s.v, o = [], x0 = -CW / 2, line = [], hTicks = fitTicks(v.xt, X, 6.2);
  for (const [t] of v.yt) { const z = Z(t); if (z < CZ - 0.5 || z > CZ + CH + 0.5) continue; line.push(segment([x0, -0.4, z], [CW / 2, -0.4, z], P)); }
  o.push(tint(PAPER, `<g opacity=".55">${Ln(line.join(""), { tone: "lo" })}</g>`));
  if (v.tiles) { const by = {}, F = (x, y) => iso([X(Math.max(s.xlim[0], Math.min(s.xlim[1], x))), -0.3, Z(Math.max(s.ylim[0], Math.min(s.ylim[1], y)))], P); for (const [a, b, c, d, col] of v.tiles) (by[col] ||= []).push(pathOf([F(a, b), F(c, b), F(c, d), F(a, d)], true)); for (const [c, d] of Object.entries(by)) o.push(`<path class="tile" d="${d.join("")}" fill="${c}"/>`); }
  // the up-axis: a ruler standing at the left
  o.push(tint("#dfe4ec", S(slabOf({ x: x0 - 40, y: -4, w: 34, d: 5, r: 1 }, CZ - 3, CH + 6, P, 2, 0.3), { tone: "mid", crease: "none" })));
  for (const [t, lab] of v.yt) { const z = Z(t); if (z < CZ - 0.5 || z > CZ + CH + 0.5) continue; o.push(tint("#dfe4ec", Ln(segment([x0 - 10, 1, z], [x0 - 6, 1, z], P), { tone: "hi" }) + frontText(x0 - 12, 1, z - 2.2, lab, fitText(lab, 25, 6.4), P, "hi", "end"))); }
  // the floor the bars stand on, with the across-axis on its front edge
  o.push(tint("#dfe4ec", S(slabOf({ x: x0 - 6, y: -2, w: CW + 12, d: 18, r: 1.4 }, CZ - 14, 14, P, 3, 0.5), { tone: "mid", crease: "lo" })));
  for (const [t, lab] of hTicks) o.push(tint("#dfe4ec", Ln(segment([X(t), 16, CZ - 0.8], [X(t), 16, CZ - 3], P), { tone: "hi" }) + frontText(X(t), 16, CZ - 11, shownText(lab), Math.min(6.6, hTicks.size), P)));
  const xl = v.xlabel, w = Math.max(70, wide(xl || "", 8.4) + 20), e = { x: -w / 2, y: 22, w, d: 3, r: 1.2 };
  o.push(xl ? tint(BRASS, S(slabOf(e, 0, 12.5, P, 2, 0.4), { tone: "hi" }) + frontText(0, 25, 3.4, xl, 8.4, P)) : `<g class="blank">${tint(STEEL, S(slabOf(e, 0, 12.5, P, 2, 0.4), { tone: "lo", crease: "none" }))}</g>`);
  return o.join("");
}
// Tick labels that would run into each other are thinned out evenly; categories shrink first.
function fitTicks(ticks, X, max) {
  const inside = ticks.filter(([t]) => X(t) >= -CW / 2 - 1 && X(t) <= CW / 2 + 1); if (inside.length < 2) { inside.size = max; return inside; }
  const gap = Math.min(...inside.slice(1).map(([t], i) => Math.abs(X(t) - X(inside[i][0])))), long = Math.max(...inside.map(([, l]) => shownText(l).length)), size = Math.max(5, Math.min(max, (gap - 3) / (long * TXT)));
  const every = Math.max(1, Math.ceil((long * size * TXT + 3) / gap)), out = inside.filter((_, i) => i % every === 0); out.size = size; return out;
}
function drawChart(s, P) {
  const { X, Z } = chartXZ(s), o = [chartGrid(s, P)], k = P.scale, floor = CZ, roof = CZ + CH, clampZ = (z) => Math.max(floor, Math.min(roof, z)), label = (t) => { const l = s.v.xt.find(([x]) => Math.abs(x - t) < 1e-6); return l ? l[1] : null; };
  const bars = [...s.bars].sort((a, b) => a.x - b.x || a.y - b.y);
  // each bar's shadow on the paper, thrown to the right
  o.push(`<path class="cast" d="${bars.map((b) => { const xa = X(b.x), xb = X(b.x + b.w), za = clampZ(Z(b.y)), zb = clampZ(Z(b.y + b.h)), l = Math.max(-CW / 2, Math.min(xa, xb)), r = Math.min(CW / 2, Math.max(xa, xb) + 9), lo = Math.min(za, zb), hi = Math.max(za, zb) - 3; return hi - lo < 1 || r - l < 9.2 || (b.a ?? 1) < 0.5 ? "" : pathOf([[l, lo], [r, lo], [r, hi], [l, hi]].map(([x, z]) => iso([x, -0.35, z], P)), true); }).join("")}"/>`);
  bars.forEach((b) => {
    const xa = X(b.x), xb = X(b.x + b.w), za = Z(b.y), zb = Z(b.y + b.h), lo = clampZ(Math.min(za, zb)), hi = clampZ(Math.max(za, zb)), l = Math.max(-CW / 2, Math.min(xa, xb)), r = Math.min(CW / 2, Math.max(xa, xb)), cut = !b.flat && b.h > 0 && Math.min(za, zb) < floor - 1;
    if (hi - lo < 0.2 || r - l < 0.2) return;
    const tip = b.flat ? niceNum(b.w) : b.hist ? `${niceNum(b.x)} to ${niceNum(b.x + b.w)}: ${niceNum(b.h)}` : `${label(b.x + b.w / 2) ?? niceNum(b.x + b.w / 2)}: ${niceNum(b.h)}`;
    const teeth = cut ? `<path class="x-cut" d="${pathOf(Array.from({ length: 13 }, (_, i) => iso([lerp(l, r, i / 12), b.hist ? 11.2 : 12.2, lo + 3 + (i % 2) * 3], P)))}"/>` : "";
    o.push(`<g data-tip="${esc(tip)}" class="c-bar"${b.id ? ` data-id="${esc(b.id)}"` : ""}${(b.a ?? 1) < 0.99 ? ` opacity="${b.a.toFixed(2)}"` : ""}>${tint(b.c, boxXZ(l, lo, r - l, hi - lo, 0, b.hist ? 11 : 12, P, teeth))}</g>`);
  });
  for (const r of s.rules) { const h = r.way === "h", z = Z(r.at), x = X(r.at); if (h ? z < floor - 1 || z > roof + 1 : x < -CW / 2 - 1 || x > CW / 2 + 1) continue; const a = iso(h ? [-CW / 2, 13, z] : [x, 13, floor], P), b = iso(h ? [CW / 2, 13, z] : [x, 13, roof], P); o.push(`<g opacity="${(r.a ?? 1).toFixed(2)}" class="wire2" style="--c:${r.c}" data-tip="${esc((r.name ? r.name + ": " : "") + niceNum(r.at))}"><path class="under" d="${pathOf([a, b])}"/><path d="${pathOf([a, b])}"/>${ball(a, 2, r.c, k)}${ball(b, 2, r.c, k)}</g>`); }
  for (const l of s.lines) {
    let p = l.p; if (l.on < 1 && p.length > 1) { const n = l.on * (p.length - 1), i = Math.floor(n), f = n - i; p = p.slice(0, i + 1); if (i + 1 < l.p.length) p.push([lerp(l.p[i][0], l.p[i + 1][0], f), lerp(l.p[i][1], l.p[i + 1][1], f)]); }
    p = clipLine(p, s); if (p.length < 2) continue;
    const at = (y, dz) => pathOf(p.map(([x, v]) => iso([X(x), y, Z(v) + dz], P)));
    o.push(`<path class="w-shadow" d="${at(-0.3, -2)}" opacity="${l.a ?? 1}"/><g class="wire2 thick" style="--c:${l.c}" opacity="${l.a ?? 1}"><path class="under" d="${at(6, 0)}"/><path d="${at(6, 0)}"/><path class="shine" d="${at(6, 0.5)}"/></g>`);
  }
  if (s.cords?.length) for (const m of s.cords) { const by = {}; m.p.forEach(([a, b], i) => { (by[m.cs[i]] ||= []).push(pathOf([a, b].map(([x, y]) => iso([X(x), 4, Z(y)], P)))); }); for (const [c, d] of Object.entries(by)) o.push(`<g class="tie" style="--c:${c}"><path class="under" d="${d.join("")}"/><path d="${d.join("")}"/></g>`); }
  for (const q of s.springs) { const len = Math.abs(q.y1 - q.y0) / (s.ylim[1] - s.ylim[0]); o.push(`<g class="spring" style="--c:${heat(Math.min(1, len * 5))}" opacity="${(q.a ?? 1).toFixed(2)}"><path class="under" d="${springPath(X(q.x), clampZ(Z(q.y0)), clampZ(Z(q.y1)), P)}"/><path d="${springPath(X(q.x), clampZ(Z(q.y0)), clampZ(Z(q.y1)), P)}"/></g>`); }
  const dots = s.dots.filter((d) => { const x = X(d.x), z = Z(d.y); return x >= -CW / 2 - 2 && x <= CW / 2 + 2 && z >= floor - 2 && z <= roof + 2; }).sort((a, b) => (a.out || 0) - (b.out || 0));
  for (const d of dots) { const x = X(d.x), z = Z(d.y), a = iso([x, -0.3, z], P), b = iso([x, 6 + (d.out || 0), z], P), xl = label(d.x) ?? niceNum(d.x); o.push(`<g opacity="${((d.a ?? 1) * (d.dim ? 0.42 : 1)).toFixed(2)}" data-tip="${esc(d.tip || `${xl}, ${niceNum(d.y)}`)}"${d.id !== undefined ? ` data-id="${esc(d.id)}"` : ""}><path class="stem" d="${pathOf([a, b])}"/>${d.ring ? `<circle class="miss" cx="${b[0].toFixed(1)}" cy="${b[1].toFixed(1)}" r="${(d.r * k + 3.4).toFixed(1)}"/>` : ""}${ball(b, d.r, d.c, k)}${d.name ? `<text class="peg" x="${b[0].toFixed(1)}" y="${(b[1] + 4.4).toFixed(1)}">${esc(d.name)}</text>` : ""}</g>`); }
  const names = s.v.marks.filter((m) => m.name && s.v.legend.length).map((m) => [m.name, m.c || (m.b && m.b[0] && m.b[0][4])]).concat(s.v.key || []);
  let lx = CW / 2 - 6; for (const [n, c] of names.reverse()) { const t = shownText(n), w = wide(t, 6.6) + 17; lx -= w + 4; o.push(tint("#dfe4ec", S(slabOf({ x: lx, y: 0, w, d: 1.4, r: 1.2 }, roof - 14, 11, P, 2, 0), { tone: "hi", crease: "none" }) + frontText(lx + 12, 1.4, roof - 10.6, t, 6.6, P, "hi", "start")), ball(iso([lx + 6, 2, roof - 8.5], P), 2.4, c, k)); }
  for (const [x, y, t] of s.v.notes || []) o.push(flagAt(X(x), 6, clampZ(Z(y)), 20, shownText(t), P, "#ffd84a"));
  return o.join("");
}
// Keep a wire inside the wall when the axis cuts it off.
function clipLine(p, s) {
  const [a, b] = s.ylim, [l, r] = s.xlim, inX = ([x]) => x >= l - 1e-9 && x <= r + 1e-9, y = (v) => Math.max(a, Math.min(b, v));
  return p.filter(inX).map(([x, v]) => [x, y(v)]);
}

// Draws `live` on a bench that is already there, or puts the bench down first.
function onBench(svg, back, live) {
  const g = svg.lastElementChild;
  if (g && g.dataset.live !== undefined && svg.__bench === back) g.innerHTML = live; else { svg.innerHTML = `${back}<g class="col enamel" data-live>${live}</g>`; svg.__bench = back; }
}

// ---------- the stage that holds them ----------
// stage(svg, views) then show(view, {title, ans}). One camera for each kind of machine; changing kind cross-fades.
function dataStage(svg, views, { ans = false, onTip } = {}) {
  const T = { views, now: null, shown: null, anim: 0, ans: "", k: null };
  const L = rackPlan(views), screenW = ans ? 78 : 0;
  rowColor.groups = [...new Set(views.flatMap((v) => (v.k === "df" && v.group ? v.rows.map((r) => r.g) : [])))];
  // a pair of racks needs a wider bench, so the bench and the camera grow for it and come back after
  const spare = Math.max(0, (L.pairW - L.W) / 2), overOf = (st) => (st.v.k === "pair" ? spare : 0), plateOf = (over) => ({ x: -24 - over, y: -26, w: L.W + 48 + over * 2 + (screenW ? screenW + 10 : 0), d: 74, r: 7 });
  const rackCam = (over) => fitProjection([...boxCorners(plateOf(over), -13, 0), [-over, 0, L.H + 46], [L.W + over, 0, L.H + 46]], DS.w, DS.h, { pad: 14, azimuth: 72, elevation: 25 }), rackP = rackCam(0);
  const chartP = fitProjection(chartPoints(), DS.w, DS.h, { pad: 10, azimuth: 78, elevation: 24 }), beamP = fitProjection(beamPoints(), DS.w, DS.h, { pad: 14, azimuth: 72, elevation: 25 });
  const rackBack = (over, P) => benchPlate(plateOf(over), P) + tint(STEEL, S(slabOf({ x: -over, y: 22, w: L.W + over * 2, d: 20, r: 3 }, 0, 4, P, 3, 0.6), { tone: "mid" })) + tint(DARK, S(slabOf({ x: 4 - over, y: 25, w: L.W - 8 + over * 2, d: 14, r: 2 }, 4, 0.2, P, 3), { tone: "lo", crease: "none", flat: true }));
  const rackPart = (s, over = 0) => { const P = over ? rackCam(over) : rackP; return ["rack", drawRack(s, P, L) + screen(T.ans, P, over), 1, over ? rackBack(over, P) : null]; };
  const backs = {
    rack: () => rackBack(0, rackP),
    chart: () => benchPlate({ x: -226, y: -34, w: 416, d: 74, r: 7 }, chartP), beam: () => benchPlate({ x: -196, y: -30, w: 392, d: 60, r: 7 }, beamP),
  };
  const made = {}, back = (k) => (made[k] ||= backs[k]()), kindOf = (v) => (v.k === "df" || v.k === "pair" ? "rack" : v.k);
  svg.setAttribute("viewBox", `0 0 ${DS.w} ${DS.h}`);
  const screen = (text, P, over = 0) => {
    if (!screenW) return "";
    const x = L.W + 18 + over, w = screenW, t = String(text || ""), lines = t.length > 11 && t.includes(", ") ? t.split(", ").slice(0, 3) : [t];
    return tint("#7a56c9", S(slabOf({ x, y: -4, w, d: 26, r: 4 }, 0, 52, P, 4, 1.2), { tone: "hi", crease: "lo" })) + tint("#12201a", S(slabOf({ x: x + 6, y: 22, w: w - 12, d: 0.8, r: 1.6 }, 14, 30, P, 3, 0), { tone: "hi", crease: "none" })) + `<g class="led">${lines.map((l, i) => frontText(x + w / 2, 22.9, 29 - 4 + ((lines.length - 1) / 2 - i) * 9, l, fitText(l, w - 18, lines.length > 1 ? 8 : 13), P)).join("")}</g>` + tint("#7a56c9", frontText(x + w / 2, 22, 5, "answer", 6.6, P));
  };
  // the bench under a machine never moves, so once it's down only the parts on it are drawn again
  const paint = (parts) => {
    const over = T.over ? T.over() : "", one = parts.length === 1 && parts[0][2] >= 0.995 && !parts[0][3] ? parts[0] : null, kept = T.kept;
    if (one && kept && kept.k === one[0] && kept.live.isConnected && kept.live.ownerSVGElement === svg) { kept.live.innerHTML = one[1]; kept.over.innerHTML = over; return; }
    svg.innerHTML = parts.map(([k, live, a, own]) => `<g${a < 0.995 ? ` opacity="${a.toFixed(2)}"` : ""}><g class="col enamel">${own || back(k)}</g><g class="col enamel">${live}</g></g>`).join("") + `<g>${over}</g>`;
    T.kept = one ? { k: one[0], live: svg.firstElementChild.lastElementChild, over: svg.lastElementChild } : null;
  };
  const part = (st, a = 1) => { const r = st.kind === "rack" ? rackPart(st.s, overOf(st)) : [st.kind, live(st), 1]; r[2] = a; return r; };
  const live = (st) => (st.kind === "beam" ? drawBeam(st.v, beamP, { mean: st.mean, tilt: st.tilt || 0, median: st.median, held: st.held }) : (st.wall = chartBack(st.s.v, chartP)) + drawChart(st.s, chartP));
  const rest = (v, title) => { const kind = kindOf(v); return kind === "rack" ? { kind, v, s: restRack(rackState(v, L, title)) } : kind === "beam" ? { kind, v, mean: v.mean, median: v.median } : { kind, v, s: chartState(v) }; };
  T.show = (view, { title = "", answer = "", animate = true, dur = 900, freeze } = {}) => {
    cancelAnimationFrame(T.anim);
    if (!view) { T.now = null; svg.innerHTML = `<g class="col enamel">${back(views.some((v) => v && (v.k === "df" || v.k === "pair")) || !views.length ? "rack" : kindOf(views[0]))}</g><g class="col enamel">${!views.length || kindOf(views[0]) === "rack" ? drawRack({ rows: [], cells: [], heads: [], cords: [], racks: [{ key: "rack", x: (L.W - 200) / 2, w: 200, h: Math.min(L.H, 6 * PITCH), name: "" }] }, rackP, L) + screen("", rackP) : ""}</g>`; return; }
    const from = T.now, to = rest(view, title), t0 = performance.now(), D = still.matches || !animate ? 0 : dur; T.ans = answer; T.now = to;
    const frame = (now) => {
      if (!svg.isConnected) return;
      const t = D ? Math.min(1, Math.max(0, (now - t0) / D)) : 1;
      if (t >= 1) { paint([part(to)]); T.done?.(); return; }
      if (from && from.kind === to.kind) {
        if (to.kind === "rack") paint([rackPart(tweenRack(from.s, to.s, t), lerp(overOf(from), overOf(to), ease(t)))]);
        else if (to.kind === "chart") paint([["chart", chartBack(to.v, chartP) + drawChart(tweenChart(from.s, to.s, t), chartP), 1]]);
        else paint([part(to)]);
      } else if (!from) paint([to.kind === "rack" ? rackPart(tweenRack({ rows: [], cells: [], heads: [], racks: [], cords: [] }, to.s, t), overOf(to)) : [to.kind, to.kind === "chart" ? chartBack(to.v, chartP) + drawChart(tweenChart(null, to.s, t), chartP) : live(to), 1]]);
      else {
        const inA = ease(Math.min(1, t * 2.4)), wob = to.kind === "beam" ? Math.sin(t * 14) * 0.05 * (1 - t) ** 2 : 0;
const next = to.kind === "rack" ? part(to, inA) : [to.kind, to.kind === "chart" ? chartBack(to.v, chartP) + drawChart(tweenChart(null, to.s, Math.max(0, (t - 0.25) / 0.75)), chartP) : drawBeam(to.v, beamP, { mean: to.mean, median: to.median, tilt: wob }), inA];
        paint([part(from, 1 - inA), next]);
      }
      T.anim = requestAnimationFrame(frame);
    };
    frame(freeze ? t0 + freeze * D : t0);
  };
  T.redraw = () => paint([part(T.now)]);
  T.P = { rack: rackP, chart: chartP, beam: beamP };
  if (onTip) for (const ev of ["pointerover", "click"]) svg.addEventListener(ev, (e) => { const g = e.target.closest("[data-tip]"); onTip(g ? g.dataset.tip : null, g, ev); });
  return T;
}
