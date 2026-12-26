// What a thief does in the halls, as steps of a saved game: looking for hidden things, disarming traps and working on locks. No drawing.
import { dice, mend } from './saga.js';
import { isA } from './classes.js';
import { natural20 } from './market.js';
import { noticeOf, feelOf, disarmOf, tryLock, ROLLS } from './locks.js';

/** The most experienced thief who is on their feet, or undefined. */
export const thiefOf = S => S.party.filter(m => isA(m, 'thief') && m.hp > 0).sort((a, b) => b.level - a.level)[0];
const strongest = S => [...S.party].filter(m => m.hp > 0).sort((a, b) => b.ab.str - a.ab.str)[0] || S.party[0];
const thing = (S, id) => S.levels[S.depth]?.things.find(t => t.id === id);
/** What the open screen is about. */
export const subject = S => thing(S, S.talk?.found ?? S.talk?.lock);
export const chanceOf = m => feelOf(m.level);

const triesLeft = (t, m) => m.level > (t.by || 0) ? ROLLS : ROLLS - (t.sought || 0);
/** Which of these things the thief may still roll for. */
export function seeks(S, L) { const m = thiefOf(S); return m ? L.filter(t => t.hidden && !t.found && !t.used && triesLeft(t, m) > 0) : []; }
/** One roll for each of these things, until something is found. A find opens a screen of its own, and is never announced again. */
export function search(S, ids) {
  const m = thiefOf(S); if (!m) return false;
  for (const t of seeks(S, ids.map(id => thing(S, id)).filter(Boolean))) {
    if (m.level > (t.by || 0)) { t.by = m.level; t.sought = 0; }
    t.sought++; if (dice(S) * 100 >= noticeOf(m.level)) continue;
    t.found = true; S.talk = { found: t.id, who: m.id }; S.stage = 'found'; return true;
  }
  return true;
}
/** Closes the screen. Whatever was left alone stays where it is. */
export function leaveIt(S) { S.talk = null; S.stage = 'walk'; return true; }

/** Disarms a trap that was found, with one roll of a twenty-sided die. It is settled at once, so leaving the game does not roll again. */
export function disarm(S) {
  const t = subject(S), m = thiefOf(S); if (S.stage !== 'found' || t?.k !== 'trap' || t.used || !m) return false;
  const roll = { n: 20 - Math.floor(dice(S) * 20), need: 21 - disarmOf(m.level) / 5 }, ok = roll.n >= roll.need, pay = 6 + S.depth * 2, n = t.dmg || 5 + S.depth * 2; t.used = true;
  if (ok) S.gold += pay; else mend(m, -n); if (roll.n === 20) roll.bonus = natural20(S, m);
  Object.assign(S.talk, { who: m.id, roll, ok, said: ok ? `The wire goes slack, and nothing happens, which is the point. The spring and the hooks are worth ${pay} gold pieces.` : `The wire snaps, and the trap goes off. ${m.name} loses ${n} hit points.` });
  return true;
}

/** Whoever has their hands on a lock with a needle in it is hurt once. */
function prick(S, lock, m) { const n = lock.trap; if (!n) return ''; lock.trap = 0; mend(m, -n); return ` A needle springs out of it, and ${m.name} loses ${n} hit points.`; }
/** Hands out what is in a chest. One that was forced has lost half of its gold and every potion. */
function empty(S, t, forced) {
  const g = forced ? Math.ceil((t.gold || 0) / 2) : t.gold || 0, p = forced ? 0 : t.potions || 0; S.gold += g; S.potions += p;
  return `${g} gold pieces${p ? ` and ${p > 1 ? p + ' healing potions' : 'a healing potion'}` : ''}`;
}
/** Tries these numbers on the lock. */
export function pick(S, guess) {
  const t = subject(S), m = thiefOf(S), lock = t?.lock; if (S.stage !== 'lock' || !lock || t.used || !m) return false;
  const how = tryLock(lock, guess, feelOf(m.level), () => dice(S)); if (!how) return false; S.talk.note = '';
  if (how === 'open') { t.used = true; Object.assign(S.talk, { ok: true, said: `The lock opens. The chest holds ${empty(S, t)}.` }); }
  if (how === 'jam') S.talk.note = `The lock has jammed. No pick will open it now.${prick(S, lock, m)}`;
  return true;
}
/** Breaks a lock open. Anybody can, and it always works, but it does no good to what is behind it. */
export function force(S) {
  const t = subject(S), m = strongest(S); if (S.stage !== 'lock' || !t?.lock || t.used) return false; t.used = true;
  const broken = t.potions ? ' The potions are broken, and half' : ' Half', hurt = prick(S, t.lock, m);
  Object.assign(S.talk, { who: m.id, ok: !hurt, said: `${m.name} breaks the lid.${hurt}${broken} of the gold is lost between the stones. That leaves ${empty(S, t, true)}.` }); return true;
}
