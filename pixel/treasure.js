// What the abbey holds, and how it is rolled: first what kind of thing, then which one, how good it is, and whether it has a power. Every piece is
// what its name says and nothing more. Bastien's work stays with the weapon he did it on.
import { WEAPONS, mayUse } from './weapons.js';

const ALL = ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage'];
/** The best that anybody finds. How deep the party has to be for each step is in ODDS. */
export const TOP = 5;
/** The light on a weapon of each step, as in the forge. */
const LIGHT = [, ['b8d8f0', 'ffffff'], ['58c8f8', 'e8fcff'], ['ffc840', 'fff8c0'], ['ff8a5a', 'ffe8d0'], ['c88aff', 'f8ecff']];
/** What a weapon can do beside its number. */
export const POWERS = {
  flame: { n: 'Flaming', d: 'Burns for 1d6 more.', fire: 1, light: ['ff8a28', 'fff0a0'] },
  ward: { n: 'Warding', d: 'Enemies hit 5% less often.', ac: 1 },
  swift: { n: 'Swift', d: 'Moves one square further.', mv: 1 },
};
/** Body armour is found for the class that wears that kind. The last word is whose drawing in worn.js it shares. */
const ARMOUR = {
  plate: ['Plate Mail', ['fighter', 'paladin'], 'plate'],
  mail: ['Chain Mail', ['cleric'], 'chain'],
  studded: ['Studded Leather', ['ranger'], 'shadow'],
  leather: ['Leather Armour', ['thief'], 'shadow'],
  robe: ['Robe', ['mage'], 'cloak'],
};
const PAY = [0, 60, 150, 260, 400, 560],
  steps = Array.from({ length: TOP }, (_, i) => i + 1),
  less = n => `Enemies hit ${5 * n}% less often.`;
/** Everything that is rolled, in the form that GEAR in rules.js describes. `rolled` says which part of the table it is from, and `arm` which weapon it is. */
export const ROLLED = {};
for (const [k, W] of Object.entries(WEAPONS))
  for (const n of steps)
    for (const p of [null, ...Object.keys(POWERS)]) {
      const { n: word, d, light, ...does } = POWERS[p] || {};
      ROLLED[`${k}+${n}${p ? '-' + p : ''}`] = {
        n: `${word ? word + ' ' : ''}${W.n} +${n}`,
        cls: ALL.filter(c => mayUse(c, k)),
        d: `+${5 * n}% to hit and +${n} damage.${d ? ' ' + d : ''}`,
        hit: n,
        dmg: n,
        ...does,
        price: (W.cost || 50) + PAY[n] + (p ? 60 : 0),
        pal: Object.fromEntries((light || LIGHT[n]).map((c, i) => ['cw'[i], c])),
        slot: 'arm',
        arm: k,
        rolled: 'weapon',
        ...(d && { power: d }),
      };
    }
for (const n of steps) {
  for (const [k, [name, cls, look]] of Object.entries(ARMOUR))
    ROLLED[`${k}+${n}`] = {
      n: `${name} +${n}`,
      cls,
      look,
      d: less(n),
      ac: n,
      price: 50 + PAY[n],
      pal: {},
      rolled: 'armour',
      ...(k === 'robe' && { pic: 'worn_robe' }),
      ...(k === 'mail' && { pic: 'find_mail' }),
      ...((k === 'studded' || k === 'leather') && { pic: 'worn_leather' }),
    };
  ROLLED[`shield+${n}`] = {
    n: `Shield +${n}`,
    cls: ['fighter', 'paladin', 'ranger', 'cleric'],
    d: `${less(n)} Needs a weapon for one hand.`,
    ac: n,
    hand: 1,
    look: 'lowgate',
    price: 50 + PAY[n],
    pal: {},
    at: 'offhand',
    rolled: 'armour',
  };
}

/** How often each kind of thing turns up, in a hundred. A `wonder` is a ring, a cloak, boots and the like, and a `relic` a weapon or armour with a name of its own. */
export const KINDS = { weapon: 42, armour: 18, wonder: 26, relic: 14 };
/** How often a weapon or armour is +1, +2 and so on, in a hundred, on each level of the abbey. */
export const ODDS = [
  [65, 35],
  [40, 60],
  [15, 45, 40],
  [5, 25, 45, 25],
  [0, 10, 35, 35, 20],
  [0, 5, 20, 40, 35],
];
/** One weapon in this many has a power. */
const POWER = 5;
/** Swords are the most common, and Bastien's rarer weapons are rare here too. */
const weigh = k => (['sword', 'broad', 'short'].includes(k) ? 6 : WEAPONS[k].cost ? 1 : 3);
/** One of the names in `T`, each as often as its number says. */
function among(r, T) {
  const L = Object.entries(T);
  let n = r() * L.reduce((a, q) => a + q[1], 0);
  return (L.find(q => (n -= q[1]) < 0) || L.at(-1))[0];
}
const one = (r, L) => L[Math.floor(r() * L.length)];
/**
 * Rolls one thing for level `d` with the dice `r`. `named` are the wonders and relics that can still turn up, as { wonder, relic }: there is only one
 * of each in a game. Once a list is empty, a weapon comes instead.
 */
export function roll(r, d, named) {
  let kind = among(r, KINDS);
  if (named[kind]) {
    if (named[kind].length) return one(r, named[kind]);
    kind = 'weapon';
  }
  const n = +among(r, { ...ODDS[Math.min(ODDS.length, Math.max(1, d)) - 1] }) + 1;
  // One piece of armour in four is a shield.
  if (kind === 'armour') return `${r() < 0.25 ? 'shield' : one(r, Object.keys(ARMOUR))}+${n}`;
  const k = among(r, Object.fromEntries(Object.keys(WEAPONS).map(q => [q, weigh(q)])));
  return `${k}+${n}${r() * POWER < 1 ? '-' + one(r, Object.keys(POWERS)) : ''}`;
}
