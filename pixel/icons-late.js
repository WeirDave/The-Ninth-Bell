// The pictures of the masteries, of what the last two levels hold, and of what Bastien does for bell bronze. Painted like those in icons.js, which
// takes them in: in a square of 26 by 26 half steps, with the pen `p` that is described there.
import { ramp } from './model.js';

const M = ramp('dfe5ee', '6c7689', 'a9b2c2'),
  IRON = ramp('9aa4b6', '3c4456', '6a7488'),
  GO = ramp('ffd766', '8e5a1c', 'dca23a'),
  WO = ramp('b47c48', '5c3a28');
const BZ = ramp('e8a868', '6a3a24', 'b87840'),
  RE = ramp('e04a42', '7a1f2c'),
  GR = ramp('5cae5e', '244e36'),
  BL = ramp('6a74dc', '2e2c74'),
  VI = ramp('a872f0', '4e2a8c');
const LE = ramp('a8744a', '5a3626'),
  SK = ramp('ecbc90', 'a8704f'),
  WH = ramp('f4f0e6', 'a49cac'),
  SO = ramp('5c566e', '26222f'),
  ICE = ramp('d4f0ff', '5a9ac8');
const DARK = '#1a1420',
  GLOW = '#fff4b8',
  GOLD = '#ffd766',
  MINT = '#6ad46a',
  EMBER = '#ff7a28',
  { cos, sin } = Math,
  TAU = 6.283,
  flat = { line: false };

const ray = (p, x, y, a, b, n, c = GOLD, r = 0.6, from = 0) => {
  for (let i = 0; i < n; i++) {
    const t = from + (i * TAU) / n;
    p.line(
      [
        [x + a * cos(t), y + a * sin(t)],
        [x + b * cos(t), y + b * sin(t)],
      ],
      r,
      c,
      r * 0.5,
    );
  }
};
const flame = (p, x, y, w, h) =>
  ['#c8341c', EMBER, '#ffb83c', '#fff0a0'].forEach((c, i) => {
    const q = 1 - i * 0.25,
      u = w * q,
      v = h * q,
      Y = y - i * h * 0.035;
    p.poly(
      [
        [x + u * 0.14, Y - v],
        [x + u * 0.78, Y - v * 0.56],
        [x + u, Y - v * 0.26],
        [x + u * 0.6, Y],
        [x - u * 0.6, Y],
        [x - u, Y - v * 0.26],
        [x - u * 0.7, Y - v * 0.6],
        [x - u * 0.2, Y - v * 0.5],
      ],
      c,
      i ? flat : {},
    );
  });
const shield = (p, x, y, w, h, R) => {
  const s = (w, h, y) => [
    [x - w, y],
    [x + w, y],
    [x + w, y + h * 0.5],
    [x + w * 0.6, y + h * 0.8],
    [x, y + h],
    [x - w * 0.6, y + h * 0.8],
    [x - w, y + h * 0.5],
  ];
  p.poly(s(w, h, y), GO).poly(s(w - 1.6, h - 3.4, y + 1.5), R, { round: 0.7 });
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
    { round: 0.4 },
  );
/** Somebody seen from the front, only a head and shoulders. */
const bust = (p, x, y, r, R, H = SK) =>
  p
    .poly(
      [
        [x - r * 1.5, y + r * 3],
        [x - r * 1.3, y + r * 1.5],
        [x - r * 0.5, y + r],
        [x + r * 0.5, y + r],
        [x + r * 1.3, y + r * 1.5],
        [x + r * 1.5, y + r * 3],
      ],
      R,
    )
    .ell(x, y, r, r * 1.1, H);
const sword = (p, x, y, X, Y, w = 1.3) => {
  const n = Math.hypot(X - x, Y - y),
    u = (X - x) / n,
    v = (Y - y) / n,
    at = (t, s) => [x + u * t - v * s, y + v * t + u * s];
  p.poly([at(4, w), at(n - 2, w), at(n, 0), at(n - 2, -w), at(4, -w)], M)
    .cap(...at(4, -w * 2.4), ...at(4, w * 2.4), 0.9, 0.9, GO)
    .cap(...at(0, 0), ...at(3.4, 0), 1, 1, LE);
};
const arrow = (p, x, y, X, Y, c = WO) => {
  const n = Math.hypot(X - x, Y - y),
    u = (X - x) / n,
    v = (Y - y) / n,
    at = (t, s) => [x + u * t - v * s, y + v * t + u * s];
  p.cap(...at(1, 0), ...at(n - 3, 0), 0.8, 0.8, c)
    .poly([at(n - 4.6, 2.4), at(n, 0), at(n - 4.6, -2.4)], M)
    .poly([at(-0.6, 2), at(4, 1), at(4, -1), at(-0.6, -2), at(1, 0)], RE);
};
/** A bell with its mouth down. */
const bell = (p, x, y, r, R = BZ) =>
  p
    .arc(x, y - r * 1.02, r * 0.24, r * 0.24, 0, TAU, 0.7, R)
    .ell(x, y + r * 0.95, r * 0.24, r * 0.26, IRON)
    .poly(
      [
        [x - r * 0.3, y - r * 0.9],
        [x + r * 0.3, y - r * 0.9],
        [x + r * 0.62, y - r * 0.4],
        [x + r * 0.7, y + r * 0.3],
        [x + r, y + r * 0.8],
        [x - r, y + r * 0.8],
        [x - r * 0.7, y + r * 0.3],
        [x - r * 0.62, y - r * 0.4],
      ],
      R,
    )
    .box(x - r * 0.95, y + r * 0.5, r * 1.9, r * 0.24, R[1], flat);
const boot = (p, x, y, R, s = 1) =>
  p
    .poly(
      [
        [x, y],
        [x + 6 * s, y],
        [x + 6 * s, y + 8 * s],
        [x + 11 * s, y + 10.4 * s],
        [x + 11 * s, y + 13.6 * s],
        [x - 0.6 * s, y + 13.6 * s],
      ],
      R,
    )
    .box(x - 0.6 * s, y - 0.6 * s, 7.2 * s, 2.4 * s, GO);

export const LATE_ICONS = {
  // ---- masteries
  sentry: p => {
    p.poly(
      [
        [2, 25],
        [2, 8],
        [7, 2],
        [19, 2],
        [24, 8],
        [24, 25],
      ],
      ramp('8e8896', '443e50'),
    ).poly(
      [
        [6, 25],
        [6, 10],
        [9.4, 6],
        [16.6, 6],
        [20, 10],
        [20, 25],
      ],
      DARK,
      flat,
    );
    sword(p, 6.4, 23.4, 18, 8.6);
    sword(p, 19.6, 23.4, 8, 8.6);
  },
  surge: p => {
    p.arc(13, 13, 10.4, 10.4, -0.6, 3.6, 1.9, GR)
      .poly(
        [
          [20, 2],
          [25.6, 9.4],
          [16.6, 9.6],
        ],
        GR,
      )
      .line(
        [
          [9.6, 8],
          [15.6, 13],
          [9.6, 18],
        ],
        1.5,
        GOLD,
      )
      .line(
        [
          [14.6, 8],
          [20.4, 13],
          [14.6, 18],
        ],
        1.5,
        GOLD,
      );
  },
  shelter: p => {
    bust(p, 5.4, 14.4, 3, BL);
    bust(p, 20.6, 14.4, 3, RE);
    shield(p, 13, 2, 7.6, 21, BL);
    cross(p, 13, 10.4, 5, 1.2, WH);
  },
  triumph: p => {
    ray(p, 13, 8.6, 8, 12.8, 9, GOLD, 0.7, Math.PI - 0.1);
    p.cap(7, 24.6, 10.6, 15, 2.4, 2, BL)
      .cap(19, 24.6, 15.4, 15, 2.4, 2, BL)
      .poly(
        [
          [9.4, 16.4],
          [11.6, 6.6],
          [13, 5.4],
          [14.4, 6.6],
          [16.6, 16.4],
          [13, 18.6],
        ],
        SK,
      )
      .line(
        [
          [13, 6.4],
          [13, 17.6],
        ],
        0.4,
        SK[1],
      );
  },
  split: p => {
    arrow(p, 1.6, 13, 15.4, 13);
    arrow(p, 13, 9.6, 24.4, 2.6);
    arrow(p, 13, 16.4, 24.4, 23.4);
  },
  dawn: p => {
    ray(p, 13, 16, 9, 14.6, 12, GOLD, 0.8, 0.26);
    p.ell(13, 16, 7.4, 7.4, GO, { clip: (x, y) => y / p.k - p.o < 17 });
    p.poly(
      [
        [0, 17],
        [26, 17],
        [26, 25.4],
        [0, 25.4],
      ],
      GR,
      { tilt: -0.3 },
    )
      .line(
        [
          [3, 20.6],
          [11, 20.6],
        ],
        0.5,
        GR[4],
      )
      .line(
        [
          [14, 22.8],
          [23, 22.8],
        ],
        0.5,
        GR[4],
      );
  },
  notyet: p => {
    p.poly(
      [
        [2, 25],
        [2, 13],
        [5.4, 9.4],
        [9.6, 13],
        [9.6, 25],
      ],
      ramp('a8a2b0', '524c5c'),
    );
    cross(p, 5.8, 17, 3, 0.8, DARK);
    p.cap(17, 25, 17, 15.4, 3.6, 3, RE)
      .line(
        [
          [17, 16],
          [22.8, 9.4],
          [21.6, 3],
        ],
        1.5,
        SK,
      )
      .line(
        [
          [17, 16],
          [11.6, 10.4],
          [12.6, 4.4],
        ],
        1.5,
        SK,
      )
      .ell(17, 9.6, 3, 3.3, SK);
    p.star(17, 2.4, 2.4);
  },
  swift: p => {
    p.poly(
      [
        [13, 24],
        [3, 17],
        [1, 7],
        [7.6, 10],
        [13, 15],
        [18.4, 10],
        [25, 7],
        [23, 17],
      ],
      WH,
      { folds: 1.6 },
    )
      .line(
        [
          [4, 10.6],
          [9.4, 17],
        ],
        0.5,
        WH[2],
      )
      .line(
        [
          [22, 10.6],
          [16.6, 17],
        ],
        0.5,
        WH[2],
      );
    cross(p, 13, 12.4, 6.6, 1.7, GO);
  },
  ghost: p => {
    p.poly(
      [
        [3, 25],
        [4.4, 13],
        [8, 5],
        [13, 1.6],
        [18, 5],
        [21.6, 13],
        [23, 25],
        [18.6, 21.6],
        [15.4, 25],
        [12, 21.6],
        [8, 25],
      ],
      ramp('8a86b8', '34305c'),
      { folds: 1.4 },
    )
      .ell(13, 10.6, 5, 5.6, DARK)
      .line(
        [
          [9.4, 10.4],
          [11.6, 11.2],
        ],
        0.9,
        MINT,
      )
      .line(
        [
          [16.6, 10.4],
          [14.4, 11.2],
        ],
        0.9,
        MINT,
      );
  },
  numb: p => {
    p.poly(
      [
        [7, 25],
        [6, 15],
        [3, 11],
        [5, 8.6],
        [8.6, 12],
        [8, 4.4],
        [10.4, 3.6],
        [12, 10],
        [12.8, 1.8],
        [15.4, 1.8],
        [15.6, 10],
        [18, 3.6],
        [20.4, 4.6],
        [19.4, 12],
        [21.6, 10.6],
        [23.4, 12.6],
        [19.6, 18.6],
        [18.4, 25],
      ],
      ICE,
    );
    p.line(
      [
        [13, 13.6],
        [13, 22],
      ],
      0.6,
      '#ffffff',
    )
      .line(
        [
          [9.4, 15.6],
          [16.6, 20],
        ],
        0.6,
        '#ffffff',
      )
      .line(
        [
          [16.6, 15.6],
          [9.4, 20],
        ],
        0.6,
        '#ffffff',
      );
    p.star(4.4, 3.8, 2.4, '#d4f4ff').star(23, 5, 1.8, '#d4f4ff');
  },
  after: p => {
    p.ell(9.6, 10, 8.4, 8.4, VI).ell(8, 8, 3.6, 3.2, VI[4], flat).star(9.6, 10, 5, GLOW);
    flame(p, 20, 24.6, 5, 13.4);
    p.line(
      [
        [15.6, 15.4],
        [17.4, 17.4],
      ],
      0.8,
      GOLD,
    );
  },
  rekindle: p => {
    p.box(3, 17.4, 20, 7.4, BL)
      .poly(
        [
          [3, 17.4],
          [13, 14.4],
          [23, 17.4],
          [13, 20],
        ],
        WH,
      )
      .line(
        [
          [13, 15],
          [13, 24],
        ],
        0.6,
        BL[1],
      );
    flame(p, 13, 17.4, 6, 15);
    p.arc(13, 9.6, 11, 8.6, -0.5, 0.7, 0.8, GOLD).arc(13, 9.6, 11, 8.6, Math.PI - 0.7, Math.PI + 0.5, 0.8, GOLD);
  },
  // ---- actions
  step: p => {
    p.ell(5.6, 13, 4.4, 10.6, VI).ell(5.6, 13, 2.8, 8.6, DARK, flat).ell(20.4, 13, 4.4, 10.6, VI).ell(20.4, 13, 2.8, 8.6, '#c8a0ff', flat);
    for (const [x, r] of [
      [8.6, 0.5],
      [11.4, 0.8],
      [14.4, 1.1],
    ])
      p.ell(x, 13, r + 0.5, r + 0.5, GLOW, flat);
    boot(p, 17.4, 9, LE, 0.55);
  },
  // ---- finds of the last two levels
  late_boots: p => {
    boot(p, 1.6, 9, VI);
    boot(p, 12.6, 5, VI);
    p.star(22, 4.4, 2.8, '#d8b0ff').star(5, 3.6, 2, '#d8b0ff').star(24, 22.4, 1.6, '#d8b0ff');
  },
  late_plate: p => {
    p.poly(
      [
        [3, 4],
        [9, 3],
        [13, 6],
        [17, 3],
        [23, 4],
        [24.6, 11],
        [20.6, 12],
        [20.6, 21],
        [13, 25],
        [5.4, 21],
        [5.4, 12],
        [1.4, 11],
      ],
      BZ,
    );
    p.line(
      [
        [13, 7],
        [13, 23.4],
      ],
      0.7,
      EMBER,
    )
      .line(
        [
          [7.6, 12],
          [12, 15.4],
        ],
        0.7,
        EMBER,
      )
      .line(
        [
          [18.4, 12],
          [14, 15.4],
        ],
        0.7,
        EMBER,
      )
      .line(
        [
          [8, 19],
          [12.4, 20],
        ],
        0.6,
        '#ffb83c',
      )
      .line(
        [
          [18, 19],
          [13.6, 20],
        ],
        0.6,
        '#ffb83c',
      );
  },
  late_mantle: p => {
    p.poly(
      [
        [8, 3],
        [18, 3],
        [22, 13],
        [25, 25],
        [18, 22.6],
        [13, 25],
        [8, 22.6],
        [1, 25],
        [4, 13],
      ],
      SO,
      { folds: 2.4 },
    )
      .poly(
        [
          [8, 3],
          [13, 7],
          [18, 3],
          [16.6, 1.2],
          [9.4, 1.2],
        ],
        SO,
      )
      .ell(13, 7, 1.7, 1.7, IRON);
    for (const [x, y] of [
      [7, 18],
      [18.6, 16],
      [12, 20],
      [20.4, 21.4],
    ])
      p.ell(x, y, 0.7, 0.7, EMBER, flat);
  },
  late_hands: p => {
    p.poly(
      [
        [6, 25],
        [5, 16],
        [3, 11],
        [6, 8.6],
        [8.4, 12],
        [8.4, 4],
        [18.6, 4],
        [20.6, 7],
        [20.6, 16],
        [18.6, 25],
      ],
      BZ,
    ).box(5.4, 20, 14.4, 4.4, BZ, { b: -0.16 });
    for (const y of [7, 10, 13])
      p.line(
        [
          [9, y],
          [20, y],
        ],
        0.45,
        BZ[1],
      );
    p.line(
      [
        [22.6, 6],
        [25, 4.4],
      ],
      0.9,
      GOLD,
    )
      .line(
        [
          [23, 10.4],
          [25.6, 10.4],
        ],
        0.9,
        GOLD,
      )
      .line(
        [
          [22.6, 14.6],
          [25, 16.4],
        ],
        0.9,
        GOLD,
      );
  },
  late_beads: p => {
    for (let i = 0; i < 15; i++) {
      const t = -Math.PI / 2 + ((i + 0.5) * TAU) / 15;
      p.ell(13 + 8.4 * cos(t), 10 + 8 * sin(t), 1.7, 1.7, i % 5 === 2 ? GO : RE);
    }
    cross(p, 13, 20.6, 4.6, 1.2, GO);
  },
  late_voices: p => {
    p.arc(13, 16, 7.4, 7.4, 0, TAU, 1.7, GO)
      .ell(8.6, 6.6, 4, 4, BL)
      .ell(17.4, 6.6, 4, 4, VI)
      .ell(7.6, 5.4, 1.2, 1, '#ffffff', flat)
      .ell(16.4, 5.4, 1.2, 1, '#ffffff', flat);
  },
  late_helm: p => {
    p.poly(
      [
        [4, 14],
        [5, 7],
        [9.4, 3.6],
        [16.6, 3.6],
        [21, 7],
        [22, 14],
        [22, 24],
        [16.4, 25],
        [15, 15.6],
        [11, 15.6],
        [9.6, 25],
        [4, 24],
      ],
      IRON,
    ).poly(
      [
        [4, 10.6],
        [22, 10.6],
        [22, 13.4],
        [4, 13.4],
      ],
      GO,
    );
    for (const x of [5.4, 10.4, 15.6, 20.6])
      p.poly(
        [
          [x - 1.8, 11],
          [x, 1 + Math.abs(x - 13) * 0.24],
          [x + 1.8, 11],
        ],
        GO,
      );
    p.ell(13, 12, 1.6, 1.6, RE);
  },
  late_gloves: p => {
    arrow(p, 2, 24, 22, 2.4);
    p.poly(
      [
        [8, 24],
        [8.6, 16],
        [6, 12.4],
        [8.4, 10],
        [11, 12.6],
        [14, 9.6],
        [18, 10],
        [20.4, 13],
        [20, 18],
        [17, 24],
      ],
      GR,
    ).box(7.4, 20.6, 10.4, 4, LE);
    for (const x of [13, 15.8, 18.4])
      p.line(
        [
          [x, 11],
          [x - 0.8, 15.4],
        ],
        0.4,
        GR[1],
      );
    p.star(22.4, 20, 2.6, MINT);
  },
  // ---- the work with bell bronze
  core_ember: p => {
    bell(p, 13, 14, 10.4);
    flame(p, 13, 21, 4.8, 13);
  },
  core_toll: p => {
    bell(p, 13, 14.4, 8.4);
    p.arc(13, 14, 11.6, 11, -0.6, 0.6, 0.8, GOLD)
      .arc(13, 14, 11.6, 11, Math.PI - 0.6, Math.PI + 0.6, 0.8, GOLD)
      .star(13, 3, 2.6);
  },
  core_weight: p => {
    p.poly(
      [
        [2, 3],
        [24, 3],
        [24, 12],
        [2, 12],
      ],
      BZ,
      { round: 0.4 },
    )
      .box(11, 12, 4, 12.6, WO)
      .line(
        [
          [3, 6],
          [23, 6],
        ],
        0.5,
        BZ[5],
      );
    p.line(
      [
        [4, 15.6],
        [2.4, 20],
      ],
      0.9,
      GOLD,
    ).line(
      [
        [22, 15.6],
        [23.6, 20],
      ],
      0.9,
      GOLD,
    );
  },
};
