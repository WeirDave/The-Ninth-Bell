// The sound of a door in the halls, worked out sample by sample. It knows nothing of the game or the browser, so the tests can measure it.
const TAU = Math.PI * 2;

/** Rings the parts of a thing: `parts` are [pitch, seconds it rings, loudness]. What strikes it is `hits`, and the result is added to `out`. */
function ring(out, hits, sr, parts, gain) {
  for (const [f, t, v] of parts) {
    const r = Math.exp(-1 / (sr * t)), a = 2 * r * Math.cos(TAU * f / sr), b = -r * r, k = v * gain * Math.sin(TAU * f / sr); let p = 0, q = 0;
    for (let i = 0; i < out.length; i++) { const y = hits[i] * k + a * p + b * q; q = p; p = y; out[i] += y; }
  }
}
/** One blow: a few samples of noise, because a single sharp sample sounds like a click and not like two things meeting. `push` leans it one way, which moves the heavy, low parts. */
function blow(hits, sr, at, v, ms, rnd, push = 0) { const n = Math.max(2, sr * ms / 1000 | 0), s = at * sr | 0; for (let i = 0; i < n && s + i < hits.length; i++) hits[s + i] += v * (rnd() * 2 - 1 + push) * (1 - i / n) / Math.sqrt(n); }

// The boards of a door ring at fixed pitches while the hinge under them speeds up and slows down. That is what makes a creak and not a whistle.
const BOARDS = [[196, .02, .4], [318, .02, .65], [497, .018, 1], [742, .016, 1.25], [1130, .013, 1.3], [1710, .009, 1.1], [2480, .006, .8]];
const WOOD = [[74, .07, 1.5], [118, .06, 1.2], [187, .04, .8], [305, .025, .4]], IRON = [[870, .02, .6], [1540, .022, .8], [2290, .018, .7], [3370, .014, .5], [4650, .009, .25]];
const CHAIN = [[311, .5, .5], [497, .42, .4], [806, .3, .25], [1290, .18, .12]];

/** The door as a run of samples between -1 and 1. `great` is the door of a guardian: lower, slower, and it rings, for it is hung on more iron. */
export function doorWave(sr, great = false, rnd = Math.random) {
  const R = (a, b) => a + rnd() * (b - a), low = (great ? .66 : 1) * R(.94, 1.07), swing = great ? 1.35 : .8, start = great ? .3 : .11, end = start + swing,
    n = Math.round(sr * (end + (great ? 1 : .75))), dry = new Float32Array(n), latch = new Float32Array(n), hinge = new Float32Array(n), thump = new Float32Array(n), at = L => L.map(([f, t, v]) => [f * low, t / Math.sqrt(low), v]);
  // The latch lifts and falls back. A great door has a bolt, which takes two blows.
  for (const [t, v] of great ? [[.005, 1], [.05, .5], [.17, 1.1], [.2, .5]] : [[.004, .8], [.052, 1], [.071, .4]]) { blow(latch, sr, t * R(.97, 1.05), v, 1.2, rnd); blow(thump, sr, t, v * .09, 5, rnd, .3); }
  // The hinge sticks and slips: single knocks at first, then so close together that they run into a groan, then single knocks again.
  const top = (great ? 62 : 118) * R(.85, 1.15), lean = R(.35, .6);
  for (let t = start; t < end;) {
    const u = (t - start) / swing, rise = u < lean ? u / lean : (1 - u) / (1 - lean), rate = 16 + (top - 16) * rise ** 1.4 * (1 + .12 * Math.sin(u * 17));
    blow(hinge, sr, t, (.35 + .65 * Math.sqrt(rise)) * R(.55, 1), .7, rnd); t += R(.86, 1.14) * (rnd() < .06 ? 1.8 : 1) / rate;
  }
  // The leaves come to rest against the wall.
  blow(thump, sr, end - .03, great ? .3 : .16, 6, rnd, .3); blow(hinge, sr, end - .02, .5, 1, rnd);
  ring(dry, latch, sr, at(IRON), great ? 1.6 : 1.3); ring(dry, hinge, sr, at(BOARDS), great ? 1.25 : 1); ring(dry, thump, sr, at(WOOD), 1.6); if (great) { ring(dry, latch, sr, CHAIN, .12); ring(dry, thump, sr, CHAIN, .05); }
  // The weight of the leaves moving through the air.
  let a = 0, b = 0; const slow = 1 - Math.exp(-TAU * 170 * low / sr);
  for (let i = start * sr | 0; i < end * sr; i++) { a += (rnd() * 2 - 1 - a) * slow; b += (a - b) * slow; dry[i] += b * (great ? .5 : .3) * Math.sin(Math.PI * (i / sr - start) / swing); }
  // Stone all round: echoes that come back duller each time.
  const out = Float32Array.from(dry), wet = great ? .2 : .13;
  for (const [ms, keep] of [[29.7, .74], [37.1, .71], [41.3, .69], [53.9, .64]]) { const d = Math.round(sr * ms / 1000), line = new Float32Array(d); let l = 0; for (let i = 0; i < n; i++) { const y = line[i % d]; l += (y - l) * .42; line[i % d] = dry[i] + l * keep; out[i] += y * wet; } }
  let peak = 0; const fade = sr * .12; for (let i = 0; i < n; i++) { if (n - i < fade) out[i] *= (n - i) / fade; peak = Math.max(peak, Math.abs(out[i])); }
  for (let i = 0; i < n; i++) out[i] /= peak; return out;
}
