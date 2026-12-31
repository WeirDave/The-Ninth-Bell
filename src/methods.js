// The ways of using a weapon. Each one is a trade, never simply better: the harder blows are called shots, which the rules make at -4 to hit.
// `hit` and `dmg` are added to the roll, `rate` multiplies the attacks in a round, `dice` rolls the weapon's damage again, `half` halves it.
import { BASES } from './items.js';
export const METHODS = {
  swing: { n: 'Swing', v: 'hits', act: 'slash', d: 'An ordinary blow.', w: 'Use it when nothing else is called for.' },
  stab: { n: 'Stab', v: 'stabs', act: 'thrust', d: 'An ordinary thrust with the point.', w: 'Use it when nothing else is called for.' },
  lunge: {
    n: 'Stab',
    v: 'stabs',
    act: 'thrust',
    hit: 2,
    dmg: -2,
    d: 'You thrust at the gaps in its armour. It hits more easily, but does less damage.',
    w: 'Use it when your swings keep missing.',
  },
  slice: {
    n: 'Slice',
    v: 'slices',
    act: 'swipe',
    hit: -2,
    bleed: 4,
    d: 'A long, drawing cut. A wound goes on bleeding for 4 rounds and does 1 more damage in each.',
    w: 'Use it early, on something that will live for a while. The undead do not bleed.',
  },
  vitals: {
    n: 'Vitals',
    v: 'stabs',
    act: 'thrust',
    hit: -4,
    dice: 1,
    d: "You aim for the throat or the heart. It is hard to hit, but it rolls the weapon's damage twice.",
    w: 'Use it on an enemy that is easy to hit.',
  },
  heavy: {
    n: 'Heavy',
    v: 'hits',
    act: 'slash',
    hit: -4,
    dice: 1,
    d: "You put all your weight behind it. It is hard to hit, but it rolls the weapon's damage twice.",
    w: 'Use it on an enemy that is slow, held or easy to hit.',
  },
  trip: {
    n: 'Trip',
    v: 'hits',
    act: 'swipe',
    hit: -4,
    half: 1,
    trip: 1,
    d: 'You go for its legs. It does half damage, but the enemy must make a saving throw or be knocked down for a round.',
    w: 'Use it to stop somebody dangerous. It does not work on large creatures, or on the same enemy twice within 3 rounds.',
  },
  shoot: { n: 'Shoot', v: 'hits', d: 'You shoot as quickly as you can.', w: 'Use it when nothing else is called for.' },
  sling: { n: 'Sling', v: 'hits', d: 'You throw stones as quickly as you can.', w: 'Use it when nothing else is called for.' },
  throw: { n: 'Throw', v: 'hits', d: 'You throw one dart after another at the same enemy.', w: 'Use it when nothing else is called for.' },
  hurl: { n: 'Throw', v: 'hits', d: 'You throw as quickly as you can.', w: 'Use it when nothing else is called for.' },
  aim: {
    n: 'Aim',
    v: 'hits',
    hit: 4,
    dmg: 2,
    rate: 0.5,
    d: 'You take your time. You attack half as often, but hit much more easily and do more damage.',
    w: 'Use it on an enemy that is hard to hit.',
  },
  legs: {
    n: 'Legs',
    v: 'hits',
    hit: -4,
    half: 1,
    slow: 2,
    d: 'You aim for the legs. It does half damage, but slows the enemy for 2 rounds.',
    w: 'Use it to keep something strong away from you. It does not work on the great enemies.',
  },
  head: {
    n: 'Head',
    v: 'hits',
    hit: -4,
    dice: 1,
    d: "You aim for the head. It is hard to hit, but it rolls the weapon's damage twice.",
    w: 'Use it on an enemy that is easy to hit.',
  },
  spread: {
    n: 'Spread',
    v: 'hits',
    fan: 1,
    d: 'You throw each dart at a different enemy, for as many as are in reach.',
    w: 'Use it on a crowd of weak enemies.',
  },
};
const KIND = {
  sword: ['swing', 'slice', 'lunge'],
  great: ['swing', 'heavy', 'lunge'],
  axe: ['swing', 'heavy', 'slice'],
  blunt: ['swing', 'heavy', 'trip'],
  staff: ['swing', 'heavy', 'trip'],
  dagger: ['stab', 'slice', 'vitals'],
  fist: ['swing'],
  bow: ['shoot', 'aim', 'legs'],
  sling: ['sling', 'head', 'legs'],
  dart: ['throw', 'aim', 'spread'],
  spear: ['stab', 'lunge', 'vitals'],
  whip: ['swing', 'trip'],
  crossbow: ['shoot', 'head', 'legs'],
  thrown: ['hurl', 'aim', 'legs'],
  blowgun: ['shoot', 'aim'],
};
const ONLY = {
  shortsword: ['stab', 'slice', 'vitals'],
  halberd: ['swing', 'heavy', 'trip'],
  lucerne: ['swing', 'heavy', 'trip'],
  pike: ['stab', 'lunge', 'vitals'],
};
/** The ways of using the weapon in somebody's hand. The first is the ordinary one. */
export const methodsOf = ch => {
  const w = ch.equip.main;
  return w ? ONLY[w.base] || KIND[BASES[w.base].grp] || KIND.fist : KIND.fist;
};
/** The one that is chosen. Each kind of weapon remembers its own. */
export const methodOf = ch => {
  const L = methodsOf(ch),
    k = ch.how?.[ch.equip.main?.base];
  return L.includes(k) ? k : L[0];
};
