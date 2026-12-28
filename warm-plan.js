// Which five questions to ask today, and when each comes back. Pure functions: no page, no clock, so the build can test them.
//   memory  { cards: { id: { box, due, seen, miss } }, today: { day, picks: [{ id, v, ok }] }, days: { day: hits }, streak, best, last }
// A right answer moves a card up a box and it rests longer. A miss sends it back to box 0: it's due again tomorrow.
const REST = [1, 2, 4, 8, 16, 32, 64]; // days until a card in this box comes back
const ROUND = 5;
const newMemory = () => ({ cards: {}, today: null, days: {}, streak: 0, best: 0, last: null });
// Local midnight as a whole number of days, so "tomorrow" means the learner's tomorrow.
const dayOf = (date) => Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000);

function pickRound(memory, cards, lessons, day) {
  const open = cards.filter((c) => lessons.includes(c.lesson)), has = (c) => memory.cards[c.id];
  // due cards: the shakiest first, then the longest overdue
  const due = open.filter((c) => has(c) && has(c).due <= day).sort((a, b) => has(a).box - has(b).box || has(a).due - has(b).due);
  // new cards: spread over the lessons, the least asked lesson first, the latest lesson on a tie
  const asked = (id) => open.filter((c) => c.lesson === id && has(c)).length;
  const fresh = open.filter((c) => !has(c));
  const picks = [], count = (id) => picks.filter((c) => c.lesson === id).length;
  const take = (from, most, perLesson) => { for (const c of from) { if (picks.length >= most) return; if (!picks.includes(c) && count(c.lesson) < perLesson) picks.push(c); } };
  const takeFresh = (most, perLesson) => {
    for (;;) {
      if (picks.length >= most) return;
      const left = fresh.filter((c) => !picks.includes(c) && count(c.lesson) < perLesson);
      if (!left.length) return;
      left.sort((a, b) => asked(a.lesson) + count(a.lesson) - asked(b.lesson) - count(b.lesson) || lessons.indexOf(b.lesson) - lessons.indexOf(a.lesson));
      picks.push(left[0]);
    }
  };
  const room = fresh.length ? ROUND - 1 : ROUND; // always leave a seat for something new
  take(due, room, 2);
  take(due, room, ROUND);
  takeFresh(ROUND, 2);
  takeFresh(ROUND, ROUND);
  take(due, ROUND, ROUND);
  // nothing due and nothing new: the ones that come back soonest
  take(open.filter(has).sort((a, b) => has(a).due - has(b).due), ROUND, ROUND);
  // start with something familiar, and keep cards from one lesson apart
  const rest = picks.sort((a, b) => (has(b) ? has(b).box : -1) - (has(a) ? has(a).box : -1)), out = [];
  while (rest.length) { const last = out.length && out[out.length - 1].lesson, k = rest.findIndex((c) => c.lesson !== last); out.push(rest.splice(Math.max(0, k), 1)[0]); }
  return out.map((c) => ({ id: c.id, v: (has(c) ? has(c).seen : 0) % c.variants.length }));
}
function recordAnswer(memory, k, ok, day) {
  const pick = memory.today.picks[k];
  if (pick.ok !== undefined) return;
  pick.ok = ok;
  const c = memory.cards[pick.id] || { box: 0, due: day, seen: 0, miss: 0 };
  c.box = ok ? Math.min(REST.length - 1, c.box + 1) : 0;
  c.due = day + REST[c.box];
  c.seen++;
  if (!ok) c.miss++;
  memory.cards[pick.id] = c;
  if (memory.today.picks.every((p) => p.ok !== undefined)) {
    memory.days[day] = memory.today.picks.filter((p) => p.ok).length;
    memory.streak = memory.last === day - 1 ? memory.streak + 1 : memory.last === day ? memory.streak : 1;
    memory.last = day;
    memory.best = Math.max(memory.best, memory.streak);
  }
}
// The streak as it stands today: alive if yesterday or today was done.
const liveStreak = (memory, day) => (memory.last !== null && day - memory.last <= 1 ? memory.streak : 0);
const roundDone = (memory, day) => !!(memory.today && memory.today.day === day && memory.today.picks.every((p) => p.ok !== undefined));
// How much of what's been learnt is still fresh: each card is 1 just after an answer and 0 when it's due again or never asked.
function warmth(memory, day, total) {
  return Object.values(memory.cards).reduce((sum, c) => sum + Math.max(0, Math.min(1, (c.due - day) / REST[c.box])), 0) / Math.max(1, total);
}
