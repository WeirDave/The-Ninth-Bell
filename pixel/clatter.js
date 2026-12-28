// Dice worked out sample by sample. In the hand they click against each other, dry and high. On the table the wood answers, lower and a little longer.
const { PI, sin, exp, abs, max, min, floor } = Math;

/** Notes that are struck together and die away: each as [pitch, loudness, seconds until a tenth is left]. `grit` is the scrape in the first moment. */
function struck(sr, long, notes, grit, rnd) {
  const n = floor(sr * long),
    w = new Float32Array(n);
  for (const [f, v, t] of notes) {
    const p = f * (0.94 + rnd() * 0.12) * 2 * PI,
      a = v * (0.35 + rnd() * 0.65),
      ph = rnd() * 2 * PI;
    for (let i = 0; i < n; i++) w[i] += a * sin((p * i) / sr + ph) * exp((-2.3 * i) / sr / t);
  }
  let was = 0;
  for (let i = 0; i < min(n, sr * 0.006); i++) {
    const q = rnd() * 2 - 1;
    w[i] += grit * (q - was) * exp((-2.3 * i) / sr / 0.002);
    was = q;
  }
  // The first moment comes up from nothing and the last goes down to it, because a jump is heard as a crackle.
  const up = max(1, floor(sr * 0.0003)),
    off = floor(n * 0.1);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    w[i] *= min(1, i / up, (n - 1 - i) / off);
    peak = max(peak, abs(w[i]));
  }
  for (let i = 0; i < n; i++) w[i] /= peak;
  return w;
}
/** Two dice that touch in the hand. */
export const clickWave = (sr, rnd = Math.random) =>
  struck(
    sr,
    0.03,
    [
      [3800, 0.5, 0.005],
      [5300, 0.7, 0.004],
      [6500, 1, 0.004],
      [7400, 0.8, 0.004],
    ],
    0.2,
    rnd,
  );
/** A die that strikes a wooden table. */
export const strikeWave = (sr, rnd = Math.random) =>
  struck(
    sr,
    0.07,
    [
      [250, 0.4, 0.03],
      [725, 0.35, 0.02],
      [1275, 0.5, 0.016],
      [1525, 0.8, 0.018],
      [1825, 0.8, 0.018],
      [2340, 0.9, 0.016],
      [2640, 0.8, 0.014],
      [3440, 0.75, 0.012],
      [3850, 0.65, 0.01],
    ],
    0.35,
    rnd,
  );
/** When dice click while they are shaken in the hand, as [seconds, loudness]: never evenly. One die alone has nothing to click against. */
export function shaken(rnd = Math.random) {
  const L = [];
  for (let t = 0; t < 0.23; t += 0.014 + rnd() ** 1.6 * 0.05) L.push([t, 0.25 + rnd() ** 1.5 * 0.75]);
  return L;
}
/**
 * When a die that is thrown strikes the table until it lies still, `long` seconds later, as [seconds, loudness]. The first bounces are loud and far apart. Then they
 * come closer together and grow faint, until the die only rolls from one side to the next.
 */
export function thrown(long = 0.55, rnd = Math.random) {
  const L = [];
  let gap = 0.09 * min(1.3, (long / 0.55) ** 0.5);
  for (let t = 0; t < long; t += gap * (0.8 + rnd() * 0.4), gap = max(0.018, gap * 0.88)) {
    const left = 1 - t / long;
    L.push([t, max(0.1, min(1, left * 1.25) * (left > 0.65 ? 0.9 + rnd() * 0.1 : 0.45 + rnd() * 0.55))]);
  }
  return L;
}
