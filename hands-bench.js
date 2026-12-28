// Three small machines for the cheat codes in "Do it by hand". Inlined after hands-robots.js.
//   tieStage   names on a rail, each tied by a cord to its value, beside a scale that weighs two things: = and ==
//   boxStage   the program as plates; a line that ends in : is the lid of a box that holds the lines under it
//   makerStage a function as a machine: things go in at the top, print lights the screen, return drops a block on the tray
// A scene says where everything should be, and the machine moves there by itself, like the stall.
const GOOD = "#30a46c", BAD = "#e5484d", LIT = "#ffd84a";
const kindColor = (v) => (v === "None" || v === null ? "#8d93a1" : typeof v === "boolean" || v === "True" || v === "False" ? KIND.bool : typeof v === "number" || /^-?\d+$/.test(v) ? KIND.num : KIND.str);
const shownVal = (v) => (v === true ? "True" : v === false ? "False" : String(v));
const cordOf = (pts, P) => { const d = pathOf(pts.map((p) => iso(p, P))); return `<path class="cc-cord deep" d="${d}"/><path class="cc-cord" d="${d}"/>`; };
const spotSvg = (key, x0, x1, z0, z1, y, label, P) => `<path class="hd-tap" role="button" tabindex="0" data-spot="${key}" aria-label="${esc(label)}" d="${pathOf([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => iso([x, y, z], P)), true)}"/>`;
// What the three share: the camera, the clock and the learner's taps. move(go, dt) steps every moving thing; draw() returns the picture.
function benchStage(svg, { plan, top, move, draw, tap = null, max = 420 }) {
  const { P, height } = fitBox([...boxCorners(plan, -10, 0), [plan.x, 0, top], [plan.x + plan.w, 0, top]], { width: 640, pad: 10, azimuth: 77, elevation: 20, min: 200, max }), back = `<g class="col enamel">${benchPlate({ ...plan, r: 7 }, P)}</g>`; let raf = 0, last = 0;
  svg.setAttribute("viewBox", `0 0 640 ${height}`);
  const step = (now) => {
    if (HD.stage !== T || !svg.isConnected) return; const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now; let busy = false;
    move((a, b, rate = 9) => { if (still.matches || Math.abs(a - b) < 0.004) return b; busy = true; return a + (b - a) * (1 - Math.exp(-dt * rate)); });
    const focus = document.activeElement?.dataset?.spot; svg.innerHTML = `${back}<g class="col enamel">${draw(P)}</g>${T.spots?.(P) || ""}`; if (focus) svg.querySelector(`[data-spot="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
    if (busy) raf = requestAnimationFrame(step);
  };
  if (tap) { const hit = (el) => { const s = el?.closest?.("[data-spot]")?.dataset.spot; if (s) tap(s); }; svg.onclick = (e) => hit(e.target); svg.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit(e.target); } }; }
  const T = { P, go() { cancelAnimationFrame(raf); last = performance.now(); step(last); }, stop: () => cancelAnimationFrame(raf) };
  HD.stage?.stop(); HD.stage = T; return T;
}
// ---------- the tags and the scale ----------
// scene: tags { name: value }, weigh [a, b] or null, bad (the answer went nowhere)
function tieStage(svg) {
  const SX = [-100, -36], RAIL = 116, px = 78, ARM = 45, PIVOT = 112, L = { tags: new Map(), blocks: [], tilt: 0, load: 0, held: [0, 0] }; let want = { tags: {}, weigh: null };
  const T = benchStage(svg, { plan: { x: -140, y: -34, w: 286, d: 78 }, top: 142,
    move(go) {
      for (const [n, t] of L.tags) { t.a = go(t.a, n in want.tags ? 1 : 0); t.lift = go(t.lift, 0, 6); if (!(n in want.tags) && t.a < 0.02) L.tags.delete(n); }
      for (const b of L.blocks) { b.a = go(b.a, b.on ? 1 : 0, b.on ? 9 : 5); b.up = go(b.up, b.on ? 0 : 26, b.on ? 7 : 5); b.slide = go(b.slide, 0, 6); } L.blocks = L.blocks.filter((b) => b.on || b.a > 0.02);
      const w = want.weigh; L.load = go(L.load, w ? 1 : 0); L.tilt = go(L.tilt, w && w[0] !== w[1] ? (w[0] > w[1] ? 1 : -1) * 0.2 : 0, 4);
    },
    draw(P) {
      const o = [], put = (s) => o.push(s), F = (x, y, z, t, size) => frontText(x, y, z, t, size, P);
      // the rail the names hang from, and the plinth their values stand on
      for (const x of [-134, -2]) put(tint(STEEL, S(slabOf({ x: x - 3, y: -6, w: 6, d: 6, r: 1.4 }, 0, RAIL + 4, P, 3, 0.5), { tone: "mid" })) + tint(BRASS, S(slabOf({ x: x - 5, y: -8, w: 10, d: 10, r: 2 }, 0, 5, P, 3, 0.5), { tone: "hi" })));
      put(tint(STEEL, boxXZ(-136, RAIL, 136, 5, -5, -1, P))); for (const x of [-134, -2]) put(ball(iso([x, 0, RAIL + 2.5], P), 2.6, BRASS, P.scale));
      put(tint("#a86a35", boxXZ(-126, 0, 116, 16, -20, 18, P)) + tint("#7d4b22", boxXZ(-123, 2, 110, 11, 18, 18.6, P)));
      for (const b of L.blocks) if (b.a > 0.02) { const t = shownVal(b.v), w = Math.max(34, wide(t, 15) + 12); put(alphaWrap(b.a, tint(kindColor(b.v), boxXZ(b.x + b.slide - w / 2, 16 + b.up, w, 30, -9, 9, P, F(b.x + b.slide, 9.3, 25 + b.up, t, 16))))); }
      for (const [n, t] of L.tags) if (t.a > 0.02) {
        const w = Math.max(52, wide(n, 12) + 16), z = 76 + t.lift, tied = L.blocks.find((b) => b.on && b.name === n);
        put(alphaWrap(t.a, (tied ? cordOf([[t.x, 5, z + 1], [t.x + 3, 7, 60 + t.lift / 2], [t.x, 3, 47 + tied.up]], P) + ball(iso([t.x, 3, 47 + tied.up], P), 2.8, LIT, P.scale) : "") + tint(BRASS, boxXZ(t.x - 1.6, z + 20, 3.2, RAIL - z - 17, 0, 2, P)) + tint(LIT, boxXZ(t.x - w / 2, z, w, 21, 1, 6, P, `<g class="hd-name">${F(t.x, 6.3, z + 6.4, n, 12)}</g>` + [-1, 1].map((s) => ball(iso([t.x + s * (w / 2 - 4), 6.3, z + 10.5], P), 1.2, BRASS, P.scale)).join("")))));
      }
      // the scale
      const c = Math.cos(L.tilt), s = Math.sin(L.tilt), ends = [[px - ARM * c, PIVOT - ARM * s], [px + ARM * c, PIVOT + ARM * s]], ans = want.weigh && L.load > 0.5 ? want.weigh[0] === want.weigh[1] : null;
      put(tint(DARK, S(slabOf({ x: px - 28, y: -16, w: 56, d: 32, r: 5 }, 0, 7, P, 4, 1), { tone: "hi" })) + [-22, 22].map((d) => ball(iso([px + d, 17, 3.5], P), 1.5, BRASS, P.scale)).join("") + tint(STEEL, boxXZ(px - 3.5, 7, 7, PIVOT - 4, -8, -3, P)) + tint(BRASS, boxXZ(px - 7, 7, 14, 5, -9, -1, P)));
      ends.forEach(([ex, ez], i) => {
        const z = ez - 62, w = want.weigh, v = L.held[i];
        for (const d of [-20, 20]) put(`<path class="cc-wire" d="${segment([ex, 0, ez], [ex + d, 0, z + 3], P)}"/>`);
        put(tint(BRASS, S(slabOf({ x: ex - 22, y: -14, w: 44, d: 28, r: 13 }, z, 3.4, P, 6, 0.8), { tone: "hi" })));
        if (L.load > 0.02) put(alphaWrap(L.load, tint(kindColor(v), boxXZ(ex - 12, z + 3.4 + (1 - L.load) * 22, 24, 24, -8, 8, P, F(ex, 8.3, z + 10 + (1 - L.load) * 22, shownVal(v), 15)))));
      });
      const n = [-s, c], bar = [[ends[0], 1], [ends[1], 1], [ends[1], -1], [ends[0], -1]].map(([[x, z], k]) => [x + n[0] * 3 * k, z + n[1] * 3 * k]); put(tint(BRASS, slabXZ(bar, -2.4, 2.4, P))); for (const [x, z] of ends) put(ball(iso([x, 2.6, z], P), 2.6, STEEL, P.scale)); put(ball(iso([px, 3, PIVOT], P), 4.6, STEEL, P.scale));
      put(tint(ans === null ? DARK : ans ? GOOD : BAD, boxXZ(px - 27, PIVOT + 9, 54, 19, -5, -1, P, `<g class="hd-num">${F(px, -0.7, PIVOT + 14.6, ans === null ? "the same?" : ans ? "True" : "False", ans === null ? 9 : 13)}</g>`)));
      return o.join("");
    } });
  T.set = (scene) => {
    want = { tags: {}, weigh: null, ...scene }; if (want.weigh) L.held = want.weigh;
    Object.entries(want.tags).forEach(([n, v], i) => {
      const x = SX[i]; let t = L.tags.get(n); if (!t) L.tags.set(n, (t = { x, a: 0, lift: 26 })); const was = L.blocks.find((b) => b.on && b.name === n);
      if (!was || was.v !== v) { if (was) { was.on = false; t.lift = 18; } L.blocks.push({ name: n, v, x, on: true, a: 0, up: was ? 0 : 30, slide: was ? 40 : 0 }); }
    }); for (const b of L.blocks) if (!(b.name in want.tags)) b.on = false; T.go();
  }; return T;
}
// ---------- the boxes ----------
// scene: lines (the program), shut (openers whose box isn't open), on (the line being done), held (lines picked), bad (a line that can't be read), pick (plates can be tapped)
const BOX_COLOR = { for: "#4d9cf0", while: "#4d9cf0", if: "#f2a541", else: "#f2a541", def: "#a879ee", class: "#2db5a6" }, openerOf = (l) => /^\s*(for|while|if|else|def|class)\b/.exec(l)?.[1];
function boxStage(svg, code, tap) {
  const RH = 27, size = 11, n = code.length, wideOf = (l) => wide(l.trim(), size) + 30, X = (i) => indentOf(code[i]) * 6.5, Z = (i) => (n - 1 - i) * RH + 9, right = (i) => { const own = openerOf(code[i]) ? boxOf(code, i + 1) : []; return Math.max(X(i) + wideOf(code[i]), ...own.map((k) => right(k - 1) + 8)); };
  const W = Math.max(...code.map((_, i) => right(i))) + 10, off = -W / 2 + 5, L = code.map((l, i) => ({ pop: 0, box: 0, hold: 0 })); let want = { lines: code };
  const T = benchStage(svg, { plan: { x: -W / 2 - 14, y: -36, w: W + 28, d: 74 }, top: n * RH + 28, tap: tap && ((s) => tap(+s.split(":")[1])),
    move(go) { L.forEach((l, i) => { l.pop = go(l.pop, want.on === i + 1 ? 1 : 0, 12); l.hold = go(l.hold, want.held?.includes(i + 1) ? 1 : 0, 10); l.box = go(l.box, openerOf(code[i]) && !want.shut?.includes(i + 1) ? 1 : 0, 6); }); },
    draw(P) {
      // the board every plate is pinned to
      const o = [tint("#5e3c20", boxXZ(-W / 2 - 4, 0, W + 8, n * RH + 13, -31, -26, P)), tint("#2f3a4e", boxXZ(-W / 2 + 1, 5, W - 2, n * RH + 3, -26, -25.2, P)), [[-1, 0.5], [1, 0.5], [-1, 1], [1, 1]].map(([s, h]) => ball(iso([s * (W / 2 + 1.4), -25.6, h === 1 ? n * RH + 10 : 3], P), 1.6, BRASS, P.scale)).join("")];
      code.forEach((l, i) => { const k = openerOf(l), own = k ? boxOf(code, i + 1) : [], a = L[i].box; if (!own.length || a < 0.02) return; const x0 = off + X(i) + 8, x1 = off + right(i), z0 = Z(own.at(-1) - 1) - 4, z1 = Z(i) + 1, c = BOX_COLOR[k], deep = 12 * a, y = -20 + indentOf(l) * 0.9;
        o.push(alphaWrap(a, tint(`color-mix(in oklab,${c} 58%,#1b1410)`, boxXZ(x0, z0, x1 - x0, z1 - z0, y, y + 1.5, P)) + tint(c, boxXZ(x0, z0, 4, z1 - z0, y, y + 6 + deep, P)) + tint(c, boxXZ(x1 - 4, z0, 4, z1 - z0, y, y + 6 + deep, P)) + tint(c, boxXZ(x0, z0, x1 - x0, 3.4, y, y + 6 + deep, P)))); });
      code.forEach((l, i) => {
        const k = openerOf(l), it = L[i], x = off + X(i), w = wideOf(l), y = 1 + it.pop * 9 + it.hold * 4, bad = want.bad === i + 1, c = bad ? BAD : it.pop > 0.4 ? LIT : it.hold > 0.4 ? "#7fd6a2" : k ? BOX_COLOR[k] : PAPER, t = (want.lines[i] ?? l).trim().replace(/:$/, "");
        o.push(tint(c, boxXZ(x, Z(i), w, 21, y, y + 5, P, `<g class="cc-code">${frontText(x + 8, y + 5.3, Z(i) + 6.6, t, size, P, "hi", "start")}</g>`)) + (k && /:$/.test(want.lines[i] ?? "") ? [6, 14.4].map((d) => ball(iso([x + w - 9, y + 5.4, Z(i) + d], P), 2.5, "#17130a", P.scale)).join("") : ""));
      }); return o.join("");
    } });
  T.spots = (P) => (want.pick ? code.map((l, i) => spotSvg(`line:${i + 1}`, off + X(i) - 2, off + X(i) + wideOf(l) + 2, Z(i) - 2, Z(i) + 23, 12, `Line ${i + 1}: ${l.trim()}`, P)).join("") : "");
  T.set = (scene) => { want = { lines: code, ...scene }; T.go(); }; return T;
}
// ---------- the machine ----------
// scene: fn, line (what's written inside), arg (what goes in), used (it has gone in), shown (on the screen), back (on the tray), tag (a name tied to what's on the tray)
function makerStage(svg) {
  const L = { arg: 0, in: 0, scr: 0, back: 0, tag: 0 }; let want = {}, keep = { arg: "", shown: "", back: "", tag: "" };
  const T = benchStage(svg, { plan: { x: -86, y: -40, w: 222, d: 84 }, top: 134, max: 400,
    move(go) { L.arg = go(L.arg, want.arg !== undefined ? 1 : 0); L.in = go(L.in, want.used ? 1 : 0, 5); L.scr = go(L.scr, want.shown ? 1 : 0, 8); L.back = go(L.back, want.back ? 1 : 0, 4); L.tag = go(L.tag, want.tag ? 1 : 0, 7); },
    draw(P) {
      const o = [], put = (s) => o.push(s), F = (x, y, z, t, size, tone, anchor) => frontText(x, y, z, t, size, P, tone, anchor), c = KIND.call;
      // the tray it hands things out on
      for (const x of [82, 126]) put(tint(STEEL, boxXZ(x - 2, 0, 4, 15, -8, -4, P))); put(tint(STEEL, slabXZ([[54, 40], [60, 40], [84, 21], [84, 16], [54, 34]], -12, 12, P)));
      put(tint(BRASS, S(slabOf({ x: 78, y: -16, w: 54, d: 34, r: 4 }, 14, 4, P, 4, 0.8), { tone: "hi" })));
      put(tint(DARK, boxXZ(-70, 0, 134, 6, -26, 23, P)) + tint(c, boxXZ(-66, 4, 126, 86, -24, 20, P)) + tint(BRASS, boxXZ(-66, 86, 126, 3, 20, 21.4, P))); for (const [x, z] of [[-61, 81], [55, 81], [-61, 12], [55, 12]]) put(ball(iso([x, 20.4, z], P), 1.8, BRASS, P.scale));
      // what goes in falls behind the lip of the funnel
      const drop = L.in, az = 116 - drop * 34, aw = Math.max(26, wide(keep.arg, 12) + 10); if (L.arg > 0.02 && drop < 0.97) put(alphaWrap(L.arg * Math.min(1, (1 - drop) * 4), tint(kindColor(keep.arg), boxXZ(-28 - aw / 2, az, aw, 20, -7, 5, P, F(-28, 5.3, az + 6, keep.arg, 12)))));
      put(tint(STEEL, slabXZ([[-38, 90], [-18, 90], [-6, 107], [-50, 107]], -12, 12, P)) + tint(BRASS, boxXZ(-53, 105, 50, 4, -14, 14, P)));
      // the screen, the card with its one line on it, and its name
      put(tint("#5b6475", boxXZ(-52, 47, 98, 33, 20, 22, P)) + tint(L.scr > 0.3 ? "#123a2a" : "#1d2430", boxXZ(-48, 50, 90, 27, 22, 22.6, P, L.scr > 0.02 ? alphaWrap(L.scr, `<g class="cc-screen">${F(-3, 23, 57, keep.shown, fitText(keep.shown, 78, 20))}</g>`) : "")));
      if (want.line) put(tint(PAPER, boxXZ(-52, 27, 98, 16, 20, 22, P, `<g class="cc-code">${F(-3, 22.3, 32, want.line.trim(), fitText(want.line.trim(), 90, 10.5))}</g>`)));
      put(tint(LIT, boxXZ(-36, 9, 66, 14, 20, 21.6, P, `<g class="hd-name">${F(-3, 22, 13, want.fn || "", fitText(want.fn || "x", 58, 10.5))}</g>`)));
      if (L.back > 0.02) {
        const t = keep.back, none = t === "None", k = L.back, w = Math.max(30, Math.min(52, wide(t, 13) + 10)), x = 62 + 43 * k, z = 38 - 20 * Math.min(1, k * 1.25), z2 = Math.max(18, z);
        put(alphaWrap(Math.min(1, k * 3), none ? `<g class="cc-none">${boxXZ(x - 19, z2, 38, 24, -9, 9, P, F(x, 9.3, z2 + 8, "None", 12))}</g>` : tint(kindColor(t), boxXZ(x - w / 2, z2, w, 26, -9, 9, P, F(x, 9.3, z2 + 8.4, t, fitText(t, w - 6, 14))))));
        if (L.tag > 0.02) { const zt = 74 + (1 - L.tag) * 20, tw = Math.max(40, wide(keep.tag, 12) + 14); put(alphaWrap(L.tag, cordOf([[x, 4, zt + 1], [x + 2, 6, 58], [x, 2, z2 + (none ? 24 : 26)]], P) + ball(iso([x, 2, z2 + (none ? 24 : 26)], P), 2.6, LIT, P.scale) + tint(LIT, boxXZ(x - tw / 2, zt, tw, 19, 1, 6, P, `<g class="hd-name">${F(x, 6.3, zt + 5.6, keep.tag, 12)}</g>`)))); }
      }
      return o.join("");
    } });
  T.set = (scene) => { const was = want; want = scene; for (const k of ["arg", "shown", "back", "tag"]) if (scene[k]) keep[k] = scene[k]; if (was.fn !== scene.fn || (was.used && !scene.used)) Object.assign(L, { in: 0, arg: 0, back: scene.back ? L.back : 0 }); if (was.back && scene.back && was.back !== scene.back) L.back = 0; T.go(); }; return T;
}
// The machine at one moment of a real run: what went in, what it printed itself, what it handed back last.
function makerScene(trace, i, fn, line) {
  const s = trace.steps[Math.min(i + 1, trace.steps.length - 1)], out = { fn, line }; let was = "";
  for (const x of trace.steps.slice(0, i + 2)) {
    const f = x.f.at(-1), inside = f.n === fn; if (inside) { const a = Object.values(f.v)[0]; if (a && x.e === "line" && out.arg === undefined) { out.arg = pyRepr(a, x); out.used = true; } if (f.r) out.back = pyRepr(f.r, x); }
    if (x.o !== undefined && x.o !== was) { if (inside) out.shown = x.o.slice(was.length).trim().split("\n").at(-1); was = x.o; }
  }
  return s ? out : { fn, line };
}
