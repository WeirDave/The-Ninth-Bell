// Every sound is made on the spot. There are no recordings.
import { doorWave } from './creak.js';
let AC = null; export const sound = { mute: false, loud: 1 }; export const wake = () => { try { AC ||= new AudioContext(); AC.resume(); } catch { /* no sound */ } }; export const audio = () => AC;
/** Where every sound ends. A fireball, a mark and four deaths at the same moment together are louder than a speaker can play, and would crackle. Only what is that loud is turned down. */
const ends = new WeakMap(); export function outlet(A) {
  if (!A.createDynamicsCompressor) return A.destination; let c = ends.get(A); if (c) return c;
  c = A.createDynamicsCompressor(); for (const [k, v] of [['threshold', -6], ['knee', 0], ['ratio', 12], ['attack', .002], ['release', .12]]) c[k].value = v;
  // The browser makes everything louder to make up for what is turned down. This takes it back, so that a quiet sound comes out as it went in.
  const back = A.createGain(); back.gain.value = 10 ** (-(6 - 6 / 12) * .6 / 20); c.connect(back).connect(A.destination); ends.set(A, c); return c;
}
/** How loud the settings "Quiet", "Medium" and "Loud" are. */
export const LOUD = [0, .35, .65, 1];
/** Where the sound effects go: through the volume that is set for them, which the music does not share. */
const taps = new WeakMap(); function fx(A) { let v = taps.get(A); if (!v) { v = A.createGain(); v.connect(outlet(A)); taps.set(A, v); } v.gain.value = sound.loud; return v; }
/* A new gain lets everything through until its first value counts, which can be one sample late and is heard as a click. So each begins at 0. */
function tone(f, t, o = {}) { if (!AC || sound.mute) return; const n = AC.currentTime + (o.at || 0), v = AC.createGain(); v.gain.value = 0; v.gain.setValueAtTime(o.v || .12, n); v.gain.exponentialRampToValueAtTime(.0005, n + t); v.connect(fx(AC)); const s = AC.createOscillator(); s.type = o.w || 'square'; s.frequency.setValueAtTime(f, n); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, n + t); s.connect(v); s.start(n); s.stop(n + t); }
let hiss = null; function noise(t, f, v = .2, to) { if (!AC || sound.mute) return; if (!hiss) { hiss = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const n = AC.currentTime, s = AC.createBufferSource(), q = AC.createBiquadFilter(), a = AC.createGain(); a.gain.value = 0; s.buffer = hiss; q.type = 'lowpass'; q.frequency.setValueAtTime(f, n); if (to) q.frequency.exponentialRampToValueAtTime(to, n + t); a.gain.setValueAtTime(v, n); a.gain.exponentialRampToValueAtTime(.0005, n + t); s.connect(q).connect(a).connect(fx(AC)); s.start(n); s.stop(n + t); }
/**
 * The parts of a church bell, as [times the pitch, loudness, share of the ring]. The third is a minor one and the upper parts are not whole
 * multiples: that is what tells a bell from an organ or a gong. The low hum rings longest.
 */
const BELL = [[.5, .5, 1], [1, .6, .75], [1.19, .55, .6], [1.5, .2, .45], [2, .7, .4], [2.52, .25, .25], [3.01, .25, .2], [4.1, .2, .12], [5.4, .12, .07]];
/** `near` runs from 0 to 1. Far away it is quiet and dull, because stone swallows the high parts first. `side` is -1 left to 1 right. */
function toll(near = 1, side = 0) {
  if (!AC || sound.mute) return; const n = AC.currentTime, end = AC.createGain(), dull = AC.createBiquadFilter(), pan = AC.createStereoPanner(), ring = 5 + near * 2;
  end.gain.value = .035 + .165 * near; dull.type = 'lowpass'; dull.frequency.value = 450 + 4500 * near; pan.pan.value = side * .6;
  end.connect(dull).connect(pan).connect(fx(AC));
  // Each part is a pair slightly apart, which makes the slow throb of a heavy bell.
  for (const [r, v, d] of BELL) for (const off of [-.35, .35]) {
    const s = AC.createOscillator(), a = AC.createGain(), t = ring * d; s.type = 'sine'; s.frequency.value = 140 * r + off;
    a.gain.setValueAtTime(.0001, n); a.gain.linearRampToValueAtTime(v / 2, n + .006); a.gain.exponentialRampToValueAtTime(.0005, n + t);
    s.connect(a).connect(end); s.start(n); s.stop(n + t);
  }
}
/** Three doors of each kind are worked out as they are first needed, then taken in turn at slightly different speeds, so that no two in a row are alike. */
const DOORS = { wood: [], great: [] }, opened = { wood: 0, great: 0 };
function door(great = false, speed = 1) {
  if (!AC || sound.mute) return; const k = great ? 'great' : 'wood', i = opened[k]++ % 3;
  if (!DOORS[k][i]) { const w = doorWave(AC.sampleRate, great), b = AC.createBuffer(1, w.length, AC.sampleRate); b.getChannelData(0).set(w); DOORS[k][i] = b; }
  const s = AC.createBufferSource(), a = AC.createGain(); s.buffer = DOORS[k][i]; s.playbackRate.value = (.95 + Math.random() * .1) * speed; a.gain.value = great ? .42 : .3; s.connect(a).connect(fx(AC)); s.start();
}
/** Coins one after the other: each is a high note with a higher one that does not fit it, as thin metal rings. */
function coins() { for (let i = 0; i < 12; i++) { const f = 2300 + Math.random() * 1500, at = i * .055 + Math.random() * .03; tone(f, .16, { at, w: 'sine', v: .05 }); tone(f * 1.52, .09, { at, w: 'triangle', v: .025 }); } }
/** The lid of a chest is a small door: the same latch and hinge, faster and higher. */
export const SFX = { toll, door, coins, glass: () => { tone(1900, .28, { w: 'sine', v: .07 }); tone(2870, .2, { at: .03, w: 'sine', v: .05 }); }, lid: () => door(false, 1.35), knock: (v = 1) => { noise(.05, 2600, .22 * v, 500); tone(310, .05, { to: 150, w: 'triangle', v: .16 * v }); }, meet: () => { noise(.4, 600, .25, 80); tone(95, .5, { to: 45, w: 'triangle', v: .3 }); },  step: () => noise(.09, 420, .5, 130), hit: () => { noise(.12, 1800, .25, 200); tone(170, .12, { to: 60 }); }, miss: () => noise(.12, 3000, .3, 600), roll: () => noise(.1, 320, .6, 140),
  drip: () => { tone(1250, .07, { to: 2100, w: 'sine', v: .05 }); tone(1900, .12, { at: .09, to: 1500, w: 'sine', v: .02 }); }, page: () => noise(.16, 5200, .12, 1500), stairs: () => { for (let i = 0; i < 4; i++) tone(120 - i * 12, .12, { at: i * .17, to: 60, w: 'triangle', v: .16 }); },
  /** The small bell over a shop door. The great bells of Vessen are silent. */
  shop: () => { [1568, 2093].forEach((f, i) => tone(f, .5, { at: i * .09, w: 'sine', v: .07 })); tone(4186, .2, { at: .09, w: 'sine', v: .02 }); },
  won: () => { [294, 440, 587].forEach((f, i) => tone(f, i > 1 ? 1.4 : .3, { at: i * .16, w: 'triangle', v: .13 })); tone(147, 1.6, { at: .32, w: 'sine', v: .14 }); },
  lost: () => { [220, 175, 147].forEach((f, i) => tone(f, .9, { at: i * .34, w: 'triangle', v: .13 })); tone(73.4, 2.2, { at: .68, w: 'sine', v: .2 }); }, crash: () => { noise(.35, 2400, .32, 180); tone(120, .2, { to: 45, w: 'triangle', v: .25 }); }, fire: () => noise(.5, 1400, .22, 120), /** A trap: the click of its spring, and then what it lets loose. */
  spring: kind => { tone(1500, .05, { to: 500, v: .1 }); if (kind === 'darts') for (let i = 0; i < 4; i++) tone(900 + i * 120, .09, { at: .05 + i * .03, to: 260, w: 'triangle', v: .09 }); else if (kind === 'blade') { noise(.35, 700, .3, 5200); tone(880, .5, { at: .1, to: 820, w: 'sine', v: .05 }); } else if (kind === 'stones') noise(.5, 260, .4, 900); else for (let i = 0; i < 3; i++) tone(620 + i * 210, .14, { at: .05 + i * .025, to: 300, v: .07 }); },
  // The spells and prayers that are chosen after a rest. Each family has a sound of its own: cold rings high, acid hisses, prayers are a chord.
  cold: () => { noise(.7, 7000, .16, 900); for (let i = 0; i < 5; i++) tone(2100 + (i * 7 % 5) * 330, .3, { at: i * .05, to: 1500, w: 'sine', v: .05 }); },
  hail: () => { for (let i = 0; i < 9; i++) tone(1700 + (i * 5 % 7) * 260, .07, { at: i * .06, to: 700, w: 'triangle', v: .08 }); noise(.8, 5200, .22, 500); },
  acid: () => { noise(.7, 5200, .13, 2400); tone(300, .5, { to: 90, w: 'sawtooth', v: .05 }); }, spark: () => { noise(.12, 7500, .16, 1500); tone(1500, .12, { to: 420, w: 'sawtooth', v: .07 }); },
  charm: () => { for (let i = 0; i < 6; i++) tone([784, 988, 1175, 1568, 1175, 1568][i], .28, { at: i * .07, w: 'sine', v: .07 }); }, order: () => { tone(180, .3, { to: 130, w: 'sawtooth', v: .14 }); tone(360, .4, { at: .12, to: 250, w: 'triangle', v: .14 }); },
  slow: () => { tone(620, .7, { to: 110, w: 'triangle', v: .13 }); tone(410, .8, { at: .08, to: 80, w: 'sine', v: .1 }); }, ward: () => { [523, 659, 988].forEach((f, i) => tone(f, .8, { at: i * .05, w: 'sine', v: .08 })); },
  stone: () => { noise(.35, 420, .32, 120); tone(130, .3, { to: 60, w: 'triangle', v: .22 }); }, pillar: () => { noise(.9, 2600, .4, 90); [196, 294, 392].forEach(f => tone(f, .9, { w: 'sine', v: .1 })); },
  boom: () => { noise(.8, 1600, .45, 60); tone(110, .5, { to: 30, w: 'triangle', v: .4 }); }, zap: () => { tone(1800, .22, { to: 120, w: 'sawtooth' }); noise(.25, 6000, .2, 400); }, kindle: () => { noise(.7, 900, .16, 2600); for (let i = 0; i < 5; i++) tone([262, 392, 523, 784, 1175][i], .9, { at: .12 + i * .11, w: 'sine', v: .09 }); }, level: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, i > 2 ? 1.1 : .16, { at: i * .13, w: 'triangle', v: .13 })); tone(262, 1.2, { at: .39, w: 'sine', v: .1 }); }, heal: () => { for (let i = 0; i < 4; i++) tone([523, 659, 784, 1046][i], .22, { at: i * .06, w: 'triangle', v: .1 }); }, magic: () => { tone(420, .25, { to: 900, w: 'triangle' }); }, bell: () => { for (const [f, v] of [[98, .3], [196, .16], [247, .1], [392, .06]]) tone(f, 2.4, { w: 'sine', v }); }, die: () => tone(240, .4, { to: 50, w: 'sawtooth', v: .1 }), tick: () => tone(660, .03, { v: .04 }), no: () => tone(140, .09, { v: .07 }) };

