// The chart lab's working parts, with no page in them, so the build can check every chart against real pandas.
//   LABS      the tables, what gets worked out before drawing, and the questions
//   labTable  a CSV as columns with kinds    labFix  the nearest chart that makes sense
//   labView   what to draw                   labCode the Python that draws the same
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], dayNumber = (t) => Date.parse(t.slice(0, 10) + "T00:00:00Z") / 864e5 + (t.length > 10 ? (+t.slice(11, 13) * 60 + +t.slice(14, 16)) / 1440 : 0), dayName = (t) => DAYS[new Date(t.slice(0, 10) + "T00:00:00Z").getUTCDay()];
const LAB_COLORS = ["#3d7fd0", "#f0593e", "#30a46c", "#e0a020", "#8a5cd6", "#1fa3b5", "#d6559a", "#7f8ba3"];
const LABS = [
  { id: "sales", name: "Asha's kiosk", file: "sales.csv", row: "one item, on one day", prep: ['sales["money"] = sales["qty"] * sales["price"]'], add: { money: (r) => r.qty * r.price },
    quests: [{ id: "q1", ask: "Which item brings in the most money? Draw it, then tap the bar.", win: (c) => c.x === "item" && c.y === "money" && c.how === "sum" && c.kind === "bars", tap: "max", hint: "Items go across. Money is the `money` column, added up." }, { id: "q2", ask: "Which day sold the most pieces? Draw it, then tap the bar.", win: (c) => c.x === "day" && c.y === "qty" && c.how === "sum" && c.kind === "bars", tap: "max", hint: "Pieces are in `qty`. You want one bar for each day." }] },
  { id: "visitors", name: "Visitors", file: "visitors.csv", row: "one day", prep: ['visitors["date"] = pd.to_datetime(visitors["date"])', 'visitors["day"] = visitors["date"].dt.day_name()'], add: { day: (r) => dayName(r.date) },
    quests: [{ id: "q1", ask: "Show the two weeks as a journey. Then tap the busiest day.", win: (c) => c.x === "date" && c.y === "visitors" && c.kind === "line", tap: "max", hint: "Time goes across. Which chart joins days in order?" }, { id: "q2", ask: "Which weekday is usually the quietest? Draw it, then tap the bar.", win: (c) => c.x === "day" && c.y === "visitors" && c.how === "mean" && c.kind === "bars", tap: "min", hint: "“Usually” means an average, not a total." }] },
  { id: "rents", name: "Rooms to rent", file: "rents.csv", row: "one room",
    quests: [{ id: "q1", ask: "Do bigger rooms cost more?", win: (c) => c.x === "size" && c.y === "rent" && c.kind === "dots", lean: true, hint: "One pin for each room. The cause goes across." }, { id: "q2", ask: "At the same size, which area costs more?", win: (c) => c.x === "size" && c.y === "rent" && c.kind === "dots" && c.c === "area", options: ["Town", "Estate"], answer: "Town", hint: "Keep the pins, and give each area its own colour." }] },
  { id: "chai", name: "Chai and heat", file: "chai.csv", row: "one day",
    prep: ['chai["date"] = pd.to_datetime(chai["date"])'], quests: [{ id: "q1", ask: "What does a hot day do to chai sales?", win: (c) => c.x === "temp" && c.y === "cups" && c.kind === "dots", lean: true, hint: "Temperature is the cause, so it goes across." }] },
  { id: "waits", name: "The clinic", file: "waits.csv", row: "one patient",
    quests: [{ id: "q1", ask: "Is there one kind of visit here, or two?", win: (c) => c.x === "minutes" && c.kind === "hist", options: ["One kind", "Two kinds"], answer: "Two kinds", hint: "You only need one column. Which chart shows how values pile up?" }] },
  { id: "trips", name: "Matatu trips", file: "trips.csv", row: "one trip", prep: ['trips["left"] = pd.to_datetime(trips["left"])', 'trips["hour"] = trips["left"].dt.hour', 'trips["day"] = trips["left"].dt.day_name()'], add: { hour: (r) => +r.left.slice(11, 13), day: (r) => dayName(r.left) },
    quests: [{ id: "q1", ask: "Which hour is the slowest to travel, on average? Tap it.", win: (c) => c.x === "hour" && c.y === "minutes" && c.how === "mean" && (c.kind === "line" || c.kind === "bars") && !c.c, tap: "max", hint: "Hours across, average minutes up." }, { id: "q2", ask: "Which route has the shortest average trip? Tap it.", win: (c) => c.x === "route" && c.y === "minutes" && c.how === "mean" && c.kind === "bars", tap: "min", hint: "One bar for each route." }] },
  { id: "market", name: "The market, cleaned", file: "market.csv", row: "one item, one stall, one day",
    prep: ['market["stall"] = market["stall"].str.strip().str.title()', 'market["price"] = market["price"].str.replace("KSh ", "").astype(int)', "market = market.drop_duplicates().dropna()", 'market["money"] = market["kilos"] * market["price"]', 'market["date"] = pd.to_datetime(market["date"])', 'market["day"] = market["date"].dt.day_name()'],
    tidy: (rows) => { const seen = new Set(); return rows.map((r) => ({ ...r, stall: r.stall.trim().toLowerCase().replace(/^./, (c) => c.toUpperCase()), price: String(+String(r.price).replace("KSh ", "")) })).filter((r) => { const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return r.kilos !== ""; }); }, add: { money: (r) => r.kilos * r.price, day: (r) => dayName(r.date) },
    quests: [{ id: "q1", ask: "Which stall takes the most money? Tap it.", win: (c) => c.x === "stall" && c.y === "money" && c.how === "sum" && c.kind === "bars", tap: "max", hint: "`money` is already worked out for you." }, { id: "q2", ask: "Which weekday brings in the least money? Tap it.", win: (c) => c.x === "day" && c.y === "money" && c.how === "sum" && c.kind === "bars", tap: "min", hint: "One bar for each day, all the money added up." }] },
];

function parseCsv(text) {
  const rows = [[]]; let cell = "", quoted = false; text = text.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (quoted) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; } else if (c === '"' && cell === "") quoted = true; else if (c === ",") { rows.at(-1).push(cell); cell = ""; } else if (c === "\n") { rows.at(-1).push(cell); cell = ""; rows.push([]); } else cell += c; }
  if (cell !== "" || rows.at(-1).length) rows.at(-1).push(cell);
  return rows.filter((r) => r.length > 1 || (r[0] ?? "") !== "");
}
const allNumber = (v) => v !== "" && Number.isFinite(+v), realDate = (v) => /^\d{4}-\d\d-\d\d([ T]\d\d:\d\d(:\d\d)?)?$/.test(v) && Number.isFinite(dayNumber(v));
function labTable(spec, text) {
  const [head, ...body] = parseCsv(text); let rows = body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""]))); if (spec.tidy) rows = spec.tidy(rows);
  const cols = head.map((n) => { const v = rows.map((r) => r[n]).filter((x) => x !== ""); return { name: n, kind: v.length && v.every(allNumber) ? "n" : v.length && v.every(realDate) ? "d" : "s" }; });
  rows = rows.map((r) => Object.fromEntries(cols.map((c) => [c.name, c.kind === "n" ? (r[c.name] === "" ? null : +r[c.name]) : r[c.name] === "" ? null : r[c.name]])));
  for (const n in spec.add || {}) { rows.forEach((r) => (r[n] = spec.add[n](r))); cols.push({ name: n, kind: typeof rows[0][n] === "number" ? "n" : "s", made: true }); }
  return { spec, cols, rows, kind: (n) => cols.find((c) => c.name === n)?.kind };
}
// What this pair of columns can be drawn as, best first.
function labKinds(D, c) {
  if (!c.x) return []; const x = D.kind(c.x);
  if (!c.y) return x === "n" ? ["hist", "bars"] : x === "d" ? ["line", "bars"] : ["bars"];
  return x === "n" ? ["dots", "line", "bars"] : x === "d" ? ["line", "dots", "bars"] : ["bars", "dots", "line"];
}
function labFix(D, c) {
  const kinds = labKinds(D, c), f = { ...c }; if (!kinds.length) return { ...f, kind: null };
  if (!kinds.includes(f.kind)) f.kind = kinds[0];
  f.how = f.kind === "dots" || f.kind === "hist" ? "none" : !f.y ? "count" : ["sum", "mean"].includes(f.how) ? f.how : "sum";
  if (f.c && (f.kind === "bars" || f.kind === "hist")) f.mute = true; else delete f.mute;
  if (f.kind !== "bars" || D.kind(f.x) !== "s") f.sort = false;
  return f;
}
const pressAll = (how, v) => (how === "count" ? v.length : how === "sum" ? v.reduce((n, x) => n + x, 0) : v.reduce((n, x) => n + x, 0) / v.length);
function groupUp(D, rows, c) {
  const piles = new Map(), n = D.kind(c.x) === "n"; for (const i of rows) { const r = D.rows[i], k = r[c.x]; if (k === null) continue; (piles.get(k) || piles.set(k, []).get(k)).push(i); }
  const keys = [...piles.keys()].sort((a, b) => (n ? a - b : a < b ? -1 : a > b ? 1 : 0));
  return keys.map((k) => { const v = piles.get(k).map((i) => D.rows[i][c.y]).filter((x) => x !== null && x !== undefined); return { k, rows: piles.get(k), v: c.how === "count" ? piles.get(k).length : v.length ? pressAll(c.how, v) : c.how === "sum" ? 0 : null }; }).filter((g) => g.v !== null);
}
const shortDay = (t) => { const d = new Date(t * 864e5); return `${d.getUTCDate()} ${"Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[d.getUTCMonth()]}`; };
function labView(D, c0, title = "") {
  const c = labFix(D, c0); if (!c.kind) return null;
  const xk = D.kind(c.x), all = D.rows.map((_, i) => i), marks = [], groups = {}, split = c.c && !c.mute, colour = split ? [...new Set(D.rows.map((r) => r[c.c]).filter((x) => x !== null))].sort((a, b) => (typeof a === "number" ? a - b : a < b ? -1 : 1)) : [null];
  const text = xk === "s", cats = []; let at = (k) => (xk === "d" ? dayNumber(k) : k);
  if (text) { at = (k) => { let i = cats.indexOf(k); if (i < 0) i = cats.push(k) - 1; return i; }; }
  colour.forEach((q, n) => {
    const rows = q === null ? all : all.filter((i) => D.rows[i][c.c] === q), col = LAB_COLORS[n % LAB_COLORS.length], named = q === null ? {} : { name: String(q) };
    if (c.kind === "hist") {
      const v = rows.map((i) => [D.rows[i][c.x], i]).filter(([x]) => x !== null), lo = Math.min(...v.map(([x]) => x)), hi = Math.max(...v.map(([x]) => x)), w = (hi - lo || 1) / 12, bins = Array.from({ length: 12 }, () => []);
      const edges = Array.from({ length: 13 }, (_, i) => lo + i * w); v.forEach(([x, i]) => { let b = Math.min(11, Math.floor((x - lo) / w)); if (x < edges[b]) b--; else if (b < 11 && x >= edges[b + 1]) b++; bins[b].push(i); });
      marks.push({ t: "hist", b: bins.map((b, i) => [edges[i], 0, w, b.length, col]), ids: bins.map((b, i) => { groups["h" + i] = { rows: b, v: b.length, name: `${niceNum(edges[i])} to ${niceNum(edges[i + 1])}` }; return "h" + i; }) });
    } else if (c.kind === "dots") {
      const ok = rows.filter((i) => D.rows[i][c.x] !== null && D.rows[i][c.y] !== null);
      marks.push({ t: "dots", p: ok.map((i) => [at(D.rows[i][c.x]), D.rows[i][c.y]]), c: col, ids: ok.map((i) => { groups["r" + i] = { rows: [i], v: D.rows[i][c.y], name: String(D.rows[i][c.x]) }; return "r" + i; }), ...named });
    } else {
      let g = groupUp(D, rows, c); if (c.sort) g = g.map((x, i) => [x, i]).sort(([a, i], [b, j]) => b.v - a.v || i - j).map(([x]) => x); if (!g.length) return;
      const ids = g.map((x) => { const id = `g:${q === null ? "" : q + ":"}${x.k}`; groups[id] = { rows: x.rows, v: x.v, name: String(x.k) + (q === null ? "" : `, ${q}`) }; return id; });
      if (c.kind === "bars") marks.push({ t: "bar", b: g.map((x) => [at(x.k) - 0.4, 0, 0.8, x.v, col]), ids }); else marks.push({ t: "line", p: g.map((x) => [at(x.k), x.v]), c: col, pins: true, ids, ...named });
    }
  });
  if (!marks.length) return null;
  const xs = marks.flatMap((m) => (m.b ? m.b.flatMap((b) => [b[0], b[0] + b[2]]) : m.p.map((p) => p[0]))), ys = marks.flatMap((m) => (m.b ? m.b.map((b) => b[3]) : m.p.map((p) => p[1]))), pad = (a, b, k) => { const d = (b - a || 1) * k; return [a - d, b + d]; };
  const barry = c.kind === "bars" || c.kind === "hist", yl = barry ? [Math.min(0, ...ys) * 1.05, Math.max(1e-9, ...ys) * 1.08] : pad(Math.min(...ys), Math.max(...ys), 0.08), xl = pad(Math.min(...xs), Math.max(...xs), text && !barry ? 0.12 : 0.05);
  if (split && !barry) yl[1] += (yl[1] - yl[0]) * 0.16; // room for the colour key
  const xt = text ? cats.map((k, i) => [i, String(k)]) : xk === "d" ? (() => { const a = Math.ceil(xl[0]), b = Math.floor(xl[1]), s = Math.max(1, Math.ceil((b - a) / 6)), o = []; for (let t = a; t <= b; t += s) o.push([t, shortDay(t)]); return o; })() : ticksFor(...xl);
  return { view: { k: "chart", marks, xlim: xl, ylim: yl, xt, yt: ticksFor(...yl), title, xlabel: c.x, ylabel: labUp(c), legend: split ? colour.map(String) : [], notes: [] }, groups, cfg: c };
}
const labUp = (c) => (c.kind === "hist" || c.how === "count" ? "rows" : c.how === "none" ? c.y : `${c.how === "sum" ? "total" : "average"} ${c.y}`);
function labCode(D, c0, title = "") {
  const c = labFix(D, c0), t = D.spec.id, q = (x) => JSON.stringify(x), out = ["import pandas as pd", "import matplotlib.pyplot as plt", "", `${t} = pd.read_csv(${q(D.spec.file)})`, ...(D.spec.prep || [])]; if (!c.kind) return out.join("\n");
  const press = (src) => (c.how === "count" ? `${src}.groupby(${q(c.x)}).size()` : `${src}.groupby(${q(c.x)})[${q(c.y)}].${c.how}()`), split = c.c && !c.mute; out.push("");
  if (c.kind === "hist") out.push(`plt.hist(${t}[${q(c.x)}], bins=12)`);
  else if (c.kind === "dots") out.push(...(split ? [`for name, part in ${t}.groupby(${q(c.c)}):`, `    plt.scatter(part[${q(c.x)}], part[${q(c.y)}], label=name)`, "plt.legend()"] : [`plt.scatter(${t}[${q(c.x)}], ${t}[${q(c.y)}])`]));
  else if (c.kind === "bars") out.push(`out = ${press(t)}`, ...(c.sort ? ['out = out.sort_values(ascending=False, kind="stable")'] : []), "plt.bar(out.index, out)");
  else out.push(...(split ? [`for name, part in ${t}.groupby(${q(c.c)}):`, `    out = ${press("part")}`, '    plt.plot(out.index, out, marker="o", label=name)', "plt.legend()"] : [`out = ${press(t)}`, 'plt.plot(out.index, out, marker="o")']));
  if (title) out.push(`plt.title(${q(title)})`); out.push(`plt.xlabel(${q(c.x)})`, `plt.ylabel(${q(labUp(c))})`); return out.join("\n");
}
// Is it the right chart for this? One sentence, the most useful one.
function labTip(D, c0) {
  const c = labFix(D, c0); if (!c.kind) return null; const xk = D.kind(c.x), many = new Set(D.rows.map((r) => r[c.x])).size;
  if (c.mute) return { ok: false, say: "Colour needs pins or a line. Bars here already show one thing each." };
  if (c.x === c.y) return { ok: false, say: "The same column twice always makes a perfect line. It tells you nothing." };
  if (c.c && D.kind(c.c) !== "s") return { ok: false, say: `\`${c.c}\` has lots of different values, so there are too many colours to follow. Colour works best with a few groups.` };
  if (c.kind === "line" && xk === "s") return { ok: false, say: `A line says one thing leads to the next. \`${c.x}\` has no order like that, so bars are more honest.` };
  if (c.kind === "bars" && xk !== "s" && many > 20) return { ok: false, say: "That's a lot of bars. If you care about the shape along the top, try a line." };
  if (c.kind === "line" && c.y && c.how === "sum" && D.rows.length > many * 1.5) return { ok: true, say: "This adds up all the rows at each point. If some have more rows than others, an average is fairer." };
  if (c.how === "sum" && /price|temp|size|minutes|fare/.test(c.y)) return { ok: false, say: `Adding up \`${c.y}\` doesn't mean much. An average would.` };
  if (c.kind === "bars" && c.x === "day" && !c.sort) return { ok: true, say: "pandas put the days in alphabetical order. Biggest first is easier to read here." };
  if (c.kind === "bars" && xk === "s" && !c.sort) return { ok: true, say: "Bars are right for comparing separate things. Put the biggest first and it reads itself." };
  if (c.kind === "bars") return { ok: true, say: "Bars start at zero, so their lengths can be compared fairly." };
  if (c.kind === "hist") return { ok: true, say: "Each bar counts how many rows landed in that range. Look for humps, gaps and lonely bars." };
  if (c.kind === "dots" && xk === "s") return { ok: true, say: "Every row is a pin, so you can see how spread out each group is." };
  if (c.kind === "dots") return { ok: true, say: "One pin for each row. Do they lean, or is it just a cloud?" };
  return { ok: true, say: "A line is right for something that changes in order. Look for climbs, drops and repeats." };
}
const labLean = (D, c) => { const p = D.rows.map((r) => [r[c.x], r[c.y]]), mx = p.reduce((n, q) => n + q[0], 0) / p.length, my = p.reduce((n, q) => n + q[1], 0) / p.length, s = (f) => p.reduce((n, q) => n + f(q), 0), r = s((q) => (q[0] - mx) * (q[1] - my)) / Math.sqrt(s((q) => (q[0] - mx) ** 2) * s((q) => (q[1] - my) ** 2)); return r > 0.3 ? "They rise together" : r < -0.3 ? "One goes up, the other goes down" : "There's no pattern"; };
