// What kind of value is this piece of code? "text.strip()" → "str", "words[0]" → "str", "len(x)" → "int".
// kindOf(expression, { code, upto }) → a key of METHODS, { obj, fields } for the learner's own class, or null when it can't tell.
// Inlined after autocomplete.js in the same block. Reads METHODS, MODULES, typeFromTrace, elementTypeFromTrace, DT.

// The same text with everything inside quotes and brackets blanked out, so what's left is the shape of the line.
function maskOf(s) {
  let d = 0, q = "", o = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === "\\") { o += "··".slice(0, Math.min(2, s.length - i)); i++; continue; } if (c === q) { q = ""; o += d ? "·" : c; } else o += "·"; }
    else if (c === '"' || c === "'") { q = c; o += d ? "·" : c; }
    else if ("([{".includes(c)) { o += d ? "·" : c; d++; }
    else if (")]}".includes(c)) { if (--d < 0) break; o += d ? "·" : c; }
    else if (c === "#" && !d) break;
    else o += d ? "·" : c;
  }
  return o;
}
const partsOf = (s) => { const k = maskOf(s), out = []; let a = 0; for (let i = 0; i <= k.length; i++) if (i === k.length || k[i] === ",") { const p = s.slice(a, i).trim(); if (p) out.push(p); a = i + 1; } return out; };
// The thing just before a dot, read backwards: names, dots, calls, [places] and quoted text.
function receiverOf(s) {
  let i = s.length;
  const quoteStart = (at) => { const q = s[at]; let j = at - 1; while (j >= 0 && !(s[j] === q && s[j - 1] !== "\\")) j--; return j; };
  for (;;) {
    const c = s[i - 1]; if (!c) break;
    if (")]}".includes(c)) {
      let d = 0, j = i - 1;
      for (; j >= 0; j--) { if (s[j] === '"' || s[j] === "'") { j = quoteStart(j); if (j < 0) return ""; } else if (")]}".includes(s[j])) d++; else if ("([{".includes(s[j]) && !--d) break; }
      if (j < 0) return ""; i = j; if (s[i] !== "{" && /[\w)\]"']/.test(s[i - 1] || "")) continue; break;
    }
    if (c === '"' || c === "'") { i = quoteStart(i - 1); if (i < 0) return ""; const p = /(^|[^\w])([rbfuRBFU]{1,2})$/.exec(s.slice(0, i)); if (p) i -= p[2].length; break; }
    if (/\w/.test(c)) { while (/\w/.test(s[i - 1] || "")) i--; if (s[i - 1] === ".") { i--; continue; } break; }
    break;
  }
  return s.slice(i).trim();
}

const FROM_CALL = { input: "str", str: "str", repr: "str", chr: "str", ascii: "str", bin: "str", hex: "str", oct: "str", format: "str", int: "int", len: "int", ord: "int", hash: "int", id: "int", float: "float", bool: "bool", isinstance: "bool", any: "bool", all: "bool", callable: "bool", hasattr: "bool", list: "list", sorted: "list", dir: "list", tuple: "tuple", divmod: "tuple", dict: "dict", defaultdict: "defaultdict", OrderedDict: "OrderedDict", Counter: "Counter", set: "set", frozenset: "frozenset", deque: "deque", open: "file" };
const FROM_MODULE = { "math.": "float", "math.floor": "int", "math.ceil": "int", "math.gcd": "int", "math.lcm": "int", "math.isqrt": "int", "math.factorial": "int", "math.comb": "int", "math.perm": "int", "math.trunc": "int", "math.isclose": "bool", "math.isnan": "bool", "math.isinf": "bool", "math.isfinite": "bool", "math.prod": null, "math.modf": "tuple", "math.frexp": "tuple",
  "random.randint": "int", "random.randrange": "int", "random.random": "float", "random.uniform": "float", "random.gauss": "float", "random.sample": "list", "random.choices": "list", "json.dumps": "str", "re.findall": "list", "re.split": "list", "re.sub": "str", "string.": "str", "bisect.": "int", "bisect.insort": null, "heapq.nlargest": "list", "heapq.nsmallest": "list" };
const ANN = { str: "str", int: "int", float: "float", bool: "bool", list: "list", dict: "dict", set: "set", tuple: "tuple", deque: "deque" };
// Last resort: what people usually keep in a name like this. Only used to decide what to list first.
const guessKind = (n) => (/^(text|word|name|sentence|line|letter|ch|char|string|msg|message|title|phrase|answer|guess|s|c|t|w)$|_(text|word|name)$/.test(n) ? "str" : /^(words|names|nums|numbers|items|lst|arr|stack|scores|lines|values|letters)$|_list$/.test(n) ? "list" : null);

const wordRe = (n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const both = (a, b) => (a === "str" || b === "str" ? "str" : a === "float" || b === "float" ? (a && b ? "float" : null) : a === b ? a : null);
const INTS = new Set(["int", "bool"]);

function methodGives(owner, name, args, own, C, n) {
  if (owner && typeof owner === "object") { const at = new RegExp(`^class\\s+${wordRe(owner.obj)}\\b`, "m").exec(C.code); return at ? returnKind(name, C, n, at.index) : null; }
  if (!owner && !DT.open && METHODS.str.some((r) => r[0] === name) && !["list", "tuple", "dict", "set", "deque"].some((k) => METHODS[k].some((r) => r[0] === name))) owner = "str";
  if (!owner) return null;
  if (/^is|^(starts|ends)with$/.test(name)) return "bool";
  if (/^(count|r?find|r?index|bit_\w+)$/.test(name)) return "int";
  if (owner === "str") return /^(r?split|splitlines)$/.test(name) ? "list" : /^r?partition$/.test(name) ? "tuple" : /^(encode|maketrans)$/.test(name) ? null : METHODS.str.some((r) => r[0] === name) ? "str" : null;
  if (name === "copy") return owner;
  if (name === "most_common") return "list";
  if (/^(get|pop|popleft|setdefault)$/.test(name)) return elemOf(own, C, n + 1, "value") || (name === "get" && args[1] ? kindOf(args[1], C, n + 1) : null);
  if (/^(union|intersection|difference|symmetric_difference)$/.test(name)) return owner;
  return null;
}
// What the learner's own function hands back: the first return we can read.
function returnKind(name, C, n, from = 0) {
  const lines = C.code.split("\n"); let at = 0, pad = -1;
  for (const l of lines) {
    const end = at + l.length, ind = l.search(/\S/), start = at; at = end + 1; if (start < from || ind < 0) continue;
    if (pad >= 0 && ind <= pad) break;
    if (pad < 0) { if (new RegExp(`^\\s*def\\s+${wordRe(name)}\\s*\\(`).test(l)) pad = ind; continue; }
    const r = /^\s*return\s+(.+)$/.exec(l); if (r) { const k = kindOf(r[1], { code: C.code, upto: start + ind }, n + 2); if (k) return k; }
  }
  return null;
}

function kindOf(e, C, n = 0) {
  e = (e || "").trim(); if (!e || n > 8) return null;
  const k = maskOf(e); e = e.slice(0, k.length); let m;
  if ((m = / if .+ else /.exec(k))) return kindOf(e.slice(0, m.index), C, n + 1) || kindOf(e.slice(m.index + m[0].length), C, n + 1);
  if (/^lambda\b/.test(k)) return null;
  if (k.includes(",")) return "tuple";
  if ((m = /\sor\s/.exec(k))) return kindOf(e.slice(0, m.index), C, n + 1) || kindOf(e.slice(m.index + 4), C, n + 1);
  if (/^not\s|\s(and|in|is)\s|[<>]|[=!]=/.test(k)) return DT.open ? null : "bool";
  if ((m = /^(.*[^\s*\/%+\-(,])\s*(\*\*|\/\/|[+\-*\/%|&])\s*(\S.*)$/.exec(k)) && !/\de$/i.test(m[1])) {
    const a = kindOf(e.slice(0, m[1].length), C, n + 1), b = kindOf(e.slice(k.length - m[3].length), C, n + 1);
    if (m[2] === "%" && a === "str") return "str"; if (m[2] === "/") return (INTS.has(a) || a === "float") && b ? "float" : null;
    if ((m[2] === "+" || m[2] === "*") && (a === "list" || b === "list")) return "list"; if (INTS.has(a) && INTS.has(b)) return "int"; return both(a, b);
  }
  if (/^[-+]/.test(k)) return kindOf(e.slice(1), C, n + 1);
  if (/^[rbfu]{0,2}["'][^.\[]*$/i.test(k)) return /^r?b/i.test(k) ? null : "str";
  if (/^\d[\d_]*$/.test(k)) return "int"; if (/^\d[\d_]*\.\d*(e-?\d+)?$|^\.\d+$|^\d+e-?\d+$/i.test(k)) return "float";
  if (/^(True|False)$/.test(k)) return "bool"; if (k === "None") return null;
  if (/^\[·*\]?$/.test(k)) return "list";
  if (/^\{·*\}?$/.test(k)) { const x = e.slice(1).replace(/\}$/, ""); return !x.trim() || /:/.test(maskOf(x)) ? "dict" : "set"; }
  if (/^\(·*\)$/.test(k)) { const x = e.slice(1, -1), y = maskOf(x); return !x.trim() || y.includes(",") ? "tuple" : / for /.test(y) ? null : kindOf(x, C, n + 1); }
  if ((m = /^(.*?)([A-Za-z_]\w*)\(·*\)$/.exec(k))) {
    const own = e.slice(0, Math.max(0, m[1].length - 1)), name = m[2], args = partsOf(e.slice(m[1].length + name.length + 1, -1));
    if (!m[1]) {
      if (new RegExp(`^\\s*def\\s+${name}\\s*\\(`, "m").test(C.code)) return returnKind(name, C, n);
      if (new RegExp(`^\\s*class\\s+${name}\\b`, "m").test(C.code)) return { obj: name, fields: [] };
      if (/^(min|max)$/.test(name) && !DT.open) return args.length > 1 ? kindOf(args[0], C, n + 1) : elemOf(args[0], C, n + 1, "key");
      if (/^(abs|sum|round)$/.test(name) && !DT.open) { const a = name === "sum" ? elemOf(args[0], C, n + 1, "key") : kindOf(args[0], C, n + 1); return name === "round" && a && args.length < 2 ? "int" : INTS.has(a) ? "int" : a === "float" ? "float" : null; }
      if (FROM_CALL[name]) return FROM_CALL[name];
      const lib = new RegExp(`^\\s*from\\s+(\\w+)\\s+import\\b.*\\b${name}\\b`, "m").exec(C.code); return lib ? moduleGives(lib[1], name, args, C, n) : null;
    }
    if (!m[1].endsWith(".")) return null;
    const mod = moduleOf(own, C); return mod ? moduleGives(mod, name, args, C, n) : methodGives(kindOf(own, C, n + 1), name, args, own, C, n);
  }
  if ((m = /^(.+)\[·*\]$/.exec(k))) { const base = e.slice(0, m[1].length), at = maskOf(e.slice(m[1].length + 1, -1)); return at.includes(":") ? kindOf(base, C, n + 1) : elemOf(base, C, n + 1, "value"); }
  if ((m = /^(.+)\.([A-Za-z_]\w*)$/.exec(k))) { const own = e.slice(0, m[1].length), mod = moduleOf(own, C); return mod ? (FROM_MODULE[`${mod}.`] ?? null) : fieldKind(m[2], C, n); }
  return /^[A-Za-z_]\w*$/.test(k) ? nameKind(k, C, n) : null;
}
function moduleOf(name, C) {
  if (!/^[A-Za-z_]\w*$/.test(name)) return null;
  const m = new RegExp(`^\\s*import\\s+(?:.*,\\s*)?(\\w+)\\s+as\\s+${name}\\b`, "m").exec(C.code); if (m) return MODULES.has(m[1]) ? m[1] : null;
  return MODULES.has(name) && !new RegExp(`^\\s*${name}\\s*=(?!=)|^\\s*from\\s+${name}\\s+import\\s.*\\b${name}\\b`, "m").test(C.code) ? name : null;
}
function moduleGives(mod, name, args, C, n) {
  if (mod === "random" && name === "choice") return elemOf(args[0], C, n + 1, "value");
  if (mod === "collections") return FROM_CALL[name] || null;
  return `${mod}.${name}` in FROM_MODULE ? FROM_MODULE[`${mod}.${name}`] : FROM_MODULE[`${mod}.`] ?? null;
}
// self.items = [] somewhere in the code tells us what .items holds.
function fieldKind(name, C, n) { for (const m of C.code.matchAll(new RegExp(`^([ \\t]*)self\\.${name}\\s*=(?!=)\\s*(.+)$`, "gm"))) { const k = kindOf(m[2], { code: C.code, upto: m.index + m[1].length }, n + 1); if (k) return k; } return null; }

// One thing out of a collection. want "key" = what a loop gives you, "value" = what [ ] gives you (they differ for a dict).
function elemOf(e, C, n, want) {
  e = (e || "").trim(); if (!e || n > 8) return null;
  const k = maskOf(e), body = () => e.slice(1).replace(/[\])}]$/, ""); let m; e = e.slice(0, k.length);
  if (/^[\[({]·*[\])}]?$/.test(k)) {
    const x = body(), y = maskOf(x); if ((m = / for /.exec(y))) return kindOf(x.slice(0, m.index), { code: C.code, upto: C.upto, line: e }, n + 1);
    const first = partsOf(x)[0]; if (!first) return null; const c = k[0] === "{" ? maskOf(first).indexOf(":") : -1;
    return kindOf(c < 0 ? first : want === "key" ? first.slice(0, c) : first.slice(c + 1), C, n + 1);
  }
  if ((m = /^(.*?)([A-Za-z_]\w*)\(·*\)$/.exec(k))) {
    const own = e.slice(0, Math.max(0, m[1].length - 1)), name = m[2], arg = partsOf(e.slice(m[1].length + name.length + 1, -1))[0];
    if (!m[1]) { if (name === "range") return "int"; if (/^(sorted|list|set|tuple|reversed|frozenset|deque|iter)$/.test(name)) return elemOf(arg, C, n + 1, "key"); if (/^(enumerate|zip)$/.test(name)) return "tuple"; if (name === "Counter") return want === "key" ? elemOf(arg, C, n + 1, "key") : "int"; if (/^(defaultdict|map)$/.test(name) && (name === "map" || want === "value")) return FROM_CALL[arg] || null; }
    else { if (/^(r?split|splitlines)$/.test(name) && !DT.open) return "str"; if (/^(items|most_common)$/.test(name)) return "tuple"; if (name === "keys") return elemOf(own, C, n + 1, "key"); if (name === "values") return elemOf(own, C, n + 1, "value"); if (name === "copy") return elemOf(own, C, n + 1, want); if (/^(choices|sample)$/.test(name)) return elemOf(arg, C, n + 1, "value"); }
  }
  if (/^.+\[·*:·*\]$/.test(k) || (/\]$/.test(k) && maskOf(e.slice(k.lastIndexOf("[") + 1, -1)).includes(":"))) return elemOf(e.slice(0, k.lastIndexOf("[")), C, n + 1, want);
  if (kindOf(e, C, n + 1) === "str") return "str";
  if (/^[A-Za-z_]\w*$/.test(k)) {
    for (const b of bindingsOf(k, C)) if (b.expr && !b.of) { const got = elemOf(b.expr, { code: C.code, upto: b.at }, n + 1, want); if (got) return got; }
    const f = kindOf(e, C, n + 1) === "list" && new RegExp(`\\b${k}\\.append\\((.+)\\)\\s*$`, "m").exec(C.code); if (f) return kindOf(f[1], { code: C.code, upto: f.index }, n + 1);
    const p = paramOf(k, C, n); if (p) return p.elem(want);
    return want === "value" || kindOf(e, C, n + 1) !== "dict" ? elementTypeFromTrace(k) : null;
  }
  if ((m = /\.([A-Za-z_]\w*)$/.exec(k))) { for (const f of C.code.matchAll(new RegExp(`^([ \\t]*)self\\.${m[1]}\\s*=(?!=)\\s*(.+)$`, "gm"))) { const got = elemOf(f[2], { code: C.code, upto: f.index + f[1].length }, n + 1, want); if (got) return got; } const a = new RegExp(`self\\.${m[1]}\\.append\\((.+)\\)\\s*$`, "m").exec(C.code); if (a) return kindOf(a[1], { code: C.code, upto: a.index }, n + 1); }
  return null;
}

// Every place a name gets its value, nearest above the cursor first: `x = …`, `a, b = …`, `for x in …`.
function bindingsOf(name, C) {
  const W = new RegExp(`(^|[^\\w.])${wordRe(name)}(?![\\w])`), out = [], lines = C.code.split("\n"); let at = 0;
  const [from, to, head] = scopeOf(C);
  lines.forEach((l, i) => {
    const start = at; at += l.length + 1; if (!W.test(l)) return;
    const pad = Math.max(0, l.search(/\S/)); let m = /^\s*([A-Za-z_][\w\s,]*?)\s*(?::\s*([A-Za-z_]\w*)[^=]*)?=(?!=)\s*(.*)$/.exec(l);
    if (m) {
      const names = m[1].split(",").map((x) => x.trim()).filter(Boolean), spot = names.indexOf(name);
      if (spot >= 0) {
        let rhs = m[3]; for (let j = i + 1; /^[\[({]·*$/.test(maskOf(rhs)) && j < Math.min(lines.length, i + 40); j++) rhs += " " + lines[j].trim();
        const bits = names.length > 1 ? partsOf(rhs) : []; if (start + pad < C.upto || start > C.upto) out.push({ at: start + pad, ann: ANN[m[2]], expr: names.length < 2 ? rhs : bits.length === names.length ? bits[spot] : rhs, of: names.length > 1 && bits.length !== names.length ? "value" : null });
      }
    }
    for (const f of l.matchAll(/\bfor\s+([\w\s,()]+?)\s+in\s+/g)) {
      const names = f[1].replace(/[()]/g, "").split(",").map((x) => x.trim()).filter(Boolean), spot = names.indexOf(name); if (spot < 0) continue;
      const rest = l.slice(f.index + f[0].length), k = maskOf(rest), cut = k.search(/:| if | for /), expr = rest.slice(0, cut < 0 ? k.length : cut).trim(), call = /^(enumerate|zip)\((.*)\)$/.exec(expr), pairs = /^(.+)\.items\(\)$/.exec(expr), here = start + f.index;
      if (names.length < 2) out.push({ at: here, expr, of: "key" });
      else if (call) { const a = partsOf(call[2]); out.push(call[1] === "zip" ? { at: here, expr: a[spot], of: "key" } : spot ? { at: here, expr: a[0], of: "key" } : { at: here, is: "int" }); }
      else if (pairs) out.push({ at: here, expr: pairs[1], of: spot ? "value" : "key" });
    }
  });
  const line = C.code.lastIndexOf("\n", C.upto - 1), end = (C.code + "\n").indexOf("\n", C.upto), rank = (b) => { const inside = b.at >= from && b.at < to, same = b.at > line && b.at < end; return (inside ? 0 : 1e8) + (same && b.of ? 0 : b.at < C.upto ? 1 + C.upto - b.at : 1e7 + b.at); };
  return out.filter((b) => (head && b.at >= from && b.at < to) || !insideOther(b.at, C)).sort((a, b) => rank(a) - rank(b));
}
// The function the cursor is in: [where it starts, where it ends, its def line]. The whole program when it isn't in one.
function scopeOf(C) {
  const lines = C.code.split("\n"), starts = []; let at = 0; for (const l of lines) { starts.push(at); at += l.length + 1; }
  let i = starts.findLastIndex((s) => s <= C.upto), pad = Math.max(0, lines[i].search(/\S/)); if (!lines[i].trim()) pad = Math.max(pad, C.upto - starts[i]);
  for (let j = i - 1; j >= 0 && pad > 0; j--) { const p = lines[j].search(/\S/); if (p < 0 || p >= pad) continue; pad = p; if (/^\s*def\s/.test(lines[j])) { let e = j + 1; while (e < lines.length && (e <= i || !lines[e].trim() || lines[e].search(/\S/) > p)) e++; return [starts[j], e < lines.length ? starts[e] : at, lines[j], j]; } }
  return [0, at, null, -1];
}
// Is this place inside some function? Names made there can't be seen from outside it.
const insideOther = (at, C) => !!scopeOf({ code: C.code, upto: at })[2];
// The name is something the function was given: read its type, its default, or the calls to the function.
function paramOf(name, C, n) {
  const [, , head, row] = scopeOf(C), m = head && /^\s*def\s+(\w+)\s*\(([^]*?)\)\s*(->.*)?:?\s*(#.*)?$/.exec(head); if (!m) return null;
  const all = partsOf(m[2]).filter((p) => !/^(self|cls)\b/.test(p)), spot = all.findIndex((p) => p.replace(/^\*+/, "").split(/[:=\s]/)[0] === name); if (spot < 0) return null;
  const p = all[spot], star = /^\*+/.exec(p), ann = /:\s*([A-Za-z_]\w*)/.exec(p), def = /[^=!<>]=\s*(.+)$/.exec(p), cls = m[1] === "__init__" ? /^class\s+(\w+)/.exec(C.code.split("\n").slice(0, row).reverse().find((l) => /^class\s/.test(l)) || "") : null, seen = [];
  for (const c of C.code.matchAll(new RegExp(`(def\\s+)?\\b${cls ? cls[1] : m[1]}\\(`, "g"))) {
    if (c[1]) continue; const open = c.index + c[0].length, args = partsOf(C.code.slice(open, open + maskOf(C.code.slice(open, open + 400)).length)), named = args.find((a) => new RegExp(`^${name}\\s*=(?!=)`).test(a)), a = named ? named.replace(/^\w+\s*=\s*/, "") : args[spot];
    if (a && !/^\w+\s*=(?!=)/.test(a)) seen.push([a, c.index]);
  }
  const look = (get) => { for (const [a, at] of seen) { const k = get(a, { code: C.code, upto: at }); if (k) return k; } return def ? get(def[1], C) : null; };
  return { seen: (f) => { for (const [a, at] of seen) { const k = f(a, { code: C.code, upto: at }, n + 2); if (k) return k; } return null; }, kind: () => (star ? (star[0].length > 1 ? "dict" : "tuple") : (ann && ANN[ann[1].toLowerCase()]) || look((a, c) => kindOf(a, c, n + 2))), elem: (want) => look((a, c) => elemOf(a, c, n + 2, want)) };
}
function nameKind(name, C, n) {
  if (moduleOf(name, C)) return moduleOf(name, C);
  const all = bindingsOf(name, C), read = (b) => b.is || b.ann || (b.of ? elemOf(b.expr, { code: C.code, upto: b.at }, n + 1, b.of) : kindOf(b.expr, { code: C.code, upto: b.at }, n + 1)), first = all[0] && read(all[0]); if (first) return first;
  const p = paramOf(name, C, n), given = p && p.kind(); if (given) return given;
  const ran = typeFromTrace(name); if (ran) return ran;
  for (const b of all.slice(1)) { const k = read(b); if (k) return k; }
  return null;
}
