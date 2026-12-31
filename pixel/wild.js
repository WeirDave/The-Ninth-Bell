// Those who came up into the abbey from the mines below it, and have nothing to do with its dead: spiders, gnolls, ogres and worse.
// They are built from the same parts as everybody in monsters.js.
import { ramp } from './model.js';
import { stance, colours, legs, arm, fist, trunk, belt, skirt } from './figures.js';

const MID = 40,
  GROUND = 82,
  { cos, sin } = Math;
const CHITIN = ramp('5c4a54', '2a2030'),
  BELLY = ramp('7c3c3c', '3c1c28'),
  DUN = ramp('6c6044', '342c24'),
  FUR = ramp('b08a54', '5c4228'),
  GREY = ramp('94887c', '4a423e'),
  MANE = ramp('5c4030', '2c1e1c'),
  HIDE = ramp('b89a6c', '66503a'),
  MOSS = ramp('6c9858', '2e5038'),
  WEED = ramp('3c5c34', '1c3024'),
  HOAR = ramp('a8a494', '504c48'),
  GLOOM = ramp('3c3454', '16101e'),
  SLIME = ramp('8cc8a8', '3c7c70'),
  DROWNED = ramp('c8dcb8', '5c8c78'),
  IRON = ramp('b4bcc8', '4a5064', '7c8496'),
  WOOD = ramp('a06a3c', '5c3820'),
  BONE = ramp('ede3c4', 'a08e74'),
  RAG = ramp('9a5a3c', '56301f'),
  LEATHER = ramp('8c5c38', '46291c'),
  INK = '#0c0912';

/** A spider that is seen from the side. `k` is how large it is. */
function spider(f, k, R, mark) {
  const X = MID - 2,
    y = GROUND - 21 * k,
    leg = (a, up, out, b) => {
      const s = [X + 7 * k + a * 1.5 * k, y + 2 * k],
        e = [s[0] + out * 0.52 * k, y - up * k],
        t = [s[0] + out * k, GROUND - 1.6];
      f.cap(...s, ...e, 2.5 * k, 1.9 * k, R, { b });
      f.cap(...e, ...t, 1.8 * k, 0.9 * k + 0.3, R, { b });
      f.ell(...e, 2.2 * k, 2 * k, R, { b: b + 0.12, line: false });
    };
  for (const [a, up, out] of [
    [-3, 12, -27],
    [-1, 15, -14],
    [1, 15, 14],
    [3, 11, 24],
  ])
    leg(a, up, out, -0.3);
  f.ell(X - 13 * k, y - 4 * k, 15 * k, 12.6 * k, R, { b: 0.02 });
  for (const [a, b, r] of [
    [-19, -9, 2.6],
    [-12, -11, 3],
    [-6, -8, 2.4],
    [-15, -3, 2.2],
    [-8, -2, 1.8],
  ])
    f.ell(X + a * k, y + b * k, r * k, r * 0.8 * k, mark, { line: false, b: 0.1 });
  f.ell(X + 7 * k, y, 9.6 * k, 7.4 * k, R, { b: 0.05 });
  for (const [a, up, out] of [
    [-3, 8, -20],
    [-1, 13, -9],
    [1, 13, 11],
    [3, 9, 21],
  ])
    leg(a, up, out, 0.04);
  const hx = X + 16 * k,
    hy = y + k;
  f.ell(hx, hy, 6 * k, 5.4 * k, R, { b: 0.1 });
  for (const d of [-1, 3]) {
    f.cap(hx + (2 + d) * k, hy + 3 * k, hx + (3 + d) * k, hy + 8 * k, 1.8 * k, 1.2 * k, R, { b: 0.1 });
    f.cap(hx + (3 + d) * k, hy + 8 * k, hx + (2 + d) * k, hy + 11 * k, 0.8, 0.5, BONE, { line: false });
  }
  f.dots(hx - 1, hy - 4 * k, k > 0.8 ? ['.e..e.', 'ee.eee', 'ee..ee', '...e..'] : ['e.e', 'eee'], { e: '#ff5a48' });
  return { head: hy - 2, hx: hx - 6 * k, sh: 60 };
}

/** The head of a gnoll, which looks to the right. */
function hyena(f, x, y, F, { wild = 1 } = {}) {
  // The mane stands up along the neck.
  for (let i = 0; i < 6; i++)
    f.poly(
      [
        [x - 9 - i * 0.6, y - 6 + i * 3.4],
        [x - 14 - wild * 2 - (i % 2) * 2, y - 9 + i * 3.4],
        [x - 5, y - 1 + i * 3],
      ],
      MANE,
      { b: i % 2 ? -0.1 : 0.08 },
    );
  f.ell(x + 2, y - 9, 3.4, 4.6, F, { b: -0.25 });
  f.ell(x - 0.6, y, 8, 8, F, { b: 0.04 });
  f.poly(
    [
      [x + 3, y - 3],
      [x + 13.6, y + 1],
      [x + 14, y + 4.6],
      [x + 3, y + 6.6],
    ],
    F,
    { b: 0.08 },
  );
  f.poly(
    [
      [x + 1, y + 6],
      [x + 11.6, y + 6.4],
      [x + 10, y + 9.4],
      [x + 1, y + 9.6],
    ],
    F,
    { b: -0.16 },
  );
  f.ell(x + 13, y + 1.4, 2.2, 1.8, MANE, { b: -0.2 });
  f.ell(x - 5, y - 8.4, 4, 5, F, { b: 0.08 });
  f.ell(x - 4.6, y - 7.8, 2.1, 3, RAG, { line: false, b: -0.2 });
  f.dots(x + 2, y - 3, ['kkk.', '.eek'], { k: INK, e: '#ffc840' });
  f.dots(x + 4, y + 5, ['b.b.b.b', 'kkkkkkk', '.b.b.b.'], { b: BONE[5], k: F[0] });
}
const spots = (f, L, c) => L.forEach(([a, b]) => f.dots(a, b, ['.ss', 'sss', 'ss.'], { s: c }));
/** Body, legs and tail of a gnoll. The arms come after it. */
function gnoll(f, P, F, o) {
  const A = stance('human', { leg: 19, body: 15, w: 1.16, ...o }),
    C = { ...colours(P), skin: F },
    { x, sh, hip } = A;
  legs(f, A, C, { cloth: LEATHER, bare: true });
  return { A, C, x, sh, hip, hx: MID + 3, y: A.head + 1 };
}
/** What a gnoll wears, over fur with spots. */
function jerkin(f, G, F, R) {
  const { A, x, sh, hip } = G;
  trunk(f, A, F, { folds: 0 });
  spots(
    f,
    [
      [x(-6), sh + 3],
      [x(3), sh + 4],
      [x(-1), sh + 8],
    ],
    F[1],
  );
  f.poly(
    [
      [x(-8), sh + 1],
      [x(-3), sh],
      [x(8), hip - 3],
      [x(6), hip],
      [x(1), hip - 1],
    ],
    R,
    { b: 0.02 },
  );
  skirt(f, A, R, { long: 9, rag: 2, wide: 9.6 });
  belt(f, A, MANE, IRON);
}
const shaft = (f, X, a, b, r = 1.6) => f.cap(X, a, X, b, r, r, WOOD);

export const WILD = {
  spiderling: f => spider(f, 0.76, DUN, ramp('c8a860', '7c5c34')),
  spider: f => spider(f, 1.02, CHITIN, BELLY),
  gnoll(f, P) {
    const G = gnoll(f, P, FUR),
      { A, x, sh, hx, y } = G,
      X = x(18),
      Y = sh + 12;
    arm(f, A, 1, [X - 1, Y], FUR, { r: 3.4, b: -0.14 });
    jerkin(f, G, FUR, LEATHER);
    hyena(f, hx, y, FUR);
    shaft(f, X, Y - 26, Y + 15);
    f.poly(
      [
        [X + 1, Y - 24],
        [X + 8, Y - 30],
        [X + 11, Y - 21],
        [X + 8, Y - 11],
        [X + 1, Y - 17],
      ],
      IRON,
    );
    f.poly(
      [
        [X, Y - 23],
        [X - 5, Y - 20.5],
        [X, Y - 18],
      ],
      IRON,
      { b: 0.1 },
    );
    fist(f, [X, Y], FUR);
    arm(f, A, -1, [x(-12), sh + 15], FUR, { r: 3.4, hand: FUR });
    return { ...A, hx };
  },
  gnollbow(f, P) {
    const G = gnoll(f, P, GREY, { leg: 18, body: 14, w: 1.08 }),
      { A, x, sh, hx, y } = G,
      X = x(16),
      Y = sh + 5,
      bend = t => [X + 6 * cos(t) - 3, Y + 22 * sin(t)];
    f.cap(x(-9), sh - 5, x(-4), sh + 12, 3.4, 3, LEATHER);
    for (const d of [-3, 0, 3]) f.cap(x(-10) + d, sh - 12, x(-9) + d, sh - 5, 0.9, 0.7, BONE);
    arm(f, A, 1, [X, Y], GREY, { r: 3.1, b: -0.12 });
    jerkin(f, G, GREY, RAG);
    hyena(f, hx, y, GREY, { wild: 0 });
    f.cap(...bend(-1.45), ...bend(1.45), 0.5, 0.5, BONE, { line: false });
    for (let t = -1.4; t < 1.3; t += 0.35) f.cap(...bend(t), ...bend(t + 0.35), 1.5, 1.5, WOOD);
    fist(f, [X + 2, Y], GREY);
    arm(f, A, -1, [x(-11), sh + 14], GREY, { r: 3.1, hand: GREY });
    return { ...A, hx };
  },
  /** The mother of the pack, in a kettle hat and with a halberd. */
  gnollchief(f, P) {
    const G = gnoll(f, P, FUR, { leg: 21, body: 18, w: 1.42 }),
      { A, x, sh, hip, hx, y } = G,
      X = x(14),
      Y = sh + 11;
    // A wolf's skin hangs from her shoulders.
    f.poly(
      [
        [x(-11), sh - 1],
        [x(-4), sh - 3],
        [x(-3), hip + 10],
        [x(-8), hip + 6],
        [x(-11), hip + 13],
        [x(-14), hip + 4],
      ],
      GREY,
      { b: -0.2, folds: 2 },
    );
    arm(f, A, 1, [X - 1, Y], FUR, { r: 4, b: -0.14 });
    jerkin(f, G, FUR, ramp('8c3a34', '481c24'));
    for (const s of [-1, 1]) f.ell(x(s * 8.6), sh + 2, 6, 4.8, IRON, { b: s > 0 ? -0.12 : 0.04 });
    for (const [a, b] of [
      [-5, 3],
      [-2, 5],
      [1, 6],
      [4, 5],
      [7, 3],
    ])
      f.cap(x(a * 0.8), sh + b, x(a * 0.8), sh + b + 3.4, 1.1, 0.5, BONE, { b: 0.1 });
    hyena(f, hx, y, FUR, { wild: 2 });
    f.ell(hx - 0.6, y - 5, 9, 6, IRON, { clip: (a, b) => b < y - 4 });
    f.ell(hx - 0.4, y - 4.4, 12, 2, IRON, { b: 0.1 });
    shaft(f, X, 14, GROUND - 1, 1.7);
    f.poly(
      [
        [X, 17],
        [X + 9, 14],
        [X + 10, 28],
        [X, 25],
      ],
      IRON,
    );
    f.poly(
      [
        [X, 18],
        [X - 7, 21],
        [X, 24],
      ],
      IRON,
      { b: 0.1 },
    );
    f.poly(
      [
        [X - 2.2, 15],
        [X, 3],
        [X + 2.2, 15],
      ],
      IRON,
    );
    fist(f, [X, Y], FUR);
    arm(f, A, -1, [x(-11), sh + 17], FUR, { r: 4, hand: FUR });
    return { ...A, hx };
  },
  ogre(f, P) {
    const A = stance('human', { leg: 16, body: 22, w: 1.55 }),
      C = { ...colours(P), skin: HIDE },
      { x, sh, hip } = A,
      hx = MID + 2,
      y = A.head + 3;
    legs(f, A, C, { cloth: HIDE, bare: true });
    // The club lies over his shoulder.
    f.cap(x(13), sh + 17, x(8), sh - 10, 2.4, 4.6, WOOD, { b: -0.1 });
    f.cap(x(8), sh - 10, x(6.6), sh - 19, 4.8, 6, WOOD, { b: -0.06 });
    for (const [a, b] of [
      [3, -20],
      [11, -16],
      [5, -11],
    ])
      f.ell(x(a), sh + b, 1.6, 1.6, IRON);
    f.ell(x(0), sh + 9, 14, 13, HIDE);
    f.ell(x(1), sh + 15, 12.4, 9.6, HIDE, { b: 0.1, line: false });
    f.box(x(1), sh + 18, 2, 2, HIDE[1]);
    for (const s of [-1, 1])
      f.cap(x(s * 2), sh + 7, x(s * 7), sh + 7.6, 0.6, 0.6, [HIDE[1], HIDE[1], HIDE[1], HIDE[1], HIDE[1], HIDE[1]], { line: false });
    skirt(f, A, RAG, { long: 9, rag: 3, wide: 10 });
    belt(f, A, LEATHER, IRON, 10);
    f.cap(x(-9), sh + 3, x(-13), sh + 13, 5.4, 4.6, HIDE, { b: 0.05 });
    f.cap(x(-13), sh + 13, x(-10), sh + 24, 4.4, 3.8, HIDE, { b: 0.05 });
    f.ell(x(-9.6), sh + 26, 4.8, 4.2, HIDE);
    for (const d of [-2, 1]) f.box(x(-9.6) + d, sh + 27, 1, 3, HIDE[1]);
    f.cap(x(9), sh + 3, x(14.6), sh + 11, 5.2, 4.4, HIDE, { b: -0.1 });
    f.cap(x(14.6), sh + 11, x(13), sh + 18, 4.2, 3.8, HIDE, { b: -0.1 });
    f.ell(x(12.6), sh + 18, 4.6, 4, HIDE, { b: -0.02 });
    for (const s of [-1, 1])
      f.poly(
        [
          [hx + s * 7, y - 3],
          [hx + s * 13, y - 6],
          [hx + s * 8, y + 3],
        ],
        HIDE,
        { b: s > 0 ? -0.1 : 0.05 },
      );
    f.ell(hx, y - 1, 8.6, 9, HIDE, { b: 0.06 });
    f.ell(hx, y + 5, 9.4, 6, HIDE, { b: 0.02, line: false });
    f.ell(hx - 1, y - 8, 4.6, 3, MANE);
    f.dots(
      hx - 6,
      y - 4,
      [
        'kkkkk..kkkkk',
        '.kek....kek.',
        '.....dd.....',
        '....dddd....',
        '....k..k....',
        '............',
        '.kkkkkkkkkk.',
        '.bk......kb.',
        '.b........b.',
      ],
      {
        k: HIDE[0],
        e: '#ffb030',
        d: HIDE[2],
        b: BONE[5],
      },
    );
    return { ...A, hx };
  },
  /** All arms and nose, and as tall as the vault. */
  troll(f) {
    const A = stance('human', { leg: 25, body: 17, w: 1.12 }),
      R = MOSS,
      { x, sh, hip, foot } = A,
      hx = MID + 8,
      y = sh - 4;
    for (const [s, b] of [
      [1, -0.22],
      [-1, 0],
    ]) {
      f.cap(x(s * 4), hip, x(s * 7) + 3, foot - 13, 3.8, 2.7, R, { b });
      f.cap(x(s * 7) + 3, foot - 13, x(s * 6), foot - 3, 2.6, 2.2, R, { b });
      f.ell(x(s * 6) + 3, foot - 1.6, 6, 2.6, R, { b, clip: (p, q) => q < foot });
      for (const d of [5, 8]) f.box(x(s * 6) + d, foot - 2, 1, 2, BONE[4]);
    }
    const reach = (s, b) => {
      const e = [x(s * 13), sh + 14],
        h = [x(s * 12) + 2, sh + 31];
      f.cap(x(s * 8), sh + 3, ...e, 3.8, 2.7, R, { b });
      f.cap(...e, ...h, 2.7, 2.2, R, { b });
      f.ell(...h, 3.4, 3.2, R, { b });
      for (const d of [-3, 0, 3]) f.cap(h[0] + d, h[1] + 2, h[0] + d + 1, h[1] + 8, 1, 0.5, BONE, { b });
    };
    reach(1, -0.16);
    f.ell(x(-1), sh + 5, 11.6, 9.4, R);
    f.cap(x(0), sh + 9, x(0), hip, 7.4, 5.6, R, { line: false });
    for (let i = 0; i < 4; i++) f.box(x(0), sh + 6 + i * 3, 7 - i, 1, R[2]);
    for (const [a, b] of [
      [-7, 3],
      [-3, 8],
      [-5, 13],
    ])
      f.dots(x(a), sh + b, ['ss.', '.ss'], { s: WEED[2] });
    skirt(f, A, WEED, { long: 8, rag: 4, wide: 8 });
    f.cap(x(1), sh + 2, hx - 3, y + 1, 4.6, 4, R, { b: -0.1 });
    f.poly(
      [
        [hx - 5, y - 3],
        [hx - 15, y - 7],
        [hx - 6, y + 3],
      ],
      R,
      { b: 0.05 },
    );
    for (const [a, b, l] of [
      [-6, -8, 13],
      [-3, -10, 9],
      [2, -9, 5],
      [-8, -5, 12],
    ])
      f.cap(hx + a, y + b, hx + a - 5, y + b + l, 1.9, 0.8, WEED);
    f.ell(hx - 0.6, y - 2, 7.4, 8, R, { b: 0.05 });
    f.poly(
      [
        [hx - 4, y + 2],
        [hx + 7, y + 1],
        [hx + 7, y + 9],
        [hx, y + 10],
      ],
      R,
      { b: -0.04 },
    );
    f.cap(hx + 5, y - 2, hx + 14, y + 6, 2.6, 1.8, R, { b: 0.12 });
    f.dots(hx - 3, y - 5, ['kkkk.kkk', 'kkek.kek', '.kkk.kkk'], { k: R[0], e: '#ffd040' });
    f.dots(hx + 0, y + 6, ['kkkkkkk', 'b.b.b.b'], { k: R[0], b: BONE[5] });
    reach(-1, 0.04);
    return { ...A, head: y, hx };
  },
  /** Old Marrow: a troll that has grown for a hundred years on whatever came down the shaft, with the antlers and the bones of it. */
  marrow(f) {
    const A = stance('human', { leg: 20, body: 29, w: 1.62 }),
      R = HOAR,
      { x, sh, hip, foot } = A,
      hx = MID + 5,
      y = sh + 1;
    for (const [s, b] of [
      [1, -0.24],
      [-1, -0.04],
    ]) {
      f.cap(x(s * 5), hip - 2, x(s * 6.4) + 2, foot - 10, 6.4, 4.4, R, { b });
      f.cap(x(s * 6.4) + 2, foot - 10, x(s * 6), foot - 3, 4.2, 3.6, R, { b });
      f.ell(x(s * 6) + 3, foot - 2, 7.4, 3.2, R, { b, clip: (p, q) => q < foot });
      for (const d of [5, 8]) f.box(x(s * 6) + d, foot - 2, 2, 2, BONE[4]);
    }
    const reach = (s, b) => {
      const e = [x(s * 14), sh + 18],
        h = [x(s * 13) + 1, sh + 36];
      f.cap(x(s * 9), sh + 5, ...e, 6.4, 4.8, R, { b });
      f.cap(...e, ...h, 4.8, 4, R, { b });
      f.ell(...h, 5.6, 5, R, { b });
      for (const d of [-4, 0, 4]) f.cap(h[0] + d, h[1] + 3, h[0] + d + 1, h[1] + 9, 1.4, 0.6, BONE, { b });
      for (const d of [6, 11, 16])
        f.cap(x(s * (10 + d * 0.2)) - s * 1, sh + d, x(s * (10 + d * 0.2)) - s * 3, sh + d + 5, 1.6, 0.6, MANE, { b });
    };
    reach(1, -0.18);
    // A hump of fur behind the head
    f.ell(x(-2), sh + 3, 21, 13, MANE, { b: -0.08 });
    for (let i = -5; i < 5; i++)
      f.cap(x(i * 2.2 - 2), sh - 7 + i * i * 0.3, x(i * 2.4 - 3), sh - 13 + i * i * 0.5, 2, 0.6, MANE, { b: 0.05 });
    f.ell(x(-0.4), sh + 14, 17, 15.4, R);
    f.ell(x(0), sh + 20, 14, 11, R, { b: 0.1, line: false });
    f.box(x(0), sh + 24, 2, 2, R[1]);
    // The scars of everybody who has tried
    for (const [a, b] of [
      [-6, 10],
      [3, 18],
      [-3, 25],
    ])
      f.dots(x(a), sh + b, ['s....', '.ss..', '...ss'], { s: R[5] });
    skirt(f, A, RAG, { long: 8, rag: 4, wide: 9 });
    for (const a of [-6, -2, 2, 6]) {
      f.ell(x(a), hip + 1, 3, 2.8, BONE);
      f.dots(x(a) - 1, hip, ['k.k', '.k.'], { k: BONE[0] });
    }
    for (const s of [-1, 1]) {
      const b = s > 0 ? -0.12 : 0.05,
        X = hx + s * 5;
      f.cap(X, y - 7, X + s * 9, y - 14, 2.2, 1.8, BONE, { b });
      f.cap(X + s * 9, y - 14, X + s * 11, y - 24, 1.8, 0.8, BONE, { b });
      f.cap(X + s * 5, y - 11, X + s * 4, y - 20, 1.5, 0.6, BONE, { b });
      f.cap(X + s * 9.6, y - 16, X + s * 16, y - 19, 1.4, 0.6, BONE, { b });
    }
    f.ell(hx, y - 1, 10, 9.4, R, { b: 0.08 });
    f.poly(
      [
        [hx - 8, y + 3],
        [hx + 11, y + 2],
        [hx + 11, y + 11],
        [hx + 6, y + 14],
        [hx - 4, y + 14],
      ],
      R,
      { b: -0.02 },
    );
    f.cap(hx + 4, y, hx + 11, y + 4, 3, 2.6, R, { b: 0.14 });
    f.dots(hx - 6, y - 4, ['kkkk...kkkk', 'kkkkk.kkkkk', '.keek.keek.', '..kk...kk..'], { k: R[0], e: '#ff5038' });
    f.dots(hx - 5, y + 7, ['kkkkkkkkkkkkk', 'kbkbkkbkbkkbk', '.b.b..b.b..b.'], { k: R[0], b: BONE[5] });
    for (const a of [-4, 8]) f.cap(hx + a, y + 11, hx + a - 0.6, y + 4, 1.7, 0.7, BONE, { b: 0.1 });
    reach(-1, 0.05);
    return { ...A, head: y, hx };
  },
  /** A clear block that fills a passage, with what it has found there. */
  cube(f) {
    const R = SLIME,
      [a, b, c, d] = [MID - 25, MID + 25, 33, GROUND - 0.4];
    f.poly(
      [
        [a, c + 7],
        [a + 9, c],
        [b, c],
        [b, d - 8],
        [b - 8, d],
        [a, d],
      ],
      R,
      { round: 0.5, b: -0.26 },
    );
    // Its front side.
    f.poly(
      [
        [a + 1, c + 8],
        [b - 9, c + 8],
        [b - 9, d - 1],
        [a + 1, d - 1],
      ],
      R,
      { round: 0.35, b: -0.02, line: false },
    );
    f.box(a + 2, c + 7, 40, 1, R[5]);
    f.box(b - 9, c + 8, 1, 39, R[5]);
    const X = MID - 6;
    f.ell(X, 53, 7.4, 7, DROWNED, { line: false });
    f.poly(
      [
        [X - 4, 57],
        [X + 5, 57],
        [X + 4, 63],
        [X - 3, 63],
      ],
      DROWNED,
      { line: false },
    );
    f.dots(X - 5, 51, ['.kkk..kkk.', '.kkk..kkk.', '..k....k..', '....kk....', '..........', '.k.k.k.k..', '.k.k.k.k..'], { k: R[1] });
    for (const [p, q, r, s] of [
      [-15, 68, -5, 73],
      [2, 71, 10, 66],
      [-13, 76, 3, 77],
    ]) {
      f.cap(MID + p, q, MID + r, s, 1.3, 1.3, DROWNED, { line: false });
      for (const [u, v] of [
        [p, q],
        [r, s],
      ])
        f.ell(MID + u, v, 2, 2, DROWNED, { line: false });
    }
    f.cap(MID + 9, 47, MID + 9, 61, 1.2, 0.6, IRON, { line: false });
    f.cap(MID + 6, 48, MID + 12, 48, 0.8, 0.8, IRON, { line: false });
    f.ell(MID - 17, 60, 1.8, 1.8, ramp('f4c458', 'a06c24'), { line: false });
    for (const [p, q] of [
      [-21, 44],
      [12, 55],
      [-19, 72],
      [5, 45],
      [18, 40],
      [19, 62],
    ])
      f.dots(MID + p, q, ['.w.', 'w.w', '.w.'], { w: R[5] });
    f.dots(a + 4, c + 11, ['www', 'ww.', 'w..', 'w..'], { w: '#f0fff4' });
    return { head: 53, hx: X, sh: 62 };
  },
  /** The outline of somebody, without the somebody. */
  shadow(f) {
    const A = stance('human', { leg: 20, body: 16 }),
      R = GLOOM,
      { x, sh } = A,
      y = A.head;
    f.poly(
      [
        [x(-9), sh],
        [x(9), sh],
        [x(10), sh + 14],
        [x(15), 70],
        [x(12), 72],
        [x(14), 81],
        [x(8), 75],
        [x(5), 82],
        [x(0), 74],
        [x(-5), 82],
        [x(-8), 74],
        [x(-16), 80],
        [x(-12), 68],
        [x(-10), sh + 12],
      ],
      R,
      { folds: 2.4, b: -0.12, lean: 0.12 },
    );
    const reach = (s, h, b) => {
      const e = [x(s * 13), sh + 3];
      f.cap(x(s * 7), sh + 3, ...e, 3.2, 2.6, R, { b });
      f.cap(...e, ...h, 2.6, 1.5, R, { b });
      for (const d of [-0.7, -0.1, 0.5]) f.cap(...h, h[0] + s * 7 * cos(d), h[1] - 3 + 8 * sin(d), 1, 0.4, R, { b });
    };
    reach(1, [x(19), sh - 5], -0.12);
    reach(-1, [x(-17), sh + 11], 0.02);
    f.cap(x(0), sh - 4, x(0), sh + 2, 3.6, 6, R, { b: -0.1 });
    f.ell(MID, y, 8, 9.4, R);
    // It frays at the edges.
    for (const [a, b, l] of [
      [-6, -8, 6],
      [-1, -10, 8],
      [4, -8, 5],
    ])
      f.cap(MID + a, y + b + 2, MID + a - 3, y + b - l + 2, 1.8, 0.5, R);
    f.dots(MID - 5, y - 2, ['ww....ww.', '.www.www.', '..ww.ww..'], { w: '#d8e4ff' });
    return A;
  },
};
