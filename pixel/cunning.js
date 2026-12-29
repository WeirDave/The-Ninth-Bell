// Shots, throws, and what a thief does, worked out sample by sample. It knows nothing of the game or the browser, so the tests can measure it.
const { PI, sin, exp, abs, max, min, tan, floor, sqrt } = Math,
  TAU = PI * 2;

/** A run of samples, and the tools that add to it. `at` is always the second at which something begins. */
function bench(sr, long, rnd) {
  const N = floor(sr * long),
    out = new Float32Array(N),
    R = (a, b) => a + rnd() * (b - a);
  const K = {
    out,
    R,
    /** How much of the stone all round is heard. */
    wet: 0.1,
    /** Noise through a filter that moves from `f` to `to`. `q` is how narrow it is, and `beat` is [times a second, how deep, where it begins] for something that turns. */
    air(at, L, f, to, v, { q = 1, rise = 0.01, curve = 2, low = false, beat } = {}) {
      const from = floor(at * sr),
        n = floor(L * sr),
        k = 1 / q;
      let s1 = 0,
        s2 = 0;
      for (let i = 0; i < n && from + i < N; i++) {
        const t = i / sr,
          g = tan((PI * min(sr * 0.45, f * (to / f) ** (i / n))) / sr),
          a = 1 / (1 + g * (g + k)),
          x = rnd() * 2 - 1 - s2,
          mid = a * s1 + a * g * x,
          deep = s2 + a * g * s1 + a * g * g * x;
        s1 = 2 * mid - s1;
        s2 = 2 * deep - s2;
        let y = low ? deep : mid * k * sqrt(q) * 1.4;
        if (beat) y *= 1 - beat[1] * (0.5 + 0.5 * Math.cos(TAU * beat[0] * t + beat[2]));
        out[from + i] += v * y * (t < rise ? t / rise : max(0, 1 - (t - rise) / (L - rise)) ** curve);
      }
    },
    /** Something that is struck: `parts` are [pitch, seconds until a tenth is left, loudness]. `off` is how far chance may move a pitch, and `soft` the seconds that the stroke takes. */
    ring(at, v, parts, off = 0.04, soft = 0.0006) {
      const from = floor(at * sr);
      for (const [f, t, q] of parts) {
        const w = (TAU * f * R(1 - off, 1 + off)) / sr,
          u = v * q * R(0.7, 1),
          n = min(N - from, floor(t * 3 * sr));
        let p = rnd() * TAU;
        for (let i = 0; i < n; i++) {
          p += w;
          out[from + i] += u * sin(p) * exp((-2.3 * i) / sr / t) * min(1, i / sr / soft, (n - i) / 60);
        }
      }
    },
    /** A dull push: a low tone that falls. */
    thump(at, f, to, L, v) {
      const from = floor(at * sr),
        n = floor(L * sr);
      let p = 0;
      for (let i = 0; i < n && from + i < N; i++) {
        p += (TAU * (to + (f - to) * exp((-6 * i) / n))) / sr;
        out[from + i] += v * sin(p) * min(1, i / (sr * 0.002)) * (1 - i / n) ** 2.5;
      }
    },
    /** A wire that is let go. `drop` bends it down as the pull goes out of it. */
    string(at, f, L, v, { damp, dark, drop }) {
      const from = floor(at * sr),
        n = floor(L * sr),
        size = 4096,
        line = new Float32Array(size),
        P = sr / f;
      for (let i = 0; i < P; i++) line[i] = (rnd() * 2 - 1) * 0.6 + (i < P / 5 ? 1 - (i * 5) / P : -0.2);
      let was = 0,
        dc = 0;
      for (let i = 0, w = floor(P) + 1; i < n && from + i < N; i++, w++) {
        const r = w - P / (1 + drop * exp(-i / sr / 0.03)) + size * 4,
          j = floor(r);
        was = (line[j % size] * (1 - r + j) + line[(j + 1) % size] * (r - j)) * (1 - dark) + was * dark;
        line[w % size] = was * damp;
        dc += (was - dc) * 0.005;
        out[from + i] += v * (was - dc) * min(1, i / 20, (n - i) / (sr * 0.02));
      }
    },
    /** One tiny knock. */
    click: (at, v, f, ms) => K.air(at, ms / 1000 + 0.004, f * R(0.93, 1.07), f * 0.7, v * 1.6, { q: 1.2, rise: 0.0004, curve: 3 }),
    /** Something hard is dragged: tiny blows that ring, `rate` of them in a second. */
    scrape(at, L, f, v, { rate, t = 0.012, slide = 1 }) {
      for (let s = 0; s < L; s += R(0.6, 1.4) / rate) {
        const u = s / L,
          g = f * slide ** u;
        K.ring(
          at + s,
          v * sin(PI * min(1, u * 1.1 + 0.05)) * R(0.4, 1),
          [
            [g, t, 1],
            [g * 1.63, t * 0.7, 0.6],
          ],
          0.02,
        );
      }
    },
    /** The stone all round, which answers duller each time. */
    room() {
      const dry = Float32Array.from(out);
      for (const [ms, keep] of [
        [23.1, 0.6],
        [31.7, 0.56],
        [43.9, 0.52],
      ]) {
        const d = floor((sr * ms) / 1000),
          line = new Float32Array(d);
        let l = 0;
        for (let i = 0; i < N; i++) {
          const y = line[i % d];
          l += (y - l) * 0.35;
          line[i % d] = dry[i] + l * keep;
          out[i] += y * K.wet;
        }
      }
    },
  };
  return K;
}

/** Seconds from one click of a ratchet to the next. The dials on the screen turn in step with it. */
export const CLICK = 0.055;

// ---- what things are made of
const WOOD = [
    [210, 0.05, 0.8],
    [430, 0.04, 1],
    [790, 0.025, 0.7],
    [1350, 0.014, 0.5],
  ],
  SHAFT = [
    [720, 0.02, 0.8],
    [1290, 0.018, 1],
    [2240, 0.012, 0.7],
    [3600, 0.008, 0.3],
  ],
  STEEL = [
    [2730, 0.16, 0.7],
    [4110, 0.12, 1],
    [5870, 0.08, 0.7],
    [7350, 0.05, 0.4],
  ],
  IRON = [
    [640, 0.035, 0.7],
    [1180, 0.03, 1],
    [1910, 0.025, 0.8],
    [3050, 0.018, 0.5],
  ],
  STONE = [
    [880, 0.012, 0.8],
    [1700, 0.01, 1],
    [2900, 0.008, 0.8],
    [4300, 0.005, 0.5],
  ],
  PIN = [
    [3150, 0.014, 1],
    [4700, 0.01, 0.8],
    [6300, 0.006, 0.5],
  ];
/** The same thing, `f` times as high and ringing `t` times as long. */
const like = (parts, f, t = 1) => parts.map(([a, b, c]) => [a * f, b * t, c]);

/** A knife turns over in the air, and its blade hums when it is in. `f` is lower for something heavier. */
const turning = f => k => k.air(0, 0.33, 1500 * f, 2300 * f, 0.8, { q: 1.4, rise: 0.02, curve: 0.9, beat: [k.R(12, 14.5) * f, 0.95, 3.1] }),
  sticks = f => k => {
    k.ring(0, 0.5, like(WOOD, f));
    k.thump(0, 170 * f, 80 * f, 0.08, 0.5);
    k.ring(0.002, 0.14, like(STEEL, f));
  },
  /** What has missed strikes the floor and tumbles until it lies still. */
  tumbles = parts => k => {
    for (const [t, v] of [
      [0, 1],
      [0.09, 0.6],
      [0.17, 0.7],
      [0.23, 0.35],
      [0.29, 0.4],
      [0.33, 0.2],
      [0.37, 0.15],
    ])
      k.ring(t + k.R(0, 0.02), v * 0.5, parts, 0.09);
  },
  /** A spring that was wound up ticks ever more slowly. */
  unwinds = k => {
    for (let t = 0, g = 0.018; t < 0.7; t += g, g *= 1.19) k.ring(t, 0.55 - t * 0.4, like(PIN, 1 - t * 0.5));
  };

/** Each as [seconds, how loud, what it is made of], and for one that is heard coming, the seconds until the blow itself. */
export const CRAFT = {
  // ---- what flies, how it strikes, and how it lands when it misses
  arrow: [
    0.42,
    0.037,
    k => {
      k.air(0, 0.36, 5200, 2300, 0.5, { q: 5, rise: 0.05, curve: 1.3 });
      k.air(0, 0.3, 6500, 3500, 0.2, { q: 0.8, rise: 0.03 });
      k.click(0, 0.25, 1400, 3);
    },
  ],
  arrowHits: [
    0.2,
    0.051,
    k => {
      k.air(0, 0.05, 2600, 700, 1, { q: 0.6, rise: 0.0008, curve: 2.6 });
      k.thump(0, 190, 90, 0.07, 0.5);
    },
  ],
  arrowFalls: [0.55, 0.03, tumbles(SHAFT)],
  /** The bow of a crossbow is drawn: two bursts of quick iron teeth. */
  crank: [
    0.38,
    0.036,
    k => {
      for (const i of [0, 1]) for (let j = 0; j < 5; j++) k.ring(i * 0.16 + j * 0.021, 0.3 + j * 0.07, like(IRON, 1 + i * 0.1));
    },
  ],
  bolt: [
    0.34,
    0.042,
    k => {
      k.click(0, 0.8, 2600, 3);
      k.air(0.004, 0.28, 1100, 4200, 0.9, { q: 1.2, rise: 0.04, curve: 1.7 });
    },
  ],
  boltHits: [
    0.3,
    0.055,
    k => {
      k.thump(0, 145, 52, 0.17, 1);
      k.click(0, 0.9, 2400, 3);
      k.ring(0, 0.3, WOOD);
    },
  ],
  knife: [0.36, 0.037, turning(1)],
  knifeHits: [0.4, 0.051, sticks(1)],
  knifeFalls: [0.55, 0.03, tumbles(like(STEEL, 0.9, 0.4))],
  javelin: [0.4, 0.037, turning(0.6)],
  javelinHits: [0.4, 0.051, sticks(0.7)],
  dart: [0.16, 0.027, k => k.air(0, 0.12, 1400, 700, 0.9, { q: 0.7, rise: 0.008 })],
  dartHits: [
    0.14,
    0.039,
    k => {
      k.click(0, 0.8, 3600, 2);
      k.ring(0, 0.3, [
        [900, 0.015, 1],
        [1700, 0.01, 0.7],
      ]);
    },
  ],
  dartFalls: [0.5, 0.024, tumbles(like(SHAFT, 1.6, 0.7))],
  stone: [
    0.34,
    0.037,
    k => {
      k.air(0, 0.15, 500, 1500, 0.8, { q: 1.6, rise: 0.09, curve: 1 });
      k.click(0.13, 1.1, 2100, 4);
      k.air(0.135, 0.17, 1900, 900, 0.35);
    },
  ],
  stoneHits: [
    0.2,
    0.051,
    k => {
      k.ring(0, 0.8, STONE);
      k.click(0, 0.8, 2600, 3);
      k.thump(0, 160, 80, 0.07, 0.5);
    },
  ],
  stoneFalls: [0.55, 0.03, tumbles(STONE)],
  // ---- what a thief does
  /** Two quick cuts, the second of which goes home. */
  sneak: [
    0.4,
    0.081,
    k => {
      for (const t of [0, 0.11]) {
        k.air(t, 0.09, 1700, 6400, 0.7, { q: 1.3, rise: 0.03 });
        k.air(t + 0.05, 0.07, 4200, 1100, 0.8, { rise: 0.002 });
        k.thump(t + 0.05, 180, 80, 0.08, 0.6);
      }
      k.ring(0.16, 0.07, STEEL);
    },
    0.16,
  ],
  /** A breath is drawn in and held. */
  hide: [
    0.6,
    0.032,
    k => {
      k.air(0, 0.4, 1500, 2900, 0.7, { q: 2.2, rise: 0.3, curve: 0.8 });
      k.air(0, 0.4, 3800, 5600, 0.3, { q: 2, rise: 0.3, curve: 0.8 });
      k.thump(0.43, 75, 50, 0.12, 0.25);
    },
  ],
  /** A dial turns to its next number like a ratchet: the pawl slips over three teeth, and drops into the last one. */
  dial: [
    0.26,
    0.022,
    k => {
      k.wet = 0.06;
      for (const [i, v] of [0.7, 0.8, 1].entries()) {
        const t = i * CLICK + (i ? k.R(-0.002, 0.002) : 0);
        k.click(t, v * 0.5, 3600, 3);
        k.ring(t, v * 0.5, [
          [i > 1 ? 1750 : 2300, 0.012, 1],
          [i > 1 ? 2700 : 3700, 0.008, 0.6],
          [i > 1 ? 620 : 900, 0.01, 0.5],
        ]);
      }
    },
  ],
  /** The lock is shaken, and holds. */
  rattle: [
    0.4,
    0.033,
    k => {
      for (const [t, v] of [
        [0, 0.8],
        [0.05, 0.5],
        [0.1, 1],
        [0.16, 0.5],
        [0.2, 0.7],
      ])
        k.ring(t + k.R(0, 0.01), v * 0.4, IRON, 0.08);
      k.thump(0.2, 150, 90, 0.06, 0.3);
    },
  ],
  unlock: [
    0.7,
    0.041,
    k => {
      k.ring(0, 0.7, IRON);
      k.click(0, 0.6, 3600, 2);
      k.ring(
        0.045,
        0.22,
        [
          [2093, 0.3, 1],
          [3136, 0.25, 0.8],
          [5274, 0.12, 0.3],
        ],
        0.002,
      );
    },
  ],
  /** A spring runs down inside the lock, and something shuts for good. */
  jam: [
    1.4,
    0.048,
    k => {
      k.wet = 0.2;
      unwinds(k);
      k.thump(0.82, 95, 36, 0.36, 1.6);
      k.ring(0.82, 0.6, [
        [165, 0.16, 1],
        [290, 0.12, 0.8],
        [560, 0.07, 0.6],
        [1180, 0.04, 0.4],
      ]);
    },
  ],
  /** The thief has noticed something: four quick notes run upwards, and the last one rings. */
  notice: [
    1.2,
    0.04,
    k => {
      k.wet = 0.16;
      for (const [i, f] of [659, 784, 988, 1319].entries()) {
        const t = i > 2 ? 0.6 : 0.16;
        k.ring(
          i * 0.07,
          0.3 + i * 0.07,
          [
            [f, t, 1],
            [f * 2, t * 0.6, 0.5],
            [f * 2.76, t * 0.4, 0.4],
            [f * 5.4, t * 0.15, 0.25],
          ],
          0.001,
          0.002,
        );
      }
    },
  ],
  /** The wire of a trap is cut and falls slack. */
  disarm: [
    0.8,
    0.041,
    k => {
      k.scrape(0, 0.05, 4200, 0.08, { rate: 420 });
      k.click(0.06, 0.9, 4600, 2);
      k.ring(0.06, 0.3, like(STEEL, 1, 0.4));
      k.string(0.07, k.R(290, 310), 0.55, 0.5, { damp: 0.985, dark: 0.4, drop: 0.9 });
    },
  ],
};
/** What flies, by the picture in the air, for whatever is not named below it. */
const FLIES = { arrow: 'arrow', dart: 'dart', knife: 'knife', stone: 'stone' },
  OWN = { crossbow: 'bolt', handbow: 'bolt', javelins: 'javelin' };
/** The sound of a shot with this weapon and this picture. Nothing means that it is a spell. */
export const flightOf = (kind, w) => FLIES[kind] && (OWN[w] || FLIES[kind]);
/** How it ends. A bolt and a javelin fall to the floor like an arrow. */
export const endOf = (id, hit) => (hit ? id + 'Hits' : (CRAFT[id + 'Falls'] ? id : 'arrow') + 'Falls');

/** How loud the loudest 60 ms are to the ear, roughly: the deep parts count less. */
export function loudness(w, sr) {
  const a = 1 - exp((-TAU * 250) / sr),
    b = 1 - exp((-TAU * 9000) / sr),
    n = floor(sr * 0.06),
    q = new Float32Array(w.length);
  let l = 0,
    m = 0,
    best = 0,
    sum = 0;
  for (let i = 0; i < w.length; i++) {
    l += (w[i] - l) * a;
    m += (w[i] - 0.75 * l - m) * b;
    q[i] = m * m;
    sum += q[i] - (i >= n ? q[i - n] : 0);
    best = max(best, sum / n);
  }
  return sqrt(best);
}
/** The highest peak. */
export const TOP = 0.62;
/** One of these sounds as a run of samples, as loud as it is to be played. */
export function craftWave(sr, id, rnd = Math.random) {
  const [long, loud, f] = CRAFT[id],
    k = bench(sr, long, rnd),
    w = k.out,
    n = w.length,
    off = floor(n * 0.25);
  f(k);
  k.room();
  let top = 0;
  for (let i = 0; i < n; i++) {
    w[i] *= min(1, (n - 1 - i) / off);
    top = max(top, abs(w[i]));
  }
  const g = min(loud / loudness(w, sr), TOP / top);
  for (let i = 0; i < n; i++) w[i] *= g;
  return w;
}
