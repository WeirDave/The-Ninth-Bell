// Those of the Foundry who came from the 3D version: the priest who rings, the hound with a fire in it, the knight who burns, and the chest that is none.
// They are built from the same parts as everybody in monsters.js.
import { ramp } from './model.js';
import { stance, colours, legs, arm, fist, gown, trunk, belt, skirt, cloak, pauldron, collar, plate, hood, flameAt } from './figures.js';
import { hold } from './arms.js';

const MID = 40,
  GROUND = 82,
  EMBER = '#ffb040';
const COAL = ramp('5c4a4c', '201620'),
  SOOT = ramp('847a80', '2c2630', '544c58'),
  VOID = ramp('2a2032', '160f1e'),
  LAVA = ramp('ffb040', 'd8441c'),
  CORE = ramp('fff0a0', 'ff9a30'),
  BONE = ramp('ede3c4', 'a08e74'),
  GOLD = ramp('f4c458', 'a06c24'),
  WOOD = ramp('a06a3c', '5c3820'),
  PLANK = ramp('8a5630', '4e2c1c'),
  FLESH = ramp('d0586c', '74203c'),
  WINE = ramp('8c3436', '40161e');

/** Cracks through which the fire inside can be seen. */
const crack = (f, ...P) =>
  P.forEach((p, i) => {
    if (i) f.cap(...P[i - 1], ...p, 1, 0.8, LAVA, { line: false, b: 0.35 });
  });

export const SMELTED = {
  /** A priest in a deep hood, with a handbell held high and a chain of small bells round his neck. */
  ringer(f, P) {
    const A = stance('human', { leg: 19, body: 16 }),
      C = colours(P),
      { x, sh, hip } = A,
      X = x(15),
      Y = sh - 5;
    arm(f, A, 1, [X, Y + 2], WINE, { r: 3.8, b: -0.12 });
    gown(f, A, WINE, { hem: GOLD, wide: 14 });
    trunk(f, A, WINE, { folds: 1.4 });
    f.poly(
      [
        [x(-3.4), sh + 2],
        [x(3.4), sh + 2],
        [x(4.4), GROUND - 6],
        [x(0), GROUND - 2],
        [x(-4.4), GROUND - 6],
      ],
      GOLD,
      { b: -0.12, folds: 1 },
    );
    f.dots(x(-1) - 2, hip + 4, ['..k..', '.kkk.', '.kkk.', 'kkkkk', '..k..'], { k: WINE[1] });
    belt(f, A, C.dark, GOLD);
    collar(f, A, WINE, 11, 7, { folds: 1.3, b: 0.06 });
    for (const [a, b] of [
      [-7, 4],
      [-3.6, 6.6],
      [0.4, 7.6],
      [4.4, 6.6],
      [7.6, 4],
    ])
      f.ell(x(a), sh + b, 1.7, 1.9, GOLD);
    hood(f, MID, A.head, WINE, { deep: 1, tip: 3 });
    f.ell(MID + 1, A.head + 1, 5.8, 6.4, VOID, { b: -0.6 });
    f.dots(MID - 2, A.head - 1, ['ee..ee', '.e..e.'], { e: '#ff9a4a' });
    // The bell is as large as his head.
    f.cap(X, Y, X, Y - 5, 1.5, 1.5, WOOD);
    f.poly(
      [
        [X - 3, Y - 19],
        [X + 3, Y - 19],
        [X + 5, Y - 10],
        [X + 9, Y - 4],
        [X - 9, Y - 4],
        [X - 5, Y - 10],
      ],
      GOLD,
    );
    f.ell(X, Y - 4, 9, 1.8, GOLD, { b: -0.2 });
    f.ell(X + 1, Y - 2, 2, 2, GOLD);
    crack(f, [X - 3, Y - 16], [X - 1, Y - 12], [X - 4, Y - 7]);
    fist(f, [X, Y + 1], C.skin);
    arm(f, A, -1, [x(-12), sh + 14], WINE, { r: 3.8, hand: C.skin });
    return A;
  },
  /** Black, lean and burning: the fire shows between its ribs and behind its teeth. */
  hellhound(f) {
    const R = COAL,
      X = MID - 3,
      y = 60,
      leg = (a, d, b) => {
        f.cap(X + a, y + 1, X + a + d, 70, 3.6, 2.4, R, { b });
        f.cap(X + a + d, 70, X + a + 1, 79, 2.2, 1.8, R, { b });
        f.ell(X + a + 3.4, 80.6, 4.2, 2, R, { b, clip: (p, q) => q < GROUND });
        for (const e of [4, 6]) f.box(X + a + e, 80, 1, 2, BONE[4]);
      };
    leg(10, 3, -0.3);
    leg(-9, -3, -0.3);
    f.cap(X - 14, y - 6, X - 24, y - 13, 2.4, 1.6, R);
    flameAt(f, X - 25, y - 12, 0.75);
    f.cap(X - 11, y - 2, X + 10, y - 3, 7.6, 9.4, R);
    for (let i = -5; i <= 7; i += 4) crack(f, [X + i, y - 6], [X + i + 1.6, y - 1], [X + i + 0.6, y + 4]);
    for (const [a, b, s] of [
      [-9, -9, 0.55],
      [-3, -10, 0.7],
      [4, -12, 0.85],
      [10, -15, 0.95],
    ])
      flameAt(f, X + a, y + b + 2, s);
    leg(14, 4, 0);
    leg(-13, -4, 0);
    f.ell(X - 12, y - 1, 6, 7, R, { b: 0.05 });
    const hx = X + 21,
      hy = y - 13;
    f.cap(X + 11, y - 6, hx - 2, hy + 2, 6, 5, R);
    // The lower jaw hangs open.
    f.poly(
      [
        [hx - 2, hy + 4],
        [hx + 11, hy + 9],
        [hx + 10, hy + 12],
        [hx - 1, hy + 9],
      ],
      R,
      { b: -0.12 },
    );
    f.poly(
      [
        [hx, hy + 3],
        [hx + 12, hy + 4],
        [hx + 10.6, hy + 9],
        [hx + 1, hy + 6],
      ],
      LAVA,
      { b: 0.25, line: false },
    );
    f.cap(hx + 2, hy + 5, hx + 8, hy + 6.4, 1.4, 1, CORE, { line: false, b: 0.3 });
    f.ell(hx, hy, 7, 6.4, R, { b: 0.08 });
    f.poly(
      [
        [hx + 2, hy - 4],
        [hx + 12, hy - 1],
        [hx + 14, hy + 3],
        [hx + 2, hy + 4],
      ],
      R,
      { b: 0.06 },
    );
    for (let i = 3; i < 13; i += 3) f.box(hx + i, hy + 3, 1, 3, BONE[5]);
    for (let i = 4; i < 10; i += 3) f.box(hx + i, hy + 7, 1, 2, BONE[4]);
    f.dots(hx, hy - 3, ['ee.', '.ee'], { e: EMBER });
    for (const [a, b] of [
      [-5, 0.05],
      [1, -0.12],
    ])
      f.poly(
        [
          [hx + a - 2, hy - 4],
          [hx + a - 3, hy - 13],
          [hx + a + 3, hy - 5],
        ],
        R,
        { b },
      );
    return { head: hy, hx: hx + 1, sh: 40 };
  },
  /** A knight in black plate with a fire where he used to be. */
  revenant(f, P) {
    const A = stance('human', { leg: 21, body: 17, w: 1.16 }),
      C = { ...colours(P), steel: SOOT },
      { x, sh, hip } = A,
      y = A.head,
      [X, Y] = [A.hand[0] - 1, A.hand[1] + 2];
    cloak(f, A, WINE, { rag: 3 });
    legs(f, A, C, { plate: true });
    arm(f, A, 1, [X - 2, Y], SOOT, { b: -0.1, r: 3.3 });
    plate(f, A, C);
    skirt(f, A, WINE, { long: 9, rag: 2.4 });
    belt(f, A, C.dark, GOLD);
    crack(f, [x(-4), sh + 3], [x(-1), sh + 6], [x(-3), sh + 9], [x(1), sh + 13]);
    crack(f, [x(5), sh + 4], [x(3), sh + 8], [x(6), sh + 11]);
    crack(f, [x(-5), hip + 9], [x(-4), hip + 13], [x(-5.4), GROUND - 5]);
    pauldron(f, A, 1, SOOT, -0.1);
    pauldron(f, A, -1, SOOT);
    for (const [a, b, s] of [
      [-4, -7, 0.8],
      [4, -7, 0.75],
      [0, -9, 1.05],
    ])
      flameAt(f, MID + a, y + b, s);
    f.ell(MID, y, 9, 9.6, SOOT);
    f.poly(
      [
        [MID - 6, y - 3.4],
        [MID + 8.4, y - 3.4],
        [MID + 7.6, y + 1.6],
        [MID - 5.4, y + 1.6],
      ],
      LAVA,
      { b: -0.1 },
    );
    f.dots(MID - 4, y - 2, ['ww....ww', '.ww..ww.'], { w: '#fff4b0' });
    for (let i = -4; i < 8; i += 3) f.box(MID + i, y + 3.4, 1, 5, LAVA[4]);
    f.cap(MID + 1.4, y - 9, MID + 1.6, y + 9, 1, 1, SOOT, { b: 0.2 });
    hold(f, 'great', X, Y, { ...P, 1: 'ffb878', 2: 'c86838', 3: '6c2c20' });
    fist(f, [X, Y], SOOT);
    arm(f, A, -1, [x(-11), sh + 15], SOOT, { r: 3.3, hand: SOOT });
    return A;
  },
  /** A chest with its lid thrown back, and far more inside than there should be. */
  mimic(f) {
    const X = MID,
      band = (a, y0, y1) =>
        f.poly(
          [
            [X + a, y0],
            [X + a + 4, y0],
            [X + a + 4, y1],
            [X + a, y1],
          ],
          GOLD,
        );
    for (const a of [-19, 14]) {
      f.cap(X + a, 76, X + a - (a < 0 ? 5 : -10), 79, 3, 2, FLESH, { b: -0.1 });
      f.ell(X + a - (a < 0 ? 6 : -11), 80, 3.4, 2, FLESH, { b: -0.1 });
    }
    // The lid
    f.poly(
      [
        [X - 21, 54],
        [X - 20, 41],
        [X - 14, 34],
        [X + 14, 34],
        [X + 20, 41],
        [X + 21, 54],
      ],
      PLANK,
      { tilt: -0.25 },
    );
    for (const a of [-16, 12]) band(a, 35, 54);
    for (const y of [40, 46]) f.box(X - 19, y, 39, 1, PLANK[1]);
    // Everything between the lid and the box
    f.poly(
      [
        [X - 20, 53],
        [X + 20, 53],
        [X + 20, 68],
        [X - 20, 68],
      ],
      VOID,
    );
    f.ell(X, 65, 16, 6, FLESH, { b: -0.2, line: false });
    for (const s of [-1, 1]) {
      f.ell(X + s * 9, 48, 5, 4.6, BONE, { b: 0.1 });
      f.box(X + s * 9 + 1, 46, 2, 5, '#28101c');
      f.box(X + s * 9 - 1, 48, 1, 2, '#e0a020');
    }
    f.poly(
      [
        [X - 21, 66],
        [X + 21, 66],
        [X + 20, GROUND],
        [X - 20, GROUND],
      ],
      PLANK,
    );
    for (const y of [71, 77]) f.box(X - 19, y, 39, 1, PLANK[1]);
    for (const a of [-16, 12]) band(a, 66, GROUND);
    for (let i = -18; i < 18; i += 6) {
      f.poly(
        [
          [X + i, 53],
          [X + i + 5, 53],
          [X + i + 2.5, 61],
        ],
        BONE,
        { b: 0.1 },
      );
      f.poly(
        [
          [X + i + 3, 67],
          [X + i + 8, 67],
          [X + i + 5.5, 60],
        ],
        BONE,
      );
    }
    // The tongue hangs over the edge and licks the floor.
    f.cap(X - 2, 64, X + 5, 70, 4.6, 4.2, FLESH, { b: 0.1 });
    f.cap(X + 5, 70, X + 7, 78, 4.2, 3, FLESH, { b: 0.1 });
    f.cap(X + 7, 78, X + 14, 80, 3, 1.4, FLESH, { b: 0.1 });
    f.cap(X, 65, X + 6, 74, 0.7, 0.6, FLESH, { b: -0.5, line: false });
    return { head: 50, hx: X, sh: 62 };
  },
};
