// "Learn it by hand": the rounds and the small sums behind them, with no page in them,
// so check-hands.mjs can hold every line and every answer against real Python.
const HAND_PARTS = ["Lists", "Loops", "Dictionaries", "Which one?", "Brackets", "Objects", "Cheat codes"];
const HAND_LIST = [
  { id: "fill", part: 0, title: "Fill the shelf" }, { id: "reach", part: 0, title: "Reach for one" }, { id: "change", part: 0, title: "Change what's there" }, { id: "say-list", part: 0, title: "Say it in Python: lists" },
  { id: "fold", part: 1, title: "The same thing, again and again" }, { id: "be", part: 1, title: "Be the loop" }, { id: "inout", part: 1, title: "Inside the loop, or after it?" }, { id: "say-loop", part: 1, title: "Say it in Python: loops" },
  { id: "label", part: 2, title: "Name the drawers" }, { id: "ask", part: 2, title: "Ask by name" }, { id: "count", part: 2, title: "Count with drawers" }, { id: "say-dict", part: 2, title: "Say it in Python: dictionaries" },
  { id: "choose", part: 3, title: "Which one do I need?" },
  { id: "br-make", part: 4, title: "Which bracket makes it?" }, { id: "br-use", part: 4, title: "Something in front of it" }, { id: "br-loop", part: 4, title: "Brackets in a loop" }, { id: "br-fix", part: 4, title: "Find the bad bracket" }, { id: "say-br", part: 4, title: "Say it in Python: brackets" },
  { id: "ob-build", part: 5, title: "Build two by hand" }, { id: "ob-self", part: 5, title: "Who is self?" }, { id: "ob-fact", part: 5, title: "A fact, or a job?" }, { id: "ob-climb", part: 5, title: "Who knows how?" }, { id: "ob-team", part: 5, title: "A loop over robots" }, { id: "say-ob", part: 5, title: "Say it in Python: objects" },
  { id: "cc-eq", part: 6, title: "One = or two?" }, { id: "cc-colon", part: 6, title: "What does the : own?" }, { id: "cc-out", part: 6, title: "Shown, or handed back?" }, { id: "cc-err", part: 6, title: "Read it from the bottom" }, { id: "say-cc", part: 6, title: "Say it in Python: all of it" },
];
const pyLit = (v) => (typeof v === "string" ? `"${v}"` : String(v));
const listText = (l) => `[${l.map(pyLit).join(", ")}]`, dictText = (d) => `{${d.map(([k, v]) => `${pyLit(k)}: ${pyLit(v)}`).join(", ")}}`;

// ---------- lists ----------
// One move of the hand on the shelf: the shelf after it, and the line that says it.
function shelfMove(list, [op, a, b]) {
  const l = [...list];
  if (op === "append") { l.push(a); return { list: l, line: `shelf.append(${pyLit(a)})` }; }
  if (op === "pop") { l.pop(); return { list: l, line: "shelf.pop()" }; }
  if (op === "out") { l.splice(a, 1); return { list: l, line: `shelf.pop(${a})` }; }
  if (op === "swap") { l[a] = b; return { list: l, line: `shelf[${a}] = ${pyLit(b)}` }; }
  l.splice(a, 0, b); return { list: l, line: `shelf.insert(${a}, ${pyLit(b)})` };
}
// Where shelf[i] is, counted from the start or back from the end. null: nothing there.
const reachPlace = (n, i) => { const k = i < 0 ? n + i : i; return k >= 0 && k < n ? k : null; };
const FILL_WANT = ["chai", "samosa", "chai", "mandazi"];
const REACH = { shelf: ["chai", "samosa", "mandazi", "juice"], asks: [1, 0, 3, -1, 4] };
const CHANGES = [
  { from: ["chai", "samosa", "mandazi"], want: ["chai", "juice", "mandazi"], say: "The samosas ran out. Put juice in their place." },
  { from: ["chai", "juice", "mandazi"], want: ["juice", "mandazi"], say: "Take the chai off." },
  { from: ["juice", "mandazi"], want: ["juice", "chapati", "mandazi"], say: "Chapati goes between the juice and the mandazi." },
];

// ---------- loops ----------
const LOOP_SHELF = ["chai", "samosa", "mandazi"], LOOP_CODE = [`shelf = ${listText(LOOP_SHELF)}`, "for food in shelf:", "    print(food)", 'print("Closed")'];
// Every choice Python makes in that program: which line is next, and which item the tag moves to.
function beLoop(n) {
  const out = []; for (let i = 0; i <= n; i++) { out.push({ ask: "line", want: 2, i }); if (i < n) out.push({ ask: "item", want: i, i }, { ask: "line", want: 3, i }); }
  out.push({ ask: "line", want: 4, i: n }); return out;
}
// The bill: three lines that each sit inside the loop or outside it.
const BILL = [3, 5, 2], BILL_GOALS = [{ paper: ["10"], say: "One total at the end." }, { paper: ["3", "8", "10"], say: "The total so far, after every price." }, { paper: ["3", "5", "2"], say: "Each price by itself." }];
function billCode({ zero, add, show }) {
  const t = "total = 0", a = "total = total + price", p = "print(total)", inside = [zero && t, add && a, show && p].filter(Boolean), after = [!add && a, !show && p].filter(Boolean);
  return [`prices = ${listText(BILL)}`, ...(zero ? [] : [t]), "for price in prices:", ...inside.map((l) => "    " + l), ...after];
}
// What happens, line by line: [line, price held, total, printed]. An empty loop can't start at all.
function billRun(where) {
  const code = billCode(where), at = (l) => code.findIndex((x) => x.trim() === l) + 1, steps = [], paper = []; let total = null, price = null;
  if (!where.zero && !where.add && !where.show) return { code, steps, paper, error: true };
  const put = (line) => steps.push([line, price, total, paper.length]), zero = () => { total = 0; put(at("total = 0")); }, add = () => { total += BILL[price]; put(at("total = total + price")); }, show = () => { paper.push(String(total)); put(at("print(total)")); };
  put(1); if (!where.zero) zero();
  for (let i = 0; i < BILL.length; i++) { price = i; put(at("for price in prices:")); if (where.zero) zero(); if (where.add) add(); if (where.show) show(); }
  put(at("for price in prices:")); if (!where.add) add(); if (!where.show) show();
  return { code, steps, paper };
}

// ---------- dictionaries ----------
const LABEL_WANT = [["chai", 30], ["samosa", 50], ["mandazi", 10]], PRICE = [["chai", 35], ["samosa", 50], ["mandazi", 10]];
const setDrawer = (d, k, v) => (d.some(([a]) => a === k) ? d.map((x) => (x[0] === k ? [k, v] : x)) : [...d, [k, v]]);
// ask: the line. open: the drawer it opens. ans: what comes back when no drawer is the answer.
const DICT_ASKS = [
  { ask: 'price["samosa"]', open: "samosa", yes: "Straight to the right drawer. You didn't look in the others, and neither does Python." },
  { ask: 'price["juice"]', ans: "error", yes: "There's no drawer called juice. Python stops with a `KeyError`: a key it couldn't find." },
  { ask: "price[0]", ans: "error", yes: "Drawers have names, not numbers. Python looks for a drawer called 0, and there isn't one." },
  { ask: 'price.get("juice", 0)', ans: "0", yes: "`.get` is the careful way to ask. No drawer called juice, so you get the 0 you said to use instead." },
  { ask: '"chai" in price', ans: "True", yes: "`in` only asks if there's a drawer with that name. There is, so `True`." },
  { ask: 'price["mandazi"]', open: "mandazi", yes: "Name in, value out. That's all a dictionary does." },
];
const ORDERS = ["chai", "samosa", "chai", "chai", "mandazi", "samosa"], COUNT_CODE = [`orders = ${listText(ORDERS)}`, "count = {}", "for food in orders:", "    if food in count:", "        count[food] = count[food] + 1", "    else:", "        count[food] = 1"];
const countLine = (d, k) => (d.some(([a]) => a === k) ? `count[${pyLit(k)}] = count[${pyLit(k)}] + 1` : `count[${pyLit(k)}] = 1`);
const countOne = (d, k) => setDrawer(d, k, (d.find(([a]) => a === k)?.[1] || 0) + 1);

// ---------- which one? ----------
const CHOOSE = [
  { q: "Who is third in the queue?", a: "list", why: "Third is a place in a row. A list keeps things in order, so you can count to it.", line: "queue[2]", shelf: ["Asha", "Ben", "Cy", "Dee"], at: 2 },
  { q: "What is Amina's phone number?", a: "dict", why: "You have a name and you want what goes with it. That's a drawer with her name on.", line: 'phone["Amina"]', drawers: [["Brian", "0711"], ["Amina", "0722"], ["Dan", "0733"]], open: "Amina" },
  { q: "Print a ticket for everybody in the queue.", a: "loop", why: "The same job for each one. Say it once, and let the loop go round.", line: "for person in queue:", shelf: ["Asha", "Ben", "Cy", "Dee"], go: "person" },
  { q: "How many of each food did we sell?", a: "dict", why: "One number for every name. Each food gets its own drawer, and you add 1 to it.", line: 'sold["chai"]', drawers: [["chai", 12], ["samosa", 7], ["juice", 3]], open: "chai" },
  { q: "Which songs play next, in what order?", a: "list", why: "Order matters, and the same song could come twice. A list allows both.", line: "songs[0]", shelf: ["Sura", "Nairobi", "Sura"], at: 0 },
  { q: "Add up everything on the bill.", a: "loop", why: "You add one price, then the next, then the next. That's a loop with a total outside it.", line: "for price in prices:", shelf: [3, 5, 2], go: "price" },
];

// ---------- say it in Python ----------
// Each one runs on two different setups, so a typed-in answer can't pass. What counts is what the names hold after it, and what it printed.
const SAY = {
  "say-list": [
    { say: "Put juice at the end of the shelf.", setups: ['shelf = ["chai", "samosa"]', 'shelf = ["mandazi"]'], sol: 'shelf.append("juice")', nudge: "You did this with your hand in the first round. The line starts with `shelf.` and the word means “add to the end”.", no: ['shelf = ["chai", "samosa", "juice"]', 'shelf.append(juice)'] },
    { say: "Print the first thing on the shelf.", setups: ['shelf = ["chai", "samosa", "mandazi"]', 'shelf = ["juice", "chai"]'], sol: "print(shelf[0])", nudge: "How many steps is the first one from the start? Put that number in square brackets after `shelf`.", no: ['print("chai")', "print(shelf[1])", "shelf[0]"] },
    { say: "Number 1 has run out. Put chapati there instead.", setups: ['shelf = ["chai", "samosa", "mandazi"]', 'shelf = ["juice", "chai"]'], sol: 'shelf[1] = "chapati"', nudge: "Point at the place with square brackets, then use `=` to put something new there.", no: ['shelf.append("chapati")', 'shelf.insert(1, "chapati")', 'shelf[0] = "chapati"'] },
    { say: "Print how many things are on the shelf.", setups: ['shelf = ["chai", "samosa", "mandazi"]', 'shelf = ["juice"]'], sol: "print(len(shelf))", nudge: "`len(…)` counts what's in a list. You still have to print it.", no: ["print(3)", "len(shelf)"] },
  ],
  "say-loop": [
    { say: "Print everything on the shelf, one on each line.", setups: ['shelf = ["chai", "samosa", "mandazi"]', 'shelf = ["juice", "chai"]'], sol: "for food in shelf:\n    print(food)", nudge: "Two lines. The first one says `for`, a name you choose, `in`, and the list. It ends with `:`. The second is pushed in by 4 spaces.", no: ["print(shelf)", "for food in shelf:\n    print(shelf)"] },
    { say: "Print everything on the shelf. Then print `Closed` once, at the very end.", setups: ['shelf = ["chai", "samosa", "mandazi"]', 'shelf = ["juice", "chai"]'], sol: 'for food in shelf:\n    print(food)\nprint("Closed")', nudge: "A line at the left edge comes after the loop, so it happens once.", no: ['for food in shelf:\n    print(food)\n    print("Closed")'] },
    { say: "Add every price to `total`, then print the total once.", setups: ["prices = [3, 5, 2]\ntotal = 0", "prices = [4, 1]\ntotal = 0"], sol: "for price in prices:\n    total = total + price\nprint(total)", nudge: "`total` already starts at 0. Inside the loop, add this price to it. Print after the loop.", no: ["for price in prices:\n    total = price\nprint(total)", "for price in prices:\n    total = total + price\n    print(total)", "print(10)"] },
    { say: "Print only the prices that are more than 3.", setups: ["prices = [3, 5, 2, 4]", "prices = [6, 1, 9]"], sol: "for price in prices:\n    if price > 3:\n        print(price)", nudge: "Ask an `if` question about this price, inside the loop. The print goes inside the `if`, so it's pushed in twice.", no: ["for price in prices:\n    if price >= 3:\n        print(price)", "for price in prices:\n    print(price > 3)"] },
  ],
  "say-dict": [
    { say: "Juice costs 40. Give it a drawer in `price`.", setups: ['price = {"chai": 35, "samosa": 50}', 'price = {"mandazi": 10}'], sol: 'price["juice"] = 40', nudge: "Name of the dictionary, the new key in square brackets, then `=` and the value.", no: ['price.append("juice")', 'price[juice] = 40', 'price["juice"] = "40"'] },
    { say: "Print what a samosa costs.", setups: ['price = {"chai": 35, "samosa": 50}', 'price = {"samosa": 45, "juice": 40}'], sol: 'print(price["samosa"])', nudge: "Open the drawer by its name, and print what's in it.", no: ["print(50)", "print(price[1])", 'print("samosa")'] },
    { say: "Print every food with its price next to it, like `chai 35`.", setups: ['price = {"chai": 35, "samosa": 50, "mandazi": 10}', 'price = {"juice": 40, "chai": 30}'], sol: "for food in price:\n    print(food, price[food])", nudge: "A loop over a dictionary gives you the names on the drawers. Use each name to open its drawer.", no: ["for food in price:\n    print(food)", "print(price)"] },
    { say: "Count the orders. At the end, `count` has a drawer for every food, with how many times it was ordered.", setups: ['orders = ["chai", "samosa", "chai"]\ncount = {}', 'orders = ["juice", "juice", "chai", "juice"]\ncount = {}'], sol: "for food in orders:\n    count[food] = count.get(food, 0) + 1", nudge: "Go through the orders. For each one: is there a drawer already? Then add 1. If not, make it with 1 in it. Or do both at once with `count.get(food, 0) + 1`.", no: ["for food in orders:\n    count[food] = 1", "for food in orders:\n    count[food] = count[food] + 1"] },
  ],
};
const SAY_WATCH = ["shelf", "prices", "total", "price", "orders", "count"];
// A traced value as plain text, to compare two runs.
function plainOf(v, step) {
  if (!v) return "?"; if (v[0] === "N") return "None"; if (v[0] !== "r") return v[0] + ":" + v[1];
  const e = step.h[v[1]]; if (!e) return "?"; if (e[0] === "dict") return `{${e[1].map(([k, x]) => plainOf(k, step) + "=" + plainOf(x, step)).join()}}`;
  if (e[0] === "obj") return `${e[1]}(${Object.entries(e[2]).map(([k, x]) => k + "=" + plainOf(x, step)).join()})`;
  return Array.isArray(e[1]) ? `${e[0]}[${e[1].map((x) => plainOf(x, step)).join()}]` : e[0];
}
// Compares what they wrote with a program known to be right, on both setups. names: the ones the setup made.
function judgeSay(task, mine, right) {
  for (const k of [0, 1]) {
    const m = mine[k], r = right[k]; if (m.error) return { ok: false, error: m.error, k };
    const a = m.steps.at(-1), b = r.steps.at(-1), out = (t) => t.steps.reduce((o, s) => s.o ?? o, "").trimEnd(), names = [...SAY_WATCH.filter((n) => new RegExp(`^${n} =`, "m").test(task.setups[k])), ...(task.names || [])];
    const off = names.find((n) => plainOf(a.f[0].v[n], a) !== plainOf(b.f[0].v[n], b));
    if (off || out(m) !== out(r)) return { ok: false, k, off, out: out(m), want: out(r) };
  }
  return { ok: true };
}
