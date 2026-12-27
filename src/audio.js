// All sound is synthesised: a reverberant bus, one-shot effects, ambience and a slow generative score.
import { clamp } from './util.js';
let ac, master, sfx, mus, amb, verb, verbM, noiseB, on = false; let silent = false; const vol = { master: .8, sfx: .9, music: .6 };
const R = (a, b) => a + Math.random() * (b - a), now = () => ac.currentTime;
export function initAudio() {
  // volume comes last, so the compressor cannot undo it
  if (on) { ac.resume?.(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); on = true;
  globalThis.document?.addEventListener?.('visibilitychange', () => document.hidden ? ac.suspend?.() : ac.resume?.()); master = ac.createGain();
  const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 4; cp.connect(master).connect(ac.destination);
  // Each reverb feeds back into its own bus, so a slider at zero silences the echo as well.
  sfx = ac.createGain(); mus = ac.createGain(); amb = ac.createGain(); for (const g of [sfx, mus, amb]) g.connect(cp); verb = ac.createConvolver();
  verbM = ac.createConvolver(); const n = ac.sampleRate * 3.4, ir = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c); let lp = 0;
    for (let i = 0; i < n; i++) { const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (.55 - t * .42); d[i] = lp * (1 - t) ** 3.2; }
  }
  for (const [v, bus, k] of [[verb, sfx, .95], [verbM, mus, 2.5]]) { v.buffer = ir; const vg = ac.createGain(); vg.gain.value = k; v.connect(vg).connect(bus); }
  noiseB = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; setVol({}); tick();
}
// squared, because hearing is not linear
export function setVol(v) {
  Object.assign(vol, v); if (!on) return; const k = x => x * x; master.gain.value = silent ? 0 : k(vol.master) * 1.1; sfx.gain.value = k(vol.sfx) * 1.1;
  mus.gain.value = k(vol.music) * .92; amb.gain.value = k(vol.sfx) * .55;
}
export const getVol = () => ({ ...vol });
/** Everything silent, whatever the volumes say. They come back as they were. */
export function mute(v) { silent = !!v; setVol({}); }
function out(g, wet = .25, bus = sfx) { g.connect(bus); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(bus === mus ? verbM : verb); } }
function env(a, d, peak, t = now(), hold = 0) {
  const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + a + hold);
  g.gain.exponentialRampToValueAtTime(.0001, t + a + hold + d); return g;
}
function tone(type, f0, f1, a, d, peak, o = {}) {
  const t = now() + (o.at || 0), s = ac.createOscillator(); s.type = type; s.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) s.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + a + d); const g = env(a, d, peak, t); let n = s;
  if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || 1; s.connect(f); n = f; } n.connect(g);
  out(g, o.wet ?? .25, o.bus); s.start(t); s.stop(t + a + d + .1);
}
function noise(type, f0, f1, q, a, d, peak, o = {}) {
  const t = now() + (o.at || 0), s = ac.createBufferSource(); s.buffer = noiseB; s.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + a + d); const g = env(a, d, peak, t);
  s.connect(f).connect(g); out(g, o.wet ?? .25, o.bus); s.start(t, R(0, 1)); s.stop(t + a + d + .1);
}
export function bell(f = 110, peak = .3, dur = 7, at = 0) {
  if (!on) return;
  for (const [r, a, d] of [[.5, .8, 1], [1, 1, .8], [1.19, .6, .62], [1.5, .35, .5], [2, .7, .45], [2.52, .3, .3], [2.67, .22, .28], [3.01, .25, .22],
      [4.1, .2, .14], [5.4, .13, .09]]) tone('sine', f * r * R(.998, 1.002), f * r, .004, dur * d, peak * a * .3, { wet: .7, at });
  noise('bandpass', f * 9, f * 5, 2, .001, .08, peak * .5, { at });
}
/** Throats: pitch, length, share of breath, roughness, and the three resonances of the mouth. A pitch of 0 is breath alone. */
const VO = {
  human: [104, .34, .9, .35, [610, 1090, 2450]], zombie: [58, .7, .8, .9, [430, 880, 2200]], ghoul: [112, .42, 1.5, .8, [690, 1480, 2900]],
    wraith: [0, 1.1, 1, 0, [480, 1150, 2700]], gnoll: [92, .3, 1.1, .8, [580, 1250, 2600]], ogre: [50, .65, .9, .8, [350, 760, 1900]],
    troll: [64, .6, 1.1, .95, [440, 930, 2100]], hound: [78, .26, 1.2, .9, [520, 1200, 2700]], founder: [41, 1.3, 1, .7, [310, 680, 1800]]
};
/**
 * A cry from a living throat. The pitch hardly moves and is never steady, because a clean note that slides down sounds like a horn.
 * `end` closes the mouth: the resonances sink towards that share of where they began.
 */
function throat(f0, d, peak, breath, rough, F, { at = 0, end = .8, a = .03, wet = .35 } = {}) {
  const t = now() + at, T = t + a + d + .1, g = env(a, d, peak, t, d * .12), mix = ac.createGain(),
    loop = () => { const n = ac.createBufferSource(); n.buffer = noiseB; n.loop = true; n.start(t, R(0, 1)); n.stop(T); return n; },
    low = (n, f) => { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = f; n.connect(l); return l; };
  if (f0) {
    const o = ac.createOscillator(), v = ac.createGain(), sh = ac.createGain(), gr = ac.createGain(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0 * 1.06, t); o.frequency.linearRampToValueAtTime(f0, t + a + d * .3); o.frequency.linearRampToValueAtTime(f0 * .86, T);
    v.gain.setValueAtTime(.55, t); v.gain.linearRampToValueAtTime(.08, t + a + d * .75); sh.gain.value = f0 * (1.5 + rough * 5); gr.gain.value = rough * 16;
    low(loop(), 38).connect(sh); sh.connect(o.frequency); low(loop(), 30).connect(gr); gr.connect(v.gain); low(o, 1500).connect(v); v.connect(mix); o.start(t);
    o.stop(T);
  }
  const n = ac.createGain(); n.gain.value = breath * (f0 ? .8 : 1.2); loop().connect(n); n.connect(mix);
  F.forEach((f, i) => {
    const b = ac.createBiquadFilter(), k = ac.createGain(); b.type = 'bandpass'; b.Q.value = [4, 5, 4][i]; b.frequency.setValueAtTime(f, t);
    b.frequency.linearRampToValueAtTime(f * end, T); k.gain.value = [1.5, .9, .4][i]; mix.connect(b); b.connect(k); k.connect(g);
  });
  out(g, wet);
}
/** A dry hinge. It sticks and slips, so it is a run of uneven knocks that ring in the wood, never one long note. */
/**
 * Coins are drawn once, as samples. A coin is a thin metal disc: its overtones are those of a free plate, each one is a pair very slightly apart
 * (the shimmer that tells metal from glass), and it rings for a long time. All the coins in a purse are the same kind, so their pitches stay close.
 */
let mint = null;
function strike() {
  const sr = ac.sampleRate, n = sr * .8 | 0; return [3560, 3790, 3950, 4190, 4480].map(f => {
    const b = ac.createBuffer(1, n, sr), d = b.getChannelData(0);
    for (const [m, g, len] of [[1, 1, .2], [1.73, 1, .15], [2.33, .65, .11], [3.05, .45, .07], [3.91, .3, .045]]) for (const k of [1, 1 + R(.0025, .006)]) {
      const w = 2 * Math.PI * f * m * k / sr, ph = R(0, 6.28), fall = Math.exp(-1 / (sr * len)); if (w > 2.8) continue; let e = g * .16;
      for (let i = 0; i < n; i++) { d[i] += Math.sin(w * i + ph) * e; e *= fall; }
    }
    let l = 0; for (let i = 0; i < sr * .003; i++) { const x = Math.random() * 2 - 1; d[i] += (x - l) * .3 * (1 - i / (sr * .003)); l = x; } return b;
  });
}
/** One coin meeting another. `ring` is how long it is left free to sound before the pile damps it. */
function coin(at, v, ring) {
  const t = now() + at, s = ac.createBufferSource(), g = env(.0004, ring, v * .75, t); s.buffer = mint[Math.random() * mint.length | 0];
  s.playbackRate.value = R(.985, 1.015); s.connect(g); out(g, .1); s.start(t); s.stop(t + Math.min(.78, ring + .02));
}
/** A handful of coins: they pour out in a jingle, then the last one bounces, faster and faster, and rings as it settles. */
function coins(n) {
  mint ||= strike(); const N = n < 2 ? 0 : Math.round(Math.min(34, 3 + Math.log2(n) * 3.2)); let t = 0;
  for (let i = 0; i < N; i++) {
    coin(t, R(.4, 1) * (1 - i / N * .3), R(.12, .4)); if (Math.random() < .45) coin(t + R(.004, .011), R(.3, .7), R(.15, .4));
    t += Math.random() < .2 ? R(.05, .085) : R(.012, .036);
  }
  for (let gap = .12, v = .85; gap > .016; gap *= .74, v *= .84) { coin(t, v, gap > .05 ? .45 : .3); t += gap * R(.94, 1.06); } coin(t, .3, .75);
}
let purse = 0;
function creak(at, d, k, F) {
  let t = 0; const w = R(.9, 1.12), wob = R(0, 6);
  while (t < d) {
    const u = t / d, bend = 1 + .16 * Math.sin(u * 5 + wob) + u * .1, p = 3.2 * k * Math.sin(Math.min(1, u * 1.15 + .12) * 3) ** .6 * R(.45, 1);
    F.forEach((f, i) => noise('bandpass', f * w * bend, f * w * bend, 13, .001, .028 - i * .005, p * [1, .7, .4][i], { at: at + t, wet: .3 }));
    t += R(.6, 1.45) / (24 + 26 * Math.sin(u * 3.1));
  }
}
/** A body meeting the floor. */
const thud = (at, k = 1) => {
  noise('lowpass', 420, 90, .8, .004, .16, .75 * k, { at, wet: .3 }); tone('sine', 62, 48, .003, .12, .4 * k, { at, wet: .1 });
  noise('lowpass', 300, 90, .8, .004, .1, .3 * k, { at: at + R(.1, .16), wet: .3 });
};
export const S = new Proxy({}, { get: (_, k) => (...a) => { if (on && ac.state === 'running') try { FN[k]?.(...a); } catch { /* sound must never break the game */ } } });
const FN = {
  step(k) { const w = k === 'water'; noise('bandpass', w ? 900 : R(180, 320), w ? 500 : 120, w ? 1 : 1.4, .002, w ? .13 : .06, w ? .1 : .09, { wet: .2 }); },
    swing() { noise('bandpass', R(500, 700), R(1500, 2100), 1.2, .06, .12, .16, { wet: .1 }); },
  hit(t = 'S') {
    noise('lowpass', 1600, 200, 1, .001, .12, .5); tone('sine', 130, 50, .001, .13, .5, { wet: .1 });
    if (t !== 'B') noise('bandpass', 3800, 2200, 2, .001, .06, .2);
  },
    clang() {
      for (const f of [1180, 1730, 2610, 3890]) tone('triangle', f * R(.96, 1.04), f, .001, R(.12, .35), .07, { wet: .35 });
      noise('highpass', 3000, 5000, 1, .001, .04, .15);
    },
    boneHit() { for (let i = 0; i < 4; i++) noise('bandpass', R(900, 2400), 800, 7, .001, .05, .5, { at: i * R(.012, .04) }); },
    crit() { tone('sine', 90, 34, .001, .4, .7); noise('lowpass', 2600, 160, 1, .001, .3, .5); },
  bow() { tone('triangle', 240, 95, .001, .13, .3, { wet: .1 }); noise('bandpass', 1500, 3200, 1, .01, .16, .12); }, arrow() { noise('bandpass', 1100, 400, 3, .001, .07, .4); }, voice(k, die) {
    if (k === 'bone') { for (let i = 0; i < (die ? 11 : 3); i++) noise('bandpass', R(700, 2200), 600, 8, .001, .06, .4, { at: i * R(.02, .08) }); return; }
    if (k === 'spider') {
      for (let i = 0; i < (die ? 7 : 4); i++) noise('bandpass', R(3200, 5200), 2400, 6, .002, .03, .2, { at: i * R(.03, .06) });
      noise('bandpass', 4200, 2600, 3, .03, die ? .5 : .2, .12); return;
    }
    if (k === 'rat') {
      for (let i = 0; i < (die ? 2 : 3); i++) {
        const at = i * R(.07, .1), f = R(3100, 3700); noise('bandpass', f, f * .86, 11, .006, die ? .07 : .04, .8, { at, wet: .2 });
        noise('bandpass', f * 1.62, f * 1.4, 9, .006, die ? .05 : .03, .4, { at, wet: .2 });
      }
      if (die) thud(.17, .28); return;
    }
    if (k === 'cube') {
      for (let i = 0; i < (die ? 14 : 6); i++) noise('bandpass', R(180, 420), R(500, 800), 7, .012, .05, .5, { at: i * R(.04, .07), wet: .3 });
      if (die) noise('lowpass', 700, 120, 1, .05, .8, .4); return;
    }
    const v = VO[k]; if (!v) return; const m = R(.92, 1.08); if (!die) return throat(v[0] * m, v[1], .55, v[2], v[3], v[4], { end: .88 });
    // a cut-off cry, the last breath, and the fall
    throat(v[0] * m, v[1] * .7, .6, v[2], v[3], v[4], { a: .015, end: .82 });
    throat(0, .5 + v[1] * .5, .3, 1, 0, v[4].map(f => f * .8), { at: v[1] * .6, a: .12, end: .6 }); if (v[0]) thud(.3 + v[1] * .35, v[0] < 70 ? 1.2 : .8);
  }, hurt(f) { throat(f ? 205 : 118, .13, .5, .9, .35, f ? [760, 1350, 2800] : [620, 1120, 2500], { a: .012, end: .85, wet: .2 }); },
  cast(c) {
    const f = c === 'cleric' ? [392, 494, 587] : [220, 277, 415]; f.forEach((q, i) => tone('sine', q, q * 1.01, .1, .8, .09, { at: i * .05, wet: .6 }));
    noise('bandpass', 700, 3000, 3, .2, .3, .07, { wet: .5 });
  },
    missile() { tone('sine', 900, 300, .005, .25, .16, { wet: .5 }); tone('triangle', 1400, 500, .005, .18, .08, { wet: .5 }); },
    fire() { noise('lowpass', 300, 1800, 1, .12, .5, .4); },
    boom() { noise('lowpass', 1800, 60, 1, .004, 1.3, 1.0, { wet: .6 }); tone('sine', 95, 26, .002, .9, .9, { wet: .4 }); },
    zap() {
      for (let i = 0; i < 6; i++) noise('highpass', R(1500, 4500), 900, 1, .001, .07, .45, { at: i * .035, wet: .5 });
      tone('sawtooth', 95, 45, .001, .4, .35, { lp: 900 });
    },
    ice() {
      for (let i = 0; i < 12; i++) tone('triangle', R(1600, 4200), R(900, 1600), .001, .16, .07, { at: i * .045, wet: .5 });
      noise('highpass', 2200, 700, 1, .05, .8, .22);
    },
  hymn(semi, v) {
    const f = 110 * 2 ** (semi / 12);
    for (const [k, p] of [[1, 1], [1, .8], [2, .45], [.5, .7], [1.498, .3]]) tone('sawtooth', f * k * R(.992, 1.004), f * k * R(.996, 1.002), R(.12, .3), 1.5,
        .05 * p * v, { lp: R(520, 760), q: 3, wet: .9, at: R(0, .07) });
    noise('bandpass', 900, 700, 4, .2, 1, .012 * v, { wet: .8 });
  },
    knock(v) {
      for (let i = 0, n = 2 + (Math.random() * 3 | 0); i < n; i++) {
        tone('sine', R(150, 175), 90, .001, .09, .5 * v, { at: i * .19, wet: .5 }); noise('lowpass', 900, 300, 1, .001, .05, .3 * v, { at: i * .19, wet: .5 });
      }
    },
  heal() { [523, 659, 784, 1047].forEach((f, i) => tone('sine', f, f, .05, 1.1, .08, { at: i * .07, wet: .7 })); },
    turn() {
      [196, 294, 392, 587].forEach(f => tone('triangle', f, f * 1.005, .02, 1.8, .13, { wet: .8 })); noise('highpass', 900, 5000, 1, .02, .7, .1, { wet: .7 });
    },
    buff() { [330, 440, 554].forEach((f, i) => tone('sine', f, f * 1.5, .12, .6, .07, { at: i * .04, wet: .6 })); },
    cold() { tone('sine', 420, 105, .02, .9, .16, { wet: .8 }); },
  /** Coins changing hands. Everything paid at the same moment makes one sound. */
  gold(n = 10) { if (!purse) queueMicrotask(() => { const all = purse; purse = 0; coins(all); }); purse += Math.max(1, n); },
    pick() { noise('bandpass', 700, 1100, 2, .003, .07, .2, { wet: .1 }); },
    magic() { [659, 988, 1319, 1976].forEach((f, i) => tone('sine', f, f, .01, 1.4, .06, { at: i * .09, wet: .8 })); },
    drink() { for (let i = 0; i < 3; i++) tone('sine', 260 + i * 60, 420 + i * 60, .02, .08, .16, { at: i * .12, wet: .05 }); },
    click() { noise('bandpass', 1900, 1300, 4, .001, .03, .16, { wet: 0 }); }, page() { noise('bandpass', 2600, 4200, 1, .04, .13, .12, { wet: .05 }); },
    deny() { tone('triangle', 150, 110, .003, .13, .18, { wet: .05 }); },
  door(how) {
    if (how === 'gate') { // bronze: a heavy bolt, a deep groan and a long ring
      for (const a of [0, .14]) {
        noise('bandpass', 1300, 700, 4, .001, .09, .7, { at: a, wet: .5 }); noise('lowpass', 420, 120, 1, .001, .12, .6, { at: a, wet: .5 });
      }
      creak(.35, 1.5, 1.1, [210, 520, 1240]); noise('lowpass', 260, 130, 1, .3, 1.2, .5, { at: .3, wet: .6 });
      noise('lowpass', 300, 70, 1, .003, .3, 1, { at: 1.85, wet: .7 });
      for (const f of [311, 497, 806]) tone('sine', f, f, .002, .9, .045, { at: 1.85, wet: .7 }); return;
    }
    const latch = at => {
      noise('bandpass', 2300, 1700, 6, .001, .025, 1.3, { at, wet: .25 }); noise('bandpass', 950, 700, 4, .001, .04, 1, { at: at + .045, wet: .25 });
    },
      wood = (at, k) => {
        noise('lowpass', 520, 110, .9, .002, .13, .8 * k, { at, wet: .45 }); noise('bandpass', 240, 190, 5, .002, .09, .8 * k, { at, wet: .45 });
        tone('sine', 78, 66, .002, .09, .35 * k, { at, wet: .3 });
      };
    noise('lowpass', 340, 170, 1, .15, .5, .22, { at: .08, wet: .4 });
    if (how === 'shut') {
      creak(.02, .5, .55, [470, 980, 1900]); wood(.62, 1.25); latch(.66);
    } else { latch(0); creak(.12, .62, .95, [430, 920, 1850]); wood(.76, .6); }
  }, lock() { for (const a of [0, .09, .2]) noise('bandpass', 2700, 1900, 9, .001, .035, .5, { at: a }); },
    unlock() { noise('bandpass', 1500, 700, 5, .001, .1, .6); tone('triangle', 520, 260, .001, .12, .2); },
    smash() {
      noise('bandpass', 850, 240, 1, .001, .28, .8); for (let i = 0; i < 6; i++) noise('bandpass', R(500, 1800), 400, 5, .001, .08, .4, { at: i * .035 });
    },
    stone() { noise('lowpass', 240, 130, 2, .25, 1.0, .7, { wet: .6 }); },
    trap() { noise('bandpass', 3200, 900, 3, .001, .13, .6); tone('square', 210, 60, .001, .12, .18, { lp: 900 }); },
  level() { [261.6, 329.6, 392, 523.3, 659.3].forEach((f, i) => tone('triangle', f, f, .05, 2.4, .12, { at: i * .11, wet: .7 })); bell(196, .3, 5, .5); },
    quest() { bell(293.7, .2, 4); bell(440, .12, 4, .22); },
    down(f) {
      throat(f ? 190 : 104, .22, .55, 1.1, .4, f ? [740, 1300, 2750] : [600, 1080, 2450], { a: .015, end: .75 });
      throat(0, .7, .26, 1, 0, [480, 980, 2300], { at: .22, a: .12, end: .6 }); thud(.42, 1.3);
      for (let i = 0; i < 5; i++) noise('bandpass', R(1800, 3600), 1500, 9, .001, .05, .16, { at: .44 + i * R(.025, .06), wet: .3 });
      tone('sine', 49, 46, .01, 1.3, .5, { at: .45, wet: .6 });
    },
    roar() {
      throat(46, 1.5, .9, 1.1, .95, [330, 720, 1900], { a: .12, end: .8, wet: .7 });
      throat(69, 1.2, .5, 1.3, 1, [520, 1150, 2600], { at: .05, a: .1, end: .75, wet: .7 }); noise('lowpass', 160, 70, 1, .1, 1.5, .6, { wet: .6 });
    },
    toll(k = 1) { bell(55, .95 * k, 12); bell(58.2, .5 * k, 10, .02); tone('sine', 27.5, 27, .01, 5, .6 * k, { wet: .4 }); },
    web() { noise('highpass', 2400, 1100, 1, .02, .3, .25); },
    dice() { for (let i = 0; i < 7; i++) noise('bandpass', R(1500, 3200), 1100, 7, .001, .03, .4, { at: i * .05 + R(0, .03), wet: .08 }); },
};
// ---- score: slow drones and sparse plucked figures in a mode per region ------------
const MODE = {
  title: { r: 98, s: [0, 2, 3, 7, 8, 12, 14, 15], d: 5.5, pl: .55, dr: .5 }, town: { r: 98, s: [0, 2, 3, 5, 7, 10, 12, 14, 15], d: 4.6, pl: .75, dr: .42 },
    crypt: { r: 73.4, s: [0, 1, 3, 7, 8, 12, 13, 15], d: 7, pl: .34, dr: .8 }, bone: { r: 69.3, s: [0, 1, 3, 5, 8, 12, 13, 15], d: 7.5, pl: .3, dr: .8 },
    cave: { r: 65.4, s: [0, 2, 3, 6, 7, 12, 14, 18], d: 8, pl: .28, dr: .85 }, foundry: { r: 61.7, s: [0, 1, 4, 7, 8, 12, 13, 16], d: 5, pl: .32, dr: 1.0 },
    bell: { r: 55, s: [0, 1, 6, 7, 12, 13, 18, 19], d: 4.2, pl: .4, dr: 1.1 }
};
let mode = 'title', danger = 0, dg = 0, beat = 0; export function music(m) { mode = MODE[m] ? m : 'crypt'; } export function setDanger(x) { danger = x; }
function pluck(f, p, at = 0) {
  const t = now() + at, n = Math.round(ac.sampleRate / f), len = ac.sampleRate * 3 | 0, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
  let l = 0; for (let i = 0; i < n; i++) { l = l * .55 + (Math.random() * 2 - 1) * .45; d[i] = l; }
  for (let i = n; i < len; i++) d[i] = (d[i - n] * .5 + d[i - n + 1 > i - 1 ? i - 1 : i - n + 1] * .5) * .9965; const s = ac.createBufferSource(); s.buffer = b;
  const g = ac.createGain(); g.gain.value = p; s.connect(g); out(g, .8, mus); s.start(t);
}
function pad(f, p, d) {
  const t = now();
  for (const k of [-4, 5]) {
    const s = ac.createOscillator(); s.type = 'sawtooth'; s.frequency.value = f; s.detune.value = k + R(-2, 2); const lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 1.6, t); lp.frequency.linearRampToValueAtTime(f * (3.2 + dg * 3), t + d * .5);
    lp.frequency.linearRampToValueAtTime(f * 1.4, t + d); const g = ac.createGain(); g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(p, t + d * .4); g.gain.linearRampToValueAtTime(.0001, t + d); s.connect(lp).connect(g); out(g, .5, mus); s.start(t);
    s.stop(t + d + .1);
  }
}
// ---- ambience: one steady bed of air per region, with small sounds set far apart --------
/** Filter, pitch and loudness of the air in each kind of place. */
const AIR = { town: ['bandpass', 300, .03], crypt: ['lowpass', 170, .1], bone: ['lowpass', 150, .08], cave: ['lowpass', 190, .11], foundry: ['lowpass', 130, .16], bell: ['lowpass', 210, .11] };
let bed = null; const due = {};
/** True once every lo to hi seconds, however fast the score is running. */
function every(k, lo, hi) {
  const t = now(); if (due[k] === undefined || due[k] > t + hi) { due[k] = t + R(lo * .4, hi); return false; } if (t < due[k]) return false;
  due[k] = t + R(lo, hi); return true;
}
/** The air never starts or stops. It only drifts, too slowly to notice. */
function air() {
  const A = AIR[mode]; if (!A && !bed) return;
  if (!bed) {
    const n = ac.sampleRate * 11 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b;
    s.loop = true; f.Q.value = .5; g.gain.value = 0; s.connect(f).connect(g).connect(amb); s.start(); bed = { f, g, mode: '', next: 0 };
  }
  const t = now(); if (bed.mode === mode && t < bed.next) return; const moved = bed.mode !== mode; bed.mode = mode; bed.next = t + R(9, 18);
  if (A) { if (moved) bed.f.type = A[0]; bed.f.frequency.setTargetAtTime(A[1] * R(.85, 1.15), t, moved ? .5 : 7); }
  bed.g.gain.setTargetAtTime(A ? A[2] * R(.7, 1.05) : 0, t, moved ? 1.5 : 7);
}
function cricket() {
  const f = R(3900, 4500), p = R(.006, .013), gap = R(.5, .75);
  for (let c = 0, n = 2 + Math.floor(R(0, 4)); c < n; c++) for (let i = 0; i < 3; i++) tone('sine', f, f * .985, .006, .022, p,
      { bus: amb, wet: .3, at: c * gap + i * .042 });
}
function owl() { const f = R(330, 370); for (const [at, d, k] of [[0, .3, .7], [.75, .12, .6], [1.0, .55, 1]]) tone('sine', f, f * .93, .07, d, .035 * k, { bus: amb, wet: .9, at }); }
function ambience() {
  air();
  if (mode === 'town') { if (every('cricket', 5, 13)) cricket(); if (every('owl', 45, 110)) owl(); }
  if (mode === 'crypt' && every('drip', 3, 10) || mode === 'cave' && every('drip', 2, 6)) tone('sine', R(900, 1700), R(500, 800), .001, .07, .13, { bus: amb, wet: .9 });
  if (mode === 'bone' && every('bone', 10, 26)) for (let i = 0, n = 1 + Math.floor(R(0, 3)); i < n; i++) noise('bandpass', R(1300, 2300), R(700, 1100), 4, .001,
      .05, .07, { bus: amb, wet: .8, at: i * R(.07, .16) });
  if (mode === 'foundry' && every('rumble', 7, 16)) noise('lowpass', 120, 70, 1, .9, 2.4, .4, { bus: amb, wet: .5 });
}
function tick() {
  if (!on) return; const M = MODE[mode], f = i => M.r * 2 ** (M.s[i] / 12); dg += (danger - dg) * .5;
  if (ac.state === 'running') { try {
    if (beat % 4 === 0) {
      pad(M.r, .13 * M.dr, M.d * 1.9); pad(f([3, 4, 2, 4][(beat / 4) % 4 | 0]) * (Math.random() < .3 ? .5 : 1), .055 * M.dr, M.d * 1.7);
      if (Math.random() < .4) pad(f(5 + (Math.random() * 3 | 0)), .022, M.d * 1.5);
    }
    if (dg > .3) {
      tone('sine', M.r / 2 * 1.5, M.r / 2, .004, .3, .55 * dg, { bus: mus, wet: .3 });
      if (beat % 2) tone('sine', M.r * .75, M.r / 2, .004, .22, .35 * dg, { bus: mus, wet: .3, at: .22 }); if (beat % 4 === 2) pad(f(1), .06 * dg, 2.4);
    }
    else if (Math.random() < M.pl) {
      const n = 1 + (Math.random() * 3 | 0); let i = Math.random() * M.s.length | 0;
      for (let k = 0; k < n; k++) { pluck(f(i) * 2, R(.12, .24), k * M.d / 8 + R(0, .03)); i = clamp(i + (Math.random() * 3 | 0) - 1, 0, M.s.length - 1); }
    }
    ambience();
  } catch { /* keep ticking */ } }
  beat++; setTimeout(tick, (dg > .3 ? .62 : M.d / 4) * 1000);
}
