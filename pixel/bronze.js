// A church bell, worked out sample by sample: the clapper, the bright clang of the rim, and the deep hum that is left when the clang is gone.
/** The pitch of the great bells under Vessen, and of the small one that marks something done. */
export const GREAT = 146.8,
  SMALL = 293.7;
/**
 * The parts of a bell, as [times the pitch, loudness, share of the ring]. The third is a minor one and the upper parts are not whole multiples:
 * that is what tells a bell from an organ or a gong. The parts from 2 upwards are the stroke itself. Without them only a soft organ note is left.
 */
const PARTS = [
  [0.5, 0.5, 1],
  [1, 0.5, 0.7],
  [1.2, 0.8, 0.66],
  [1.5, 0.16, 0.4],
  [2, 1, 0.46],
  [2.51, 0.26, 0.26],
  [2.66, 0.2, 0.24],
  [3, 0.7, 0.32],
  [4.1, 0.5, 0.23],
  [5.35, 0.34, 0.17],
  [6.63, 0.22, 0.13],
  [8.02, 0.14, 0.1],
  [9.5, 0.09, 0.08],
  [11.1, 0.06, 0.06],
];
/** The sound as samples from -1 to 1, `long` seconds of it. `air` is how much comes back from the walls around. */
export function bellWave(sr, f = GREAT, long = 8, air = 0.3) {
  const n = Math.round(sr * long),
    w = new Float32Array(n);
  PARTS.forEach(([r, v, share], k) => {
    if (f * r > sr * 0.45) return;
    // No bell is perfectly round, so each part is two tones slightly apart. One is weaker, so that the bell throbs and never falls silent.
    const split = 0.35 + ((k * 0.37) % 0.9);
    for (const [hz, a] of [
      [f * r, v],
      [f * r + split, v * 0.38],
    ]) {
      // A thousandth is left at the end of its share. Half of each part of the stroke dies away four times as fast, which is the clang.
      const slow = Math.exp(-6.9 / (sr * long * share)),
        fast = slow ** 4,
        turn = (Math.PI * 2 * hz) / sr,
        c = 2 * Math.cos(turn),
        from = k * 2.4;
      let y1 = Math.sin(from - turn),
        y2 = Math.sin(from - 2 * turn),
        s = a * (r < 2 ? 0.75 : 0.5),
        q = r < 2 ? 0 : a * 0.5;
      for (let i = 0; i < n && s > 1e-5; i++) {
        const y = c * y1 - y2;
        y2 = y1;
        y1 = y;
        w[i] += y * (s + q);
        s *= slow;
        q *= fast;
      }
    }
  });
  // Iron on bronze: a short knock before the ring has built up.
  let seed = 7,
    low = 0;
  for (let i = 0; i < sr * 0.03; i++) {
    seed = (seed * 16807) % 2147483647;
    low += (seed / 1073741823.5 - 1 - low) * 0.45;
    w[i] = w[i] * Math.min(1, i / (sr * 0.0015)) + low * 0.9 * Math.min(1, i / (sr * 0.0005)) * Math.exp(-i / (sr * 0.006));
  }
  if (air) {
    const dry = Float32Array.from(w);
    for (const [ms, keep] of [
      [67.3, 0.7],
      [89.9, 0.66],
      [113.1, 0.62],
      [149.7, 0.56],
    ]) {
      const d = Math.round((sr * ms) / 1000),
        line = new Float32Array(d);
      let l = 0;
      for (let i = 0; i < n; i++) {
        const y = line[i % d];
        l += (y - l) * 0.4;
        line[i % d] = dry[i] + l * keep;
        w[i] += l * air * 0.5;
      }
    }
  }
  let peak = 0;
  const fade = sr * long * 0.25;
  for (let i = 0; i < n; i++) {
    if (n - i < fade) w[i] *= (n - i) / fade;
    peak = Math.max(peak, Math.abs(w[i]));
  }
  return w.map(x => x / peak);
}
