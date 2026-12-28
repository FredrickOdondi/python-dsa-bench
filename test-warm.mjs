// node test-warm.mjs: plays the warm-up for months at a time and checks that the promises on the page hold.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { CARDS } from "./warm-cards.mjs";
const lib = new Function(`${readFileSync(new URL("warm-plan.js", import.meta.url), "utf8")}\nreturn { REST, ROUND, newMemory, dayOf, pickRound, recordAnswer, liveStreak, roundDone, warmth };`)();
const LESSONS = [...new Set(CARDS.map((c) => c.lesson))];
const start = (m, day, open) => (m.today = { day, picks: lib.pickRound(m, CARDS, open, day) });
const play = (m, day, open, right) => { start(m, day, open); m.today.picks.forEach((p, k) => lib.recordAnswer(m, k, right(p, k), day)); return m.today.picks; };

{ // one lesson done: five different cards from that lesson
  const p = start(lib.newMemory(), 100, [LESSONS[0]]).picks;
  assert.equal(new Set(p.map((x) => x.id)).size, 5);
}
{ // five lessons done: one from each, never two in a row from one lesson
  const p = start(lib.newMemory(), 100, LESSONS.slice(0, 5)).picks;
  assert.equal(new Set(p.map((x) => x.id.split(".")[0])).size, 5);
}
{ // a missed card is asked again tomorrow, with different values; a right one rests at least two days
  const m = lib.newMemory(), a = play(m, 100, LESSONS, (_, k) => k !== 2), b = start(m, 101, LESSONS).picks;
  const again = b.find((x) => x.id === a[2].id);
  assert.ok(again && again.v !== a[2].v);
  assert.equal(b.filter((x) => a.some((y) => y.id === x.id)).length, 1);
}
{ // always right: the rests grow 2, 4, 8, 16, 32, 64
  const m = lib.newMemory(); m.today = { day: 0, picks: [{ id: "x", v: 0 }] }; const rests = [];
  for (let d = 0, n = 0; n < 7; n++) { m.today = { day: d, picks: [{ id: "x", v: 0 }] }; lib.recordAnswer(m, 0, true, d); rests.push(m.cards.x.due - d); d = m.cards.x.due; }
  assert.deepEqual(rests, [2, 4, 8, 16, 32, 64, 64]);
}
{ // answering twice doesn't count twice
  const m = lib.newMemory(); start(m, 5, LESSONS); lib.recordAnswer(m, 0, false, 5); lib.recordAnswer(m, 0, true, 5);
  assert.equal(m.cards[m.today.picks[0].id].box, 0); assert.equal(m.cards[m.today.picks[0].id].seen, 1);
}
{ // streaks: grow daily, survive until the end of the next day, restart after a gap, best is kept
  const m = lib.newMemory();
  for (const d of [10, 11, 12]) play(m, d, LESSONS, () => true);
  assert.equal(m.streak, 3); assert.equal(lib.liveStreak(m, 13), 3); assert.equal(lib.liveStreak(m, 14), 0);
  play(m, 14, LESSONS, () => true); assert.equal(m.streak, 1); assert.equal(m.best, 3);
}
{ // four months at 80% right: five different cards every day, every card met, misses return next day unless the queue is full
  const m = lib.newMemory(); let seed = 7, late = 0, misses = 0; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  let owed = [];
  for (let d = 0; d < 120; d++) {
    const p = play(m, d, LESSONS, () => rnd() < 0.8);
    assert.equal(p.length, 5); assert.equal(new Set(p.map((x) => x.id)).size, 5);
    late += owed.filter((id) => !p.some((x) => x.id === id)).length;
    owed = p.filter((x) => !x.ok).map((x) => x.id); misses += owed.length;
  }
  assert.equal(late, 0);
  console.log(`120 days: ${Object.keys(m.cards).length} of ${CARDS.length} cards met, ${misses} misses, every one back the next day; streak ${m.streak}`);
}
{ // the gauge: cold at first, warmer with every answer, cooler with every day away
  const m = lib.newMemory(); assert.equal(lib.warmth(m, 1, 30), 0);
  play(m, 1, LESSONS.slice(0, 6), () => true); const hot = lib.warmth(m, 1, 30); assert.ok(Math.abs(hot - 5 / 30) < 1e-9);
  assert.ok(lib.warmth(m, 2, 30) < hot); assert.equal(lib.warmth(m, 9, 30), 0);
}
{ // days turn over at local midnight
  assert.equal(lib.dayOf(new Date(2026, 11, 24, 0, 1)) - lib.dayOf(new Date(2026, 11, 23, 23, 59)), 1);
}
console.log("warm-up schedule: all checks pass");
