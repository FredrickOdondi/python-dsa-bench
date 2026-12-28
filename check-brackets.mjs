// The editor's bracket check (brackets.js), held against real Python: a bracket it marks must really stop the program,
// it must notice the slips learners make, and it must stay silent on every right program in the app.
import { readFileSync } from "node:fs"; import { join } from "node:path"; import { pythonJobs } from "./python.mjs";
export const bracketKit = (here) => { const read = (f) => readFileSync(join(here, f), "utf8"), ed = read("editor.js"); return new Function(`const state = { trace: null }, PJ = { open: false }, DT = { open: false }, deref = () => null, esc = String, CodeMirror = {};\n${ed.slice(ed.indexOf("const BUILTINS"), ed.indexOf("// Green names and drop-downs"))}\n${read("names.js")}\n${read("autocomplete.js")}\n${read("kinds.js")}\n${read("brackets.js")}\nreturn { bracketReport, bracketTip };`)(); };
const SHELF = 'shelf = ["chai", "samosa"]\n', PRICE = 'price = {"chai": 35, "samosa": 50}\n', BOT = "class Robot:\n    def __init__(self, name):\n        self.name = name\n        self.tools = []\n    def charge(self):\n        self.power = 1\n\n";
// [program, the line that's wrong, a word the explanation must have]
const SLIPS = [
  [SHELF + "for food in shelf:\n    print[food]", 3, "print(…)"], ["for i in range[3]:\n    print(i)", 1, "range(…)"], [SHELF + "print(len[shelf])", 2, "len(…)"],
  [PRICE + "for food in price:\n    print(price(food))", 3, "price[…]"], [SHELF + "print(shelf(0))", 2, "shelf[…]"], [PRICE + 'print(price{"chai"})', 2, "price[…]"], [SHELF + "print{shelf}", 2, "print(…)"],
  [SHELF + 'shelf.append["juice"]', 2, "shelf.append(…)"], [PRICE + 'print(price.get["chai"])', 2, "price.get(…)"], ['price = ["chai": 35, "samosa": 50]', 1, "{"], ['price = ("chai": 35)', 1, "{"],
  ['count = []\ncount["chai"] = 1', 2, "count = {}"], ['orders = ["chai", "chai"]\ncount = []\nfor food in orders:\n    count[food] = 1', 4, "count = {}"], [SHELF + "for food in shelf:\n    print(shelf[food])", 3, "already"],
  [SHELF + "for food in [shelf]:\n    print(food)", 2, "in shelf:"], [SHELF + "for i in range(shelf):\n    print(i)", 2, "range(len(shelf))"], ["nums = [1, 2, 3)", 1, "closed"], ['print("a"]', 1, "closed"],
  ["def double(n):\n    return n * 2\nprint(double[4])", 3, "double(…)"], ['name = "Asha"\nprint(name(0))', 2, "name[…]"], [BOT + 'pip = Robot["Pip"]', 8, "Robot(…)"], [BOT + 'pip = Robot{"Pip"}', 8, "Robot(…)"], ["total = 5\nprint(total(2))", 2, "a number"],
  ["words = input().split()\nfor w in words:\n    print(words(0))", 3, "words[…]"], ["def f(nums):\n    best = []\n    best[\"x\"] = 1\n    return best\nf([1])", 3, "best = {}"],
];
// Right programs that look a little like slips.
const FINE = ["def f(x: list[int]) -> dict[str, int]:\n    return {}\nprint(f([1]))", "a = [[1, 2], [3]]\nfor row in [a[0], a[1]]:\n    print(row)", "x = [1, 2, 3]\nprint(x[0:2], x[:1], x[1:])", "f = lambda n: n + 1\nprint(f(2), [lambda: 1][0]())", 'print(f"{len([1])} {({1: 2})[1]}")', "jobs = [print, len]\njobs[0](3)", "x = [1]\nx = print\nx(3)", "x = {}\nx = [1]\nprint(x[0])", 'd = {"a": [1, 2]}\nprint(d["a"][0])\nfor k in d: print(d[k])', 'rows = [{"a": 1}]\nfor r in rows:\n    print(r["a"])', "def go(f):\n    return f(2)\nprint(go(abs))", "list = [1, 2]\nprint(list[0])", "print([1, 2][0], (1, 2)[1], 'ab'[0])", "s = {1, 2}\nprint({x: x for x in s})", "x = 3\nprint((x) if x else {})", "from collections import defaultdict\nd = defaultdict(list)\nd['a'].append(1)\nprint(d['a'])", 'words = ["b", "a"]\nplace = {w: i for i, w in enumerate(words)}\nfor w in words:\n    print(place[w])', "a = [1]\nb = a\nfor i in range(len(a)): print(a[i])", "class A:\n    items = [1]\nprint(A.items[0], A().items[0])", 'x = ["a", "b"]\nfor x in x:\n    print(x[0])', "import math\nprint(math.floor(2.5))", "nums = [3]\nfor i, n in enumerate(nums):\n    print(nums[i], n)", 'grid = [["a"]]\nfor row in grid:\n    for c in range(len(row)):\n        print(row[c])'];
export async function checkBrackets(here, programs, { alone = false } = {}) {
  const K = bracketKit(here), problems = [], marked = [];
  for (const [code, line, word] of SLIPS) { const r = K.bracketReport(code); if (!r.some((x) => x.line === line - 1 && x.why.includes(word))) problems.push(`brackets: line ${line} of ${JSON.stringify(code)} should be marked: ${JSON.stringify(r)}`); }
  for (const code of FINE) { const r = K.bracketReport(code); if (r.length) problems.push(`brackets: nothing is wrong with ${JSON.stringify(code)}: ${r[0].why}`); }
  for (const code of new Set(programs)) { const r = K.bracketReport(code); if (r.length) marked.push([code, r]); }
  // whatever is marked, Python must refuse too (or, for `in [shelf]`, go round only once)
  const PY = `import sys, json, io, contextlib\nout = []\nfor code in json.load(sys.stdin):\n    b = io.StringIO()\n    try:\n        with contextlib.redirect_stdout(b): exec(code, {"__name__": "__main__", "input": lambda *a: "ann ben"})\n        out.append("")\n    except BaseException as e: out.append(type(e).__name__)\nprint(json.dumps(out))`;
  const all = [...SLIPS.map((s) => [s[0], K.bracketReport(s[0])]), ...marked], said = await pythonJobs(["-I", "-c", PY], [...all.map((m) => m[0]), ...FINE]);
  all.forEach(([code, r], i) => { if (!said[i] && !r.every((x) => /goes round once/.test(x.why))) problems.push(`brackets: marked, but Python is happy: ${r.map((x) => `line ${x.line + 1}: ${x.why}`).join("; ")}\n${code}`); });
  FINE.forEach((c, i) => { if (said[all.length + i]) problems.push(`brackets: this example is broken (${said[all.length + i]}): ${c}`); });
  // typed one key at a time, a right program must never be marked, apart from while a bracket is still open
  let keys = 0; if (alone) for (const code of [...new Set(programs)].filter((c) => !marked.some((m) => m[0] === c)).slice(0, 160)) for (let i = 1; i <= code.length; i++) { keys++; const r = K.bracketReport(code.slice(0, i)); if (r.length) { problems.push(`brackets, half typed: ${JSON.stringify(code.slice(Math.max(0, i - 60), i))} ${r[0].why}`); break; } }
  return { problems, slips: SLIPS.length, count: new Set(programs).size, marked: marked.length, keys };
}
