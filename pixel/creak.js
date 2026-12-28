// The sound of a door in the halls, worked out sample by sample. It knows nothing of the game or the browser, so the tests can measure it.
const TAU = Math.PI * 2;

/** Rings the parts of a thing: `parts` are [pitch, seconds it rings, loudness]. What strikes it is `hits`, and the result is added to `out`. */
function ring(out, hits, sr, parts, gain) {
  for (const [f, t, v] of parts) {
    const r = Math.exp(-1 / (sr * t)),
      a = 2 * r * Math.cos((TAU * f) / sr),
      b = -r * r,
      k = v * gain * Math.sin((TAU * f) / sr);
    let p = 0,
      q = 0;
    for (let i = 0; i < out.length; i++) {
      const y = hits[i] * k + a * p + b * q;
      q = p;
      p = y;
      out[i] += y;
    }
  }
}
/** One blow: a few samples of noise, because a single sharp sample sounds like a click and not like two things meeting. `push` leans it one way, which moves the heavy, low parts. */
function blow(hits, sr, at, v, ms, rnd, push = 0) {
  const n = Math.max(2, ((sr * ms) / 1000) | 0),
    s = (at * sr) | 0;
  for (let i = 0; i < n && s + i < hits.length; i++) hits[s + i] += (v * (rnd() * 2 - 1 + push) * (1 - i / n)) / Math.sqrt(n);
}

// The boards of a door ring at fixed pitches while the hinge under them speeds up and slows down. That is what makes a creak and not a whistle.
const BOARDS = [
  [196, 0.02, 0.4],
  [318, 0.02, 0.65],
  [497, 0.018, 1],
  [742, 0.016, 1.25],
  [1130, 0.013, 1.3],
  [1710, 0.009, 1.1],
  [2480, 0.006, 0.8],
];
const WOOD = [
    [74, 0.07, 1.5],
    [118, 0.06, 1.2],
    [187, 0.04, 0.8],
    [305, 0.025, 0.4],
  ],
  IRON = [
    [870, 0.02, 0.6],
    [1540, 0.022, 0.8],
    [2290, 0.018, 0.7],
    [3370, 0.014, 0.5],
    [4650, 0.009, 0.25],
  ];
const CHAIN = [
  [311, 0.5, 0.5],
  [497, 0.42, 0.4],
  [806, 0.3, 0.25],
  [1290, 0.18, 0.12],
];

/** The door as a run of samples between -1 and 1. `great` is the door of a guardian: lower, slower, and it rings, for it is hung on more iron. */
export function doorWave(sr, great = false, rnd = Math.random) {
  const R = (a, b) => a + rnd() * (b - a),
    low = (great ? 0.66 : 1) * R(0.94, 1.07),
    swing = great ? 1.35 : 0.8,
    start = great ? 0.3 : 0.11,
    end = start + swing,
    n = Math.round(sr * (end + (great ? 1 : 0.75))),
    dry = new Float32Array(n),
    latch = new Float32Array(n),
    hinge = new Float32Array(n),
    thump = new Float32Array(n),
    at = L => L.map(([f, t, v]) => [f * low, t / Math.sqrt(low), v]);
  // The latch lifts and falls back. A great door has a bolt, which takes two blows.
  for (const [t, v] of great
    ? [
        [0.005, 1],
        [0.05, 0.5],
        [0.17, 1.1],
        [0.2, 0.5],
      ]
    : [
        [0.004, 0.8],
        [0.052, 1],
        [0.071, 0.4],
      ]) {
    blow(latch, sr, t * R(0.97, 1.05), v, 1.2, rnd);
    blow(thump, sr, t, v * 0.09, 5, rnd, 0.3);
  }
  // The hinge sticks and slips: single knocks at first, then so close together that they run into a groan, then single knocks again.
  const top = (great ? 62 : 118) * R(0.85, 1.15),
    lean = R(0.35, 0.6);
  for (let t = start; t < end;) {
    const u = (t - start) / swing,
      rise = u < lean ? u / lean : (1 - u) / (1 - lean),
      rate = 16 + (top - 16) * rise ** 1.4 * (1 + 0.12 * Math.sin(u * 17));
    blow(hinge, sr, t, (0.35 + 0.65 * Math.sqrt(rise)) * R(0.55, 1), 0.7, rnd);
    t += (R(0.86, 1.14) * (rnd() < 0.06 ? 1.8 : 1)) / rate;
  }
  // The leaves come to rest against the wall.
  blow(thump, sr, end - 0.03, great ? 0.3 : 0.16, 6, rnd, 0.3);
  blow(hinge, sr, end - 0.02, 0.5, 1, rnd);
  ring(dry, latch, sr, at(IRON), great ? 1.6 : 1.3);
  ring(dry, hinge, sr, at(BOARDS), great ? 1.25 : 1);
  ring(dry, thump, sr, at(WOOD), 1.6);
  if (great) {
    ring(dry, latch, sr, CHAIN, 0.12);
    ring(dry, thump, sr, CHAIN, 0.05);
  }
  // The weight of the leaves moving through the air.
  let a = 0,
    b = 0;
  const slow = 1 - Math.exp((-TAU * 170 * low) / sr);
  for (let i = (start * sr) | 0; i < end * sr; i++) {
    a += (rnd() * 2 - 1 - a) * slow;
    b += (a - b) * slow;
    dry[i] += b * (great ? 0.5 : 0.3) * Math.sin((Math.PI * (i / sr - start)) / swing);
  }
  // Stone all round: echoes that come back duller each time.
  const out = Float32Array.from(dry),
    wet = great ? 0.2 : 0.13;
  for (const [ms, keep] of [
    [29.7, 0.74],
    [37.1, 0.71],
    [41.3, 0.69],
    [53.9, 0.64],
  ]) {
    const d = Math.round((sr * ms) / 1000),
      line = new Float32Array(d);
    let l = 0;
    for (let i = 0; i < n; i++) {
      const y = line[i % d];
      l += (y - l) * 0.42;
      line[i % d] = dry[i] + l * keep;
      out[i] += y * wet;
    }
  }
  let peak = 0;
  const fade = sr * 0.12;
  for (let i = 0; i < n; i++) {
    if (n - i < fade) out[i] *= (n - i) / fade;
    peak = Math.max(peak, Math.abs(out[i]));
  }
  for (let i = 0; i < n; i++) out[i] /= peak;
  return out;
}
