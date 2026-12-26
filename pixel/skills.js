// What a party tries at the door of a room, as steps of a saved game. No drawing. What can be tried is in approach.js.
// Everybody has one roll of the twenty-sided die at each door, or they would simply try until it worked. Nothing here is used up until a rest.
import { dice, learnt, moveOn, roomOf, packWorth } from './saga.js';
import { SKILLS, triesOf, worked } from './approach.js';
import { isA } from './classes.js';
import { needFor, natural20 } from './market.js';

/** Whoever would do it: the best score among those who can and have not tried anything at this door. `spent` says that somebody could, but has had their turn. */
function whoFor(S, k) {
  const Q = SKILLS[k], done = triesOf(roomOf(S)).map(t => t.who), L = S.party.filter(m => m.hp > 0 && (!Q.cls || isA(m, Q.cls))), free = L.filter(m => !done.includes(m.id)), best = A => A.reduce((a, b) => b.ab[Q.check] > a.ab[Q.check] ? b : a);
  return L.length ? { who: best(free.length ? free : L), spent: !free.length } : null;
}
/** Everything that somebody in the party could try at this door: { k, who, n, d, check, why }. `why` says what is in the way, or is ''. */
export function optionsAt(S) {
  // One person speaks for the party. With four attempts to talk, hardly any room would have to be fought for.
  const r = roomOf(S);
  return Object.entries(SKILLS).map(([k, Q]) => { const w = whoFor(S, k); return w && { k, who: w.who, n: Q.n.replaceAll('{who}', w.who.name), d: Q.d, check: Q.check, why: worked(r, k) ? 'It worked' : Q.no?.(r) || (w.spent || (k === 'talk' && triesOf(r).some(t => t.k === k)) ? 'Tried already' : '') }; }).filter(Boolean);
}
/** Whether anybody can still try something here. */
export const canTry = S => optionsAt(S).some(o => !o.why);
/** Opens and closes the list. */
export function ponder(S) { if (S.stage !== 'prep') return false; S.talk = { skills: 1 }; S.stage = 'skills'; return true; }
/** From a result back to the list while somebody can still try something, and otherwise back to the door, or on into the room if nobody in there wants to fight any more. */
export function leaveSkills(S) {
  if (S.stage !== 'skills') return false; const free = S.talk?.free; if (S.talk?.said && !free && canTry(S)) { S.talk = { skills: 1 }; return true; } S.talk = null; S.stage = 'prep'; if (free) { S.enc = null; S.stage = 'walk'; } return true;
}
/** One roll. It is settled at once, so leaving the game does not roll again. What it brings stays with the room, also when the party steps back or loses. */
export function attempt(S, k) {
  const q = S.stage === 'skills' && !S.talk.said && optionsAt(S).find(o => o.k === k); if (!q || q.why) return false;
  const r = roomOf(S), Q = SKILLS[k], m = q.who, roll = { n: 20 - Math.floor(dice(S) * 20), ...needFor(Q, m) }, ok = roll.n >= roll.need, gains = [];
  r.tries = [...triesOf(r), { k, ok, who: m.id }]; if (roll.n === 20) roll.bonus = natural20(S, m);
  if (k === 'talk' && ok) { const xp = packWorth(r) * 4; r.cleared = true; moveOn(S); S.tally.talked = (S.tally.talked || 0) + 1; gains.push(`+${xp} experience`, ...learnt(S, xp)); }
  Object.assign(S.talk, { who: m.id, roll, ok, gains, said: Q[ok ? 'ok' : 'bad'].replaceAll('{who}', m.name), ...(r.cleared ? { free: 1 } : {}) }); return true;
}
