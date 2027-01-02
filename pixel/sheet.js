// The numbers of a person: class, race, scores, level and talents, with the finds and the smith's work on top. Both versions read them from here.
import { GEAR, placeOf, numberOf, diceOf, written } from './rules.js';
import { WEAPONS, armed, armsOf, weaponOf } from './weapons.js';
import { stats, wears } from './party.js';
import { isA } from './classes.js';
import { endless } from './feats.js';

/** What each class wears before it finds anything better. */
const WORN = {
  fighter: 'Plate Mail',
  paladin: 'Plate Mail',
  ranger: 'Studded Leather',
  cleric: 'Chain Mail',
  thief: 'Leather Armour',
  mage: 'Robe',
};

/** The find that somebody has in a place, if there is one. */
export const at = (m, place) => m.finds.find(k => placeOf(k) === place);
/** Numbers of somebody with finds, the smith's work and talents counted. */
export function full(m) {
  const B = stats(m),
    W = WEAPONS[weaponOf(m)],
    G = m.finds.map(k => GEAR[k]),
    sum = k => G.reduce((n, g) => n + (g[k] || 0), 0);
  // A find has its own number only. What the smith did belongs to the ordinary weapon or armour.
  const w = at(m, 'weapon') ? 0 : m.plus.w,
    a = at(m, 'armour') ? 0 : m.plus.a,
    magic = GEAR[at(m, 'weapon')];
  const more = { hit: sum('hit') + w, dmg: sum('dmg') + w };
  return {
    ...B,
    ac: B.ac + (W.ac || 0) - sum('ac') - a,
    mv: B.mv + (W.mv || 0) + sum('mv'),
    hit: B.hit + more.hit,
    dmg: B.dmg + more.dmg,
    arc: B.arc && { hit: B.arc.hit + more.hit, plus: B.arc.plus + more.dmg },
    pow: B.pow + (isA(m, 'mage') ? w + (magic?.rolled ? magic.hit : 0) : 0) + sum('pow'),
  };
}
export const maxOf = m => full(m).max;
export const mend = (m, n) => {
  m.hp = Math.max(1, Math.min(maxOf(m), m.hp + n));
};
/** The number of what somebody has in a place: that of a find, or else what the smith has done. */
export function plusAt(m, place) {
  const f = at(m, place);
  return f ? numberOf(f) : place === 'weapon' ? m.plus.w : place === 'armour' ? m.plus.a : 0;
}
const placeAt = s => (s === 'w' ? 'weapon' : 'armour');
/** How far the weapon ('w') or the armour ('a') of somebody has been improved. */
export const stepOf = (m, s) => plusAt(m, placeAt(s)) || 0;
/** Bastien can improve everything but what has a name of its own. */
export function mayImprove(m, s) {
  const f = at(m, placeAt(s));
  return !f || !!GEAR[f].rolled;
}
/** Somebody with a weapon or armour that is one step better. It is the thing itself that changes, and it stays so in every hand. */
export function improved(m, s) {
  const f = at(m, placeAt(s));
  return f
    ? { ...m, finds: m.finds.map(k => (k === f ? k.replace(/\+\d/, `+${numberOf(k) + 1}`) : k)) }
    : { ...m, plus: { ...m.plus, [s]: (m.plus[s] || 0) + 1 } };
}
export const improve = (m, s) => {
  const { plus, finds } = improved(m, s);
  Object.assign(m, { plus, finds });
};
/** What somebody's weapon or armour is called. A find may have a name that does not say what kind of weapon it is: see `kindOf`. */
export function called(m, s) {
  const place = s === 'w' ? 'weapon' : 'armour',
    f = GEAR[at(m, place)],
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
    half = ([a, b, c]) => (a * (b + 1)) / 2 + c,
    mean = half([n, q, p]) + (again ? half(again) : 0),
    fire = m.finds.some(f => GEAR[f].fire),
    slow = !!W.cd && !endless(m);
  return {
    n: W.n,
    d: W.d,
    dmg: written([n, q, p]) + (again ? `, ${written(again)}` : ''),
    mean,
    fire,
    slow,
    // What it does in a round on the whole. Fire burns with every hit, so twice for what is thrown twice, and whoever has to load only shoots every second round.
    round: (mean + (fire ? 3.5 * (again ? 2 : 1) : 0)) / (slow ? W.cd : 1),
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
export const calledWhole = m => (called(m, 'w').includes(kindOf(m)) ? called(m, 'w') : `${called(m, 'w')} (${kindOf(m)})`);
