// The full lesson article under the instruments: idea, steps, what to watch, complexity, mistakes, uses, Python tips, quiz.
// Only function declarations here: app.js calls renderLessonBody during start-up, before this file's lines run.
function inlineMd(text) {
  return esc(text).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
}
function renderLessonBody(lesson) {
  const box = $("lesson-body");
  const n = lesson.notes;
  if (!n) { box.innerHTML = ""; return; }
  const list = (items, tag = "ul") => `<${tag}>${items.map((t) => `<li>${inlineMd(t)}</li>`).join("")}</${tag}>`;
  const parts = [];
  parts.push(`<section><h3>The idea</h3>${n.idea.map((p) => `<p>${inlineMd(p)}</p>`).join("")}</section>`);
  if (n.steps && n.steps.length) parts.push(`<section><h3>Step by step</h3>${list(n.steps, "ol")}</section>`);
  if (n.watch && n.watch.length) parts.push(`<section class="watch"><h3>What to watch on the machine</h3>${list(n.watch)}<p class="tip">Step with ◀ ▶ (or the arrow keys) and keep your eye on these.</p></section>`);
  if (n.complexity && n.complexity.length) parts.push(`<section><h3>Cost</h3><table class="cx"><thead><tr><th>Operation</th><th>Time</th><th>Note</th></tr></thead><tbody>${n.complexity.map(([op, t, note]) => `<tr><td>${inlineMd(op)}</td><td><b>${esc(t)}</b></td><td>${inlineMd(note || "")}</td></tr>`).join("")}</tbody></table></section>`);
  if (n.pitfalls && n.pitfalls.length) parts.push(`<section class="pit"><h3>Common mistakes</h3>${list(n.pitfalls)}</section>`);
  if (n.use && n.use.length) parts.push(`<section><h3>When to use it</h3>${list(n.use)}</section>`);
  if (n.tips && n.tips.length) parts.push(`<section><h3>Python tips</h3>${n.tips.map(([t, code]) => `<p>${inlineMd(t)}</p>${code ? `<pre><code>${esc(code)}</code></pre>` : ""}`).join("")}</section>`);
  if (n.quiz && n.quiz.length) parts.push(`<section class="quiz"><h3>Check yourself</h3>${n.quiz.map((q, k) => `<div class="q" data-k="${k}"><p class="qq">${k + 1}. ${inlineMd(q.q)}</p><div class="opts">${q.options.map((o, i) => `<button class="opt" data-i="${i}">${inlineMd(o)}</button>`).join("")}</div><p class="why" hidden></p></div>`).join("")}</section>`);
  const practice = tasksOf(lesson);
  if (practice.length) parts.push(`<section class="next"><h3>Practise it</h3><p>${practice.length} tasks with real datasets are waiting on the Practice tab.</p><a class="btn primary" href="#${lesson.id}-practice">Go to practice</a></section>`);
  box.innerHTML = parts.join("");
  box.querySelectorAll(".q").forEach((qEl) => {
    const q = n.quiz[+qEl.dataset.k];
    qEl.querySelectorAll(".opt").forEach((b) => b.addEventListener("click", () => {
      const right = +b.dataset.i === q.answer;
      qEl.querySelectorAll(".opt").forEach((o) => { o.disabled = true; if (+o.dataset.i === q.answer) o.dataset.state = "right"; });
      if (!right) b.dataset.state = "wrong";
      const why = qEl.querySelector(".why");
      why.hidden = false;
      why.innerHTML = `<b>${right ? "Correct." : "Not quite."}</b> ${inlineMd(q.why)}`;
    }));
  });
}
