// The look every machine shares: one workshop, one lamp up on the left.
//   S       a solid with the lamp on it: brighter up on the left, darker down on the right
//   M       the same parts in a named material: wood, walnut, steel, brass, slate, rubber, red
//   bench   an oak bench on rubber feet, with a cutting mat let into it and brass screws
//   cast    the shadows things throw on the bench, all in one shape so they never darken twice
// The page and the build both use it: `look(kit)` takes the drawing kit it should draw with.
export function look(k) {
  const MAT = { wood: "#c58b50", walnut: "#8d5a35", steel: "#a3aebd", brass: "#edbe48", slate: "#465266", rubber: "#3d434f", red: "#d9564b", cream: "#f3ead2" };
  const S = (p, o = {}) => k.solidSvg(p, o.flat || o.crease === "none" && !o.lamp ? o : { ...o, inner: `<path class="gl" d="${p.fill}"/>${o.inner || ""}` });
  const M = (m, ...xs) => `<g class="col${m === "slate" ? " slate" : ""}" style="--c:${MAT[m] || m}">${xs.flat(Infinity).join("")}</g>`;
  const path = (c, d) => (d ? `<path class="${c}" d="${d}"/>` : "");
  function hull(pts) {
    const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), side = (list) => { const h = []; for (const p of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    return [...side(s), ...side(s.reverse())];
  }
  // things: [plan or [x, y, r], height, how high it hangs]. The shadow falls right and back, and never leaves the plate it is given.
  function cast(things, P, { on = null, z = 0 } = {}) {
    const d = things.map(([t, h, lift = 0]) => {
      const ring = Array.isArray(t) ? k.circleRing(t[0], t[1], t[2], 18) : k.ringOf(t, 2), far = Math.min(30, h * 0.5), a = lift * 0.5;
      const keep = ([x, y]) => (on ? [Math.max(on.x, Math.min(on.x + on.w, x)), Math.max(on.y, Math.min(on.y + on.d, y))] : [x, y]);
      return k.pathOf(hull(ring.flatMap(([x, y]) => [[x + a, y - a * 0.3], [x + a + far, y - (a + far) * 0.3]].map(keep))).map(([x, y]) => k.iso([x, y, z], P)), true);
    }).join("");
    return path("cast", d);
  }
  function bench(plan, P, { h = 8, strip = null, label = null } = {}) {
    const o = [`<path class="iso-halo" d="${k.haloOf(plan, -h - 5, h, P)}"/>`], RIM = 5.5, L = (d, t) => k.lineSvg(d, t);
    const feet = k.corners(plan, Math.min(20, plan.w / 6, plan.d / 4)).sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
    o.push(M("rubber", feet.map(([x, y]) => S(k.cylinder(x, y, 7, -h - 5, 1.6, P, 24), { tone: "hi" }) + S(k.cylinder(x, y, 5.2, -h - 3.6, 3.6, P, 24), { tone: "hi" }))));
    // oak: a chamfered slab, two lines of grain round its side, mitred corners
    const mat = k.insetPlan(plan, RIM), corner = (p, sx, sy) => { const e = p.r * 0.293; return [sx < 0 ? p.x + e : p.x + p.w - e, sy < 0 ? p.y + e : p.y + p.d - e]; };
    o.push(M("wood", S(k.slabOf(plan, -h, h, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(plan, -h * 0.7, P) + k.sideSeam(plan, -h * 0.36, P), { tone: "faint" }) }),
      L([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => k.lineOnTop(corner(plan, a, b), corner(mat, a, b), 0, P)).join(""), { tone: "lo" })));
    // the mat: a green-blue cutting mat, its grid printed inside a border
    const m = k.insetPlan(plan, RIM + 3.5), fine = [], bold = [], step = 10, line = (a, b) => k.lineOnTop(a, b, 0, P);
    for (let i = 1; i * step < m.w - 1; i++) (i % 5 ? fine : bold).push(line([m.x + i * step, m.y], [m.x + i * step, m.y + m.d]));
    for (let i = 1; i * step < m.d - 1; i++) (i % 5 ? fine : bold).push(line([m.x, m.y + i * step], [m.x + m.w, m.y + i * step]));
    const edge = k.planOutline(mat, 0, P);
    o.push(path("mat", edge), path("mat-g", fine.join("")), path("mat-g bold", bold.join("") + k.planOutline({ ...m, r: 0 }, 0, P)), path("gl", edge));
    o.push(M("brass", k.corners(plan, 10).map(([x, y], i) => S(k.cylinder(x, y, 2.5, 0, 0.7, P, 16), { tone: "mid" }) + L(k.lineOnTop(i % 2 ? [x - 1.6, y - 1] : [x - 1, y - 1.6], i % 2 ? [x + 1.6, y + 1] : [x + 1, y + 1.6], 0.7, P), { tone: "hi", free: true }))));
    if (strip) o.push(M("steel", S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" })), k.dotsSvg([k.iso([strip.x + 2, strip.y + strip.d / 2, 0.6], P), k.iso([strip.x + strip.w - 2, strip.y + strip.d / 2, 0.6], P)], { size: 0.45 }));
    if (label) {
      const lp = { x: plan.x + plan.w - 52, y: plan.y + 8, w: 34, d: 11, r: 1 };
      o.push(M("brass", S(k.slabOf(lp, 0, 0.8, P, 3), { tone: "mid", crease: "none" }), k.dotsSvg(k.corners(lp, 1.8).map(([x, y]) => k.iso([x, y, 0.8], P)), { size: 0.4 }), k.faceTextSvg(k.topMatrix([lp.x + 4, lp.y + 6.5], 0.8, P), label, { size: 3.6, tone: "hi" })));
    }
    return o.join("");
  }
  return { S, M, MAT, bench, cast };
}
// The two lights the drawings point at. They live once in the page.
export const LIGHTS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="lk-gl" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset=".42" stop-color="#fff" stop-opacity=".03"/><stop offset=".62" stop-color="#0a0a18" stop-opacity=".03"/><stop offset="1" stop-color="#0a0a18" stop-opacity=".24"/></linearGradient></defs></svg>`;
