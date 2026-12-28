// Instruments for the DSA bench. Runs in the page after the anatomy kit (kitScript), so the kit's
// functions (slabOf, cylinder, solidSvg, …) are in scope. Everything here is wrapped by the build
// in one block, so these names never collide with the kit's own.

// ---------- trace values ----------
const deref = (v, step) => (v && v[0] === "r" ? step.h[v[1]] : null);
const isNum = (v) => v && (v[0] === "i" || v[0] === "f" || v[0] === "b");
const numOf = (v, step) => {
  if (!v) return NaN;
  if (v[0] === "i" || v[0] === "f") return v[1];
  if (v[0] === "b") return v[1] ? 1 : 0;
  const e = deref(v, step);
  if (e && e[0] === "tuple" && e[1].length && isNum(e[1][0])) return numOf(e[1][0], step);
  return NaN;
};
function pyRepr(v, step, depth = 0, seen = new Set()) {
  if (!v) return "?";
  switch (v[0]) {
    case "N": return "None";
    case "b": return v[1] ? "True" : "False";
    case "i": return String(v[1]);
    case "f": return Number.isInteger(v[1]) ? v[1].toFixed(1) : String(+v[1].toPrecision(6));
    case "s": return depth === 0 && false ? v[1] : "'" + v[1] + "'";
  }
  const e = deref(v, step);
  if (!e) return "…";
  if (seen.has(v[1]) || depth > 3) return "…";
  seen = new Set(seen).add(v[1]);
  const r = (x) => pyRepr(x, step, depth + 1, seen);
  switch (e[0]) {
    case "list": return "[" + e[1].map(r).join(", ") + "]";
    case "tuple": return "(" + e[1].map(r).join(", ") + (e[1].length === 1 ? ",)" : ")");
    case "set": return e[1].length ? "{" + e[1].map(r).join(", ") + "}" : "set()";
    case "deque": return "deque([" + e[1].map(r).join(", ") + "])";
    case "dict": return "{" + e[1].map(([k, x]) => r(k) + ": " + r(x)).join(", ") + "}";
    case "obj": {
      const f = Object.entries(e[2]);
      return e[1] + "(" + f.map(([k, x]) => k + "=" + r(x)).join(", ") + ")";
    }
  }
  return "…";
}
// Short text for a value printed on a part.
function label(v, step) {
  if (!v) return "";
  if (v[0] === "s") return v[1].length > 9 ? v[1].slice(0, 8) + "…" : v[1];
  if (v[0] === "f") return String(+v[1].toFixed(2));
  if (v[0] === "N") return "None";
  if (v[0] === "r") {
    const e = deref(v, step);
    if (e && e[0] === "tuple") return e[1].map((x) => label(x, step)).join(",");
    if (e && e[0] === "obj") return e[1];
    const text = pyRepr(v, step);
    return text.length > 9 ? text.slice(0, 8) + "…" : text;
  }
  return pyRepr(v, step);
}
// Python scoping: the innermost frame, then module globals.
function lookup(step, name) {
  if (name.includes("=")) {
    const [inner, outer] = name.split("=");
    return lookup(step, inner) || lookup(step, outer);
  }
  const f = step.f;
  if (!f.length) return null;
  const top = f[f.length - 1];
  if (name in top.v) return { v: top.v[name], frame: f.length - 1 };
  if (name in f[0].v) return { v: f[0].v[name], frame: 0 };
  return null;
}
const varIn = (step, frame, name) => (step.f[frame] && name in step.f[frame].v ? step.f[frame].v[name] : undefined);
function seqOf(v, step) {
  if (!v) return null;
  if (v[0] === "s") return [...v[1]].slice(0, 32).map((ch) => ["s", ch]);
  const e = deref(v, step);
  if (e && (e[0] === "list" || e[0] === "tuple" || e[0] === "deque" || e[0] === "set")) return e[1];
  if (e && e[0] === "dict") return e[1].map((p) => p[0]);
  return null;
}
const identOf = (v) => (v && v[0] === "r" ? "r" + v[1] : JSON.stringify(v));

// Stable keys for the items of a sequence across steps, so blocks glide instead of jumping.
function sequenceKeys(seqs) {
  let counter = 0, prev = null, prevKeys = null;
  return seqs.map((items) => {
    if (!items) return null;
    const idents = items.map(identOf);
    const keys = new Array(items.length);
    const fresh = new Array(items.length).fill(false);
    if (prev) {
      const pool = new Map();
      prev.forEach((id, index) => { if (!pool.has(id)) pool.set(id, []); pool.get(id).push(index); });
      idents.forEach((id, index) => {
        const list = pool.get(id);
        if (list && list.length) {
          const at = list.indexOf(index) >= 0 ? index : list[0];
          list.splice(list.indexOf(at), 1);
          keys[index] = prevKeys[at];
        }
      });
    }
    for (let index = 0; index < keys.length; index++) if (keys[index] === undefined) { keys[index] = "k" + counter++; fresh[index] = true; }
    const moved = prev ? keys.map((key, index) => !fresh[index] && prevKeys.indexOf(key) !== index) : keys.map(() => false);
    prev = idents; prevKeys = keys;
    return { keys, fresh, moved };
  });
}

// A simple, deterministic teaching hash (CPython randomises string hashes per run).
function teachHash(v, step) {
  if (!v) return 0;
  if (v[0] === "i") return v[1];
  if (v[0] === "b") return v[1] ? 1 : 0;
  if (v[0] === "f") return Math.floor(v[1] * 7919);
  if (v[0] === "N") return 0;
  let text = v[0] === "s" ? v[1] : pyRepr(v, step);
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 2147483647;
  return h;
}

// ---------- drawing helpers ----------
const { S, M: Mt, MAT, bench: benchPlate, cast } = look({ solidSvg, lineSvg, dotsSvg, faceTextSvg, circleRing, ringOf, pathOf, iso, haloOf, corners, depthOf, cylinder, slabOf, sideSeam, insetPlan, lineOnTop, planOutline, topMatrix }); // look.mjs: the bench, the materials and the lamp
const Ln = (d, o) => lineSvg(d, o);
const Dt = (pts, o) => dotsSvg(pts, o);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const fitText = (text, room, max) => Math.max(2.6, Math.min(max, room / Math.max(1, String(text).length * 0.62)));
// A camera that fills a 640-wide card: the card's height follows the instrument's own shape.
function fitBox(points, { pad = 12, azimuth = 45, elevation = 30, min = 170, max = 380, width = 640 } = {}) {
  const unit = fitProjection(points, 1000, 1000, { pad: 0, azimuth, elevation });
  const flat = points.map((p) => iso(p, unit));
  const w = Math.max(...flat.map((p) => p[0])) - Math.min(...flat.map((p) => p[0]));
  const h = Math.max(...flat.map((p) => p[1])) - Math.min(...flat.map((p) => p[1]));
  const height = Math.round(Math.max(min, Math.min(max, ((width - pad * 2) * h) / w + pad * 2)));
  return { P: fitProjection(points, width, height, { pad, azimuth, elevation }), height };
}
// ---------- colour ----------
// Colour means something: numbers run from cool (small) to warm (big), so sorting turns noise into a smooth sweep;
// other items keep one colour each, so the eye can follow them; kinds of value match the code's own colours.
const HEAT = [[84, 132, 246], [34, 178, 196], [70, 196, 118], [232, 200, 52], [246, 146, 54], [236, 84, 92]];
const ITEMS = ["#f0605f", "#f79a3b", "#e3c235", "#58c27a", "#2fb5c4", "#6b8df5", "#a879ee", "#ee79b3"];
const KIND = { num: "#f58d4e", str: "#6cc36a", long: "#6cc36a", bool: "#b583ee", none: "#8d93a1", list: "#4d9cf0", dict: "#ee7aa8", obj: "#2db5a6", grid: "#4d9cf0", tag: "#f2c740", call: "#a879ee" };
function heat(t) {
  const x = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0.5)) * (HEAT.length - 1), k = Math.min(HEAT.length - 2, Math.floor(x)), f = x - k;
  return `rgb(${HEAT[k].map((v, i) => Math.round(v + (HEAT[k + 1][i] - v) * f)).join(" ")})`;
}
function itemColor(text) {
  let h = 7;
  for (const ch of String(text)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ITEMS[(h ^ (h >>> 5)) % ITEMS.length];
}
// One colour rule for a machine: heat if everything on it is a number, otherwise a colour per item.
function colorsFor(texts) {
  const nums = texts.map(Number), all = texts.length && texts.every((t) => t !== "" && t !== "None" && Number.isFinite(Number(t)));
  if (!all) return itemColor;
  const lo = Math.min(...nums), hi = Math.max(...nums);
  return (t) => heat(hi === lo ? 0.5 : (Number(t) - lo) / (hi - lo));
}
const tint = (c, svg) => (c ? `<g class="col" style="--c:${c}">${svg}</g>` : svg);
const alphaWrap = (a, svg) => (a >= 0.995 ? svg : a <= 0.01 ? "" : `<g opacity="${a.toFixed(2)}">${svg}</g>`);

// A flag on a post: how every pointer variable is shown. `at` is the post foot.
function flagSvg(at, height, name, P, { lit = false, tone = "mid" } = {}) {
  const [x, y, z] = at;
  const size = 6;
  const w = Math.max(14, name.length * size * 0.64 + 6);
  const out = [];
  out.push(S(cylinder(x, y, 1.3, z, height, P, 14), { tone, crease: "none" }));
  const flag = { x: x + 1.2, y: y - 1, w, d: 2, r: 0.6 };
  out.push(S(slabOf(flag, z + height - 9.5, 9.5, P, 2), { tone: lit ? "hi" : tone, lit, inner: Dt([iso([flag.x + w - 2, flag.y + 2, z + height - 2], P), iso([flag.x + w - 2, flag.y + 2, z + height - 7.5], P)], { size: 0.35 }) }));
  out.push(faceTextSvg(sideMatrix([x + 3.6, y + 1], z + height - 4.75 - size * 0.36, P, "left"), name, { size, tone: lit ? "hi" : "mid" }));
  out.push(S(cylinder(x, y, 1.9, z + height, 1.2, P, 14), { tone }));
  return tint(lit ? "#ffd84a" : itemColor("*" + name), out.join(""));
}

// ---------- instruments ----------
// Each returns { kind, name, title, hint, caption, width, height, P, back, front, frames(i) -> { bodies, extra }, draw(bodies, extra), readout(i), enter, exit }

// 1. Gauge-block rack: a list of values.
function arrayMachine(key, trace, { pointers = [], heap = false } = {}) {
  const name = key.split("=")[0];
  const steps = trace.steps;
  const found = steps.map((s) => lookup(s, key));
  const seqs = steps.map((s, i) => (found[i] ? seqOf(found[i].v, s) : null));
  const N = Math.max(4, Math.min(24, Math.max(0, ...seqs.map((q) => (q ? q.length : 0)))));
  let lo = Infinity, hi = -Infinity;
  seqs.forEach((q, i) => q && q.forEach((v) => { const n = numOf(v, steps[i]); if (Number.isFinite(n)) { lo = Math.min(lo, n); hi = Math.max(hi, n); } }));
  if (!Number.isFinite(lo)) { lo = 0; hi = 1; }
  const keys = sequenceKeys(seqs);
  const pitch = 24, half = (N * pitch) / 2;
  const cx = (i) => -half + pitch * (i + 0.5);
  const heightOf = (v, step) => {
    const n = numOf(v, step);
    if (!Number.isFinite(n)) return 13;
    return hi === lo ? 22 : 9 + 43 * (n - lo) / (hi - lo);
  };
  const used = new Set();
  steps.forEach((s, i) => { if (!found[i]) return; for (const p of pointers) { const v = varIn(s, found[i].frame, p) ?? lookup(s, p)?.v; if (v && v[0] === "i" && v[1] >= -1 && v[1] <= N) used.add(p); } });
  const ptrNames = pointers.filter((p) => used.has(p));
  const pairs = [["lo", "hi"], ["low", "high"], ["left", "right"], ["start", "end"], ["l", "r"]].filter(([a, b]) => ptrNames.includes(a) && ptrNames.includes(b));
  const LANE = 13, lane0 = 31;
  const laneY = (k) => lane0 + LANE * k;
  const PLATE = { x: -half - 24, y: -30, w: N * pitch + 48, d: 64 + LANE * Math.max(1, ptrNames.length), r: 6 };
  const TRAY = { x: -half - 5, y: -16, w: N * pitch + 10, d: 32, r: 2 };
  const STRIP = { x: -half, y: 19, w: N * pitch, d: 8, r: 1 };
  const maxPost = 12;
  const { P, height: H } = fitBox([...boxCorners(PLATE, -13, 0), [PLATE.x, -12, 58], [PLATE.x + PLATE.w, -12, 58], [cx(N - 1) + 30, laneY(ptrNames.length - 1), 6 + maxPost]], { pad: 12, azimuth: 70 });

  const back = [
    benchPlate(PLATE, P, { strip: STRIP, label: heap ? "heapq" : "list" }),
    (() => {
      const t = topTicks(STRIP.x + pitch / 2, STRIP.x + STRIP.w - pitch / 2 + 0.01, pitch, 1, STRIP.y + 0.6, 0.6, [1.6, 1.6], P);
      const mid = topTicks(STRIP.x + pitch, STRIP.x + STRIP.w - pitch + 0.01, pitch, 1, STRIP.y + 0.6, 0.6, [1.1, 1.1], P);
      const nums = Array.from({ length: N }, (_, i) => faceTextSvg(topMatrix([cx(i), STRIP.y + 6.9], 0.6, P), String(i), { size: 5.6, tone: "hi", anchor: "middle" })).join("");
      return Mt("steel", Ln(t.minor + t.major, { tone: "hi" }), Ln(mid.minor + mid.major, { tone: "mid" }), nums);
    })(),
    ...ptrNames.map((_, k) => {
      const rail = { x: -half - 8, y: laneY(k) + 3, w: N * pitch + 16, d: 3, r: 0.8 };
      return Mt("brass", S(slabOf({ x: rail.x - 4, y: rail.y - 3, w: 4, d: 9, r: 1 }, 0, 5, P, 3, 0.4), { tone: "mid" })) + Mt("steel", S(slabOf(rail, 0, 2.4, P, 2, 0.3), { tone: "mid" }), Dt([rail.x + 2, rail.x + rail.w - 2].map((x) => iso([x, rail.y + 1.5, 2.4], P)), { size: 0.4 }));
    }),
    cast([[{ ...TRAY, y: TRAY.y - 3, d: TRAY.d + 5.4 }, 11], ...ptrNames.map((_, k) => [{ x: -half - 12, y: laneY(k), w: N * pitch + 24, d: 9, r: 1 }, 4])], P, { on: PLATE }),
    Mt("slate", S(slabOf(TRAY, 0, 3, P, 4, 0.5), { tone: "mid" }),
      S(slabOf({ x: TRAY.x, y: TRAY.y - 3, w: TRAY.w, d: 3, r: 1 }, 0, 12, P, 3, 0.4), { tone: "mid", inner: Ln(sideSeam({ x: TRAY.x, y: TRAY.y - 3, w: TRAY.w, d: 3, r: 1 }, 9.5, P, 3), { tone: "faint" }) }),
      Dt([TRAY.x + 4, TRAY.x + TRAY.w - 4].map((x) => iso([x, TRAY.y - 1.5, 12], P)), { size: 0.4 })),
    Mt("steel", S(slabOf({ x: TRAY.x - 3, y: TRAY.y - 3, w: 3, d: TRAY.d + 6, r: 1 }, 0, 9, P, 3, 0.4), { tone: "mid" })),
  ].join("");
  const front = [
    Mt("steel", S(slabOf({ x: TRAY.x + TRAY.w, y: TRAY.y - 3, w: 3, d: TRAY.d + 6, r: 1 }, 0, 9, P, 3, 0.4), { tone: "mid" })),
    Mt("steel", S(slabOf({ x: TRAY.x, y: TRAY.y + TRAY.d, w: TRAY.w, d: 2.4, r: 0.8 }, 0, 5, P, 3, 0.4), { tone: "mid" }), Dt(Array.from({ length: N + 1 }, (_, i) => iso([-half + pitch * i, TRAY.y + TRAY.d + 2.4, 2.5], P)), { size: 0.45 })),
  ].join("");
  const laneEnd = (k) => Mt("brass", S(slabOf({ x: half + 8, y: laneY(k), w: 4, d: 9, r: 1 }, 0, 5, P, 3, 0.4), { tone: "mid" }));
  const dividers = Array.from({ length: N + 1 }, (_, i) => Mt("steel", S(slabOf({ x: -half + pitch * i - 0.7, y: TRAY.y, w: 1.4, d: TRAY.d, r: 0.4 }, 3, 4, P, 2), { tone: "lo", crease: "none" })));

  function frames(i) {
    const step = steps[i], q = seqs[i], k = keys[i];
    const bodies = [];
    const frame = found[i] ? found[i].frame : 0;
    const ptr = {};
    for (const p of ptrNames) {
      const v = found[i] ? varIn(step, frame, p) ?? lookup(step, p)?.v : undefined;
      if (v && v[0] === "i" && v[1] >= -1 && v[1] <= N) ptr[p] = v[1];
    }
    let range = null;
    for (const [a, b] of pairs) if (a in ptr && b in ptr) { range = [ptr[a], ptr[b]]; break; }
    if (q) {
      const litMoved = k.moved.filter(Boolean).length <= 2;
      q.slice(0, N).forEach((v, index) => {
        const dim = range ? index < range[0] || index > range[1] : false;
        bodies.push({ key: k.keys[index], x: cx(index), y: 0, z: 3, h: heightOf(v, step), text: label(v, step), lit: (i > 0 && k.fresh[index] && seqs[i - 1]) || (litMoved && k.moved[index]), dim, c: dim ? "var(--dimmed)" : Number.isFinite(numOf(v, step)) ? heat(hi === lo ? 0.5 : (numOf(v, step) - lo) / (hi - lo)) : itemColor(label(v, step)), type: "block" });
      });
    }
    for (const p of ptrNames) {
      if (!(p in ptr)) continue;
      const at = ptr[p];
      const n = ptrNames.indexOf(p);
      const was = i > 0 ? (() => { const v = lookup(steps[i - 1], p); return v && v.v[0] === "i" ? v.v[1] : null; })() : null;
      bodies.push({ key: "p:" + p, x: cx(at), y: laneY(n), z: 0, h: 12, text: p, lit: was !== null && was !== at, type: "ptr" });
    }
    return { bodies, extra: {} };
  }
  function draw(bodies) {
    const blocks = bodies.filter((b) => b.type === "block").sort((a, b) => a.x - b.x);
    const ptrs = bodies.filter((b) => b.type === "ptr").sort((a, b) => a.y - b.y || a.x - b.x);
    const out = [];
    let bi = 0;
    for (let d = 0; d <= N; d++) {
      const edge = -half + pitch * d;
      while (bi < blocks.length && blocks[bi].x < edge) out.push(blockSvg(blocks[bi++]));
      out.push(dividers[d]);
    }
    while (bi < blocks.length) out.push(blockSvg(blocks[bi++]));
    out.push(front);
    ptrNames.forEach((name, k) => {
      for (const p of ptrs.filter((q) => q.text === name)) {
        const y = p.y;
        const car = { x: p.x - 7, y: y + 1.5, w: 14, d: 6, r: 1.2 };
        out.push(alphaWrap(p.a, [
          S(extrude([[p.x - 3, y + 1.6], [p.x + 3, y + 1.6], [p.x, y - 3.4]], 2.4, 0.8, P), { tone: p.lit ? "hi" : "mid", lit: p.lit }),
          Mt("slate", S(slabOf(car, 2.4, 3.6, P, 3, 0.4), { tone: "mid" }), Dt([[p.x - 4.6, y + 4.5], [p.x + 4.6, y + 4.5]].map(([x, yy]) => iso([x, yy, 6], P)), { size: 0.4 })),
          flagSvg([p.x - 4, y + 4.5, 6], p.h, p.text, P, { lit: p.lit }),
        ].join("")));
      }
      out.push(laneEnd(k));
    });
    return out.join("");
  }
  function blockSvg(b) {
    const plan = { x: b.x - 9.5, y: -12, w: 19, d: 24, r: 1.2 };
    const top = b.z + b.h;
    const size = fitText(b.text, 17, 6.2);
    const parts = [
      b.z > 3.5 ? `<path class="iso-halo" d="${haloOf(insetPlan(plan, 2), 3, 0.1, P)}" style="filter:blur(4px)"/>` : "",
      S(slabOf(plan, b.z, b.h, P, 3, 0.5), { tone: b.dim ? "lo" : "hi", crease: b.dim ? "faint" : "lo", lit: b.lit && !b.dim, inner: Ln(sideSeam(plan, b.z + 2.2, P, 3), { tone: "faint" }) }),
      Ln(planOutline(insetPlan(plan, 2.4), top, P, 3), { tone: "faint" }),
      faceTextSvg(sideMatrix([b.x, plan.y + plan.d], top - Math.min(b.h / 2 + size * 0.36, 3 + size * 0.72), P, "left"), b.text, { size, tone: b.dim ? "lo" : "hi", anchor: "middle" }),
    ];
    return alphaWrap(b.a, tint(b.c, parts.join("")));
  }
  function readout(i) {
    const q = seqs[i];
    if (!q) return `${name} not defined yet`;
    const { bodies } = frames(i);
    const p = bodies.filter((b) => b.type === "ptr").map((b) => `${b.text}=${Math.round((b.x + half) / pitch - 0.5)}`);
    return [`len(${name}) = ${q.length}`, ...p].join(" · ");
  }
  return {
    kind: "array", name, title: heap ? `${name} as a list` : `${name} · list`, P, width: 640, height: H, back, draw, frames, readout,
    enter: { z: 34 }, exit: { z: 34 },
    hint: ptrNames.length ? "carriages are index variables" : "blocks stand as tall as their value",
    caption: "Gauge-block rack: one slot per index, each block as tall as its value, cool colours for small numbers and warm for big ones. Carriages on the front rail are index variables; dimmed blocks are outside the active range; the lit block just changed.",
  };
}

// 2. Weight stack: a stack, or the call stack.
function stackMachine(key, trace, { calls = false } = {}) {
  const name = key.split("=")[0];
  const steps = trace.steps;
  let seqs, keys, labels;
  if (calls) {
    const ids = [];
    let counter = 0;
    keys = []; labels = [];
    steps.forEach((s, i) => {
      const prev = i > 0 ? steps[i - 1] : null;
      const fr = s.f.slice(1);
      const k = fr.map((f, d) => {
        const pf = prev ? prev.f[d + 1] : null;
        const returned = prev && prev.e === "return" && prev.f.length - 1 === d + 1;
        if (pf && pf.n === f.n && ids[d] && !returned) return ids[d];
        return (ids[d] = "c" + counter++);
      });
      ids.length = fr.length;
      keys.push({ keys: k, fresh: k.map(() => false), moved: k.map(() => false) });
      labels.push(fr.map((f, d) => {
        const args = Object.entries(f.v).filter(([, v]) => v[0] !== "r" || ["list", "tuple"].includes(deref(v, s)?.[0])).slice(0, 2)
          .map(([n, v]) => (v[0] === "r" ? `${n}[${deref(v, s)[1].length}]` : `${n}=${label(v, s)}`));
        let text = `${f.n}(${args.join(", ")})`;
        if ("r" in f) text += " → " + label(f.r, s);
        return text;
      }));
    });
    seqs = labels;
  } else {
    seqs = steps.map((s) => { const f = lookup(s, key); return f ? seqOf(f.v, s) : null; });
    keys = sequenceKeys(seqs);
  }
  const cap = Math.max(4, Math.min(14, Math.max(0, ...seqs.map((q) => (q ? q.length : 0)))));
  const W = calls ? 112 : 66, pitch = 10, T = 9;
  const PL = { x: -W / 2, y: -15, w: W, d: 30, r: 2 };
  const BASE = { x: -W / 2 - 30, y: -32, w: W + 60, d: 64, r: 6 };
  const rodX = [-W / 2 + 11, W / 2 - 11];
  const topZ = 14 + cap * pitch + 16;
  const colL = { x: -W / 2 - 15, y: -6, w: 8, d: 12, r: 1.5 }, colR = { x: W / 2 + 7, y: -6, w: 8, d: 12, r: 1.5 };
  const { P, height: H } = fitBox([...boxCorners(BASE, -13, 0), ...boxCorners({ x: -W / 2 - 16, y: -16, w: W + 32, d: 32 }, 0, topZ + 10), [0, 0, topZ + 16]], { pad: 12, azimuth: 62, max: calls ? 330 : 360 });
  const back = [
    benchPlate(BASE, P, { label: calls ? "calls" : "stack" }),
    cast([[{ x: -W / 2 - 6, y: -20, w: W + 12, d: 40, r: 2 }, 6], [colL, topZ], [colR, topZ]], P, { on: BASE }),
    Mt("walnut", S(slabOf({ x: -W / 2 - 6, y: -20, w: W + 12, d: 40, r: 2 }, 0, 4, P, 4, 0.6), { tone: "mid" })),
    cast([[colL, topZ * 0.5], ...rodX.map((x) => [[x, 0, 2.2], topZ * 0.4])], P, { on: { x: -W / 2 - 6, y: -20, w: W + 12, d: 40 }, z: 4 }),
    Mt("slate", S(slabOf(colL, 0, topZ, P, 3, 0.5), { tone: "mid", inner: Ln(sideSeam(colL, 14, P, 3) + sideSeam(colL, topZ - 10, P, 3), { tone: "faint" }) })),
    Mt("steel", rodX.map((x) => S(cylinder(x, 0, 2.2, 4, topZ - 4, P, 18), { tone: "mid", crease: "none", lamp: 1 }))),
    Mt("rubber", S(cylinder(0, 0, 4.6, 4, 7, P, 22), { tone: "hi" })),
  ].join("");
  const scale = (() => {
    const t = [];
    for (let k = 0; k <= cap; k++) {
      const z = 4 + k * pitch;
      t.push(segment([colR.x + colR.w, colR.y + 3, z], [colR.x + colR.w, colR.y + (k % 5 === 0 ? 9 : 6.5), z], P));
    }
    return Ln(t.join(""), { tone: "lo" });
  })();
  const front = (count) => [
    Mt("steel", rodX.map((x) => S(cylinder(x, 0, 2.2, 4 + count * pitch, topZ - 4 - count * pitch, P, 18), { tone: "mid", crease: "none", lamp: 1 }))),
    `<g class="col slate" style="--c:${MAT.slate}">`, S(slabOf({ x: -W / 2 - 15, y: -7, w: W + 30, d: 14, r: 2 }, topZ, 7, P, 4, 0.6), { tone: "mid", inner: Ln(sideSeam({ x: -W / 2 - 15, y: -7, w: W + 30, d: 14, r: 2 }, topZ + 3.5, P, 4), { tone: "faint" }) }),
    Mt("brass", rodX.map((x) => S(cylinder(x, 0, 3.4, topZ + 7, 2.2, P, 6), { tone: "mid" })), S(cylinder(0, 0, 4.4, topZ + 7, 1.4, P, 24), { tone: "mid" }), S(cylinder(0, 0, 3.4, topZ + 8.4, 6, P, 24, 0.5), { tone: "mid", inner: Ln(knurl(0, 0, 3.4, topZ + 9, topZ + 13.6, 16, P), { tone: "lo" }) })),
    S(slabOf(colR, 0, topZ, P, 3, 0.5), { tone: "mid", inner: Ln(sideSeam(colR, 14, P, 3) + sideSeam(colR, topZ - 10, P, 3), { tone: "faint" }) }),
    scale, "</g>",
  ].join("");
  function frames(i) {
    const q = seqs[i], k = keys[i], step = steps[i];
    const bodies = [];
    if (q) q.slice(0, cap).forEach((v, index) => {
      bodies.push({ key: k.keys[index], x: 0, y: 0, z: 4 + index * pitch, h: T, text: calls ? v : label(v, step), lit: index === q.length - 1, type: "plate" });
    });
    return { bodies, extra: { count: q ? Math.min(q.length, cap) : 0 } };
  }
  function draw(bodies, extra) {
    const out = [];
    const plates = [...bodies].sort((a, b) => a.z - b.z);
    for (const b of plates) {
      const size = fitText(b.text, W - 24, 6.6);
      out.push(alphaWrap(b.a, tint(calls ? ITEMS[Math.round((b.z - 4) / pitch + 4) % ITEMS.length] : itemColor(b.text), [
        S(slabOf(PL, b.z, b.h, P, 4, 0.6), { tone: "hi", crease: "lo", lit: b.lit, inner: Ln(sideSeam(PL, b.z + 1.6, P, 4), { tone: "faint" }) }),
        Ln(rodX.map((x) => ring(x, 0, 3.2, b.z + b.h, P, 18)).join(""), { tone: "lo" }),
        Mt("brass", S(slabOf({ x: W / 2 - 15, y: PL.y + PL.d, w: 10, d: 1.2, r: 0.4 }, b.z + 2.7, 3.6, P, 2), { tone: "mid", crease: "none" })),
        faceTextSvg(sideMatrix([-W / 2 + 6, PL.y + PL.d], b.z + b.h / 2 - size * 0.36, P, "left"), b.text, { size, tone: "hi" }),
      ].join(""))));
    }
    let count = 0; for (const b of plates) if (b.a > 0.5) count = Math.max(count, Math.round((b.z - 4) / pitch) + 1);
    out.push(front(Math.min(count, cap)));
    return out.join("");
  }
  function readout(i) {
    const q = seqs[i];
    if (!q) return `${name} not defined yet`;
    if (calls) return q.length ? `depth ${q.length} · running ${q[q.length - 1].split("(")[0]}` : "no calls running";
    return q.length ? `${q.length} on ${name} · top ${label(q[q.length - 1], steps[i])}` : `${name} is empty`;
  }
  return {
    kind: calls ? "calls" : "stack", name, title: calls ? "call stack" : `${name} · stack`, P, width: 640, height: H, back, draw, frames, readout,
    enter: { z: 46 }, exit: { z: 46 },
    hint: calls ? "one plate per running call" : "push drops a plate · pop lifts it",
    caption: calls
      ? "Call stack as a weight stack: each running function call is a plate holding its own arguments. A call drops a plate on top; when it returns (→ value) the plate lifts off and the one below carries on."
      : "Weight stack: append drops a plate on the guide rods, pop lifts the top plate off. Only the lit top plate can be reached: last in, first out.",
  };
}

// 3. Roller conveyor: a queue / deque. Index 0 (the front) is at the exit end.
function queueMachine(key, trace) {
  const name = key.split("=")[0];
  const steps = trace.steps;
  const seqs = steps.map((s) => { const f = lookup(s, key); return f ? seqOf(f.v, s) : null; });
  const keys = sequenceKeys(seqs);
  const N = Math.max(5, Math.min(14, Math.max(0, ...seqs.map((q) => (q ? q.length : 0))) + 1));
  const pitch = 28, half = (N * pitch) / 2, Z = 14;
  const cx = (i) => half - pitch * (i + 0.5);
  const BASE = { x: -half - 34, y: -34, w: N * pitch + 68, d: 66, r: 6 };
  const railB = { x: -half - 6, y: -18, w: N * pitch + 12, d: 3, r: 0.8 }, railF = { x: -half - 6, y: 15, w: N * pitch + 12, d: 3, r: 0.8 };
  const { P, height: H } = fitBox([...boxCorners(BASE, -13, 0), [-half, 0, Z + 40], [half, 0, Z + 40], [half + 40, 0, Z + 20]], { pad: 12, azimuth: 70 });
  const legs = [-half + 6, half - 6].flatMap((x) => [[x, -16.5], [x, 16.5]]);
  const back = [
    benchPlate(BASE, P, { label: "deque" }),
    cast([[{ x: railB.x, y: railB.y, w: railB.w + 11, d: 36, r: 1 }, 10, Z - 2], ...legs.map(([x, y]) => [{ x: x - 3, y: y - 2, w: 6, d: 4, r: 1 }, Z])], P, { on: BASE }),
    Mt("steel", legs.map(([x, y]) => S(slabOf({ x: x - 5, y: y - 4, w: 10, d: 8, r: 1.4 }, 0, 1.2, P, 2), { tone: "mid" }))),
    Mt("steel", legs.filter(([, y]) => y < 0).map(([x, y]) => S(slabOf({ x: x - 3, y: y - 2, w: 6, d: 4, r: 1 }, 0, Z - 2, P, 2), { tone: "mid" }))),
    Mt("slate", S(slabOf(railB, Z - 2, 8, P, 2, 0.4), { tone: "mid", inner: Ln(sideSeam(railB, Z + 2, P, 2), { tone: "faint" }) })),
    ...Array.from({ length: Math.floor((N * pitch + 4) / 7) }, (_, r) => {
      const x = -half - 2 + r * 7;
      return Mt("steel", S(slabOf({ x, y: -15, w: 3.4, d: 30, r: 1.6 }, Z - 1.5, 2.4, P, 4), { tone: "mid", crease: "none", lamp: 1 }));
    }),
  ].join("");
  const front = [
    Mt("slate", S(slabOf(railF, Z - 2, 8, P, 2, 0.4), { tone: "mid", inner: Ln(sideSeam(railF, Z + 2, P, 2), { tone: "faint" }) }),
    Dt(Array.from({ length: Math.floor((N * pitch + 4) / 7) }, (_, r) => iso([-half - 0.3 + r * 7, railF.y + railF.d, Z + 0.4], P)), { size: 0.4 })),
    Mt("steel", legs.filter(([, y]) => y > 0).map(([x, y]) => S(slabOf({ x: x - 3, y: y - 1, w: 6, d: 4, r: 1 }, 0, Z - 2, P, 2), { tone: "mid" }))),
    Mt("red", S(slabOf({ x: half + 6, y: -18, w: 5, d: 36, r: 1 }, Z - 2, 18, P, 3, 0.4), { tone: "mid", inner: Ln(sideSeam({ x: half + 6, y: -18, w: 5, d: 36, r: 1 }, Z + 12.5, P, 3), { tone: "faint" }) })),
    Mt("brass", S(cylinder(half + 8.5, 0, 3, Z + 16, 4, P, 20, 0.4), { tone: "mid", inner: Ln(knurl(half + 8.5, 0, 3, Z + 16.4, Z + 19.4, 14, P), { tone: "lo" }) })),
  ].join("");
  function frames(i) {
    const q = seqs[i], k = keys[i], step = steps[i];
    const bodies = [];
    if (q) q.slice(0, N).forEach((v, index) => bodies.push({ key: k.keys[index], x: cx(index), y: 0, z: Z + 0.5, h: 17, text: label(v, step), lit: index === 0, type: "crate" }));
    return { bodies, extra: {} };
  }
  function draw(bodies) {
    return [...bodies].sort((a, b) => a.x - b.x).map((b) => {
      const plan = { x: b.x - 11, y: -11, w: 22, d: 22, r: 1 };
      const size = fitText(b.text, 19, 6);
      return alphaWrap(b.a, tint(itemColor(b.text), [
        S(slabOf(plan, b.z, b.h, P, 2, 0.5), { tone: "hi", crease: "lo", lit: b.lit, inner: Ln(sideSeam(plan, b.z + b.h - 3, P, 2), { tone: "faint" }) }),
        Ln(lineOnTop([b.x - 11, 0], [b.x + 11, 0], b.z + b.h, P), { tone: "faint" }),
        faceTextSvg(sideMatrix([b.x, plan.y + plan.d], b.z + b.h / 2 - size * 0.36 + 0.6, P, "left"), b.text, { size, tone: "hi", anchor: "middle" }),
      ].join("")));
    }).join("") + front;
  }
  function readout(i) {
    const q = seqs[i];
    if (!q) return `${name} not defined yet`;
    return q.length ? `${q.length} waiting · front ${label(q[0], steps[i])} · back ${label(q[q.length - 1], steps[i])}` : `${name} is empty`;
  }
  return {
    kind: "queue", name, title: `${name} · queue`, P, width: 640, height: H, back, draw, frames, readout,
    enter: { x: -44 }, exit: { x: 44, z: 6 },
    hint: "joins at the left · leaves at the right",
    caption: "Roller conveyor: append puts a crate on at the back (left), popleft takes the lit front crate off at the stop (right). First in, first out.",
  };
}

// 4. Card-file cabinet: a dict or a set, one drawer per hash bucket.
function hashMachine(key, trace) {
  const name = key.split("=")[0];
  const steps = trace.steps;
  const entries = steps.map((s) => {
    const f = lookup(s, key);
    if (!f) return null;
    const e = deref(f.v, s);
    if (!e) return null;
    if (e[0] === "dict") return e[1].map(([k, v]) => ({ k, v }));
    if (e[0] === "set") return e[1].map((k) => ({ k }));
    if (e[0] === "list") return e[1].map((k) => ({ k }));
    return null;
  });
  const most = Math.max(1, ...entries.map((q) => (q ? q.length : 0)));
  const B = most <= 5 ? 8 : most <= 10 ? 16 : most <= 21 ? 32 : 64;
  const shown = Math.min(B, 16);
  const bucketOf = (k, s) => ((teachHash(k, s) % B) + B) % B % shown;
  let chainMax = 1;
  const layout = entries.map((q, i) => {
    if (!q) return null;
    const chains = Array.from({ length: shown }, () => []);
    q.forEach((entry) => chains[bucketOf(entry.k, steps[i])].push(entry));
    chainMax = Math.max(chainMax, ...chains.map((c) => c.length));
    return chains;
  });
  chainMax = Math.min(chainMax, 5);
  const longest = Math.max(1, ...entries.flatMap((q, i) => (q || []).map((e) => (label(e.k, steps[i]) + (e.v ? ":" + label(e.v, steps[i]) : "")).length)));
  const cols = Math.min(shown, 8), rows = Math.ceil(shown / cols);
  const pitch = Math.max(30, Math.min(52, 12 + longest * 4.2));
  const half = (cols * pitch) / 2;
  const depth = 10 + chainMax * 9;
  const rowGap = depth + 34;
  const cx = (b) => -half + pitch * ((b % cols) + 0.5);
  const oy = (b) => Math.floor(b / cols) * rowGap;
  const y0 = -((rows - 1) * rowGap + depth) / 2;
  const BASE = { x: -half - 24, y: y0 - 22, w: cols * pitch + 48, d: (rows - 1) * rowGap + depth + 52, r: 6 };
  const tall = 30 + chainMax * 9;
  const { P, height: H } = fitBox([...boxCorners(BASE, -13, 0), [-half, y0, tall + 4], [half, y0, tall + 4]], { pad: 12, azimuth: 66, max: 400 });
  const rowParts = (r) => {
    const y = y0 + r * rowGap;
    const strip = { x: -half, y: y + depth + 7, w: cols * pitch, d: 8, r: 1 };
    const floor = { x: -half - 3, y: y - 2, w: cols * pitch + 6, d: depth + 4, r: 2 };
    const backWall = { x: -half - 3, y: y - 5, w: cols * pitch + 6, d: 3, r: 1 };
    const lip = { x: -half - 3, y: y + depth + 2, w: cols * pitch + 6, d: 2.4, r: 0.8 };
    const back = [
      `<g class="col" style="--c:${MAT.steel}">`, S(slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }),
      Array.from({ length: cols }, (_, c) => r * cols + c).filter((b) => b < shown).map((b) => faceTextSvg(topMatrix([cx(b), strip.y + 6.1], 0.6, P), String(b), { size: 6, tone: "hi", anchor: "middle" })).join(""),
      Dt([iso([strip.x + 2, strip.y + 4, 0.6], P), iso([strip.x + strip.w - 2, strip.y + 4, 0.6], P)], { size: 0.45 }), "</g>",
      cast([[floor, 10], [backWall, r === 0 ? tall : 10]], P, { on: BASE }), Mt("walnut", S(slabOf(floor, 0, 3, P, 4, 0.5), { tone: "mid" })),
      (r === 0 ? Mt("walnut", S(slabOf(backWall, 0, tall, P, 3, 0.5), { tone: "mid" }), Mt("slate", S(slabOf({ x: backWall.x + 4, y: backWall.y + backWall.d, w: backWall.w - 8, d: 0.6, r: 1 }, 14, tall - 18, P, 2), { tone: "mid" }), `<g class="p-chalk">${faceTextSvg(sideMatrix([backWall.x + 14, backWall.y + backWall.d + 0.6], tall - 13.5, P, "left"), `drawer = hash(key) % ${B}`, { size: 9, tone: "hi" })}</g>`), Mt("brass", Dt([[2, 4], [backWall.w - 2, 4], [2, tall - 2.4], [backWall.w - 2, tall - 2.4]].map(([a, z]) => iso([backWall.x + a, backWall.y + backWall.d, z], P)), { size: 0.6 }))) : Mt("walnut", S(slabOf(backWall, 0, 10, P, 3, 0.5), { tone: "mid" }))),
    ].join("");
    const wall = (c) => Mt("wood", S(slabOf({ x: -half + pitch * c - 1, y: y - 2, w: 2, d: depth + 4, r: 0.6 }, 3, 8, P, 2, 0.3), { tone: "mid" }));
    const front = Mt("wood", S(slabOf(lip, 0, 6, P, 3, 0.4), { tone: "mid", inner: Ln(sideSeam(lip, 3, P, 3), { tone: "faint" }) })) + Mt("brass", Array.from({ length: cols }, (_, c) => S(slabOf({ x: -half + pitch * (c + 0.5) - 5, y: lip.y + lip.d, w: 10, d: 1.2, r: 0.4 }, 1.4, 3.4, P, 2), { tone: "mid", crease: "none" })));
    return { back, wall, front, y };
  };
  const ROWS = Array.from({ length: rows }, (_, r) => rowParts(r));
  const back = benchPlate(BASE, P, { label: B > shown ? `${B}→${shown}` : `${B} slots` });
  function frames(i) {
    const chains = layout[i], step = steps[i];
    const bodies = [];
    if (!chains) return { bodies, extra: {} };
    const prev = i > 0 && entries[i - 1] ? new Map(entries[i - 1].map((e) => [identOf(e.k), e.v ? identOf(e.v) : ""])) : null;
    chains.forEach((chain, b) => chain.slice(0, chainMax).forEach((e, k) => {
      const id = identOf(e.k);
      const changed = prev && (!prev.has(id) || prev.get(id) !== (e.v ? identOf(e.v) : ""));
      const n = Math.min(chain.length, chainMax);
      bodies.push({ key: "h" + id, x: cx(b), y: y0 + oy(b) + 3 + k * 9, z: 3, h: 19 + (n - 1 - k) * 9, text: label(e.k, step) + (e.v ? ":" + label(e.v, step) : ""), lit: !!changed, type: "card", b });
    }));
    return { bodies, extra: {} };
  }
  function draw(bodies) {
    const out = [];
    ROWS.forEach((row, r) => {
      out.push(row.back);
      for (let c = 0; c <= cols; c++) {
        out.push(row.wall(c));
        if (c === cols) break;
        bodies.filter((d) => d.y >= row.y - 1 && d.y < row.y + depth + 1 && d.x > -half + pitch * c && d.x < -half + pitch * (c + 1)).sort((p, q) => p.y - q.y).forEach((d) => {
          const plan = { x: d.x - pitch / 2 + 3, y: d.y, w: pitch - 6, d: 2.2, r: 0.5 };
          const size = fitText(d.text, pitch - 8, 7);
          out.push(alphaWrap(d.a, tint(itemColor(d.text.split(":")[0]), [
            S(slabOf(plan, d.z, d.h, P, 2), { tone: "hi", crease: "lo", lit: d.lit }),
            faceTextSvg(sideMatrix([d.x, plan.y + plan.d], d.z + d.h - 1.8 - size * 0.72, P, "left"), d.text, { size, tone: "hi", anchor: "middle" }),
          ].join(""))));
        });
      }
      out.push(row.front);
    });
    return out.join("");
  }
  function readout(i) {
    const q = entries[i];
    if (!q) return `${name} not defined yet`;
    const coll = layout[i].filter((c) => c.length > 1).length;
    return `${q.length} keys · ${B} buckets · load ${(q.length / B).toFixed(2)}${coll ? ` · ${coll} shared` : ""}`;
  }
  return {
    kind: "hash", name, title: `${name} · hash table`, P, width: 640, height: H, back, draw, frames, readout,
    enter: { z: 30 }, exit: { z: 30 },
    hint: "bucket = hash(key) % size",
    caption: `Card-file cabinet: each key is filed in drawer hash(key) % ${B}${B > shown ? ` (folded onto ${shown} drawers)` : ""}, so a lookup opens one drawer instead of searching all. Cards that share a drawer are a collision. Drawer numbers use a simple teaching hash; real Python randomises string hashes and uses open addressing.`,
  };
}

// Node helpers for objects.
const fieldsOf = (v, step) => { const e = deref(v, step); return e && e[0] === "obj" ? e[2] : null; };
const valueField = (f) => f.val ?? f.value ?? f.data ?? f.key ?? f.item ?? Object.values(f).find((x) => x[0] !== "r" && x[0] !== "N");

// 5. Rail cars: a linked list.
function linkedMachine(key, trace) {
  let colours = null;
  const name = key.split("=")[0];
  const steps = trace.steps;
  const isNode = (v, s) => { const f = fieldsOf(v, s); return f && "next" in f; };
  let order = [];
  const states = steps.map((s) => {
    const nodes = new Map();
    const visit = (v) => { while (v && isNode(v, s) && !nodes.has(v[1])) { const f = fieldsOf(v, s); nodes.set(v[1], f); v = f.next; } };
    const ptrs = [];
    const frame = s.f[s.f.length - 1];
    const scopes = s.f.length > 1 ? [frame, s.f[0]] : [s.f[0]];
    const seen = new Set();
    for (const sc of scopes) for (const [n, v] of Object.entries(sc.v)) {
      if (seen.has(n)) continue;
      seen.add(n);
      if (isNode(v, s)) { visit(v); ptrs.push([n, v[1]]); } else if (v[0] === "N" && /^(head|cur|curr|current|prev|nxt|next_node|node|slow|fast|tail|temp|tmp|p|q)$/.test(n)) ptrs.push([n, null]);
    }
    if (!nodes.size && !ptrs.length) return null;
    // keep previous order; place new nodes next to a neighbour
    let next = order.filter((id) => nodes.has(id));
    for (const id of nodes.keys()) {
      if (next.includes(id)) continue;
      const before = next.findIndex((p) => nodes.get(p).next?.[1] === id);
      const after = next.findIndex((p) => nodes.get(id).next?.[1] === p);
      if (before >= 0) next.splice(before + 1, 0, id); else if (after >= 0) next.splice(after, 0, id); else next.push(id);
    }
    const headPtr = ptrs.find(([n]) => n === name);
    if (headPtr && headPtr[1] !== null) {
      const chain = [];
      let id = headPtr[1];
      while (id !== null && id !== undefined && nodes.has(id) && !chain.includes(id)) { chain.push(id); id = nodes.get(id).next?.[0] === "r" ? nodes.get(id).next[1] : null; }
      if (chain.length === nodes.size) next = chain;
    }
    order = next;
    return { nodes, order: next, ptrs };
  });
  const cap = Math.max(3, Math.min(10, Math.max(0, ...states.map((q) => (q ? q.order.length : 0)))));
  const pitch = 52, half = ((cap + 1) * pitch) / 2;
  const cx = (k) => -half + pitch * (k + 0.5);
  const BASE = { x: -half - 22, y: -30, w: (cap + 1) * pitch + 44, d: 74, r: 6 };
  const maxFlags = Math.max(1, ...states.map((q) => { if (!q) return 0; const c = {}; q.ptrs.forEach(([, id]) => (c[id] = (c[id] || 0) + 1)); return Math.max(0, ...Object.values(c)); }));
  const { P, height: H } = fitBox([...boxCorners(BASE, -13, 0), [-half, -12, 50], [half, -12, 50], [half, -22, 38 + maxFlags * 11]], { pad: 12, azimuth: 70 });
  const sleepers = [];
  for (let x = -half - 12; x <= half + 12; x += 8) sleepers.push(S(slabOf({ x: x - 2, y: -15, w: 4, d: 30, r: 0.6 }, 0, 1.5, P, 2), { tone: "lo" }));
  const back = [
    benchPlate(BASE, P, { label: "linked" }),
    `<path class="ballast" d="${planOutline({ x: -half - 17, y: -18.5, w: (cap + 1) * pitch + 34, d: 37, r: 5 }, 0, P)}"/>`,
    Dt(Array.from({ length: Math.round((cap + 1) * 26) }, (_, i) => iso([-half - 14 + ((i * 137.5) % ((cap + 1) * pitch + 28)), (i * 61.8 % 34) - 17, 0], P)), { size: 0.8, tone: "mid" }),
    Mt("walnut", sleepers), cast([[{ x: cx(cap) + 7, y: -13, w: 6, d: 26, r: 1 }, 14]], P, { on: BASE }),
    Mt("steel", S(slabOf({ x: -half - 14, y: -11, w: (cap + 1) * pitch + 28, d: 2.4, r: 0.6 }, 1.5, 2.6, P, 2, 0.3), { tone: "mid" })),
  ].join("");
  const railFront = Mt("steel", S(slabOf({ x: -half - 14, y: 8.6, w: (cap + 1) * pitch + 28, d: 2.4, r: 0.6 }, 1.5, 2.6, P, 2, 0.3), { tone: "mid" }));
  const bufferX = cx(cap) + 8;
  const buffer = [
    `<g class="col" style="--c:${MAT.red}">`, S(slabOf({ x: bufferX, y: -13, w: 6, d: 26, r: 1 }, 1.5, 12, P, 3, 0.4), { tone: "mid" }),
    Mt("steel", [-6, 6].map((y) => S(cylinder(bufferX - 1, y, 2.4, 9, 3, P, 14), { tone: "mid" }))),
    faceTextSvg(sideMatrix([bufferX + 3, 13], 6.4, P, "left"), "None", { size: 3.4, tone: "hi", anchor: "middle" }), "</g>",
  ].join("");
  function frames(i) {
    const st = states[i], step = steps[i];
    const bodies = [];
    if (!st) return { bodies, extra: { links: [] } };
    const slot = new Map(st.order.slice(0, cap).map((id, k) => [id, k]));
    const prev = i > 0 ? states[i - 1] : null;
    st.order.slice(0, cap).forEach((id, k) => {
      const f = st.nodes.get(id);
      const was = prev && prev.nodes.get(id);
      const changed = !prev || !was || identOf(was.next) !== identOf(f.next) || identOf(valueField(was)) !== identOf(valueField(f));
      bodies.push({ key: "n" + id, x: cx(k), y: 0, z: 0, h: 14, text: label(valueField(f), step), lit: i > 0 && changed, type: "car", id });
    });
    const counts = {};
    for (const [n, id] of st.ptrs) {
      const k = id === null ? cap : slot.get(id);
      if (k === undefined) continue;
      const c = counts[k] = (counts[k] ?? -1) + 1;
      bodies.push({ key: "p:" + n, x: id === null ? bufferX + 3 : cx(k), y: 0, z: 0, h: 34 + c * 11, text: n, type: "flag" });
    }
    const links = st.order.slice(0, cap).map((id) => {
      const nx = st.nodes.get(id).next;
      return nx && nx[0] === "r" && slot.has(nx[1]) ? ["n" + id, "n" + nx[1]] : null;
    }).filter(Boolean);
    return { bodies, extra: { links } };
  }
  function draw(bodies, extra) {
    const out = [];
    const byKey = new Map(bodies.map((b) => [b.key, b]));
    const cars = bodies.filter((b) => b.type === "car").sort((a, b) => a.x - b.x);
    const paintOf = colours || (colours = colorsFor([...new Set(steps.flatMap((_, i) => frames(i).bodies.filter((b) => b.type === "car").map((b) => b.text)))]));
    bodies.filter((b) => b.type === "flag").sort((a, b) => a.x - b.x).forEach((f) => {
      out.push(alphaWrap(f.a, [
        S(cylinder(f.x - 8, -22, 3.2, 0, 1.6, P, 16), { tone: "mid" }),
        flagSvg([f.x - 8, -22, 1.6], f.h, f.text, P, { lit: f.text === name }),
      ].join("")));
    });
    const arches = [];
    const couplers = new Map();
    for (const [from, to] of extra.links || []) {
      const a = byKey.get(from), b = byKey.get(to);
      if (!a || !b) continue;
      if (Math.abs(Math.abs(b.x - a.x) - pitch) < 6) couplers.set(Math.min(a.x, b.x), { a, b, dir: Math.sign(b.x - a.x) });
      else arches.push({ a, b });
    }
    for (const car of cars) {
      const x = car.x;
      const body = { x: x - 16, y: -12.5, w: 32, d: 25, r: 1.6 };
      const chassis = { x: x - 18, y: -10, w: 36, d: 20, r: 1 };
      const parts = [
        Mt("rubber", [[-11, -10.2], [11, -10.2]].map(([dx, y]) => S(cylinder(x + dx, y, 3.6, 2.2, 3.4, P, 18), { tone: "hi" }))),
        Mt("slate", S(slabOf(chassis, 5, 3, P, 2, 0.3), { tone: "mid" })),
        Mt("rubber", [[-11, 10.2], [11, 10.2]].map(([dx, y]) => S(cylinder(x + dx, y, 3.6, 2.2, 3.4, P, 18), { tone: "hi" }))),
        S(slabOf(body, 8, car.h, P, 3, 0.6), { tone: "hi", crease: "lo", lit: car.lit, inner: Ln(sideSeam(body, 8 + car.h - 3, P, 3), { tone: "faint" }) }),
        Ln(planOutline(insetPlan(body, 3), 8 + car.h, P, 3), { tone: "faint" }),
        Dt(corners(body, 2).map(([px, py]) => iso([px, py, 8 + car.h], P)), { size: 0.4 }),
        faceTextSvg(sideMatrix([x, body.y + body.d], 8 + car.h / 2 - 2.6, P, "left"), car.text, { size: fitText(car.text, 28, 7.5), tone: "hi", anchor: "middle" }),
      ];
      out.push(alphaWrap(car.a, tint(paintOf(car.text), parts.join(""))));
      const c = couplers.get(x);
      if (c) {
        const x0 = Math.min(c.a.x, c.b.x) + 16, x1 = Math.max(c.a.x, c.b.x) - 16;
        const tip = c.dir > 0 ? x1 - 2 : x0 + 2;
        out.push(alphaWrap(Math.min(c.a.a, c.b.a), [
          `<g class="col" style="--c:${MAT.steel}">`, S(slabOf({ x: x0, y: -2.2, w: x1 - x0, d: 4.4, r: 0.8 }, 12, 2.4, P, 2, 0.3), { tone: "hi" }),
          Ln(onTop([[tip - c.dir * 7, -1.6], [tip, 0], [tip - c.dir * 7, 1.6]], 14.4, P), { tone: "hi" }),
          S(cylinder(c.dir > 0 ? x1 : x0, 0, 2.4, 11, 4.4, P, 14), { tone: "mid" }), "</g>",
        ].join("")));
      }
    }
    out.push(railFront, buffer);
    for (const { a, b } of arches) {
      const za = 8 + a.h, zb = 8 + b.h, top = Math.max(za, zb) + 18 + Math.abs(b.x - a.x) * 0.08;
      const pts = [[a.x, -4, za], [a.x, -4, top], [b.x, -4, top], [b.x, -4, zb]].map((p) => iso(p, P));
      out.push(alphaWrap(Math.min(a.a, b.a), wireSvg(pts[0], pts[3], { via: [pts[1], pts[2]], tone: "mid", ends: "both", size: 1.1 })));
    }
    return out.join("");
  }
  function readout(i) {
    const st = states[i];
    if (!st) return `${name} not defined yet`;
    const ptr = st.ptrs.map(([n, id]) => `${n}→${id === null ? "None" : label(valueField(st.nodes.get(id)), steps[i])}`);
    return [`${st.order.length} nodes`, ...ptr.slice(0, 4)].join(" · ");
  }
  return {
    kind: "linked", name, title: `${name} · linked list`, P, width: 640, height: H, back, draw, frames, readout,
    enter: { z: 36 }, exit: { z: 36 },
    hint: "couplers are .next · arrows show direction",
    caption: "Rail cars: each node is a car carrying its value, coupled to the car its .next points at (the arrow shows which way). Flags are variables that hold a node; a flag at the buffer stop holds None.",
  };
}

// 6. Tile pegboard: a binary tree (objects with .left/.right) or a heap list read as a tree.
function treeMachine(key, trace, { heap = false } = {}) {
  let colours = null;
  const name = key.split("=")[0];
  const steps = trace.steps;
  let states;
  if (heap) {
    const seqs = steps.map((s) => { const f = lookup(s, key); return f ? seqOf(f.v, s) : null; });
    const keys = sequenceKeys(seqs);
    states = seqs.map((q, i) => {
      if (!q) return null;
      const nodes = q.slice(0, 31).map((v, k) => ({ key: keys[i].keys[k], text: label(v, steps[i]), left: 2 * k + 1 < q.length ? 2 * k + 1 : null, right: 2 * k + 2 < q.length ? 2 * k + 2 : null, fresh: keys[i].fresh[k] || keys[i].moved[k] }));
      return { nodes, root: nodes.length ? 0 : null, current: null };
    });
  } else {
    states = steps.map((s, i) => {
      const f = lookup(s, key);
      const nodes = [];
      const index = new Map();
      const add = (v) => {
        const fl = fieldsOf(v, s);
        if (!fl || !("left" in fl || "right" in fl) || index.has(v[1]) || nodes.length > 40) return null;
        const k = nodes.length;
        index.set(v[1], k);
        nodes.push({ key: "t" + v[1], text: label(valueField(fl), s), ref: v[1] });
        nodes[k].left = fl.left && fl.left[0] === "r" ? add(fl.left) : null;
        nodes[k].right = fl.right && fl.right[0] === "r" ? add(fl.right) : null;
        return k;
      };
      const root = f ? add(f.v) : null;
      const top = s.f[s.f.length - 1];
      let current = null;
      if (s.f.length > 1) for (const n of ["node", "cur", "current", "curr", "n", "root", "t"]) if (top.v[n] && top.v[n][0] === "r" && index.has(top.v[n][1])) { current = index.get(top.v[n][1]); break; }
      if (current === null && s.f.length > 1) for (const v of Object.values(top.v)) if (v[0] === "r" && index.has(v[1])) { current = index.get(v[1]); break; }
      return root === null ? { nodes: [], root: null, current: null } : { nodes, root, current };
    });
  }
  const place = (st) => {
    const pos = [];
    let counter = 0, depthMax = 0;
    const walk = (k, d) => {
      if (k === null || k === undefined || !st.nodes[k]) return;
      walk(st.nodes[k].left, d + 1);
      pos[k] = [counter++, d];
      depthMax = Math.max(depthMax, d);
      walk(st.nodes[k].right, d + 1);
    };
    if (st && st.root !== null) walk(st.root, 0);
    return { pos, count: counter, depthMax };
  };
  const places = states.map(place);
  const cap = Math.max(3, ...places.map((p) => p.count));
  const dmax = Math.max(2, ...places.map((p) => p.depthMax));
  const pitch = 30, rowH = 32;
  const W = cap * pitch + 30, BH = (dmax + 1) * rowH + 22, ZB = 16;
  const BOARD = { x: -W / 2, y: -7, w: W, d: 7, r: 1.2 };
  const BASE = { x: -W / 2 - 18, y: -34, w: W + 36, d: 58, r: 6 };
  const { P, height: H } = fitBox([...boxCorners(BASE, -13, 0), ...boxCorners(BOARD, ZB, ZB + BH + 6)], { pad: 12, azimuth: 72 });
  const holes = [];
  for (let x = -W / 2 + 8; x <= W / 2 - 8; x += 10) for (let z = ZB + 8; z <= ZB + BH - 6; z += 10) holes.push(iso([x, 0, z], P));
  const back = [
    benchPlate(BASE, P, { label: heap ? "heap" : "tree" }),
    cast([[{ x: -W / 2 - 6, y: -14, w: W + 12, d: 22, r: 2 }, 40]], P, { on: BASE }), Mt("steel", [-W / 2 + 16, W / 2 - 16].map((x) => S(slabOf({ x: x - 3, y: -26, w: 6, d: 19, r: 1 }, 0, 28, P, 2, 0.3), { tone: "mid" }))),
    `<g class="col" style="--c:${MAT.walnut}">`, S(slabOf({ x: -W / 2 - 6, y: -14, w: W + 12, d: 22, r: 2 }, 0, ZB, P, 4, 0.6), { tone: "mid", inner: Ln(sideSeam({ x: -W / 2 - 6, y: -14, w: W + 12, d: 22, r: 2 }, ZB - 4, P, 4), { tone: "faint" }) }),
    Dt(corners({ x: -W / 2 - 6, y: -14, w: W + 12, d: 22 }, 4).map(([x, y]) => iso([x, y, ZB], P)), { size: 0.45 }), "</g>",
    Mt("wood", S(slabOf(BOARD, ZB, BH, P, 3, 0.6), { tone: "mid", crease: "lo" })),
    (() => { const x0 = BOARD.x, x1 = BOARD.x + BOARD.w, y = BOARD.y + BOARD.d, z0 = ZB, z1 = ZB + BH, q = (a) => pathOf([[x0 + a, y, z0 + a], [x1 - a, y, z0 + a], [x1 - a, y, z1 - a], [x0 + a, y, z1 - a]].map((v) => iso(v, P)), true), c = (a, b, u, v) => segment([a, y, b], [u, y, v], P); return `<path class="mat" d="${q(4)}"/><path class="gl" d="${q(4)}"/>` + Mt("wood", Ln(q(4) + c(x0, z0, x0 + 4, z0 + 4) + c(x1, z0, x1 - 4, z0 + 4) + c(x0, z1, x0 + 4, z1 - 4) + c(x1, z1, x1 - 4, z1 - 4), { tone: "lo" })); })(),
    Dt(holes, { size: 0.7, tone: "mid" }),
    Dt(corners({ x: -W / 2, y: 0, w: W, d: 0 }, 5).slice(0, 2).flatMap(([x]) => [iso([x, 0, ZB + 5], P), iso([x, 0, ZB + BH - 5], P)]), { size: 0.5, tone: "hi" }),
  ].join("");
  const xOf = (c) => -W / 2 + 15 + pitch * (c + 0.5);
  const zOf = (d) => ZB + BH - 18 - d * rowH;
  function frames(i) {
    const st = states[i], pl = places[i];
    const bodies = [];
    if (!st || st.root === null) return { bodies, extra: { links: [] } };
    const shift = ((cap - pl.count) * pitch) / 2;
    const links = [];
    st.nodes.forEach((n, k) => {
      if (!pl.pos[k]) return;
      const [c, d] = pl.pos[k];
      const lit = heap ? i > 0 && n.fresh : st.current === k;
      bodies.push({ key: n.key, x: xOf(c) + shift, y: 0, z: zOf(d), h: 21, text: n.text, lit, type: "tile" });
      for (const ch of [n.left, n.right]) if (ch !== null && ch !== undefined && st.nodes[ch] && pl.pos[ch]) links.push([n.key, st.nodes[ch].key]);
    });
    return { bodies, extra: { links } };
  }
  function draw(bodies, extra) {
    const byKey = new Map(bodies.map((b) => [b.key, b]));
    const out = [];
    for (const [a, b] of extra.links || []) {
      const p = byKey.get(a), q = byKey.get(b);
      if (!p || !q) continue;
      out.push(alphaWrap(Math.min(p.a, q.a), `<path class="rod under" d="${segment([p.x, 0.3, p.z], [q.x, 0.3, q.z], P)}"/><path class="rod" d="${segment([p.x, 0.3, p.z], [q.x, 0.3, q.z], P)}"/>`));
    }
    [...bodies].sort((a, b) => a.x - b.x).forEach((t) => {
      const plan = { x: t.x - 13, y: 0, w: 26, d: 4.5, r: 1 };
      const z0 = t.z - t.h / 2;
      const paintOf = colours || (colours = colorsFor([...new Set(steps.flatMap((_, i) => frames(i).bodies.map((b) => b.text)))]));
      out.push(alphaWrap(t.a, tint(paintOf(t.text), [
        S(slabOf(plan, z0, t.h, P, 3, 0.5), { tone: "hi", crease: "lo", lit: t.lit }),
        Dt([iso([t.x - 10, plan.y + plan.d, t.z + 7.5], P), iso([t.x + 10, plan.y + plan.d, t.z + 7.5], P)], { size: 0.45 }),
        faceTextSvg(sideMatrix([t.x, plan.y + plan.d], z0 + t.h / 2 - fitText(t.text, 22, 8.4) * 0.36 - 1, P, "left"), t.text, { size: fitText(t.text, 22, 8.4), tone: "hi", anchor: "middle" }),
      ].join(""))));
    });
    return out.join("");
  }
  function readout(i) {
    const st = states[i], pl = places[i];
    if (!st || st.root === null) return `${name} is ${st ? "empty" : "not defined yet"}`;
    const cur = st.current !== null && st.nodes[st.current] ? ` · at ${st.nodes[st.current].text}` : "";
    return `${pl.count} nodes · height ${pl.depthMax}${heap ? ` · min ${st.nodes[0].text}` : cur}`;
  }
  return {
    kind: heap ? "heap" : "tree", name, title: heap ? `${name} · heap as a tree` : `${name} · binary tree`, P, width: 640, height: H, back, draw, frames, readout,
    enter: { z: 40 }, exit: { z: 40 },
    hint: heap ? "children of slot i: 2i+1 and 2i+2" : "smaller to the left · larger to the right",
    caption: heap
      ? "Pegboard: the heap list hung as a tree. Slot 0 is the root and the children of slot i are slots 2i+1 and 2i+2; every parent is smaller than its children, so the smallest value is always on top. Lit tiles just moved."
      : "Pegboard: each node is a tile hung on the board, joined by rods to its left and right child. The lit tile is the node the running call is looking at.",
  };
}

// 7. Pin-and-string board: a graph (dict of neighbour lists or of {neighbour: weight}).
function graphMachine(key, trace) {
  const name = key.split("=")[0];
  const steps = trace.steps;
  let shape = null;
  for (const s of steps) {
    const f = lookup(s, key);
    const e = f && deref(f.v, s);
    if (e && e[0] === "dict" && e[1].length) {
      const names = [], edges = [];
      const add = (v) => { const t = label(v, s); if (!names.includes(t)) names.push(t); return t; };
      e[1].forEach(([k]) => add(k));
      e[1].forEach(([k, nb]) => {
        const a = add(k);
        const ne = deref(nb, s);
        if (!ne) return;
        if (ne[0] === "dict") ne[1].forEach(([t, w]) => edges.push([a, add(t), label(w, s)]));
        else ne[1].forEach((t) => { const te = deref(t, s); if (te && te[0] === "tuple") edges.push([a, add(te[1][0]), label(te[1][1], s)]); else edges.push([a, add(t), null]); });
      });
      shape = { names, edges };
      if (e[1].length >= names.length) break;
    }
  }
  if (!shape) shape = { names: [], edges: [] };
  const n = Math.max(1, shape.names.length);
  const directed = shape.edges.some(([a, b]) => !shape.edges.some(([c, d]) => c === b && d === a));
  const R = 26 + n * 8;
  const pos = new Map(shape.names.map((t, k) => { const ang = -Math.PI * 0.75 + (k / n) * Math.PI * 2; return [t, [Math.cos(ang) * R, Math.sin(ang) * R]]; }));
  const BASE = { x: -R - 30, y: -R - 30, w: 2 * R + 60, d: 2 * R + 60, r: 8 };
  const { P, height: H } = fitBox([...boxCorners(BASE, -13, 0), [-R, -R, 28], [R, -R, 28]], { pad: 14, azimuth: 45, elevation: 40, max: 360 });
  const drawn = [];
  const edgeList = shape.edges.filter(([a, b]) => { if (directed) return true; const key = [a, b].sort().join("|"); if (drawn.includes(key)) return false; drawn.push(key); return true; });
  const back = [
    benchPlate(BASE, P, { label: directed ? "digraph" : "graph" }),
    Ln(ring(0, 0, R + 16, 0, P, 72), { tone: "faint" }),
  ].join("");
  const visitedNames = ["visited", "seen", "done", "explored", "settled", "dist", "order"];
  function frames(i) {
    const s = steps[i];
    const top = s.f[s.f.length - 1];
    const visited = new Set();
    for (const vn of visitedNames) {
      const f = lookup(s, vn);
      if (!f) continue;
      const q = seqOf(f.v, s);
      if (q) q.forEach((v) => visited.add(label(v, s)));
      if (visited.size) break;
    }
    let cur = null, nb = null;
    for (const cn of ["node", "u", "cur", "current", "vertex", "start"]) { const v = top.v[cn]; if (v && v[0] !== "r" && pos.has(label(v, s))) { cur = label(v, s); break; } }
    for (const cn of ["nb", "neighbor", "neighbour", "v", "nxt", "child", "w2"]) { const v = top.v[cn]; if (v && v[0] !== "r" && pos.has(label(v, s)) && label(v, s) !== cur) { nb = label(v, s); break; } }
    const bodies = shape.names.map((t) => ({ key: "g" + t, x: pos.get(t)[0], y: pos.get(t)[1], z: 0, h: visited.has(t) ? 1 : 0, text: t, lit: t === cur, near: t === nb, type: "post" }));
    return { bodies, extra: { cur, nb } };
  }
  function draw(bodies, extra) {
    const out = [];
    for (const [a, b, w] of edgeList) {
      const p = pos.get(a), q = pos.get(b);
      const hot = (extra.cur === a && extra.nb === b) || (!directed && extra.cur === b && extra.nb === a);
      const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
      { const d = onTop([[p[0] + ux * 11, p[1] + uy * 11], [q[0] - ux * 11, q[1] - uy * 11]], 0.3, P); out.push(`<path class="rod under" d="${d}"/><path class="rod${hot ? " hot" : ""}" d="${d}"/>`); }
      if (directed) {
        const tx = q[0] - ux * 13, ty = q[1] - uy * 13;
        out.push(S(extrude([[tx, ty], [tx - ux * 6 - uy * 3, ty - uy * 6 + ux * 3], [tx - ux * 6 + uy * 3, ty - uy * 6 - ux * 3]], 0, 0.8, P), { tone: hot ? "hi" : "mid", lit: hot }));
      }
      if (w !== null) {
        const mx = (p[0] + q[0]) / 2 - uy * 6, my = (p[1] + q[1]) / 2 + ux * 6;
        const tag = { x: mx - 5, y: my - 4, w: 10, d: 8, r: 1.5 };
        out.push(S(slabOf(tag, 0, 1, P, 3), { tone: hot ? "hi" : "lo", crease: "none" }));
        out.push(faceTextSvg(topMatrix([mx, my + 1.8], 1, P), w, { size: 4.6, tone: hot ? "hi" : "mid", anchor: "middle" }));
      }
    }
    [...bodies].sort((a, b) => depthOf([a.x, a.y, 0], P) - depthOf([b.x, b.y, 0], P)).forEach((b) => {
      const visited = b.h > 0.5;
      const parts = [
        cast([[[b.x, b.y, 10], 20]], P), Mt("steel", S(cylinder(b.x, b.y, 11.5, 0, 1.6, P, 32), { tone: "mid" })),
        Dt([0, 1, 2, 3].map((k) => iso([b.x + Math.cos(k * 1.57 + 0.78) * 10, b.y + Math.sin(k * 1.57 + 0.78) * 10, 1.6], P)), { size: 0.4 }),
        S(cylinder(b.x, b.y, 7.6, 1.6, 15, P, 32), { tone: b.lit || visited ? "hi" : "mid", crease: "lo", lit: b.lit }),
      ];
      if (b.h > 0.02) parts.push(alphaWrap(b.h, S(cylinder(b.x, b.y, 9.2, 5, 4, P, 32), { tone: "hi", crease: "lo" })));
      parts.push(S(cylinder(b.x, b.y, 9, 16.6, 3, P, 32, 0.5), { tone: b.lit || b.near ? "hi" : "mid", lit: b.lit }));
      parts.push(Ln(knurl(b.x, b.y, 9, 16.8, 19.4, 30, P, 0.3), { tone: "lo" }));
      parts.push(faceTextSvg(topMatrix([b.x - 0.6, b.y + 3.4], 19.6, P), b.text, { size: fitText(b.text, 14, 9.5), tone: "hi", anchor: "middle" }));
      out.push(tint(b.lit ? "#ffd84a" : b.near ? "#f79a3b" : visited ? "#58c27a" : "#7f93b8", parts.join("")));
    });
    return out.join("");
  }
  function readout(i) {
    const { bodies, extra } = frames(i);
    const v = bodies.filter((b) => b.h > 0.5).length;
    return `${shape.names.length} nodes · ${edgeList.length} edges${v ? ` · ${v} visited` : ""}${extra.cur ? ` · at ${extra.cur}` : ""}`;
  }
  return {
    kind: "graph", name, title: `${name} · graph`, P, width: 640, height: H, back, draw, frames, readout,
    enter: { z: 0 }, exit: { z: 0 }, tween: ["h"],
    hint: directed ? "cords run one way · arrows point to the target" : "cords are edges · collars mark visited",
    caption: "Pin-and-string board: each node is a post, each edge a cord between posts (weights on tags). A collar drops onto a post once it is visited; the lit post is the node being processed and the lit cord is the edge being examined.",
  };
}

// 8. Spot plate: a 2-D list (a grid / DP table).
function gridMachine(key, trace, { pointers = [] } = {}) {
  const name = key.split("=")[0];
  const steps = trace.steps;
  const grids = steps.map((s) => {
    const f = lookup(s, key);
    const rows = f && seqOf(f.v, s);
    if (!rows) return null;
    return rows.slice(0, 12).map((r) => seqOf(r, s) || []).map((r) => r.slice(0, 14));
  });
  const R = Math.max(2, ...grids.map((g) => (g ? g.length : 0)));
  const C = Math.max(2, ...grids.map((g) => (g ? Math.max(0, ...g.map((r) => r.length)) : 0)));
  let lo = Infinity, hi = -Infinity;
  grids.forEach((g, i) => g && g.forEach((r) => r.forEach((v) => { const n = numOf(v, steps[i]); if (Number.isFinite(n)) { lo = Math.min(lo, n); hi = Math.max(hi, n); } })));
  if (!Number.isFinite(lo)) { lo = 0; hi = 1; }
  const pitch = 28;
  const x0 = -(C * pitch) / 2, y0 = -(R * pitch) / 2;
  const cxy = (r, c) => [x0 + pitch * (c + 0.5), y0 + pitch * (r + 0.5)];
  const BASE = { x: x0 - 24, y: y0 - 12, w: C * pitch + 36, d: R * pitch + 32, r: 6 };
  const SX = { x: x0, y: y0 + R * pitch + 6, w: C * pitch, d: 8, r: 1 };
  const SY = { x: x0 - 16, y: y0, w: 8, d: R * pitch, r: 1 };
  const { P, height: H } = fitBox([...boxCorners(BASE, -13, 0), [x0, y0, 30], [x0 + C * pitch, y0, 30]], { pad: 12, azimuth: 58, elevation: 42, max: 360 });
  const wells = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const [x, y] = cxy(r, c); wells.push(ring(x, y, 11.6, 0, P, 32)); }
  const back = [
    benchPlate(BASE, P, { label: "2-D list" }),
    `<g class="col" style="--c:${MAT.steel}">`, S(slabOf(SX, 0, 0.6, P, 3), { tone: "lo", crease: "none" }),
    S(slabOf(SY, 0, 0.6, P, 3), { tone: "lo", crease: "none" }),
    Array.from({ length: C }, (_, c) => faceTextSvg(topMatrix([cxy(0, c)[0], SX.y + 6.1], 0.6, P), String(c), { size: 6, tone: "hi", anchor: "middle" })).join(""),
    Array.from({ length: R }, (_, r) => faceTextSvg(topMatrix([SY.x + 4, cxy(r, 0)[1] + 2.1], 0.6, P), String(r), { size: 6, tone: "hi", anchor: "middle" })).join(""), "</g>",
    `<path class="well" d="${wells.join("")}"/>`,
  ].join("");
  const [pr, pc] = [pointers[0] || "r", pointers[1] || "c"];
  function frames(i) {
    const g = grids[i], s = steps[i];
    const bodies = [];
    if (!g) return { bodies, extra: {} };
    const f = lookup(s, key);
    const rv = varIn(s, f.frame, pr) ?? lookup(s, pr)?.v, cv = varIn(s, f.frame, pc) ?? lookup(s, pc)?.v;
    const at = rv && cv && rv[0] === "i" && cv[0] === "i" ? [rv[1], cv[1]] : null;
    const prev = i > 0 ? grids[i - 1] : null;
    g.forEach((row, r) => row.forEach((v, c) => {
      const n = numOf(v, s);
      const [x, y] = cxy(r, c);
      const changed = prev && prev[r] && identOf(prev[r][c]) !== identOf(v);
      bodies.push({ key: `g${r}_${c}`, x, y, z: 0, h: Number.isFinite(n) ? (hi === lo ? 6 : 2.5 + 22 * (n - lo) / (hi - lo)) : 5, text: label(v, s), lit: !!changed, at: at && at[0] === r && at[1] === c, type: "puck" });
    }));
    return { bodies, extra: { at } };
  }
  function draw(bodies, extra) {
    const out = [];
    if (extra.at) {
      const [r, c] = extra.at;
      if (r >= 0 && r < R && c >= 0 && c < C) {
        const [x, y] = cxy(r, c);
        out.push(Mt("brass", S(extrude([[x - 3, SX.y - 0.2], [x + 3, SX.y - 0.2], [x, SX.y - 4]], 0, 0.8, P), { tone: "hi" })));
        out.push(Mt("brass", S(extrude([[SY.x + SY.w + 0.2, y - 3], [SY.x + SY.w + 0.2, y + 3], [SY.x + SY.w + 4, y]], 0, 0.8, P), { tone: "hi" })));
      }
    }
    [...bodies].sort((a, b) => depthOf([a.x, a.y, 0], P) - depthOf([b.x, b.y, 0], P)).forEach((b) => {
      const o = [];
      o.push(cast([[[b.x, b.y, 10.4], b.h * 0.7]], P), S(cylinder(b.x, b.y, 10.4, 0, b.h, P, 32, 0.5), { tone: "hi", crease: "lo", lit: b.lit || b.at }));
      if (b.at) o.push(Ln(ring(b.x, b.y, 8.4, b.h, P, 28), { tone: "lit" }));
      o.push(faceTextSvg(topMatrix([b.x - 0.5, b.y + 2.8], b.h, P), b.text, { size: fitText(b.text, 15, 8.4), tone: "hi", anchor: "middle" }));
      out.push(tint(Number.isFinite(Number(b.text)) ? heat((b.h - 2.5) / 22) : itemColor(b.text), o.join("")));
    });
    return out.join("");
  }
  function readout(i) {
    const g = grids[i];
    if (!g) return `${name} not defined yet`;
    const { extra } = frames(i);
    return `${g.length}×${g[0] ? g[0].length : 0}${extra.at ? ` · ${name}[${extra.at[0]}][${extra.at[1]}]` : ""}`;
  }
  return {
    kind: "grid", name, title: `${name} · table`, P, width: 640, height: H, back, draw, frames, readout,
    enter: { z: 0 }, exit: { z: 0 },
    hint: "puck height is the value",
    caption: "Spot plate: one well per cell of the 2-D list, row numbers down the left, column numbers along the front. Each puck is as tall as its value; the ringed puck is the cell being filled.",
  };
}

// ---------- choosing instruments ----------
const KINDS = ["array", "stack", "queue", "hash", "linked", "tree", "heap", "graph", "grid"];
function parseHints(code) {
  const out = [];
  for (const line of code.split("\n")) {
    const m = line.match(/^\s*#\s*viz\s*:\s*(.*)$/i);
    if (!m) continue;
    for (const part of m[1].matchAll(/(\w+)\s*\(\s*([A-Za-z_]\w*(?:\s*=\s*[A-Za-z_]\w*)?)\s*(?:;\s*([^)]*))?\)/g)) {
      const kind = part[1].toLowerCase();
      if (!KINDS.includes(kind)) continue;
      out.push({ kind, name: part[2].replace(/\s+/g, ""), pointers: part[3] ? part[3].split(/[\s,]+/).filter(Boolean) : [] });
    }
  }
  return out;
}
const POINTER_GUESS = ["i", "j", "lo", "hi", "low", "high", "mid", "left", "right", "start", "end", "l", "r", "slow", "fast", "idx", "min_idx", "max_idx", "p", "q"];
function guessMachines(trace) {
  const found = new Map();
  for (const s of trace.steps) for (const f of s.f) for (const [n, v] of Object.entries(f.v)) {
    if (found.has(n)) continue;
    const e = deref(v, s);
    let kind = null;
    if (v[0] === "r" && e) {
      if (e[0] === "deque") kind = "queue";
      else if (e[0] === "list" || e[0] === "tuple") {
        const first = e[1][0];
        const fe = first && deref(first, s);
        if (fe && (fe[0] === "list" || fe[0] === "tuple") && e[1].length > 1 && !(fe[0] === "tuple" && fe[1].length === 2)) kind = "grid";
        else if (/^(stack|stk|st)$/.test(n)) kind = "stack";
        else if (/^(queue|q)$/.test(n)) kind = "queue";
        else if (/^(heap|h|pq|minheap|maxheap)$/.test(n)) kind = "heap";
        else if (!fe || fe[0] === "tuple" || ["i", "f", "s", "b", "N"].includes(first[0])) kind = e[1].length ? "array" : null;
      } else if (e[0] === "dict") {
        const fv = e[1][0] && deref(e[1][0][1], s);
        kind = fv && (fv[0] === "list" || fv[0] === "dict" || fv[0] === "set") && /^(graph|adj|g|edges|neighbors|neighbours)$/.test(n) ? "graph" : e[1].length ? "hash" : null;
      } else if (e[0] === "set") kind = e[1].length ? "hash" : null;
      else if (e[0] === "obj") kind = "next" in e[2] ? "linked" : "left" in e[2] || "right" in e[2] ? "tree" : null;
    } else if (v[0] === "s" && v[1].length > 1 && v[1].length <= 24 && /^(s|text|word|string|chars)$/.test(n)) kind = "array";
    if (kind) found.set(n, { kind, name: n, frame: f.n });
  }
  const rank = { graph: 0, tree: 1, linked: 2, heap: 3, stack: 4, queue: 5, grid: 6, hash: 7, array: 8 };
  const list = [...found.values()].filter((m) => !(m.kind === "tree" && [...found.values()].some((o) => o.kind === "tree" && o.name === "root" && m.name !== "root")))
    .filter((m) => !(m.kind === "linked" && m.name !== "head" && [...found.values()].some((o) => o.name === "head" && o.kind === "linked")))
    .sort((a, b) => rank[a.kind] - rank[b.kind]).slice(0, 3);
  return list.map((m) => ({ ...m, pointers: m.kind === "array" ? POINTER_GUESS : m.kind === "grid" ? ["r", "c"] : [] }));
}
function wantsCallStack(trace) {
  let depth = 0, recursive = false;
  for (const s of trace.steps) {
    depth = Math.max(depth, s.f.length - 1);
    const names = s.f.map((f) => f.n);
    if (new Set(names).size < names.length) recursive = true;
  }
  return recursive || depth >= 3;
}
function buildMachines(trace, code) {
  if (!trace.steps.length) return [];
  let picks = parseHints(code);
  if (!picks.length) picks = guessMachines(trace);
  const out = [];
  for (const p of picks) {
    try {
      if (p.kind === "array") out.push(arrayMachine(p.name, trace, { pointers: p.pointers }));
      else if (p.kind === "stack") out.push(stackMachine(p.name, trace));
      else if (p.kind === "queue") out.push(queueMachine(p.name, trace));
      else if (p.kind === "hash") out.push(hashMachine(p.name, trace));
      else if (p.kind === "linked") out.push(linkedMachine(p.name, trace));
      else if (p.kind === "tree") out.push(treeMachine(p.name, trace));
      else if (p.kind === "heap") { out.push(treeMachine(p.name, trace, { heap: true })); out.push(arrayMachine(p.name, trace, { pointers: [], heap: true })); }
      else if (p.kind === "graph") out.push(graphMachine(p.name, trace));
      else if (p.kind === "grid") out.push(gridMachine(p.name, trace, { pointers: p.pointers }));
    } catch (err) {
      console.warn("instrument failed", p, err);
    }
  }
  if (wantsCallStack(trace)) out.push(stackMachine("calls", trace, { calls: true }));
  return out;
}

// ---------- tweening ----------
function tweenBodies(from, to, t, m) {
  const e = ease(t);
  const prev = new Map(from.map((b) => [b.key, b]));
  const next = new Map(to.map((b) => [b.key, b]));
  const out = [];
  const enter = m.enter || {}, exit = m.exit || {};
  for (const b of to) {
    const a = prev.get(b.key);
    if (a) {
      const more = {};
      for (const f of m.lerp || []) if (typeof a[f] === "number" && typeof b[f] === "number") more[f] = b.type === "obj" ? b[f] : lerp(a[f], b[f], e);
      out.push({ ...b, x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), z: lerp(a.z, b.z, e), h: m.lerp ? b.h : lerp(a.h, b.h, e), a: 1, text: m.lerp || t >= 0.5 ? b.text : a.text, lit: b.lit, ...more });
    }
    else out.push({ ...b, x: b.x + (enter.x || 0) * (1 - e), z: b.z + (enter.z || 0) * (1 - e), a: e, h: m.kind === "graph" ? b.h : b.h });
  }
  for (const a of from) if (!next.has(a.key)) out.push({ ...a, x: a.x + (exit.x || 0) * e, z: a.z + (exit.z || 0) * e, a: 1 - e, lit: false });
  return out;
}
