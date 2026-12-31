// Blows up close, and what a fighter and a paladin can do, worked out sample by sample. It knows nothing of the game or the browser, so the tests can measure it.
const { PI, sin, cos, exp, abs, max, min, tanh, tan, round, log10 } = Math,
  TAU = PI * 2;

/** Scales a run of samples so that its peak is 1. The number that every layer below is given is therefore its peak, whatever it is made of. */
const level = x => {
  let p = 1e-9;
  for (const y of x) p = max(p, abs(y));
  for (let i = 0; i < x.length; i++) x[i] /= p;
  return x;
};
/** A run of samples, and the tools that add to it. */
function bench(sr, long, rnd) {
  const n = round(sr * long),
    w = new Float32Array(n),
    R = (a, b) => a + rnd() * (b - a),
    pitch = R(0.95, 1.05);
  const B = {
    /** Air or grit: noise through a filter whose pitch is `f(k)` and whose loudness is `e(k)`, with k from 0 to 1. `q` is how narrow it is. */
    air(at, long, f, v, { q = 1, e = k => sin(PI * k) ** 1.5, low = false } = {}) {
      let a = 0,
        b = 0;
      const out = new Float32Array(round(long * sr)),
        d = 1 / q;
      for (let i = 0; i < out.length; i++) {
        const k = i / out.length,
          g = tan((PI * min(f(k) * pitch, sr * 0.45)) / sr),
          x = rnd() * 2 - 1 - b,
          mid = (a + g * x) / (1 + g * (g + d)),
          deep = b + g * mid;
        a = 2 * mid - a;
        b = 2 * deep - b;
        out[i] = (low ? deep : mid * d) * e(k);
      }
      return B.add(level(out), at, v);
    },
    /** Noise that is loud at once and dies away. */
    burst: (at, long, f, v, o = {}) => B.air(at, long, f, v, { e: k => min(1, k * 60) * exp(-5 * k) * (1 - k), ...o }),
    /** A heavy, low blow: a tone that falls from `f` to `to`. Its overtones let a small loudspeaker tell of a tone that it cannot play. */
    thump(at, f, to, long, v) {
      let p = 0;
      const s = round(at * sr),
        m = round(long * sr);
      for (let i = 0; i < m && s + i < n; i++) {
        const k = i / m;
        p += (TAU * pitch * (to + (f - to) * exp(-9 * k))) / sr;
        w[s + i] +=
          v * (sin(p) + 0.3 * sin(2 * p) + 0.18 * sin(3 * p) + 0.08 * sin(5 * p)) * min(1, i / (sr * 0.0015)) * exp(-4.5 * k) * (1 - k);
      }
      return B;
    },
    /** Something that rings when `hit` strikes it: `parts` are [pitch, seconds until a tenth is left, loudness]. */
    ring(at, parts, v, ms = 1) {
      const m = max(3, round((sr * ms) / 1000)),
        hit = Float32Array.from({ length: m }, (_, i) => (rnd() * 1.4 - 0.4) * sin((PI * (i + 1)) / (m + 1)));
      return B.sing(
        at,
        hit,
        parts.map(([f, t, u]) => [f * R(0.985, 1.015), t, u * R(0.7, 1.15)]),
        v,
        3.5 * max(...parts.map(q => q[1])),
      );
    },
    sing(at, hit, parts, v, long) {
      const out = new Float32Array(round(sr * long));
      for (const [f, t, u] of parts) {
        if (f * pitch > sr * 0.45) continue;
        const r = exp(-2.3 / (sr * t)),
          h = (TAU * f * pitch) / sr,
          a = 2 * r * cos(h),
          b = -r * r,
          c = u * sin(h);
        let p = 0,
          q = 0;
        for (let i = 0; i < out.length; i++) {
          const y = (hit[i] || 0) * c + a * p + b * q;
          q = p;
          p = y;
          out[i] += y;
        }
      }
      return B.add(level(out), at, v);
    },
    /** `count` small cracks within `long` seconds, close together at first. */
    grains(at, long, count, f, v, t) {
      for (let i = 0; i < count; i++) {
        const k = (i / count) ** 1.5,
          g = f * R(0.6, 1.6);
        B.ring(
          at + k * long + R(0, 0.008),
          [
            [g, t, 1],
            [g * 1.7, t * 0.7, 0.7],
          ],
          v * R(0.4, 1) * (1 - 0.6 * k),
          0.6,
        );
      }
      return B;
    },
    /** Steel drawn over leather or stone: a stutter of tiny blows, `rate(k)` in a second, that makes `parts` sing. Below a hundred they are heard one by one, as a rattle. */
    scrape(at, long, parts, v, rate, e) {
      const hit = new Float32Array(round(sr * (long + 0.3)));
      for (let t = 0; t < long; t += R(0.6, 1.4) / rate(t / long)) {
        const i = round(t * sr);
        hit[i] += e(t / long) * R(0.4, 1);
        hit[i + 1] -= e(t / long) * R(0.3, 0.9);
      }
      return B.sing(at, hit, parts, v, long + 0.3);
    },
    /** A note of a horn or a harp: `h` are the loudnesses of its overtones, and `e(t)` how loud it is after t seconds. */
    note(at, long, f, h, v, e) {
      const s = round(at * sr),
        m = round(long * sr);
      let p = 0;
      for (let i = 0; i < m && s + i < n; i++) {
        p += (TAU * f) / sr;
        let y = 0;
        for (let j = 0; j < h.length; j++) y += h[j] * sin(p * (j + 1));
        w[s + i] += v * y * e(i / sr) * min(1, (m - i) / (sr * 0.02));
      }
      return B;
    },
    add(x, at, v) {
      const s = round(at * sr);
      for (let i = 0; i < x.length && s + i < n; i++) w[s + i] += x[i] * v;
      return B;
    },
    /** Rounds the peaks, which gives weight. */
    drive(g) {
      for (let i = 0; i < n; i++) w[i] = tanh(w[i] * g);
      return B;
    },
    /** Stone all round. */
    hall(wet, keep = 0.62) {
      const dry = Float32Array.from(w);
      for (const ms of [23.1, 31.7, 41.3, 53.9]) {
        const line = new Float32Array(round((sr * ms) / 1000));
        let l = 0;
        for (let i = 0; i < n; i++) {
          const j = i % line.length,
            y = line[j];
          l += (y - l) * 0.45;
          line[j] = dry[i] + l * keep;
          w[i] += y * wet;
        }
      }
      return B;
    },
    done() {
      const f = round(n * 0.22),
        u = round(sr * 0.0006);
      for (let i = 0; i < f; i++) w[n - 1 - i] *= (i / f) ** 1.5;
      for (let i = 0; i < u; i++) w[i] *= i / u;
      return w;
    },
  };
  return B;
}

// ---- what things are made of
const BLADE = [
    [1870, 0.16, 0.5],
    [2790, 0.22, 0.8],
    [4130, 0.18, 0.9],
    [5620, 0.13, 0.7],
    [7480, 0.08, 0.5],
  ],
  EDGE = [
    [1450, 0.035, 0.8],
    [2310, 0.04, 1],
    [3560, 0.03, 0.8],
    [5100, 0.02, 0.5],
  ],
  PLATE = [
    [410, 0.05, 0.9],
    [735, 0.06, 1],
    [1180, 0.05, 0.9],
    [1890, 0.035, 0.6],
    [2950, 0.02, 0.35],
  ],
  ANVIL = [
    [520, 0.45, 0.5],
    [1130, 0.6, 0.8],
    [1790, 0.5, 0.8],
    [2870, 0.35, 0.6],
    [4260, 0.2, 0.4],
  ],
  LOG = [
    [185, 0.05, 1],
    [330, 0.045, 0.9],
    [560, 0.03, 0.7],
    [910, 0.018, 0.5],
  ],
  STAFF = [
    [610, 0.035, 1],
    [1050, 0.028, 0.9],
    [1720, 0.016, 0.6],
    [2480, 0.01, 0.4],
  ],
  SHIELD = [
    [118, 0.09, 1.2],
    [205, 0.08, 1],
    [342, 0.05, 0.7],
    [610, 0.03, 0.4],
  ],
  CHAIN = [
    [3150, 0.03, 0.8],
    [4420, 0.035, 1],
    [5930, 0.025, 0.8],
  ],
  DRUM = [
    [92, 0.3, 1],
    [148, 0.2, 0.7],
    [215, 0.12, 0.5],
  ],
  SHEATH = [
    [1900, 0.016, 0.5],
    [3300, 0.02, 1],
    [4900, 0.02, 0.9],
  ],
  DRAG = [
    [310, 0.018, 0.7],
    [690, 0.022, 1],
    [1240, 0.02, 0.9],
    [1980, 0.015, 0.6],
    [3150, 0.01, 0.35],
  ],
  HORN = [1, 0.8, 0.62, 0.45, 0.32, 0.2, 0.12, 0.07];
/** The same thing, `f` times as high and ringing `t` times as long. */
const like = (parts, f, t = 1) => parts.map(([a, b, c]) => [a * f, b * t, c]);
const at = f => () => f,
  from = (a, b) => k => a + (b - a) * k,
  /** Up from `a` to `b` in the middle, and down to `c`. */
  hump = (a, b, c) => k => (k < 0.55 ? a + (b - a) * (k / 0.55) ** 1.5 : b + (c - b) * ((k - 0.55) / 0.45)),
  pluck = t => s => min(1, s / 0.004) * exp((-2.3 * s) / t),
  swell = (up, long, down) => s => min(1, s / up, max(0, (long - s) / down));

/**
 * Each as [seconds, how loud beside an ordinary blow in decibels, what it is made of], and where the blow itself does not come at once, the seconds until it does.
 * A blow is heard hundreds of times in an evening. So all of them are short, and several of each are worked out and taken in turn.
 */
export const BLOWS = {
  miss: [0.24, -6, (b, R) => b.air(0, R(0.17, 0.21), hump(700, R(2300, 2900), 1100), 1, { q: 1.4 }), 0.1],
  blade: [
    0.24,
    0,
    (b, R) =>
      b
        .air(0, 0.06, from(1800, 4000), 0.5, { q: 1.2, e: k => k * k })
        .burst(0.05, R(0.11, 0.14), from(4200, 1200), 1.2, { q: 0.9 })
        .thump(0.052, 170, 75, 0.12, 0.4),
    0.05,
  ],
  axe: [
    0.3,
    0.5,
    (b, R) =>
      b
        .ring(0, LOG, 1, 1.5)
        .thump(0, 150, 60, 0.16, 0.45)
        .burst(0, 0.05, at(R(1900, 2500)), 1.3),
  ],
  blunt: [
    0.34,
    0,
    (b, R) => b.thump(0, 145, 60, 0.15, 0.9).burst(0, 0.03, at(2400), 0.6).grains(0.003, R(0.13, 0.18), 13, 1350, 0.6, 0.01),
  ],
  wood: [0.2, -1, b => b.ring(0, STAFF, 1, 1).thump(0, 230, 120, 0.06, 0.35)],
  spear: [
    0.22,
    -0.5,
    b =>
      b
        .air(0, 0.06, from(1200, 3800), 0.5, { q: 2, e: k => k ** 2 })
        .burst(0.058, 0.05, from(3400, 1200), 1.2, { q: 1.2 })
        .thump(0.058, 240, 95, 0.08, 0.6),
    0.058,
  ],
  whip: [
    0.32,
    -1,
    b => b.air(0, 0.14, k => 500 + 2800 * k * k, 0.6, { q: 1.6, e: k => k ** 2 }).burst(0.14, 0.05, from(6500, 2000), 2.2, { q: 0.6 }),
    0.14,
  ],
  /** Double damage: it is added to the sound of the weapon. */
  strong: [0.95, 1.5, b => b.ring(0.005, ANVIL, 0.7, 1).ring(0.005, BLADE, 0.4, 0.8).thump(0, 150, 60, 0.18, 0.7)],
  /** A shield or armour stops a blow that nearly got through. */
  stopped: [0.32, -2, b => b.ring(0, SHIELD, 0.9, 2).ring(0.002, EDGE, 0.4, 1).burst(0, 0.03, at(1900), 0.5)],
  bash: [
    0.46,
    1,
    b =>
      b
        .air(0, 0.13, from(250, 950), 0.8, { q: 1, e: k => k ** 1.5 })
        .thump(0.12, 110, 40, 0.28, 1.5)
        .burst(0.12, 0.1, at(500), 1, { low: true, q: 0.7 })
        .air(0.15, 0.2, from(1300, 600), 0.35, { q: 1.5 }),
    0.12,
  ],
};
/** What somebody does without striking, in the same form. */
export const DEEDS = {
  /** A sword beats on the shield three times, and a great drum falls in with the last. */
  challenge: [
    1.4,
    1,
    (b, R) => {
      for (const [t, v] of [
        [0, 0.8],
        [0.21, 0.8],
        [0.42, 1.15],
      ])
        b.ring(t + R(0, 0.012), SHIELD, 0.8 * v, 2)
          .ring(t, BLADE, 0.3 * v, 1)
          .thump(t, 140, 70, 0.14, 0.6 * v);
      b.thump(0.42, 120, 62, 0.8, 1.4).ring(0.42, DRUM, 0.8, 4).burst(0.42, 0.04, at(1500), 0.5).hall(0.12);
    },
  ],
  /** A shield is dragged up over the stone, ever faster, and locks into place with a thud. */
  defend: [
    1.15,
    0,
    b => {
      b.scrape(0, 0.6, DRAG, 0.9, from(38, 120), k => 0.6 + 0.4 * k)
        .scrape(0.05, 0.55, like(DRAG, 2.1), 0.4, from(90, 260), k => k)
        .air(0, 0.6, from(700, 2300), 0.4, { q: 1.3, e: k => (0.45 + 0.55 * k) * min(1, k * 12, (1 - k) * 25) });
      b.thump(0.63, 125, 48, 0.3, 0.7)
        .ring(0.63, SHIELD, 0.75, 2.5)
        .ring(0.632, like(PLATE, 0.75, 1.6), 0.55, 1.5);
      b.burst(0.63, 0.06, at(1100), 0.5, { q: 0.7 }).hall(0.1);
    },
  ],
  ready: [0.8, -3, b => b.scrape(0, 0.24, SHEATH, 0.35, at(560), k => k ** 0.7).ring(0.24, like(BLADE, 1, 1.6), 0.25, 1)],
  whirl: [
    0.85,
    -1,
    b => {
      for (const [t, l, f, v] of [
        [0, 0.32, 900, 0.7],
        [0.25, 0.26, 1300, 0.85],
        [0.45, 0.24, 1900, 1],
      ])
        b.air(t, l, hump(f * 0.4, f, f * 0.5), v, { q: 1.6 });
    },
  ],
  riposte: [0.55, -1.5, b => b.ring(0, like(BLADE, 1.08, 1.5), 0.7, 0.8).air(0.08, 0.15, hump(800, 2400, 1500), 0.5, { q: 1.5 })],
  /** Two beats of a heart. */
  unbroken: [
    0.95,
    2,
    b => {
      for (const [t, v] of [
        [0, 1.2],
        [0.17, 0.8],
        [0.52, 1.35],
        [0.69, 0.85],
      ])
        b.thump(t, 85, 48, 0.22, v).burst(t, 0.05, at(260), v * 0.6, { low: true });
      b.drive(1.5);
    },
  ],
  /** A gate falls shut. */
  halt: [
    0.8,
    0,
    (b, R) => {
      for (let i = 0; i < 4; i++) b.ring(i * 0.035 + R(0, 0.01), like(CHAIN, 0.6, 1.5), 0.3, 0.8);
      b.ring(0.16, like(PLATE, 0.7, 3), 0.9, 2)
        .thump(0.16, 110, 45, 0.25, 1.1)
        .hall(0.12);
    },
  ],
  breath: [
    1.05,
    1,
    b =>
      b
        .note(0, 0.24, 196, HORN, 0.25, swell(0.035, 0.23, 0.07))
        .note(0.2, 0.75, 294, HORN, 0.28, swell(0.045, 0.72, 0.4))
        .drive(1.2)
        .hall(0.12),
  ],
  lay: [1.6, 5, b => [294, 370, 440, 587, 740].forEach((f, i) => b.note(i * 0.13, 1, f, [1, 0.5, 0.28, 0.14, 0.07], 0.28, pluck(0.75)))],
  thanks: [1.1, -1.5, b => [440, 587, 740].forEach((f, i) => b.note(i * 0.1, 0.9, f, [1, 0.4, 0.22, 0.1], 0.3, pluck(0.6)))],
};
/** Which sound a weapon has. What the first enemies carry is seen in their pictures. Claws, teeth and fists have none of these. */
const SOUNDS = {
  blade: 'sword broad short great dirk bastard scimitar stiletto blade daggers dagger skel guard wight revenant',
  axe: 'axe halberd miner gnoll gnollchief',
  blunt: 'mace flail hammer morning lucerne sworn prior hammerman friar',
  wood: 'club staff bo doorward bard ogre',
  spear: 'spear trident pike',
  whip: 'whip',
  bash: 'bash',
};
const OF = Object.fromEntries(Object.entries(SOUNDS).flatMap(([s, L]) => L.split(' ').map(k => [k, s])));
/** The sound of a blow with this weapon, or by this enemy. Nothing means the plain one. */
export const soundOf = k => OF[k];

/** How loud something is to the ear, in decibels: its strongest fifth of a second, with the deep parts counted less. */
export function loudness(w, sr) {
  const c = exp((-TAU * 130) / sr),
    m = round(sr * 0.2),
    z = new Float32Array(w.length + m);
  let x1 = 0,
    y1 = 0,
    y2 = 0,
    sum = 0,
    best = 0;
  for (let i = 0; i < z.length; i++) {
    const x = w[i] || 0,
      a = c * (y1 + x - x1),
      b = c * (y2 + a - y1);
    x1 = x;
    y1 = a;
    y2 = b;
    z[i] = b;
    sum += b * b - (i >= m ? z[i - m] ** 2 : 0);
    best = max(best, sum);
  }
  return 10 * log10(best / m + 1e-12);
}
/** How loud an ordinary blow is, so that it fits the other sounds of the game, and the highest peak. */
export const PLAIN = -28.7,
  TOP = 0.85;
/** One blow or deed as a run of samples, as loud as it is to be played. */
export function blowWave(sr, id, rnd = Math.random) {
  const [long, db, f] = BLOWS[id] || DEEDS[id],
    b = bench(sr, long, rnd);
  f(b, (lo, hi) => lo + rnd() * (hi - lo));
  const w = b.done();
  let top = 0;
  for (const x of w) top = max(top, abs(x));
  const g = min(10 ** ((PLAIN + db - loudness(w, sr)) / 20), TOP / top);
  for (let i = 0; i < w.length; i++) w[i] *= g;
  return w;
}
