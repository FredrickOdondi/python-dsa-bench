// Editor comforts: expand toggle, names that glow green or red as you type (names.js), and the solved pop-up.
// Inlined after app.js in the same block, so it sees state, $, esc, TASKS, LESSONS.

// ---------- full screen: just the code and its machine. Escape leaves. ----------
function setWide(on) {
  document.body.classList.toggle("wide", on);
  desk.all.forEach((d) => d.label());
  setTimeout(() => { document.querySelectorAll(".CodeMirror").forEach((e) => e.CodeMirror.refresh()); if (matchMedia("(max-width:900px)").matches) [...document.querySelectorAll(".desk")].find((e) => e.offsetParent)?.scrollIntoView({ block: "start" }); }, 30);
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !e.defaultPrevented && document.body.classList.contains("wide") && !document.querySelector(".CodeMirror-hints, dialog[open]")) setWide(false); });

// ---------- names ----------
const BUILTINS = new Set(("abs all any ascii bin bool breakpoint bytearray bytes callable chr classmethod compile complex delattr dict dir divmod enumerate eval exec filter float format frozenset getattr globals hasattr hash help hex id input int isinstance issubclass iter len list locals map max memoryview min next object oct open ord pow print property range repr reversed round set setattr slice sorted staticmethod str sum super tuple type vars zip __name__ __file__ self cls " +
  "Exception ValueError TypeError KeyError IndexError ZeroDivisionError RecursionError StopIteration AttributeError NameError RuntimeError ArithmeticError AssertionError NotImplementedError NotImplemented Ellipsis BaseException BaseExceptionGroup BlockingIOError BrokenPipeError BufferError BytesWarning ChildProcessError ConnectionAbortedError ConnectionError ConnectionRefusedError ConnectionResetError DeprecationWarning EOFError EncodingWarning ExceptionGroup FileExistsError FileNotFoundError FloatingPointError FutureWarning GeneratorExit ImportError ImportWarning IndentationError InterruptedError IsADirectoryError KeyboardInterrupt LookupError MemoryError ModuleNotFoundError NotADirectoryError OSError OverflowError PendingDeprecationWarning PermissionError ProcessLookupError ReferenceError ResourceWarning RuntimeWarning StopAsyncIteration SyntaxError SyntaxWarning SystemError SystemExit TabError TimeoutError UnboundLocalError UnicodeDecodeError UnicodeEncodeError UnicodeError UnicodeTranslateError UnicodeWarning UserWarning Warning aiter anext IOError exit quit").split(" "));
function definedNames(code) {
  const names = new Set();
  const add = (list) => list.split(",").forEach((n) => { const m = n.trim().replace(/^\*+/, "").match(/^[A-Za-z_]\w*/); if (m) names.add(m[0]); });
  for (const raw of code.split("\n")) {
    const line = raw.replace(/#.*$/, "").replace(/(["'])(?:\\.|(?!\1).)*\1/g, '""');
    let m;
    if ((m = line.match(/^\s*(?:async\s+)?def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)?/))) { names.add(m[1]); m[2].split(",").forEach((p) => add(p.split(/[:=]/)[0])); }
    if ((m = line.match(/^\s*class\s+([A-Za-z_]\w*)/))) names.add(m[1]);
    if ((m = line.match(/^\s*from\s+([\w.]+)/))) m[1].split(".").forEach((n) => names.add(n)); // the toolbox itself: a real name, not a slip
    if ((m = line.match(/^\s*from\s+\S+\s+import\s+(.+)/))) m[1].replace(/[()]/g, "").split(",").forEach((p) => add(p.split(/\s+as\s+/).pop()));
    else if ((m = line.match(/^\s*import\s+(.+)/))) m[1].split(",").forEach((p) => add(p.split(/\s+as\s+/).pop().split(".")[0]));
    for (const f of line.matchAll(/\bfor\s+([\w\s,()*]+?)\s+in\b/g)) add(f[1].replace(/[()]/g, ""));
    for (const f of line.matchAll(/\b(?:as)\s+([A-Za-z_]\w*)/g)) names.add(f[1]);
    for (const f of line.matchAll(/\blambda\s+([^:]*):/g)) add(f[1]);
    for (const f of line.matchAll(/([A-Za-z_]\w*)\s*:=/g)) names.add(f[1]);
    if ((m = line.match(/^\s*(?:global|nonlocal)\s+(.+)/))) add(m[1]);
    // assignment targets: everything left of a lone "=" (also a, b = ..., x[i] = ... defines nothing new)
    const eq = line.search(/(?<![=!<>+\-*/%&|^:])=(?!=)/);
    if (eq > 0 && !/^\s*(def|class|if|elif|while|return|assert)\b/.test(line)) {
      for (const c of line.matchAll(/(?<![=!<>+\-*/%&|^:\w.\])])\s*([A-Za-z_]\w*)\s*=(?!=)/g)) if (/(^|[^=!<>+\-*/%&|^:])=\s*$/.test(line.slice(0, c.index + c[0].search(/[A-Za-z_]/))) && !/[([{]/.test(line.slice(0, c.index))) names.add(c[1]); // i = j = 0
      const left = line.slice(0, eq).replace(/[+\-*/%&|^@]|\/\/|\*\*|<<|>>$/g, "");
      for (const part of left.split(",")) { const t = part.trim().replace(/^[(\[]+|[)\]]+$/g, ""); if (/^\*?[A-Za-z_]\w*$/.test(t)) names.add(t.replace("*", "")); }
    }
  }
  return names;
}
// Green names and drop-downs for any Python editor on the page: the main one, and each project's.
function comfortEditor(cm, fileName) {
  attachHints(cm);
  livenEditor(cm, fileName);
}
if (state.cm) setTimeout(() => { comfortEditor(state.cm, () => `${state.task ? state.task.id : state.lesson ? state.lesson.id : "code"}.py`.replace(/^py-/, "").replaceAll("-", "_")); addEventListener("hashchange", () => setTimeout(state.cm.desk.name, 0)); }, 0);

// ---------- solved pop-up ----------
function nextTask(task) {
  const here = TASKS.indexOf(task);
  return TASKS.slice(here + 1).find((t) => !state.solved.has(t.id)) || TASKS.find((t) => !state.solved.has(t.id)) || null;
}
function celebrate(task, testCount) {
  // the last practice of the fundamentals leads into the first program
  const ready = lessonOf(task.lesson).section === COURSE_START && fundamentalsDone() && !anyProject() && !TASKS.some((t) => t.lesson === task.lesson && !state.solved.has(t.id));
  // and the last of the algorithms leads into data
  if (!courseOf(task.lesson) && dsaDone()) return openParty({ head: "You finished the algorithms", title: `${dsaTasks().length} tasks solved`, count: "Every table you'll meet next runs on what you just built: hash maps, sorts and lookups.", next: anyData() ? dataOnward("").id : "data-start", label: "On to data analytics", stay: "Stay here" });
  const next = ready ? { id: FIRST } : nextTask(task);
  openParty({ head: "Solved!", title: task.title, count: `${testCount} of ${testCount} tests pass · ${state.solved.size} of ${TASKS.length} practice tasks solved`, next: next ? next.id : "", label: ready ? "Build your first program" : next ? `Next: ${next.title}` : "", stay: "Keep practising here" });
}
let partyAct = null;
function openParty({ head, title, count, next, label, stay, act = null }) {
  partyAct = act;
  const dlg = $("solved");
  $("solved-head").textContent = head;
  $("solved-title").textContent = title;
  $("solved-count").textContent = count;
  $("solved-stay").textContent = stay;
  $("solved-next").hidden = !next && !act;
  $("solved-next").dataset.id = next;
  $("solved-next").textContent = label;
  const confetti = $("confetti");
  confetti.innerHTML = still.matches ? "" : Array.from({ length: 36 }, (_, k) =>
    `<i style="--x:${(Math.random() * 100).toFixed(1)}%;--d:${(Math.random() * 0.6).toFixed(2)}s;--r:${Math.round(Math.random() * 360)}deg;--c:${["#ffd84a", "#30a46c", "#4cc38a", "#e6e6e6", "#6b9bff"][k % 5]}"></i>`).join("");
  if (typeof dlg.showModal === "function") { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
  $("solved-next").hidden ? $("solved-stay").focus() : $("solved-next").focus();
}
$("solved-stay").addEventListener("click", () => $("solved").close());
$("solved-next").addEventListener("click", () => { const id = $("solved-next").dataset.id; $("solved").close(); if (partyAct) { const act = partyAct; partyAct = null; act(); } else if (id) location.hash = id; });
$("solved").addEventListener("click", (e) => { if (e.target === $("solved")) $("solved").close(); });
