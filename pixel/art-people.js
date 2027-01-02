// How the party and the people for hire can look. The figures themselves are painted in figures.js.
import { PAL } from './art.js';
import { usual } from './weapons.js';
import { build, WOMEN } from './figures.js';
import { blend } from './shade.js';

/** d and D are hair, i and I are a second cloth, and the numbers are weapons (see arms.js). Looks recolour them, so nobody is stuck with one head of hair. */
export const PAL_PEOPLE = {
  d: 'c8883c',
  D: '86521f',
  i: '3f78cc',
  I: '234a86',
  1: 'f0f4f8',
  2: 'aab4c4',
  3: '6a7488',
  4: 'a8703c',
  5: '6a4428',
  6: 'f0c050',
};

const SKIN = {
  pale: { s: 'f2c8a4', S: 'bc8a68' },
  tan: { s: 'cf9364', S: '95603c' },
  brown: { s: '9c6840', S: '6c4228' },
  dark: { s: '7a4e34', S: '4e2f20' },
};
const HAIR = {
  black: { d: '4a4058', D: '2c2638' },
  brown: { d: '8a5a34', D: '5a361e' },
  fair: { d: 'e8c068', D: 'a87c34' },
  red: { d: 'd0602c', D: '8c381c' },
  grey: { d: 'b8b4c0', D: '7c7888' },
  white: { d: 'f0ece4', D: 'b0a8a8' },
};

/** The looks that can be chosen. `pal` recolours the picture `spr`, and the first of each class is the one with nothing changed. */
export const LOOKS = {
  fighter: [
    { spr: 'brannoc', pal: {}, name: 'Red shield' },
    { spr: 'axe', pal: {}, name: 'Red tabard' },
    { spr: 'brannoc', pal: { ...SKIN.brown, r: '3f78cc', R: '234a86', m: 'c8b48c', n: '94805c', M: '564630' }, name: 'Blue and bronze' },
    { spr: 'axe', pal: { ...SKIN.dark, ...HAIR.black, r: 'd8a038', R: '946420' }, name: 'Gold tabard' },
    { spr: 'brannoc', pal: { ...SKIN.pale, r: '4f9a54', R: '2a5a3c', m: '8c90a4', n: '5c6078', M: '363a50' }, name: 'Dark plate' },
    { spr: 'axe', pal: { ...SKIN.pale, ...HAIR.red, r: '4f9a54', R: '2a5a3c' }, name: 'Red mane' },
  ],
  paladin: [
    { spr: 'vigil', pal: {}, name: 'Blue plume' },
    { spr: 'shield', pal: { ...HAIR.fair }, name: 'Tall shield' },
    { spr: 'vigil', pal: { ...SKIN.dark, i: 'c83a3a', I: '7a1f2c' }, name: 'Red plume' },
    { spr: 'shield', pal: { ...SKIN.brown, ...HAIR.black, i: '8a4ab8', I: '55287c' }, name: 'Violet shield' },
    {
      spr: 'vigil',
      pal: { ...SKIN.pale, i: 'f0ece4', I: 'b0a8a8', m: 'f0d078', n: 'c0923c', M: '785420', y: 'c83a3a', Y: '7a1f2c' },
      name: 'Gilded plate',
    },
    { spr: 'shield', pal: { ...HAIR.red, i: '3f9a6c', I: '20604a' }, name: 'Green shield' },
  ],
  ranger: [
    { spr: 'longbow', pal: {}, name: 'Feathered hat' },
    { spr: 'blades', pal: { ...HAIR.brown }, name: 'Green furs' },
    {
      spr: 'longbow',
      pal: { ...SKIN.dark, ...HAIR.black, g: 'b8743c', G: '744420', l: '7c8a58', L: '4c5838', r: 'f0ece4' },
      name: 'Autumn cloak',
    },
    { spr: 'blades', pal: { ...SKIN.brown, ...HAIR.black, g: 'b84838', G: '702824', t: '8a6a50', T: '564030' }, name: 'Red headband' },
    { spr: 'longbow', pal: { ...SKIN.pale, ...HAIR.white, g: '7c8ca8', G: '4a5670', r: '58c8f8' }, name: 'Grey cloak' },
    { spr: 'blades', pal: { ...SKIN.pale, ...HAIR.white, g: '4a80a8', G: '2a4c6c', t: 'e8e4e0', T: 'a8a0a8' }, name: 'Snow furs' },
  ],
  cleric: [
    { spr: 'isaude', pal: {}, name: 'White habit' },
    { spr: 'sunstaff', pal: { ...HAIR.grey }, name: 'Red robe' },
    { spr: 'isaude', pal: { ...SKIN.dark, w: '7c90c8', t: '4c5c90', T: '2e3858' }, name: 'Blue habit' },
    { spr: 'sunstaff', pal: { ...SKIN.dark, ...HAIR.white, r: '3f8a7c', R: '20544e' }, name: 'Green robe' },
    { spr: 'isaude', pal: { ...SKIN.tan, w: 'b05048', t: '782c34', T: '4c1a24' }, name: 'Red habit' },
    { spr: 'sunstaff', pal: { ...SKIN.tan, ...HAIR.brown, r: '8a6a44', R: '58402a' }, name: 'Brown robe' },
  ],
  thief: [
    { spr: 'wren', pal: {}, name: 'Green hood' },
    { spr: 'knives', pal: {}, name: 'Red scarf' },
    { spr: 'rapier', pal: { ...HAIR.brown }, name: 'Wide hat' },
    { spr: 'wren', pal: { ...SKIN.brown, g: '7c5ab0', G: '4a3070', l: '6c6480', L: '443c54' }, name: 'Violet hood' },
    { spr: 'knives', pal: { ...SKIN.dark, r: 'f0c050', R: 'a87428', l: '5c7088', L: '384658', k: '504438' }, name: 'Yellow scarf' },
    {
      spr: 'rapier',
      pal: { ...SKIN.dark, ...HAIR.black, k: '46586c', r: 'f6f2e6', R: 'c4bcb4', i: 'c83a3a', I: '7a1f2c' },
      name: 'Red cloak',
    },
    { spr: 'wren', pal: { ...SKIN.pale, g: '9094a4', G: '585c70', h: 'd0602c', l: '46465c', L: '2c2c40' }, name: 'Grey hood' },
  ],
  mage: [
    { spr: 'corvin', pal: {}, name: 'Pointed hat' },
    { spr: 'orb', pal: { ...HAIR.black, b: 'a03850', B: '601c34', r: '4a6ab0' }, name: 'Red robe' },
    { spr: 'corvin', pal: { ...SKIN.dark, b: '3f9a7c', B: '1f5a50', t: '4a4058', y: 'f6f2e6' }, name: 'Green hat' },
    { spr: 'orb', pal: { ...SKIN.dark, ...HAIR.white, b: '4a6ab0', B: '2a3c70' }, name: 'Blue robe' },
    { spr: 'corvin', pal: { ...SKIN.pale, b: 'c87838', B: '7c4020', t: 'd0602c' }, name: 'Amber hat' },
    {
      spr: 'orb',
      pal: { ...SKIN.pale, ...HAIR.red, b: '5c6474', B: '363c4c', v: '3fb87c', V: 'c0f8d8', r: '4f9a54', R: '2a5a3c' },
      name: 'Grey robe',
    },
  ],
  'fighter+mage': [
    { spr: 'corvin', pal: { ...SKIN.tan, b: 'b83a48', B: '6c1c2c', t: '5c6078' }, name: 'Crimson hat' },
    { spr: 'axe', pal: { ...HAIR.black, r: '6a5ac8', R: '3c307c', m: '8c90a4', n: '5c6078', M: '363a50' }, name: 'Violet tabard' },
    { spr: 'corvin', pal: { ...SKIN.brown, b: '7c8498', B: '444c60', t: 'c83a3a' }, name: 'Steel hat' },
    {
      spr: 'axe',
      pal: { ...SKIN.pale, ...HAIR.fair, r: '3f9ab8', R: '205a70', m: 'c8b48c', n: '94805c', M: '564630' },
      name: 'Blue and bronze',
    },
  ],
  'fighter+thief': [
    { spr: 'rapier', pal: { ...HAIR.fair, k: '4a3a34', r: 'c83a3a', R: '7a1f2c', i: '5c6078', I: '363a50' }, name: "Captain's hat" },
    {
      spr: 'axe',
      pal: { ...SKIN.tan, ...HAIR.brown, r: '4a4a5a', R: '2c2c3c', m: 'a8703c', n: '7c5028', M: '4c3018' },
      name: 'Studded leather',
    },
    { spr: 'wren', pal: { ...SKIN.brown, g: 'a03c3c', G: '602028', l: '7c8498', L: '4c5468' }, name: 'Red hood' },
    {
      spr: 'axe',
      pal: { ...SKIN.dark, ...HAIR.black, r: '4f8a54', R: '2a5a3c', m: '8a6a50', n: '644a38', M: '3c2c20' },
      name: 'Green leathers',
    },
  ],
  'fighter+cleric': [
    { spr: 'shield', pal: { ...HAIR.brown, i: 'c8a040', I: '80601c' }, name: 'Golden shield' },
    { spr: 'brannoc', pal: { r: 'f0ece4', R: 'b0a8a8', y: 'f0c050' }, name: 'White tabard' },
    { spr: 'shield', pal: { ...SKIN.dark, ...HAIR.white, i: '5a6a8c', I: '343f5c' }, name: 'Grey shield' },
    { spr: 'brannoc', pal: { ...SKIN.tan, r: 'd8a038', R: '946420', m: 'b8a8a0', n: '84746c', M: '4c403c' }, name: 'Sun tabard' },
  ],
  'cleric+mage': [
    { spr: 'sunstaff', pal: { ...HAIR.white, r: '6a4ab0', R: '3c2870' }, name: 'Violet vestment' },
    { spr: 'corvin', pal: { b: 'f0ece4', B: 'b0a8b8', t: 'c8c0d0', y: 'f0c050' }, name: 'White hat' },
    { spr: 'sunstaff', pal: { ...SKIN.brown, ...HAIR.black, r: '3f78b8', R: '234a7c' }, name: 'Blue vestment' },
    { spr: 'corvin', pal: { ...SKIN.tan, b: 'e8d090', B: 'a07c44', t: '8a3040' }, name: 'Straw hat' },
  ],
  'cleric+thief': [
    { spr: 'isaude', pal: { w: '5c6474', t: '3c4454', T: '242a38' }, name: 'Dark habit' },
    { spr: 'wren', pal: { ...SKIN.pale, g: 'e8e4dc', G: 'a8a0a8', l: '7c6450', L: '4c3c30' }, name: 'White hood' },
    { spr: 'isaude', pal: { ...SKIN.brown, w: '6a8a5c', t: '46603c', T: '2a3c24' }, name: 'Moss habit' },
    { spr: 'knives', pal: { ...SKIN.tan, r: 'c8a040', R: '80601c', l: '6c5a78', L: '443850', k: '3c3448' }, name: 'Gold scarf' },
  ],
  'thief+mage': [
    { spr: 'wren', pal: { g: '4a6ad0', G: '2c3c80', l: '6c6480', L: '443c54' }, name: 'Blue hood' },
    { spr: 'corvin', pal: { ...SKIN.tan, b: '4c5468', B: '2c3040', t: '7c5ab0', y: 'c8d0e0' }, name: 'Black hat' },
    {
      spr: 'rapier',
      pal: { ...SKIN.pale, ...HAIR.red, k: '4a3070', r: 'd8c8f0', R: 'a090c0', i: '7c5ab0', I: '4a3070' },
      name: 'Violet cloak',
    },
    { spr: 'wren', pal: { ...SKIN.brown, g: '3c9a90', G: '1f5650', l: '5c4a7c', L: '382c50' }, name: 'Sea-green hood' },
  ],
  'ranger+mage': [
    { spr: 'longbow', pal: { g: '6a5ac8', G: '3c307c', r: 'f0c050' }, name: 'Violet cloak' },
    { spr: 'blades', pal: { ...HAIR.fair, g: '5a6ad0', G: '343c80', t: '8a7a90', T: '544860' }, name: 'Blue furs' },
    { spr: 'corvin', pal: { ...SKIN.tan, b: '6c8a3c', B: '3c5420', t: '96623a', y: 'c8a878' }, name: 'Moss hat' },
    {
      spr: 'longbow',
      pal: { ...SKIN.brown, ...HAIR.black, g: '3c9aa0', G: '1f5c64', l: '5c6078', L: '363a50', r: 'f0ece4' },
      name: 'Sea-green cloak',
    },
  ],
  'ranger+cleric': [
    { spr: 'longbow', pal: { ...HAIR.brown, g: 'e8e0d0', G: 'a89c90', r: 'f0c050' }, name: 'White cloak' },
    { spr: 'blades', pal: { ...HAIR.grey, g: 'c8a040', G: '80601c', t: 'e0d4c0', T: 'a09080' }, name: 'Pale furs' },
    { spr: 'sunstaff', pal: { ...SKIN.tan, ...HAIR.red, r: '5c8a4c', R: '34542c' }, name: 'Forest robe' },
    {
      spr: 'longbow',
      pal: { ...SKIN.dark, ...HAIR.black, g: '8a5ab0', G: '543070', r: 'f0ece4', l: 'b89868', L: '786040' },
      name: 'Lent cloak',
    },
  ],
};

/**
 * The hair and the cloth that can be chosen for a new character: the same colours in the same order as in the 3D version, as `src/ui.js` has them,
 * but as light as everything else is painted here. Each is [name, light, dark], and a saved game keeps the name.
 */
export const TINTS = {
  hair: [
    ['black', '4a4058', '2c2638'],
    ['dark brown', '6a4632', '40281c'],
    ['brown', '96643a', '623c20'],
    ['fair', 'e8c068', 'a87c34'],
    ['grey', 'b8b4c0', '7c7888'],
    ['red', 'd0602c', '8c381c'],
  ],
  cloth: [
    ['green', '4f9a54', '2a5a3c'],
    ['blue', '3f78cc', '234a86'],
    ['red', 'c83a3a', '7a1f2c'],
    ['brown', '8a6a50', '564030'],
    ['purple', '7c5ab0', '4a3070'],
    ['black', '4c5064', '2c2e40'],
    ['pale', 'e8e0d0', 'a89c90'],
  ],
};
/** The letters of the largest piece of cloth in each picture: light, dark, and what lies between them where that has a letter of its own. */
const CLOTH = {
  brannoc: 'rR',
  axe: 'rR',
  vigil: 'iI',
  shield: 'iI',
  longbow: 'gG',
  blades: 'gG',
  isaude: 'wTt',
  sunstaff: 'rR',
  corvin: 'bB',
  orb: 'bB',
  wren: 'gG',
  knives: 'rR',
  rapier: 'iI',
};
const looksOf = m => LOOKS[m.cls][(m.look || 0) % LOOKS[m.cls].length];
/** 'f' or 'm'. Somebody from a game that is older than the choice is whatever their picture has always shown: a dwarf had a beard in all of them. */
export const sexOf = m => (['f', 'm'].includes(m.sex) ? m.sex : m.race !== 'dwarf' && WOMEN.includes(looksOf(m).spr) ? 'f' : 'm');
const tint = (kind, name) => TINTS[kind].find(q => q[0] === name),
  /** An old man's hair is his beard, which has letters of its own. */
  hairOf = spr => (spr === 'corvin' ? 'tT' : 'dD');
/** The colours of somebody: those of their look, with the hair and the cloth that were chosen for them. `lock` is there only for chosen hair, and then it shows under a helmet too. */
export function paletteOf(m) {
  const { spr, pal } = looksOf(m),
    P = { ...pal },
    hair = tint('hair', m.hair),
    cloth = tint('cloth', m.cloth);
  if (hair) {
    [P.d, P.D] = [hair[1], hair[2]];
    const [a, b] = hairOf(spr);
    [P[a], P[b], P.lock] = [hair[1], hair[2], hair[2]];
  }
  if (cloth) {
    const [a, b, c] = CLOTH[spr];
    [P[a], P[b]] = [cloth[1], cloth[2]];
    if (c) P[c] = blend('#' + cloth[1], '#' + cloth[2], 0.5).slice(1);
  }
  return P;
}
/** The name of the colour that somebody has: the chosen one, or the one that is closest to their look. */
export function tintOf(m, kind) {
  if (tint(kind, m[kind])) return m[kind];
  const { spr, pal } = looksOf(m),
    c = { ...PAL, ...PAL_PEOPLE, ...pal }[(kind === 'hair' ? hairOf(spr) : CLOTH[spr])[0]],
    far = q => [0, 2, 4].reduce((n, i) => n + (parseInt(q[1].slice(i, i + 2), 16) - parseInt(c.slice(i, i + 2), 16)) ** 2, 0);
  return TINTS[kind].reduce((a, b) => (far(b) < far(a) ? b : a))[0];
}

const drawn = {};
/**
 * A picture of somebody from the party or for hire.
 * `who` needs cls, look and race, so that a Member can be passed as it is. `mode` is 'white' for the flash of a wound or 'dark' for a shadow,
 * and `extra` recolours letters on top of the look, for what somebody wears.
 */
export function person(who, { flip = false, mode = '', extra = null } = {}) {
  const { cls, look = 0, race = 'human', wep = null, hair = '', cloth = '' } = who,
    sex = sexOf(who),
    key = [cls, look, race, sex, wep, hair, cloth, flip, mode, extra ? JSON.stringify(extra) : ''].join();
  if (drawn[key]) return drawn[key];
  const P = { ...PAL, ...PAL_PEOPLE, ...paletteOf(who), ...extra };
  return (drawn[key] = build(looksOf(who).spr, race, wep || usual(cls), P, { flip, mode, sex }));
}
