// The sound of a lock that is solved, worked out sample by sample: each tumbler catches with a note of its own, and the bolt opens on the chord of a harp.
// It knows nothing of the game or the browser, so the tests can measure it.
import { IRON, STEEL, TOP, bench, like, loudness } from './cunning.js';
const { PI, sin, cos, exp, abs, max, min, round } = Math;

/** Seconds from one tumbler to the next, and from the last one to the bolt. */
const EACH = 0.15,
  LAST = 0.27,
  FIRST = 0.01;
/** When each of `n` tumblers catches. */
export const catches = n => Array.from({ length: n }, (_, i) => FIRST + i * EACH);
/** When the bolt strikes home. */
export const boltAt = n => FIRST + (n - 1) * EACH + LAST;
/** The notes of the tumblers and of the harp, in half steps. The music of a lock is in A minor, and this is A major. */
export const RUN = [0, 4, 7, 12, 16];
const CHORD = [0, 4, 7, 12, 16, 19, 24],
  /** How loud the loudest moment is. */
  LOUD = 0.075;
/** The pitch of a note, `up` half steps above the A below middle C. */
export const noteOf = up => 220 * 2 ** (up / 12);

/** A note that dies away. `parts` are [times the pitch, seconds until a tenth is left, loudness]. */
function ring(w, sr, at, f, v, parts) {
  const from = round(at * sr);
  for (const [r, t, q] of parts) {
    if (f * r > sr * 0.45) continue;
    const turn = (2 * PI * f * r) / sr,
      c = 2 * cos(turn),
      keep = exp(-2.3 / sr / t),
      n = min(w.length - from, round(t * 3 * sr));
    let y1 = sin(-turn),
      y2 = sin(-2 * turn),
      a = v * q;
    for (let i = 0; i < n; i++) {
      const y = c * y1 - y2;
      y2 = y1;
      y1 = y;
      w[from + i] += y * a * min(1, i / (sr * 0.002), (n - i) / 60);
      a *= keep;
    }
  }
}
const harp = t => [1, 2, 3, 4, 5, 6, 7].map(h => [h, t / h ** 0.8, 0.85 / h ** 1.35]),
  bell = t => [
    [1, t, 0.85],
    [2, t * 0.6, 0.34],
    [2.76, t * 0.4, 0.25],
    [5.4, t * 0.15, 0.13],
  ];
/** A tumbler lifts and catches. Each is a little higher than the last. */
function tumbler(k, at, i) {
  k.click(at, 0.33, 3200, 3);
  k.ring(at, 0.33, like(IRON, 0.8 + i * 0.09, 1.3), 0.01);
  k.ring(at, 0.1, like(STEEL, 0.7 + i * 0.08, 0.5), 0.01);
  k.thump(at, 210, 120, 0.05, 0.19);
}
/** The iron bolt is drawn back and strikes home. */
function bolt(k, at) {
  k.scrape(at - 0.1, 0.1, 900, 0.15, { rate: 170, slide: 1.5 });
  k.air(at - 0.1, 0.1, 700, 1500, 0.19, { q: 1.5, rise: 0.08 });
  k.click(at, 0.83, 2300, 5);
  k.thump(at, 135, 46, 0.3, 0.98);
  k.ring(at, 0.53, like(IRON, 0.5, 3), 0.02);
  k.ring(
    at,
    0.3,
    [
      [196, 0.3, 1],
      [331, 0.24, 0.8],
      [587, 0.2, 0.5],
      [1240, 0.12, 0.3],
    ],
    0.01,
  );
  k.ring(at + 0.055, 0.21, IRON, 0.05);
}
/** The halls answer for longer than a small room does. */
function halls(w, sr) {
  const dry = Float32Array.from(w);
  for (const [ms, keep] of [
    [53.3, 0.72],
    [67.9, 0.69],
    [83.1, 0.66],
    [101.7, 0.62],
  ]) {
    const d = round((sr * ms) / 1000),
      line = new Float32Array(d);
    let l = 0;
    for (let i = 0; i < w.length; i++) {
      l += (line[i % d] - l) * 0.4;
      line[i % d] = dry[i] + l * keep;
      w[i] += l * 0.16;
    }
  }
}
/** The whole sound for a lock with `n` dials, `up` half steps higher or lower, as loud as it is to be played. */
export function solvedWave(sr, n, up = 0, rnd = Math.random) {
  const k = bench(sr, boltAt(n) + 2.3, rnd),
    w = k.out,
    at = boltAt(n);
  k.wet = 0.08;
  for (const [i, t] of catches(n).entries()) {
    tumbler(k, t, i);
    ring(w, sr, t, noteOf(up + 12 + RUN[i]), 0.42, harp(0.7));
    ring(w, sr, t, noteOf(up + 24 + RUN[i]), 0.1, bell(0.4));
  }
  bolt(k, at);
  ring(w, sr, at, noteOf(up - 12), 0.5, harp(1.6));
  for (const [i, c] of CHORD.entries()) ring(w, sr, at + 0.02 + i * 0.028, noteOf(up + 12 + c), 0.3, harp(1.5));
  ring(w, sr, at + 0.2, noteOf(up + 48), 0.12, bell(1.2));
  k.room();
  halls(w, sr);
  let top = 0;
  for (let i = 0; i < w.length; i++) {
    w[i] *= min(1, (w.length - 1 - i) / (w.length * 0.25));
    top = max(top, abs(w[i]));
  }
  const g = min(LOUD / loudness(w, sr), TOP / top);
  return w.map(x => x * g);
}
