// The sums inside the scikit-learn lessons' machines, with no page in them, so check-kit.mjs can hold them against scikit-learn itself.
// MultinomialNB: how hard each word pulls towards "trick", and where the scale starts. Every word gets one count for free.
const wordsIn = (t) => t.toLowerCase().match(/[\p{L}\p{N}_]{2,}/gu) || [];
function teachWords(list) {
  const all = [...new Set(list.flatMap(([t]) => wordsIn(t)))].sort(), n = [0, 0], count = [{}, {}]; for (const [t, k] of list) for (const w of wordsIn(t)) { n[k]++; count[k][w] = (count[k][w] || 0) + 1; }
  const share = (k, w) => ((Object.hasOwn(count[k], w) ? count[k][w] : 0) + 1) / (n[k] + all.length), tricks = list.filter((x) => x[1]).length;
  return { words: Object.fromEntries(all.map((w) => [w, Math.log(share(1, w) / share(0, w))])), start: Math.log(tricks / (list.length - tricks)) };
}
// DBSCAN: a home with enough others in reach (it counts itself) passes its group on to all of them.
function reachGroups(p, eps, need) {
  const near = p.map(([x, y]) => p.map((q, j) => j).filter((j) => Math.hypot(p[j][0] - x, p[j][1] - y) <= eps + 1e-9)), core = near.map((n) => n.length >= need), g = p.map(() => -1); let k = 0;
  p.forEach((_, i) => { if (g[i] !== -1 || !core[i]) return; const go = [i]; while (go.length) { const a = go.pop(); if (g[a] !== -1) continue; g[a] = k; if (core[a]) for (const b of near[a]) if (g[b] === -1) go.push(b); } k++; });
  return { g, core, near, groups: k, alone: g.filter((x) => x === -1).length };
}
// A road along the line from (x0, a) to (x1, b): how far each note is from it, and how wide it can grow before it touches one.
function roadOf(p, [x0, a], [x1, b]) {
  let nx = a - b, ny = x1 - x0; const d = Math.hypot(nx, ny); nx /= d; ny /= d; const c = nx * x0 + ny * a, far = p.map(([x, y]) => nx * x + ny * y - c), wrong = p.map((q, i) => (far[i] > 0) !== !!q[2]);
  const half = wrong.some(Boolean) ? 0 : Math.min(...far.map(Math.abs)); return { nx, ny, c, far, wrong, half, wide: 2 * half };
}
// How surprised the S curve is by what really happened: small when it was sure and right, huge when it was sure and wrong.
const curveAt = (x, mid, steep) => 1 / (1 + Math.exp(-steep * (x - mid)));
const surprise = (p, mid, steep) => p.reduce((n, [x, y]) => { const z = steep * (x - mid); return n + (y ? Math.log1p(Math.exp(-z)) : Math.log1p(Math.exp(z))); }, 0) / p.length;
// How much of the spread the shadows keep when they fall on a stick at this angle. The columns are on the same ruler already.
const fairRuler = (v) => { const m = v.reduce((a, b) => a + b, 0) / v.length, s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); return v.map((x) => (x - m) / s); };
const shadowKeeps = (p, turn) => p.reduce((n, [x, y]) => n + (x * Math.cos(turn) + y * Math.sin(turn)) ** 2, 0) / p.reduce((n, [x, y]) => n + x * x + y * y, 0);
// A straight-line recipe for the goats. The start moves by itself, so the guesses are right on average.
const recipe = (p, a, b) => { const start = p.reduce((n, g) => n + g[2] - a * g[0] - b * g[1], 0) / p.length, guess = p.map((g) => a * g[0] + b * g[1] + start); return { start, guess, off: p.reduce((n, g, i) => n + Math.abs(g[2] - guess[i]), 0) / p.length }; };
// Boosting: the mean, plus a share of every small tree's answer.
const boostAt = (lab, rate, n, x) => lab.rates[rate].trees.slice(0, n).reduce((y, [cut, a, b]) => y + +rate * (x <= cut ? a : b), lab.start);
