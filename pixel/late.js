// What the last two levels of the abbey hold, and what Bastien can do with the bronze from there. Each of these changes how somebody fights, and not
// only a number. The words and the numbers are here, what they do in a fight is in feats.js, and how they look on somebody is in worn.js.
/** The level that has to be reached before anybody finds one of these, or Bastien or Pell has one for sale. */
export const LATE_FROM = 5;
const ALL = ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage'];
/** Finds, in the form that GEAR in rules.js describes. `late` keeps them for the last levels, and `ab` is an action that they add. */
export const LATE_GEAR = {
  shortway: {
    n: 'Boots of the Short Way',
    cls: ALL,
    late: 1,
    at: 'feet',
    mv: 2,
    ab: 'step',
    price: 260,
    pal: { a: 'a872f0' },
    pic: 'late_boots',
    d: 'Two squares further. Every second round, a free step to any square in sight, up to five away.',
  },
  casting: {
    n: "Morrow's Own Casting +2",
    cls: ['fighter', 'paladin', 'cleric'],
    late: 1,
    ac: 2,
    price: 260,
    pal: { M: 'b8703a' },
    pic: 'late_plate',
    d: 'Enemies hit 10% less often, and whoever strikes the wearer up close is burned for 2d6.',
  },
  soot: {
    n: 'Mantle of Soot +3',
    cls: ['mage', 'thief', 'ranger'],
    late: 1,
    ac: 3,
    price: 240,
    pal: { b: '4c4658', B: '221e2c' },
    pic: 'late_mantle',
    d: 'The wearer begins every fight hidden, and is hit 15% less often.',
  },
  founder: {
    n: "The Bellfounder's Hands",
    cls: ['fighter', 'paladin', 'ranger', 'cleric'],
    late: 1,
    at: 'hands',
    dmg: 3,
    price: 250,
    pal: { a: 'c88848' },
    pic: 'late_hands',
    d: '+3 damage with every blow. The first that hits in every round knocks the enemy back two squares.',
  },
  tenth: {
    n: 'The Tenth Stroke +2',
    cls: ['fighter', 'paladin'],
    late: 1,
    hit: 2,
    dmg: 2,
    price: 300,
    pal: { c: 'ffb45a', w: 'fff0c8' },
    slot: 'arm',
    arm: 'hammer',
    d: '+10% to hit and +2 damage. Every blow also rings through all enemies beside the first, for 1d6.',
  },
  longshadow: {
    n: 'Longshadow +3',
    cls: ['thief', 'ranger'],
    late: 1,
    hit: 3,
    dmg: 3,
    price: 300,
    pal: { m: '7a6ab0' },
    slot: 'arm',
    arm: 'composite',
    d: '+15% to hit and +3 damage. Half of all attacks from hiding do not give its owner away.',
  },
  beads: {
    n: 'Thirty-One Beads',
    cls: ['cleric', 'paladin'],
    late: 1,
    at: 'neck',
    price: 240,
    pal: { a: 'e04a42' },
    pic: 'late_beads',
    d: 'Whoever the wearer heals is protected until the end of the fight: enemies hit them 20% less often.',
  },
  voices: {
    n: 'Ring of Two Voices',
    cls: ['mage'],
    late: 1,
    at: 'ring',
    price: 250,
    pal: {},
    pic: 'late_voices',
    d: 'The first spell of every fight is not used up.',
  },
  warden: {
    n: 'Crown of the Last Warden +1',
    cls: ['fighter', 'paladin', 'cleric'],
    late: 1,
    ac: 1,
    at: 'head',
    price: 240,
    pal: {},
    pic: 'late_helm',
    d: 'Hit 5% less often. Whenever a companion falls, the wearer has two turns in the next round.',
  },
  quiver: {
    n: 'Gloves of the Endless Quiver',
    cls: ['ranger', 'thief', 'fighter'],
    late: 1,
    at: 'hands',
    dmg: 2,
    price: 240,
    pal: { a: '5cae5e' },
    pic: 'late_gloves',
    d: '+2 damage. Shots and throws are never used up, and a crossbow is ready in every round.',
  },
};
/** What Bastien can do for somebody's weapon, for good. A second kind can be added later, for more gold. It goes over to every other weapon that they take up. `c` is the light round the weapon, and `s` says it in a few words. */
export const CORE_COST = 400,
  SECOND_COST = 600;
/** The kinds of bronze that somebody has in their weapon. */
export const coresOf = m => [m.core, m.core2].filter(k => CORES[k]);
/** With bronze in what a cleric carries, each prayer that heals gives this much more for every kind. */
export const CHIME = 6;
export const CORES = {
  ember: {
    n: 'Ember Bronze',
    d: 'The first hit in every round burns for 2d6 more, and lights what burns.',
    c: '#ff8a30',
    s: 'The first hit of a round burns, 2d6.',
  },
  toll: {
    n: 'Tolling Bronze',
    d: 'The first hit in every round deafens the enemy: it hits 20% less often in its next two turns.',
    c: '#ffe070',
    s: 'The first hit of a round deafens.',
  },
  weight: {
    n: 'Heavy Bronze',
    d: 'One hit in two knocks the enemy down, whatever the weapon is.',
    c: '#e0a070',
    s: 'One hit in two knocks down.',
  },
};
