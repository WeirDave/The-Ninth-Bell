// The sounds of a mage's spells, worked out sample by sample. It knows nothing of the game or the browser, so the tests can measure it.
const { PI, sin, cos, exp, abs, max, min, floor, tanh, tan, sqrt, round } = Math,
  TAU = PI * 2;
/** Every sound is made at this rate. At another one the same numbers would make another sound. */
export const RATE = 44100;

/** The same numbers for the same seed. These sounds were chosen by ear, so they must not change from one time to the next. */
const lots = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** What rings, as [times the pitch, loudness, share of the time]. */
const GLASS = [
    [1, 1, 1],
    [2.32, 0.6, 0.7],
    [4.25, 0.4, 0.5],
    [6.63, 0.25, 0.3],
    [9.38, 0.12, 0.2],
  ],
  STONE = [
    [1, 1, 1],
    [1.83, 0.8, 0.7],
    [2.74, 0.6, 0.5],
    [4.1, 0.4, 0.3],
    [6.3, 0.25, 0.2],
  ],
  BOX = [
    [1, 1, 1],
    [3.01, 0.25, 0.35],
    [6.2, 0.18, 0.12],
  ];
const note = n => 440 * 2 ** ((n - 69) / 12),
  /** A pitch may stand still, glide from one to another, or be a function of the time from 0 to 1. */
  glide = f => (typeof f === 'function' ? f : Array.isArray(f) ? u => f[0] * (f[1] / f[0]) ** u : () => f);

/** A run of samples, and the tools that add to it. Each layer is brought to the same height before it is added, so `v` is its true share. */
class Track {
  constructor(long, seed) {
    this.n = round(RATE * long);
    this.w = new Float32Array(this.n);
    this.rnd = lots(seed);
  }
  add(b, at, v) {
    let p = 1e-9;
    for (const x of b) p = max(p, abs(x));
    const s = round(at * RATE);
    for (let i = 0; i < b.length && s + i < this.n; i++) this.w[s + i] += (b[i] * v) / p;
    return this;
  }
  /**
   * How loud a layer is: up within `a` seconds, on for `h`, and then away, the more steeply the larger `k` is. `rough` makes it uneven and `trem` lets it
   * throb, both as [times per second, how much].
   */
  env(n, { a = 0.002, h = 0, k = 5, rough, trem }) {
    const A = max(1, a * RATE),
      H = A + h * RATE,
      R = max(1, n - H),
      e = new Float32Array(n),
      c = rough ? 1 - exp((-TAU * rough[0]) / RATE) : 0,
      up = rough ? 1 / sqrt(c / 2) : 0;
    let l = 0,
      q = 0;
    for (let i = 0; i < n; i++) {
      let y = i < A ? 0.5 - 0.5 * cos((PI * i) / A) : i < H ? 1 : exp((-k * (i - H)) / R) * min(1, ((n - i) / R) * 4);
      if (rough) {
        l += (this.rnd() * 2 - 1 - l) * c;
        q += (l - q) * min(1, c * 2);
        y *= max(0, 1 - rough[1] / 2 + rough[1] * q * up * 1.2);
      }
      if (trem) y *= 1 - trem[1] * (0.5 - 0.5 * cos((TAU * trem[0] * i) / RATE));
      e[i] = y;
    }
    return e;
  }
  /**
   * A tone. `w` is its wave, `fm` [times the pitch, depth, how steeply it fades], `vib` [per second, share of the pitch], `wide` how far a second and a
   * third one stand apart from it, and `dull` the pitch above which nothing comes through.
   */
  tone(o) {
    const { at = 0, long, f, w = 'sine', v = 1, fm, vib, wide = 0 } = o,
      n = round(long * RATE),
      b = new Float32Array(n),
      e = this.env(n, o),
      F = glide(f),
      D = o.dull && glide(o.dull);
    for (const d of wide ? [1, 1 + wide, 1 - wide * 0.8] : [1]) {
      let p = d === 1 ? 0 : this.rnd(),
        m = 0,
        l = 0;
      for (let i = 0; i < n; i++) {
        const u = i / n;
        let y = F(u) * d,
          s;
        if (vib) y *= 1 + vib[1] * sin((TAU * vib[0] * i) / RATE);
        const step = min(0.45, y / RATE);
        p += step;
        if (p >= 1) p -= 1;
        if (fm) {
          m += (TAU * y * fm[0]) / RATE;
          s = sin(TAU * p + fm[1] * exp(-fm[2] * u) * sin(m));
        } else if (w === 'sine') s = sin(TAU * p);
        else if (w === 'tri') s = 1 - 4 * abs(((p + 0.75) % 1) - 0.5);
        else {
          // The corner of the saw is rounded off, or it folds back as a buzz that belongs to no pitch.
          s = 2 * p - 1;
          if (p < step) s -= p / step + p / step - (p / step) ** 2 - 1;
          else if (p > 1 - step) s -= ((p - 1) / step + 1) ** 2;
        }
        if (D) s = l += (s - l) * (1 - exp((-TAU * D(u)) / RATE));
        b[i] += s * e[i];
      }
    }
    return this.add(b, at, v);
  }
  /** Air through a filter that may move. `q` is how narrow it is. `low` lets everything below the pitch through as well, `high` only what is above it, and `dark` air has little that is high to begin with. */
  air(o) {
    const { at = 0, long, f, q = 1, low, high, dark, v = 1 } = o,
      n = round(long * RATE),
      b = new Float32Array(n),
      e = this.env(n, o),
      F = glide(f),
      R = 1 / q;
    let x = 0,
      y = 0,
      l = 0;
    for (let i = 0; i < n; i++) {
      let s = this.rnd() * 2 - 1;
      if (dark) s = l += (s - l) * 0.06;
      const g = tan((PI * min(F(i / n), RATE * 0.45)) / RATE),
        hp = (s - (R + g) * x - y) / (1 + g * (g + R)),
        bp = g * hp + x,
        lp = g * bp + y;
      x = g * hp + bp;
      y = g * bp + lp;
      b[i] = (low ? lp : high ? hp : bp * R) * e[i];
    }
    return this.add(b, at, v);
  }
  /** Something that is struck and rings for `long` seconds. `hard` is the knock of the blow itself. */
  ring({ at = 0, f, long, parts = GLASS, v = 1, hard = 0.15 }) {
    const n = round(long * RATE),
      b = new Float32Array(n);
    for (const [r, g, t] of parts) {
      const hz = f * r * (1 + (this.rnd() - 0.5) * 0.004);
      // What is too high for this rate would fold back as another note.
      if (hz > RATE * 0.44) continue;
      let p = this.rnd() * TAU;
      for (let i = 0; i < n; i++) {
        p += (TAU * hz) / RATE;
        b[i] += g * sin(p) * exp((-6.5 * i) / (n * t));
      }
    }
    let was = 0;
    for (let i = 0; i < min(n, RATE * 0.008); i++) {
      const s = this.rnd() * 2 - 1;
      b[i] += hard * 3 * (s - was * 0.6) * exp(-i / (RATE * 0.0015));
      was = s;
    }
    for (let i = 0; i < n; i++) b[i] *= min(1, i / (0.0008 * RATE), ((n - i) / n) * 8);
    return this.add(b, at, v);
  }
  /**
   * `n` small sounds: embers, ice, gravel. `f` and `ms` are from and to, `pure` runs from noise at 0 to a clear note at 1, `when` turns an even run from
   * 0 to 1 into when they fall, and a large `slope` leaves most of them faint and a few loud, as in a real fire. `bend` lets each climb, as a bubble does.
   */
  grains({ at = 0, long, n, f, ms, v = 1, pure = 0.4, when = u => u, slope = 2.5, bend = 0, fade = 0 }) {
    const b = new Float32Array(round((long + ms[1] / 1000) * RATE) + 2);
    for (let j = 0; j < n; j++) {
      const u = when((j + this.rnd()) / n),
        s = floor(u * long * RATE),
        hz = f[0] * (f[1] / f[0]) ** this.rnd(),
        t = ((ms[0] + (ms[1] - ms[0]) * this.rnd()) / 1000) * RATE,
        g = (0.08 + 0.92 * this.rnd() ** slope) * (1 - fade * u),
        c = 1 - exp((-TAU * hz) / RATE);
      let p = this.rnd() * TAU,
        l = 0,
        m = 0;
      for (let i = 0; i < t && s + i < b.length; i++) {
        p += (TAU * hz * (1 + (bend * i) / t)) / RATE;
        l += (this.rnd() * 2 - 1 - l) * c;
        m += (l - m) * c * 0.5;
        b[s + i] += g * (pure * sin(p) + (1 - pure) * 2.2 * (l - m)) * exp((-5 * i) / t) * min(1, i / 12);
      }
    }
    return this.add(b, at, v);
  }
  /** Another run of samples, for layers that must be treated by themselves. */
  sub(f, v, long = this.n / RATE) {
    const t = new Track(long, floor(this.rnd() * 1e9));
    f(t);
    return this.add(t.w, 0, v);
  }
  /** Louder than it can bear, so that it growls. */
  drive(k) {
    let p = 1e-9;
    for (const x of this.w) p = max(p, abs(x));
    this.w = this.w.map(x => tanh((x / p) * k));
    return this;
  }
  /** Stone all round. */
  vault(wet, keep, size = 1) {
    const dry = Float32Array.from(this.w);
    for (const [ms, k] of [
      [29.7, 1],
      [37.1, 0.97],
      [41.3, 0.95],
      [53.9, 0.9],
      [61.3, 0.87],
    ]) {
      const d = round((RATE * ms * size) / 1000),
        L = new Float32Array(d);
      let l = 0;
      for (let i = 0; i < this.n; i++) {
        const y = L[i % d];
        l += (y - l) * 0.45;
        L[i % d] = dry[i] + l * keep * k;
        this.w[i] += y * wet * 0.6;
      }
    }
    return this;
  }
  /** Takes out what is too low to hear, lets the end go down to nothing, and brings the peak to `v`. */
  done(v) {
    const c = exp((-TAU * 45) / RATE),
      off = min(this.n / 3, RATE * 0.06);
    let x0 = 0,
      y = 0,
      p = 1e-9;
    for (let i = 0; i < this.n; i++) {
      const x = this.w[i];
      y = c * (y + x - x0);
      x0 = x;
      this.w[i] = y * min(1, i / 20, (this.n - 1 - i) / off);
      p = max(p, abs(this.w[i]));
    }
    return this.w.map(x => (x * v) / p);
  }
}

/** Each sound as [how long it is, its peak, the seed, what makes it]. The peaks make all of them as loud to the ear as the other spells. */
export const SPELLS = {
  // Firefinger: a tight, hard jet like a blowtorch, and a rush of fire where it strikes.
  jet: [
    0.5,
    0.171,
    1018954090,
    t =>
      t
        .air({ long: 0.48, f: [1500, 3400], q: 0.9, a: 0.03, h: 0.2, rough: [90, 0.9], v: 0.9 })
        .air({ long: 0.45, f: [240, 520], q: 1.5, a: 0.04, h: 0.15, rough: [50, 1], v: 0.6 })
        .drive(1.4),
  ],
  flare: [
    0.8,
    0.21,
    -37523987,
    t =>
      t
        .air({ long: 0.8, f: [2800, 420], q: 0.5, a: 0.02, h: 0.12, rough: [34, 1.1], v: 1 })
        .air({ long: 0.7, f: [420, 140], low: 1, dark: 1, a: 0.02, h: 0.1, rough: [22, 1], v: 0.7 }),
  ],
  // An angry electric buzz that cuts off.
  spark: [
    0.27,
    0.256,
    -2000793164,
    t =>
      t
        .tone({ long: 0.25, f: u => 118 + 14 * sin(u * 22), w: 'saw', a: 0.004, h: 0.15, k: 6, rough: [45, 1.7], wide: 0.012, v: 0.8 })
        .air({ long: 0.25, f: 4200, h: 0.15, a: 0.004, rough: [60, 1.9], v: 0.6 })
        .drive(2.2)
        .air({ long: 0.02, f: 5000, q: 0.5, v: 0.5 }),
  ],
  // Burning Hands: it catches all at once and burns away in small crackles.
  roar: [
    1.25,
    0.249,
    234966223,
    t =>
      t
        .air({ long: 0.55, f: [340, 90], low: 1, a: 0.035, v: 1 })
        .tone({ long: 0.4, f: [55, 140], w: 'tri', a: 0.03, v: 0.6 })
        .air({ long: 0.7, f: [1900, 500], q: 0.6, a: 0.05, rough: [20, 0.9], v: 0.7 })
        .grains({ at: 0.25, long: 0.95, n: 60, f: [1400, 7000], ms: [2, 9], v: 0.7, fade: 0.8 }),
  ],
  // Lightning Bolt: a thick, spitting electric arc that surges twice, with hardly any thunder.
  thunder: [
    1.15,
    0.404,
    -623082545,
    t =>
      t
        .sub(
          q =>
            q
              .tone({ long: 1.1, f: u => 98 + 10 * sin(u * 31), w: 'saw', a: 0.002, h: 0.7, k: 7, rough: [24, 1.8], wide: 0.015, v: 1 })
              .air({ long: 1.1, f: [5200, 2600], q: 0.7, a: 0.002, h: 0.65, k: 7, rough: [34, 1.9], v: 0.9 })
              .drive(3),
          0.8,
        )
        .air({ long: 0.05, f: 4000, q: 0.4, a: 0.0003, v: 1 })
        .air({ at: 0.42, long: 0.06, f: 3200, q: 0.4, a: 0.0003, v: 0.9 })
        .grains({ at: 0.1, long: 0.95, n: 40, f: [2500, 9000], ms: [1, 4], pure: 0.1, v: 0.7 }),
  ],
  // Cone of Cold: a long hoarse breath, at whose end everything crackles over with ice.
  gale: [
    1.6,
    0.276,
    265820352,
    t =>
      t
        .air({ long: 1, f: [700, 1300], q: 1.6, a: 0.12, h: 0.35, rough: [60, 0.7], v: 0.9 })
        .air({ long: 1, f: [2300, 3400], q: 1.6, a: 0.12, h: 0.35, rough: [60, 0.7], v: 0.55 })
        .grains({
          at: 0.35,
          long: 1.1,
          n: 80,
          f: [1700, 6500],
          ms: [4, 22],
          pure: 0.75,
          slope: 1.7,
          when: u => u ** 0.8,
          v: 0.8,
          fade: 0.5,
        }),
  ],
  // Fireball: a blown "phew" with a rumble under it as it is thrown, and then roaring flames over a deep boom.
  whoosh: [
    0.62,
    0.3,
    2107878418,
    t =>
      t.air({ long: 0.55, f: u => 380 + 2600 * min(1, u * 7) * exp(-3.2 * u), q: 1.5, a: 0.05, h: 0.55 * 0.15, k: 4, v: 1 }).sub(
        q =>
          q
            .air({ long: 0.6, f: [330, 120], low: 1, dark: 1, a: 0.08, h: 0.6 * 0.45, k: 4, rough: [17, 1.4], v: 1 })
            .tone({ long: 0.6, f: [86, 58], w: 'tri', a: 0.08, h: 0.6 * 0.4, k: 4, rough: [15, 1], v: 0.7 })
            .drive(1.8),
        0.7,
        0.6,
      ),
  ],
  fireball: [
    2.3,
    0.366,
    -1580970633,
    t =>
      t
        // The overtones let a small loudspeaker tell of a tone that it cannot play.
        .sub(
          q =>
            q
              .tone({ long: 1.5, f: [104, 40], a: 0.006, k: 4, v: 1 })
              .tone({ long: 1.5, f: [156, 60], a: 0.006, v: 0.35 })
              .drive(2.4),
          1,
          1.5,
        )
        .sub(
          q =>
            q
              .air({ long: 2, f: [800, 230], q: 0.5, a: 0.05, h: 0.5, k: 4, rough: [22, 1.4], v: 1 })
              .air({ long: 1.9, f: [300, 90], low: 1, dark: 1, a: 0.03, h: 0.5, rough: [14, 1.3], v: 0.9 })
              .drive(1.6),
          0.6,
        )
        .grains({ at: 0.2, long: 1.8, n: 70, f: [900, 5200], ms: [3, 13], slope: 2.2, v: 0.4, fade: 0.6 }),
  ],
  // Acid Arrow, where it strikes and each time it burns on: a short sizzle and a great deal of steam.
  steam: [
    1.45,
    0.23,
    -1733164258,
    t =>
      t
        .air({ long: 0.45, f: [6500, 2600], high: 1, a: 0.03, k: 5.5, v: 0.8 })
        .tone({ long: 0.12, f: [240, 80], w: 'tri', v: 0.5 })
        .air({ long: 1.4, f: [3800, 8000], q: 0.8, a: 0.012, h: 0.1, k: 4, v: 1 })
        .air({ long: 1.4 * 0.4, f: [1400, 700], a: 0.012, v: 0.55 }),
  ],
  // Ice Storm: a howling wind, and shards that tinkle all the way through it.
  hail: [
    2,
    0.177,
    942493339,
    t =>
      t
        .sub(
          q =>
            q
              .air({ long: 1.9, f: u => 480 + 520 * sin(u * 3.3) + 130 * sin(u * 14), q: 8, a: 0.15, h: 0.8, v: 0.8 })
              .air({ long: 1.85, f: u => 900 + 600 * sin(u * 3.9 + 0.5), q: 5, a: 0.25, h: 0.6, v: 0.5 })
              .air({ long: 1.85, f: [900, 2600], q: 0.6, a: 0.1, h: 0.8, rough: [7, 0.9], v: 0.6 }),
          0.8,
        )
        .sub(
          q =>
            q
              .grains({ long: 1.5, n: 85, f: [1800, 7500], ms: [40, 220], pure: 1, slope: 1.8, v: 1, fade: 0.4 })
              .grains({ at: 0.1, long: 1.5 * 0.85, n: 42, f: [3000, 8000], ms: [2, 5], pure: 0, v: 0.4 })
              .vault(0.18, 0.75),
          0.8,
        ),
  ],
  // Grease: a long slick hiss, and a stream that runs out where it lands.
  slick: [
    0.95,
    0.161,
    898525838,
    t =>
      t
        .air({ long: 0.95, f: [1500, 3600], q: 0.7, a: 0.03, h: 0.1, k: 4, v: 0.8 })
        .air({ long: 0.3, f: [700, 200], low: 1, a: 0.003, v: 0.8 })
        .grains({ at: 0.05, long: 0.7, n: 18, f: [350, 1300], ms: [20, 60], pure: 1, bend: 0.9, slope: 1.2, v: 0.45 }),
  ],
  pour: [
    0.6,
    0.204,
    581939787,
    t =>
      t
        .air({ long: 0.6, f: [700, 1100], q: 1.6, a: 0.06, h: 0.25, rough: [20, 0.8], v: 0.6 })
        .grains({ long: 0.5, n: 26, f: [300, 900], ms: [20, 60], pure: 1, bend: 0.9, slope: 1.2, v: 0.9 }),
  ],
  // Web: something gluey is pulled out long, and crackles as it settles.
  stretch: [
    0.5,
    0.358,
    1125721052,
    t =>
      t
        .grains({ long: 0.45, n: 75, f: [900, 4200], ms: [2, 7], pure: 0.15, slope: 1, when: u => u ** 1.3, v: 0.9 })
        .tone({ long: 0.45, f: [180, 420], w: 'saw', a: 0.15, rough: [60, 1.8], dull: 1200, v: 0.35 }),
  ],
  stick: [0.6, 0.509, 787612776, t => t.grains({ long: 0.5, n: 42, f: [900, 3600], ms: [2, 7], pure: 0.15, slope: 1.2, v: 1, fade: 0.8 })],
  // Sleep: a music box that gets slower and lower until it stops.
  drowse: [
    2.1,
    0.139,
    -1153181767,
    t => {
      let at = 0;
      [86, 83, 81, 78, 76, 74].forEach((n, i) => {
        t.ring({ at, f: note(n) * 0.985 ** i, long: 0.75, parts: BOX, hard: 0.08, v: 0.8 - i * 0.06 });
        at += 0.13 * 1.26 ** i;
      });
      t.vault(0.15, 0.7);
    },
  ],
  // Charm Person: five quick notes on a breathy pipe, as a snake charmer plays them.
  charm: [
    1.4,
    0.11,
    1668978235,
    t => {
      [
        [0, 0.17, 81],
        [0.14, 0.14, 82],
        [0.25, 0.14, 81],
        [0.36, 0.17, 78],
        [0.5, 0.75, 74],
      ].forEach(([at, long, n], i) =>
        t
          .tone({ at, long, f: [note(n) * 0.98, note(n)], a: 0.025, h: long * 0.5, vib: [5.5, i > 3 ? 0.012 : 0.003], v: 0.8 })
          .tone({ at, long, f: note(n) * 2, a: 0.03, h: long * 0.4, v: 0.18 })
          .air({ at, long, f: note(n), q: 5, a: 0.015, h: long * 0.4, v: 0.22 }),
      );
      t.vault(0.22, 0.78);
    },
  ],
  // Mirror Image: one pure note pulls apart into a chord.
  mirror: [
    1.5,
    0.149,
    -1042240538,
    t => {
      for (const [d, v] of [
        [0, 1],
        [4, 0.7],
        [7, 0.7],
        [-5, 0.6],
      ])
        t.tone({
          long: 1.45,
          f: u => 740 * 2 ** ((d * min(1, u * 2.6) ** 2) / 12),
          a: 0.02,
          h: 0.6,
          k: 4,
          wide: 0.004,
          vib: [6 + d * 0.2, 0.004],
          v,
        });
      t.grains({ at: 0.5, long: 0.7, n: 16, f: [3000, 7000], ms: [40, 120], pure: 1, v: 0.25, fade: 0.6 }).vault(0.2, 0.75);
    },
  ],
  // Haste: a clock ticks faster and faster until it whirrs, and then a bright ping.
  haste: [
    1.15,
    0.196,
    392468357,
    t => {
      let at = 0;
      for (let i = 0; at < 0.72; i++) {
        t.ring({ at, f: (i % 2 ? 1500 : 1900) * (1 + at * 0.5), long: 0.05, parts: STONE, hard: 0.6, v: 0.5 + at * 0.4 });
        at += max(0.018, 0.15 * 0.83 ** i);
      }
      t.ring({ at: 0.74, f: 2349, long: 0.4, hard: 0.2, v: 0.9 });
    },
  ],
  // Shield: a low hum swells and locks shut.
  shield: [
    1.3,
    0.337,
    -517843783,
    t =>
      t
        .tone({ long: 0.62, f: [110, 220], w: 'saw', a: 0.24, h: 0.26, k: 6, wide: 0.008, dull: [300, 1800], v: 0.8 })
        .tone({ at: 0.5, long: 0.35, f: [180, 70], v: 0.9 })
        .air({ at: 0.5, long: 0.12, f: [1800, 500], q: 0.8, a: 0.001, v: 0.6 })
        .tone({ at: 0.5, long: 0.75, f: 220, fm: [2, 1.5, 3], a: 0.01, trem: [7, 0.4], v: 0.5 })
        .vault(0.15, 0.7),
  ],
  // Invisibility: a breath that is drawn in, and then nothing.
  unseen: [
    0.8,
    0.155,
    -1986889810,
    t =>
      t
        .air({ long: 0.72, f: [900, 2600], q: 1.8, a: 0.42, h: 0.18, k: 9, v: 1 })
        .air({ long: 0.72, f: [2600, 5200], q: 1.4, a: 0.45, h: 0.17, k: 9, v: 0.45 }),
  ],
  // Stoneskin: dry crackling creeps over the body, quicker and quicker, and sets hard.
  stone: [
    1.2,
    0.389,
    1946157805,
    t =>
      t
        .grains({ long: 0.85, n: 95, f: [700, 3600], ms: [3, 12], pure: 0.35, slope: 1.5, when: u => u ** 0.6, v: 0.9 })
        .ring({ at: 0.87, f: 175, long: 0.28, parts: STONE, hard: 0.8, v: 1 })
        .ring({ at: 0.89, f: 470, long: 0.12, parts: STONE, hard: 0.6, v: 0.5 })
        .vault(0.12, 0.65),
  ],
};
/** The sound of a spell as samples, at `RATE`. */
export function spellWave(id) {
  const [long, peak, seed, f] = SPELLS[id],
    t = new Track(long, seed);
  f(t);
  return t.done(peak);
}
