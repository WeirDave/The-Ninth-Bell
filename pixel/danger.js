// How strong the enemies are: the setting "Enemies", and what it adds to them. Plain data and pure functions.
//
// The setting is kept as a number, in the options and as `S.tough` in the saved game. Before version 4.32.0 there were two: 0, which was
// called "Ordinary", and 1. A game from that time goes on exactly as it was, and its 0 is now called "Gentle".
export const GENTLE = 0, STRONGER = 1, ORDINARY = 2;
/** In the order in which a click goes through them. A description has room for two lines of the settings. */
export const STRENGTHS = [
  { k: GENTLE, n: 'Gentle', d: 'Three or four people seldom lose. For one or two it is the same as "Ordinary".' },
  { k: ORDINARY, n: 'Ordinary', d: 'From the third level on, a party of three or four has to watch out.' },
  { k: STRONGER, n: 'Stronger', d: 'Tougher enemies, who hit harder and more often from the first level on.' },
];
export const strength = k => STRENGTHS.find(q => q.k === k) || STRENGTHS[1];
export const harder = k => STRENGTHS[(STRENGTHS.indexOf(strength(k)) + 1) % STRENGTHS.length].k;
/** The option as it was stored. An older version kept yes or no, and a no was the default there too. */
export const readStrength = v => v === true ? STRONGER : STRENGTHS.some(q => q.k === v) ? v : ORDINARY;

/**
 * What comes on top of an enemy on each level: `hp` multiplies its hit points, `hit` is steps of 5%, `dmg` is added to every blow. `keen` draws the
 * enemies to somebody who has already been struck in this round. `boss` holds the same for a boss, with the dice of the floor that he marks.
 */
const ON_TOP = {
  [ORDINARY]: {
    hp: [1, 1.1, 1.15, 1.2, 1.2, 1.3], hit: [0, 1, 2, 2, 2, 2], dmg: [0, 3, 4, 6, 7, 10], keen: 2,
    boss: { hp: [1, 1, 1.1], hit: [1, 2, 2], dmg: [3, 3, 6], doom: [3, 4, 6] },
  },
  [STRONGER]: {
    hp: [1.15, 1.15, 1.15, 1.15, 1.1, 1.1], hit: [1, 2, 2, 2, 2, 2], dmg: [1, 3, 4, 4, 5, 6], keen: 3,
    boss: { hp: [1, .9, .8], hit: [1, 1, 1], dmg: [2, 2, 3], doom: [3, 4, 5] },
  },
};
/** How much of it a party of three meets. One or two people have enough to do as it is, and meet none of it. */
const THREE = { [ORDINARY]: .74, [STRONGER]: .5 };
/** What the setting adds to the enemies of a level, for a party of this size. */
export function edgeOf(tough, depth, size) {
  const T = ON_TOP[tough], k = size > 3 ? 1 : size === 3 ? THREE[tough] : 0, i = Math.max(1, Math.min(6, depth)) - 1, j = i >> 1, none = { hp: 1, hit: 0, dmg: 0, doom: 3 };
  if (!T || !k) return { ...none, keen: 0, boss: none };
  const at = (Q, n) => ({ hp: Q.hp[n] < 1 ? Q.hp[n] : 1 + (Q.hp[n] - 1) * k, hit: Math.round(Q.hit[n] * k), dmg: Math.round(Q.dmg[n] * k) });
  return { ...at(T, i), keen: T.keen, boss: { ...at(T.boss, j), doom: T.boss.doom[j] } };
}
