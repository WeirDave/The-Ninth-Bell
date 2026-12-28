// A drop of water that falls into a puddle somewhere in the halls, worked out sample by sample: a tick, the bubble under it, and the stone all round.
const TAU = Math.PI * 2;
/** How far each drop is from the last one in pitch, so that no two in a row are alike. */
export const DROPS = [1, 0.84, 1.17];
/** The sound as samples from -1 to 1. `k` chooses one of `DROPS`. */
export function dropWave(sr, k = 0) {
  const n = Math.round(sr * 2.4),
    dry = new Float32Array(n);
  // What rings in a drop is the air that it takes under water. Its pitch rises a little and is gone at once: a long, wide slide would be a toy pistol.
  for (const [at, f, v, tau] of [
    [0.004, 640, 1, 0.017],
    [0.062, 930, 0.4, 0.011],
    [0.104, 760, 0.16, 0.009],
  ]) {
    let turn = 0;
    const from = Math.round(at * sr);
    for (let i = 0; i < sr * 0.14; i++) {
      const t = i / sr;
      turn += (f * DROPS[k] * (1 + 0.22 * (1 - Math.exp(-t / 0.03)))) / sr;
      dry[from + i] += v * Math.min(1, t / 0.0012) * Math.exp(-t / tau) * Math.sin(TAU * turn);
    }
  }
  for (let i = 0; i < sr * 0.004; i++) dry[i] += 0.12 * Math.sin(i * i * 12.9898) * (1 - i / (sr * 0.004));
  // Down the hall and back: a few echoes that can be told apart, each quieter and duller than the one before.
  const heard = Float32Array.from(dry);
  let far = dry;
  for (const [ms, v] of [
    [170, 0.42],
    [205, 0.6],
    [240, 0.58],
    [285, 0.55],
  ]) {
    const d = Math.round((sr * ms) / 1000),
      next = new Float32Array(n);
    let l = 0;
    for (let i = d; i < n; i++) {
      l += (far[i - d] - l) * 0.3;
      next[i] = l * v;
      heard[i] += next[i];
    }
    far = next;
  }
  // And the murmur of the vaults between them.
  const out = Float32Array.from(heard);
  for (const [ms, keep] of [
    [43.1, 0.86],
    [53.3, 0.84],
    [61.7, 0.82],
    [71.9, 0.8],
  ]) {
    const d = Math.round((sr * ms) / 1000),
      line = new Float32Array(d);
    let l = 0;
    for (let i = 0; i < n; i++) {
      const y = line[i % d];
      l += (y - l) * 0.5;
      line[i % d] = heard[i] + l * keep;
      out[i] += y * 0.07;
    }
  }
  let peak = 0;
  const fade = sr * 0.3;
  for (let i = 0; i < n; i++) {
    if (n - i < fade) out[i] *= (n - i) / fade;
    peak = Math.max(peak, Math.abs(out[i]));
  }
  return out.map(v => v / peak);
}
