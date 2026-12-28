// What moves on the project machines, drawn from what the learner's own program said. Inlined after machines.js.
// Each function takes the rig (still parts and camera) and a state, and returns SVG.
const LIVE = {
  text: (R, x, y, z, t, size, tone = "hi", anchor = "middle") => faceTextSvg(sideMatrix([x, y], z, R.P, "left"), String(t), { size, tone, anchor }),
  box: (R, plan, z, h, o = {}) => S(slabOf(plan, z, h, R.P, o.steps || 2, o.bevel ?? 0.3), { tone: o.tone || "mid", lit: o.lit, crease: o.crease }),
  move: (R, v, svg, extra = "") => `<g transform="${translateAlong(R.P, v)}"${extra}>${svg}</g>`,
};
const { text: liveText, box: liveBox, move: liveMove } = LIVE;

// s: { drawer 0..1, shown: text on the display, lines: printed lines, goods: [{ name, a }] }
function drawTill(R, s) {
  const o = [], P = R.P, ext = 42 * s.drawer;
  o.push(`<g class="p-digits">${liveText(R, 18, -15.6, 71, s.shown, Math.min(13, 60 / Math.max(1, s.shown.length * 0.64)), "hi", "end")}</g>`);
  if (ext > 0.4) {
    const y1 = 22 + ext;
    o.push(tint("#8a5a30", liveBox(R, { x: -62, y: 22, w: 98, d: ext, r: 0.2 }, 5, 1.4, { tone: "lo" }) + liveBox(R, { x: -62, y: 22, w: 1.6, d: ext, r: 0.2 }, 6.4, 7)));
    const coins = [[-50, 5, "#f2c740"], [-26, 7, "#c9d1db"], [-2, 4, "#d98a4e"], [22, 6, "#f2c740"]];
    for (const [x, n, c] of coins) if (ext > 34) {
      const y = y1 - 25;
      o.push(tint("#b5793f", Ln(ring(x, y, 9, 6.4, P, 28), { tone: "lo" })));
      for (let i = 0; i < n; i++) o.push(tint(c, S(cylinder(x, y, 6.2, 6.4 + i * 1.5, 1.4, P, 26), { tone: "hi" })));
    }
    o.push(tint("#8a5a30", liveBox(R, { x: 34.4, y: 22, w: 1.6, d: ext, r: 0.2 }, 6.4, 7)));
  }
  const dy = 21.8 + ext, F = { x: -66, y: dy, w: 106, d: 3.2, r: 1.2 };
  o.push(tint("#c2473d", S(slabOf(F, 4.4, 14, P, 3, 0.5), { tone: "hi" })), tint("#f2c740", liveBox(R, { x: -25, y: dy + 3.2, w: 24, d: 1.4, r: 1 }, 7.4, 8, { steps: 3, tone: "hi" }) + Dt([iso([-21.5, dy + 4.6, 11.4], P), iso([-4.5, dy + 4.6, 11.4], P)], { size: 0.5 }) + liveBox(R, { x: -19, y: dy + 4.6, w: 12, d: 2.6, r: 1 }, 10, 2.4, { steps: 3, tone: "hi" })));
  const shown = s.lines.slice(-6), top = 28 + 9 + shown.length * 8.2, sheet = { x: 70, y: -19, w: 70, d: 0.8, r: 0.2 };
  o.push(`<g class="col sheet" style="--c:#f7f2e4">${S(slabOf(sheet, 27, top - 27, P, 1), { tone: "hi", lit: s.fresh })}${shown.map((t, i) => { const cut = t.length > 24 ? t.slice(0, 23) + "…" : t; return liveText(R, sheet.x + 4, sheet.y + 0.8, top - 8.4 - i * 8.2, cut, Math.min(5.6, 62 / Math.max(1, cut.length * 0.64)), i === shown.length - 1 && s.fresh ? "hi" : "mid", "start"); }).join("")}</g>`);
  o.push(R.printerFront, R.front);
  s.goods.slice(-8).forEach((g, i) => o.push(g.a > 0.02 ? alphaWrap(g.a, liveMove(R, [66 + (i % 4) * 23.4, i < 4 ? 28 : 48, 26 * (1 - g.a)], R.goods[g.name])) : ""));
  return o.join("");
}

// s: { at: pointer position (1..20 or 0), down: [height 0..1 for each of 20], guess, clue: "low"|"high"|"got"|"", tries, found, rise 0..1 }
function drawGuess(R, s) {
  const o = [], P = R.P, X = (n) => -133 + (n - 1) * 14;
  for (let n = 1; n <= 20; n++) {
    const up = s.down[n - 1], hit = s.found === n, on = s.guess === n, z = 6 + (hit ? 9 * s.rise : 0), h = 5 + 21 * up, plan = { x: X(n) - 6.2, y: -7, w: 12.4, d: 13, r: 1.6 };
    if (hit && s.rise > 0.02) o.push(tint("#a9b4c2", S(cylinder(X(n), 0, 2.6, 6, 9 * s.rise, P, 18), { tone: "mid", crease: "none" })));
    const c = hit ? "#ffd84a" : up < 0.5 ? "#5d6675" : n % 5 === 0 ? "#3b84dc" : "#5aa7f5";
    o.push(tint(c, S(slabOf(plan, z, h, P, 3, 0.6), { tone: "hi", lit: hit || on }) + (up > 0.9 || hit ? liveText(R, X(n), 6, z + 9, n, 8) + Dt([iso([X(n) - 4, 6, z + 22.4], P), iso([X(n) + 4, 6, z + 22.4], P)], { size: 0.4 }) : "")));
  }
  o.push(liveMove(R, [X(s.at || 1), 0, 0], R.carriage + (s.guess ? `<g class="col" style="--c:#f3ead2">${liveText(R, 0, 4.8, 59, s.guess, 9)}</g>` : "")));
  o.push(R.front, `<g class="p-digits">${liveText(R, 0, 50.8, 5, s.tries ? `${s.tries} ${s.tries === 1 ? "try" : "tries"}` : "–", 6.8)}</g>`);
  for (const [x, on, c] of [[-58, s.clue === "low", "#ffa62b"], [58, s.clue === "high", "#ffa62b"]]) o.push(liveMove(R, [x, 0, 0], lampSvg(R, R.lamp, s.clue === "got" ? "#58c27a" : on ? c : "", [0, 40, 20], 15)));
  return o.join("");
}
function lampSvg(R, lamp, color, at, glow) {
  const [x, y] = iso(at, R.P);
  return (color ? `<circle class="p-glow" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${glow}" style="--c:${color}"/>` : "") + tint(color || "#7d8593", lamp);
}

// s: { cards: [{ n, reply, state: "ask"|"right"|"wrong"|"heard", a }], right, lit: 0..1 }
function drawQuiz(R, s) {
  const o = [`<g class="p-bulbs" data-on="${!!s.lit}">${R.bulbs.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2" style="--i:${i % 4}"/>`).join("")}</g>`];
  R.xs.forEach((x, i) => {
    const c = s.cards[i], color = !c ? "" : c.state === "right" ? "#58c27a" : c.state === "wrong" ? "#ea5a4b" : c.state === "ask" ? "#ffd84a" : "";
    o.push(liveMove(R, [x, 0, 0], R.stand));
    if (c && c.a > 0.02) {
      const lift = 30 * (1 - c.a), plan = { x: x - 19, y: -2.6, w: 38, d: 1.6, r: 1.4 }, word = c.reply === undefined ? "?" : c.reply.trim() || "–", cut = word.length > 9 ? word.slice(0, 8) + "…" : word;
      o.push(alphaWrap(c.a, tint(c.state === "right" ? "#cdeccd" : c.state === "wrong" ? "#f6cfc9" : "#f3ead2", S(slabOf(plan, 8 + lift, 33, R.P, 3, 0.3), { tone: "hi", lit: c.state === "ask" }) + liveText(R, x, -1, 31.4 + lift, `Q${c.n}`, 6, "mid") + liveText(R, x, -1, 17 + lift, cut, Math.min(12, 33 / Math.max(1, cut.length * 0.64))))));
    }
    o.push(liveMove(R, [x, 0, 0], R.cap + lampSvg(R, R.lamp, color, [0, -9, 53], 19)));
  });
  o.push(R.front, `<g class="p-digits">${liveText(R, 107, 54.8, 8, s.right, 11)}</g>`);
  return o.join("");
}

// ---------- machines that show the learner's own objects ----------
const liveDisc = (R, x, y, z, r, cls = "", style = "") => `<path class="${cls}"${style ? ` style="${style}"` : ""} d="${pathOf(Array.from({ length: 20 }, (_, i) => iso([x + r * Math.cos((i * Math.PI) / 10), y, z + r * Math.sin((i * Math.PI) / 10)], R.P)), true)}"/>`;
const fits = (t, n) => (t.length > n ? t.slice(0, n - 1) + "…" : t);
// s: { pets: [{ name, food (0..5, moving), full: the real number, kind, hop 0..1, a }], says }
function drawPet(R, s) {
  const o = [], n = s.pets.length, one = s.pets[0], P = R.P;
  // the lamps count the first pet's food, or the hungriest one's
  const low = n ? Math.min(...s.pets.map((p) => p.food)) : 0;
  for (let i = 0; i < 5; i++) { const z = 15.5 + i * 9, on = low >= i + 0.5, c = low <= 1.5 ? "#ea5a4b" : low < 3.5 ? "#ffd84a" : "#58c27a"; o.push(tint(on ? c : "#5d6675", liveBox(R, { x: 66, y: -35, w: 24, d: 1.4, r: 1 }, z, 6.6, { tone: "hi", lit: on }))); }
  o.push(tint("#f3ead2", liveBox(R, { x: -131, y: 5.2, w: 40, d: 1.6, r: 1.2 }, 45, 11, { steps: 3, tone: "hi" }) + liveText(R, -111, 6.9, 48.2, n ? (n === 1 ? fits(one.name || "Pet", 9) : `${n} pets`) : "empty", n === 1 ? Math.min(7, 36 / Math.max(4, Math.min(9, one.name.length) * 0.64)) : 6.4)));
  o.push(liveMove(R, [-70, 46, 0], R.ball));
  const xs = n > 3 ? s.pets.map((_, i) => -58 + (i * 122) / (n - 1)) : n === 3 ? [-42, 7, 56] : n === 2 ? [-24, 34] : [0];
  // fewer pets, bigger pets
  const size = n > 3 ? 0.9 : [1, 1.42, 1.25, 1.12][n], [ox, oy] = iso([0, 0, 0], P);
  s.pets.forEach((p, i) => {
    const hop = p.hop > 0 ? Math.abs(Math.sin(p.hop * Math.PI * 2)) * 9 : 0, y = n > 1 ? -6 : -4, face = p.food < 0.5 ? "sad" : p.food > 4.5 ? "full" : "ok";
    const eyes = [-4.4, 4.4].map((dx) => (face === "full" ? `<path class="line" d="${pathOf([-1.8, -0.9, 0, 0.9, 1.8].map((t) => iso([dx + t, 20.9, 42.6 - t * t * 0.45], P)))}"/>` : liveDisc(R, dx, 20.9, 42.4, 1.7))).join("");
    const mouth = `<path class="line" d="${pathOf([-3, -1.5, 0, 1.5, 3].map((t) => iso([t, 20.9, face === "sad" ? 38.6 - (t * t) / 7 : 37.4 + (t * t) / 7], P)))}"/>`;
    o.push(alphaWrap(p.a ?? 1, liveMove(R, [xs[i], y, 1.6 + hop + 20 * (1 - (p.a ?? 1))], `<g transform="translate(${ox * (1 - size)} ${oy * (1 - size)}) scale(${size})">${R.pets[p.kind] || R.pets.Pet}<g class="pet-face" data-mood="${face}">${eyes}${mouth}</g></g>`)));
  });
  o.push(liveMove(R, [0, 0, 0], R.bone));
  s.pets.forEach((p, i) => {
    const x = n === 1 ? 48 : xs[i] + 4, y = 46, f = Math.max(0, p.food), seats = [[-4.6, -2.4], [3.6, -3.4], [-1, 3], [5.6, 2.2], [0.4, -0.6]];
    o.push(alphaWrap(p.a ?? 1, liveMove(R, [x, y, 0], R.bowl) + seats.map(([a, b], j) => { const t = Math.min(1, Math.max(0, f - j)); return t > 0.02 ? alphaWrap(Math.min(1, t * 2), liveMove(R, [x + a, y + b, 5.4 + (j === 4 ? 2 : 0) + 22 * (1 - t)], R.bit)) : ""; }).join("")));
    if (n > 1) o.push(tint("#f3ead2", liveBox(R, { x: x - 15, y: y + 13.4, w: 30, d: 1.4, r: 1 }, 0, 8.4, { tone: "hi" }) + liveText(R, x, y + 14.9, 2, fits(p.name || "Pet", 7), Math.min(6, 26 / Math.max(3, Math.min(7, p.name.length) * 0.64)))));
  });
  return o.join("");
}
// s: { accounts: [{ owner, balance (moving), real, kind, a }] }
function drawBank(R, s) {
  const o = [], P = R.P, list = s.accounts.slice(-4), first = list.length < 4 ? Math.floor((4 - list.length) / 2) : 0;
  R.xs.forEach((x, i) => {
    const acc = list[i - first];
    if (!acc) return void o.push(`<g opacity=".34">${liveMove(R, [x, 0, 0], R.trays.Account)}</g>`);
    const kind = acc.kind === "Savings" ? "Savings" : "Account", parts = [liveMove(R, [x, 0, 0], R.trays[kind])], coins = acc.balance === acc.real ? Math.ceil(Math.max(0, acc.real) / 5) : Math.max(0, acc.balance) / 5;
    // each coin is 5 shillings; ten to a pile, five piles, back row first
    const piles = [[-21, 25], [0, 25], [21, 25], [-10.5, 40], [10.5, 40]].map(([dx, y], j) => [dx, y, Math.min(10, coins - j * 10)]);
    for (const [dx, y, m] of piles) if (m > 0.02) for (let c = 0; c < Math.ceil(m); c++) { const t = Math.min(1, m - c); parts.push(alphaWrap(t, tint(kind === "Savings" ? "#f2c740" : "#e3b13a", S(cylinder(x + dx, y, 7.6, 5 + c * 2.1 + 26 * (1 - t), 2, P, 28, 0.3), { tone: "hi" }) + (c === Math.ceil(m) - 1 ? Ln(ring(x + dx, y, 5.4, 7 + c * 2.1 + 26 * (1 - t), P, 24), { tone: "lo" }) : "")))); }
    const name = fits(String(acc.owner || "?"), 8), sum = String(acc.balance === acc.real || acc.real === undefined ? Math.round(acc.balance * 100) / 100 : Math.round(acc.balance)), room = kind === "Savings" ? 52 : 58;
    parts.push(liveMove(R, [x, 0, 0], R.plates[kind]), tint("#1d2620", liveBox(R, { x: x - 29.5, y: 57, w: room, d: 0.7, r: 0.8 }, 7, 12, { tone: "hi" })), `<g class="p-digits">${liveText(R, x - 27, 57.8, 10.6, name, Math.min(7, 28 / Math.max(3, name.length * 0.64)), "hi", "start")}${liveText(R, x - 31.5 + room, 57.8, 10, fits(sum, 7), Math.min(8.4, 24 / Math.max(2, sum.length * 0.64)), "hi", "end")}</g>`);
    if (kind === "Savings") parts.push(liveMove(R, [x, 0, 0], R.star));
    o.push(alphaWrap(acc.a ?? 1, parts.join("")));
  });
  return o.join("");
}
// s: { map: rows of text, track: [[row, col]…], i: how far along the track (moving), taken: number of crystals picked up, blocked, on }
function roverAt(track, i) {
  const n = track.length - 1, a = Math.max(0, Math.min(n, Math.floor(i))), b = Math.min(n, a + 1), t = Math.min(1, Math.max(0, i - a)), from = track[a], to = track[b];
  // which way it faces: the step it's on, else the last one it made
  let dr = to[0] - from[0], dc = to[1] - from[1]; for (let j = a; !dr && !dc && j > 0; j--) { dr = track[j][0] - track[j - 1][0]; dc = track[j][1] - track[j - 1][1]; }
  return { row: from[0] + (to[0] - from[0]) * t, col: from[1] + (to[1] - from[1]) * t, way: dc < 0 ? "left" : dr > 0 ? "down" : dr < 0 ? "up" : "right", at: t > 0.6 ? b : a };
}
function drawRover(R, s) {
  const o = [], P = R.P, X = (c) => R.x0 + c * R.cell, Y = (r) => R.y0 + r * R.cell, items = [], out = [];
  const here = s.track.length ? roverAt(s.track, s.i) : null, done = here ? s.track.slice(0, here.at + 1) : [];
  // wheel tracks: two lines from square to square
  const seen = new Set();
  done.forEach(([r, c], j) => { if (!j) return; const [pr, pc] = done[j - 1], key = [pr, pc, r, c].join(), back = [r, c, pr, pc].join(); if (seen.has(key) || seen.has(back)) return; seen.add(key); const dx = r === pr ? 0 : 6.4, dy = r === pr ? 6.4 : 0; for (const q of [-1, 1]) o.push(segment([X(pc) + q * dx, Y(pr) + q * dy, 10.1], [X(c) + q * dx, Y(r) + q * dy, 10.1], P)); });
  const trail = `<g class="rover-trail">${o.length ? `<path d="${o.join("")}"/>` : ""}</g>`;
  // crystals go in the order the rover reached them, as many as the program counted
  const gone = new Set(); for (const [r, c] of done) if (gone.size < s.taken && (s.map[r] || "")[c] === "*") gone.add(r + "," + c);
  s.map.slice(0, 5).forEach((line, r) => [...line].slice(0, 7).forEach((ch, c) => { if (ch === "#") items.push([depthOf([X(c), Y(r), 0], P), liveMove(R, [X(c), Y(r), 10], tint("#8a7468", R.rocks[(r + c) % 2]))]); if (ch === "*" && !gone.has(r + "," + c)) items.push([depthOf([X(c), Y(r), 0], P), liveMove(R, [X(c), Y(r), 10], R.crystal)]); }));
  if (here) {
    const far = here.row < -0.01 || here.col < -0.01 || here.row > 4.01 || here.col > 6.01, row = Math.max(-0.9, Math.min(4.9, here.row)), col = Math.max(-0.9, Math.min(6.9, here.col));
    items.push([depthOf([X(col), Y(row), 0], P) + 0.01, alphaWrap(far ? 0.45 : 1, liveMove(R, [X(col), Y(row), 10], R.rover[here.way]))]);
  }
  items.sort((a, b) => a[0] - b[0]);
  const [cx, cy] = R.console, last = here && s.track[here.at];
  out.push(trail, items.map((x) => x[1]).join(""), R.front, R.station, `<g class="p-digits">${last ? liveText(R, cx, cy, 20.6, `row ${last[0]}`, 7) + liveText(R, cx, cy, 11.4, `col ${last[1]}`, 7) : liveText(R, cx, cy, 16, "waiting", 6.6)}</g>`);
  out.push(lampSvg(R, R.lamp, s.blocked ? "#ea5a4b" : last ? "#58c27a" : "", R.lampAt, 12));
  return out.join("");
}
