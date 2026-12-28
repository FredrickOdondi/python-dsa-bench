// "Be the computer": the Python course screen. Inlined before app.js; its functions use $, esc, state and still from there when called.
const BEATS = [["feel", "Feel the problem"], ["run", "Be the computer"], ["apart", "Take it apart"], ["build", "Build it"], ["turn", "Your turn"]];
const course = { done: {}, beat: "feel", id: null, R: null };
try { course.done = JSON.parse(localStorage.getItem("dsa-bench:course") || "{}"); } catch {}
const courseOf = (id) => COURSE.find((c) => c.id === id);
const beatsDone = (id) => course.done[id] || [];
const habitEarned = (id) => ["feel", "run", "apart", "build"].every((b) => beatsDone(id).includes(b));
function finishBeat(id, beat) {
  if (!beatsDone(id).includes(beat)) {
    course.done[id] = [...beatsDone(id), beat];
    try { localStorage.setItem("dsa-bench:course", JSON.stringify(course.done)); } catch {}
    renderNav(); markNav(); snapshot();
    if (beat !== "turn" && lessonOf(id).section === COURSE_START && fundamentalsDone()) graduate();
  }
  if (course.id === id) renderBeats();
}
// Small text formatting: `code` and nothing else.
const say = (text) => esc(text).replace(/`([^`]+)`/g, "<code>$1</code>");
const KW = /^(def|return|if|elif|else|for|while|in|not|and|or|is|class|import|from|break|continue|pass|None|True|False)$/;
function paint(line) {
  return line.replace(/(#.*$)|(f?"[^"]*"?|f?'[^']*'?)|([A-Za-z_]\w*)|(\d+(?:\.\d+)?)|([^\w"'#]+)/g, (all, c, s, w, n) =>
    c ? `<i class="t-c">${esc(c)}</i>` : s ? `<i class="t-s">${esc(s)}</i>` : w ? (KW.test(w) ? `<i class="t-k">${w}</i>` : /^(print|len|range|int|str|sum|sorted)$/.test(w) ? `<i class="t-b">${w}</i>` : esc(w)) : n ? `<i class="t-n">${n}</i>` : esc(all).replace(/[\[\](){}]/g, (b) => `<i class="b-${"[]".includes(b) ? "s" : "{}".includes(b) ? "c" : "r"}">${b}</i>`));
}
const codeBlock = (code, mark) => `<pre class="c-pre">${code.split("\n").map((l, k) => `<span class="${k + 1 === mark ? "on" : ""}">${paint(l) || " "}</span>`).join("")}</pre>`;
const paper = (text) => `<div class="c-paper">${text.split("\n").map((l) => `<span>${esc(l) || "&nbsp;"}</span>`).join("")}</div>`;

// How Python worked a line out: each row is the line so far, with the piece it works on next marked.
function tapeHtml(t) {
  if (!t || !t.tape || t.tape.length < 2) return "";
  return `<ol class="tape">${t.tape.map(([text, a, b, note], k) => {
    const cut = thoughtText(t, text) !== text ? 1 : 0;
    if (cut) { text = text.slice(1, -1); a = Math.max(0, a - 1); b = Math.max(0, b - 1); }
    const last = k === t.tape.length - 1;
    return `<li style="--k:${k}"${last ? ' class="end"' : ""}><code>${last && t.ok ? `<b>${esc(text)}</b>` : esc(text.slice(0, a)) + (b > a ? `<mark>${esc(text.slice(a, b))}</mark>` : "") + esc(text.slice(b))}</code><span>${say(note)}</span></li>`;
  }).join("")}</ol>`;
}

// lessons people get stuck on, and the hands-on round that starts that topic
const BY_HAND = { "py-lists": "fill", "py-loops": "fold", "py-build": "inout", "py-dicts": "label", "py-range": "br-loop", "py-classes": "ob-build", "py-objects": "ob-build", "py-self": "ob-self", "py-shared": "ob-fact", "py-has": "ob-team", "py-is": "ob-climb", "py-super": "ob-climb", "py-alike": "ob-team" };
const BR_ASK = "Which bracket goes where?", MARK_HELP = { "py-lists": ["br-make", BR_ASK], "py-loops": ["br-loop", BR_ASK], "py-build": ["br-loop", BR_ASK], "py-dicts": ["br-use", BR_ASK], "py-range": ["br-fix", BR_ASK], "py-names": ["cc-eq", "One = or two?"], "py-decide": ["cc-eq", "One = or two?"], "py-while": ["cc-colon", "What does the : own?"], "py-functions": ["cc-colon", "What does the : own?"], "py-return": ["cc-out", "Print or return? Try the machine"], "py-errors": ["cc-err", "Practise reading errors"] };
function hideCourse() { course.R = null; document.body.classList.remove("course"); $("course").hidden = true; }
function showCourse(lesson) {
  const L = courseOf(lesson.id), n = COURSE.indexOf(L);
  document.body.classList.add("course");
  $("course").hidden = false;
  if (course.id !== L.id) { course.id = L.id; course.beat = (BEATS.find(([b]) => !beatsDone(L.id).includes(b)) || BEATS[0])[0]; window.scrollTo(0, 0); }
  $("c-head").innerHTML = `${PJ.back ? `<p class="c-back"><a href="#project-${PJ.back}">← Back to ${esc(projectOf(PJ.back).title)}</a></p>` : ""}<p class="c-count">Lesson ${n + 1} of ${COURSE.length}</p><h2>${esc(L.title)}</h2><p class="c-goal">${say(L.goal)}</p>${BY_HAND[L.id] ? `<a class="c-byhand" href="#hands" data-round="${BY_HAND[L.id]}">Not clicking? Do it by hand</a>` : ""}${MARK_HELP[L.id] ? `<a class="c-byhand" href="#hands" data-round="${MARK_HELP[L.id][0]}">${MARK_HELP[L.id][1]}</a>` : ""}`;
  $("c-head").querySelectorAll(".c-byhand").forEach((a) => a.addEventListener("click", () => { HD.at = a.dataset.round; }));
  openBeat(course.beat);
}
function renderBeats() {
  const done = beatsDone(course.id);
  $("c-beats").innerHTML = BEATS.map(([b, name], k) => `<button data-b="${b}"${b === course.beat ? ' aria-current="step"' : ""}${done.includes(b) ? " data-done" : ""}><b>${done.includes(b) ? "✓" : k + 1}</b><span>${name}</span></button>`).join("");
  $("c-beats").querySelectorAll("button").forEach((el) => el.addEventListener("click", () => openBeat(el.dataset.b)));
}
function openBeat(beat) {
  course.beat = beat;
  course.R = null;
  renderBeats();
  const L = courseOf(course.id), box = $("c-body");
  box.innerHTML = "";
  box.dataset.beat = beat;
  $("course").dataset.beat = beat;
  ({ feel: beatFeel, run: beatRun, apart: beatApart, build: beatBuild, turn: beatTurn })[beat](L, box);
}
// The button that moves on. Finishing a beat is what marks it done.
function nextButton(box, label, beat, from) {
  const el = document.createElement("button");
  el.className = "btn primary c-next";
  el.textContent = label;
  el.addEventListener("click", () => { if (from) finishBeat(course.id, from); openBeat(beat); $("c-beats").scrollIntoView({ block: "nearest" }); });
  box.appendChild(el);
  return el;
}

// ---------- 1. feel the problem ----------
function beatFeel(L, box) {
  const F = L.feel;
  if (F.taps) return feelTaps(L, box);
  const order = F.options.map((_, k) => k).sort((a, b) => ((a * 7 + L.id.length * 3 + L.title.length) % 5) - ((b * 7 + L.id.length * 3 + L.title.length) % 5));
  box.innerHTML = `<div class="c-two"><div><p class="c-say">${say(F.say)}</p>${F.guess ? codeBlock(F.guess) : `<div class="c-thought" aria-hidden="true"><i></i><i></i><i></i></div>`}</div>
    <div><h3>${say(F.q)}</h3><div class="c-opts">${order.map((k) => `<button class="c-opt" data-k="${k}">${esc(F.options[k]).replace(/\n/g, "<br>")}</button>`).join("")}</div><div class="c-after" aria-live="polite"></div></div></div>`;
  const after = box.querySelector(".c-after");
  box.querySelectorAll(".c-opt").forEach((el) => el.addEventListener("click", () => {
    const right = +el.dataset.k === F.answer;
    box.querySelectorAll(".c-opt").forEach((o) => { o.disabled = true; if (+o.dataset.k === F.answer) o.dataset.state = "right"; });
    if (!right) el.dataset.state = "wrong";
    after.innerHTML = `<p class="c-verdict" data-ok="${right}">${right ? "Yes, exactly." : "A very common answer. Good: now you'll remember this one."}</p>${F.out !== undefined ? paper(F.out) : F.forever ? paper("Pour\nPour\nPour\nPour\n…") : F.err ? `<div class="c-error">${esc(F.err)}</div>` : ""}<p class="c-say">${say(F.after)}</p>`;
    nextButton(after, "Now be the computer", "run", "feel").focus({ preventScroll: true });
  }));
}
function feelTaps(L, box) {
  const F = L.feel, re = new RegExp(`(?<![\\w])${F.from}(?![\\w])`, "g");
  const live = (code, id) => `<pre class="c-pre c-tap" id="${id}">${code.split("\n").map((l, j) => `<span>${l.split(re).map((x) => paint(x)).join(`<button class="spot" data-j="${j}" aria-label="Change ${esc(F.from)} to ${esc(F.to)}">${esc(F.from)}</button>`) || " "}</span>`).join("")}</pre>`;
  box.innerHTML = `<div class="c-two"><div><p class="c-say">${say(F.say)}</p>${live(F.taps, "tap-a")}<p class="c-tally"><b id="n-a">0</b> <span>taps</span></p></div><div id="tap-right"><p class="c-label" style="margin-top:0">What it prints right now</p><div id="tap-paper">${paper(F.out)}</div></div></div>`;
  const old = F.out.split("\n"), fresh = F.outNew.split("\n"), sheet = [...old];
  const wire = (root, counter, done) => {
    const spots = [...root.querySelectorAll(".spot")];
    let n = 0;
    spots.forEach((s) => s.addEventListener("click", () => {
      if (s.dataset.ok) return;
      s.dataset.ok = "1"; s.textContent = F.to; $(counter).textContent = ++n;
      if (counter === "n-a") { sheet[+s.dataset.j] = fresh[+s.dataset.j]; $("tap-paper").innerHTML = paper(sheet.join("\n")); }
      $(counter).nextElementSibling.textContent = n === 1 ? "tap" : "taps";
      if (n === spots.length) done(n);
    }));
  };
  wire($("tap-a"), "n-a", (many) => {
    $("tap-right").innerHTML = `<p class="c-say">${say(F.again)} Make the same change here.</p>${live(F.better, "tap-b")}<p class="c-tally"><b id="n-b">0</b> <span>taps</span></p><div class="c-after" aria-live="polite"></div>`;
    $("tap-right").scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" });
    wire($("tap-b"), "n-b", () => {
      const after = box.querySelector(".c-after");
      after.innerHTML = `<p class="c-say">${say(F.after)}</p>`;
      nextButton(after, "Now be the computer", "run", "feel");
    });
  });
}

// ---------- 2. be the computer ----------
function beatRun(L, box) {
  const steps = L.run.trace.steps, m = benchMachine(L.run.trace);
  const R = course.R = { L, steps, m, qs: questionsFor(steps, L.run.ask), i: 0, answered: {}, hits: 0, shown: null, anim: 0 };
  box.innerHTML = `<p class="c-say">${say(L.run.say)}</p><div class="c-run${L.run.code.split("\n").some((l) => l.length > 38) ? " long" : ""}">
    <div class="c-left"><ol class="c-code" id="c-code">${L.run.code.split("\n").map((l, k) => `<li><button data-l="${k + 1}" disabled><em>${k + 1}</em><code>${paint(l) || " "}</code></button></li>`).join("")}</ol></div>
    <figure class="iso-figure c-fig"><div class="iso-plate"><div class="iso-plate-corners" aria-hidden="true"><span class="iso-plate-corner" data-corner="fig">${esc(m.title)}</span><span class="iso-plate-corner" data-corner="hint">${esc(m.hint)}</span><span class="iso-plate-corner" data-corner="readout" id="c-read"></span></div>
      <svg class="iso-svg" viewBox="0 0 ${m.width} ${m.height}" role="img" aria-label="${esc(m.caption)}"><g class="col enamel">${m.back}</g><g class="col enamel" id="c-live"></g></svg></div><figcaption class="c-key">${[["tag", "name"], ["num", "number"], ["str", "text"], ["bool", "True / False"], ["none", "nothing"], ["list", "list"], ["grid", "grid"], ["dict", "dictionary"], ["obj", "your own kind"], ["bot", "object"]].filter(([k]) => k === "tag" || m.kinds.includes(k)).map(([k, t]) => `<span><i style="background:${KIND[k]}"></i>${t}</span>`).join("")}</figcaption></figure>
    <div class="c-panel" id="c-panel" aria-live="polite"></div></div>`;
  $("c-code").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => answerLine(+b.dataset.l)));
  goStep(0, false);
}
function drawBench(i, animate) {
  const R = course.R, target = R.m.frames(i), from = R.shown || target.bodies, t0 = performance.now(), dur = still.matches || !animate ? 0 : 480;
  cancelAnimationFrame(R.anim);
  $("c-read").textContent = R.m.readout(i);
  const frame = (now) => {
    if (course.R !== R || !$("c-live")) return;
    const t = dur ? Math.min(1, (now - t0) / dur) : 1;
    const bodies = t >= 1 ? target.bodies.map((b) => ({ ...b, a: 1 })) : tweenBodies(from, target.bodies, t, R.m);
    R.shown = bodies.filter((b) => b.a === undefined || b.a > 0.01);
    $("c-live").innerHTML = R.m.draw(R.shown, target.extra);
    if (t < 1) R.anim = requestAnimationFrame(frame);
  };
  frame(t0);
}
// Turning a phone, or resizing the window, swaps the bench for the one that fits.
phone.addEventListener("change", () => {
  const R = course.R, live = $("c-live");
  if (!R || !live) return;
  cancelAnimationFrame(R.anim);
  R.m = benchMachine(R.L.run.trace); R.shown = null;
  live.ownerSVGElement.setAttribute("viewBox", `0 0 ${R.m.width} ${R.m.height}`);
  live.previousElementSibling.innerHTML = R.m.back;
  drawBench(R.i, false);
});
function goStep(i, animate = true) {
  const R = course.R;
  if (!R || i < 0 || i >= R.steps.length) return;
  R.i = i;
  drawBench(i, animate);
  renderThink();
}
function renderThink() {
  const R = course.R, s = R.steps[R.i], q = R.qs.get(R.i), got = R.answered[R.i], panel = $("c-panel"), last = R.i === R.steps.length - 1;
  const asking = q && !got;
  $("c-code").querySelectorAll("button").forEach((b) => {
    const l = +b.dataset.l;
    b.classList.toggle("now", l === s.l && s.e === "line");
    b.disabled = !(asking && q.mode === "next" && b.querySelector("code").textContent.trim());
    b.removeAttribute("data-state");
    if (got && q.mode === "next") { if (l === q.line) b.dataset.state = "right"; else if (l === got.pick) b.dataset.state = "wrong"; }
  });
  $("c-code").classList.toggle("asking", !!asking && q.mode === "next");
  const back = `<button class="btn c-back" id="c-back"${R.i === 0 ? " disabled" : ""} aria-label="Back one step">◀</button>`;
  if (last) {
    const total = R.qs.size;
    panel.innerHTML = `<h3>Finished</h3><p class="c-say">You predicted <b>${R.hits} of ${total}</b>. ${R.hits === total ? "You think like Python." : "Each miss just showed you something Python does that people don't expect."}</p><div class="bar">${back}<button class="btn" id="c-again">Run it again</button></div>`;
    $("c-again").addEventListener("click", () => openBeat("run"));
    nextButton(panel.querySelector(".bar"), "Take a line apart", "apart", "run");
  } else if (s.e === "return") {
    const f = s.f[s.f.length - 1], v = pyRepr(f.r, s);
    panel.innerHTML = `<p class="c-say">${v === "None" ? `The steps of <code>${esc(f.n)}</code> are done. Its room is cleared, and Python goes back to the line that called.` : `<code>${esc(f.n)}</code> hands back <b class="c-val">${esc(v)}</b>. Its room is cleared, and that answer takes the place of the call.`}</p><div class="bar">${back}<button class="btn primary" id="c-go">Go back</button></div>`;
  } else if (asking) {
    panel.innerHTML = `<h3>${esc(q.q)}</h3>${q.mode === "value" ? `<div class="c-opts">${q.options.map((o, k) => `<button class="c-opt mono" data-k="${k}">${esc(o).replace(/\n/g, "<br>")}</button>`).join("")}</div>` : `<p class="c-say c-hint">Tap a line in the code.</p>`}<div class="bar">${back}</div>`;
    panel.querySelectorAll(".c-opt").forEach((el) => el.addEventListener("click", () => answerValue(+el.dataset.k)));
  } else {
    const verdict = got ? `<p class="c-verdict" data-ok="${got.ok}">${got.ok ? ["Yes.", "Right.", "Exactly."][R.i % 3] : q.mode === "next" ? `Python goes to line ${q.line}.` : `It's <b class="c-val">${esc(q.correct)}</b>`}</p>` : "";
    const t = s.t || {};
    const note = R.m.note(R.i);
    panel.innerHTML = `${verdict}${note ? `<p class="c-say c-self">${say(note)}</p>` : ""}<p class="c-say">${say(t.say || "Python runs this line.")}</p>${tapeHtml(t)}<div class="bar">${back}<button class="btn primary" id="c-go">Run line ${s.l}</button></div>`;
  }
  $("c-back").addEventListener("click", () => goStep(R.i - 1));
  const go = $("c-go");
  if (go) { go.addEventListener("click", () => goStep(R.i + 1)); go.focus({ preventScroll: true }); }
}
function settleAnswer(ok, pick) {
  const R = course.R;
  R.answered[R.i] = { ok, pick };
  if (ok) R.hits++;
  renderThink();
}
function answerValue(k) { const q = course.R.qs.get(course.R.i); if (q && !course.R.answered[course.R.i]) settleAnswer(k === q.answer, k); }
function answerLine(l) { const q = course.R.qs.get(course.R.i); if (q && q.mode === "next" && !course.R.answered[course.R.i]) settleAnswer(l === q.line, l); }

// ---------- 3. take it apart ----------
function beatApart(L, box) {
  const V = { a: 0, k: -1, pulled: false, anim: 0 };
  const draw = () => {
    const A = L.apart[V.a];
    box.innerHTML = `<p class="c-say">Every piece of this line has a job. Pick one, then pull it out and see what Python really says.</p>
      ${L.apart.length > 1 ? `<div class="c-lines" role="group" aria-label="Which line">${L.apart.map((x, k) => `<button class="btn${k === V.a ? " on" : ""}" data-a="${k}">Line ${x.line}</button>`).join("")}</div>` : ""}
      <figure class="iso-figure c-rack"><div class="iso-plate"><svg class="iso-svg" id="rack" role="img" aria-label="The line as a row of blocks on a rail"></svg></div></figure>
      <div class="c-pieces" role="group" aria-label="Pieces of the line">${A.parts.map((x, k) => `<button data-k="${k}"${x.to === undefined ? " data-plain" : ""}>${/^ +$/.test(x.t) ? x.t.length + " spaces" : esc(x.t)}</button>`).join("")}</div>
      <div class="c-two c-part"><div id="c-why"></div><div id="c-real"></div></div><div class="bar" id="c-foot"></div>`;
    box.querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", () => { V.a = +b.dataset.a; V.k = -1; V.pulled = false; draw(); }));
    box.querySelectorAll(".c-pieces button").forEach((b) => b.addEventListener("click", () => pick(+b.dataset.k)));
    rack(1);
    $("c-real").innerHTML = `<p class="c-label">The program</p>${codeBlock(A.program, A.line)}${A.out ? `<p class="c-label">What it prints</p>${paper(A.out)}` : ""}`;
    $("c-why").innerHTML = `<h3>Pick a piece</h3><p class="c-say">Start with one you've always wondered about.</p>`;
    nextButton($("c-foot"), "Build one yourself", "build", "apart");
  };
  const rack = (lift) => {
    const r = lineRack(L.apart[V.a].parts, { lifted: V.k, lift });
    $("rack").setAttribute("viewBox", `0 0 640 ${r.height}`);
    $("rack").innerHTML = `<g class="col enamel">${r.svg}</g>`;
    $("rack").querySelectorAll(".piece").forEach((g) => g.addEventListener("click", () => pick(+g.dataset.k)));
  };
  const pick = (k) => {
    const A = L.apart[V.a], x = A.parts[k];
    V.k = k;
    box.querySelectorAll(".c-pieces button").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.k === k)));
    cancelAnimationFrame(V.anim);
    const t0 = performance.now(), dur = still.matches ? 0 : 320;
    const frame = (now) => { if (!$("rack")) return; const t = dur ? Math.min(1, (now - t0) / dur) : 1; rack(ease(t)); if (t < 1) V.anim = requestAnimationFrame(frame); };
    frame(t0);
    $("c-why").innerHTML = `<h3><code>${/^ +$/.test(x.t) ? x.t.length + " spaces" : esc(x.t)}</code></h3><p class="c-say">${say(x.what)}</p><p class="c-label">Why it's written that way</p><p class="c-say">${say(x.why)}</p>${x.to === undefined ? "" : `<button class="btn primary" id="c-pull">${x.to === "" ? "Pull it out" : "Swap it for a mistake"}</button>`}`;
    $("c-real").innerHTML = `<p class="c-label">The program</p>${codeBlock(A.program, A.line)}${A.out ? `<p class="c-label">What it prints</p>${paper(A.out)}` : ""}`;
    if (x.to !== undefined) $("c-pull").addEventListener("click", () => {
      const code = A.program.split("\n"); code[A.line - 1] = x.line;
      const what = x.err || (x.forever ? "It never stops." : "");
      $("c-real").innerHTML = `<p class="c-label">Now the program says</p>${codeBlock(code.join("\n"), A.line)}<p class="c-label">What Python says</p>${what ? `<div class="c-error">${esc(what)}</div>` : x.out ? paper(x.out) : `<div class="c-paper empty">Nothing at all.</div>`}<p class="c-say">${say(x.broke)}</p>`;
      $("c-real").scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" });
    });
  };
  draw();
}

// ---------- 4. build it ----------
function beatBuild(L, box) {
  const B = L.build, all = [...B.lines.map((l) => l.trim()), B.extra.line.trim()];
  const orders = [B.lines, ...(B.alts || []).map((o) => o.map((i) => B.lines[i]))];
  const deep = B.lines.some((l) => l.startsWith(" "));
  let seed = L.id.length * 31 + L.title.length;
  const pool = all.map((_, k) => k);
  for (let k = pool.length - 1; k > 0; k--) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; const j = (seed >> 8) % (k + 1); [pool[k], pool[j]] = [pool[j], pool[k]]; }
  if (pool.slice(0, B.lines.length).every((x, k) => x === k)) pool.reverse();
  const mine = []; // { k, ind }
  let note = null, hint = null;
  const lineOf = (x) => " ".repeat(x.ind * 4) + all[x.k];
  // What the learner needs next. The first press says what the line has to do, the second points at the piece or the button.
  const hintFor = () => {
    const lines = mine.map(lineOf), run = (o) => { let i = 0; while (i < lines.length && lines[i] === o[i]) i++; return i; };
    const maps = [B.lines.map((_, i) => i), ...(B.alts || [])];
    let w = 0; orders.forEach((o, i) => { if (run(o) > run(orders[w])) w = i; });
    // the same line with the wrong spaces counts as the right line, whichever order it belongs to
    const at = run(orders[w]), here = mine[at];
    if (here) { const s = orders.findIndex((o) => run(o) === at && o[at] !== undefined && o[at].trim() === all[here.k]); if (s >= 0) w = s; }
    const want = orders[w][at], n = at + 1;
    if (want === undefined) return here ? { id: "extra" + at, first: `Line ${n} isn't needed. Your program already says everything.`, more: "Take it out with ×.", glow: `[data-out="${at}"]` } : { id: "done", first: "Every piece is in place. Press Check it." };
    const text = want.trim(), deepAt = (want.length - text.length) / 4;
    if (here && here.k === all.length - 1) return { id: "odd" + at, first: `Look again at line ${n}. ${B.extra.why}`, more: "Take it out with ×.", glow: `[data-out="${at}"]` };
    if (here && all[here.k] === text) {
      const by = deepAt - here.ind, times = Math.abs(by) === 1 ? "once" : Math.abs(by) === 2 ? "twice" : `${Math.abs(by)} times`;
      const above = at ? all[mine[at - 1].k] : "";
      const first = by < 0 ? (deepAt ? `Line ${n} is the right piece, but it's too far in. It isn't part of the block just above it.` : `Line ${n} is the right piece, but it's too far in. It isn't inside anything, so it starts at the left edge.`)
        : /:$/.test(above) ? `Line ${n} is the right piece. The line above ends with a colon, so this one lives inside it.` : `Line ${n} is the right piece, but it belongs further in, with the block above.`;
      return { id: `in${at}:${here.ind}`, first, more: `Press ${by > 0 ? "→" : "←"} ${times} on line ${n}.`, glow: `[data-in="${at}"][data-by="${Math.sign(by)}"]` };
    }
    const job = `Line ${n}. ${B.hints[maps[w][at]]}`, later = mine.findIndex((x, i) => i > at && all[x.k] === text);
    if (later >= 0) return { id: "up" + at + ":" + later, first: job, more: `You already have it, on line ${later + 1}. Move it up with ↑.`, glow: `[data-up="${later}"]` };
    const k = all.findIndex((t, i) => t === text && !mine.some((x) => x.k === i));
    return { id: "put" + at, first: job, more: here ? `Tap \`${text}\`, then move it up to line ${n} with ↑.` : `Tap \`${text}\`. It's glowing.`, glow: `[data-k="${k}"]` };
  };
  const draw = () => {
    box.innerHTML = `<p class="c-say">${say(B.say)}</p><div class="c-two"><div><p class="c-label">Pieces. One doesn't belong.</p><div class="c-pool">${pool.map((k) => `<button data-k="${k}"${mine.some((x) => x.k === k) ? " disabled" : ""}><code>${paint(all[k])}</code></button>`).join("")}</div><p class="c-label">It should print</p>${paper(B.out)}</div>
      <div><p class="c-label">Your program</p><ol class="c-mine">${mine.map((x, i) => `<li${note && note.at === i ? ' data-bad=""' : ""}><code style="padding-left:${x.ind * 4}ch">${paint(all[x.k])}</code><span>${deep ? `<button data-in="${i}" data-by="-1" aria-label="Push line ${i + 1} left"${x.ind ? "" : " disabled"}>←</button><button data-in="${i}" data-by="1" aria-label="Push line ${i + 1} right">→</button>` : ""}<button data-up="${i}" aria-label="Move line ${i + 1} up"${i ? "" : " disabled"}>↑</button><button data-out="${i}" aria-label="Take line ${i + 1} out">×</button></span></li>`).join("") || `<li class="blank">Tap a piece to put it here.</li>`}</ol>
      <div class="c-after" aria-live="polite">${note ? `<p class="c-verdict" data-ok="${note.ok}">${say(note.text)}</p>` : ""}${hint ? `<p class="c-hint">${say(hint.first)}${hint.step > 1 && hint.more ? ` <strong>${say(hint.more)}</strong>` : ""}</p>` : ""}</div><div class="bar" id="c-foot"><button class="btn${note && note.ok ? "" : " primary"}" id="c-check">Check it</button>${note && note.ok ? "" : `<button class="btn" id="c-hint">${hint && hint.step === 1 && hint.more ? "Show me where" : hint && hint.more ? "Show me again" : "Give me a hint"}</button>`}</div></div></div>`;
    box.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => { const prev = mine[mine.length - 1]; mine.push({ k: +b.dataset.k, ind: prev ? prev.ind : 0 }); note = hint = null; draw(); }));
    box.querySelectorAll("[data-in]").forEach((b) => b.addEventListener("click", () => { const x = mine[+b.dataset.in]; x.ind = Math.max(0, Math.min(4, x.ind + +b.dataset.by)); note = hint = null; draw(); }));
    box.querySelectorAll("[data-up]").forEach((b) => b.addEventListener("click", () => { const i = +b.dataset.up; [mine[i - 1], mine[i]] = [mine[i], mine[i - 1]]; note = hint = null; draw(); }));
    box.querySelectorAll("[data-out]").forEach((b) => b.addEventListener("click", () => { mine.splice(+b.dataset.out, 1); note = hint = null; draw(); }));
    $("c-check").addEventListener("click", () => { note = judge(); hint = null; if (note.ok) finishBeat(L.id, "build"); draw(); });
    if ($("c-hint")) $("c-hint").addEventListener("click", () => { const h = hintFor(); hint = { ...h, step: hint && hint.id === h.id ? 2 : 1 }; note = null; draw(); $("c-hint").focus({ preventScroll: true }); });
    if (hint && hint.step > 1 && hint.glow) { const g = box.querySelector(hint.glow); if (g) { g.dataset.glow = ""; g.scrollIntoView({ block: "nearest" }); } }
    if (note && note.ok) nextButton($("c-foot"), "Your turn", "turn", "build").focus({ preventScroll: true });
  };
  const judge = () => {
    if (!mine.length) return { ok: false, text: "Start by tapping the line that has to happen first." };
    const lines = mine.map((x) => " ".repeat(x.ind * 4) + all[x.k]);
    if (orders.some((o) => o.join("\n") === lines.join("\n"))) return { ok: true, text: "That's it. Python would run this without a word of complaint." };
    const odd = mine.findIndex((x) => x.k === all.length - 1);
    if (odd >= 0) return { ok: false, at: odd, text: `\`${B.extra.line.trim()}\` is the one that doesn't belong. ${B.extra.why}` };
    // a name used before it's tied to anything?
    for (let i = 0; i < lines.length; i++) {
      const known = definedNames(lines.slice(0, i + 1).join("\n")), before = definedNames(lines.slice(0, i).join("\n"));
      const right = /^\s*[A-Za-z_]\w*\s*=(?!=)/.test(lines[i]) ? lines[i].slice(lines[i].indexOf("=") + 1) : null;
      const used = ((right ?? lines[i]).replace(/f?"[^"]*"/g, "").match(/(?<![.\w])[A-Za-z_]\w*/g) || []).filter((w) => !KW.test(w) && !BUILTINS.has(w));
      const lost = used.find((w) => !(right !== null ? before : known).has(w));
      if (lost) return { ok: false, at: i, text: `Line ${i + 1} uses \`${lost}\`, but nothing has been tied to that name yet.` };
    }
    if (orders.some((o) => lines.every((l, i) => l === o[i]))) return { ok: false, text: "Good so far. There are still pieces to place." };
    const flat = orders.find((o) => lines.every((l, i) => o[i] !== undefined && o[i].trim() === l.trim()));
    if (flat) { const at = lines.findIndex((l, i) => l !== flat[i]); return { ok: false, at, text: at > 0 && /:$/.test(lines[at - 1]) ? `Right order. Now the spaces: the line above ends with a colon, so line ${at + 1} belongs inside it.` : `Right order. Check the spaces on line ${at + 1}: is it inside the block above, or back out?` }; }
    const best = orders.reduce((a, o) => Math.max(a, lines.findIndex((l, i) => o[i] === undefined || o[i].trim() !== l.trim())), 0);
    return { ok: false, at: best, text: `Read it the way Python does, top to bottom. Line ${best + 1} is the first one out of place.` };
  };
  draw();
}

// ---------- 5. your turn ----------
// The last lesson of a stage hands over to the programs that use it; every other lesson leads to the next one.
function turnLinks(L, next) {
  const lesson = next ? (first) => `<a class="btn${first ? " primary" : ""}" href="#${next.id}">Next lesson: ${esc(next.title)}</a>` : null;
  if (next && lessonOf(next.id).section === lessonOf(L.id).section) return lesson();
  const on = onward(L.id);
  if (next && on.id === next.id) return lesson(true);
  return `<a class="btn primary" href="#${on.id}">${esc(on.label)}</a>${lesson ? lesson() : ""}`;
}
function beatTurn(L, box) {
  const n = COURSE.indexOf(L), next = COURSE[n + 1], tasks = TASKS.filter((t) => t.lesson === L.id);
  const got = habitEarned(L.id);
  box.innerHTML = `<div class="c-two"><div class="c-habit"${got ? "" : ' data-locked=""'}><p class="c-label">${got ? "Habit earned" : "Finish the first four steps to earn this habit"}</p><h3>${esc(L.habit.name)}</h3><p>${say(L.habit.say)}</p></div>
    <div><h3>Now write it yourself</h3><p class="c-say">A blank page is meant to feel hard. That's where it sticks.</p><div class="c-tasks">${tasks.map((t) => `<a class="tcard" href="#${t.id}"><span class="chip" data-level="${t.level}">${t.level}</span><b>${esc(t.title)}${bracketChip(t)}</b><span class="tick">${state.solved.has(t.id) ? "✓ Solved" : ""}</span><p>${esc(t.prompt)}</p></a>`).join("")}</div>
    <div class="bar">${turnLinks(L, next)}</div></div></div>
    <p class="c-label">Your habits so far</p><ol class="c-shelf">${COURSE.map((c) => `<li${habitEarned(c.id) ? ' data-got=""' : ""}><a href="#${c.id}">${esc(c.habit.name)}</a></li>`).join("")}</ol>`;
}

// ---------- keys ----------
document.addEventListener("keydown", (e) => {
  if (!document.body.classList.contains("course") || !course.R || (e.target.closest && e.target.closest("input, textarea, select, a"))) return;
  const R = course.R, q = R.qs.get(R.i), asking = q && !R.answered[R.i];
  if (asking && q.mode === "value" && /^[1-4]$/.test(e.key) && +e.key <= q.options.length) { answerValue(+e.key - 1); e.preventDefault(); }
  else if (e.key === "ArrowLeft") { goStep(R.i - 1); e.preventDefault(); }
  else if (e.key === "ArrowRight" && !asking) { goStep(R.i + 1); e.preventDefault(); }
});
