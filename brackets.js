// Brackets, checked while they're being typed. [ ] makes a row or picks one out, { } makes drawers, ( ) does a job.
// bracketReport(code) → [{ line, from, to, why }] for the ones that are certainly wrong. bracketTip(code, cursor) → what the bracket you're in is for.
// Only says what it's sure of: check-brackets.mjs holds every rule against real Python and against every program in the app.
// Inlined after names.js. Reads pyTokens, pyStatements, BUILTINS, kindOf, METHODS.
const BR_TYPES = new Set("list dict tuple set frozenset type str int float bool deque".split(" ")); // list[int] is real Python
const BR_THING = { list: "a list", dict: "a dictionary", str: "a piece of text", tuple: "a tuple", int: "a number", float: "a number", set: "a set", bool: "True or False" };
function bracketPairs(code) {
  const scan = pyTokens(code), starts = []; let at = 0; for (const l of scan.lines) { starts.push(at); at += l.length + 1; }
  const out = [], place = (t) => starts[t.line] + t.from;
  for (const s of pyStatements(scan)) {
    const T = s.toks, open = [];
    T.forEach((t, i) => {
      if (t.k !== "op" || t.soft) return;
      if (opens(t)) { open.push({ i, t, s, T, place, prev: T[i - 1], before: T[i - 2], shut: null }); out.push(open.at(-1)); }
      else if (shuts(t) && open.length) { const o = open.pop(); o.shut = t; o.end = i; }
    });
  }
  return out;
}
const comesAfter = (p) => p && (p.k === "name" || p.k === "str" || (p.k === "op" && !p.soft && (p.t === ")" || p.t === "]")));
function bracketReport(code) {
  const out = [], q = (w) => "`" + w + "`", bad = (t, why) => { if (!out.some((o) => o.line === t.line && o.from === t.from)) out.push({ line: t.line, from: t.from, to: t.to, why }); };
  const made = definedNames(code), jobs = new Set([...code.matchAll(/^\s*def\s+(\w+)/gm)].map((m) => m[1])), plans = new Set([...code.matchAll(/^\s*class\s+(\w+)/gm)].map((m) => m[1]));
  const times = (n) => (code.match(new RegExp(`(^|[^\\w.])${n}\\s*(=(?!=)|,[^\\n(\\[]*=(?!=))|\\bfor\\s[^\\n]*\\b${n}\\b[^\\n]*\\bin\\b|\\bas\\s+${n}\\b|\\bimport\\b[^\\n]*\\b${n}\\b|\\bdef\\s[^\\n]*\\([^\\n]*\\b${n}\\b`, "gm")) || []).length;
  const isJob = (n) => (jobs.has(n) && !times(n)) || (BUILTINS.has(n) && /^[a-z]/.test(n) && !made.has(n) && !BR_TYPES.has(n) && n !== "self" && n !== "cls");
  const kind = (text, upto) => { try { const k = kindOf(text, { code, upto }); return typeof k === "string" && BR_THING[k] ? k : null; } catch { return null; } };
  const sure = (n, k) => k && !(times(n) > 1 && !allSame(n, k)), allSame = (n, k) => [...code.matchAll(new RegExp(`^[ \\t]*${n}\\s*=(?!=)\\s*(.+)$`, "gm"))].every((m) => kind(m[1], m.index) === k);
  for (const b of bracketPairs(code)) {
    const { i, t, T, prev, before, shut, place } = b, lone = prev && prev.k === "name" && !(before && before.k === "op" && before.t === "."), n = prev?.t, inside = T.slice(i + 1, b.end ?? T.length), text = inside.length ? code.slice(place(inside[0]), place(inside.at(-1)) + inside.at(-1).to - inside.at(-1).from) : "";
    if (shut && shut.t !== { "(": ")", "[": "]", "{": "}" }[t.t]) { bad(shut, `This was opened with ${q(t.t)}, so it has to be closed with ${q({ "(": ")", "[": "]", "{": "}" }[t.t])}.`); continue; }
    if (prev?.k === "kw") continue;
    if (t.t === "{" && comesAfter(prev) && prev.line === t.line) { bad(t, prev.k === "name" ? (lone && (isJob(n) || plans.has(n)) ? `${q(n)} is a job, so it takes round brackets: ${q(`${n}(…)`)}` : `Curly brackets make drawers, and never come after a name. To pick something out of ${q(n)}, use ${q(`${n}[…]`)}`) : "Curly brackets make a dictionary. They can't come straight after something else."); continue; }
    if (t.t === "[" && lone) {
      if (isJob(n)) { bad(t, `${q(n)} is a job, so it takes round brackets: ${q(`${n}(…)`)}`); continue; }
      if (plans.has(n) && !/__class_getitem__|Generic|Enum/.test(code)) { bad(t, `${q(n)} is a blueprint. To build one, use round brackets: ${q(`${n}(…)`)}`); continue; }
      const k = kind(n, place(prev)), only = inside.length === 1 ? inside[0] : null;
      if (k === "list" && sure(n, k) && only) {
        const word = only.k === "str" && !only.open, name = only.k === "name" && kind(only.t, place(only)) === "str" && sure(only.t, "str"), loop = name && new RegExp(`\\bfor\\s+${only.t}\\s+in\\s+${n}\\s*:`).test(code);
        if (loop) bad(t, `${q(only.t)} is already the thing from ${q(n)}. Just write ${q(only.t)}, with no brackets.`);
        else if (word || name) bad(t, `${q(n)} is a list, so it wants a number in here. To look things up by a word, make it a dictionary: ${q(`${n} = {}`)}`);
      }
      continue;
    }
    // shelf.append["juice"]
    if (t.t === "[" && prev?.k === "name" && before?.t === "." && T[i - 3]?.k === "name" && T[i - 4]?.t !== ".") { const own = T[i - 3], k = kind(own.t, place(own)); if (k && METHODS[k]?.some((r) => r[0] === n)) bad(t, `${q(n)} is a job, so it takes round brackets: ${q(`${own.t}.${n}(…)`)}`); continue; }
    if (t.t === "(" && lone && T[i - 2]?.t !== "def" && T[i - 2]?.t !== "class") {
      const k = BUILTINS.has(n) && !made.has(n) || jobs.has(n) || plans.has(n) ? null : kind(n, place(prev)); if (k && sure(n, k)) { bad(t, /^(list|tuple|str)$/.test(k) ? `${q(n)} is ${BR_THING[k]}, not a job. To pick one out, use square brackets: ${q(`${n}[…]`)}` : k === "dict" ? `${q(n)} is a dictionary, not a job. To open a drawer, use square brackets: ${q(`${n}[…]`)}` : `${q(n)} is ${BR_THING[k]}, not a job, so it can't take round brackets.`); continue; }
      const only = inside.length === 1 && inside[0].k === "name" ? inside[0] : null, a = n === "range" && !made.has("range") && only && shut ? kind(only.t, place(only)) : null; if (/^(list|str|dict|tuple|set)$/.test(a || "") && sure(only.t, a)) bad(only, `${q("range")} wants a number, and ${q(only.t)} is ${BR_THING[a]}. Count it first: ${q(`range(len(${only.t}))`)}`);
      continue;
    }
    // ["chai": 30]
    if ((t.t === "[" && !comesAfter(prev)) || (t.t === "(" && !comesAfter(prev))) { let d = 0, lam = 0; const c = inside.findIndex((x) => { if (opens(x)) d++; else if (shuts(x)) d--; else if (!d && x.t === "lambda") lam++; else if (!d && x.k === "op" && x.t === ":") { if (lam) { lam--; return false; } return true; } return false; }); if (c > 0 && inside[c - 1].k !== "op") bad(t, `There's a ${q(":")} in here, between a name and what goes with it. That needs curly brackets: ${q("{ … : … }")}`); }
  }
  // for food in [shelf]:   (the word before the bracket is `in`, so the loop above has passed over it)
  for (const b of bracketPairs(code)) if (b.t.t === "[" && b.prev?.t === "in" && b.T[0].t === "for" && b.shut && b.end === b.i + 2 && b.T[b.i + 1].k === "name") { const x = b.T[b.i + 1], k = kind(x.t, b.place(x)); if (k && /^(list|dict|tuple)$/.test(k) && sure(x.t, k)) bad(b.t, `${q(x.t)} is ${BR_THING[k]} already. With brackets round it the loop goes round once. Write ${q(`in ${x.t}:`)}`); }
  // the other half of a wrong pair is wrong too
  const pairs = bracketPairs(code); for (const r of out) { const p = pairs.find((x) => x.shut && x.t.line === r.line && x.t.from === r.from); if (p) r.shut = { line: p.shut.line, from: p.shut.from, to: p.shut.to }; }
  return out.sort((a, b) => a.line - b.line || a.from - b.from);
}
// The same, in an editor that carries on from earlier code (cm.prior).
function bracketsIn(cm) { const b = cm.prior || "", n = b ? b.split("\n").length - 1 : 0; return bracketReport(b + cm.getValue()).filter((r) => r.line >= n).map((r) => ({ ...r, line: r.line - n, ...(r.shut ? { shut: { ...r.shut, line: r.shut.line - n } } : {}) })); }
// What the bracket round the cursor is doing, in a few words. null when the cursor isn't in one.
function bracketTip(code, cursor) {
  const past = (t) => cursor.line > t.line || (cursor.line === t.line && cursor.ch >= t.to), b = bracketPairs(code).filter((x) => past(x.t) && (!x.shut || !past(x.shut) || (cursor.line === x.shut.line && cursor.ch === x.shut.to))).at(-1); if (!b) return null;
  const { t, prev, T, i } = b, q = (w) => "`" + w + "`", after = comesAfter(prev) && prev.line === t.line, n = prev?.k === "name" ? prev.t : null, dot = n && T[i - 2]?.t === "." ? T[i - 3]?.t : null, def = T[i - 2]?.t;
  if (t.t === "(") {
    if (def === "def") return `${q("( )")} What ${q(n)} needs to be given.`; if (def === "class") return `${q("( )")} The blueprint this one is a kind of.`;
    if (!after) return `${q("( )")} Keep this part together.`; return n ? `${q("( )")} Do it now: ${dot && dot !== ")" ? q(`${dot}.${n}`) : q(n)}. What it needs goes inside.` : `${q("( )")} Do it now.`;
  }
  if (t.t === "[") { if (after) return n ? `${q("[ ]")} Pick something out of ${q(n)}.` : `${q("[ ]")} Pick something out.`; return `${q("[ ]")} Make a list: things in a row, with commas between.`; }
  return `${q("{ }")} Make a dictionary: name, colon, what goes with it.`;
}
