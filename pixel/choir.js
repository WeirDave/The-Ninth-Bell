// A small choir that sings one soft "ah", worked out sample by sample.
const TAU = Math.PI * 2;
/** The chord, as [pitch, loudness, when it comes in]. It is D major, so that it agrees with the bells, and opens upwards. */
export const CHORD = [
  [146.8, 0.5, 0],
  [220, 0.6, 0],
  [293.7, 0.9, 0.05],
  [440, 0.8, 0.16],
  [587.3, 0.7, 0.3],
  [740, 0.45, 0.45],
];
/** What the mouth lets through when it sings "ah", as [pitch, width, loudness]. Without these an organ is heard and no voices. */
const AH = [
  [780, 170, 1],
  [1180, 200, 0.55],
  [2850, 380, 0.16],
];
const mouth = f => 0.05 + AH.reduce((s, [at, wide, v]) => s + v / (1 + ((f - at) / wide) ** 2), 0);
const SINGERS = 4,
  SIZE = 2048;
/** The sound as samples from -1 to 1, `long` seconds of it with the echo of the vault. */
export function choirWave(sr, long = 3.2) {
  const n = Math.round(sr * long),
    dry = new Float32Array(n);
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [f, v, at] of CHORD) {
    // One turn of the voice is worked out once and then read again and again. Adding up every overtone for every sample would hold up the fight.
    const turn = new Float32Array(SIZE + 1);
    for (let k = 1; f * k < Math.min(5000, sr * 0.45); k++) {
      const a = mouth(f * k) / k ** 0.7,
        from = rnd() * TAU;
      for (let i = 0; i <= SIZE; i++) turn[i] += a * Math.sin((TAU * k * i) / SIZE + from);
    }
    const size = Math.sqrt(turn.reduce((s, x) => s + x * x, 0) / SIZE);
    // No two singers agree quite on the pitch, the moment or the trembling of the voice. That is what makes a choir of them.
    for (let q = 0; q < SINGERS; q++) {
      const off = 1 + ((q - (SINGERS - 1) / 2) * 0.0032 + (rnd() - 0.5) * 0.0015),
        rate = 4.7 + rnd() * 1.1,
        late = rnd() * TAU,
        begin = Math.round((at + rnd() * 0.07) * sr),
        rise = 0.28 + rnd() * 0.1,
        stop = long * 0.5,
        step = (f * off * SIZE) / sr,
        g = v / size;
      let p = rnd() * SIZE;
      for (let i = begin; i < n; i++) {
        const t = (i - begin) / sr,
          left = i / sr - stop,
          env = Math.sin((Math.min(1, t / rise) * Math.PI) / 2) ** 2 * (left > 0 ? Math.exp(-left / 0.28) : 1);
        p += step * (1 + 0.005 * Math.min(1, t / 0.6) * Math.sin(TAU * rate * t + late));
        if (p >= SIZE) p -= SIZE;
        const j = p | 0;
        dry[i] += g * env * (turn[j] + (turn[j + 1] - turn[j]) * (p - j));
      }
    }
  }
  const out = Float32Array.from(dry);
  for (const [ms, keep] of [
    [53.3, 0.86],
    [67.9, 0.84],
    [83.1, 0.82],
    [101.9, 0.79],
  ]) {
    const d = Math.round((sr * ms) / 1000),
      line = new Float32Array(d);
    let l = 0;
    for (let i = 0; i < n; i++) {
      const y = line[i % d];
      l += (y - l) * 0.45;
      line[i % d] = dry[i] + l * keep;
      out[i] += l * 0.16;
    }
  }
  let peak = 0;
  const fade = sr * 0.6;
  for (let i = 0; i < n; i++) {
    if (n - i < fade) out[i] *= (n - i) / fade;
    peak = Math.max(peak, Math.abs(out[i]));
  }
  return out.map(x => x / peak);
}
