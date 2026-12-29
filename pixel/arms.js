// Weapons in people's hands, built from parts like the people themselves (see model.js). Every one of them is held at (x, y).
import { ramp } from './model.js';

const { sin, sqrt } = Math;
/** What a weapon is painted with: 1, 2 and 3 are metal, 4 and 5 wood, 6 is gold. The smith and the finds change these letters. */
const kit = P => ({ m: ramp(P[1], P[3], P[2]), w: ramp(P[4], P[5]), y: ramp(P[6], P.Y), d: ramp('5c4038', '34222a'), r: ramp(P.r, P.R) });
const blade = (f, K, x, y, len, w, bend = 0) => {
  const C = { 2: [5, 2], 3: [5, 4, 2], 4: [5, 4, 2, 2], 5: [5, 4, 3, 2, 2], 6: [5, 4, 3, 1, 3, 2] }[w];
  for (let i = 0; i < len; i++) {
    const t = i / len,
      X = Math.round(x - w / 2 + bend * t * t),
      tip = Math.max(0, w - (len - i));
    C.forEach((c, j) => {
      if (j >= tip >> 1 && j < w - ((tip + 1) >> 1)) f.box(X + j, y - i, 1, 1, K.m[c]);
    });
  }
};
const guard = (f, K, x, y, w) =>
  f.poly(
    [
      [x - w / 2, y - 1.4],
      [x + w / 2, y - 1.4],
      [x + w / 2, y + 1.2],
      [x - w / 2, y + 1.2],
    ],
    K.y,
    { round: 0.5 },
  );
const hilt = (f, K, x, y, w, n = 4) => {
  f.cap(x, y - 2, x, y + n, 1.2, 1.2, K.d);
  f.ell(x, y + n + 1.6, 1.9, 1.7, K.y);
  guard(f, K, x, y - 4, w);
};
const sword = (len, w, g, n) => (f, K, x, y) => {
  blade(f, K, x, y - 5, len, w);
  hilt(f, K, x, y, g, n);
};
const shaft = (f, K, x, a, b, r = 1.2) => f.cap(x, a, x, b, r, r, K.w);
const point = (f, K, x, y, len, w = 4) =>
  f.poly(
    [
      [x, y - len],
      [x + w / 2 + 0.5, y - len * 0.35],
      [x + 1, y],
      [x - 1, y],
      [x - w / 2 - 0.5, y - len * 0.35],
    ],
    K.m,
    { round: 0.9 },
  );
const cord = (f, x, a, b, dx, c) => {
  for (let y = a; y <= b; y++) f.box(x + dx(y), y, 1, 1, c);
};
const bow = (r, d, tips, grip) => (f, K, x, y) => {
  let p = null;
  const X = t => x + 1 - d * t * t,
    c = tips ? K.y : K.w;
  cord(f, x, y - r + 1, y + r - 1, () => -d, '#d8d0c0');
  for (let i = -8; i <= 8; i++) {
    const t = i / 8,
      q = [X(t) + (tips && Math.abs(t) > 0.8 ? (Math.abs(t) - 0.8) * 12 : 0), y + r * t];
    if (p) f.cap(...p, ...q, 1.5 - Math.abs(t) * 0.5, 1.5 - Math.abs(t) * 0.5, Math.abs(t) > 0.8 ? c : K.w, { line: false });
    p = q;
  }
  f.cap(x + 1, y - 2.5, x + 1, y + 2.5, 1.7, 1.7, grip ? K.r : K.d, { line: false });
};
const spikes = (f, K, x, y, r) => {
  for (const [a, b] of [
    [0, -1],
    [1, 0],
    [-1, 0],
    [0.72, -0.72],
    [-0.72, -0.72],
    [0.72, 0.72],
    [-0.72, 0.72],
  ])
    f.box(x + a * r - 0.5, y + b * r - 0.5, 1, 1, K.m[5]);
};

const HELD = {
  sword: sword(26, 4, 11, 4),
  broad: sword(22, 5, 11, 4),
  short: sword(16, 4, 8, 3),
  great: sword(33, 5, 13, 7),
  bastard: sword(30, 4, 12, 6),
  scimitar: (f, K, x, y) => {
    blade(f, K, x - 1, y - 5, 22, 4, 5);
    hilt(f, K, x, y, 8, 3);
  },
  dirk: sword(11, 3, 6, 2),
  stiletto: sword(13, 2, 5, 2),
  // The second one is in the other hand, see `secondKnife`. Two blades side by side in one fist looked like candles on a dish.
  knives: sword(12, 3, 6, 2),
  knife: sword(9, 3, 4, 2),
  axe: (f, K, x, y) => {
    shaft(f, K, x, y - 26, y + 12);
    for (const s of [-1, 1])
      f.poly(
        [
          [x + s, y - 24],
          [x + s * 7, y - 28],
          [x + s * 8.4, y - 21],
          [x + s * 7, y - 14],
          [x + s, y - 18],
        ],
        K.m,
        { round: 0.7, b: s < 0 ? 0.1 : -0.1 },
      );
    f.ell(x, y - 21, 1.8, 2.4, K.y);
    f.box(x - 8, y - 25, 1, 7, K.m[5]);
  },
  halberd: (f, K, x, y) => {
    shaft(f, K, x, y - 26, y + 18);
    point(f, K, x, y - 25, 10);
    f.poly(
      [
        [x + 1, y - 24],
        [x + 8, y - 27],
        [x + 8.6, y - 20],
        [x + 6, y - 15],
        [x + 1, y - 18],
      ],
      K.m,
    );
    f.poly(
      [
        [x - 1, y - 23],
        [x - 6, y - 21],
        [x - 1, y - 19],
      ],
      K.m,
    );
  },
  spear: (f, K, x, y) => {
    shaft(f, K, x, y - 25, y + 18);
    point(f, K, x, y - 24, 11, 5);
    f.box(x - 1, y - 24, 3, 2, K.y[3]);
  },
  pike: (f, K, x, y) => {
    shaft(f, K, x, y - 30, y + 18);
    point(f, K, x, y - 29, 10, 3);
  },
  trident: (f, K, x, y) => {
    shaft(f, K, x, y - 23, y + 18);
    f.cap(x - 4, y - 24, x + 4, y - 24, 1.1, 1.1, K.m);
    for (const d of [-4, 0, 4]) {
      f.cap(x + d, y - 24, x + d, y - 32 - (d ? 0 : 2), 1, 0.8, K.m, { line: false });
      f.box(x + d - 0.5, y - 33 - (d ? 0 : 2), 1, 1, K.m[5]);
    }
  },
  lucerne: (f, K, x, y) => {
    shaft(f, K, x, y - 26, y + 18);
    point(f, K, x, y - 25, 9, 3);
    f.poly(
      [
        [x - 1, y - 25],
        [x + 6, y - 26],
        [x + 6, y - 19],
        [x - 1, y - 20],
      ],
      K.m,
    );
    f.poly(
      [
        [x - 1, y - 24],
        [x - 7, y - 21],
        [x - 1, y - 20],
      ],
      K.m,
    );
  },
  mace: (f, K, x, y) => {
    shaft(f, K, x, y - 14, y + 5);
    f.ell(x, y - 18, 4.6, 5, K.m);
    for (const d of [-3, 0, 3]) f.box(x + d - 0.5, y - 21, 1, 7, K.m[d ? 1 : 5]);
    f.box(x - 1, y - 24, 2, 2, K.y[4]);
    f.ell(x, y + 6, 1.8, 1.6, K.y);
  },
  morning: (f, K, x, y) => {
    shaft(f, K, x, y - 14, y + 5);
    f.ell(x, y - 18, 4.4, 4.4, K.m);
    spikes(f, K, x, y - 18, 6);
    f.ell(x, y + 6, 1.6, 1.5, K.y);
  },
  flail: (f, K, x, y) => {
    shaft(f, K, x, y - 14, y + 6);
    for (const [a, b] of [
      [1, -16],
      [3, -17],
      [5, -16],
      [6, -14],
      [6, -12],
    ])
      f.box(x + a, y + b, 1, 1, K.m[4]);
    f.ell(x + 6, y - 7.5, 3.6, 3.6, K.m);
    spikes(f, K, x + 6, y - 7.5, 4.8);
  },
  hammer: (f, K, x, y) => {
    shaft(f, K, x, y - 20, y + 6);
    f.poly(
      [
        [x - 6, y - 24],
        [x + 6, y - 24],
        [x + 6, y - 16],
        [x - 6, y - 16],
      ],
      K.m,
      { round: 0.7 },
    );
    f.box(x - 1, y - 24, 3, 8, K.y[3]);
    f.box(x - 1, y - 24, 1, 8, K.y[5]);
  },
  club: (f, K, x, y) => {
    f.cap(x + 1, y - 17, x, y + 5, 3.6, 1.4, K.w);
    for (const [a, b] of [
      [-1, -17],
      [2, -14],
      [0, -10],
    ])
      f.box(x + a, y + b, 2, 1, K.w[1]);
  },
  staff: (f, K, x, y) => {
    shaft(f, K, x, y - 26, y + 18, 1.4);
    for (const s of [-1, 1]) {
      f.cap(x, y - 26, x + s * 3.6, y - 29, 1.1, 1.1, K.w, { line: false });
      f.cap(x + s * 3.6, y - 29, x + s * 2.4, y - 33, 1.1, 0.8, K.w, { line: false });
    }
    f.ell(x, y - 30, 2.4, 2.4, K.y);
    f.box(x - 1, y - 31, 1, 1, '#ffffff');
  },
  bo: (f, K, x, y) => {
    shaft(f, K, x, y - 26, y + 18, 1.4);
    for (const d of [-24, 14]) f.box(x - 1, y + d, 3, 3, K.y[3]);
  },
  bow: bow(15, 7),
  longbow: bow(21, 8),
  composite: bow(15, 7, 1, 1),
  crossbow: (f, K, x, y) => {
    f.cap(x, y - 10, x, y + 6, 1.8, 2.2, K.w);
    for (const s of [-1, 1]) f.cap(x, y - 10, x + s * 8, y - 6, 1.3, 1, K.m, { line: false });
    for (let i = -7; i <= 7; i++) f.box(x + i, y - 5 + ((3 - Math.abs(i) * 0.4) | 0), 1, 1, '#d8d0c0');
    f.cap(x, y - 14, x, y - 3, 0.8, 0.8, K.m, { line: false });
  },
  handbow: (f, K, x, y) => {
    f.cap(x, y - 7, x, y + 3, 1.4, 1.6, K.w);
    for (const s of [-1, 1]) f.cap(x, y - 7, x + s * 5, y - 4, 1.1, 0.8, K.m, { line: false });
    f.box(x, y - 10, 1, 7, K.m[5]);
  },
  sling: (f, K, x, y) => {
    for (const s of [-1, 1]) cord(f, x, y + 1, y + 10, q => s * 3.2 * sin(((q - y) / 10) * 3.1), K.w[4]);
    f.ell(x, y + 11, 3, 2, K.d);
    f.ell(x, y + 10, 1.8, 1.6, K.m);
  },
  staffsling: (f, K, x, y) => {
    shaft(f, K, x, y - 24, y + 18);
    cord(f, x, y - 24, y - 14, q => 1 + sqrt(q - y + 24) * 1.6, K.w[4]);
    f.ell(x + 6, y - 13, 2.6, 2.4, K.m);
  },
  darts: (f, K, x, y) => {
    for (const d of [-3, 0, 3]) {
      f.box(x + d, y - 11 + Math.abs(d) / 3, 1, 5, K.m[4]);
      f.box(x + d, y - 6, 1, 5, K.w[4]);
      f.box(x + d - 1, y - 2, 3, 2, K.r[3]);
    }
  },
  javelins: (f, K, x, y) => {
    for (const d of [-3, 0, 3]) {
      f.cap(x + d, y - 14 - (d ? 0 : 3), x + d, y + 14, 0.8, 0.8, K.w);
      point(f, K, x + d, y - 14 - (d ? 0 : 3), 7, 2);
    }
  },
  blowgun: (f, K, x, y) => {
    shaft(f, K, x, y - 14, y + 7, 1.4);
    for (const d of [-12, -4, 5]) f.box(x - 1, y + d, 3, 1, K.y[3]);
  },
  whip: (f, K, x, y) => {
    let p = [x, y - 3];
    const R = K.w;
    f.cap(x, y - 4, x, y + 4, 1.4, 1.3, K.d);
    p = [x, y + 4];
    for (let i = 1; i <= 16; i++) {
      const t = i / 16,
        q = [x + 4 * sin(t * 9) * (0.4 + t), y + 4 + t * 15];
      f.cap(...p, ...q, 1, 0.8, R, { line: false });
      p = q;
    }
  },
};
export const holds = k => !!HELD[k];
/** Paints the weapon `k` in a hand at (x, y). */
export function hold(f, k, x, y, P) {
  (HELD[k] || HELD.sword)(f, kit(P), Math.round(x), Math.round(y));
}
/** The other one of a pair of knives, in the hand on the left, with its point up and outwards. */
export function secondKnife(f, x, y, P) {
  const K = kit(P);
  f.cap(x + 0.8, y + 1.6, x + 1.6, y + 4, 1.2, 1.4, K.d);
  f.cap(x - 1.4, y - 4, x - 5, y - 15, 1.8, 0.5, K.m, { b: 0.1 });
  for (let i = 0; i < 10; i++) f.box(x - 2 - i * 0.33, y - 5 - i, 1, 1, K.m[5]);
  f.cap(x - 4.4, y - 3, x + 2.4, y - 5, 1.1, 1.1, K.y);
}
/** What swings below the hand and needs it held high. */
export const DANGLES = ['sling', 'whip'];
/** The letters that a weapon in somebody's hand is mostly drawn with, for the colours of what the smith and the finds do to it. */
export const edgeOf = wep =>
  ['bow', 'longbow', 'club', 'staff', 'sling', 'bo', 'whip', 'composite', 'handbow', 'blowgun', 'staffsling'].includes(wep)
    ? ['4', '5']
    : ['1', '2'];
