// "Do it by hand": the cheat codes. Inlined after hands-brackets.js; what they say is in hands-codes.js, the machines in hands-bench.js.
const ccName = (k) => (k ? `<code data-k="${k}">${k}</code>` : "Nothing"), CC_ALOUD = { "=": "One equals sign", "==": "Two equals signs", ":": "A colon", "": "Nothing" };
const ccButton = (k) => `<button class="btn hd-br" data-a="cc" data-v="${k}" aria-label="${CC_ALOUD[k] ?? k}">${ccName(k)}</button>`;
const ccGo = (text, f) => { $("hd-next").innerHTML = `<button class="btn primary" id="hd-go">${text}</button>`; $("hd-go").addEventListener("click", f); $("hd-go").focus({ preventScroll: true }); };
// The program with what's been chosen so far. at: the place being asked about; wrong: what was just tried there.
function ccLines(code, picks, { at = -1, wrong = null, head = [], tap = null, held = [], on = 0 } = {}) {
  let n = 0; const rows = code.map((line) => line.split("□").map((bit, i, all) => { if (i === all.length - 1) return paint(bit); const k = n++, v = k === at ? wrong : picks[k]; return paint(bit) + (k === at && wrong === null ? `<i class="br hole">?</i>` : v === undefined ? `<i class="br later">·</i>` : v || k === at ? `<i class="br${k === at ? " bad" : ""}" data-k="${v}">${v || " "}</i>` : ""); }).join(""));
  $("hd-lines").innerHTML = [...head.map((l) => paint(l)), ...rows].map((h, i) => { const own = i - head.length + 1, inner = `<b>${i + 1}</b><code>${h || " "}</code>`; return `<li${on === i + 1 ? ' data-on=""' : i < head.length ? ' data-past=""' : held.includes(own) ? ' data-held=""' : ""}>${tap && own > 0 && code[own - 1].trim() ? `<button data-line="${own}" aria-label="Line ${i + 1}: ${esc(putPicks([code[own - 1]], picks)[0].trim())}"${held.includes(own) ? ' aria-pressed="true"' : ""}>${inner}</button>` : inner}</li>`; }).join("");
  if (tap) $("hd-lines").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => tap(+b.dataset.line)));
  const box = $("hd-lines"); if (head.length) box.scrollTop = box.scrollHeight;
}

function ccEqRound() {
  const T = tieStage($("hd-svg")); let k = 0, picks = [], busy = false, before = [], tags = {};
  hdText("One `=` is an order: tie this name to that thing. Two of them, `==`, are a question: are these the same?", "The names hang on the rail. The scale is for questions.");
  const c = () => EQ_ASKS[k], begin = () => { picks = []; busy = false; $("hd-next").innerHTML = ""; hdTell(""); hdPaper([]); T.set({ tags }); draw(); };
  const draw = (wrong = null) => { const at = picks.length; hdAsk(c().say[at]); ccLines(c().code, picks, { at, wrong, head: before }); hdButtons(`<div class="hd-row">${EQ_KEYS.map(ccButton).join("")}</div><p class="hd-count">${k + 1} of ${EQ_ASKS.length}</p>`, (_, v) => pick(v)); };
  const pick = (v) => {
    if (busy) return; const t = c(), at = picks.length;
    if (v !== t.want[at]) { const [err, why] = t.no[at][v]; draw(v); pySays(err === "quiet" ? "" : err); T.set(err !== "quiet" ? { tags } : t.oopsTags ? { tags: t.oopsTags } : { tags, weigh: t.oops }); hdTell(why, false); $("hd-ctl").querySelector(`[data-v="${v}"]`)?.focus({ preventScroll: true }); return; }
    picks.push(v); pySays(""); if (picks.length < t.want.length) { draw(); T.set({ tags }); hdTell(t.yes[at], true); $("hd-ctl").querySelector("button")?.focus({ preventScroll: true }); return; }
    busy = true; const lines = putPicks(t.code, picks); hdLabel("The program so far"); ccLines(t.code, picks, { head: before }); $("hd-ctl").innerHTML = ""; hdTell(t.yes[at], true); before = [...before, ...lines];
    if (t.weigh) { T.set({ tags, weigh: t.weigh }); hdSoon(() => { if (t.out) hdPaper([t.out]); T.set({ tags: (tags = t.tags), weigh: t.weigh }); }, 900); } else T.set({ tags: (tags = t.tags) });
    hdSoon(() => { if (++k === EQ_ASKS.length) return hdWin("`full = power == 6`: one mark ties, the other asks. After `if` you're always asking, so it's always two."); ccGo("Next one", begin); }, t.weigh ? 1300 : 900);
  }; begin();
}

function ccColonRound() {
  let k = 0, T, picks, q, held, stage; hdText("A `:` at the end of a line means: this line isn't finished, more belongs to it.", "It opens a box. Everything pushed in underneath is inside the box. The first line back at the edge is outside.");
  const c = () => COLONS[k], n = () => c().setup.length, holes = () => { const at = []; c().code.forEach((l, i) => /□/.test(l) && at.push(i + 1)); return at; }, now = (next) => putPicks(c().code, picks.concat(next ?? [])), shut = () => holes().slice(picks.length);
  const begin = () => { picks = []; q = 0; stage = "colon"; $("hd-next").innerHTML = ""; hdTell(""); hdPaper([]); T = boxStage($("hd-svg"), putPicks(c().code, c().want), hit); draw(); };
  const draw = (wrong = null) => { const at = picks.length; hdAsk(c().ask[at]); ccLines(c().code, picks, { at, wrong, head: c().setup }); T.set({ lines: now(wrong ?? undefined), shut: shut(), bad: wrong === null ? 0 : holes()[at] }); hdButtons(`<div class="hd-row">${COLON_KEYS.map(ccButton).join("")}</div><p class="hd-count">${k + 1} of ${COLONS.length}</p>`, (_, v) => pick(v)); };
  const pick = (v) => {
    const t = c(), at = picks.length; if (v !== t.want[at]) { const [err, why] = t.no[at][v]; draw(v); pySays(err); hdTell(why, false); $("hd-ctl").querySelector(`[data-v="${v}"]`)?.focus({ preventScroll: true }); return; }
    picks.push(v); pySays(""); hdTell(t.yes[at], true); if (picks.length < t.want.length) { draw(); $("hd-ctl").querySelector("button")?.focus({ preventScroll: true }); return; }
    T.set({ lines: now() }); $("hd-ctl").innerHTML = ""; stage = "wait"; ccLines(t.code, picks, { head: t.setup }); hdSoon(own, 1100);
  };
  const word = () => openerOf(c().code[c().own[q] - 1]), draw2 = () => { ccLines(c().code, picks, { head: c().setup, tap: hit, held }); T.set({ lines: now(), pick: true, held }); };
  const own = () => { stage = "own"; held = []; hdAsk(`Which lines are inside the \`${word()}\` box? Tap ${boxOf(now(), c().own[q]).length === 1 ? "it" : "all of them"}.`); draw2(); };
  const hit = (l) => {
    if (stage !== "own") return; const lines = now(), top = c().own[q], mine = boxOf(lines, top); if (held.includes(l)) return;
    if (!mine.includes(l)) return hdTell(l === top ? "That's the lid itself. What's under it, pushed in?" : l < top ? "That line comes before the box is even opened." : `That line isn't pushed in under \`${word()}\`, so it's outside the box.`, false);
    held = [...held, l]; draw2(); $("hd-lines").querySelector(`[data-line="${l}"]`)?.focus({ preventScroll: true }); if (held.length < mine.length) return hdTell("Yes, that's in it. There's more in there.", true);
    stage = "wait"; hdTell(mine.length > 1 ? `That's all ${mine.length}, because every one of them is pushed in under \`${word()}\`.` : `Yes. It's pushed in under \`${word()}\`.`, true); if (++q < c().own.length) return hdSoon(own, 1300); hdSoon(play, 1100);
  };
  const play = () => {
    const t = c(), lines = now(), all = [...t.setup, ...lines]; hdLabel("Python is doing it"); hdTell("");
    t.run.forEach(([l, out], i) => hdSoon(() => { hdLines(all, { on: l }); hdPaper(t.out.slice(0, out)); T.set({ lines, on: l - n() }); }, i * 480));
    hdSoon(() => { T.set({ lines }); hdLabel("The whole program"); if (++k === COLONS.length) return hdWin(`${t.end} If the next line needs to be inside, end this one with a \`:\`.`); hdTell(t.end, true); ccGo("Next one", begin); }, t.run.length * 480);
  }; begin();
}

function ccOutRound() {
  const T = makerStage($("hd-svg")); let k = 0, busy = false, tried = new Set();
  hdText("A function is a machine. It has a screen on the front and a tray at the side.", "`print` writes on the screen: you can look, but you can't take it. `return` puts the answer on the tray, and the program can pick it up.");
  const both = (act) => hdButtons(`<div class="hd-row">${OUT_KEYS.map((x) => `<button class="btn" data-a="out" data-v="${x}"><code>${x}</code></button>`).join("")}</div>${tried ? "" : `<p class="hd-count">${k + 1} of ${OUTS.length}</p>`}`, (_, v) => act(v));
  // One go of the machine with that word inside.
  const go = (t, v, then) => {
    const base = { fn: t.fn, line: t.lines[v], arg: t.arg }, got = t.got[v]; busy = true; T.set({ ...base }); hdSoon(() => T.set({ ...base, used: true }), 450);
    hdSoon(() => T.set({ ...base, used: true, shown: got.shown }), 1100); hdSoon(() => T.set({ ...base, used: true, shown: got.shown, back: got.back }), got.shown ? 1700 : 1150);
    hdSoon(() => { if (t.tag) T.set({ ...base, used: true, shown: got.shown, back: got.back, tag: t.tag }); busy = false; then(); }, 2500);
  };
  const show = (t, v) => { const lines = [t.def, t.lines[v] ?? "    □", "", ...(t.after || [t.call])]; ccLines(lines, []); if (v) hdLines(lines, { on: 2 }); };
  const first = () => { hdAsk("Try it both ways."); show(OUT_TRY); T.set({ fn: OUT_TRY.fn, arg: OUT_TRY.arg }); both(attempt); };
  const attempt = (v) => { if (busy) return; hdTell(""); show(OUT_TRY, v); $("hd-next").innerHTML = ""; go(OUT_TRY, v, () => { tried.add(v); hdTell(v === "print" ? "You can read the 8. But look at the tray: nothing was handed back, and Python calls nothing `None`." : "Nothing on the screen. The 8 is on the tray, ready to be used."); if (tried.size === 2) ccGo("I see. Which one do I need?", () => { tried = null; ask(); }); }); };
  const ask = () => { const t = OUTS[k]; $("hd-next").innerHTML = ""; hdTell(""); hdPaper([]); hdAsk(t.say); show(t); T.set({ fn: t.fn, arg: t.arg }); both(choose); };
  const choose = (v) => {
    const t = OUTS[k], ok = v === t.want, out = t.paper[v]; if (busy) return; hdTell(""); hdPaper([]); show(t, v);
    go(t, v, () => { if (/Error$/.test(out)) pySays(out); else hdPaper(out ? out.split("\n") : []); if (!ok) return hdTell(t.no, false); $("hd-ctl").innerHTML = ""; if (++k === OUTS.length) return hdWin(`${t.yes} If a person needs it, \`print\`. If the program needs it, \`return\`.`); hdTell(t.yes, true); ccGo("Next one", ask); });
  }; first();
}

function ccErrRound() {
  let k = 0, T, stage; hdText("When Python stops, it writes a long message. It looks like shouting, but it only answers two questions: what went wrong, and where. So don't start at the top.");
  const says = (mark = [], tap = true) => { const t = ERRS[k]; $("hd-paper").innerHTML = `<p class="c-label">Python says</p><ol class="cc-says">${t.says.map((l, i) => `<li${mark.includes(i) ? ' data-held=""' : ""}>${tap ? `<button data-says="${i}">${esc(l)}</button>` : `<span>${esc(l)}</span>`}</li>`).join("")}</ol>`; $("hd-paper").querySelectorAll("[data-says]").forEach((b) => b.addEventListener("click", () => read(+b.dataset.says))); };
  const lastFile = () => ERRS[k].says.map((l) => /^ {2}File/.test(l)).lastIndexOf(true);
  const begin = () => { const t = ERRS[k]; HD.stage?.stop(); const name = /^(\w+) = [[{]/.exec(t.code[0])?.[1]; T = hdStage({ cabinet: !!t.drawers, shelf: !!t.items, shelfName: name || "prices", drawersName: name }); T.set({ items: t.items || [], drawers: t.drawers || [], open: t.open }); stage = "what"; $("hd-next").innerHTML = ""; $("hd-ctl").innerHTML = `<p class="hd-count">${k + 1} of ${ERRS.length}</p>`; hdTell(""); hdLines(t.code); hdAsk("What went wrong? Tap the line of the message that says it."); says(); };
  const read = (i) => {
    const t = ERRS[k], end = t.says.length - 1;
    if (stage === "what") { if (i !== end) return hdTell(i === 0 ? "That line is the same every time. It only says: here comes the story." : "That part says where. Leave it for a moment. What went wrong is always on the very last line.", false); stage = "mean"; says([end], false); hdAsk("What does it mean?"); hdTell(""); const turn = [k % 3, (k + 1) % 3, (k + 2) % 3]; return hdButtons(`<div class="hd-col">${turn.map((x) => `<button class="btn" data-a="mean" data-v="${x}">${esc(t.means[x].replace(/`/g, ""))}</button>`).join("")}</div>`, mean); }
  };
  const mean = (_, v, b) => { const t = ERRS[k], end = t.says.length - 1; if (v !== "0") { b.disabled = true; return hdTell(`Not that. Read the last line slowly: \`${t.says[end]}\``, false); } stage = "where"; $("hd-ctl").innerHTML = ""; says([lastFile(), end], false); const two = t.says.filter((l) => /^ {2}File/.test(l)).length > 1; hdTell(`Yes. Now, where?${two ? " This message names two places. The lowest one is where it stopped." : ""}`, true); hdAsk("The lowest `File` line says which line. Tap that line of the program."); hdLines(t.code, { tap: where }); if (narrow()) $("hd-name").scrollIntoView({ block: "start", behavior: still.matches ? "auto" : "smooth" }); };
  const where = (l) => { const t = ERRS[k]; if (stage !== "where") return; if (l !== t.line) return hdTell(`The message says \`${t.says[lastFile()].trim()}\`. Count down to that line.`, false); stage = "done"; hdLines(t.code, { on: l }); hdLabel("Found it"); hdTell(t.why, true); hdSoon(() => { if (++k === ERRS.length) return hdWin("The last line says what. The lowest `File` line says where. Everything higher up is how it got there."); ccGo("Next message", begin); }, 500); };
  begin();
}
Object.assign(NAMED, { "cc-eq": ccEqRound, "cc-colon": ccColonRound, "cc-out": ccOutRound, "cc-err": ccErrRound, "say-cc": () => saysRound("say-cc") });
