// The pictures on buttons, on the large map and in the lists of finds. Each is painted from parts, like the people (see model.js), in a square of
// 26 by 26 half steps. The parts are painted again for every size that a picture is shown at, so a large one gets finer and not coarser.
import { Model, FINE, ramp } from './model.js';
import { blend } from './shade.js';
import { LATE_ICONS, rays } from './icons-late.js';

const { cos, sin, round, floor, ceil, max } = Math,
  INK = '#0a070e';
const M = ramp('dfe5ee', '6c7689', 'a9b2c2'),
  IRON = ramp('9aa4b6', '3c4456', '6a7488'),
  GO = ramp('ffd766', '8e5a1c', 'dca23a'),
  WO = ramp('b47c48', '5c3a28'),
  DW = ramp('865432', '3e271e'),
  LE = ramp('a8744a', '5a3626');
const RE = ramp('e04a42', '7a1f2c'),
  GR = ramp('5cae5e', '244e36'),
  BL = ramp('6a74dc', '2e2c74'),
  VI = ramp('a872f0', '4e2a8c'),
  BO = ramp('f0e6c8', '94835f'),
  ST = ramp('b6b2ba', '58525f'),
  SK = ramp('ecbc90', 'a8704f'),
  WH = ramp('fbf7ea', 'a49cae'),
  CY = ramp('8adcff', '2c7cb4'),
  FUR = ramp('a89a7c', '5c4c3c');
/** A round bottle with something in it: the colours of what is in it, and those of its surface, the shine on the glass and the bubbles. */
const bottle = (p, R, [top, shine, air]) =>
  p
    .box(11, 1, 4.4, 4, WO)
    .box(10, 4.4, 6.4, 6, ramp('d8ecf0', '6c8898'))
    .ell(13.2, 16.6, 8.6, 8.4, ramp('d8ecf0', '6c8898'))
    .ell(13.2, 17, 7.2, 7, R)
    .ell(13.2, 12.8, 5.6, 1.5, top, { line: false })
    .cap(8.4, 15.4, 9, 19, 0.9, 0.7, shine, { line: false })
    .ell(16, 19, 0.8, 0.8, air, { line: false })
    .ell(14, 21, 0.6, 0.6, air, { line: false })
    .box(9.2, 3.8, 8, 2, GO);
/** A silver shield on a bottle says that it protects whoever drinks it. What harms enemies has none. */
const shielded = p => {
  const at = (w, y, h) => [
    [13.2 - w, y],
    [13.2 + w, y],
    [13.2 + w, y + h * 0.45],
    [13.2, y + h],
    [13.2 - w, y + h * 0.45],
  ];
  return p.poly(at(6.4, 10.6, 13.4), ramp('f4f8ff', '8c9cb4')).poly(at(3.4, 13, 7.6), '#d8401c', { line: false });
};
const FIRE = ['#c8341c', '#ff7a28', '#ffb83c', '#fff0a0'],
  GOLD = '#ffd766',
  GLOW = '#fff4b8',
  DARK = '#1a1420',
  PALE = '#e4e8f0';

/** Paints in the measure of the 26 half steps, whatever the size of the picture. `o` is how far in from the edge of the canvas it begins. */
class Pen {
  constructor(w, h, k, o) {
    this.k = k;
    this.o = o;
    this.f = new Model(ceil((w + 2 * o) * k), ceil((h + 2 * o) * k));
  }
  at(v) {
    return (v + this.o) * this.k;
  }
  // A colour by itself gives a part without light and shade.
  hue(R) {
    return typeof R === 'string' ? [blend(INK, R, 0.22), R, R, R, R, R] : R;
  }
  ell(x, y, rx, ry, R, o) {
    this.f.ell(this.at(x), this.at(y), rx * this.k, ry * this.k, this.hue(R), o);
    return this;
  }
  cap(x, y, X, Y, r, s, R, o) {
    this.f.cap(this.at(x), this.at(y), this.at(X), this.at(Y), r * this.k, s * this.k, this.hue(R), o);
    return this;
  }
  poly(P, R, o) {
    this.f.poly(
      P.map(([x, y]) => [this.at(x), this.at(y)]),
      this.hue(R),
      o,
    );
    return this;
  }
  box(x, y, w, h, R, o) {
    return this.poly(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      R,
      { round: 0.5, ...o },
    );
  }
  /** A bent line through points. */
  line(P, r, R, s = r) {
    for (let i = 1; i < P.length; i++) {
      const t = (i - 1) / (P.length - 1),
        u = i / (P.length - 1);
      this.cap(...P[i - 1], ...P[i], r + (s - r) * t, r + (s - r) * u, R, { line: false });
    }
    return this;
  }
  /** Part of a circle, from one angle to another, clockwise from the right. */
  arc(x, y, rx, ry, a, b, r, R, s = r) {
    return this.line(
      Array.from({ length: 19 }, (_, i) => {
        const t = a + ((b - a) * i) / 18;
        return [x + rx * cos(t), y + ry * sin(t)];
      }),
      r,
      R,
      s,
    );
  }
  star(x, y, r, c = GLOW) {
    return this.poly(
      [
        [x, y - r],
        [x + r * 0.28, y - r * 0.28],
        [x + r, y],
        [x + r * 0.28, y + r * 0.28],
        [x, y + r],
        [x - r * 0.28, y + r * 0.28],
        [x - r, y],
        [x - r * 0.28, y - r * 0.28],
      ],
      c,
      { line: false },
    );
  }
  wipe(x, y, w, h) {
    const k = this.k;
    this.f.cut(this.at(x), this.at(y), ceil(w * k), ceil(h * k));
    return this;
  }
}
/** Points along a slanting line, which most weapons lie on: `t` from the lower left to the upper right and `s` to the upper left of it. */
const slant =
    (x = 2.5, y = 23.5) =>
    (t, s = 0) => [x + (t - s) * 0.7071, y - (t + s) * 0.7071],
  D = slant();
const TAU = 6.283;

// ---------- weapons
const blade = (p, a, b, w, d = D) => {
  const n = b - w * 1.7;
  p.poly([d(a, 0), d(a, w), d(n, w), d(b, 0)], M[4], { line: false }).poly([d(a, 0), d(b, 0), d(n, -w), d(a, -w)], M[2], { line: false });
  p.line([d(a, 0), d(b - 2, 0)], 0.5, w > 1.6 ? M[3] : M[5]);
  p.line([d(a + 1, w - 0.4), d(n, w - 0.4)], 0.45, M[5]);
};
/** Grip, cross-guard and pommel below a blade that begins at `a`. */
const hilt = (p, a, w, d = D, R = LE, G = GO) => {
  p.cap(...d(1.5), ...d(a), 1.25, 1.25, R);
  p.cap(...d(a, w), ...d(a, -w), 1.2, 1.2, G);
  p.ell(...d(1), 1.8, 1.8, G);
};
/** `R` is the colour of the grip and `G` that of the guard and the pommel, because swords of nearly the same length look alike when they are small. */
const sword = (a, b, w, g, d, R, G) => p => {
  blade(p, a, b, w, d);
  hilt(p, a, g, d, R, G);
};
const shaft = (p, a, b, r = 1.45, R = WO) => p.cap(...D(a), ...D(b), r, r, R);
const tip = (p, a, b, w) => {
  p.poly([D(a, 0), D(a + (b - a) * 0.35, w), D(b, 0)], M[4])
    .poly([D(a, 0), D(b, 0), D(a + (b - a) * 0.35, -w)], M[2], { line: false })
    .line([D(a, 0), D(b - 1, 0)], 0.4, M[5]);
};
/** A bow with the arrow on its string, pointing to the right. */
const bow = (p, x, r, bulge, R, ends, grip = LE) => {
  const L = Array.from({ length: 21 }, (_, i) => {
    const t = i / 10 - 1;
    return [x + bulge * (1 - t * t) + (ends && Math.abs(t) > 0.75 ? (Math.abs(t) - 0.75) * 12 : 0), 13 + r * t];
  });
  p.line(
    [
      [x, 13 - r],
      [3.5, 13],
      [x, 13 + r],
    ],
    0.4,
    '#d8d0c0',
  )
    .line(L.slice(0, 11), 0.7, R, 1.35)
    .line(L.slice(10), 1.35, R, 0.7);
  if (ends) p.line(L.slice(0, 4), 0.9, GO).line(L.slice(-4), 0.9, GO);
  p.cap(x + bulge, 10.8, x + bulge, 15.2, 1.6, 1.6, grip)
    .cap(3.5, 13, 22, 13, 0.7, 0.7, BO)
    .poly(
      [
        [21, 10.4],
        [25.6, 13],
        [21, 15.6],
      ],
      M,
    )
    .poly(
      [
        [1, 10.6],
        [4.4, 10.6],
        [6.4, 13],
        [4.4, 15.4],
        [1, 15.4],
        [2.8, 13],
      ],
      RE,
    );
};
const crossbow = (p, top, r, end) => {
  p.line(
    [
      [13 - r, top + 6],
      [13, top + 9.6],
      [13 + r, top + 6],
    ],
    0.4,
    '#d8d0c0',
  )
    .cap(13, top + 2, 13, end, 1.7, 2.3, WO)
    .arc(13, top + 8.4, r, 6.4, TAU / 2 + 0.4, TAU - 0.4, 1.15, IRON)
    .cap(13, top - 1.5, 13, top + 9, 0.6, 0.6, BO)
    .poly(
      [
        [13, top - 4],
        [15, top],
        [11, top],
      ],
      M,
    )
    .cap(13, end - 4, 15.6, end - 2.6, 0.6, 0.6, GO);
};
const spiked = (p, x, y, r) => {
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8 + 0.2,
      q = a + 0.3,
      u = a - 0.3;
    p.poly(
      [
        [x + r * cos(q), y + r * sin(q)],
        [x + (r + 2.7) * cos(a), y + (r + 2.7) * sin(a)],
        [x + r * cos(u), y + r * sin(u)],
      ],
      M,
      { line: false },
    );
  }
  p.ell(x, y, r, r, IRON);
  p.ell(x - r * 0.35, y - r * 0.4, 0.8, 0.8, '#ffffff', { line: false });
};
const dart = (p, x, y, X, Y, n = 0.42) => {
  const at = (t, s) => [x + (X - x) * t - (Y - y) * s, y + (Y - y) * t + (X - x) * s];
  p.cap(...at(0.12, 0), ...at(0.7, 0), 0.7, 0.7, WO)
    .poly([at(0.62, 0.07), at(1, 0), at(0.62, -0.07)], M)
    .poly([at(0, 0.16), at(n, 0.02), at(n, -0.02), at(0, -0.16), at(0.12, 0)], RE);
};

const WEAPONS = {
  sword: sword(9, 31, 1.7, 4.6),
  broad: sword(8.5, 29, 3.5, 5.4, D, RE, IRON),
  short: sword(8, 21, 2.2, 3.4, slant(5, 21), WO),
  great: p => {
    sword(12, 33, 2.5, 6.6, D, RE)(p);
    // the two hooks above the guard
    p.cap(...D(16, 2), ...D(17.6, 4.4), 0.8, 0.5, IRON).cap(...D(16, -2), ...D(17.6, -4.4), 0.8, 0.5, IRON);
  },
  bastard: sword(12.5, 32.5, 1.6, 4.4, D, '#3a3644', IRON),
  dirk: sword(8, 21, 1.6, 3.4, slant(5, 21.5)),
  stiletto: sword(8, 27, 0.9, 2.8, slant(3.5, 22.5)),
  dagger: p => {
    const d = slant(5, 18);
    blade(p, 8, 25, 1.9, d);
    hilt(p, 8, 4, d);
    p.poly(
      [
        [5, 19.6],
        [7, 23],
        [5, 25],
        [3, 23],
      ],
      RE,
    ).ell(10.4, 21.4, 1.2, 1.5, RE);
  },
  knife: p => {
    const d = slant(4, 22);
    blade(p, 7, 25, 1.7, d);
    p.cap(...d(1.5), ...d(7), 1.5, 1.3, LE);
    p.ell(...d(7), 1.4, 1.4, GO);
  },
  knives: p => {
    for (const [x, y] of [
      [1, 17],
      [10.5, 24.5],
    ]) {
      const d = slant(x, y);
      blade(p, 7, 20, 1.6, d);
      p.cap(...d(1.5), ...d(6.6), 1.4, 1.2, LE);
      p.ell(...d(7), 1.4, 1.4, GO);
    }
  },
  blade: p => {
    blade(p, 9, 32, 2.2);
    hilt(p, 9, 4.6, D, GR);
    p.poly([D(24, 2.2), D(26, 4.4), D(27.4, 1.6)], M[4], { line: false });
  },
  scimitar: p => {
    const A = [
        [7.4, 18.6],
        [12, 15],
        [16.4, 10.4],
        [17.8, 6.4],
        [16.4, 1.4],
      ],
      B = [
        [16.4, 1.4],
        [21, 4],
        [22.4, 8.4],
        [19.4, 14],
        [14.6, 18],
        [9.6, 20.8],
      ];
    p.poly([...A, ...B], M[4])
      .poly(
        [
          [16.4, 1.4],
          [21, 4],
          [22.4, 8.4],
          [19.4, 14],
          [14.6, 18],
          [9.6, 20.8],
          [8.8, 20],
          [13.6, 16.8],
          [18, 12.4],
          [20, 8],
          [19.2, 4.4],
        ],
        M[2],
        { line: false },
      )
      .line(A, 0.5, M[5]);
    hilt(p, 8, 4);
  },
  axe: p => {
    shaft(p, 0, 27);
    for (const s of [1, -1])
      p.poly([D(17.4, s), D(14.6, s * 6.4), D(20, s * 8), D(25.4, s * 6.4), D(22.6, s)], M, { b: s > 0 ? 0.1 : -0.2 }).line(
        [D(15, s * 6.4), D(20, s * 7.7), D(25, s * 6.4)],
        0.5,
        M[5],
      );
    p.cap(...D(17.6), ...D(22.4), 1.7, 1.7, GO);
  },
  spear: p => {
    shaft(p, 0, 24);
    tip(p, 21, 33.5, 4);
    p.cap(...D(20.6), ...D(22.6), 1.7, 1.7, GO).poly([D(20, 1), D(16, 4), D(15.4, 2), D(18, 0)], RE);
  },
  pike: p => {
    shaft(p, -1, 27, 1.25);
    tip(p, 25, 34, 2.4);
    p.cap(...D(23), ...D(26), 1.3, 1.3, IRON);
  },
  halberd: p => {
    shaft(p, -1, 26);
    tip(p, 25, 34, 1.8);
    p.poly([D(17, 1), D(15.6, 8), D(21, 9.6), D(26, 7), D(24, 1)], M)
      .line([D(16, 8), D(21, 9.2), D(25.4, 7)], 0.5, M[5])
      .poly([D(18, -1), D(21, -6.4), D(23, -1)], M)
      .cap(...D(17.6), ...D(24), 1.5, 1.5, IRON);
  },
  trident: p => {
    shaft(p, 0, 19);
    p.line([D(26, 4.6), D(21, 4.6), D(18.6, 2.4), D(18.6, -2.4), D(21, -4.6), D(26, -4.6)], 0.95, M).cap(...D(18), ...D(28), 1, 1, M);
    for (const s of [-4.6, 0, 4.6]) p.poly([D(24.4 + (s ? 0 : 3), s + 1.9), D(28.6 + (s ? 0 : 3.6), s), D(24.4 + (s ? 0 : 3), s - 1.9)], M);
    p.cap(...D(15.6), ...D(17.6), 1.6, 1.6, GO);
  },
  lucerne: p => {
    shaft(p, -1, 26);
    tip(p, 25, 33, 1.6);
    p.poly([D(20, 1), D(19.4, 6), D(25.6, 6), D(25, 1)], M)
      .poly([D(20, -1), D(20.6, -8), D(24.6, -1)], M)
      .cap(...D(19.6), ...D(25.4), 1.6, 1.6, IRON);
  },
  mace: p => {
    shaft(p, 1, 20, 1.3);
    p.ell(...D(24), 5.4, 5.4, M);
    for (const s of [-3, 0, 3]) p.line([D(19.6, s * 0.8), D(24, s * 1.25), D(28.6, s * 0.8)], 0.45, M[1]);
    p.ell(...D(30), 1.5, 1.5, GO)
      .cap(...D(18, 2), ...D(18, -2), 1.1, 1.1, GO)
      .ell(...D(1), 1.8, 1.8, GO);
  },
  morning: p => {
    shaft(p, 1, 19, 1.3);
    spiked(p, 18.2, 7.8, 4.7);
    p.cap(...D(16, 1.6), ...D(16, -1.6), 1, 1, GO).ell(...D(1), 1.8, 1.8, GO);
  },
  flail: p => {
    p.cap(4, 23, 7, 5, 1.4, 1.4, WO).cap(7, 6, 7.3, 3.8, 1.8, 1.8, GO).ell(4, 23.4, 1.8, 1.6, GO);
    for (let i = 0; i < 6; i++) p.ell(9.4 + i * 1.75, 3.4 + i * i * 0.3, 1.15, 1.15, i % 2 ? IRON : M);
    spiked(p, 18.6, 16.4, 4.2);
  },
  hammer: p => {
    shaft(p, 0, 26, 1.5);
    p.poly([D(18.8, 6), D(25.2, 6), D(25.2, -6), D(18.8, -6)], IRON, { round: 0.4 });
    for (const s of [-1, 1])
      p.poly([D(17.8, s * 5), D(26.2, s * 5), D(26.2, s * 7.6), D(17.8, s * 7.6)], M, { round: 0.3, b: s < 0 ? -0.2 : 0.12 });
    p.cap(...D(19), ...D(25), 1.4, 1.4, GO).ell(...D(27), 1.5, 1.5, GO);
  },
  club: p => {
    p.cap(...D(1), ...D(26), 1.5, 4.2, WO);
    for (const [t, s] of [
      [17, 1.6],
      [22, -1.8],
      [26, 1.4],
      [11, -0.6],
    ])
      p.ell(...D(t, s), 1, 0.7, WO[2], { line: false });
    p.cap(...D(4, 1.4), ...D(4, -1.4), 0.8, 0.8, LE).cap(...D(6, 1.5), ...D(6, -1.5), 0.8, 0.8, LE);
  },
  staff: p => {
    shaft(p, 0, 24, 1.35, DW);
    for (const s of [-1, 1]) p.line([D(22), D(24.6, s * 3.6), D(28.4, s * 4), D(31, s * 2)], 1.1, WO, 0.8);
    p.ell(...D(27.6), 2.7, 2.7, GO).ell(...D(28.4, 0.8), 0.8, 0.8, '#ffffff', { line: false });
  },
  bo: p => {
    shaft(p, -1, 33, 1.45);
    for (const t of [1, 8, 23, 30]) p.cap(...D(t), ...D(t + 1.4), 1.7, 1.7, GO);
    p.cap(...D(13.6), ...D(18.4), 1.7, 1.7, LE);
  },
  bow: p => bow(p, 9.5, 11, 8.5, WO),
  longbow: p => bow(p, 8, 12.4, 10, DW),
  composite: p => bow(p, 9, 11.6, 9, WO, true, RE),
  crossbow: p => crossbow(p, 4.6, 10.4, 23),
  handbow: p => {
    crossbow(p, 6, 7.6, 18.6);
    p.cap(13, 18, 15.4, 23, 1.8, 1.6, LE);
  },
  sling: p => {
    p.line(
      [
        [5, 2],
        [6, 9],
        [9.4, 17.4],
      ],
      0.8,
      LE,
    )
      .line(
        [
          [20, 2],
          [19.4, 9],
          [16.6, 17.4],
        ],
        0.8,
        LE,
      )
      .ell(5, 2.4, 1.6, 1.4, LE)
      .ell(13, 18.6, 6, 3.8, DW)
      .ell(13, 16.6, 3.6, 3.4, ST);
  },
  staffsling: p => {
    shaft(p, -1, 28, 1.35);
    p.line([D(28), [22.8, 7], [24, 12], [21.4, 16.8]], 0.6, LE)
      .line([D(26), [20, 8], [18, 12], [18.4, 16.4]], 0.6, LE)
      .ell(19.8, 17.8, 3.6, 2.6, DW)
      .ell(19.8, 16.6, 2.4, 2.3, ST);
  },
  darts: p => {
    dart(p, 2, 9, 14, 1.6);
    dart(p, 5, 17.4, 21.6, 6.4);
    dart(p, 10, 24, 24, 14);
  },
  javelins: p => {
    for (const [x, y, X, Y] of [
      [1, 18, 17, 1],
      [4, 22, 21, 4],
      [8, 25, 25, 8],
    ]) {
      p.cap(x, y, X - 2, Y + 2, 0.8, 0.8, WO);
      const u = (X - x) / 24,
        v = (Y - y) / 24;
      p.poly(
        [
          [X - 5 * u + 2 * v, Y - 5 * v - 2 * u],
          [X, Y],
          [X - 5 * u - 2 * v, Y - 5 * v + 2 * u],
        ],
        M,
      );
    }
    p.cap(5.4, 11.6, 14.6, 20.8, 1.1, 1.1, RE);
  },
  blowgun: p => {
    shaft(p, 1, 32, 1.6);
    for (const t of [6, 16, 25]) p.cap(...D(t), ...D(t + 1), 1.8, 1.8, GO);
    p.ell(...D(32.4), 1, 1, DARK);
    dart(p, 12, 23.4, 24, 16.4, 0.36);
  },
  whip: p => {
    p.line(
      [
        [8, 17.4],
        [12, 13.6],
        [18, 13.6],
        [22.6, 10],
        [21, 4.6],
        [14, 2.4],
        [6.6, 4],
        [4, 9],
        [8, 13],
        [14, 11],
        [16.6, 7.8],
        [13, 6.2],
        [10, 8.2],
      ],
      1.3,
      LE,
      0.6,
    )
      .cap(2.4, 23.4, 8, 17.6, 1.7, 1.5, DW)
      .cap(6.8, 16.6, 9, 18.8, 1, 1, GO)
      .ell(2.6, 23.4, 1.7, 1.7, GO);
  },
};

// ---------- what is used in more than one picture
const heart = (p, x, y, r, R) => {
  const f = (a, b) => [x + a * r, y + b * r];
  p.poly(
    [f(-1, -0.12), f(-0.94, -0.56), f(-0.5, -0.86), f(0, -0.5), f(0.5, -0.86), f(0.94, -0.56), f(1, -0.12), f(0.6, 0.42), f(0, 1)],
    R,
    { round: 0.85 },
  ).ell(...f(-0.46, -0.42), r * 0.17, r * 0.14, '#ffd8d0', { line: false });
};
const shield = (p, x, y, w, h, R, edge = M) => {
  const s = (w, h, y) => [
    [x - w, y],
    [x - w * 0.5, y + h * 0.06],
    [x, y - h * 0.04],
    [x + w * 0.5, y + h * 0.06],
    [x + w, y],
    [x + w, y + h * 0.48],
    [x + w * 0.62, y + h * 0.78],
    [x, y + h],
    [x - w * 0.62, y + h * 0.78],
    [x - w, y + h * 0.48],
  ];
  p.poly(s(w, h, y), edge).poly(s(w - 1.8, h - 4, y + 1.9), R);
};
/** A flame that stands on (x, y), `h` high, in up to four steps of heat. */
const flame = (p, x, y, w, h, n = 4) => {
  for (let i = 0; i < n; i++) {
    const q = 1 - i * 0.25,
      u = w * q,
      v = h * q,
      Y = y - i * h * 0.035;
    p.poly(
      [
        [x + u * 0.14, Y - v],
        [x + u * 0.3, Y - v * 0.74],
        [x + u * 0.78, Y - v * 0.56],
        [x + u, Y - v * 0.28],
        [x + u * 0.7, Y - v * 0.06],
        [x, Y],
        [x - u * 0.74, Y - v * 0.07],
        [x - u, Y - v * 0.32],
        [x - u * 0.74, Y - v * 0.6],
        [x - u * 0.5, Y - v * 0.46],
        [x - u * 0.16, Y - v * 0.7],
      ],
      FIRE[i],
      { line: false },
    );
  }
};
const skull = (p, x, y, r, eye = DARK) => {
  const f = (a, b) => [x + a * r, y + b * r];
  p.box(...f(-0.68, 0.3), r * 1.36, r * 0.84, BO, { b: 0.1 }).ell(x, y - r * 0.08, r, r * 0.94, BO, { b: 0.12, line: false });
  for (const s of [-1, 1]) p.ell(...f(s * 0.43, 0.06), r * 0.3, r * 0.3, eye, { line: false });
  p.poly([f(0, 0.34), f(0.15, 0.6), f(-0.15, 0.6)], DARK, { line: false });
  for (const d of [-0.36, 0, 0.36])
    p.poly([f(d - 0.05, 0.8), f(d + 0.05, 0.8), f(d + 0.05, 1.14), f(d - 0.05, 1.14)], DARK, { line: false });
};
const cross = (p, x, y, r, w, R) =>
  p.poly(
    [
      [x - w, y - r],
      [x + w, y - r],
      [x + w, y - w],
      [x + r, y - w],
      [x + r, y + w],
      [x + w, y + w],
      [x + w, y + r],
      [x - w, y + r],
      [x - w, y + w],
      [x - r, y + w],
      [x - r, y - w],
      [x - w, y - w],
    ],
    R,
    { round: 0.55 },
  );
const zig = (p, c = GLOW) =>
  p
    .poly(
      [
        [17, 0],
        [25, 0],
        [17.4, 9],
        [22.4, 9],
        [3, 26],
        [10.6, 13.6],
        [6, 13.6],
      ],
      CY,
    )
    .poly(
      [
        [18, 1.6],
        [21.6, 1.6],
        [14.6, 10.4],
        [18.4, 10.4],
        [8.4, 20],
        [13, 12.2],
        [9.2, 12.2],
      ],
      c,
      { line: false },
    );
const chest = p => {
  p.poly(
    [
      [2, 12],
      [2, 7],
      [4.4, 3.6],
      [21.6, 3.6],
      [24, 7],
      [24, 12],
    ],
    WO,
    { round: 0.4, tilt: -0.35 },
  ).box(2, 12, 22, 10.6, WO, { round: 0.4 });
  for (const y of [15.4, 19])
    p.line(
      [
        [2.6, y],
        [23.4, y],
      ],
      0.35,
      WO[1],
    );
  for (const x of [4, 19.4]) p.box(x, 4, 2.6, 18.6, GO, { round: 0.6 });
  p.box(2, 11, 22, 2.4, GO, { round: 0.3 })
    .box(10.4, 10.4, 5.2, 6.4, GO)
    .ell(13, 12.8, 1, 1, DARK, { line: false })
    .poly(
      [
        [13, 12.8],
        [13.9, 15.6],
        [12.1, 15.6],
      ],
      DARK,
      { line: false },
    );
};
// One piece of stone with light on every step. Steps with a line between them look like bars.
const stairs = (p, up) => {
  const X = x => (up ? x : 26 - x),
    P = [[1, 25]],
    at = i => [1 + i * 6, 19.8 - i * 5.2];
  for (let i = 0; i < 4; i++) {
    const [x, y] = at(i);
    P.push([X(x), y], [X(x + 6), y]);
  }
  P[0][0] = X(1);
  P.push([X(25), 25]);
  p.poly(P, ST[3], { line: false });
  for (let i = 0; i < 4; i++) {
    const [x, y] = at(i),
      a = Math.min(X(x), X(x + 6));
    p.poly(
      [
        [a, y],
        [a + 6, y],
        [a + 6, y + 1.9],
        [a, y + 1.9],
      ],
      ST[5],
      { line: false },
    );
    if (i)
      p.poly(
        [
          [X(x), y + 1.9],
          [X(x + 1.4), y + 1.9],
          [X(x + 1.4), y + 5.2],
          [X(x), y + 5.2],
        ],
        ST[2],
        { line: false },
      );
  }
};
const arrow = (p, x, y, s, R) =>
  p.poly(
    [
      [x, y - 5 * s],
      [x + 5, y],
      [x + 1.7, y],
      [x + 1.7, y + 6 * s],
      [x - 1.7, y + 6 * s],
      [x - 1.7, y],
      [x - 5, y],
    ],
    R,
    { round: 0.5 },
  );
const coin = (p, x, y, r, s = 1) => {
  p.ell(x, y, r, r * s, GO)
    .ell(x, y, r * 0.7, r * s * 0.7, GO[2], { line: false })
    .ell(x + 0.3, y + 0.3, r * 0.62, r * s * 0.62, GO[4], { line: false });
};
const bell = (p, x, y, r) => {
  p.arc(x, y - r * 1.02, r * 0.22, r * 0.24, 0, TAU, 0.7, GO)
    .ell(x, y + r * 0.92, r * 0.24, r * 0.26, IRON)
    .poly(
      [
        [x - r * 0.3, y - r * 0.92],
        [x + r * 0.3, y - r * 0.92],
        [x + r * 0.62, y - r * 0.4],
        [x + r * 0.7, y + r * 0.3],
        [x + r * 1.05, y + r * 0.78],
        [x - r * 1.05, y + r * 0.78],
        [x - r * 0.7, y + r * 0.3],
        [x - r * 0.62, y - r * 0.4],
      ],
      GO,
      { round: 0.92 },
    );
  p.line(
    [
      [x - r * 0.8, y + r * 0.44],
      [x + r * 0.8, y + r * 0.44],
    ],
    0.4,
    GO[1],
  );
};
const lamp = (p, on) => {
  const R = on ? GO : IRON;
  p.arc(13, 5, 4, 3.6, TAU / 2, TAU, 0.8, R).box(6.4, 8, 13.2, 13, on ? '#ffb83c' : '#241c2c');
  if (on) {
    p.ell(13, 15, 5, 5.6, '#ffdc70', { line: false });
    flame(p, 13, 19.6, 3.4, 9, 4);
  } else
    p.poly(
      [
        [8.4, 10],
        [11, 10],
        [8.4, 15],
      ],
      '#4c4458',
      { line: false },
    ).box(12.3, 16.4, 1.4, 4, '#807888', { line: false });
  for (const x of [5.4, 18.8]) p.box(x, 8, 1.9, 13, R);
  p.poly(
    [
      [4, 9],
      [8.4, 5],
      [17.6, 5],
      [22, 9],
    ],
    R,
    { tilt: -0.3 },
  ).box(4, 21, 18, 3, R);
};
const foot = (p, x, y, r, s) => {
  p.cap(x, y, x - s * r * 0.3, y + r * 2.4, r * 1.05, r * 0.72, BO);
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    p.ell(
      x + s * r * (1.12 - t * 2.2),
      y - r * (1.42 - 0.8 * (t - 0.32) ** 2 * 1.6) + (t > 0.8 ? r * 0.16 : 0),
      r * (0.42 - (t < 0.2 ? 0 : t * 0.12)),
      r * (0.44 - t * 0.1),
      BO,
    );
  }
};

const ACTIONS = {
  // The lower right is left free, because the number of steps is written there.
  move: p => {
    foot(p, 23.4, 7.9, 4.3, -1);
    foot(p, 7.6, 22.3, 4.3, 1);
  },
  bash: p => {
    shield(p, 8.6, 2.4, 7.4, 20, RE);
    cross(p, 8.6, 10.6, 5, 1.1, WH);
    for (const [y, x] of [
      [6, 21],
      [12, 25],
      [18, 21],
    ])
      p.line(
        [
          [17.6, y + (y - 12) * -0.12],
          [x, y + (y - 12) * 0.4],
        ],
        1,
        GOLD,
        0.5,
      );
  },
  challenge: p => {
    p.poly(
      [
        [1.6, 9.6],
        [6, 9],
        [13, 3],
        [13, 21],
        [6, 15.6],
        [1.6, 15],
      ],
      WO,
      { tilt: -0.15 },
    )
      .ell(13, 12, 2.6, 9.2, GO)
      .ell(13.3, 12, 1.6, 7.2, DARK, { line: false })
      .cap(5.6, 16, 7, 21, 1.4, 1.2, LE);
    for (const [x, y, X, Y] of [
      [18, 7, 23, 3],
      [18.6, 12, 25, 12],
      [18, 17, 23, 21],
    ])
      p.line(
        [
          [x, y],
          [X, Y],
        ],
        0.95,
        GOLD,
        0.6,
      );
  },
  // Two swords crossed: whoever is ready strikes first.
  ready: p => {
    const d = slant(3, 23),
      e = (t, q) => {
        const [x, y] = d(t, q);
        return [26 - x, y];
      };
    blade(p, 8, 28, 1.7, e);
    hilt(p, 8, 4, e, RE);
    blade(p, 8, 28, 1.7, d);
    hilt(p, 8, 4, d, RE);
  },
  hide: p => {
    p.poly(
      [
        [2, 25],
        [4, 17],
        [6, 9],
        [9, 3.6],
        [13, 1.4],
        [17, 3.6],
        [20, 9],
        [22, 17],
        [24, 25],
      ],
      GR,
      { folds: 2.2 },
    ).ell(13, 10.6, 5.2, 6, '#100c18');
    for (const s of [-1, 1]) p.ell(13 + s * 2.2, 10.6, 1.05, 0.8, '#fff4c8', { line: false });
    p.cap(8.4, 17.4, 17.6, 17.4, 0.9, 0.9, GR[1], { line: false }).ell(13, 17.6, 1.7, 1.7, GO);
  },
  cure: p => {
    cross(p, 13, 13, 10.6, 3.9, RE);
    cross(p, 13, 13, 8.4, 1.8, WH);
  },
  bless: p => {
    rays(p, 13, 13, 7.8, 12.4, 12, GOLD, 0.7);
    p.ell(13, 13, 6.4, 6.4, GO).ell(12, 12, 3, 3, GLOW, { line: false });
  },
  turn: p => {
    rays(p, 13, 9.6, 6, 12, 10, GOLD, 0.55, 0.314);
    p.box(11.6, 13, 2.8, 11, GO)
      .ell(13, 24, 4, 1.6, GO)
      .arc(13, 7.4, 3.3, 4.6, 0, TAU, 1.25, GO)
      .box(6.6, 11.6, 12.8, 2.8, GO)
      .ell(13, 13, 1.4, 1.4, RE);
  },
  ember: p => {
    flame(p, 13, 20, 7.4, 19);
    p.cap(13, 25, 13, 20.6, 2.3, 1.9, SK).box(11.9, 18.9, 2.2, 1.5, '#ffe4c8', { line: false });
  },
  missile: p => {
    for (const [x, y] of [
      [4, 4],
      [0, 13],
      [4, 22],
    ]) {
      p.poly(
        [
          [x, y],
          [x + 13, y - 2],
          [x + 13, y + 2],
        ],
        '#5a64dc',
        { line: false },
      )
        .poly(
          [
            [x + 5, y],
            [x + 14, y - 1.4],
            [x + 14, y + 1.4],
          ],
          '#8fa4ff',
          { line: false },
        )
        .ell(x + 16.6, y, 4.4, 3.1, ramp('8fb4ff', '4450c8'))
        .ell(x + 17.6, y - 0.3, 2.6, 1.6, '#e4f0ff', { line: false });
    }
  },
  sleep: p => {
    p.ell(10.4, 14.4, 9.4, 9.8, ramp('dcb8ff', '7a46cc'), {
      b: 0.15,
      clip: (x, y) => {
        const X = x / p.k - p.o - 15.6,
          Y = y / p.k - p.o - 10.8;
        return X * X + Y * Y > 62;
      },
    });
    const z = (x, y, s, r) =>
      p.line(
        [
          [x, y],
          [x + s, y],
          [x, y + s],
          [x + s, y + s],
        ],
        r,
        '#f0d8ff',
      );
    z(12.4, 10.6, 5, 0.75);
    z(19, 2, 4.6, 0.75);
    p.star(22, 18, 2.2);
  },
  // The oil is as dark as the button, so the pale outline is what makes the drop visible.
  grease: p => {
    const f = (r, d) =>
      [
        [13, 1 + d * 2.2],
        [13 + r * 0.3, 7],
        [13 + r * 0.8, 12],
        [13 + r, 17],
      ].concat(
        Array.from({ length: 9 }, (_, i) => [13 + r * cos(i * 0.3927), 16.6 + r * sin(i * 0.3927)]),
        [
          [13 - r, 17],
          [13 - r * 0.8, 12],
          [13 - r * 0.3, 7],
        ],
      );
    p.poly(f(8.4, 0), '#b8bec8')
      .poly(f(6.7, 1.2), ramp('3c3448', '120e18'), { round: 0.8, line: false })
      .line(
        [
          [8.4, 15.4],
          [9, 18.8],
          [11, 21],
        ],
        0.9,
        '#c8ccdc',
      )
      .ell(16.4, 20, 1.6, 1, '#6a6478', { line: false });
  },
  web: p => {
    const E = [
        [25, 1],
        [23.4, 9.6],
        [18, 17.6],
        [9.8, 23.2],
        [1, 25],
      ],
      at = (e, t) => [1 + (e[0] - 1) * t, 1 + (e[1] - 1) * t];
    for (const e of E) p.line([[1, 1], e], 0.5, PALE);
    for (const t of [0.3, 0.55, 0.8])
      for (let i = 0; i < 4; i++) {
        const a = at(E[i], t),
          b = at(E[i + 1], t),
          m = [((a[0] + b[0]) / 2) * 0.92, ((a[1] + b[1]) / 2) * 0.92];
        p.line([a, m, b], 0.42, '#b4bccc');
      }
    p.ell(18.2, 18.6, 2.5, 2.8, DARK)
      .line(
        [
          [14.4, 17],
          [22, 20.4],
        ],
        0.45,
        '#5c5468',
      )
      .line(
        [
          [21, 15.6],
          [15.6, 21.8],
        ],
        0.45,
        '#5c5468',
      )
      .ell(18.2, 18.6, 1.9, 2.1, RE);
  },
  mirror: p => {
    const who = (x, y, c, d) =>
      p
        .poly(
          [
            [x - 4 * d, y + 9 * d],
            [x - 3 * d, y],
            [x + 3 * d, y],
            [x + 4 * d, y + 9 * d],
          ],
          c,
          { folds: 1.4 },
        )
        .ell(x, y - 3 * d, 2.6 * d, 3 * d, c);
    const A = ramp('5c9cd8', '26406e');
    who(5.4, 12, A, 0.95);
    who(20.6, 12, A, 0.95);
    who(13, 13, VI, 1.25);
    p.ell(13, 9.6, 1.9, 2.2, SK, { line: false }).star(3, 4, 1.8, '#a8e0ff').star(23, 4, 1.8, '#a8e0ff');
  },
  haste: p => {
    for (const [x, c] of [
      [1.6, GO[1]],
      [8.8, GO[3]],
      [16, GO[4]],
    ])
      p.poly(
        [
          [x, 4],
          [x + 3.4, 4],
          [x + 9, 13],
          [x + 3.4, 22],
          [x, 22],
          [x + 4.6, 13],
        ],
        x > 9 ? GO : c,
      );
    p.star(22, 4, 2.6);
  },
  bolt: p => zig(p),
  fireball: p => {
    p.poly(
      [
        [0, 1],
        [12, 5],
        [21, 11],
        [12, 21],
        [5, 12],
      ],
      FIRE[0],
      { line: false },
    )
      .poly(
        [
          [4, 0.6],
          [15, 7],
          [9, 17],
        ],
        FIRE[1],
        { line: false },
      )
      .poly(
        [
          [1, 8],
          [10, 11],
          [8, 16],
        ],
        FIRE[1],
        { line: false },
      );
    p.ell(16.4, 16.4, 8.8, 8.8, FIRE[0])
      .ell(16.8, 16.8, 7.2, 7.2, FIRE[1], { line: false })
      .ell(17.4, 17.4, 5.2, 5.2, FIRE[2], { line: false })
      .ell(18, 18, 2.8, 2.8, FIRE[3], { line: false });
  },
  seal: p => {
    bell(p, 13, 13.6, 9.6);
    p.line(
      [
        [14, 6],
        [11.6, 10],
        [14.6, 13],
        [12, 17],
        [14, 21],
      ],
      0.55,
      '#5a2a8c',
    ).ell(13, 13, 1.7, 1.7, VI);
  },
  wick: p => {
    flame(p, 13, 13.4, 5, 12);
    p.box(9.4, 14.6, 7.2, 10.4, '#f6ead0')
      .box(9.4, 14.6, 2.2, 10.4, '#ffffff', { line: false })
      .box(12.4, 12.6, 1.2, 2.4, DARK, { line: false });
  },
  lay: p => {
    p.poly(
      [
        [3, 14.4],
        [6, 12.6],
        [9, 15.4],
        [9, 6.6],
        [10, 5.8],
        [11.2, 6.6],
        [11.6, 5],
        [13, 4.4],
        [14.2, 5.4],
        [15, 5.2],
        [16.4, 6],
        [16.8, 7.6],
        [18.6, 7.6],
        [19.4, 9],
        [19.4, 16],
        [17, 20.4],
        [9, 20.4],
      ],
      SK,
    );
    for (const x of [11.4, 14.2, 16.8])
      p.line(
        [
          [x, 7],
          [x, 12.6],
        ],
        0.35,
        SK[1],
      );
    p.box(7.6, 20, 11.2, 5.6, BL).box(7.6, 20, 11.2, 1.6, GO);
    rays(p, 14, 10, 10.6, 13, 9, GOLD, 0.7, 3.3);
  },
  mark: p => {
    p.arc(13, 13, 9, 9, 0, TAU, 1.2, RE).arc(13, 13, 4.8, 4.8, 0, TAU, 0.8, RE);
    for (let i = 0; i < 4; i++) {
      const c = round(cos((i * TAU) / 4)),
        s = round(sin((i * TAU) / 4));
      p.line(
        [
          [13 + 12.4 * c, 13 + 12.4 * s],
          [13 + 6.4 * c, 13 + 6.4 * s],
        ],
        1,
        '#ff8a78',
        0.5,
      );
    }
    p.ell(13, 13, 1.6, 1.6, WH);
  },
};
// The spells and prayers that can be chosen after a rest.
const ICE = ramp('e4f8ff', '4a94c8', 'a0dcf8'),
  ACID = ramp('c8f060', '3c7a1c', '88cc34'),
  HOLY = ramp('fff6cc', 'b88428', 'ffdc78');
/** A flake of snow or a shard of ice: six arms, each with two short ones. */
const flake = (p, x, y, r, w = 0.7, c = ICE[5]) => {
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6 + 0.52,
      f = (q, b) => [x + r * q * cos(a + b), y + r * q * sin(a + b)];
    p.line([[x, y], f(1, 0)], w, c).line([f(0.86, 0.42), f(0.52, 0), f(0.86, -0.42)], w * 0.8, c);
  }
};
const shard = (p, x, y, r, R = ICE) =>
  p
    .poly(
      [
        [x + r * 0.1, y - r],
        [x + r * 0.5, y - r * 0.2],
        [x, y + r],
        [x - r * 0.5, y + r * 0.1],
      ],
      R,
    )
    .line(
      [
        [x + r * 0.05, y - r * 0.7],
        [x - r * 0.1, y + r * 0.5],
      ],
      r * 0.08,
      '#ffffff',
    );
/** Somebody seen from the front, from the head to the waist. */
const bust = (p, x, y, k, R, H = R) =>
  p
    .poly(
      [
        [x - 6 * k, y + 11 * k],
        [x - 5.4 * k, y + 4.6 * k],
        [x - 2 * k, y + 2.4 * k],
        [x + 2 * k, y + 2.4 * k],
        [x + 5.4 * k, y + 4.6 * k],
        [x + 6 * k, y + 11 * k],
      ],
      R,
    )
    .ell(x, y - 1.4 * k, 3.4 * k, 3.9 * k, H);
const CHOSEN = {
  spark: p => {
    p.cap(4, 24.6, 9.4, 17.4, 2.5, 1.9, SK)
      .line(
        [
          [10, 16.4],
          [14.6, 14.6],
          [13.4, 10.8],
          [19, 9.4],
          [18, 5],
          [24, 2],
        ],
        1.5,
        CY,
      )
      .line(
        [
          [10, 16.4],
          [14.6, 14.6],
          [13.4, 10.8],
          [19, 9.4],
          [18, 5],
          [24, 2],
        ],
        0.6,
        '#ffffff',
      );
    p.line(
      [
        [14.6, 14.6],
        [19.6, 16.4],
        [22.6, 14.8],
      ],
      0.8,
      CY,
    )
      .line(
        [
          [13.4, 10.8],
          [8.6, 8.4],
          [8, 4.4],
        ],
        0.8,
        CY,
      )
      .star(10.4, 16, 3.4, '#ffffff');
  },
  rime: p => {
    flake(p, 13, 13, 12, 1.5, ICE[2]);
    flake(p, 13, 13, 11.6, 0.8, '#f4fdff');
    p.ell(13, 13, 2.4, 2.4, ICE);
  },
  dazzle: p => {
    const C = ['#ff6a5a', '#ffb83c', '#fff07a', '#7ae08a', '#6ac8ff', '#c890ff'];
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12;
      p.poly(
        [
          [13 + 3 * cos(a - 0.4), 13 + 3 * sin(a - 0.4)],
          [13 + 12.4 * cos(a), 13 + 12.4 * sin(a)],
          [13 + 3 * cos(a + 0.4), 13 + 3 * sin(a + 0.4)],
        ],
        C[i % 6],
        { line: false },
      );
    }
    p.ell(13, 13, 4.8, 4.8, WH).star(13, 13, 3.6, '#ffffff');
  },
  hands: p => {
    for (const [x, h, w] of [
      [4, 14, 4],
      [22, 14, 4],
      [9, 18, 4.8],
      [17, 18, 4.8],
      [13, 21, 5],
    ])
      flame(p, x, 18, w, h, 3);
    for (const s of [-1, 1]) {
      p.cap(13 + s * 11, 25.4, 13 + s * 6, 20.6, 2.4, 2.6, SK);
      for (let i = 0; i < 4; i++) p.cap(13 + s * (7.4 - i * 1.8), 20.8 - i * 0.3, 13 + s * (7 - i * 2), 16.2 - i * 0.5, 1, 0.8, SK);
    }
  },
  shield: p => {
    p.ell(13, 13, 12, 12.2, ramp('a8d4ff', '3450b0', '6a98f0')).ell(13, 13, 9.4, 9.6, ramp('5c84e0', '24327c', '4058b8'));
    p.arc(13, 13, 6.4, 6.6, 0, TAU, 0.5, '#a8d4ff').star(13, 13, 6.4, '#ffffff').arc(13, 13, 10.6, 10.8, 3.5, 5, 0.7, '#ffffff');
  },
  orb: p => {
    p.ell(13.4, 13.4, 10.8, 10.8, VI);
    const C = ['#ff6a5a', '#ffb83c', '#f8f070', '#6ad88a', '#6ab8ff'];
    C.forEach((c, i) => p.arc(13.4, 13.4, 8.8 - i * 1.5, 8.8 - i * 1.5, 0.1 + i * 0.3, 2.8 + i * 0.3, 0.85, c));
    p.ell(9.4, 8.8, 2.7, 2.2, '#ffffff', { line: false }).star(22, 3.8, 3.2, '#ffffff').star(3.4, 22.6, 2.2, GLOW);
  },
  charm: p => {
    heart(p, 11, 14.6, 10.4, ramp('ff8ac0', 'a02c6c', 'ec5498'));
    p.ell(7.2, 10.2, 1.9, 1.5, '#ffe4f2', { line: false });
    heart(p, 21, 6.4, 4.8, ramp('ffb8d8', 'c04884', 'ff80b8'));
    p.star(22.4, 19, 2.8, '#ffffff');
  },
  acid: p => {
    p.cap(2, 24, 17, 9, 1.05, 1.05, WO)
      .poly(
        [
          [1, 20],
          [5, 20.6],
          [6, 25],
          [2, 25.4],
        ],
        ACID,
      )
      .poly(
        [
          [13.4, 8],
          [25, 1],
          [18, 12.6],
        ],
        ACID,
      );
    for (const [x, y, r] of [
      [20.4, 16, 2.4],
      [14.4, 19.4, 2],
      [23.6, 20.6, 1.7],
    ])
      p.poly(
        [
          [x, y - r * 2],
          [x + r, y],
          [x + r * 0.7, y + r * 0.8],
          [x, y + r],
          [x - r * 0.7, y + r * 0.8],
          [x - r, y],
        ],
        ACID,
      ).ell(x - r * 0.3, y, r * 0.25, r * 0.3, '#f4ffd0', { line: false });
  },
  unseen: p => {
    const f = (r, c) => {
      for (let i = 0; i < 22; i += 2) {
        const P = i => {
          const L = [
              [4, 25],
              [4.6, 18],
              [9.4, 15.4],
              [8, 10],
              [8.4, 5.4],
              [13, 1.6],
              [17.6, 5.4],
              [18, 10],
              [16.6, 15.4],
              [21.4, 18],
              [22, 25],
            ],
            t = (i / 22) * (L.length - 1),
            j = floor(t),
            u = t - j,
            a = L[j],
            b = L[Math.min(j + 1, L.length - 1)];
          return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
        };
        p.line([P(i), P(i + 1.1)], r, c);
      }
    };
    p.poly(
      [
        [4, 25],
        [4.6, 18],
        [9.4, 15.4],
        [8, 10],
        [8.4, 5.4],
        [13, 1.6],
        [17.6, 5.4],
        [18, 10],
        [16.6, 15.4],
        [21.4, 18],
        [22, 25],
      ],
      '#2c4a60',
      { line: false },
    );
    f(0.95, '#c8f0ff');
    for (const s of [-1, 1]) p.ell(13 + s * 2.2, 8.4, 1, 1.2, '#ffffff', { line: false });
  },
  slow: p => {
    p.box(4, 0.8, 18, 3.4, GO)
      .box(4, 21.8, 18, 3.4, GO)
      .poly(
        [
          [6, 4],
          [20, 4],
          [19, 9],
          [14.4, 13],
          [19, 17],
          [20, 22],
          [6, 22],
          [7, 17],
          [11.6, 13],
          [7, 9],
        ],
        ramp('dff2ff', '6888a8', 'a8c8e0'),
      );
    p.poly(
      [
        [8.4, 8],
        [17.6, 8],
        [13, 12],
      ],
      '#c878ff',
      { line: false },
    )
      .poly(
        [
          [7.6, 21.4],
          [18.4, 21.4],
          [16.6, 18.6],
          [13, 16.4],
          [9.4, 18.6],
        ],
        '#c878ff',
        { line: false },
      )
      .line(
        [
          [13, 12],
          [13, 17],
        ],
        0.5,
        '#c878ff',
      )
      .line(
        [
          [8.4, 5.4],
          [8.8, 8],
        ],
        0.5,
        '#ffffff',
      );
  },
  ice: p => {
    p.ell(8, 6, 6.4, 4.4, ramp('b8c4d8', '58647c'))
      .ell(17.4, 6.4, 7, 4.6, ramp('b8c4d8', '58647c'))
      .ell(13, 4, 6, 3.6, ramp('d4dcea', '707c94'));
    for (const [x, y, r] of [
      [5, 15.4, 4],
      [13, 17.6, 6],
      [21.4, 15, 4.2],
      [8.4, 22.6, 2.8],
      [18.8, 22.8, 2.8],
    ])
      shard(p, x, y, r);
  },
  stone: p => {
    bust(p, 13, 10.6, 1.5, ST);
    p.line(
      [
        [8.4, 5.4],
        [11, 8],
        [10, 11.4],
      ],
      0.5,
      ST[0],
    )
      .line(
        [
          [17, 16],
          [14.6, 19],
          [16.4, 22],
          [14.4, 25.6],
        ],
        0.55,
        ST[0],
      )
      .line(
        [
          [6, 20],
          [9.4, 21.4],
        ],
        0.5,
        ST[0],
      );
    for (const s of [-1, 1]) p.box(13 + s * 2.4 - 1, 7.4, 2, 1.1, DARK, { line: false });
    p.poly(
      [
        [2, 4],
        [5.4, 2.6],
        [6.4, 6],
        [3, 7.4],
      ],
      ST,
    ).poly(
      [
        [21, 3],
        [24.4, 4.4],
        [23, 7.4],
        [20, 6.4],
      ],
      ST,
    );
  },
  cone: p => {
    p.poly(
      [
        [1, 25],
        [12, 1],
        [21, 4],
        [25, 14],
      ],
      ramp('5cb0e8', '20548c', '3c84c0'),
    ).poly(
      [
        [1, 25],
        [16.4, 2.6],
        [23.4, 9],
      ],
      ramp('b8ecff', '58a8dc', '88ccf0'),
      { line: false },
    );
    for (const [x, y, r] of [
      [14.4, 6, 3.4],
      [21, 11.4, 3],
      [12.6, 14, 2.4],
      [18.4, 6.6, 2],
    ])
      flake(p, x, y, r, 0.5, '#ffffff');
    p.ell(2.6, 23.4, 2.4, 2.4, '#ffffff', { line: false });
  },
  protect: p => {
    p.ell(13, 21, 12, 4.4, HOLY).ell(13, 20.8, 9, 2.9, '#6a4420', { line: false });
    bust(p, 13, 9.4, 1.05, WH);
    p.arc(13, 12.4, 11.4, 11.2, 3.4, 6.02, 1, HOLY[4]);
    for (const [x, y] of [
      [1.8, 9.6],
      [24.2, 9.6],
      [13, 1.6],
    ])
      p.star(x, y, 2.6, '#ffffff');
    p.arc(13, 21, 11.4, 4, 0.3, 2.84, 0.7, HOLY[5]);
  },
  command: p => {
    p.poly(
      [
        [12.4, 25],
        [8, 20],
        [6, 21.6],
        [3.6, 25],
      ],
      WH,
      { line: false },
    )
      .cap(4, 23.6, 9, 17.4, 3.4, 2.9, WH)
      .ell(10.4, 14.4, 4, 3.8, SK)
      .cap(11.8, 12.4, 21.4, 4.6, 1.5, 1.15, SK);
    for (const [x, y] of [
      [10, 17.6],
      [12.6, 16.4],
      [14.2, 14.4],
    ])
      p.ell(x, y, 1.6, 1.4, SK);
    p.cap(7.6, 12.4, 9.4, 8.8, 1.2, 1, SK);
    rays(p, 21.8, 4.2, 2.8, 6.4, 8, GOLD, 0.7);
  },
  hold: p => {
    bust(p, 13, 9.4, 1.35, ramp('8c94b8', '3c4264'), ramp('c8b8a8', '786458'));
    for (const y of [12.8, 18.6]) {
      for (let i = 0; i < 6; i++) p.arc(3.8 + i * 3.7, y + (i % 2 ? 0.5 : -0.4), 1.9, 1.3, 0, TAU, 0.65, HOLY[i % 2 ? 3 : 4]);
    }
    p.box(10.4, 13.8, 5.2, 4.6, GO).ell(13, 15.6, 0.9, 0.9, DARK, { line: false });
  },
  spirit: p => {
    rays(p, 15.4, 9.6, 8, 13, 9, '#7ab8ff', 0.6, 0.2);
    shaft(p, -1, 22, 1.5, ramp('a8d0ff', '4468b8'));
    p.poly([D(17.8, 8), D(26.2, 8), D(26.2, -8), D(17.8, -8)], ramp('f0faff', '6c9ce0', 'b4d8ff'), { round: 0.4 });
    cross(p, 15.6, 10.4, 3.4, 0.8, GO);
  },
  aid: p => {
    heart(p, 13, 14, 11.6, RE);
    p.box(11.3, 8.4, 3.4, 11, WH).box(7.5, 12.2, 11, 3.4, WH);
    p.poly(
      [
        [21.4, 0],
        [26, 5.4],
        [23.2, 5.4],
        [23.2, 10],
        [19.6, 10],
        [19.6, 5.4],
        [16.8, 5.4],
      ],
      GR,
    );
  },
  serious: p => {
    rays(p, 13, 13, 9, 13, 12, '#ffb0a0', 0.7, 0.26);
    cross(p, 13, 13, 9.4, 3.7, WH);
    cross(p, 13, 13, 7.2, 1.9, RE);
    for (const [x, y] of [
      [4, 4],
      [22, 4],
      [4, 22],
      [22, 22],
    ])
      cross(p, x, y, 3, 1, RE);
  },
  prayer: p => {
    rays(p, 13, 9, 7, 13, 12, GOLD, 0.6);
    for (const s of [-1, 1]) {
      p.poly(
        [
          [13, 3],
          [13 + s * 2.6, 4.4],
          [13 + s * 4.4, 13],
          [13 + s * 5, 18.4],
          [13, 20],
        ],
        SK,
        { b: s < 0 ? 0.12 : -0.12 },
      ).poly(
        [
          [13 + s * 0.6, 18.4],
          [13 + s * 5.4, 16.6],
          [13 + s * 9.4, 22],
          [13 + s * 6, 25.4],
          [13 + s * 1.6, 25.4],
        ],
        WH,
      );
    }
    p.line(
      [
        [13, 3.4],
        [13, 19.6],
      ],
      0.4,
      SK[0],
    );
  },
  flames: p => {
    p.poly(
      [
        [8.4, 0],
        [17.6, 0],
        [19, 20],
        [7, 20],
      ],
      FIRE[1],
      { line: false },
    )
      .poly(
        [
          [10, 0],
          [16, 0],
          [17, 21],
          [9, 21],
        ],
        FIRE[2],
        { line: false },
      )
      .poly(
        [
          [11.8, 0],
          [14.2, 0],
          [15, 21],
          [11, 21],
        ],
        '#ffffff',
        { line: false },
      );
    p.ell(13, 22, 12, 3.4, FIRE[0]);
    flame(p, 5, 24, 3.8, 11, 3);
    flame(p, 21, 24, 3.8, 11, 3);
    flame(p, 13, 25, 6, 11);
  },
};
const TREE = {
  whirl: p => {
    for (let i = 0; i < 3; i++) {
      const a = (i * TAU) / 3 - 0.5;
      p.arc(13, 13, 10.6, 10.6, a, a + 1.7, 0.3, M[4], 1.7);
      const e = a + 1.95;
      p.poly(
        [
          [13 + 8 * cos(a + 1.66), 13 + 8 * sin(a + 1.66)],
          [13 + 11.2 * cos(e + 0.16), 13 + 11.2 * sin(e + 0.16)],
          [13 + 13 * cos(a + 1.6), 13 + 13 * sin(a + 1.6)],
        ],
        M[5],
        { line: false },
      );
    }
    p.cap(9.6, 16.4, 16.6, 9.4, 1.1, 1.1, M).cap(8.4, 13.4, 12.6, 17.6, 1, 1, GO).cap(10, 16, 7.8, 18.2, 1.2, 1.2, LE);
  },
  pin: p => {
    p.poly(
      [
        [4, 8.6],
        [10, 8.6],
        [10.4, 15.6],
        [16.6, 18.4],
        [17, 22],
        [4, 22],
      ],
      LE,
    )
      .box(3.4, 21.4, 14.2, 2.2, DW)
      .box(3.6, 7.6, 7, 2.6, LE);
    p.cap(9, 19, 22, 4, 0.75, 0.75, BO)
      .poly(
        [
          [21, 7.6],
          [25.6, 3.4],
          [23.6, 0.8],
          [18.6, 5.6],
        ],
        RE,
      )
      .ell(9.6, 18.4, 1.7, 1.3, RE[1], { line: false });
  },
  volley: p => {
    for (const [x, y] of [
      [4.4, 1],
      [12.4, 5],
      [20.6, 1.6],
    ])
      p.cap(x + 1.6, y + 1, x, y + 14, 0.7, 0.7, BO)
        .poly(
          [
            [x - 2.2, y + 11.6],
            [x + 2, y + 12.2],
            [x - 0.8, y + 17.6],
          ],
          M,
        )
        .poly(
          [
            [x - 0.6, y - 1],
            [x + 1, y + 4.6],
            [x + 1.8, y + 5],
            [x + 3.8, y],
            [x + 1.6, y + 1.4],
          ],
          RE,
        );
    for (const x of [3.6, 11.6, 19.8]) p.ell(x, 23.6, 3.4, 1.3, '#a87428', { line: false });
  },
  smite: p => {
    rays(p, 13, 11, 8, 13, 10, GOLD, 0.7, 0.2);
    p.cap(13, 14, 13, 24.6, 1.4, 1.4, WO)
      .box(5, 5.4, 16, 10.4, M)
      .box(3.4, 4.4, 4, 12.4, M)
      .box(18.6, 4.4, 4, 12.4, M, { b: -0.2 })
      .box(11.4, 5.4, 3.2, 10.4, GO)
      .star(13, 10.6, 2.6, '#ffffff');
  },
  miracle: p => {
    heart(p, 13, 16.4, 8.6, RE);
    p.arc(13, 4, 6.4, 2.6, 0, TAU, 1, GO);
    rays(p, 13, 15, 11, 13, 8, GOLD, 0.5, 0.39);
  },
  light: p => {
    p.poly(
      [
        [7.4, 0],
        [18.6, 0],
        [20.6, 22],
        [5.4, 22],
      ],
      '#c88c34',
      { line: false },
    )
      .poly(
        [
          [9, 0],
          [17, 0],
          [18, 22],
          [8, 22],
        ],
        '#ffd766',
        { line: false },
      )
      .poly(
        [
          [11, 0],
          [15, 0],
          [15.8, 22],
          [10.2, 22],
        ],
        '#fffbe0',
        { line: false },
      )
      .ell(13, 22, 11.6, 3.4, GO)
      .ell(13, 21.6, 8, 2, GLOW, { line: false })
      .star(4, 8, 2)
      .star(22.4, 13, 2);
  },
  memory: p => {
    p.poly(
      [
        [1, 5.4],
        [13, 7.6],
        [25, 5.4],
        [25, 22.4],
        [13, 24.4],
        [1, 22.4],
      ],
      BL,
    )
      .poly(
        [
          [2.6, 4],
          [8, 3],
          [13, 5.6],
          [13, 22],
          [8, 19.8],
          [2.6, 20.8],
        ],
        WH,
        { round: 0.5 },
      )
      .poly(
        [
          [13, 5.6],
          [18, 3],
          [23.4, 4],
          [23.4, 20.8],
          [18, 19.8],
          [13, 22],
        ],
        WH,
        { round: 0.5, b: -0.1 },
      );
    for (const y of [7.6, 10.6, 13.6, 16.6])
      p.line(
        [
          [4.6, y],
          [8, y - 0.5],
          [11, y + 0.9],
        ],
        0.35,
        '#7a6c80',
      ).line(
        [
          [15, y + 0.9],
          [18, y - 0.5],
          [21.4, y],
        ],
        0.35,
        '#7a6c80',
      );
    p.poly(
      [
        [17.4, 17],
        [19.6, 17.4],
        [19.6, 25],
        [18.5, 23.6],
        [17.4, 25],
      ],
      RE,
    );
  },
  inferno: p => {
    flame(p, 5.6, 25, 5.4, 16, 3);
    flame(p, 20.4, 25, 5.4, 18, 3);
    flame(p, 13, 25.6, 8.6, 25);
  },
  twin: p => {
    p.poly(
      [
        [11, 0],
        [13.4, 8],
        [22, 10.4],
        [13.4, 12.8],
        [11, 21],
        [8.6, 12.8],
        [0, 10.4],
        [8.6, 8],
      ],
      CY,
    )
      .star(11, 10.4, 5, '#ffffff')
      .poly(
        [
          [19.4, 14.4],
          [20.8, 18.4],
          [25, 19.8],
          [20.8, 21.2],
          [19.4, 25.4],
          [18, 21.2],
          [13.8, 19.8],
          [18, 18.4],
        ],
        VI,
      )
      .star(4.4, 20.6, 2.6, '#c89cff');
  },
  defend: p => {
    shield(p, 11.4, 2, 9.4, 21.6, BL);
    cross(p, 11.4, 11, 5.6, 1.3, WH);
    for (const [r, o] of [
      [10.6, 0.8],
      [13.2, 0.55],
    ])
      p.arc(11.4, 12, r, r + 1, -0.75, 0.75, o, CY[2], 0.4);
  },
  wall: p => {
    shield(p, 13, 1.4, 10.6, 23.4, RE);
    p.poly(
      [
        [11.4, 3.4],
        [14.6, 3.4],
        [14.6, 21],
        [13, 22.8],
        [11.4, 21],
      ],
      WH,
    )
      .box(4.4, 9, 17.2, 3.2, WH)
      .ell(13, 10.6, 2.4, 2.4, GO);
  },
  cleave: p => {
    p.arc(8, 11, 15.6, 13.4, -0.7, 1.5, 0.3, GOLD, 1.4);
    p.cap(2.4, 23.6, 14, 6, 1.3, 1.2, WO)
      .poly(
        [
          [9.6, 11],
          [2.4, 9.6],
          [1.4, 4.4],
          [5, 0.8],
          [13.4, 5.4],
        ],
        M,
      )
      .line(
        [
          [2.8, 9],
          [2, 4.6],
          [5, 1.6],
        ],
        0.55,
        M[5],
      )
      .poly(
        [
          [13.4, 12.4],
          [16.6, 16.4],
          [20, 13],
          [19, 8.6],
          [16, 7.4],
        ],
        M,
        { b: -0.15 },
      )
      .cap(11.4, 9.8, 14, 6, 1.8, 1.8, GO);
  },
  tough: p => {
    heart(p, 13, 12.6, 12.4, M);
    heart(p, 13, 12.3, 9, RE);
    for (const [x, y] of [
      [3, 7.6],
      [23, 7.6],
      [13, 6.6],
      [6, 16],
      [20, 16],
    ])
      p.ell(x, y, 0.7, 0.7, IRON[1], { line: false });
  },
  riposte: p => {
    const E =
        (x, y) =>
        (t, s = 0) => [x - (t - s) * 0.7071, y - (t + s) * 0.7071],
      F = E(23.5, 23.5);
    blade(p, 8, 31, 1.5, F);
    hilt(p, 8, 4, F);
    blade(p, 8, 31, 1.5);
    hilt(p, 8, 4);
    p.star(13, 13, 4.4, '#ffffff').star(13, 13, 2.6, GOLD);
  },
  unbroken: p => {
    rays(p, 13, 11, 10, 13.4, 9, GOLD, 0.7, 0.87);
    p.poly(
      [
        [2, 26],
        [4, 21.6],
        [9, 20],
        [17, 20],
        [22, 21.6],
        [24, 26],
      ],
      RE,
    )
      .poly(
        [
          [5.8, 11],
          [7, 6],
          [10, 3.4],
          [16, 3.4],
          [19, 6],
          [20.2, 11],
          [19, 19],
          [13, 22],
          [7, 19],
        ],
        M,
      )
      .box(7.4, 9.6, 11.2, 2.4, DARK)
      .box(12, 4, 2, 8, GO)
      .line(
        [
          [13, 13],
          [13, 20],
        ],
        0.5,
        M[1],
      );
    for (const x of [9.4, 16.6]) for (const y of [14.6, 17]) p.ell(x, y, 0.6, 0.6, DARK, { line: false });
  },
  fleet: p => {
    p.poly(
      [
        [9, 2],
        [17, 2],
        [16.6, 13],
        [23, 16.6],
        [24.4, 21],
        [9, 21],
      ],
      LE,
    )
      .box(8.4, 21, 16.4, 2.6, DW)
      .box(8, 1.4, 9.6, 3, LE);
    p.poly(
      [
        [13, 14],
        [16, 5],
        [25.4, 1.6],
        [24, 6],
        [21.6, 8.4],
        [20, 11],
        [17, 13.6],
      ],
      WH,
    )
      .line(
        [
          [16, 11],
          [23, 4.4],
        ],
        0.4,
        WH[2],
      )
      .line(
        [
          [16.4, 13],
          [21, 9.6],
        ],
        0.4,
        WH[2],
      );
    for (const [y, x] of [
      [7, 2],
      [12, 0],
      [17, 2],
    ])
      p.line(
        [
          [x, y],
          [6.4, y],
        ],
        0.8,
        GOLD,
        0.5,
      );
  },
  deathblow: p => {
    for (const s of [-1, 1]) {
      p.cap(13 - s * 11, 24, 13 + s * 4, 14, 1, 1, M)
        .cap(13 + s * 10.8, 24.2, 13 + s * 7, 21.4, 1.4, 1.2, LE)
        .cap(13 + s * 8.6, 19.4, 13 + s * 5.6, 23.4, 0.9, 0.9, GO);
    }
    skull(p, 13, 10, 9.6, RE[1]);
    for (const s of [-1, 1]) p.ell(13 + s * 3.6, 10.2, 1.1, 1.1, '#ff6a50', { line: false });
  },
  circle: p => {
    p.arc(13, 13, 8.6, 8.6, 0, TAU, 1, GR);
    for (const [x, y] of [
      [13, 4],
      [22, 13],
      [13, 22],
      [4, 13],
    ])
      heart(p, x, y, 3.7, RE);
    heart(p, 13, 13.2, 5, RE);
  },
  ambush: p => {
    blade(p, 9, 32, 1.9);
    hilt(p, 9, 4.6);
    const drop = (x, y, r) =>
      p
        .poly(
          [
            [x, y - r * 2],
            [x + r, y],
            [x + r * 0.7, y + r * 0.8],
            [x, y + r],
            [x - r * 0.7, y + r * 0.8],
            [x - r, y],
          ],
          RE,
        )
        .ell(x - r * 0.3, y + 0.1, r * 0.24, r * 0.3, '#ffb0a0', { line: false });
    drop(6, 7, 3.2);
    drop(17.6, 21.4, 2.8);
    drop(12, 4, 1.7);
  },
  hunt: p => {
    for (const s of [-1, 1])
      p.poly(
        [
          [13 + s * 3, 6.4],
          [13 + s * 9.6, 0.8],
          [13 + s * 11, 11],
        ],
        FUR,
      ).poly(
        [
          [13 + s * 6, 6],
          [13 + s * 9, 3],
          [13 + s * 9.6, 8.4],
        ],
        '#5c3c3c',
        { line: false },
      );
    p.poly(
      [
        [3, 12],
        [6, 6.6],
        [13, 5],
        [20, 6.6],
        [23, 12],
        [21, 17],
        [16.4, 20],
        [15.6, 23.4],
        [13, 25],
        [10.4, 23.4],
        [9.6, 20],
        [5, 17],
      ],
      FUR,
    ).poly(
      [
        [13, 9],
        [16, 16],
        [15.4, 22.6],
        [13, 24],
        [10.6, 22.6],
        [10, 16],
      ],
      BO,
    );
    for (const s of [-1, 1])
      p.poly(
        [
          [13 + s * 3.4, 13.6],
          [13 + s * 7.6, 11],
          [13 + s * 7, 14],
        ],
        GOLD,
      ).ell(13 + s * 5.4, 12.8, 0.6, 0.8, DARK, { line: false });
    p.ell(13, 21.6, 2, 1.5, DARK);
  },
};
const THINGS = {
  worn_weapon: p => {
    WEAPONS.sword(p);
    const F = (t, s = 0) => [23.5 - (t - s) * 0.7071, 23.5 - (t + s) * 0.7071];
    blade(p, 9, 31, 1.7, F);
    hilt(p, 9, 4.6, F);
  },
  worn_armour: p => {
    p.poly(
      [
        [2, 5.4],
        [7, 2.4],
        [10, 3],
        [13, 6],
        [16, 3],
        [19, 2.4],
        [24, 5.4],
        [23, 11],
        [19, 11],
        [18, 18],
        [20.4, 24],
        [5.6, 24],
        [8, 18],
        [7, 11],
        [3, 11],
      ],
      M,
    );
    p.line(
      [
        [13, 6.4],
        [13, 17],
      ],
      0.5,
      M[1],
    )
      .arc(9.8, 9.6, 3, 3, 0.3, 2.6, 0.4, M[2])
      .arc(16.2, 9.6, 3, 3, 0.5, 2.8, 0.4, M[1]);
    for (const x of [2.4, 18.8]) p.ell(x + 2.4, 6.4, 3.6, 3, M);
    p.box(7.4, 16.6, 11.2, 2.6, LE).box(11.6, 16.2, 2.8, 3.4, GO);
  },
  worn_robe: p => {
    const C = ramp('6f86d8', '26306a', '4a5cae');
    p.poly(
      [
        [9, 2.4],
        [13, 5],
        [17, 2.4],
        [22, 6],
        [25, 16],
        [21, 17.4],
        [19.6, 12],
        [22, 24.4],
        [4, 24.4],
        [6.4, 12],
        [5, 17.4],
        [1, 16],
        [4, 6],
      ],
      C,
    )
      .line(
        [
          [13, 5],
          [13, 24],
        ],
        0.5,
        C[1],
      )
      .line(
        [
          [4.6, 23.4],
          [21.4, 23.4],
        ],
        0.8,
        GO,
      )
      .box(7.4, 13, 11.2, 2, GO);
  },
  worn_leather: p => {
    p.poly(
      [
        [3, 5.4],
        [8, 2.6],
        [10, 5],
        [16, 5],
        [18, 2.6],
        [23, 5.4],
        [22, 11],
        [19, 11],
        [20, 24],
        [6, 24],
        [7, 11],
        [4, 11],
      ],
      LE,
    )
      .line(
        [
          [13, 6],
          [13, 17],
        ],
        0.5,
        DW,
      )
      .box(6.4, 17, 13.2, 2.4, DW)
      .box(11.4, 16.6, 3.2, 3.2, GO);
    for (const y of [8, 11, 14])
      p.line(
        [
          [11.4, y],
          [14.6, y],
        ],
        0.4,
        GO,
      );
  },
  worn_head: p => {
    p.poly(
      [
        [4, 13],
        [5, 7.4],
        [8.6, 3.4],
        [13, 2],
        [17.4, 3.4],
        [21, 7.4],
        [22, 13],
        [21.4, 22],
        [16.4, 24],
        [16, 15],
        [10, 15],
        [9.6, 24],
        [4.6, 22],
      ],
      M,
    )
      .poly(
        [
          [11.9, 9],
          [14.1, 9],
          [14.4, 19.4],
          [11.6, 19.4],
        ],
        M,
      )
      .box(4, 11.6, 18, 2.2, GO)
      .ell(13, 3.2, 1.8, 1.8, GO);
  },
  worn_legs: p => {
    for (const x of [4.2, 14])
      p.poly(
        [
          [x, 5],
          [x + 7.8, 5],
          [x + 6.8, 23.6],
          [x + 0.8, 23.6],
        ],
        M,
      )
        .ell(x + 3.8, 14.4, 3.2, 2.8, M)
        .line(
          [
            [x + 1.2, 19.4],
            [x + 6.4, 19.4],
          ],
          0.4,
          M[1],
        );
    p.box(3.4, 2, 19.2, 4, LE).box(11, 2, 4, 4, GO);
  },
  worn_hands: p => {
    p.cap(18, 14.6, 22.4, 9.6, 2, 1.6, M);
    for (const [x, y] of [
      [7.6, 4],
      [10.8, 2.4],
      [14, 2.8],
      [17, 4.8],
    ]) {
      p.cap(x, y, x * 0.8 + 2.6, 13, 1.6, 1.8, M);
      p.line(
        [
          [x - 1, y + 3.4],
          [x + 1.2, y + 3.4],
        ],
        0.4,
        M[1],
      );
    }
    p.poly(
      [
        [6, 10.6],
        [18.6, 10.6],
        [18.6, 15],
        [16.6, 18],
        [8, 18],
        [6, 15],
      ],
      M,
    )
      .poly(
        [
          [7.6, 17.6],
          [17, 17.6],
          [19.6, 25],
          [5, 25],
        ],
        M,
      )
      .box(7.4, 16.8, 9.8, 2.2, GO);
  },
  worn_feet: p => {
    const b = (x, y) =>
      p
        .poly(
          [
            [x, y],
            [x + 7, y],
            [x + 7, y + 10],
            [x + 12, y + 13],
            [x + 13, y + 17],
            [x, y + 17],
          ],
          LE,
        )
        .box(x - 0.6, y - 0.4, 8, 3.2, FUR)
        .box(x, y + 16.6, 13.2, 2.2, DW)
        .line(
          [
            [x + 0.6, y + 9.6],
            [x + 6.6, y + 9.6],
          ],
          0.7,
          GO,
        );
    b(10.6, 1.4);
    b(1.8, 5.4);
  },
  worn_neck: p => {
    p.arc(13, 7.6, 8.6, 6.4, -4.2, 1.1, 0.85, GO)
      .line(
        [
          [8.6, 13],
          [13, 18],
        ],
        0.85,
        GO,
      )
      .line(
        [
          [17.2, 13],
          [13, 18],
        ],
        0.85,
        GO,
      )
      .ell(13, 19.6, 5, 5.4, GO)
      .ell(13, 19.6, 3.5, 4, CY)
      .ell(11.8, 18, 1, 1.1, '#ffffff', { line: false });
  },
  worn_ring: p => {
    p.arc(13, 16.6, 7, 6.8, 0, TAU, 1.7, GO)
      .box(9.6, 8, 6.8, 3.2, GO)
      .poly(
        [
          [8, 4.6],
          [10.4, 1.4],
          [15.6, 1.4],
          [18, 4.6],
          [13, 10.4],
        ],
        CY,
      )
      .poly(
        [
          [10.4, 4.6],
          [15.6, 4.6],
          [13, 10],
        ],
        CY[4],
        { line: false },
      )
      .line(
        [
          [8.6, 4.6],
          [17.4, 4.6],
        ],
        0.35,
        CY[5],
      );
  },
  worn_carried: p => lamp(p, true),
  potion: p => bottle(p, RE, ['#ff8a80', '#ffe0dc', '#ff9a90']),
  xheal: p => {
    bottle(p, RE, ['#ff8a80', '#ffe0dc', '#ff9a90']);
    p.box(11.8, 13.4, 2.8, 8, '#fff4ec', { line: false }).box(9.2, 16, 8, 2.8, '#fff4ec', { line: false });
  },
  // What is in the glass differs in more than its colour, for whoever cannot tell the colours apart.
  giant: p =>
    bottle(p, ramp('b87038', '4a2a12'), ['#e0a868', '#ffe8cc', '#e8a868']).poly(
      [
        [13.2, 12.6],
        [18, 17.4],
        [14.8, 17.4],
        [14.8, 21.6],
        [11.6, 21.6],
        [11.6, 17.4],
        [8.4, 17.4],
      ],
      '#ffe8c0',
      { line: false },
    ),
  speed: p =>
    bottle(p, ramp('f0d850', '8a6c14'), ['#fff29a', '#fffbe0', '#fff0a0']).poly(
      [
        [15.6, 11.6],
        [9, 17.6],
        [12.6, 17.6],
        [10.8, 22.4],
        [17.4, 16],
        [13.8, 16],
      ],
      '#7a4a08',
      { line: false },
    ),
  invis: p => bottle(p, ramp('c4e4ee', '6a98a8'), ['#e8f8ff', '#ffffff', '#f4fcff']),
  antidote: p => bottle(p, GR, ['#98e090', '#e4ffe0', '#a8f0a0']),
  fireward: p => shielded(bottle(p, ramp('ff9a3c', 'a03c10'), ['#ffc880', '#fff0d8', '#ffe070'])),
  flameoil: p =>
    bottle(p, ramp('d8a83c', '7a4a10'), ['#ffd870', '#fff4c8', '#ffb040']).poly(
      [
        [13.2, 0.6],
        [16, 4],
        [14.8, 7],
        [11.6, 7],
        [10.4, 4.2],
      ],
      '#ff7a1c',
      { line: false },
    ),
  gold: p => {
    for (let i = 0; i < 3; i++) {
      coin(p, 6.6, 23 - i * 2.6, 5.6, 0.5);
      coin(p, 19.4, 23 - i * 2.6, 5.6, 0.5);
    }
    coin(p, 13, 9.6, 8);
    p.poly(
      [
        [13, 4.8],
        [15.2, 9.6],
        [13, 14.4],
        [10.8, 9.6],
      ],
      GO[1],
      { line: false },
    ).star(8.4, 4.6, 2.4, '#ffffff');
  },
  salve: p => {
    p.poly(
      [
        [4, 9],
        [22, 9],
        [23, 15],
        [21, 23],
        [5, 23],
        [3, 15],
      ],
      WH,
    )
      .box(4, 4, 18, 5.4, LE, { round: 0.7 })
      .line(
        [
          [4.6, 9.6],
          [21.4, 9.6],
        ],
        0.7,
        GO,
      );
    cross(p, 13, 16.4, 4.6, 1.5, RE);
  },
  fight: p => skull(p, 13, 11.4, 10.4),
  map_chest: p => chest(p),
  camp: p => {
    p.cap(3, 24, 20, 19, 1.8, 1.8, WO).cap(23, 24, 6, 19, 1.8, 1.8, DW).ell(3, 24, 1.5, 1.7, BO).ell(23, 24, 1.5, 1.7, BO);
    flame(p, 13, 21.6, 7.6, 21);
  },
  parts: p => {
    for (let i = 0; i < 4; i++) p.cap(i % 2 ? 13 : 3.4, 4 + i * 5.4, i % 2 ? 3.4 : 13, 9.4 + i * 5.4, 2, 2, M);
    p.cap(20.4, 5, 20.4, 17, 2, 2, GO).cap(20.4, 17, 18, 21.6, 2, 1.8, GO).cap(18, 21.6, 14.6, 19, 1.8, 0.8, GO);
  },
  event: p => {
    const VI = ramp('d2a4ff', '6a38b4');
    p.arc(13, 8, 6, 5.6, -TAU / 2 + 0.1, 0.9, 2, VI)
      .line(
        [
          [16.6, 12.6],
          [13.4, 15],
          [13, 18],
        ],
        2,
        VI,
      )
      .ell(13, 23, 2.3, 2.3, VI)
      .ell(8.2, 5.4, 0.8, 0.8, '#f0d8ff', { line: false });
  },
  boss: p => {
    p.poly(
      [
        [4.4, 9],
        [21.6, 9],
        [21.8, 18],
        [18, 25],
        [8, 25],
        [4.2, 18],
      ],
      ramp('b4cc8c', '5c7850'),
      { b: 0.15 },
    );
    for (const s of [-1, 1])
      p.ell(13 + s * 4.2, 15, 2.3, 1.9, '#3a1c24', { line: false }).ell(13 + s * 4.2, 15, 1.4, 1.2, '#ff5030', { line: false });
    p.box(8.6, 20, 8.8, 2.8, DARK, { line: false });
    for (const x of [9.2, 12.2, 15.2])
      p.poly(
        [
          [x, 20],
          [x + 1.6, 20],
          [x + 1.6, 21.6],
          [x, 21.6],
        ],
        BO[4],
        { line: false },
      );
    p.poly(
      [
        [2, 1.6],
        [7.4, 6],
        [13, 0.6],
        [18.6, 6],
        [24, 1.6],
        [22.4, 11.6],
        [3.6, 11.6],
      ],
      GO,
    )
      .box(3.4, 9.4, 19.2, 2.8, GO, { line: false })
      .ell(13, 8, 1.7, 1.8, RE);
  },
};
// The marks on the large map, which has the question mark and the rooms from the list above.
const MAP = {
  map_lit: p => lamp(p, true),
  map_lantern: p => lamp(p, false),
  map_up: p => {
    stairs(p, true);
    arrow(p, 6.6, 6.4, 1, ramp('5cc85e', '2c6a40'));
  },
  map_down: p => {
    stairs(p, false);
    p.poly(
      [
        [19.4, 12.4],
        [24.4, 7],
        [21.1, 7],
        [21.1, 0.8],
        [17.7, 0.8],
        [17.7, 7],
        [14.4, 7],
      ],
      CY,
      { round: 0.5 },
    );
  },
  map_note: p => {
    p.box(4.6, 2.6, 16.8, 20.6, BO, { round: 0.35 }).cap(4.4, 3.4, 21.6, 3.4, 1.8, 1.8, BO).cap(4.4, 22.8, 21.6, 22.8, 1.8, 1.8, BO);
    for (const [y, x] of [
      [8, 18.6],
      [11.4, 17],
      [14.8, 18.6],
      [18.2, 13],
    ])
      p.line(
        [
          [7.4, y],
          [x, y],
        ],
        0.55,
        '#6a4a34',
      );
    p.ell(17.6, 18.6, 1.8, 1.8, RE);
  },
  map_trap: p => {
    for (const x of [5, 13, 21])
      p.poly(
        [
          [x, 2.4],
          [x + 3.4, 18],
          [x - 3.4, 18],
        ],
        M,
        { round: 0.9 },
      ).poly(
        [
          [x, 2.4],
          [x + 0.9, 6.6],
          [x - 0.9, 6.6],
        ],
        RE[3],
        { line: false },
      );
    p.box(1, 17, 24, 5.4, DW).box(1, 17, 24, 1.4, RE[2], { line: false });
  },
  map_vault: p => {
    p.line(
      [
        [7.4, 13],
        [7.4, 7.4],
        [9, 4],
        [13, 2.4],
        [17, 4],
        [18.6, 7.4],
        [18.6, 13],
      ],
      1.8,
      ramp('eef2f8', '8a94a8', 'c4ccd8'),
    )
      .box(3.6, 11.4, 18.8, 13, GO)
      .ell(13, 16, 2, 2, DARK, { line: false })
      .poly(
        [
          [13, 15.6],
          [14.6, 21.4],
          [11.4, 21.4],
        ],
        DARK,
        { line: false },
      );
  },
  map_won: p =>
    p.poly(
      [
        [2, 13.6],
        [5.4, 10.4],
        [10.4, 15.4],
        [21, 3.4],
        [24.4, 6.6],
        [10.6, 22.4],
      ],
      GR,
      { round: 0.6 },
    ),
  map_secret: p => {
    p.poly(
      [
        [3.6, 25],
        [3.6, 10],
        [6.4, 4],
        [13, 1],
        [19.6, 4],
        [22.4, 10],
        [22.4, 25],
      ],
      VI,
    ).poly(
      [
        [6.4, 25],
        [6.4, 10.6],
        [8.6, 6],
        [13, 3.8],
        [17.4, 6],
        [19.6, 10.6],
        [19.6, 25],
      ],
      WO,
    );
    for (const x of [10.6, 15.2])
      p.line(
        [
          [x, 5.4],
          [x, 24.6],
        ],
        0.4,
        WO[1],
      );
    for (const y of [10.4, 20]) p.box(6.4, y, 13.2, 1.9, IRON);
    p.ell(17, 16, 1.2, 1.2, GO);
  },
};
/** Every picture by the name of its action, talent, weapon or thing. The value paints it. */
export const ICON = { ...LATE_ICONS, ...ACTIONS, ...CHOSEN, ...TREE, ...THINGS, ...MAP, ...WEAPONS };
const made = {};
/** The picture `k`, `size` times as large as on a button. With `line` there is an outline round it, and it is one step larger on every side. */
export function emblem(k, line = false, size = 1) {
  const n = max(1, ceil(size)),
    key = k + line + n;
  if (made[key]) return made[key];
  if (!ICON[k]) throw new Error(`There is no picture of ${k}`);
  const [w, h] = k === 'move' ? [32, 36] : [26, 26],
    e = line ? 2 : 0,
    p = new Pen(w, h, n, e);
  ICON[k](p);
  const hi = document.createElement('canvas'),
    q = hi.getContext('2d');
  hi.width = p.f.w;
  hi.height = p.f.h;
  inked(q, p.f, n);
  return (made[key] = { width: hi.width / n / FINE, height: hi.height / n / FINE, hi, fine: FINE * n, getContext: () => q });
}
/** Paints a model on a canvas, `dx` and `dy` dots away from its place, with a dark line `n` dots wide round it. */
function inked(q, { c, w: X, h: Y }, n, dx = 0, dy = 0) {
  const at = (x, y) => (x >= 0 && y >= 0 && x < X && y < Y ? c[y * X + x] : '');
  const near = (x, y) => {
    for (let d = 1; d <= n; d++) {
      const o = at(x, y + d) || at(x + d, y) || at(x - d, y) || at(x, y - d);
      if (o) return o;
    }
    return '';
  };
  for (let y = -n; y < Y + n; y++)
    for (let x = -n, x1; x < X + n; x = x1) {
      const f = i => at(i, y) || (near(i, y) && blend(INK, near(i, y), 0.14)),
        o = f(x);
      for (x1 = x + 1; x1 < X + n && f(x1) === o;) x1++;
      if (o) {
        q.fillStyle = o;
        q.fillRect(x + dx, y + dy, x1 - x, 1);
      }
    }
}
/** Where the painted part of a model begins and ends, as [x, y, width, height]. */
function paintedIn({ c, w, h }) {
  let a = w,
    b = h,
    A = -1,
    B = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (c[y * w + x]) {
        a = Math.min(a, x);
        A = max(A, x);
        b = Math.min(b, y);
        B = y;
      }
  return [a, b, A - a + 1, B - b + 1];
}
/** A picture without its empty margins, painted so large that its longer side fills a square of `n` dots of the canvas. */
export function filling(k, n) {
  const key = `${k} in ${n}`;
  if (made[key]) return made[key];
  if (!ICON[k]) throw new Error(`There is no picture of ${k}`);
  const paint = s => {
    const p = new Pen(k === 'move' ? 32 : 26, k === 'move' ? 36 : 26, s, 1);
    ICON[k](p);
    return p.f;
  };
  // The line round it takes one dot on every side.
  const [, , w, h] = paintedIn(paint(2));
  let s = (2 * (n - 2)) / max(w, h),
    f = paint(s),
    box = paintedIn(f);
  while (max(box[2], box[3]) > n - 2) {
    s *= 0.98;
    f = paint(s);
    box = paintedIn(f);
  }
  const hi = document.createElement('canvas'),
    q = hi.getContext('2d');
  hi.width = hi.height = n;
  inked(q, f, 1, ((n - box[2]) >> 1) - box[0], ((n - box[3]) >> 1) - box[1]);
  return (made[key] = hi);
}
