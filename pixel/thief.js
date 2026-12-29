// What a thief does in the halls, as steps of a saved game: looking for hidden things, disarming traps and working on locks. No drawing.
import { dice, mend, give, learnt, kindWord, skillXp } from './saga.js';
import { GEAR, picOf } from './rules.js';
import { isA } from './classes.js';
import { natural20 } from './market.js';
import { TRAPS, trapKind, hurtBy } from './traps.js';
import { noticeOf, feelOf, disarmOf, tryLock, ROLLS } from './locks.js';

/** The most experienced thief who is on their feet, or undefined. */
export const thiefOf = S => S.party.filter(m => isA(m, 'thief') && m.hp > 0).sort((a, b) => b.level - a.level)[0];
const strongest = S => [...S.party].filter(m => m.hp > 0).sort((a, b) => b.ab.str - a.ab.str)[0] || S.party[0];
const thing = (S, id) => S.levels[S.depth]?.things.find(t => t.id === id);
/** What the open screen is about. */
export const subject = S => thing(S, S.talk?.found ?? S.talk?.lock);
export const chanceOf = m => feelOf(m.level);

const triesLeft = (t, m) => (m.level > (t.by || 0) ? ROLLS : ROLLS - (t.sought || 0));
/** Which of these things the thief may still roll for. */
export function seeks(S, L) {
  const m = thiefOf(S);
  return m ? L.filter(t => t.hidden && !t.found && !t.used && triesLeft(t, m) > 0) : [];
}
/** One roll for each of these things, until something is found. A find opens a screen of its own, and is never announced again. */
export function search(S, ids) {
  const m = thiefOf(S);
  if (!m) return false;
  for (const t of seeks(S, ids.map(id => thing(S, id)).filter(Boolean))) {
    if (m.level > (t.by || 0)) {
      t.by = m.level;
      t.sought = 0;
    }
    t.sought++;
    if (dice(S) * 100 >= noticeOf(m.level)) continue;
    t.found = true;
    if (t.k === 'secret') {
      const L = S.levels[S.depth],
        [x, y] = t.out;
      reveal(L, t);
      // A door is found by hand, so the party stands right before it, unless that would take it over a wire.
      if (S.pos && !L.things.some(q => q.k === 'trap' && !q.used && q.x === x && q.y === y))
        Object.assign(S.pos, { x: x + 0.5, y: y + 0.5 });
    }
    // The party looks at what it has found, or nobody would know where it is.
    if (S.pos) S.pos.a = Math.atan2(t.y + 0.5 - S.pos.y, t.x + 0.5 - S.pos.x);
    S.talk = { found: t.id, who: m.id };
    S.stage = 'found';
    return true;
  }
  return true;
}
/** A hidden door becomes one that anybody can see. Until then it is rock like the rest, so that neither the picture nor the map can give it away. */
function reveal(L, t) {
  L.cells[t.y] = L.cells[t.y].slice(0, t.x) + '+' + L.cells[t.y].slice(t.x + 1);
  L.rev = (L.rev || 0) + 1;
  L.seen[t.x + ',' + t.y] = 1;
}
/** Opens a hidden door that has no lock, or none any more. Finding it and picking its lock leave it shut. */
export function openDoor(S) {
  const t = subject(S);
  if (S.stage !== 'found' || t?.k !== 'secret' || t.lock) return false;
  t.used = true;
  return leaveIt(S);
}
/** From the screen of a door that was found to its lock. */
export function toLock(S) {
  const t = subject(S);
  if (S.stage !== 'found' || !t?.lock || t.used) return false;
  S.talk = { lock: t.id };
  S.stage = 'lock';
  return true;
}
/** Closes the screen. Whatever was left alone stays where it is. */
export function leaveIt(S) {
  S.talk = null;
  S.stage = 'walk';
  return true;
}

/** Disarms a trap that was found, with one roll of a twenty-sided die. It is settled at once, so leaving the game does not roll again. */
export function disarm(S) {
  const t = subject(S),
    m = thiefOf(S);
  if (S.stage !== 'found' || t?.k !== 'trap' || t.used || !m) return false;
  const roll = { n: 20 - Math.floor(dice(S) * 20), need: 21 - disarmOf(m.level) / 5 },
    ok = roll.n >= roll.need,
    xp = skillXp(S),
    n = hurtBy(S, t),
    K = TRAPS[trapKind(S, t)],
    was = m.hp;
  t.used = true;
  const up = ok ? learnt(S, xp) : [],
    // No two finds are worth the same, so it is said at once what these would bring in Vessen.
    worth = ok ? 3 + S.depth + Math.floor(dice(S) * (7 + S.depth * 2)) : 0;
  if (ok) (S.parts ||= []).push({ k: trapKind(S, t), n: worth });
  else mend(m, -n);
  if (roll.n === 20) roll.bonus = natural20(S, m);
  Object.assign(S.talk, {
    who: m.id,
    roll,
    ok,
    ...(!ok && { hurt: n, was }),
    said: ok
      ? [
          `The trap is disarmed. The party takes the trap parts: ${K.loot}. Pell will pay ${worth} gold pieces for them. The party gains ${xp} experience.`,
          ...up,
        ].join(' ')
      : `The wire snaps. ${K.hit(m.name, n)}`,
  });
  return true;
}

/** Whoever has their hands on a lock with a needle in it is hurt once. */
function prick(S, lock, m) {
  const n = lock.trap;
  if (!n) return '';
  lock.trap = 0;
  mend(m, -n);
  return ` A needle springs out of it, and ${m.name} loses ${n} hit points.`;
}
/** Hands out what is in a chest. One that was forced has lost half of its gold and every potion. A find is never lost. */
function empty(S, t, forced) {
  const g = forced ? Math.ceil((t.gold || 0) / 2) : t.gold || 0,
    p = forced ? 0 : t.potions || 0;
  S.gold += g;
  S.potions += p;
  const L = [`${g} gold pieces`, p && (p > 1 ? p + ' healing potions' : 'a healing potion')].filter(Boolean),
    k = S.party.some(m => m.finds.includes(t.find)) || S.bag.includes(t.find) ? null : t.find;
  // What came out is kept for the picture of the open chest.
  t.got = { gold: g, potions: p };
  if (!k) return L.join(' and ');
  const m = give(S, k);
  t.got.find = k;
  t.got.pic = picOf(k, m);
  const it = `${GEAR[k].n} (${kindWord(k, m)})`;
  return `${[...L, it].join(', ').replace(/, ([^,]*)$/, ' and $1')}. ${m ? `${m.name} now ${GEAR[k].slot ? 'carries' : 'wears'} ${GEAR[k].n}` : `Nobody needs ${GEAR[k].n} now, so it goes into the bag`}`;
}
/** A chest that is open is looked into in the halls: the lid goes up, the things come out, and then it is said what they are. */
function lookInside(S, said) {
  S.talk = null;
  S.stage = 'walk';
  S.says = said;
}
/** Tries these numbers on the lock. */
export function pick(S, guess) {
  const t = subject(S),
    m = thiefOf(S),
    lock = t?.lock;
  if (S.stage !== 'lock' || !lock || t.used || !m) return false;
  const how = tryLock(lock, guess, feelOf(m.level), () => dice(S));
  if (!how) return false;
  S.talk.note = lock.log.at(-1).light ? `${m.name} has a light hand, and the lock did not notice. This try does not count.` : '';
  if (how === 'open') {
    const xp = skillXp(S),
      up = learnt(S, xp).join(' '),
      gain = `The party gains ${xp} experience for the lock.${up && ' ' + up}`;
    if (t.k === 'chest') {
      t.used = true;
      lookInside(S, `The chest holds ${empty(S, t)}. ${gain}`);
    } else {
      // The door is still shut, and like one that never had a lock.
      delete t.lock;
      S.talk = { found: t.id, who: m.id, picked: gain };
      S.stage = 'found';
    }
  }
  if (how === 'jam') S.talk.note = `The lock has jammed. No pick will open it now.${prick(S, lock, m)}`;
  return true;
}
/** What a door does to the shoulder of whoever breaks it in. */
export const bruise = S => 3 + S.depth;
/** Breaks a lock open. Anybody can, and it always works, but a chest loses some of what is in it, and a door hurts. */
export function force(S) {
  const t = subject(S),
    m = strongest(S);
  if (S.stage !== 'lock' || !t?.lock || t.used) return false;
  t.used = true;
  if (t.k === 'secret') {
    const pain = prick(S, t.lock, m),
      n = bruise(S);
    mend(m, -n);
    Object.assign(S.talk, { who: m.id, ok: true, said: `${m.name} breaks the door in, and loses ${n} hit points doing it.${pain}` });
    return true;
  }
  const broken = t.potions ? ' The potions are broken, and half' : ' Half',
    hurt = prick(S, t.lock, m);
  lookInside(S, `${m.name} breaks the lid.${hurt}${broken} of the gold is lost between the stones. That leaves ${empty(S, t, true)}.`);
  return true;
}
