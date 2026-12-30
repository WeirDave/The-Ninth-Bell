// Every sound is made on the spot. There are no recordings.
import { RATE, spellWave } from './arcana.js';
import { BLOWS, DEEDS, blowWave } from './blows.js';
import { bellWave, GREAT, SMALL } from './bronze.js';
import { prayerWave } from './choir.js';
import { doorWave } from './creak.js';
import { craftWave } from './cunning.js';
import { dropWave, DROPS } from './drip.js';
import { FLOORS, stepWave } from './footfall.js';
import { musterWave } from './muster.js';
import { make } from './spellsound.js';
import { boltAt, solvedWave } from './tumblers.js';
import { clickWave, strikeWave, shaken, thrown } from './clatter.js';
let AC = null;
export const sound = { mute: false, loud: 1 };
export const wake = () => {
  try {
    // Not the shortest delay there is, but one that a busy computer keeps up with.
    AC ||= new AudioContext({ latencyHint: 'balanced' });
    AC.resume();
  } catch {
    /* no sound */
  }
};
export const audio = () => AC;
/** Where every sound ends. A fireball, a mark and four deaths at the same moment together are louder than a speaker can play, and would crackle. Only what is that loud is turned down. */
const ends = new WeakMap();
export function outlet(A) {
  if (!A.createDynamicsCompressor) return A.destination;
  let c = ends.get(A);
  if (c) return c;
  c = A.createDynamicsCompressor();
  for (const [k, v] of [
    ['threshold', -6],
    ['knee', 0],
    ['ratio', 12],
    ['attack', 0.002],
    ['release', 0.12],
  ])
    c[k].value = v;
  // The browser makes everything louder to make up for what is turned down. This takes it back, so that a quiet sound comes out as it went in.
  const back = A.createGain();
  back.gain.value = 10 ** ((-(6 - 6 / 12) * 0.6) / 20);
  // Behind it all, a room with a spell of silence on it can take every sound away.
  const last = A.createGain();
  last.gain.value = still ? 0 : 1;
  c.connect(back).connect(last).connect(A.destination);
  ends.set(A, c);
  lasts.set(A, last);
  return c;
}
const lasts = new WeakMap();
let still = false;
/** Takes away everything that can be heard, music too, or gives it back. It fades within a step or two, as if the party walked in or out. */
export function quell(on) {
  if (on === still) return;
  still = on;
  const g = AC && lasts.get(AC)?.gain;
  if (!g) return;
  g.cancelScheduledValues(AC.currentTime);
  g.setTargetAtTime(on ? 0 : 1, AC.currentTime, 0.1);
}
/** How loud the settings "Off", "Quiet", "Medium", "Loud" and "Whisper" are, for the sounds and for the music. "Whisper" is a quarter of "Quiet". */
export const LOUD = [0, 0.35, 0.65, 1, 0.0875];
/** Where the sound effects go: through the volume that is set for them, which the music does not share. */
const taps = new WeakMap();
function fx(A) {
  let v = taps.get(A);
  if (!v) {
    v = A.createGain();
    v.connect(outlet(A));
    taps.set(A, v);
  }
  v.gain.value = sound.loud;
  return v;
}
/** The loudness of a sound of `t` seconds: at once, or `rise` seconds after its beginning, and then ever less. */
function fades(a, n, t, v, rise = 0) {
  if (rise) {
    a.gain.setValueAtTime(0, n);
    a.gain.linearRampToValueAtTime(v, n + rise);
  } else a.gain.setValueAtTime(v, n);
  a.gain.exponentialRampToValueAtTime(0.0005, n + t);
}
/* A new gain lets everything through until its first value counts, which can be one sample late and is heard as a click. So each begins at 0. */
function tone(f, t, o = {}) {
  if (!AC || sound.mute) return;
  const n = AC.currentTime + (o.at || 0),
    v = AC.createGain();
  v.gain.value = 0;
  fades(v, n, t, o.v || 0.12, o.rise);
  v.connect(fx(AC));
  const s = AC.createOscillator();
  s.type = o.w || 'square';
  s.frequency.setValueAtTime(f, n);
  if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, n + t);
  s.connect(v);
  s.start(n);
  s.stop(n + t);
}
let hiss = null;
/** A rush of air. `o.kind` is the filter it goes through, `o.at` when it begins, and `o.rise` how long it swells. */
function noise(t, f, v = 0.2, to, o = {}) {
  if (!AC || sound.mute) return;
  if (!hiss) {
    hiss = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const n = AC.currentTime + (o.at || 0),
    s = AC.createBufferSource(),
    q = AC.createBiquadFilter(),
    a = AC.createGain();
  a.gain.value = 0;
  s.buffer = hiss;
  // It is one second long, and some sounds are longer.
  s.loop = true;
  q.type = o.kind || 'lowpass';
  q.frequency.setValueAtTime(f, n);
  if (to) q.frequency.exponentialRampToValueAtTime(to, n + t);
  fades(a, n, t, v, o.rise);
  s.connect(q).connect(a).connect(fx(AC));
  s.start(n);
  s.stop(n + t);
}
const BELLS = {};
/** A bell of this pitch, worked out when it first rings. Half the usual rate holds all that a bell has to say. */
function bronze(f, long) {
  if (!BELLS[f]) {
    const w = bellWave(22050, f, long);
    BELLS[f] = AC.createBuffer(1, w.length, 22050);
    BELLS[f].getChannelData(0).set(w);
  }
  const s = AC.createBufferSource();
  s.buffer = BELLS[f];
  return s;
}
/** `near` runs from 0 to 1. Far away it is quiet and dull, because stone swallows the high parts first. `side` is -1 left to 1 right. */
function toll(near = 1, side = 0) {
  if (!AC || sound.mute) return;
  const end = AC.createGain(),
    dull = AC.createBiquadFilter(),
    pan = AC.createStereoPanner(),
    s = bronze(GREAT, 10);
  end.gain.value = 0.08 + 0.38 * near;
  dull.type = 'lowpass';
  dull.frequency.value = 500 + 7500 * near;
  pan.pan.value = side * 0.6;
  s.connect(end).connect(dull).connect(pan).connect(fx(AC));
  s.start();
}
/** A drop of water, now from one side and now from the other, nearer or further away. */
const drops = [];
let fallen = 0;
function drip() {
  if (!AC || sound.mute) return;
  const i = fallen++ % DROPS.length;
  if (!drops[i]) {
    const w = dropWave(AC.sampleRate, i);
    drops[i] = AC.createBuffer(1, w.length, AC.sampleRate);
    drops[i].getChannelData(0).set(w);
  }
  const s = AC.createBufferSource(),
    a = AC.createGain(),
    pan = AC.createStereoPanner();
  s.buffer = drops[i];
  s.playbackRate.value = 0.94 + Math.random() * 0.12;
  a.gain.value = 0.035 + Math.random() * 0.03;
  pan.pan.value = Math.random() * 1.4 - 0.7;
  s.connect(a).connect(pan).connect(fx(AC));
  s.start();
}
/** The sound of a prayer, worked out when it is first heard. Half the usual rate holds every part of a voice that is used. */
const PRAYED = {};
function pray(id) {
  if (!AC || sound.mute) return;
  if (!PRAYED[id]) {
    const w = prayerWave(22050, id);
    PRAYED[id] = AC.createBuffer(1, w.length, 22050);
    PRAYED[id].getChannelData(0).set(w);
  }
  const s = AC.createBufferSource(),
    a = AC.createGain();
  s.buffer = PRAYED[id];
  a.gain.value = 0.4;
  s.connect(a).connect(fx(AC));
  s.start();
}
/** The sound of a mage's spell, worked out when it is first heard. */
const CONJURED = {};
function conjure(id) {
  if (!AC || sound.mute) return;
  if (!CONJURED[id]) {
    const w = spellWave(id);
    CONJURED[id] = AC.createBuffer(1, w.length, RATE);
    CONJURED[id].getChannelData(0).set(w);
  }
  const s = AC.createBufferSource();
  s.buffer = CONJURED[id];
  s.connect(fx(AC));
  s.start();
}
/** Three doors of each kind are worked out as they are first needed, then taken in turn at slightly different speeds, so that no two in a row are alike. */
const DOORS = { wood: [], great: [] },
  opened = { wood: 0, great: 0 };
function door(great = false, speed = 1) {
  if (!AC || sound.mute) return;
  const k = great ? 'great' : 'wood',
    i = opened[k]++ % 3;
  if (!DOORS[k][i]) {
    const w = doorWave(AC.sampleRate, great),
      b = AC.createBuffer(1, w.length, AC.sampleRate);
    b.getChannelData(0).set(w);
    DOORS[k][i] = b;
  }
  const s = AC.createBufferSource(),
    a = AC.createGain();
  s.buffer = DOORS[k][i];
  s.playbackRate.value = (0.95 + Math.random() * 0.1) * speed;
  a.gain.value = great ? 0.42 : 0.3;
  s.connect(a).connect(fx(AC));
  s.start();
}
/** A drum and a bugle call the party to arms, on the screen that shows who is in a room before the fight. */
let call = null;
function muster() {
  if (!AC || sound.mute) return;
  if (!call) {
    const w = musterWave(AC.sampleRate);
    call = AC.createBuffer(1, w.length, AC.sampleRate);
    call.getChannelData(0).set(w);
  }
  const s = AC.createBufferSource(),
    a = AC.createGain();
  s.buffer = call;
  a.gain.value = 0.3;
  s.connect(a).connect(fx(AC));
  s.start();
}
/** Coins one after the other: each is a high note with a higher one that does not fit it, as thin metal rings. */
function coins() {
  for (let i = 0; i < 12; i++) {
    const f = 2300 + Math.random() * 1500,
      at = i * 0.055 + Math.random() * 0.03;
    tone(f, 0.16, { at, w: 'sine', v: 0.05 });
    tone(f * 1.52, 0.09, { at, w: 'triangle', v: 0.025 });
  }
}
/** A few waves of each kind, worked out when dice are first heard. They are taken in turn at slightly different speeds, so that no two in a row are alike. */
const DICE = { click: [], strike: [] },
  taken = { click: 0, strike: 0 },
  KINDS = 6;
function die(k, v, at) {
  const i = taken[k]++ % KINDS;
  if (!DICE[k][i]) {
    const w = (k === 'click' ? clickWave : strikeWave)(AC.sampleRate);
    DICE[k][i] = AC.createBuffer(1, w.length, AC.sampleRate);
    DICE[k][i].getChannelData(0).set(w);
  }
  const s = AC.createBufferSource(),
    a = AC.createGain();
  s.buffer = DICE[k][i];
  s.playbackRate.value = 0.93 + Math.random() * 0.14;
  a.gain.value = v;
  s.connect(a).connect(fx(AC));
  s.start(AC.currentTime + at);
}
/** A die strikes the table once, for dice whose bounces are seen one by one. */
function clack(v = 1) {
  if (AC && !sound.mute) die('strike', 0.45 * v, 0);
}
/** Several dice are shaken in the hand. */
function dice(v = 1) {
  if (!AC || sound.mute) return;
  for (const [t, q] of shaken()) die('click', 0.3 * v * q, t);
}
/** `n` dice are thrown and come to rest within `long` seconds. */
function tumble(v = 1, long = 0.55, n = 1) {
  if (!AC || sound.mute) return;
  for (let i = 0; i < n; i++) for (const [t, q] of thrown(long - i * 0.03)) die('strike', 0.45 * v * q, t + i * 0.03);
}
/** The small bell, `speed` times as high as it was cast. */
function ding(speed = 1, v = 0.28) {
  if (!AC || sound.mute) return;
  const s = bronze(SMALL, 4),
    a = AC.createGain();
  s.playbackRate.value = speed;
  a.gain.value = v;
  s.connect(a).connect(fx(AC));
  s.start();
}
/** Four of each blow are worked out as they are first needed and taken in turn, so that no two in a row are alike. A deed is heard far less often, and one will do. */
const STRUCK = {},
  blows = {};
function blow(id, wait = 0) {
  if (!AC || sound.mute) return;
  const L = (STRUCK[id] ||= []),
    i = (blows[id] = (blows[id] ?? -1) + 1) % (BLOWS[id] ? 4 : 1);
  if (!L[i]) {
    const w = blowWave(AC.sampleRate, id);
    L[i] = AC.createBuffer(1, w.length, AC.sampleRate);
    L[i].getChannelData(0).set(w);
  }
  const s = AC.createBufferSource();
  s.buffer = L[i];
  s.connect(fx(AC));
  s.start(AC.currentTime + wait);
}
/** A swing that lands, or does not, `within` seconds from now. Some blows are heard coming, so they begin a little earlier. */
function swing(id, within = 0) {
  blow(id, Math.max(0, within - (BLOWS[id][3] || 0)));
}
/** A shot, a throw, or something that a thief does. Four of each are taken in turn, as with the blows. `speed` is for a fight that is played faster. */
const CRAFTED = {},
  crafts = {};
function craft(id, speed = 1) {
  if (!AC || sound.mute) return;
  const L = (CRAFTED[id] ||= []),
    i = (crafts[id] = (crafts[id] ?? -1) + 1) % 4;
  if (!L[i]) {
    const w = craftWave(AC.sampleRate, id);
    L[i] = AC.createBuffer(1, w.length, AC.sampleRate);
    L[i].getChannelData(0).set(w);
  }
  const s = AC.createBufferSource();
  s.buffer = L[i];
  s.playbackRate.value = (0.97 + Math.random() * 0.06) * speed;
  s.connect(fx(AC));
  s.start();
}
/** A lock with `n` dials is solved, `up` half steps higher or lower, as the music of the lock is. It is worked out beforehand, when the lock is looked at, so that it comes at once. */
const SOLVED = {};
function solved(n, up) {
  const id = n + '/' + up;
  if (!SOLVED[id]) {
    const w = solvedWave(AC.sampleRate, n, up);
    SOLVED[id] = AC.createBuffer(1, w.length, AC.sampleRate);
    SOLVED[id].getChannelData(0).set(w);
  }
  return SOLVED[id];
}
/** Returns after how many seconds the bolt is heard, or 0 if nothing is. */
function unlock(n = 3, up = 0) {
  if (!AC || sound.mute || !sound.loud) return 0;
  const s = AC.createBufferSource();
  s.buffer = solved(n, up);
  s.connect(fx(AC));
  s.start();
  return boltAt(n);
}
/** Six steps of each floor are worked out as they are first needed and taken in turn, at slightly different speeds and loudness. Left and right take turns too. */
const STEPS = {};
let trod = 0;
function step(floor = 'stone') {
  if (!AC || sound.mute) return;
  const L = (STEPS[floor] ||= []),
    i = trod++ % 6;
  if (!L[i]) {
    const w = stepWave(AC.sampleRate, floor);
    L[i] = AC.createBuffer(1, w.length, AC.sampleRate);
    L[i].getChannelData(0).set(w);
  }
  const s = AC.createBufferSource(),
    a = AC.createGain(),
    pan = AC.createStereoPanner();
  s.buffer = L[i];
  s.playbackRate.value = 0.94 + Math.random() * 0.12;
  a.gain.value = FLOORS[floor][1] * (0.82 + Math.random() * 0.3);
  pan.pan.value = i % 2 ? 0.09 : -0.09;
  s.connect(a).connect(pan).connect(fx(AC));
  s.start();
}
/** The lid of a chest is a small door: the same latch and hinge, faster and higher. */
export const SFX = {
  ...Object.fromEntries(Object.keys(DEEDS).map(id => [id, () => blow(id)])),
  ...make({ tone, noise, bell: ding, pray, conjure }),
  swing,
  craft,
  unlock,
  /** Works out the sound of a solved lock before it is needed. */
  readyLock: (n, up) => {
    if (AC && !sound.mute) solved(n, up);
  },
  ...Object.fromEntries(['hide', 'dial', 'rattle', 'jam', 'notice', 'disarm'].map(id => [id, () => craft(id)])),
  toll,
  door,
  coins,
  muster,
  clack,
  dice,
  tumble,
  glass: () => {
    tone(1900, 0.28, { w: 'sine', v: 0.07 });
    tone(2870, 0.2, { at: 0.03, w: 'sine', v: 0.05 });
  },
  lid: () => door(false, 1.35),
  knock: (v = 1) => {
    noise(0.05, 2600, 0.22 * v, 500);
    tone(310, 0.05, { to: 150, w: 'triangle', v: 0.16 * v });
  },
  meet: () => {
    noise(0.4, 600, 0.25, 80);
    tone(95, 0.5, { to: 45, w: 'triangle', v: 0.3 });
  },
  step,
  /** A great deal of water goes down a hole that is too small for it. */
  drain: () => {
    door(true, 0.8);
    noise(6, 900, 0.3, 160);
    for (let i = 0; i < 26; i++) {
      const f = 110 + ((i * 53) % 90);
      tone(f, 0.14, { at: 1 + i * 0.2 + ((i * 7) % 5) * 0.03, to: f * 1.9, w: 'sine', v: 0.05 + i * 0.003 });
    }
  },
  hit: () => {
    noise(0.12, 1800, 0.25, 200);
    tone(170, 0.12, { to: 60 });
  },
  miss: () => noise(0.12, 3000, 0.3, 600),
  roll: () => noise(0.1, 320, 0.6, 140),
  drip,
  page: () => noise(0.16, 5200, 0.12, 1500),
  stairs: () => {
    for (let i = 0; i < 4; i++) tone(120 - i * 12, 0.12, { at: i * 0.17, to: 60, w: 'triangle', v: 0.16 });
  },
  /** The small bell over a shop door. The great bells of Vessen are silent. */
  shop: () => {
    [1568, 2093].forEach((f, i) => tone(f, 0.5, { at: i * 0.09, w: 'sine', v: 0.07 }));
    tone(4186, 0.2, { at: 0.09, w: 'sine', v: 0.02 });
  },
  won: () => {
    [294, 440, 587].forEach((f, i) => tone(f, i > 1 ? 1.4 : 0.3, { at: i * 0.16, w: 'triangle', v: 0.13 }));
    tone(147, 1.6, { at: 0.32, w: 'sine', v: 0.14 });
  },
  lost: () => {
    [220, 175, 147].forEach((f, i) => tone(f, 0.9, { at: i * 0.34, w: 'triangle', v: 0.13 }));
    tone(73.4, 2.2, { at: 0.68, w: 'sine', v: 0.2 });
  },
  crash: () => {
    noise(0.35, 2400, 0.32, 180);
    tone(120, 0.2, { to: 45, w: 'triangle', v: 0.25 });
  },
  fire: () => noise(0.5, 1400, 0.22, 120) /** A trap: the click of its spring, and then what it lets loose. */,
  spring: kind => {
    tone(1500, 0.05, { to: 500, v: 0.1 });
    if (kind === 'darts') for (let i = 0; i < 4; i++) tone(900 + i * 120, 0.09, { at: 0.05 + i * 0.03, to: 260, w: 'triangle', v: 0.09 });
    else if (kind === 'blade') {
      noise(0.35, 700, 0.3, 5200);
      tone(880, 0.5, { at: 0.1, to: 820, w: 'sine', v: 0.05 });
    } else if (kind === 'stones') noise(0.5, 260, 0.4, 900);
    else for (let i = 0; i < 3; i++) tone(620 + i * 210, 0.14, { at: 0.05 + i * 0.025, to: 300, v: 0.07 });
  },
  cold: () => {
    noise(0.7, 7000, 0.16, 900);
    for (let i = 0; i < 5; i++) tone(2100 + ((i * 7) % 5) * 330, 0.3, { at: i * 0.05, to: 1500, w: 'sine', v: 0.05 });
  },
  /** The hammer of light comes down. */
  smite: () => {
    noise(0.5, 1400, 0.4, 70);
    tone(120, 0.45, { to: 38, w: 'triangle', v: 0.35 });
    [392, 587, 988].forEach(f => tone(f, 1.1, { w: 'sine', v: 0.07 }));
  },
  boom: () => {
    noise(0.8, 1600, 0.45, 60);
    tone(110, 0.5, { to: 30, w: 'triangle', v: 0.4 });
  },
  kindle: () => {
    noise(0.7, 900, 0.16, 2600);
    for (let i = 0; i < 5; i++) tone([262, 392, 523, 784, 1175][i], 0.9, { at: 0.12 + i * 0.11, w: 'sine', v: 0.09 });
  },
  level: () => {
    [392, 523, 659, 784].forEach((f, i) => tone(f, i > 2 ? 1.1 : 0.16, { at: i * 0.13, w: 'triangle', v: 0.13 }));
    tone(262, 1.2, { at: 0.39, w: 'sine', v: 0.1 });
  },
  heal: () => {
    for (let i = 0; i < 4; i++) tone([523, 659, 784, 1046][i], 0.22, { at: i * 0.06, w: 'triangle', v: 0.1 });
  },
  magic: () => {
    tone(420, 0.25, { to: 900, w: 'triangle' });
  },
  /** A small church bell, for whatever is done or decided. */
  bell: () => ding(),
  die: () => tone(240, 0.4, { to: 50, w: 'sawtooth', v: 0.1 }),
  /** Somebody's turn is over, and the next in the party follows. Two falling notes, so that it is not taken for a click on a button. */
  next: () => {
    tone(587, 0.12, { w: 'triangle', v: 0.13 });
    tone(392, 0.24, { at: 0.09, w: 'triangle', v: 0.13 });
  },
  tick: () => tone(660, 0.03, { v: 0.04 }),
  no: () => tone(140, 0.09, { v: 0.07 }),
};
