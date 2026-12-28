// The way through the app: lessons, then programs that use them, then more lessons. And the page that takes a learner
// from the last fundamentals lesson into their first program. Inlined before home.js.
const FIRST = "first-program", OBJECTS_PART = "Objects and classes";
const partOf = (name) => COURSE.filter((c) => lessonOf(c.id).section === name);
const usesObjects = (p) => p.steps.some((s) => s.uses.some((id) => lessonOf(id)?.section === OBJECTS_PART));
// In the order they're meant to be done. Nothing is locked: this only decides what gets suggested next.
const STAGES = () => {
  const zero = partOf(COURSE_START), objects = partOf(OBJECTS_PART), bridge = COURSE.filter((c) => !zero.includes(c) && !objects.includes(c)), kind = (list) => list.map((p) => ({ id: "project-" + p.id, title: p.title, project: true, done: projectDone(p.id) }));
  const learn = (list) => list.map((c) => ({ id: c.id, title: c.title, done: habitEarned(c.id) }));
  return [learn(zero), kind(PROJECTS.filter((p) => !usesObjects(p))), learn(bridge), learn(objects), kind(PROJECTS.filter(usesObjects))];
};
const fundamentalsDone = () => partOf(COURSE_START).every((c) => habitEarned(c.id));
const anyProject = () => PROJECTS.some((p) => versionsDone(p.id) > 0);
// What comes after this lesson or project: the rest of its stage, then the next stage with something left in it.
function onward(id) {
  const all = STAGES(), at = Math.max(0, all.findIndex((s) => s.some((x) => x.id === id))), here = all[at], n = here.findIndex((x) => x.id === id);
  let next = here.slice(n + 1).concat(here.slice(0, Math.max(0, n))).find((x) => !x.done);
  for (let k = at + 1; !next && k < all.length; k++) next = all[k].find((x) => !x.done);
  if (!next) { const open = dsaTasks().find((t) => !state.solved.has(t.id)); if (open) return { id: "lists", title: "Data structures", label: "On to data structures" }; return anyData() ? dataOnward("") : { id: "data-start", title: "Data analytics", label: "On to data analytics" }; }
  if (next.project && !anyProject()) return { id: FIRST, title: "Your first program", label: "Build your first program" };
  return { ...next, label: next.project ? `Next project: ${next.title}` : `Next lesson: ${next.title}` };
}

// ---------- the moment the fundamentals are finished ----------
function graduate() {
  let seen = false; try { seen = localStorage.getItem("dsa-bench:ready") === "1"; localStorage.setItem("dsa-bench:ready", "1"); } catch {}
  if (seen || anyProject()) return;
  setTimeout(() => openParty({ head: "You know the fundamentals", title: `${partOf(COURSE_START).length} habits earned`, count: "Names, choices, loops and functions. That's enough to write a real program.", next: FIRST, label: "Build your first program", stay: "Stay on this lesson" }), 700);
}

// ---------- the first program, together: request → jobs → lines → run ----------
const TOGETHER = {
  parts: [
    { text: "My hands are full.", why: "That's why she needs the program. It isn't something the program can do." },
    { text: "Ask the customer what they'd like,", job: "Ask what they'd like, and keep the answer" },
    { text: "then say it back", job: "Say it back" },
    { text: "so nobody gets it wrong.", why: "That's the reason for saying it back. The job is the saying." },
  ],
  lines: [
    [['item = input("What would you like? ")', true, "`input` is a new tool. It shows the question, then waits. Whatever the customer types gets tied to `item`, so it isn't lost."],
      ['print("What would you like? ")', false, "That shows the question, but it doesn't wait for an answer."],
      ['input("What would you like? ")', false, "It asks and it waits, but nobody keeps the answer. Tie it to a name."]],
    [['print("One", "item")', false, "In quotes it's just the word item. The customer would hear “One item” whatever they ordered."],
      ['print("One", item)', true, "No quotes, so Python says what's tied to `item`."],
      ['print("One", input)', false, "`input` is the tool that asks. The answer is tied to `item`."]],
  ],
};
const firstPage = () => `<header class="h-lead"><h1>Your first program</h1><p>In the lessons, somebody else decided the lines. In a project, you do. The way in is always the same: find the jobs, turn each one into a line, run it. Do this one with me, then write it yourself.</p></header>
  <section class="f-two"><div id="f-steps"></div><div class="f-side"><figure class="iso-figure"><div class="iso-plate"><svg class="iso-svg" id="f-till" viewBox="0 0 ${TILL_VIEW}" role="img" aria-label="Asha's till. It prints what your program says."></svg></div></figure></div></section>
  <section><h2>What's different in a project</h2><dl class="f-new">
    <div><dt>One small version at a time</dt><dd>Version 1 is two lines. Each version after it adds one thing to a program that already works.</dd></div>
    <div><dt>You plan before you type</dt><dd>The till starts you off with a plan in plain words. Each version gives you less of it, until the plan is yours.</dd></div>
    <div><dt>You can always get unstuck</dt><dd>Ask for a nudge, then the shape of the code, then one way to write it. Each version also links back to the lesson it uses.</dd></div></dl></section>`;
function startFirst() {
  const F = { found: [], said: "", picked: [], at: 0, note: null, order: null, run: 0 }, box = $("f-steps");
  const jobs = TOGETHER.parts.filter((p) => p.job), step = () => (F.found.length < jobs.length ? 0 : F.at < TOGETHER.lines.length ? 1 : 2);
  const verdict = () => (F.note ? `<p class="c-verdict" data-ok="${F.note.ok}">${say(F.note.text)}</p>` : "");
  const draw = (focus) => {
    const s = step(), head = (n, t) => `<h2${s === n ? ' tabindex="-1" id="f-now"' : ""}><b>${s > n ? "✓" : n + 1}</b>${t}</h2>`;
    box.innerHTML = `<div class="f-step"${s === 0 ? " data-on" : ""}>${head(0, "Find the jobs")}
        ${s === 0 ? `<p class="c-say">Asha says this. Tap the two things the program has to do.</p>` : ""}
        <p class="f-ask"${s === 0 ? " data-tap" : ""}>${s ? "“" : ""}${TOGETHER.parts.map((p, i) => (s === 0 ? `<button data-part="${i}"${F.found.includes(i) ? " data-got disabled" : ""}>${p.text}</button>` : p.job ? `<mark>${p.text}</mark>` : p.text)).join(" ")}${s ? "”" : ""}</p>${s === 0 ? `<div aria-live="polite">${verdict()}</div>` : ""}</div>
      <div class="f-step"${s === 1 ? " data-on" : ""}>${head(1, "Turn each job into a line")}
        ${s >= 1 ? `<ol class="f-plan">${jobs.map((j, i) => `<li><span>${j.job}</span>${F.at > i ? `<code>${paint(TOGETHER.lines[i].find((l) => l[1])[0])}</code>` : s === 1 && F.at === i ? `<div class="f-opts" role="group" aria-label="Which line does this job?">${TOGETHER.lines[i].map((l, k) => `<button class="c-opt" data-line="${k}"${F.picked.includes(k) ? " disabled" : ""}><code>${paint(l[0])}</code></button>`).join("")}</div>` : ""}<div aria-live="polite">${F.note && F.note.at === i ? verdict() : ""}</div></li>`).join("")}</ol>` : ""}</div>
      <div class="f-step"${s === 2 ? " data-on" : ""}>${head(2, "Run it")}
        ${s === 2 ? `<p class="c-say">You're the customer now. Order something.</p><div class="p-paper" aria-live="polite">What would you like? ${F.order === null ? `<form class="f-order"><input aria-label="Your order" maxlength="24" autocomplete="off" autocapitalize="none" placeholder="chai"><button>Enter</button></form>` : `<span class="in">${esc(F.order)}</span>\nOne ${esc(F.order)}<span class="end">The program finished.</span>`}</div>
          ${F.order === null ? "" : `<p class="c-say">That's a whole program: two jobs, two lines. Now write it again from memory. That's what makes it yours.</p><div class="bar"><a class="btn primary" href="#project-till">Write it yourself</a><button class="btn" id="f-again">Order something else</button></div>`}` : ""}</div>`;
    box.querySelectorAll("[data-part]").forEach((b) => b.addEventListener("click", () => { const p = TOGETHER.parts[+b.dataset.part]; if (p.job) F.found.push(+b.dataset.part); F.note = p.job ? { ok: true, text: F.found.length < jobs.length ? "Yes, that's a job. One more." : "" } : { ok: false, text: p.why }; if (step() > 0) F.note = null; draw(step() > 0 ? "#f-now" : `[data-part="${b.dataset.part}"]`); }));
    box.querySelectorAll("[data-line]").forEach((b) => b.addEventListener("click", () => { const k = +b.dataset.line, l = TOGETHER.lines[F.at][k]; F.note = { ok: l[1], text: l[2], at: F.at }; if (l[1]) { F.at++; F.picked = []; } else F.picked.push(k); draw(l[1] ? (step() === 2 ? "#f-now" : ".f-opts button") : ".f-opts button:not(:disabled)"); }));
    const form = box.querySelector(".f-order");
    if (form) form.addEventListener("submit", (e) => { e.preventDefault(); F.order = form.firstElementChild.value.trim() || "chai"; F.note = null; draw("#f-again"); act(); if (narrow()) document.querySelector(".f-side").scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" }); });
    if ($("f-again")) $("f-again").addEventListener("click", () => { F.order = null; draw(".f-order input"); act(); });
    if (focus) box.querySelector(focus)?.focus({ preventScroll: focus !== "#f-now" });
  };
  // the till prints what the two lines say, and hands over what was ordered
  const act = () => {
    const R = PJ.rigs && PJ.rigs.till, turn = ++F.run; if (!R || !$("f-till")) return;
    const good = F.order && PRICES[F.order.toLowerCase()] ? F.order.toLowerCase() : null, t0 = performance.now();
    const frame = (now) => { if (turn !== F.run || !$("f-till")) return; const a = still.matches ? 1 : Math.min(1, (now - t0) / 450), e = 1 - (1 - a) ** 3; $("f-till").innerHTML = `<g class="col enamel">${R.back}</g><g class="col enamel">${drawTill(R, { drawer: 0, shown: "", fresh: !!F.order, lines: F.order ? [`One ${F.order}`] : [], goods: good ? [{ name: good, a: e }] : [] })}</g>`; if (a < 1) requestAnimationFrame(frame); };
    frame(t0);
  };
  draw(); loadRig("till").then((R) => { if (R && $("f-till")) { $("f-till").setAttribute("viewBox", `0 0 ${R.width} ${R.height}`); act(); } });
}

// ---------- the plan above the editor: all of it, then part of it, then only the questions ----------
const PLAN_SAYS = { full: "The jobs, in plain words. Turn each one into Python.", part: "Some of this plan is missing. Finish it before you write any code.", own: "Your turn to plan. Answer these first, then write the code." };
const planHtml = (plan) => `<div class="p-plan"><p class="c-label">Plan first</p><p class="c-say">${PLAN_SAYS[plan.kind]}</p><ol>${plan.steps.map((t) => `<li${/…$/.test(t) ? " data-gap" : ""}>${say(t)}</li>`).join("")}</ol><button class="btn" id="p-plan">Put the plan in my program</button></div>`;
const PLAN_HEAD = "# The plan";
function addPlan(plan) {
  // an earlier version's plan makes way for this one
  const rows = projectCode().replace(/^# Write your program here\n?/, "").split("\n"), at = rows.indexOf(PLAN_HEAD);
  if (at >= 0) { let n = 1; while (at + n < rows.length && /^#\s/.test(rows[at + n])) n++; if (rows[at + n] === "") n++; rows.splice(at, n); }
  setProjectCode([PLAN_HEAD, ...plan.steps.map((t, i) => `# ${i + 1}. ${t.replaceAll("`", "")}`), "", ...rows].join("\n"));
}
