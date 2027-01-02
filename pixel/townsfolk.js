// Everybody who lives in Vessen, built from the same parts as the party (see figures.js).
import { Model, ramp } from './model.js';
import {
  stance,
  colours,
  legs,
  arm,
  fist,
  gown,
  trunk,
  belt,
  skirt,
  collar,
  face,
  beard,
  hairBack,
  hairTop,
  helm,
  pauldron,
  cloak,
  flameAt,
} from './figures.js';

const MID = 40,
  WOOD = ramp('a06a3c', '5c3820'),
  IRON = ramp('c8d0dc', '4a5064', '8a94a8'),
  GOLD = ramp('f0c050', 'a87428'),
  WHITE = ramp('f6f0e2', 'b4a89c'),
  RED = ramp('c84438', '782430'),
  DARK = ramp('4a4250', '262030'),
  LEATHER = ramp('96623a', '5c3a28');
const pole = (f, x, a, b) => f.cap(x, a, x, b, 1.3, 1.3, WOOD);
const nape = (f, A, C) => f.cap(MID, A.sh - 4, MID, A.sh, 3.4, 3.8, C.skin, { b: -0.3 });
const apron = (f, A, R, w = 6.4, top = 3, end = 9) => {
  const { x, sh, hip } = A;
  f.poly(
    [
      [x(-w * 0.7), sh + top],
      [x(w * 0.7), sh + top],
      [x(w), hip - 3],
      [x(w + 1), hip + end],
      [x(-w - 1), hip + end],
      [x(-w), hip - 3],
    ],
    R,
    { round: 0.7, folds: 0 },
  );
};
const bun = (f, y, R) => {
  hairTop(f, MID, y, R);
  f.ell(MID - 3, y - 12, 4.2, 3.8, R);
  f.box(MID - 5, y - 13, 3, 1, R[5]);
};

const PEOPLE = {
  odile: {
    race: { leg: 15 },
    draw(f, A, C, G) {
      const y = A.head,
        { x, sh } = A,
        D = ramp('5c8270', '2c4842'),
        S = ramp('7c9068', '4c5e44');
      hairBack(f, MID, y, G, { long: 6 });
      arm(f, A, 1, [A.hand[0] - 2, A.hand[1]], S, { b: -0.1, r: 3.2 });
      gown(f, A, S, { hem: D });
      trunk(f, A, D);
      belt(f, A, GOLD, GOLD);
      collar(f, A, D, 10, 8, { folds: 1.6, b: 0.1 });
      f.dots(MID - 1, sh + 3, ['..g..', '.ggg.', 'ggwgg', '.ggg.', '..g..'], { g: GOLD[4], w: GOLD[5] });
      arm(f, A, -1, [x(-11), sh + 13], S, { hand: C.skin, r: 3.2 });
      nape(f, A, C);
      face(f, MID, y, C, { iris: '#3a7058', old: 1, brow: G });
      bun(f, y, G);
      pole(f, A.hand[0], A.hand[1] - 22, 81);
      f.ell(A.hand[0], A.hand[1] - 24, 2.8, 3, GOLD);
      fist(f, A.hand, C.skin);
    },
  },
  bastien: {
    race: { leg: 15, body: 14, w: 1.24 },
    draw(f, A, C, G) {
      const y = A.head,
        { x, sh, hip } = A;
      legs(f, A, { ...C, leather: LEATHER }, { cloth: DARK });
      arm(f, A, 1, [A.hand[0] - 2, A.hand[1] + 3], C.skin, { r: 3.8, b: -0.1 });
      trunk(f, A, ramp('82483e', '54303a'));
      apron(f, A, ramp('a4683c', '6e3f28'));
      belt(f, A, LEATHER, GOLD);
      for (const s of [1, -1])
        f.poly(
          [
            [x(s * 6), sh - 1],
            [x(s * 3), sh - 1],
            [x(s * 3.4), sh + 5],
            [x(s * 5), sh + 5],
          ],
          LEATHER,
        );
      arm(f, A, -1, [x(-12), sh + 15], C.skin, { r: 3.8, hand: C.skin });
      nape(f, A, C);
      face(f, MID, y, C, { frown: 1 });
      hairTop(f, MID, y, G);
      beard(f, MID, y, G, { long: 8, wide: 7 });
      f.poly(
        [
          [MID - 8.6, y - 6],
          [MID + 8, y - 6],
          [MID + 8, y - 4],
          [MID - 8.6, y - 4],
        ],
        RED,
        { b: -0.1 },
      );
      const [X, Y] = [A.hand[0], A.hand[1] + 3];
      f.cap(X, Y - 5, X, Y + 9, 1.3, 1.3, WOOD);
      f.poly(
        [
          [X - 6, Y + 8],
          [X + 6, Y + 8],
          [X + 6, Y + 14],
          [X - 6, Y + 14],
        ],
        IRON,
      );
      f.box(X - 5, Y + 9, 1, 5, IRON[5]);
      fist(f, [X, Y], C.skin);
      void hip;
    },
  },
  anselm: {
    race: { leg: 15, w: 1.08 },
    draw(f, A, C, G) {
      const y = A.head,
        { x, sh, hip } = A,
        D = ramp('a07850', '5e4232'),
        R = ramp('f0e0c0', 'b09878');
      gown(f, A, D, { wide: 12 });
      trunk(f, A, D, { folds: 1.3 });
      f.poly(
        [
          [x(-7.6), hip - 4],
          [x(7.6), hip - 4],
          [x(7.6), hip - 1.6],
          [x(-7.6), hip - 1.6],
        ],
        R,
      );
      f.cap(x(3), hip - 2, x(3.6), hip + 10, 1.1, 1.1, R);
      f.cap(x(-9), sh + 2, x(-9), sh + 10, 4, 4.4, D);
      f.cap(x(9), sh + 2, x(9), sh + 10, 4, 4.4, D, { b: -0.1 });
      f.cap(x(-9), sh + 10, x(-1), sh + 12, 4.2, 4, D);
      f.cap(x(9), sh + 10, x(3), sh + 12, 4.2, 4, D, { b: -0.1 });
      f.ell(x(1), sh + 12, 3, 2.4, C.skin);
      collar(f, A, D, 10, 7, { folds: 1.4, b: 0.1 });
      f.cap(MID - 3, sh + 2, MID, sh + 8, 0.7, 0.7, R, { line: false });
      f.cap(MID + 4, sh + 2, MID + 1, sh + 8, 0.7, 0.7, R, { line: false });
      f.dots(MID - 1, sh + 6, ['.g.', 'ggg', '.g.', '.g.'], { g: GOLD[4] });
      nape(f, A, C);
      // A monk's tonsure: one wreath of short hair round the bare crown, which ends above the ears.
      for (const s of [-7.4, 6.8]) f.ell(MID + s, y + 0.6, 1.5, 2.2, C.skin);
      face(f, MID, y, C, { old: 1, brow: G, iris: '#48689a' });
      f.ell(MID - 0.2, y - 4.6, 7.8, 5.8, G, { clip: (X, Y) => Y < y - 5 + (Math.abs(X - MID) > 5.4 ? 4 : 0) + ((X | 0) % 2) });
      f.ell(MID, y - 8, 6.2, 3.2, C.skin, { line: false, b: 0.16 });
    },
  },
  perpetua: {
    race: { leg: 15 },
    draw(f, A, C, G) {
      const y = A.head,
        { x, sh } = A,
        D = ramp('6480b8', '34457c');
      gown(f, A, D, { hem: WHITE });
      trunk(f, A, D);
      belt(f, A, LEATHER, GOLD);
      f.cap(x(9), sh + 2, x(10), sh + 10, 3.6, 3.4, D, { b: -0.1 });
      f.cap(x(-9), sh + 2, x(-10), sh + 10, 3.6, 3.4, D);
      collar(f, A, WHITE, 6.4, 5, { folds: 1.4 });
      nape(f, A, C);
      face(f, MID, y, C, { old: 1, brow: G, iris: '#3a5c98' });
      bun(f, y, G);
      f.dots(MID - 5, y - 2, ['.ggg..ggg.', 'g...gg...g', 'g...g.g..g', '.ggg..ggg.'], { g: GOLD[2] });
      const Y = sh + 9;
      f.poly(
        [
          [MID - 10, Y - 1],
          [MID, Y + 1],
          [MID, Y + 10],
          [MID - 10, Y + 8],
        ],
        RED,
      );
      f.poly(
        [
          [MID, Y + 1],
          [MID + 10, Y - 1],
          [MID + 10, Y + 8],
          [MID, Y + 10],
        ],
        RED,
        { b: -0.1 },
      );
      f.poly(
        [
          [MID - 9, Y - 2],
          [MID, Y],
          [MID, Y + 8],
          [MID - 9, Y + 6],
        ],
        WHITE,
        { round: 0.2 },
      );
      f.poly(
        [
          [MID, Y],
          [MID + 9, Y - 2],
          [MID + 9, Y + 6],
          [MID, Y + 8],
        ],
        WHITE,
        { round: 0.2, b: -0.06 },
      );
      for (const r of [1, 3, 5]) {
        f.box(MID - 7, Y + r, 5, 1, '#8a6a70');
        f.box(MID + 3, Y + r, 5, 1, '#8a6a70');
      }
      for (const s of [-10, 10]) f.ell(MID + s, Y + 5, 2.5, 2.5, C.skin);
    },
  },
  edda: {
    race: { leg: 16 },
    draw(f, A, C, G) {
      const y = A.head,
        { x, sh } = A,
        D = ramp('8a6a54', '4c3a3c'),
        V = ramp('c0ae8c', '80705c');
      hairBack(f, MID, y, G, { long: 10 });
      legs(f, A, C, { cloth: D });
      arm(f, A, 1, [A.hand[0] - 2, A.hand[1]], V, { b: -0.1, cuff: LEATHER });
      trunk(f, A, V, { folds: 1.4 });
      skirt(f, A, V, { long: 10, folds: 2.4 });
      belt(f, A, LEATHER, GOLD);
      f.poly(
        [
          [x(-7), sh],
          [x(-3), sh],
          [x(-2), A.hip - 4],
          [x(-7), A.hip - 4],
        ],
        D,
      );
      f.poly(
        [
          [x(7), sh],
          [x(3), sh],
          [x(2), A.hip - 4],
          [x(7), A.hip - 4],
        ],
        D,
      );
      arm(f, A, -1, [x(-12), sh + 13], V, { hand: C.skin, cuff: LEATHER });
      nape(f, A, C);
      face(f, MID, y, C, { iris: '#3c6a88' });
      hairTop(f, MID, y, G);
      f.cap(MID - 7, y + 1, MID - 6, sh + 9, 2.6, 1.8, G);
      for (const d of [4, 8, 12]) f.box(MID - 9, y + d, 4, 1, G[1]);
      f.ell(MID - 6, sh + 10, 1.8, 1.8, RED);
      const X = A.hand[0];
      pole(f, X, A.hand[1] - 20, 73);
      f.cap(X - 3, A.hand[1] - 21, X + 3, A.hand[1] - 21, 1.3, 1.3, WOOD);
      f.poly(
        [
          [X - 4, 70],
          [X + 4, 70],
          [X + 4, 78],
          [X, 82],
          [X - 4, 78],
        ],
        IRON,
      );
      fist(f, A.hand, C.skin);
    },
  },
  keeper: {
    race: { leg: 15, w: 1.16 },
    draw(f, A, C, G) {
      const y = A.head,
        { x, sh, hip } = A;
      legs(f, A, C, { cloth: DARK });
      arm(f, A, 1, [x(11), sh + 13], WHITE, { hand: C.skin, b: -0.1, r: 3.6 });
      trunk(f, A, WHITE);
      f.poly(
        [
          [x(-7), sh - 1],
          [x(-2), sh - 1],
          [x(0), hip - 4],
          [x(-7), hip - 3],
        ],
        RED,
      );
      f.poly(
        [
          [x(7), sh - 1],
          [x(3), sh - 1],
          [x(1), hip - 4],
          [x(7), hip - 3],
        ],
        RED,
        { b: -0.1 },
      );
      apron(f, A, WHITE, 6.8, 9, 11);
      f.poly(
        [
          [x(-7.6), hip - 5],
          [x(7.6), hip - 5],
          [x(7.6), hip - 3],
          [x(-7.6), hip - 3],
        ],
        LEATHER,
      );
      arm(f, A, -1, [x(-9), sh + 11], WHITE, { r: 3.6 });
      nape(f, A, C);
      face(f, MID, y, C, { brow: G });
      f.ell(MID, y - 4.6, 7.6, 6, C.skin, { line: false, b: 0.12, clip: (X, Y) => Y < y - 4 });
      for (const s of [-8, 7]) f.ell(MID + s, y - 1, 2, 3.4, G);
      beard(f, MID, y, G, { long: 12, wide: 7.4 });
      const X = x(-10),
        Y = sh + 11;
      f.poly(
        [
          [X - 4, Y - 5],
          [X + 4, Y - 5],
          [X + 4, Y + 5],
          [X - 4, Y + 5],
        ],
        WOOD,
      );
      f.cap(X - 5, Y - 3, X - 5, Y + 3, 1.2, 1.2, WOOD);
      f.poly(
        [
          [X - 4.4, Y - 7.4],
          [X + 4.4, Y - 7.4],
          [X + 4, Y - 4],
          [X - 4, Y - 4],
        ],
        WHITE,
      );
      f.box(X - 4, Y - 1, 8, 1, GOLD[3]);
      f.box(X - 4, Y + 3, 8, 1, GOLD[3]);
      fist(f, [X + 3, Y + 1], C.skin);
    },
  },
  pell: {
    race: { leg: 16, w: 0.96 },
    draw(f, A, C, G) {
      const y = A.head,
        { x, sh, hip } = A,
        D = ramp('74b058', '40703c'),
        H = ramp('f4d484', 'b88c40');
      legs(f, A, C, { cloth: D });
      arm(f, A, 1, [x(12), sh + 11], WHITE, { b: -0.1 });
      trunk(f, A, WHITE);
      f.poly(
        [
          [x(-5), sh + 5],
          [x(5), sh + 5],
          [x(7), hip + 2],
          [x(-7), hip + 2],
        ],
        D,
      );
      for (const s of [1, -1]) {
        f.poly(
          [
            [x(s * 5.6), sh - 1],
            [x(s * 3), sh - 1],
            [x(s * 2.6), sh + 6],
            [x(s * 4.6), sh + 6],
          ],
          D,
        );
        f.box(x(s * 3.6) - 1, sh + 5, 2, 2, GOLD[4]);
      }
      f.box(x(-2), sh + 9, 5, 4, D[1]);
      arm(f, A, -1, [x(-11), sh + 13], WHITE, { hand: C.skin });
      nape(f, A, C);
      face(f, MID, y, C, { brow: G, iris: '#4a7038' });
      f.dots(MID - 1, y + 5, ['h.h.h'], { h: G[2] });
      f.ell(MID - 0.6, y - 4, 7.8, 4, G, { clip: (X, Y) => X < MID - 5 });
      f.ell(MID, y - 6.4, 7, 5.6, H, { clip: (X, Y) => Y < y - 5 });
      f.ell(MID, y - 5, 13, 2.8, H, { b: 0.1 });
      f.poly(
        [
          [MID - 7, y - 8.4],
          [MID + 7, y - 8.4],
          [MID + 7, y - 6.4],
          [MID - 7, y - 6.4],
        ],
        RED,
      );
      for (const i of [-10, -6, 8, 11]) f.box(MID + i, y - 5, 1, 1, H[2]);
      const X = x(14),
        Y = sh + 13;
      f.ell(X, Y - 1, 6, 6.4, LEATHER, { clip: (p, q) => q < Y - 3 });
      f.ell(X, Y - 1, 4.4, 5, ramp('3a2a28', '1c1216'), { line: false, b: -0.5, clip: (p, q) => q < Y - 2 });
      for (const [a, c] of [
        [-3, RED],
        [0, D],
        [3, RED],
      ])
        f.ell(X + a, Y - 1, 2.2, 2.4, c);
      f.poly(
        [
          [X - 6, Y],
          [X + 6, Y],
          [X + 4.6, Y + 7],
          [X - 4.6, Y + 7],
        ],
        WOOD,
      );
      for (const r of [2, 5]) f.box(X - 5, Y + r, 10, 1, WOOD[1]);
    },
  },
  villager: {
    race: { leg: 11, body: 12, w: 0.94 },
    draw(f, A, C) {
      const y = A.head,
        { x, sh } = A,
        D = ramp('9a86a8', '544664');
      gown(f, A, D, { wide: 11 });
      trunk(f, A, D);
      f.cap(x(9), sh + 2, x(8), sh + 10, 3.4, 3.4, D, { b: -0.1 });
      f.cap(x(-9), sh + 2, x(-8), sh + 10, 3.4, 3.4, D);
      f.ell(x(0), sh + 10, 4, 3, C.skin);
      const R = ramp('b87464', '744248');
      f.poly(
        [
          [MID - 8.6, y + 8],
          [MID - 9, y - 3],
          [MID - 5, y - 10],
          [MID + 1, y - 11],
          [MID + 6.6, y - 8],
          [MID + 8.6, y - 1],
          [MID + 8, y + 8],
        ],
        R,
        { round: 0.9 },
      );
      face(f, MID, y + 0.4, C, { wide: 5.6 });
      f.poly(
        [
          [MID - 6.4, y - 7.4],
          [MID + 6.8, y - 7.4],
          [MID + 7, y - 4],
          [MID - 6.6, y - 4],
        ],
        R,
        { b: 0.1 },
      );
      f.poly(
        [
          [x(-10), sh - 2],
          [x(10), sh - 2],
          [x(10), sh + 4],
          [x(1), sh + 9],
          [x(-10), sh + 4],
        ],
        WHITE,
        { folds: 2, b: -0.12 },
      );
      f.ell(MID + 1, sh + 3, 1.6, 1.6, GOLD);
    },
  },
  watchman: {
    race: { leg: 16 },
    draw(f, A, C) {
      const y = A.head,
        { x, sh } = A,
        D = ramp('6c84b4', '34457c'),
        S = { ...C, steel: IRON, gold: IRON, red: IRON };
      cloak(f, A, ramp('5c4a40', '34282c'), { end: 10 });
      legs(f, A, C, { cloth: DARK });
      arm(f, A, 1, [A.hand[0] - 2, A.hand[1]], IRON, { b: -0.1 });
      trunk(f, A, D);
      skirt(f, A, D, { long: 9 });
      f.dots(MID - 2, sh + 3, ['..g..', '.ggg.', 'ggggg', '.ggg.', '..g..'], { g: GOLD[4] });
      belt(f, A, LEATHER, GOLD);
      pauldron(f, A, 1, IRON, -0.1);
      arm(f, A, -1, [x(-12), sh + 11], IRON, { hand: C.skin });
      pauldron(f, A, -1, IRON);
      nape(f, A, C);
      face(f, MID, y, C);
      helm(f, MID, y, S, { band: false });
      f.ell(MID, y - 5, 11, 2.2, IRON, { b: 0.1 });
      const X = A.hand[0];
      pole(f, X, A.hand[1] - 24, 81);
      f.poly(
        [
          [X, A.hand[1] - 34],
          [X + 2.6, A.hand[1] - 28],
          [X + 1, A.hand[1] - 23],
          [X - 1, A.hand[1] - 23],
          [X - 2.6, A.hand[1] - 28],
        ],
        IRON,
      );
      fist(f, A.hand, C.skin);
      const a = x(-13),
        b = sh + 15;
      f.cap(a - 2, b - 2, a + 2, b - 2, 1, 1, IRON);
      f.poly(
        [
          [a - 3.6, b],
          [a + 3.6, b],
          [a + 4, b + 8],
          [a - 4, b + 8],
        ],
        ramp('ffe48a', 'f0902c'),
        { b: 0.3 },
      );
      flameAt(f, a, b + 7, 0.4);
      f.poly(
        [
          [a - 4.6, b + 8],
          [a + 4.6, b + 8],
          [a + 4.6, b + 10],
          [a - 4.6, b + 10],
        ],
        IRON,
      );
    },
  },
};
/** The boy at the bellows is seen in the halls only. */
PEOPLE.tobin = {
  race: { leg: 10, body: 11, w: 0.88 },
  draw(f, A, C) {
    const y = A.head,
      { x, sh } = A,
      D = ramp('8a6248', '4e3630'),
      S = ramp('c48a66', '7c4e38'),
      T = ramp('5e4c44', '342a28');
    legs(f, A, C, { cloth: T });
    trunk(f, A, D);
    f.poly(
      [
        [x(-5), sh + 3],
        [x(5), sh + 3],
        [x(6), sh + 17],
        [x(-6), sh + 17],
      ],
      T,
      { round: 0.6, b: 0.05 },
    );
    f.cap(x(9), sh + 2, x(7), sh + 11, 3, 2.8, D, { b: -0.1 });
    f.cap(x(-9), sh + 2, x(-7), sh + 11, 3, 2.8, D);
    f.ell(x(7), sh + 12, 2.4, 2.4, S);
    f.ell(x(-7), sh + 12, 2.4, 2.4, S);
    face(f, MID, y, { ...C, skin: S }, { wide: 5.8 });
    hairTop(f, MID, y, ramp('4a3a3c', '241c20'), { tuft: 1 });
  },
};
/** Kit, who is locked in the strongroom: a thief in a green hood, thin after a month of wafers. */
PEOPLE.kit = {
  race: { w: 0.9 },
  draw(f, A, C) {
    const y = A.head,
      { x, sh } = A,
      D = ramp('5e8a5a', '2c4a38'),
      S = ramp('d8a47c', '8e5c44'),
      T = ramp('6a5648', '382c2c');
    legs(f, A, C, { cloth: T });
    trunk(f, A, D);
    belt(f, A, LEATHER, GOLD);
    f.cap(x(9), sh + 2, x(8), sh + 13, 3, 2.7, D, { b: -0.1 });
    f.cap(x(-9), sh + 2, x(-8), sh + 13, 3, 2.7, D);
    f.ell(x(8), sh + 14.5, 2.4, 2.4, S);
    f.ell(x(-8), sh + 14.5, 2.4, 2.4, S);
    f.ell(MID, y - 1, 9.6, 10.4, D, { b: -0.15 });
    face(f, MID, y, { ...C, skin: S }, { wide: 5.8 });
    hairTop(f, MID, y, ramp('b0703c', '6a3c24'), { tuft: 1 });
    f.cap(x(-5), sh + 1, x(5), sh + 1, 3, 3, D);
  },
};
export const lives = k => !!PEOPLE[k];
/** Paints somebody of the town. `P` is the colour of every letter, with H and h for their hair. */
export function townsman(k, P, o = {}) {
  const { race, draw } = PEOPLE[k],
    f = new Model(80, 88),
    A = stance('human', race),
    C = colours(P);
  draw(f, A, C, ramp(P.H === undefined || k === 'villager' || k === 'watchman' ? P.d : P.H, P.h && P.H ? P.h : P.D));
  return f.done({ ...o, face: [MID - 20, A.head - 14], neck: A.sh - 1 });
}
