// The numbers of a person: class, race, scores, level and talents, with the finds and the smith's work on top. Both versions read them from here.
import { GEAR, placeOf, numberOf, diceOf, written } from './rules.js';
import { WEAPONS, armed, armsOf, weaponOf } from './weapons.js';
import { stats, wears } from './party.js';
import { isA } from './classes.js';

/** What each class wears before it finds anything better. */
const WORN = {
  fighter: 'Plate Mail',
  paladin: 'Plate Mail',
  ranger: 'Studded Leather',
  cleric: 'Chain Mail',
  thief: 'Leather Armour',
  mage: 'Robe',
};

/** Numbers of somebody with finds, the smith's work and talents counted. */
export function full(m) {
  const B = stats(m),
    W = WEAPONS[weaponOf(m)],
    G = m.finds.map(k => GEAR[k]),
    sum = k => G.reduce((n, g) => n + (g[k] || 0), 0);
  const more = { hit: sum('hit') + m.plus.w, dmg: sum('dmg') + m.plus.w };
  return {
    ...B,
    ac: B.ac + (W.ac || 0) - sum('ac') - m.plus.a,
    mv: B.mv + (W.mv || 0) + sum('mv'),
    hit: B.hit + more.hit,
    dmg: B.dmg + more.dmg,
    arc: B.arc && { hit: B.arc.hit + more.hit, plus: B.arc.plus + more.dmg },
    pow: B.pow + (isA(m, 'mage') ? m.plus.w : 0) + sum('pow'),
  };
}
export const maxOf = m => full(m).max;
export const mend = (m, n) => {
  m.hp = Math.max(1, Math.min(maxOf(m), m.hp + n));
};
/** The number of what somebody has in a place, with the smith's work counted. */
export function plusAt(m, place) {
  const f = m.finds.find(k => placeOf(k) === place);
  return (f ? numberOf(f) : 0) + (place === 'weapon' ? m.plus.w : place === 'armour' ? m.plus.a : 0);
}
/** What somebody's weapon or armour is called. A find has a name of its own, whatever kind of weapon it is: see `kindOf`. */
export function called(m, s) {
  const place = s === 'w' ? 'weapon' : 'armour',
    f = GEAR[m.finds.find(k => placeOf(k) === place)],
    base = f ? f.n.replace(/ \+\d$/, '') : s === 'w' ? WEAPONS[weaponOf(m)].n : WORN[wears(m.cls)];
  const n = plusAt(m, place);
  return base + (n ? ' +' + n : '');
}

export const kindOf = m => WEAPONS[weaponOf(m)].n;
/** What a weapon would be like in somebody's hands, in numbers, so that two can be compared: their own, or the ordinary one `k`. */
export function handles(m, k = weaponOf(m)) {
  const F = full({ ...m, wep: k }),
    arms = armsOf(m.cls, k),
    W = WEAPONS[k],
    u = { cls: m.cls, arms, plus: F.dmg },
    side = arms.near === k ? arms.far : arms.near;
  const [n, q, p] = diceOf(u, k),
    again = W.throws ? diceOf(u, k, null, true) : null,
    half = ([a, b, c]) => (a * (b + 1)) / 2 + c;
  return {
    n: W.n,
    d: W.d,
    dmg: written([n, q, p]) + (again ? `, ${written(again)}` : ''),
    mean: half([n, q, p]) + (again ? half(again) : 0),
    thac0: F.thac0 - F.hit - (W.hit || 0),
    ac: F.ac,
    mv: F.mv,
    far: W.range || W.reach || 1,
    where: W.near && !W.reach ? 'Beside you' : `Up to ${W.range || W.reach} squares`,
    every: [W.cd && 'Every second round', W.carry && `${W.carry} ${W.ammo}`].filter(Boolean).join(', '),
    side: side && { n: armed(side).n, dmg: written(diceOf(u, side)) },
  };
}
/** The name of a weapon, and what kind it is if the name does not say so. */
export const calledWhole = m => (m.finds.some(k => GEAR[k].slot) ? `${called(m, 'w')} (${kindOf(m)})` : called(m, 'w'));
