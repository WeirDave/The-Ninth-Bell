// Talents: one is chosen at levels 3, 5, 7 and 9. rules.js, combat.js and tactics.js ask `has(ch, id)`.
export const AT = [3, 5, 7, 9];
const W = 'warrior',
  R = 'rogue',
  P = 'priest',
  M = 'wizard';
export const TALENTS = {
  // Warriors
  follow: { g: W, n: 'Follow Through', d: 'Whenever a melee attack of yours kills an enemy, you attack again at once.' },
  challenge: {
    g: W,
    n: 'Challenge',
    d: 'You gain a new skill. Every enemy within thirty feet turns on you, and for eight seconds your armour class is 3 points better.',
    skill: 1,
  },
  tough: { g: W, n: 'Hard to Kill', d: 'You gain 2 hit points for every level you have, now and in the future.' },
  heavy: { g: W, n: 'Heavy Hands', d: 'Your melee attacks do 2 more points of damage.' },
  riposte: { g: W, n: 'Riposte', d: 'When an enemy misses you in melee, there is a one in three chance that you strike back immediately.' },
  shieldwall: {
    g: W,
    n: 'Shield Wall',
    d: 'While you carry a shield, your armour class improves by 1, and so does that of any companion beside you.',
  },
  aim: { g: W, n: 'Steady Aim', d: 'You gain +1 to hit and +2 damage with bows, slings and thrown weapons.' },
  laststand: { g: W, n: 'Last Stand', d: 'Below a third of your hit points, you gain +3 to hit and +3 damage.' },
  // Rogues
  smoke: {
    g: R,
    n: 'Smoke Pellet',
    d: 'You gain a new skill. A burst of smoke hides you at once, even in the middle of a fight.',
    skill: 1,
  },
  opportune: { g: R, n: 'Opportunist', d: 'You do 3 more points of damage to any enemy that is attacking somebody else.' },
  venom: {
    g: R,
    n: 'Envenomed Blade',
    d: 'A successful backstab also poisons a living enemy, for 3 points of damage each round over four rounds.',
  },
  evasion: { g: R, n: 'Evasion', d: 'When you save against an attack that would do half damage, you take no damage at all.' },
  lucky: { g: R, n: 'Nine Lives', d: 'Once between rests, a blow that ought to fell you leaves you with 1 hit point instead.' },
  quick: { g: R, n: 'Quick Hands', d: 'You make one more attack every two rounds.' },
  deft: { g: R, n: 'Master of the Trade', d: 'You gain 15% on opening locks, on finding and removing traps, and on hiding.' },
  // Priests
  mercy: { g: P, n: 'Healing Hands', d: 'Your healing spells restore 1 more hit point for every level you have.' },
  radiance: {
    g: P,
    n: 'Radiance',
    d: 'You turn the undead as if you were two levels higher, and those who resist you are burned for 1d8 damage.',
  },
  sanctuary: {
    g: P,
    n: 'Sanctuary',
    d: 'You gain a new skill. For ten seconds the ground around you is holy. Allies who stand there have a better armour class, by 3, and slowly heal.',
    skill: 1,
  },
  devotion: { g: P, n: 'Devotion', d: 'You can memorise one more spell of each level that you are able to cast, up to the third.' },
  warpriest: { g: P, n: 'Hammer of the Faith', d: 'You gain +2 to hit and +2 damage with every weapon.' },
  aegis: { g: P, n: 'Aegis', d: 'Your Bless spell also improves the armour class of the whole party by 1.' },
  // Wizards
  memory: { g: M, n: 'Deep Memory', d: 'You can memorise one more spell of each level that you are able to cast, up to the third.' },
  fork: {
    g: M,
    n: 'Forked Magic',
    d: 'When a cantrip of yours hurts an enemy, it leaps to a second enemy nearby for half as much damage.',
  },
  focus: { g: M, n: 'Force of Will', d: 'Enemies have a penalty of 2 on every saving throw against your spells.' },
  blink: { g: M, n: 'Blink', d: 'You gain a new skill. You vanish, and appear again up to forty feet away.', skill: 1 },
  pyre: { g: M, n: 'Pyromancer', d: 'Your fire spells do 1 more point of damage for every level you have, up to 10.' },
  ward: {
    g: M,
    n: 'Arcane Ward',
    d: 'Your armour class is never worse than 6 before Dexterity, and you gain 1 hit point for every level.',
  },
};
export const has = (ch, id) => !!ch?.tal?.includes(id);
export const talentsFor = g => Object.keys(TALENTS).filter(k => TALENTS[k].g === g);
/** How many talents a character may still choose. */
export const owed = ch => AT.filter(n => ch.level >= n).length - (ch.tal?.length || 0);
/** What each companion chooses, in order. */
const LIKES = {
  brannoc: ['shieldwall', 'challenge', 'tough', 'riposte'],
  wren: ['opportune', 'lucky', 'smoke', 'quick'],
  isaude: ['mercy', 'sanctuary', 'radiance', 'devotion'],
  corvin: ['memory', 'ward', 'pyre', 'focus'],
};
export const like = cid => LIKES[cid] || [];
