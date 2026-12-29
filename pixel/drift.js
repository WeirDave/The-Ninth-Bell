// The music for walking about, the same in both versions: slow, low notes that swell and fade, and now and then a few plucked strings. It is not
// written out but made up as it goes, so it never comes round again. This file decides what is played. music.js and src/audio.js play it.

/** For each kind of place: the lowest note in hertz, the notes that fit over it in half steps, the seconds between two low notes, how often strings are plucked, and how loud the low notes are. */
export const MODE = {
  title: { r: 98, s: [0, 2, 3, 7, 8, 12, 14, 15], d: 5.5, pl: 0.55, dr: 0.5 },
  town: { r: 98, s: [0, 2, 3, 5, 7, 10, 12, 14, 15], d: 4.6, pl: 0.75, dr: 0.42 },
  crypt: { r: 73.4, s: [0, 1, 3, 7, 8, 12, 13, 15], d: 7, pl: 0.34, dr: 0.8 },
  bone: { r: 69.3, s: [0, 1, 3, 5, 8, 12, 13, 15], d: 7.5, pl: 0.3, dr: 0.8 },
  cave: { r: 65.4, s: [0, 2, 3, 6, 7, 12, 14, 18], d: 8, pl: 0.28, dr: 0.85 },
  foundry: { r: 61.7, s: [0, 1, 4, 7, 8, 12, 13, 16], d: 5, pl: 0.32, dr: 1.0 },
  bell: { r: 55, s: [0, 1, 6, 7, 12, 13, 18, 19], d: 4.2, pl: 0.4, dr: 1.1 },
};
/** Seconds from one beat to the next. */
export const beatOf = M => M.d / 4;
const at = (M, i) => M.r * 2 ** (M.s[i] / 12);
/** The low notes that begin on a beat, as [hertz, loudness, seconds]. */
export function lows(M, beat, rnd = Math.random) {
  if (beat % 4) return [];
  const L = [
    [M.r, 0.13 * M.dr, M.d * 1.9],
    [at(M, [3, 4, 2, 4][(beat / 4) % 4]) * (rnd() < 0.3 ? 0.5 : 1), 0.055 * M.dr, M.d * 1.7],
  ];
  if (rnd() < 0.4) L.push([at(M, 5 + Math.floor(rnd() * 3)), 0.022, M.d * 1.5]);
  return L;
}
/** The strings that are plucked on a beat, if any, as [hertz, loudness, seconds after the beat]. */
export function plucks(M, rnd = Math.random) {
  if (rnd() >= M.pl) return [];
  const n = 1 + Math.floor(rnd() * 3),
    L = [];
  let i = Math.floor(rnd() * M.s.length);
  for (let k = 0; k < n; k++) {
    L.push([at(M, i) * 2, 0.12 + rnd() * 0.12, (k * M.d) / 8 + rnd() * 0.03]);
    i = Math.max(0, Math.min(M.s.length - 1, i + Math.floor(rnd() * 3) - 1));
  }
  return L;
}
/** A plucked string of three seconds: a burst of noise that goes round and round and loses its edge. */
export function pluckWave(rate, f, rnd = Math.random) {
  const n = Math.round(rate / f),
    d = new Float32Array(Math.floor(rate * 3));
  let l = 0;
  for (let i = 0; i < n; i++) {
    l = l * 0.55 + (rnd() * 2 - 1) * 0.45;
    d[i] = l;
  }
  for (let i = n; i < d.length; i++) d[i] = (d[i - n] + d[i - n + 1]) * 0.5 * 0.9965;
  return d;
}
/** The echo of the halls, `secs` long, for one ear. It gets darker as it fades. */
export function echoWave(rate, secs = 3.4, rnd = Math.random) {
  const d = new Float32Array(Math.floor(rate * secs));
  let l = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / d.length;
    l += (rnd() * 2 - 1 - l) * (0.55 - t * 0.42);
    d[i] = l * (1 - t) ** 3.2;
  }
  return d;
}
/** One low note: two saws a little out of tune, behind a filter that opens and closes with it. `edge` lets more through, as when enemies are near. */
export function swell(A, [f, v, d], t, to, { edge = 0, rnd = Math.random } = {}) {
  for (const k of [-4, 5]) {
    const s = A.createOscillator(),
      lp = A.createBiquadFilter(),
      g = A.createGain();
    s.type = 'sawtooth';
    s.frequency.value = f;
    s.detune.value = k - 2 + rnd() * 4;
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(f * 1.6, t);
    lp.frequency.linearRampToValueAtTime(f * (3.2 + edge * 3), t + d * 0.5);
    lp.frequency.linearRampToValueAtTime(f * 1.4, t + d);
    g.gain.value = 0;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + d * 0.4);
    g.gain.linearRampToValueAtTime(0.0001, t + d);
    s.connect(lp).connect(g).connect(to);
    s.start(t);
    s.stop(t + d + 0.1);
  }
}
