// Everything that the party fights, and the bell and the chest, built from the same parts as people (see figures.js and model.js).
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
  cloak,
  pauldron,
  collar,
  face,
  beard,
  hood,
  flameAt,
  plate,
  hairBack,
} from './figures.js';
import { hold } from './arms.js';
import { WILD } from './wild.js';
import { SMELTED } from './smelted.js';

const { sin, round, cos } = Math,
  MID = 40,
  INK = '#0c0912',
  EMBER = '#ff6a3c',
  COLD = '#8ae8ff';
const BONE = ramp('ede3c4', 'a08e74'),
  OLD = ramp('d8ccb0', '86745c'),
  VOID = ramp('2a2032', '160f1e'),
  STONE = ramp('a8a0a8', '5c5464'),
  IRON = ramp('b4bcc8', '4a5064', '7c8496'),
  RUST = ramp('d8c8b4', '5c4638', '94806c'),
  ROT = ramp('9cb87c', '55704e'),
  RAG = ramp('9a5a3c', '56301f'),
  SLAG = ramp('6c5c60', '3a2e34'),
  LAVA = ramp('ffb040', 'd8441c'),
  CORE = ramp('fff0a0', 'ff9a30'),
  BRONZE = ramp('d89a50', '7c4c26'),
  WAX = ramp('f2dfa8', 'b8925a'),
  ICE = ramp('c8f0f8', '5c98b8'),
  WOOD = ramp('a06a3c', '5c3820'),
  GOLD = ramp('f4c458', 'a06c24');
const HABIT = ramp('8c6242', '4a3020');
const thing = (w = 88, h = 92) => new Model(w, h);

// ---------- bones
const bone = (f, a, b, c, d, r, R, o) => {
  f.cap(a, b, c, d, r, r * 0.9, R, o);
  f.ell(a, b, r + 0.7, r + 0.5, R, { ...o, line: false });
  f.ell(c, d, r + 0.6, r + 0.4, R, { ...o, line: false });
};
export function skull(f, x, y, R = BONE, { glow = EMBER, crack = 1, jaw = 0 } = {}) {
  f.poly(
    [
      [x - 4.4, y + 6 + jaw],
      [x + 6, y + 6 + jaw],
      [x + 5.6, y + 10 + jaw],
      [x + 3.8, y + 11.6 + jaw],
      [x - 2, y + 11.6 + jaw],
      [x - 4, y + 9.8 + jaw],
    ],
    R,
    { round: 0.7, b: -0.08 },
  );
  f.ell(x - 0.2, y, 8.2, 7.9, R, { b: 0.06 });
  f.dots(
    x - 5,
    y - 1,
    [
      '.kkk....kkk.',
      'kkkkk..kkkkk',
      'kkgkk..kkgkk',
      'kkkkk..kkkkk',
      '.kkk.kk.kkk.',
      'c....kk....c',
      '.c........c.',
      '.kbkbkbkbkk.',
      '..akakakak..',
      '..kkkkkkkk..',
      '..bkbkbkbc..',
    ].slice(0, 11),
    { k: R[0], g: glow, b: R[4], a: R[5], c: R[2] },
  );
  if (crack) f.dots(x + 3, y - 7, ['k..', '.k.', 'kk.', '..k', '.k.'], { k: R[1] });
}
function ribs(f, x, y, R) {
  f.ell(x, y, 6.8, 5.8, VOID, { b: -0.6 });
  f.dots(
    x - 7,
    y - 5,
    [
      '..aabbbaabbba..',
      '.ab....ba...bb.',
      'ab.abbabbabb.ba',
      'b.b....ba...b.c',
      '.b.abbabbabb.c.',
      'b.b....bc...b.c',
      '.b..bbacbbb..c.',
      '...b...bc...c..',
      '....bbccbcc....',
    ],
    { a: R[5], b: R[4], c: R[2] },
  );
}
function bones(f, A, R, { rags = null, chest = true } = {}) {
  const { x, sh, hip, foot, leg } = A,
    knee = foot - leg * 0.5;
  for (const [a, k, b] of [
    [4.6, 6.2, -0.25],
    [-4.2, -5.6, 0],
  ]) {
    bone(f, x(a), hip, x(k), knee, 1.6, R, { b });
    bone(f, x(k), knee + 1, x(k) + 0.4, foot - 3, 1.4, R, { b });
    f.ell(x(k) + 2.2, foot - 1, 4, 1.9, R, { b, clip: (X, Y) => Y < foot });
    f.dots(x(k) + 3, foot - 2, ['k.k'], { k: R[1] });
  }
  for (const y of [sh + 9, sh + 11.4]) f.ell(x(0), y, 1.9, 1.4, R, { b: -0.1 });
  f.ell(x(0), hip - 0.6, 6.2, 2.9, R);
  f.cap(x(0), sh - 5, x(0), sh, 1.7, 1.7, R, { b: -0.3 });
  if (chest) {
    ribs(f, x(0), sh + 4, R);
    for (const [s, b] of [
      [1, -0.1],
      [-1, 0.1],
    ])
      f.ell(x(s * 7.6), sh + 0.8, 2.6, 2.2, R, { b });
  }
  if (rags) {
    f.poly(
      [
        [x(-6.6), hip - 2],
        [x(6.6), hip - 2],
        [x(9), hip + 5],
        [x(7.6), hip + 9.6],
        [x(5.4), hip + 6],
        [x(3.4), hip + 10.4],
        [x(1), hip + 6.2],
        [x(-1.6), hip + 10.8],
        [x(-3.6), hip + 7],
        [x(-6.4), hip + 9.8],
        [x(-8.6), hip + 5],
      ],
      rags,
      { folds: 2.3 },
    );
  }
}
const claw = (f, x, y, R, s = 1) =>
  f.dots(x - 2, y - 1, s > 0 ? ['.bbb.', 'bbabb', 'b.b.b', 'c.c.c', 'c.c..'] : ['.bbb.', 'bbabb', 'b.b.b', 'c.c.c', '..c.c'], {
    a: R[5],
    b: R[4],
    c: R[2],
  });
const thin = (f, A, side, to, R, o = {}) => {
  const s = [A.x(side * 7.8), A.sh + 2],
    e = side < 0 ? [Math.min(s[0], to[0]) - 2.4, (s[1] + to[1]) / 2] : [(s[0] + to[0]) / 2, Math.max(s[1], to[1]) + 1];
  bone(f, ...s, ...e, 1.5, R, o);
  bone(f, ...e, ...to, 1.3, R, o);
};

/** One of the dead who has no quarrel with anybody: both hands are empty, unless `held` puts something into the one on the right. */
function unarmed(f, rags, R, crack, held) {
  const A = stance(),
    to = held ? [A.x(13), A.sh + 8] : [A.x(11), A.sh + 13];
  bones(f, A, R, { rags });
  // Without the embers in the eyes of those who fight.
  skull(f, MID, A.head - 1.6, R, { crack, glow: '#ffe0a0' });
  thin(f, A, 1, to, R, { b: -0.1 });
  thin(f, A, -1, [A.x(-11), A.sh + 13], R);
  claw(f, A.x(-11), A.sh + 14, R);
  if (!held) claw(f, to[0], to[1] + 1, R, -1);
  else {
    held(f, to[0] + 1, to[1] - 5);
    f.dots(to[0] - 3, to[1] - 1, ['b.....b.b', 'bbbbbbbbb', '.cbbbbbc.', '...ccc...'], { b: R[4], c: R[2] });
  }
  return A;
}
/** Two dice from which the spots have worn off. */
const blanks = (f, x, y) => {
  for (const [a, b] of [
    [-4, 0],
    [1, -1],
  ]) {
    f.box(x + a - 1, y + b - 1, 6, 6, INK);
    f.box(x + a, y + b, 4, 4, '#e8e0cc').box(x + a, y + b, 4, 1, '#fffaf0');
    f.box(x + a + 3, y + b + 1, 1, 3, '#a89c88');
  }
};
/**
 * One of the two at dice, close by, for the picture beside the words: the middle of the skull is at (x, y), and `s` is the side it looks to, 1 or -1. The arms are
 * painted apart, because they lie on the table that hides the rest.
 */
export function gambler(f, x, y, s, { rags = null, crack = false } = {}) {
  const R = s > 0 ? BONE : OLD,
    X = a => x + a * s,
    dark = (a, b, rx, ry) => f.ell(X(a), y + b, rx, ry, VOID, { b: -1.4, line: false }),
    top = y + 19;
  // The trunk: what is behind the ribs, the spine, and four pairs of ribs that hang from it.
  f.ell(X(-5), top + 8, 10, 11, VOID, { b: -1.2 });
  f.cap(X(-4), y + 9, X(-6), top + 20, 2, 2.2, R, { b: -0.25 });
  for (let i = 0; i < 5; i++) {
    const b = top + 2 + i * 4,
      w = [8, 9.6, 10, 9.4, 8][i];
    for (const [d, l] of [
      [-1, -0.1],
      [1, 0.05],
    ])
      f.cap(X(-5), b - 1, X(-5 + d * w * 0.75), b - 0.4, 1.1, 1.1, R, { b: l, line: false }).cap(
        X(-5 + d * w * 0.75),
        b - 0.4,
        X(-5 + d * w),
        b + 2.4,
        1.1,
        0.9,
        R,
        { b: l, line: false },
      );
  }
  f.cap(X(-4), top + 1, X(-4), top + 13, 1.5, 1.2, R);
  for (const d of [-1, 1]) f.cap(X(-4), top, X(-5 + d * 11), top - 1, 1.4, 1.8, R);
  if (rags)
    f.poly(
      [
        [X(-15), top - 1],
        [X(-8), top - 6],
        [X(3), top - 5],
        [X(8), top],
        [X(4), top + 5],
        [X(1), top + 3],
        [X(-3), top + 8],
        [X(-7), top + 4],
        [X(-12), top + 7],
      ],
      ramp(...rags),
      { folds: 1.6 },
    );
  // The jaw hangs a little open under the skull, which is turned to the other one.
  f.poly(
    [
      [X(-2), y + 7],
      [X(1), y + 10.6],
      [X(8.6), y + 11],
      [X(9), y + 14],
      [X(6.4), y + 16],
      [X(0.4), y + 15],
      [X(-3.6), y + 10.4],
    ],
    R,
    { b: -0.12 },
  );
  f.ell(X(-1.6), y - 1, 11.4, 10.2, R, { b: 0.05 });
  f.poly(
    [
      [X(-1), y + 2],
      [X(9.4), y],
      [X(10.4), y + 5],
      [X(9), y + 10],
      [X(1), y + 10],
      [X(-2), y + 6],
    ],
    R,
    { line: false, round: 0.5, b: 0.04 },
  );
  // The hollow of the temple, the brow, the cheekbone.
  f.ell(X(-4.4), y + 3.4, 2.6, 2.4, R, { b: -0.45, line: false, top: 2 });
  f.cap(X(0), y - 2.2, X(9.4), y - 2.6, 1.1, 1, R, { b: 0.25, line: false });
  dark(3.2, 1.8, 3.1, 3);
  dark(9, 1.4, 1.5, 2.6);
  f.cap(X(-2.4), y + 5.6, X(4), y + 6, 0.9, 0.9, R, { b: 0.3, line: false });
  dark(6.9, 5.4, 1.1, 1.7);
  f.box(X(3.6) - 0.5, y + 2, 1, 1, '#ffb050');
  f.box(X(9.2) - 0.5, y + 2, 1, 1, '#ffb050');
  for (let i = 0; i < 8; i++) {
    const a = Math.floor(X(1.4 + i));
    f.box(a, y + 8, 1, 3, i % 2 ? R[1] : R[5]);
    f.box(a, y + 11, 1, 1, R[0]);
    f.box(a, y + 12, 1, 2, i % 2 ? R[1] : R[4]);
  }
  if (crack) f.dots(X(-6), y - 10, ['.k..', '..k.', '.kk.', 'k...', '.k..'], { k: R[1] });
  return { shoulder: [X(-15.4), top], far: [X(5.6), top] };
}
/** An arm of theirs, from the shoulder over the elbow to the hand. `fingers` are drawn from left to right as they are. */
export function gamblerArm(f, a, e, h, fingers, s) {
  const R = s > 0 ? BONE : OLD;
  f.ell(...a, 2.8, 2.6, R);
  f.cap(...a, ...e, 1.7, 1.5, R);
  f.ell(...e, 2, 1.9, R);
  f.cap(e[0], e[1] - 0.8, h[0], h[1] - 0.8, 1.2, 1.1, R).cap(e[0], e[1] + 1, h[0], h[1] + 1, 1, 0.9, R, { b: -0.15, line: false });
  f.ell(...h, 2.8, 2.2, R);
  for (const [x, y] of fingers) f.cap(...h, h[0] + x, h[1] + y, 0.9, 0.7, R, { line: false });
}

/** The small bell over a door. */
function tollingBell(f, R) {
  const X = MID;
  f.ell(X, 80, 2.6, 2.6, R);
  f.ell(X, 59, 2.4, 2, R);
  f.poly(
    [
      [X - 4, 60],
      [X + 4, 60],
      [X + 6, 66],
      [X + 6.4, 72],
      [X + 9, 78],
      [X - 9, 78],
      [X - 6.4, 72],
      [X - 6, 66],
    ],
    R,
  );
  f.poly(
    [
      [X - 9, 76],
      [X + 9, 76],
      [X + 10, 80],
      [X - 10, 80],
    ],
    R,
    { b: 0.1 },
  );
  f.box(X - 6, 70, 12, 1, R[1]);
  f.box(X - 4, 63, 2, 10, R[5]);
}

/** One of the librarians without what is in the hand: a brown habit with a rope, a ring of hair round a bald skull, and glasses. */
function habit(f, A, P, cowl = HABIT) {
  const { x, sh, hip } = A,
    y = A.head - 1.6;
  arm(f, A, 1, [A.hand[0] - 2, A.hand[1]], HABIT, { b: -0.12, r: 3.6 });
  gown(f, A, HABIT, { folds: 2.6 });
  trunk(f, A, HABIT, { folds: 1.3 });
  belt(f, A, WAX, WAX);
  for (const [d, n] of [
    [4, 15],
    [6, 11],
  ])
    f.cap(x(d), hip - 2, x(d), hip - 2 + n, 0.9, 0.9, WAX, { line: false });
  arm(f, A, -1, [x(-11), sh + 13], HABIT, { r: 3.6 });
  claw(f, x(-11), sh + 14, OLD);
  collar(f, A, cowl, 10, 7, { folds: 1.5 });
  f.ell(MID - 0.4, y - 0.6, 9.6, 5.6, RAG);
  skull(f, MID, y, OLD, { glow: COLD, crack: 0 });
  for (const d of [-1, 1]) f.ell(MID + d * 8, y - 0.6, 2, 3.4, RAG);
  const glass = '.yyyyy..yyyyy.',
    side = 'y.....yy.....y';
  f.dots(MID - 6, y - 2, [glass, side, side, side, side, side, glass], { y: GOLD[4] });
}
// ---------- the dead of Vessen, who are nobody to fight
const PALE = ramp('a8c0a0', '4c6454'),
  STRAW = ramp('d8b878', '806034'),
  LINEN = ramp('d8ccb4', '7c7064');
/** Somebody from the town in a coat, a shirt and an apron. `to` is where the hands are, the left one of the picture first. */
function townsman(f, P, { coat, apron = LINEN, hair = ramp('5a483c', '2a201c'), whiskers = 5, to = null } = {}) {
  const A = stance('human', { leg: 17, body: 14 }),
    C = colours(P),
    { x, sh, hip } = A,
    y = A.head;
  legs(f, A, C, { cloth: ramp('5c5650', '2c2830') });
  trunk(f, A, coat, { folds: 1.4 });
  skirt(f, A, coat, { wide: 10, long: 9, folds: 1.8 });
  f.poly(
    [
      [x(-4), sh + 1],
      [x(4), sh + 1],
      [x(5), hip],
      [x(6), hip + 9],
      [x(-6), hip + 9],
      [x(-5), hip],
    ],
    apron,
    { folds: 1.2 },
  );
  belt(f, A, C.leather, GOLD);
  const [L, R] = to || [
    [x(-4), hip - 1],
    [x(4), hip - 1],
  ];
  arm(f, A, 1, R, coat, { b: -0.1 });
  arm(f, A, -1, L, coat);
  for (const q of [R, L]) f.ell(...q, 2.6, 2.5, PALE);
  face(f, MID, y, { ...C, skin: PALE, hair }, { iris: '#a8ffdc', old: 1, brow: hair });
  if (whiskers) beard(f, MID, y, hair, { long: whiskers });
  f.ell(MID - 0.4, y - 5, 8, 6, hair, { clip: (X, Y) => Y < y - 4 || (X < MID - 5.6 && Y < y + 1) });
  return A;
}
/** A woman from the town in a long dress, an apron and a headscarf. */
function townswoman(f, P, { dress, scarf = ramp('b0705a', '5a3028') } = {}) {
  const A = stance('human', { leg: 17, body: 13 }),
    { x, hip } = A,
    y = A.head;
  gown(f, A, dress, { wide: 11.5 });
  trunk(f, A, dress, { wide: 7.6, folds: 1.3 });
  f.poly(
    [
      [x(-4.4), hip - 3],
      [x(4.4), hip - 3],
      [x(7), hip + 12],
      [x(-7), hip + 12],
    ],
    LINEN,
    { folds: 1.3 },
  );
  for (const s of [1, -1]) {
    arm(f, A, s, [x(s * 2.4), hip - 2], dress, { b: s > 0 ? -0.1 : 0 });
    f.ell(x(s * 2.2), hip - 2, 2.5, 2.4, PALE);
  }
  f.ell(MID, y - 0.6, 9, 9.6, scarf);
  f.poly(
    [
      [MID - 4, y + 6],
      [MID + 4, y + 6],
      [MID + 6, y + 13],
      [MID, y + 11],
      [MID - 6, y + 13],
    ],
    scarf,
    { b: -0.06 },
  );
  face(f, MID, y + 1, { ...colours(P), skin: PALE, hair: ramp('8a847c', '4a4644') }, { iris: '#a8ffdc', wide: 5.8 });
  return A;
}
/** A dead monk in the habit of the abbey, with his face in the shadow of the cowl. */
function brother(f, to) {
  const A = stance('human', { leg: 17 }),
    { x, sh } = A;
  gown(f, A, HABIT, { wide: 11.5 });
  trunk(f, A, HABIT, { folds: 1.3 });
  belt(f, A, ramp('d0b888', '7c6444'), ramp('d0b888', '7c6444'));
  collar(f, A, HABIT, 9, 5, { b: 0.1, folds: 1.3 });
  hood(f, MID, A.head, HABIT);
  for (const s of [1, -1]) {
    const q = [x(s * to[0]), sh + to[1]];
    arm(f, A, s, q, HABIT, { r: 3.4, b: s > 0 ? -0.1 : 0 });
    f.ell(...q, 2.6, 2.5, PALE);
  }
  return A;
}
/** One of two who pull at the same thing. Both hands hold on to what is at the right, so the other one is drawn the other way round. */
function pulling(f, rags, R, crack) {
  const A = stance(),
    hands = [
      [A.x(13), A.sh + 3],
      [A.x(12.5), A.sh + 11],
    ];
  bones(f, A, R, { rags });
  skull(f, MID + 1.5, A.head - 1.6, R, { crack, glow: '#ffe0a0' });
  // The arm from the far side lies across the ribs.
  bone(f, A.x(-7.8), A.sh + 2, A.x(-1), A.sh + 11.5, 1.5, R);
  bone(f, A.x(-1), A.sh + 11.5, ...hands[1], 1.3, R);
  thin(f, A, 1, hands[0], R);
  for (const [x, y] of hands) f.dots(x - 2, y - 2, ['.bbb.', 'bbbbb', 'cbbbb', 'bbbbc', '.ccc.'], { b: R[4], c: R[2] });
  return A;
}
const FOES = {
  ...WILD,
  ...SMELTED,
  harl: f => pulling(f, RAG, BONE, 1),
  dunstan: f => pulling(f, ROT, OLD, 0),
  idle: f => unarmed(f, RAG, BONE, 1),
  bench: f => unarmed(f, ROT, OLD, 0),
  dicer: f => unarmed(f, RAG, BONE, 1, blanks),
  skel(f, P) {
    const A = stance(),
      R = BONE;
    thin(f, A, 1, A.hand, R, { b: -0.1 });
    bones(f, A, R, { rags: RAG });
    belt(f, A, colours(P).leather, GOLD, 7);
    thin(f, A, -1, [A.x(-11), A.sh + 13], R);
    claw(f, A.x(-11), A.sh + 14, R);
    skull(f, MID, A.head - 1.6, R);
    hold(f, 'sword', ...A.hand, { ...P, 1: 'd8d0c4', 2: 'a08e80', 3: '5c4a40', 6: 'c08a3c' });
    f.box(A.hand[0] - 1, A.hand[1] - 20, 2, 2, '#8a4a2c');
    f.box(A.hand[0], A.hand[1] - 12, 2, 1, '#8a4a2c');
    f.cut(A.hand[0] + 1, A.hand[1] - 25, 2, 2);
    f.dots(A.hand[0] - 2, A.hand[1] - 2, ['bbbb', 'cccc', 'bbbb', 'cccc'], { b: R[4], c: R[1] });
    return A;
  },
  archer(f, P) {
    const A = stance(),
      R = OLD,
      C = colours(P),
      { x, sh } = A;
    cloak(f, A, C.green, { rag: 1.4, b: -0.1 });
    f.cap(x(-11), sh - 5, x(-7), sh + 9, 3, 2.6, C.leather);
    f.dots(x(-14), sh - 11, ['w.w.w', 'wrwrw', 'w.w.w', 'l.l.l', 'l.l.l'], { w: '#ece2c4', r: '#c83a3a', l: '#96623a' });
    bones(f, A, R, { rags: C.green });
    belt(f, A, C.leather, GOLD, 7);
    skull(f, MID, A.head - 0.8, R, { crack: 0 });
    f.poly(
      [
        [MID - 9.6, A.head + 9],
        [MID - 10.4, A.head - 3],
        [MID - 6, A.head - 12],
        [MID + 2, A.head - 12.6],
        [MID + 9, A.head - 8],
        [MID + 9.4, A.head - 2],
        [MID + 5, A.head - 5.4],
        [MID - 3.6, A.head - 5],
        [MID - 6, A.head + 9],
      ],
      C.green,
      { round: 0.85 },
    );
    collar(f, A, C.green, 9.4, 5, { folds: 1.4 });
    hold(f, 'bow', x(17), sh + 9, P);
    f.cap(x(-1), sh + 9, x(22), sh + 9, 0.8, 0.8, WOOD);
    f.poly(
      [
        [x(22), sh + 6.6],
        [x(28), sh + 9],
        [x(22), sh + 11.4],
      ],
      IRON,
    );
    thin(f, A, 1, [x(16), sh + 9], R, { b: 0.06 });
    thin(f, A, -1, [x(1), sh + 9], R);
    f.dots(x(15), sh + 7, ['bbb', 'ccc', 'bbb', 'ccc'], { b: R[4], c: R[1] });
    return A;
  },
  guard(f, P) {
    const A = stance(),
      C = colours(P),
      { x, sh, hip } = A,
      y = A.head;
    cloak(f, A, C.red, { rag: 2 });
    legs(f, A, { ...C, steel: IRON }, { plate: true });
    arm(f, A, 1, [A.hand[0] - 2, A.hand[1]], IRON, { b: -0.1 });
    plate(f, A, { ...C, steel: IRON });
    skirt(f, A, C.red, { long: 9, rag: 1.6 });
    belt(f, A, C.leather, GOLD);
    pauldron(f, A, 1, IRON, -0.1);
    pauldron(f, A, -1, IRON);
    f.ell(MID, y - 0.6, 9, 10, IRON);
    f.poly(
      [
        [MID - 5, y - 3],
        [MID + 8.4, y - 3],
        [MID + 8, y + 2.4],
        [MID - 4.6, y + 2.4],
      ],
      VOID,
      { b: -0.6 },
    );
    for (const d of [-2, 4]) f.box(MID + d, y - 1, 2, 2, EMBER);
    f.poly(
      [
        [MID + 1, y - 4],
        [MID + 3.4, y - 4],
        [MID + 3, y + 8],
        [MID + 1.6, y + 8],
      ],
      IRON,
      { b: 0.2 },
    );
    for (let i = -4; i < 8; i += 3) f.box(MID + i, y + 5, 1, 4, IRON[0]);
    f.cap(MID, y - 10, MID - 9, y - 12, 2.2, 3, C.red);
    f.cap(MID - 9, y - 12, MID - 13, y - 4, 3, 1, C.red);
    hold(f, 'sword', ...A.hand, { ...P, 1: 'e0e4ec', 2: 'a0a8b8', 3: '4a5064' });
    fist(f, A.hand, IRON);
    const X = x(-11),
      Y = sh + 13;
    for (const [k, R] of [
      [0, IRON],
      [1.7, C.red],
    ])
      f.poly(
        [
          [X - 9 + k, Y - 12 + k],
          [X + 9 - k, Y - 12 + k],
          [X + 9 - k, Y + 3],
          [X, Y + 14 - k * 1.3],
          [X - 9 + k, Y + 3],
        ],
        R,
        { round: 0.8 },
      );
    f.poly(
      [
        [X - 1.4, Y - 8],
        [X + 1.6, Y - 8],
        [X + 3.4, Y + 1],
        [X + 5, Y + 3.4],
        [X - 4.8, Y + 3.4],
        [X - 3.2, Y + 1],
      ],
      GOLD,
    );
    f.ell(X, Y + 5, 1.5, 1.5, GOLD);
    void hip;
    return A;
  },
  ghoul(f, P) {
    const A = stance('human', { leg: 15, body: 12 }),
      R = ROT,
      C = colours(P),
      { x, sh, hip, foot } = A,
      hx = MID + 7,
      hy = sh - 2;
    for (const [a, k, b] of [
      [4, 7, -0.2],
      [-5, -4, 0],
    ]) {
      f.cap(x(a), hip, x(k) + 2, hip + 7, 3, 2.3, R, { b });
      f.cap(x(k) + 2, hip + 7, x(k) - 1, foot - 3, 2.2, 1.8, R, { b });
      f.ell(x(k) + 1, foot - 1, 4.8, 2, R, { b, clip: (X, Y) => Y < foot });
      for (const d of [2, 4]) f.box(x(k) + d, foot - 2, 1, 2, BONE[4]);
    }
    f.cap(x(8), sh + 2, x(15), sh + 9, 2.8, 2.2, R, { b: -0.15 });
    f.cap(x(15), sh + 9, x(17), sh + 19, 2.1, 1.7, R, { b: -0.15 });
    f.ell(x(0), sh + 5, 9.4, 9, R, {});
    f.ell(x(-5), sh, 8.4, 6.4, R, { b: 0.06 });
    f.cap(x(1), sh + 8, x(0), hip, 6, 5, R, { line: false });
    for (let i = 0; i < 4; i++) f.box(x(0) + i, sh + 5 + i * 2.4, 6 - i, 1, R[2]);
    skirt(f, A, RAG, { long: 5, rag: 3, wide: 8 });
    f.ell(hx - 1, hy - 5, 7.6, 6.8, R, { b: 0.06 });
    f.poly(
      [
        [hx - 3, hy - 1],
        [hx + 7.6, hy - 2],
        [hx + 6.6, hy + 6],
        [hx - 1, hy + 6],
      ],
      R,
      { b: -0.05 },
    );
    f.dots(
      hx - 4,
      hy - 7,
      [
        'kkk...kkk.',
        'kek...kek.',
        '.k.....k..',
        '....kk....',
        '..........',
        '.kkkkkkkk.',
        '.bkbkbkbk.',
        '.kkkkkkkk.',
        '.kbkbkbkb.',
        '..kkkkkk..',
      ],
      { k: '#1c1a20', e: EMBER, b: BONE[4] },
    );
    f.poly(
      [
        [hx - 7, hy - 4],
        [hx - 13, hy - 8],
        [hx - 8, hy],
      ],
      R,
    );
    for (const [a, b] of [
      [-3, -11],
      [2, -11],
      [-6, -7],
    ])
      f.box(hx + a, hy + b, 2, 1, R[2]);
    f.cap(x(-9), sh + 2, x(-13), sh + 11, 3, 2.4, R);
    f.cap(x(-13), sh + 11, x(-9), sh + 22, 2.4, 1.8, R);
    for (const [a, b] of [
      [-9, 22],
      [17, 19],
    ]) {
      f.ell(x(a), sh + b, 2.6, 2.4, R);
      for (const d of [-2, 0, 2]) f.cap(x(a) + d, sh + b + 2, x(a) + d + 1, sh + b + 6, 0.8, 0.5, BONE, { line: false });
    }
    void C;
    return A;
  },
  sworn(f, P) {
    const A = stance(),
      C = colours(P),
      { x, sh, hip } = A;
    arm(f, A, 1, [A.hand[0] - 2, A.hand[1]], C.red, { b: -0.12, r: 3.4 });
    gown(f, A, C.red, { hem: C.gold });
    trunk(f, A, C.red, { folds: 1.3 });
    f.box(x(0), sh + 2, 2, 24, C.gold[3]);
    belt(f, A, C.gold, C.gold);
    arm(f, A, -1, [x(-11), sh + 13], C.red, { hand: C.skin, r: 3.4 });
    collar(f, A, C.red, 10, 6, { folds: 1.3 });
    void hip;
    f.poly(
      [
        [MID - 9.6, A.head + 9],
        [MID - 9, A.head - 4],
        [MID - 3, A.head - 17],
        [MID + 1, A.head - 19],
        [MID + 7, A.head - 6],
        [MID + 9, A.head + 9],
      ],
      C.red,
      { round: 0.9 },
    );
    f.ell(MID + 1, A.head + 0.6, 6.6, 7, VOID, { b: -0.6 });
    f.poly(
      [
        [MID - 3.6, A.head + 1],
        [MID + 6, A.head + 1],
        [MID + 4.4, A.head + 7],
        [MID - 1.4, A.head + 7],
      ],
      C.skin,
      { b: -0.1 },
    );
    f.dots(MID - 2, A.head - 1, ['ee...ee'], { e: EMBER });
    f.dots(MID - 1, A.head + 5, ['mmmm'], { m: C.skin[1] });
    hold(f, 'mace', ...A.hand, P);
    fist(f, A.hand, C.skin);
    return A;
  },
  // Only for a copy of somebody whose own picture is missing: a figure of dull glass.
  copy(f, P) {
    const A = stance(),
      R = ramp('8fa8a0', '4a5c60');
    gown(f, A, R, { folds: 2 });
    trunk(f, A, R, { folds: 1 });
    arm(f, A, 1, [A.hand[0] - 2, A.hand[1]], R, { b: -0.12 });
    arm(f, A, -1, [A.x(-11), A.sh + 13], R);
    claw(f, ...A.hand, OLD);
    claw(f, A.x(-11), A.sh + 14, OLD);
    collar(f, A, colours(P).white, 9, 5);
    skull(f, MID, A.head - 1, OLD, { glow: COLD, crack: 1 });
    return A;
  },
  friar(f, P) {
    const A = stance();
    habit(f, A, P);
    // The book is as heavy as a mace: red leather with corners of brass.
    const [X, Y] = [A.hand[0] + 1, A.hand[1] - 9];
    f.poly(
      [
        [X - 7, Y - 10],
        [X + 7, Y - 10],
        [X + 7, Y + 10],
        [X - 7, Y + 10],
      ],
      colours(P).red,
      { round: 0.3 },
    );
    f.box(X + 5, Y - 9, 2, 18, BONE[4]);
    f.box(X - 7, Y - 10, 2, 20, colours(P).red[0]);
    for (const a of [-5, 3]) for (const b of [-10, 8]) f.box(X + a, Y + b, 2, 2, GOLD[4]);
    f.box(X - 1, Y - 6, 2, 11, GOLD[4]);
    f.box(X - 3, Y - 3, 6, 2, GOLD[4]);
    claw(f, ...A.hand, OLD);
    return A;
  },
  bard(f, P) {
    const A = stance();
    habit(f, A, P, colours(P).green);
    // The lute, held by its neck like a club.
    const [X, Y] = A.hand;
    f.cap(X, Y + 6, X, Y - 10, 1.6, 1.6, WOOD);
    f.box(X - 3, Y + 5, 6, 2, WOOD[1]);
    f.ell(X, Y - 17, 7, 8.6, ramp('d09a58', '7a4a26'));
    f.ell(X, Y - 15, 2.3, 2.3, VOID, { b: -0.6 });
    for (const d of [-1, 1]) f.box(X + d, Y - 22, 1, 26, BONE[4]);
    f.box(X - 3, Y - 23, 6, 1, WOOD[0]);
    claw(f, ...A.hand, OLD);
    return A;
  },
  prior(f, P) {
    const A = stance('human', { leg: 20, body: 17, w: 1.4 }),
      C = colours(P),
      { x, sh, hip } = A,
      y = A.head - 3;
    cloak(f, A, C.dark, { wide: 13, end: 1, b: 0.1 });
    arm(f, A, 1, [x(13), sh + 17], C.red, { r: 5, b: -0.1 });
    gown(f, A, C.red, { wide: 13, hem: C.gold, folds: 3 });
    trunk(f, A, C.red, { wide: 9 });
    for (const d of [-3, 4]) f.box(x(d), sh + 4, 2, 32, C.gold[3]);
    f.poly(
      [
        [x(-8), hip - 4],
        [x(8), hip - 4],
        [x(8), hip],
        [x(-8), hip],
      ],
      C.gold,
    );
    f.ell(x(0.6), hip - 2, 2.6, 2.6, C.glow);
    arm(f, A, -1, [x(-13), sh + 17], C.red, { r: 5 });
    for (const s of [-13, 13]) {
      f.ell(x(s), sh + 19, 3.4, 3, ROT);
      for (const d of [-3, 0, 3]) f.cap(x(s) + d, sh + 21, x(s) + d, sh + 26, 1, 0.5, BONE);
    }
    f.poly(
      [
        [x(-10), sh - 2],
        [x(10), sh - 2],
        [x(11), sh + 5],
        [x(5), sh + 8],
        [x(0), sh + 11],
        [x(-5), sh + 8],
        [x(-11), sh + 5],
      ],
      C.white,
      { folds: 3 },
    );
    for (let i = -10; i < 11; i += 4) f.box(x(i), sh + 2 + (i & 3), 1, 2, '#2a2032');
    f.ell(x(0), sh + 5, 2.4, 2.4, C.gold);
    f.ell(MID, y, 9.4, 9.6, ROT, { b: 0.06 });
    f.poly(
      [
        [MID - 7, y + 4],
        [MID + 8, y + 4],
        [MID + 6, y + 12],
        [MID - 4, y + 12],
      ],
      ROT,
      { b: -0.05 },
    );
    f.dots(
      MID - 5,
      y - 3,
      [
        'kkk.....kkk',
        'kkkk...kkkk',
        'keek...keek',
        'keek...keek',
        '.kk.....kk.',
        '.....k.....',
        '....kkk....',
        '...........',
        '.kkkkkkkkk.',
        '.kbkbkbkbk.',
        '.kkkkkkkkk.',
        '.kbkbkbkbk.',
        '..kkkkkkk..',
      ],
      { k: '#141018', e: EMBER, b: BONE[4] },
    );
    f.poly(
      [
        [MID - 9.6, y - 5],
        [MID - 10.6, y - 15],
        [MID - 6, y - 10],
        [MID - 3, y - 18],
        [MID, y - 11],
        [MID + 3.6, y - 18],
        [MID + 6, y - 10],
        [MID + 10.6, y - 15],
        [MID + 9.6, y - 5],
      ],
      C.gold,
    );
    for (const d of [-6, 0, 6]) f.ell(MID + d, y - 7, 1.4, 1.4, d ? ramp('e04848', '7a1f2c') : C.glow, { line: false });
    return A;
  },
  chorister(f, P) {
    const A = stance(),
      C = colours(P),
      { x, sh, hip } = A,
      y = A.head;
    legs(f, A, C, { cloth: C.red });
    gown(f, A, C.red);
    f.poly(
      [
        [x(-8), sh],
        [x(8), sh],
        [x(11), hip + 8],
        [x(-11), hip + 8],
      ],
      C.white,
      { folds: 2.6 },
    );
    f.cap(x(-8), sh + 3, x(-12), sh + 10, 4, 4.4, C.white);
    f.cap(x(8), sh + 3, x(13), sh + 10, 4, 4.4, C.white, { b: -0.1 });
    collar(f, A, C.red, 6, 3);
    f.ell(MID, y, 8, 8.8, ROT, { b: 0.06 });
    f.ell(MID - 0.6, y - 4, 9, 7, C.leather, { clip: (X, Y) => Y < y - 5 || X < MID - 6 });
    f.dots(MID - 4, y - 3, ['.kkk..kkk.', 'kkkk.kkkk.', 'kwkk.kwkk.', '.kk...kk..'], { k: '#1a1420', w: '#e8f0d8' });
    f.ell(MID + 1, y + 5, 3, 3.4, ramp('7a2430', '2a0c14'));
    f.box(MID - 1, y + 3, 4, 1, BONE[4]);
    f.poly(
      [
        [x(-11), sh + 9],
        [x(0.6), sh + 11],
        [x(0.6), sh + 20],
        [x(-11), sh + 18],
      ],
      C.red,
    );
    f.poly(
      [
        [x(0.6), sh + 11],
        [x(12), sh + 9],
        [x(12), sh + 18],
        [x(0.6), sh + 20],
      ],
      C.red,
      { b: -0.1 },
    );
    f.poly(
      [
        [x(-9.6), sh + 8],
        [x(0.4), sh + 10],
        [x(0.4), sh + 18],
        [x(-9.6), sh + 16],
      ],
      C.white,
      { round: 0.2 },
    );
    f.poly(
      [
        [x(1), sh + 10],
        [x(11), sh + 8],
        [x(11), sh + 16],
        [x(1), sh + 18],
      ],
      C.white,
      { round: 0.2, b: -0.08 },
    );
    for (const r of [11, 13, 15]) {
      f.box(x(-8), sh + r, 6, 1, '#6c4a54');
      f.box(x(3), sh + r, 6, 1, '#6c4a54');
    }
    for (const s of [-12, 13]) f.ell(x(s), sh + 15, 2.6, 2.6, ROT);
    return A;
  },
  frost(f) {
    const A = stance(),
      R = ICE,
      { x, sh } = A,
      y = A.head;
    f.poly(
      [
        [x(-9), sh],
        [x(9), sh],
        [x(11), sh + 16],
        [x(9), 74],
        [x(11), 81],
        [x(6), 76],
        [x(3), 82],
        [x(0), 75],
        [x(-4), 81],
        [x(-7), 74],
        [x(-12), 78],
        [x(-10), sh + 14],
      ],
      R,
      { folds: 2.8 },
    );
    f.cap(x(8), sh + 3, x(15), sh + 4, 3.4, 3, R, { b: -0.1 });
    f.cap(x(-8), sh + 3, x(-13), sh + 13, 3.4, 2.8, R);
    hood(f, MID, y, R, { tip: 3 });
    for (const d of [-2, 4]) {
      f.box(MID + d, y - 1, 2, 2, COLD);
      f.box(MID + d, y + 1, 1, 1, '#3a88b0');
    }
    for (const [a, b, l] of [
      [14, 3, 1],
      [16, 1, 1],
    ])
      f.poly(
        [
          [x(a) - 1.6, sh + b],
          [x(a) + 1, sh + b - 18 * l],
          [x(a) + 2.4, sh + b],
        ],
        ramp('ffffff', '8accec'),
        { round: 0.9 },
      );
    claw(f, x(-13), sh + 14, ramp('eafcff', '7ab4d0'));
    for (const [a, b] of [
      [-8, 20],
      [5, 26],
      [-2, 30],
      [9, 14],
    ])
      f.dots(x(a), sh + b, ['.w.', 'www', '.w.'], { w: '#eafcff' });
    return A;
  },
  tallow(f) {
    const A = stance('human', { leg: 14 }),
      R = WAX,
      { x, sh } = A,
      y = A.head + 2;
    f.poly(
      [
        [x(-8), sh],
        [x(8), sh],
        [x(10), sh + 12],
        [x(14), 76],
        [x(17), 82],
        [x(-17), 82],
        [x(-13), 75],
        [x(-10), sh + 12],
      ],
      R,
      { folds: 2.2 },
    );
    for (const [a, b, l] of [
      [-12, 70, 9],
      [-5, 64, 14],
      [4, 68, 11],
      [10, 62, 15],
    ])
      f.cap(x(a), b, x(a), b + l - 3, 1.8, 2.6, R, { b: 0.1, clip: (X, Y) => Y < 82 });
    for (const s of [-1, 1]) {
      f.cap(x(s * 8), sh + 3, x(s * 14), sh + 9, 4, 3.4, R, { b: s > 0 ? -0.1 : 0.05 });
      f.cap(x(s * 14), sh + 9, x(s * 13), sh + 17, 3.2, 1.8, R, { b: s > 0 ? -0.1 : 0.05 });
      f.cap(x(s * 16), sh + 12, x(s * 16), sh + 18, 1.2, 1.4, R);
    }
    f.ell(MID, y, 9, 9.6, R, { b: 0.08 });
    f.cap(MID - 8, y - 2, MID - 8.6, y + 6, 1.4, 1.8, R, { b: 0.1 });
    f.cap(MID + 8, y - 4, MID + 8.4, y + 3, 1.2, 1.6, R);
    f.dots(MID - 4, y - 3, ['kkk...kkk', 'kek...kek', 'kkk...kkk', 'k.......k', '.........', '..kkkkk..', '.kkkkkkk.', '..kkkkk..'], {
      k: '#4a2818',
      e: EMBER,
    });
    f.box(MID - 1, y - 12, 2, 4, '#3a2418');
    flameAt(f, MID, y - 11, 0.95);
    return A;
  },
  sexton(f, P) {
    const A = stance(),
      C = colours(P),
      { x, sh, hip } = A,
      y = A.head,
      coat = ramp('6c4c38', '3a2826');
    legs(f, A, C, { cloth: C.dark });
    arm(f, A, 1, [x(14), sh - 2], coat, { r: 3.4 });
    f.poly(
      [
        [x(-8), sh],
        [x(8), sh],
        [x(12), hip + 9],
        [x(-12), hip + 9],
      ],
      coat,
      { folds: 2.2 },
    );
    f.poly(
      [
        [x(-3), sh],
        [x(4), sh],
        [x(3), hip + 6],
        [x(-2), hip + 6],
      ],
      C.white,
      { b: -0.15 },
    );
    f.poly(
      [
        [x(0), sh],
        [x(3), sh],
        [x(2), sh + 9],
        [x(1), sh + 9],
      ],
      C.red,
    );
    belt(f, A, C.leather, GOLD);
    face(f, MID, y, { ...C, skin: ramp('c0b090', '6c6050') }, { iris: EMBER, frown: 1, old: 1, brow: C.beard });
    beard(f, MID, y, C.beard, { long: 11 });
    f.ell(MID, y - 6, 7.4, 6, coat, { clip: (X, Y) => Y < y - 4 });
    f.ell(MID, y - 4.4, 13, 2.8, coat, { b: 0.1 });
    f.poly(
      [
        [MID - 7, y - 8],
        [MID + 7, y - 8],
        [MID + 7, y - 5.6],
        [MID - 7, y - 5.6],
      ],
      C.red,
    );
    const X = x(15),
      Y = sh - 4;
    f.cap(X, Y, X, Y - 4, 1.4, 1.4, WOOD);
    f.poly(
      [
        [X - 2.4, Y - 15],
        [X + 2.4, Y - 15],
        [X + 4, Y - 8],
        [X + 7, Y - 3],
        [X - 7, Y - 3],
        [X - 4, Y - 8],
      ],
      GOLD,
    );
    f.ell(X, Y - 1.6, 1.6, 1.6, GOLD);
    fist(f, [X, Y + 1], ramp('c0b090', '6c6050'));
    arm(f, A, -1, [x(-12), sh + 13], coat, { hand: ramp('c0b090', '6c6050'), r: 3.4 });
    f.cap(x(-13), sh + 8, x(-13), 74, 1.2, 1.2, WOOD);
    f.poly(
      [
        [x(-16.4), 72],
        [x(-9.6), 72],
        [x(-10), 79],
        [x(-13), 82],
        [x(-16), 79],
      ],
      IRON,
    );
    return A;
  },
  wight(f, P) {
    const A = stance(),
      C = colours(P),
      S = { ...C, steel: ramp('a8b0bc', '3a4054', '6c7488') },
      { x, sh, hip } = A,
      y = A.head;
    cloak(f, A, ramp('5c6480', '2c3048'), { wide: 14, end: 1, rag: 2.4, b: -0.1 });
    legs(f, A, S, { plate: true });
    arm(f, A, 1, [A.hand[0] - 2, A.hand[1]], S.steel, { b: -0.1 });
    plate(f, A, S);
    skirt(f, A, ramp('4a5478', '262c48'), { long: 9, rag: 3 });
    belt(f, A, C.dark, GOLD);
    pauldron(f, A, 1, S.steel, -0.1);
    arm(f, A, -1, [x(-12), sh + 13], S.steel, { hand: S.steel });
    pauldron(f, A, -1, S.steel);
    void hip;
    skull(f, MID, y, ramp('c0c8cc', '68707c'), { glow: COLD, crack: 0 });
    f.poly(
      [
        [MID - 9, y - 4],
        [MID - 10, y - 13],
        [MID - 5, y - 8],
        [MID - 1, y - 15],
        [MID + 3, y - 8],
        [MID + 9, y - 13],
        [MID + 8.4, y - 4],
      ],
      GOLD,
    );
    f.ell(MID, y - 5.6, 1.5, 1.5, ramp('8ae8ff', '2c78a8'), { line: false });
    f.poly(
      [
        [MID - 8, y - 3],
        [MID - 5.4, y - 3],
        [MID - 6, y + 12],
        [MID - 10, y + 13],
      ],
      ramp('d8dce4', '888ea0'),
      { folds: 1 },
    );
    hold(f, 'sword', ...A.hand, { ...P, 1: 'c8f4ff', 2: '58c8f8', 3: '2468a8' });
    fist(f, A.hand, S.steel);
    return A;
  },
  rat(f) {
    const F = ramp('7c6a60', '3c3030'),
      P = ramp('d89a98', '8c5658'),
      X = MID - 2,
      y = 72;
    let p = [X - 14, y + 4];
    for (let i = 1; i <= 9; i++) {
      const q = [X - 14 - i * 1.7, y + 4 - i * 0.3 - sin(i * 0.8) * 3.4];
      f.cap(...p, ...q, 1.5 - i * 0.08, 1.4 - i * 0.08, P, { line: i < 9 });
      p = q;
    }
    for (const a of [-8, 9]) f.ell(X + a + 2, 81, 4, 1.7, P, { b: -0.2, clip: (p, q) => q < 82 });
    f.ell(X - 4, y + 1, 13, 9.4, F);
    f.ell(X + 7, y + 1, 9, 7.6, F, { b: 0.04 });
    f.poly(
      [
        [X - 14, y - 5],
        [X - 9, y - 11],
        [X - 7, y - 7],
        [X - 2, y - 11],
        [X, y - 7],
        [X + 5, y - 9],
        [X + 6, y - 4],
      ],
      F,
      { b: -0.1, folds: 2 },
    );
    const hx = X + 17,
      hy = y - 2;
    f.ell(hx - 5, hy - 7, 4, 4.4, F, { b: -0.15 });
    f.ell(hx - 5, hy - 7, 2.2, 2.6, P, { line: false });
    f.ell(hx, hy, 7.4, 6, F, { b: 0.06 });
    f.poly(
      [
        [hx + 2, hy - 4],
        [hx + 12, hy + 1],
        [hx + 11, hy + 4],
        [hx + 2, hy + 5],
      ],
      F,
      { b: 0.04 },
    );
    f.ell(hx - 2, hy - 8, 4, 4.6, F);
    f.ell(hx - 1.6, hy - 7.6, 2.2, 2.8, P, { line: false });
    f.ell(hx + 12, hy + 1.6, 1.8, 1.6, P);
    f.dots(hx + 2, hy - 3, ['kkk', 'kek', 'kkk'], { k: F[0], e: EMBER });
    f.box(hx + 8, hy + 5, 2, 4, BONE[5]);
    f.box(hx + 6, hy + 5, 1, 3, BONE[4]);
    for (const [a, b] of [
      [3, 3],
      [4, 6],
    ])
      f.cap(hx + 7, hy + 2, hx + 7 - a, hy + b + 3, 0.5, 0.4, BONE, { line: false });
    for (const a of [-9, 8]) f.ell(X + a, 81, 4, 1.8, P, { clip: (p, q) => q < 82 });
    return { head: hy - 2, hx: hx + 1, sh: 52 };
  },
  pall(f, P) {
    const A = stance('human', { w: 1.12 }),
      C = colours(P),
      K = ramp('4c4458', '201a2c'),
      { x, sh, hip } = A,
      y = A.head;
    f.cap(x(-16), sh - 13, x(-15), 81, 1.4, 1.4, WOOD);
    f.cap(x(16), sh - 13, x(17), 81, 1.4, 1.4, WOOD);
    f.poly(
      [
        [x(-18), sh - 12],
        [x(18), sh - 12],
        [x(21), 70],
        [x(19), 78],
        [x(15), 74],
        [x(11), 80],
        [x(6), 75],
        [x(0), 80],
        [x(-6), 75],
        [x(-11), 80],
        [x(-15), 74],
        [x(-19), 78],
        [x(-21), 70],
      ],
      K,
      { folds: 3.6, b: -0.05 },
    );
    f.poly(
      [
        [x(-18), sh - 12],
        [x(18), sh - 12],
        [x(18.4), sh - 8],
        [x(-18.4), sh - 8],
      ],
      C.gold,
    );
    f.poly(
      [
        [x(-2), hip],
        [x(2), hip],
        [x(2), 74],
        [x(-2), 74],
      ],
      C.gold,
      { b: -0.1 },
    );
    f.poly(
      [
        [x(-8), hip + 6],
        [x(8), hip + 6],
        [x(8), hip + 9.6],
        [x(-8), hip + 9.6],
      ],
      C.gold,
      { b: -0.1 },
    );
    f.poly(
      [
        [x(-8), sh - 1],
        [x(8), sh - 1],
        [x(9), hip - 1],
        [x(-9), hip - 1],
      ],
      C.dark,
      { folds: 1.4, b: 0.1 },
    );
    for (const s of [1, -1]) {
      arm(f, A, s, [x(s * 15.4), sh - 5], C.dark, { r: 3, b: 0.1 });
      f.ell(x(s * 15.6), sh - 6, 2.8, 2.8, BONE);
    }
    skull(f, MID, y, OLD, { crack: 1 });
    f.ell(MID, y - 6, 7.6, 7, C.dark, { clip: (X, Y) => Y < y - 5, b: 0.12 });
    f.ell(MID, y - 5, 12, 2.4, C.dark, { b: 0.16 });
    f.poly(
      [
        [x(10), y - 7],
        [x(14), y - 4],
        [x(13), y + 8],
        [x(10), y + 5],
      ],
      C.dark,
      { b: 0.1 },
    );
    return A;
  },
  /** In the shirt he was buried in, with both arms held out in front of him. */
  zombie(f, P) {
    const A = stance('human', { leg: 17, body: 15 }),
      C = { ...colours(P), skin: ROT },
      T = ramp('8c8474', '484038'),
      { x, sh, hip } = A,
      hx = MID + 2,
      y = A.head + 1;
    legs(f, A, C, { cloth: ramp('5c5048', '2e2628'), bare: true });
    const grab = (dy, b) => {
      f.cap(x(3), sh + 3 + dy, x(12), sh + 4 + dy, 3, 2.4, T, { b });
      f.cap(x(12), sh + 4 + dy, x(20), sh + 2 + dy, 2.2, 1.8, ROT, { b });
      f.ell(x(21), sh + 2 + dy, 2.6, 2.4, ROT, { b });
      for (const d of [-2, 0, 2]) f.cap(x(22), sh + 2 + dy + d * 0.7, x(25), sh + 3 + dy + d, 0.8, 0.6, ROT, { line: false });
    };
    grab(-2, -0.18);
    trunk(f, A, T, { folds: 1.4 });
    // The shirt is torn over the ribs.
    f.ell(x(-1), sh + 9, 4.4, 4.6, ROT, { b: -0.2 });
    f.dots(x(-1) - 3, sh + 6, ['kkkkkk.', '.......', '.kkkkkk', '.......', 'kkkkk..'], { k: ROT[1] });
    skirt(f, A, T, { long: 6, rag: 3, wide: 8.6 });
    face(f, hx, y, { ...C, hair: ramp('5a483c', '2a201c') }, { iris: '#e8e4b0', white: '#c8c49a', old: 1, mouth: false });
    f.dots(hx - 2, y + 3, ['kkkkk', 'kbkbk', '.kkk.'], { k: INK, b: BONE[4] });
    f.dots(hx + 4, y - 5, ['k.', 'kk', '.k'], { k: RAG[2] });
    f.ell(hx - 1.4, y - 6.4, 7.2, 3.2, ramp('5a483c', '2a201c'), { clip: (X, Y) => Y < y - 4 || (X < hx - 5.4 && Y < y + 2) });
    grab(3, 0);
    void hip;
    return A;
  },
  /** One of the brothers in the habit he was buried in. The hands reach out of wide sleeves. */
  monk(f, P) {
    const A = stance('human', { leg: 17 }),
      { x, sh } = A,
      rope = ramp('d0b888', '7c6444');
    gown(f, A, HABIT, { wide: 12, folds: 2.4 });
    trunk(f, A, HABIT, { folds: 1.3 });
    belt(f, A, rope, rope);
    f.cap(x(-3), A.hip - 1, x(-4), A.hip + 12, 0.9, 0.9, rope, { line: false });
    arm(f, A, -1, [x(-12), sh + 12], HABIT, { r: 3.8 });
    claw(f, x(-12), sh + 14, OLD);
    arm(f, A, 1, [x(15), sh + 6], HABIT, { r: 3.8, b: -0.1 });
    claw(f, x(17), sh + 7, OLD, -1);
    collar(f, A, HABIT, 10, 6, { b: 0.1, folds: 1.3 });
    hood(f, MID, A.head, HABIT, { tip: 2, deep: 0.25 });
    f.dots(MID - 2, A.head - 1, ['ee..ee', 'ee..ee'], { e: '#d8e8a8' });
    f.dots(MID - 1, A.head + 4, ['bkbkb'], { b: OLD[3], k: INK });
    void P;
    return A;
  },
  doorward(f, P) {
    const A = stance('human', { leg: 17, body: 20, w: 1.42 }),
      C = colours(P),
      K = ramp('7c6650', '3c2e2a'),
      H = ramp('54484c', '2a2228'),
      { x, sh, hip, foot } = A,
      y = A.head - 1,
      h = [x(14), sh + 9];
    cloak(f, A, H, { wide: 12, end: 2, rag: 2 });
    arm(f, A, 1, [h[0] - 2, h[1]], K, { r: 4.6, b: -0.12 });
    gown(f, A, K, { wide: 11.6, folds: 2.6 });
    trunk(f, A, K, { wide: 9, folds: 1.2 });
    // An apron of leather, a rope belt, and a ring with every key of the abbey.
    f.poly(
      [
        [x(-5), sh + 5],
        [x(5), sh + 5],
        [x(6.4), foot - 8],
        [x(-6.4), foot - 8],
      ],
      C.leather,
      { b: -0.08 },
    );
    f.poly(
      [
        [x(-8), hip - 4],
        [x(8), hip - 4],
        [x(8), hip - 1],
        [x(-8), hip - 1],
      ],
      C.white,
      { folds: 5, b: -0.1 },
    );
    f.ell(x(-3), hip + 4, 4.4, 4.4, GOLD);
    f.ell(x(-3), hip + 4, 2.4, 2.4, C.leather, { line: false, b: -0.4 });
    for (const [a, l] of [
      [-6, 8],
      [-3.4, 11],
      [-0.8, 9],
    ]) {
      f.cap(x(a), hip + 7, x(a), hip + 7 + l, 1, 1, IRON);
      f.box(x(a) + 1, hip + 5 + l, 3, 1, IRON[4]);
      f.box(x(a) + 1, hip + 7 + l, 2, 1, IRON[3]);
    }
    hood(f, MID, y, H, { tip: 1, deep: 0.2 });
    skull(f, MID + 1, y + 1, OLD, { crack: 0 });
    f.poly(
      [
        [MID - 9.4, y + 1],
        [MID - 9.8, y - 6],
        [MID - 5, y - 12],
        [MID + 2, y - 12.6],
        [MID + 8.6, y - 8],
        [MID + 9.6, y - 3],
        [MID + 5, y - 6],
        [MID - 3.6, y - 5.6],
        [MID - 6.4, y + 1],
      ],
      H,
      { round: 0.85 },
    );
    collar(f, A, H, 9, 6, { folds: 1.5 });
    // The bar of a door, as long as he is, with its iron bands.
    f.poly(
      [
        [h[0] - 4, sh - 25],
        [h[0] + 4, sh - 25],
        [h[0] + 4, foot - 1],
        [h[0] - 4, foot - 1],
      ],
      WOOD,
      { round: 0.7 },
    );
    for (const [a, b] of [
      [-1, 9],
      [1, 21],
      [-2, 38],
    ])
      f.box(h[0] + a, sh - 25 + b, 1, 7, WOOD[1]);
    for (const b of [sh - 21, sh - 5, foot - 9])
      f.poly(
        [
          [h[0] - 5, b],
          [h[0] + 5, b],
          [h[0] + 5, b + 4],
          [h[0] - 5, b + 4],
        ],
        IRON,
        { b: 0.05 },
      );
    f.ell(h[0], h[1], 4.6, 3.8, OLD, { b: 0.06 });
    for (const d of [-2, 0, 2]) f.box(h[0] + d, h[1] - 1, 1, 3, OLD[1]);
    // The other hand is held up flat: nobody goes through here.
    arm(f, A, -1, [x(-12.6), sh + 4], K, { r: 4.4 });
    const X = x(-13),
      Y = sh - 1;
    f.ell(X, Y, 3.6, 3.6, OLD);
    for (const [a, l] of [
      [-3, 6],
      [-1, 8],
      [1, 8],
      [3, 6],
    ])
      f.cap(X + a, Y - 2, X + a * 1.1, Y - 2 - l, 1.1, 0.9, OLD);
    f.cap(X + 3, Y + 1, X + 6, Y - 3, 1.1, 0.9, OLD);
    return A;
  },
  mender(f, P) {
    const A = stance(),
      C = colours(P),
      { x, sh, hip } = A,
      y = A.head,
      L = ramp('d8d0c0', '80747c');
    legs(f, A, C, { cloth: C.dark });
    arm(f, A, 1, [x(14), sh + 6], L, { r: 3.2, b: -0.1 });
    trunk(f, A, L, { folds: 1.3 });
    f.poly(
      [
        [x(-7), hip - 6],
        [x(7), hip - 6],
        [x(10), hip + 11],
        [x(-10), hip + 11],
      ],
      L,
      { folds: 2.4 },
    );
    for (const [a, b] of [
      [-3, 6],
      [4, 3],
      [1, 9],
    ])
      f.dots(x(a), hip + b, ['rr', '.r'], { r: C.red[3] });
    belt(f, A, C.leather, GOLD);
    f.cap(x(-9), sh, x(6), hip - 3, 1.5, 1.5, C.leather);
    for (const [a, b] of [
      [-5, 4],
      [-1, 8],
      [3, 12],
    ])
      bone(f, x(a) - 2, sh + b + 3, x(a) + 2, sh + b - 3, 1.1, BONE);
    skull(f, MID, y, BONE, { glow: '#8cf0a0', crack: 0 });
    f.poly(
      [
        [MID - 9, y - 5],
        [MID + 9, y - 5],
        [MID + 8, y - 11],
        [MID, y - 13],
        [MID - 8, y - 11],
      ],
      L,
    );
    f.poly(
      [
        [MID - 9.4, y - 5.6],
        [MID + 9.2, y - 5.6],
        [MID + 9.2, y - 3],
        [MID - 9.4, y - 3],
      ],
      C.red,
    );
    const X = x(15),
      Y = sh + 5;
    bone(f, X, Y + 5, X, Y - 16, 1.9, BONE);
    for (const b of [-10, -6, -2]) f.box(X - 2, Y + b, 5, 1, '#8cf0a0');
    f.ell(X, Y + 1, 2.8, 2.6, BONE);
    arm(f, A, -1, [x(-13), sh + 12], L, { r: 3.2 });
    claw(f, x(-13), sh + 13, BONE);
    f.cap(x(-13), sh + 17, x(-9), sh + 24, 0.6, 0.5, ramp('8cf0a0', '3c8c58'), { line: false });
    return A;
  },
  shroud(f) {
    const A = stance(),
      R = ramp('c8c4dc', '5c5880'),
      { x, sh } = A,
      y = A.head;
    f.poly(
      [
        [x(-8), sh - 3],
        [x(8), sh - 3],
        [x(12), sh + 12],
        [x(10), 62],
        [x(14), 72],
        [x(8), 68],
        [x(6), 78],
        [x(1), 69],
        [x(-3), 80],
        [x(-6), 68],
        [x(-12), 75],
        [x(-10), 61],
        [x(-12), sh + 13],
      ],
      R,
      { folds: 3, lean: 0.05 },
    );
    for (const [s, a, b] of [
      [1, 17, 3],
      [-1, -17, 8],
    ]) {
      f.poly(
        [
          [x(s * 6), sh],
          [x(a), sh + b - 3],
          [x(a + s * 2), sh + b + 4],
          [x(a - s * 2), sh + b + 13],
          [x(a - s * 4), sh + b + 7],
          [x(s * 7), sh + 11],
        ],
        R,
        { folds: 1.8, b: s > 0 ? -0.1 : 0.05 },
      );
      claw(f, x(a + s * 2), sh + b + 1, ramp('eceaf8', '7c78a0'), s);
    }
    hood(f, MID, y, R, { tip: 2, deep: 0.3 });
    for (const d of [-2, 4]) {
      f.box(MID + d, y - 1, 2, 3, COLD);
      f.box(MID + d, y + 2, 1, 2, '#3a88b0');
    }
    f.box(MID, y + 5, 3, 3, '#141020');
    // Where the cloth is worn through there is nothing behind it.
    for (const [a, b] of [
      [-5, 14],
      [4, 21],
      [-2, 27],
    ])
      f.ell(x(a), sh + b, 1.8, 2.6, VOID, { b: -0.6 });
    return A;
  },
  hound(f) {
    const R = BONE,
      F = ramp('6c6470', '342c3c'),
      X = MID - 2,
      y = 62;
    for (const [a, b, d, s] of [
      [10, 0, 3, -0.25],
      [-9, 0, -3, -0.25],
    ]) {
      bone(f, X + a, y + b, X + a + d, 71, 1.7, R, { b: s });
      bone(f, X + a + d, 71, X + a + 1, 80, 1.4, R, { b: s });
      f.ell(X + a + 3, 81, 3.4, 1.6, R, { b: s, clip: (p, q) => q < 82 });
    }
    f.cap(X - 13, y - 5, X - 24, y - 14, 2, 1.2, F);
    f.cap(X - 24, y - 14, X - 22, y - 20, 1.2, 0.8, R);
    f.ell(X + 1, y - 2, 14, 7, VOID, { b: -0.5 });
    for (let i = -8; i <= 8; i += 4) f.cap(X + i, y - 7, X + i + 1.4, y + 4, 1.1, 0.8, R, { line: false });
    f.poly(
      [
        [X - 16, y - 2],
        [X - 13, y - 10],
        [X - 6, y - 12],
        [X - 3, y - 9],
        [X + 2, y - 13],
        [X + 6, y - 10],
        [X + 11, y - 15],
        [X + 16, y - 8],
        [X + 12, y - 4],
        [X, y - 5],
        [X - 10, y - 3],
      ],
      F,
      { folds: 2 },
    );
    f.ell(X - 12, y - 1, 5, 5.4, F);
    for (const [a, d] of [
      [13, 4],
      [-13, -3],
    ]) {
      bone(f, X + a, y + 1, X + a + d, 71, 1.9, R);
      bone(f, X + a + d, 71, X + a + 1, 80, 1.6, R);
      f.ell(X + a + 3.4, 81, 4, 1.8, R, { clip: (p, q) => q < 82 });
    }
    const hx = X + 19,
      hy = y - 12;
    f.cap(X + 10, y - 6, hx - 2, hy + 2, 4.6, 4, F);
    f.poly(
      [
        [hx - 1, hy + 3],
        [hx + 11, hy + 5],
        [hx + 11, hy + 8],
        [hx + 1, hy + 8],
      ],
      R,
      { b: -0.1 },
    );
    f.ell(hx, hy, 6.8, 6, R, { b: 0.06 });
    f.poly(
      [
        [hx + 2, hy - 3],
        [hx + 11, hy - 1],
        [hx + 13, hy + 3],
        [hx + 2, hy + 4],
      ],
      R,
    );
    for (let i = 3; i < 12; i += 2) {
      f.box(hx + i, hy + 4, 1, 2, R[5]);
      f.box(hx + i + 1, hy + 4, 1, 2, R[0]);
    }
    f.box(hx + 10, hy - 1, 3, 2, R[0]);
    f.dots(hx - 1, hy - 3, ['kkk', 'kek', 'kkk'], { k: R[0], e: EMBER });
    f.poly(
      [
        [hx - 5, hy - 3],
        [hx - 8, hy - 11],
        [hx - 1, hy - 5],
      ],
      F,
    );
    f.poly(
      [
        [hx, hy - 5],
        [hx + 1, hy - 11],
        [hx + 4, hy - 4],
      ],
      F,
      { b: -0.1 },
    );
    return { head: hy, hx: hx + 1, sh: 40 };
  },
  heap(f) {
    const A = stance('human', { leg: 15, body: 22, w: 1.5 }),
      R = OLD,
      { x, sh, hip, foot } = A,
      y = A.head + 3;
    for (const s of [1, -1]) {
      f.cap(x(s * 5), hip, x(s * 7), foot - 5, 5, 4, R, { b: s > 0 ? -0.2 : 0 });
      f.ell(x(s * 7) + 2, foot - 2, 7, 3.4, R, { b: s > 0 ? -0.2 : 0, clip: (X, Y) => Y < foot });
      f.box(x(s * 7) + 3, foot - 3, 1, 3, R[1]);
      f.box(x(s * 7) + 6, foot - 3, 1, 3, R[1]);
    }
    f.ell(x(0), sh + 11, 13, 13, VOID, { b: -0.4 });
    for (let r = 0; r < 5; r++)
      for (const s of [-1, 1])
        f.cap(x(0), sh + 3 + r * 4.4, x(s * (8.6 - r * 0.7)), sh + 5 + r * 4.4, 1.6, 1.4, R, { b: s > 0 ? -0.14 : 0 });
    f.cap(x(0), sh, x(0), hip, 2, 2, R);
    f.ell(x(0), hip, 9, 4, R);
    for (const s of [1, -1]) {
      const b = s > 0 ? -0.14 : 0.04;
      f.cap(x(s * 11), sh + 5, x(s * 14), sh + 16, 4.6, 3.6, R, { b });
      f.cap(x(s * 14), sh + 16, x(s * 13), sh + 27, 3.6, 3, R, { b });
      f.ell(x(s * 13), sh + 29, 4.6, 3.8, R, { b });
      for (const d of [-3, 0, 3]) f.box(x(s * 13) + d, sh + 30, 1, 3, R[1]);
      f.ell(x(s * 10.6), sh + 3, 7, 6, R, { b });
      f.dots(x(s * 10.6) - 3, sh + 2, ['kk..kk', 'kk..kk', '..kk..', '.kkkk.'], { k: R[0] });
    }
    f.ell(MID, y, 10.4, 9.4, R, { b: 0.06 });
    f.poly(
      [
        [MID - 7, y + 6],
        [MID + 8, y + 6],
        [MID + 7, y + 13],
        [MID - 5, y + 13],
      ],
      R,
      { b: -0.06 },
    );
    f.dots(
      MID - 6,
      y - 2,
      [
        '.kkk.....kkk.',
        'kkkkk...kkkkk',
        'kkeek...keekk',
        'kkeek...keekk',
        '.kkk..k..kkk.',
        '.....kkk.....',
        '.............',
        '.kkkkkkkkkkk.',
        '.kbkbkbkbkbk.',
        '.kkkkkkkkkkk.',
        '.kbkbkbkbkbk.',
      ],
      { k: R[0], e: EMBER, b: R[5] },
    );
    f.dots(MID + 3, y - 9, ['k...', '.k..', '.kk.', '...k', '..k.'], { k: R[1] });
    return A;
  },
  cinder(f) {
    const X = MID,
      y = 67;
    for (const [a, b, s] of [
      [-11, 3, 0.8],
      [-6, -5, 1.05],
      [0, -8, 1.3],
      [6, -5, 1.05],
      [11, 3, 0.8],
    ])
      flameAt(f, X + a, y + b, s);
    f.ell(X, y, 12, 11, SLAG);
    for (const P of [
      [
        [-9, -4],
        [-5, -1],
        [-6, 4],
        [-2, 7],
      ],
      [
        [8, -5],
        [6, 0],
        [9, 4],
      ],
      [
        [-3, -9],
        [0, -6],
        [4, -8],
      ],
    ])
      P.forEach((p, i) => {
        if (i) f.cap(X + P[i - 1][0], y + P[i - 1][1], X + p[0], y + p[1], 0.9, 0.9, LAVA, { line: false, b: 0.3 });
      });
    f.dots(
      X - 6,
      y - 3,
      [
        'yyy.......yyy',
        '.yyyy...yyyy.',
        '..wwy...yww..',
        '.............',
        '.............',
        '.y.y.y.y.y.y.',
        'yyyyyyyyyyyyy',
        '.wywywywywyw.',
        '..yyyyyyyyy..',
      ],
      { y: '#ffb040', w: '#fff4b0' },
    );
    f.poly(
      [
        [X - 8, 77],
        [X + 8, 77],
        [X + 6, 82],
        [X - 6, 82],
      ],
      SLAG,
    );
    for (const a of [-14, 14]) f.ell(X + a, 79, 2.4, 2.4, SLAG);
    return { head: y, hx: X, sh: 50 };
  },
  stoker(f, P) {
    const A = stance('human', { leg: 15, body: 15, w: 1.35 }),
      C = colours(P),
      K = ramp('c08a64', '6c4434'),
      { x, sh, hip } = A,
      y = A.head;
    legs(f, A, C, { cloth: ramp('5c5460', '2c2632') });
    arm(f, A, 1, [x(15), sh + 9], K, { r: 4.2, hand: K, b: -0.1 });
    f.ell(x(0), sh + 6, 8.6 * 1.35, 9.6, K);
    f.ell(x(-4), sh + 4, 5.4, 4, K, { b: 0.1, line: false });
    f.ell(x(4), sh + 4, 5.4, 4, K, { line: false });
    f.box(x(0), sh + 2, 1, 9, K[2]);
    f.poly(
      [
        [x(-7), hip - 7],
        [x(7), hip - 7],
        [x(8), hip + 9],
        [x(-8), hip + 9],
      ],
      C.leather,
    );
    f.poly(
      [
        [x(-7.6), hip - 7],
        [x(7.6), hip - 7],
        [x(7.6), hip - 4],
        [x(-7.6), hip - 4],
      ],
      GOLD,
      { b: -0.1 },
    );
    arm(f, A, -1, [x(-12), sh + 15], K, { r: 4.2, hand: K });
    f.cap(MID, sh - 3, MID, sh, 5, 6, K, { b: -0.2 });
    f.ell(MID, y, 8, 8.6, K);
    f.poly(
      [
        [MID - 6, y - 3],
        [MID + 8, y - 3],
        [MID + 7, y + 6],
        [MID - 4, y + 7],
      ],
      K,
      { b: 0.06, line: false },
    );
    f.dots(MID - 4, y - 3, ['bbbb..bbbb', '.ee....ee.', '..........', '...SSS....', '..........', '.kkkkkkk..', '.kbkbkbk..'], {
      b: '#3a2430',
      e: '#ffc040',
      S: K[2],
      k: '#3a1c20',
      b2: '',
    });
    f.ell(MID, y - 6, 7, 3.4, ramp('5c5460', '2c2632'), { clip: (X, Y) => Y < y - 4 });
    const X = x(18),
      Y = sh + 7;
    f.poly(
      [
        [X - 8, Y],
        [X + 8, Y],
        [X + 6, Y + 6],
        [X - 6, Y + 6],
      ],
      IRON,
    );
    f.ell(X, Y, 7, 2.2, LAVA, { b: 0.3 });
    flameAt(f, X, Y - 1, 1);
    return A;
  },
  miner(f, P) {
    const A = stance(),
      C = colours(P),
      K = ramp('a8d8d8', '4c8090'),
      W = ramp('7c8890', '404a58'),
      { x, sh } = A,
      y = A.head;
    legs(f, A, C, { cloth: W });
    arm(f, A, 1, [A.hand[0] - 2, A.hand[1]], W, { b: -0.1 });
    trunk(f, A, W, { folds: 1.4 });
    skirt(f, A, W, { long: 6, rag: 1.6 });
    f.poly(
      [
        [x(-7), sh],
        [x(-3.6), sh],
        [x(7), A.hip - 5],
        [x(4), A.hip - 4],
      ],
      C.leather,
    );
    belt(f, A, C.leather, GOLD);
    arm(f, A, -1, [x(-12), sh + 13], W, { cuff: K, hand: K });
    f.ell(MID, y, 7.6, 8.8, K, { b: 0.06 });
    f.dots(
      MID - 4,
      y - 3,
      ['.kkk..kkk.', 'kkwk..kwkk', 'kkkk..kkkk', '.kk....kk.', '..........', '...kkkkk..', '..kkkkkkk.', '...kkkkk..'],
      { k: '#16202c', w: '#e8ffff' },
    );
    f.ell(MID, y - 5.6, 8.8, 6.6, GOLD, { clip: (X, Y) => Y < y - 5 });
    f.ell(MID + 0.6, y - 5.4, 10.4, 1.9, GOLD);
    f.ell(MID + 4, y - 8.6, 2.8, 2.8, ramp('fff8d0', 'f0b040'));
    for (const [a, b, l] of [
      [-7, 4, 9],
      [-9, 14, 7],
      [6, 12, 9],
    ])
      f.cap(x(a), sh + b, x(a) + 1, sh + b + l, 1, 0.8, ramp('5c9a54', '28503a'));
    const [X, Y] = A.hand;
    f.cap(X, Y - 22, X, Y + 11, 1.3, 1.3, WOOD);
    f.poly(
      [
        [X - 11, Y - 17],
        [X - 5, Y - 22],
        [X, Y - 24],
        [X + 6, Y - 22],
        [X + 11, Y - 16],
        [X + 5, Y - 19],
        [X, Y - 20],
        [X - 5, Y - 19],
      ],
      IRON,
    );
    fist(f, A.hand, K);
    return A;
  },
  /** Brother Odo: a ghoul in the brown habit of the abbey, with the cowl down and a tonsure as in his portrait, who holds up the sheet that he is folding. */
  odo(f) {
    const A = stance('human', { leg: 17 }),
      K = ramp('a4b890', '4c6248'),
      H = ramp('80644a', '3c2a20'),
      S = ramp('f4ecd8', 'a09478'),
      R = ramp('d0b888', '7c6444'),
      { x, sh, hip } = A,
      hx = MID + 2,
      hy = A.head + 2;
    for (const s of [1, -1]) {
      f.ell(x(s * 5) + 1, A.foot - 1, 5, 2.2, K, { b: s > 0 ? -0.15 : 0, clip: (X, Y) => Y < A.foot });
      for (const d of [1, 3, 5]) f.box(x(s * 5) + d, A.foot - 2, 1, 2, BONE[4]);
    }
    gown(f, { ...A, foot: A.foot - 2 }, H, { wide: 11.5 });
    trunk(f, A, H, { folds: 1.3 });
    f.ell(x(-3), sh + 1, 10, 5.6, H, { b: 0.06 });
    belt(f, A, R, R);
    collar(f, A, H, 9, 5, { b: 0.12, folds: 1.3 });
    // Long pointed ears and a bald crown inside a ring of thin hair
    for (const s of [1, -1])
      f.poly(
        [
          [hx + s * 6, hy - 3],
          [hx + s * 13, hy - 7],
          [hx + s * 7, hy + 2.4],
        ],
        K,
        { b: s > 0 ? -0.12 : 0 },
      );
    f.ell(hx, hy - 3, 8, 7.4, K, { b: 0.08 });
    f.poly(
      [
        [hx - 7, hy - 2],
        [hx + 7, hy - 2],
        [hx + 5.4, hy + 6],
        [hx + 2, hy + 8],
        [hx - 2, hy + 8],
        [hx - 5.4, hy + 6],
      ],
      K,
      { b: 0.04, line: false },
    );
    for (const s of [1, -1]) f.cap(hx + s * 7, hy - 6, hx + s * 7.4, hy + 1, 2, 1.6, ramp('9a9c8c', '4a4e44'), { line: false });
    f.dots(
      hx - 5,
      hy - 4,
      ['.kk.....kk.', 'kkkk...kkkk', 'keek...keek', '.kk..k..kk.', 's...k.k...s', '.s.......s.', '...kkkkk...', '..kb...bk..'],
      { k: '#1c2220', e: '#f0e890', b: BONE[4], s: K[2] },
    );
    // The sheet hangs from both hands, with its lower half folded up to the front.
    const T = sh + 7,
      L = hip + 4;
    f.poly(
      [
        [x(-12), T],
        [x(0), T + 1.6],
        [x(12), T],
        [x(12.6), L],
        [x(-12.6), L],
      ],
      S,
      { folds: 2.4 },
    );
    f.poly(
      [
        [x(-12), T + 9],
        [x(12), T + 7],
        [x(11), L + 3],
        [x(4), L + 1.6],
        [x(-5), L + 3.4],
        [x(-13), L + 1],
      ],
      S,
      { folds: 1.4, b: 0.12 },
    );
    for (const s of [-1, 1]) {
      const X = x(s * 12.4);
      arm(f, A, s, [X, T], H, { r: 3.5, b: s > 0 ? -0.1 : 0 });
      f.ell(X, T + 0.6, 3, 2.6, K);
      for (const d of [-2, 0, 2]) f.cap(X + d, T + 2, X + d - s * 0.6, T + 5.4, 0.8, 0.5, BONE, { line: false });
    }
    return A;
  },
  /** The parents of Jem Wick, who stand guard at his coffin. */
  father: (f, P) => townsman(f, P, { coat: ramp('6c6884', '2c2840') }),
  mother: (f, P) => townswoman(f, P, { dress: ramp('7c5a6c', '3a2838') }),
  /** Those who are building the snowman. */
  builder1: (f, P) => townsman(f, P, { coat: ramp('7c5668', '3a2838') }),
  builder2: (f, P) => townsman(f, P, { coat: ramp('5c7060', '2a362e'), hair: ramp('a8a094', '5c564e'), whiskers: 8 }),
  builder3: (f, P) => townsman(f, P, { coat: ramp('8c7450', '46361f'), hair: ramp('8a5a34', '46281a'), whiskers: 0 }),
  builder4: (f, P) => townswoman(f, P, { dress: ramp('7078a0', '343a58') }),
  /** The mason at the gravestone for Brother Anselm, with his chisel and his mallet. */
  mason(f, P) {
    const o = stance('human', { leg: 17, body: 14 }),
      l = [o.x(-12), o.sh + 11],
      r = [o.x(13), o.sh + 9],
      A = townsman(f, P, { coat: ramp('948878', '4a423c'), apron: ramp('9a6a40', '4c3020'), to: [l, r] });
    f.cap(l[0] - 7, l[1] + 2, l[0] + 3, l[1] - 1, 1.2, 1.4, IRON);
    f.ell(...l, 2.6, 2.5, PALE);
    f.cap(r[0], r[1] + 5, r[0], r[1] - 9, 1.2, 1.2, WOOD);
    f.poly(
      [
        [r[0] - 5.6, r[1] - 15],
        [r[0] + 5.6, r[1] - 15],
        [r[0] + 4.8, r[1] - 7],
        [r[0] - 4.8, r[1] - 7],
      ],
      ramp('b88a58', '5c3c20'),
      { round: 0.4 },
    );
    fist(f, r, PALE);
    return A;
  },
  /** The tuner of the hand bells, with his spectacles and a little hammer. */
  tuner(f, P) {
    const o = stance('human', { leg: 17, body: 14 }),
      r = [o.x(12), o.sh + 6],
      A = townsman(f, P, {
        coat: ramp('7c6450', '3a2c24'),
        hair: ramp('d8d0c4', '7c7468'),
        whiskers: 0,
        to: [[o.x(-9), o.sh + 11], r],
      }),
      y = A.head,
      glass = '.yyyyy.yyyyy.',
      side = 'y.....y.....y';
    f.dots(MID - 5, y - 2, [glass, side, side, side, glass], { y: GOLD[4] });
    f.cap(r[0], r[1] + 3, r[0] + 1, r[1] - 9, 0.9, 0.9, WOOD);
    f.cap(r[0] - 3, r[1] - 10, r[0] + 5, r[1] - 9.4, 1.9, 1.9, IRON);
    fist(f, r, PALE);
    return A;
  },
  /** The man who carries his door about. He wears a hat, and one hand is raised to knock. */
  caller(f, P) {
    const o = stance('human', { leg: 17, body: 14 }),
      A = townsman(f, P, {
        coat: ramp('5c7090', '28344c'),
        to: [
          [o.x(-14), o.sh - 1],
          [o.x(10), o.sh + 13],
        ],
      }),
      y = A.head,
      H = ramp('5c4a44', '2a201e');
    f.poly(
      [
        [MID - 6, y - 5],
        [MID - 5.4, y - 13],
        [MID + 5.4, y - 13],
        [MID + 6.4, y - 5],
      ],
      H,
      { round: 0.7 },
    );
    f.box(MID - 5, y - 7, 11, 2, '#a0604c');
    f.ell(MID + 0.4, y - 4.6, 11, 2, H, { b: 0.1 });
    return A;
  },
  /** Brother Pim, who holds the loaf that he has just made. */
  baker(f) {
    const A = brother(f, [5, 11]),
      { x, sh } = A,
      y = A.head;
    f.dots(MID - 3, y, ['gg...gg', 'gg...gg'], { g: '#c8e0b0' });
    f.poly(
      [
        [x(-5), sh + 5],
        [x(5), sh + 5],
        [x(7), A.hip + 11],
        [x(-7), A.hip + 11],
      ],
      LINEN,
      { folds: 1.3 },
    );
    f.ell(x(0), sh + 9, 6.4, 4.8, ramp('e8b470', '8a5428'));
    f.dots(x(0) - 3, sh + 7, ['k....k', 'k....k', '......', 'k....k', '.kkkk.'], { k: '#4a2a18' });
    for (const s of [1, -1]) f.ell(x(s * 6), sh + 11, 2.6, 2.5, PALE);
    return A;
  },
  /** The beekeeper, with a wide straw hat over the cowl and a veil that hangs from it. */
  beekeeper(f) {
    const A = brother(f, [3, 13]),
      y = A.head;
    f.poly(
      [
        [MID - 7.4, y - 5],
        [MID + 8, y - 5],
        [MID + 9, y + 9],
        [MID + 1, y + 11],
        [MID - 8.4, y + 9],
      ],
      ramp('b8b8ac', '62645e'),
      { folds: 1.2 },
    );
    f.dots(MID - 3, y, ['kk...kk', 'kk...kk', '.......', '.......', '..kkk..'], { k: '#3c403c' });
    f.ell(MID, y - 8, 6.6, 5, STRAW);
    f.ell(MID + 0.4, y - 5, 13, 2.8, STRAW, { b: 0.08 });
    return A;
  },
  /** The dead woman of "The Wrong Skull", as in her portrait: she sits on a stool in a headscarf, with the skull in her lap and its label beside it. */
  widow(f) {
    const A = stance('human', { leg: 18, body: 21 }),
      K = ramp('a4b48c', '4c6248'),
      D = ramp('6c6884', '2c2840'),
      H = ramp('b0705a', '5a3028'),
      { x, hip, foot } = A,
      hx = MID + 1,
      hy = A.head + 1;
    for (const s of [1, -1]) f.cap(x(s * 9), hip + 4, x(s * 11), foot - 1, 1.6, 1.4, WOOD, { b: -0.2 });
    for (const s of [1, -1]) f.ell(x(s * 5), foot - 1.4, 4.4, 2.2, ramp('4a3a34', '1e1620'), { clip: (X, Y) => Y < foot });
    trunk(f, A, D, { folds: 1.3 });
    // The skirt over her knees, and how it falls from them
    f.poly(
      [
        [x(-11), hip - 1],
        [x(11), hip - 1],
        [x(13.4), hip + 5],
        [x(12.4), foot - 3],
        [x(-12.4), foot - 3],
        [x(-13.4), hip + 5],
      ],
      D,
      { folds: 2.2, b: -0.08 },
    );
    f.ell(x(0), hip + 2, 13.4, 4.6, D, { b: 0.1 });
    // A scarf around a thin old face that looks down
    f.ell(hx, hy - 1, 9.4, 10, H);
    f.poly(
      [
        [hx - 4, hy + 7],
        [hx + 4, hy + 7],
        [hx + 5.4, hy + 13],
        [hx, hy + 11],
        [hx - 4.6, hy + 13.4],
      ],
      H,
      { b: -0.06 },
    );
    f.ell(hx, hy + 1, 6.4, 7.6, K, { b: 0.08 });
    f.dots(
      hx - 5,
      hy - 2,
      [
        '.www...www.',
        '...........',
        'ss.......ss',
        'kkkk...kkkk',
        '.ss..s..ss.',
        '.....s.....',
        '....ss.....',
        '...........',
        '...kkkkk...',
      ],
      { k: '#1c2220', s: K[2], w: '#c8c8bc' },
    );
    const y = hip - 8;
    skull(f, x(0), y, OLD, { glow: BONE[0], crack: 0 });
    for (const s of [-1, 1]) {
      arm(f, A, s, [x(s * 10.4), y + 7], D, { r: 3.3, b: s > 0 ? -0.1 : 0 });
      f.ell(x(s * 9.6), y + 7.4, 2.8, 2.6, K);
      for (const d of [0, 2.2, 4.4]) f.cap(x(s * 9), y + 5 + d, x(s * 6), y + 6 + d, 0.9, 0.7, K, { line: false });
    }
    f.cap(x(8), hip + 3, x(10), hip + 5, 0.6, 0.6, WOOD, { line: false });
    f.dots(x(7), hip + 5, ['wwwwwwwww', 'wkkkkkkkw', 'wwwwwwwww', 'wkkkkkwww', 'wwwwwwwww'], { w: '#f4ecd4', k: '#8c8078' });
    return A;
  },
  /** A gravedigger who has died and not stopped working: shirt sleeves, a leather apron, a flat cap and his spade. */
  gravedigger(f, P) {
    const A = stance(),
      C = colours(P),
      K = ramp('a8c0a0', '4c6454'),
      W = ramp('a49a88', '564e48'),
      T = ramp('5c5650', '2c2830'),
      L = ramp('9a6a40', '4c3020'),
      { x, sh, hip } = A,
      y = A.head;
    legs(f, A, C, { cloth: T });
    arm(f, A, 1, [A.hand[0] - 2, A.hand[1]], W, { b: -0.1 });
    trunk(f, A, W, { folds: 1.4 });
    f.poly(
      [
        [x(-5), sh + 4],
        [x(5), sh + 4],
        [x(8), hip],
        [x(9), hip + 13],
        [x(-9), hip + 13],
        [x(-8), hip],
      ],
      L,
      { folds: 1.2 },
    );
    for (const s of [-1, 1]) f.cap(x(s * 5), sh + 5, x(s * 4), sh, 0.9, 0.9, L);
    belt(f, A, C.leather, GOLD);
    arm(f, A, -1, [x(-12), sh + 13], W, { cuff: K, hand: K });
    face(f, MID, y, { ...C, skin: K }, { iris: '#a8ffdc', old: 1, brow: ramp('8a847c', '4a4644') });
    beard(f, MID, y, ramp('8a847c', '4a4644'), { long: 6 });
    f.ell(MID, y - 6, 8, 5, T, { clip: (X, Y) => Y < y - 4 });
    f.ell(MID + 2, y - 4.6, 9.4, 1.6, T, { b: 0.12 });
    const [X, Y] = A.hand,
      F = A.foot;
    // The spade stands on the floor with its blade down, and a crosspiece at the top to hold.
    f.cap(X, Y - 20, X, F - 13, 1.4, 1.4, WOOD);
    f.cap(X - 4, Y - 20, X + 4, Y - 20, 1.4, 1.4, WOOD);
    f.poly(
      [
        [X - 6, F - 14],
        [X + 6, F - 14],
        [X + 6, F - 4],
        [X, F],
        [X - 6, F - 4],
      ],
      IRON,
    );
    f.ell(X, F - 1, 5, 1.6, ramp('6c5038', '3a2a20'));
    fist(f, A.hand, K);
    return A;
  },
  iron(f) {
    const A = stance('human', { leg: 17, body: 21, w: 1.6 }),
      R = IRON,
      { x, sh, hip, foot } = A,
      y = A.head + 5;
    f.poly(
      [
        [x(-9), sh - 14],
        [x(-5.4), sh - 14],
        [x(-5), sh + 2],
        [x(-9.4), sh + 2],
      ],
      R,
    );
    f.poly(
      [
        [x(-9.8), sh - 15],
        [x(-4.8), sh - 15],
        [x(-4.8), sh - 12],
        [x(-9.8), sh - 12],
      ],
      R,
    );
    flameAt(f, x(-7.3), sh - 14, 0.8);
    for (const s of [1, -1]) {
      const b = s > 0 ? -0.16 : 0;
      f.poly(
        [
          [x(s * 5) - 5, hip],
          [x(s * 5) + 5, hip],
          [x(s * 5.6) + 5, foot - 4],
          [x(s * 5.6) - 5, foot - 4],
        ],
        R,
        { b },
      );
      f.ell(x(s * 5.4), hip + 8, 5.6, 3.6, R, { b: b + 0.1 });
      f.poly(
        [
          [x(s * 5.6) - 6, foot - 5],
          [x(s * 5.6) + 7, foot - 5],
          [x(s * 5.6) + 9, foot],
          [x(s * 5.6) - 7, foot],
        ],
        R,
        { b },
      );
    }
    for (const s of [1, -1]) {
      const b = s > 0 ? -0.14 : 0;
      f.cap(x(s * 11), sh + 4, x(s * 12.6), sh + 15, 4.6, 4.2, R, { b });
      f.poly(
        [
          [x(s * 12.6) - 5.6, sh + 14],
          [x(s * 12.6) + 5.6, sh + 14],
          [x(s * 12.6) + 6, sh + 27],
          [x(s * 12.6) - 6, sh + 27],
        ],
        R,
        { b },
      );
      f.poly(
        [
          [x(s * 12.6) - 6, sh + 16],
          [x(s * 12.6) + 6, sh + 16],
          [x(s * 12.6) + 6, sh + 18],
          [x(s * 12.6) - 6, sh + 18],
        ],
        GOLD,
      );
      f.ell(x(s * 12.6), sh + 29, 5.4, 4.4, R, { b });
      for (const d of [-3, 0, 3]) f.box(x(s * 12.6) + d, sh + 30, 1, 3, R[0]);
    }
    f.poly(
      [
        [x(-9), sh - 1],
        [x(9), sh - 1],
        [x(9.8), sh + 8],
        [x(7.6), hip + 1],
        [x(-7.6), hip + 1],
        [x(-9.8), sh + 8],
      ],
      R,
    );
    f.poly(
      [
        [x(-5), sh + 6],
        [x(5), sh + 6],
        [x(5), sh + 16],
        [x(-5), sh + 16],
      ],
      VOID,
    );
    f.poly(
      [
        [x(-4), sh + 8],
        [x(4), sh + 8],
        [x(4), sh + 15],
        [x(-4), sh + 15],
      ],
      LAVA,
      { b: 0.2 },
    );
    f.ell(x(0), sh + 13, 4, 2.4, CORE, { line: false });
    for (let i = -4; i <= 4; i += 2) f.box(x(i), sh + 7, 1, 9, R[1]);
    f.poly(
      [
        [x(-8), hip - 3],
        [x(8), hip - 3],
        [x(8), hip],
        [x(-8), hip],
      ],
      GOLD,
    );
    for (const s of [1, -1]) f.ell(x(s * 9.6), sh + 2, 7.6, 6.4, R, { b: s > 0 ? -0.1 : 0.05 });
    for (const [a, b] of [
      [-8, 1],
      [8, 1],
      [-7, 17],
      [7, 17],
      [-12, 1],
      [11, 1],
    ])
      f.box(x(a), sh + b, 2, 2, R[5]);
    f.ell(MID, y - 1, 9, 8.4, R, { b: 0.08 });
    f.poly(
      [
        [MID - 7, y - 2],
        [MID + 8, y - 2],
        [MID + 8, y + 2],
        [MID - 7, y + 2],
      ],
      VOID,
    );
    for (const d of [-4, 3]) f.box(MID + d, y - 1, 4, 2, '#ffb040');
    f.box(MID, y - 9, 2, 7, R[5]);
    for (let i = -4; i < 7; i += 3) f.box(MID + i, y + 4, 2, 3, R[0]);
    return A;
  },
  hammerman(f, P) {
    const A = stance('human', { leg: 15, body: 16, w: 1.4 }),
      C = colours(P),
      K = ramp('b07c5c', '5c3a30'),
      { x, sh, hip } = A,
      y = A.head + 1;
    legs(f, A, C, { cloth: ramp('6c5048', '34262a') });
    arm(f, A, 1, [x(13), sh + 9], K, { r: 4.6, b: -0.1 });
    f.ell(x(0), sh + 7, 12, 10.4, K);
    f.poly(
      [
        [x(-6), sh + 1],
        [x(6), sh + 1],
        [x(8), hip + 9],
        [x(-8), hip + 9],
      ],
      C.leather,
      { b: -0.05 },
    );
    for (const s of [-1, 1]) f.cap(x(s * 5), sh + 2, x(s * 7), sh - 3, 1.4, 1.4, C.leather);
    belt(f, A, C.dark, GOLD);
    f.cap(MID, sh - 3, MID, sh, 5, 6, K, { b: -0.2 });
    f.ell(MID, y, 8, 8.8, K);
    f.dots(MID - 4, y - 2, ['bbbb..bbbb', '.we....we.', '...SSS....', '...SSS....'], { b: '#d8d0c8', w: '#f4ecd8', e: '#8a2418', S: K[2] });
    beard(f, MID, y, ramp('d8d0c8', '807880'), { long: 9 });
    f.ell(MID, y - 4, 8.8, 6.4, C.red, { clip: (X, Y) => Y < y - 3 });
    f.poly(
      [
        [MID - 8, y - 4],
        [MID - 14, y - 2],
        [MID - 13, y + 5],
        [MID - 8, y],
      ],
      C.red,
      { b: -0.1 },
    );
    const X = x(14),
      Y = sh + 8;
    f.cap(X, Y - 25, X, Y + 15, 1.7, 1.7, WOOD);
    f.poly(
      [
        [X - 9, Y - 33],
        [X + 9, Y - 33],
        [X + 9, Y - 20],
        [X - 9, Y - 20],
      ],
      IRON,
      { round: 0.7 },
    );
    for (const d of [-9, 6])
      f.poly(
        [
          [X + d, Y - 34],
          [X + d + 3, Y - 34],
          [X + d + 3, Y - 19],
          [X + d, Y - 19],
        ],
        GOLD,
        { b: -0.1 },
      );
    f.ell(X, Y, 3.6, 3.2, K);
    arm(f, A, -1, [x(-11), sh + 15], K, { r: 4.6, cuff: C.leather, hand: K });
    return A;
  },
  chainman(f, P) {
    const A = stance('human', { leg: 17, body: 15, w: 1.15 }),
      C = colours(P),
      { x, sh, hip } = A,
      y = A.head,
      W = ramp('6c6058', '34282c');
    legs(f, A, C, { cloth: W, boot: C.dark });
    arm(f, A, 1, [x(14), sh + 3], ROT, { r: 3.4, b: -0.1 });
    trunk(f, A, W, { wide: 9.4, folds: 1.2 });
    skirt(f, A, W, { long: 7, rag: 2.4 });
    belt(f, A, C.leather, GOLD);
    const link = (a, b, i) => (i % 2 ? f.ell(a, b, 2.4, 1.8, IRON, { b: 0.05 }) : f.box(a - 1, b - 1, 3, 2, IRON[2]));
    for (let i = 0; i < 9; i++) link(x(-9 + i * 2.1), sh + i * 1.9, i);
    for (let i = 0; i < 8; i++) link(x(9 - i * 2.1), sh + 1 + i * 1.9, i);
    f.ell(MID, y, 8, 8.8, ROT, { b: 0.05 });
    f.dots(MID - 4, y - 3, ['kkk....kkk', 'kekk..kkek', '.kk....kk.', '....kk....', '.kkkkkkkk.', '.kbkbkbkb.'], {
      k: ROT[0],
      e: EMBER,
      b: BONE[4],
    });
    f.poly(
      [
        [MID - 9, y - 3],
        [MID + 9, y - 3],
        [MID + 7, y - 10],
        [MID - 7, y - 10],
      ],
      RUST,
    );
    f.box(MID - 8, y - 4, 17, 1, RUST[1]);
    const X = x(15),
      Y = sh + 2;
    let p = [X, Y];
    for (let i = 1; i < 11; i++) {
      const q = [X + sin(i * 0.7) * 2.6, Y + i * 3.1];
      link(...q, i);
      p = q;
    }
    f.cap(p[0], p[1] + 1, p[0], p[1] + 5, 1.5, 1.5, IRON);
    f.cap(p[0], p[1] + 5, p[0] + 5, p[1] + 6, 1.6, 1.4, IRON);
    f.cap(p[0] + 5, p[1] + 6, p[0] + 6, p[1] + 1, 1.4, 0.7, IRON);
    f.ell(X, Y, 3, 2.8, ROT);
    arm(f, A, -1, [x(-13), sh + 13], ROT, { r: 3.4, hand: ROT });
    void hip;
    return A;
  },
  jelly(f) {
    const R = ramp('a8dcd4', '3f7f8a'),
      TOP = ramp('d4f4ea', '6cb0b0'),
      IN = ramp('d2ecd8', '6fa8a4'),
      X = MID,
      y = 26,
      w = 27,
      q = 11,
      h = 34;
    // A cube that sags a little: its top, and the two sides that can be seen.
    f.poly(
      [
        [X - w, y + q + 2],
        [X, y + 2 * q],
        [X, y + 2 * q + h],
        [X - w - 1, y + q + h],
      ],
      R,
      { b: 0.02 },
    );
    f.poly(
      [
        [X, y + 2 * q],
        [X + w, y + q + 2],
        [X + w + 1, y + q + h],
        [X, y + 2 * q + h],
      ],
      R,
      { b: -0.22 },
    );
    // What it has eaten hangs inside.
    skull(f, X - 13, y + q + 18, IN, { glow: IN[0], crack: 0 });
    bone(f, X - 20, y + q + 33, X - 8, y + q + 37, 1.5, IN);
    bone(f, X + 7, y + q + 20, X + 12, y + q + 34, 1.5, IN);
    bone(f, X + 17, y + q + 14, X + 21, y + q + 25, 1.3, IN);
    f.ell(X + 5, y + q + 41, 2.6, 2.4, ramp('e0c060', '8a8448'));
    for (const [a, b, r] of [
      [-22, 14, 1.6],
      [-4, 36, 2],
      [4, 16, 1.4],
      [22, 32, 1.8],
      [13, 40, 1.3],
    ])
      f.ell(X + a, y + q + b, r, r, TOP, { line: false, b: 0.1 });
    f.poly(
      [
        [X, y],
        [X + w, y + q],
        [X, y + 2 * q],
        [X - w, y + q],
      ],
      TOP,
      { b: 0.1 },
    );
    f.ell(X - 6, y + q - 1, 9, 3, ramp('f4fff8', 'b0dcd4'), { line: false, b: 0.2 });
    f.box(X, y + 2 * q + 1, 1, h - 2, TOP[4]);
    for (const a of [5, 14]) f.dots(X + a, y + q + 13 - a * 0.36, ['ee', 'ew', 'ee'], { e: '#78e060', w: '#f0ffd0' });
    // It leaves a wet edge where it stands.
    f.ell(X - 20, 73, 6, 2.4, R, { b: -0.1 });
    f.ell(X + 19, 72, 6, 2.4, R, { b: -0.2 });
    return { head: 44, sh: 60 };
  },
  slag(f) {
    const A = stance('human', { leg: 14, body: 24, w: 1.6 }),
      R = SLAG,
      { x, sh, hip, foot } = A,
      y = A.head + 7,
      vein = (...P) =>
        P.forEach((p, i) => {
          if (i) f.cap(...P[i - 1], ...p, 1.1, 1, LAVA, { line: false, b: 0.35 });
        });
    for (const s of [1, -1]) {
      f.cap(x(s * 6), hip - 2, x(s * 7), foot - 5, 7, 6, R, { b: s > 0 ? -0.2 : 0 });
      f.ell(x(s * 7) + 1, foot - 2, 8.4, 4, R, { b: s > 0 ? -0.2 : 0, clip: (X, Y) => Y < foot });
      vein([x(s * 7) - 2, hip + 4], [x(s * 7) + 1, hip + 8], [x(s * 7), foot - 3]);
    }
    f.ell(x(0), sh + 12, 15, 15.4, R);
    for (const [a, b] of [
      [-6, 4],
      [5, 7],
      [-3, 18],
      [7, 17],
    ])
      f.ell(x(a), sh + b, 6, 5, R, { b: a < 0 ? 0.1 : -0.05 });
    for (const s of [1, -1]) {
      const b = s > 0 ? -0.14 : 0;
      f.cap(x(s * 11), sh + 5, x(s * 14), sh + 18, 6, 6, R, { b });
      f.cap(x(s * 14), sh + 18, x(s * 13), sh + 28, 6, 6.6, R, { b });
      f.ell(x(s * 10), sh + 3, 8.4, 7.4, R, { b });
      vein([x(s * 12), sh + 1], [x(s * 13), sh + 7], [x(s * 15), sh + 12], [x(s * 13), sh + 20], [x(s * 14), sh + 26]);
      for (const d of [-3, 1, 4]) f.box(x(s * 13) + d, sh + 30, 1, 4, R[0]);
    }
    f.poly(
      [
        [x(0), sh + 5],
        [x(5.6), sh + 13],
        [x(0), sh + 22],
        [x(-5.6), sh + 13],
      ],
      LAVA,
      { b: 0.15 },
    );
    f.poly(
      [
        [x(0), sh + 9],
        [x(2.8), sh + 13],
        [x(0), sh + 18],
        [x(-2.8), sh + 13],
      ],
      CORE,
      { line: false },
    );
    vein([x(-5), sh + 13], [x(-9), sh + 10]);
    vein([x(5), sh + 14], [x(8), sh + 19]);
    vein([x(0), sh + 22], [x(-2), hip]);
    f.ell(MID, y, 10.6, 8.8, R, { b: 0.1 });
    f.dots(
      MID - 6,
      y - 2,
      [
        'yyy......yyy.',
        '.yyyy..yyyy..',
        '..wwy..yww...',
        '.............',
        '.............',
        '.yyyyyyyyyy..',
        'ywywywywywyy.',
        '.yyyyyyyyyy..',
      ],
      { y: '#ffa830', w: '#fff4b0' },
    );
    vein([MID - 2, y - 8], [MID + 1, y - 5], [MID, y - 3]);
    return A;
  },
  corvane(f, P) {
    const A = stance('human', { leg: 20, body: 17, w: 1.3 }),
      C = colours(P),
      V = ramp('8a4cc8', '44246c'),
      { x, sh, hip } = A,
      y = A.head - 3,
      h = [x(13), sh + 10];
    cloak(f, A, V, { wide: 13, end: 1 });
    arm(f, A, 1, [h[0] - 2, h[1]], V, { r: 4.6, b: -0.1 });
    gown(f, A, C.white, { wide: 12, hem: C.gold, folds: 3 });
    f.poly(
      [
        [x(-8), sh],
        [x(8), sh],
        [x(9), hip + 9],
        [x(-9), hip + 9],
      ],
      V,
      { folds: 2 },
    );
    f.poly(
      [
        [x(-3), sh],
        [x(3.4), sh],
        [x(4), hip + 12],
        [x(-3.4), hip + 12],
      ],
      C.gold,
    );
    for (let i = 4; i < 26; i += 6) f.dots(x(0) - 1, sh + i, ['.v.', 'vvv', '.v.'], { v: V[2] });
    arm(f, A, -1, [x(-12), sh + 15], V, { r: 4.6 });
    claw(f, x(-12), sh + 17, BONE);
    f.ell(x(-12), sh + 13, 4.6, 1.8, C.gold);
    collar(f, A, C.white, 8, 5);
    skull(f, MID, y + 1, BONE, { glow: '#c080ff', crack: 0 });
    f.poly(
      [
        [MID - 8.6, y - 3],
        [MID - 9.4, y - 12],
        [MID - 4, y - 22],
        [MID, y - 25],
        [MID + 4, y - 22],
        [MID + 9.4, y - 12],
        [MID + 8.6, y - 3],
      ],
      C.white,
    );
    f.poly(
      [
        [MID - 9, y - 6],
        [MID + 9, y - 6],
        [MID + 8.8, y - 2.6],
        [MID - 8.8, y - 2.6],
      ],
      C.gold,
    );
    f.box(MID - 1, y - 21, 3, 15, C.gold[3]);
    f.box(MID - 5, y - 15, 11, 3, C.gold[3]);
    f.box(MID - 1, y - 21, 1, 15, C.gold[5]);
    const X = h[0];
    f.cap(X, sh - 14, X, 81, 1.5, 1.5, C.gold);
    let p = [X, sh - 14];
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI - i * 0.42,
        r = 6.4 - i * 0.26,
        q = [X + 5 + cos(a) * r, sh - 17 + sin(-a) * -r];
      f.cap(...p, ...q, 1.5, 1.4, C.gold, { line: i < 2 });
      p = q;
    }
    f.ell(X + 5, sh - 17, 1.8, 1.8, ramp('f0d8ff', 'a060f0'), { line: false });
    f.dots(X - 2, h[1] - 2, ['bbbb', 'cccc', 'bbbb', 'cccc'], { b: BONE[4], c: BONE[1] });
    return A;
  },
  halvard(f, P) {
    const A = stance('human', { leg: 20, body: 21, w: 1.55 }),
      C = colours(P),
      R = BRONZE,
      { x, sh, hip, foot } = A,
      y = A.head - 1,
      h = [x(14), sh + 7],
      hot = (...Q) =>
        Q.forEach((q, i) => {
          if (i) f.cap(...Q[i - 1], ...q, 1, 0.9, LAVA, { line: false, b: 0.35 });
        });
    for (const s of [1, -1]) {
      const b = s > 0 ? -0.18 : 0;
      f.cap(x(s * 4.4), hip, x(s * 5), hip + 10, 6, 5, R, { b });
      f.cap(x(s * 5), hip + 10, x(s * 5.4), foot - 5, 5, 4.4, R, { b });
      f.ell(x(s * 5), hip + 9, 5, 3.6, R, { b: b + 0.1 });
      f.ell(x(s * 5.4) + 2, foot - 2, 7.6, 3.8, R, { b, clip: (X, Y) => Y < foot });
      hot([x(s * 5) - 1, hip + 3], [x(s * 5) + 1, hip + 6]);
      hot([x(s * 5.4), hip + 13], [x(s * 5.4) + 1, foot - 6]);
    }
    arm(f, A, 1, [h[0] - 2, h[1]], R, { r: 5, b: -0.12 });
    f.ell(x(0), sh + 9, 13.4, 13, R);
    f.poly(
      [
        [x(-5), sh + 5],
        [x(5), sh + 5],
        [x(3), sh + 12],
        [x(0), sh + 16],
        [x(-3), sh + 12],
      ],
      LAVA,
      { b: 0.1 },
    );
    f.poly(
      [
        [x(-2.6), sh + 7],
        [x(2.6), sh + 7],
        [x(0), sh + 13],
      ],
      CORE,
      { line: false },
    );
    hot([x(-5), sh + 8], [x(-8), sh + 12]);
    hot([x(5), sh + 9], [x(7), sh + 14]);
    f.poly(
      [
        [x(-7), hip - 3],
        [x(7), hip - 3],
        [x(7), hip + 1],
        [x(-7), hip + 1],
      ],
      C.gold,
    );
    f.poly(
      [
        [x(-3), hip],
        [x(3), hip],
        [x(2), hip + 10],
        [x(-2), hip + 10],
      ],
      C.red,
    );
    arm(f, A, -1, [x(-12), sh + 18], R, { r: 5 });
    f.ell(x(-12), sh + 20, 5, 4.4, R);
    for (const d of [-2, 1]) f.box(x(-12) + d, sh + 21, 1, 3, R[0]);
    for (const s of [1, -1]) {
      f.ell(x(s * 9.4), sh + 1, 7.4, 6.6, R, { b: s > 0 ? -0.1 : 0.06 });
      f.ell(x(s * 9.4), sh, 2.4, 2, LAVA, { b: 0.2 });
    }
    f.ell(MID, y, 9, 9.6, R, { b: 0.08 });
    f.dots(MID - 5, y - 3, ['kkkk...kkkk', '.ww.....ww.', '.yy.....yy.', '.....SS....', '....SSS....'], {
      k: R[1],
      w: '#fff4b0',
      y: '#ff9a30',
      S: R[2],
    });
    beard(f, MID, y, C.white, { long: 15, wide: 8 });
    f.poly(
      [
        [MID - 9, y - 10],
        [MID + 9, y - 10],
        [MID + 9.6, y - 4.6],
        [MID - 9.6, y - 4.6],
      ],
      R,
      { b: 0.1 },
    );
    f.ell(MID, y - 9, 9, 4.6, R, { clip: (X, Y) => Y < y - 9 });
    for (const d of [-6, 0, 6]) f.box(MID + d, y - 8, 2, 2, C.gold[5]);
    f.cap(h[0], sh - 15, h[0], sh + 30, 1.8, 1.8, WOOD);
    f.poly(
      [
        [h[0] - 5, sh - 29],
        [h[0] + 5, sh - 29],
        [h[0] + 9, sh - 20],
        [h[0] + 12, sh - 11],
        [h[0] - 12, sh - 11],
        [h[0] - 9, sh - 20],
      ],
      C.gold,
    );
    f.poly(
      [
        [h[0] - 12, sh - 13],
        [h[0] + 12, sh - 13],
        [h[0] + 13, sh - 9.6],
        [h[0] - 13, sh - 9.6],
      ],
      C.gold,
      { b: 0.1 },
    );
    f.ell(h[0], sh - 29, 5, 2.8, C.gold, { b: 0.1 });
    hot([h[0] - 1, sh - 26], [h[0] + 2, sh - 21], [h[0], sh - 16]);
    f.ell(h[0], h[1], 4.6, 4, R, { b: 0.06 });
    f.box(h[0] - 1, h[1] - 1, 1, 3, R[0]);
    f.box(h[0] + 2, h[1] - 1, 1, 3, R[0]);
    return A;
  },
  bell(f) {
    const X = MID,
      F = ramp('6c6478', '342c40');
    for (const s of [1, -1])
      f.poly(
        [
          [X + s * 13 - 2, 40],
          [X + s * 13 + 2, 40],
          [X + s * 13 + 2, 74],
          [X + s * 13 - 2, 74],
        ],
        IRON,
        { b: s > 0 ? -0.2 : 0 },
      );
    f.poly(
      [
        [X - 18, 37],
        [X + 18, 37],
        [X + 18, 42],
        [X - 18, 42],
      ],
      F,
      { b: 0.1 },
    );
    for (const s of [1, -1]) f.ell(X + s * 13, 36, 2.6, 2.6, GOLD);
    f.ell(X, 72, 4, 4, ramp('f0d8ff', 'a060f0'));
    f.cap(X, 42, X, 46, 1.6, 1.6, IRON);
    f.ell(X, 47, 3, 2.4, GOLD);
    f.poly(
      [
        [X - 4.6, 47],
        [X + 4.6, 47],
        [X + 7.4, 53],
        [X + 7.6, 60],
        [X + 11, 67],
        [X - 11, 67],
        [X - 7.6, 60],
        [X - 7.4, 53],
      ],
      GOLD,
    );
    f.poly(
      [
        [X - 11, 65],
        [X + 11, 65],
        [X + 12, 69],
        [X - 12, 69],
      ],
      GOLD,
      { b: 0.1 },
    );
    f.box(X - 7, 56, 15, 1, GOLD[1]);
    f.box(X - 7, 58, 15, 1, GOLD[1]);
    f.dots(X - 1, 60, ['.v.', 'vVv', '.v.', '.v.'], { v: '#a060f0', V: '#f0d8ff' });
    f.box(X - 5, 50, 2, 13, GOLD[5]);
    f.poly(
      [
        [X - 18, 74],
        [X + 18, 74],
        [X + 20, 78],
        [X - 20, 78],
      ],
      STONE,
      { b: 0.1, tilt: -0.3 },
    );
    f.poly(
      [
        [X - 21, 78],
        [X + 21, 78],
        [X + 21, 83],
        [X - 21, 83],
      ],
      STONE,
    );
    for (const a of [-12, -2, 9]) f.box(X + a, 78, 1, 5, STONE[1]);
    return { head: 56, hx: X, sh: 40 };
  },
  chime(f) {
    tollingBell(f, GOLD);
    return { head: 60, sh: 60 };
  },
  dullbell(f) {
    tollingBell(f, ramp('7a6a50', '40342c'));
    return { head: 60, sh: 60 };
  },
  chest(f) {
    const X = MID,
      D = ramp('8a5630', '4e2c1c');
    f.poly(
      [
        [X - 14, 70],
        [X + 14, 70],
        [X + 14, 82],
        [X - 14, 82],
      ],
      D,
    );
    for (const y of [73, 77]) f.box(X - 13, y, 27, 1, D[1]);
    f.poly(
      [
        [X - 14, 69],
        [X - 13, 63],
        [X - 9, 60],
        [X + 9, 60],
        [X + 13, 63],
        [X + 14, 69],
      ],
      WOOD,
      { tilt: -0.25 },
    );
    f.box(X - 12, 64, 25, 1, WOOD[1]);
    f.poly(
      [
        [X - 15, 68],
        [X + 15, 68],
        [X + 15, 71],
        [X - 15, 71],
      ],
      GOLD,
    );
    for (const a of [-11, 9]) {
      f.poly(
        [
          [X + a, 60],
          [X + a + 3, 60],
          [X + a + 3, 82],
          [X + a, 82],
        ],
        GOLD,
      );
      f.box(X + a + 1, 74, 1, 1, GOLD[1]);
      f.box(X + a + 1, 79, 1, 1, GOLD[1]);
      f.box(X + a + 1, 64, 1, 1, GOLD[5]);
    }
    f.poly(
      [
        [X - 3.4, 67],
        [X + 3.4, 67],
        [X + 3.4, 73],
        [X, 75.4],
        [X - 3.4, 73],
      ],
      GOLD,
      { b: 0.15 },
    );
    f.box(X - 1, 69, 2, 2, GOLD[0]);
    f.box(X - 0.5, 71, 1, 2, GOLD[0]);
    return { head: 62, hx: X, sh: 40 };
  },
};
export const isMonster = k => !!FOES[k];
/** Paints an enemy, the bell or the chest. `P` is the colour of every letter. */
export function monster(k, P, o = {}) {
  const f = thing(80, 92),
    A = FOES[k](f, P);
  return f.done({ ...o, face: [(A.hx ?? MID) - 20, A.head - 14], neck: A.sh - 1 });
}
void round;
void hairBack;
