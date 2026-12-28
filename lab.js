// The chart lab: drag columns onto a chart and it builds itself, with the Python that does the same beside it.
// Inlined after lab-core.js and data.js.
const LAB = { D: null, own: [], cfg: null, title: "", held: null, tried: {} };
const labQuests = () => LABS.flatMap((s) => s.quests.map((q) => `${s.id}.${q.id}`)), labCount = () => labQuests().filter((q) => DT.memory.lab.includes(q)).length, labDone = () => labCount() >= 5;
const KIND_NAMES = { dots: "Pins", bars: "Bars", line: "Line", hist: "Histogram" }, KIND_ICONS = {
  dots: '<circle cx="6" cy="17" r="2.2"/><circle cx="11" cy="11" r="2.2"/><circle cx="17" cy="13" r="2.2"/><circle cx="19" cy="5.500" r="2.2"/>', bars: '<path d="M4 20v-7h4v7zM10 20V5h4v15zM16 20v-10h4v10z"/>',
  line: '<path d="m3 17 6-7 5 4 7-9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>', hist: '<path d="M3 20v-4h4.500v4zM7.500 20V8H12v12zM12 20V5h4.500v15zM16.500 20v-8H21v8z"/>' };
const SLOTS = [["y", "Up"], ["x", "Across"], ["c", "Colour"]];
function labPage() {
  DT.keys = null; if (!LAB.D) loadLab(LABS[0]);
  $("data").innerHTML = `<header id="d-head"><h2>The chart lab</h2><p class="c-goal">Drag a column onto the chart. It builds itself, and the Python that draws the same chart appears beside it.</p></header><div class="d-tasks l-sets" role="group" aria-label="Choose a table"></div>
    <div class="l-lab"><div class="l-side"><p class="l-row"></p><p class="c-label">Columns. Drag one, or tap it and then tap a place.</p><div class="l-tags"></div>
        <div class="l-kinds" role="group" aria-label="Kind of chart"></div><div class="l-how"></div></div>
      <div class="l-stage"><div class="l-frame">${stageHtml("The chart you're building")}${SLOTS.map(([k, name]) => `<button class="l-slot" data-slot="${k}"></button>`).join("")}</div><p class="l-tip" aria-live="polite"></p><div class="l-rows"></div></div></div>
    <div class="d-two l-low"><div><h3>Questions for this table</h3><ul class="l-quests"></ul></div><div><h3>The same chart in Python</h3><label class="l-title">Title <input maxlength="60" placeholder="Say what you found"></label><div id="l-code"></div><div class="bar"><button class="btn" id="l-copy">Copy the code</button><button class="btn" id="l-real">Draw it with real matplotlib</button></div><p id="d-status" role="status"></p><div id="l-pic"></div></div></div>
    <p class="p-uses">Have a table of your own? <label class="l-file">Open a CSV file<input type="file" accept=".csv,text/csv"></label>. It stays on your device.</p><p class="p-uses l-on"></p>`;
  const box = $("data"), T = (DT.stage = stageIn(box, [{ k: "chart" }], { onTip: (t, g, ev) => { if (ev === "click" && g?.dataset.id) tapMark(g.dataset.id); } }));
  LAB.shown = null;
  box.querySelector(".l-title input").value = LAB.title; box.querySelector(".l-title input").addEventListener("input", (e) => { LAB.title = e.target.value; drawLab(false); });
  $("l-copy").addEventListener("click", async (e) => { try { await navigator.clipboard.writeText(labCode(LAB.D, LAB.cfg, LAB.title)); e.target.textContent = "Copied"; } catch { e.target.textContent = "Copy failed"; } setTimeout(() => (e.target.textContent = "Copy the code"), 1500); });
  $("l-real").addEventListener("click", realChart);
  box.querySelector(".l-file input").addEventListener("change", (e) => { const f = e.target.files[0]; if (f) openOwn(f); e.target.value = ""; });
  box.querySelector(".l-sets").addEventListener("click", (e) => { const id = e.target.closest("button")?.dataset.id; if (!id) return; loadLab([...LABS, ...LAB.own].find((s) => s.id === id)); LAB.title = ""; box.querySelector(".l-title input").value = ""; drawLab(); });
  box.querySelector(".l-kinds").addEventListener("click", (e) => { const k = e.target.closest("button")?.dataset.k; if (k) { LAB.cfg.kind = k; drawLab(); } });
  box.querySelector(".l-how").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.sort !== undefined) LAB.cfg.sort = !LAB.cfg.sort; else LAB.cfg.how = b.dataset.how; drawLab(); });
  box.querySelectorAll(".l-slot").forEach((s) => s.addEventListener("click", () => { if (LAB.held) placeTag(LAB.held, s.dataset.slot); else if (LAB.cfg[s.dataset.slot]) { LAB.cfg[s.dataset.slot] = null; drawLab(); } }));
  dragTags(box.querySelector(".l-tags")); drawLab(false);
}
function loadLab(spec) { LAB.D = labTable(spec, spec.text ?? DFILES[spec.file]); LAB.cfg = { x: null, y: null, c: null, kind: null, how: "sum", sort: false }; LAB.held = null; LAB.note = null; LAB.ready = null; }
function placeTag(name, slot) {
  const D = LAB.D, c = LAB.cfg; LAB.held = null; LAB.note = null;
  if (slot === "y" && D.kind(name) !== "n") LAB.note = `Only numbers can go up. \`${name}\` is ${D.kind(name) === "d" ? "a date" : "text"}. Try it across.`;
  else { for (const k of ["x", "y", "c"]) if (c[k] === name && k !== slot && k !== "c" && slot !== "c") c[k] = null; c[slot] = name; if (slot !== "c") c.kind = null; }
  drawLab(); $("data").querySelector(`[data-slot="${slot}"]`)?.focus({ preventScroll: true });
}
function dragTags(tags) {
  let d = null; const slotAt = (e) => document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.dataset && el.dataset.slot);
  tags.addEventListener("pointerdown", (e) => { const b = e.target.closest("button"); if (!b || e.button) return; d = { b, name: b.dataset.col, x: e.clientX, y: e.clientY, ghost: null }; });
  const move = (e) => {
    if (!d || !DT.open) return; if (!d.ghost && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return;
    if (!d.ghost) { d.ghost = d.b.cloneNode(true); d.ghost.classList.add("l-ghost"); $("data").appendChild(d.ghost); document.body.classList.add("l-drag"); }
    d.ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%) rotate(-3deg)`; const s = slotAt(e); document.querySelectorAll(".l-slot").forEach((x) => x.toggleAttribute("data-over", x === s)); e.preventDefault();
  };
  const up = (e) => {
    if (!d) return; const was = d; d = null; document.body.classList.remove("l-drag"); document.querySelectorAll(".l-slot").forEach((x) => x.removeAttribute("data-over"));
    if (was.ghost) { was.ghost.remove(); LAB.dragged = performance.now(); const s = e.type === "pointerup" && slotAt(e); if (s) placeTag(was.name, s.dataset.slot); }
  };
  const stop = new AbortController(), o = { signal: stop.signal, passive: false }; LAB.stop?.abort(); LAB.stop = stop;
  addEventListener("pointermove", move, o); addEventListener("pointerup", up, o); addEventListener("pointercancel", up, o);
  tags.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || performance.now() - (LAB.dragged || 0) < 250) return; LAB.held = LAB.held === b.dataset.col ? null : b.dataset.col; drawTags(); });
}
const tagHtml = (n) => `<i style="background:${DKIND[LAB.D.kind(n)]}"></i>${esc(n)}`;
function drawTags() {
  const box = $("data"), D = LAB.D, c = LAB.cfg, used = [c.x, c.y, c.c];
  box.querySelector(".l-tags").innerHTML = D.cols.map((k) => `<button data-col="${esc(k.name)}" aria-pressed="${LAB.held === k.name}"${used.includes(k.name) ? " data-used" : ""}>${tagHtml(k.name)}<small>${{ n: "number", s: "text", d: "date" }[k.kind]}</small></button>`).join("");
  const f = labFix(D, c); box.querySelectorAll(".l-slot").forEach((s) => { const k = s.dataset.slot, n = c[k], name = SLOTS.find((x) => x[0] === k)[1]; s.toggleAttribute("data-full", !!n); s.toggleAttribute("data-wait", !!LAB.held); s.toggleAttribute("data-mute", k === "c" && !!f.mute); s.innerHTML = n ? `<em>${name}</em>${tagHtml(n)}<b aria-hidden="true">×</b>` : `<em>${name}</em><span>${LAB.held ? "Put it here" : k === "c" ? "optional" : "drop a column"}</span>`; s.setAttribute("aria-label", n ? `${name}: ${n}. Press to take it off.` : LAB.held ? `Put ${LAB.held} here: ${name}` : `${name}: empty`); });
}
function drawLab(animate = true) {
  const box = $("data"), D = LAB.D, c = (LAB.cfg = { ...labFix(D, LAB.cfg) }), spec = D.spec, kinds = labKinds(D, c), R = labView(D, c, LAB.title);
  box.querySelector(".l-sets").innerHTML = [...LABS, ...LAB.own].map((s) => `<button data-id="${esc(s.id)}"${s.id === spec.id ? ' aria-current="true"' : ""}>${esc(s.name)}</button>`).join("");
  box.querySelector(".l-row").innerHTML = spec.row ? `${D.rows.length} rows. One row is ${esc(spec.row)}.` : `${D.rows.length} rows.`;
  drawTags();
  box.querySelector(".l-kinds").innerHTML = Object.keys(KIND_NAMES).map((k) => `<button data-k="${k}" aria-pressed="${c.kind === k}"${kinds.includes(k) ? "" : " disabled"}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${KIND_ICONS[k]}</svg>${KIND_NAMES[k]}</button>`).join("");
  const press = c.y && (c.kind === "bars" || c.kind === "line"), sorts = c.kind === "bars" && D.kind(c.x) === "s";
  box.querySelector(".l-how").innerHTML = (press ? `<p class="c-label">Rows that share a place get pressed into</p><div class="l-seg">${[["sum", "a total"], ["mean", "an average"]].map(([h, t]) => `<button data-how="${h}" aria-pressed="${c.how === h}">${t}</button>`).join("")}</div>` : "") + (sorts ? `<div class="l-seg"><button data-sort aria-pressed="${!!c.sort}">Biggest first</button></div>` : "");
  const empty = { k: "chart", marks: [], xlim: [0, 1], ylim: [0, 1], xt: [], yt: [], title: "", xlabel: c.x || "", ylabel: c.y || "", legend: [], notes: [] };
  LAB.now = R; DT.stage.show(R ? R.view : empty, { animate: animate && LAB.shown !== null, dur: 1000 }); LAB.shown = !!R;
  box.querySelector(".d-tip").textContent = "";
  const tip = LAB.note ? { ok: false, say: LAB.note } : labTip(D, c), t = box.querySelector(".l-tip"); t.innerHTML = tip ? say(tip.say) : c.y ? `Now put something across, so \`${esc(c.y)}\` has somewhere to stand.`.replace(/`([^`]+)`/g, "<code>$1</code>") : "Start with one column across."; t.dataset.ok = tip ? tip.ok : "";
  $("l-code").innerHTML = codeBlock(labCode(D, c, LAB.title)); $("l-pic").innerHTML = ""; $("l-real").disabled = !R; box.querySelector(".l-rows").innerHTML = R ? `<p class="l-hush">Tap any ${{ dots: "pin", bars: "bar", line: "pin", hist: "bar" }[c.kind]} to see the rows behind it.</p>` : "";
  drawQuests();
}
function drawQuests() {
  const box = $("data"), D = LAB.D, spec = D.spec, list = spec.quests || [], c = LAB.cfg;
  box.querySelector(".l-quests").innerHTML = list.length ? list.map((q) => {
    const id = `${spec.id}.${q.id}`, got = DT.memory.lab.includes(id), right = LAB.now && q.win(c), opts = q.lean ? ["They rise together", "One goes up, the other goes down", "There's no pattern"] : q.options;
    return `<li data-q="${q.id}"${got ? " data-ok" : ""}><b>${got ? "✓" : ""}</b><div><p>${say(q.ask)}</p>${got ? "" : right ? `<p class="l-good">${opts ? "That's the right chart. What does it say?" : "That's the right chart. Now tap the answer on it."}</p>${opts ? `<div class="l-seg">${opts.map((o) => `<button data-o="${esc(o)}">${esc(o)}</button>`).join("")}</div>` : ""}` : `<details><summary>Hint</summary><p>${say(q.hint)}</p></details>`}<p class="l-said" aria-live="polite">${got ? esc(LAB.tried[id] || "Answered.") : ""}</p></div></li>`; }).join("") : `<li><b></b><div><p>This is your own table, so the questions are yours. What do you want to know?</p></div></li>`;
  box.querySelectorAll(".l-quests [data-o]").forEach((b) => b.addEventListener("click", () => { const q = list.find((x) => x.id === b.closest("li").dataset.q), want = q.lean ? labLean(D, c) : q.answer; b.dataset.o === want ? wonQuest(q, `${want}. You can see it in the chart.`) : (b.closest("li").querySelector(".l-said").textContent = "Look again at the shape as a whole, not at one mark."); }));
  const on = dataOnward("chart-lab"), n = labCount(); box.querySelector(".l-on").innerHTML = `${n} of ${labQuests().length} questions answered. ${labDone() ? `<a href="#${on.id}">${esc(on.label)}</a>` : `Answer 5 to finish the lab. The other tables have more.`}`;
}
function wonQuest(q, text) {
  const id = `${LAB.D.spec.id}.${q.id}`, before = labDone(); LAB.tried[id] = text; if (!DT.memory.lab.includes(id)) DT.memory.lab.push(id); saveData(); renderNav(); markNav(); drawQuests();
  if (!before && labDone()) { const on = dataOnward("chart-lab"); later(() => openParty({ head: "You can read a chart", title: "Five questions answered by drawing", count: "You chose the columns, the chart and the answer.", next: on.id, label: on.label, stay: "Keep exploring" }), 900); }
}
function tapMark(id) {
  const D = LAB.D, g = LAB.now && LAB.now.groups[id]; if (!g) return; const names = D.cols.map((k) => k.name), c = LAB.cfg, rows = g.rows.slice(0, 12), box = $("data");
  box.querySelector(".l-rows").innerHTML = `<table><caption>${esc(g.name)}: ${c.kind === "dots" ? "this row" : `${g.rows.length} ${g.rows.length === 1 ? "row" : "rows"}${c.how === "sum" ? `, adding up to ${niceNum(g.v)}` : c.how === "mean" ? `, averaging ${niceNum(g.v)}` : ""}`}</caption><tr>${names.map((n) => `<th${n === c.x || n === c.y ? ' class="on"' : ""}>${esc(n)}</th>`).join("")}</tr>${rows.map((i) => `<tr>${names.map((n) => `<td>${esc(D.rows[i][n] ?? "")}</td>`).join("")}</tr>`).join("")}</table>${g.rows.length > 12 ? `<p class="l-hush">and ${g.rows.length - 12} more</p>` : ""}`;
  const q = (D.spec.quests || []).find((x) => x.tap && x.win(c) && !DT.memory.lab.includes(`${D.spec.id}.${x.id}`)); if (!q) return;
  const all = Object.values(LAB.now.groups), best = all.reduce((a, b) => ((q.tap === "max" ? b.v > a.v : b.v < a.v) ? b : a));
  if (g === best) wonQuest(q, `${g.name}: ${niceNum(g.v)}.`); else box.querySelector(`[data-q="${q.id}"] .l-said`).textContent = `${g.name} is ${niceNum(g.v)}. One of the others is ${q.tap === "max" ? "higher" : "lower"}.`;
}
async function openOwn(file) {
  const tell = (m) => { LAB.note = m; drawLab(false); }; if (file.size > 3e6) return tell("That file is too big for the lab. Try one under 3 MB.");
  const text = await file.text(), base = file.name.replace(/\.\w+$/, "").replace(/\W+/g, "_").replace(/^(?=\d)/, "t") || "mine", id = LABS.some((s) => s.id === base) ? "my_" + base : base, spec = { id, name: file.name, file: file.name, text };
  try { const D = labTable(spec, text); if (D.cols.length < 1 || !D.rows.length) throw 0; if (D.rows.length > 5000) return tell("That table has more than 5,000 rows. Cut it down first and it'll stay quick."); spec.prep = D.cols.filter((c) => c.kind === "d").map((c) => `${id}[${JSON.stringify(c.name)}] = pd.to_datetime(${id}[${JSON.stringify(c.name)}])`); } catch { return tell("That doesn't look like a table. A CSV has a row of names, then one row for each thing."); }
  LAB.own = LAB.own.filter((s) => s.id !== id).concat(spec); loadLab(spec); LAB.title = ""; drawLab(false);
}
async function realChart() {
  const code = labCode(LAB.D, LAB.cfg, LAB.title), btn = $("l-real"), status = $("d-status"), spec = LAB.D.spec; btn.disabled = true;
  try {
    await loadPandas(true, (m) => { if (status.isConnected) status.textContent = m; }); const py = await loadPython(); if (spec.text) py.FS.writeFile(spec.file, spec.text);
    if (status.isConnected) status.textContent = "Drawing…"; await new Promise((r) => setTimeout(r, 20)); const r = await callPython("data_run", code, null), f = py.globals.get("data_picture"), b = f(); f.destroy?.();
    if (!$("l-pic") || code !== labCode(LAB.D, LAB.cfg, LAB.title)) return; status.textContent = r.error || ""; $("l-pic").innerHTML = b ? `<img alt="The same chart drawn by matplotlib" src="data:image/png;base64,${b}">` : "";
  } catch (e) { console.error(e); if (status.isConnected) status.textContent = "Python couldn't load. Check your connection and try again."; } finally { btn.disabled = false; }
}
