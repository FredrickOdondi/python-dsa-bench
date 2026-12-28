// The robot workshop: how the workbench shows classes. Inlined before bench.js, which calls these when a program defines a class.
//   blueprint   a framed plan on the wall: what the class itself holds, then its methods, each with a lamp
//   brass bar   joins a child blueprint to its parent
//   robot       one object, in its blueprint's colour, wearing its own values on its chest
const PLANS = ["#2db5a6", "#ee79b3", "#f79a3b", "#6b8df5", "#a879ee", "#d9b52e"];
KIND.bot = PLANS[0];

// Every class the program ever defines, in order, with its place on the wall.
function planWall(steps, room) {
  const all = new Map();
  for (const s of steps) for (const [name, k] of Object.entries(s.k || {})) {
    const c = all.get(name) || { name, held: [] };
    c.base = k.b.find((b) => s.k[b]) || null; c.kinds = k.b; c.does = k.m;
    for (const v in k.v) if (!c.held.includes(v)) c.held.push(v);
    c.wide = Math.max(c.wide || 0, ...Object.entries(k.v).map(([v, x]) => wide(v + "  " + short(x, s), 6.6)));
    all.set(name, c);
  }
  const plans = [...all.values()];
  let x = 0;
  plans.forEach((c, i) => {
    c.color = PLANS[i % PLANS.length];
    c.w = Math.max(64, wide(c.name, 8.4) + 26, c.wide + 22, ...c.does.map((m) => wide(m + "( )", 6.6) + 26));
    c.x = x; x += c.w + 16;
    c.rows = c.held.length + c.does.length;
    c.h = 23 + Math.max(1, c.rows) * 10.4;
  });
  const total = x - 16, off = Math.max(0, (room - total) / 2);
  plans.forEach((c) => (c.x += off));
  return { plans, total, of: (n) => all.get(n) };
}
// A value in a few characters, for a chest plate or a row on a blueprint.
function short(v, step) {
  if (v[0] !== "r") { const t = v[0] === "s" ? "“" + v[1] + "”" : label(v, step); return t.length > 13 ? t.slice(0, 12) + "…" : t; }
  const e = deref(v, step);
  if (!e) return "?";
  if (e[0] === "obj") return e[1];
  if (e[0] === "dict") return e[1].length ? `{${e[1].length}}` : "{ }";
  if (!e[1].length) return e[0] === "tuple" ? "( )" : "[ ]";
  if (e[1].some((x) => (deref(x, step) || [])[0] === "obj")) return `[${e[1].length}]`;
  const t = pyRepr(v, step).replace(/'/g, "");
  return t.length > 13 ? `[${e[1].length} items]` : t;
}
function robotOf(e, step, plan) {
  const cells = Object.entries(e[2]).slice(0, 5).map(([key, v]) => {
    const o = deref(v, step), t = short(v, step), kind = o ? (o[0] === "obj" ? "bot" : o[0] === "dict" ? "dict" : "list") : benchObject(v, step).kind;
    const to = !o ? [] : o[0] === "obj" ? [v[1]] : o[0] === "dict" ? o[1].map(([, x]) => x) : o[1];
    return { key, t, kind, w: Math.max(16, wide(t, 6.6) + 7), to: to.map((x) => (Array.isArray(x) ? (deref(x, step) || [])[0] === "obj" ? x[1] : null : x)).filter((x) => x !== null) };
  });
  const w = Math.max(50, wide(e[1], 6.4) + 18, ...cells.map((c) => wide(c.key, 6.2) + c.w + 15));
  const body = 13 + Math.max(1, cells.length) * 10.4;
  return { kind: "bot", name: e[1], cells, w, body, h: body + 32, color: plan ? plan.color : PLANS[0] };
}
// Which methods are lit, and which blueprints were searched on the way up.
function planLamps(step, wall) {
  const on = {}, miss = new Set(), frames = step.f.filter((f) => f.q);
  frames.forEach((f) => { const [c, m] = f.q.split("."); (on[c] ||= {})[m] = f === step.f[step.f.length - 1] ? "now" : (on[c][m] || "wait"); });
  const top = step.f[step.f.length - 1];
  if (top.q && top.v.self) {
    const [owner, method] = top.q.split(".");
    for (let c = wall.of((deref(top.v.self, step) || [])[1]), n = 0; c && c.name !== owner && n < 6; c = wall.of(c.base), n++) if (!c.does.includes(method)) miss.add(c.name);
  }
  return { on, miss, self: top.v.self ? top.v.self[1] : null };
}

// Drawing. D holds the bench's camera and its helpers.
const WALL_Y = -60; // how far behind the shelf the wall stands; a phone's bench moves it back (D.wallY)
function wallStands(wall, z, D) {
  const { P, face } = D, o = [];
  for (const c of wall.plans) for (const x of [c.x + 12, c.x + c.w - 12]) {
    const foot = { x: x - 5, y: D.wallY - 9, w: 10, d: 20, r: 2 };
    o.push(tint("#b5793f", S(slabOf(foot, 0, 4, P, 3, 0.5), { tone: "mid" }) + S(slabOf({ x: x - 2, y: D.wallY - 2, w: 4, d: 4, r: 0.8 }, 4, z - 4, P, 2, 0.3), { tone: "mid", crease: "none" })) + Dt([iso([x, D.wallY + 7, 4], P)], { size: 0.45 }));
  }
  // the brass bars between families: up from the child, along, and down to the parent
  return o.join("");
}
function planSvg(c, z, step, lamps, D) {
  const { P, face, disc } = D, held = (step.k && step.k[c.name] && step.k[c.name].v) || {}, o = [], y = D.wallY;
  const frame = { x: c.x, y: y - 2, w: c.w, d: 5, r: 1.6 }, front = y + 3, sheet = { x: c.x + 3, y: front, w: c.w - 6, d: 0.8, r: 0.8 };
  o.push(tint(c.color, S(slabOf(frame, z, c.h, P, 3, 0.7), { tone: "hi", lit: !!lamps.on[c.name] })));
  o.push(tint("#23549c", S(slabOf(sheet, z + 3, c.h - 6, P, 2, 0), { tone: "hi", crease: "none" })));
  const fy = front + 0.8, top = z + c.h, grid = [];
  for (let gx = c.x + 11; gx < c.x + c.w - 5; gx += 8) grid.push(segment([gx, fy, z + 3.6], [gx, fy, top - 3.6], P));
  o.push(`<g class="plan-grid">${Ln(grid.join(""), { tone: "faint" })}</g>`);
  const lamp = (x, zz, r, state) => `<path class="plan-lamp" data-on="${state || ""}" d="${disc(x, fy, zz, r)}"/>`;
  o.push(`<g class="p-chalk">${face(c.x + 8, fy, top - 13.4, c.name, 8.4, "hi", "start")}</g>`, Ln(segment([sheet.x, fy, top - 17], [sheet.x + sheet.w, fy, top - 17], P), { tone: "mid" }));
  o.push(Dt([iso([c.x + 1.6, y + 3, z + 1.6], P), iso([c.x + c.w - 1.6, y + 3, z + 1.6], P), iso([c.x + 1.6, y + 3, top - 1.6], P), iso([c.x + c.w - 1.6, y + 3, top - 1.6], P)], { size: 0.5 }));
  if (lamps.miss.has(c.name)) o.push(lamp(c.x + c.w - 10, top - 10, 3.4, "miss"));
  let rz = top - 26;
  for (const k of c.held) {
    const v = held[k]; o.push(`<g class="p-chalk plan-held">${face(c.x + 8, fy, rz, k, 6.6, "hi", "start")}${v ? face(c.x + c.w - 8, fy, rz, short(v, step), 6.6, "hi", "end") : ""}</g>`); rz -= 10.4;
  }
  for (const m of c.does) {
    const state = lamps.on[c.name] && lamps.on[c.name][m];
    o.push(lamp(c.x + 10, rz + 2.3, 2.7, state), `<g class="p-chalk${state === "now" ? " now" : ""}">${face(c.x + 16, fy, rz, m + "( )", 6.6, "hi", "start")}</g>`); rz -= 10.4;
  }
  if (!c.rows) o.push(`<g class="p-chalk plan-held">${face(c.x + 8, fy, rz, "nothing yet", 6.2, "hi", "start")}</g>`);
  return o.join("");
}
// A bar from the child's frame to its parent's, with the words Python uses for it.
function familySvg(c, parent, z, over, D) {
  const { P, face } = D, y = D.wallY, a = c.x + c.w / 2, b = parent.x + parent.w / 2, l = Math.min(a, b), r = Math.max(a, b), o = [];
  const post = (x, from) => S(cylinder(x, y, 1.9, from, over - from, P, 16), { tone: "mid", crease: "none" }) + S(cylinder(x, y, 3.4, from, 2.2, P, 20), { tone: "hi" });
  o.push(post(b, z + parent.h), post(a, z + c.h), S(slabOf({ x: l - 2.6, y: y - 2.2, w: r - l + 5.2, d: 4.4, r: 2 }, over, 4.4, P, 4, 0.6), { tone: "hi" }));
  const text = `${c.name} is a kind of ${parent.name}`, size = Math.min(6.4, (r - l - 12) / (text.length * TXT)), tag = wide(text, size) + 10, x = (a + b) / 2;
  if (size > 3.4) o.push(S(slabOf({ x: x - tag / 2, y: y + 2.4, w: tag, d: 1.6, r: 0.8 }, over - 3.6, 11, P, 2, 0.3), { tone: "hi" }), face(x, y + 4, over - 0.6, text, size, "hi"));
  return tint("#f2c740", o.join(""));
}
function robotSvg(b, D) {
  const { P, face, disc } = D, x = b.x, y = b.y, z = b.z, half = b.w / 2, o = [], bz = z + 4, F = y + 10;
  for (const dx of [-half * 0.55, half * 0.55]) o.push(S(cylinder(x + dx, y + 1, 5, z, 1.8, P, 24), { tone: "mid" }), S(cylinder(x + dx, y + 1, 3.2, z + 1.8, 2.4, P, 20), { tone: "mid" }));
  // arms: a shoulder and a hand on each side
  for (const s of [-1, 1]) o.push(S(slabOf({ x: x + s * (half + 2.4) - 2.4, y: y - 4, w: 4.8, d: 8, r: 2 }, bz + b.body - 22, 16, P, 3, 0.6), { tone: "mid" }), S(cylinder(x + s * (half + 2.4), y, 3, bz + b.body - 26, 4, P, 18), { tone: "hi" }));
  const body = { x: x - half, y: y - 9, w: b.w, d: 19, r: 3 };
  o.push(S(slabOf(body, bz, b.body, P, 4, 0.9), { tone: "hi", crease: "lo", lit: b.lit || b.self, inner: Ln(sideSeam(body, bz + 2.6, P, 4) + sideSeam(body, bz + b.body - 10.4, P, 4), { tone: "faint" }) }));
  o.push(Dt(corners(body, 3).map(([a, c]) => iso([a, c, bz + b.body], P)), { size: 0.45 }), face(x, F, bz + b.body - 8, b.name, 6.4, "hi"));
  b.cells.forEach((c, k) => {
    const rz = bz + b.body - 21.4 - k * 10.4, pl = { x: x + half - 4 - c.w, y: F, w: c.w, d: 1.3, r: 1 };
    o.push(face(x - half + 5, F, rz + 1.6, c.key, 6.2, "mid", "start"), tint(c.kind === "bot" ? "#d5dae2" : KIND[c.kind] || KIND.none, S(slabOf(pl, rz - 0.6, 9, P, 2, 0.3), { tone: "hi", crease: "lo", lit: b.fresh && b.fresh.includes(c.key) }) + face(pl.x + c.w / 2, F + 1.3, rz + 1.6, c.t, 6.6)));
  });
  if (!b.cells.length) o.push(face(x, F, bz + 4, "empty", 6, "mid"));
  // head
  const hz = bz + b.body, head = { x: x - 15, y: y - 8, w: 30, d: 16, r: 5 };
  o.push(S(cylinder(x, y, 5, hz, 2.6, P, 24), { tone: "mid" }));
  for (const s of [-1, 1]) o.push(S(slabOf({ x: x + s * 16.4 - 1.6, y: y - 3, w: 3.2, d: 6, r: 1.2 }, hz + 6.4, 6.4, P, 2, 0.3), { tone: "mid" }));
  o.push(S(slabOf(head, hz + 2.6, 16, P, 5, 1.2), { tone: "hi", crease: "lo", lit: b.lit || b.self }));
  o.push(tint("#1b2230", S(slabOf({ x: x - 11.5, y: y + 8, w: 23, d: 0.9, r: 3 }, hz + 5.4, 10.4, P, 4, 0), { tone: "hi", crease: "none" })));
  o.push(`<g class="bot-face" data-self="${!!b.self}">${[-5, 5].map((dx) => `<path d="${disc(x + dx, y + 8.9, hz + 11.4, 2.1)}"/>`).join("")}<path class="smile" d="${pathOf([-4, -2, 0, 2, 4].map((dx) => iso([x + dx, y + 8.9, hz + 7.4 + (dx * dx) / 11], P)))}"/></g>`);
  o.push(S(cylinder(x, y, 0.9, hz + 18.6, 5, P, 10), { tone: "mid", crease: "none" }), tint(b.self ? "#ffd84a" : "#c9d1db", S(cylinder(x, y, 2.5, hz + 23.6, 3.4, P, 18), { tone: "hi", lit: b.self })));
  return tint(b.color, o.join(""));
}
// A cord from the plate that names an object to the object itself.
function linkSvg(from, to, cell, D) {
  const { P } = D, c = from.cells[cell], rz = from.z + 4 + from.body - 22 - cell * 10.4, s = to.x > from.x ? 1 : -1, f = (n) => n.toFixed(1);
  const a = iso([from.x + from.w / 2 - 4 - c.w / 2, from.y + 11.3, rz], P), b = iso([to.x - s * (to.w / 2 - 6), to.y + 10, to.z + 6.4], P), low = Math.max(a[1], b[1]) + 13;
  const d = `M${f(a[0])} ${f(a[1])}C${f(a[0] + s * 4)} ${f(low + 3)} ${f(b[0] - s * 14)} ${f(low + 5)} ${f(b[0])} ${f(b[1])}`;
  return `<g class="bot-link" style="--c:${to.color}"><path class="under" d="${d}"/><path d="${d}"/><circle cx="${f(a[0])}" cy="${f(a[1])}" r="2.4"/><circle cx="${f(b[0])}" cy="${f(b[1])}" r="2.4"/></g>`;
}
// One sentence for the moment a method starts: whose turn it is, and where Python found the steps.
function planNote(steps, i, wall) {
  const s = steps[i], was = steps[i - 1], top = s.f[s.f.length - 1];
  if (!wall || s.e !== "line" || !top.q || !top.v.self || (was && was.e === "line" && was.f.length >= s.f.length)) return "";
  if (was && was.f.length >= s.f.length && was.f[s.f.length - 1].n === top.n && was.f.length > s.f.length) return "";
  const [owner, method] = top.q.split("."), kind = (deref(top.v.self, s) || [])[1], under = s.f[s.f.length - 2];
  const tag = under && Object.entries(under.v).find(([n, v]) => v[0] === "r" && v[1] === top.v.self[1]), who = tag ? (tag[0] === "self" ? "the same object as before" : `\`${tag[0]}\``) : method === "__init__" ? `the new \`${kind}\`` : `this \`${kind}\``;
  const missed = [];
  for (let c = wall.of(kind); c && c.name !== owner; c = wall.of(c.base)) if (!c.does.includes(method)) missed.push(c.name);
  return `\`self\` is ${who}.${missed.length ? ` \`${missed.join("` and `")}\` ${missed.length > 1 ? "have" : "has"} no \`${method}\`, so Python looked further up and found it in \`${owner}\`.` : ""}`;
}
