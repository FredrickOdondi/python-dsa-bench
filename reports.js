// The data projects: a report written one finding at a time, like a notebook whose best parts get pinned to a page.
// Inlined after data.js.
// Each science project comes as soon as its last lesson is done.
const AFTER = { "ds-scale": "coffee", "ds-groups": "wells", "ds-kit": "members", "ds-forest": "rent", "ds-search": "crops", "ds-words": "scam", "ds-sure": "loans", "ds-boost": "bread", "ds-reach": "blackspots", "ds-which": "beans" };
const DPATH = () => {
  const secs = [...new Set(DATA.map((d) => d.section))], sci = DATA.filter((d) => d.section === secs.at(-3)), models = DATA.filter((d) => secs.slice(-2).includes(d.section)), rest = DATA.filter((d) => !sci.includes(d) && !models.includes(d));
  const learn = (list) => list.map((d) => ({ id: d.id, title: d.title, done: dataEarned(d.id) })), work = (id) => { const r = reportOf(id); return { id: "report-" + id, title: r.title, project: true, done: reportDone(id) }; };
  return [...learn(rest), { id: "chart-lab", title: "The chart lab", lab: true, done: labDone() }, work("market"), work("trips"), ...learn(sci), work("soda"), ...models.flatMap((d) => [...learn([d]), ...[AFTER[d.id] || []].flat().map(work)])];
};
const reportMemory = (id) => (DT.memory.reports[id] ||= { k: 0, done: [], code: {} });
const cellsDone = (id) => (DT.memory.reports[id] ? DT.memory.reports[id].done.length : 0), reportDone = (id) => cellsDone(id) === reportOf(id).steps.length;
const anyData = () => DATA.some((d) => dataDone(d.id).length) || REPORTS.some((r) => cellsDone(r.id)) || DT.memory.lab.length > 0;
function dataOnward(id) {
  const all = DPATH(), n = all.findIndex((x) => x.id === id), next = all.slice(n + 1).find((x) => !x.done) || all.find((x) => !x.done && x.id !== id);
  if (!next) return { id: "data", title: "Data", label: "See everything you've done" };
  return { ...next, label: next.lab ? "Open the chart lab" : next.project ? `Next project: ${next.title}` : `Next lesson: ${next.title}` };
}
// Cells run together, top to bottom. A new cell that draws gets a clean chart.
const joinCells = (cells) => cells.reduce((all, c) => all + (all && /\bplt\.(?!figure)\w+\(/.test(all) ? "plt.figure()\n" : "") + c.replace(/\s+$/, "") + "\n", "");
const cellCode = (R, k) => { const M = reportMemory(R.id); return M.done.includes(k) && M.code[k] ? M.code[k] : R.steps[k].solution; };

function reportPage(id) {
  DT.keys = null; $("data").dataset.step = "report"; const R = reportOf(id), M = reportMemory(id);
  $("data").innerHTML = `<header id="d-head"><h2>${esc(R.title)}</h2></header><div class="d-steps" id="r-steps" role="group" aria-label="Steps of this report"></div><div id="d-body"></div>`;
  openCell(R, Math.min(M.k, R.steps.length));
}
function openCell(R, k) {
  halt(); const M = reportMemory(R.id), n = R.steps.length, s = R.steps[k]; M.k = k; saveData();
  tutorBack();
  $("r-steps").innerHTML = R.steps.map((x, i) => `<button data-k="${i}"${i === k ? ' aria-current="step"' : ""}${M.done.includes(i) ? " data-done" : ""} aria-label="Step ${i + 1}: ${esc(x.title)}${M.done.includes(i) ? ", done" : ""}"><b>${M.done.includes(i) ? "✓" : i + 1}</b><span>${esc(x.title)}</span></button>`).join("") + `<button class="own" data-k="${n}"${k === n ? ' aria-current="step"' : ""}><b>${reportDone(R.id) ? "★" : "☆"}</b><span>The report</span></button>`;
  $("r-steps").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => openCell(R, +b.dataset.k)));
  const on = $("r-steps").querySelector("[aria-current]"); if (on) $("r-steps").scrollLeft = Math.max(0, on.offsetLeft - $("r-steps").offsetLeft - 60);
  if (!s) return finishedReport(R);
  const past = R.steps.slice(0, k).map((_, i) => cellCode(R, i)), lent = R.steps.slice(0, k).some((_, i) => !M.done.includes(i)), draws = s.chart, first = s.starter || "", before = k ? joinCells([...past, "#"]).replace(/#\n$/, "") : "", box = $("d-body");
  box.innerHTML = `<div class="d-two"><div class="d-left">
      <p class="c-count">Step ${k + 1} of ${n}</p><h3>${esc(s.title)}</h3>${k === 0 ? `<p class="c-say">${say(R.brief)}</p><table class="r-cols"><caption>What's in <code>${esc(R.file)}</code></caption>${R.cols.map(([c, t]) => `<tr><th><code>${esc(c)}</code></th><td>${say(t)}</td></tr>`).join("")}</table>` : ""}<p class="c-say">${say(s.say)}</p>
      ${k ? `<details class="r-before"><summary>Your code so far</summary>${lent ? `<p class="c-say">You skipped ahead, so the missing cells use a working version.</p>` : ""}${codeBlock(past.join("\n\n"))}</details>` : ""}${editorHtml()}
      <div class="p-help"><details><summary>Give me a nudge</summary><p class="c-say">${say(s.nudge)}</p></details><details><summary>Show me the shape</summary>${codeBlock(s.shape)}</details><details><summary>Show me one way to write it</summary><p class="c-say">Read it, close it, then write it yourself.</p>${codeBlock(s.solution)}</details></div>
      <p class="p-uses">The lesson that helps: <a href="#${s.uses}">${esc(dataOf(s.uses).title)}</a></p><div id="d-tutor"></div></div>
    <div class="d-right">${stageHtml()}<div id="d-list"></div><div id="d-under"></div>${boardHtml(R)}</div></div>`;
  const prev = k ? R.steps[k - 1].view : null, T = (DT.stage = stageIn(box, prev ? [prev] : [])); if (prev) T.show(prev, { animate: false }); else T.show(null);
  drawPins(box);
  dataEditor({ code: M.code[k] ?? first, first, before, chart: draws, box, file: `${R.id}.py`, keep: (c) => { if (c === first) delete M.code[k]; else M.code[k] = c; saveData(); }, want: () => s.want, found: s.find,
    context: () => ({ lesson: { title: `Data project: ${R.title}`, note: R.brief }, task: { title: s.title, level: `step ${k + 1} of ${n}`, prompt: s.say, fn: s.var ? `the name ${s.var}` : "a chart", data: `${R.file}: ${R.cols.map((c) => c[0]).join(", ")}` } }),
    won: () => {
      const fresh = !M.done.includes(k); if (fresh) M.done.push(k); saveData(); renderNav(); markNav();
      $("r-steps").children[k].dataset.done = ""; $("r-steps").children[k].firstElementChild.textContent = "✓";
      box.querySelector(".r-board").outerHTML = boardHtml(R, fresh ? k : -1); drawPins(box);
      const go = document.createElement("div"); go.className = "bar r-go"; go.innerHTML = `<button class="btn primary">${k + 1 < n ? `Next: ${esc(R.steps[k + 1].title)}` : "Read the finished report"}</button>`; go.firstChild.addEventListener("click", () => { openCell(R, k + 1); window.scrollTo({ top: 0 }); }); $("d-result").appendChild(go); go.firstChild.focus({ preventScroll: true });
      if (fresh && reportDone(R.id)) { const on = dataOnward("report-" + R.id); later(() => openParty({ head: "Report finished", title: R.title, count: `${n} findings, each one checked against the data.`, next: "", act: () => { openCell(R, n); window.scrollTo({ top: 0 }); }, label: "Read your report", stay: "Stay here" }), 1600); }
    } });
}
// The page the findings are pinned to.
function boardHtml(R, fresh = -1) {
  const M = reportMemory(R.id), got = R.steps.map((s, i) => [s, i]).filter(([, i]) => M.done.includes(i));
  return `<section class="r-board"><h4>${esc(R.title)}</h4>${got.length ? got.map(([s, i]) => pinHtml(R, s, i, i === fresh)).join("") : `<p class="r-none">Your findings will be pinned here as you prove them.</p>`}</section>`;
}
const pinHtml = (R, s, i, fresh) => `<div class="r-pin"${fresh ? " data-fresh" : ""}>${s.chart ? `<svg class="iso-svg" data-pin="${R.id}:${i}" role="img" aria-label="${esc(s.find)}"></svg>` : ""}<p>${esc(s.find)}</p></div>`;
function drawPins(root) { root.querySelectorAll("[data-pin]").forEach((svg) => { const [id, i] = svg.dataset.pin.split(":"), v = reportOf(id).steps[+i].view; dataStage(svg, [v]).show(v, { animate: false }); }); }
function finishedReport(R) {
  const M = reportMemory(R.id), all = reportDone(R.id), next = dataOnward("report-" + R.id), left = R.steps.findIndex((_, i) => !M.done.includes(i));
  const toy = TRY[R.id] && all ? `<section class="r-try"><h3>Your model, working</h3><div id="r-try"></div></section>` : "";
  $("d-body").innerHTML = `${toy}<div class="r-final">${toy ? "<h3>The report</h3>" : ""}${all ? "" : `<p class="c-say">${R.steps.length - M.done.length} ${R.steps.length - M.done.length === 1 ? "finding is" : "findings are"} still missing.${TRY[R.id] ? " When they're all here, your model turns up on this page as a machine you can play with." : ""}</p><div class="bar"><button class="btn primary" id="r-left">Go to: ${esc(R.steps[left].title)}</button></div>`}${boardHtml(R)}
    <div class="bar"><button class="btn" id="r-code">Save the code</button>${[R.file, R.more].filter(Boolean).map((f) => `<button class="btn" data-save="${f}">Save ${esc(f)}</button>`).join("")}<a class="btn primary" href="#${next.id}">${esc(next.label)}</a></div>
    <p class="p-uses">Keep the files in one folder and it runs on your own computer too: <code>python3 ${esc(R.id)}.py</code></p>
    <h3>Take it further</h3><p class="c-say">No check here. Open the last step, change the code and see what you find. Ask your own question of this data, or open it in the <a href="#chart-lab">chart lab</a>.</p></div>`;
  drawPins($("d-body")); $("r-left")?.addEventListener("click", () => openCell(R, left));
  const save = (name, text) => { const url = URL.createObjectURL(new Blob([text], { type: "text/plain" })), a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); };
  $("r-code").addEventListener("click", () => save(`${R.id}.py`, joinCells(R.steps.map((_, i) => cellCode(R, i))) + "plt.show()\n")); $("d-body").querySelectorAll("[data-save]").forEach((b) => b.addEventListener("click", () => save(b.dataset.save, DFILES[b.dataset.save])));
  if ($("r-try")) TRY[R.id](R, $("r-try"));
}
const reportCards = (list = REPORTS) => `<div class="h-cards">${list.map((r) => `<a href="#report-${r.id}"><svg class="iso-svg" data-cover="${r.id}" viewBox="0 0 ${DS.w} ${DS.h}" aria-hidden="true"></svg><strong>${esc(r.title)}</strong><em>${esc(r.line)}</em><span class="h-prog">${cellsDone(r.id)} of ${r.steps.length} findings${bar(cellsDone(r.id), r.steps.length)}</span></a>`).join("")}</div>`;
