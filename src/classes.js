// What each class chooses when a character is made: weapons, a fighting style, a ranger's sworn enemy and a thief's skill points.
import { isA, partsOf } from '../pixel/classes.js';
import { wears } from '../pixel/party.js';
import { CLASSES, canUse, inGroup, needsBoth } from './rules.js';
import { SAME } from './measure.js';
import { WEAPONS } from '../pixel/weapons.js';
import { BASES, mk } from './items.js';

/** Fighting styles for warriors by the older rules. derive() in rules.js applies them. The rules of the pixel version have none. */
export const STYLES = {
  shield: {
    n: 'Weapon and Shield',
    d: 'While you carry a shield, your armour class is 1 point better.',
    w: 'You stay on your feet the longest. It suits anybody who stands in front.',
    fits: b => b.hands === 1 && !b.range,
  },
  single: {
    n: 'Single Weapon',
    d: 'With one weapon and nothing in the other hand, your armour class is 2 points better.',
    w: 'It protects you nearly as well as a shield would, and more against nothing at all. You can hold a light or a second weapon later if you change your mind.',
    fits: b => b.hands === 1 && !b.range,
  },
  two: {
    n: 'Two Weapons',
    d: 'You carry a lighter weapon in your other hand, which gives you one more attack every round. Your main hand has no penalty to hit, and your other hand has −2 instead of −4.',
    w: 'You strike more often than anybody else, but you have no shield.',
    fits: b => b.hands === 1 && !b.range,
  },
  great: {
    n: 'Two-Handed Weapon',
    d: 'You do 1 more point of damage with any weapon that needs both hands.',
    w: 'Every blow is heavy, but you have no shield.',
    fits: b => b.hands === 2 && !b.range,
  },
  missile: {
    n: 'Missile Weapon',
    d: 'You gain +1 to hit with bows, slings and thrown weapons.',
    w: 'You fight from a distance, and let your companions hold the enemy back.',
    fits: b => !!b.range,
  },
};
STYLES.single.w = 'It is almost as safe as a shield, and leaves a hand free to change to two weapons later.';
const kind = L => f => L.includes(f.mk);
/** A ranger's sworn enemies. The bonus is +4 to hit, as the rules say. */
export const SWORN = {
  undead: {
    n: 'The Undead',
    d: 'Skeletons, zombies, ghouls, shadows, wights and everything else that ought to be in its grave.',
    w: 'You will meet these more than anything else in this campaign.',
    is: f => !!f.M.rank,
  },
  gnoll: {
    n: 'Gnolls',
    d: 'The hyena-headed raiders who hunt in packs.',
    w: 'They are common early in the campaign, and rarer later.',
    is: kind(['gnoll', 'gnollbow', 'gnollchief']),
  },
  giant: {
    n: 'Ogres and Trolls',
    d: 'Everything that is huge, hungry and hard to kill.',
    w: 'You will not meet many, but they are among the most dangerous things you will fight.',
    is: kind(['ogre', 'troll', 'grummoch']),
  },
  spider: {
    n: 'Spiders',
    d: 'Large and giant spiders, with their webs and their poison.',
    w: 'They are found mostly in the deeper places.',
    is: kind(['spiderling', 'spider']),
  },
};
export const swornTo = (ch, f) => isA(ch, 'ranger') && !!SWORN[ch.sworn || 'undead'].is(f);

/** The four skills on which a thief spends points. */
export const THIEVING = {
  ol: { n: 'Open Locks', d: 'Your chance to open a locked door or chest.', w: 'Many of the best treasures are locked away.' },
  ft: {
    n: 'Find and Remove Traps',
    d: 'Your chance to notice a trap and to make it safe.',
    w: 'Without it, somebody will find the traps by walking into them.',
  },
  ms: {
    n: 'Move Silently',
    d: 'Enemies who have not noticed you are slower to hear you, and may not hear you even when you are right behind them.',
    w: 'It helps you to get close enough for a backstab.',
  },
  hs: { n: 'Hide in Shadows', d: 'Your chance to disappear when nobody is watching you.', w: 'You must be hidden to backstab.' },
};
export const POINTS = { first: 60, each: 30, most: 30, mostEach: 15 };
/** The points suggested for a new thief, and at each level after that. */
export const START_POINTS = { ol: 15, ft: 15, ms: 10, hs: 20 },
  LEVEL_POINTS = { ol: 10, ft: 5, ms: 5, hs: 10 };
export const addPoints = (p, q) => Object.fromEntries(Object.keys(THIEVING).map(k => [k, (p[k] || 0) + (q[k] || 0)]));
/** All the points a thief of this level has had, and the most that can be in one skill. */
export const pointsAt = lv => ({ total: POINTS.first + (lv - 1) * POINTS.each, most: POINTS.most + (lv - 1) * POINTS.mostEach });

/** One plain sentence for every weapon that somebody can begin with. */
export const WEAPON = {
  longsword: 'A good weapon for almost anything.',
  broadsword: 'It does steady damage, and seldom very little.',
  scimitar: 'A curved sword, as good as a long sword against smaller enemies.',
  shortsword: 'It is light and quick.',
  dagger: 'It is very quick, but does little damage.',
  greatsword: 'It does great damage, and even more to large creatures.',
  bastard: 'It is quicker than a two-handed sword, and almost as strong.',
  halberd: 'It reaches a little further than other weapons.',
  battleaxe: 'It hits hard, but it is slow.',
  handaxe: 'It is quicker and lighter than a battle axe.',
  mace: 'It is strong against skeletons, which blades hardly hurt.',
  hammer: 'It is a quick weapon, and good against skeletons.',
  morningstar: 'It does steady damage, and is good against skeletons.',
  flail: 'It is strong against skeletons and against large creatures.',
  club: 'It is simple, and good against skeletons.',
  staff: 'It needs both hands, and is good against skeletons.',
  longbow: 'It shoots twice in a round, and further than anything else.',
  shortbow: 'It shoots twice in a round.',
  sling: 'It throws stones, which are good against skeletons.',
  dart: 'You throw three of them in a round.',
  spear: 'It strikes past a friend, or before an enemy is close.',
  trident: 'It reaches further than a sword, and one hit in four holds the enemy where it stands.',
  pike: 'It reaches further than any other weapon, and it needs both hands.',
  lucerne: 'It is a hammer on a long pole, and now and then it knocks an enemy down.',
  bo: 'It is lighter and quicker than a staff.',
  whip: 'It hardly hurts, but every second hit holds an enemy where it stands.',
  stiletto: 'It is a thin dagger that finds the gaps in heavy armour.',
  composite: 'It is made of horn, wood and sinew, and hits harder than a short bow.',
  crossbow: 'It shoots one terrible bolt, and then it takes a round to load.',
  handbow: 'It is small and precise, and about one hit in seven does double damage.',
  knives: 'You throw them, and a thief can throw them from hiding for a Backstab.',
  javelins: 'You throw them, and they are heavy enough to go through armour.',
  blowgun: 'The dart hardly hurts, but the holy water on it burns the undead for three rounds.',
  staffsling: 'It throws big stones a long way.',
};
const MAIN = {
  sword: ['longsword', 'broadsword', 'scimitar'],
  axe: ['battleaxe', 'handaxe'],
  blunt: ['mace', 'flail', 'morningstar', 'hammer'],
  great: ['greatsword', 'bastard', 'halberd'],
  bow: ['longbow', 'shortbow'],
  paladin: ['longsword', 'broadsword', 'mace', 'flail', 'battleaxe', 'greatsword'],
  ranger: ['longsword', 'scimitar', 'handaxe', 'longbow', 'shortbow', 'greatsword'],
  cleric: ['mace', 'flail', 'morningstar', 'hammer', 'staff'],
  thief: ['shortsword', 'longsword', 'dagger', 'club', 'shortbow'],
  mage: ['staff', 'dart', 'dagger', 'sling'],
};
const ALT = {
  warrior: ['longbow', 'shortbow', 'sling', 'dart', 'longsword', 'shortsword', 'mace', 'battleaxe', 'greatsword'],
  priest: ['sling', 'mace', 'staff'],
  rogue: ['shortbow', 'sling', 'dart', 'shortsword', 'dagger', 'club'],
  wizard: ['dart', 'staff', 'sling', 'dagger'],
};
/** What is worth knowing about a weapon, by the rules that somebody follows. */
export const about = (k, measured) => (measured ? WEAPONS[SAME[k]].d : WEAPON[k]);
/** By the rules of the pixel version, two of these may be the same weapon, and then the first of them is enough. The rarer ones have to be found or bought. */
const can = (ch, L) =>
  L.filter(k => canUse(ch, { base: k, props: {} })).filter(
    (k, i, M) => !ch.measured || (!WEAPONS[SAME[k]].cost && M.findIndex(q => SAME[q] === SAME[k]) === i),
  );
const both = L => [...new Set(L.flat())];
const ANY = ['sword', 'axe', 'blunt', 'great', 'bow'].flatMap(k => MAIN[k]);
/** By the older rules a fighter begins with what they are specialised in. Everybody else of two classes may choose from the weapons of either. */
export const mains = ch => can(ch, isA(ch, 'fighter') ? (ch.measured ? ANY : MAIN[ch.spec]) : both(partsOf(ch.cls).map(c => MAIN[c])));
export const alts = (ch, main) => can(ch, both(partsOf(ch.cls).map(c => ALT[CLASSES[c].group]))).filter(k => k !== main);
/** Whether somebody may carry a shield. Half a mage or half a thief may not. */
const shields = ch => canUse(ch, { base: 'shield', props: {} });
export const stylesFor = ch =>
  inGroup(ch, 'warrior') && !ch.measured
    ? Object.keys(STYLES).filter(k => (k !== 'great' || !['halfling', 'gnome'].includes(ch.race)) && (k !== 'shield' || shields(ch)))
    : [];
const SUIT = {
  fighter: ['scale', 'helm'],
  paladin: ['scale', 'helm'],
  ranger: ['studded'],
  cleric: ['scale'],
  thief: ['leather'],
  mage: ['robe'],
};
/** The armour that somebody begins with, and a helm if they have one. With two classes it is the lighter. */
export const suitOf = cls => SUIT[wears(cls)];
/** What is suggested to a new character of this class. */
export function suggest(ch) {
  const L = mains(ch),
    first = { ranger: 'longsword', mage: 'dart' }[ch.cls],
    main = L.includes(first) ? first : L[0],
    b = BASES[main],
    A = alts(ch, main),
    w = b.range ? ['longsword', 'shortsword', 'staff', 'dagger'] : ['longbow', 'shortbow', 'sling', 'dart'];
  return {
    main,
    alt: (isA(ch, 'ranger', 'fighter') ? w : w.filter(k => k !== 'longbow')).find(k => A.includes(k)) || A[0],
    ...(stylesFor(ch).length
      ? { style: b.range ? 'missile' : b.hands === 2 ? 'great' : isA(ch, 'ranger') ? 'two' : shields(ch) ? 'shield' : 'single' }
      : {}),
    ...(isA(ch, 'ranger') ? { sworn: 'undead' } : {}),
    ...(isA(ch, 'thief') ? { pts: { ...START_POINTS } } : {}),
  };
}
/** What goes in the other hand. */
function other(ch, main, style) {
  const b = BASES[main];
  if (needsBoth(ch, main) || b.range) return null;
  if (ch.measured) return inGroup(ch, 'warrior', 'priest') && shields(ch) ? 'shield' : null;
  if (inGroup(ch, 'warrior')) {
    if (style === 'two' || (isA(ch, 'ranger') && !['single', 'shield'].includes(style)))
      return { sword: 'shortsword', axe: 'handaxe', blunt: 'hammer' }[b.grp] || 'dagger';
    return style !== 'single' && shields(ch) ? 'shield' : null;
  }
  return isA(ch, 'cleric') && shields(ch) ? 'shield' : null;
}
/** The two sets of weapons for a choice of `main`, `alt` and `style`. */
export function outfit(ch, k) {
  const set = w => {
    const o = other(ch, w, k.style);
    return { main: mk(w), ...(o ? { off: mk(o) } : {}) };
  };
  return { one: set(k.main), two: k.alt ? set(k.alt) : {} };
}
