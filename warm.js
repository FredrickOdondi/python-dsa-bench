// The daily warm-up screen: five quick questions, a tea urn that pours a glass for each, and the streak. Inlined before app.js.
const warm = { open: false, memory: newMemory(), ask: [], k: 0, practice: false, player: null, tea: null, anim: 0 };
try { warm.memory = { ...newMemory(), ...JSON.parse(localStorage.getItem("dsa-bench:warm") || "{}") }; } catch {}
const saveWarm = () => { try { localStorage.setItem("dsa-bench:warm", JSON.stringify(warm.memory)); } catch {} snapshot(); };
const today = () => dayOf(new Date());
const cardOf = (id) => WARM.find((c) => c.id === id);
const FLAME = `<svg viewBox="0 0 13 17" aria-hidden="true"><path fill="#f2542d" d="M6.6 0C7 4 12.5 6 12.5 11a6 6 0 0 1-12 0C.5 8 2.600 6.600 3 4.500c1 .8 1.600 1.700 1.700 2.700C6 5.500 6.900 3 6.600 0Z"/><path fill="#ffd84a" d="M6.700 8c.2 2 2.600 2.700 2.600 5a2.800 2.800 0 0 1-5.600 0c0-1.500 1-2.100 1.300-3.200.6.400.8.900.8 1.400C6.500 10.300 6.900 9.200 6.700 8Z"/></svg>`;
// A lesson's questions open once its program has been played through; or everything, for people who know some Python already.
const warmLessons = () => (warm.memory.all ? COURSE : COURSE.filter((c) => beatsDone(c.id).includes("run"))).map((c) => c.id);
const heatNow = () => { const open = warmLessons(); return Math.min(1, warmth(warm.memory, today(), WARM.filter((c) => open.includes(c.lesson)).length)); };
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function warmNavLink() {
  const n = liveStreak(warm.memory, today());
  return `<a href="#warmup" data-id="warmup" class="w-nav">Daily warm-up<span>${roundDone(warm.memory, today()) ? "✓" : n ? plural(n, "day") : ""}</span></a>`;
}
function renderWarmLinks() {
  const done = roundDone(warm.memory, today()), n = liveStreak(warm.memory, today()), el = $("warm-link");
  el.innerHTML = `${FLAME}Warm-up${n ? ` <b>${plural(n, "day")}</b>` : ""}${done ? " ✓" : ""}`;
  el.toggleAttribute("data-ready", !done && warmLessons().length > 0);
  el.setAttribute("aria-label", `Daily warm-up. ${done ? "Done for today." : "Five questions waiting."}${n ? ` Streak: ${plural(n, "day")}.` : ""}`);
}

let warmTraces = null, warmTracesReady = null;
const loadWarmTraces = () => (warmTracesReady ||= getJson("warm-traces.json").catch(() => null).then((t) => { warmTraces = t; if (!t) warmTracesReady = null; return t; }));

function hideWarmup() { stopPlayer(); cancelAnimationFrame(warm.anim); warm.open = false; document.body.classList.remove("warm"); $("warm").hidden = true; $("w-body").innerHTML = ""; }
function showWarmup() {
  document.body.classList.add("course", "warm");
  $("warm").hidden = false;
  warm.open = true;
  warm.practice = false;
  loadWarmTraces();
  const day = today(), M = warm.memory, open = warmLessons();
  const stale = !M.today || M.today.day !== day || M.today.picks.some((p) => !cardOf(p.id));
  if (open.length && (stale || (M.today.lessons !== open.length && M.today.picks.every((p) => p.ok === undefined)))) { M.today = { day, lessons: open.length, picks: pickRound(M, WARM, open, day) }; saveWarm(); }
  window.scrollTo(0, 0);
  if (!open.length && stale) return warmLocked();
  warm.ask = M.today.picks;
  drawSide();
  warm.ask.every((p) => p.ok !== undefined) ? warmEnd() : askWarm(warm.ask.findIndex((p) => p.ok === undefined));
}
const warmHead = (title, text) => { $("w-head").innerHTML = `<h2>${title}</h2><p>${text}</p>`; };
const warmView = (v) => { $("warm").dataset.view = v; };

function warmLocked() {
  warmView("end");
  warmHead("Daily warm-up", "Five quick questions a day, from lessons you've already done.");
  $("w-body").innerHTML = `<h3>Finish “Be the computer” in one lesson first</h3><p class="c-say">After that, five questions wait here every day. The ones you miss come back the next day, a little different. The ones you get right come back later and later.</p>
    <div class="bar"><a class="btn primary" href="#${COURSE[0].id}">Start lesson 1</a><button class="btn" id="w-all">I know some Python already</button></div>`;
  $("w-all").addEventListener("click", () => setAll(true));
  warm.ask = [];
  drawSide();
}
function setAll(on) { warm.memory.all = on; saveWarm(); renderNav(); markNav(); showWarmup(); }
function fromLine() {
  const n = COURSE.filter((c) => beatsDone(c.id).includes("run")).length;
  return warm.memory.all ? (n ? `<p class="w-from">Asking about all ${COURSE.length} Python lessons. <button class="link-btn" id="w-some">Only ask about the ${n === 1 ? "one" : n} I've done</button></p>` : `<p class="w-from">Asking about all ${COURSE.length} Python lessons.</p>`)
    : n < COURSE.length ? `<p class="w-from">Asking about the ${n === 1 ? "one lesson" : n + " lessons"} you've done. <button class="link-btn" id="w-some">Ask about all ${COURSE.length}</button></p>` : "";
}
const wireFrom = () => { const b = $("w-some"); if (b) b.addEventListener("click", () => setAll(!warm.memory.all)); };

// ---------- a question ----------
const plainWords = /^(An error|It never stops|Nothing|.*, then an error)$/;
const optionHtml = (o) => esc(o).replace(/\n/g, "<br>");
function shuffled(items, key) {
  let seed = [...key].reduce((n, c) => (n * 31 + c.charCodeAt(0)) & 0x7fffffff, 7);
  const out = [...items];
  for (let k = out.length - 1; k > 0; k--) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; const j = (seed >> 8) % (k + 1); [out[k], out[j]] = [out[j], out[k]]; }
  return out;
}
const gapLine = (line, fill, ok) => { const [a, b] = line.split("____"); return b === undefined ? paint(line) : `${paint(a)}<span class="w-gap"${ok ? ' data-ok=""' : ""}>${fill ? paint(fill) : "?"}</span>${paint(b)}`; };
function askWarm(k) {
  stopPlayer();
  warm.k = k;
  warmView("ask");
  const pick = warm.ask[k], c = cardOf(pick.id), v = c.variants[pick.v], box = $("w-body");
  warmHead("Daily warm-up", warm.practice ? `Another go, a little different. ${k + 1} of ${warm.ask.length}.` : `Question ${k + 1} of ${warm.ask.length}`);
  const q = c.kind === "print" ? "What does Python print?" : c.kind === "bug" ? "One line is wrong. Which one?" : "Which piece belongs in the gap?";
  const want = c.kind === "print" ? "" : `<div class="w-want"><div><p class="c-label">It should print</p>${paper(v.want)}</div>${c.kind === "bug" ? `<div><p class="c-label">${/error|never/.test(v.got) ? "What really happens" : "It really prints"}</p>${/error|never/.test(v.got) ? `<div class="c-error">${esc(v.got)}</div>` : paper(v.got)}</div>` : ""}</div>`;
  const code = v.code.split("\n");
  box.innerHTML = `<h3 id="w-q" tabindex="-1">${q}</h3>${want}<ol class="c-code${c.kind === "bug" ? " asking" : ""}" id="w-code">${code.map((l, i) => `<li><button data-l="${i + 1}"${c.kind === "bug" && l.trim() ? "" : " disabled"}><em>${i + 1}</em><code>${gapLine(l) || " "}</code></button></li>`).join("")}</ol>
    ${c.kind === "bug" ? `<p class="c-say c-hint">Tap the line.</p>` : `<div class="c-opts${[v.right, ...v.wrong].every((o) => o.length < 17) ? " w-pair" : ""}">${shuffled([v.right, ...v.wrong], pick.id + pick.v).map((o) => `<button class="c-opt${c.kind === "print" && plainWords.test(o) ? "" : " mono"}">${c.kind === "gap" ? paint(o) : optionHtml(o)}</button>`).join("")}</div>`}
    <div id="w-after" aria-live="polite"></div>${k === 0 && !warm.practice ? fromLine() : ""}`;
  wireFrom();
  if (c.kind === "bug") box.querySelectorAll("#w-code button:not(:disabled)").forEach((b) => b.addEventListener("click", () => answerWarm(+b.dataset.l === v.line, b)));
  else { const opts = shuffled([v.right, ...v.wrong], pick.id + pick.v); box.querySelectorAll(".c-opt").forEach((b, i) => { b.dataset.k = i; b.addEventListener("click", () => answerWarm(opts[i] === v.right, b, opts[i])); }); }
  moveTray(k);
}
function answerWarm(ok, el, chosen) {
  const pick = warm.ask[warm.k], c = cardOf(pick.id), v = c.variants[pick.v], box = $("w-body");
  if (box.dataset.answered === String(warm.k) + pick.id && $("w-next")) return;
  box.dataset.answered = String(warm.k) + pick.id;
  if (warm.practice) pick.ok = ok;
  else { recordAnswer(warm.memory, warm.k, ok, today()); saveWarm(); renderNav(); markNav(); drawStreak(); }
  if (c.kind === "bug") {
    $("w-code").classList.remove("asking");
    box.querySelectorAll("#w-code button").forEach((b) => { b.disabled = true; if (+b.dataset.l === v.line) b.dataset.state = "right"; });
    box.querySelector(".c-hint")?.remove();
  } else {
    const opts = shuffled([v.right, ...v.wrong], pick.id + pick.v);
    box.querySelectorAll(".c-opt").forEach((b, i) => { b.disabled = true; if (opts[i] === v.right) b.dataset.state = "right"; });
    if (c.kind === "gap") v.code.split("\n").forEach((l, i) => { if (l.includes("____")) box.querySelector(`#w-code [data-l="${i + 1}"] code`).innerHTML = gapLine(l, v.right, true); });
  }
  if (!ok) el.dataset.state = "wrong";
  const last = warm.k === warm.ask.length - 1, trace = () => warmTraces && warmTraces[`${pick.id}/${pick.v}`];
  const lesson = courseOf(c.lesson);
  let show = "";
  if (c.kind === "print" && v.err) show = `<div class="c-error">${esc(v.err)}</div>`;
  if (c.kind === "bug") show = `<p class="c-label">${v.moved ? "Fixed" : `Line ${v.line}, fixed`}</p>${codeBlock(v.moved || v.fix.trim())}`;
  if (c.kind === "gap" && !ok) { const did = v.does[v.wrong.indexOf(chosen)]; show = `<p class="c-label">With <code>${esc(chosen)}</code> Python says</p>${/Error|never stops|^Nothing at all/.test(did) ? `<div class="c-error">${esc(did)}</div>` : paper(did)}`; }
  $("w-after").innerHTML = `<p class="c-verdict" data-ok="${ok}">${ok ? ["Yes.", "Right.", "Exactly.", "That's it.", "Spot on."][warm.k % 5] : warm.practice ? "Not this time." : "Not this time. It'll be back tomorrow, a little different."}</p>${show}<p class="c-say">${say(c.why)}</p>
    <div class="bar"><button class="btn${ok ? " primary" : ""}" id="w-next">${last ? "Finish" : "Next question"}</button><button class="btn${ok ? "" : " primary"}" id="w-watch" hidden>Watch it run</button><a class="btn" href="#${lesson.id}">Lesson: ${esc(lesson.title)}</a></div><div id="w-player"></div>`;
  $("w-next").addEventListener("click", () => (last ? warmEnd() : (askWarm(warm.k + 1), $("w-q").focus({ preventScroll: true }), $("w-head").scrollIntoView({ block: "nearest" }))));
  const ready = () => { const t = trace(), b = $("w-watch"); if (!b || warm.ask[warm.k] !== pick) return; if (!t || t.steps.length < 2) { $("w-next").classList.add("primary"); return; } b.hidden = false; b.addEventListener("click", () => openWarmPlayer(t)); };
  warmTraces ? ready() : loadWarmTraces().then(ready);
  $("w-next").focus({ preventScroll: true });
  $("w-after").scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" });
  pour(warm.k, ok);
}

// ---------- watch it run: the program on the workbench, one step at a time ----------
// own holds the player; mark lights the line in whatever shows the code. The projects use it too.
function markWarm(line) { $("w-code").querySelectorAll("button").forEach((b) => b.classList.toggle("now", +b.dataset.l === line)); }
function openWarmPlayer(trace) {
  $("w-watch").remove();
  $("w-next").classList.add("primary");
  $("w-code").querySelectorAll("[data-state]").forEach((b) => b.removeAttribute("data-state"));
  openPlayer(trace, warm, $("w-player"), markWarm, "Finished.");
}
function openPlayer(trace, own, box, mark, ending) {
  stopPlayer(own);
  const q = (id) => box.querySelector("#" + id);
  const m = benchMachine(trace), R = (own.player = { m, steps: trace.steps, error: trace.error, i: 0, shown: null, anim: 0, timer: 0 });
  box.innerHTML = `<div class="w-play"><figure class="iso-figure"><div class="iso-plate"><svg class="iso-svg" viewBox="0 0 ${m.width} ${m.height}" role="img" aria-label="${esc(m.caption)}"><g class="col enamel">${m.back}</g><g class="col enamel" id="w-live"></g></svg></div></figure>
    <p class="c-say" id="w-say"></p><div class="bar"><button class="btn" id="w-back" aria-label="Back one step">◀</button><button class="btn" id="w-play">Pause</button><button class="btn" id="w-fwd" aria-label="Forward one step">▶</button><span class="c-count" id="w-step"></span></div></div>`;
  const run = (on) => { clearInterval(R.timer); R.timer = on ? setInterval(() => (R.i < R.steps.length - 1 ? go(R.i + 1) : run(false)), 1700) : 0; if (q("w-play")) q("w-play").textContent = on ? "Pause" : R.i >= R.steps.length - 1 ? "Play again" : "Play"; };
  const go = (i) => {
    if (own.player !== R || !q("w-live") || i < 0 || i >= R.steps.length) return;
    R.i = i;
    const s = R.steps[i], end = i === R.steps.length - 1, target = R.m.frames(i), from = R.shown || target.bodies, t0 = performance.now(), dur = still.matches ? 0 : 480;
    cancelAnimationFrame(R.anim);
    const frame = (now) => {
      if (own.player !== R || !q("w-live")) return;
      const t = dur ? Math.max(0, Math.min(1, (now - t0) / dur)) : 1, bodies = t >= 1 ? target.bodies.map((b) => ({ ...b, a: 1 })) : tweenBodies(from, target.bodies, t, R.m);
      R.shown = bodies.filter((b) => b.a === undefined || b.a > 0.01);
      q("w-live").innerHTML = R.m.draw(R.shown, target.extra);
      if (t < 1) R.anim = requestAnimationFrame(frame);
    };
    frame(t0);
    mark(end && !R.error && ending === "Finished." ? null : s.l);
    q("w-say").innerHTML = end ? (R.error ? (/^Stopped after/.test(R.error) ? "And so on, for ever." : `<b>${esc(R.error)}</b>`) : ending) : s.x ? `<b>${esc(s.x)}</b>` : s.e === "return" ? "This room is done. Python goes back to the line that called." : say((s.t && s.t.say) || "Python runs this line.");
    q("w-step").textContent = `Step ${i + 1} of ${R.steps.length}`;
    q("w-back").disabled = i === 0; q("w-fwd").disabled = end;
    if (end) run(false);
  };
  R.go = go; R.run = run;
  phone.onchange = () => {
    const live = own.player === R && q("w-live");
    if (!live) return;
    cancelAnimationFrame(R.anim);
    R.m = benchMachine(trace); R.shown = null;
    live.ownerSVGElement.setAttribute("viewBox", `0 0 ${R.m.width} ${R.m.height}`);
    live.previousElementSibling.innerHTML = R.m.back;
    go(R.i);
  };
  q("w-back").addEventListener("click", () => { run(false); go(R.i - 1); });
  q("w-fwd").addEventListener("click", () => { run(false); go(R.i + 1); });
  q("w-play").addEventListener("click", () => { if (R.timer) return run(false); if (R.i >= R.steps.length - 1) go(0); run(true); });
  go(0);
  run(true);
  box.scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" });
  q("w-play").focus({ preventScroll: true });
}
function stopPlayer(own = warm) { if (own.player) { clearInterval(own.player.timer); cancelAnimationFrame(own.player.anim); own.player = null; } }

// ---------- the end of a round ----------
function warmEnd() {
  stopPlayer();
  warmView("end");
  const hits = warm.ask.filter((p) => p.ok).length, n = warm.ask.length, missed = warm.ask.filter((p) => !p.ok), day = today(), M = warm.memory;
  const rest = (id) => { const d = M.cards[id].due - day; return d <= 1 ? "Back tomorrow" : `Rests for ${d} days`; };
  const next = COURSE.find((c) => !habitEarned(c.id));
  if (warm.practice) warmHead(hits === n ? "Got them this time" : "Closer", "They'll still come back tomorrow, to make sure.");
  else warmHead(hits === n ? "Five full glasses" : hits ? `${hits} full ${hits === 1 ? "glass" : "glasses"}, ${n - hits} weak` : "Five weak glasses", hits === n ? "You're warm. See you tomorrow." : "Done for today. The weak ones come back tomorrow, a little different.");
  $("w-body").innerHTML = `<ol class="w-list">${warm.ask.map((p) => { const c = cardOf(p.id), L = courseOf(c.lesson); return `<li data-ok="${!!p.ok}"><b aria-label="${p.ok ? "Right" : "Missed"}">${p.ok ? "✓" : "✗"}</b><a href="#${L.id}">${esc(L.title)}</a><span>${rest(p.id)}</span></li>`; }).join("")}</ol>
    <div class="bar">${missed.length ? `<button class="btn primary" id="w-retry">Try ${missed.length === 1 ? "the one" : `the ${missed.length}`} you missed again</button>` : ""}${next ? `<a class="btn${missed.length ? "" : " primary"}" href="#${next.id}">${beatsDone(next.id).length ? "Carry on with" : "Start"}: ${esc(next.title)}</a>` : `<a class="btn${missed.length ? "" : " primary"}" href="#lists">On to data structures</a>`}</div>${warm.practice ? "" : fromLine()}`;
  wireFrom();
  if (missed.length) $("w-retry").addEventListener("click", () => {
    warm.practice = true;
    warm.ask = missed.map((p) => ({ id: p.id, v: (p.v + (warm.again = (warm.again || 1) % 2 + 1)) % cardOf(p.id).variants.length }));
    drawSide();
    askWarm(0);
    window.scrollTo(0, 0);
  });
  drawStreak();
  moveTray(-1);
}

// ---------- the tea urn ----------
function drawSide() {
  const T = STAND, n = warm.ask.length || 5;
  warm.tea = { x: 0, level: warm.ask.map((p) => (p.ok === undefined ? 0 : p.ok ? T.levels.length : T.weak.length)), pouring: -1, heat: heatNow() };
  $("w-side").innerHTML = `<figure class="iso-figure"><div class="iso-plate"><div class="iso-plate-corners" aria-hidden="true"><span class="iso-plate-corner" data-corner="fig">Today's tea</span><span class="iso-plate-corner" data-corner="hint">Right pours a full glass</span><span class="iso-plate-corner" data-corner="readout" id="w-read"></span></div>
    <svg class="iso-svg" viewBox="0 0 ${T.width} ${T.height}" role="img" aria-label="A copper tea urn over a flame. A tray of five glasses slides under its tap, one for each question. The flame grows with your streak and the gauge shows how much of what you have learnt is still fresh."><g class="col enamel">${T.back}</g><g id="w-flame">${T.flame}</g><g class="col enamel">${T.body}</g><path id="w-needle" fill="#c5282f"/>${T.hub}<g class="col enamel">${T.rail}</g>
    <g id="w-tray">${T.tray}${T.xs.slice(0, 5).map((x, i) => `<g transform="translate(${(T.step[0] * x).toFixed(2)} ${(T.step[1] * x).toFixed(2)})"${i < n ? "" : ' opacity=".35"'}>${T.glassBack}<g data-tea="${i}"></g>${T.glassFront}<g data-steam="${i}"></g></g>`).join("")}</g>${T.tap}<g id="w-lever">${T.shut}</g></svg></div></figure><div id="w-streak"></div>`;
  warm.ask.forEach((_, i) => drawTea(i));
  drawStreak();
}
function drawTea(i, stream = false) {
  const T = STAND, el = document.querySelector(`[data-tea="${i}"]`), p = warm.ask[i], full = !p || p.ok !== false, set = full ? T.levels : T.weak, l = Math.min(set.length, Math.round(warm.tea.level[i]));
  if (!el) return;
  const s = T.streams[l];
  el.innerHTML = (l ? set[l - 1] : "") + (stream ? `<path class="w-stream${full ? "" : " weak"}" d="M${s[0]} ${s[1]}V${s[2]}"/>` : "");
  const steam = document.querySelector(`[data-steam="${i}"]`), on = p && p.ok && l === set.length && !stream;
  if (!!steam.innerHTML !== !!on) steam.innerHTML = on ? T.steam : "";
}
const trayAt = (k) => (k < 0 ? 0 : -STAND.xs[k]);
function drawTray() {
  const T = STAND, t = $("w-tray");
  if (!t) return;
  t.setAttribute("transform", `translate(${(T.step[0] * warm.tea.x).toFixed(2)} ${(T.step[1] * warm.tea.x).toFixed(2)})`);
  $("w-needle").setAttribute("d", T.needle[Math.round(warm.tea.heat * (T.needle.length - 1))]);
}
// One loop moves everything: the tray to its place, then the tea while the tap is open.
function animateTea(done) {
  cancelAnimationFrame(warm.anim);
  let was = performance.now();
  const tea = warm.tea, frame = (now) => {
    if (warm.tea !== tea || !$("w-tray")) return;
    const dt = Math.min(0.05, Math.max(0, now - was) / 1000), jump = still.matches; was = now;
    tea.x = jump ? tea.to : tea.x + (tea.to - tea.x) * (1 - Math.exp(-dt * 7));
    const heat = heatNow();
    tea.heat = jump ? heat : tea.heat + (heat - tea.heat) * (1 - Math.exp(-dt * 4));
    const there = Math.abs(tea.x - tea.to) < 0.15;
    if (there) tea.x = tea.to;
    if (tea.pouring >= 0 && there) {
      const i = tea.pouring, goal = warm.ask[i].ok ? STAND.levels.length : STAND.weak.length;
      tea.level[i] = jump ? goal : Math.min(goal, tea.level[i] + dt * 10);
      const over = tea.level[i] >= goal;
      drawTea(i, !over);
      $("w-lever").innerHTML = over ? STAND.shut : STAND.open;
      if (over) tea.pouring = -1;
    }
    drawTray();
    if (tea.pouring >= 0 || !there || Math.abs(heat - tea.heat) > 0.004) warm.anim = requestAnimationFrame(frame);
    else if (done) done();
  };
  frame(was);
}
function finishPour() { const tea = warm.tea; if (tea.pouring >= 0) { const i = tea.pouring; tea.level[i] = warm.ask[i].ok ? STAND.levels.length : STAND.weak.length; tea.pouring = -1; drawTea(i); $("w-lever").innerHTML = STAND.shut; } }
function moveTray(k) {
  if (!warm.tea) return;
  finishPour();
  const first = warm.tea.to === undefined;
  warm.tea.to = trayAt(k);
  if (first) warm.tea.x = warm.tea.to;
  animateTea();
  readTea();
}
function pour(k) { finishPour(); warm.tea.pouring = k; animateTea(); readTea(); }
function readTea() { const n = warm.ask.filter((p) => p.ok).length; $("w-read").textContent = warm.ask.length ? `${n} full of ${warm.ask.length}` : ""; }
function drawStreak() {
  const el = $("w-streak"), M = warm.memory, day = today(), n = liveStreak(M, day);
  if (!el) return;
  const lit = 0.42 + 0.58 * Math.min(1, n / 7), [fx, fy] = STAND.foot;
  $("w-flame").setAttribute("transform", `translate(${fx} ${fy}) scale(${(0.7 + 0.3 * lit).toFixed(3)} ${lit.toFixed(3)}) translate(${-fx} ${-fy})`);
  const days = Array.from({ length: 7 }, (_, k) => day - 6 + k), total = Object.keys(M.days).length;
  const name = (d) => new Date(d * 86400000).toLocaleDateString(undefined, { weekday: "short", timeZone: "UTC" });
  el.innerHTML = `<p class="w-streak"><b>${n}</b><span>${n === 1 ? "day" : "days"} in a row${M.best > n ? `. Best: ${M.best}` : ""}${total > n ? `. ${total} in all` : ""}</span></p>
    <ol class="w-week">${days.map((d) => `<li${M.days[d] !== undefined ? ' data-hits=""' : ""}${d === day ? ' data-now=""' : ""}><i>${M.days[d] !== undefined ? `${M.days[d]}/5` : "–"}</i>${d === day ? "Today" : name(d)}</li>`).join("")}</ol>
    <p class="w-from">The flame grows with your streak. The gauge shows how much of what you've learnt is still fresh.</p>`;
}

document.addEventListener("keydown", (e) => {
  if (!warm.open || e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest("input, textarea, select"))) return;
  const opts = [...$("w-body").querySelectorAll(".c-opt:not(:disabled)")];
  if (/^[1-4]$/.test(e.key) && opts[+e.key - 1]) { opts[+e.key - 1].click(); e.preventDefault(); }
  else if (warm.player && e.key === "ArrowRight") { warm.player.run(false); warm.player.go(warm.player.i + 1); e.preventDefault(); }
  else if (warm.player && e.key === "ArrowLeft") { warm.player.run(false); warm.player.go(warm.player.i - 1); e.preventDefault(); }
});
// Left open overnight: a new day means a new round.
document.addEventListener("visibilitychange", () => {
  if (document.hidden || !state.lesson) return;
  const M = warm.memory;
  if (M.today && M.today.day !== today()) { renderNav(); markNav(); if (warm.open && M.today.picks.every((p) => p.ok !== undefined)) showWarmup(); }
});
