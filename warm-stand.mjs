// The warm-up's instrument: a copper tea urn over a burner, with five glasses on an indexing tray.
//   tray     moves one glass along for every question
//   tap      pours when a question is answered: a full glass for a right answer, a weak one for a miss
//   burner   the streak: a bigger flame for every day in a row, up to seven
//   gauge    how much of what's been learnt is still fresh
// Drawn once at build time. The page only slides the tray, swaps the tea level and turns the needle.
import * as k from "./vendor/anatomy/kit/iso-kit.mjs";
import * as G from "./vendor/anatomy/kit/lathe.mjs";
import { look } from "./look.mjs";
import { tubePieces, tubeSvg } from "./vendor/anatomy/kit/tube.mjs";

const LOOK = look(k);

export function warmStand() {
  const W = 640, H = 430;
  const PLATE = { x: -128, y: -50, w: 256, d: 108, r: 8 }, PLATE_H = 10;
  const URN = [0, -14], LANE = 33, PITCH = 26, GLASS_Z = 9, GLASS_H = 25, SPOUT_Z = 50;
  const GAUGE = [82, -15, 74], GAUGE_R = 19;
  const P = k.fitProjection([...k.boxCorners(PLATE, -PLATE_H - 5, 0), [URN[0], URN[1], 118]], W, H, { pad: 22, azimuth: 68, elevation: 27 });
  const at = (p) => k.iso(p, P), n1 = (x) => +x.toFixed(2);
  const S = LOOK.S, L = (d, o) => k.lineSvg(d, o), D = (pts, o) => k.dotsSvg(pts, o);
  const C = (c, ...xs) => `<g class="col" style="--c:${c}">${xs.flat(Infinity).join("")}</g>`;
  const COPPER = "#df7a43", BRASS = "#f2c740", STEEL = "#a9b4c2", RUBBER = "#59606e", TIN = "#3fae7c", CREAM = "#f3ead2";
  const up = (x, y, z = 0) => G.frameAlong([x, y, z], [0, 0, 1]);
  const tube = (points, r, o = {}) => tubePieces(points, r, P, o).sort((a, b) => a.depth - b.depth).map((x) => tubeSvg(x)).join("");

  // ---------- bench ----------
  const bench = [LOOK.bench(PLATE, P, { h: PLATE_H }) + LOOK.cast([[[-82, -20, 18], 41], [[0, -14, 27], 56]], P, { on: PLATE })];

  // ---------- chai tin ----------
  const tin = [-82, -20];
  bench.push(C(TIN, S(G.solidOf([[0, 17], [1.2, 18], [34, 18], [35, 17]], up(...tin), P), { tone: "mid", inner: L(G.arcOf(up(...tin), 5, 18, P) + G.arcOf(up(...tin), 30, 18, P), { tone: "lo" }) })));
  bench.push(C(BRASS, S(G.solidOf([[35, 18.6], [40, 18.6], [41, 17.6]], up(...tin), P), { tone: "mid" }), L(k.ring(...tin, 13.5, 41, P), { tone: "lo" }), S(k.cylinder(...tin, 3.4, 41, 3.4, P, 24, 0.5), { tone: "hi" })));
  { // a paper label, wrapped round the tin, with its rule lines
    const a0 = G.angleToward(up(...tin), G.viewOf(P)), band = (z) => G.arcPoints(up(...tin), z, 18, a0 - 0.75, a0 + 0.75, 20).map((p) => at(p));
    bench.push(C(CREAM, `<path class="iso-face" style="fill:var(--c);stroke:var(--anatomy-mid);stroke-width:.8" d="${k.pathOf([...band(10), ...band(26).reverse()], true)}"/>`, L([14, 18, 22].map((z) => k.pathOf(G.arcPoints(up(...tin), z, 18, a0 - 0.5, a0 + 0.5, 16).map((p) => at(p)))).join(""), { tone: "lo", free: true })));
  }

  // ---------- burner ----------
  const legs = [0.6, 2.17, 3.74, 5.31].map((a) => [URN[0] + Math.cos(a) * 23, URN[1] + Math.sin(a) * 23]).sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));
  const leg = ([x, y]) => C(RUBBER, S(k.cylinder(x, y, 3.4, 0, 2.4, P, 20), { tone: "mid" }), S(k.cylinder(x, y, 1.8, 2.4, 31.6, P, 16), { tone: "mid", crease: "none" }));
  const burner = [legs.slice(0, 2).map(leg), C(STEEL, S(k.cylinder(...URN, 16, 0, 3, P, 44, 0.5), { tone: "mid" }), S(k.cylinder(...URN, 12, 3, 4, P, 40, 0.6), { tone: "mid" }), L(k.ring(...URN, 8, 7, P), { tone: "lo" }), D(Array.from({ length: 14 }, (_, i) => at([URN[0] + Math.cos(i / 14 * 6.2832) * 10, URN[1] + Math.sin(i / 14 * 6.2832) * 10, 7])), { size: 0.7 }))];
  // the flame: tongues over the ring's holes, each with its own cooler heart; the page scales them from their feet
  const tongue = (dx, dy, h, w) => { const [x, y] = at([URN[0] + dx, URN[1] + dy, 7]); return (kx, c) => `<path fill="${c}" d="M${n1(x - w * kx)} ${n1(y)}C${n1(x - w * 1.25 * kx)} ${n1(y - h * 0.42 * kx)} ${n1(x - w * 0.25 * kx)} ${n1(y - h * 0.62 * kx)} ${n1(x)} ${n1(y - h * kx)}C${n1(x + w * 0.35 * kx)} ${n1(y - h * 0.62 * kx)} ${n1(x + w * 1.25 * kx)} ${n1(y - h * 0.42 * kx)} ${n1(x + w * kx)} ${n1(y)}C${n1(x + w * 0.6 * kx)} ${n1(y + w * 0.5 * kx)} ${n1(x - w * 0.6 * kx)} ${n1(y + w * 0.5 * kx)} ${n1(x - w * kx)} ${n1(y)}Z"/>`; };
  const foot = at([URN[0], URN[1], 7]);
  const flame = [[0, -8, 50, 7], [-9, -2, 44, 6.5], [9, -2, 44, 6.5], [-4, 6, 56, 7.5], [5, 6, 50, 7]].map(([a, b, h, w], i) => { const t = tongue(a, b, h, w), [x, y] = at([URN[0] + a, URN[1] + b, 7]); return `<g class="w-tongue" style="transform-origin:${n1(x)}px ${n1(y)}px;animation-delay:${-i * 0.23}s">${t(1, "#f2542d")}${t(0.72, "#ffa62b")}${t(0.42, "#ffe27a")}</g>`; }).join("");

  // ---------- urn ----------
  const LIFT = 10, U = up(URN[0], URN[1], LIFT);
  const urn = [];
  const loop = (s) => G.fillet([[s * 26, URN[1], 76], [s * 39, URN[1], 76], [s * 39, URN[1], 56], [s * 28, URN[1], 56]], 7);
  const lug = (s, z, r) => C(BRASS, S(G.disc(r - 1.5, r + 1.6, 3.6, G.frameAlong([0, URN[1], z], [s, 0, 0]), P), { tone: "mid" }));
  urn.push(C(RUBBER, S(G.ringBand(24, 26, 15, 25, U, P), { tone: "mid" })));
  urn.push(C(STEEL, tube(loop(-1), 2.1)), lug(-1, 76, 26), lug(-1, 56, 28));
  // an egg and a dome, from their own formulas, so the shading runs smoothly
  const round = (R, mid, half) => ({ radius: (x) => R * Math.sqrt(Math.max(0, 1 - ((x - mid) / half) ** 2)), slope: (x) => (-R * (x - mid)) / (half * half) / Math.sqrt(Math.max(1e-4, 1 - ((x - mid) / half) ** 2)) });
  const turned = (shape, s0, s1, n = 24) => G.lathe([[s0, 0], ...Array.from({ length: n + 1 }, (_, i) => { const x = s0 + (s1 - s0) * i / n; return [x, shape.radius(x), i && i < n ? 1 : 0]; }), [s1, 0]], U, P, { smooth: shape });
  const egg = round(29.2, 53, 38.5), dome = round(17.4, 87, 10.9);
  urn.push(C(COPPER, S(turned(egg, 26, 84), { tone: "mid", inner: L([33, 77].map((x) => G.arcOf(U, x, egg.radius(x), P, { slope: egg.slope(x) })).join(""), { tone: "lo" }) }),
    D(G.dotsOf(U, 29.5, egg.radius(29.5), 26, P, { slope: egg.slope(29.5), fade: [0.04, 0.4] }), { size: 0.5 })));
  urn.push(C(BRASS, S(G.solidOf([[84, 19], [87, 19], [88, 18]], U, P), { tone: "hi" })));
  urn.push(C(COPPER, S(turned(dome, 88, 97.5), { tone: "mid" })));
  urn.push(C(BRASS, S(G.disc(97.5, 100, 2.2, U, P), { tone: "mid" }), S(G.sphereOf([URN[0], URN[1], 113.4], 4, P), { tone: "hi" })));
  urn.push(lug(1, 76, 26), lug(1, 56, 28), C(STEEL, tube(loop(1), 2.1)));

  // ---------- gauge ----------
  const gf = G.frameOf([GAUGE[0], GAUGE[1], GAUGE[2]], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  const onFace = (a, r, s = 5.2) => [GAUGE[0] + Math.cos(a) * r, GAUGE[1] + s, GAUGE[2] + Math.sin(a) * r];
  const SWEEP = [3.93, -0.79], ang = (t) => SWEEP[0] + (SWEEP[1] - SWEEP[0]) * t;
  const gauge = [C(STEEL, S(k.cylinder(GAUGE[0], GAUGE[1], 8, 0, 3, P, 32, 0.5), { tone: "mid" }), S(k.cylinder(GAUGE[0], GAUGE[1], 2.6, 3, GAUGE[2] - GAUGE_R - 3, P, 20), { tone: "mid", crease: "none" }), S(k.cylinder(GAUGE[0], GAUGE[1], 4.4, GAUGE[2] - GAUGE_R - 6, 6, P, 24), { tone: "mid" }))];
  gauge.push(C(BRASS, S(G.disc(-3, 4, GAUGE_R, gf, P), { tone: "hi" }), S(G.ringBand(4, 5.2, GAUGE_R - 2.4, GAUGE_R, gf, P), { tone: "hi" })));
  gauge.push(C(CREAM, `<path class="iso-face" style="fill:var(--c);stroke:var(--anatomy-mid);stroke-width:.8" d="${G.circleOf(gf, 5.2, GAUGE_R - 2.4, P)}"/>`));
  const COLD = ["#5b8def", "#38b2c4", "#5cc27a", "#f0c23c", "#f08c3a", "#ea5a4b"];
  gauge.push(COLD.map((c, i) => { const a = Array.from({ length: 9 }, (_, j) => ang((i + j / 8) / 6)); return `<path fill="${c}" d="${k.pathOf([...a.map((x) => at(onFace(x, 14.6))), ...a.reverse().map((x) => at(onFace(x, 11.4)))], true)}"/>`; }).join(""));
  gauge.push(C(CREAM, L(Array.from({ length: 13 }, (_, i) => k.segment(onFace(ang(i / 12), 11.4), onFace(ang(i / 12), i % 3 ? 10 : 8.8), P)).join(""), { tone: "hi", free: true })));
  const needle = Array.from({ length: 25 }, (_, i) => { const a = ang(i / 24), s = 5.6; return k.pathOf([onFace(a, 13, s), onFace(a + 1.7, 1.5, s), onFace(a + Math.PI, 4, s), onFace(a - 1.7, 1.5, s)].map(at), true); });
  const hub = C(RUBBER, S(G.disc(5.4, 7, 2.2, gf, P), { tone: "hi" }));
  // the thin pipe that carries the urn's heat to the gauge
  const PZ = 84, px = egg.radius(PZ - LIFT), probe = C(BRASS, S(G.disc(px - 1.5, px + 3, 2.6, G.frameAlong([0, URN[1], PZ], [1, 0, 0]), P), { tone: "mid" })) + C(STEEL, tube(G.resample([[px + 3, URN[1], PZ], [GAUGE[0] - Math.sqrt(GAUGE_R ** 2 - (PZ - GAUGE[2]) ** 2) + 0.6, URN[1], PZ]], 3), 1.3));

  // ---------- rail, tray and glasses ----------
  const rail = [];
  for (const y of [LANE - 9, LANE + 7]) rail.push(C(STEEL, S(k.slabOf({ x: -120, y, w: 240, d: 2.6, r: 0.8 }, 0, 3, P, 3, 0.3), { tone: "mid" })));
  for (const x of [-124.5, 120.5]) rail.push(C(RUBBER, S(k.slabOf({ x, y: LANE - 11, w: 4, d: 23, r: 1 }, 0, 6, P, 3, 0.4), { tone: "mid" }), D([at([x + 2, LANE - 7, 6]), at([x + 2, LANE + 8, 6])], { size: 0.45 })));
  const TRAY = { x: -PITCH * 2.5 - 1, y: LANE - 14, w: PITCH * 5 + 2, d: 28, r: 4 };
  const xs = [-2, -1, 0, 1, 2].map((i) => i * PITCH);
  const tray = [C("#b5793f", S(k.slabOf(TRAY, 3, 5, P, 5, 0.6), { tone: "mid", inner: L(k.sideSeam(TRAY, 5, P, 5), { tone: "faint" }) }), L(k.planOutline(k.insetPlan(TRAY, 1.8), 8, P, 5), { tone: "faint" }),
    L(xs.map((x) => k.ring(x, LANE, 11, 8, P)).join(""), { tone: "lo" }))];
  const rAt = (z) => 8.2 + (z - GLASS_Z) / GLASS_H * 2.2;
  const F = up(0, LANE);
  const ellipse = (z, r) => G.circleOf(F, z, r, P);
  const wall = G.outlineOf([[GLASS_Z, 0], [GLASS_Z, rAt(GLASS_Z)], [GLASS_Z + GLASS_H, rAt(GLASS_Z + GLASS_H)], [GLASS_Z + GLASS_H, 0]], F, P);
  const glassBack = C("#7d5230", S(k.cylinder(0, LANE, 9.4, 8, 1, P, 32), { tone: "lo" })) + `<path class="w-glass" d="${wall.fill}"/>`;
  const glassFront = `<path class="w-glass-line" d="${wall.fill}"/><path class="w-glass-line" d="${ellipse(GLASS_Z + GLASS_H, rAt(GLASS_Z + GLASS_H))}"/><path class="w-shine" d="${k.pathOf([13, 29].map((z) => { const a = G.angleToward(F, G.viewOf(P)) + 0.8; return at([Math.cos(a) * rAt(z), LANE + Math.sin(a) * rAt(z), z]); }))}"/>`;
  const LEVELS = 12, top = (i) => GLASS_Z + 1.4 + (GLASS_H - 5.4) * (i / LEVELS);
  const tea = (c, i) => C(c, S(G.solidOf([[GLASS_Z + 0.8, rAt(GLASS_Z + 0.8) - 0.9], [top(i), rAt(top(i)) - 0.9]], F, P), { tone: "lo" }), L(ellipse(top(i), rAt(top(i)) - 2.6), { tone: "faint" }));
  const levels = Array.from({ length: LEVELS }, (_, i) => tea("#c87f45", i + 1)), weak = Array.from({ length: 5 }, (_, i) => tea("#d9b48a", i + 1));
  const streams = Array.from({ length: LEVELS + 1 }, (_, i) => { const [x, y] = at([0, LANE, SPOUT_Z]), [, y1] = at([0, LANE, i ? top(i) : GLASS_Z + 1.4]); return [n1(x), n1(y), n1(y1)]; });
  const [sx, sy] = at([0, LANE, GLASS_Z + GLASS_H]);
  const steam = [-4, 3].map((dx, i) => `<path class="w-steam" style="animation-delay:${-i * 1.1}s" d="M${n1(sx + dx)} ${n1(sy - 2)}c-5 -7 5 -11 0 -18s4 -10 1 -16"/>`).join("");

  // ---------- tap ----------
  const tapF = G.frameAlong([0, 0, 57], [0, 1, 0]);
  const tap = [C(BRASS, S(G.disc(13.5, 16.5, 5.4, tapF, P), { tone: "mid" }), S(G.disc(16.5, LANE, 2.4, tapF, P), { tone: "mid" }), S(k.cylinder(0, LANE, 2.5, SPOUT_Z, 4, P, 22), { tone: "mid" }), S(k.cylinder(0, LANE, 3.6, 53.4, 7.6, P, 26, 0.5), { tone: "hi" }), S(k.cylinder(0, LANE, 1.6, 61, 4, P, 18), { tone: "mid", crease: "none" }))];
  const lever = (a) => { const v = [Math.cos(a), Math.sin(a), 0], h = G.frameAlong([0, LANE, 66.4], v); const bits = [[k.depthOf([v[0] * 12, LANE + v[1] * 12, 0], P), C(RUBBER, S(G.solidOf([[4, 1.5], [6, 2.4], [15, 2.6], [16.5, 1.4]], h, P), { tone: "hi" }))], [k.depthOf([0, LANE, 0], P), C(BRASS, S(k.cylinder(0, LANE, 2.6, 65, 3.4, P, 22, 0.4), { tone: "hi" }))]]; return bits.sort((p, q) => p[0] - q[0]).map((x) => x[1]).join(""); };

  const step = k.axisVector(P, [1, 0, 0]);
  return { width: W, height: H, pitch: PITCH, step, foot: foot.map(n1), xs,
    back: bench.join("") + burner.flat(Infinity).join(""), flame, body: legs.slice(2).map(leg).join("") + urn.join("") + probe + gauge.join(""), needle, hub, rail: rail.join(""), tray: tray.join(""),
    glassBack, glassFront, levels, weak, streams, steam, tap: tap.join(""), shut: lever(0.15), open: lever(1.35) };
}
