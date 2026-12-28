// The writing desk around every Python editor: a gliding caret with a soft light, sparks in the colour of what you type,
// finished lines that lock in, a plain-English check of the line you just left, optional key sounds, and full screen.
// Inlined before editor.js.
const desk = { effects: !still.matches, sound: false, audio: null, all: new Set() };
try { const s = JSON.parse(localStorage.getItem("dsa-bench:desk") || "{}"); if ("effects" in s) desk.effects = !!s.effects; desk.sound = !!s.sound; } catch {}
const saveDesk = () => { try { localStorage.setItem("dsa-bench:desk", JSON.stringify({ effects: desk.effects, sound: desk.sound })); } catch {} };
const fxOn = () => desk.effects && !still.matches;

// ---------- sounds, made on the spot: a soft key, a deeper Enter, two notes for a win ----------
function audio() {
  if (!desk.audio) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; desk.audio = new A(); }
  if (desk.audio.state === "suspended") desk.audio.resume().catch(() => {});
  return desk.audio;
}
function tone(at, from, to, long, loud, type = "sine") {
  const a = desk.audio, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + long);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + long);
  o.connect(g).connect(a.destination); o.start(at); o.stop(at + long + 0.02);
}
function deskSound(kind) {
  if (!desk.sound || !audio()) return;
  const a = desk.audio, t = a.currentTime, r = 0.94 + Math.random() * 0.12;
  if (kind === "win") { [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.09, f, f, 0.32, 0.07, "triangle")); return; }
  if (kind === "bad") { tone(t, 196, 150, 0.22, 0.06, "triangle"); return; }
  const [low, len, loud] = kind === "enter" ? [150, 0.09, 0.16] : kind === "space" ? [190, 0.06, 0.1] : kind === "delete" ? [330, 0.04, 0.06] : [250, 0.05, 0.09];
  tone(t, low * r, low * r * 0.6, len, loud);
  const n = Math.floor(a.sampleRate * 0.018), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; f.type = "bandpass"; f.frequency.value = (kind === "enter" ? 1500 : 2600) * r; g.gain.value = loud * 0.9;
  s.connect(f).connect(g).connect(a.destination); s.start(t);
}

// ---------- what's wrong with this line, in plain words. Only things we can be sure about. ----------
function lineTrouble(cm, n) {
  const toks = cm.getLineTokens(n), code = toks.map((t) => (/comment/.test(t.type || "") ? "" : /string/.test(t.type || "") ? "_".repeat(t.string.length) : t.string)).join("").trimEnd();
  const bare = code.trim();
  if (!bare) return null;
  let depth = 0, colon = false, single = -1;
  for (let i = 0; i < bare.length; i++) {
    const c = bare[i];
    if ("([{".includes(c)) depth++; else if (")]}".includes(c)) depth--;
    else if (depth === 0 && c === ":" && bare[i + 1] !== "=") colon = true;
    else if (depth === 0 && !colon && c === "=" && bare[i + 1] !== "=" && !"=!<>:+-*/%&|^".includes(bare[i - 1] || " ")) single = i;
  }
  const word = (bare.match(/^(if|elif|else|for|while|def|class|try|except|finally|with)\b/) || [])[1];
  if (word && depth === 0 && !/\\$/.test(bare)) {
    if (/^(if|elif|while)$/.test(word) && single > 0) return `To compare, use == (two signs). One = ties a name to a value.`;
    if (!colon) return `A line that starts with ${word} needs a : at the end.`;
    if (/^(if|elif|for|while|def|class|with)$/.test(word) && new RegExp(`^${word}\\s*:$`).test(bare)) return `${word} needs something between it and the colon.`;
  }
  return null;
}
const balanced = (text) => { let d = 0; for (const c of text) { if ("([{".includes(c)) d++; if (")]}".includes(c)) d--; } return d === 0; };

// ---------- the desk ----------
function livenEditor(cm, fileName) {
  const wrap = cm.getWrapperElement(), frame = wrap.parentNode, typing = cm.getOption("inputStyle") === "textarea";
  const D = { cm, frame, heat: 0, timer: 0, marks: [], sparks: 0 };
  cm.desk = D; desk.all.add(D);
  frame.classList.add("desk");
  const head = document.createElement("div"), foot = document.createElement("button"), air = document.createElement("div"), caret = document.createElement("i");
  head.className = "desk-head";
  head.innerHTML = `<span class="desk-file"></span><span class="desk-tools"><button data-t="effects" title="Sparks, glow and the gliding cursor">Effects</button><button data-t="sound" title="Soft key sounds">Sound</button><button data-t="full">Full screen</button></span>`;
  foot.className = "desk-foot"; foot.type = "button"; foot.setAttribute("aria-live", "polite");
  air.className = "desk-air"; air.setAttribute("aria-hidden", "true");
  frame.insertBefore(head, frame.firstChild); frame.append(foot, air);
  caret.className = "desk-caret"; caret.setAttribute("aria-hidden", "true");
  if (typing) { wrap.querySelector(".CodeMirror-cursors").parentNode.appendChild(caret); wrap.classList.add("own-caret"); }
  const name = () => { head.firstChild.textContent = fileName(); };
  D.label = () => {
    frame.toggleAttribute("data-fx", fxOn());
    head.querySelectorAll("button").forEach((b) => { const on = b.dataset.t === "effects" ? fxOn() : b.dataset.t === "sound" ? desk.sound : document.body.classList.contains("wide"); b.setAttribute("aria-pressed", String(on)); if (b.dataset.t === "full") b.textContent = on ? "Leave full screen" : "Full screen"; });
  };
  head.addEventListener("click", (e) => {
    const t = e.target.dataset.t;
    if (t === "effects") desk.effects = !desk.effects;
    if (t === "sound") { desk.sound = !desk.sound; if (desk.sound) deskSound("enter"); }
    if (t === "full") { setWide(!document.body.classList.contains("wide")); cm.focus(); return; }
    if (t) { saveDesk(); desk.all.forEach((d) => d.label()); }
  });
  cm.addOverlay({ token(s) { const c = s.next(); return c === "[" || c === "]" ? "br-s" : c === "{" || c === "}" ? "br-c" : c === "(" || c === ")" ? "br-r" : null; } });
  // Indent guides: one faint rule per four spaces, so the shape of the program shows.
  cm.addOverlay({ token(s) { if (s.pos % 4 === 0 && !s.string.slice(0, s.pos).trim() && s.match("    ", true) && s.string.slice(s.pos).trim()) return "guide" + ((s.pos / 4 - 1) % 4); s.skipToEnd(); return null; } });

  D.follow = () => {
    const at = cm.cursorCoords(null, "window"), box = wrap.getBoundingClientRect();
    wrap.style.setProperty("--cx", `${at.left - box.left}px`); wrap.style.setProperty("--cy", `${(at.top + at.bottom) / 2 - box.top}px`);
    if (!typing) return;
    const p = cm.cursorCoords(null, "div"), off = wrap.querySelector(".CodeMirror-cursors").parentNode, base = off.getBoundingClientRect();
    caret.style.transform = `translate(${at.left - base.left}px,${at.top - base.top}px)`; caret.style.height = `${p.bottom - p.top}px`;
    caret.hidden = cm.somethingSelected();
    caret.classList.remove("blink"); void caret.offsetWidth; caret.classList.add("blink");
  };
  const spark = (kind, many) => {
    if (!fxOn() || D.sparks > 40) return;
    const at = cm.cursorCoords(null, "window"), box = frame.getBoundingClientRect(), x = at.left - box.left, y = (at.top + at.bottom) / 2 - box.top;
    for (let i = 0; i < many; i++) {
      const el = document.createElement("i"), turn = Math.random() * Math.PI * 2, far = 14 + Math.random() * 26;
      el.dataset.k = kind; el.style.left = `${x}px`; el.style.top = `${y}px`; air.appendChild(el); D.sparks++;
      el.animate([{ transform: "translate(-50%,-50%) scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(turn) * far}px,${Math.sin(turn) * far - 10}px) scale(.2)`, opacity: 0 }], { duration: 380 + Math.random() * 260, easing: "cubic-bezier(.1,.7,.3,1)" }).onfinish = () => { el.remove(); D.sparks--; };
    }
  };
  const kindAt = (pos) => { const t = (cm.getTokenAt(pos).type || ""); return /string/.test(t) ? "string" : /number/.test(t) ? "number" : /keyword|operator/.test(t) ? "keyword" : /builtin/.test(t) ? "builtin" : /comment/.test(t) ? "comment" : "name"; };
  const flash = (line, cls, ms) => { const h = cm.getLineHandle(line); if (!h) return; cm.addLineClass(h, "background", cls); setTimeout(() => cm.removeLineClass(h, "background", cls), ms); };
  const warm = () => {
    D.heat = Math.min(1, D.heat + 0.045);
    if (!D.timer) D.timer = setInterval(() => { D.heat = Math.max(0, D.heat - 0.012); frame.style.setProperty("--heat", fxOn() ? D.heat.toFixed(3) : 0); if (!D.heat || !frame.isConnected) { clearInterval(D.timer); D.timer = 0; } }, 90);
  };
  cm.on("changes", (_, list) => {
    name();
    const c = list.find((x) => /^\+(input|delete)/.test(x.origin || ""));
    if (c) {
      const text = c.text.join("\n"), pos = cm.getCursor();
      deskSound(c.origin === "+delete" ? "delete" : c.text.length > 1 ? "enter" : text === " " ? "space" : "key");
      if (c.origin === "+input") {
        warm();
        if (c.text.length > 1) {
          const n = c.from.line, line = cm.getLine(n) || "";
          if (fxOn() && line.trim() && balanced(line.replace(/(["']).*?\1/g, "")) && !lineTrouble(cm, n) && !namesIn(cm).some((r) => r.line === n && r.good === false)) flash(n, "cm-land", 700);
        } else if (/[)\]}]$/.test(text) && pos.ch) {
          const m = cm.findMatchingBracket({ line: pos.line, ch: pos.ch });
          if (fxOn() && m && m.match) for (const p of [m.from, m.to]) { const k = cm.markText(p, { line: p.line, ch: p.ch + 1 }, { className: "cm-lock" }); setTimeout(() => k.clear(), 520); }
          spark("lock", 5);
        } else if (text.trim()) spark(kindAt(pos), 3);
      }
    }
    clearTimeout(D.look); D.look = setTimeout(D.read, 30);
  });
  D.read = () => {
    if (!frame.isConnected) { desk.all.delete(D); return; }
    D.marks.forEach((h) => cm.removeLineClass(h, "gutter", "cm-trouble")); D.marks = [];
    const at = cm.hasFocus() ? cm.getCursor() : null, here = at ? at.line : -1, total = cm.lineCount(), bad = new Map(), was = D.wrong || new Set();
    D.wrong = new Set();
    // a program to mend: the learner looks first, and the editor helps once something has been changed
    const hush = state.cm === cm && state.task?.bad && cm.getValue() === state.task.starter ? state.task.bad : 0;
    // names glow as they're typed: green for a good one, red for a wrong one, nothing while a word is still growing
    cm.operation(() => {
      (D.names || []).forEach((m) => m.clear()); D.names = [];
      // brackets: blue for square, pink for curly, yellow for round, and red for one that can't be right
      if (total <= 400 && !hush) for (const r of bracketsIn(cm)) {
        const id = `${r.line}:${r.from}b`; D.wrong.add(id); if (!bad.has(r.line)) bad.set(r.line, r.why);
        for (const h of [r, r.shut]) if (h) D.names.push(cm.markText({ line: h.line, ch: h.from }, { line: h.line, ch: h.to }, { className: was.has(id) ? "cm-wrong" : "cm-wrong cm-fresh", title: r.why.replaceAll("`", "") }));
      }
      if (total <= 400 && !hush) for (const r of namesIn(cm, at)) {
        if (r.good === null || r.built) continue;
        const id = `${r.line}:${r.text}`, plain = r.good ? "" : r.why.replaceAll("`", "");
        if (!r.good) { D.wrong.add(id); if (!bad.has(r.line)) bad.set(r.line, r.why); }
        D.names.push(cm.markText({ line: r.line, ch: r.from }, { line: r.line, ch: r.to }, { className: r.good ? "cm-ok" : was.has(id) ? "cm-wrong" : "cm-wrong cm-fresh", title: r.good ? undefined : plain }));
      }
    });
    let first = null, real = 0;
    if (total <= 400) for (let n = 0; n < total; n++) {
      if (cm.getLine(n).replace(/#.*/, "").trim()) real++;
      const why = (n === here ? null : lineTrouble(cm, n)) || bad.get(n); // the line you're on is only told about names
      if (why) { D.marks.push(cm.addLineClass(n, "gutter", "cm-trouble")); first ||= { n, why }; }
    }
    D.first = first;
    foot.toggleAttribute("data-bad", !!first); foot.disabled = !first; foot.hidden = !real;
    const tip = !first && !hush && at && total <= 400 ? bracketTip(cm.getValue(), at) : null; foot.toggleAttribute("data-tip", !!tip);
    const text = tip ? esc(tip).replace(/`([^`]+)`/g, (_, c) => `<code${/^[[{(] [\]})]$/.test(c) ? ` data-b="${c.replace(" ", "")}"` : ""}>${c}</code>`) : first ? `Line ${first.n + (cm.getOption("firstLineNumber") || 1)}: ${esc(first.why).replace(/`([^`]+)`/g, "<code>$1</code>")}` : hush ? `${hush === 1 ? "One pair of brackets is" : "Two pairs of brackets are"} wrong. Can you spot ${hush === 1 ? "it" : "them"}?` : "No slips spotted so far";
    if (text !== D.said) foot.innerHTML = D.said = text;
  };
  foot.addEventListener("click", () => { if (D.first) { cm.setCursor({ line: D.first.n, ch: 999 }); cm.focus(); } });
  cm.on("cursorActivity", () => { D.follow(); const l = cm.getCursor().line; D.line = l; clearTimeout(D.look); D.look = setTimeout(D.read, 60); });
  cm.on("refresh", D.follow); cm.on("scroll", D.follow); cm.on("blur", () => { frame.removeAttribute("data-on"); D.read(); }); cm.on("focus", () => { frame.setAttribute("data-on", ""); D.follow(); });
  D.name = name;
  name(); D.label(); D.read(); D.follow();
}
// A light runs down the code when it's sent to Python; the edge answers green or red.
function deskRun(cm) {
  const f = cm && cm.desk && cm.desk.frame;
  if (!f || !fxOn()) return;
  const bar = document.createElement("b"); f.querySelector(".desk-air").appendChild(bar);
  bar.animate([{ transform: "translateY(-60px)", opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translateY(${f.clientHeight}px)`, opacity: 0.2 }], { duration: 650, easing: "ease-in" }).onfinish = () => bar.remove();
}
function deskMood(cm, good) {
  deskSound(good ? "win" : "bad");
  const f = cm && cm.desk && cm.desk.frame;
  if (!f) return;
  f.removeAttribute("data-mood"); void f.offsetWidth; f.dataset.mood = good ? "good" : "bad";
  setTimeout(() => f.removeAttribute("data-mood"), 1300);
}
// The code font arrives after the first paint; measure again so the cursor sits exactly on the letters.
document.fonts?.ready.then(() => document.fonts.load('15px "JetBrains Mono"')).then(() => document.querySelectorAll(".CodeMirror").forEach((e) => e.CodeMirror.refresh())).catch(() => {});
