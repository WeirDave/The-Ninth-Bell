// The call to arms before a fight, a snare drum and a bugle, worked out sample by sample. It knows nothing of the game or the browser, so the tests can measure it.
const TAU = Math.PI * 2;

/** The notes of the bugle as [begins, seconds, pitch, loudness]. A bugle has no valves, so only these can be blown. The key is that of the music of a fight, which is already playing. */
export const CALL = [
  [0.3, 0.11, 246.9, 0.75],
  [0.42, 0.11, 329.6, 0.8],
  [0.54, 0.11, 493.9, 0.85],
  [0.66, 0.25, 659.3, 1],
  [0.94, 0.11, 493.9, 0.85],
  [1.06, 0.5, 659.3, 1],
];
/** The strokes of the drum as [when, loudness]: a short roll that swells, and then one stroke under each of the long notes. */
export const STROKES = [...Array.from({ length: 8 }, (_, i) => [i * 0.037, 0.25 + i * 0.07]), [0.3, 1], [0.66, 0.8], [1.06, 1]];

function blow(w, sr, [at, long, f, v]) {
  const from = Math.round(at * sr),
    n = Math.round((long + 0.09) * sr);
  let turn = 0;
  for (let i = 0; i < n && from + i < w.length; i++) {
    const t = i / sr,
      on = 1 - Math.exp(-t / 0.012),
      off = t < long ? 1 : Math.exp(-(t - long) / 0.018),
      // Brass is bright only while it is blown hard: the high parts come after the low ones, and go before them.
      bright = 0.82 * (1 - Math.exp(-t / 0.025)) * (0.86 + 0.14 * Math.exp(-t / 0.15)) * off ** 0.3;
    // The lips slide up to the note.
    turn += (TAU * f * (1 - 0.03 * Math.exp(-t / 0.012))) / sr;
    let y = 0;
    for (let k = 1, a = 1; k <= 12 && f * k < sr * 0.45; k++, a *= bright) y += a * Math.sin(k * turn);
    w[from + i] += y * v * on * off * 0.3;
  }
}
function stroke(w, sr, [at, v], rnd) {
  const from = Math.round(at * sr),
    n = Math.round(0.2 * sr);
  let last = 0;
  for (let i = 0; i < n && from + i < w.length; i++) {
    const t = i / sr,
      r = rnd() * 2 - 1,
      // The wires under the drum rattle high up. The skin itself is short, and too high to be a thud.
      wires = (r - last) * 0.4 * Math.exp(-t * 26),
      skin = (Math.sin(TAU * 210 * t) + 0.6 * Math.sin(TAU * 335 * t)) * 0.3 * Math.exp(-t * 45);
    last = r;
    w[from + i] += (wires + skin) * v * 0.7 * Math.min(1, t / 0.001, (n - i) / (0.02 * sr));
  }
}
/** The whole call, from silence to silence, with its loudest sample at 1. */
export function musterWave(sr, rnd = Math.random) {
  const w = new Float32Array(Math.round(sr * 1.9));
  for (const q of STROKES) stroke(w, sr, q, rnd);
  for (const q of CALL) blow(w, sr, q);
  // One echo from the stone, duller than the call.
  const d = Math.round(sr * 0.13);
  let l = 0;
  for (let i = d; i < w.length; i++) {
    l += (w[i - d] - l) * 0.35;
    w[i] += l * 0.22;
  }
  const fade = sr * 0.15;
  let top = 0;
  for (let i = 0; i < w.length; i++) {
    if (w.length - i < fade) w[i] *= (w.length - 1 - i) / fade;
    top = Math.max(top, Math.abs(w[i]));
  }
  for (let i = 0; i < w.length; i++) w[i] /= top;
  return w;
}
