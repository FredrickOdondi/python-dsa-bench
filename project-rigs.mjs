// The project machines. Still parts are drawn once here; the page draws what moves (project-live.js) with the same camera.
//   till    a cash register, a receipt printer, a price board and a tray for what's been ordered
//   guess   twenty numbered blocks in a trough, a pointer on an overhead rail, a console with two clue lamps
//   pet     a kennel, a bowl, a food gauge and robot pets; one per Pet object in the program
//   bank    a bank with a vault, and a tray of coins per Account object
//   rover   a tray of red ground with rocks and crystals, a ground station and the rover
//   quiz    six card stands with lamps under a lit sign, a buzzer and a score box
import * as k from "./vendor/anatomy/kit/iso-kit.mjs";
import * as G from "./vendor/anatomy/kit/lathe.mjs";
import { look } from "./look.mjs";
import { tubePieces, tubeSvg } from "./vendor/anatomy/kit/tube.mjs";

const LOOK = look(k);
const RED = "#c2473d", BRASS = "#f2c740", STEEL = "#a9b4c2", RUBBER = "#59606e", CREAM = "#f3ead2", WOOD = "#b5793f", TEAL = "#2db5a6", BLUE = "#4d9cf0", GREEN = "#58c27a", PURPLE = "#8f74d6", SLATE = "#46505f";

function kitOf(points, pad, H) {
  const W = 640, P = k.fitProjection(points, W, H, { pad, azimuth: 68, elevation: 27 }), at = (p) => k.iso(p, P);
  const S = LOOK.S, L = (d, o) => k.lineSvg(d, o), D = (pts, o) => k.dotsSvg(pts, o);
  const C = (c, ...xs) => `<g class="col" style="--c:${c}">${xs.flat(Infinity).join("")}</g>`;
  const box = (plan, z, h, { steps = 4, bevel = 0.6, tone = "mid", seams = [] } = {}) => S(k.slabOf(plan, z, h, P, steps, bevel), { tone, inner: seams.length ? L(seams.map((s) => k.sideSeam(plan, s, P, steps)).join(""), { tone: "faint" }) : "" });
  const post = (x, y, r, z, h, o = {}) => S(k.cylinder(x, y, r, z, h, P, o.steps || 24, o.bevel || 0), { tone: o.tone || "mid", crease: o.crease });
  const screws = (plan, inset, z, size = 0.45) => D(k.corners(plan, inset).map(([x, y]) => at([x, y, z])), { size });
  const tube = (pts, r, o) => tubePieces(pts, r, P, o).sort((a, b) => a.depth - b.depth).map((x) => tubeSvg(x)).join("");
  const text = (x, y, z, t, size, tone = "hi", anchor = "middle") => k.faceTextSvg(k.sideMatrix([x, y], z, P, "left"), t, { size, tone, anchor });
  const byDepth = (list, f) => [...list].sort((a, b) => k.depthOf([...f(a), 0], P) - k.depthOf([...f(b), 0], P));
  const bench = (PLATE, h = 10, things = []) => LOOK.bench(PLATE, P, { h }) + LOOK.cast(things, P, { on: PLATE });
  return { W, H, P, at, S, L, D, C, box, post, screws, tube, text, byDepth, bench, up: (x, y, z = 0) => G.frameAlong([x, y, z], [0, 0, 1]), out: (x, y, z) => G.frameOf([x, y, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]) };
}
const poly = (pts, style) => `<path d="${k.pathOf(pts, true)}" style="${style}"/>`;

function till() {
  const PLATE = { x: -142, y: -54, w: 298, d: 124, r: 9 };
  const T = kitOf([...k.boxCorners(PLATE, -15, 0), [-10, -28, 112], [-108, -20, 70], [104, -20, 92]], 14, 384);
  const { P, S, L, D, C, box, post, screws, tube, text, at, up, out } = T, o = [T.bench(PLATE, 10, [[{ x: -134, y: -32, w: 50, d: 12, r: 1.6 }, 40], [{ x: 62, y: -38, w: 86, d: 36, r: 3 }, 28], [{ x: -72, y: -44, w: 118, d: 66, r: 4 }, 56], [{ x: 54, y: 16, w: 94, d: 44, r: 4 }, 5]])];
  // price board
  const B = { x: -134, y: -24, w: 50, d: 4, r: 1.6 };
  for (const x of [-126, -92]) o.push(C(WOOD, box({ x: x - 3, y: -32, w: 6, d: 20, r: 1.6 }, 0, 4), box({ x: x - 1.6, y: -23.4, w: 3.2, d: 3, r: 0.6 }, 4, 10)));
  o.push(C(WOOD, box(B, 12, 56, { bevel: 0.8 })), C(SLATE, box({ x: B.x + 3.5, y: B.y + 4, w: 43, d: 0.9, r: 1 }, 15.5, 49, { steps: 2, bevel: 0 })));
  const by = B.y + 4.9;
  o.push(`<g class="p-chalk">${text(B.x + 25, by, 55, "MENU", 7)}${[["chai", 3], ["samosa", 2], ["mandazi", 1]].map(([n, c], i) => text(B.x + 7, by, 43 - i * 10, n, 5.8, "hi", "start") + text(B.x + 43, by, 43 - i * 10, String(c), 6.6, "hi", "end")).join("")}</g>`);
  o.push(C(BRASS, D([[4, 65.6], [46, 65.6], [4, 14], [46, 14]].map(([a, z]) => at([B.x + a, B.y + 4, z])), { size: 0.6 })));

  // printer with its paper roll
  const PR = { x: 62, y: -38, w: 86, d: 36, r: 3 };
  o.push(C(TEAL, box(PR, 0, 28, { bevel: 1, seams: [5, 22] }), L(k.planOutline({ x: PR.x + 5, y: -20, w: 76, d: 3, r: 1 }, 28, P, 3), { tone: "lo" }), screws(PR, 3.4, 28)));
  const roll = G.frameOf([PR.x + 10, -30, 38], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  o.push(C(STEEL, box({ x: PR.x + 5, y: -34, w: 3, d: 8, r: 0.8 }, 28, 14, { steps: 2, bevel: 0.3 })), C(CREAM, S(G.disc(0, 64, 8.6, roll, P), { tone: "hi" }), L(G.circleOf(roll, 64, 5.4, P) + G.circleOf(roll, 64, 2.6, P), { tone: "lo" })), C(STEEL, box({ x: PR.x + 77, y: -34, w: 3, d: 8, r: 0.8 }, 28, 14, { steps: 2, bevel: 0.3 })));
  const printerFront = [C(TEAL, box({ x: PR.x, y: -16.8, w: PR.w, d: 14.8, r: 3 }, 0, 28, { bevel: 1, seams: [5, 22] }), text(PR.x + 10, -2, 11, "receipts", 6.4, "hi", "start"), D([at([PR.x + 4, -6, 28]), at([PR.x + PR.w - 4, -6, 28])], { size: 0.45 })),
    C(BRASS, S(G.disc(0, 2.4, 3.2, out(PR.x + PR.w - 12, -2, 13.5), P), { tone: "hi" })), C(STEEL, post(PR.x + PR.w - 10, -9, 3.4, 28, 3, { tone: "mid", bevel: 0.4 }))].join("");
  // the lead from the printer to the register, along the back
  o.push(C(RUBBER, tube(G.fillet([[74, -40, 6], [74, -47, 6], [20, -47, 6], [20, -41, 6]], 4), 1.5)));

  // register: drawer housing, sloped key deck, display head
  const HB = { x: -72, y: -44, w: 118, d: 66, r: 4 };
  o.push(C(RUBBER, k.corners(HB, 9).map(([x, y]) => post(x, y, 4, 0, 2.4)).join("")));
  o.push(C(RED, box(HB, 2, 22, { steps: 6, bevel: 1.2, seams: [4.6, 21] })), C(BRASS, L(k.sideSeam(HB, 22.6, P, 6), { tone: "hi" })));
  const F = G.frameOf([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  o.push(C(RED, S(G.prismOf(F, [[-40, 24], [16, 24], [16, 31], [-8, 58], [-40, 58]], -68, 42, P), { tone: "mid" })));
  o.push(C(BRASS, L(k.segment([-66, 16.1, 27.4], [40, 16.1, 27.4], P), { tone: "lo", free: true })));
  // side panel of the body, and the crank
  o.push(C(RED, L(k.pathOf([[42, -34, 28], [42, 10, 28], [42, 10, 32], [42, -10, 53], [42, -34, 53], [42, -34, 28]].map(at)), { tone: "faint" })));
  const crank = G.frameOf([42, -18, 40], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  o.push(C(BRASS, S(G.disc(0, 3, 6.4, crank, P), { tone: "mid" }), S(G.disc(3, 6, 3.6, crank, P), { tone: "hi" })), C(STEEL, tube([[47, -18, 40], [47, -10, 30], [47, -4, 22]], 1.7)), C(RUBBER, S(G.disc(5, 14, 2.9, G.frameOf([42, -4, 22], [1, 0, 0], [0, 1, 0], [0, 0, 1]), P), { tone: "hi" })));
  // keys on the slope, back row first
  const n = [0, 27 / 36.12, 24 / 36.12], KEYS = [["7", "8", "9"], ["4", "5", "6"], ["1", "2", "3"]];
  for (const [row, t] of [[0, 0.8], [1, 0.5], [2, 0.2]]) for (let c = 0; c < 7; c++) {
    const x = -58 + c * 14.6 + (c > 2 ? 3 : 0), y = 16 - 24 * t, z = 31 + 27 * t, K = G.frameAlong([x, y, z], n), color = c < 3 ? CREAM : c < 5 ? [GREEN, BLUE, PURPLE][row] : c === 5 ? BRASS : row === 2 ? GREEN : RUBBER;
    o.push(C(STEEL, S(G.disc(0, 3.4, 1.8, K, P), { tone: "mid" })), C(color, S(G.disc(3.4, 6, 4.9, K, P), { tone: "hi" }), L(G.circleOf(K, 6, 3.7, P), { tone: "faint" }), c < 3 ? D([at(G.pointOf(K, 6, 0, 0))], { size: 0.8 }) : ""));
  }
  const HD = { x: -52, y: -40, w: 82, d: 22, r: 3 };
  o.push(C(RED, box(HD, 58, 36, { bevel: 1, seams: [61, 90] })), C(BRASS, box({ x: -55, y: -42, w: 88, d: 26, r: 4 }, 94, 3.4, { bevel: 0.6 }), D(Array.from({ length: 9 }, (_, i) => at([-49 + i * 9.5, -16, 95.7])), { size: 0.55 })));
  o.push(C(BRASS, box({ x: -46, y: -18, w: 70, d: 1.6, r: 1 }, 63.5, 25, { steps: 2, bevel: 0 })), C("#1d2620", box({ x: -43, y: -16.4, w: 64, d: 0.8, r: 0.8 }, 66, 20, { steps: 2, bevel: 0 })));
  const R = 9.5, dome = { radius: (s) => R * Math.sqrt(Math.max(0, 1 - (s / R) ** 2)), slope: (s) => -s / Math.sqrt(Math.max(1e-3, R * R - s * s)) }, bell = up(-11, -29, 99.4);
  o.push(C(STEEL, post(-11, -29, 11, 97.4, 2, { steps: 36, bevel: 0.4 })), C(BRASS, S(G.lathe([[0, 0], ...Array.from({ length: 17 }, (_, i) => { const s = R * 0.985 * i / 16; return [s, dome.radius(s), i && i < 16 ? 1 : 0]; }), [R * 0.985, 0]], bell, P, { smooth: dome }), { tone: "hi" }), post(-11, -29, 1.8, 108.6, 2.6, { steps: 16 })));

  // the counter tray
  const TR = { x: 54, y: 16, w: 94, d: 44, r: 4 };
  const front = [C(WOOD, box(TR, 0, 4, { bevel: 0.6, seams: [2] }), L(k.planOutline(k.insetPlan(TR, 2.4), 4, P, 4), { tone: "faint" }), L(Array.from({ length: 8 }, (_, i) => k.ring(66 + (i % 4) * 23.4, i < 4 ? 28 : 48, 8.6, 4, P, 28)).join(""), { tone: "lo" }))].join("");

  // goods, each drawn standing on the origin
  const z0 = 4, U = up(0, 0), H1 = 17, wide = (z) => 5.4 + (z / H1) * 1.7;
  const glass = G.outlineOf([[z0, 0], [z0, wide(0)], [z0 + H1, wide(H1)], [z0 + H1, 0]], U, P);
  const chai = C("#c87f45", S(G.solidOf([[z0 + 1, wide(1) - 0.7], [z0 + 13, wide(13) - 0.7]], U, P), { tone: "lo" }), L(G.circleOf(U, z0 + 13, wide(13) - 2.2, P), { tone: "faint" })) + `<path class="w-glass" d="${glass.fill}"/><path class="w-glass-line" d="${glass.fill}"/><path class="w-glass-line" d="${G.circleOf(U, z0 + H1, wide(H1), P)}"/>`;
  const tri = [1.0, 3.094, 5.189].map((a) => [Math.cos(a) * 9.4, Math.sin(a) * 9.4, z0]), tip = [0, 0, z0 + 14], view = G.viewOf(P);
  const samosa = C("#dca04a", tri.map((a, i) => { const b = tri[(i + 1) % 3], n3 = G.unit3(G.cross3(G.sub3(b, a), G.sub3(tip, a))), f = G.dot3(n3, view); return f > 0 ? [f, poly([a, b, tip].map(at), `fill:var(--s${Math.min(3, Math.round(f * 3.4))});stroke:var(--anatomy-hi);stroke-width:.9;stroke-linejoin:round`) + L(k.pathOf([0.25, 0.75].map((t) => at(G.add3(G.lerp3(a, b, t), G.mul3(G.sub3(tip, G.lerp3(a, b, t)), 0.16))))), { tone: "faint", free: true })] : null; }).filter(Boolean).sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(""));
  const E = { radius: (s) => 8.6 * Math.sqrt(Math.max(0, 1 - ((s - z0 - 4.6) / 4.8) ** 2)), slope: (s) => (-8.6 * (s - z0 - 4.6)) / 23.04 / Math.sqrt(Math.max(1e-3, 1 - ((s - z0 - 4.6) / 4.8) ** 2)) };
  const mandazi = C("#c98434", S(G.lathe([[z0, 0], ...Array.from({ length: 21 }, (_, i) => { const s = z0 + 9.3 * i / 20; return [s, E.radius(s), i && i < 20 ? 1 : 0]; }), [z0 + 9.3, 0]], U, P, { smooth: E }), { tone: "mid" }), D([[2, 3], [-3, 1], [0, -3], [4, -1], [-2, 5]].map(([x, y]) => at([x, y, z0 + 8.4])), { size: 0.5 }));

  return { width: T.W, height: T.H, P, back: o.join(""), printerFront, front, goods: { chai, samosa, mandazi } };
}

function guess() {
  const PLATE = { x: -156, y: -46, w: 312, d: 104, r: 9 };
  const T = kitOf([...k.boxCorners(PLATE, -15, 0), [-140, -22, 90], [140, -22, 100]], 14, 330);
  const { P, S, L, D, C, box, post, screws, tube, text, at, up, out } = T, o = [T.bench(PLATE, 10, [[{ x: -153, y: -31, w: 14, d: 18, r: 2 }, 6], [[-146, -22, 3.6], 60], [[146, -22, 3.6], 60], [{ x: -145, y: -13, w: 290, d: 28, r: 3 }, 26], [{ x: -76, y: 30, w: 152, d: 20, r: 4 }, 15]])];
  // posts and the overhead rail
  for (const x of [-146, 146]) o.push(C(STEEL, box({ x: x - 7, y: -31, w: 14, d: 18, r: 2 }, 0, 4), screws({ x: x - 7, y: -31, w: 14, d: 18, r: 2 }, 2.6, 4), post(x, -22, 3.6, 4, 68, { crease: "none" }), post(x, -22, 5, 14, 3)));
  const rail = G.frameOf([-146, -22, 66], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  o.push(C(STEEL, S(G.disc(4, 288, 2.6, rail, P), { tone: "hi" })));
  o.push(C(SLATE, box({ x: -140, y: -30, w: 280, d: 5, r: 1.2 }, 74, 6, { steps: 2, bevel: 0.3 }), L(k.sideTicks(-133, 133, 14, 5, -25, 79.6, [2, 3.6], P).minor, { tone: "lo", free: true })));
  for (const x of [-146, 146]) o.push(C(BRASS, box({ x: x - 6, y: -31, w: 12, d: 16, r: 2 }, 60, 22, { bevel: 0.7 }), S(G.disc(0, 2, 3.4, out(x, -15, 66), P), { tone: "hi" }), D([at([x, -13, 66])], { size: 0.7 })));
  // the bell on the right post
  const R = 11, dome = { radius: (s) => R * Math.sqrt(Math.max(0, 1 - (s / R) ** 2)), slope: (s) => -s / Math.sqrt(Math.max(1e-3, R * R - s * s)) };
  o.push(C(STEEL, post(146, -23, 3, 82, 4)), C(BRASS, S(G.lathe([[0, 0], ...Array.from({ length: 17 }, (_, i) => { const s = R * 0.985 * i / 16; return [s, dome.radius(s), i && i < 16 ? 1 : 0]; }), [R * 0.985, 0]], up(146, -23, 86), P, { smooth: dome }), { tone: "hi" }), post(146, -23, 1.7, 96.6, 2.6, { steps: 16 })));
  // the trough the blocks stand in, and its feet
  const TR = { x: -145, y: -13, w: 290, d: 28, r: 3 };
  o.push(C(SLATE, box(TR, 0, 6, { bevel: 0.7, seams: [2.4] }), L(k.planOutline(k.insetPlan(TR, 2), 6, P, 3), { tone: "faint" })));
  // console in front
  const CO = { x: -76, y: 30, w: 152, d: 20, r: 4 }, f = [];
  f.push(C(PURPLE, box(CO, 0, 15, { steps: 6, bevel: 1, seams: [3] }), screws(CO, 3.6, 15), text(-40, 50, 5, "low", 6.6), text(40, 50, 5, "high", 6.6)));
  f.push(C("#1d2620", box({ x: -21, y: 50, w: 42, d: 0.8, r: 0.8 }, 2.6, 10.6, { steps: 2, bevel: 0 })));
  const lens = (x) => C(STEEL, post(x, 40, 6.6, 15, 1.6, { steps: 32, bevel: 0.3 }));
  f.push(lens(-58), lens(58));
  f.push(C(BRASS, post(-28, 40, 3, 15, 2.6, { steps: 20 }), post(28, 40, 3, 15, 2.6, { steps: 20 })));
  o.push(C(RUBBER, tube(G.fillet([[-76, 38, 4], [-100, 38, 4], [-100, 22, 4], [-100, 15, 4]], 5), 1.5), tube(G.fillet([[76, 38, 4], [100, 38, 4], [100, 22, 4], [100, 15, 4]], 5), 1.5)));
  const Rl = 5.4, dl = { radius: (s) => Rl * Math.sqrt(Math.max(0, 1 - (s / Rl) ** 2)), slope: (s) => -s / Math.sqrt(Math.max(1e-3, Rl * Rl - s * s)) };
  const lamp = S(G.lathe([[0, 0], ...Array.from({ length: 13 }, (_, i) => { const s = Rl * 0.985 * i / 12; return [s, dl.radius(s), i && i < 12 ? 1 : 0]; }), [Rl * 0.985, 0]], up(0, 40, 16.6), P, { smooth: dl }), { tone: "hi" });
  // the carriage that hangs from the rail, drawn at x = 0
  const carriage = [C(BRASS, box({ x: -9, y: -28, w: 18, d: 12, r: 2 }, 58, 16, { bevel: 0.6 }), box({ x: -3, y: -16, w: 6, d: 19, r: 1 }, 60, 4, { steps: 2, bevel: 0.3 })), C(STEEL, post(0, 0, 1.8, 50, 11, { steps: 16, crease: "none" })),
    C(RED, S(G.solidOf([[0, 0.3], [9, 4.2], [11, 4.2]], up(0, 0, 41), P), { tone: "hi" })), C(CREAM, box({ x: -10, y: 3, w: 20, d: 1.8, r: 1.4 }, 55, 15, { steps: 3, bevel: 0.3, tone: "hi" }))].join("");
  return { width: T.W, height: T.H, P, back: o.join(""), front: f.join(""), lamp, carriage };
}

function quiz() {
  const PLATE = { x: -156, y: -52, w: 312, d: 118, r: 9 };
  const T = kitOf([...k.boxCorners(PLATE, -15, 0), [-76, -42, 100], [76, -42, 100]], 14, 356);
  const { P, S, L, D, C, box, post, screws, tube, text, at, up } = T, o = [T.bench(PLATE, 10, [[[-66, -40, 3], 60], [[66, -40, 3], 60], [[-6, 40, 21], 14], [{ x: 56, y: 32, w: 76, d: 22, r: 3 }, 24], [{ x: -132, y: 32, w: 66, d: 22, r: 3 }, 18]])];
  // the sign
  for (const x of [-66, 66]) o.push(C(STEEL, box({ x: x - 8, y: -47, w: 16, d: 14, r: 2 }, 0, 4), screws({ x: x - 8, y: -47, w: 16, d: 14, r: 2 }, 2.6, 4), post(x, -40, 3, 4, 64, { crease: "none" })));
  const SG = { x: -80, y: -45, w: 160, d: 10, r: 3 };
  o.push(C(RED, box(SG, 66, 30, { bevel: 0.9, seams: [68.6, 93.4] })), C(SLATE, box({ x: -66, y: -35, w: 132, d: 0.9, r: 1.4 }, 71, 20, { steps: 3, bevel: 0 })));
  o.push(`<g class="p-chalk">${text(0, -34.1, 76.6, "THE QUIZ", 12)}</g>`);
  // buzzer
  const f = [], BZ = [0, 42];
  f.push(C(RUBBER, post(...BZ, 22, 0, 3, { steps: 48, bevel: 0.5 })), C(STEEL, post(...BZ, 19, 3, 8, { steps: 48, bevel: 0.7 }), L(k.knurl(...BZ, 19, 3, 11, 46, P, 0), { tone: "lo" })));
  const R = 13.6, dome = { radius: (s) => R * Math.sqrt(Math.max(0, 1 - (s / 9) ** 2)), slope: (s) => (-R * s) / 81 / Math.sqrt(Math.max(1e-3, 1 - (s / 9) ** 2)) };
  f.push(C(RED, S(G.lathe([[0, 0], ...Array.from({ length: 21 }, (_, i) => { const s = 9 * 0.985 * i / 20; return [s, dome.radius(s), i && i < 20 ? 1 : 0]; }), [9 * 0.985, 0]], up(...BZ, 11), P, { smooth: dome }), { tone: "hi" })));
  // score box and the box of cards
  const SB = { x: 56, y: 32, w: 76, d: 22, r: 3 }, CB = { x: -132, y: 32, w: 66, d: 22, r: 3 };
  f.push(C(PURPLE, box(SB, 0, 24, { bevel: 1, seams: [3.4] }), screws(SB, 3.4, 24), text(SB.x + 7, 54, 8.4, "right", 6.6, "hi", "start")), C("#1d2620", box({ x: SB.x + 32, y: 54, w: 38, d: 0.8, r: 0.8 }, 5, 14.6, { steps: 2, bevel: 0 })));
  f.push(C(WOOD, box(CB, 0, 4, { bevel: 0.4 }), box({ x: CB.x, y: CB.y, w: CB.w, d: 2, r: 0.6 }, 4, 16, { steps: 2, bevel: 0.3 })));
  for (let i = 0; i < 6; i++) f.push(C(i % 2 ? CREAM : "#e6d9b4", box({ x: CB.x + 5, y: CB.y + 4 + i * 2.5, w: CB.w - 10, d: 0.9, r: 0.4 }, 4, 19 + (i * 7) % 4, { steps: 2, bevel: 0 })));
  f.push(C(WOOD, box({ x: CB.x, y: CB.y + CB.d - 2, w: CB.w, d: 2, r: 0.6 }, 4, 12, { steps: 2, bevel: 0.3 }), text(CB.x + 33, 54, 7, "questions", 6.2)));
  // leads: buzzer to the score box and to the stands
  o.push(C(RUBBER, tube(G.fillet([[-100, 8, 3], [-100, 20, 3], [100, 20, 3], [100, 8, 3]], 5), 1.5), tube([[0, 20, 3], [0, 23, 3]], 1.5), tube([[22, 42, 3], [56, 42, 3]], 1.5)));
  // one stand, drawn at x = 0
  const XS = [0, 1, 2, 3, 4, 5].map((i) => -122.5 + i * 49);
  const stand = [C(SLATE, box({ x: -21, y: -14, w: 42, d: 18, r: 3 }, 0, 5, { bevel: 0.6, seams: [2] }), D([at([-17, 0, 5]), at([17, 0, 5])], { size: 0.45 }), box({ x: -21, y: -4, w: 42, d: 4, r: 1 }, 5, 4, { steps: 2, bevel: 0.3 })), C(STEEL, post(0, -9, 2.2, 5, 42, { steps: 18, crease: "none" }))].join("");
  const cap = C(STEEL, post(0, -9, 7.4, 46, 2.6, { steps: 32, bevel: 0.4 }));
  const Rl = 6.4, dl = { radius: (s) => Rl * Math.sqrt(Math.max(0, 1 - (s / 8.4) ** 2)), slope: (s) => (-Rl * s) / 70.56 / Math.sqrt(Math.max(1e-3, 1 - (s / 8.4) ** 2)) };
  const lamp = S(G.lathe([[0, 0], ...Array.from({ length: 15 }, (_, i) => { const s = 8.4 * 0.985 * i / 14; return [s, dl.radius(s), i && i < 14 ? 1 : 0]; }), [8.4 * 0.985, 0]], up(0, -9, 48.6), P, { smooth: dl }), { tone: "hi" });
  const bulbs = Array.from({ length: 16 }, (_, i) => at([-73 + i * 9.73, -35, 94.6])).concat(Array.from({ length: 16 }, (_, i) => at([-73 + i * 9.73, -35, 67.6])));
  return { width: T.W, height: T.H, P, back: o.join(""), front: f.join(""), xs: XS, stand, cap, lamp, bulbs: bulbs.map((b) => b.map((x) => +x.toFixed(1))) };
}

// ---------- the three projects built from objects ----------
// A dome or ball profile for the lathe: radius r, height h, standing on 0.
const domeOf = (r, h, n = 16) => { const f = { radius: (s) => r * Math.sqrt(Math.max(0, 1 - (s / h) ** 2)), slope: (s) => (-r * s) / (h * h) / Math.sqrt(Math.max(1e-3, 1 - (s / h) ** 2)) }; return [[[0, 0], ...Array.from({ length: n + 1 }, (_, i) => { const s = (h * 0.985 * i) / n; return [s, f.radius(s), i && i < n ? 1 : 0]; }), [h * 0.985, 0]], f]; };
// Flat-sided shapes (rocks, crystals, roofs, ears): faces that look at the viewer, shaded by how they face it.
function facetsOf(P, faces, { line = "var(--anatomy-hi)", weight = 0.8 } = {}) {
  // a face's outside is the side away from the middle of the shape, whichever way round its corners were written
  const view = G.viewOf(P), mean = (ps) => [0, 1, 2].map((i) => ps.reduce((a, p) => a + p[i], 0) / ps.length), heart = mean(faces.flat());
  return faces.map((pts) => { const raw = G.unit3(G.cross3(G.sub3(pts[1], pts[0]), G.sub3(pts[2], pts[0]))), n = G.dot3(raw, G.sub3(mean(pts), heart)) < 0 ? raw.map((x) => -x) : raw, f = G.dot3(n, view); if (f <= 0.01) return null; const lit = Math.max(0, Math.min(3, Math.round(0.4 + n[2] * 2 + n[1] * 1.2 - n[0] * 0.3)));
    return [pts.reduce((a, p) => a + k.depthOf(p, P), 0) / pts.length, poly(pts.map((p) => k.iso(p, P)), `fill:var(--s${lit});stroke:${line};stroke-width:${weight};stroke-linejoin:round`)]; }).filter(Boolean).sort((a, b) => a[0] - b[0]).map((x) => x[1]).join("");
}

function pet() {
  const PLATE = { x: -152, y: -54, w: 304, d: 120, r: 9 };
  const T = kitOf([...k.boxCorners(PLATE, -15, 0), [-112, -30, 92], [112, -34, 74]], 14, 372);
  const { P, S, L, D, C, box, post, screws, tube, text, at, up, out } = T, o = [T.bench(PLATE, 10, [[{ x: -62, y: -30, w: 128, d: 62, r: 14 }, 2], [{ x: -145, y: -46, w: 68, d: 50, r: 1.6 }, 50]])];
  // rug under the pets
  const RUG = { x: -62, y: -30, w: 128, d: 62, r: 14 };
  o.push(C(PURPLE, box(RUG, 0, 1.6, { steps: 8, bevel: 0.4 }), L(k.planOutline(k.insetPlan(RUG, 4), 1.6, P, 8) + k.planOutline(k.insetPlan(RUG, 9), 1.6, P, 6), { tone: "mid" })));
  // kennel: floor, walls, a dark door, a pitched roof with boards
  const K = { x: -142, y: -44, w: 62, d: 42, r: 1.4 };
  o.push(C(WOOD, box({ x: K.x - 3, y: K.y - 2, w: K.w + 6, d: K.d + 8, r: 1.6 }, 0, 4, { bevel: 0.5 })), C(RED, box(K, 4, 40, { steps: 2, bevel: 0.3, seams: [12, 20, 28, 36] })));
  const ky = K.y + K.d, mid = K.x + K.w / 2;
  const gable = [[K.x, ky, 44], [K.x + K.w, ky, 44], [mid, ky, 74]];
  o.push(C(RED, poly(gable.map(at), "fill:var(--s2);stroke:var(--anatomy-hi);stroke-width:.9;stroke-linejoin:round"), L([52, 60].map((z) => { const t = (z - 44) / 30; return k.segment([K.x + t * K.w / 2, ky, z], [K.x + K.w - t * K.w / 2, ky, z], P); }).join(""), { tone: "faint" })));
  const arch = [[-13, 4], ...Array.from({ length: 13 }, (_, i) => { const a = Math.PI - (Math.PI * i) / 12; return [13 * Math.cos(a), 20 + 12 * Math.sin(a)]; }), [13, 4]].map(([dx, z]) => at([mid + dx, ky + 0.2, z]));
  o.push(C("#1d2620", poly(arch, "fill:var(--s1);stroke:var(--anatomy-hi);stroke-width:1")), C(WOOD, `<path d="${k.pathOf(arch)}" style="fill:none;stroke:var(--s3);stroke-width:2.6"/>`));
  const roof = (s) => { const e = s < 0 ? K.x - 5 : K.x + K.w + 5, zE = 39.2, yb = K.y - 4, yf = ky + 6, zT = 77; const q = [[e, yb, zE], [mid, yb, zT], [mid, yf, zT], [e, yf, zE]], low = q.map(([x, y, z]) => [x, y, z - 4]);
    return C(SLATE, facetsOf(P, [q, low, [low[3], low[2], q[2], q[3]], [low[0], low[1], q[1], q[0]], [low[3], low[0], q[0], q[3]]]), L([0.25, 0.5, 0.75].map((t) => k.segment([e + (mid - e) * t, yb, zE + (zT - zE) * t], [e + (mid - e) * t, yf, zE + (zT - zE) * t], P)).join(""), { tone: "faint" })); };
  o.push(roof(-1), roof(1), C(BRASS, S(G.disc(0, 52, 1.7, G.frameOf([mid, K.y - 4, 77.6], [0, 1, 0], [1, 0, 0], [0, 0, 1]), P), { tone: "hi" })));
  // food store: a jar of kibble with a scoop, and a rack of five lamps
  const jx = 122, jy = -34;
  o.push(C(TEAL, post(jx, jy, 15, 0, 34, { steps: 44, bevel: 0.6 }), L(k.ring(jx, jy, 15, 6, P, 44), { tone: "faint" })), C(CREAM, box({ x: jx - 11, y: jy + 14.4, w: 22, d: 1.2, r: 1 }, 10, 13, { steps: 2, bevel: 0.2, tone: "hi" }), text(jx, jy + 15.7, 13.8, "food", 7)), C(BRASS, post(jx, jy, 15.8, 34, 4, { steps: 44, bevel: 0.6 })), C(RED, post(jx, jy, 3.4, 38, 4, { steps: 24, bevel: 0.8 })));
  const G5 = { x: 62, y: -44, w: 32, d: 9, r: 2 };
  for (const x of [66, 87]) o.push(C(STEEL, box({ x: x - 1, y: -48, w: 5, d: 16, r: 1.2 }, 0, 3), post(x + 1.5, -40, 1.6, 3, 10, { steps: 14, crease: "none" })));
  o.push(C(SLATE, box(G5, 11, 60, { bevel: 0.8, seams: [13.4, 68.4] }), D([[2.6, 14], [29.4, 14], [2.6, 68], [29.4, 68]].map(([a, z]) => at([G5.x + a, G5.y + 9, z])), { size: 0.5 })), `<g class="p-chalk">${text(G5.x + 16, G5.y + 9, 62, "food", 6.4)}</g>`);
  // a ball and a bone in front
  const ball = C(RED, S(G.sphereOf([0, 0, 7], 7, P), { tone: "hi" }), L(k.ring(0, 0, 7, 7, P, 32), { tone: "lo" }));
  const bx = -104, by = 44;
  const bone = C(CREAM, [[-9, -2.6], [-9, 2.6]].map(([a, b]) => post(bx + a, by + b, 3, 0, 4, { steps: 20, bevel: 0.6 })).join(""), box({ x: bx - 9, y: by - 1.9, w: 18, d: 3.8, r: 0.6 }, 0.3, 3.2, { steps: 2, bevel: 0.4 }), [[9, -2.6], [9, 2.6]].map(([a, b]) => post(bx + a, by + b, 3, 0, 4, { steps: 20, bevel: 0.6 })).join(""));
  // one pet, standing on the origin and looking at the viewer: legs, body, tail behind; head in front
  const leg = (x, y) => post(x, y, 3.4, 0, 12, { steps: 22, crease: "none" }) + post(x, y + 0.6, 4.2, 0, 2.6, { steps: 24, bevel: 0.5 });
  const body = { x: -13, y: -19, w: 26, d: 32, r: 6 };
  const make = (color, tail, ears, extra = "") => C(color, tail, leg(-8, -13), leg(8, -13), leg(-8, 8), leg(8, 8), S(k.slabOf(body, 10, 18, P, 5, 2), { tone: "hi", crease: "lo", inner: L(k.sideSeam(body, 14, P, 5), { tone: "faint" }) }), D([[-9, -6], [9, -6], [-9, -15], [9, -15]].map(([x, y]) => at([x, y, 28])), { size: 0.45 }))
    + C(RED, S(k.slabOf({ x: -9, y: 6, w: 18, d: 11, r: 4 }, 25, 3.4, P, 4, 0.5), { tone: "hi" })) + C(BRASS, S(G.disc(0, 1.2, 2.8, out(0, 17, 25), P), { tone: "hi" }))
    + C(color, ears.back || "", S(k.slabOf({ x: -14, y: 1, w: 28, d: 19, r: 6 }, 28.4, 22, P, 5, 2.2), { tone: "hi", crease: "lo" }), ears.front || "") + extra;
  const cone = (x, y, z, w, h) => { const b = [[x - w, y + 2.5, z], [x + w, y + 2.5, z], [x + w, y - 2.5, z], [x - w, y - 2.5, z]], tip = [x, y, z + h]; return facetsOf(P, [[b[0], b[1], tip], [b[1], b[2], tip], [b[2], b[3], tip], [b[3], b[0], tip]]); };
  const screen = C("#1b2230", S(k.slabOf({ x: -10.4, y: 20, w: 20.8, d: 0.8, r: 3 }, 35.4, 11.6, P, 4, 0), { tone: "hi", crease: "none" }));
  const flop = (s) => box({ x: s * 15.6 - 2, y: 6, w: 4, d: 8, r: 1.6 }, 33, 15, { steps: 3, bevel: 0.6 });
  const muzzle = C(CREAM, S(k.slabOf({ x: -5.4, y: 20, w: 10.8, d: 4.6, r: 2 }, 29.6, 5, P, 3, 0.8), { tone: "hi" })) + C("#2a2f3a", S(k.slabOf({ x: -2, y: 24.4, w: 4, d: 1, r: 0.9 }, 32.4, 2, P, 3, 0), { tone: "hi" }));
  const whiskers = C(CREAM, L([-1, 1].flatMap((s) => [0, 1.8].map((d) => k.segment([s * 11.4, 20.3, 32.6 + d], [s * 16.6, 21.6, 31.4 + d * 1.9], P))).join(""), { tone: "hi", free: true }));
  const pets = {
    Dog: make("#c98a4a", tube([[0, -18, 24], [0, -25, 28], [0, -28, 36]], 2.1), { back: flop(-1), front: flop(1) }, screen + muzzle),
    Cat: make("#8d97a8", tube([[0, -18, 22], [0, -26, 24], [2, -30, 36], [5, -30, 46]], 1.8), { front: cone(-9, 9, 50.2, 5, 9) + cone(9, 9, 50.2, 5, 9) }, screen + whiskers),
    Pet: make(TEAL, tube([[0, -18, 24], [0, -25, 28], [0, -28, 34]], 2), { front: post(0, 10, 0.9, 50.4, 6, { steps: 10, crease: "none" }) + post(0, 10, 2.6, 56, 3.4, { steps: 18, bevel: 0.8 }) }, screen),
  };
  // the bowl at the origin, and one piece of food
  const bowl = C(STEEL, S(G.solidOf([[0, 12], [1.6, 12.6], [7, 10.4]], up(0, 0, 0), P), { tone: "hi" })) + C("#3a2b20", `<path d="${G.circleOf(up(0, 0, 0), 7, 9, P)}" style="fill:var(--s0);stroke:var(--anatomy-mid);stroke-width:.7"/>`);
  const bit = C("#b0743a", S(G.lathe(domeOf(3, 3)[0], up(0, 0, 0), P, { smooth: domeOf(3, 3)[1] }), { tone: "hi" }));
  return { width: T.W, height: T.H, P, back: o.join(""), bone, ball, pets, bowl, bit };
}

function bank() {
  const PLATE = { x: -160, y: -62, w: 320, d: 132, r: 9 };
  const T = kitOf([...k.boxCorners(PLATE, -15, 0), [0, -30, 116], [-96, -50, 84], [96, -50, 84]], 14, 384);
  const { P, S, L, D, C, box, post, screws, tube, text, at, up, out } = T, o = [T.bench(PLATE, 10, [[{ x: -96, y: -54, w: 192, d: 48, r: 1.4 }, 60], [[-126, -32, 5], 50], [[126, -32, 5], 50]])];
  // the bank: three steps, a wall with a vault door, four columns, a beam with the name and a pediment
  const ST = "#d9cdb2";
  o.push(C(ST, box({ x: -96, y: -54, w: 192, d: 48, r: 1.4 }, 0, 3, { bevel: 0.4 }), box({ x: -92, y: -54, w: 184, d: 44, r: 1.4 }, 3, 3, { bevel: 0.4 }), box({ x: -88, y: -54, w: 176, d: 40, r: 1.4 }, 6, 3, { bevel: 0.4 })));
  o.push(C("#a99f8c", box({ x: -82, y: -52, w: 164, d: 12, r: 0.8 }, 9, 60, { steps: 2, bevel: 0.2, seams: [19, 29, 39, 49, 59] })));
  const V = out(0, -40, 38);
  o.push(C(SLATE, S(G.disc(0, 2.4, 25, V, P), { tone: "mid" })), C(STEEL, S(G.disc(2.4, 6, 22, V, P), { tone: "hi" }), L(G.circleOf(V, 6, 18.4, P) + G.circleOf(V, 6, 9.4, P), { tone: "lo" }), D(Array.from({ length: 12 }, (_, i) => at(G.pointOf(V, 6, 20.2 * Math.cos((i * Math.PI) / 6), 20.2 * Math.sin((i * Math.PI) / 6)))), { size: 0.7 })));
  o.push(C(BRASS, Array.from({ length: 5 }, (_, i) => { const a = (i * Math.PI * 2) / 5 + 0.3; return tube([G.pointOf(V, 9, 0, 0), G.pointOf(V, 9, 11.4 * Math.cos(a), 11.4 * Math.sin(a))], 1); }).join(""), S(G.disc(6, 11, 3.6, V, P), { tone: "hi" })));
  for (const x of [-52, 52]) o.push(C("#1d2620", box({ x: x - 11, y: -40, w: 22, d: 0.8, r: 0.8 }, 26, 28, { steps: 2, bevel: 0 })), C(BRASS, L([-5.5, 0, 5.5].map((d) => k.segment([x + d, -39.1, 26], [x + d, -39.1, 54], P)).join("") + k.segment([x - 11, -39.1, 40], [x + 11, -39.1, 40], P), { tone: "hi" })));
  for (const x of [-74, -32, 32, 74]) {
    const F = up(x, -24, 9);
    o.push(C(ST, box({ x: x - 7, y: -31, w: 14, d: 14, r: 0.8 }, 9, 2.6, { steps: 2, bevel: 0.3 }), S(G.solidOf([[2.6, 6], [4.4, 5]], F, P), { tone: "hi" }), S(G.solidOf([[4.4, 4.7], [53, 4.1]], F, P), { tone: "hi", inner: L([-0.9, -0.3, 0.3, 0.9].map((a) => k.segment([x + 4.6 * Math.sin(a), -24 + 4.6 * Math.cos(a), 13.4], [x + 4.1 * Math.sin(a), -24 + 4.1 * Math.cos(a), 62], P)).join(""), { tone: "faint" }) }), S(G.solidOf([[53, 4.6], [56.4, 6.6]], F, P), { tone: "hi" }), box({ x: x - 7.4, y: -31.4, w: 14.8, d: 14.8, r: 0.8 }, 65.4, 2.6, { steps: 2, bevel: 0.3 })));
  }
  const BM = { x: -86, y: -52, w: 172, d: 38, r: 0.8 };
  o.push(C(ST, box(BM, 68, 14, { steps: 2, bevel: 0.4, seams: [70.4] }), box({ x: -90, y: -52, w: 180, d: 42, r: 0.8 }, 82, 3, { steps: 2, bevel: 0.4 })), text(0, -14, 72, "THE LITTLE BANK", 9));
  const yF = -12, yB = -50, zB = 85, tri = [[-88, zB], [88, zB], [0, zB + 27]], f3 = tri.map(([x, z]) => [x, yF, z]), b3 = tri.map(([x, z]) => [x, yB, z]);
  o.push(C(ST, facetsOf(P, [[f3[0], f3[1], f3[2]], [b3[0], b3[1], b3[2]], [f3[1], b3[1], b3[2], f3[2]], [b3[0], f3[0], f3[2], b3[2]]]), L([[-70, zB + 3], [70, zB + 3], [0, zB + 24]].map(([x, z], i, a) => { const n = a[(i + 1) % 3]; return k.segment([x, yF, z], [n[0], yF, n[1]], P); }).join(""), { tone: "lo" })), C(BRASS, S(G.disc(0, 1.6, 7, out(0, yF, zB + 11), P), { tone: "hi" }), L(G.circleOf(out(0, yF, zB + 11), 1.6, 5.4, P), { tone: "lo" })), text(0, yF + 1.7, zB + 8, "KSh", 5.4));
  // two lamp posts, and a money bag beside the steps
  const [gl, gs] = domeOf(6, 6);
  for (const x of [-126, 126]) o.push(C(SLATE, post(x, -32, 7, 0, 3, { steps: 32, bevel: 0.5 }), post(x, -32, 2, 3, 46, { steps: 16, crease: "none" }), post(x, -32, 4, 14, 2, { steps: 22, bevel: 0.4 }), post(x, -32, 6.6, 49, 2.4, { steps: 32, bevel: 0.4 })), C("#ffe9a8", S(G.lathe(gl, up(x, -32, 51.4), P, { smooth: gs }), { tone: "hi" })));
  // a tray for one account, drawn at x = 0: a base, a back lip, and the front plate that carries the name
  const TR = { x: -34, y: 14, w: 68, d: 42, r: 4 };
  const tray = (c) => C(c, box(TR, 0, 5, { bevel: 0.6, seams: [2] }), L(k.planOutline(k.insetPlan(TR, 3), 5, P, 4), { tone: "faint" })), plate = (c) => C(c, box({ x: -32, y: 52, w: 64, d: 5, r: 1.6 }, 5, 16, { steps: 3, bevel: 0.6 }));
  const star = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 1.7 : 4; return at([27 + r * Math.cos(a), 57.1, 13 + r * Math.sin(a)]); });
  return { width: T.W, height: T.H, P, back: o.join(""), xs: [-118, -39.4, 39.4, 118], trays: { Account: tray(BLUE), Savings: tray(PURPLE) }, plates: { Account: plate(BLUE), Savings: plate(PURPLE) }, star: C(BRASS, poly(star, "fill:#ffd84a;stroke:var(--anatomy-hi);stroke-width:.6")) };
}

function rover() {
  const PLATE = { x: -156, y: -92, w: 312, d: 184, r: 9 }, CELL = 30, X0 = -122, Y0 = -76;
  const T = kitOf([...k.boxCorners(PLATE, -15, 0), [-100, -80, 34], [132, -60, 78]], 12, 400);
  const { P, S, L, D, C, box, post, screws, tube, text, at, up, out } = T, o = [T.bench(PLATE, 10, [[{ x: X0 - 6, y: Y0 - 6, w: 7 * CELL + 12, d: 5 * CELL + 12, r: 4 }, 10], [[126, -60, 3], 50], [{ x: 100, y: -8, w: 48, d: 26, r: 3 }, 34]])], RUST = "#c8694a";
  const X = (c) => X0 + (c + 0.5) * CELL, Y = (r) => Y0 + (r + 0.5) * CELL;
  // the tray of red ground, its grid, and the numbers round it
  const FR = { x: X0 - 6, y: Y0 - 6, w: 7 * CELL + 12, d: 5 * CELL + 12, r: 4 }, BED = { x: X0, y: Y0, w: 7 * CELL, d: 5 * CELL, r: 1 };
  o.push(C(SLATE, box(FR, 0, 9, { bevel: 0.8, seams: [2.4] }), screws(FR, 3, 9)), C(RUST, box(BED, 9, 1, { steps: 2, bevel: 0, tone: "mid" })));
  const lines = []; for (let c = 1; c < 7; c++) lines.push(k.segment([X0 + c * CELL, Y0, 10], [X0 + c * CELL, Y0 + 5 * CELL, 10], P)); for (let r = 1; r < 5; r++) lines.push(k.segment([X0, Y0 + r * CELL, 10], [X0 + 7 * CELL, Y0 + r * CELL, 10], P));
  o.push(C(RUST, L(lines.join(""), { tone: "lo" })));
  for (let c = 0; c < 7; c++) for (let r = 0; r < 5; r++) { const h = (c * 7 + r * 13) % 11; o.push(C(RUST, L(k.ring(X(c) - 8 + h, Y(r) + 7 - (h % 5) * 3, 1.6 + (h % 3), 10, P, 16), { tone: "lo" }), D([at([X(c) + 9 - (h % 7), Y(r) - 9 + (h % 4), 10]), at([X(c) - 10, Y(r) + 2 - (h % 6), 10])], { size: 0.5 }))); }
  const front = `<g class="p-chalk">${[0, 1, 2, 3, 4, 5, 6].map((c) => text(X(c), FR.y + FR.d, 2.6, String(c), 5.6)).join("")}</g>`;
  for (let r = 0; r < 5; r++) o.push(C(CREAM, box({ x: X0 - 20, y: Y(r) - 5, w: 10, d: 2, r: 0.8 }, 0, 12, { steps: 2, bevel: 0.2, tone: "hi" }), text(X0 - 15, Y(r) - 3, 3.4, String(r), 6.4)));
  // the landing pad on the first square
  o.push(C(STEEL, S(k.cylinder(X(0), Y(0), 12.4, 10, 1, P, 40, 0.2), { tone: "mid" }), L(k.ring(X(0), Y(0), 9.6, 11, P, 36), { tone: "lo" })), C(BRASS, D([0, 1, 2, 3].map((i) => at([X(0) + 11 * Math.cos(i * 1.57 + 0.78), Y(0) + 11 * Math.sin(i * 1.57 + 0.78), 11])), { size: 0.9 })));
  // the ground station on the right: console, mast and dish
  const CO = { x: 100, y: -8, w: 48, d: 26, r: 3 };
  o.push(C(STEEL, box({ x: 116, y: -70, w: 20, d: 20, r: 3 }, 0, 4, { bevel: 0.5 }), screws({ x: 116, y: -70, w: 20, d: 20, r: 3 }, 3, 4), post(126, -60, 2.4, 4, 48, { steps: 18, crease: "none" }), post(126, -60, 4, 20, 3, { steps: 22, bevel: 0.4 })));
  const DF = G.frameAlong([126, -58, 58], G.unit3([-0.35, 0.72, 0.6]));
  o.push(C(CREAM, S(G.disc(-3, 0, 5, DF, P), { tone: "mid" }), S(G.solidOf([[0, 6], [5, 14], [6, 17]], DF, P), { tone: "hi" }), `<path d="${G.circleOf(DF, 6, 15.6, P)}" style="fill:var(--s2);stroke:var(--anatomy-mid);stroke-width:.7"/>`, L(G.circleOf(DF, 6, 10, P) + G.circleOf(DF, 6, 5, P), { tone: "faint" })), C(BRASS, tube([G.pointOf(DF, 4, 0, 0), G.pointOf(DF, 15, 0, 0)], 0.9), S(G.disc(14, 17, 2.4, DF, P), { tone: "hi" })));
  o.push(C(RUBBER, tube(G.fillet([[126, -49, 3], [126, -30, 3], [126, -8, 3]], 5), 1.5)));
  const station = [C(PURPLE, box(CO, 0, 34, { bevel: 1, seams: [3, 31] }), screws(CO, 3.4, 34)), C("#1d2620", box({ x: CO.x + 4, y: CO.y + CO.d, w: 40, d: 0.8, r: 0.8 }, 8, 21, { steps: 2, bevel: 0 })), C(STEEL, post(CO.x + 10, CO.y + 12, 5, 34, 1.6, { steps: 28, bevel: 0.3 })), C(BRASS, post(CO.x + 26, CO.y + 12, 2.6, 34, 3, { steps: 20 }), post(CO.x + 37, CO.y + 12, 2.6, 34, 3, { steps: 20 }))].join("");
  const [ld, ls] = domeOf(4.2, 4.2), lamp = S(G.lathe(ld, up(CO.x + 10, CO.y + 12, 35.6), P, { smooth: ls }), { tone: "hi" });
  // a rock and a crystal, standing on the origin
  const rockOf = (pts, tip, low) => { const n = pts.length, b = pts.map(([x, y]) => [x, y, 0]), m = pts.map(([x, y], i) => [x * 0.86, y * 0.86, low[i]]), F = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push([b[i], b[j], m[j], m[i]], [m[i], m[j], tip]); } return C("#8a7468", facetsOf(P, F)); };
  const rocks = [rockOf([[10, 1], [6, 9], [-4, 10], [-11, 4], [-9, -6], [0, -10], [8, -7]], [-1, -1, 17], [8, 10, 9, 7, 10, 11, 9]), rockOf([[11, -2], [9, 7], [0, 10], [-9, 7], [-10, -4], [-2, -9], [7, -9]], [2, -1, 14], [6, 9, 8, 10, 7, 9, 8])];
  const prism = (x, y, r, h, t, a0) => { const p = (z, q) => Array.from({ length: 6 }, (_, i) => [x + q * Math.cos(a0 + (i * Math.PI) / 3), y + q * Math.sin(a0 + (i * Math.PI) / 3), z]), b = p(0, r * 0.8), m = p(h, r), F = []; for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; F.push([b[i], b[j], m[j], m[i]], [m[i], m[j], [x + t[0], y + t[1], h + t[2]]]); } return facetsOf(P, F); };
  const crystal = C("#4fd2ff", prism(-3.4, -3, 3.4, 9, [-1, -0.5, 6], 0.2), prism(3, -1, 4.2, 14, [0.6, 0, 8], 0.5), prism(-1.6, 4, 3, 6, [-0.6, 0.6, 5], 0.1));
  // the rover, facing each of the four ways: f is forward, s is to its right
  const face = (fx, fy) => {
    const W3 = (f, s, z) => [f * fx - s * fy, f * fy + s * fx, z], B = (f, s, w, d, z, h, r = 1.4, o2 = {}) => { const a = W3(f, s, 0), b = W3(f + w, s + d, 0); return box({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), d: Math.abs(a[1] - b[1]), r }, z, h, { steps: 3, bevel: 0.5, ...o2 }); };
    const wheel = (f, s) => { const p = W3(f, s, 3.6), F = G.frameOf(p, fx ? [0, 1, 0] : [1, 0, 0], fx ? [1, 0, 0] : [0, 1, 0], [0, 0, 1]); return [k.depthOf(p, P), C("#59606e", S(G.disc(-1.5, 1.5, 3.6, F, P), { tone: "mid" })) + C(STEEL, L(G.circleOf(F, 1.5, 1.8, P), { tone: "hi" }), D([at(G.pointOf(F, 1.5, 0, 0))], { size: 0.6 }))]; };
    const wheels = [-8, 0, 8].flatMap((f) => [wheel(f, -7.6), wheel(f, 7.6)]).sort((a, b) => a[0] - b[0]), midDepth = k.depthOf([0, 0, 3.6], P);
    const mast = W3(7, 3.4, 0), eye = W3(1, 0, 0), headBox = B(5, 1.2, 4.6, 4.8, 20.6, 4, 1), F = G.frameAlong([mast[0] + eye[0] * 2.5, mast[1] + eye[1] * 2.5, 22.6], [fx, fy, 0]);
    const seen = G.dot3([fx, fy, 0], G.viewOf(P)) > 0;
    const parts = [...wheels.filter((w) => w[0] <= midDepth).map((w) => w[1]), C(CREAM, B(-9.4, -5.6, 18.8, 11.2, 4.6, 5.6, 1.8)), ...wheels.filter((w) => w[0] > midDepth).map((w) => w[1])];
    parts.push(C(STEEL, post(...W3(-3, 0, 0).slice(0, 2), 1.4, 10.2, 2, { steps: 12 })), C("#2f5fb0", B(-10.4, -7, 13, 14, 12.2, 1.2, 0.8, { tone: "hi" }), L([-6, -1.7].map((f) => k.segment(W3(f, -7, 13.4), W3(f, 7, 13.4), P)).join("") + k.segment(W3(-10.4, 0, 13.4), W3(2.6, 0, 13.4), P), { tone: "lo" })));
    const head = C(CREAM, headBox) + (seen ? C("#1d2620", S(G.disc(0, 0.9, 1.6, F, P), { tone: "hi" })) : "");
    parts.push(C(STEEL, post(mast[0], mast[1], 0.9, 10.2, 10.4, { steps: 12, crease: "none" })), seen ? head : head);
    const ant = W3(-7, -4, 0); parts.push(C(RED, post(ant[0], ant[1], 0.6, 13.4, 10, { steps: 8, crease: "none" }), post(ant[0], ant[1], 1.7, 23.4, 2.6, { steps: 16, bevel: 0.6 })));
    return parts.join("");
  };
  return { width: T.W, height: T.H, P, back: o.join(""), front, station, lamp, rocks, crystal, cell: CELL, x0: X(0), y0: Y(0), console: [CO.x + 24, CO.y + CO.d + 0.9], lampAt: [CO.x + 10, CO.y + 12, 38], rover: { right: face(1, 0), left: face(-1, 0), down: face(0, 1), up: face(0, -1) } };
}

export const projectRigs = () => ({ till: till(), guess: guess(), quiz: quiz(), pet: pet(), bank: bank(), rover: rover() });
