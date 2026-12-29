// The sounds of prayers: voices, a harp, bells, a drum and wind, worked out sample by sample from a short score for each prayer.
import { bellWave } from './bronze.js';
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const TAU = Math.PI * 2,
  SIZE = 2048;
/** What the mouth lets through for each vowel, as [pitch, width, loudness]. Without these an organ is heard and no voices. */
const AH = [
    [780, 170, 1],
    [1180, 200, 0.55],
    [2850, 380, 0.16],
  ],
  OO = [
    [380, 110, 1],
    [850, 160, 0.3],
    [2600, 400, 0.04],
  ],
  EH = [
    [560, 140, 1],
    [1750, 220, 0.4],
    [2600, 350, 0.18],
  ];
/** The parts of a small bell, as [times the pitch, loudness, share of the ring]. */
const RING = [
  [1, 1, 1],
  [2.76, 0.45, 0.45],
  [5.4, 0.2, 0.2],
];
/** One after the other, `gap` seconds apart. */
const run = (L, at, gap, v) => L.map((n, i) => [n, v, at + i * gap]);
/** Several notes that begin and end together. */
const chord = (L, from, to, V) => L.map(([n, v]) => [n, v, from, to, V]);
/**
 * One score for each prayer. Notes are numbered as on a keyboard, with 62 for the D above middle C, and nearly all belong to D, so that they agree with the
 * bells of Vessen. No score is longer than three seconds, since a fight goes on meanwhile.
 *
 * `sing` [note, loudness, from, to, vowel]; `harp` [note, loudness, at]; `bells` [note, loudness, at, how long]; `toll` [note, loudness, at] for a great
 * bell; `drum` [loudness, at];
 * `wind` [loudness, from, how long, pitch at first, pitch at the end]. `rise` and `fall` are how fast voices come and go, `keep` how long the vault echoes.
 */
export const SCORES = {
  // High voices, and a harp that runs upwards.
  bless: {
    long: 3,
    vib: 0.004,
    rise: 0.3,
    fall: 0.3,
    wet: 0.2,
    keep: 0.84,
    bright: 0.6,
    sing: [
      [62, 0.4, 0, 1.5, OO],
      [69, 0.6, 0, 1.5, OO],
      [74, 0.8, 0.12, 1.5, OO],
      [78, 0.7, 0.28, 1.5, AH],
      [81, 0.55, 0.45, 1.5, AH],
      [86, 0.25, 0.65, 1.5, OO],
    ],
    harp: run([62, 66, 69, 74, 78, 81, 86, 90], 0.05, 0.075, 0.8),
  },
  // "Amen", as at the end of a hymn: from G to D.
  prayer: {
    long: 3,
    rise: 0.14,
    fall: 0.18,
    wet: 0.17,
    keep: 0.82,
    sing: [
      ...chord(
        [
          [43, 0.5],
          [55, 0.7],
          [62, 0.7],
          [67, 0.8],
          [71, 0.7],
        ],
        0,
        0.72,
        AH,
      ),
      ...chord(
        [
          [50, 0.6],
          [57, 0.7],
          [62, 0.8],
          [66, 0.8],
          [69, 0.8],
          [74, 0.4],
        ],
        0.77,
        1.8,
        EH,
      ),
    ],
  },
  // Short, because it is heard most often: four notes of a harp, a breath of voices and a small bell.
  cure: {
    long: 1.8,
    rise: 0.16,
    fall: 0.2,
    wet: 0.16,
    keep: 0.78,
    sing: chord(
      [
        [69, 0.35],
        [74, 0.45],
        [78, 0.35],
      ],
      0.1,
      0.75,
      OO,
    ),
    harp: run([69, 74, 78, 81], 0, 0.08, 1.3),
    bells: [[93, 0.3, 0.34, 0.9]],
  },
  // The same idea, deeper and fuller: the harp climbs three octaves and the voices open from G to D.
  mend: {
    long: 2.7,
    rise: 0.2,
    fall: 0.25,
    wet: 0.18,
    keep: 0.82,
    sing: [
      ...chord(
        [
          [55, 0.6],
          [62, 0.6],
          [67, 0.6],
          [71, 0.4],
        ],
        0,
        0.6,
        OO,
      ),
      ...chord(
        [
          [50, 0.5],
          [57, 0.6],
          [62, 0.7],
          [69, 0.7],
          [74, 0.6],
          [78, 0.4],
        ],
        0.65,
        1.5,
        AH,
      ),
    ],
    harp: run([50, 57, 62, 66, 69, 74, 78, 81, 86], 0, 0.085, 1.1),
    bells: [
      [86, 0.35, 0.75, 1.2],
      [93, 0.25, 0.95, 1.2],
    ],
  },
  // Bells go round in a ring above a low hum.
  circle: {
    long: 2.6,
    rise: 0.3,
    fall: 0.25,
    wet: 0.2,
    keep: 0.82,
    sing: chord(
      [
        [50, 0.7],
        [57, 0.7],
        [62, 0.6],
      ],
      0,
      1.4,
      OO,
    ),
    bells: [81, 86, 88, 93, 88, 86, 81].map((n, i) => [n, 0.55, 0.05 + i * 0.16, 1]),
  },
  // Men's voices take heart: three steps up, with a drum under the first and the last.
  aid: {
    long: 2.2,
    rise: 0.07,
    fall: 0.14,
    wet: 0.15,
    keep: 0.78,
    sing: [
      ...chord(
        [
          [50, 0.8],
          [57, 0.8],
          [62, 0.6],
        ],
        0,
        0.24,
        AH,
      ),
      ...chord(
        [
          [52, 0.8],
          [59, 0.8],
          [64, 0.6],
        ],
        0.28,
        0.52,
        AH,
      ),
      ...chord(
        [
          [54, 0.8],
          [57, 0.8],
          [62, 0.8],
          [66, 0.8],
          [69, 0.5],
        ],
        0.56,
        1.25,
        AH,
      ),
    ],
    drum: [
      [1.6, 0],
      [2, 0.56],
    ],
  },
  // One word that has to be obeyed: a blow on a drum, and deep voices that fall to the ground.
  command: {
    long: 1.7,
    singers: 6,
    rise: 0.03,
    fall: 0.1,
    wet: 0.2,
    keep: 0.78,
    vib: 0.002,
    sing: [
      ...chord(
        [
          [50, 1],
          [57, 0.8],
          [62, 0.9],
        ],
        0,
        0.16,
        EH,
      ),
      ...chord(
        [
          [38, 0.9],
          [45, 0.9],
          [50, 1],
        ],
        0.22,
        0.65,
        AH,
      ),
    ],
    drum: [
      [2.2, 0],
      [3, 0.22],
    ],
  },
  // Voices without any tremble that do not come to rest, and bells that tick slower and slower until they stand still.
  hold: {
    long: 2.6,
    rise: 0.12,
    fall: 0.1,
    wet: 0.2,
    keep: 0.8,
    vib: 0,
    sing: chord(
      [
        [62, 0.7],
        [67, 0.6],
        [69, 0.7],
        [74, 0.6],
        [76, 0.4],
      ],
      0,
      1.35,
      OO,
    ),
    bells: [0, 0.1, 0.22, 0.37, 0.56, 0.81, 1.15].map((t, i) => [98 - i * 2, 0.6, t, 0.35]),
  },
  // A hammer strikes an anvil twice, and a few voices answer.
  hammer: {
    long: 2.2,
    rise: 0.15,
    fall: 0.2,
    wet: 0.16,
    keep: 0.8,
    sing: chord(
      [
        [57, 0.4],
        [62, 0.5],
        [69, 0.4],
      ],
      0.3,
      1.1,
      AH,
    ),
    bells: [
      [74, 1.3, 0, 0.7],
      [81, 0.8, 0, 0.5],
      [74, 1.8, 0.3, 1.5],
      [81, 1.1, 0.3, 1.1],
    ],
    drum: [
      [1.4, 0],
      [2, 0.3],
    ],
  },
  // The fire roars down, strikes, and a full choir stands in it.
  flames: {
    long: 2.8,
    singers: 6,
    rise: 0.08,
    fall: 0.25,
    wet: 0.2,
    keep: 0.84,
    sing: chord(
      [
        [38, 0.8],
        [50, 0.8],
        [57, 0.8],
        [62, 0.8],
        [65, 0.6],
        [69, 0.7],
        [74, 0.6],
      ],
      0.16,
      1.2,
      AH,
    ),
    drum: [[4, 0.17]],
    wind: [
      [2, 0, 0.24, 5000, 700],
      [3.4, 0.17, 1.5, 1800, 120],
    ],
  },
  // Monks chant three notes in unison, and again, and then open into a chord with a great bell.
  turn: {
    long: 3,
    singers: 8,
    spread: 0.0022,
    rise: 0.05,
    fall: 0.08,
    wet: 0.24,
    keep: 0.85,
    vib: 0.002,
    sing: [
      ...[0, 0.63].flatMap(t => [
        ...chord(
          [
            [38, 0.7],
            [50, 1],
          ],
          t,
          t + 0.18,
          OO,
        ),
        ...chord(
          [
            [41, 0.7],
            [53, 1],
          ],
          t + 0.2,
          t + 0.36,
          OO,
        ),
        ...chord(
          [
            [43, 0.7],
            [55, 1],
          ],
          t + 0.38,
          t + 0.56,
          EH,
        ),
      ]),
      ...chord(
        [
          [38, 0.8],
          [50, 1],
          [57, 1],
          [62, 1],
          [69, 0.6],
        ],
        1.26,
        2,
        AH,
      ),
    ],
    toll: [[50, 5, 1.26]],
  },
  // One high voice soars over a harp and quiet voices.
  miracle: {
    long: 3,
    rise: 0.09,
    fall: 0.2,
    wet: 0.24,
    keep: 0.86,
    bright: 0.65,
    vib: 0.007,
    singers: 2,
    sing: [
      ...chord([[74, 1.1]], 0.05, 0.4, AH),
      ...chord([[78, 1.1]], 0.42, 0.72, AH),
      ...chord([[81, 1.2]], 0.74, 1.02, AH),
      ...chord([[86, 1.2]], 1.04, 1.8, AH),
      ...chord(
        [
          [55, 0.4],
          [62, 0.4],
          [67, 0.4],
          [71, 0.4],
        ],
        0,
        0.72,
        OO,
      ),
      ...chord(
        [
          [50, 0.5],
          [57, 0.5],
          [62, 0.5],
          [66, 0.5],
          [69, 0.5],
        ],
        0.74,
        1.8,
        OO,
      ),
    ],
    harp: [...run([43, 50, 55, 59, 62, 67, 71, 74], 0, 0.085, 1), ...run([50, 57, 62, 66, 69, 74, 78, 81, 86, 90], 0.74, 0.06, 1)],
  },
  // No voices: a shimmer gathers, a beam strikes the floor, and glass rings on.
  light: {
    long: 2.6,
    rise: 0.1,
    fall: 0.2,
    wet: 0.2,
    keep: 0.84,
    bright: 0.7,
    sing: [],
    bells: [
      ...Array.from({ length: 14 }, (_, i) => [[93, 98, 102, 105][(i * 3) % 4], 0.1 + i * 0.03, i * 0.035, 0.3]),
      ...[74, 81, 86, 90, 93].map(n => [n, 0.9, 0.5, 2]),
    ],
    drum: [[3.4, 0.5]],
    wind: [[0.9, 0.46, 0.9, 6500, 400]],
  },
};
const pitch = n => 440 * 2 ** ((n - 69) / 12);
/** The sound of a prayer as samples from -1 to 1. All are equally loud where they are loudest, for a third of a second, as far as a blow on a drum allows it. */
export function prayerWave(sr, id) {
  const S = SCORES[id],
    { singers = 4, spread = 0.0032, vib = 0.005, rise, fall, wet, keep, bright = 0.45 } = S,
    n = Math.round(sr * S.long),
    dry = new Float32Array(n);
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [note, v, at, to, vowel] of S.sing) {
    // One turn of the voice is worked out once and then read again and again. Adding up every overtone for every sample would hold up the fight.
    const f = pitch(note),
      turn = new Float32Array(SIZE + 1);
    for (let k = 1; f * k < Math.min(5000, sr * 0.45); k++) {
      const a = (0.03 + vowel.reduce((s, [c, w, x]) => s + x / (1 + ((f * k - c) / w) ** 2), 0)) / k ** 0.7,
        from = rnd() * TAU;
      for (let i = 0; i <= SIZE; i++) turn[i] += a * Math.sin((TAU * k * i) / SIZE + from);
    }
    const g = (v * 2) / Math.sqrt(singers) / Math.sqrt(turn.reduce((s, x) => s + x * x, 0) / SIZE);
    // No two singers agree quite on the pitch, the moment or the trembling of the voice. That is what makes a choir of them.
    for (let q = 0; q < singers; q++) {
      const off = 1 + ((q - (singers - 1) / 2) * spread + (rnd() - 0.5) * 0.0015),
        rate = 4.7 + rnd() * 1.1,
        late = rnd() * TAU,
        begin = Math.round((at + rnd() * Math.min(0.07, rise / 3)) * sr),
        up = rise * (1 + rnd() * 0.3),
        step = (f * off * SIZE) / sr,
        // The voice grows and trembles slowly, so it is worked out 32 samples at a time, with a straight line between.
        env = i => {
          const left = i / sr - to;
          return g * Math.sin((clamp((i - begin) / sr / up, 0, 1) * Math.PI) / 2) ** 2 * (left > 0 ? Math.exp(-left / fall) : 1);
        };
      let p = rnd() * SIZE,
        e = 0;
      for (let i = begin; i < n && i / sr < to + fall * 8; i += 32) {
        const t = (i - begin) / sr,
          next = env(i + 32),
          grow = (next - e) / 32,
          go = step * (1 + vib * Math.min(1, t / 0.6) * Math.sin(TAU * rate * t + late));
        for (let j = i; j < Math.min(n, i + 32); j++) {
          p += go;
          if (p >= SIZE) p -= SIZE;
          const k = p | 0;
          dry[j] += e * (turn[k] + (turn[k + 1] - turn[k]) * (p - k));
          e += grow;
        }
        e = next;
      }
    }
  }
  /** A pure tone that is struck and dies away: `tau` is how long until a third is left. */
  const struck = (f, v, at, tau) => {
    if (f > sr * 0.45) return;
    const from = Math.round(at * sr),
      c = 2 * Math.cos((TAU * f) / sr),
      less = Math.exp(-1 / (sr * tau));
    let y1 = 0,
      y2 = -Math.sin((TAU * f) / sr),
      s = v;
    for (let i = from; i < n && s > 1e-4; i++) {
      dry[i] += y1 * s * Math.min(1, (i - from) / (sr * 0.003));
      const y = c * y1 - y2;
      y2 = y1;
      y1 = y;
      s *= less;
    }
  };
  for (const [note, v, at] of S.harp || []) {
    struck(pitch(note), v, at, 0.4);
    struck(pitch(note) * 2, v * 0.3, at, 0.15);
  }
  for (const [note, v, at, long] of S.bells || []) for (const [r, a, share] of RING) struck(pitch(note) * r, v * a, at, (long * share) / 3);
  for (const [note, v, at] of S.toll || []) {
    const from = Math.round(at * sr),
      w = bellWave(sr, pitch(note), S.long - at, 0);
    for (let i = 0; i < w.length && from + i < n; i++) dry[from + i] += w[i] * v;
  }
  for (const [v, at] of S.drum || []) {
    const from = Math.round(at * sr);
    let p = 0;
    for (let i = from; i < Math.min(n, from + sr * 0.5); i++) {
      const t = (i - from) / sr;
      p += (TAU * (62 + 90 * Math.exp(-t / 0.03))) / sr;
      dry[i] += v * Math.min(1, t / 0.002) * Math.exp(-t / 0.11) * Math.sin(p);
    }
  }
  for (const [v, at, long, f0, f1] of S.wind || []) {
    const from = Math.round(at * sr),
      len = Math.round(long * sr);
    let l = 0,
      m = 0;
    for (let i = 0; i < len && from + i < n; i++) {
      const k = i / len,
        a = 1 - Math.exp((-TAU * f0 * (f1 / f0) ** k) / sr);
      l += (rnd() * 2 - 1 - l) * a;
      m += (l - m) * a;
      dry[from + i] += v * 2 * m * Math.min(1, k / 0.08) * (1 - k) ** 1.5;
    }
  }
  const out = Float32Array.from(dry);
  for (const [ms, k] of [
    [53.3, 1.02],
    [67.9, 1],
    [83.1, 0.98],
    [101.9, 0.94],
  ]) {
    const d = Math.round((sr * ms) / 1000),
      line = new Float32Array(d);
    let l = 0;
    for (let i = 0; i < n; i++) {
      const y = line[i % d];
      l += (y - l) * bright;
      line[i % d] = dry[i] + l * keep * k;
      out[i] += l * wet;
    }
  }
  let peak = 0;
  const fade = sr * 0.5;
  for (let i = 0; i < n; i++) {
    if (n - i < fade) out[i] *= (n - i) / fade;
    peak = Math.max(peak, Math.abs(out[i]));
  }
  let most = 0;
  for (let a = 0, third = Math.round(sr * 0.3); a < n; a += third) {
    let e = 0;
    for (let i = a; i < Math.min(n, a + third); i++) e += out[i] * out[i];
    most = Math.max(most, Math.sqrt(e / third));
  }
  const g = Math.min(0.95 / peak, 0.24 / most);
  return out.map(x => x * g);
}
