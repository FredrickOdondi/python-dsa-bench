// Turns a traced program into predictions: what's the right answer at this step, and what might a learner wrongly think?
// Pure functions on traces (no page access), so the build can check every question too. Uses deref and pyRepr.
function outputAt(steps, i) {
  for (let k = Math.min(i, steps.length - 1); k >= 0; k--) if ("o" in steps[k]) return steps[k].o;
  return "";
}
function thoughtText(t, text) {
  // print(a, b) is worked out as a pair; show it without the pair's own brackets
  return t.k === "print" && /^\(.*,.*\)$/.test(text) ? text.slice(1, -1) : text;
}
// The question for step i, or null. ask: the lesson's [line, mode or distractors, distractors] entry for this line.
function questionAt(steps, i, ask) {
  const s = steps[i], t = s.t, next = steps[i + 1];
  if (!t || !ask || !next) return null;
  const mode = ask[1] === "next" ? "next" : t.k === "for" && t.end ? "next" : ["if", "while", "def", "call"].includes(t.k) ? "next" : "value";
  if (mode === "next") {
    if (next.e !== "line") return null;
    return { mode, line: next.l, q: t.k === "for" ? `Any items left? Tap the line Python runs next.` : "Tap the line Python runs next.", why: t.say };
  }
  let correct = null, q = "";
  const target = t.target ? t.target.replace(/^\((.*)\)$/, "$1") : "";
  if (t.k === "assign" || t.k === "for") {
    q = t.k === "for" ? `What does the tag ${target} get tied to this time?` : `After this line, what is ${target}?`;
    if (t.val !== undefined) correct = t.val;
    else {
      const depth = s.f.length;
      const later = steps.slice(i + 1).find((x) => x.f.length === depth && x.f[depth - 1].n === s.f[depth - 1].n && t.target in x.f[depth - 1].v);
      if (later) correct = pyRepr(later.f[depth - 1].v[t.target], later);
    }
  } else if (t.k === "print") {
    q = "What appears on the paper?";
    correct = outputAt(steps, i + 1).slice(outputAt(steps, i).length).replace(/\n$/, "");
  } else if (t.k === "return") {
    q = "What gets handed back?";
    correct = t.val;
  }
  if (correct === null || correct === undefined) return null;
  const wrong = [];
  const add = (x) => { x = String(x); if (x !== correct && !wrong.includes(x)) wrong.push(x); };
  (Array.isArray(ask[1]) ? ask[1] : ask[2] || []).forEach(add);
  if (wrong.length < 2 && t.tape && t.tape.length > 1) add(thoughtText(t, t.tape[0][0]));
  if (wrong.length < 2 && /^-?\d+$/.test(correct)) { add(+correct + 1); add(+correct - 1); }
  if (wrong.length < 2) add("None");
  const options = [correct, ...wrong.slice(0, 3)];
  // a fixed shuffle, so the right answer isn't always in the same place
  let seed = i * 7 + correct.length * 13 + s.l;
  for (let k = options.length - 1; k > 0; k--) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; const j = (seed >> 8) % (k + 1); [options[k], options[j]] = [options[j], options[k]]; }
  return { mode, q, options, answer: options.indexOf(correct), correct, why: t.say };
}
// All stops for a program: at most two per line, plus the moment a loop ends.
function questionsFor(steps, ask) {
  const seen = {}, out = new Map();
  steps.forEach((s, i) => {
    if (s.e !== "line") return;
    const entry = ask.find((a) => a[0] === s.l);
    if (!entry) return;
    const ending = s.t && ((s.t.k === "for" && s.t.end) || (s.t.k === "while" && s.t.cond === false));
    const n = seen[s.l] || 0;
    if (n >= 2 && !ending) return;
    const q = questionAt(steps, i, entry);
    if (q) { seen[s.l] = n + 1; out.set(i, q); }
  });
  return out;
}
