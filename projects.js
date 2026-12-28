// The project screen: the learner writes a whole program in small versions, plays it, and a machine acts out what it says. Inlined before app.js.
// input() can't pause Python in a browser, so every answer re-runs the program from the top with everything typed so far (same random seed, same result).
const PJ = { open: false, id: null, k: 0, memory: {}, cm: null, typed: [], seed: 1, code: "", talk: null, rows: null, names: [], player: null, rigs: null, now: null, goal: null, anim: 0, turn: 0, line: null, setting: false };
try { PJ.memory = JSON.parse(localStorage.getItem("dsa-bench:projects") || "{}"); } catch {}
const saveProjects = () => { try { localStorage.setItem("dsa-bench:projects", JSON.stringify(PJ.memory)); } catch {} snapshot(); };
const projectOf = (id) => PROJECTS.find((p) => p.id === id);
const projectMemory = (id) => (PJ.memory[id] ||= { k: 0, done: [], code: {}, good: {} });
const versionsDone = (id) => (PJ.memory[id] ? PJ.memory[id].done.length : 0);
const projectDone = (id) => versionsDone(id) === projectOf(id).steps.length;
// The machines: one file each on the hosted app, one for all of them in the single-file copy.
const rigWait = {};
function loadRig(id) {
  const file = PACKS ? `rig-${id}.json` : "project-rigs.json";
  return (rigWait[file] ||= (id === "till" && window.__till ? window.__till.then((t) => t || getJson(file)) : getJson(file)).catch(() => { delete rigWait[file]; return null; }))
    .then((x) => { const R = x && (PACKS ? x : x[id]); if (R) (PJ.rigs ||= {})[id] = R; return R; });
}

function projectNav() {
  return `<div class="sec"><h3>Projects</h3>${PROJECTS.map((p) => `<a href="#project-${p.id}" data-id="project-${p.id}"><span class="prog">${projectDone(p.id) ? "✓" : `${versionsDone(p.id)}/${p.steps.length}`}</span>${esc(p.title)}</a>`).join("")}</div>`;
}
const projectPick = () => `<optgroup label="Projects">${PROJECTS.map((p) => `<option value="project-${p.id}">${esc(p.title)}</option>`).join("")}</optgroup>`;

function hideProject() {
  if (!PJ.open) return;
  PJ.open = false; PJ.turn++;
  stopPlayer(PJ); cancelAnimationFrame(PJ.anim);
  document.body.classList.remove("project");
  $("project").hidden = true;
  document.querySelector(".side").insertBefore($("tutor"), document.querySelector(".side details.help"));
}
function showProject(id) {
  const M = projectMemory(id);
  document.body.classList.add("course", "project");
  $("project").hidden = false;
  PJ.open = true; PJ.back = null;
  if (PJ.id !== id) { PJ.id = id; tutor.history = []; renderLog(false); }
  loadPython().catch(() => {});
  openVersion(Math.min(M.k, projectOf(id).steps.length));
  window.scrollTo(0, 0);
}
function renderVersions() {
  const p = projectOf(PJ.id), M = projectMemory(PJ.id), all = projectDone(PJ.id);
  $("p-steps").innerHTML = p.steps.map((s, k) => `<button data-k="${k}"${k === PJ.k ? ' aria-current="step"' : ""}${M.done.includes(k) ? " data-done" : ""} aria-label="Version ${k + 1}: ${esc(s.title)}${M.done.includes(k) ? ", done" : ""}"><b>${M.done.includes(k) ? "✓" : k + 1}</b><span>${esc(s.title)}</span></button>`).join("") +
    `<button class="own" data-k="${p.steps.length}"${PJ.k === p.steps.length ? ' aria-current="step"' : ""}><b>${all ? "★" : "☆"}</b><span>Make it yours</span></button>`;
  $("p-steps").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => openVersion(+b.dataset.k)));
  const on = $("p-steps").querySelector("[aria-current]");
  if (on) $("p-steps").scrollLeft = Math.max(0, on.offsetLeft - $("p-steps").offsetLeft - 60);
}
// What a version starts from: the learner's own last version if it works, else a working one so nobody is stuck behind it.
function firstCode(p, k) {
  const M = projectMemory(p.id), s = p.steps[k];
  if (k === 0) return { code: "# Write your program here\n" };
  if (s && s.fresh) return { code: "# A new program. Start from an empty page.\n", fresh: true };
  if (M.good[k - 1]) return { code: M.good[k - 1] };
  return { code: p.steps[k - 1].ref + "\n", lent: true };
}
function openVersion(k) {
  const p = projectOf(PJ.id), M = projectMemory(PJ.id), s = p.steps[k], own = k === p.steps.length;
  stopPlayer(PJ); PJ.turn++;
  PJ.k = M.k = k; PJ.talk = null; PJ.rows = null; PJ.typed = []; PJ.names = []; PJ.line = null;
  saveProjects();
  $("p-head").innerHTML = `<h2>${esc(p.title)}</h2>`;
  renderVersions();
  const first = firstCode(p, k), back = tutorHome();
  $("p-body").innerHTML = `<div class="p-two"><div class="p-main">
      <div id="p-brief">${own ? ownBrief(p) : `<p class="c-count">Version ${k + 1} of ${p.steps.length}</p><h3>${esc(s.title)}</h3>${k === 0 ? `<p class="c-say">${say(p.intro)}</p>` : ""}<p class="c-say">${say(s.ask)}</p>
        ${s.given ? `<div class="p-given"><p class="c-label">The questions and their answers</p>${codeBlock(s.given)}<button class="btn" id="p-add">Put this in my program</button></div>` : ""}
        ${k === 0 && usesObjects(p) && !habitEarned(partOf(OBJECTS_PART)[0].id) ? `<p class="p-uses">This program is made of objects. If <code>class</code> is new to you, start with <a href="#${partOf(OBJECTS_PART)[0].id}">${esc(partOf(OBJECTS_PART)[0].title)}</a>.</p>` : ""}${s.plan ? planHtml(s.plan) : ""}
        <p class="p-move"><b>${esc(s.move[0])}</b>${say(s.move[1])}</p>${first.lent && M.code[k] === undefined ? `<p class="p-uses">You skipped ahead, so this starts from a working version ${k}.</p>` : ""}${s.fresh ? `<p class="p-uses">This one is a new program, so the page is empty. Your game is safe in version ${k}.</p>` : ""}`}</div>
      <div id="p-editor"><textarea id="p-code" spellcheck="false" aria-label="Your program"></textarea></div>
      <div class="bar p-bar"><button class="btn primary" id="p-run" title="Ctrl/Cmd + Enter">Run it</button><button class="btn" id="p-reset" hidden>Undo my changes</button><span id="p-status" role="status"></span></div>
      <div id="p-won" hidden></div>
      ${own ? "" : `<p class="c-label">What it has to do</p><ul class="p-list" id="p-list" aria-live="polite"></ul>${helpHtml(p, k)}`}
      <div id="p-help-slot"></div></div>
    <div class="p-stage"><figure class="iso-figure"><div class="iso-plate"><div class="iso-plate-corners" aria-hidden="true"><span class="iso-plate-corner" data-corner="fig">${esc(p.title)}</span><span class="iso-plate-corner" data-corner="readout" id="p-read"></span></div><svg class="iso-svg" id="p-svg" role="img" aria-label="${esc(p.machine)}"></svg></div></figure>
      <div id="p-under"></div></div></div>`;
  back($("p-help-slot"));
  makeProjectEditor(M.code[k] ?? first.code);
  $("p-reset").hidden = M.code[k] === undefined || M.code[k] === first.code;
  $("p-reset").addEventListener("click", () => { delete M.code[k]; setProjectCode(firstCode(p, k).code); delete M.code[k]; saveProjects(); $("p-reset").hidden = true; });
  $("p-run").addEventListener("click", runProject);
  if (!own && s.given) $("p-add").addEventListener("click", () => { const code = projectCode(); if (!code.includes(s.given)) setProjectCode(s.given + "\n\n" + code.replace(/^# Write your program here\n?/, "")); $("p-add").textContent = "It's in your program"; $("p-add").disabled = true; keepCode(); });
  if (!own && s.plan) $("p-plan").addEventListener("click", () => { addPlan(s.plan); $("p-plan").textContent = "It's in your program"; $("p-plan").disabled = true; if (PJ.cm) { PJ.cm.focus(); PJ.cm.setCursor(s.plan.steps.length + 2, 0); } });
  // going back to a lesson for a look: the lesson offers the way back here
  $("p-body").querySelectorAll('.p-uses a[href^="#py-"]').forEach((a) => a.addEventListener("click", () => (PJ.back = p.id)));
  if (own) { $("p-save").addEventListener("click", saveFile); }
  renderChecklist();
  renderUnder();
  resetMachine();
}
// The tutor panel lives beside the DSA editor; lend it to the project while one is open.
function tutorHome() { const el = $("tutor"); el.remove(); return (slot) => slot.appendChild(el); }
function ownBrief(p) {
  const next = onward("project-" + p.id);
  return `<h3>${projectDone(p.id) ? "Now make it yours" : "Make it yours"}</h3><p class="c-say">No checklist here. Change anything you like, break it, and run it again. Some ideas:</p><ul class="p-own">${p.own.map((x) => `<li>${say(x)}</li>`).join("")}</ul>
    <div class="bar"><button class="btn" id="p-save">Save ${esc(p.file)}</button><a class="btn" href="#${next.id}">${esc(next.label)}</a></div>
    <p class="p-uses" style="margin-top:12px">With Python on your own computer, the saved file runs from a terminal: <code>python3 ${esc(p.file)}</code></p>`;
}
function saveFile() {
  const p = projectOf(PJ.id), url = URL.createObjectURL(new Blob([projectCode()], { type: "text/x-python" })), a = document.createElement("a");
  a.href = url; a.download = p.file; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const talkHtml = (events) => events.map(([kind, text]) => (kind === "in" ? `<span class="in">${esc(text)}</span>\n` : esc(text))).join("").replace(/\n+$/, "");
function helpHtml(p, k) {
  const s = p.steps[k], old = new Set(k && !s.fresh ? p.steps[k - 1].ref.split("\n") : []), lines = s.ref.split("\n");
  const fresh = lines.map((l) => (old.size && l.trim() && !old.has(l) ? "on" : ""));
  return `<div class="p-help">${s.tool ? `<details open><summary>New tool: ${esc(s.tool.name)}</summary><p class="c-say">${say(s.tool.say)}</p>${codeBlock(s.tool.code)}<div class="p-paper" style="margin-bottom:14px">${talkHtml(s.tool.events)}</div></details>` : ""}
    <details><summary>Give me a nudge</summary><p class="c-say">${say(s.nudge)}</p></details>
    <details><summary>Show me the shape</summary>${codeBlock(s.shape)}</details>
    <details><summary>Show me one way to write it</summary><p class="c-say">Read it, close it, then write it yourself. ${old.size ? "Green lines are new. " : ""}There are other good ways.</p><pre class="c-pre">${lines.map((l, i) => `<span class="${fresh[i]}">${paint(l) || " "}</span>`).join("")}</pre></details></div>
    <p class="p-uses">Lessons that help: ${s.uses.map((id) => { const L = courseOf(id); return `<a href="#${id}">${esc(L.title)}</a>`; }).join(", ")}</p>`;
}

// ---------- editor ----------
function makeProjectEditor(code) {
  const ta = $("p-code");
  ta.value = code;
  PJ.cm = null;
  if (window.CodeMirror) {
    PJ.cm = CodeMirror.fromTextArea(ta, { mode: "python", lineNumbers: true, indentUnit: 4, tabSize: 4, indentWithTabs: false, viewportMargin: Infinity, matchBrackets: true, autoCloseBrackets: true, styleActiveLine: true, extraKeys: { "Ctrl-Enter": () => runProject(), "Cmd-Enter": () => runProject(), Tab: (cm) => (cm.somethingSelected() ? cm.indentSelection("add") : cm.replaceSelection("    ")), "Shift-Tab": (cm) => cm.indentSelection("subtract") } });
    PJ.cm.on("change", keepCode);
    comfortEditor(PJ.cm, () => projectOf(PJ.id).file);
    setTimeout(() => PJ.cm && PJ.cm.refresh(), 30);
  } else ta.addEventListener("input", keepCode);
}
const projectCode = () => (PJ.cm ? PJ.cm.getValue() : $("p-code").value);
function setProjectCode(text) { if (PJ.cm) PJ.cm.setValue(text); else $("p-code").value = text; }
function keepCode() {
  const M = projectMemory(PJ.id), code = projectCode();
  M.code[PJ.k] = code;
  saveProjects();
  markLine(null);
  $("p-reset").hidden = code === firstCode(projectOf(PJ.id), PJ.k).code;
}
function markLine(line, cls = "cm-now") {
  if (PJ.cm && PJ.line) PJ.cm.removeLineClass(PJ.line[0], "background", PJ.line[1]);
  PJ.line = null;
  if (PJ.cm && line && line <= PJ.cm.lineCount()) { PJ.cm.addLineClass(line - 1, "background", cls); PJ.line = [line - 1, cls]; }
}

// ---------- run, play, check ----------
const narrow = () => matchMedia("(max-width:900px)").matches;
async function callPython(name, ...args) {
  const py = await loadPython(), fn = py.globals.get(name);
  try { return JSON.parse(fn(...args)); } finally { fn.destroy?.(); }
}
async function runProject() {
  const turn = ++PJ.turn, p = projectOf(PJ.id), k = PJ.k, status = $("p-status"), btn = $("p-run");
  stopPlayer(PJ);
  PJ.code = projectCode(); PJ.typed = []; PJ.seed = 1 + Math.floor(Math.random() * 1e6);
  btn.disabled = true;
  status.textContent = pyLoaded() ? "Running…" : "Loading Python (about 10 MB, first time only)…";
  resetMachine();
  deskRun(PJ.cm);
  try {
    await loadPython();
    if (turn !== PJ.turn) return;
    await new Promise((r) => setTimeout(r, 20));
    if (!(await playOn(turn))) return;
    if (narrow()) document.querySelector(".p-stage").scrollIntoView({ block: "start", behavior: still.matches ? "auto" : "smooth" });
    if (k < p.steps.length) {
      status.textContent = "Checking…";
      await new Promise((r) => setTimeout(r, 20));
      const rows = await callPython("check_project", PJ.code, JSON.stringify({ cases: p.steps[k].cases, needs: p.steps[k].needs }));
      if (turn !== PJ.turn) return;
      PJ.rows = rows;
      renderChecklist();
      const good = rows.filter((r) => r.ok).length;
      status.textContent = good === rows.length ? "" : `${good} of ${rows.length} work so far.`;
      deskMood(PJ.cm, good === rows.length);
      if (good === rows.length) wonVersion(k); else $("p-won").hidden = true;
    } else status.textContent = "";
  } catch (err) {
    console.error(err);
    status.textContent = "Python isn't available. It needs a connection the first time.";
  } finally { if (turn === PJ.turn || $("p-run") === btn) btn.disabled = false; }
}
async function playOn(turn) {
  const talk = await callPython("play_project", PJ.code, JSON.stringify({ typed: PJ.typed, seed: PJ.seed }));
  if (turn !== PJ.turn) return false;
  PJ.talk = talk; PJ.names = talk.names || [];
  markLine(talk.status === "done" ? null : talk.line, talk.status === "waiting" ? "cm-now" : "cm-oops");
  renderUnder();
  aimMachine();
  return true;
}
function answerProject(text) { const turn = PJ.turn; stopPlayer(PJ); PJ.typed.push(text); playOn(turn).catch((err) => console.error(err)); }
function wonVersion(k) {
  const p = projectOf(PJ.id), M = projectMemory(PJ.id), s = p.steps[k], before = projectDone(PJ.id), box = $("p-won"), last = k === p.steps.length - 1;
  if (!M.done.includes(k)) M.done.push(k);
  M.good[k] = PJ.code;
  saveProjects(); renderNav(); markNav(); renderVersions();
  box.hidden = false;
  box.innerHTML = `<h4>Version ${k + 1} works</h4><p>${s.after ? `${say(s.after)} <a href="#${s.link}">See it in the DSA lessons</a>` : last ? "That's the whole program, and you wrote it. Play it, then change it." : `Play it, or carry on. Next request: ${esc(p.steps[k + 1].title.toLowerCase())}.`}</p><button class="btn" id="p-next">${last ? "Make it yours" : `Start version ${k + 2}`}</button>`;
  $("p-next").addEventListener("click", () => { openVersion(k + 1); $("project").scrollIntoView({ block: "start" }); });
  box.scrollIntoView({ block: narrow() ? "start" : "nearest", behavior: still.matches ? "auto" : "smooth" });
  if (!before && projectDone(PJ.id)) setTimeout(() => PJ.open && celebrateProject(p), 700);
}
function celebrateProject(p) {
  const next = onward("project-" + p.id), lines = PJ.code.split("\n").filter((l) => l.trim() && !l.trim().startsWith("#")).length;
  openParty({ head: "You wrote a whole program", title: p.title, count: `${p.steps.length} versions, ${lines} lines of Python, all yours.`, next: next.id, label: next.label, stay: "Stay and make it yours" });
}

// ---------- the checklist ----------
function renderChecklist() {
  const box = $("p-list"), p = projectOf(PJ.id), s = p.steps[PJ.k];
  if (!box) return;
  const done = projectMemory(PJ.id).done.includes(PJ.k), names = [...s.cases, ...(s.needs || [])].map((c) => c.name);
  box.innerHTML = names.map((name, i) => { const r = PJ.rows && PJ.rows[i], ok = r ? r.ok : done ? true : null;
    return `<li${ok === null ? "" : ` data-ok="${ok}"`}><b aria-label="${ok === null ? "Not checked yet" : ok ? "Works" : "Not yet"}">${ok === null ? "" : ok ? "✓" : "✗"}</b><div>${say(name)}${r && !r.ok ? `<p>${say(r.why)}</p>${r.events && r.events.length ? `<details><summary>See the whole conversation</summary><div class="p-paper">${talkHtml(r.events)}</div></details>` : ""}` : ""}</div></li>`; }).join("");
}

// ---------- the conversation ----------
function renderUnder() {
  const box = $("p-under"), p = projectOf(PJ.id), s = p.steps[PJ.k], T = PJ.talk;
  if (!T) {
    box.innerHTML = s ? `<div><p class="c-label">It should go something like this. Yellow is what the person types.</p><div class="p-paper">${talkHtml(s.sample)}</div></div>` : `<p class="c-label">Press Run it to play your program.</p>`;
    return;
  }
  // Don't spoil the game: a name set from random stays covered while the program waits.
  const secret = new Set(T.status === "waiting" ? [...PJ.code.matchAll(/^\s*(\w+)\s*=\s*random\./gm)].map((m) => m[1]) : []);
  const wait = T.status === "waiting", rooms = (T.names || []).filter(([, rows]) => rows.length);
  box.innerHTML = `<div><p class="c-label">Your program${wait ? " is waiting for you. Type an answer." : ""}</p><div class="p-paper" id="p-paper">${wait ? talkHtml([...T.events, ["ask", "\u0001"]]).replace("\u0001", "") : talkHtml(T.events)}${wait ? `<form id="p-form"><input id="p-in" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Your answer"><button>Enter</button></form>` : ""}${T.status === "done" ? `<span class="end">${T.events.length ? "The program finished." : "The program finished without saying anything."}</span>` : T.status === "error" ? `<span class="oops">${esc(T.error)}</span>` : T.status === "forever" ? `<span class="oops">It never stops, so I stopped it on line ${T.line}.</span>` : ""}</div></div>
    <div class="bar"><button class="btn" id="p-slow">Watch it in slow motion</button>${PJ.typed.length || !wait ? `<button class="btn" id="p-again">Play again</button>` : ""}</div><div id="p-player"></div>
    ${rooms.length ? `<div><p class="c-label">What it remembers ${wait ? "right now" : "at the end"}</p>${rooms.map(([room, rows]) => `${rooms.length > 1 ? `<p class="c-count">${room === "main" ? "Main program" : `Inside ${esc(room)}`}</p>` : ""}<ul class="p-names">${rows.map(([n, , v]) => `<li><b>${esc(n)}</b><code>${secret.has(n) ? "hidden while you play" : esc(v)}</code></li>`).join("")}</ul>`).join("")}</div>` : ""}`;
  $("p-slow").addEventListener("click", slowMotion);
  $("p-again")?.addEventListener("click", () => { PJ.typed = []; PJ.seed = 1 + Math.floor(Math.random() * 1e6); resetMachine(); stopPlayer(PJ); playOn(PJ.turn); });
  $("p-paper").scrollTop = $("p-paper").scrollHeight;
  if (wait) {
    $("p-form").addEventListener("submit", (e) => { e.preventDefault(); answerProject($("p-in").value); });
    if (PJ.typed.length || !narrow()) $("p-in").focus({ preventScroll: true });
    if (PJ.typed.length && $("p-form").getBoundingClientRect().bottom > innerHeight) $("p-form").scrollIntoView({ block: "nearest" });
  }
}
async function slowMotion() {
  const turn = PJ.turn, trace = await callPython("run_trace", PJ.code, true, JSON.stringify(PJ.typed), PJ.seed);
  if (turn !== PJ.turn || !$("p-player")) return;
  if (!trace.steps.length) { $("p-slow").textContent = "Fix the error first"; return; }
  $("p-slow").remove();
  openPlayer(trace, PJ, $("p-player"), (line) => markLine(line), PJ.talk.status === "waiting" ? "Now it waits for the next answer." : "Finished.");
}

// ---------- the machine: read what the program said, then move there ----------
// The conversation as turns: what was typed, and what the program said after it.
function turnsOf(T) {
  const turns = [{ typed: null, out: "", ask: "" }];
  for (const [kind, text] of T ? T.events : []) kind === "in" ? turns.push({ typed: text, out: "", ask: "" }) : (turns[turns.length - 1][kind] += text);
  return turns.map((t) => ({ ...t, all: (t.out + " " + t.ask).toLowerCase() }));
}
const numbersIn = (t) => t.match(/\d+(?:\.\d+)?/g) || [];
const GOALS = {
  till(T) {
    const turns = turnsOf(T), goods = [];
    for (const t of turns.slice(1)) { const w = t.typed.trim().toLowerCase(); if (["chai", "samosa", "mandazi"].includes(w) && !t.all.includes("sorry")) goods.push(w); }
    if (T && T.status === "error" && goods.length && goods[goods.length - 1] === (turns[turns.length - 1].typed || "").trim().toLowerCase()) goods.pop();
    const lines = turns.flatMap((t) => t.out.split("\n")).filter((l) => l.trim()), nums = turns.flatMap((t) => numbersIn(t.out + " " + t.ask));
    const paid = !!T && T.status === "done" && turns.slice(1).some((t) => /^\s*\d/.test(t.typed));
    return { drawer: paid ? 1 : 0, shown: nums.length ? nums[nums.length - 1].slice(0, 6) : "0", lines, fresh: lines.length > 0, goods: goods.map((name) => ({ name })), read: goods.length ? `${goods.length} on the tray` : "" };
  },
  guess(T) {
    const turns = turnsOf(T), down = Array(20).fill(1), swap = PJ.k === 6 || turns.some((t) => /^(low|high|yes)$/i.test((t.typed || "").trim()));
    const g = { at: 0, guess: 0, clue: "", tries: 0, found: 0, down };
    const rule = (n, clue) => { for (let i = 1; i <= 20; i++) if (clue === "low" ? i <= n : clue === "high" ? i >= n : clue === "no" ? i === n : false) down[i - 1] = 0; };
    const point = (n) => { g.guess = n; g.at = Math.max(1, Math.min(20, n)); };
    if (swap) turns.forEach((t, i) => {
      const nums = numbersIn(turns[i].out + " " + turns[i].ask), next = turns[i + 1];
      if (next) { if (nums.length) { point(+nums[nums.length - 1]); g.tries++; } const w = next.typed.trim().toLowerCase(); g.clue = w === "low" || w === "high" ? w : w === "yes" ? "got" : ""; if (w === "yes") g.found = g.guess; else rule(g.guess, w); }
      else if (T && T.status === "waiting" && nums.length) { point(+nums[nums.length - 1]); g.tries++; g.clue = ""; }
    });
    else for (const t of turns.slice(1)) {
      if (!/^\s*\d+\s*$/.test(t.typed)) { g.clue = ""; continue; }
      point(+t.typed); g.tries++;
      g.clue = t.all.includes("got it") ? "got" : t.all.includes("too low") ? "low" : t.all.includes("too high") ? "high" : "";
      if (g.clue === "got") g.found = g.guess; else rule(g.guess, g.clue || (/\bno/.test(t.all) ? "no" : ""));
    }
    if (g.found) down[g.found - 1] = 1;
    const left = down.filter(Boolean).length;
    return { ...g, rise: g.found ? 1 : 0, read: !T || !g.tries ? "" : g.found ? "Found" : `${left} ${left === 1 ? "number" : "numbers"} left` };
  },
  quiz(T) {
    const turns = turnsOf(T), cards = turns.slice(1).map((t, i) => ({ n: i + 1, reply: t.typed, state: /\bright\b/.test(t.out.toLowerCase()) ? "right" : /\bwrong\b/.test(t.out.toLowerCase()) ? "wrong" : "heard" }));
    if (T && T.status === "waiting") cards.push({ n: cards.length + 1, state: "ask" });
    const right = cards.filter((c) => c.state === "right").length;
    return { cards: cards.slice(-6), right, lit: !!T && T.status === "done" && right > 0, read: cards.length ? `${plural(cards.length, "question")} asked` : "" };
  },
  // These three look at the learner's own objects, not at what was printed.
  pet(T) {
    const last = (turnsOf(T).at(-1).typed || "").trim().toLowerCase();
    const pets = thingsOf(T, "Pet").slice(0, 5).map((t) => ({ name: String(t.has.name ?? ""), full: numberOf(t.has.food), kind: ["Dog", "Cat"].find((k) => t.kinds.includes(k)) || "Pet" }));
    return { pets, played: last === "play" ? turnsOf(T).length : 0, read: pets.length === 1 ? `${pets[0].full} food` : pets.length ? `${pets.length} pets` : "" };
  },
  bank(T) {
    const accounts = thingsOf(T, "Account").map((t) => ({ owner: String(t.has.owner ?? ""), real: numberOf(t.has.balance), kind: t.kinds.includes("Savings") ? "Savings" : "Account" })), all = accounts.reduce((a, x) => a + x.real, 0);
    return { accounts, read: accounts.length ? `${Math.round(all * 100) / 100} in the bank` : "" };
  },
  rover(T) {
    const r = thingsOf(T, "Rover")[0], maps = T && T.data ? Object.values(T.data) : [];
    const map = (maps.find((m) => Array.isArray(m) && m.length > 1 && m.every((x) => typeof x === "string" ? x.length > 1 : Array.isArray(x)) && m.some((x) => /[#*]/.test([...x].join("")))) || []).map((x) => [...x].join(""));
    let track = r && T.track ? T.track.filter((x) => x.every(Number.isFinite)) : [];
    if (r && !track.length && Number.isFinite(r.has.row) && Number.isFinite(r.has.col)) track = [[r.has.row, r.has.col]];
    const out = turnsOf(T).at(-1), before = turnsOf(T).at(-2), said = out.typed && out.typed.trim() === "stop" && before ? before : out;
    // A program that empties squares of the map itself has already taken those crystals away.
    return { map, track, taken: r ? numberOf(r.has.crystals) : 0, blocked: said.all.includes("blocked"), read: r && r.has.crystals ? plural(r.has.crystals, "crystal") : track.length ? `${plural(track.length - 1, "step")}` : "" };
  },
};
const thingsOf = (T, kind) => ((T && T.things) || []).filter((t) => t.kinds.includes(kind));
const numberOf = (x) => (typeof x === "number" ? x : typeof x === "boolean" ? +x : 0);
const DRAW = { till: (R, s) => drawTill(R, s), guess: (R, s) => drawGuess(R, s), quiz: (R, s) => drawQuiz(R, s), pet: (R, s) => drawPet(R, s), bank: (R, s) => drawBank(R, s), rover: (R, s) => drawRover(R, s) };
function restOf(id) { const s = GOALS[id](null); return id === "till" ? { ...s, goods: [] } : id === "guess" ? { ...s, at: 1, rise: 0 } : id === "quiz" ? { ...s, cards: [] } : id === "rover" ? { ...s, i: 0 } : s; }
function resetMachine() { cancelAnimationFrame(PJ.anim); PJ.now = restOf(PJ.id); PJ.goal = GOALS[PJ.id](PJ.talk); if (!PJ.talk) PJ.goal = PJ.now; paintMachine(true); if (!PJ.rigs?.[PJ.id]) loadRig(PJ.id).then(() => PJ.open && paintMachine(true)); }
function paintMachine(all) {
  const R = PJ.rigs && PJ.rigs[PJ.id], svg = $("p-svg");
  if (!svg || !R || !PJ.now) return;
  if (all || !svg.firstChild) { svg.setAttribute("viewBox", `0 0 ${R.width} ${R.height}`); svg.innerHTML = `<g class="col enamel">${R.back}</g><g class="col enamel" id="p-live"></g>`; }
  $("p-live").innerHTML = DRAW[PJ.id](R, PJ.now);
  $("p-read").textContent = PJ.goal.read || "";
}
function aimMachine() {
  const id = PJ.id, g = (PJ.goal = GOALS[id](PJ.talk)), s = { ...PJ.now, ...g };
  if (id === "till") { s.drawer = PJ.now.drawer; s.goods = g.goods.map((x, i) => ({ ...x, a: PJ.now.goods[i] && PJ.now.goods[i].name === x.name ? PJ.now.goods[i].a : 0 })); }
  if (id === "guess") { s.at = PJ.now.at || 1; s.down = PJ.now.down; s.rise = PJ.now.found === g.found ? PJ.now.rise : 0; }
  if (id === "quiz") s.cards = g.cards.map((c) => { const was = PJ.now.cards.find((x) => x.n === c.n); return { ...c, a: was ? was.a : 0 }; });
  if (id === "pet") s.pets = g.pets.map((p, i) => { const was = PJ.now.pets[i], same = was && was.kind === p.kind && was.name === p.name; return { ...p, food: same ? was.food : 0, a: same ? was.a : 0, hop: g.played && g.played !== PJ.now.played && same && was.full > p.full ? 1 : 0 }; });
  if (id === "bank") s.accounts = g.accounts.map((x) => { const was = PJ.now.accounts.find((y) => y.owner === x.owner && y.kind === x.kind); return { ...x, balance: was ? was.balance : 0, a: was ? was.a : 0 }; });
  // Each answer runs the program again from the top, so the new track begins with the old one: carry on from there.
  if (id === "rover") { const was = PJ.now.track, on = was.length && was.every((x, i) => g.track[i] && g.track[i][0] === x[0] && g.track[i][1] === x[1]); s.i = on ? PJ.now.i : 0; if (!on || !g.track.length) s.i = 0; }
  PJ.now = s;
  cancelAnimationFrame(PJ.anim);
  let last = performance.now();
  const step = (now) => {
    if (!PJ.open || PJ.now !== s || PJ.goal !== g) return;
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000), jump = still.matches; last = now;
    let busy = false;
    const go = (a, b, rate = 7) => { if (jump || Math.abs(a - b) < 0.004) return b; busy = true; return a + (b - a) * (1 - Math.exp(-dt * rate)); };
    if (id === "till") { s.drawer = go(s.drawer, g.drawer, 6); s.goods.forEach((x) => (x.a = go(x.a, 1, 8))); }
    if (id === "guess") { const to = g.at || 1, was = s.at; s.at = go(s.at, to, 8); const there = Math.abs(was - to) < 0.25; s.down = s.down.map((d, i) => (there ? go(d, g.down[i], 9) : ((busy ||= Math.abs(d - g.down[i]) > 0.004), d))); s.rise = there ? go(s.rise, g.rise, 6) : (busy ||= g.rise > 0, s.rise); }
    if (id === "quiz") s.cards.forEach((c) => (c.a = go(c.a, 1, 8)));
    if (id === "pet") s.pets.forEach((p) => { p.a = go(p.a, 1, 9); p.food = go(p.food, p.full, 5); if (p.hop > 0) { p.hop = jump ? 0 : Math.max(0, p.hop - dt / 0.9); busy ||= p.hop > 0; } });
    if (id === "bank") s.accounts.forEach((x) => { x.a = go(x.a, 1, 9); x.balance = go(x.balance, x.real, 5); });
    if (id === "rover") { const end = Math.max(0, g.track.length - 1), pace = Math.max(3.4, (end - s.i) * 1.2); if (jump) s.i = end; else if (s.i < end) { s.i = Math.min(end, s.i + dt * pace); busy ||= s.i < end; } }
    paintMachine(false);
    if (busy) PJ.anim = requestAnimationFrame(step);
  };
  step(last);
}

// ---------- what the tutor sees ----------
function projectContext() {
  const p = projectOf(PJ.id), s = p.steps[PJ.k], T = PJ.talk, ctx = { lesson: { title: `Project: ${p.title}`, note: p.line }, code: projectCode() };
  if (s) ctx.task = { title: `Version ${PJ.k + 1}: ${s.title}`, level: "Core", prompt: s.ask, fn: "a whole program that uses input() and print()", data: "" };
  if (T) { ctx.output = T.events.map(([kind, text]) => (kind === "in" ? `[typed: ${text}]\n` : text)).join("").slice(-1500); if (T.error) ctx.error = T.error; if (T.status === "forever") ctx.error = `It never stops (line ${T.line}).`; }
  if (s && PJ.rows) ctx.tests = PJ.rows.map((r, i) => `${r.ok ? "PASS" : "FAIL"} ${[...s.cases, ...(s.needs || [])][i].name}${r.ok ? "" : `: ${r.why}`}`).join("\n");
  return ctx;
}
