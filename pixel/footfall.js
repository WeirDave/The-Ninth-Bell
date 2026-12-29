// Footsteps, worked out sample by sample. Nothing here knows the game or the browser, so the tests can measure it.
const TAU = Math.PI * 2;
const between = (rnd, a, b) => a + rnd() * (b - a);

/** Noise between two pitches that swells for `up` seconds from `at` and then dies away, a third left after each `tau`. */
function rush(out, sr, rnd, { at = 0, v, low, high, up = 0.002, tau }) {
  const from = Math.round(at * sr),
    n = Math.min(out.length - from, Math.round((up + tau * 7) * sr)),
    a = 1 - Math.exp((-TAU * high) / sr),
    b = 1 - Math.exp((-TAU * low) / sr),
    w = new Float32Array(Math.max(0, n));
  let p = 0,
    q = 0,
    s = 0,
    e = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    p += (rnd() * 2 - 1 - p) * a;
    q += (p - q) * a;
    s += (q - s) * b;
    w[i] = q - s;
    e += w[i] * w[i];
    w[i] *= (t < up ? t / up : Math.exp(-(t - up) / tau)) * Math.min(1, (n - i) / (0.003 * sr));
  }
  // The same loudness whatever the filters leave over.
  const k = v / (Math.sqrt(e / Math.max(1, n)) || 1) / 3;
  for (let i = 0; i < n; i++) out[from + i] += w[i] * k;
}
/** One part that rings: a pitch that dies away. `slide` is how far it moves, as a part of itself. */
function ping(out, sr, at, f, v, tau, up = 0.001, slide = 0) {
  const from = Math.round(at * sr),
    n = Math.min(out.length - from, Math.round((up + tau * 7) * sr));
  let turn = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    turn += (f * (1 + slide * (1 - Math.exp(-t / tau)))) / sr;
    out[from + i] += v * Math.min(1, t / up) * Math.exp(-t / tau) * Math.sin(TAU * turn);
  }
}

/** A boot: the heel comes down, then the sole rolls after it. `weight` is how deep and heavy it is, `hard` how much the heel knocks, `grit` the dust under it. */
function boot(out, sr, rnd, { at = 0, v = 1, weight = 1, hard = 0.5, grit = 0.3, roll = 0.06 }) {
  const R = (a, b) => between(rnd, a, b),
    f = R(82, 104) / weight ** 0.5;
  ping(out, sr, at, f, 0.62 * v * weight, 0.026, 0.004, -0.25);
  ping(out, sr, at, f * R(2.1, 2.5), 0.2 * v, 0.014, 0.002, -0.15);
  rush(out, sr, rnd, { at, v: 0.62 * v, low: 160, high: R(620, 820), up: 0.003, tau: 0.017 });
  rush(out, sr, rnd, { at, v: 0.3 * v * hard, low: 700, high: 2300, up: 0.001, tau: 0.006 });
  const then = at + roll * R(0.85, 1.2);
  rush(out, sr, rnd, { at: then, v: 0.36 * v, low: 220, high: R(800, 1100), up: 0.012, tau: 0.02 });
  rush(out, sr, rnd, { at: then + 0.004, v: 0.16 * v * grit * R(0.5, 1.3), low: 1500, high: 4200, up: 0.016, tau: 0.022 });
}
const room = (sr, s) => new Float32Array(Math.round(sr * s));

/** Soft leather on stone. */
function leather(sr, rnd = Math.random) {
  const w = room(sr, 0.26);
  boot(w, sr, rnd, { weight: 0.8, hard: 0.25, grit: 0.55 });
  return w;
}
/** The bars of a grate ring under the boot. */
function grate(sr, rnd = Math.random) {
  const w = room(sr, 0.5),
    R = (a, b) => between(rnd, a, b),
    k = R(0.96, 1.04);
  boot(w, sr, rnd, { weight: 0.8, hard: 0.5, grit: 0.1 });
  for (const [f, v, t] of [
    [233, 0.12, 0.06],
    [411, 0.1, 0.07],
    [698, 0.08, 0.06],
    [1163, 0.05, 0.045],
    [1874, 0.028, 0.03],
  ])
    ping(w, sr, 0.002, f * k, v * R(0.6, 1.1), t, 0.002);
  return w;
}
/** Shallow water: it is pushed aside, falls back, and a few bubbles rise. */
function water(sr, rnd = Math.random) {
  const w = room(sr, 0.5),
    R = (a, b) => between(rnd, a, b);
  ping(w, sr, 0, R(88, 104), 0.2, 0.03, 0.006, -0.2);
  rush(w, sr, rnd, { at: 0, v: 0.5, low: 260, high: R(900, 1200), up: 0.012, tau: 0.04 });
  rush(w, sr, rnd, { at: 0.035, v: 0.34, low: 700, high: R(2200, 2900), up: 0.03, tau: 0.05 });
  for (let i = 0; i < 4; i++) ping(w, sr, R(0.05, 0.24), R(420, 980), R(0.03, 0.08), R(0.01, 0.018), 0.002, 0.3);
  return w;
}
/** What can be underfoot, each as [how it is worked out, how loud it is played]. Steps are heard all the time, so they are among the quietest sounds of the game. */
export const FLOORS = {
  stone: [leather, 0.175],
  grate: [grate, 0.175],
  wet: [water, 0.105],
};
/** One step on this floor, as samples from -1 to 1. */
export const stepWave = (sr, floor = 'stone', rnd = Math.random) => FLOORS[floor][0](sr, rnd);
