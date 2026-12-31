// The spells, cantrips and prayers that can be chosen after a rest, beside the first ones, which stand in rules.js. Plain data and words.
// `sp` is a spell of a mage, `can` a cantrip and `pr` a prayer of a cleric. `lvl` is the level of its owner at which it opens, and 1 if there is none.
// `each` is how many casts one choice gives, where that is not `uses`. `save` is the kind of saving throw against it, and `sure` leaves none.
// `only` strikes nobody but enemies, `living` nobody but the living, `people` nobody but those with the shape of a person, and leaders never obey `common` ones.
// `dice` is the harm of a blast, `cone` the length and half the angle of what spreads out from the caster, and `gives` the mark that it leaves on an ally.
export const MAGIC = {
  // Cantrips of a mage. They never run out, and one of them is ready at a time. `aim` is in steps of 5%.
  spark: {
    n: 'Spark',
    t: 'enemy',
    range: 9,
    can: 1,
    aim: 3,
    shot: 'spark',
    d: 'Lightning leaps at an enemy for {dmg}. It hits 15% more often than Firefinger.',
  },
  rime: {
    n: 'Chill',
    t: 'enemy',
    range: 6,
    can: 1,
    shot: 'frost',
    d: 'Frost for {dmg}. The enemy walks only half as far in its next turn.',
  },
  dazzle: {
    n: 'Coloured Lights',
    t: 'enemy',
    range: 7,
    can: 1,
    shot: 'dazzle',
    d: 'Lights burst for {dmg}. In its next turn the enemy hits 20% less often.',
  },
  // Spells of a mage.
  hands: {
    n: 'Burning Hands',
    t: 'cone',
    cone: [2.3, 0.8],
    range: 2,
    uses: 2,
    sp: 1,
    save: 'spell',
    dice: [3, 6],
    d: 'A fan of fire, two squares long. {blast} to everybody in it, your own people too.',
  },
  shield: { n: 'Shield', t: 'self', uses: 1, sp: 1, d: 'For this whole fight, shots hit {name} 40% less often, and blows 10%.' },
  orb: {
    n: 'Shining Orb',
    t: 'enemy',
    range: 9,
    uses: 1,
    sp: 1,
    aim: 3,
    shot: 'orb',
    save: 'spell',
    d: 'Throw it for {dmg}. An enemy that is hit may be blinded for two rounds.',
  },
  charm: {
    n: 'Charm Person',
    t: 'enemy',
    range: 8,
    uses: 1,
    sp: 1,
    save: 'spell',
    living: 1,
    common: 1,
    d: 'A living enemy may fight for you for three rounds. Not the undead.',
  },
  acid: {
    n: 'Acid Arrow',
    t: 'enemy',
    range: 10,
    uses: 1,
    sp: 1,
    lvl: 3,
    sure: 1,
    d: 'Never misses. {blast} damage now, and 2d6 in each of its next three turns.',
  },
  unseen: {
    n: 'Invisibility',
    t: 'friend',
    range: 5,
    uses: 1,
    sp: 1,
    lvl: 3,
    gives: 'hidden',
    d: 'Nobody can see you or an ally until they act. That attack hits 20% more often.',
  },
  slow: {
    n: 'Slow',
    t: 'tile',
    range: 8,
    rad: 1.5,
    uses: 1,
    sp: 1,
    lvl: 3,
    save: 'spell',
    only: 1,
    d: 'Three rounds: enemies in the area walk half as far, and hit 20% less often.',
  },
  ice: {
    n: 'Ice Storm',
    t: 'tile',
    range: 9,
    rad: 2.3,
    uses: 1,
    sp: 1,
    lvl: 5,
    sure: 1,
    dice: [3, 8],
    d: '{blast} to everybody in a wide circle, and nobody can resist. It puts out fire.',
  },
  stone: {
    n: 'Stoneskin',
    t: 'friend',
    range: 5,
    uses: 1,
    sp: 1,
    lvl: 5,
    gives: 'stone',
    d: 'For this whole fight, all harm to you or an ally is 4 points less.',
  },
  cone: {
    n: 'Cone of Cold',
    t: 'cone',
    cone: [5.4, 0.5],
    range: 5,
    uses: 1,
    sp: 1,
    lvl: 7,
    save: 'spell',
    dice: [6, 6],
    d: '{blast} to everybody in a cone five squares long. It slows whoever is left.',
  },
  // Prayers of a cleric.
  protect: {
    n: 'Holy Circle',
    t: 'friend',
    range: 5,
    uses: 1,
    pr: 1,
    gives: 'safe',
    d: 'For this whole fight, enemies hit you or an ally 20% less often.',
  },
  command: {
    n: 'Command',
    t: 'enemy',
    range: 8,
    uses: 2,
    pr: 1,
    save: 'spell',
    common: 1,
    d: '"Kneel!" The enemy may lose its next turn, and is easier to hit.',
  },
  hold: {
    n: 'Hold Person',
    t: 'tile',
    range: 8,
    rad: 1,
    uses: 1,
    pr: 1,
    lvl: 3,
    save: 'death',
    only: 1,
    people: 1,
    common: 1,
    d: 'Enemies in the area may stand still for two rounds. Every attack on them hits.',
  },
  spirit: {
    n: 'Ringing Hammer',
    t: 'self',
    range: 8,
    uses: 1,
    pr: 1,
    lvl: 3,
    shot: 'spirit',
    d: 'For four rounds a hammer strikes the nearest enemy by itself for {dmg}.',
  },
  aid: {
    n: 'Aid',
    t: 'friend',
    range: 5,
    uses: 1,
    pr: 1,
    lvl: 3,
    gives: 'aided',
    d: 'For this fight, you or an ally have 12 more hit points and +5% to hit.',
  },
  serious: {
    n: 'Mend Deep Wounds',
    brief: 'Mend Wounds',
    t: 'ally',
    range: 5,
    uses: 1,
    pr: 1,
    lvl: 5,
    d: 'Heal an ally for 3d8+8. It also gets a fallen ally back up.',
  },
  prayer: {
    n: 'Prayer',
    t: 'self',
    uses: 1,
    pr: 1,
    lvl: 5,
    d: 'Three rounds: the party hits 10% more often. Enemies hit and resist 10% less.',
  },
  flames: {
    n: 'Flame Strike',
    t: 'tile',
    range: 9,
    rad: 1,
    uses: 1,
    pr: 1,
    lvl: 7,
    save: 'spell',
    dice: [6, 6],
    holy: 1,
    d: 'A column of holy fire: 6d6 to everybody in a small area, your own people too.',
  },
};
/** The pages on which they are chosen: { id, n, d, L }, with one line about what they have in common. No page holds more than eight. */
export const PAGES = {
  cantrip: {
    of: 'mage',
    n: 'Cantrip',
    d: 'A cantrip never runs out. One of them is ready at a time.',
    L: ['ember', 'spark', 'rime', 'dazzle'],
  },
  harm: {
    of: 'mage',
    n: 'Harm',
    d: 'Spells that hurt enemies.',
    L: ['missile', 'hands', 'orb', 'bolt', 'fireball', 'acid', 'ice', 'cone'],
  },
  hinder: { of: 'mage', n: 'Hinder', d: 'Spells that stop enemies, or turn them.', L: ['sleep', 'grease', 'web', 'charm', 'slow'] },
  protect: { of: 'mage', n: 'Protect', d: 'Spells for yourself and your companions.', L: ['mirror', 'haste', 'shield', 'unseen', 'stone'] },
  heal: {
    of: 'cleric',
    n: 'Heal and bless',
    d: 'Prayers for yourself and your companions.',
    L: ['cure', 'bless', 'protect', 'aid', 'serious', 'prayer'],
  },
  strike: { of: 'cleric', n: 'Strike and stop', d: 'Prayers against enemies.', L: ['command', 'hold', 'spirit', 'flames'] },
};
/** Enemies that Hold Person does not work on, because they are nobody any more. */
export const BEASTS = [
  'hound',
  'heap',
  'cinder',
  'iron',
  'slag',
  'rat',
  'jelly',
  'spiderling',
  'spider',
  'cube',
  'hellhound',
  'mimic',
  'marrow',
];

const half = (lo, hi, dice) => `takes ${lo} to ${hi} damage (${dice}), or half of that if they resist`;
/** What each of them does, for somebody who has never played: every die is also given as a range. Three lines of 416 pixels at most. */
const more = has => (has('bolts') ? 1 : 0),
  leaps = has => (has('kindle') ? ' It leaps on to another enemy within two squares.' : '');
export const MAGIC_TEXT = {
  ember: (u, has) =>
    `A small flame that never runs out. It flies up to 6 squares and lights grease, webs and oil barrels.${has('kindle') ? ' It leaps on to another enemy within two squares.' : ' Good for setting traps alight.'}`,
  spark: (u, has) =>
    `A small crackle of lightning that never runs out. It flies up to 9 squares and hits more often than the other cantrips, but it does a little less damage than Firefinger and lights nothing.${leaps(has)}`,
  rime: (u, has) =>
    `A breath of frost that never runs out. It flies up to 6 squares and does the least harm, but whoever is hit walks only half as far in its next turn. Good for keeping strong enemies away.${leaps(has)}`,
  dazzle: (u, has) =>
    `Bright lights that never run out. They fly up to 7 squares and hardly hurt, but whoever is hit is dazzled, and hits 20% less often in its next turn. Good against one dangerous enemy.${leaps(has)}`,
  hands: (u, has) =>
    `Fire shoots from both hands and spreads out in front of ${u.name}, two squares far. ${has('sculpt') ? 'Every enemy in it' : 'Everybody in it, your own people too,'} ${half(3 + more(has), 18 + 6 * more(has), `${3 + more(has)}d6`)}. It also lights grease, webs and barrels.`,
  shield: u =>
    `A disc of force floats in front of ${u.name} until the end of the fight. Arrows and other shots hit 40% less often, and blows from close by 10% less often. Best against rooms with many archers.`,
  orb: (u, has) =>
    `A shining ball that has to hit its target, and does ${3 + more(has)} to ${18 + 6 * more(has)} damage (${3 + more(has)}d6). Unless the enemy resists, it is also blinded: for ${has('extend') ? 'four' : 'two'} rounds it hits 40% less often. Good against the most dangerous one.`,
  charm: (u, has) =>
    `One living enemy believes that you are its friend, unless it resists. For ${has('extend') ? 'six' : 'three'} rounds it attacks the other enemies, and they do not strike back. It does not work on the undead, or on leaders.`,
  acid: (u, has) =>
    `An arrow of acid that never misses. It does ${2 + more(has)} to ${12 + 6 * more(has)} damage (${2 + more(has)}d6) at once, and 2 to 12 damage (2d6) in each of the next three turns. Meanwhile no wound of the enemy can close. Best early, on a strong enemy.`,
  unseen: () =>
    'You or a companion cannot be seen until they attack, cast something or use anything. Enemies pick somebody else, even from close by. The attack that ends it hits more often, and a Backstab does its full harm.',
  slow: (u, has) =>
    `Enemies in an area three squares wide move as if through water for ${has('extend') ? 'six' : 'three'} rounds, unless they resist. They walk half as far, hit 20% less often, and strike only once. Your own people are not slowed.`,
  ice: (u, has) =>
    `Hail falls on an area five squares wide. ${has('sculpt') ? 'Every enemy in it' : 'Everybody in it, your own people too,'} takes ${3 + more(has)} to ${24 + 8 * more(has)} damage (${3 + more(has)}d8), and nobody can resist it. It also hurts what fire cannot hurt, and puts out every fire there.`,
  stone: () =>
    'The skin of you or a companion turns to stone until the end of the fight. Everything that hurts them does 4 points less, but always at least 1. Best against many weak blows.',
  cone: (u, has) =>
    `Icy wind spreads out from ${u.name}, five squares far. ${has('sculpt') ? 'Every enemy in it' : 'Everybody in it, your own people too,'} ${half(6 + more(has), 36 + 6 * more(has), `${6 + more(has)}d6`)}. Whoever is still standing walks only half as far in the next turn.`,
  turn: () =>
    'Holds up the holy sign. Undead within four squares may flee for two rounds, the weaker ones more often. Every cleric always has it, and it does not have to be chosen.',
  cure: (u, has) =>
    `A touch of light that heals you or a companion for ${has('balm') ? '10 to 17' : '6 to 13'} hit points, or more with high Wisdom. It also gets somebody who has fallen back on their feet. It works up to 5 squares away.`,
  bless: (u, has) =>
    `For ${has('ward') ? 'five' : 'three'} rounds, everybody in the party hits 10% more often.${has('ward') ? ' Enemies hit them 10% less often.' : ''} Best at the start of a fight, before anybody has attacked.`,
  protect: () =>
    'A holy circle goes with you or one companion until the end of the fight. Every enemy hits whoever stands in it 20% less often. Good for somebody in the front row, or for a mage.',
  command: () =>
    '"Kneel!" Unless the enemy resists, it falls to its knees and does nothing in its next turn. Until then, everybody hits it 20% more often. It works on the living and the undead, but not on leaders.',
  hold: () =>
    'Enemies with the shape of a person, in an area of five squares, stand frozen for two rounds unless they resist. Every attack on them hits, and does not free them. It does not work on beasts or leaders.',
  spirit: u =>
    `A glowing hammer appears beside ${u.name}. At the end of each of the next four rounds it attacks the nearest enemy within 8 squares by itself. ${u.name} is free to do other things meanwhile.`,
  aid: () =>
    'Gives you or a companion 12 more hit points until the end of the fight, even above their full number, and +5% to hit. Best before somebody is hurt. It cannot be given twice to the same person.',
  serious: (u, has) =>
    `A stronger prayer than Cure Wounds. It heals you or a companion for ${has('balm') ? '15 to 36' : '11 to 32'} hit points, or more with high Wisdom, and gets somebody who has fallen back on their feet. It works up to 5 squares away.`,
  prayer: (u, has) =>
    `For ${has('ward') ? 'five' : 'three'} rounds the whole party hits 10% more often, every enemy hits ${has('ward') ? 20 : 10}% less often, and enemies resist spells and prayers 10% less. It adds to Bless. Best before the strongest spells.`,
  flames: () =>
    `A column of fire falls from above on an area of five squares. Everybody in it, your own people too, ${half(6, 36, '6d6')}. Enemies that fire cannot hurt still take half of it.`,
};
