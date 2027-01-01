// Item bases, enchantment, named artefacts and treasure generation.
import { NOTES } from '../pixel/story.js';
import { uid, rnd } from './util.js';
import { itemOf } from './pixfinds.js';
const W = (n, d, dl, sf, type, grp, price, o = {}) => ({
  t: 'weapon',
  n,
  d,
  dl,
  sf,
  type,
  grp,
  price,
  hands: 1,
  range: 0,
  slot: 'main',
  ...o,
});
const A = (n, ac, price, o = {}) => ({ t: 'armor', n, ac, price, slot: 'armor', ...o });
export const BASES = {
  dagger: W('Dagger', '1d4', '1d3', 2, 'P', 'dagger', 2),
  shortsword: W('Short Sword', '1d6', '1d8', 3, 'P', 'sword', 10),
  longsword: W('Long Sword', '1d8', '1d12', 5, 'S', 'sword', 15),
  broadsword: W('Broad Sword', '2d4', '1d6+1', 5, 'S', 'sword', 10),
  scimitar: W('Scimitar', '1d8', '1d8', 5, 'S', 'sword', 15),
  bastard: W('Bastard Sword', '2d4', '2d8', 8, 'S', 'great', 25, { hands: 2, big: 1 }),
  greatsword: W('Two-Handed Sword', '1d10', '3d6', 10, 'S', 'great', 50, { hands: 2, big: 1 }),
  halberd: W('Halberd', '1d10', '2d6', 9, 'S', 'great', 10, { hands: 2, big: 1, reach: 0.6 }),
  handaxe: W('Hand Axe', '1d6', '1d4', 4, 'S', 'axe', 1),
  battleaxe: W('Battle Axe', '1d8', '1d8', 7, 'S', 'axe', 5, { big: 1 }),
  club: W('Club', '1d6', '1d3', 4, 'B', 'blunt', 1, { sub: 'club' }),
  mace: W('Mace', '1d6+1', '1d6', 7, 'B', 'blunt', 8),
  hammer: W('War Hammer', '1d4+1', '1d4', 4, 'B', 'blunt', 2),
  morningstar: W('Morning Star', '2d4', '1d6+1', 7, 'B', 'blunt', 10),
  flail: W('Flail', '1d6+1', '2d4', 7, 'B', 'blunt', 15),
  staff: W('Quarterstaff', '1d6', '1d6', 4, 'B', 'staff', 1, { hands: 2 }),
  shortbow: W('Short Bow', '1d6', '1d6', 7, 'P', 'bow', 30, { hands: 2, range: 11, rof: 2, sub: 'shortbow', proj: 'arrow' }),
  longbow: W('Long Bow', '1d8', '1d8', 8, 'P', 'bow', 75, { hands: 2, range: 13, rof: 2, big: 1, proj: 'arrow' }),
  sling: W('Sling', '1d4+1', '1d6+1', 6, 'B', 'sling', 1, { range: 10, rof: 1, proj: 'stone' }),
  dart: W('Darts', '1d3', '1d2', 2, 'P', 'dart', 1, { range: 8, rof: 3, thrown: 1, proj: 'dart' }),
  // The weapons that only the pixel version had at first. Nobody finds one: Bastien sells them. `rare` means that its rules say who can use one, and
  // what they do besides the damage is the same in both versions and by both sets of rules.
  spear: W('Spear', '1d6', '1d8', 6, 'P', 'spear', 2, { rare: 1, reach: 0.6 }),
  trident: W('Trident', '1d6+1', '3d4', 7, 'P', 'spear', 15, { rare: 1, reach: 0.6, snares: 25 }),
  pike: W('Pike', '1d6', '1d12', 13, 'P', 'great', 5, { rare: 1, hands: 2, big: 1, reach: 1.2 }),
  lucerne: W('Lucerne Hammer', '2d4', '1d6', 9, 'B', 'great', 7, { rare: 1, hands: 2, big: 1, reach: 0.6, fells: 15 }),
  bo: W('Bo Stick', '1d6', '1d4', 3, 'B', 'staff', 1, { rare: 1, hands: 2 }),
  whip: W('Whip', '1d2', '1d2', 8, 'S', 'whip', 1, { rare: 1, reach: 0.6, snares: 50 }),
  stiletto: W('Stiletto', '1d3', '1d2', 2, 'P', 'dagger', 2, { rare: 1, plated: 2 }),
  composite: W('Composite Bow', '1d6+1', '1d6+1', 6, 'P', 'bow', 100, { rare: 1, hands: 2, range: 12, rof: 2, proj: 'arrow' }),
  crossbow: W('Crossbow', '2d6+2', '2d8+2', 10, 'P', 'crossbow', 50, { rare: 1, hands: 2, range: 12, rof: 0.5, proj: 'bolt', load: 1 }),
  handbow: W('Hand Crossbow', '1d6', '1d4', 5, 'P', 'crossbow', 300, { rare: 1, hands: 2, range: 7, rof: 1, proj: 'bolt', keen: 15 }),
  knives: W('Throwing Knives', '1d4', '1d3', 2, 'P', 'thrown', 4, { rare: 1, range: 6, rof: 2, thrown: 1, proj: 'knife', sly: 1 }),
  javelins: W('Javelins', '1d6', '1d6', 4, 'P', 'thrown', 3, { rare: 1, range: 8, rof: 1, thrown: 1, proj: 'javelin', plated: 2 }),
  blowgun: W('Blowgun', '1d2', '1', 5, 'P', 'blowgun', 5, { rare: 1, range: 7, rof: 1, proj: 'dart', holy: 1 }),
  staffsling: W('Staff Sling', '1d6+1', '1d8+1', 8, 'B', 'sling', 4, { rare: 1, hands: 2, range: 12, rof: 1, proj: 'stone' }),
  robe: A('Robe', 10, 2, { robe: 1 }),
  leather: A('Leather Armour', 8, 5),
  studded: A('Studded Leather', 7, 20),
  ring: A('Ring Mail', 7, 100, { metal: 1, slow: 0.03 }),
  scale: A('Scale Mail', 6, 120, { metal: 1, slow: 0.06 }),
  chain: A('Chain Mail', 5, 75, { metal: 1, slow: 0.04 }),
  splint: A('Splint Mail', 4, 80, { metal: 1, slow: 0.08 }),
  plate: A('Plate Mail', 3, 600, { metal: 1, slow: 0.08 }),
  fieldplate: A('Field Plate', 2, 2000, { metal: 1, slow: 0.08 }),
  buckler: { t: 'shield', n: 'Small Shield', ac: 1, price: 5, slot: 'off' },
  shield: { t: 'shield', n: 'Kite Shield', ac: 1, price: 10, slot: 'off', kite: 1 },
  cap: { t: 'helm', n: 'Leather Cap', price: 2, slot: 'helm' },
  helm: { t: 'helm', n: 'Open Helm', price: 10, slot: 'helm', metal: 1 },
  hood: { t: 'helm', n: 'Hood', price: 2, slot: 'helm', soft: 1 },
  circlet: { t: 'helm', n: 'Circlet', price: 40, slot: 'helm', soft: 1 },
  greathelm: { t: 'helm', n: 'Great Helm', price: 30, slot: 'helm', metal: 1 },
  cloak: { t: 'cloak', n: 'Cloak', price: 2, slot: 'cloak' },
  gloves: { t: 'gloves', n: 'Gauntlets', price: 5, slot: 'gloves' },
  boots: { t: 'boots', n: 'Boots', price: 3, slot: 'boots' },
  belt: { t: 'belt', n: 'Girdle', price: 3, slot: 'belt' },
  ringj: { t: 'ring', n: 'Ring', price: 20, slot: 'ring1' },
  leggings: { t: 'legs', n: 'Leggings', price: 3, slot: 'legs' },
  greaves: { t: 'legs', n: 'Greaves', price: 10, slot: 'legs', metal: 1 },
  // Held in the other hand to turn blows aside, as a shield is.
  offknife: { t: 'shield', n: 'Parrying Knife', ac: 0, price: 2, slot: 'off', knife: 1 },
  lantern: { t: 'lantern', n: 'Lantern', price: 10, slot: 'belt' },
  amulet: { t: 'amulet', n: 'Amulet', price: 20, slot: 'amulet' },
  potion: { t: 'potion', n: 'Potion', price: 50, stack: 1 },
  scroll: { t: 'scroll', n: 'Scroll', price: 60, stack: 1 },
  quest: { t: 'quest', n: 'Relic', price: 0 },
  gem: { t: 'gem', n: 'Gem', price: 100, stack: 1 },
};
/** What a healing potion restores in games with the numbers of the pixel version. The older ones keep 2d4+2. */
export const HEALS = '2d4+6';
export const POTIONS = {
  heal: { n: 'Potion of Healing', price: 60, color: '#b3202a', desc: 'This potion restores 2d4+2 hit points.' },
  xheal: { n: 'Potion of Strong Healing', price: 180, color: '#e0444a', desc: 'This potion restores 6d4+6 hit points.' },
  giant: {
    n: 'Potion of Great Strength',
    price: 220,
    color: '#a86a2c',
    desc: 'This potion gives you a Strength of 21 for two minutes, which means +4 to hit and +9 damage.',
  },
  speed: {
    n: 'Potion of Speed',
    price: 200,
    color: '#d8c04a',
    desc: 'This potion doubles the speed of your attacks for thirty seconds, and makes you move faster.',
  },
  invis: {
    n: 'Potion of Invisibility',
    price: 160,
    color: '#9fc4cf',
    desc: 'This potion makes you invisible for one minute, or until you attack.',
  },
  antidote: { n: 'Antidote', price: 70, color: '#5d9a4a', desc: 'This potion cures poison, paralysis, slowness and weakness.' },
  // A shield on the bottle says that it protects whoever drinks it. What harms enemies has none.
  fire: {
    n: 'Potion of Fire Resistance',
    price: 120,
    color: '#e07b2c',
    shield: '#dfe8f4',
    desc: 'You take only half damage from fire for two minutes.',
  },
  oil: {
    n: 'Flask of Burning Oil',
    price: 105,
    color: '#6b4a20',
    desc: 'Rub this on your weapon, and every hit burns for 1d4 more for two minutes. Trolls and their like cannot close a burned wound.',
  },
};
const it = (base, plus, name, props, desc, value, o = {}) => ({ base, plus, name, props, desc, value, uniq: true, ...o });
export const NAMED = {
  // Artefacts. Each belongs to somebody in the story, and most are found where that person ended up.
  matins: it(
    'longsword',
    2,
    'Matins',
    { vsUndead: 2, light: 1 },
    'This sword was forged for the first abbot, and no other abbot ever dared to carry it. The blade grows warm just before dawn.',
    4200,
  ),
  vespers: it(
    'mace',
    2,
    'Vespers',
    { vsUndead: 2, turn: 2 },
    'The head of this mace was made from pieces of a cracked abbey bell. Its bearer turns the undead like a cleric two levels higher.',
    4200,
  ),
  cinder: it(
    'longsword',
    1,
    'Cinderlight',
    { fire: '1d6' },
    'The edge of this sword glows like a hot coal, and a wound that it makes in a troll will never close.',
    5200,
    { glow: '#ff7a2a' },
  ),
  widow: it(
    'dagger',
    2,
    "The Widow's Answer",
    { venom: 1, backstab: 1 },
    "A widow killed her husband's murderer with this dagger. Backstab damage is multiplied one extra time.",
    3600,
  ),
  gravel: it(
    'hammer',
    2,
    'Quarryman',
    { stun: 1 },
    "Years of use have worn the handle to the shape of one man's hand. A solid blow can leave an enemy reeling.",
    3900,
  ),
  longwatch: it(
    'longbow',
    2,
    'Long Watch',
    { hit: 1 },
    'Seven notches have been cut into this bow, each of them by a different owner.',
    4300,
  ),
  shortwatch: it(
    'shortbow',
    2,
    'Hedge Watch',
    { hit: 1 },
    'This bow belonged to a poacher, although it is far finer than any poacher could afford.',
    3600,
  ),
  oathaxe: it(
    'battleaxe',
    2,
    'Undertow',
    { drain: 2 },
    'Whenever this axe draws blood, it gives a little of that life back to its bearer.',
    4700,
  ),
  tower: it('greatsword', 2, 'Portcullis', { ac: 1 }, 'The blade of this sword is so broad that you could take shelter behind it.', 4900),
  ash: it(
    'staff',
    2,
    'Staff of the Grey Reader',
    { slots: 1, ac: 1 },
    'You can memorise one more spell of every level that you can cast. The marks along the staff look like scratches, but they are words in very small letters.',
    6000,
  ),
  quillrain: it(
    'dart',
    2,
    'Quill Rain',
    { hit: 1 },
    'However many of these darts you throw, they are always back in their pouch when you reach for the next one.',
    2800,
  ),
  sexton: it(
    'sling',
    2,
    "Sexton's Sling",
    { vsUndead: 3 },
    'The bullets for this sling were cast from the lead linings of old coffins.',
    2400,
  ),
  founderplate: it(
    'plate',
    2,
    "The Reeve's Plate",
    { save: 1 },
    'This armour is very thick. It was made for a reeve who led his own soldiers into battle.',
    6800,
  ),
  hushmail: it(
    'chain',
    2,
    'Hush Mail',
    { save: 1 },
    'Every link of this mail has been wrapped in thread, so that it makes no sound at all.',
    4800,
  ),
  nightleather: it(
    'studded',
    2,
    'Nightjar Leathers',
    { speed: 0.08 },
    'This armour is soft and black, and it is so old that every stitch of it has been replaced.',
    4000,
  ),
  scholar: it(
    'robe',
    0,
    'Robe of the Closed Book',
    { ac: 4, save: 1 },
    'Every blow aimed at the wearer of this robe seems to land a few inches to one side.',
    5000,
  ),
  pilgrim: it(
    'shield',
    2,
    "Pilgrim's Rest",
    { regen: 1 },
    'Generations of pilgrims have slept in safety behind this tall shield. You slowly regain hit points while you carry it.',
    5400,
  ),
  ogre: it(
    'gloves',
    0,
    'Gauntlets of Ogre Power',
    { setStr: 18, setEx: 100 },
    'These gauntlets give you the Strength of an ogre. For the first few hours, your hands feel as though they belong to someone else.',
    9000,
  ),
  dexg: it('gloves', 0, 'Gloves of the Fine Hand', { dex: 2 }, 'These gloves give you +2 to Dexterity.', 4000),
  hill: it(
    'belt',
    0,
    'Girdle of the Hill',
    { setStr: 19 },
    'This belt gives you a Strength of 19. It took two people to lift the box that it was kept in.',
    11000,
  ),
  stout: it(
    'belt',
    0,
    "Drover's Belt",
    { con: 1, hp: 6 },
    'This wide leather belt belonged to a hard-working man. It gives you +1 to Constitution and 6 extra hit points.',
    2600,
  ),
  speedb: it('boots', 0, 'Boots of Striding', { speed: 0.2 }, 'In these boots, you can walk as fast as other people run.', 3800),
  elvenb: it(
    'boots',
    0,
    'Boots of Elvenkind',
    { stealth: 25 },
    'These boots do not even disturb the dust. They give you a better chance of hiding in shadows.',
    2500,
  ),
  prot1: it(
    'ringj',
    0,
    'Ring of Protection +1',
    { ac: 1, save: 1 },
    'It improves your armour class by 1, and gives you +1 on saving throws.',
    2200,
  ),
  prot2: it(
    'ringj',
    0,
    'Ring of Protection +2',
    { ac: 2, save: 2 },
    'It improves your armour class by 2, and gives you +2 on saving throws.',
    4800,
  ),
  firering: it(
    'ringj',
    0,
    'Ring of Fire Resistance',
    { fireRes: 1 },
    'You take only half damage from fire while you wear this ring.',
    2400,
  ),
  freering: it(
    'ringj',
    0,
    'Ring of Slipped Bonds',
    { free: 1 },
    'While you wear this ring, you cannot be held, caught in a web or paralysed.',
    3600,
  ),
  wizring: it(
    'ringj',
    0,
    'Ring of the Open Book',
    { slots: 1 },
    'You can memorise one more spell of every level that you can cast.',
    6500,
    {
      only: ['mage', 'cleric'],
    },
  ),
  regen: it(
    'ringj',
    0,
    'Ring of Regeneration',
    { regen: 2 },
    'Your wounds close by themselves while you wear this ring. It is not a pleasant thing to watch.',
    9000,
  ),
  cloakp: it(
    'cloak',
    1,
    'Cloak of Protection +1',
    { ac: 1, save: 1 },
    'It improves your armour class by 1, and gives you +1 on saving throws.',
    2200,
  ),
  cloake: it(
    'cloak',
    0,
    'Cloak of Elvenkind',
    { stealth: 35, ac: 1 },
    'This cloak shifts from grey to green, and then the eye loses it altogether. It improves your armour class by 1, and helps you to hide in shadows.',
    3400,
  ),
  health: it(
    'amulet',
    0,
    'Periapt of Health',
    { con: 1, regen: 1 },
    'This charm gives you +1 to Constitution, and you slowly regain hit points while you wear it.',
    4200,
  ),
  saintbone: it(
    'amulet',
    0,
    "Saint Orrin's Knuckle",
    { save: 2, vsUndead: 1 },
    'The abbey sold hundreds of these to pilgrims, and nearly all of them were pig bones. This is the only real one. It gives you +2 on saving throws, and +1 against the undead.',
    4600,
  ),
  wispearl: it('amulet', 0, 'Pearl of the Tidewife', { wis: 2, int: 2 }, 'This pearl gives you +2 to Wisdom and +2 to Intelligence.', 5000),
  crownhelm: it('greathelm', 1, 'Helm of the Unasked', { save: 1 }, 'Nobody has ever been willing to say where this helm came from.', 2400),
  // Forged for the player from bell iron.
  // Quest pieces.
  aldouskey: {
    base: 'quest',
    name: "The Prior's Key",
    desc: 'This black iron key is as long as your hand. It opens the bronze door at the bottom of the Ossuary.',
    quest: 1,
    look: 'key',
  },
  ringq: {
    base: 'quest',
    name: "Tam Harrow's Wedding Band",
    desc: 'These words are engraved inside the ring: "To Edda, for the whole of my life."',
    quest: 1,
    look: 'ring',
  },
  belliron: {
    base: 'quest',
    name: 'Bell Iron',
    desc: 'This lump of metal is the colour of a storm cloud, and it hums when it touches stone.',
    quest: 1,
    look: 'ingot',
  },
  letter1: {
    base: 'quest',
    name: "A Child's Shoe",
    desc: 'This small black shoe is stiff with old river mud. It has a buckle, and it is the left one of a pair. Two letters are stitched inside it: a Y and an M.',
    quest: 1,
    look: 'shoe',
  },
  letter2: { base: 'quest', name: NOTES.spoon.n, desc: NOTES.spoon.t, quest: 1, look: 'spoon' },
  letter3: { base: 'quest', name: NOTES.daybook.n, desc: NOTES.daybook.t, quest: 1, look: 'book' },
};
export const isMagic = i => !!(i.plus || i.uniq || (i.props && Object.keys(i.props).length));
const EGO = [
  // [prefix/suffix, props, value, applies]
  [n => `${n} of Fire`, { fire: '1d4' }, 1400, 'melee'],
  [n => `${n}, Bane of the Dead`, { vsUndead: 3 }, 1100, 'weapon'],
  [n => `${n} of Wounding`, { dmg: 2 }, 1200, 'weapon'],
  [n => `Keen ${n}`, { hit: 2 }, 900, 'weapon'],
  [n => `Silvered ${n}`, { silver: 1 }, 120, 'melee'],
  [n => `Thirsting ${n}`, { drain: 1 }, 1700, 'melee'],
  [n => `Frost-Wrought ${n}`, { cold: '1d4' }, 1300, 'melee'],
  [n => `${n} of Warding`, { save: 1 }, 1100, 'armor'],
  [n => `Sturdy ${n}`, { hp: 5 }, 700, 'armor'],
  [n => `${n} of the Salamander`, { fireRes: 1 }, 1200, 'armor'],
  [n => `Light-Forged ${n}`, { speed: 0.06 }, 800, 'armor'],
];
export function mk(base, o = {}) {
  const b = BASES[base];
  return { id: uid(), base, plus: 0, name: b.n, props: {}, known: true, value: b.price, qty: 1, ...o };
}
export function named(k) {
  const n = NAMED[k];
  return { id: uid(), plus: 0, props: {}, qty: 1, known: true, ...structuredClone(n), key: k };
}
export function potion(k, qty = 1) {
  const p = POTIONS[k];
  return mk('potion', { sub: k, name: p.n, value: p.price, desc: p.desc, qty });
}
export function scroll(spell, SPELLS, qty = 1) {
  if (spell === 'identify')
    return mk('scroll', {
      sub: 'identify',
      name: 'Scroll of Identify',
      value: 60,
      qty,
      desc: 'This scroll reveals the true nature of one unknown item. Anyone can read it.',
    });
  if (spell === 'recall')
    return mk('scroll', {
      sub: 'recall',
      name: 'Scroll of Recall',
      value: 80,
      qty,
      desc: 'This scroll takes the whole party back to Vessen. From there, you can return once to the place where you read it.',
    });
  const s = SPELLS[spell];
  return mk('scroll', { sub: spell, name: `Scroll of ${s.n}`, value: 60 * s.lvl * s.lvl + 40, qty, desc: s.desc });
}
const WT = [
  ['dagger', 4],
  ['shortsword', 6],
  ['longsword', 9],
  ['broadsword', 5],
  ['scimitar', 4],
  ['bastard', 4],
  ['greatsword', 4],
  ['halberd', 3],
  ['handaxe', 4],
  ['battleaxe', 6],
  ['mace', 7],
  ['hammer', 6],
  ['morningstar', 5],
  ['flail', 5],
  ['staff', 5],
  ['shortbow', 4],
  ['longbow', 5],
  ['sling', 3],
  ['dart', 4],
];
const AT = [
  ['leather', 6, 1],
  ['studded', 6, 1],
  ['ring', 4, 1],
  ['scale', 5, 2],
  ['chain', 6, 2],
  ['splint', 4, 3],
  ['plate', 4, 4],
  ['fieldplate', 2, 5],
  ['robe', 4, 1],
  ['buckler', 4, 1],
  ['shield', 6, 1],
  ['cap', 2, 1],
  ['helm', 4, 1],
  ['greathelm', 3, 2],
];
export function enchant(i, plus, r = rnd, ego = false) {
  const b = BASES[i.base];
  i.plus = plus;
  i.value = b.price + plus * plus * 700 + (plus ? 300 : 0);
  let nm = b.n;
  if (ego) {
    const kind = b.t === 'weapon' ? (b.range ? ['weapon'] : ['weapon', 'melee']) : ['armor'];
    const e = r.pick(EGO.filter(e => kind.includes(e[3])));
    i.props = { ...i.props, ...e[1] };
    i.value += e[2];
    nm = e[0](nm);
    if (e[1].fire) i.glow = '#ff7a2a';
    if (e[1].cold) i.glow = '#7ac8ff';
  }
  i.name = plus ? `${nm} +${plus}` : nm;
  if (plus || ego) i.known = false;
  return i;
}
// Saint Orrin's Knuckle is not here: Brother Anselm gives it, and says that there is no other.
const UNIQ = [
  [
    // by depth tier
    'prot1',
    'cloakp',
    'stout',
    'elvenb',
    'shortwatch',
    'sexton',
    'quillrain',
  ],
  ['cinder', 'firering', 'dexg', 'speedb', 'gravel', 'widow', 'health', 'longwatch', 'hushmail', 'nightleather', 'scholar'],
  [
    'prot2',
    'cloake',
    'freering',
    'ogre',
    'wizring',
    'oathaxe',
    'tower',
    'ash',
    'founderplate',
    'pilgrim',
    'wispearl',
    'crownhelm',
    'hill',
    'regen',
  ],
];
const SCR = [
  ['sleep', 'magicMissile', 'burningHands', 'shield', 'chromaticOrb', 'charmPerson', 'grease', 'chillTouch'],
  ['web', 'acidArrow', 'mirrorImage', 'invisibility', 'sleep'],
  ['fireball', 'lightningBolt', 'haste', 'slow', 'web'],
  ['iceStorm', 'stoneskin', 'fireball', 'lightningBolt'],
  ['coneOfCold', 'iceStorm', 'stoneskin'],
];
/** Treasure for dungeon depth 1..6. `quality` 0 ordinary, 1 good chest, 2 boss. `found` stops artefacts repeating. */
export function genItem(depth, quality, SPELLS, found, r = rnd) {
  const q = r.f() - quality * 0.22 - depth * 0.012;
  if (q < 0.1 + (quality ? 0.05 : -0.055)) {
    const t = Math.min(2, Math.max(0, Math.floor((depth - 1) / 2) + (r.chance(0.2) ? 1 : 0)));
    const pool = [...UNIQ[t], ...(t ? UNIQ[t - 1] : [])].filter(k => !found.has(k));
    if (pool.length) {
      const k = r.pick(pool);
      found.add(k);
      const i = named(k);
      i.known = false;
      return i;
    }
  }
  if (q < 0.52)
    return r.chance(0.72)
      ? potion(
          r.weighted([
            ['heal', 10],
            ['xheal', depth * 1.6],
            ['antidote', 3],
            ['speed', 1.5],
            ['giant', 1.5],
            ['invis', 1.5],
            ['fire', depth > 2 ? 2 : 0.5],
          ])[0],
        )
      : scroll(
          r.weighted([
            ['identify', 6],
            ['recall', 4],
            [r.pick(SCR[Math.min(4, Math.max(0, r.i(depth - 2, depth - 1)))]), 6],
          ])[0],
          SPELLS,
        );
  if (q < 0.58) {
    const v = r.i(2, 6) * 10 * depth;
    return mk('gem', {
      name: r.pick(['Garnet', 'Smoky Quartz', 'Moonstone', 'Jet', 'Amber', 'Bloodstone']),
      value: v,
      desc: 'Any of the merchants in Vessen will buy this from you.',
    });
  }
  const i = mk(r.chance(0.55) ? r.weighted(WT)[0] : r.weighted(AT.filter(a => a[2] <= depth + 1))[0]);
  const mr = r.f() - quality * 0.3;
  const chance = 0.07 + depth * 0.055;
  if (mr < chance && BASES[i.base].t !== 'helm') {
    const p = depth >= 5 && r.chance(0.3) ? 3 : depth >= 3 && r.chance(0.4) ? 2 : 1;
    if (i.base === 'robe') {
      i.props = { ac: p + 1 };
      i.name = `Warded Robe +${p}`;
      i.value = p * 900;
      i.known = false;
    } else enchant(i, p, r, r.chance(0.28));
  } else if (mr < chance + 0.06 && BASES[i.base].t !== 'helm' && i.base !== 'robe') enchant(i, 0, r, true);
  return i;
}
/** The three merchants of Vessen, and what each of them deals in. */
export const VENDORS = {
  smith: { n: 'Bastien Orr', deals: 'weapons and armour' },
  temple: { n: 'Brother Anselm', deals: 'potions, and weapons made to fight the undead' },
  sage: { n: 'Miss CJ', deals: 'scrolls, gems, jewellery and enchanted clothing' },
};
const ARMS = ['weapon', 'armor', 'shield', 'helm'];
/** Whether it comes from a forge. */
export const isForged = i => ARMS.includes(BASES[i.base].t);
/** The merchant who deals in this kind of thing. Nothing about an unidentified item is given away. */
export const buyerOf = i => {
  const t = BASES[i.base].t;
  return t === 'potion' || (i.known && (i.props?.vsUndead || i.props?.turn)) ? 'temple' : ARMS.includes(t) ? 'smith' : 'sage';
};
/** Half its value from the merchant who deals in it, and a quarter from anyone else. `react` is the reaction bonus for Charisma. */
export const sellPrice = (i, k = buyerOf(i), react = 0) =>
  Math.max(1, Math.floor((i.known ? i.value : BASES[i.base].price || 20) * (k === buyerOf(i) ? 0.5 : 0.25) * (1 + react * 0.025)));
/** What each gemstone looks like. Several of the names mean nothing to someone who has not met them. */
export const GEMS = {
  Garnet: 'A dark red gemstone.',
  'Smoky Quartz': 'A clear gemstone, tinted brown as if by smoke.',
  Moonstone: 'A pale gemstone with a soft blue glow inside it.',
  Jet: 'A black gemstone, polished until it shines like glass.',
  Amber: 'A golden gemstone, made from the sap of ancient trees.',
  Bloodstone: 'A dark green gemstone, flecked with red.',
};
export const gemText = i => `${GEMS[i.name] || 'A gemstone.'} It is treasure, and its only use is to be sold.`;
export const displayName = i => (BASES[i.base].t === 'gem' ? `${i.name} (gem)` : i.known ? i.name : `Unknown ${BASES[i.base].n}`);

/** Names of items up to version 4.43.0, and what they are called now. */
const RENAMED = [
  ["Footman's ", ''],
  ['Extra Healing', 'Strong Healing'],
  ['Giant Strength', 'Great Strength'],
  ['Elixir of Health', 'Antidote'],
  ['Ring of Free Action', 'Ring of Slipped Bonds'],
  ['Ring of Wizardry', 'Ring of the Open Book'],
];
/** Items are saved with their text, so a save from an older version is given the current names and wording when it loads. */
export function refreshText(o, SPELLS) {
  if (!o || typeof o !== 'object') return;
  if (o.base && o.name) {
    const n = NAMED[o.key],
      sc = o.base === 'scroll' && (['identify', 'recall'].includes(o.sub) || SPELLS[o.sub]) ? scroll(o.sub, SPELLS).desc : null;
    const t = n?.desc || (o.base === 'potion' && POTIONS[o.sub]?.desc) || sc;
    if (t) o.desc = t;
    if (o.base === 'scroll' && sc) o.name = scroll(o.sub, SPELLS).name;
    else for (const [was, now] of RENAMED) o.name = o.name.replace(was, now);
    if (n?.quest) Object.assign(o, { name: n.name, look: n.look });
    const px = o.pix && itemOf(o.pix);
    if (px) Object.assign(o, { name: px.name, desc: px.desc });
  }
  for (const v of Object.values(o)) refreshText(v, SPELLS);
}
