// All sound is synthesised: a reverberant bus, one-shot effects, ambience and a slow generative score.
import { bellWave, GREAT } from '../pixel/bronze.js';
import { dropWave, DROPS } from '../pixel/drip.js';
import { RATE, bandWave } from '../pixel/band.js';
import { TUNES, PLAYERS, hz, score } from '../pixel/music.js';
import { MODE, beatOf, lows, plucks, pluckWave, echoWave, swell } from '../pixel/drift.js';
let ac,
  master,
  sfx,
  mus,
  walk,
  walkM,
  amb,
  verb,
  verbM,
  noiseB,
  on = false;
let silent = false;
const vol = { master: 0.8, sfx: 0.9, music: 0.6 };
const R = (a, b) => a + Math.random() * (b - a),
  now = () => ac.currentTime;
export function initAudio() {
  // volume comes last, so the compressor cannot undo it
  if (on) {
    ac.resume?.();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  on = true;
  globalThis.document?.addEventListener?.('visibilitychange', () => (document.hidden ? ac.suspend?.() : ac.resume?.()));
  master = ac.createGain();
  const cp = ac.createDynamicsCompressor();
  cp.threshold.value = -16;
  cp.ratio.value = 4;
  cp.connect(master).connect(ac.destination);
  // Each reverb feeds back into its own bus, so a slider at zero silences the echo as well.
  sfx = ac.createGain();
  mus = ac.createGain();
  amb = ac.createGain();
  for (const g of [sfx, mus, amb]) g.connect(cp);
  verb = ac.createConvolver();
  verbM = ac.createConvolver();
  const ears = [echoWave(ac.sampleRate), echoWave(ac.sampleRate)],
    ir = ac.createBuffer(2, ears[0].length, ac.sampleRate);
  ears.forEach((w, c) => ir.getChannelData(c).set(w));
  for (const [v, bus, k] of [
    [verb, sfx, 0.95],
    [verbM, mus, 2.5],
  ]) {
    v.buffer = ir;
    const vg = ac.createGain();
    vg.gain.value = k;
    v.connect(vg).connect(bus);
  }
  // The score has a volume of its own in front of the music, so that it can step back while a tune is played.
  walk = ac.createGain();
  walkM = ac.createGain();
  walk.connect(mus);
  walkM.connect(verbM);
  noiseB = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noiseB.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  setVol({});
  tick();
}
// squared, because hearing is not linear
export function setVol(v) {
  Object.assign(vol, v);
  if (!on) return;
  const k = x => x * x;
  master.gain.value = silent ? 0 : k(vol.master) * 1.1;
  sfx.gain.value = k(vol.sfx) * 1.1;
  mus.gain.value = k(vol.music) * 0.92;
  amb.gain.value = k(vol.sfx) * 0.55;
}
export const getVol = () => ({ ...vol });
/** Everything silent, whatever the volumes say. They come back as they were. */
export function mute(v) {
  silent = !!v;
  setVol({});
}
function out(g, wet = 0.25, bus = sfx) {
  g.connect(bus);
  if (wet) {
    const w = ac.createGain();
    w.gain.value = wet;
    g.connect(w);
    w.connect(bus === mus ? verbM : bus === walk ? walkM : verb);
  }
}
function env(a, d, peak, t = now(), hold = 0) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.setValueAtTime(peak, t + a + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + d);
  return g;
}
function tone(type, f0, f1, a, d, peak, o = {}) {
  const t = now() + (o.at || 0),
    s = ac.createOscillator();
  s.type = type;
  s.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) s.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + a + d);
  const g = env(a, d, peak, t);
  let n = s;
  if (o.lp) {
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.lp;
    f.Q.value = o.q || 1;
    s.connect(f);
    n = f;
  }
  n.connect(g);
  out(g, o.wet ?? 0.25, o.bus);
  s.start(t);
  s.stop(t + a + d + 0.1);
}
function noise(type, f0, f1, q, a, d, peak, o = {}) {
  const t = now() + (o.at || 0),
    s = ac.createBufferSource();
  s.buffer = noiseB;
  s.loop = true;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + a + d);
  const g = env(a, d, peak, t);
  s.connect(f).connect(g);
  out(g, o.wet ?? 0.25, o.bus);
  s.start(t, R(0, 1));
  s.stop(t + a + d + 0.1);
}
const bells = {};
/** The same bell as in the pixel version, without its walls, because the halls here have an echo of their own. */
export function bell(f = 110, peak = 0.3, dur = 7, at = 0) {
  if (!on) return;
  const k = `${f} ${dur}`;
  if (!bells[k]) {
    const w = bellWave(22050, f, dur, 0);
    bells[k] = ac.createBuffer(1, w.length, 22050);
    bells[k].getChannelData(0).set(w);
  }
  const s = ac.createBufferSource(),
    g = ac.createGain();
  s.buffer = bells[k];
  g.gain.value = peak;
  s.connect(g);
  out(g, 0.5);
  s.start(now() + at);
}
/** Throats: pitch, length, share of breath, roughness, and the three resonances of the mouth. A pitch of 0 is breath alone. */
const VO = {
  human: [104, 0.34, 0.9, 0.35, [610, 1090, 2450]],
  zombie: [58, 0.7, 0.8, 0.9, [430, 880, 2200]],
  ghoul: [112, 0.42, 1.5, 0.8, [690, 1480, 2900]],
  wraith: [0, 1.1, 1, 0, [480, 1150, 2700]],
  gnoll: [92, 0.3, 1.1, 0.8, [580, 1250, 2600]],
  ogre: [50, 0.65, 0.9, 0.8, [350, 760, 1900]],
  troll: [64, 0.6, 1.1, 0.95, [440, 930, 2100]],
  hound: [78, 0.26, 1.2, 0.9, [520, 1200, 2700]],
  founder: [41, 1.3, 1, 0.7, [310, 680, 1800]],
};
/**
 * A cry from a living throat. The pitch hardly moves and is never steady, because a clean note that slides down sounds like a horn.
 * `end` closes the mouth: the resonances sink towards that share of where they began.
 */
function throat(f0, d, peak, breath, rough, F, { at = 0, end = 0.8, a = 0.03, wet = 0.35 } = {}) {
  const t = now() + at,
    T = t + a + d + 0.1,
    g = env(a, d, peak, t, d * 0.12),
    mix = ac.createGain(),
    loop = () => {
      const n = ac.createBufferSource();
      n.buffer = noiseB;
      n.loop = true;
      n.start(t, R(0, 1));
      n.stop(T);
      return n;
    },
    low = (n, f) => {
      const l = ac.createBiquadFilter();
      l.type = 'lowpass';
      l.frequency.value = f;
      n.connect(l);
      return l;
    };
  if (f0) {
    const o = ac.createOscillator(),
      v = ac.createGain(),
      sh = ac.createGain(),
      gr = ac.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0 * 1.06, t);
    o.frequency.linearRampToValueAtTime(f0, t + a + d * 0.3);
    o.frequency.linearRampToValueAtTime(f0 * 0.86, T);
    v.gain.setValueAtTime(0.55, t);
    v.gain.linearRampToValueAtTime(0.08, t + a + d * 0.75);
    sh.gain.value = f0 * (1.5 + rough * 5);
    gr.gain.value = rough * 16;
    low(loop(), 38).connect(sh);
    sh.connect(o.frequency);
    low(loop(), 30).connect(gr);
    gr.connect(v.gain);
    low(o, 1500).connect(v);
    v.connect(mix);
    o.start(t);
    o.stop(T);
  }
  const n = ac.createGain();
  n.gain.value = breath * (f0 ? 0.8 : 1.2);
  loop().connect(n);
  n.connect(mix);
  F.forEach((f, i) => {
    const b = ac.createBiquadFilter(),
      k = ac.createGain();
    b.type = 'bandpass';
    b.Q.value = [4, 5, 4][i];
    b.frequency.setValueAtTime(f, t);
    b.frequency.linearRampToValueAtTime(f * end, T);
    k.gain.value = [1.5, 0.9, 0.4][i];
    mix.connect(b);
    b.connect(k);
    k.connect(g);
  });
  out(g, wet);
}
/**
 * Coins are drawn once, as samples. A coin is a thin metal disc: its overtones are those of a free plate, each one is a pair very slightly apart
 * (the shimmer that tells metal from glass), and it rings for a long time. All the coins in a purse are the same kind, so their pitches stay close.
 */
let mint = null;
function strike() {
  const sr = ac.sampleRate,
    n = (sr * 0.8) | 0;
  return [3560, 3790, 3950, 4190, 4480].map(f => {
    const b = ac.createBuffer(1, n, sr),
      d = b.getChannelData(0);
    for (const [m, g, len] of [
      [1, 1, 0.2],
      [1.73, 1, 0.15],
      [2.33, 0.65, 0.11],
      [3.05, 0.45, 0.07],
      [3.91, 0.3, 0.045],
    ])
      for (const k of [1, 1 + R(0.0025, 0.006)]) {
        const w = (2 * Math.PI * f * m * k) / sr,
          ph = R(0, 6.28),
          fall = Math.exp(-1 / (sr * len));
        if (w > 2.8) continue;
        let e = g * 0.16;
        for (let i = 0; i < n; i++) {
          d[i] += Math.sin(w * i + ph) * e;
          e *= fall;
        }
      }
    let l = 0;
    for (let i = 0; i < sr * 0.003; i++) {
      const x = Math.random() * 2 - 1;
      d[i] += (x - l) * 0.3 * (1 - i / (sr * 0.003));
      l = x;
    }
    return b;
  });
}
/** One coin meeting another. `ring` is how long it is left free to sound before the pile damps it. */
function coin(at, v, ring) {
  const t = now() + at,
    s = ac.createBufferSource(),
    g = env(0.0004, ring, v * 0.75, t);
  s.buffer = mint[(Math.random() * mint.length) | 0];
  s.playbackRate.value = R(0.985, 1.015);
  s.connect(g);
  out(g, 0.1);
  s.start(t);
  s.stop(t + Math.min(0.78, ring + 0.02));
}
/** A handful of coins: they pour out in a jingle, then the last one bounces, faster and faster, and rings as it settles. */
function coins(n) {
  mint ||= strike();
  const N = n < 2 ? 0 : Math.round(Math.min(34, 3 + Math.log2(n) * 3.2));
  let t = 0;
  for (let i = 0; i < N; i++) {
    coin(t, R(0.4, 1) * (1 - (i / N) * 0.3), R(0.12, 0.4));
    if (Math.random() < 0.45) coin(t + R(0.004, 0.011), R(0.3, 0.7), R(0.15, 0.4));
    t += Math.random() < 0.2 ? R(0.05, 0.085) : R(0.012, 0.036);
  }
  for (let gap = 0.12, v = 0.85; gap > 0.016; gap *= 0.74, v *= 0.84) {
    coin(t, v, gap > 0.05 ? 0.45 : 0.3);
    t += gap * R(0.94, 1.06);
  }
  coin(t, 0.3, 0.75);
}
let purse = 0;
/** A dry hinge. It sticks and slips, so it is a run of uneven knocks that ring in the wood, never one long note. */
function creak(at, d, k, F) {
  let t = 0;
  const w = R(0.9, 1.12),
    wob = R(0, 6);
  while (t < d) {
    const u = t / d,
      bend = 1 + 0.16 * Math.sin(u * 5 + wob) + u * 0.1,
      p = 3.2 * k * Math.sin(Math.min(1, u * 1.15 + 0.12) * 3) ** 0.6 * R(0.45, 1);
    F.forEach((f, i) =>
      noise('bandpass', f * w * bend, f * w * bend, 13, 0.001, 0.028 - i * 0.005, p * [1, 0.7, 0.4][i], { at: at + t, wet: 0.3 }),
    );
    t += R(0.6, 1.45) / (24 + 26 * Math.sin(u * 3.1));
  }
}
/** A body meeting the floor. */
const thud = (at, k = 1) => {
  noise('lowpass', 420, 90, 0.8, 0.004, 0.16, 0.75 * k, { at, wet: 0.3 });
  tone('sine', 62, 48, 0.003, 0.12, 0.4 * k, { at, wet: 0.1 });
  noise('lowpass', 300, 90, 0.8, 0.004, 0.1, 0.3 * k, { at: at + R(0.1, 0.16), wet: 0.3 });
};
export const S = new Proxy(
  {},
  {
    get:
      (_, k) =>
      (...a) => {
        if (on && ac.state === 'running')
          try {
            FN[k]?.(...a);
          } catch {
            /* sound must never break the game */
          }
      },
  },
);
const FN = {
  step(k) {
    const w = k === 'water';
    noise('bandpass', w ? 900 : R(180, 320), w ? 500 : 120, w ? 1 : 1.4, 0.002, w ? 0.13 : 0.06, w ? 0.1 : 0.09, { wet: 0.2 });
  },
  swing() {
    noise('bandpass', R(500, 700), R(1500, 2100), 1.2, 0.06, 0.12, 0.16, { wet: 0.1 });
  },
  hit(t = 'S') {
    noise('lowpass', 1600, 200, 1, 0.001, 0.12, 0.5);
    tone('sine', 130, 50, 0.001, 0.13, 0.5, { wet: 0.1 });
    if (t !== 'B') noise('bandpass', 3800, 2200, 2, 0.001, 0.06, 0.2);
  },
  clang() {
    for (const f of [1180, 1730, 2610, 3890]) tone('triangle', f * R(0.96, 1.04), f, 0.001, R(0.12, 0.35), 0.07, { wet: 0.35 });
    noise('highpass', 3000, 5000, 1, 0.001, 0.04, 0.15);
  },
  boneHit() {
    for (let i = 0; i < 4; i++) noise('bandpass', R(900, 2400), 800, 7, 0.001, 0.05, 0.5, { at: i * R(0.012, 0.04) });
  },
  crit() {
    tone('sine', 90, 34, 0.001, 0.4, 0.7);
    noise('lowpass', 2600, 160, 1, 0.001, 0.3, 0.5);
  },
  bow() {
    tone('triangle', 240, 95, 0.001, 0.13, 0.3, { wet: 0.1 });
    noise('bandpass', 1500, 3200, 1, 0.01, 0.16, 0.12);
  },
  arrow() {
    noise('bandpass', 1100, 400, 3, 0.001, 0.07, 0.4);
  },
  voice(k, die) {
    if (k === 'bone') {
      for (let i = 0; i < (die ? 11 : 3); i++) noise('bandpass', R(700, 2200), 600, 8, 0.001, 0.06, 0.4, { at: i * R(0.02, 0.08) });
      return;
    }
    if (k === 'spider') {
      for (let i = 0; i < (die ? 7 : 4); i++) noise('bandpass', R(3200, 5200), 2400, 6, 0.002, 0.03, 0.2, { at: i * R(0.03, 0.06) });
      noise('bandpass', 4200, 2600, 3, 0.03, die ? 0.5 : 0.2, 0.12);
      return;
    }
    if (k === 'rat') {
      for (let i = 0; i < (die ? 2 : 3); i++) {
        const at = i * R(0.07, 0.1),
          f = R(3100, 3700);
        noise('bandpass', f, f * 0.86, 11, 0.006, die ? 0.07 : 0.04, 0.8, { at, wet: 0.2 });
        noise('bandpass', f * 1.62, f * 1.4, 9, 0.006, die ? 0.05 : 0.03, 0.4, { at, wet: 0.2 });
      }
      if (die) thud(0.17, 0.28);
      return;
    }
    if (k === 'cube') {
      for (let i = 0; i < (die ? 14 : 6); i++)
        noise('bandpass', R(180, 420), R(500, 800), 7, 0.012, 0.05, 0.5, { at: i * R(0.04, 0.07), wet: 0.3 });
      if (die) noise('lowpass', 700, 120, 1, 0.05, 0.8, 0.4);
      return;
    }
    const v = VO[k];
    if (!v) return;
    const m = R(0.92, 1.08);
    if (!die) return throat(v[0] * m, v[1], 0.55, v[2], v[3], v[4], { end: 0.88 });
    // a cut-off cry, the last breath, and the fall
    throat(v[0] * m, v[1] * 0.7, 0.6, v[2], v[3], v[4], { a: 0.015, end: 0.82 });
    throat(
      0,
      0.5 + v[1] * 0.5,
      0.3,
      1,
      0,
      v[4].map(f => f * 0.8),
      { at: v[1] * 0.6, a: 0.12, end: 0.6 },
    );
    if (v[0]) thud(0.3 + v[1] * 0.35, v[0] < 70 ? 1.2 : 0.8);
  },
  hurt(f) {
    throat(f ? 205 : 118, 0.13, 0.5, 0.9, 0.35, f ? [760, 1350, 2800] : [620, 1120, 2500], { a: 0.012, end: 0.85, wet: 0.2 });
  },
  cast(c) {
    const f = c === 'cleric' ? [392, 494, 587] : [220, 277, 415];
    f.forEach((q, i) => tone('sine', q, q * 1.01, 0.1, 0.8, 0.09, { at: i * 0.05, wet: 0.6 }));
    noise('bandpass', 700, 3000, 3, 0.2, 0.3, 0.07, { wet: 0.5 });
  },
  missile() {
    tone('sine', 900, 300, 0.005, 0.25, 0.16, { wet: 0.5 });
    tone('triangle', 1400, 500, 0.005, 0.18, 0.08, { wet: 0.5 });
  },
  fire() {
    noise('lowpass', 300, 1800, 1, 0.12, 0.5, 0.4);
  },
  boom() {
    noise('lowpass', 1800, 60, 1, 0.004, 1.3, 1.0, { wet: 0.6 });
    tone('sine', 95, 26, 0.002, 0.9, 0.9, { wet: 0.4 });
  },
  zap() {
    for (let i = 0; i < 6; i++) noise('highpass', R(1500, 4500), 900, 1, 0.001, 0.07, 0.45, { at: i * 0.035, wet: 0.5 });
    tone('sawtooth', 95, 45, 0.001, 0.4, 0.35, { lp: 900 });
  },
  ice() {
    for (let i = 0; i < 12; i++) tone('triangle', R(1600, 4200), R(900, 1600), 0.001, 0.16, 0.07, { at: i * 0.045, wet: 0.5 });
    noise('highpass', 2200, 700, 1, 0.05, 0.8, 0.22);
  },
  hymn(semi, v) {
    const f = 110 * 2 ** (semi / 12);
    for (const [k, p] of [
      [1, 1],
      [1, 0.8],
      [2, 0.45],
      [0.5, 0.7],
      [1.498, 0.3],
    ])
      tone('sawtooth', f * k * R(0.992, 1.004), f * k * R(0.996, 1.002), R(0.12, 0.3), 1.5, 0.05 * p * v, {
        lp: R(520, 760),
        q: 3,
        wet: 0.9,
        at: R(0, 0.07),
      });
    noise('bandpass', 900, 700, 4, 0.2, 1, 0.012 * v, { wet: 0.8 });
  },
  knock(v) {
    for (let i = 0, n = 2 + ((Math.random() * 3) | 0); i < n; i++) {
      tone('sine', R(150, 175), 90, 0.001, 0.09, 0.5 * v, { at: i * 0.19, wet: 0.5 });
      noise('lowpass', 900, 300, 1, 0.001, 0.05, 0.3 * v, { at: i * 0.19, wet: 0.5 });
    }
  },
  heal() {
    [523, 659, 784, 1047].forEach((f, i) => tone('sine', f, f, 0.05, 1.1, 0.08, { at: i * 0.07, wet: 0.7 }));
  },
  turn() {
    [196, 294, 392, 587].forEach(f => tone('triangle', f, f * 1.005, 0.02, 1.8, 0.13, { wet: 0.8 }));
    noise('highpass', 900, 5000, 1, 0.02, 0.7, 0.1, { wet: 0.7 });
  },
  buff() {
    [330, 440, 554].forEach((f, i) => tone('sine', f, f * 1.5, 0.12, 0.6, 0.07, { at: i * 0.04, wet: 0.6 }));
  },
  cold() {
    tone('sine', 420, 105, 0.02, 0.9, 0.16, { wet: 0.8 });
  },
  /** Coins changing hands. Everything paid at the same moment makes one sound. */
  gold(n = 10) {
    if (!purse)
      queueMicrotask(() => {
        const all = purse;
        purse = 0;
        coins(all);
      });
    purse += Math.max(1, n);
  },
  pick() {
    noise('bandpass', 700, 1100, 2, 0.003, 0.07, 0.2, { wet: 0.1 });
  },
  magic() {
    [659, 988, 1319, 1976].forEach((f, i) => tone('sine', f, f, 0.01, 1.4, 0.06, { at: i * 0.09, wet: 0.8 }));
  },
  drink() {
    for (let i = 0; i < 3; i++) tone('sine', 260 + i * 60, 420 + i * 60, 0.02, 0.08, 0.16, { at: i * 0.12, wet: 0.05 });
  },
  click() {
    noise('bandpass', 1900, 1300, 4, 0.001, 0.03, 0.16, { wet: 0 });
  },
  page() {
    noise('bandpass', 2600, 4200, 1, 0.04, 0.13, 0.12, { wet: 0.05 });
  },
  deny() {
    tone('triangle', 150, 110, 0.003, 0.13, 0.18, { wet: 0.05 });
  },
  door(how) {
    if (how === 'gate') {
      // bronze: a heavy bolt, a deep groan and a long ring
      for (const a of [0, 0.14]) {
        noise('bandpass', 1300, 700, 4, 0.001, 0.09, 0.7, { at: a, wet: 0.5 });
        noise('lowpass', 420, 120, 1, 0.001, 0.12, 0.6, { at: a, wet: 0.5 });
      }
      creak(0.35, 1.5, 1.1, [210, 520, 1240]);
      noise('lowpass', 260, 130, 1, 0.3, 1.2, 0.5, { at: 0.3, wet: 0.6 });
      noise('lowpass', 300, 70, 1, 0.003, 0.3, 1, { at: 1.85, wet: 0.7 });
      for (const f of [311, 497, 806]) tone('sine', f, f, 0.002, 0.9, 0.045, { at: 1.85, wet: 0.7 });
      return;
    }
    const latch = at => {
        noise('bandpass', 2300, 1700, 6, 0.001, 0.025, 1.3, { at, wet: 0.25 });
        noise('bandpass', 950, 700, 4, 0.001, 0.04, 1, { at: at + 0.045, wet: 0.25 });
      },
      wood = (at, k) => {
        noise('lowpass', 520, 110, 0.9, 0.002, 0.13, 0.8 * k, { at, wet: 0.45 });
        noise('bandpass', 240, 190, 5, 0.002, 0.09, 0.8 * k, { at, wet: 0.45 });
        tone('sine', 78, 66, 0.002, 0.09, 0.35 * k, { at, wet: 0.3 });
      };
    noise('lowpass', 340, 170, 1, 0.15, 0.5, 0.22, { at: 0.08, wet: 0.4 });
    if (how === 'shut') {
      creak(0.02, 0.5, 0.55, [470, 980, 1900]);
      wood(0.62, 1.25);
      latch(0.66);
    } else {
      latch(0);
      creak(0.12, 0.62, 0.95, [430, 920, 1850]);
      wood(0.76, 0.6);
    }
  },
  lock() {
    for (const a of [0, 0.09, 0.2]) noise('bandpass', 2700, 1900, 9, 0.001, 0.035, 0.5, { at: a });
  },
  unlock() {
    noise('bandpass', 1500, 700, 5, 0.001, 0.1, 0.6);
    tone('triangle', 520, 260, 0.001, 0.12, 0.2);
  },
  smash() {
    noise('bandpass', 850, 240, 1, 0.001, 0.28, 0.8);
    for (let i = 0; i < 6; i++) noise('bandpass', R(500, 1800), 400, 5, 0.001, 0.08, 0.4, { at: i * 0.035 });
  },
  stone() {
    noise('lowpass', 240, 130, 2, 0.25, 1.0, 0.7, { wet: 0.6 });
  },
  trap() {
    noise('bandpass', 3200, 900, 3, 0.001, 0.13, 0.6);
    tone('square', 210, 60, 0.001, 0.12, 0.18, { lp: 900 });
  },
  level() {
    [261.6, 329.6, 392, 523.3, 659.3].forEach((f, i) => tone('triangle', f, f, 0.05, 2.4, 0.12, { at: i * 0.11, wet: 0.7 }));
    bell(196, 0.3, 5, 0.5);
  },
  quest() {
    bell(293.7, 0.2, 4);
    bell(440, 0.12, 4, 0.22);
  },
  down(f) {
    throat(f ? 190 : 104, 0.22, 0.55, 1.1, 0.4, f ? [740, 1300, 2750] : [600, 1080, 2450], { a: 0.015, end: 0.75 });
    throat(0, 0.7, 0.26, 1, 0, [480, 980, 2300], { at: 0.22, a: 0.12, end: 0.6 });
    thud(0.42, 1.3);
    for (let i = 0; i < 5; i++) noise('bandpass', R(1800, 3600), 1500, 9, 0.001, 0.05, 0.16, { at: 0.44 + i * R(0.025, 0.06), wet: 0.3 });
    tone('sine', 49, 46, 0.01, 1.3, 0.5, { at: 0.45, wet: 0.6 });
  },
  roar() {
    throat(46, 1.5, 0.9, 1.1, 0.95, [330, 720, 1900], { a: 0.12, end: 0.8, wet: 0.7 });
    throat(69, 1.2, 0.5, 1.3, 1, [520, 1150, 2600], { at: 0.05, a: 0.1, end: 0.75, wet: 0.7 });
    noise('lowpass', 160, 70, 1, 0.1, 1.5, 0.6, { wet: 0.6 });
  },
  toll(k = 1) {
    bell(GREAT, 0.95 * k, 12);
  },
  web() {
    noise('highpass', 2400, 1100, 1, 0.02, 0.3, 0.25);
  },
  dice() {
    for (let i = 0; i < 7; i++) noise('bandpass', R(1500, 3200), 1100, 7, 0.001, 0.03, 0.4, { at: i * 0.05 + R(0, 0.03), wet: 0.08 });
  },
};
// ---- score: what is played is decided in pixel/drift.js ------------
let mode = 'title',
  danger = 0,
  dg = 0,
  beat = 0;
export function music(m) {
  const was = mode;
  mode = MODE[m] ? m : 'crypt';
  if (mode !== was) endLullaby();
}
export function setDanger(x) {
  danger = x;
  if (x > 0.3) endLullaby();
}
// ---- a night's rest: the same tune as in the pixel version, played once over the silence of the score --------
let lull = null;
const strings = {};
/** Plays the tune of a night. Returns false if no music can be heard. */
export function lullaby() {
  if (!on || ac.state !== 'running' || silent || !vol.master || !vol.music) return false;
  endLullaby();
  const T = TUNES.slumber;
  lull = { T, L: score(T), i: 0, next: now() + 0.3, bus: ac.createGain() };
  lull.bus.gain.value = 1.5;
  out(lull.bus, 0.12, mus);
  hold(0, 0.3);
  sing(lull);
  return true;
}
/** Lets the score step back, or come forward again. */
function hold(v, secs) {
  for (const g of [walk, walkM]) g.gain.setTargetAtTime(v, now(), secs);
}
function endLullaby() {
  if (!lull) return;
  const b = lull.bus;
  lull = null;
  b.gain.setTargetAtTime(0, now(), 0.15);
  setTimeout(() => b.disconnect(), 1500);
  hold(1, 1);
}
function sing(q) {
  if (lull !== q) return;
  const { T, L } = q;
  // After a pause it goes on from here, and does not catch up.
  if (q.i < L.length && q.next < now()) q.next = now() + 0.05;
  for (; q.i < L.length && q.next < now() + 0.7; q.i++, q.next += T.step)
    for (const [, n, len, v, late, who] of L[q.i]) {
      const k = `${who} ${n}`,
        s = ac.createBufferSource(),
        g = ac.createGain(),
        [loud, ring] = PLAYERS[who],
        t = q.next + late * T.step,
        end = t + len * T.step * 0.96;
      if (!strings[k]) {
        const w = bandWave(who, hz(n));
        strings[k] = ac.createBuffer(1, w.length, RATE);
        strings[k].getChannelData(0).set(w);
      }
      s.buffer = strings[k];
      g.gain.value = 0;
      g.gain.setValueAtTime(v * loud, t);
      g.gain.setValueAtTime(v * loud, end);
      g.gain.linearRampToValueAtTime(0, end + ring);
      s.connect(g).connect(q.bus);
      s.start(t);
      s.stop(end + ring);
    }
  if (q.i < L.length || now() < q.next + 0.6) setTimeout(sing, 150, q);
  else endLullaby();
}
function pluck([f, p, at]) {
  const w = pluckWave(ac.sampleRate, f),
    b = ac.createBuffer(1, w.length, ac.sampleRate),
    s = ac.createBufferSource(),
    g = ac.createGain();
  b.getChannelData(0).set(w);
  s.buffer = b;
  g.gain.value = p;
  s.connect(g);
  out(g, 0.8, walk);
  s.start(now() + at);
}
function pad(f, p, d) {
  const g = ac.createGain();
  out(g, 0.5, walk);
  swell(ac, [f, p, d], now(), g, { edge: dg });
}
// ---- ambience: one steady bed of air per region, with small sounds set far apart --------
/** Filter, pitch and loudness of the air in each kind of place. */
const AIR = {
  town: ['bandpass', 300, 0.03],
  crypt: ['lowpass', 170, 0.1],
  bone: ['lowpass', 150, 0.08],
  cave: ['lowpass', 190, 0.11],
  foundry: ['lowpass', 130, 0.16],
  bell: ['lowpass', 210, 0.11],
};
let bed = null;
const due = {};
/** True once every lo to hi seconds, however fast the score is running. */
function every(k, lo, hi) {
  const t = now();
  if (due[k] === undefined || due[k] > t + hi) {
    due[k] = t + R(lo * 0.4, hi);
    return false;
  }
  if (t < due[k]) return false;
  due[k] = t + R(lo, hi);
  return true;
}
/** The air never starts or stops. It only drifts, too slowly to notice. */
function air() {
  const A = AIR[mode];
  if (!A && !bed) return;
  if (!bed) {
    const n = (ac.sampleRate * 11) | 0,
      b = ac.createBuffer(1, n, ac.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = b;
    s.loop = true;
    f.Q.value = 0.5;
    g.gain.value = 0;
    s.connect(f).connect(g).connect(amb);
    s.start();
    bed = { f, g, mode: '', next: 0 };
  }
  const t = now();
  if (bed.mode === mode && t < bed.next) return;
  const moved = bed.mode !== mode;
  bed.mode = mode;
  bed.next = t + R(9, 18);
  if (A) {
    if (moved) bed.f.type = A[0];
    bed.f.frequency.setTargetAtTime(A[1] * R(0.85, 1.15), t, moved ? 0.5 : 7);
  }
  bed.g.gain.setTargetAtTime(A ? A[2] * R(0.7, 1.05) : 0, t, moved ? 1.5 : 7);
}
function cricket() {
  const f = R(3900, 4500),
    p = R(0.006, 0.013),
    gap = R(0.5, 0.75);
  for (let c = 0, n = 2 + Math.floor(R(0, 4)); c < n; c++)
    for (let i = 0; i < 3; i++) tone('sine', f, f * 0.985, 0.006, 0.022, p, { bus: amb, wet: 0.3, at: c * gap + i * 0.042 });
}
function owl() {
  const f = R(330, 370);
  for (const [at, d, k] of [
    [0, 0.3, 0.7],
    [0.75, 0.12, 0.6],
    [1.0, 0.55, 1],
  ])
    tone('sine', f, f * 0.93, 0.07, d, 0.035 * k, { bus: amb, wet: 0.9, at });
}
const drops = [];
let fallen = 0;
/** A drop of water, the same as in the pixel version: now from one side and now from the other, nearer or further away. It brings its own echo. */
function drip() {
  const i = fallen++ % DROPS.length;
  if (!drops[i]) {
    const w = dropWave(ac.sampleRate, i);
    drops[i] = ac.createBuffer(1, w.length, ac.sampleRate);
    drops[i].getChannelData(0).set(w);
  }
  const s = ac.createBufferSource(),
    g = ac.createGain(),
    pan = ac.createStereoPanner();
  s.buffer = drops[i];
  s.playbackRate.value = R(0.94, 1.06);
  g.gain.value = R(0.09, 0.16);
  pan.pan.value = R(-0.7, 0.7);
  s.connect(g).connect(pan);
  out(pan, 0.12, amb);
  s.start(now());
}
function ambience() {
  air();
  if (mode === 'town') {
    if (every('cricket', 5, 13)) cricket();
    if (every('owl', 45, 110)) owl();
  }
  if ((mode === 'crypt' && every('drip', 3, 10)) || (mode === 'cave' && every('drip', 2, 6))) drip();
  if (mode === 'bone' && every('bone', 10, 26))
    for (let i = 0, n = 1 + Math.floor(R(0, 3)); i < n; i++)
      noise('bandpass', R(1300, 2300), R(700, 1100), 4, 0.001, 0.05, 0.07, { bus: amb, wet: 0.8, at: i * R(0.07, 0.16) });
  if (mode === 'foundry' && every('rumble', 7, 16)) noise('lowpass', 120, 70, 1, 0.9, 2.4, 0.4, { bus: amb, wet: 0.5 });
}
function tick() {
  if (!on) return;
  const M = MODE[mode],
    f = i => M.r * 2 ** (M.s[i] / 12);
  dg += (danger - dg) * 0.5;
  if (ac.state === 'running') {
    try {
      for (const q of lows(M, beat)) pad(...q);
      if (dg > 0.3) {
        tone('sine', (M.r / 2) * 1.5, M.r / 2, 0.004, 0.3, 0.55 * dg, { bus: mus, wet: 0.3 });
        if (beat % 2) tone('sine', M.r * 0.75, M.r / 2, 0.004, 0.22, 0.35 * dg, { bus: mus, wet: 0.3, at: 0.22 });
        if (beat % 4 === 2) pad(f(1), 0.06 * dg, 2.4);
      } else for (const q of plucks(M)) pluck(q);
      ambience();
    } catch {
      /* keep ticking */
    }
  }
  beat++;
  setTimeout(tick, (dg > 0.3 ? 0.62 : beatOf(M)) * 1000);
}
