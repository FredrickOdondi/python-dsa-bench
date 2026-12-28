// The home page and the three list pages (Python, Projects, Data structures). Inlined before app.js.
const HUBS = ["home", "python", "projects", "dsa", "data", "first-program", "hands"];
const hub = { id: null, till: null, anim: 0, timers: [] };
const PATH = () => {
  const [zero, first, bridge, objects, second] = STAGES(), n = (list) => list.filter((x) => x.done).length;
  const rows = [
    { to: "python", name: "Python from zero", say: "Names, lists, loops, functions. You predict each line before it runs.", done: n(zero), all: zero.length, unit: "lessons" },
    { to: "hands", name: "Loops, brackets and objects, by hand", say: "You move things on a shelf, choose the brackets, build robots and learn what every little mark means, and Python writes down what you did.", done: handsDone(), all: HAND_LIST.length, unit: "rounds" },
    { to: anyProject() ? "projects" : FIRST, name: "Your first programs", say: "A till and two games, each written from an empty page. This is where it all joins up.", done: n(first), all: first.length, unit: "projects" },
    { to: "python", name: "The bridge", say: "Counting rounds, nested loops, slices and grids: what algorithms are made of.", done: n(bridge), all: bridge.length, unit: "lessons" },
    { to: "python", name: "Objects and classes", say: "Robots built from blueprints: self, parts, parents, and how to design your own.", done: n(objects), all: objects.length, unit: "lessons" },
    { to: "projects", name: "Programs made of objects", say: "A pet, a bank and a rover, each one built from classes you design.", done: n(second), all: second.length, unit: "projects" },
    { to: "dsa", name: "Data structures and algorithms", say: "Watch lists, trees, graphs and sorts move, then solve tasks on real data.", done: TASKS.filter((t) => !courseOf(t.lesson) && state.solved.has(t.id)).length, all: TASKS.filter((t) => !courseOf(t.lesson)).length, unit: "tasks" },
    { to: anyData() ? "data" : "data-start", name: "Data analytics", say: "Real tables on a rack: clean them, group them, join them, draw them.", ...dataPart(0), unit: "lessons" },
    { to: "data", name: "Data projects", say: "Three messy files, three questions, three reports you can stand behind.", ...reportPart(false), unit: "reports" },
    { to: "data", name: "First steps in data science", say: "Samples, a line that predicts, and an honest test of it.", ...dataPart(1), unit: "lessons" },
    { to: "data", name: "Models that learn", say: "Neighbours, trees, alarms and groups. Build each one by hand, then meet scikit-learn.", ...dataPart(2), unit: "lessons" },
    { to: "data", name: "The scikit-learn models", say: "Lines, forests, boosting, words, roads and shadows: play with each model, then learn which one to reach for.", ...dataPart(3), unit: "lessons" },
    { to: "data", name: "Data science projects", say: "Grade coffee, place wells, save a gym's members, catch unfair rents, plan a farm, stop scam messages, lend money, bake bread, make roads safer and sort beans. Then play with each model you made.", ...reportPart(true), unit: "reports" },
  ];
  const here = rows.some((r) => r.done) && rows.find((r) => r.done < r.all); if (here) here.here = true;
  return rows;
};
const reportPart = (sci) => { const list = REPORTS.filter((r) => (r.part === "science") === sci); return { done: list.filter((r) => reportDone(r.id)).length, all: list.length }; };
const dataPart = (n) => { const secs = [...new Set(DATA.map((d) => d.section))], list = DATA.filter((d) => Math.max(0, secs.indexOf(d.section) - secs.length + 4) === n); return { done: list.filter((d) => dataEarned(d.id)).length, all: list.length }; };
const NUMBER = { 3: "Three", 4: "Four", 5: "Five", 6: "Six", 7: "Seven", 8: "Eight" };
const lessonOf = (id) => LESSONS.find((l) => l.id === id);
const COURSE_START = LESSONS.find((l) => l.course).section;
// Where to pick up: the last page they were on, else the first unfinished lesson.
function resumeAt() {
  let id = null; try { id = localStorage.getItem("dsa-bench:last"); } catch {}
  if (id && isData(id)) { const at = id.replace(/-w\d$/, ""), over = dataOf(at) ? dataEarned(at) : at === "data-start" || (at === "chart-lab" ? labDone() : reportDone(at.slice(7))); return over ? dataOnward(at === "data-start" ? "" : at) : { id, title: dataTitle(id) }; }
  const p = id && id.startsWith("project-") && projectOf(id.slice(8)), t = id && TASKS.find((x) => x.id === id), l = id && lessonOf(id.replace(/-practice$/, ""));
  if (p && projectDone(p.id) && PJ.memory[p.id].k < p.steps.length) return onward(id);
  if (p) return { id, title: p.title };
  // a finished lesson leads on, and so does the last one before a stage of projects
  const done = l && l.course && habitEarned(l.id) && (beatsDone(l.id).includes("turn") || (l.section === COURSE_START && fundamentalsDone() && !anyProject()));
  if (done) return onward(l.id);
  if (t || l) return { id, title: (t || l).title };
  if (!COURSE.some((c) => beatsDone(c.id).length)) return null;
  const c = COURSE.find((x) => !habitEarned(x.id));
  return c ? { id: c.id, title: c.title } : onward(COURSE.at(-1).id);
}
function hideHub() { hideHands(); hub.id = null; document.body.classList.remove("hub"); $("hub").hidden = true; cancelAnimationFrame(hub.anim); hub.timers.forEach(clearTimeout); hub.timers = []; hub.till = null; $("hub").innerHTML = ""; }
function showHub(id) {
  hideHub();
  hub.id = id;
  document.body.classList.add("course", "hub");
  $("hub").hidden = false;
  $("hub").innerHTML = { home: homePage, python: pythonPage, projects: projectsPage, dsa: dsaPage, data: dataPage, hands: handsPage, [FIRST]: firstPage }[id]();
  if (id === FIRST) startFirst();
  if (id === "home") startTill();
  if (id === "hands") startHands();
  // Each picture loads as it comes near the screen.
  const near = new IntersectionObserver((seen) => seen.forEach((x) => { if (!x.isIntersecting) return; near.unobserve(x.target); loadRig(x.target.dataset.rig).then((R) => R && x.target.isConnected && drawRest(x.target, R)); }), { rootMargin: "300px" });
  $("hub").querySelectorAll("[data-rig]").forEach((svg) => near.observe(svg));
  $("hub").querySelectorAll("[data-cover]").forEach((svg) => { const v = reportOf(svg.dataset.cover).cover; dataStage(svg, [v]).show(v, { animate: false }); });
  if (!document.body.classList.contains("booting")) window.scrollTo(0, 0);
}
const bar = (done, all) => `<span class="h-bar" aria-hidden="true"><i style="width:${all ? (100 * done) / all : 0}%"></i></span>`;

function homePage() {
  const go = resumeAt(), warmOn = warmLessons().length > 0;
  return `<section class="h-hero"><div class="h-words"><h1>Learn Python by watching it work</h1>
      <p>Every line you write moves a machine. Start from nothing, build ${(NUMBER[PROJECTS.length] || String(PROJECTS.length)).toLowerCase()} real programs, take on algorithms, then use it all to find answers in real data.</p>
      <div class="bar">${go ? `<a class="btn primary" href="#${go.id}">Continue: ${esc(go.title)}</a>` : `<a class="btn primary" href="#${COURSE[0].id}">Start the first lesson</a>`}${warmOn ? `<a class="btn" href="#warmup">Today's warm-up</a>` : `<a class="btn" href="#${go ? "python" : "dsa"}">${go ? "All the lessons" : "I already know Python"}</a>`}</div></div>
    <div class="h-try"><figure class="iso-figure"><div class="iso-plate"><svg class="iso-svg" id="h-till" viewBox="0 0 ${TILL_VIEW}" role="img" aria-label="A shop till. Order something and it adds the price, prints a receipt line and puts the food on a tray."></svg></div></figure>
      <div class="h-order" role="group" aria-label="Order something">${["chai", "samosa", "mandazi"].map((g) => `<button class="btn" data-g="${g}">${g}</button>`).join("")}<button class="btn" data-g="pay">Pay</button></div>
      <ol class="h-code" id="h-code" aria-live="polite"></ol></div></section>
    <section><h2>The path</h2><ol class="h-path">${PATH().map((s) => `<li><a href="#${s.to}"${s.here ? ' aria-current="step"' : ""}><span><strong>${s.name}${s.here ? "<i>You're here</i>" : ""}</strong><em>${s.say}</em></span><span class="h-prog">${s.done} of ${s.all} ${s.unit}${bar(s.done, s.all)}</span></a></li>`).join("")}</ol></section>
    <section><h2>What you'll build</h2>${projectCards(PROJECTS)}</section>
    <section><h2>What you'll find out</h2>${reportCards()}</section>`;
}
const projectCards = (list) => `<div class="h-cards">${list.map((p) => `<a href="#project-${p.id}"><svg class="iso-svg" data-rig="${p.id}" viewBox="0 0 ${TILL_VIEW}" aria-hidden="true"></svg><strong>${esc(p.title)}</strong><em>${esc(p.line)}</em><span class="h-prog">${versionsDone(p.id)} of ${p.steps.length} versions${bar(versionsDone(p.id), p.steps.length)}</span></a>`).join("")}</div>`;
function pythonPage() {
  return `<header class="h-lead"><h1>Python from zero</h1><p>Each lesson has five short steps: feel the problem, be the computer, take it apart, build it, then your turn.</p><p>Stuck on lists, loops, brackets or objects? There's another way in.</p><div class="bar"><a class="btn primary" href="#hands">Do them by hand</a></div></header>${[...new Set(COURSE.map((c) => lessonOf(c.id).section))].map((s) => `<section><h2>${esc(s)}</h2><ul class="h-list">${COURSE.filter((c) => lessonOf(c.id).section === s).map((c) => row(c.id, c.title, say(c.goal), beatsDone(c.id).length, 5, "steps")).join("")}</ul></section>`).join("")}`;
}
const projectsPage = () => `<header class="h-lead"><h1>Projects</h1><p>Write a whole program yourself, one small version at a time. Play it after every change.</p>${anyProject() ? "" : `<div class="bar"><a class="btn primary" href="#${FIRST}">Do the first one together</a></div>`}</header>
  <section><h2>After the fundamentals</h2>${projectCards(PROJECTS.filter((p) => !usesObjects(p)))}</section>
  <section><h2>After objects and classes</h2>${projectCards(PROJECTS.filter(usesObjects))}</section>
  <section><h2>After data analytics</h2>${reportCards(REPORTS.filter((r) => r.part !== "science"))}</section>
  <section><h2>After the model lessons</h2>${reportCards(REPORTS.filter((r) => r.part === "science"))}</section>`;
function dataPage() {
  const go = dataOnward(""), secs = [...new Set(DATA.map((d) => d.section))], list = (s) => `<section><h2>${esc(s.replace(/^Data: /, "").replace(/^./, (c) => c.toUpperCase()))}</h2><ul class="h-list">${DATA.filter((d) => d.section === s).map((d) => row(d.id, d.title, say(d.goal), dataDone(d.id).length, DSTEPS.length, "steps")).join("")}</ul></section>`;
  return `<header class="h-lead"><h1>Data analytics and data science</h1><p>A table is a rack of rows. Clean it, sort it, press it into answers and draw what you found. Every picture here is what real pandas did.</p><div class="bar"><a class="btn primary" href="#${anyData() ? go.id : "data-start"}">${anyData() ? esc(go.label) : "Start here"}</a><a class="btn" href="#chart-lab">Open the chart lab</a></div></header>${secs.slice(0, -3).map(list).join("")}
  <section><h2>Projects</h2>${reportCards(REPORTS.filter((r) => r.part !== "science"))}</section>${secs.slice(-3).map(list).join("")}
  <section><h2>Data science projects</h2>${reportCards(REPORTS.filter((r) => r.part === "science"))}</section>`;
}
function dsaPage() {
  const list = LESSONS.filter((l) => !l.course);
  return `<header class="h-lead"><h1>Data structures and algorithms</h1><p>Step through the code and watch the structure move. Then solve the practice tasks: each has a dataset and tests that check your answer.</p></header>${[...new Set(list.map((l) => l.section))].map((s) => `<section><h2>${esc(s)}</h2><ul class="h-list">${list.filter((l) => l.section === s).map((l) => { const t = tasksOf(l); return row(l.id, l.title, esc(l.big), t.filter((x) => state.solved.has(x.id)).length, t.length, "tasks"); }).join("")}</ul></section>`).join("")}`;
}
const row = (id, title, line, done, all, unit) => `<li><a href="#${id}"><strong>${esc(title)}</strong><em>${line}</em>${all ? `<span class="h-prog">${done === all ? "Done" : `${done} of ${all} ${unit}`}${bar(done, all)}</span>` : ""}</a></li>`;

// ---------- pictures of the finished projects, taken from what the finished programs really say ----------
function drawRest(svg, R) {
  const id = svg.dataset.rig, p = projectOf(id), s = GOALS[id]({ status: "done", events: p.steps.at(-1).sample, ...p.end });
  s.pets?.forEach((x) => (x.food = x.full)); s.accounts?.forEach((x) => (x.balance = x.real)); if (s.track) s.i = s.track.length - 1;
  s.goods?.forEach((g) => (g.a = 1)); s.cards?.forEach((c) => (c.a = 1)); if (id === "guess") s.at ||= 1;
  svg.setAttribute("viewBox", `0 0 ${R.width} ${R.height}`);
  svg.innerHTML = `<g class="col enamel">${R.back}</g><g class="col enamel">${DRAW[id](R, s)}</g>`;
}
// ---------- the till you can order from: each press is four lines of Python, run one after another ----------
const PRICES = { chai: 3, samosa: 2, mandazi: 1 };
function startTill() {
  const t = (hub.till = { goods: [], lines: [], total: 0, drawer: 0, open: 0, shown: "0", paid: false, touched: false });
  tellTill(null, -1);
  $("hub").querySelector(".h-order").addEventListener("click", (e) => { const g = e.target.dataset.g; if (!g) return; t.touched = true; g === "pay" ? payTill() : orderTill(g); });
  loadRig("till").then((R) => { if (hub.till !== t || !R) return; $("h-till").innerHTML = `<g class="col enamel">${R.back}</g><g class="col enamel" id="h-live"></g>`; moveTill(); const asked = window.__order; window.__order = null; if (asked) { t.touched = true; asked === "pay" ? payTill() : orderTill(asked); } else hub.timers.push(setTimeout(() => !t.touched && orderTill("chai"), 1100)); });
}
function tellTill(g, at) {
  const t = hub.till, item = g || "chai", lines = g === "pay"
    ? [["paid = 10", "paid is 10"], ['print("Total:", total)', `prints Total: ${t.total}`], ['print("Change:", paid - total)', `prints Change: ${10 - t.total}`]]
    : [[`item = "${item}"`, `item is "${item}"`], ["price = menu[item]", `price is ${PRICES[item]}`], ["total = total + price", `total is ${t.total}`], ["print(item, price)", `prints ${item} ${PRICES[item]}`]];
  $("h-code").innerHTML = lines.map(([c, now], i) => `<li${i === at ? ' class="on"' : ""}><code>${paint(c)}</code><span>${i <= at ? now : ""}</span></li>`).join("");
}
function playTill(g, acts) {
  hub.timers.forEach(clearTimeout); hub.timers = [];
  acts.forEach((act, i) => { const go = () => { act?.(); tellTill(g, i); moveTill(); }; i && !still.matches ? hub.timers.push(setTimeout(go, i * 520)) : go(); });
}
function finishTill() { const t = hub.till; if (t.rest) { const r = t.rest; t.rest = null; r(); } }
function orderTill(g) {
  const t = hub.till; finishTill();
  if (t.paid || t.goods.length === 8 || t.total + PRICES[g] > 10) Object.assign(t, { goods: [], lines: [], total: 0, open: 0, shown: "0", paid: false });
  // A quick second press must not lose the first order's receipt line.
  let printed = false; const print = () => { if (!printed) { printed = true; t.lines.push(`${g} ${PRICES[g]}`); t.rest = null; } };
  t.total += PRICES[g]; t.goods.push({ name: g, a: 0 }); t.rest = print;
  playTill(g, [null, () => (t.shown = String(PRICES[g])), () => (t.shown = String(t.total)), print]);
}
function payTill() {
  const t = hub.till; if (t.paid) return; if (!t.goods.length) { orderTill("chai"); return; }
  finishTill(); t.paid = true;
  playTill("pay", [null, () => { t.lines.push(`Total: ${t.total}`); t.shown = String(t.total); }, () => { t.lines.push(`Change: ${10 - t.total}`); t.shown = String(10 - t.total); t.open = 1; }]);
}
function moveTill() {
  const t = hub.till, R = PJ.rigs && PJ.rigs.till; if (!t || !R || !$("h-live")) return;
  cancelAnimationFrame(hub.anim); let last = performance.now();
  const step = (now) => {
    if (hub.till !== t || !$("h-live")) return;
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now; let busy = false;
    const go = (a, b, rate) => { if (still.matches || Math.abs(a - b) < 0.004) return b; busy = true; return a + (b - a) * (1 - Math.exp(-dt * rate)); };
    t.drawer = go(t.drawer, t.open, 6); t.goods.forEach((g) => (g.a = go(g.a, 1, 7)));
    $("h-live").innerHTML = drawTill(R, { drawer: t.drawer, shown: t.shown, fresh: t.lines.length > 0, lines: t.lines, goods: t.goods });
    if (busy) hub.anim = requestAnimationFrame(step);
  };
  step(last);
}

// ---------- the top bar ----------
function markTabs() {
  const at = (hub.id === FIRST ? "projects" : hub.id === "hands" ? "python" : hub.id) || (warm.open ? "warmup" : DT.open ? "data" : PJ.open ? "projects" : state.lesson.course ? "python" : "dsa");
  document.querySelectorAll("#tabs a").forEach((a) => { a.dataset.tab === at ? a.setAttribute("aria-current", hub.id ? "page" : "true") : a.removeAttribute("aria-current"); });
  const tabs = $("tabs"), on = tabs.querySelector("[aria-current]"); if (on && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = on.offsetLeft - tabs.offsetLeft - 90;
  if (!hub.id && !warm.open) try { queueMicrotask(() => { const r = resumeAt(); if (r) localStorage.setItem("dsa-bench:resume", JSON.stringify({ ...r, warm: warmLessons().length > 0 })); }); localStorage.setItem("dsa-bench:last", DT.open ? DT.at : PJ.open ? "project-" + PJ.id : state.inCourse ? state.lesson.id : docId()); } catch {}
}
