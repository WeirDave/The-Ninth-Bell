// The people of the party and for hire, built from parts (see model.js), so that every look goes with every people and every weapon.
// Everybody faces a little to the right. The weapon is in the hand on the right, and what the other hand holds belongs to the look, unless a find is there.
// What the finds look like on somebody is in worn.js.
import { Model, ramp } from './model.js';
import { hold, secondKnife, DANGLES } from './arms.js';
import {
  amulet,
  armour,
  cape,
  cloaked,
  gauntlet,
  gleam,
  glovesOf,
  headwear,
  ironFist,
  legwear,
  locks,
  mantle,
  offhand,
  reach,
  rings,
  roomFor,
  shoulders,
  sleeves,
} from './worn.js';
import { PAIR_BODY } from './figures-pairs.js';

const { round } = Math,
  MID = 40,
  GROUND = 82;
/** Legs, body and breadth of each people. */
const BUILD = {
  human: { leg: 16, body: 13, w: 1 },
  halfelf: { leg: 17, body: 13, w: 0.97 },
  elf: { leg: 19, body: 13, w: 0.93 },
  dwarf: { leg: 10, body: 13, w: 1.2 },
  gnome: { leg: 8, body: 11, w: 0.94 },
  halfling: { leg: 8, body: 10, w: 0.9 },
};
/** Where everything of somebody is. `x` turns a distance from the middle into a place. With `fem` it is a woman, who is a little narrower and has a waist. */
export function stance(race = 'human', o = {}) {
  const B = { ...BUILD[race], ...o };
  if (B.fem) B.w *= 0.94;
  const hip = GROUND - B.leg,
    sh = hip - B.body,
    x = d => MID + d * B.w;
  return { ...B, x, hip, sh, head: sh - 9, foot: GROUND, hand: [MID + 11 * B.w + 5, sh + 9.4], off: [MID - 12 * B.w, sh + 12] };
}
export const colours = P => ({
  steel: ramp(P.m, P.M, P.n),
  gold: ramp(P.y, P.Y),
  red: ramp(P.r, P.R),
  green: ramp(P.g, P.G),
  blue: ramp(P.b, P.B),
  second: ramp(P.i, P.I),
  white: ramp(P.w, P.t),
  habit: ramp(P.w, P.T, P.t),
  skin: ramp(P.s, P.S),
  hair: ramp(P.d, P.D),
  beard: ramp(P.t, P.T),
  leather: ramp(P.l, P.L),
  dark: ramp(P.k, '1c1826'),
  glow: ramp(P.V, P.v),
  lock: P.lock && '#' + P.lock,
});

// ---------- the pieces that bodies are made of
/** Legs in armour, or in cloth and boots. */
export function legs(f, A, C, { plate = false, cloth = C.dark, boot = C.leather, bare = false } = {}) {
  const { x, hip, foot, leg } = A,
    knee = foot - leg * 0.5;
  const T = plate ? C.steel : cloth,
    B = bare ? C.skin : plate ? C.steel : boot;
  for (const [a, k, b] of [
    [4.4, 5.6, -0.16],
    [-4.4, -4.9, 0],
  ]) {
    f.cap(x(a), hip, x(k), knee, 3.5, 2.9, T, { b: b - 0.06 });
    f.cap(x(k), knee, x(k) + 0.3, foot - 4, 2.8, 2.4, B, { b });
    if (plate) f.ell(x(k) + 0.3, knee, 3, 2.5, C.steel, { b: b + 0.12 });
    else if (!bare && leg > 9)
      f.poly(
        [
          [x(k) - 3.4, knee],
          [x(k) + 3.4, knee],
          [x(k) + 3.2, knee + 2.6],
          [x(k) - 3.2, knee + 2.6],
        ],
        boot,
        { round: 0.7, b: b + 0.1 },
      );
    f.ell(x(k) + 1.9, foot - 1.4, bare ? 4.8 : 4.5, bare ? 2.4 : 2.9, B, { b, clip: (X, Y) => Y < foot });
    if (bare) f.box(x(k) + 1, foot - 4, 3, 1, C.hair[2]);
  }
}
/** An arm from the shoulder to where the hand is. */
export function arm(f, A, side, to, R, { cuff = null, hand = null, b = 0, r = 2.8 } = {}) {
  const s = [A.x(side * 8.6), A.sh + 2.6],
    e = side < 0 ? [Math.min(s[0] - 1.4, to[0] - 0.5), (s[1] + to[1]) / 2 + 1.6] : [(s[0] + to[0]) / 2 + 0.8, Math.max(s[1], to[1]) + 0.2];
  f.cap(...s, ...e, r + 0.3, r, R, { b });
  f.cap(...e, ...to, r, r - 0.5, cuff || R, { b });
  if (hand) f.ell(...to, 2.5, 2.4, hand, { b });
}
/** The fist round what is held, painted over the grip. */
export function fist(f, [x, y], R) {
  f.ell(x - 0.3, y, 2.9, 2.6, R, { b: 0.06 });
  f.dots(x - 2, y - 1, ['.d.d', '.d.d'], { d: R[1] });
}
/** A robe from the belt to the ground. */
export function gown(f, A, R, { wide = 13, hem = null, folds = 2.1, trim = null } = {}) {
  const { x, hip, foot } = A,
    t = hip - 4;
  f.poly(
    [
      [x(-7), t],
      [x(7), t],
      [x(wide * 0.86), foot - 5],
      [x(wide), foot - 1],
      [x(-wide), foot - 1],
      [x(-wide * 0.86), foot - 5],
    ],
    R,
    { folds, tilt: 0.12, b: -0.02 },
  );
  if (trim)
    f.poly(
      [
        [x(-2.4), t],
        [x(3), t],
        [x(3.8), foot - 1],
        [x(-2.6), foot - 1],
      ],
      trim,
      { round: 0.5 },
    );
  if (hem)
    f.poly(
      [
        [x(-wide) + 0.3, foot - 4],
        [x(wide) - 0.3, foot - 4],
        [x(wide), foot - 0.6],
        [x(-wide), foot - 0.6],
      ],
      hem,
      { round: 0.8 },
    );
}
export function trunk(f, A, R, { wide = 8.4, folds = 0, b = 0 } = {}) {
  const { x, sh, hip } = A,
    waist = wide - (A.fem ? 2.6 : 1.4);
  f.poly(
    [
      [x(-wide + 1.4), sh - 1],
      [x(wide - 1.4), sh - 1],
      [x(wide), sh + 3],
      [x(waist), hip],
      [x(-waist), hip],
      [x(-wide), sh + 3],
    ],
    R,
    { round: 0.8, folds, tilt: -0.06, b },
  );
}
export function belt(f, A, R, G, w = A.fem ? 6.8 : 7.6) {
  const { x, hip } = A;
  f.poly(
    [
      [x(-w), hip - 4.4],
      [x(w), hip - 4.4],
      [x(w), hip - 1.4],
      [x(-w), hip - 1.4],
    ],
    R,
  );
  f.dots(x(1) - 2, hip - 5, ['hhhhg', 'hkkkg', 'hkkkg', 'ggggd'], { h: G[5], g: G[4], k: G[0], d: G[2] });
}
export function skirt(f, A, R, { wide = 9.6, long = 7, folds = 2, b = 0, rag = 0 } = {}) {
  const { x, hip } = A,
    y = hip - 2;
  long *= A.tuck || 1;
  rag *= A.tuck || 1;
  const P = [
    [x(A.fem ? -6.4 : -7.2), y],
    [x(A.fem ? 6.4 : 7.2), y],
    [x(wide), y + long],
  ];
  if (rag) for (let i = 1; i < 6; i++) P.push([x(wide - (i * wide) / 3), y + long + (i % 2 ? rag : -rag * 0.4)]);
  P.push([x(-wide), y + long]);
  f.poly(P, R, { folds, tilt: 0.08, b });
}
export function cloak(f, A, R, { wide = 12, end = 5, b = -0.28, rag = 0 } = {}) {
  const { x, sh, foot } = A,
    y = foot - end,
    P = [
      [x(-9), sh - 1],
      [x(9), sh - 1],
      [x(wide - 1), sh + 14],
      [x(wide), y],
    ];
  for (let i = 1; i < 6; i++) P.push([x(wide - (i * wide) / 3), y + (i % 2 ? 1.6 + rag : -0.6)]);
  P.push([x(-wide), y], [x(-wide + 1), sh + 14]);
  f.poly(P, R, { folds: 2.4, b });
}
export function pauldron(f, A, side, R, b = 0) {
  const x = A.x(side * 9.2),
    y = A.sh;
  f.ell(x, y + 4, 4.2, 3.2, R, { b: b - 0.2 });
  f.ell(x, y + 0.8, 5, 4.1, R, { b });
}
export function collar(f, A, R, w = 8, h = 5, o = {}) {
  const { x, sh } = A;
  f.poly(
    [
      [x(-w), sh - 2.4],
      [x(w), sh - 2.4],
      [x(w + 0.8), sh + h - 3],
      [x(1), sh + h + 1],
      [x(-w - 0.8), sh + h - 3],
    ],
    R,
    { round: 0.85, tilt: -0.1, ...o },
  );
}

// ---------- heads. The middle of a head is at (x, y).
const EYE = '#241a2c';
/** The colours of somebody who has been dead for a long time: everything has faded, and the skin is the colour of bone. */
const rotten = P => {
  const fade = (c, to, k) =>
    [0, 2, 4]
      .map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + parseInt(to.slice(i, i + 2), 16) * k))
      .map(n => n.toString(16).padStart(2, '0'))
      .join('');
  const Q = Object.fromEntries(Object.entries(P).map(([k, c]) => [k, /^[0-9a-f]{6}$/i.test(c) ? fade(c, '46544c', 0.6) : c]));
  return { ...Q, s: 'c8cca4', S: '6c7452', V: '9affc0', v: '2c7a58' };
};
/** A face with nothing left in it but light: holes for the eyes, no nose, and teeth. */
const deadFace = (f, x, y, S) =>
  f.dots(
    x - 5,
    y - 3,
    ['.kkk...kkk.', 'kkkkk.kkkkk', 'kkgkk.kkgkk', 'kkkkk.kkkkk', '.kkk.k.kkk.', '.....k.....', 'c.........c', '.kbkbkbkbk.', '.kkkkkkkkk.'],
    {
      k: '#16141a',
      g: '#9affc0',
      b: S[5],
      c: S[1],
    },
  );
/** The features of a woman: thin brows, lashes, and a small red mouth. */
function womanly(f, x, y, { b, w, i, S, h }, mouth) {
  f.dots(x - 4, y - 4, ['..bb...bb..', '.b..b.b..b.', 'kkkk..kkkk.', '.wi..h.wi..', '.wi..h.wi..', '.....hS....'], {
    b,
    w,
    i,
    S,
    h,
    k: EYE,
  });
  if (mouth) f.dots(x - 4, y + 3, ['...rrrr....', '....LL.....'], { r: '#a83244', L: '#d8707a' });
}
/** The face itself, with eyes that look to the right. `frown` lowers the brows, `old` puts lines in it, and `fem` makes it the face of a woman. */
export function face(
  f,
  x,
  y,
  C,
  { brow = null, iris = EYE, white = '#f6f0e4', old = 0, mouth = true, wide = 6.6, frown = 0, ear = 0, fem = false } = {},
) {
  const S = C.skin,
    b = (brow || C.hair)[1];
  f.poly(
    [
      [x - wide + 0.6, y - 6],
      [x + wide, y - 6],
      [x + wide + 0.4, y + 1],
      [x + wide - (fem ? 2.6 : 1.6), y + 5.4],
      [x + (fem ? 2 : 2.6), y + 7.4],
      [x - (fem ? 0.6 : 1.4), y + 7.2],
      [x - wide + (fem ? 1.6 : 1), y + 3.6],
    ],
    S,
    { round: 0.5, b: 0.14 },
  );
  if (C.dead) deadFace(f, x, y, S);
  if (C.dead) return ear ? ears(f, x, y, C, ear) : undefined;
  if (fem) return womanly(f, x, y, { b, w: white, i: iris, S: S[2], h: S[5] }, mouth);
  f.dots(
    x - 4,
    y - 3,
    frown
      ? ['bb.......bb', '.bbbb.bbbb.', '.wi.S.Swi.S', '.wi..h.wi.S', '.S...hS.S.S', '.....hS...S']
      : ['...........', '.bbbb.bbbb.', '.wi.S.Swi.S', '.wi..h.wi.S', '.S...hS.S.S', '.....hS...S'],
    { b, w: white, i: iris, S: S[2], h: S[5] },
  );
  f.dots(x - 4, y + 3, mouth ? ['....S.....S', '..mmmm...S.', '...SS...S..'] : ['..........S', '.........S.'], { S: S[2], m: S[1] });
  if (old) f.dots(x - 4, y - 5, ['..SSSSSS...', 's.........s'], { S: S[2], s: S[2] });
  if (old) f.dots(x - 4, y, ['S.....S...S'], { S: S[2] });
  if (ear) {
    ears(f, x, y, C, ear);
  }
}
/** Long ears for elves and shorter ones for half-elves, over whatever is on the head. */
export function ears(f, x, y, C, n) {
  const L = n === 2 ? 7 : 4;
  f.poly(
    [
      [x - 5.5, y - 1.6],
      [x - 6.4 - L, y - 3.4 - n * 1.6],
      [x - 5.6, y + 2.6],
    ],
    C.skin,
    { round: 0.5, b: 0.1 },
  );
  f.dots(x - 8, y - 2, ['.S', 'S.'], { S: C.skin[2] });
  f.poly(
    [
      [x + 6, y - 1.6],
      [x + 5.6 + L * 0.8, y - 3 - n * 1.4],
      [x + 6, y + 2],
    ],
    C.skin,
    { round: 0.5, b: -0.2 },
  );
}
export function beard(f, x, y, R, { long = 8, wide = 6 } = {}) {
  f.poly(
    [
      [x - wide, y + 1],
      [x - 2.4, y + 3.4],
      [x + 3.6, y + 3.4],
      [x + wide + 0.6, y + 0.6],
      [x + wide, y + 5],
      [x + 3.4, y + 4 + long * 0.8],
      [x + 0.8, y + 4 + long],
      [x - 2.6, y + 4 + long * 0.7],
      [x - wide + 0.4, y + 5.6],
    ],
    R,
    { folds: 1.6, b: 0.1 },
  );
  f.dots(x - 3, y + 2, ['.lll.lll.', 'll.....ll', '...mmm...'], { l: R[4], m: '#5c2430' });
}
/** A short beard on the chin, and a moustache. */
function goatee(f, x, y, R) {
  f.poly(
    [
      [x - 2, y + 5.4],
      [x + 4.4, y + 5.4],
      [x + 3, y + 9.4],
      [x + 0.8, y + 11],
      [x - 1, y + 9],
    ],
    R,
    { folds: 1 },
  );
  f.dots(x - 3, y + 2, ['.hhhhhhh.', 'hh.....hh'], { h: R[2] });
}
export function hairBack(f, x, y, R, { long = 0, big = 1 } = {}) {
  if (long)
    f.poly(
      [
        [x - 8.4 * big, y - 3],
        [x + 6.6, y - 3],
        [x + 6.6, y + long * 0.7],
        [x + 2, y + long],
        [x - 5, y + long + 1.6],
        [x - 9.6 * big, y + long - 1],
      ],
      R,
      { folds: 1.8, b: -0.14 },
    );
}
/** Hair in front of both shoulders, as far down as `long`. */
export function tresses(f, x, y, R, long = 16) {
  for (const [d, k] of [
    [-1, 1],
    [1, 0.86],
  ])
    f.poly(
      [
        [x + d * 9, y - 2],
        [x + d * 5.8, y - 2],
        [x + d * 5.6, y + long * 0.45 * k],
        [x + d * 4.6, y + long * 0.8 * k],
        [x + d * 7, y + long * k],
        [x + d * 10.4, y + long * 0.72 * k],
      ],
      R,
      { folds: 1 },
    );
}
/** A plait from one place to another, with a tie at the end. */
export function plait(f, x, y, X, Y, R, tie, r = 2.5) {
  const n = Math.max(3, round(Math.hypot(X - x, Y - y) / 3));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    f.ell(x + (X - x) * t + (i % 2 ? 0.5 : -0.5), y + (Y - y) * t, r - t * 0.6, 2.3, R, { b: i % 2 ? 0.1 : -0.06 });
  }
  f.ell(X, Y + 3.4, 1.3, 2.2, R);
  f.box(X - 2, Y + 1, 4, 1, tie[5]);
  f.box(X - 2, Y + 2, 4, 1, tie[3]);
}
export function hairTop(f, x, y, R, { parting = 0, tuft = 0, up = 0 } = {}) {
  f.ell(x - 0.6, y - 2.4 - up, 8.4, 7.6 + up, R, {
    clip: (X, Y) => Y < y - 3.4 + (X < x - 4.6 ? 6 : 0) + (X > x + 6 ? 2 : 0) + (((X * 1.3) | 0) % 3 === 0 ? 1.2 : 0),
  });
  f.dots(x - 5, y - 8 - up, ['...h..hh..', '..h..h....', '.h..h.....'], { h: R[5] });
  if (parting) f.dots(x + 1, y - 9, ['d', 'd', 'd'], { d: R[1] });
  if (tuft) f.ell(x - 1, y - 11 - up, tuft, tuft * 0.9, R);
}
export function helm(f, x, y, C, { crest = null, band = true, fem = false } = {}) {
  f.ell(x - 0.3, y - 1.4, 8.7, 9.4, C.steel, { clip: (X, Y) => Y < y - 2 || X < x - 4.4 || (X > x + 5.6 && Y > y) || (!fem && Y > y + 6) });
  // The chin of a woman is free, because mail below her mouth looks like a beard.
  if (!fem)
    f.dots(x - 5, y + 2, ['mm........mm', 'mmS......Smm', 'MmmS....Smm.', '.Mmm....mm..'], { m: C.steel[4], M: C.steel[2], S: C.skin[2] });
  if (band) {
    f.poly(
      [
        [x - 9, y - 5.6],
        [x + 8.8, y - 5.6],
        [x + 9, y - 2.4],
        [x - 9.2, y - 2.4],
      ],
      C.gold,
    );
    f.dots(x + 1, y - 5, ['rR', 'RR'], { r: C.red[5], R: C.red[3] });
    f.poly(
      [
        [x - 0.8, y - 11],
        [x + 1.6, y - 11],
        [x + 2.4, y - 5.6],
        [x + 0.2, y - 5.6],
      ],
      C.gold,
      { round: 0.5, line: false },
    );
  }
  if (crest) {
    f.cap(x - 2, y - 10, x - 9, y - 13.4, 2.4, 3.6, crest, { b: 0.05 });
    f.cap(x - 9, y - 13, x - 14, y - 6, 3.7, 3.2, crest);
    f.cap(x - 14, y - 6, x - 15, y + 3, 3, 1, crest, { b: -0.1 });
    f.dots(x - 14, y - 13, ['....h.h.', '..h..h..', '.h.h....', 'h..h....'], { h: crest[5] });
  }
}
export function hood(f, x, y, R, { deep = 0, tip = 0 } = {}) {
  f.poly(
    [
      [x - 9, y + 9],
      [x - 9.6, y - 3],
      [x - 6, y - 10 - tip],
      [x, y - 11],
      [x + 6.4, y - 8.6],
      [x + 8.8, y - 1],
      [x + 8.4, y + 9],
    ],
    R,
    { round: 0.9, folds: 0 },
  );
  f.part(
    x - 7,
    y - 7,
    x + 8,
    y + 9,
    (X, Y) => {
      const u = (X - x - 0.8) / 6.8,
        v = (Y - y - 0.6) / 7.4;
      return u * u + v * v < 1 ? [0.4, 0.5, 0.1] : null;
    },
    R,
    { b: -0.4 - deep },
  );
}
export function brim(f, x, y, R, { wide = 13, up = 0 } = {}) {
  f.ell(x, y, wide, 2.7, R, { b: up });
}

// ---------- shields and what else the other hand holds
function roundShield(f, x, y, C, R) {
  f.ell(x, y, 9, 10.2, C.steel, { b: 0.1 });
  f.ell(x, y, 7.2, 8.4, R, { b: 0.1 });
  f.dots(x - 1, y - 7, Array(14).fill('wws'), { w: C.white[4], s: C.white[2] });
  f.dots(x - 6, y - 1, ['w'.repeat(12), 'w'.repeat(12), 's'.repeat(12)], { w: C.white[4], s: C.white[2] });
  f.ell(x + 0.3, y, 2.9, 2.9, C.gold);
}
function tallShield(f, x, y, C, R) {
  const P = k => [
    [x - 8 + k, y - 11 + k],
    [x + 8 - k, y - 11 + k],
    [x + 8 - k, y + 2],
    [x + 5.4 - k * 0.7, y + 8 - k * 0.4],
    [x, y + 13 - k * 1.4],
    [x - 5.4 + k * 0.7, y + 8 - k * 0.4],
    [x - 8 + k, y + 2],
  ];
  f.poly(P(0), C.gold, { round: 0.7 });
  f.poly(P(1.6), C.white, { round: 0.75 });
  f.dots(x - 2, y - 9, Array(19).fill('RrrR'), { r: R[4], R: R[3] });
  f.dots(x - 6, y - 4, ['r'.repeat(12), 'r'.repeat(12), 'R'.repeat(12)], { r: R[4], R: R[3] });
}

// ---------- the thirteen ways to be dressed with one class, by the names that the looks use. Those for two are in figures-pairs.js
export const plate = (f, A, C, T = null) => {
  const { x, sh, hip } = A;
  f.poly(
    [
      [x(-8), hip - 3],
      [x(8), hip - 3],
      [x(10.4), hip + 4.4],
      [x(-10.4), hip + 4.4],
    ],
    C.steel,
    { tilt: 0.1 },
  );
  f.box(x(-9), hip + 1, round(18 * A.w), 1, C.steel[1]);
  f.ell(x(0), sh + 6, 8.7 * A.w, 8.4, C.steel, { clip: (X, Y) => Y < hip });
  f.box(x(1), sh + 2, 1, 7, C.steel[5]);
  f.box(x(1) + 1, sh + 2, 1, 8, C.steel[2]);
  void T;
};
const tabard = (f, A, R, G) => {
  const { x, hip } = A;
  f.poly(
    [
      [x(-3.4), hip - 3],
      [x(4.4), hip - 3],
      [x(5), hip + 7],
      [x(0.8), hip + 9],
      [x(-3.6), hip + 7],
    ],
    R,
    { round: 0.5 },
  );
  f.dots(x(1) - 1, hip + 1, ['.g.', 'ggg', '.g.', '.g.'], { g: G[4] });
};
const near = A => [A.off[0] + 1, A.off[1]];

const BODY = {
  ...PAIR_BODY,
  brannoc: {
    back(f, A, C) {
      cloak(f, A, C.red);
    },
    legs: (f, A, C, o) => legs(f, A, C, { plate: true, ...o }),
    sleeve: 'steel',
    glove: 'steel',
    body(f, A, C) {
      plate(f, A, C);
      tabard(f, A, C.red, C.gold);
      belt(f, A, C.leather, C.gold);
      collar(f, A, C.gold, 6.4, 4.4);
      pauldron(f, A, 1, C.steel, -0.1);
      pauldron(f, A, -1, C.steel, 0.06);
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, o);
      if (!o.bare) helm(f, x, y, C, { crest: C.red, fem: o.fem });
    },
    front(f, A, C) {
      roundShield(f, A.x(-12.6), A.sh + 13, C, C.red);
    },
  },
  axe: {
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.red, ...o }),
    sleeve: 'beard',
    cuff: 'leather',
    glove: 'skin',
    body(f, A, C) {
      trunk(f, A, C.steel, { wide: 9 });
      skirt(f, A, C.steel, { folds: 3.2, long: 6 });
      const { x, sh, hip } = A;
      f.poly(
        [
          [x(-4.6), sh - 1],
          [x(5), sh - 1],
          [x(5), hip + 7],
          [x(0.6), hip + 9],
          [x(-4.6), hip + 7],
        ],
        C.red,
        { round: 0.6 },
      );
      f.box(x(0.4) - 1, sh + 2, 3, hip - sh + 5, C.white[4]);
      f.box(x(0.4) + 1, sh + 2, 1, hip - sh + 5, C.white[2]);
      belt(f, A, C.leather, C.gold);
      pauldron(f, A, 1, C.steel, -0.1);
      pauldron(f, A, -1, C.steel);
    },
    hairBack(f, x, y, C, fem) {
      hairBack(f, x, y, C.hair, { long: fem ? 15 : 7 });
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, o);
      if (!o.beard && !o.fem) beard(f, x, y, C.hair, { long: 4 });
      if (!o.bare) hairTop(f, x, y, C.hair);
    },
  },
  vigil: {
    back(f, A, C) {
      cloak(f, A, C.second, { wide: 14, end: 1, b: -0.12 });
    },
    legs: (f, A, C, o) => legs(f, A, C, { plate: true, ...o }),
    sleeve: 'steel',
    glove: 'steel',
    body(f, A, C) {
      plate(f, A, C);
      const { x, sh, hip } = A;
      f.poly(
        [
          [x(-5), sh + 1],
          [x(5.6), sh + 1],
          [x(5), hip + 6],
          [x(0.6), hip + 8],
          [x(-4.6), hip + 6],
        ],
        C.white,
        { round: 0.7 },
      );
      f.box(x(0.4) - 1, sh + 3, 3, 12, C.gold[4]);
      f.box(x(0.4) + 2, sh + 3, 1, 12, C.gold[2]);
      f.box(x(0.4) - 4, sh + 6, 9, 3, C.gold[4]);
      belt(f, A, C.leather, C.gold);
      f.poly(
        [
          [x(-9), sh - 2],
          [x(-5), sh - 2],
          [x(-7), hip + 8],
          [x(-13), hip + 9],
          [x(-12), sh + 8],
        ],
        C.second,
        { folds: 1.3 },
      );
      pauldron(f, A, 1, C.steel, -0.1);
      f.ell(x(-7.6), sh, 1.9, 1.9, C.gold);
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, o);
      if (!o.bare) helm(f, x, y, C, { crest: C.second, fem: o.fem });
    },
  },
  shield: {
    back(f, A, C) {
      cloak(f, A, C.second);
    },
    legs: (f, A, C, o) => legs(f, A, C, { plate: true, ...o }),
    sleeve: 'steel',
    glove: 'steel',
    body(f, A, C) {
      plate(f, A, C);
      skirt(f, A, C.second, { long: 8 });
      belt(f, A, C.leather, C.gold);
      collar(f, A, C.gold, 6.4, 4);
      pauldron(f, A, 1, C.steel, -0.1);
      pauldron(f, A, -1, C.steel);
    },
    hairBack(f, x, y, C, fem) {
      hairBack(f, x, y, C.hair, { long: fem ? 15 : 5 });
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, o);
      if (!o.bare) {
        hairTop(f, x, y, C.hair, { parting: 1 });
        if (!o.fem) return;
        f.poly(
          [
            [x - 8.4, y - 5],
            [x - 5, y - 5],
            [x - 5.4, y + 9],
            [x - 9.4, y + 10],
          ],
          C.hair,
          { folds: 1 },
        );
      }
    },
    front(f, A, C) {
      tallShield(f, A.x(-11.6), A.sh + 13, C, C.second);
    },
  },
  longbow: {
    back(f, A, C) {
      cloak(f, A, C.green, { b: -0.14 });
      quiver(f, A, C);
    },
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.beard, ...o }),
    sleeve: 'green',
    cuff: 'leather',
    glove: 'skin',
    body(f, A, C) {
      trunk(f, A, C.green);
      skirt(f, A, C.green, { long: 8 });
      strap(f, A, C);
      belt(f, A, C.leather, C.gold);
      collar(f, A, C.green, 9.6, 6, { folds: 1.4, b: 0.08 });
      f.ell(A.x(1), A.sh + 2, 1.8, 1.8, C.gold);
    },
    hairBack(f, x, y, C, fem) {
      hairBack(f, x, y, C.hair, { long: fem ? 12 : 6 });
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, o);
      if (o.bare) return;
      f.ell(x - 0.4, y - 6, 8, 6, C.green, { clip: (X, Y) => Y < y - 4 });
      f.poly(
        [
          [x - 12, y - 6],
          [x - 4, y - 7],
          [x + 12.6, y - 4.6],
          [x + 9, y - 2.6],
          [x - 8, y - 3.4],
        ],
        C.green,
        { round: 0.6, b: 0.12 },
      );
      f.box(x - 7, y - 7, 14, 1, C.leather[2]);
      f.cap(x + 3, y - 8, x + 8, y - 16, 1.7, 0.8, C.red);
      f.cap(x + 3.6, y - 8, x + 6.5, y - 14, 0.5, 0.5, C.white, { line: false });
    },
  },
  blades: {
    back(f, A, C) {
      quiver(f, A, C);
    },
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.green, ...o }),
    sleeve: 'skin',
    cuff: 'leather',
    glove: 'skin',
    body(f, A, C) {
      trunk(f, A, C.leather);
      skirt(f, A, C.green, { long: 9, rag: 1.6 });
      strap(f, A, C);
      belt(f, A, C.leather, C.gold);
      const { x, sh } = A;
      for (const [a, b, r, s] of [
        [8.6, 1.4, 5, -0.1],
        [-8.8, 1.4, 5.2, 0.06],
        [-4, 0, 4.4, 0.06],
        [4.4, 0, 4.4, 0],
        [0, 0.8, 4, 0.04],
      ])
        f.ell(x(a), sh + b, r, 3.8, C.beard, { b: s, line: Math.abs(a) > 8 });
      for (let i = -11; i < 12; i += 3) f.box(x(i), sh + 3 + (i & 1), 1, 2, C.beard[i % 2 ? 1 : 5]);
    },
    hairBack(f, x, y, C, fem) {
      hairBack(f, x, y, C.hair, { long: fem ? 5 : 10 });
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, o);
      if (o.bare) return;
      hairTop(f, x, y, C.hair);
      f.poly(
        [
          [x - 8.6, y - 6],
          [x + 8, y - 6],
          [x + 8, y - 3.4],
          [x - 8.8, y - 3.4],
        ],
        C.green,
        { b: 0.1 },
      );
      f.poly(
        [
          [x - 8, y - 5],
          [x - 14, y - 2],
          [x - 12, y + 2],
          [x - 8, y - 2],
        ],
        C.green,
        { round: 0.6 },
      );
    },
  },
  isaude: {
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.habit, ...o }),
    sleeve: 'habit',
    cuff: 'steel',
    mail: 1,
    glove: 'skin',
    body(f, A, C) {
      gown(f, A, C.habit, { hem: C.gold });
      trunk(f, A, C.habit, { folds: 1.2 });
      cross(f, A, C.gold);
      const { x, hip } = A;
      f.poly(
        [
          [x(-7.6), hip - 4],
          [x(7.6), hip - 4],
          [x(7.6), hip - 1.6],
          [x(-7.6), hip - 1.6],
        ],
        C.gold,
      );
      f.cap(x(3), hip - 2, x(4), hip + 8, 1.2, 1, C.gold);
    },
    // The monk has his cowl down, and the crown of his head is shaved.
    monk(f, x, y, C, o) {
      face(f, x, y, C, o);
      if (o.bare) return;
      f.ell(x - 0.5, y - 2.6, 8.2, 6.6, C.hair, { b: -0.12, clip: (X, Y) => Y < y - 3 + (X < x - 4.6 ? 6 : 0) + (X > x + 6 ? 3 : 0) });
      f.ell(x - 0.3, y - 7.2, 6.2, 3.3, C.skin, { b: 0.34, line: false });
    },
    head(f, x, y, C, o) {
      if (!o.fem) return this.monk(f, x, y, C, o);
      if (!o.bare)
        f.poly(
          [
            [x - 9, y - 4],
            [x - 5, y - 10],
            [x + 1, y - 11.4],
            [x + 6.6, y - 9],
            [x + 8.8, y - 3],
            [x + 8.6, y + 9],
            [x + 10, y + 14],
            [x - 11, y + 15],
            [x - 9.6, y + 6],
          ],
          C.habit,
          { folds: 1.3, b: 0.06 },
        );
      face(f, x, y + 0.4, C, { ...o, wide: 5.6, brow: C.leather });
      if (!o.bare)
        f.poly(
          [
            [x - 6.4, y - 7.4],
            [x + 6.8, y - 7.4],
            [x + 6.8, y - 4],
            [x - 6.4, y - 4],
          ],
          C.white,
          { round: 0.7, b: 0.1 },
        );
    },
  },
  sunstaff: {
    hairBack(f, x, y, C, fem) {
      if (fem) hairBack(f, x, y, C.hair, { long: 5 });
    },
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.red, ...o }),
    sleeve: 'red',
    cuff: 'steel',
    mail: 1,
    glove: 'skin',
    body(f, A, C) {
      gown(f, A, C.red, { hem: C.gold, trim: C.white });
      trunk(f, A, C.red);
      const { x, sh, hip } = A;
      f.poly(
        [
          [x(-2.4), sh],
          [x(3), sh],
          [x(3), hip],
          [x(-2.4), hip],
        ],
        C.white,
        { round: 0.5 },
      );
      collar(f, A, C.gold, 8.6, 5);
      cross(f, A, C.gold, 5);
      belt(f, A, C.gold, C.gold);
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, { ...o, old: 1 });
      if (o.fem) {
        if (o.bare) return;
        f.ell(x - 5, y - 9.4, 4.6, 4.2, C.hair, { b: 0.06 });
        hairTop(f, x, y, C.hair, { parting: 1 });
        f.cap(x - 8, y - 7.4, x - 2, y - 11.6, 0.9, 0.9, C.gold, { line: false });
        return;
      }
      if (!o.bare)
        f.poly(
          [
            [x - 8, y - 2.4],
            [x - 5.6, y - 4],
            [x - 5, y + 3],
            [x - 8, y + 5],
          ],
          C.hair,
          { round: 0.6 },
        );
      if (!o.bare) f.ell(x, y - 4.6, 7.2, 5.4, C.skin, { b: 0.1, line: false, clip: (X, Y) => Y < y - 4 });
      if (!o.beard) beard(f, x, y, C.hair, { long: 9 });
    },
  },
  corvin: {
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.blue, ...o }),
    sleeve: 'blue',
    glove: 'skin',
    fire: 1,
    body(f, A, C) {
      gown(f, A, C.blue, { hem: C.gold });
      trunk(f, A, C.blue, { folds: 1.2 });
      belt(f, A, C.gold, C.gold);
      stars(f, A, C.gold);
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, { ...o, old: 1, brow: C.beard });
      if (!o.fem) beard(f, x, y, o.beard || C.beard, { long: 11, wide: 6.4 });
      if (o.covered) return;
      const R = C.blue;
      f.poly(
        [
          [x - 7.6, y - 4],
          [x + 7.6, y - 4],
          [x + 4, y - 13],
          [x - 1.4, y - 20],
          [x - 9, y - 23],
          [x - 5, y - 16],
        ],
        R,
        { round: 0.85 },
      );
      brim(f, x, y - 3.8, R, { wide: 13, up: 0.06 });
      f.poly(
        [
          [x - 7.6, y - 8],
          [x + 6.6, y - 8],
          [x + 7.4, y - 5],
          [x - 8, y - 5],
        ],
        C.gold,
      );
      f.dots(x, y - 14, ['.g.', 'ggg', '.g.'], { g: C.gold[5] });
    },
  },
  orb: {
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.blue, ...o }),
    sleeve: 'blue',
    cuff: 'gold',
    glove: 'skin',
    orb: 1,
    body(f, A, C) {
      gown(f, A, C.blue, { hem: C.gold, trim: C.gold });
      trunk(f, A, C.blue);
      const { x, sh, hip } = A;
      f.poly(
        [
          [x(-2.4), sh],
          [x(3), sh],
          [x(3), hip],
          [x(-2.4), hip],
        ],
        C.gold,
        { round: 0.5 },
      );
      collar(f, A, C.gold, 8.8, 4);
      belt(f, A, C.leather, C.gold);
    },
    hairBack(f, x, y, C, fem) {
      hairBack(f, x, y, C.hair, { long: fem ? 15 : 5 });
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, { ...o, iris: '#5a2a9a' });
      if (!o.beard && !o.fem) goatee(f, x, y, C.hair);
      if (o.bare) return;
      hairTop(f, x, y, C.hair, { parting: 1 });
      f.poly(
        [
          [x - 8.6, y - 5.8],
          [x + 8, y - 5.8],
          [x + 8, y - 4],
          [x - 8.8, y - 4],
        ],
        C.gold,
      );
      f.ell(x + 1.4, y - 5, 1.7, 1.7, C.glow);
    },
  },
  wren: {
    back(f, A, C) {
      cloak(f, A, C.green, { b: -0.16 });
      quiver(f, A, C);
    },
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.beard, ...o }),
    sleeve: 'leather',
    glove: 'skin',
    body(f, A, C) {
      trunk(f, A, C.leather);
      skirt(f, A, C.leather, { long: 6, folds: 3 });
      strap(f, A, C);
      belt(f, A, C.dark, C.gold);
    },
    head(f, x, y, C, o) {
      if (!o.bare) hood(f, x, y, C.green, { tip: 1 });
      face(f, x, y + 0.6, C, { ...o, wide: 5.8 });
      if (!o.bare) {
        f.poly(
          [
            [x - 7, y - 7.6],
            [x + 7.4, y - 7.6],
            [x + 7.6, y - 3.6],
            [x + 1, y - 5],
            [x - 6.6, y - 3],
          ],
          C.green,
          { round: 0.8 },
        );
        f.dots(x - 5, y - 4, ['hhhh....hh'], { h: C.lock || C.leather[2] });
        if (!o.beard && !o.fem) goatee(f, x, y, C.hair);
      }
    },
    over(f, A, C) {
      collar(f, A, C.green, 9.8, 6, { folds: 1.3, b: 0.06 });
      f.ell(A.x(1), A.sh + 3.4, 1.8, 1.8, C.gold);
    },
  },
  knives: {
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.dark, ...o }),
    sleeve: 'white',
    cuff: 'leather',
    glove: 'skin',
    body(f, A, C) {
      trunk(f, A, C.white);
      const { x, sh, hip } = A;
      for (const s of [-1, 1])
        f.poly(
          [
            [x(s * 8), sh - 1],
            [x(s * 3.4), sh - 1],
            [x(s * 2.6), hip],
            [x(s * 7.8), hip],
          ],
          C.leather,
          { round: 0.7 },
        );
      skirt(f, A, C.leather, { long: 6 });
      f.poly(
        [
          [x(-7.8), hip - 5],
          [x(7.8), hip - 5],
          [x(7.8), hip - 1],
          [x(-7.8), hip - 1],
        ],
        C.red,
      );
      f.poly(
        [
          [x(-7), hip - 3],
          [x(-3.6), hip - 3],
          [x(-5), hip + 9],
          [x(-9), hip + 7],
        ],
        C.red,
        { folds: 1 },
      );
      f.box(x(1), hip - 4, 3, 3, C.gold[4]);
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, { ...o, mouth: false });
      f.poly(
        [
          [x - 6.4, y + 1.6],
          [x + 1, y + 0.8],
          [x + 7, y + 1.6],
          [x + 5.6, y + 6.6],
          [x + 1.4, y + 9.4],
          [x - 5, y + 7],
        ],
        C.dark,
        { folds: 1.2, b: 0.16 },
      );
      if (o.bare) return;
      f.ell(x - 0.3, y - 3.6, 8.4, 7.4, C.red, { clip: (X, Y) => Y < y - 3 });
      f.poly(
        [
          [x - 7, y - 5.4],
          [x - 13, y - 5],
          [x - 16, y + 1],
          [x - 12, y],
          [x - 12, y + 4],
          [x - 7.4, y - 2],
        ],
        C.red,
        { folds: 1.4 },
      );
      for (const [a, b] of [
        [-3, -8],
        [2, -9],
        [4, -6],
        [-5, -5],
      ])
        f.box(x + a, y + b, 1, 1, C.red[5]);
    },
  },
  rapier: {
    back(f, A, C) {
      cloak(f, A, C.second, { end: 14, b: -0.06 });
    },
    legs: (f, A, C, o) => legs(f, A, C, { cloth: C.dark, ...o }),
    sleeve: 'white',
    cuff: 'second',
    glove: 'skin',
    body(f, A, C) {
      trunk(f, A, C.red);
      const { x, sh, hip } = A;
      skirt(f, A, C.red, { long: 7 });
      f.poly(
        [
          [x(-2), sh],
          [x(3), sh],
          [x(2.6), hip + 3],
          [x(-1.6), hip + 3],
        ],
        C.white,
        { round: 0.5 },
      );
      for (let y = sh + 3; y < hip - 5; y += 3) f.box(x(0.5), y, 1, 1, C.gold[3]);
      belt(f, A, C.leather, C.gold);
      f.poly(
        [
          [x(-9.6), sh - 2],
          [x(-3), sh - 2],
          [x(-6), hip + 3],
          [x(-14), hip + 2],
        ],
        C.second,
        { folds: 1.4 },
      );
      collar(f, A, C.white, 6, 3, { folds: 2 });
    },
    hairBack(f, x, y, C, fem) {
      hairBack(f, x, y, C.hair, { long: fem ? 14 : 9, big: fem ? 1.1 : 1 });
    },
    head(f, x, y, C, o) {
      face(f, x, y, C, o);
      if (!o.beard && !o.fem) f.dots(x - 3, y + 3, ['h..hh..h', '.hh..hh.', '........', '...hh...'], { h: C.hair[1] });
      if (o.bare) return;
      f.ell(x - 0.6, y - 6.4, 7.4, 6, C.dark, { b: 0.1, clip: (X, Y) => Y < y - 4 });
      brim(f, x - 0.4, y - 4.6, C.dark, { wide: 13.4, up: 0.16 });
      f.poly(
        [
          [x - 7.4, y - 8],
          [x + 6.6, y - 8],
          [x + 6.8, y - 5.6],
          [x - 7.8, y - 5.6],
        ],
        C.red,
      );
      f.cap(x + 4, y - 8, x + 12, y - 13, 2.4, 2, C.white);
      f.cap(x + 12, y - 13, x + 14, y - 8, 2, 0.9, C.white, { line: false });
    },
  },
};
export function quiver(f, A, C) {
  const { x, sh } = A;
  f.cap(x(-10), sh - 4, x(-6), sh + 10, 3, 2.6, C.leather);
  for (const [a, b] of [
    [-13, -9],
    [-11, -11],
    [-9, -9],
  ]) {
    f.box(x(a), sh + b, 1, 5, C.leather[4]);
    f.box(x(a) - 1, sh + b, 3, 3, C.white[4]);
    f.box(x(a) + 1, sh + b, 1, 3, C.red[3]);
  }
}
export function strap(f, A, C) {
  const { x, sh, hip } = A;
  f.poly(
    [
      [x(-7), sh],
      [x(-3.8), sh],
      [x(7.4), hip - 5],
      [x(4.6), hip - 4],
    ],
    C.leather,
    { round: 0.5, b: 0.1 },
  );
}
export function cross(f, A, R, d = 3) {
  const { x, sh } = A;
  f.dots(x(0.6) - 2, sh + d, ['..g..', '..g..', 'ggggg', '..g..', '..d..', '..d..'], { g: R[4], d: R[2] });
}
export function stars(f, A, R) {
  const { x, hip, foot } = A;
  for (const [a, b] of [
    [-7, 6],
    [5, 4],
    [8, 10],
    [-3, 11],
  ])
    if (hip + b < foot - 5) f.dots(x(a) - 1, hip + b, ['.g.', 'ghg', '.g.'], { g: R[3], h: R[5] });
}
/** `cold` is the green fire of the dead. */
export function flameAt(f, x, y, s = 1, cold = 0) {
  const O = cold ? ramp('58e0a0', '1c6a50') : ramp('ff8a28', 'c83218'),
    Y = cold ? ramp('d0ffe0', '48c890') : ramp('ffd860', 'f08020');
  f.poly(
    [
      [x - 4 * s, y],
      [x - 4.6 * s, y - 5 * s],
      [x - 2 * s, y - 7 * s],
      [x, y - 13 * s],
      [x + 2 * s, y - 8 * s],
      [x + 4.6 * s, y - 6 * s],
      [x + 4 * s, y],
    ],
    O,
    { round: 0.3, b: 0.1 },
  );
  f.ell(x, y, 4 * s, 2.4 * s, O, { b: 0.1, line: false });
  f.poly(
    [
      [x - 2 * s, y],
      [x - 2 * s, y - 4 * s],
      [x + 0.4 * s, y - 8 * s],
      [x + 2.4 * s, y - 4 * s],
      [x + 2 * s, y],
    ],
    Y,
    { round: 0.2, b: 0.4, line: false },
  );
  f.ell(x + 0.2, y - 1.4 * s, 1.2 * s, 1.8 * s, ramp('ffffff', 'fff0a0'), { line: false, b: 0.5 });
}

/** What a look is usually painted with: the letters of the colours, for whatever the smith and the finds change. */
export const isBody = k => !!BODY[k];
/** Who is a woman if nothing else is known about them. All the others are men. */
export const WOMEN = ['isaude', 'shield', 'orb', 'wren'];
/** Pictures of people whose hair is out of sight. */
const COVERED = ['brannoc', 'vigil', 'isaude', 'knives', 'wren'];
/** What is seen of the hair of a woman in front of her, whatever she has on her head. Dwarf women have two long plaits with rings of gold. */
function womansHair(f, x, y, A, C, spr, race) {
  const R = spr === 'corvin' ? C.beard : C.hair,
    { sh } = A,
    low = sh + A.body * 0.62;
  if (race === 'dwarf') {
    for (const s of [-1, 1]) plait(f, x + s * 8.4, y + 2, A.x(s * 7), low + 1, R, C.gold, 2.7);
    return;
  }
  if (spr === 'brannoc' || spr === 'axe') plait(f, x + 7.4, y + 4, A.x(5.4), low, R, C.gold);
  if (spr === 'longbow') for (const s of [-1, 1]) plait(f, x + s * 7, y + 2, A.x(s * 6), low - 1, R, C.red, 2.1);
  if (spr === 'knives') plait(f, x - 8, y + 2, A.x(-7), low + 1, R, C.red);
  if (['vigil', 'corvin', 'wren'].includes(spr)) tresses(f, x, y, R, A.body + 5);
  if (spr === 'isaude' && C.lock) tresses(f, x, y, R, 10);
  if (spr === 'blades') {
    f.cap(x - 9, y - 6, x - 13.4, y + 1, 2.6, 3.4, R);
    f.cap(x - 13.4, y + 1, x - 12, y + 12, 3.4, 1, R);
  }
  if (spr === 'rapier')
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) f.ell(x + s * (7.6 + (i % 2) * 0.8), y + 1 + i * 3.4, 2.5, 2.3, R, { b: s < 0 ? 0.06 : -0.06 });
}
/** Somebody who wears no finds, and has had nothing improved. */
const PLAIN = { w: 0, a: 0, tone: {} };
/**
 * Paints somebody. `spr` is how they are dressed, `P` the colour of every letter, and `wep` what they hold. `worn` names the find in each place,
 * with the smith's work on the weapon as `w` and on the armour as `a`, and the light of each find in `tone`. With `ear` they hold nothing, and have a
 * hand behind the ear on the right. `sex` is 'f' or 'm', and both have a picture of their own in every way to be dressed.
 */
export function build(
  spr,
  race,
  wep,
  P,
  { worn: W = PLAIN, dead = 0, ear: listens = false, sex = WOMEN.includes(spr) ? 'f' : 'm', ...o } = {},
) {
  if (dead) P = rotten(P);
  if (listens) W = { ...W, offhand: null };
  const B = listens ? { ...BODY[spr], front: null, fire: null, orb: null, held: null } : BODY[spr],
    fem = sex === 'f',
    A = stance(race, { fem }),
    C = { ...colours(P), dead },
    f = new Model(80, 88),
    hx = MID,
    hy = A.head,
    bare = race === 'halfling',
    robe = B.robe || ['isaude', 'sunstaff', 'corvin', 'orb'].includes(spr),
    covered = B.covered || COVERED.includes(spr),
    // Rings on the parts of an arm that are in mail. Whatever else is put down stays as it is.
    mailed = B.mail ? paint => rings(f, C.steel, paint) : paint => paint();
  const ear = race === 'elf' ? 2 : race === 'halfelf' ? 1 : 0,
    H = { fem, beard: race === 'dwarf' && !fem ? C.hair : null },
    swing = DANGLES.includes(wep),
    hand = swing ? [A.hand[0], A.sh + 2] : A.hand,
    AA = roomFor(A, W, robe),
    r = robe ? 3.4 : 2.8;
  if (cloaked(W)) mantle(f, A, C, spr, W);
  else if (B.back) B.back(f, A, C);
  if (B.hairBack) B.hairBack(f, hx, hy, C, fem);
  // Under a helmet, a veil, a hood or a scarf, hair is only seen if a colour was chosen for it.
  else if (C.lock && covered) hairBack(f, hx, hy, C.hair, fem ? { long: 11, big: 1.12 } : { long: 5 });
  if (W.head) locks(f, hx, hy, C, spr);
  B.legs(f, A, C, bare ? { bare: true } : {});
  legwear(f, A, C, W, bare);
  const { sleeve, cuff, glove } = sleeves(W, { sleeve: C[B.sleeve], cuff: B.cuff && C[B.cuff], glove: C[B.glove] });
  if (!listens) {
    mailed(() => arm(f, A, 1, [hand[0] - 2, hand[1]], sleeve, { cuff, b: -0.12, r }));
    gauntlet(f, W, [hand[0] - 2, hand[1]], 1, r);
  }
  B.body(f, AA, C);
  armour(f, AA, C, W, spr);
  // The feet of a halfling show below a robe.
  if (robe && bare && !W.feet && !W.legs)
    for (const s of [-4.4, 5]) f.ell(A.x(s) + 1, GROUND - 1, 4, 2, C.skin, { clip: (X, Y) => Y < GROUND });
  const up = B.fire || B.orb || B.held,
    pair = !listens && wep === 'knives' && !W.offhand && !B.front && !up,
    off = W.offhand ? reach(A, W) : B.front ? null : pair ? [A.x(-14), A.sh + 9] : up ? [A.x(-13), A.sh + 6] : near(A);
  if (off) {
    mailed(() => arm(f, A, -1, off, sleeve, { cuff, hand: glove, r }));
    gauntlet(f, W, off, -1, r, off[1] < A.sh + 8);
  }
  if (B.orb && !W.offhand) {
    f.ell(off[0] - 1, off[1] - 5, 3.8, 3.8, C.glow, { b: 0.12 });
    f.box(off[0] - 3, off[1] - 7, 2, 2, '#ffffff');
  }
  if (B.fire && !W.offhand) flameAt(f, off[0] - 0.6, off[1] - 3, 0.82, dead);
  if (B.held && !W.offhand) B.held(f, ...off, C);
  shoulders(f, A, W);
  cape(f, A, W);
  const own = q => {
    B.head(f, hx, hy, C, { ...H, ...q });
    if (H.beard && spr !== 'corvin') beard(f, hx, hy, C.hair, { long: 10, wide: 6.6 });
  };
  f.cap(hx, A.sh - 4, hx, A.sh, 3.4, 3.8, !fem && (spr === 'brannoc' || spr === 'vigil') ? C.steel : C.skin, { b: -0.3 });
  if (W.head) headwear(f, hx, hy, C, W, { spr, beard: H.beard, head: own });
  else own();
  if (ear) ears(f, hx, hy, C, ear);
  if (B.over && W.head !== 'hood' && !cloaked(W)) B.over(f, A, C);
  if (fem && race !== 'dwarf' && B.lady) B.lady(f, hx, hy, A, C);
  else if (fem) womansHair(f, hx, hy, A, C, spr, race);
  // A man has short hair, and so only a little of it shows at the temples.
  else if (C.lock && covered) for (const d of [-1, 1]) f.box(hx + (d < 0 ? -6 : 5), hy - 3, 2, 5, C.hair[3]);
  amulet(f, A, W, H.beard || (!fem && (spr === 'corvin' || spr === 'sunstaff')));
  if (listens) {
    const elbow = [A.x(14), A.sh + 6],
      palm = [hx + 11.5, hy + 3];
    f.cap(A.x(8.6), A.sh + 2.6, ...elbow, r + 0.3, r, sleeve);
    f.cap(...elbow, ...palm, r, r - 0.5, cuff || sleeve, { b: 0.06 });
    f.ell(palm[0] - 0.5, palm[1] - 1.5, 2.6, 3.6, W.hands ? glovesOf(W) : glove, { b: 0.1 });
    f.cut(0, GROUND + 1, 80, 6);
    return f.done({ ...o, face: [hx - 20, hy - 14], neck: A.sh - 1 });
  }
  gleam(f, W, () => {
    hold(f, wep, ...hand, P);
    if (pair) secondKnife(f, ...off, P);
  });
  f.cut(0, GROUND + 1, 80, 6);
  if (W.hands) ironFist(f, hand, W);
  else fist(f, hand, glove);
  if (W.offhand) offhand(f, A, W, glove);
  else if (B.front) B.front(f, A, C);
  else if (pair) f.ell(...off, 2.6, 2.4, W.hands ? glovesOf(W) : glove);
  return f.done({ ...o, face: [hx - 20, hy - 14], neck: A.sh - 1 });
}
