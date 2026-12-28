// Which names in a program are good and which are wrong, worked out while it's being typed.
// It follows Python's own rules: a name needs a value first, and a name made inside a function stays inside it.
// nameReport(code, cursor) → [{ line, from, to, text, good: true | false | null, why }]. null = still being typed, so no colour yet.
// Inlined before typing.js. Reads BUILTINS from editor.js.
const PYWORDS = new Set("False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield".split(" "));
const ARGWORDS = ["key", "reverse", "end", "sep", "default", "start", "maxlen", "maxsplit", "encoding", "initial", "repeat"];
const TOOLBOXES = "abc bisect collections copy csv dataclasses datetime decimal enum functools heapq itertools json math matplotlib numpy operator os pandas pathlib queue random re sklearn statistics string sys time typing".split(" ");
const FEEDS = /^(sum|any|all|list|set|dict|tuple|min|max|sorted|frozenset|join|enumerate|Counter|deque)$/; // brackets that often hold "x for x in …"

function pyTokens(code) {
  const out = [], lines = code.split("\n"); let triple = null;
  const inside = (text, line, at) => { // the {names} inside an f-string
    for (let i = 0; i < text.length; i++) {
      if (text[i] !== "{") continue;
      if (text[i + 1] === "{") { i++; continue; }
      let d = 1, j = i + 1, cut = -1; for (; j < text.length && d; j++) { if ("{[(".includes(text[j])) d++; else if ("}])".includes(text[j])) d--; else if (d === 1 && cut < 0 && ((text[j] === ":" ) || (text[j] === "!" && text[j + 1] !== "="))) cut = j; }
      const stop = cut >= 0 ? cut : d ? j : j - 1;
      out.push({ k: "op", t: "(", line, from: at + i, to: at + i + 1, soft: 1 }); plain(text.slice(i + 1, stop), line, at + i + 1); out.push({ k: "op", t: ")", line, from: at + stop, to: at + stop, soft: 1 });
      i = j - 1;
    }
  };
  const plain = (s, line, at) => {
    let i = 0;
    while (i < s.length) {
      const rest = s.slice(i); let m;
      if (triple) { const e = s.indexOf(triple.q, i), end = e < 0 ? s.length : e; if (triple.f) inside(s.slice(i, end), line, at + i); if (e < 0) return; i = e + 3; out.push({ k: "str", t: '""', line, from: at + i - 1, to: at + i }); triple = null; continue; }
      if ((m = rest.match(/^\s+/))) { i += m[0].length; continue; }
      if (rest[0] === "#") return;
      if ((m = rest.match(/^([rbuf]{0,2})("""|''')/i))) { triple = { q: m[2], f: /f/i.test(m[1]) }; i += m[0].length; continue; }
      if ((m = rest.match(/^([rbuf]{0,2})(["'])/i))) {
        let j = m[0].length; while (j < rest.length && rest[j] !== m[2]) j += rest[j] === "\\" ? 2 : 1;
        out.push({ k: "str", t: '""', line, from: at + i, to: at + i + Math.min(j + 1, rest.length), open: j >= rest.length });
        if (/f/i.test(m[1])) inside(rest.slice(m[0].length, j), line, at + i + m[0].length);
        i += j + 1; continue;
      }
      if ((m = rest.match(/^[A-Za-z_]\w*/))) { out.push({ k: PYWORDS.has(m[0]) ? "kw" : "name", t: m[0], line, from: at + i, to: at + i + m[0].length }); i += m[0].length; continue; }
      if ((m = rest.match(/^\d[\w.]*/))) { out.push({ k: "num", t: m[0], line, from: at + i, to: at + i + m[0].length }); i += m[0].length; continue; }
      m = rest.match(/^(\*\*=|\/\/=|>>=|<<=|:=|==|!=|<=|>=|->|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|@=|\*\*|\/\/|<<|>>|.)/); out.push({ k: "op", t: m[0], line, from: at + i, to: at + i + m[0].length }); i += m[0].length;
    }
  };
  lines.forEach((s, n) => plain(s, n, 0));
  return { toks: out, lines };
}
const opens = (t) => t.k === "op" && "([{".includes(t.t), shuts = (t) => t.k === "op" && ")]}".includes(t.t);

function pyStatements({ toks, lines }) {
  const rows = new Map(); toks.forEach((t) => { if (!rows.has(t.line)) rows.set(t.line, []); rows.get(t.line).push(t); });
  const nums = [...rows.keys()].sort((a, b) => a - b), depthOf = (r) => r.reduce((d, t) => d + (opens(t) ? 1 : shuts(t) ? -1 : 0), 0), out = [];
  for (let i = 0; i < nums.length; i++) {
    let row = rows.get(nums[i]), d = depthOf(row);
    if (d > 0) { // a bracket left open: join the next lines only if it really closes, so one missing ) can't upset the rest
      let j = i, dd = d, all = row;
      while (dd > 0 && ++j < nums.length) { const r = rows.get(nums[j]); if (r[0].k === "kw" && /^(def|class|return|while|import|from|elif|with|try)$/.test(r[0].t)) break; all = all.concat(r); dd += depthOf(r); }
      if (dd <= 0) { row = all; i = j; }
    }
    // a = 1; b = 2
    let part = [], dep = 0; const indent = lines[row[0].line].match(/^\s*/)[0].length;
    for (const t of row) { if (opens(t)) dep++; else if (shuts(t)) dep--; if (!dep && t.t === ";" && t.k === "op") { if (part.length) out.push({ toks: part, indent }); part = []; } else part.push(t); }
    if (part.length) out.push({ toks: part, indent });
  }
  // if x: y = 1  →  two statements, the second one a step further in
  return out.flatMap((s) => {
    if (s.toks[0].k !== "kw" || !/^(if|elif|else|for|while|with|try|except|finally|def|class)$/.test(s.toks[0].t)) return [s];
    let d = 0, lam = 0; const at = s.toks.findIndex((t) => { if (opens(t)) d++; else if (shuts(t)) d--; else if (!d && t.t === "lambda") lam++; else if (!d && t.k === "op" && t.t === ":") { if (lam) { lam--; return false; } return true; } return false; });
    s.ended = at >= 0;
    if (at < 0 || at === s.toks.length - 1) return [s];
    return [{ toks: s.toks.slice(0, at + 1), indent: s.indent, ended: true }, { toks: s.toks.slice(at + 1), indent: s.indent + 1 }];
  });
}

function nearest(word, list) { // one or two letters out
  let best = null, score = 3;
  for (const w of new Set(list)) {
    if (w === word || Math.abs(w.length - word.length) > 2) continue;
    if (w.toLowerCase() === word.toLowerCase()) return w;
    const a = word, b = w, row = Array.from({ length: b.length + 1 }, (_, i) => i); let prev = null;
    for (let i = 1; i <= a.length; i++) { const old = row.slice(); row[0] = i; for (let j = 1; j <= b.length; j++) { row[j] = Math.min(old[j] + 1, row[j - 1] + 1, old[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (prev && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], prev[j - 2] + 1); } prev = old; }
    const far = row[b.length], ok = far <= (Math.min(a.length, b.length) <= 2 ? 0 : Math.min(a.length, b.length) <= 4 ? 1 : 2);
    if (ok && far < score) { score = far; best = w; }
  }
  return best;
}

// A project cell carries on from the cells before it, so names made there are good names here.
function namesIn(cm, at) {
  const b = cm.prior || ""; if (!b) return nameReport(cm.getValue(), at);
  const n = b.split("\n").length - 1;
  return nameReport(b + cm.getValue(), at && { line: at.line + n, ch: at.ch }).filter((r) => r.line >= n).map((r) => ({ ...r, line: r.line - n }));
}
function nameReport(code, cursor) {
  const scan = pyTokens(code), stmts = pyStatements(scan), loose = /^\s*from\s+\S+\s+import\s+\*/m.test(code);
  const scopeOf = (kind, name, parent, st) => ({ kind, name, parent, st, at: new Map(), params: [], used: new Set(), outer: new Set(), bases: [] });
  const top = scopeOf("module", "", null, null), scopes = [top], stack = [{ indent: -1, scope: top, loop: null }], uses = [], good = [], attrs = new Set(), selfs = [];
  const bind = (sc, t, n, how = "value") => { const home = sc.outer.has(t.t) ? top : sc; if (!home.at.has(t.t)) home.at.set(t.t, []); home.at.get(t.t).push({ n: sc.outer.has(t.t) ? -1 : n, line: t.line, how }); good.push(t); };
  stmts.forEach((s, n) => {
    while (stack.length > 1 && stack[stack.length - 1].indent >= s.indent) stack.pop();
    const T = s.toks, sc = stack[stack.length - 1].scope, first = T[0].k === "kw" ? T[0].t : "", taken = new Set(), local = new Set();
    s.n = n; s.scope = sc; s.loops = stack.filter((b) => b.loop && b.scope === sc).map((b) => b.loop); s.local = local;
    let head = first === "async" ? 1 : 0; const word = T[head] && T[head].k === "kw" ? T[head].t : "";
    const take = (t) => taken.add(t), dep = []; { let d = 0; T.forEach((t, i) => { if (shuts(t)) d--; dep[i] = d; if (opens(t)) d++; }); }
    // names being given a value, in a target such as  a, (b, c)  or  x  (but not  x[i]  or  x.y)
    const targets = (from, to, how, into) => { for (let i = from; i < to; i++) { const t = T[i], next = T[i + 1], prev = T[i - 1]; if (t.k !== "name" || (prev && prev.t === "." && prev.k === "op")) continue; if (i + 1 < to && next.k === "op" && ".[(".includes(next.t)) { if (next.t === ".") continue; let d = 0; do { i++; if (opens(T[i])) d++; else if (shuts(T[i])) d--; } while (d && i + 1 < to); continue; } take(t); if (into) { into.add(t.t); good.push(t); } else bind(sc, t, n, how); } };
    // x for x in … and lambda x: … live only inside their own line
    const isLoop = word === "for"; let bodyFrom = 0;
    T.forEach((t, i) => {
      if (t.k !== "kw") return;
      if (t.t === "lambda") { let j = i + 1; const d = dep[i]; while (j < T.length && !(T[j].t === ":" && dep[j] === d)) j++; let val = false; for (let q = i + 1; q < j; q++) { if (T[q].t === "=") val = true; else if (T[q].t === ",") val = false; else if (!val && T[q].k === "name") { local.add(T[q].t); take(T[q]); good.push(T[q]); } } }
      if (t.t === "for" && !(isLoop && i === head)) { let j = i + 1; while (j < T.length && !(T[j].k === "kw" && T[j].t === "in")) j++; targets(i + 1, j, "", local); }
      if (t.t === "as" && word !== "import" && word !== "from") { let j = i + 1; while (j < T.length && !(T[j].t === "," || T[j].t === ":") ) j++; targets(i + 1, j, "value"); }
    });
    T.forEach((t, i) => { if (t.t === ":=" && T[i - 1] && T[i - 1].k === "name") { take(T[i - 1]); bind(sc, T[i - 1], n); local.add(T[i - 1].t); } });
    let block = null;
    if (word === "def") {
      const nm = T[head + 1]; if (nm && nm.k === "name") { take(nm); bind(sc, nm, n, "def"); if (sc.kind === "class") attrs.add(nm.t); }
      block = scopeOf("def", nm ? nm.t : "", sc, s);
      let val = false; for (let i = head + 2; i < T.length; i++) { const t = T[i]; if (dep[i] === 0 && t.t === ")") break; if (dep[i] === 1 && t.t === ",") val = false; else if (dep[i] === 1 && (t.t === "=" || t.t === ":")) val = true; else if (!val && t.k === "name") { take(t); bind(block, t, -1, "param"); block.params.push(t.t); } }
    } else if (word === "class") {
      const nm = T[1]; if (nm && nm.k === "name") { take(nm); bind(sc, nm, n, "class"); }
      block = scopeOf("class", nm ? nm.t : "", sc, s); T.slice(2).forEach((t) => { if (t.k === "name") block.bases.push(t.t); });
    } else if (word === "import" || word === "from") {
      const from = word === "from" ? T.findIndex((t) => t.k === "kw" && t.t === "import") : 0;
      if (word === "from") T.slice(1, from < 0 ? T.length : from).forEach((t) => { take(t); if (t.k === "name") good.push(t); });
      if (from >= 0) { let run = []; const flush = () => { const ns = run.filter((t) => t.k === "name"); if (ns.length) { const as = run.some((t) => t.t === "as"), pick = as ? ns[ns.length - 1] : ns[0]; ns.forEach((t) => { take(t); if (t !== pick) good.push(t); }); bind(sc, pick, n, "import"); } run = []; }; T.slice(from + 1).forEach((t) => (t.t === "," ? flush() : run.push(t))); flush(); }
    } else if (word === "global" || word === "nonlocal") {
      T.slice(1).forEach((t) => { if (t.k === "name") { take(t); good.push(t); if (word === "global") { sc.outer.add(t.t); } else sc.used.add(t.t); } });
      if (word === "nonlocal") T.forEach((t) => { if (t.k === "name") { let p = sc.parent; while (p && !p.at.has(t.t)) p = p.parent; (sc.lent ||= new Set()).add(t.t); } });
    } else if (word === "for") {
      let j = head + 1; while (j < T.length && !(T[j].k === "kw" && T[j].t === "in" && dep[j] === 0)) j++; targets(head + 1, j, "loop"); bodyFrom = j;
      s.each = { names: T.slice(head + 1, j).filter((t) => t.k === "name").map((t) => t.t), list: T.length > j + 1 && T[j + 1].k === "name" && (!T[j + 2] || T[j + 2].t === ":") ? T[j + 1].t : null, finished: false, stmt: s };
    } else if (!word || !/^(if|elif|else|while|return|assert|raise|del|with|try|except|finally|pass|break|continue|yield)$/.test(word)) {
      const eqs = T.map((t, i) => (t.k === "op" && t.t === "=" && dep[i] === 0 ? i : -1)).filter((i) => i >= 0), aug = T.findIndex((t, i) => t.k === "op" && dep[i] === 0 && /^(\*\*|\/\/|>>|<<|[-+*/%&|^@])=$/.test(t.t));
      if (eqs.length) {
        let from = 0; for (const e of eqs) { const colon = T.findIndex((t, i) => i > from && i < e && t.t === ":" && dep[i] === 0); targets(from, colon > 0 ? colon : e, "value"); from = e + 1; }
        const e = eqs[0], left = T.slice(0, e); if (left.length && !left.some((t) => t.k === "name" && taken.has(t)) && (left.length === 1 ? left[0].k !== "name" && left[0].k !== "kw" : false)) s.flipped = true;
        if (left.length > 1 && left.every((t, i) => dep[i] === 0) && left.some((t) => t.k === "op" && /^[-+*/%]$|^\/\/$|^\*\*$/.test(t.t) && t !== left[0])) { s.flipped = true; left.forEach((t) => { if (taken.has(t)) { taken.delete(t); const l = sc.at.get(t.t); if (l) { l.splice(l.findIndex((b) => b.n === n), 1); if (!l.length) sc.at.delete(t.t); } } }); }
      } else if (aug > 0) { const t = T[0]; if (aug === 1 && t.k === "name") { (s.aug = t); const home = sc.outer.has(t.t) ? top : sc; if (!home.at.has(t.t)) home.at.set(t.t, []); home.at.get(t.t).push({ n: sc.outer.has(t.t) ? -1 : n, line: t.line, how: "value" }); } }
      else { const c = T.findIndex((t, i) => t.t === ":" && dep[i] === 0); if (c === 1 && T[0].k === "name") targets(0, 1, "value"); }
    }
    // everything else that's a name is being used
    T.forEach((t, i) => {
      if (t.k !== "name" || taken.has(t)) return;
      const prev = T[i - 1], next = T[i + 1];
      if (prev && prev.k === "op" && prev.t === ".") { const own = T[i - 2]; const store = next && next.k === "op" && next.t === "=" && dep[i] === 0; if (store || (next && next.t === "," && T.some((x, q) => q > i && x.t === "=" && dep[q] === 0))) attrs.add(t.t); else if (own && own.t === "self" && !(T[i - 3] && T[i - 3].t === ".")) selfs.push({ t, sc }); return; }
      if (next && next.k === "op" && next.t === "=" && dep[i] > 0 && !next.soft) { good.push(t); return; } // reverse=True
      sc.used.add(t.t); uses.push({ t, s, sc, i, dep: dep[i], next, prev });
    });
    if (sc.kind === "class") for (const [k] of sc.at) attrs.add(k);
    if (block) scopes.push(block);
    if (block || (word && /^(if|elif|else|for|while|with|try|except|finally)$/.test(word))) stack.push({ indent: s.indent, scope: block || sc, loop: word === "for" || word === "while" ? s : null });
  });

  // ---------- can this name be reached from here? ----------
  const allNames = [...new Set(scopes.flatMap((s) => [...s.at.keys()]))];
  const look = (name, s, sc) => {
    if (s.local.has(name)) return { ok: true };
    let blocked = null;
    const own = sc.outer.has(name) ? null : sc.at.get(name);
    if (own && !(sc.lent && sc.lent.has(name))) {
      if (own.some((b) => b.n < s.n)) return { ok: true };
      const later = own.find((b) => b.n >= s.n), sameLoop = s.loops.some((l) => stmts[later.n] && stmts[later.n].loops.includes(l) && later.n > s.n);
      if (sameLoop) return { ok: true };
      if (sc.kind === "def") blocked = { how: "unbound", b: later }; else blocked = { how: "later", b: later };
      if (sc.kind !== "class" && !(sc.kind === "module" && BUILTINS.has(name))) return { ok: false, ...blocked };
    }
    for (let p = sc.parent; p; p = p.parent) if (p.kind !== "class" && p.at.has(name)) return { ok: true, from: p };
    if (sc.outer.has(name) && top.at.has(name)) return { ok: true, from: top };
    if (name !== "self" && name !== "cls" && BUILTINS.has(name)) return { ok: true, built: true };
    return blocked ? { ok: false, ...blocked } : { ok: false, how: "none" };
  };
  const inFn = (sc) => { while (sc && sc.kind !== "def") sc = sc.parent; return sc; }, classOf = (sc) => { while (sc && sc.kind !== "class") sc = sc.parent; return sc; };
  const q = (w) => "`" + w + "`";
  const why = (u, r) => {
    const w = u.t.t, L = r.b ? r.b.line + 1 : 0, first = u.s.toks[0];
    if (u.s.flipped && u.i > 0) return `The name goes on the left of the =, and its value on the right: ${q(`${w} = …`)}`;
    if (w === "self") { const f = inFn(u.sc); return f && classOf(f) ? `Python doesn't know ${q("self")} here. Put it first in the brackets: ${q(`def ${f.name}(self${f.params.length ? ", " + f.params.join(", ") : ""})`)}` : `${q("self")} only works inside a class's own methods.`; }
    if (r.how === "later") return r.b.line === u.t.line ? `${q(w)} has no value yet, so it can't be used to work out its own value.` : `${q(w)} gets its value on line ${L}, but it's used here first. Python reads from the top.`;
    if (r.how === "unbound") return top.at.has(w) ? `Inside ${q(u.sc.name)}, ${q(w)} is a new name with no value yet. The one outside is separate.` : r.b.line === u.t.line ? `${q(w)} has no value yet, so it can't be used to work out its own value.` : `${q(w)} gets its value on line ${L}, but it's used here first.`;
    const cls = classOf(u.sc); if (cls && cls.at.has(w)) return `${q(w)} belongs to the object. Write ${q("self." + w)}.`;
    if (cls && attrs.has(w)) return `${q(w)} belongs to the object. Write ${q("self." + w)}.`;
    const reach = allNames.filter((x) => look(x, u.s, u.sc).ok), near = nearest(w, reach);
    if (near) return `There's no ${q(w)}. Did you mean ${q(near)}?`;
    const home = scopes.find((s) => s.kind === "def" && s.at.has(w)); if (home) return `${q(w)} only exists inside ${q(home.name)}. Out here, Python can't see it.`;
    const built = nearest(w, [...BUILTINS].filter((x) => !/^__|Error|Exception/.test(x)).concat([...PYWORDS])); if (built) return `There's no ${q(w)}. Did you mean ${q(built)}?`;
    if (u.i === 0 && u.s.toks.length === 1) return `${q(w)} has no value yet. Give it one with =.`;
    return `${q(w)} has no value yet. Check the spelling, or put quotes round it if it's text.`;
  };

  const out = good.map((t) => ({ line: t.line, from: t.from, to: t.to, text: t.t, good: true }));
  const at = cursor || { line: -1, ch: -1 }, touching = (t) => t.line === at.line && at.ch > t.from && at.ch <= t.to, on = (s) => at.line >= s.toks[0].line && at.line <= s.toks[s.toks.length - 1].line;
  const T0 = (u) => { const T = u.s.toks; return T[T.length - 1] === u.t && u.prev && u.prev.t === "="; }; // 3 = price
  for (const u of uses) {
    const r = look(u.t.t, u.s, u.sc), row = { line: u.t.line, from: u.t.from, to: u.t.to, text: u.t.t, good: r.ok, built: r.built };
    out.push(row); u.row = row; u.r = r;
    if (u.s.flipped && T0(u)) { row.good = false; row.built = false; row.why = why(u, r); continue; }
    if (r.ok) continue;
    if (loose && r.how === "none") { row.good = null; continue; }
    const T = u.s.toks, w = u.t.t, longer = (x) => x !== w && x.startsWith(w) && look(x, u.s, u.sc).ok;
    if ((touching(u.t) && allNames.some(longer)) || (on(u.s) && w.length < 3 && T[T.length - 1] === u.t && u.prev && u.prev.t === "=" && u.dep === 0)) { row.good = null; continue; } // na… on the way to names, or i = j = 0
    if (r.how === "none" && on(u.s)) {
      // a word that could still grow into a good one gets no colour until it can't
      if (touching(u.t) && ([...PYWORDS, ...BUILTINS].some((x) => x.startsWith(w)) || (u.dep > 0 && (ARGWORDS.some((x) => x.startsWith(w)) || scopes.some((s) => s.params.some((x) => x.startsWith(w))) && u.prev && "(,".includes(u.prev.t) && !scopes.some((s) => s.at.has(w)))))) { row.good = null; continue; }
      // the first word of a line may be a brand new name
      if (T.every((t, i) => (t.k === "name" && !(T[i + 1] && T[i + 1].k === "name")) || t.t === "," || (i === 0 && t.t === "("))) { row.good = null; continue; }
      // [n * 2 …  the "for n in" is still to come
      let d = 0, o = u.i - 1; for (; o >= 0; o--) { if (shuts(T[o])) d++; else if (opens(T[o])) { if (!d) { const b = T[o - 1], lit = T[o].t === "{" || (T[o].t === "[" && !(b && (b.k === "name" || b.k === "str" || shuts(b)))) || (T[o].t === "(" && !T[o].soft && b && FEEDS.test(b.t)); if (lit) break; } else d--; } }
      if (o >= 0) { let e = o + 1, k = 0; for (; e < T.length; e++) { if (opens(T[e])) k++; else if (shuts(T[e])) { if (!k) break; k--; } } const shut = T[e]; if (!shut || at.line < shut.line || (at.line === shut.line && at.ch <= shut.from)) { row.good = null; continue; } }
    }
    row.why = why(u, r);
  }
  // from colections import deque
  for (const s of stmts) {
    const T = s.toks, t = T[1]; if (T[0].k !== "kw" || !/^(from|import)$/.test(T[0].t) || !t || t.k !== "name" || TOOLBOXES.includes(t.t) || (touching(t) && TOOLBOXES.some((x) => x.startsWith(t.t)))) continue;
    const near = nearest(t.t, TOOLBOXES), row = out.find((o) => o.line === t.line && o.from === t.from);
    if (near && row) { row.good = false; row.why = `There's no toolbox called ${q(t.t)}. Did you mean ${q(near)}?`; }
  }
  // self.nmae
  for (const { t, sc } of selfs) {
    const c = classOf(sc), known = (b) => { const s = scopes.find((x) => x.kind === "class" && x.name === b); return s ? s.bases.every(known) : b === "object"; };
    if (!c || !c.bases.every(known) || /^__/.test(t.t)) continue;
    if (attrs.has(t.t)) { out.push({ line: t.line, from: t.from, to: t.to, text: t.t, good: true }); continue; }
    const row = { line: t.line, from: t.from, to: t.to, text: t.t, good: false }; out.push(row);
    const s = stmts.find((x) => x.toks.includes(t)), T = s.toks;
    if (on(s) && ((touching(t) && [...attrs].some((x) => x.startsWith(t.t))) || (T.length === 3 && T[2] === t) || T.every((x, i) => i < 3 || ",.".includes(x.t) || x.k === "name"))) { row.good = null; continue; }
    const near = nearest(t.t, attrs); row.why = near ? `The object has no ${q(t.t)}. Did you mean ${q("self." + near)}?` : `The object has no ${q(t.t)} yet. Store it first with ${q(`self.${t.t} = …`)}`;
  }
  // A real name, but the wrong one: the function was handed a value and reads something outside instead.
  const settled = (u) => { // the brackets round it are closed and left behind; inside an f-string's {} a whole word is enough
    if (!on(u.s)) return true;
    const T = u.s.toks; let k = 0, d = 0, o = u.i - 1; for (; o >= 0; o--) { if (shuts(T[o])) d++; else if (opens(T[o])) { if (!d) break; d--; } }
    if (o < 0) return false;
    if (T[o].soft && T[o + 1] === u.t && T[o + 2] && T[o + 2].soft) return true;
    for (let e = o + 1; e < T.length; e++) { if (opens(T[e])) k++; else if (shuts(T[e])) { if (!k) return at.line > T[e].line || (at.line === T[e].line && at.ch >= T[e].to); k--; } }
    return false;
  };
  const done = (s) => stmts.some((x) => x.n > s.n && x.indent <= s.indent), within = (sc, f) => { while (sc && sc !== f) sc = sc.parent; return !!sc; };
  for (const f of scopes) {
    const gaps = f.params.filter((p) => p !== "self" && p !== "cls");
    if (f.kind !== "def" || !gaps.length || !done(f.st) || gaps.some((p) => scopes.some((s) => within(s, f) && s.used.has(p)))) continue;
    for (const u of uses) if (u.sc === f && u.r.ok && u.r.from === top && !u.s.local.has(u.t.t) && !/^[A-Z_0-9]+$/.test(u.t.t) && top.at.get(u.t.t).every((b) => b.how === "value") && !(u.next && ".[(".includes(u.next.t) && !u.next.soft) && settled(u)) { u.row.good = false; u.row.why = `${q(u.t.t)} is outside this function. ${q(f.name)} was handed ${gaps.map(q).join(" and ")}, so use ${gaps.length > 1 ? "those" : "that"}.`; }
  }
  // for name in names: print(names)
  for (const s of stmts) {
    if (!s.each || !s.each.list || !s.each.names.length || s.each.names.some((x) => /^_/.test(x)) || !done(s)) continue;
    const body = uses.filter((u) => u.s.n > s.n && u.s.loops.includes(s));
    if (body.some((u) => s.each.names.includes(u.t.t))) continue;
    for (const u of body) if (u.t.t === s.each.list && u.r.ok && !(u.next && ".[(".includes(u.next.t) && !u.next.soft) && !(u.prev && u.prev.k === "kw" && u.prev.t === "in") && !(u.prev && u.prev.t === "(" && !u.prev.soft && u.s.toks[u.i - 2] && u.s.toks[u.i - 2].t !== "print") && settled(u)) { u.row.good = false; u.row.why = `${q(u.t.t)} is the whole list. The one you're holding is ${q(s.each.names[0])}.`; }
  }
  return out.sort((a, b) => a.line - b.line || a.from - b.from);
}
