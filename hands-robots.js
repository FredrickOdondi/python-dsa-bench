// The robot workshop for "Do it by hand": blueprints on the wall, robots on a shelf, each with its name on a brass tag.
// Uses the workbench's own blueprints and robots (works.js). Inlined after hands-stage.js.
//   scene: step (a traced moment, real or made by obStep), over { tag: [word, colour] }, lamps, team (brackets round the robots), fresh { tag: [facts] }, pick "bots" | "plans"
const obStep = (bots, classes) => ({ f: [{ n: "main", v: Object.fromEntries(bots.map((b, i) => [b.t, ["r", i + 1]])) }], k: Object.fromEntries(Object.entries(classes).map(([n, c]) => [n, { b: c.b || [], m: c.m, v: {} }])), h: Object.fromEntries(bots.map((b, i) => [i + 1, ["obj", b.c || "Robot", { ...(b.n ? { name: ["s", b.n] } : {}), ...(b.p === undefined ? {} : { power: ["i", b.p] }) }]])) });
function botStage(svg, { steps, tap = null } = {}) {
  const slim = phone.matches, W = slim ? 222 : 300, most = 3, wallY = -62, Y = 0, FLOOR = 9;
  // the robots a program has names for, in the order they were named
  const crewOf = (s) => { const out = [], seen = new Set(); for (const [t, v] of Object.entries(s.f[0].v)) { const e = v[0] === "r" && s.h[v[1]]; if (e && e[0] === "obj" && !seen.has(v[1])) { seen.add(v[1]); out.push({ id: v[1], tag: t, e }); } } return out.slice(0, most); };
  const walls = steps.map((s) => planWall([s], W)), high = Math.max(60, ...steps.flatMap((s, i) => crewOf(s).map((b) => robotOf(b.e, s, walls[i].of(b.e[1])).h))), planH = Math.max(40, ...walls.flatMap((w) => w.plans.map((c) => c.h))), family = walls.some((w) => w.plans.some((c) => c.base)), WZ = high + 8, OVER = WZ + planH + 8;
  const plan = { x: -12, y: wallY - 14, w: W + 24, d: 52 - wallY, r: 8 }, { P, height } = fitBox([...boxCorners(plan, -13, 0), [0, wallY, OVER + (family ? 10 : -5)], [W, wallY, OVER + (family ? 10 : -5)]], { width: slim ? 360 : 640, pad: 10, azimuth: 77, elevation: 24, min: 200, max: slim ? 420 : 520 });
  const D = { P, wallY, face: (x, y, z, t, size, tone = "hi", anchor = "middle") => faceTextSvg(sideMatrix([x, y], z, P, "left"), String(t), { size, tone, anchor }), disc: (cx, y, cz, r) => pathOf(Array.from({ length: 26 }, (_, k) => iso([cx + Math.cos((k / 26) * 6.2832) * r, y, cz + Math.sin((k / 26) * 6.2832) * r], P)), true) };
  const shelf = { x: 0, y: Y - 15, w: W, d: 30, r: 2 }, back = `<g class="col enamel">${benchPlate(plan, P)}</g>${cast([[shelf, FLOOR]], P, { on: plan })}${tint(MAT.wood, S(slabOf(shelf, 0, FLOOR, P, 3, 0.7), { tone: "mid", inner: Ln(sideSeam(shelf, 4, P, 3), { tone: "faint" }) }))}`;
  const L = new Map(); let want = null, raf = 0, last = 0; svg.setAttribute("viewBox", `0 0 ${slim ? 360 : 640} ${height}`);
  const draw = () => {
    const s = want.step, wall = planWall([s], W), lamps = { on: {}, miss: new Set(), ...want.lamps }, o = [back, wallStands(wall, WZ, D)];
    wall.plans.forEach((c) => o.push(planSvg(c, WZ, s, lamps, D))); wall.plans.filter((c) => c.base).forEach((c) => o.push(familySvg(c, wall.of(c.base), WZ, OVER, D)));
    const bots = [...L.values()].sort((a, b) => a.x - b.x);
    if (want.team && bots.length) { const wide2 = Math.max(...bots.map((b) => b.w)) / 2 + 9; o.push(bookend(P, bots[0].x - wide2, FLOOR, 60, 1, Y), bookend(P, bots.at(-1).x + wide2, FLOOR, 60, -1, Y)); }
    for (const b of bots) if (b.a > 0.02) {
      const r = robotOf(b.e, s, wall.of(b.e[1])), over = want.over?.[b.tag], tw = Math.max(30, wide(b.tag, 9) + 12), hop = Math.sin(b.pop * Math.PI) * 7;
      o.push(alphaWrap(b.a, robotSvg({ ...r, x: b.x, y: Y, z: FLOOR + b.up + hop, self: over?.[0] === "self", fresh: want.fresh?.[b.tag] }, D) + tint("#f2c740", S(slabOf({ x: b.x - tw / 2, y: Y + 22, w: tw, d: 2.4, r: 1 }, 0, 14, P, 3, 0.4), { tone: "hi", crease: "lo" }) + D.face(b.x, Y + 24.4, 4, b.tag, 9))
        + (over ? (() => { const w2 = wide(over[0], 9) + 14, z = FLOOR + r.h + 3 + b.up; return tint(over[1], slabXZ([[b.x - w2 / 2, z + 5], [b.x - 4, z + 5], [b.x, z], [b.x + 4, z + 5], [b.x + w2 / 2, z + 5], [b.x + w2 / 2, z + 19], [b.x - w2 / 2, z + 19]], 8, 11, P, D.face(b.x, 11.4, z + 8.6, over[0], 9))); })() : "")));
    }
    if (tap && want.pick) {
      const area = (x0, x1, z0, z1, y) => pathOf([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => iso([x, y, z], P)), true);
      const spots = want.pick === "bots" ? bots.map((b) => ["bot", b.tag, area(b.x - 36, b.x + 36, 0, FLOOR + high, 12), `The robot called ${b.tag}`]) : wall.plans.map((c) => ["plan", c.name, area(c.x - 3, c.x + c.w + 3, WZ - 2, WZ + c.h + 2, wallY + 4), `The blueprint called ${c.name}`]);
      o.push(spots.map(([k, key, d, label]) => `<path class="hd-tap" role="button" tabindex="0" data-spot="${k}:${key}" aria-label="${esc(label)}" d="${d}"/>`).join(""));
    }
    const focus = document.activeElement?.dataset?.spot; svg.innerHTML = o.join(""); if (focus) svg.querySelector(`[data-spot="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
  };
  if (tap) { const hit = (el) => { const s = el?.closest?.("[data-spot]")?.dataset.spot; if (s) tap(...s.split(":")); }; svg.onclick = (e) => hit(e.target); svg.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit(e.target); } }; } else svg.onclick = svg.onkeydown = null;
  const step = (now) => {
    if (HD.stage !== T || !svg.isConnected) return; const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now; let busy = false;
    const go = (a, b, rate) => { if (still.matches || Math.abs(a - b) < 0.004) return b; busy = true; return a + (b - a) * (1 - Math.exp(-dt * rate)); };
    for (const [id, b] of L) { b.x = go(b.x, b.to, 8); b.a = go(b.a, b.on ? 1 : 0, 9); b.up = go(b.up, b.on ? 0 : 40, 7); if (b.pop > 0) { b.pop = still.matches ? 0 : Math.max(0, b.pop - dt * 2.2); busy ||= b.pop > 0; } if (!b.on && b.a < 0.02) L.delete(id); }
    draw(); if (busy) raf = requestAnimationFrame(step);
  };
  const T = { set(scene) {
    want = scene; const crew = crewOf(scene.step), ids = new Set(crew.map((b) => b.id)), gap = W / Math.max(crew.length, slim ? 3 : 2.6);
    for (const [id, b] of L) b.on = ids.has(id);
    crew.forEach((c, i) => { const to = W / 2 + (i - (crew.length - 1) / 2) * gap, b = L.get(c.id), w = robotOf(c.e, scene.step, null).w; if (b) Object.assign(b, { to, tag: c.tag, e: c.e, w, pop: scene.fresh?.[c.tag] ? 1 : 0 }); else L.set(c.id, { ...c, to, x: to, w, a: 0, up: 40, pop: 0, on: true }); });
    cancelAnimationFrame(raf); last = performance.now(); step(last);
  }, stop: () => cancelAnimationFrame(raf) };
  HD.stage = T; return T;
}
