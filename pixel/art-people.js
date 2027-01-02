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
  // Two outfits for each pair, which no single class and no other pair wears: see figures-pairs.js. `was` is who somebody from a game older than the choice was, who keeps it.
  'fighter+mage': [
    { spr: 'spellsword', pal: { ...HAIR.black, b: '5a58c0', B: '2e2c70' }, name: 'High collar' },
    { spr: 'warmage', pal: { ...SKIN.tan, ...HAIR.black, i: '4a5478', I: '262c48', r: 'd8a038', R: '8c5c1c' }, name: 'Golden turban' },
    { spr: 'spellsword', pal: { ...SKIN.brown, ...HAIR.white, b: 'a03444', B: '581828', r: '5c6078', R: '363a50' }, name: 'Crimson coat' },
    { spr: 'warmage', pal: { ...SKIN.dark, ...HAIR.grey, i: '3f8a98', I: '1e4c5c', r: 'f0ece4', R: 'a8a0a8' }, name: 'White turban' },
  ],
  'fighter+thief': [
    { spr: 'brigand', pal: { ...HAIR.brown }, name: 'Eye patch' },
    { spr: 'cutthroat', pal: { ...SKIN.tan, ...HAIR.black, i: '8a3038', I: '4c1822' }, name: 'Half cloak' },
    {
      spr: 'brigand',
      was: 'f',
      pal: { ...SKIN.brown, ...HAIR.red, r: '4f9a54', R: '2a5a3c', l: '6c6070', L: '40364a' },
      name: 'Green scarf',
    },
    {
      spr: 'cutthroat',
      pal: { ...SKIN.dark, ...HAIR.black, i: 'c89038', I: '785018', l: '5c5060', L: '342c3c' },
      name: 'Yellow half cloak',
    },
  ],
  'fighter+cleric': [
    { spr: 'crusader', was: 'f', pal: { ...HAIR.brown, i: '3a62b0', I: '1e3670' }, name: 'Sun shield' },
    { spr: 'warpriest', pal: { ...HAIR.fair }, name: 'Winged helmet' },
    { spr: 'crusader', was: 'f', pal: { ...SKIN.dark, ...HAIR.white, i: 'b03440', I: '641824' }, name: 'Red sun shield' },
    {
      spr: 'warpriest',
      pal: { ...SKIN.tan, ...HAIR.grey, r: '4a78a8', R: '28486c', m: 'd0b890', n: '9a7c54', M: '584028' },
      name: 'Blue stole',
    },
  ],
  'cleric+mage': [
    { spr: 'oracle', pal: { ...HAIR.white, b: '5a48b0', B: '302468' }, name: 'Sun and stars' },
    { spr: 'theurge', pal: { ...HAIR.grey, i: '8a3a8c', I: '4c1c54' }, name: 'Violet mitre' },
    { spr: 'oracle', pal: { ...SKIN.brown, ...HAIR.black, b: '2f7a8c', B: '18444e' }, name: 'Sea and sun' },
    { spr: 'theurge', pal: { ...SKIN.dark, ...HAIR.white, i: 'b87830', I: '6c4018' }, name: 'Amber mitre' },
  ],
  'cleric+thief': [
    { spr: 'gravewarden', was: 'f', pal: { g: '4c5872', G: '262e42', l: '6a5c58', L: '3c3234' }, name: 'Lantern' },
    { spr: 'almoner', was: 'f', pal: { ...SKIN.pale, ...HAIR.brown, i: '8a7458', I: '524230' }, name: "Pilgrim's hat" },
    { spr: 'gravewarden', was: 'f', pal: { ...SKIN.brown, g: '5c7c50', G: '30482c', l: '5c5060', L: '342c3c' }, name: 'Moss hood' },
    { spr: 'almoner', pal: { ...SKIN.tan, ...HAIR.black, i: '5c6078', I: '343850', l: '4c444c', L: '2c2630' }, name: 'Black hat' },
  ],
  'thief+mage': [
    { spr: 'shade', was: 'f', pal: { i: '4a5cc0', I: '262f70' }, name: 'Long hood' },
    { spr: 'trickster', pal: { ...SKIN.tan, ...HAIR.black, b: '3c8a84', B: '1c4a4c', r: 'd89038', R: '885018' }, name: 'Diamonds' },
    { spr: 'trickster', pal: { ...SKIN.pale, ...HAIR.red, b: '6a4aa8', B: '3a2468', r: 'd05890', R: '802c58' }, name: 'Violet diamonds' },
    {
      spr: 'shade',
      was: 'f',
      pal: { ...SKIN.brown, i: '8c3a5c', I: '4c1c34', v: 'd87020', V: 'ffe090' },
      name: 'Wine-red hood',
    },
  ],
  'ranger+mage': [
    { spr: 'moonbow', pal: { ...HAIR.fair, b: '4a68a8', B: '263a68' }, name: 'New moon' },
    { spr: 'owlcaller', pal: { ...HAIR.brown, g: '5c8a5c', G: '305034' }, name: 'Owl' },
    { spr: 'moonbow', pal: { ...SKIN.brown, ...HAIR.black, b: '6c4c98', B: '3c2860', g: 'b87838', G: '704420' }, name: 'Autumn leaves' },
    { spr: 'owlcaller', pal: { ...SKIN.pale, ...HAIR.white, g: '5c84a0', G: '304a60', l: 'a89888', L: '685848' }, name: 'Snow owl' },
  ],
  'ranger+cleric': [
    { spr: 'stagwarden', pal: { ...HAIR.brown, t: 'd8c8a0', T: '8c7450' }, name: 'Antlers' },
    { spr: 'wolfpriest', pal: { ...HAIR.grey, t: '8a8c9c', T: '484a5c', i: '3f78a8', I: '20466c' }, name: 'Grey wolf' },
    { spr: 'stagwarden', pal: { ...SKIN.tan, ...HAIR.red, g: 'b06838', G: '683818', t: 'd8c8a0', T: '8c7450' }, name: 'Autumn antlers' },
    { spr: 'wolfpriest', pal: { ...SKIN.dark, ...HAIR.black, t: 'a87850', T: '5c3c28', i: 'e8dcc0', I: '98886c' }, name: 'Brown wolf' },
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
  spellsword: 'bB',
  warmage: 'iI',
  brigand: 'rR',
  cutthroat: 'iI',
  crusader: 'iI',
  warpriest: 'rR',
  oracle: 'bB',
  theurge: 'iI',
  gravewarden: 'gG',
  almoner: 'iI',
  shade: 'iI',
  trickster: 'bB',
  moonbow: 'bB',
  owlcaller: 'gG',
  stagwarden: 'gG',
  wolfpriest: 'iI',
};
const looksOf = m => LOOKS[m.cls][(m.look || 0) % LOOKS[m.cls].length];
/** 'f' or 'm'. Somebody from a game that is older than the choice is whatever their picture has always shown: a dwarf had a beard in all of them. */
export const sexOf = m =>
  ['f', 'm'].includes(m.sex) ? m.sex : m.race !== 'dwarf' && (looksOf(m).was === 'f' || WOMEN.includes(looksOf(m).spr)) ? 'f' : 'm';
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
