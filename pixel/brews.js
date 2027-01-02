// The potions that Pell sells besides the one that heals. Everybody carries their own (see goods.js), and drinks them in a fight. No drawing.
// `price` is what the 3D version asks, in the measure of this one, `there` is their name in that version, and `from` is the level that the party
// has to have reached before Pell has any. `gives` is the mark that a potion leaves on whoever drinks it, until the fight is over.
// `hue` is the colour of what is in the bottle.
import { hash } from './noise.js';

const drink = o => ({ brew: 1, range: 1.5, t: 'friend', ...o });
export const BREWS = {
  xheal: drink({
    n: 'Potion of Strong Healing',
    brief: 'Strong Healing',
    t: 'ally',
    price: 75,
    there: 'xheal',
    hue: '#e0444a',
    heals: [6, 4, 6],
    d: 'Heal yourself or someone beside you for 6d4+6. It gets the fallen up.',
    says: 'Heals 12 to 30 hit points, and gets the fallen up. It also works on a neighbour.',
  }),
  giant: drink({
    n: 'Potion of Great Strength',
    brief: 'Great Strength',
    price: 90,
    there: 'giant',
    hue: '#a86a2c',
    gives: 'mighty',
    d: 'Until the end of the fight, blows from close by hit 10% more often and do 5 more damage.',
    says: 'Until the end of a fight, blows from close by hit 10% more often and do 5 more damage.',
  }),
  speed: drink({
    n: 'Potion of Speed',
    price: 85,
    there: 'speed',
    hue: '#d8c04a',
    gives: 'quick',
    d: 'Whoever drinks it can move and act twice in this round, and in the next two.',
    says: 'In a fight, whoever drinks it can move and act twice for three rounds.',
  }),
  invis: drink({
    n: 'Potion of Invisibility',
    brief: 'Invisibility',
    price: 65,
    there: 'invis',
    hue: '#9fc4cf',
    from: 2,
    gives: 'hidden',
    d: 'Enemies cannot see whoever drinks it until they attack, cast something or use anything.',
    says: 'In a fight, enemies cannot see whoever drinks it until they attack, cast something or use anything.',
  }),
  antidote: drink({
    n: 'Antidote',
    price: 30,
    there: 'antidote',
    hue: '#5d9a4a',
    gives: 'proof',
    d: 'Ends paralysis, slowness, poison and weakness. Until the end of the fight nothing can cause them again.',
    says: 'Ends paralysis, slowness, poison and weakness in a fight, and nothing can cause them again until it is over.',
  }),
  fireward: drink({
    n: 'Potion of Fire Resistance',
    brief: 'Fire Resistance',
    price: 50,
    there: 'fire',
    hue: '#e07b2c',
    gives: 'cooled',
    d: 'Fire does only half its damage until the end of the fight.',
    says: 'Fire does only half its damage to whoever drinks it, until the end of a fight.',
  }),
  // Not a drink: it is thrown. `fire` is the harm where it breaks, and `splash` that on the four squares beside. It is only sold, so the dice for what is found fall as they did.
  flameoil: {
    brew: 1,
    t: 'tile',
    range: 5,
    rad: 1,
    fire: [2, 6],
    splash: [1, 3],
    n: 'Flask of Burning Oil',
    many: 'Flasks of Burning Oil',
    brief: 'Burning Oil',
    // It is gone with one throw, and two or three of them see Old Marrow off.
    price: 30,
    there: 'oil',
    hue: '#ff9a3c',
    from: 3,
    d: 'Throw it at an enemy: 2d6 fire, and 1d3 on the squares beside. Trolls and Old Marrow stop healing while they burn. A miss lands close by.',
    says: 'Throw it up to five squares: 2 to 12 fire damage, and a little to those beside. Trolls and Old Marrow cannot heal a burned wound.',
  },
};
const whole = n => (Number.isFinite(n) && n > 0 ? Math.min(1e6, Math.floor(n)) : 0);
/** The potions out of something that may come from anywhere, as { kind: how many }, without those that there are none of. */
export const brewsIn = q =>
  Object.fromEntries(
    Object.keys(BREWS)
      .map(k => [k, q && typeof q === 'object' && Object.hasOwn(q, k) ? whole(q[k]) : 0])
      .filter(([, n]) => n),
  );

/** How often each kind is found, 'heal' being the Healing Potion. These are the numbers of `genItem` in src/items.js. */
const FOUND = depth => ({
  heal: 10,
  xheal: depth * 1.6,
  antidote: 3,
  speed: 1.5,
  giant: 1.5,
  invis: 1.5,
  fireward: depth > 2 ? 2 : 0.5,
});
/** Chance that is always the same for a place of a game, so that no other dice of the game fall differently because of it. */
const chanceAt = (S, id, n) =>
  hash(
    S.seed | 0,
    S.depth * 97 + n,
    [...id].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7),
  );
/** Which kind of potion lies at `id`, the bottle `n` of those there. With `special` off the list, it can be a Healing Potion. */
export function kindAt(S, id, n = 0, special = false) {
  const L = Object.entries(FOUND(S.depth)).filter(([k]) => !special || k !== 'heal');
  let q = chanceAt(S, id, n) * L.reduce((t, [, w]) => t + w, 0);
  return (L.find(([, w]) => (q -= w) < 0) || L[0])[0];
}
/** Whether a fight leaves one special potion instead of the usual ones: once in three times. */
export const isSpecial = (S, id) => chanceAt(S, id, 50) < 1 / 3;
/** What `many` bottles at `id` are, as { potions, brews }. `brews` is left out where all of them only heal. */
export function bottlesAt(S, id, many) {
  const got = { potions: 0 };
  for (let i = 0; i < many; i++) {
    const k = kindAt(S, id, i);
    if (k === 'heal') got.potions++;
    else (got.brews ||= {})[k] = (got.brews[k] || 0) + 1;
  }
  return got;
}
/** The name of a potion with its article. */
export const aBrew = k => `${/^[AEIOU]/.test(BREWS[k].n) ? 'an' : 'a'} ${BREWS[k].n}`;
/** The potions of `got` in words, as a list. */
export const wordsOf = got => [
  ...(got.potions ? [got.potions > 1 ? `${got.potions} healing potions` : 'a healing potion'] : []),
  ...Object.entries(brewsIn(got.brews)).map(([k, n]) =>
    n > 1 ? `${n} ${BREWS[k].many || BREWS[k].n.replace(/^(Potion|Antidote)/, '$1s')}` : aBrew(k),
  ),
];
/** How many bottles `got` has, of all kinds. */
export const countOf = got => Object.values(brewsIn(got.brews)).reduce((n, q) => n + q, whole(got.potions));
/** The pictures of the first three bottles of `got`. The special ones come first. */
export const bottlesOf = got =>
  [...Object.entries(brewsIn(got.brews)), ['potion', whole(got.potions)]].flatMap(([k, n]) => Array(Math.min(3, n)).fill(k)).slice(0, 3);
