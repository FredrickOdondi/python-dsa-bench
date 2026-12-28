// The bench: lessons, editor, Python runner, step player. Uses machines.js (inlined before this).
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const still = matchMedia("(prefers-reduced-motion: reduce)");
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";

const state = { lesson: null, task: null, view: "learn", trace: null, tracedCode: "", machines: [], index: 0, playing: false, timer: 0, speed: 1, drafts: {}, solved: new Set(), cm: null };
// The item in the editor: a lesson or a practice task. Both have an id and original code.
const docId = () => (state.task ? state.task.id : state.lesson.id);
const docCode = () => (state.task ? state.task.starter : state.lesson.code);
const tasksOf = (lesson) => TASKS.filter((t) => t.lesson === lesson.id);
// Starter traces for practice tasks live in task-traces.json beside the page.
let taskTraces = null;
let taskTracesReady = null;
const loadTaskTraces = () => (taskTracesReady ||= getJson("task-traces.json").then((t) => (taskTraces = t)).catch(() => (taskTraces = {})));
const traceFor = (id) => TRACES[id] || (state.lesson.course && !state.task ? courseOf(id).run.trace : null) || (taskTraces && taskTraces[id]);

// ---------- theme: follow the viewer's data-theme, else the system ----------
function syncTheme() {
  const root = document.documentElement.dataset.theme;
  const theme = root === "light" || root === "dark" ? root : matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  document.body.dataset.theme = theme;
}
new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
matchMedia("(prefers-color-scheme: light)").addEventListener("change", syncTheme);
syncTheme();

// ---------- lessons nav ----------
function renderNav() {
  const sections = [...new Set(LESSONS.map((l) => l.section))];
  const prog = (l) => { if (l.course) return `<span class="prog" aria-label="${beatsDone(l.id).length} of 5 steps done">${"●".repeat(beatsDone(l.id).length)}${"○".repeat(5 - beatsDone(l.id).length)}</span>`; const t = tasksOf(l); return t.length ? `<span class="prog">${t.filter((x) => state.solved.has(x.id)).length}/${t.length}</span>` : ""; };
  renderWarmLinks();
  $("nav").innerHTML = `${warmNavLink()}<a href="#hands" data-id="hands" class="w-nav">Loops, brackets, objects by hand<span>${handsDone() ? `${handsDone()}/${HAND_LIST.length}` : ""}</span></a><p class="overall">Practice solved <b>${TASKS.filter((t) => state.solved.has(t.id)).length} / ${TASKS.length}</b></p>` +
    sections.map((s) => `<div class="sec"><h3>${esc(s)}</h3>${LESSONS.filter((l) => l.section === s).map((l) => `<a href="#${l.id}" data-id="${l.id}">${prog(l)}${esc(l.title)}</a>`).join("")}</div>${s === COURSE[COURSE.length - 1].section ? projectNav() : ""}`).join("") + dataNav();
  const at = $("pick").value;
  $("pick").innerHTML = `<option value="warmup">Daily warm-up</option><option value="hands">Loops, brackets, objects by hand</option>` + sections.map((s) => `<optgroup label="${esc(s)}">${LESSONS.filter((l) => l.section === s).map((l) => `<option value="${l.id}">${esc(l.title)}</option>`).join("")}</optgroup>${s === COURSE[COURSE.length - 1].section ? projectPick() : ""}`).join("") + dataPick();
  if (at) $("pick").value = at;
}
function docFromHash(id = location.hash.slice(1)) {
  if (HUBS.includes(id)) return { page: id };
  if (id === "warmup") return { warm: true };
  if (id.startsWith("project-") && projectOf(id.slice(8))) return { project: id.slice(8) };
  if (isData(id)) return { data: id };
  const task = TASKS.find((t) => t.id === id);
  if (task) return { lesson: LESSONS.find((l) => l.id === task.lesson), task, view: "practice" };
  const practice = id.endsWith("-practice");
  const lesson = LESSONS.find((l) => l.id === (practice ? id.slice(0, -9) : id));
  if (!lesson) return { page: "home" };
  return { lesson, task: null, view: practice ? "practice" : "learn" };
}

// ---------- editor ----------
function makeEditor() {
  const ta = $("code");
  if (window.CodeMirror) {
    state.cm = CodeMirror.fromTextArea(ta, { mode: "python", lineNumbers: true, indentUnit: 4, tabSize: 4, indentWithTabs: false, viewportMargin: Infinity, matchBrackets: true, autoCloseBrackets: true, styleActiveLine: true, extraKeys: { "Ctrl-Enter": () => run(), "Cmd-Enter": () => run(), "Shift-Ctrl-Enter": () => check(), "Shift-Cmd-Enter": () => check(), Tab: (cm) => cm.replaceSelection("    ") } });
    state.cm.on("change", onEdit);
  } else {
    ta.addEventListener("input", onEdit);
    ta.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); e.shiftKey ? check() : run(); }
      if (e.key === "Tab") { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText("    ", s, ta.selectionEnd, "end"); onEdit(); }
    });
  }
}
const getCode = () => (state.cm ? state.cm.getValue() : $("code").value);
function setCode(text) {
  if (state.cm) state.cm.setValue(text); else $("code").value = text;
}
let marks = [];
function markLines(now, was) {
  if (state.cm) {
    for (const [line, cls] of marks) state.cm.removeLineClass(line, "background", cls);
    marks = [];
    if (was && was !== now) { state.cm.addLineClass(was - 1, "background", "cm-was"); marks.push([was - 1, "cm-was"]); }
    if (now) { state.cm.addLineClass(now - 1, "background", "cm-now"); marks.push([now - 1, "cm-now"]); state.cm.scrollIntoView({ line: now - 1, ch: 0 }, 60); }
  }
}
function onEdit() {
  const code = getCode();
  if (!state.lesson) return;
  if (code === docCode()) delete state.drafts[docId()]; else state.drafts[docId()] = code;
  saveDrafts();
  $("edited").hidden = code === state.tracedCode;
  $("reset").hidden = code === docCode();
}
function saveDrafts() {
  try { localStorage.setItem("dsa-bench:drafts", JSON.stringify(state.drafts)); } catch {}
}

// ---------- python ----------
let pyReady = null, pyUp = false;
const pyLoaded = () => pyUp;
function loadPython() {
  if (pyReady) return pyReady;
  setStatus("loading", "Loading Python (about 10 MB, first time only)…");
  pyReady = new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = PYODIDE + "pyodide.js";
    tag.onload = async () => {
      try {
        const [py] = await Promise.all([window.loadPyodide({ indexURL: PYODIDE, stdout: () => {}, stderr: () => {} }), need("tracer")]);
        py.runPython(packs.tracer || TRACER);
        pyUp = true;
        setStatus("ready", "Python ready");
        resolve(py);
      } catch (err) { setStatus("error", "Python failed to start"); reject(err); }
    };
    tag.onerror = () => { setStatus("error", "Couldn't download Python. Lessons still play; editing needs a connection."); pyReady = null; reject(new Error("load")); };
    document.head.appendChild(tag);
  });
  return pyReady;
}
function setStatus(kind, text) {
  const el = $("pystatus");
  el.dataset.kind = kind;
  el.textContent = text;
}
async function run() {
  deskRun(state.cm);
  const code = getCode();
  if (state.lesson && code === docCode()) {
    if (state.task && !taskTraces) await loadTaskTraces();
    const pre = traceFor(docId());
    if (pre) return useTrace(pre, code);
  }
  $("run").disabled = true;
  try {
    const py = await loadPython();
    setStatus("ready", "Running…");
    await new Promise((r) => setTimeout(r, 20));
    const fn = py.globals.get("run_trace");
    const json = fn(code, !!state.lesson.course);
    fn.destroy?.();
    setStatus("ready", "Python ready");
    useTrace(JSON.parse(json), code);
    // On a practice task, Run also checks the answer, so a correct solution is always marked complete.
    if (state.task && code !== state.task.starter) check();
  } catch (err) {
    console.error(err);
  } finally {
    $("run").disabled = false;
  }
}

// ---------- practice: check against the tests ----------
async function check() {
  const task = state.task;
  if (!task) return;
  const code = getCode();
  $("check").disabled = true;
  const box = $("results");
  box.hidden = false;
  box.removeAttribute("data-all");
  box.innerHTML = `<h4>Checking…</h4>`;
  try {
    const py = await loadPython();
    setStatus("ready", "Checking…");
    await new Promise((r) => setTimeout(r, 20));
    const fn = py.globals.get("check_task");
    const res = JSON.parse(fn(code, JSON.stringify({ fn: task.fn, tests: task.tests, check: task.check, prep: task.prep, post: task.post, cases: task.cases, want: task.want })));
    fn.destroy?.();
    setStatus("ready", "Python ready");
    if (task !== state.task) return;
    if (res.error) { state.lastCheck = { id: task.id, error: res.error }; box.innerHTML = `<h4>Not yet</h4><p class="err">${esc(res.error)}</p>`; return; }
    const rows = task.tests.map((src, k) => ({ src, want: task.expected[k], got: res.results[k], ok: res.results[k] === task.expected[k] }));
    const passed = rows.filter((r) => r.ok).length;
    const all = passed === rows.length;
    state.lastCheck = { id: task.id, rows };
    if (all) { state.solved.add(task.id); if (courseOf(task.lesson)) finishBeat(task.lesson, "turn"); saveSolved(); renderNav(); markNav(); $("tsolved").hidden = false; renderTaskList(); setTimeout(() => celebrate(task, rows.length), 250); }
    box.toggleAttribute("data-all", all);
    deskMood(state.cm, all);
    if (!all) box.scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" });
    box.innerHTML = `<h4>${all ? "All tests pass. Solved!" : `${passed} of ${rows.length} tests pass: fix the ✗ ones below`}</h4>` + rows.map((r) =>
      `<div class="trow"${r.ok ? " data-ok" : ""}><b class="mk">${r.ok ? "✓" : "✗"}</b><div>${task.fn ? `${esc(task.fn)}(${esc(r.src)})` : esc(r.src)}<br><span>expected</span> ${esc(r.want)}${r.ok ? "" : `<br><span>got</span> ${esc(r.got)}`}</div></div>`).join("");
  } catch (err) {
    console.error(err);
    box.innerHTML = `<h4>Couldn't check</h4><p class="err">Python isn't available. Checking needs a connection the first time.</p>`;
  } finally {
    $("check").disabled = false;
  }
}
function saveSolved() {
  try { localStorage.setItem("dsa-bench:solved", JSON.stringify([...state.solved])); } catch {}
  snapshot();
}
// the three shapes, on tasks where choosing the bracket is the point
const bracketChip = (t) => (t.brackets ? ` <span class="t-br" role="img" aria-label="Brackets practice"><i data-b="[]">[ ]</i><i data-b="{}">{ }</i><i data-b="()">( )</i></span>` : "");
function renderTaskList() {
  const list = tasksOf(state.lesson);
  $("pcount").textContent = list.length ? `${list.filter((t) => state.solved.has(t.id)).length}/${list.length}` : "";
  $("task-list").innerHTML = list.length
    ? list.map((t) => `<a class="tcard" href="#${t.id}"><span class="chip" data-level="${t.level}">${t.level}</span><b>${esc(t.title)}${bracketChip(t)}</b><span class="tick">${state.solved.has(t.id) ? "✓ Solved" : ""}</span><p>${esc(t.prompt)}</p></a>`).join("")
    : `<div class="empty">No set tasks here: the Playground is yours. Every other topic has practice tasks with datasets.</div>`;
}
function showView(view) {
  state.view = view;
  $("tab-learn").setAttribute("aria-selected", String(view === "learn"));
  $("tab-practice").setAttribute("aria-selected", String(view === "practice"));
  $("learn-pane").hidden = view !== "learn";
  $("practice-pane").hidden = view !== "practice";
  $("lesson-body").hidden = view !== "learn";
  $("task-list").hidden = !!state.task;
  $("task-view").hidden = !state.task;
}
function markNav() {
  document.querySelectorAll("#nav a").forEach((a) => a.toggleAttribute("aria-current", a.dataset.id === (warm.open ? "warmup" : DT.open ? DT.at : PJ.open ? "project-" + PJ.id : state.lesson.id)));
  // Keep the lesson they're on in sight in the list, without moving the page.
  const on = document.querySelector("#nav a[aria-current]"), list = on && on.closest("nav");
  if (list && list.dataset.at !== on.dataset.id) { list.dataset.at = on.dataset.id; const d = on.getBoundingClientRect().top - list.getBoundingClientRect().top; if (d < 40 || d > list.clientHeight - 60) list.scrollTop += d - list.clientHeight * 0.35; }
  markTabs();
}

// ---------- trace + instruments ----------
function useTrace(trace, code) {
  stop();
  state.trace = trace;
  state.tracedCode = code;
  $("edited").hidden = true;
  $("err").hidden = !(trace.error && !trace.steps.length);
  $("err").textContent = trace.error || "";
  state.machines = state.lesson.course && trace.steps.length ? [benchMachine(trace)] : buildMachines(trace, code);
  renderMachines();
  $("scrub").max = Math.max(0, trace.steps.length - 1);
  state.index = 0;
  show(0, false);
}
function renderMachines() {
  const box = $("machines");
  if (!state.machines.length) {
    box.innerHTML = `<div class="empty">${state.trace && state.trace.steps.length ? "Nothing to draw yet: make a list, dict, deque, linked node or tree, or add a <code># viz:</code> line." : "Press Run to trace your code."}</div>`;
    return;
  }
  box.innerHTML = state.machines.map((m, k) => `
    <figure class="iso-figure m-${m.kind}">
      <div class="iso-plate">
        <div class="iso-plate-corners" aria-hidden="true">
          <span class="iso-plate-corner" data-corner="fig">Fig ${k + 1}</span>
          <span class="iso-plate-corner" data-corner="title">${esc(m.title)}</span>
          <span class="iso-plate-corner" data-corner="hint">${esc(m.hint)}</span>
          <span class="iso-plate-corner" data-corner="readout" data-readout></span>
        </div>
        <svg class="iso-svg" viewBox="0 0 ${m.width} ${m.height}" role="img" aria-label="${esc(m.caption)}"><g class="col enamel">${m.back}</g><g class="col enamel" data-live></g></svg>
      </div>
      <figcaption class="iso-legend"><span class="iso-caption">${esc(m.caption)}</span></figcaption>
    </figure>`).join("");
  [...box.querySelectorAll(".iso-figure")].forEach((fig, k) => {
    const m = state.machines[k];
    m.live = fig.querySelector("[data-live]");
    m.readoutEl = fig.querySelector("[data-readout]");
    m.shown = null;
  });
}

phone.addEventListener("change", () => {
  const t = state.trace;
  if (!t || !t.steps.length || !state.lesson.course) return;
  state.machines = [benchMachine(t)];
  renderMachines();
  show(state.index, false);
});

// ---------- player ----------
let anim = 0;
function show(i, animate = true) {
  const steps = state.trace ? state.trace.steps : [];
  if (!steps.length) { renderPanels(-1); return; }
  i = Math.max(0, Math.min(steps.length - 1, i));
  state.index = i;
  $("scrub").value = i;
  $("stepno").textContent = `step ${i + 1} / ${steps.length}`;
  const dur = still.matches || !animate ? 0 : Math.min(520, 380 / state.speed + 60);
  const targets = state.machines.map((m) => { try { return m.frames(i); } catch (err) { console.warn(err); return { bodies: [], extra: {} }; } });
  state.machines.forEach((m, k) => { m.from = m.shown || targets[k].bodies.map((b) => ({ ...b, a: 1 })); m.target = targets[k]; m.readoutEl.textContent = m.readout(i); });
  cancelAnimationFrame(anim);
  const t0 = performance.now();
  const frame = (now) => {
    const t = dur ? Math.min(1, (now - t0) / dur) : 1;
    for (const m of state.machines) {
      const bodies = t >= 1 ? m.target.bodies.map((b) => ({ ...b, a: 1 })) : tweenBodies(m.from, m.target.bodies, t, m);
      m.shown = bodies.filter((b) => b.a > 0.01);
      try { m.live.innerHTML = m.draw(m.shown, m.target.extra); } catch (err) { console.warn(err); }
    }
    if (t < 1) anim = requestAnimationFrame(frame);
  };
  anim = requestAnimationFrame(frame);
  if (!dur) frame(t0 + 1);
  renderPanels(i);
}
function renderPanels(i) {
  const steps = state.trace ? state.trace.steps : [];
  const step = steps[i];
  if (!step) { $("vars").innerHTML = ""; $("now").textContent = ""; $("out").textContent = ""; markLines(null); return; }
  const prev = steps[i - 1];
  markLines(step.l, prev ? prev.l : null);
  const top = step.f[step.f.length - 1];
  const thought = step.t && step.t.say;
  const verb = step.e === "return" ? `${top ? top.n : "code"} returns ${top && "r" in top ? pyRepr(top.r, step) : ""}` : `about to run line ${step.l}`;
  $("now").innerHTML = `<b>${esc(verb)}</b>${thought ? `<span>${say(thought)}</span>${tapeHtml(step.t)}` : ""}${step.x ? `<span class="x">${esc(step.x)}</span>` : ""}`;
  $("vars").innerHTML = [...step.f].reverse().map((f, k) => {
    const depth = step.f.length - 1 - k;
    const pf = prev && prev.f[depth] && prev.f[depth].n === f.n ? prev.f[depth] : null;
    const rows = Object.entries(f.v).map(([n, v]) => {
      const text = pyRepr(v, step);
      const changed = !pf || !(n in pf.v) || pyRepr(pf.v[n], prev) !== text;
      return `<div class="var${changed && prev ? " chg" : ""}"><span class="vn">${esc(n)}</span><code>${esc(text.length > 140 ? text.slice(0, 137) + "…" : text)}</code></div>`;
    }).join("");
    return `<div class="frame${k === 0 ? " cur" : ""}"><h4>${esc(f.n === "main" ? "global" : f.n + "()")}</h4>${rows || `<div class="var none">no variables yet</div>`}</div>`;
  }).join("");
  let out = "";
  for (let k = i; k >= 0; k--) if ("o" in steps[k]) { out = steps[k].o; break; }
  $("out").textContent = out || " ";
  $("outwrap").dataset.empty = out ? "" : "1";
}
function play() {
  const steps = state.trace ? state.trace.steps : [];
  if (!steps.length) return;
  if (state.index >= steps.length - 1) show(0, false);
  state.playing = true;
  $("play").textContent = "Pause";
  $("play").setAttribute("aria-pressed", "true");
  const tick = () => {
    if (!state.playing) return;
    if (state.index >= steps.length - 1) return stop();
    show(state.index + 1);
    state.timer = setTimeout(tick, 900 / state.speed);
  };
  state.timer = setTimeout(tick, 250);
}
function stop() {
  state.playing = false;
  clearTimeout(state.timer);
  $("play").textContent = "Play";
  $("play").setAttribute("aria-pressed", "false");
}

// ---------- lesson switching ----------
let opening = 0, slowNote = 0;
function openDoc(doc) {
  const turn = ++opening, pack = PACKS && packFor(doc), quiet = () => { clearTimeout(slowNote); document.body.classList.remove("fetching"); };
  quiet();
  if (!pack || packs.have.has(pack)) return showDoc(doc);
  // Keep the page they're on until the new one is here. Say so if it takes a moment.
  $("fetching").textContent = "Loading…";
  slowNote = setTimeout(() => document.body.classList.add("fetching"), 200);
  need(pack).then(() => { if (turn === opening) { quiet(); showDoc(docFromHash()); } }).catch((err) => {
    console.error(err);
    if (turn !== opening) return;
    quiet();
    const b = $("fetching"); b.innerHTML = `Couldn't load this page. Check your connection. <button class="btn">Try again</button>`;
    document.body.classList.add("fetching"); b.lastChild.onclick = () => openDoc(docFromHash());
  });
}
function showDoc(doc) { drawDoc(doc); document.body.classList.remove("booting"); if (!doc.page) startPython(); }
// Python is a 10 MB download, so it waits until they open something with code in it, then loads while they read.
let pythonAsked = false;
function startPython() {
  if (pythonAsked) return;
  pythonAsked = true;
  (window.requestIdleCallback || ((f) => setTimeout(f, 2500)))(() => loadPython().catch(() => {}), { timeout: 6000 });
}
function drawDoc({ lesson, task, view, warm, project, page, data }) {
  stop();
  if (!data) hideData();
  if (page) {
    state.lesson = state.lesson || LESSONS[0]; state.task = null; state.inCourse = true;
    hideProject(); hideCourse(); hideWarmup(); showHub(page); markNav(); snapshot();
    return;
  }
  hideHub();
  if (data) {
    if (!DT.ready) { DT.ready = true; setTimeout(() => drawDoc({ data }), 0); return; }
    state.lesson = state.lesson || LESSONS[0]; state.task = null; state.inCourse = true;
    hideProject(); hideCourse(); hideWarmup(); showData(data); $("pick").value = DT.at; markNav(); snapshot();
    return;
  }
  if (project) {
    // On a direct link the scripts after this one haven't run yet: wait one turn.
    if (!PJ.ready) { PJ.ready = true; setTimeout(() => drawDoc({ project }), 0); return; }
    state.lesson = state.lesson || LESSONS[0]; state.task = null; state.inCourse = true;
    $("pick").value = "project-" + project;
    hideCourse(); hideWarmup(); showProject(project); markNav(); snapshot();
    return;
  }
  hideProject();
  if (warm) {
    state.lesson = state.lesson || LESSONS[0]; state.task = null; state.inCourse = true;
    $("pick").value = "warmup";
    hideCourse(); showWarmup(); markNav(); snapshot();
    return;
  }
  hideWarmup();
  if (lesson.course && view === "learn") {
    state.lesson = lesson; state.task = null; state.inCourse = true;
    $("pick").value = lesson.id;
    markNav(); showCourse(lesson); snapshot();
    return;
  }
  hideCourse();
  const sameDoc = !state.inCourse && state.lesson === lesson && state.task === task;
  state.inCourse = false;
  state.lesson = lesson;
  state.task = task;
  markNav();
  $("pick").value = lesson.id;
  $("ltitle").textContent = lesson.title;
  $("lbig").textContent = lesson.big;
  $("lnote").textContent = lesson.note;
  if (state.renderedNotes !== lesson.id) { renderLessonBody(lesson); state.renderedNotes = lesson.id; }
  renderTaskList();
  if (task) {
    $("ttitle").textContent = task.title;
    $("tlevel").textContent = task.level;
    $("tlevel").dataset.level = task.level;
    $("tsolved").hidden = !state.solved.has(task.id);
    $("tprompt").textContent = task.prompt;
    $("tdata").textContent = task.data;
    $("tsig").innerHTML = task.fn ? `Write <code>${esc(task.starter.split("\n").find((l) => l.startsWith(`def ${task.fn}(`)).replace(/:$/, ""))}</code>, then press <b>Check</b>. <b>Run</b> steps through it on the dataset.` : `${say(task.ask)}, then press <b>Check</b>.${Object.keys(task.cases[0]).length ? " The check tries other starting values too." : ""}`;
    $("thinttext").textContent = task.hint;
    $("tsolcode").textContent = task.solutionCode;
    $("thint").open = false;
    $("tsol").open = false;
    $("task-back").href = `#${lesson.id}-practice`;
  }
  $("check").hidden = !task;
  $("run").classList.toggle("primary", !task);
  showView(task ? "practice" : view);
  if (sameDoc) return;
  $("results").hidden = true;
  const draft = state.drafts[docId()];
  setCode(draft ?? docCode());
  $("reset").hidden = draft === undefined;
  state.trace = null; state.machines = []; renderMachines(); renderPanels(-1); $("stepno").textContent = "";
  run();
  snapshot();
}

// ---------- boot ----------
function snapshot() {
  window.claude?.hot?.snapshot?.(() => ({ lesson: hub.id || (warm.open ? "warmup" : DT.open ? DT.at : PJ.open ? "project-" + PJ.id : state.lesson && docId()), data: DT.memory, warm: warm.memory, projects: PJ.memory, drafts: state.drafts, solved: [...state.solved], course: course.done }));
}
// ---------- fold the lesson menu away ----------
// Folded, the lesson picker in the header takes its place, so moving between lessons still works.
function foldMenu(folded) {
  document.body.classList.toggle("folded", folded);
  try { localStorage.setItem("dsa-bench:menu", folded ? "folded" : "open"); } catch {}
  labelFold();
  if (!folded) $("nav").querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  document.querySelectorAll(".CodeMirror").forEach((e) => e.CodeMirror.refresh());
}
function labelFold() {
  const b = $("fold"), folded = document.body.classList.contains("folded"), text = folded ? "Show the lesson menu" : "Hide the lesson menu";
  b.setAttribute("aria-expanded", String(!folded)); b.setAttribute("aria-label", text); b.title = text;
}
$("fold").addEventListener("click", () => foldMenu(!document.body.classList.contains("folded")));
labelFold();

function start(saved) {
  try { state.drafts = JSON.parse(localStorage.getItem("dsa-bench:drafts") || "{}"); } catch { state.drafts = {}; }
  if (saved && saved.drafts) Object.assign(state.drafts, saved.drafts);
  try { state.solved = new Set(JSON.parse(localStorage.getItem("dsa-bench:solved") || "[]")); } catch {}
  if (saved && saved.solved) saved.solved.forEach((id) => state.solved.add(id));
  if (saved && saved.course) course.done = { ...saved.course, ...course.done };
  if (saved && saved.warm && !Object.keys(warm.memory.cards).length) warm.memory = { ...warm.memory, ...saved.warm };
  if (saved && saved.data && !anyData()) DT.memory = { ...DT.memory, ...saved.data };
  if (saved && saved.projects) PJ.memory = { ...saved.projects, ...PJ.memory };
  renderNav();
  makeEditor();
  $("run").addEventListener("click", run);
  $("reset").addEventListener("click", () => { delete state.drafts[docId()]; saveDrafts(); setCode(docCode()); $("reset").hidden = true; $("results").hidden = true; run(); });
  $("check").addEventListener("click", check);
  $("tab-learn").addEventListener("click", () => { location.hash = state.lesson.id; });
  $("tab-practice").addEventListener("click", () => { location.hash = state.lesson.id + "-practice"; });
  $("tsolload").addEventListener("click", () => { setCode(state.task.solutionCode); onEdit(); run(); });
  $("tsolcopy").addEventListener("click", async (e) => { try { await navigator.clipboard.writeText(state.task.solutionCode); e.target.textContent = "Copied"; } catch { e.target.textContent = "Copy failed"; } setTimeout(() => (e.target.textContent = "Copy"), 1500); });
  $("play").addEventListener("click", () => (state.playing ? stop() : play()));
  $("prev").addEventListener("click", () => { stop(); show(state.index - 1); });
  $("next").addEventListener("click", () => { stop(); show(state.index + 1); });
  $("first").addEventListener("click", () => { stop(); show(0); });
  $("last").addEventListener("click", () => { stop(); show(Infinity); });
  $("scrub").addEventListener("input", (e) => { stop(); show(+e.target.value, false); });
  $("speed").addEventListener("change", (e) => { state.speed = +e.target.value; });
  $("pick").addEventListener("change", (e) => { location.hash = e.target.value; });
  addEventListener("hashchange", () => openDoc(docFromHash()));
  document.addEventListener("keydown", (e) => {
    if (state.inCourse || (e.target.closest && e.target.closest(".CodeMirror, textarea, select, input"))) return;
    if (e.key === "ArrowRight") { stop(); show(state.index + 1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { stop(); show(state.index - 1); e.preventDefault(); }
    else if (e.key === " ") { state.playing ? stop() : play(); e.preventDefault(); }
    else if (e.key === "Home") { stop(); show(0); }
    else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.shiftKey ? check() : run(); }
    else if (e.key === "End") { stop(); show(Infinity); }
  });
  $("code").addEventListener?.("input", snapshot);
  state.cm?.on("change", snapshot);
  const savedId = saved && saved.lesson && !location.hash ? saved.lesson : null;
  if (savedId) try { history.replaceState(null, "", "#" + savedId); } catch {}
  openDoc(docFromHash());
  // Fetch a page's content as soon as they reach for its link, and the first lessons while they look round.
  const reach = (e) => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!PACKS || !a) return; const p = packFor(docFromHash(a.getAttribute("href").slice(1))); if (p) need(p).catch(() => {}); };
  addEventListener("pointerover", reach); addEventListener("focusin", reach);
  if (PACKS && hub.id) setTimeout(() => need("course").catch(() => {}), 1500);
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
