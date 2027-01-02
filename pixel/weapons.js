// The ordinary and the rarer weapons, who can use them, and what each class does with them. Plain data, so that rules, people and screens can all ask.
import { PAIRS, partsOf, isPair } from './classes.js';
/**
 * `dice` is the harm before skill and strength. `near` weapons strike beside you, or two squares away with `reach`. The others have a `range`.
 * `hit` is in steps of 5%, `dmg` is added to every blow, and `ac` (lower is better) and `mv` count for as long as it is somebody's own weapon.
 * `bones` is more harm to skeletons, `plated` is steps to hit against armour class 4 or better, `fells` is the chance in a hundred to knock down,
 * `slows` halves what an enemy walks next, `crowded` is steps to hit beside an enemy, `throws` is how many are thrown at once, and `cd` is how long it
 * takes to be ready again. `light` weapons use Dexterity if it is better, `both` needs both hands, so there is no shield to bash with, and `shot` is the picture in the air.
 * `carry` is how many shots or throws somebody has between two rests, and `ammo` what they are called. What is `thrown` is a weapon itself, and all of it is picked up again after a fight that is won.
 * `keen` is the chance in a hundred of double damage, `snares` that of holding an enemy where it stands, and `holy` burns the undead for three rounds.
 * The ones with a `cost` are the rarer ones, which Bastien sells.
 * `d` is for choosing one, and `s` is what a fight says after "Strike an enemy beside you for 1d8+4."
 */
export const WEAPONS = {
  sword: { n: 'Long Sword', near: 1, dice: [1, 8], hit: 1, d: 'Good at everything, and seldom misses.' },
  broad: { n: 'Broad Sword', near: 1, dice: [2, 4], dmg: 1, d: 'A heavy blade that never strikes a weak blow.' },
  short: {
    n: 'Short Sword',
    near: 1,
    dice: [1, 6],
    hit: 3,
    light: 1,
    d: 'Quick and sure. Uses Dexterity if that is better than Strength.',
  },
  great: {
    n: 'Two-Handed Sword',
    near: 1,
    dice: [1, 10],
    dmg: 2,
    ac: 2,
    both: 1,
    d: 'The hardest blows of all. Leaves no hand for a shield, so enemies hit more often.',
  },
  axe: { n: 'Battle Axe', near: 1, dice: [1, 8], dmg: 3, hit: -1, d: 'Bites deep, but misses more often than a sword.' },
  spear: { n: 'Spear', near: 1, reach: 2, dice: [1, 6], d: 'Strikes two squares away, past a friend or before an enemy is close.' },
  halberd: {
    n: 'Halberd',
    near: 1,
    reach: 2,
    dice: [1, 10],
    hit: -1,
    ac: 2,
    both: 1,
    d: 'Strikes hard from two squares away. No shield, so enemies hit more often.',
  },
  mace: { n: 'Mace', near: 1, dice: [1, 8], bones: 2, d: 'Breaks bones: 2 more damage to skeletons.', s: 'Skeletons take 2 more.' },
  flail: {
    n: 'Flail',
    near: 1,
    dice: [1, 6],
    dmg: 1,
    plated: 3,
    d: 'Goes round shields: hits 15% more often against heavy armour.',
    s: 'Better against armour.',
  },
  hammer: {
    n: 'War Hammer',
    near: 1,
    dice: [1, 6],
    dmg: 1,
    fells: 25,
    d: 'One hit in four knocks the enemy down.',
    s: 'One hit in four knocks it down.',
  },
  club: {
    n: 'Club',
    near: 1,
    dice: [1, 6],
    hit: 1,
    slows: 1,
    d: 'Slows: whoever is hit walks only half as far in its next turn.',
    s: 'Halves its next move.',
  },
  staff: { n: 'Staff', near: 1, dice: [1, 6], ac: -1, both: 1, d: 'Turns blows aside: enemies hit 5% less often.' },
  dirk: {
    n: 'Dagger',
    near: 1,
    dice: [1, 4],
    hit: 3,
    mv: 1,
    light: 1,
    d: 'Sure and light. Whoever carries nothing heavier walks one square further.',
  },
  bow: { n: 'Short Bow', carry: 12, ammo: 'arrows', range: 9, dice: [1, 8], d: 'Shoots nine squares, and is ready every round.' },
  longbow: {
    n: 'Long Bow',
    carry: 12,
    ammo: 'arrows',
    range: 14,
    dice: [1, 10],
    crowded: -4,
    d: 'Shoots across any room. Hard to use with an enemy close by.',
    s: '20% harder with an enemy beside you.',
  },
  crossbow: {
    n: 'Crossbow',
    carry: 8,
    ammo: 'bolts',
    range: 10,
    dice: [2, 8],
    dmg: 2,
    cd: 2,
    d: 'One terrible bolt, and then a round to load the next.',
    s: 'It takes a round to load again.',
  },
  sling: {
    n: 'Sling',
    carry: 14,
    ammo: 'stones',
    range: 9,
    dice: [1, 6],
    bones: 2,
    shot: 'stone',
    d: 'Throws stones nine squares. They break bones: 2 more damage to skeletons.',
    s: 'Skeletons take 2 more.',
  },
  darts: {
    n: 'Darts',
    carry: 16,
    ammo: 'darts',
    thrown: 1,
    range: 5,
    dice: [1, 4],
    throws: 2,
    shot: 'dart',
    d: 'Two throws in every attack. Skill, Strength and improvements help only the first.',
    s: 'Then throw another for {less}.',
  },
  knives: {
    n: 'Throwing Knives',
    carry: 8,
    ammo: 'knives',
    thrown: 1,
    range: 5,
    dice: [2, 4],
    shot: 'knife',
    d: 'Thrown up to five squares. Double damage when thrown from hiding.',
    s: 'Double from hiding.',
  },
  bastard: {
    n: 'Bastard Sword',
    cost: 110,
    near: 1,
    dice: [1, 10],
    dmg: 1,
    d: 'Nearly as heavy as a two-handed sword, but it leaves a hand for the shield.',
  },
  scimitar: {
    n: 'Scimitar',
    cost: 110,
    near: 1,
    dice: [1, 8],
    hit: 1,
    keen: 15,
    light: 1,
    d: 'So sharp that about one hit in seven does double damage. Uses Dexterity if that is better.',
    s: 'Sometimes double.',
  },
  morning: {
    n: 'Morning Star',
    cost: 100,
    near: 1,
    dice: [2, 4],
    dmg: 1,
    plated: 2,
    bones: 1,
    d: 'Hits 10% more often against heavy armour, and does 1 more damage to skeletons.',
    s: 'Better against armour.',
  },
  trident: {
    n: 'Trident',
    cost: 110,
    near: 1,
    reach: 2,
    dice: [1, 6],
    dmg: 1,
    snares: 25,
    d: 'Strikes two squares away. One hit in four holds the enemy where it stands.',
    s: 'May hold it.',
  },
  pike: {
    n: 'Pike',
    cost: 120,
    near: 1,
    reach: 3,
    dice: [1, 10],
    ac: 1,
    both: 1,
    d: 'Strikes three squares away, over two friends if need be. Leaves no hand for a shield.',
  },
  lucerne: {
    n: 'Lucerne Hammer',
    cost: 110,
    near: 1,
    reach: 2,
    dice: [2, 4],
    fells: 15,
    ac: 2,
    both: 1,
    d: 'A hammer on a pole: two squares, and now and then the enemy goes down. No shield.',
    s: 'May knock it down.',
  },
  bo: {
    n: 'Bo Stick',
    cost: 90,
    near: 1,
    dice: [1, 6],
    hit: 2,
    ac: -2,
    both: 1,
    d: 'Light and fast. Enemies hit 10% less often, and it seldom misses.',
  },
  whip: {
    n: 'Whip',
    cost: 90,
    near: 1,
    reach: 2,
    dice: [1, 4],
    snares: 50,
    light: 1,
    d: 'Hardly hurts, but every second hit holds an enemy two squares away where it stands.',
    s: 'May hold it.',
  },
  stiletto: {
    n: 'Stiletto',
    cost: 90,
    near: 1,
    dice: [1, 4],
    dmg: 1,
    hit: 2,
    plated: 5,
    mv: 1,
    light: 1,
    d: 'Finds the gaps: hits 25% more often against heavy armour. One square further in every move.',
    s: 'Better against armour.',
  },
  composite: {
    n: 'Composite Bow',
    carry: 12,
    ammo: 'arrows',
    cost: 130,
    range: 11,
    dice: [1, 8],
    dmg: 2,
    d: 'Horn, wood and sinew. Hits harder than a short bow, and eleven squares away.',
  },
  handbow: {
    n: 'Hand Crossbow',
    carry: 12,
    ammo: 'bolts',
    cost: 110,
    range: 6,
    dice: [1, 6],
    hit: 2,
    keen: 15,
    d: 'Small, quick and precise. About one hit in seven does double damage.',
    s: 'Sometimes double.',
  },
  javelins: {
    n: 'Javelins',
    carry: 8,
    ammo: 'javelins',
    thrown: 1,
    cost: 100,
    range: 7,
    dice: [1, 8],
    dmg: 1,
    plated: 2,
    shot: 'arrow',
    verb: 'Throw',
    d: 'Heavy enough to go through armour: they hit it 10% more often.',
    s: 'Better against armour.',
  },
  blowgun: {
    n: 'Blowgun',
    carry: 12,
    ammo: 'darts',
    cost: 90,
    range: 6,
    dice: [1, 2],
    holy: 1,
    shot: 'dart',
    verb: 'Shoot',
    d: 'The dart hardly hurts. The holy water on it burns the undead for three rounds.',
    s: 'Holy water burns the undead.',
  },
  staffsling: {
    n: 'Staff Sling',
    carry: 12,
    ammo: 'stones',
    cost: 100,
    range: 12,
    dice: [1, 8],
    dmg: 1,
    bones: 2,
    both: 1,
    crowded: -3,
    shot: 'stone',
    d: 'Throws big stones across any room, and breaks bones. Awkward beside an enemy.',
    s: 'Skeletons take 2 more.',
  },
};
/** What people carry beside their own weapon. Nobody can choose these. */
export const SIDEARMS = {
  blade: { n: 'Hunting Blade', near: 1, dice: [1, 8], d: 'For whoever comes too close.' },
  daggers: { n: 'Daggers', near: 1, dice: [1, 6], d: 'For a Backstab.' },
  knife: {
    n: 'Throwing Knife',
    carry: 4,
    ammo: 'knives',
    thrown: 1,
    range: 4,
    dice: [1, 4],
    shot: 'knife',
    d: 'For whoever is out of reach.',
  },
};
export const armed = k => WEAPONS[k] || SIDEARMS[k];

const WAR = [
  'sword',
  'broad',
  'short',
  'great',
  'axe',
  'spear',
  'halberd',
  'mace',
  'flail',
  'hammer',
  'club',
  'staff',
  'dirk',
  'bow',
  'longbow',
  'crossbow',
  'sling',
  'darts',
];
/** What the classic rules let each class use. The first one is what they arrive with. */
export const CHOICE = {
  fighter: WAR,
  paladin: WAR,
  ranger: ['bow', ...WAR.filter(k => k !== 'bow')],
  cleric: ['mace', 'flail', 'hammer', 'club', 'staff', 'sling'],
  thief: ['bow', 'knives', 'darts', 'sling', 'short', 'sword', 'broad', 'club', 'staff', 'dirk'],
  mage: ['staff', 'dirk', 'darts', 'sling'],
};
// Two classes may use what either of them may, but a cleric's vows hold for the other half as well.
for (const c of PAIRS) {
  const P = partsOf(c);
  CHOICE[c] = P.includes('cleric') ? CHOICE.cleric : [...new Set(P.flatMap(q => CHOICE[q]))];
}
/** The rarer weapons that each class can use. Nobody arrives with one. */
const ODD = [
  'bastard',
  'scimitar',
  'morning',
  'trident',
  'pike',
  'lucerne',
  'bo',
  'whip',
  'stiletto',
  'composite',
  'handbow',
  'javelins',
  'blowgun',
  'staffsling',
];
export const RARE = {
  fighter: ODD.filter(k => k !== 'blowgun'),
  paladin: ODD.filter(k => !['blowgun', 'whip'].includes(k)),
  ranger: ODD,
  cleric: ['morning', 'lucerne', 'bo', 'staffsling'],
  thief: ['scimitar', 'bo', 'whip', 'stiletto', 'composite', 'handbow', 'blowgun'],
  mage: ['bo', 'stiletto', 'blowgun', 'staffsling'],
};
for (const c of PAIRS) {
  const P = partsOf(c);
  RARE[c] = P.includes('cleric') ? RARE.cleric : [...new Set(P.flatMap(q => RARE[q]))];
}
export const usual = cls => CHOICE[cls][0];
export const mayUse = (cls, k) => CHOICE[cls].includes(k) || RARE[cls].includes(k);
/** Somebody's own weapon. People from saves before version 3.4.0 have none written down, and carry what their class always did. */
export const weaponOf = m => (mayUse(m.cls, m.wep) ? m.wep : usual(m.cls));

const CLOSE = { fighter: 'dirk', paladin: 'dirk', ranger: 'blade', cleric: 'club', thief: 'daggers' };
/** The weapon that somebody leads with, and what they have for near and far. A mage has Firefinger, and needs nothing else. */
export function armsOf(cls, wep) {
  const lead = weaponOf({ cls, wep }),
    near = WEAPONS[lead].near;
  const is = c => partsOf(cls).includes(c),
    side = ['cleric', 'thief', 'ranger', 'fighter', 'paladin'].find(is);
  // A thief or a ranger always has something for whoever is out of reach. If they are a cleric too, it must not have an edge.
  return {
    lead,
    near: near ? lead : CLOSE[side] || null,
    far: near ? (is('thief') || is('ranger') ? (is('cleric') ? 'sling' : 'knife') : null) : lead,
  };
}
/** Damage that comes from training: with their own weapon up close, with the one beside it, and with everything that is shot or thrown. */
const SKILL = { fighter: [4, 2, 2], paladin: [4, 2, 2], ranger: [4, 4, 2], cleric: [2, 1, 1], thief: [5, 3, 2], mage: [1, 1, 1] };
export const skill = (cls, arms, k) => Math.max(...partsOf(cls).map(c => SKILL[c][!armed(k).near ? 2 : k === arms.lead ? 0 : 1]));

/** The prayers of a cleric, each once, and Turn Undead, which nobody has to choose. */
const prays = chosen => [...new Set(chosen?.prayers || ['cure', 'bless']), 'turn'];
/** What each half of somebody with two classes can do. The weapons are with the first. */
export function halvesOf(cls, wep, chosen) {
  const { lead, near, far } = armsOf(cls, wep),
    P = partsOf(cls),
    arms = [lead, lead === near ? far : near].filter(Boolean).map(k => (k === near && P.includes('thief') ? 'dagger' : k));
  const own = {
    fighter: ['bash', 'challenge'],
    ranger: ['mark'],
    cleric: prays(chosen),
    thief: ['hide'],
    mage: [chosen?.cantrip || 'ember'],
  };
  return [[...arms, ...own[P[0]]], own[P[1]]];
}
/** What a class can do in a fight before it has learned anything. A mage's spells come after these. The first one is what a click on an enemy does. `chosen` is whoever it is, with their `cantrip` and their `prayers`. */
export function kitOf(cls, wep, chosen) {
  if (isPair(cls)) return halvesOf(cls, wep, chosen).flat();
  const { lead, near, far } = armsOf(cls, wep),
    arms = [lead, lead === near ? far : near].filter(Boolean);
  // A thief stabs people in the back with whatever there is for it.
  if (cls === 'thief') return [...arms.map(k => (k === near ? 'dagger' : k)), 'hide'];
  return {
    fighter: [...arms, 'bash', 'challenge'],
    paladin: [...arms, 'challenge', 'lay'],
    ranger: [...arms, 'mark'],
    cleric: [...arms, ...prays(chosen)],
    mage: [chosen?.cantrip || 'ember', lead],
  }[cls];
}
