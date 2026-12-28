// Pictures as text: one letter is one pixel, and PAL says which colour it is.
export const FONT =
  '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141221C 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43 0000000000 0000000000 0000000000 0000000000 0000000000 0000000000 2054547840 7F28444438 3844444428 384444287F 3854545418 00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438 FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C 4428102844 4C9090907C 4464544C44'.split(
    ' ',
  );
export const PAL = {
  s: 'e0ac82',
  S: 'a8704f',
  m: 'd6dce6',
  n: '98a2b4',
  M: '586078',
  w: 'f6f2e6',
  r: 'c83a3a',
  R: '7a1f2c',
  g: '4f9a54',
  G: '2a5a3c',
  b: '5a5ac8',
  B: '34307c',
  y: 'f0c050',
  Y: 'a87428',
  l: '96623a',
  L: '5c3a28',
  o: 'ece2c4',
  O: 'a89a7c',
  e: 'ff5030',
  h: '7a4a2a',
  x: '1a1420',
  c: 'c2ccd8',
  t: 'c4bcb4',
  T: '6c6470',
  f: 'ff8a28',
  F: 'fff0a0',
  u: '9cb07a',
  U: '5c7050',
  k: '3c3448',
  v: 'a060f0',
  V: 'f0d8ff',
  a: '58c8f8',
  p: 'ff7a28',
  q: '8a9a3a',
  Q: 'c8d868',
};
/** More colours, for the enemies of the Ossuary and the Foundry. */
export const PAL_FOES = {
  j: 'c4ecf4',
  J: '5f97b4', // ice and drowned skin
  K: '5a474c',
  E: 'a8321c', // cooling slag, and the glow under it
  C: 'f0d898', // tallow
  A: '56307e', // the abbot's vestments
  H: 'cc8a44',
  Z: '7e4c28', // the bronze that the bellfounder wears
};
export const FLAME = [
  '....y....',
  '...yy....',
  '...yYy...',
  '..yYYy.y.',
  '.yYwYYyy.',
  '.yYwwYYy.',
  'yYYwwwYy.',
  'yYwwwwYYy',
  '.yYwwwYy.',
  '..yYYYy..',
];
export const FIRE = { y: 'f0641e', Y: 'ffa62e', w: 'ffe98a' };
/** Colour and size of everything that flies, except arrows. */
export const SHOT = {
  fireball: ['#ffa62e', 5],
  ember: ['#ff8a28', 3],
  missile: ['#8fb4ff', 2],
  web: ['#dfe4ee', 4],
  grease: ['#8a9a3a', 4],
  stone: ['#a8a0a0', 3],
  dust: ['#c8b8ff', 3],
  frost: ['#a8e0ff', 4],
  spark: ['#8adcff', 2],
  dazzle: ['#ff9ae0', 4],
  orb: ['#c890ff', 5],
  acid: ['#98dc3c', 4],
  charm: ['#ff80b8', 4],
  command: ['#ffe07a', 3],
  slow: ['#b888ff', 5],
  hold: ['#ffdc78', 4],
  spirit: ['#b4d8ff', 5],
  chain: ['#b4bcc8', 3],
};
