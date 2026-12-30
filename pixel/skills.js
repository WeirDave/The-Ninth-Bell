// What a party tries at the door of a room, as steps of a saved game. No drawing. What can be tried is in approach.js.
// Before the door is opened, everybody has one roll of the twenty-sided die, or they would simply try until it worked. Listening is apart from that: it costs nobody their roll, but only one person listens at each door, or a party would always find out who is inside.
// Then the door is opened, in one of three ways: broken in, without a sound, or like any other. With each of them the party is inside at once, whether it went well or not. Nothing here is used up until a rest.
import { dice, learnt, housed, meetRoom, moveOn, roomOf, packWorth, skillXp } from './saga.js';
import { SKILLS, ajar, heard, knowsFoes, laidToRest, triesOf, worked } from './approach.js';
import { isSilent } from './themes.js';
import { isA } from './classes.js';
import { needFor, natural20 } from './market.js';
import { check } from './story.js';
import { areDead, tell } from './doorstep.js';

/** Whether the party can tell the dead whom they are looking for. */
const knows = S => check({ flag: 'corvane' }, S);
/** The chance for an average score: a thief's ears are better, and so is the news about the girl for those who are looking for her. */
const chance = (S, k, m) => {
  const Q = SKILLS[k];
  return Q.keen && isA(m, 'thief') ? Q.keen : Q.told && knows(S) && areDead(roomOf(S)) ? Q.told : Q.p;
};

/** Whoever would do it: the best score among those who can and have not tried anything at this door. `spent` says that somebody could, but has had their turn. */
function whoFor(S, k) {
  const Q = SKILLS[k],
    done =
      k === 'listen' || Q.opens
        ? []
        : triesOf(roomOf(S))
            .filter(t => t.k !== 'listen' && !SKILLS[t.k].opens)
            .map(t => t.who),
    L = S.party.filter(m => m.hp > 0 && (!Q.cls || isA(m, Q.cls))),
    free = L.filter(m => !done.includes(m.id)),
    able = m => m.ab[Q.check] + (Q.keen && isA(m, 'thief') ? 100 : 0),
    best = A => A.reduce((a, b) => (able(b) > able(a) ? b : a));
  return L.length ? { who: best(free.length ? free : L), spent: !free.length } : null;
}
/** Everything that somebody in the party could try at this door: { k, who, n, d, check, opens, why }, with what opens the door at the end. `why` says what is in the way, or is ''. It tells what waits behind the door only to a party that has listened. */
export function optionsAt(S) {
  // One person listens for the party, and one speaks for it. With four attempts to talk, hardly any room would have to be fought for.
  const r = roomOf(S);
  return Object.entries(SKILLS)
    .map(([k, Q]) => {
      const w = whoFor(S, k);
      return (
        w && {
          k,
          who: w.who,
          n: Q.n.replaceAll('{who}', w.who.name),
          d: Q.news && knows(S) ? Q.news : Q.pixel || Q.d,
          check: Q.check,
          opens: Q.opens,
          why: worked(r, k)
            ? 'It worked'
            : k === 'listen' && knowsFoes(r)
              ? 'Known already'
              : (heard(r) && Q.no?.(r)) ||
                (w.spent || triesOf(r).some(t => t.k === k && (k === 'listen' || k === 'talk' || t.vain))
                  ? triesOf(r).some(t => t.k === k)
                    ? 'Tried already'
                    : 'Had a turn'
                  : ''),
        }
      );
    })
    .filter(Boolean)
    .sort((a, b) => !!a.opens - !!b.opens);
}
/** Whether anybody can still try something here. Once the door is open, nobody can. */
export const canTry = S => !ajar(roomOf(S)) && optionsAt(S).some(o => !o.why);
/** The party stands before a closed door with enemies behind it. */
export function stopAt(S, id, door) {
  if (S.stage !== 'walk') return false;
  housed(S, id);
  S.enc = { room: id, door, seed: Math.floor(dice(S) * 1e9), at: S.pos && { ...S.pos } };
  S.talk = { skills: 1 };
  S.stage = 'skills';
  return true;
}
/** From a result back to the list, or on into the room if the door is open now, or if nobody in there wants to fight any more. */
export function leaveResult(S) {
  if (S.stage !== 'skills' || !S.talk?.said) return false;
  if (S.talk.free) return leaveDoor(S);
  if (ajar(roomOf(S))) {
    S.talk = null;
    return meetRoom(S, S.enc.room, S.enc.door);
  }
  S.talk = { skills: 1 };
  return true;
}
/** The party opens the door without trying anything, and is in the room. */
export function goIn(S) {
  if (S.stage !== 'skills' || S.talk?.said) return false;
  S.talk = null;
  return meetRoom(S, S.enc.room, S.enc.door);
}
/** Back to the halls at `pos`, with the door still closed. */
export function leaveDoor(S, pos) {
  if (S.stage !== 'skills') return false;
  S.talk = S.enc = null;
  S.stage = 'walk';
  if (pos) S.pos = pos;
  return true;
}
export { ajar };
/** One roll. It is settled at once, so leaving the game does not roll again. What it brings stays with the room, also when the party steps back or loses. */
export function attempt(S, k) {
  const q = S.stage === 'skills' && !S.talk.said && optionsAt(S).find(o => o.k === k);
  if (!q || q.why || ajar(roomOf(S))) return false;
  const r = roomOf(S),
    Q = SKILLS[k],
    m = q.who,
    no = Q.no?.(r);
  // Nothing is rolled for what cannot work, or a 20 could fail. It still is this person's attempt.
  if (no) {
    r.tries = [...triesOf(r), { k, ok: false, who: m.id, vain: 1 }];
    Object.assign(S.talk, {
      who: m.id,
      ok: false,
      gains: [],
      plain: `It failed. ${no}. Nothing else changes.`,
      said: ((isSilent(r.name) && Q.deaf) || Q.vain).replaceAll('{who}', m.name),
    });
    return true;
  }
  const roll = { n: 20 - Math.floor(dice(S) * 20), ...needFor({ ...Q, p: chance(S, k, m) }, m) },
    ok = roll.n >= roll.need,
    gains = [];
  r.tries = [...triesOf(r), { k, ok, who: m.id }];
  if (roll.n === 20) roll.bonus = natural20(S, m);
  // Whatever works brings experience: as much as the fight for talking, their share of it for the dead who lie down, and a little for the rest.
  if (ok) {
    const xp = k === 'talk' ? packWorth(r) * 4 : k === 'prayer' ? laidToRest(r).worth * 4 : skillXp(S);
    gains.push(`+${xp} experience`, ...learnt(S, xp));
  }
  if (k === 'talk' && ok) {
    r.cleared = true;
    moveOn(S);
    S.tally.talked = (S.tally.talked || 0) + 1;
  }
  if (k === 'prayer' && ok) {
    const n = laidToRest(r).pack.length;
    S.talk.plain = `It worked. ${n > 1 ? `${n} of the undead lie` : 'One of the undead lies'} down for good, and will not be in the fight.`;
  }
  if (k === 'marks' && ok)
    S.talk.plain = `It worked. The door says: ${r.name}. Enemies are hit 10% more often, and resist spells 10% less.`;
  if (k === 'listen' && ok) S.talk.plain = `It worked. Behind the door: ${heard(r)}.`;
  Object.assign(S.talk, { who: m.id, roll, ok, gains, said: tell(S, r, k, ok, m.name, knows(S)), ...(r.cleared ? { free: 1 } : {}) });
  return true;
}
