// The furniture of the rooms in themes.js, as boxes and drums. The halls and the fights build it from the same parts. No drawing.
import { noise } from './noise.js';
import { PLATES, WIDE, HIGH, plateAt, skeletonAt } from './skeleton.js';

/** The colours of what it is made of, each with its pattern: a square is 64 wide and high. `null` in place of a colour is the stone of the area, a third entry makes it shine, and a fourth means that it has holes wherever the pattern is 0. */
const wave = (u, v) => 0.92 + Math.sin(u * 0.6 + v * 0.17) * 0.08;
/** Lumps `w` wide, each of a brightness of its own between 0 and 1. */
const lump = (u, v, w) => noise(Math.floor(u / w), Math.floor(v / w));
const cell = (u, v, w, h) => {
  const row = Math.floor(v / h),
    a = (((u + (row % 2) * (w / 2)) % w) + w) % w;
  return [a, v - row * h, row * 7 + Math.floor((u + (row % 2) * (w / 2)) / w)];
};
export const STUFF = {
  slab: [null, u => (u % 32 < 1 ? 0.7 : 1)],
  marble: ['aca6b2', (u, v) => 0.94 + Math.sin(u * 0.3 + Math.sin(v * 0.2) * 3) * 0.05],
  folds: ['aca6b2', u => 0.86 + Math.sin(u * 0.8) * 0.16],
  timber: ['a4764a', wave],
  // Glass with slanting lights in it, and a gilded frame.
  mirror: ['8fb0c0', (u, v) => ((u + v) % 26 < 4 ? 1.35 : 0.72 + ((u + v) % 26) * 0.006)],
  gilt: ['b8893a', (u, v) => 0.95 + Math.sin((u + v) * 0.8) * 0.18],
  board: ['7a5034', (u, v) => (v % 8 < 1 ? 0.5 : 0.9)],
  crate: ['8e6238', u => (u % 10 < 1 ? 0.45 : 0.85 + (Math.floor(u / 10) % 3) * 0.1)],
  clay: ['a85a3c', (u, v) => 0.92 + Math.sin(v * 0.8) * 0.08],
  glaze: ['5c7a80', (u, v) => 0.95 + Math.sin(v * 0.8) * 0.12],
  sack: ['a8926a', () => 1],
  coal: ['34303c', (u, v) => 0.65 + lump(u, v, 3) * 0.7],
  bronze: ['b07a38', (u, v) => 0.95 + Math.sin(v * 1.1) * 0.12],
  brick: ['7e4c42', (u, v) => (v % 8 < 1 || (u + (Math.floor(v / 8) % 2) * 8) % 16 < 1 ? 0.5 : 0.95)],
  iron: ['5c5468', u => (u % 16 < 1 ? 0.7 : 1)],
  linen: ['d8d0c4', (u, v) => 0.94 + Math.sin(u * 0.5 + v * 0.3) * 0.05],
  wool0: ['8a4e58', (u, v) => (v % 16 < 3 ? 0.74 : 1)],
  wool1: ['56688c', (u, v) => (v % 16 < 3 ? 0.74 : 1)],
  bone: ['d8ccaa', (u, v) => 0.9 + Math.sin(v * 1.3 + u * 0.4) * 0.08],
  // Single bones. They are smooth, and darker than the heaps, because a torch close to a table would turn them white.
  ivory: ['c2b592', (u, v) => 0.94 + noise(u >> 1, v >> 1) * 0.08],
  teeth: ['c2b592', u => (u % 2 < 0.6 ? 0.4 : 1)],
  spine: ['c2b592', u => (u % 4 < 1 ? 0.45 : 1)],
  handle: ['5e3828', wave],
  // The ends of long bones, in rows.
  bones: [
    'd8ccaa',
    (u, v) => {
      const [a, b] = cell(u, v, 7, 6),
        d = Math.hypot(a - 3.5, b - 3);
      return d < 1 ? 0.4 : d < 3 ? 1 : 0.32;
    },
  ],
  skulls: [
    'd8ccaa',
    (u, v) => {
      const [a, b] = cell(u, v, 13, 13),
        x = a - 6.5;
      if (Math.hypot(Math.abs(x) - 2.4, b - 5.6) < 1.7 || (Math.abs(x) < 0.8 && b > 2.8 && b < 4.4)) return 0.2;
      return Math.hypot(x / 5.6, (b - 7) / 5) < 1 || (Math.abs(x) < 3.4 && b < 5 && b > 0.6) ? 0.85 + (b / 13) * 0.25 : 0.28;
    },
  ],
  gold: ['e0b04a', (u, v) => 0.75 + lump(u, v, 3) * 0.45],
  silver: ['b8c0cc', (u, v) => 0.9 + Math.sin(v + u * 0.3) * 0.1],
  paper: ['e2d6b0', (u, v) => (v % 5 < 1.2 && u % 17 > 3 ? 0.66 : 1)],
  earth: ['5a4030', (u, v) => 0.7 + lump(u, v, 2) * 0.5],
  leaf: ['6c8c4a', (u, v) => 0.6 + lump(u, v, 1.5) * 0.65],
  petal: ['d8d8f0', () => 1],
  wax: ['efe2ba', (u, v) => 0.86 + Math.sin(u * 1.4 + v * 0.1) * 0.1],
  flame: ['ffc050', (u, v) => (v < 3 ? 1 : 0.9), 1],
  ember: ['e06024', (u, v) => 0.35 + lump(u, v, 3) * 0.75, 1],
  ash: ['8e8a90', (u, v) => 0.75 + lump(u, v, 2) * 0.35],
  water: ['4a7890', (u, v) => 0.85 + Math.max(0, Math.sin(u * 0.35 + Math.sin(v * 0.3) * 2)) * 0.4],
  leather: ['6e3c2c', (u, v) => (v % 9 < 1.5 ? 0.6 : 1)],
  ore: ['7c5a50', (u, v) => (lump(u, v, 3) > 0.9 ? 1.6 : 0.65 + lump(u + 90, v, 3) * 0.45)],
  dark: ['1c1622', () => 1],
  // The inside of a coffin: planks from top to bottom, hardly to be seen.
  lining: ['3a2a2a', (u, v) => (u % 6 < 0.6 ? 0.45 : 0.85 + lump(u, v / 9, 1) * 0.25)],
  // The inside of a stone tomb, which gets darker towards its floor.
  pit: [null, (u, v) => 0.2 + Math.min(1, v / 18) * 0.35],
  twist: [null, (u, v) => ((u + v * 1.1) % 16 < 3 ? 0.58 : (u + v * 1.1) % 16 < 6 ? 0.86 : 1.06)],
  books: [
    '8a3c3c',
    (u, v) => {
      const a = u % 6,
        n = (Math.floor(u / 6) * 5 + Math.floor(v / 27) * 3) % 5,
        b = v % 27;
      return b > 19 + (n % 3) * 2 ? 0.16 : a < 0.8 ? 0.4 : (b > 4 && b < 6) || (b > 14 && b < 16) ? 1.5 : [1, 0.72, 1.15, 0.55, 0.88][n];
    },
  ],
  scrolls: [
    'dccfa4',
    (u, v) => {
      const [a, b] = cell(u, v, 9, 8),
        d = Math.hypot(a - 4.5, b - 4);
      return d < 0.9 ? 0.35 : d < 2 ? 0.85 : d < 2.6 ? 0.6 : d < 3.8 ? 1.05 : 0.22;
    },
  ],
};
for (let k = 0; k < PLATES; k++) STUFF['skeleton' + k] = ['d8ccaa', (u, v) => skeletonAt(k, u, v), 0, 1];

const each = (L, f) => L.forEach((q, i) => (Array.isArray(q) ? f(...q, i) : f(q, i)));
/** Shapes that several things use. `box` and `drum` are as in `fitting`. */
const kit = (box, drum) => {
  const S = {
    urn(a, d, z, s = 1, tex = 'clay') {
      drum(a, d, 0.05 * s, z, z + 0.03 * s, tex);
      drum(a, d, 0.095 * s, z + 0.03 * s, z + 0.17 * s, tex);
      drum(a, d, 0.05 * s, z + 0.17 * s, z + 0.21 * s, tex);
      drum(a, d, 0.07 * s, z + 0.21 * s, z + 0.24 * s, tex);
    },
    candle(a, d, z, h) {
      drum(a, d, 0.035, z, z + h, 'wax');
      drum(a, d, 0.018, z + h, z + h + 0.07, 'flame');
    },
    bell(a, d, z, s = 1, tex = 'bronze') {
      each(
        [
          [0.2, 0, 0.03],
          [0.185, 0.03, 0.06],
          [0.168, 0.06, 0.09],
          [0.152, 0.09, 0.13],
          [0.14, 0.13, 0.18],
          [0.13, 0.18, 0.24],
          [0.115, 0.24, 0.275],
          [0.085, 0.275, 0.3],
          [0.035, 0.3, 0.38],
        ],
        (r, p, q) => drum(a, d, r * s, z + p * s, z + q * s, tex),
      );
    },
    legs(a0, a1, d0, d1, h, w = 0.08, tex = 'timber') {
      for (const a of [a0, a1 - w]) for (const d of [d0, d1 - w]) box(a, a + w, d, d + w, 0, h, tex);
    },
    top(h = 0.42) {
      S.legs(0.1, 1.9, 0.14, 0.86, h);
      box(0.06, 1.94, 0.1, 0.9, h, h + 0.06, 'timber');
      return h + 0.06;
    },
    crate(a, d, s, z, h) {
      box(a - s, a + s, d - s, d + s, z, z + 0.05, 'timber');
      box(a - s + 0.02, a + s - 0.02, d - s + 0.02, d + s - 0.02, z + 0.05, z + h - 0.05, 'crate');
      box(a - s, a + s, d - s, d + s, z + h - 0.05, z + h, 'timber');
    },
    /** A stone bed with a raised border, filled with something. */
    trough(tex, stone = 'slab', h = 0.34) {
      box(0.1, 1.9, 0.14, 0.86, 0, h - 0.06, stone);
      box(0.16, 1.84, 0.2, 0.8, h - 0.06, h - 0.02, tex);
      box(0.06, 1.94, 0.1, 0.18, h - 0.06, h + 0.04, stone);
      box(0.06, 1.94, 0.82, 0.9, h - 0.06, h + 0.04, stone);
      box(0.06, 0.14, 0.18, 0.82, h - 0.06, h + 0.04, stone);
      box(1.86, 1.94, 0.18, 0.82, h - 0.06, h + 0.04, stone);
      return h - 0.02;
    },
    /** A long box without a lid, whose walls are `t` thick. One can look down to its floor, which is at `bed`. */
    hollow([a0, a1, d0, d1, z0, z1], t, bed, tex, inside, floor, top) {
      const more = top && { top };
      box(a0 + t, a1 - t, d0 + t, d1 - t, z0, bed, floor);
      for (const d of [d0, d1 - t]) box(a0, a1, d, d + t, z0, z1, tex, more);
      for (const a of [a0, a1 - t]) box(a, a + t, d0 + t, d1 - t, z0, z1, tex, more);
      const n = 0.008;
      for (const d of [d0 + t, d1 - t - n]) box(a0 + t, a1 - t, d, d + n, bed, z1 - 0.015, inside);
      for (const a of [a0 + t, a1 - t - n]) box(a, a + n, d0 + t + n, d1 - t - n, bed, z1 - 0.015, inside);
    },
    /** The skeleton on its back, lying close under the rim so that it is seen from the side as well, with its skull at `a`, `s` times as large as the one that stands. */
    remains(a, z, s = 1.5) {
      const w = (WIDE / 256) * s;
      box(a, a + (HIGH / 128) * s, 0.5 - w, 0.5 + w, z, z + 0.07, 'skeleton0', { lie: s });
    },
    /** A long bone with two knobs at either end, `w` thick, lying along a thing. */
    longbone(a0, a1, d, z, w = 0.045) {
      box(a0 + w, a1 - w, d - w / 2, d + w / 2, z + w * 0.15, z + w * 1.1, 'ivory');
      for (const a of [a0 + w * 0.7, a1 - w * 0.7])
        for (const e of [-0.42, 0.42]) {
          drum(a, d + e * w, w * 0.56, z, z + w * 0.3, 'ivory');
          drum(a, d + e * w, w * 0.68, z + w * 0.3, z + w * 0.9, 'ivory');
          drum(a, d + e * w, w * 0.46, z + w * 0.9, z + w * 1.25, 'ivory');
        }
    },
    /** A skull that stands on a table and looks to the side `to`, 1 or -1. */
    skull(a, d, z, to = 1, s = 1) {
      const at = (p0, p1, q0, q1, z0, z1, tex) => {
        const [m, n] = [d + to * q0 * s, d + to * q1 * s];
        box(a + p0 * s, a + p1 * s, Math.min(m, n), Math.max(m, n), z + z0 * s, z + z1 * s, tex);
      };
      // The jaw and the cheeks, and behind and above them the round of the head.
      at(-0.05, 0.05, -0.02, 0.075, 0, 0.045, 'teeth');
      at(-0.068, 0.068, -0.03, 0.08, 0.045, 0.115, 'ivory');
      for (const p of [-0.052, 0.016]) at(p, p + 0.036, 0.08, 0.084, 0.066, 0.106, 'dark');
      at(-0.01, 0.01, 0.08, 0.084, 0.047, 0.066, 'dark');
      for (const [r, z0, z1] of [
        [0.085, 0.115, 0.155],
        [0.075, 0.155, 0.175],
        [0.055, 0.175, 0.19],
      ])
        drum(a, d, r * s, z + z0 * s, z + z1 * s, 'ivory');
    },
    /** A saw for bones, lying flat: a blade in an iron bow, and its handle. */
    saw(a, d, z) {
      box(a, a + 0.36, d, d + 0.02, z, z + 0.025, 'silver');
      box(a, a + 0.36, d + 0.1, d + 0.125, z, z + 0.025, 'iron');
      for (const p of [0, 0.335]) box(a + p, a + p + 0.025, d + 0.02, d + 0.1, z, z + 0.025, 'iron');
      box(a + 0.36, a + 0.5, d + 0.03, d + 0.085, z, z + 0.045, 'handle');
    },
    mallet(a, d, z) {
      box(a, a + 0.26, d - 0.018, d + 0.018, z + 0.03, z + 0.065, 'handle');
      box(a + 0.26, a + 0.38, d - 0.085, d + 0.085, z, z + 0.1, 'board');
    },
    heap(tex) {
      each(
        [
          [0.55, 0.5, 0.42, 0, 0.12],
          [1.4, 0.5, 0.44, 0, 0.12],
          [0.98, 0.5, 0.42, 0, 0.16],
          [0.62, 0.48, 0.3, 0.12, 0.26],
          [1.3, 0.52, 0.32, 0.12, 0.28],
          [0.95, 0.5, 0.26, 0.16, 0.38],
          [1.2, 0.5, 0.18, 0.28, 0.46],
          [0.68, 0.46, 0.15, 0.26, 0.36],
        ],
        (a, d, r, p, q) => drum(a, d, r, p, q, tex),
      );
    },
  };
  return S;
};
/** Things two squares long. They are as high as a tomb, so that whoever stands behind one can be seen. */
const LONG = {
  effigy(box, drum) {
    box(0.06, 1.94, 0.06, 0.94, 0, 0.08, 'slab');
    box(0.13, 1.87, 0.13, 0.87, 0.08, 0.32, 'slab');
    box(0.06, 1.94, 0.08, 0.92, 0.32, 0.38, 'slab');
    box(0.18, 0.5, 0.3, 0.7, 0.38, 0.43, 'marble');
    drum(0.34, 0.5, 0.11, 0.43, 0.54, 'marble');
    box(0.48, 1.0, 0.3, 0.7, 0.38, 0.52, 'marble');
    box(1.0, 1.66, 0.34, 0.66, 0.38, 0.47, 'marble');
    box(1.66, 1.76, 0.36, 0.64, 0.38, 0.55, 'marble');
    box(0.66, 0.86, 0.44, 0.56, 0.52, 0.57, 'marble');
  },
  coffin(box) {
    for (const a of [0.35, 1.5]) box(a, a + 0.1, 0.16, 0.84, 0, 0.16, 'timber');
    box(0.14, 1.86, 0.2, 0.8, 0.16, 0.42, 'board');
    box(0.28, 1.72, 0.46, 0.54, 0.42, 0.45, 'iron');
    box(0.62, 0.7, 0.28, 0.72, 0.42, 0.45, 'iron');
  },
  grave(box, drum, S) {
    // The lid has been pushed aside, and nobody lies in it.
    box(0.06, 1.94, 0.06, 0.94, 0, 0.08, 'slab');
    S.hollow([0.13, 1.87, 0.13, 0.87, 0.08, 0.38], 0.09, 0.11, 'slab', 'pit', 'earth');
    box(1.05, 1.95, 0.05, 0.95, 0.38, 0.46, 'slab');
  },
  bier(box, drum) {
    box(0.1, 1.9, 0.14, 0.86, 0, 0.1, 'slab');
    box(0.25, 1.75, 0.26, 0.74, 0.1, 0.3, 'slab');
    box(0.08, 1.92, 0.1, 0.9, 0.3, 0.36, 'slab');
    drum(0.36, 0.5, 0.12, 0.36, 0.5, 'linen');
    box(0.48, 1.05, 0.3, 0.7, 0.36, 0.5, 'linen');
    box(1.05, 1.62, 0.34, 0.66, 0.36, 0.46, 'linen');
    box(1.62, 1.72, 0.37, 0.63, 0.36, 0.53, 'linen');
    for (const a of [0.66, 1.2]) box(a, a + 0.06, 0.29, 0.71, 0.36, 0.515, 'wool0');
  },
  urns(box, drum, S) {
    box(0.08, 1.92, 0.1, 0.9, 0, 0.08, 'slab');
    box(0.14, 1.86, 0.18, 0.82, 0.08, 0.24, 'slab');
    box(0.08, 1.92, 0.12, 0.88, 0.24, 0.3, 'slab');
    each([0.28, 0.64, 1, 1.36, 1.72], (a, i) => {
      S.urn(a, 0.32, 0.3, i % 2 ? 1 : 1.25, i % 2 ? 'glaze' : 'clay');
      S.urn(a, 0.68, 0.3, i % 2 ? 1.25 : 1, i % 3 ? 'clay' : 'bronze');
    });
  },
  pew(box) {
    for (const d of [0.12, 0.56]) {
      box(0.08, 1.92, d, d + 0.06, 0.1, 0.54, 'board');
      box(0.08, 1.92, d + 0.06, d + 0.28, 0.24, 0.3, 'timber');
      for (const a of [0.06, 1.86]) box(a, a + 0.08, d - 0.02, d + 0.32, 0, d < 0.3 ? 0.58 : 0.58, 'timber');
    }
  },
  altar(box, drum, S) {
    box(0.06, 1.94, 0.06, 0.94, 0, 0.08, 'slab');
    box(0.2, 1.8, 0.2, 0.8, 0.08, 0.4, 'marble');
    box(0.12, 1.88, 0.14, 0.86, 0.4, 0.46, 'marble');
    box(0.72, 1.28, 0.12, 0.88, 0.24, 0.475, 'wool0');
    for (const a of [0.3, 0.46, 1.54, 1.7]) S.candle(a, 0.5, 0.46, a > 0.4 && a < 1.6 ? 0.12 : 0.18);
    drum(1, 0.5, 0.06, 0.475, 0.5, 'gold');
    drum(1, 0.5, 0.025, 0.5, 0.58, 'gold');
    drum(1, 0.5, 0.075, 0.58, 0.66, 'gold');
  },
  garden(box, drum, S) {
    const z = S.trough('earth');
    each(
      [
        [0.32, 0.34],
        [0.62, 0.62],
        [0.9, 0.34],
        [1.2, 0.64],
        [1.46, 0.36],
        [1.7, 0.6],
        [0.3, 0.68],
      ],
      (a, d, i) => {
        const h = 0.1 + (i % 3) * 0.035;
        for (const [p, q, r] of [
          [-0.05, 0.02, 0.05],
          [0.05, -0.03, 0.055],
          [0.01, 0.05, 0.045],
        ])
          drum(a + p, d + q, r, z, z + 0.05 + r * 0.6, 'leaf');
        box(a - 0.01, a + 0.01, d - 0.01, d + 0.01, z + 0.05, z + h, 'leaf');
        drum(a, d, 0.035, z + h, z + h + 0.025, i % 2 ? 'petal' : 'wool0');
        drum(a, d, 0.016, z + h + 0.025, z + h + 0.04, 'gold');
      },
    );
  },
  tub(box, drum, S) {
    S.trough('water', 'slab', 0.42);
    drum(1.7, 0.78, 0.09, 0.46, 0.56, 'timber');
  },
  candles(box, drum, S) {
    const z = S.top();
    each([0.24, 0.46, 0.7, 0.92, 1.16, 1.4, 1.62, 1.8], (a, i) => drum(a, 0.3 + (i % 3) * 0.2, 0.05, z, z + 0.1 + (i % 4) * 0.04, 'wax'));
    S.candle(0.6, 0.72, z, 0.16);
    S.candle(1.28, 0.3, z, 0.12);
  },
  crates(box, drum, S) {
    S.crate(0.5, 0.5, 0.38, 0, 0.44);
    S.crate(1.4, 0.46, 0.34, 0, 0.38);
    S.crate(0.46, 0.48, 0.2, 0.44, 0.2);
    drum(1.44, 0.5, 0.17, 0.38, 0.5, 'sack');
    drum(1.44, 0.5, 0.08, 0.5, 0.58, 'sack');
  },
  pyre(box, drum) {
    // A grate over glowing coals, on feet of brick.
    box(0.08, 1.92, 0.1, 0.9, 0, 0.12, 'brick');
    box(0.16, 1.84, 0.18, 0.82, 0.12, 0.2, 'ember');
    for (const a of [0.08, 1.78]) box(a, a + 0.14, 0.1, 0.9, 0.12, 0.36, 'brick');
    for (const d of [0.2, 0.42, 0.64]) box(0.1, 1.9, d, d + 0.08, 0.36, 0.41, 'iron');
    each([0.5, 0.86, 1.2, 1.46], (a, i) => drum(a, 0.36 + (i % 2) * 0.24, 0.13, 0.41, 0.45 + (i % 2) * 0.03, i % 2 ? 'ash' : 'coal'));
  },
  desk(box, drum, S) {
    const z = S.top();
    box(0.22, 0.72, 0.26, 0.66, z, z + 0.02, 'paper');
    box(1.2, 1.52, 0.3, 0.7, z, z + 0.07, 'leather');
    box(1.22, 1.5, 0.32, 0.68, z + 0.07, z + 0.09, 'paper');
    for (const [a, d] of [
      [0.8, 0.24],
      [0.8, 0.36],
      [0.88, 0.7],
    ])
      box(a, a + 0.32, d, d + 0.08, z, z + 0.07, 'paper');
    drum(0.62, 0.78, 0.045, z, z + 0.07, 'glaze');
    S.candle(1.72, 0.36, z, 0.14);
    box(0.3, 1.7, 0.92, 0.97, 0.16, 0.22, 'timber');
  },
  table(box, drum, S) {
    const z = S.top();
    each([0.35, 0.75, 1.2, 1.62], (a, i) => {
      drum(a, 0.28, 0.085, z, z + 0.03, 'clay');
      drum(a, 0.72, 0.085, z, z + 0.03, i % 2 ? 'glaze' : 'clay');
      drum(a + 0.15, 0.34, 0.035, z, z + 0.08, 'timber');
    });
    drum(1, 0.5, 0.1, z, z + 0.12, 'glaze');
    drum(1, 0.5, 0.05, z + 0.12, z + 0.18, 'glaze');
  },
  dresser(box) {
    // A low table with a mirror lying on it, and a brush.
    for (const a of [0.08, 1.82]) for (const b of [0.2, 0.7]) box(a, a + 0.1, b, b + 0.1, 0, 0.42, 'timber');
    box(0.04, 1.96, 0.16, 0.84, 0.42, 0.58, 'timber');
    box(0.5, 1.5, 0.24, 0.76, 0.58, 0.62, 'gilt');
    box(0.56, 1.44, 0.29, 0.71, 0.62, 0.635, 'mirror');
    box(0.16, 0.4, 0.44, 0.52, 0.58, 0.63, 'leather');
    box(1.64, 1.76, 0.4, 0.52, 0.58, 0.7, 'glaze');
  },
  shelf(box) {
    // Low enough to look over, with books on both sides and some left on top.
    box(0.02, 1.98, 0.16, 0.84, 0, 0.06, 'timber');
    box(0.06, 1.94, 0.22, 0.78, 0.06, 0.6, 'books');
    for (const a of [0.02, 0.96, 1.9]) box(a, a + 0.08, 0.18, 0.82, 0.06, 0.6, 'timber');
    box(0.02, 1.98, 0.16, 0.84, 0.6, 0.65, 'timber');
    box(0.3, 0.62, 0.36, 0.62, 0.65, 0.7, 'leather');
    box(0.34, 0.6, 0.38, 0.6, 0.7, 0.75, 'wool1');
    box(1.3, 1.66, 0.34, 0.66, 0.65, 0.67, 'paper');
  },
  rolls(box, drum) {
    box(0.02, 1.98, 0.16, 0.84, 0, 0.06, 'timber');
    box(0.06, 1.94, 0.22, 0.78, 0.06, 0.6, 'scrolls');
    for (const a of [0.02, 0.96, 1.9]) box(a, a + 0.08, 0.18, 0.82, 0.06, 0.6, 'timber');
    box(0.02, 1.98, 0.16, 0.84, 0.6, 0.65, 'timber');
    for (const [a, d] of [
      [0.24, 0.3],
      [0.3, 0.44],
      [1.2, 0.56],
      [1.3, 0.34],
    ])
      box(a, a + 0.4, d, d + 0.08, 0.65, 0.72, 'paper');
    drum(0.86, 0.5, 0.07, 0.65, 0.76, 'glaze');
  },
  jars(box, drum, S) {
    const z = S.top(0.36);
    each([0.24, 0.5, 0.78, 1.06, 1.34, 1.6, 1.8], (a, i) =>
      S.urn(a, i % 2 ? 0.68 : 0.32, z, 0.95 + (i % 3) * 0.15, i % 2 ? 'glaze' : 'linen'),
    );
    S.urn(0.9, 0.7, z, 0.8, 'clay');
  },
  boneboard(box, drum, S) {
    // Bones laid out by their kind, and the saw that they are cut with.
    const z = S.top();
    each([0.22, 0.34, 0.46], (d, i) => S.longbone(0.16, 0.74 - i * 0.05, d, z));
    S.saw(0.16, 0.66, z);
    S.skull(0.96, 0.7, z, 1);
    S.skull(1.2, 0.7, z, 1);
    S.skull(0.96, 0.32, z, -1);
    S.skull(1.2, 0.32, z, -1);
    each([0.24, 0.35, 0.46], d => S.longbone(1.42, 1.82, d, z, 0.035));
    S.mallet(1.42, 0.7, z);
  },
  giant(box, drum, S) {
    // The next monster of the Bonesetters, as long as the table. The ribs stand up like hoops, so that it is known for a body from the side as well.
    const z = S.top(0.4);
    S.skull(0.28, 0.48, z, 1, 1.35);
    box(0.4, 1.2, 0.47, 0.53, z, z + 0.05, 'spine');
    each(
      [
        [0.13, 0.16],
        [0.17, 0.2],
        [0.18, 0.21],
        [0.17, 0.2],
        [0.14, 0.16],
      ],
      (w, h, i) => {
        const a = 0.52 + i * 0.105;
        for (const e of [-1, 1]) {
          const side = (p, q, z0, z1) =>
            box(a, a + 0.035, 0.5 + Math.min(e * p, e * q), 0.5 + Math.max(e * p, e * q), z + z0, z + z1, 'ivory');
          side(w - 0.03, w, 0.03, h - 0.04);
          side(0.03, w - 0.03, 0, 0.03);
          side(w - 0.06, w - 0.03, h - 0.06, h - 0.02);
          if (i < 4) side(0.03, w - 0.06, h - 0.035, h);
        }
        // The breastbone, a piece to each rib.
        if (i < 4) box(a - 0.01, a + 0.095, 0.47, 0.53, z + h - 0.03, z + h + 0.01, 'spine');
      },
    );
    for (const d of [0.42, 0.58]) drum(1.2, d, 0.085, z, z + 0.1, 'ivory');
    for (const d of [0.22, 0.78]) {
      S.longbone(0.46, 0.84, d, z, 0.045);
      S.longbone(0.85, 1.14, d, z, 0.036);
      for (const e of [-0.03, 0, 0.03]) box(1.15, 1.25, d + e - 0.009, d + e + 0.009, z, z + 0.025, 'ivory');
    }
    for (const d of [0.38, 0.62]) S.longbone(1.25, 1.58, d, z, 0.065);
    // One of its legs still ends at the knee.
    box(1.57, 1.61, 0.32, 0.44, z, z + 0.095, 'iron');
    S.longbone(1.6, 1.88, 0.38, z, 0.05);
    S.mallet(1.46, 0.78, z);
  },
  limb(box, drum, S) {
    // An arm for it, much too long for a person, with iron bands where its bones are joined.
    const z = S.top();
    S.longbone(0.12, 0.8, 0.36, z, 0.08);
    S.longbone(0.76, 1.4, 0.3, z, 0.065);
    S.longbone(0.76, 1.4, 0.42, z, 0.065);
    box(0.755, 0.805, 0.25, 0.47, z, z + 0.115, 'iron');
    box(1.385, 1.425, 0.25, 0.47, z, z + 0.095, 'iron');
    each([0.21, 0.29, 0.37, 0.45], (d, i) => {
      const l = [0.14, 0.18, 0.19, 0.16][i];
      S.longbone(1.44, 1.44 + l, d + 0.01, z, 0.035);
      S.longbone(1.44 + l, 1.44 + l * 1.9, d + 0.01, z, 0.03);
    });
    S.mallet(0.2, 0.7, z);
    S.saw(0.76, 0.66, z);
    // The pot of glue, with its brush.
    drum(1.6, 0.71, 0.075, z, z + 0.12, 'iron');
    drum(1.6, 0.71, 0.055, z + 0.12, z + 0.125, 'wax');
    box(1.59, 1.61, 0.7, 0.72, z + 0.125, z + 0.24, 'handle');
  },
  bones(box, drum) {
    box(0.08, 1.92, 0.1, 0.9, 0, 0.06, 'slab');
    box(0.12, 1.88, 0.16, 0.84, 0.06, 0.36, 'bones');
    box(0.24, 1.76, 0.24, 0.76, 0.36, 0.44, 'bones');
    for (const a of [0.42, 0.72, 1.02, 1.32, 1.6]) drum(a, 0.5, 0.1, 0.44, 0.57, 'bone');
  },
  // The money is gone. Gold that nobody can take would only look like a mistake.
  coffer(box, drum) {
    chests(box, 'dark');
    for (const [a, d] of [
      [1.02, 0.88],
      [0.7, 0.9],
      [1.5, 0.92],
    ])
      drum(a, d, 0.035, 0, 0.02, 'gold');
  },
  clothes(box) {
    chests(box, 'linen');
    box(1.16, 1.44, 0.3, 0.7, 0.36, 0.42, 'wool0');
    box(1.5, 1.8, 0.3, 0.7, 0.36, 0.44, 'wool1');
  },
  bells(box, drum, S) {
    box(0.08, 1.92, 0.14, 0.86, 0, 0.08, 'timber');
    S.bell(0.42, 0.5, 0.08, 1.35);
    S.bell(1.02, 0.5, 0.08, 1.1);
    S.bell(1.54, 0.5, 0.08, 0.9);
  },
  cracked(box, drum, S) {
    S.bell(0.5, 0.48, 0, 1.6, 'bronze');
    box(0.46, 0.56, 0.7, 0.82, 0, 0.26, 'dark');
    drum(1.34, 0.56, 0.34, 0, 0.08, 'bronze');
    drum(1.34, 0.56, 0.28, 0.08, 0.2, 'bronze');
    drum(1.34, 0.56, 0.23, 0.2, 0.22, 'dark');
    box(1.68, 1.86, 0.2, 0.4, 0, 0.07, 'bronze');
  },
  mould(box, drum) {
    // A box of clay with the shape of a bell in it, and one that is closed.
    for (const a of [0.08, 1.06]) {
      box(a, a + 0.86, 0.1, 0.9, 0, 0.06, 'timber');
      box(a + 0.04, a + 0.82, 0.14, 0.86, 0.06, 0.38, 'clay');
      for (const z of [0.12, 0.28]) box(a + 0.02, a + 0.84, 0.12, 0.88, z, z + 0.05, 'iron');
    }
    drum(0.51, 0.5, 0.27, 0.38, 0.385, 'dark');
    drum(0.51, 0.5, 0.2, 0.385, 0.4, 'ember');
    drum(1.49, 0.5, 0.24, 0.38, 0.46, 'clay');
    drum(1.49, 0.5, 0.1, 0.46, 0.55, 'clay');
  },
  bellows(box, drum) {
    box(0.1, 1.9, 0.16, 0.84, 0, 0.06, 'timber');
    box(0.2, 1.3, 0.16, 0.84, 0.06, 0.12, 'timber');
    box(0.26, 1.26, 0.2, 0.8, 0.12, 0.4, 'leather');
    box(0.2, 1.3, 0.16, 0.84, 0.4, 0.46, 'timber');
    box(1.3, 1.52, 0.36, 0.64, 0.1, 0.34, 'iron');
    box(1.52, 1.9, 0.43, 0.57, 0.16, 0.28, 'iron');
    box(0.06, 0.4, 0.46, 0.54, 0.46, 0.52, 'timber');
    drum(0.7, 0.5, 0.12, 0.46, 0.5, 'iron');
  },
  slag(box, drum, S) {
    S.heap('ore');
    drum(1.2, 0.5, 0.12, 0.46, 0.48, 'ember');
    drum(0.66, 0.46, 0.09, 0.36, 0.38, 'ember');
  },
  coal: (box, drum, S) => S.heap('coal'),
  ash: (box, drum, S) => S.heap('ash'),
  ore: (box, drum, S) => S.heap('ore'),
  cart(box, drum) {
    for (const d of [0.14, 0.78]) box(0.02, 1.98, d, d + 0.07, 0, 0.04, 'iron');
    for (const a of [0.5, 1.46]) for (const d of [0.12, 0.8]) box(a - 0.1, a + 0.1, d, d + 0.08, 0.04, 0.2, 'iron');
    box(0.2, 1.8, 0.16, 0.84, 0.16, 0.44, 'board');
    for (const a of [0.2, 0.98, 1.74]) box(a, a + 0.06, 0.145, 0.855, 0.16, 0.45, 'iron');
    each([0.5, 0.96, 1.42], (a, i) => drum(a, 0.5, 0.26, 0.44, 0.5 + (i % 2) * 0.05, 'ore'));
  },
  anvils(box, drum) {
    each([0.5, 1.5], a => {
      drum(a, 0.5, 0.24, 0, 0.26, 'board');
      box(a - 0.13, a + 0.13, 0.4, 0.6, 0.26, 0.32, 'iron');
      box(a - 0.07, a + 0.07, 0.45, 0.55, 0.32, 0.4, 'iron');
      box(a - 0.24, a + 0.18, 0.4, 0.6, 0.4, 0.5, 'iron');
      box(a + 0.18, a + 0.32, 0.45, 0.55, 0.43, 0.5, 'iron');
    });
    box(1.3, 1.6, 0.47, 0.51, 0.5, 0.53, 'timber');
    box(1.58, 1.66, 0.42, 0.57, 0.5, 0.58, 'silver');
  },
  chain(box, drum) {
    each([0.5, 1.46], (a, i) => {
      for (const z of [0, 0.1, 0.2, i ? 0.2 : 0.3]) {
        drum(a, 0.5, 0.38 - z * 0.2, z, z + 0.07, 'iron');
        drum(a, 0.5, 0.35 - z * 0.2, z + 0.07, z + 0.1, 'dark');
      }
      drum(a, 0.5, 0.16, 0.3, i ? 0.32 : 0.41, 'dark');
    });
  },
  clappers(box, drum) {
    for (const a of [0.2, 1.7]) box(a, a + 0.1, 0.1, 0.9, 0, 0.2, 'timber');
    each([0.2, 0.44, 0.68], (d, i) => {
      box(0.1, 1.5, d, d + 0.07, 0.2, 0.27, 'iron');
      drum(1.58 - (i % 2) * 0.1, d + 0.035, 0.12, 0.16, 0.38, 'iron');
    });
    box(0.3, 1.46, 0.36, 0.43, 0.38, 0.45, 'iron');
    drum(0.36, 0.4, 0.12, 0.3, 0.52, 'iron');
  },
  ingots: (box, drum, S) => bars(box, 'bronze', S),
  silver: (box, drum, S) => bars(box, 'silver', S),
};
/** Two chests side by side, one of them open. */
function chests(box, tex) {
  each([0.08, 1.06], (a, i) => {
    box(a, a + 0.86, 0.18, 0.82, 0, 0.34, 'board');
    for (const q of [0.08, 0.7]) box(a + q, a + q + 0.08, 0.165, 0.835, 0, 0.345, 'iron');
    if (i) {
      box(a + 0.05, a + 0.81, 0.23, 0.77, 0.345, 0.36, tex);
      box(a, a + 0.86, 0.12, 0.18, 0.2, 0.6, 'board');
    } else {
      box(a, a + 0.86, 0.16, 0.84, 0.345, 0.44, 'board');
      box(a + 0.06, a + 0.8, 0.26, 0.74, 0.44, 0.5, 'board');
    }
    box(a + 0.38, a + 0.48, 0.84, 0.88, 0.22, 0.34, 'gold');
  });
}
function bars(box, tex) {
  box(0.08, 1.92, 0.12, 0.88, 0, 0.08, 'timber');
  each([0.08, 0.2, 0.32], (z, i) => {
    if (i % 2) for (const d of [0.2, 0.44, 0.68]) box(0.2, 1.8, d, d + 0.16, z, z + 0.11, tex);
    else for (let a = 0.16 + i * 0.05; a < 1.7 - i * 0.05; a += 0.24) box(a, a + 0.17, 0.16, 0.84, z, z + 0.11, tex);
  });
}
const CEILING = 2.1;
/** Things one square wide that hide whoever stands behind them. */
const TALL = {
  square(box) {
    box(0.1, 0.9, 0.1, 0.9, 0, 0.14, 'slab');
    box(0.24, 0.76, 0.24, 0.76, 0.14, CEILING - 0.24, 'slab');
    box(0.18, 0.82, 0.18, 0.82, CEILING - 0.24, CEILING - 0.16, 'slab');
    box(0.08, 0.92, 0.08, 0.92, CEILING - 0.16, CEILING, 'slab');
  },
  twist(box, drum) {
    box(0.13, 0.87, 0.13, 0.87, 0, 0.13, 'slab');
    drum(0.5, 0.5, 0.31, 0.13, 0.2, 'slab');
    drum(0.5, 0.5, 0.23, 0.2, CEILING - 0.28, 'twist');
    drum(0.5, 0.5, 0.31, CEILING - 0.28, CEILING - 0.2, 'slab');
    box(0.1, 0.9, 0.1, 0.9, CEILING - 0.2, CEILING, 'slab');
  },
  glass(box) {
    // A tall mirror on a foot, with glass on all four sides.
    box(0.14, 0.86, 0.14, 0.86, 0, 0.1, 'timber');
    box(0.2, 0.8, 0.2, 0.8, 0.1, 0.24, 'gilt');
    box(0.24, 0.76, 0.24, 0.76, 0.24, 1.6, 'mirror');
    for (const a of [0.2, 0.73]) for (const b of [0.2, 0.73]) box(a, a + 0.07, b, b + 0.07, 0.24, 1.6, 'gilt');
    box(0.2, 0.8, 0.2, 0.8, 1.6, 1.7, 'gilt');
    box(0.34, 0.66, 0.34, 0.66, 1.7, 1.78, 'gilt');
  },
  statue(box, drum) {
    // Somebody in a robe with a hood, with folded hands.
    box(0.13, 0.87, 0.13, 0.87, 0, 0.1, 'slab');
    box(0.2, 0.8, 0.2, 0.8, 0.1, 0.42, 'slab');
    box(0.14, 0.86, 0.14, 0.86, 0.42, 0.5, 'slab');
    // The robe falls in folds from the shoulders to the feet.
    for (let k = 0; k < 9; k++) drum(0.5, 0.5, 0.27 - k * 0.012, 0.5 + k * 0.075, 0.575 + k * 0.075, 'folds');
    for (const [r, z0, z1] of [
      [0.19, 1.175, 1.24],
      [0.165, 1.24, 1.28],
      [0.12, 1.28, 1.31],
      [0.09, 1.31, 1.34],
      [0.125, 1.34, 1.37],
      [0.145, 1.37, 1.5],
      [0.125, 1.5, 1.55],
      [0.09, 1.55, 1.585],
      [0.045, 1.585, 1.61],
    ])
      drum(0.5, 0.5, r, z0, z1, 'marble');
    // The sleeves meet over a book in front, and in front is wherever somebody stands.
    for (const [a, d] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ]) {
      const x = 0.5 + a * 0.2,
        y = 0.5 + d * 0.2,
        w = a ? 0.05 : 0.09,
        e = d ? 0.05 : 0.09;
      box(x - w, x + w, y - e, y + e, 0.98, 1.1, 'marble');
    }
  },
  lamps(box, drum, S) {
    box(0.13, 0.87, 0.13, 0.87, 0, 0.12, 'slab');
    drum(0.5, 0.5, 0.25, 0.12, 0.72, 'slab');
    drum(0.5, 0.5, 0.37, 0.72, 0.8, 'iron');
    drum(0.5, 0.5, 0.15, 0.8, 1.16, 'iron');
    drum(0.5, 0.5, 0.25, 1.16, 1.22, 'iron');
    for (let k = 0; k < 6; k++) S.candle(0.5 + Math.cos(k * 1.047) * 0.29, 0.5 + Math.sin(k * 1.047) * 0.29, 0.8, 0.12 + (k % 3) * 0.05);
    for (let k = 0; k < 3; k++)
      S.candle(0.5 + Math.cos(k * 2.09 + 0.5) * 0.15, 0.5 + Math.sin(k * 2.09 + 0.5) * 0.15, 1.22, 0.14 + k * 0.05);
  },
  urns(box, drum, S) {
    box(0.13, 0.87, 0.13, 0.87, 0, 0.1, 'slab');
    drum(0.5, 0.5, 0.17, 0.1, 1.62, 'slab');
    each([0.36, 0.86, 1.36], (z, i) => {
      drum(0.5, 0.5, 0.38, z - 0.07, z, 'slab');
      for (let k = 0; k < 4; k++) {
        const t = k * 1.571 + 0.785 * (1 + (i % 2));
        S.urn(0.5 + Math.cos(t) * 0.27, 0.5 + Math.sin(t) * 0.27, z, 1.1, (k + i) % 3 ? 'clay' : 'glaze');
      }
    });
    S.urn(0.5, 0.5, 1.62, 1.5, 'bronze');
  },
  books: box => shelves(box, 'books'),
  scrolls: box => shelves(box, 'scrolls'),
  skulls: (box, drum) => heaped(box, drum, 'skulls'),
  bones: (box, drum) => heaped(box, drum, 'bones'),
  chimney(box) {
    box(0.08, 0.92, 0.08, 0.92, 0, 0.12, 'brick');
    box(0.14, 0.86, 0.14, 0.86, 0.12, 0.8, 'brick');
    box(0.3, 0.7, 0.12, 0.88, 0.2, 0.5, 'ember');
    box(0.12, 0.88, 0.3, 0.7, 0.2, 0.5, 'ember');
    box(0.09, 0.91, 0.09, 0.91, 0.8, 0.88, 'slab');
    box(0.22, 0.78, 0.22, 0.78, 0.88, CEILING, 'brick');
  },
  girder(box) {
    box(0.13, 0.87, 0.13, 0.87, 0, 0.1, 'iron');
    // Two beams with plates across them, cut where the plates are, so that each part lies clearly over or under the next.
    each([0.1, 0.6, 1.15, 1.7], (z, i) => {
      const top = [0.5, 1.05, 1.6, CEILING - 0.12][i];
      box(0.22, 0.78, 0.2, 0.32, z, top, 'iron');
      box(0.4, 0.6, 0.32, 0.68, z, top, 'dark');
      box(0.22, 0.78, 0.68, 0.8, z, top, 'iron');
      if (i < 3) box(0.18, 0.82, 0.16, 0.84, top, top + 0.1, 'iron');
    });
    box(0.1, 0.9, 0.1, 0.9, CEILING - 0.12, CEILING, 'iron');
  },
  crates(box, drum, S) {
    S.crate(0.5, 0.5, 0.38, 0, 0.62);
    S.crate(0.48, 0.52, 0.33, 0.62, 0.52);
    S.crate(0.53, 0.48, 0.27, 1.14, 0.42);
  },
  bell(box, drum, S) {
    // A great bell in its frame.
    box(0.1, 0.9, 0.1, 0.9, 0, 0.1, 'timber');
    for (const a of [0.1, 0.8]) for (const d of [0.1, 0.8]) box(a, a + 0.1, d, d + 0.1, 0.1, 1.44, 'timber');
    S.bell(0.5, 0.5, 0.34, 1.9);
    drum(0.5, 0.5, 0.06, 0.24, 0.34, 'iron');
    drum(0.5, 0.5, 0.06, 1.06, 1.44, 'iron');
    box(0.06, 0.94, 0.06, 0.94, 1.44, 1.56, 'timber');
  },
};
function shelves(box, tex) {
  for (const z of [0.06, 0.48, 0.9, 1.32]) box(0.14, 0.86, 0.14, 0.86, z, z + 0.36, tex);
  for (const z of [0, 0.42, 0.84, 1.26, 1.68]) box(0.1, 0.9, 0.1, 0.9, z, z + 0.06, 'timber');
  for (const a of [0.1, 0.84]) for (const d of [0.1, 0.84]) box(a, a + 0.06, d, d + 0.06, 0.06, 1.68, 'timber');
}
function heaped(box, drum, tex) {
  box(0.13, 0.87, 0.13, 0.87, 0, 0.13, 'slab');
  drum(0.5, 0.5, 0.3, 0.13, CEILING - 0.24, tex);
  drum(0.5, 0.5, 0.34, CEILING - 0.24, CEILING - 0.16, 'slab');
  box(0.1, 0.9, 0.1, 0.9, CEILING - 0.16, CEILING, 'slab');
}
/** The small things along the walls. `d` is counted from the wall. */
const small = {
  urn(S) {
    S.urn(0.38, 0.17, 0, 1.45, 'clay');
    S.urn(0.62, 0.2, 0, 1.2, 'glaze');
    S.urn(0.51, 0.35, 0, 0.9, 'clay');
  },
  crate(S) {
    S.crate(0.5, 0.24, 0.17, 0, 0.3);
  },
  sack(S, box, drum) {
    drum(0.5, 0.22, 0.14, 0, 0.05, 'sack');
    drum(0.5, 0.22, 0.165, 0.05, 0.21, 'sack');
    drum(0.5, 0.22, 0.11, 0.21, 0.27, 'sack');
    drum(0.5, 0.22, 0.04, 0.27, 0.3, 'timber');
    drum(0.5, 0.22, 0.07, 0.3, 0.33, 'sack');
  },
  bones(S, box, drum) {
    drum(0.5, 0.22, 0.2, 0, 0.07, 'bones');
    drum(0.42, 0.18, 0.08, 0.07, 0.19, 'bone');
    drum(0.6, 0.2, 0.075, 0.07, 0.18, 'bone');
    drum(0.5, 0.34, 0.07, 0.07, 0.17, 'bone');
  },
  casket(S, box) {
    box(0.29, 0.71, 0.05, 0.27, 0, 1.12, 'board');
    box(0.48, 0.52, 0.27, 0.29, 0.3, 0.98, 'iron');
    box(0.39, 0.61, 0.27, 0.29, 0.76, 0.81, 'iron');
  },
  coal(S, box, drum) {
    drum(0.5, 0.23, 0.21, 0, 0.08, 'coal');
    drum(0.46, 0.2, 0.14, 0.08, 0.16, 'coal');
    drum(0.52, 0.22, 0.07, 0.16, 0.21, 'coal');
  },
};
const SMALL = Object.fromEntries(Object.entries(small).map(([k, f]) => [k, (box, drum, S) => f(S, box, drum)]));
/** How things look once they have been searched. Whatever is not here looks as before. */
const OPEN = {
  long: {
    coffin(box, drum, S) {
      for (const a of [0.35, 1.5]) box(a, a + 0.1, 0.16, 0.84, 0, 0.16, 'timber');
      S.hollow([0.14, 1.86, 0.2, 0.8, 0.16, 0.39], 0.04, 0.31, 'board', 'lining', 'lining');
      S.remains(0.24, 0.31);
      // The lid lies across the foot of it.
      box(1.1, 1.52, 0.04, 0.96, 0.39, 0.45, 'timber');
    },
    // The plain tomb. walk.js builds it on the foot that it had before.
    tomb(box, drum, S) {
      S.hollow([0.13, 1.87, 0.13, 0.87, 0.07, 0.4], 0.09, 0.32, 'tomb', 'pit', 'pit', 'slab');
      S.remains(0.26, 0.32);
    },
    effigy(box, drum, S) {
      box(0.06, 1.94, 0.06, 0.94, 0, 0.08, 'slab');
      S.hollow([0.13, 1.87, 0.13, 0.87, 0.08, 0.38], 0.09, 0.3, 'slab', 'pit', 'pit');
      S.remains(0.26, 0.3);
      box(0.95, 1.95, 0.05, 0.95, 0.38, 0.44, 'slab');
      box(1.05, 1.66, 0.34, 0.66, 0.44, 0.53, 'marble');
      box(1.66, 1.76, 0.36, 0.64, 0.44, 0.61, 'marble');
    },
    crates(box, drum, S) {
      S.crate(0.5, 0.5, 0.38, 0, 0.4);
      box(0.18, 0.82, 0.18, 0.82, 0.4, 0.41, 'dark');
      S.crate(1.4, 0.46, 0.34, 0, 0.34);
      box(1.12, 1.68, 0.18, 0.74, 0.34, 0.35, 'dark');
      drum(1.4, 0.46, 0.14, 0.35, 0.39, 'sack');
    },
  },
  small: {
    urn(box, drum, S) {
      S.urn(0.38, 0.17, 0, 1.45, 'clay');
      // One of them is in pieces.
      for (const [a, d, r] of [
        [0.6, 0.2, 0.05],
        [0.7, 0.28, 0.035],
        [0.55, 0.36, 0.03],
      ])
        drum(a, d, r, 0, 0.035, 'glaze');
      drum(0.62, 0.3, 0.07, 0, 0.015, 'ash');
    },
    casket(box, drum) {
      // The lid stands against the wall behind it, and whoever lay in it is still there.
      box(0.33, 0.67, 0.05, 0.11, 0.05, 1.07, 'lining');
      for (const a of [0.29, 0.67]) box(a, a + 0.04, 0.05, 0.27, 0, 1.12, 'board');
      for (const z of [0, 1.07]) box(0.33, 0.67, 0.05, 0.27, z, z + 0.05, 'board');
      const w = WIDE / 256;
      for (let k = 0; k < PLATES; k++) {
        const [p, q] = plateAt(k);
        box(0.5 - w, 0.5 + w, 0.125 + p, 0.125 + q, 0.05, 0.05 + HIGH / 128, 'skeleton' + k);
      }
      box(0.58, 1, 0.01, 0.04, 0, 1.12, 'board');
      box(0.83, 0.87, 0.04, 0.05, 0.3, 0.98, 'iron');
      box(0.76, 0.94, 0.04, 0.05, 0.76, 0.81, 'iron');
    },
    crate(box, drum, S) {
      S.crate(0.5, 0.24, 0.17, 0, 0.28);
      box(0.37, 0.63, 0.11, 0.37, 0.28, 0.29, 'dark');
    },
    sack(box, drum) {
      drum(0.5, 0.22, 0.19, 0, 0.07, 'sack');
      drum(0.5, 0.22, 0.13, 0.07, 0.08, 'dark');
    },
  },
};
export const PIECES = { long: LONG, tall: TALL, small: SMALL };

const made = {};
/**
 * The parts of a thing, as { k: 'box', x0, y0, x1, y1, z0, z1, tex } and { k: 'drum', x, y, r, z0, z1, tex }, counted from its first square. `turned`
 * lays a long thing from the north to the south, and `open` shows it as it looks once it has been searched. Returns null for the plain pillar and tomb, which each view draws in its own way.
 * A box with `top` has a different picture there, and one with `lie` is the relief of skeleton.js on its back, enlarged that many times.
 */
export function fitting(sort, kind, turned = false, open = false) {
  const f = (open && OPEN[sort]?.[kind]) || PIECES[sort][kind];
  if (!f) return null;
  return (made[[sort, kind, turned, open]] ||= (() => {
    const L = [],
      box = (a0, a1, d0, d1, z0, z1, tex, more) =>
        L.push({
          k: 'box',
          ...(turned ? { x0: d0, x1: d1, y0: a0, y1: a1 } : { x0: a0, x1: a1, y0: d0, y1: d1 }),
          z0,
          z1,
          tex,
          ...more,
          ...(more?.lie && { turned }),
        }),
      drum = (a, d, r, z0, z1, tex) => L.push({ k: 'drum', x: turned ? d : a, y: turned ? a : d, r, z0, z1, tex });
    f(box, drum, kit(box, drum));
    return L;
  })());
}
const span = p => (p.k === 'box' ? p : { ...p, x0: p.x - p.r, x1: p.x + p.r, y0: p.y - p.r, y1: p.y + p.r });
/** The parts in the order in which they are painted from above and the south-east: whatever lies behind or under another comes first. */
export function fromBehind(L) {
  const S = L.map(span),
    e = 1e-6;
  const before = (a, b) => a.z1 <= b.z0 + e || a.x1 <= b.x0 + e || a.y1 <= b.y0 + e;
  const left = L.map((_, i) => i),
    out = [];
  while (left.length) {
    // Where parts go through each other, no order is right, and the one that was made first comes first.
    let n = left.findIndex(i => !left.some(j => j !== i && before(S[j], S[i]) && !before(S[i], S[j])));
    if (n < 0) n = 0;
    out.push(L[left.splice(n, 1)[0]]);
  }
  return out;
}
