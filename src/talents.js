// The talents. The trees, their costs and most of their words are those of the pixel version. What they do in a fight here is in feats.js.
import * as Pixel from '../pixel/talents.js';
import { TOP_LEVEL } from '../pixel/party.js';

const FREE = 'In a free-flowing fight';
/** What is different here, because the skills, the spells and the way of fighting are. `base` is the skill that a talent improves, and `for` lists the spells that it works with. */
const HERE = {
  kindle: {
    d: 'Every cantrip that is aimed at an enemy also leaps to another enemy close by, and does the same to both.',
    for: ['ember', 'spark', 'rime', 'dazzle', 'shove'],
  },
  memory: {
    kind: 'More spells',
    d: '{name} can memorise one more spell of each level that they are able to cast, up to the third.',
  },
  sculpt: {
    d: 'Every spell of a mage that does harm in an area reaches a quarter further. Friends are never hurt by them.',
    for: ['burningHands', 'fireball', 'lightningBolt', 'iceStorm', 'coneOfCold'],
  },
  bolts: {
    d: 'Every spell of a mage that does harm rolls one more die. Magic Missile sends out two more bolts instead.',
    for: ['magicMissile', 'burningHands', 'chromaticOrb', 'acidArrow', 'fireball', 'lightningBolt', 'iceStorm', 'coneOfCold'],
  },
  extend: {
    d: 'Every spell of a mage that lasts for some rounds lasts twice as long.',
    for: ['sleep', 'grease', 'chillTouch', 'web', 'haste', 'slow'],
  },
  inferno: {
    kind: 'Improves fire',
    d: 'All fire of {name} does half as much damage again. While they are standing, burning oil and fire traps do not hurt the party.',
    for: ['ember', 'burningHands', 'fireball'],
  },
  twin: { d: `The first spell of every fight takes no action. ${FREE}, it is cast at once.` },
  ram: {
    base: 'knock',
    d: 'Knockdown also throws an enemy far back. If it strikes a wall or another enemy, it is hurt again, and so is that other enemy.',
  },
  whirl: { ab: undefined, base: 'sweep', d: 'Sweep reaches further, and is ready again after three rounds.' },
  dusk: { base: 'stealth', d: 'Hide in Shadows takes no action, and works even while an enemy is watching.' },
  steady: { kind: 'Improves attacks', d: 'Shots and throws hit 10% more often.' },
  triple: {
    kind: 'Improves attacks',
    d: 'A Backstab multiplies the damage once more: three times instead of twice, or four instead of three.',
  },
  fleet: { d: `After an attack, {name} can walk a little further in the same turn. ${FREE}, they walk faster for a round.` },
  pin: {
    d: 'A new skill: a shot or a throw at the legs, so that the enemy cannot walk for three rounds. Bosses only slow down. Ready again after three rounds.',
  },
  volley: { d: 'A new skill: shoot or throw at every enemy in an area. Ready again after four rounds.' },
  balm: {
    kind: 'Improves spells that heal',
    d: 'Every spell that heals wounds heals 4 more, and the first one after every rest is not used up.',
    for: ['cureLight', 'cureSerious', 'cureCritical'],
  },
  scour: { base: 'turn', d: 'Turn Undead also burns every undead that it reaches for 2d6, whether it flees or not.' },
  circle: {
    kind: 'Improves spells that heal',
    d: 'Every spell that heals wounds also heals everybody beside that person, for half as much.',
    for: ['cureLight', 'cureSerious', 'cureCritical'],
  },
  ward: { d: 'While Bless or Prayer lasts, enemies hit the party 10% less often.', for: ['bless', 'prayer'] },
  smite: { d: 'A new skill: a heavy blow for 3d6+4. Ready again after three rounds.' },
  miracle: { d: 'A new skill, once before a rest: the whole party heals 15 hit points, and the fallen get up.' },
  light: { d: 'A new skill, once before a rest: 5d6 to every enemy in an area. Friends are spared.' },
  grace: { base: 'layhands', d: 'Lay on Hands heals 6 more, and can be used twice before a rest.' },
  blades: {
    kind: 'Improves attacks',
    d: 'With a one-handed weapon and nothing in the other hand, {name} strikes the same enemy a second time after an attack.',
  },
  hunt: { d: 'Once a round, when an enemy falls to {name}, they can act again.' },
  sentry: { d: 'Every second round, {name} strikes the first enemy that walks within reach. It takes no action.' },
  surge: {
    d: `A new skill that takes no action, every third round: {name} can move and act twice in this turn. ${FREE}, they move and attack twice as fast for two rounds.`,
  },
  triumph: { d: 'When an enemy falls to {name}, everybody close to them heals 5 hit points.' },
  split: { d: 'A shot or a throw that hits also strikes the closest enemy near the first, for the same damage.' },
  dawn: { d: `{name} has two turns in the first round of every fight. ${FREE}, they move and attack twice as fast at the start.` },
  swift: { d: 'Once a round, {name} can still do something else after a spell. It cannot be another spell.' },
};
/** What can be learned now. `ab` is a skill that comes with it. */
export const TALENTS = Object.fromEntries(
  Object.entries(Pixel.TALENTS).map(([k, { n, d, kind, hp, ab }]) => [k, { n, d, kind, hp, ab, ...HERE[k] }]),
);
export { TREE, before, cost, choicesOf, named } from '../pixel/talents.js';
export { MASTERY, MASTER_LEVEL, isMastery } from '../pixel/mastery.js';

const W = 'warrior',
  R = 'rogue',
  P = 'priest',
  M = 'wizard';
/** The talents of the versions before these trees. Whoever has learned one keeps it, but nobody can choose them any more. */
export const OLD = {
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
/** Whether somebody has a talent of the earlier versions, and one of these. */
export const has = (ch, id) => !!ch?.tal?.includes(id);
export const knows = (ch, id) => !!ch?.talents?.includes(id);
/** The points that are left. There is one for every level up to the eighth, and every talent of the earlier versions has cost one. */
export const pointsOf = ch =>
  Math.max(0, Math.min(TOP_LEVEL, ch.level) - (ch.tal?.length || 0) - (ch.talents || []).reduce((n, t) => n + Pixel.cost(t, ch.cls), 0));
/** Why somebody cannot learn a talent now, or ''. */
export const whyNot = (ch, id) => Pixel.bar(id, ch.talents || [], pointsOf(ch), ch.cls, ch.level);
/** The points that can be spent now. One that has to wait for a second does not count. */
export const owed = ch => (Pixel.choicesOf(ch.cls).some(t => !whyNot(ch, t)) ? pointsOf(ch) : 0);
/** Whether a talent can still be given back: until the next fight is won, and if nothing else rests on it. */
export const mayReturn = (ch, id) => !!ch.fresh?.includes(id) && !Pixel.holds(id, ch.talents, ch.cls);
/** How much further a spell reaches for somebody with Sculpt Spell. */
export const further = (ch, spell) => (knows(ch, 'sculpt') && TALENTS.sculpt.for.includes(spell) ? 1.25 : 1);
/** How often a paladin can lay on hands before a rest. */
export const laysOn = ch =>
  (ch.abilUsed?.layhands || 0) < Object.values(ch.equip || {}).reduce((n, i) => n + (i?.props?.lay || 0), knows(ch, 'grace') ? 2 : 1);
