// The data analytics pages: lessons, the bridge from algorithms, and what they share with the projects and the chart lab.
// Inlined after rack.js and before home.js; its functions use $, esc, state and still from app.js when called.
const DT = { open: false, at: null, step: "ask", memory: { done: {}, solved: [], code: {}, reports: {}, lab: [] }, cm: null, turn: 0, timers: [], stage: null, last: null };
try { DT.memory = { ...DT.memory, ...JSON.parse(localStorage.getItem("dsa-bench:data") || "{}") }; } catch {}
const saveData = () => { try { localStorage.setItem("dsa-bench:data", JSON.stringify(DT.memory)); } catch {} snapshot(); };
const DSTEPS = [["ask", "Take a guess"], ["watch", "Watch it run"], ["play", "Play with it"], ["write", "Write it"]];
const dataOf = (id) => DATA.find((d) => d.id === id), reportOf = (id) => REPORTS.find((r) => r.id === id);
const dataDone = (id) => DT.memory.done[id] || [], dataEarned = (id) => dataDone(id).length === DSTEPS.length;
const dsaTasks = () => TASKS.filter((t) => !courseOf(t.lesson)), dsaDone = () => dsaTasks().every((t) => state.solved.has(t.id));
const isData = (id) => id === "data-start" || id === "chart-lab" || !!dataOf(id.replace(/-w\d$/, "")) || (id.startsWith("report-") && !!reportOf(id.slice(7)));
const dataTitle = (id) => (id === "data-start" ? "From algorithms to data" : id === "chart-lab" ? "The chart lab" : id.startsWith("report-") ? reportOf(id.slice(7)).title : dataOf(id.replace(/-w\d$/, "")).title);
function finishData(id, step) {
  if (!dataDone(id).includes(step)) { DT.memory.done[id] = [...dataDone(id), step]; saveData(); renderNav(); markNav(); }
  if (DT.at === id) dataSteps();
}
const later = (f, ms) => { const t = setTimeout(f, ms); DT.timers.push(t); return t; };
const halt = () => { DT.timers.forEach(clearTimeout); DT.timers = []; DT.turn++; };

// The tutor panel is lent to whichever page is open. It goes home before that page is cleared.
const tutorBack = () => { if ($("data").contains($("tutor"))) document.querySelector(".side").insertBefore($("tutor"), document.querySelector(".side details.help")); };
function hideData() {
  if (!DT.open) return;
  DT.open = false; halt(); DT.cm = null; DT.stage = null; DT.keys = null; LAB.stop?.abort();
  tutorBack(); document.body.classList.remove("data"); $("data").hidden = true; $("data").innerHTML = "";
}
function showData(id) {
  const task = /-w(\d)$/.exec(id), at = id.replace(/-w\d$/, ""), same = DT.open && DT.at === at;
  halt();
  // the tutor panel is lent to whichever page is open; keep it before the page is redrawn
  tutorBack();
  document.body.classList.add("course", "data"); $("data").hidden = false; DT.open = true;
  if (DT.at !== at) { DT.at = at; tutor.history = []; renderLog(false); DT.step = null; }
  if (id === "data-start") startPage();
  else if (id === "chart-lab") labPage();
  else if (id.startsWith("report-")) reportPage(id.slice(7));
  else {
    const L = dataOf(at), n = DATA.indexOf(L);
    if (task) DT.step = "write"; else if (!same || !DT.step) DT.step = (DSTEPS.find(([s]) => !dataDone(at).includes(s)) || DSTEPS[0])[0];
    $("data").innerHTML = `<header id="d-head"><p class="c-count">${esc(L.section.replace(/^Data: /, "Data analytics: "))}, lesson ${n + 1} of ${DATA.length}</p><h2>${esc(L.title)}</h2><p class="c-goal">${say(L.goal)}</p></header><div class="d-steps" id="d-steps" role="group" aria-label="Steps of this lesson"></div><div id="d-body"></div>`;
    openData(DT.step, task ? +task[1] - 1 : null);
  }
  if (!same) window.scrollTo(0, 0);
}
function dataSteps() {
  const done = dataDone(DT.at), box = $("d-steps"); if (!box) return;
  box.innerHTML = DSTEPS.map(([s, name], k) => `<button data-s="${s}"${s === DT.step ? ' aria-current="step"' : ""}${done.includes(s) ? " data-done" : ""}><b>${done.includes(s) ? "✓" : k + 1}</b><span>${name}</span></button>`).join("");
  box.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => openData(b.dataset.s)));
}
function openData(step, k = null) {
  halt(); DT.step = step; DT.cm = null; dataSteps();
  $("data").dataset.step = step;
  tutorBack();
  const L = dataOf(DT.at), box = $("d-body"); box.innerHTML = "";
  ({ ask: dataAsk, watch: dataWatch, play: dataPlay, write: dataWrite })[step](L, box, k);
}
function dataNext(box, label, step, from) {
  if (box.querySelector(".c-next")) return box.querySelector(".c-next");
  const el = document.createElement("button"); el.className = "btn primary c-next"; el.textContent = label;
  el.addEventListener("click", () => { if (from) finishData(DT.at, from); openData(step); $("d-steps").scrollIntoView({ block: "nearest" }); });
  box.appendChild(el); return el;
}

const isScience = (r) => r.part === "science", reportLinks = (sci) => REPORTS.filter((r) => isScience(r) === sci).map((r) => `<a href="#report-${r.id}" data-id="report-${r.id}"><span class="prog">${reportDone(r.id) ? "✓" : `${cellsDone(r.id)}/${r.steps.length}`}</span>${esc(r.title)}</a>`).join("");
const dataNav = () => [...new Set(DATA.map((d) => d.section))].map((s, i, all) => `<div class="sec"><h3>${esc(s)}</h3>${i ? "" : `<a href="#data-start" data-id="data-start">From algorithms to data</a>`}${DATA.filter((d) => d.section === s).map((d) => { const n = dataDone(d.id).length; return `<a href="#${d.id}" data-id="${d.id}"><span class="prog" aria-label="${n} of 4 steps done">${"●".repeat(n)}${"○".repeat(4 - n)}</span>${esc(d.title)}</a>`; }).join("")}</div>${i === all.length - 4 ? `<div class="sec"><h3>Data: projects</h3><a href="#chart-lab" data-id="chart-lab"><span class="prog">${labCount()}/${labQuests().length}</span>The chart lab</a>${reportLinks(false)}</div>` : ""}`).join("") + `<div class="sec"><h3>Data science: projects</h3>${reportLinks(true)}</div>`;
const dataPick = () => `<optgroup label="Data analytics"><option value="data-start">From algorithms to data</option>${DATA.map((d) => `<option value="${d.id}">${esc(d.title)}</option>`).join("")}</optgroup><optgroup label="Data projects"><option value="chart-lab">The chart lab</option>${REPORTS.map((r) => `<option value="report-${r.id}">${esc(r.title)}</option>`).join("")}</optgroup>`;

// ---------- shared pieces: a stage, a listing with the working piece marked, a player ----------
const stageHtml = (label = "") => `<figure class="iso-figure d-fig"><div class="iso-plate"><svg class="iso-svg" role="img" aria-label="${esc(label || "The table and what the code does to it")}"></svg><p class="d-tip" aria-live="polite"></p></div></figure>`;
function stageIn(root, views, opts = {}) {
  const svg = root.querySelector(".d-fig svg"), tip = root.querySelector(".d-tip");
  return dataStage(svg, views, { ...opts, onTip: (t, g, ev) => { tip.textContent = t || ""; opts.onTip?.(t, g, ev); } });
}
const listing = (code, span) => `<ol class="d-code">${code.split("\n").map((line, k) => {
  const n = k + 1, on = span && n >= span[0] && n <= span[2];
  if (!on) return `<li><code>${paint(line) || " "}</code></li>`;
  const a = n === span[0] ? span[1] : 0, b = n === span[2] ? span[3] : line.length;
  return `<li class="on"><code>${paint(line.slice(0, a))}<mark>${paint(line.slice(a, b))}</mark>${paint(line.slice(b))}</code></li>`;
}).join("")}</ol>`;
// The steps worth showing: anything that changes the picture, gives an answer or prints.
const shownSteps = (trace, skip = 0) => trace.steps.map((s, i) => ({ ...s, i })).filter((s) => s.op !== "import" && s.span[0] > skip && (s.op !== "line" || s.printed) && s.view !== null && s.view !== undefined);
const readable = (s) => (/^[\[({]?-?\d/.test(String(s)) ? String(s) : String(s));
function put(T, trace, s, opts = {}) { T.show(trace.views[s.view], { title: s.name || "", answer: s.ans ? readable(s.ans) : "", ...opts }); }
// Play steps one after another, then call done. Marks the piece in the listing as it goes.
function playSteps(T, trace, steps, { code, box, ms = 1150, each, done }) {
  const turn = DT.turn; let k = 0;
  const go = () => {
    if (turn !== DT.turn || !T) return;
    if (k >= steps.length) return done?.();
    const s = steps[k++]; put(T, trace, s); each?.(s);
    if (box) box.innerHTML = listing(code, s.span);
    later(go, still.matches ? 350 : ms);
  };
  go();
}
const outPaper = (text) => (text && text.trim() ? `<p class="c-label">What it printed</p>${paper(text.replace(/\n+$/, ""))}` : "");

// ---------- 1. take a guess ----------
function dataAsk(L, box) {
  const A = L.ask, S = shownSteps(A.trace), end = A.showAt === "end", first = end ? S.at(-1) : A.showAt === "chart" ? S.find((s) => s.op === "chart") : S.find((s) => s.op === "read_csv") || S[0];
  box.innerHTML = `<div class="d-two"><div class="d-left"><p class="c-say">${say(A.say)}</p><h3>${say(A.q)}</h3><div class="c-opts">${A.options.map((o, k) => `<button class="c-opt" data-k="${k}">${esc(o)}</button>`).join("")}</div><div class="c-after" aria-live="polite"></div></div><div class="d-right">${stageHtml()}<div id="d-list">${end ? listing(A.code.split("\n").filter((l) => !/^print\(["']/.test(l)).join("\n")) : ""}</div></div></div>`;
  const T = (DT.stage = stageIn(box, A.trace.views, { ans: S.some((s) => s.ans) })), after = box.querySelector(".c-after");
  put(T, A.trace, first, { animate: !!A.showAt });
  box.querySelectorAll(".c-opt").forEach((el) => el.addEventListener("click", () => {
    const right = +el.dataset.k === A.answer;
    box.querySelectorAll(".c-opt").forEach((o) => { o.disabled = true; if (+o.dataset.k === A.answer) o.dataset.state = "right"; }); if (!right) el.dataset.state = "wrong";
    const tell = () => { after.innerHTML = `<p class="c-verdict" data-ok="${right}">${right ? "Yes, exactly." : "Not quite. Good: now you'll remember it."}</p><p class="c-say">${say(A.after)}</p>`; dataNext(after, "Watch how it's done", "watch", "ask").focus({ preventScroll: true }); };
    if (end) return tell();
    after.innerHTML = `<p class="c-say">Let's run it and see.</p>`;
    if (matchMedia("(max-width:900px)").matches) box.querySelector(".d-right").scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" });
    playSteps(T, A.trace, S.slice(S.indexOf(first) + 1), { code: A.code, box: $("d-list"), ms: Math.max(650, Math.min(1150, 6500 / S.length)), done: () => { tell(); if (matchMedia("(max-width:900px)").matches) after.scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" }); } });
  }));
}

// ---------- 2. watch it run, one piece at a time ----------
function dataWatch(L, box) {
  const W = L.watch, S = shownSteps(W.trace).filter((s) => !W.quick?.includes(s.span[0]) || s.end || W.qs[s.i]), slow = L.section === DATA[0].section, got = {}; let k = -1, hits = 0;
  box.innerHTML = `<p class="c-say">${say(W.say)}</p><div class="d-two wide"><div class="d-left"><div id="d-list"></div><div class="d-panel" aria-live="polite"></div></div><div class="d-right">${stageHtml()}</div></div>`;
  const T = (DT.stage = stageIn(box, W.trace.views, { ans: S.some((s) => s.ans) })), panel = box.querySelector(".d-panel"), total = Object.keys(W.qs).length;
  const draw = () => {
    const s = S[k], next = S[k + 1], q = next && W.qs[next.i], asking = q && !(next.i in got);
    $("d-list").innerHTML = listing(W.code, asking ? next.span : s ? s.span : null);
    const back = `<button class="btn c-back" id="d-back"${k <= 0 ? " disabled" : ""} aria-label="Back one step">◀</button>`;
    const note = s && W.qs[s.i] ? `<p class="c-verdict" data-ok="${got[s.i]}">${got[s.i] ? "Yes." : `Not quite. It's ${esc(W.qs[s.i].options[W.qs[s.i].answer])}.`}</p>` : "", told = s ? `${note}<p class="c-say">${say(s.say)}</p>` : "";
    if (!next) {
      panel.innerHTML = `${told}${W.end ? `<p class="c-say">${say(W.end)}</p>` : ""}${outPaper(W.trace.out)}<p class="c-say">${total ? `You predicted <b>${hits} of ${total}</b>.` : ""}</p><div class="bar">${back}<button class="btn" id="d-again">Run it again</button></div>`;
      $("d-again").addEventListener("click", () => openData("watch")); dataNext(panel.querySelector(".bar"), "Play with it", "play", "watch");
    } else if (asking) {
      panel.innerHTML = `${told}<h3>${say(q.q)}</h3><div class="c-opts d-opts">${q.options.map((o, n) => `<button class="c-opt" data-k="${n}">${esc(o)}</button>`).join("")}</div><div class="bar">${back}</div>`;
      panel.querySelectorAll(".c-opt").forEach((b) => b.addEventListener("click", () => { got[next.i] = +b.dataset.k === q.answer; if (got[next.i]) hits++; step(1); }));
    } else {
      panel.innerHTML = `${told}<div class="bar">${back}<button class="btn primary" id="d-go">${k < 0 ? "Start" : "Next piece"}</button></div>`;
      $("d-go").addEventListener("click", () => step(1));
    }
    $("d-back")?.addEventListener("click", () => step(-1));
  };
  const step = (by) => {
    halt(); k = Math.max(0, Math.min(S.length - 1, k + by)); put(T, W.trace, S[k]); draw();
    // After the first few lessons, small pieces of one line follow each other by themselves.
    const s = S[k], next = S[k + 1];
    if (by > 0 && !slow && next && !s.end && !(W.qs[next.i] && !(next.i in got)) && next.span[0] === s.span[0]) later(() => step(1), still.matches ? 900 : 1500);
    else if (by > 0) panel.querySelector(".btn.primary, .c-opt")?.focus({ preventScroll: true });
  };
  DT.keys = (e) => { if (e.key === "ArrowLeft" && k > 0) step(-1); else if (e.key === "ArrowRight" && $("d-go")) step(1); else return; e.preventDefault(); };
  k = 0; put(T, W.trace, S[0]); draw();
}

// ---------- 3. play: swap the parts ----------
function dataPlay(L, box) {
  DT.keys = null;
  if (!navigator.connection?.saveData && L.write.some((t) => /\bsklearn\b/.test(t.starter))) fetchLearn();
  if (L.play.tool) return ({ beam: playBeam, fit: playFit, near: playNear, tree: playTree, alarm: playAlarm, down: playDown, groups: playGroups, ...KIT_PLAY })[L.play.tool](L, box);
  const Q = L.play, names = Object.keys(Q.knobs), pick = Object.fromEntries(names.map((n) => [n, 0])), won = new Set(), runs = Q.runs, key = () => names.map((n) => pick[n]).join(".");
  const start = names.reduce((all, n) => all.flatMap((c) => Q.knobs[n].map((_, i) => ({ ...c, [n]: i }))), [{}]).find((c) => !Q.goals.some((g) => g.win.includes(names.map((n) => c[n]).join("."))) && !runs[names.map((n) => c[n]).join(".")].error); if (start) Object.assign(pick, start);
  const views = Object.values(runs).flatMap((r) => r.views);
  box.innerHTML = `<p class="c-say">${say(Q.say)}</p><div class="d-two wide"><div class="d-left"><pre class="c-pre d-knobs"></pre><div id="d-said" aria-live="polite"></div><p class="c-label">Can you do these?</p><ul class="d-goals"></ul><div class="c-after"></div></div><div class="d-right">${stageHtml()}</div></div>`;
  const T = (DT.stage = stageIn(box, views, { ans: Object.values(runs).some((r) => r.steps.some((s) => s.ans)) })); let was = null;
  // the code, with every part you can change drawn as a little drop-down
  const code = box.querySelector(".d-knobs");
  const row = (line) => `<span>${line.split(/(\{\{\w+\}\})/).map((bit) => { const m = /^\{\{(\w+)\}\}$/.exec(bit); return m ? `<select data-n="${m[1]}" aria-label="Choose this part of the code"${m[1]}>${Q.knobs[m[1]].map((v, i) => `<option value="${i}"${i === pick[m[1]] ? " selected" : ""}>${esc(v === "" ? "(nothing)" : v)}</option>`).join("")}</select>` : paint(bit); }).join("") || " "}</span>`, lines = Q.code.split("\n"), folds = Q.folds || [];
  // long stretches you never change are folded away under their own name
  code.innerHTML = lines.map((line, i) => { const f = folds.find(([a, b]) => i + 1 >= a && i + 1 <= b); return !f ? row(line) : i + 1 === f[0] ? `<details><summary>${esc(f[2])}</summary>${lines.slice(f[0] - 1, f[1]).map(row).join("")}</details>` : ""; }).join("");
  const fit = () => code.querySelectorAll("select").forEach((s) => (s.style.width = `${Math.max(5, s.selectedOptions[0].textContent.length + 3.6)}ch`));
  code.addEventListener("change", (e) => { const n = e.target.dataset.n; pick[n] = +e.target.value; code.querySelectorAll(`[data-n="${n}"]`).forEach((s) => (s.value = pick[n])); fit(); move(true); });
  const goals = () => { box.querySelector(".d-goals").innerHTML = Q.goals.map((g, i) => `<li${won.has(i) ? " data-ok" : ""}><b>${won.has(i) ? "✓" : ""}</b><span>${say(g.say)}</span></li>`).join(""); };
  const move = (animate) => {
    halt();
    const r = runs[key()], S = shownSteps(r), end = S.at(-1), said = $("d-said"), k0 = key(), base = r.steps.slice(0, r.from).filter((s) => s.view !== null && s.view !== undefined && s.op !== "line").at(-1);
    const finish = () => {
      said.innerHTML = `${r.error ? `<div class="c-error">${esc(r.error)}</div>` : ""}${r.tell ? `<p class="c-say">${say(r.tell)}</p>` : end && !r.error ? `<p class="c-say">${say(end.say)}</p>` : ""}${outPaper(r.out)}`;
      Q.goals.forEach((g, i) => { if (animate && g.win.includes(k0)) won.add(i); }); goals();
      if (won.size === Q.goals.length) dataNext(box.querySelector(".c-after"), "Now write it yourself", "write", "play");
    };
    if (!end) { T.show(null); return finish(); }
    const chartNow = r.views[end.view].k === "chart";
    if (!animate) put(T, r, end, { animate: false }); else if (chartNow && was === "chart") put(T, r, end, { dur: 1000 });
    else { const from = S.filter((s) => s.i >= r.from); if (base && from.length) put(T, r, base, { animate: false }); was = r.views[end.view].k; said.innerHTML = ""; return playSteps(T, r, from.length ? from : [end], { ms: 850, done: finish }); }
    was = r.views[end.view].k; finish();
  };
  goals(); fit(); move(false);
}

// A slider or a drag both end up here: turn a pointer into a place on the machine.
const svgPoint = (svg, e) => { const m = svg.getScreenCTM(); return [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d]; };
const goalList = (box, goals, won) => { box.querySelector(".d-goals").innerHTML = goals.map((g, i) => `<li${won.has(i) ? " data-ok" : ""}><b>${won.has(i) ? "✓" : ""}</b><span>${say(g.say)}</span></li>`).join(""); };
const meanOf = (a) => a.reduce((n, x) => n + x, 0) / a.length, medianOf = (a) => { const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };

// ---------- the balance beam, by hand ----------
function playBeam(L, box) {
  const Q = L.play, xs = [...Q.xs], won = new Set(), home = medianOf(Q.xs); let held = xs.length - 1, drag = false, raf = 0;
  box.innerHTML = `<p class="c-say">${say(Q.say)}</p><div class="d-two wide"><div class="d-left"><div class="d-nums"><p><b data-c="mean"></b><span>mean</span></p><p><b data-c="median"></b><span>median</span></p></div>
    <label class="d-slide"><span></span><input type="range" min="${Q.lo + 5}" max="${Q.hi - 5}" step="1"></label><div class="bar"><button class="btn" id="d-other">Hold the next weight</button><button class="btn" id="d-reset">Put them back</button></div><p class="c-label">Can you do these?</p><ul class="d-goals"></ul><div class="c-after"></div></div><div class="d-right">${stageHtml("Seven weights on a plank. The plank balances at their mean.")}</div></div>`;
  const view = () => ({ k: "beam", xs, mean: meanOf(xs), median: medianOf(xs), mark: "both", name: "pay", lo: Q.lo, hi: Q.hi }), T = (DT.stage = stageIn(box, [view()])), svg = box.querySelector(".d-fig svg"), slide = box.querySelector(".d-slide input");
  T.show(view(), { animate: false }); T.now.held = held;
  const tell = () => {
    const m = meanOf(xs), d = medianOf(xs);
    box.querySelector('[data-c="mean"]').textContent = niceNum(m); box.querySelector('[data-c="median"]').textContent = niceNum(d);
    box.querySelector(".d-slide span").textContent = `The weight you're holding: ${xs[held]}`; slide.value = xs[held];
    if (Math.abs(m - d) < 1) won.add(Q.goals.findIndex((g) => g.when === "close")); if (m > 45 && d === home) won.add(Q.goals.findIndex((g) => g.when === "pull"));
    goalList(box, Q.goals, won); if (won.size === Q.goals.length) dataNext(box.querySelector(".c-after"), "Now write it yourself", "write", "play");
  };
  // The plank tips towards the weight that moved, then the wedge slides under the new balance point.
  let v = 0; const settle = () => {
    cancelAnimationFrame(raf); let last = performance.now();
    const frame = (now) => {
      if (!DT.open || T !== DT.stage) return;
      const dt = Math.min(0.04, (now - last) / 1000), n = T.now, to = meanOf(xs); last = now;
      const off = to - n.mean; n.mean = still.matches ? to : n.mean + off * (1 - Math.exp(-dt * 7)); v += (-260 * n.tilt - 18 * v - off * 0.55) * dt; n.tilt = still.matches ? 0 : Math.max(-0.16, Math.min(0.16, n.tilt + v * dt));
      n.v = view(); n.median = medianOf(xs); n.held = held; T.redraw();
      if (Math.abs(off) > 0.02 || Math.abs(n.tilt) > 0.002 || Math.abs(v) > 0.01) raf = requestAnimationFrame(frame); else { n.mean = to; n.tilt = 0; T.redraw(); }
    }; raf = requestAnimationFrame(frame);
  };
  T.now.tilt = 0;
  const setTo = (x) => { xs[held] = Math.max(Q.lo + 5, Math.min(Q.hi - 5, Math.round(x))); tell(); settle(); };
  svg.addEventListener("pointerdown", (e) => { const g = e.target.closest("[data-w]"); if (!g) return; held = +g.dataset.w; drag = true; svg.setPointerCapture(e.pointerId); tell(); settle(); e.preventDefault(); });
  svg.addEventListener("pointermove", (e) => { if (!drag) return; const G = beamScene(view()), a = iso([0, 0, 53], T.P.beam), b = iso([100, 0, 53], T.P.beam), [sx] = svgPoint(svg, e); setTo(G.V(((sx - a[0]) / (b[0] - a[0])) * 100)); });
  for (const ev of ["pointerup", "pointercancel"]) svg.addEventListener(ev, () => (drag = false));
  slide.addEventListener("input", () => setTo(+slide.value));
  $("d-other").addEventListener("click", () => { const order = xs.map((x, i) => i).sort((a, b) => xs[a] - xs[b] || a - b); held = order[(order.indexOf(held) + 1) % order.length]; tell(); settle(); });
  $("d-reset").addEventListener("click", () => { Q.xs.forEach((x, i) => (xs[i] = x)); held = xs.length - 1; tell(); settle(); });
  tell(); won.clear(); goalList(box, Q.goals, won);
}

// ---------- the line and its springs, by hand ----------
const lineFit = (p) => { const mx = meanOf(p.map((q) => q[0])), my = meanOf(p.map((q) => q[1])), b = p.reduce((n, [x, y]) => n + (x - mx) * (y - my), 0) / p.reduce((n, [x]) => n + (x - mx) ** 2, 0); return [b, my - b * mx]; };
const ticksFor = (a, b, n = 6) => { const s = niceStep((b - a) / n), out = []; for (let t = Math.ceil(a / s - 1e-9) * s; t <= b + 1e-9; t += s) out.push([+t.toPrecision(10), niceNum(+t.toPrecision(10))]); return out; };
function playFit(L, box) {
  const Q = L.play, p = Q.points, X = [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0]))], Y = [Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))], pad = (r, k) => [r[0] - (r[1] - r[0]) * k, r[1] + (r[1] - r[0]) * k], xl = pad(X, 0.06), yl = pad(Y, 0.16), won = new Set();
  const [bs, bb] = lineFit(p), at = X.map((x) => bb + bs * x), my = meanOf(p.map((q) => q[1])), ends = [my, my], missOf = (e) => Math.sqrt(meanOf(p.map(([x, y]) => (y - lerp(e[0], e[1], (x - X[0]) / (X[1] - X[0]))) ** 2))), best = missOf(at); let hold = -1, raf = 0, touched = false;
  box.innerHTML = `<p class="c-say">${say(Q.say)}</p><div class="d-two wide"><div class="d-left"><div class="d-nums"><p><b data-c="now"></b><span>your usual miss</span></p><p><b>${niceNum(+best.toFixed(1))}</b><span>best possible</span></p></div><code class="d-rule"></code>
    <label class="d-slide"><span>Left end</span><input type="range" data-e="0" min="${Math.ceil(yl[0])}" max="${Math.floor(yl[1])}"></label><label class="d-slide"><span>Right end</span><input type="range" data-e="1" min="${Math.ceil(yl[0])}" max="${Math.floor(yl[1])}"></label>
    <div class="bar"><button class="btn" id="d-pull">Let the springs pull</button><button class="btn" id="d-flat">Start flat again</button></div><p class="c-label">Can you do these?</p><ul class="d-goals"></ul><div class="c-after"></div></div><div class="d-right">${stageHtml("30 days as pins, a line you can drag, and a spring from each pin to the line.")}</div></div>`;
  const yAt = (x) => lerp(ends[0], ends[1], (x - X[0]) / (X[1] - X[0]));
  const view = () => ({ k: "chart", marks: [{ t: "dots", p, c: "#3d7fd0" }, { t: "springs", p: p.map(([x, y]) => [[x, yAt(x)], [x, y]]) }, { t: "line", p: [[X[0], ends[0]], [X[1], ends[1]]], c: "#f0593e" }], xlim: xl, ylim: yl, xt: ticksFor(...xl), yt: ticksFor(...yl), title: "", xlabel: Q.xlabel, ylabel: Q.ylabel, legend: [], notes: [] });
  const T = (DT.stage = stageIn(box, [view()])), svg = box.querySelector(".d-fig svg");
  T.over = () => { const s = chartXZ({ xlim: xl, ylim: yl }); return X.map((x, i) => { const [cx, cy] = iso([s.X(x), 8, s.Z(ends[i])], T.P.chart); return `<circle class="d-grip" data-e="${i}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="11"/>`; }).join(""); };
  const draw = () => {
    T.show(view(), { animate: false });
    const m = missOf(ends), slope = (ends[1] - ends[0]) / (X[1] - X[0]), b0 = ends[0] - slope * X[0];
    box.querySelector('[data-c="now"]').textContent = niceNum(+m.toFixed(1)); box.querySelector(".d-rule").innerHTML = paint(`guess = ${niceNum(+b0.toFixed(1))} ${slope < 0 ? "-" : "+"} ${niceNum(+Math.abs(slope).toFixed(2))} * ${Q.x}`);
    box.querySelectorAll("[data-e]").forEach((i) => { if (i.tagName === "INPUT") i.value = ends[+i.dataset.e]; });
    if (touched && m <= best * 1.1) won.add(Q.goals.findIndex((g) => g.when === "near"));
    goalList(box, Q.goals, won); if (won.size === Q.goals.length) dataNext(box.querySelector(".c-after"), "Now write it yourself", "write", "play");
  };
  const setEnd = (i, y) => { cancelAnimationFrame(raf); touched = true; ends[i] = Math.max(yl[0], Math.min(yl[1], y)); draw(); };
  svg.addEventListener("pointerdown", (e) => { const s = chartXZ({ xlim: xl, ylim: yl }), [sx, sy] = svgPoint(svg, e), d = X.map((x, i) => { const q = iso([s.X(x), 8, s.Z(ends[i])], T.P.chart); return Math.hypot(q[0] - sx, q[1] - sy); }), i = d[0] < d[1] ? 0 : 1; if (d[i] > 60) return; hold = i; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
  svg.addEventListener("pointermove", (e) => { if (hold < 0) return; const s = chartXZ({ xlim: xl, ylim: yl }), x = s.X(X[hold]), a = iso([x, 8, s.Z(yl[0])], T.P.chart), b = iso([x, 8, s.Z(yl[1])], T.P.chart); setEnd(hold, lerp(yl[0], yl[1], (svgPoint(svg, e)[1] - a[1]) / (b[1] - a[1]))); });
  for (const ev of ["pointerup", "pointercancel"]) svg.addEventListener(ev, () => (hold = -1));
  box.querySelectorAll('input[data-e]').forEach((i) => i.addEventListener("input", () => setEnd(+i.dataset.e, +i.value)));
  $("d-flat").addEventListener("click", () => { cancelAnimationFrame(raf); ends[0] = ends[1] = my; touched = false; draw(); });
  // Each spring pulls the line; it swings past, comes back and stops where they balance.
  $("d-pull").addEventListener("click", () => {
    cancelAnimationFrame(raf); touched = false; const v = [0, 0], done = () => { ends[0] = at[0]; ends[1] = at[1]; won.add(Q.goals.findIndex((g) => g.when === "settle")); draw(); }; if (still.matches) return done(); let last = performance.now();
    const frame = (now) => { if (T !== DT.stage || !DT.open) return; const dt = Math.min(0.03, (now - last) / 1000); last = now; for (const i of [0, 1]) { v[i] += (60 * (at[i] - ends[i]) - 7 * v[i]) * dt; ends[i] += v[i] * dt; } if (Math.max(...[0, 1].map((i) => Math.abs(at[i] - ends[i]) + Math.abs(v[i]) * 0.05)) < 0.12) return done(); draw(); raf = requestAnimationFrame(frame); }; raf = requestAnimationFrame(frame);
  });
  draw();
}

// ---------- 4. write it: a real editor and real pandas ----------
function dataWrite(L, box, k) {
  DT.keys = null;
  const solved = (t) => DT.memory.solved.includes(t.id); if (k === null) k = Math.max(0, L.write.findIndex((t) => !solved(t)));
  const t = L.write[k], all = L.write.every(solved), next = dataOnward(L.id);
  box.innerHTML = `<div class="d-tasks" role="group" aria-label="Tasks">${L.write.map((x, i) => `<button data-k="${i}"${i === k ? ' aria-current="true"' : ""}><b>${solved(x) ? "✓" : i + 1}</b>${esc(x.title)}</button>`).join("")}</div>
    <div class="d-two"><div class="d-left"><p><span class="chip" data-level="${t.level}">${t.level}</span></p><h3>${esc(t.title)}</h3><p class="c-say">${say(t.prompt)}</p>${editorHtml()}<div class="p-help"><details><summary>Give me a hint</summary><p class="c-say">${say(t.hint)}</p></details><details><summary>Show me one way to write it</summary><p class="c-say">Read it, close it, then write it yourself.</p>${codeBlock(t.solution)}</details></div><div id="d-tutor"></div></div>
    <div class="d-right">${stageHtml()}<div id="d-list"></div><div id="d-under"></div></div></div>
    <div class="c-habit d-habit"${all ? "" : ' data-locked=""'}><p class="c-label">${all ? "Habit earned" : "Solve both tasks to earn this habit"}</p><h3>${esc(L.habit.name)}</h3><p>${say(L.habit.say)}</p>${all ? `<a class="btn primary" href="#${next.id}">${esc(next.label)}</a>` : ""}</div>`;
  box.querySelectorAll(".d-tasks button").forEach((b) => b.addEventListener("click", () => openData("write", +b.dataset.k)));
  const T = (DT.stage = stageIn(box, t.show ? [t.show] : [], { ans: false })); if (t.show) T.show(t.show, { animate: false }); else T.show(null);
  dataEditor({ id: t.id, code: DT.memory.code[t.id] ?? t.starter, first: t.starter, file: t.id.replaceAll("-", "_") + ".py", keep: (c) => { if (c === t.starter) delete DT.memory.code[t.id]; else DT.memory.code[t.id] = c; saveData(); }, want: () => t.want, box,
    context: () => ({ lesson: { title: L.title, note: L.goal }, task: { title: t.title, level: t.level, prompt: t.prompt, fn: "a short pandas program", data: (t.starter.match(/"[\w]+\.csv"/g) || []).join(", ") } }),
    won: () => {
      if (!solved(t)) { DT.memory.solved.push(t.id); saveData(); }
      const left = L.write.findIndex((x) => !solved(x));
      if (left < 0) { finishData(L.id, "write"); const on = dataOnward(L.id); later(() => openParty({ head: "Habit earned", title: L.habit.name, count: dataEarned(L.id) ? `${DATA.filter((d) => dataEarned(d.id)).length} of ${DATA.length} data lessons finished` : "Both tasks checked by real pandas.", next: on.id, label: on.label, stay: "Stay here" }), 1500); }
      else later(() => openParty({ head: "Solved!", title: t.title, count: "Checked by real pandas.", next: `${L.id}-w${left + 1}`, label: `Next: ${L.write[left].title}`, stay: "Look at the machine" }), 1500);
      $("d-body").querySelectorAll(".d-tasks button").forEach((b, i) => { if (solved(L.write[i])) b.firstElementChild.textContent = "✓"; });
    } });
}
const editorHtml = () => `<div class="d-editor"><textarea id="d-text" spellcheck="false" aria-label="Your code"></textarea></div><div class="bar p-bar"><button class="btn primary" id="d-run" title="Ctrl/Cmd + Enter">Run it</button><button class="btn" id="d-undo" hidden>Start over</button><span id="d-status" role="status"></span></div><div id="d-result" aria-live="polite"></div>`;
// One editor for lesson tasks and project cells. `before` is code that has already run (a project's earlier cells).
function dataEditor(o) {
  const ta = $("d-text"); ta.value = o.code; DT.cm = null; DT.last = null; DT.context = o.context;
  const get = () => (DT.cm ? DT.cm.getValue() : ta.value), keep = () => { const c = get(); o.keep(c); $("d-undo").hidden = c === o.first; if (DT.oops) { DT.cm?.removeLineClass(DT.oops, "background", "cm-oops"); DT.oops = null; } };
  DT.code = get;
  if (window.CodeMirror) {
    const cm = (DT.cm = CodeMirror.fromTextArea(ta, { mode: "python", lineNumbers: true, indentUnit: 4, tabSize: 4, indentWithTabs: false, viewportMargin: Infinity, matchBrackets: true, autoCloseBrackets: true, styleActiveLine: true, lineWrapping: true, extraKeys: { "Ctrl-Enter": () => $("d-run").click(), "Cmd-Enter": () => $("d-run").click(), Tab: (c) => (c.somethingSelected() ? c.indentSelection("add") : c.replaceSelection("    ")), "Shift-Tab": (c) => c.indentSelection("subtract") } }));
    // the full lists come after the page; a drop-down that is already open fills up when they arrive
    cm.prior = o.before || ""; const early = !DATA_ALL.sk; need("words").then(() => { if (early && cm.state.completionActive) cm.state.openHints(cm); }).catch(() => {}); cm.on("change", keep); comfortEditor(cm, () => o.file); setTimeout(() => { if (DT.cm === cm) { cm.refresh(); } }, 30);
  } else ta.addEventListener("input", keep);
  $("d-undo").hidden = o.code === o.first; $("d-undo").addEventListener("click", () => { if (DT.cm) DT.cm.setValue(o.first); else { ta.value = o.first; } keep(); $("d-result").innerHTML = ""; });
  if ($("d-tutor")) $("d-tutor").appendChild($("tutor"));
  $("d-run").addEventListener("click", () => runData(o, get()));
  loadPandas(/matplotlib|plt\./.test((o.before || "") + o.first) || !!o.chart, undefined, /\bsklearn\b/.test((o.before || "") + o.first)).catch(() => {});
}
async function runData(o, code) {
  halt(); const turn = DT.turn, btn = $("d-run"), status = $("d-status"), out = $("d-result"), before = o.before || "", skip = before ? before.split("\n").length - 1 : 0, whole = before + code;
  btn.disabled = true; out.innerHTML = ""; deskRun(DT.cm);
  const real = (m) => String(m).replace(/line (\d+)/g, (_, n) => (+n > skip ? `line ${n - skip}` : `an earlier cell (line ${n})`));
  try {
    await loadPandas(/matplotlib|plt\./.test(whole), (m) => { if (turn === DT.turn) status.textContent = m; }, /\bsklearn\b/.test(whole));
    if (turn !== DT.turn || !DT.open) return;
    status.textContent = "Running…"; await new Promise((r) => setTimeout(r, 20));
    const r = await callPython("data_run", whole, JSON.stringify(o.want())); if (turn !== DT.turn || !DT.open) return;
    status.textContent = "";
    const early = skip ? shownSteps(r).filter((s) => s.span[2] <= skip).at(-1) : null, S = shownSteps(r, skip), root = o.box, good = r.check.ok; r.steps.forEach((s) => { s.span = [s.span[0] - skip, s.span[1], s.span[2] - skip, s.span[3]]; }); S.forEach((s) => { s.span = [s.span[0] - skip, s.span[1], s.span[2] - skip, s.span[3]]; });
    DT.last = { code, error: r.error ? real(r.error) : "", out: r.out, check: good ? "passed" : real(r.check.msg), step: S.at(-1)?.say };
    const T = (DT.stage = stageIn(root, r.views, { ans: S.some((s) => s.ans) })), firstNew = S.findIndex((s) => s.op !== "read_csv"), base = firstNew > 0 ? S[firstNew - 1] : early || null, fresh = S.slice(Math.max(0, firstNew));
    const verdict = () => {
      if (turn !== DT.turn) return; deskMood(DT.cm, good);
      const line = r.error && /line (\d+)/.exec(r.error), n = line ? +line[1] - skip : 0; if (n > 0 && DT.cm && n <= DT.cm.lineCount()) DT.oops = DT.cm.addLineClass(n - 1, "background", "cm-oops");
      const plots = /plt\./.test(code) && !r.error;
      out.innerHTML = `<div class="d-verdict" data-ok="${good}"><b>${good ? "That's right." : r.error ? "Python stopped." : "Not yet."}</b><p>${say(good ? (o.found || S.at(-1)?.say || "") : real(r.check.msg))}</p></div>${outPaper(r.out)}`;
      $("d-under").innerHTML = `<div class="bar">${S.length > 1 ? `<button class="btn" id="d-replay">Watch it again</button>` : ""}${plots ? `<button class="btn" id="d-flatpic">See Python's own picture</button>` : ""}</div><div id="d-pic"></div>`;
      $("d-replay")?.addEventListener("click", () => { halt(); if (base) put(T, r, base, { animate: false }); playSteps(T, r, base ? fresh : S, { code, box: $("d-list"), done: () => ($("d-list").innerHTML = "") }); });
      $("d-flatpic")?.addEventListener("click", async (e) => { e.target.disabled = true; const py = await loadPython(), f = py.globals.get("data_picture"), b = f(); f.destroy?.(); if ($("d-pic")) $("d-pic").innerHTML = b ? `<img alt="The same chart as matplotlib draws it" src="data:image/png;base64,${b}"><p class="c-say">This is the flat picture matplotlib makes. It's the one you'd put in a report.</p>` : ""; });
      if (good) o.won?.(r); 
    };
    if (base) put(T, r, base, { animate: false }); else if (!S.length) T.show(null);
    if (matchMedia("(max-width:900px)").matches && S.length) root.querySelector(".d-right").scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" });
    const show = base ? (firstNew < 0 && !early ? S : fresh) : S;
    playSteps(T, r, show, { code, box: $("d-list"), ms: Math.max(420, Math.min(1000, 5200 / Math.max(1, show.length))), done: () => { if ($("d-list")) $("d-list").innerHTML = ""; verdict(); if (matchMedia("(max-width:900px)").matches) out.scrollIntoView({ block: "center", behavior: still.matches ? "auto" : "smooth" }); } });
  } catch (err) { console.error(err); if (turn === DT.turn && status.isConnected) status.textContent = "Python couldn't load. Check your connection and press Run again."; }
  finally { btn.disabled = false; }
}
// pandas is a second download, so it only happens on these pages. matplotlib comes when a chart needs it.
const pandasWait = {}, quiet = { messageCallback: () => {}, errorCallback: () => {} };
// scikit-learn is the biggest download, so its files start coming while the learner is still playing with the machine.
const LEARN_FILES = ["openblas-0.3.26.zip", ...["scikit_learn-1.4.2-cp312-cp312-pyodide_2024_0_wasm32", "scipy-1.12.0-cp312-cp312-pyodide_2024_0_wasm32", "joblib-1.4.0-py3-none-any", "threadpoolctl-3.4.0-py3-none-any"].map((f) => f + ".whl")];
const fetchLearn = () => (pandasWait.files ||= Promise.all(LEARN_FILES.map((f) => fetch(PYODIDE + f).then((r) => r.arrayBuffer()))).catch(() => { pandasWait.files = null; }));
async function loadPandas(plot, tell = () => {}, learn = false) {
  // Loading often starts by itself before Run is pressed. So each stage says its name to everyone who waits for it.
  const stage = async (name, words, f) => { if (!pandasWait[name + "Up"]) tell(words); await (pandasWait[name] ||= f().then(() => { pandasWait[name + "Up"] = true; }).catch((e) => { pandasWait[name] = null; throw e; })); };
  if (!pyLoaded()) tell("Loading Python (about 10 MB, first time only)…");
  if (learn) fetchLearn(); const py = await loadPython(); await need("data");
  await stage("base", "Loading pandas (about 7 MB, first time only)…", async () => {
    await py.loadPackage(["numpy", "pandas"], quiet);
    py.FS.writeFile("datatrace.py", DATATRACE[0]); for (const f in DFILES) py.FS.writeFile(f, DFILES[f]);
    py.runPython("import sys, os\nif os.getcwd() not in sys.path: sys.path.insert(0, os.getcwd())\nimport pandas, datatrace\nfrom datatrace import run_data as data_run, picture as data_picture");
  });
  if (plot) await stage("plot", "Loading matplotlib, which draws charts (about 8 MB, first time only)…", async () => { await py.loadPackage(["matplotlib"], quiet); py.runPython("datatrace.ready()\nimport matplotlib.pyplot"); });
  if (learn) await stage("learn", "Loading scikit-learn (about 20 MB, first time only). On a slow line this takes a minute…", async () => { await fetchLearn(); await py.loadPackage(["scikit-learn"], quiet); py.runPython("import sklearn.tree, sklearn.neighbors"); });
  tell("");
}

// ---------- the bridge: what they built by hand, and the line that does it now ----------
function startPage() {
  DT.keys = null; $("data").dataset.step = "start"; let at = 0;
  $("data").innerHTML = `<header id="d-head"><h2>From algorithms to data</h2><p class="c-goal">You built these machines by hand: dictionaries, sorts, lookups. Data analytics runs on the same ones. Pick one of your old programs and see the single line that does its job on a whole table.</p></header>
    <div class="d-tasks" role="group" aria-label="Things you already built">${TWINS.map((t, i) => `<button data-k="${i}">${esc(t.name)}</button>`).join("")}</div>
    <div class="d-two"><div class="d-left"><p class="c-label" style="margin-top:0">What you wrote</p><div id="t-by"></div><p class="c-label">The same job with pandas</p><div id="t-line"></div><p class="c-say" id="t-say"></p><div class="bar"><a class="btn primary" href="#${DATA[0].id}">Start the first data lesson</a><button class="btn" id="t-again">Run it again</button></div></div><div class="d-right">${stageHtml("Asha's sales as a table on a rack")}</div></div>
    <section class="d-map"><h3>Where this goes</h3><ol>${[...new Set(DATA.map((d) => d.section))].map((s) => `<li><b>${esc(s.replace(/^Data: /, "").replace(/^./, (c) => c.toUpperCase()))}</b><span>${DATA.filter((d) => d.section === s).map((d) => esc(d.title.replace(/([^.?!])$/, "$1."))).join(" ")}</span></li>`).join("")}</ol></section>`;
  const run = (i) => {
    halt(); at = i; const t = TWINS[i], S = shownSteps(t.trace), body = S.filter((s) => s.op !== "read_csv");
    document.querySelectorAll("#data .d-tasks button").forEach((b, k) => b.toggleAttribute("aria-current", k === i));
    $("t-by").innerHTML = codeBlock(t.by); $("t-line").innerHTML = codeBlock(t.line); $("t-say").innerHTML = say(t.say);
    const T = (DT.stage = stageIn($("data"), t.trace.views)); put(T, t.trace, S[0], { animate: false }); later(() => playSteps(T, t.trace, body, { ms: 1500 }), 700);
  };
  document.querySelectorAll("#data .d-tasks button").forEach((b) => b.addEventListener("click", () => run(+b.dataset.k))); $("t-again").addEventListener("click", () => run(at)); run(0);
}
document.addEventListener("keydown", (e) => { if (DT.open && DT.keys && !(e.target.closest && e.target.closest("input, textarea, select, a, .CodeMirror"))) DT.keys(e); });
