// The drop-down lists, compared with real Python: every word offered exists, and no method of an ordinary type is left out.
// Then every "thing.method" in the app's own programs is typed again, to make sure the list would have offered it.
import { readFileSync } from "node:fs"; import { join } from "node:path"; import { python } from "./python.mjs";
export const wordKit = (here) => new Function(`const state = { trace: null }, PJ = { open: false }, DT = { open: false }, deref = () => null, esc = String, definedNames = () => new Set(), CodeMirror = {};\n${readFileSync(join(here, "autocomplete.js"), "utf8")}\n${readFileSync(join(here, "kinds.js"), "utf8")}\nreturn { METHODS, MODULES, BUILTIN_FNS, ERRORS, KEYWORDS, MODULE_SAYS, membersFor, receiverOf, kindOf, maskOf, DT };`)();
const PY = `import sys, json, io, keyword, importlib, collections, builtins
sent = json.load(sys.stdin); out = []
own = {k: getattr(builtins, k) for k in ("list", "tuple", "dict", "set", "frozenset", "str", "int", "float", "bool")}
own.update({k: getattr(collections, k) for k in ("deque", "Counter", "defaultdict", "OrderedDict")})
for kind, words in sent["methods"].items():
    box = own.get(kind) or (io.TextIOWrapper if kind == "file" else importlib.import_module(kind))
    real = {w for w in dir(box) if not w.startswith("_")}
    if kind == "Counter": real.discard("fromkeys")
    full = kind in own or kind in ("math", "random", "itertools", "bisect", "heapq")
    if kind == "random": real = {w for w in real if not w.isupper() and not w.endswith("CONST")} | ({"BPF"} & set(words))
    for w in words:
        if not hasattr(box, w): out.append(f"{kind}.{w} is offered, but Python has no such thing")
    if full:
        for w in sorted(real - set(words)): out.append(f"{kind}.{w} is missing from the drop-down")
    if len(words) != len(set(words)): out.append(f"{kind}: a word is listed twice")
calls = {w for w in dir(builtins) if w[0].islower()} - {"copyright", "credits", "license", "exit", "quit"}
for w in sorted(calls - set(sent["builtins"])): out.append(f"{w}() is missing from the drop-down")
for w in sent["builtins"] + sent["errors"]:
    if not hasattr(builtins, w): out.append(f"{w} is offered, but Python has no such thing")
known = set(sent["known"])
for w in dir(builtins):
    if not w.startswith("_") and w not in known and w not in ("copyright", "credits", "license", "EnvironmentError", "True", "False", "None"): out.append(f"{w} would be marked red, but it's real Python")
print(json.dumps(out))`;
export function checkWords(here, programs) {
  const K = wordKit(here), names = (rows) => rows.map((r) => r[0]), editor = readFileSync(join(here, "editor.js"), "utf8");
  const known = new Function(`${editor.slice(editor.indexOf("const BUILTINS"), editor.indexOf("function definedNames"))}\nreturn [...BUILTINS];`)();
  const problems = JSON.parse(python(["-I", "-c", PY], JSON.stringify({ methods: Object.fromEntries(Object.entries(K.METHODS).map(([k, r]) => [k, names(r)])), builtins: names(K.BUILTIN_FNS), errors: names(K.ERRORS), known })));
  for (const [k, rows] of Object.entries(K.METHODS)) for (const r of rows) if (r.length !== 3 || !r[2]) problems.push(`${k}.${r[0]}: the row is broken`);
  for (const m of K.MODULES) if (!K.MODULE_SAYS[m] || !K.METHODS[m]) problems.push(`${m}: nothing to say about this module`);
  const left = []; let count = 0, sure = 0; const seen = new Set();
  for (const code of new Set(programs)) {
    let at = 0;
    for (const line of code.split("\n")) {
      const k = K.maskOf(line); // only dots outside quotes and comments
      for (const m of line.matchAll(/\.([A-Za-z_]\w*)/g)) {
        const before = line.slice(0, m.index); if (!/[\w\])"'}]$/.test(before) || /^\s*(from|import)\b/.test(line) || /#/.test(before) || (before.replace(/\\./g, "").match(/"/g) || []).length % 2 || (before.replace(/\\./g, "").match(/'/g) || []).length % 2) continue;
        const who = K.receiverOf(before); if (!who || /^\d/.test(who) || /^_+$/.test(m[1]) || (/^self\b/.test(who) && !/^\s*class\s/m.test(code))) continue; count++; // ____ is a blank to fill in
        const got = K.membersFor(who, code, at + before.length - who.length); if (got.label !== "any") sure++;
        if (!got.rows.some((r) => r[0] === m[1])) { const say = `${who}.${m[1]} isn't offered (${got.head})`; if (!seen.has(say)) { seen.add(say); left.push([code, `${say}\n      ${line.trim()}`]); } }
      }
      at += line.length + 1;
    }
  }
  // Some lessons show a mistake on purpose, and some cells need the cells before them. Python says so itself: not offering those is right.
  const RUN = `import sys, json, io, contextlib\nout = []\nfor code in json.load(sys.stdin):\n    try:\n        with contextlib.redirect_stdout(io.StringIO()): exec(code, {"__name__": "__main__", "input": lambda *a: (_ for _ in ()).throw(EOFError())})\n        out.append("")\n    except BaseException as e: out.append(type(e).__name__)\nprint(json.dumps(out))`;
  if (left.length) JSON.parse(python(["-I", "-c", RUN], JSON.stringify(left.map((l) => l[0])))).forEach((e, i) => { if (!e || (e === "EOFError" && /^\s*class\s/m.test(left[i][0]))) problems.push(left[i][1]); });
  return { problems, count, sure, words: Object.values(K.METHODS).reduce((n, r) => n + r.length, 0) };
}
export function programsIn(x, out = []) { if (typeof x === "string") { if (/^\s*(def |class |import |from |for |while |[a-z_]\w* = )/m.test(x) && /\n/.test(x) && !/<\w+/.test(x)) out.push(x); } else if (x && typeof x === "object") for (const k in x) programsIn(x[k], out); return out; }
