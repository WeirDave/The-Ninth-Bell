// The music: six tunes, written out below and played on the spot by four voices, as on an old console. There are no recordings.
import { sound, audio, outlet } from './sound.js';

/**
 * A tune is sections of bars, played in the order that `order` gives, and then again from the start. A bar is its chord, a colon, and one entry
 * for every step: a note, `.` to hold the one before, or `-` for silence. The voices under the melody follow from the chord. `step` is in seconds.
 *
 * - `bass`: one entry a step, 1 the root, 5 the fifth, 8 the octave.
 * - `arp`: two entries a step, each a note of the chord, counted from 0; 3 is the root again, an octave higher.
 * - `drum`: one entry a step, k the low drum, s the snare, h the light tick.
 * - `toll`: steps of every other bar on which a bell is struck.
 */
export const TUNES = {
  title: {
    step: .22, order: 'AABB', lead: .1, bass: '1-1-5-8-', arp: '0123012301230123', drum: 'k-h-s-hh',
    A: ['Am: a4 . c5 . e5 . d5 c5', 'Am: b4 . c5 . a4 . . -', 'F: f4 . a4 . c5 . b4 a4', 'G: b4 . g4 . d5 . . -', 'Am: a4 . c5 . e5 . d5 c5', 'F: a5 . . g5 f5 . e5 d5', 'G: d5 . b4 . g5 . f5 d5', 'E: e5 . . . g#4 . b4 .'],
    B: ['C: c5 . e5 . g5 . e5 .', 'G: d5 . b4 . g4 . . -', 'Am: c5 . a4 . e5 . c5 .', 'Em: b4 . . . g4 . . -', 'F: a4 . c5 . f5 . e5 c5', 'C: e5 . . d5 c5 . g4 .', 'Dm: d5 . f5 . a5 . f5 d5', 'E: e5 . b4 . g#4 . . -'],
  },
  // A jig, six steps to the bar.
  town: {
    step: .18, order: 'AABB', lead: .085, bass: '1--5--', arp: '--1-2---1-2-', drum: 'k-hs-h',
    A: ['G: d5 . b4 g4 b4 d5', 'G: g5 . d5 b4 . d5', 'C: e5 . c5 g4 c5 e5', 'D: d5 . a4 f#4 . a4', 'G: b4 . d5 g5 . d5', 'Em: e5 . g5 b4 . e5', 'D: a4 d5 f#5 e5 d5 c5', 'G: b4 . g4 g4 . -'],
    B: ['Em: b4 . e5 g5 . e5', 'D: f#5 . d5 a4 . d5', 'C: e5 . g5 e5 . c5', 'G: d5 . b4 g4 . -', 'Am: c5 . e5 a5 . e5', 'G: d5 . g5 b5 . g5', 'D: a5 g5 f#5 e5 d5 c5', 'G: b4 . g4 g4 . -'],
  },
  // On tiptoe. Section C has no melody, because this is the tune that is heard for longest.
  halls: {
    step: .27, order: 'AACBAC', lead: .075, bass: '1---5---', arp: '0---1---2---1---', drum: 'k---h---',
    A: ['Dm: d4 - f4 - a4 - g#4 -', 'Dm: a4 . . - f4 - d4 -', 'A#: a#3 - d4 - f4 - e4 -', 'A: c#4 . . - - - - -', 'Dm: d4 - f4 - a4 - c5 -', 'Gm: a#4 . . - g4 - d4 -', 'A: e4 - g4 - c#5 - a#4 -', 'A: a4 . . - - - - -'],
    B: ['Gm: g4 . a#4 . d5 . . .', 'Dm: a4 . f4 . d4 . . .', 'D#: d#4 . g4 . a#4 . . .', 'A: a4 . . . c#4 . . -', 'Gm: a#4 . d5 . g5 . . .', 'Dm: f5 . d5 . a4 . . .', 'A: c#5 . a4 . g4 . e4 .', 'Dm: d4 . . . - - - -'],
    C: ['Dm: - - - - - - - -', 'A#: - - - - - - - -', 'Gm: - - - - - - - -', 'A: - - - - - - - -'],
  },
  // The Ossuary: slow and even, like a hymn that somebody hums. No drums.
  bones: {
    step: .33, order: 'ACBAC', lead: .075, bass: '1-------', arp: '0-1-2-3-2-1-2-1-', drum: '--------',
    A: ['Gm: d5 . . . a#4 . g4 .', 'D#: g4 . . . a#4 . . -', 'Cm: c5 . . . d#5 . c5 .', 'D: a4 . . . . . - -', 'Gm: d5 . . . f5 . d5 .', 'D#: d#5 . . . a#4 . . -', 'Cm: c5 . a4 . g4 . f#4 .', 'Gm: g4 . . . . . - -'],
    B: ['A#: f4 . . . a#4 . . .', 'F: a4 . . . c5 . . .', 'Gm: a#4 . . . d5 . . .', 'D: d5 . c5 . a4 . f#4 .', 'D#: g4 . . . a#4 . . .', 'Cm: g4 . . . d#4 . . .', 'D: a4 . . . f#4 . . .', 'Gm: g4 . . . - - - -'],
    C: ['Gm: - - - - - - - -', 'D#: - - - - - - - -', 'Cm: - - - - - - - -', 'D: - - - - - - - -'],
  },
  // The Foundry: a hammer that never stops, and over it short phrases that wait for it.
  works: {
    step: .24, order: 'ACBAC', lead: .08, bass: '1-1---5-', arp: '0-------2-------', drum: 'k-----s-',
    A: ['Em: e4 . - - g4 . - -', 'Em: b4 . . a4 g4 . - -', 'C: c5 . . . g4 . - -', 'B: f#4 . . . d#4 . - -', 'Em: e4 . - - g4 . - -', 'Am: c5 . . b4 a4 . - -', 'F: a4 . . . c5 . - -', 'B: b4 . . . . . - -'],
    B: ['Am: a4 . c5 . e5 . . .', 'Em: g4 . b4 . e5 . . .', 'F: f4 . a4 . c5 . . .', 'B: d#5 . . . b4 . . .', 'Am: e5 . c5 . a4 . . .', 'Em: b4 . g4 . e4 . . .', 'F: c5 . a4 . f4 . . .', 'B: f#4 . . . d#4 . . .'],
    C: ['Em: - - - - - - - -', 'C: - - - - - - - -', 'Am: - - - - - - - -', 'B: - - - - - - - -'],
  },
  // A lock that is being worked on: short, picked notes over a ticking that never stops.
  lock: {
    step: .19, order: 'AABB', lead: .085, bass: '1-----1-', arp: '0-----1-----2---', drum: 'h-h-h-hh',
    A: ['Am: a4 - - e4 - - a4 -', 'Am: c5 - b4 - g#4 - - -', 'F: a4 - - f4 - - a4 -', 'E: g#4 - f4 - e4 - - -', 'Am: a4 - - e4 - - a4 -', 'Dm: d5 - c5 - a4 - - -', 'E: b4 - - g#4 - - f4 -', 'E: e4 . . . - - - -'],
    B: ['Dm: d5 - - a4 - - d5 -', 'Am: c5 - - a4 - - e4 -', 'A#: d5 - - a#4 - - f4 -', 'E: e4 - f4 - g#4 - b4 -', 'Dm: f5 - e5 - d5 - - -', 'Am: e5 - c5 - a4 - - -', 'F: c5 - a4 - f4 - - -', 'E: e4 . . . - - - -'],
  },
  // Low and heavy, over war drums. Most chords are minor, and F and B flat pull against E. A run of major chords with high, quick notes makes a fight sound merry.
  fight: {
    step: .205, order: 'AABB', lead: .095, bass: '11-111-5', arp: '0---1---0---2---', drum: 'k-kks-k-', toll: [0],
    A: ['Em: e4 . . f4 e4 . - -', 'Em: g4 . . f4 e4 . b3 .', 'F: c4 . . . a3 . - -', 'Em: b3 . . . . . - -', 'Em: e4 . . f4 e4 . g4 .', 'A#: a#4 . . . f4 . d4 .', 'F: a4 . . g4 f4 . c4 .', 'B: d#4 . . . f#4 . b3 .'],
    B: ['Am: c5 . . b4 a4 . e4 .', 'Fm: g#4 . . . f4 . - -', 'Em: g4 . . f#4 e4 . b3 .', 'Em: e4 . . . - - - -', 'Cm: d#5 . . d5 c5 . g4 .', 'Gm: a#4 . . . g4 . d4 .', 'F: a4 . g4 . f4 . c4 .', 'B: b3 . . . d#4 . f#4 .'],
  },
  // Two short strokes and a rest, as the ninth bell rings in the story.
  bell: {
    step: .2, order: 'AABB', lead: .09, bass: '1-11--5-', arp: '3210321032103210', drum: 'k--ks---', toll: [0, 2],
    A: ['Cm: c5 . . g4 d#5 . . d5', 'Cm: c5 . g4 . . . - -', 'G#: c5 . . g#4 d#5 . . f5', 'G: d5 . . . b4 . . -', 'Cm: g5 . . d#5 c5 . . d5', 'Fm: d#5 . . c5 g#4 . . -', 'C#: f5 . . c#5 g#4 . . c#5', 'G: b4 . d5 . g5 . . -'],
    B: ['G#: d#5 . c5 . g#4 . c5 .', 'A#: d5 . a#4 . f4 . . -', 'Cm: d#5 . g5 . c6 . a#5 .', 'Cm: g5 . . . d#5 . . -', 'Fm: g#5 . g5 . f5 . d#5 .', 'Cm: d#5 . d5 . c5 . . -', 'C#: c#5 . f5 . g#5 . f5 .', 'G: g5 . f5 . d5 . b4 .'],
  },
};
const NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
/** Notes are counted in half steps, 69 being the a of 440. */
export const pitch = s => { const m = /^([a-g]#?)(\d)$/.exec(s), n = m ? NAMES.indexOf(m[1]) : -1; if (n < 0) throw Error(`no such note: ${s}`); return 12 * (+m[2] + 1) + n; };
const hz = n => 440 * 2 ** ((n - 69) / 12);

/** Everything a tune plays, by step: [voice, pitch, length in steps, loudness]. */
export function score(T) {
  const out = []; let nth = 0;
  for (const part of T.order) for (const line of T[part]) {
    const [chord, notes] = line.split(': '), row = notes.split(' '), n = row.length, root = pitch(chord.replace('m', '').toLowerCase() + '2'), triad = [0, chord.endsWith('m') ? 3 : 4, 7, 12];
    for (let i = 0; i < n; i++) {
      const at = []; out.push(at);
      if (row[i] !== '.' && row[i] !== '-') { let l = 1; while (row[i + l] === '.') l++; at.push(['lead', pitch(row[i]), l, T.lead]); }
      const b = T.bass[i], d = T.drum[i]; if (b !== '-') at.push(['bass', root + { 1: 0, 5: 7, 8: 12 }[b], 1, .15]);
      for (const k of [0, 1]) { const a = T.arp[i * 2 + k]; if (a !== '-') at.push(['arp', root + 24 + triad[a], .5, .03, k / 2]); }
      if (d !== '-') at.push([d, 0, 0, { k: .16, s: .06, h: .02 }[d]]);
      if (nth % 2 === 0 && T.toll?.includes(i)) at.push(['toll', root + 12, 0, .07]);
    }
    nth++;
  }
  return out;
}

/** What is heard where: [tune, half steps up or down], or null for silence. The tune of the halls sinks with every new kind of level. */
export function tuneFor({ title, making, old, S, R, F }) {
  if (title || making) return ['title', 0]; const q = old ? R : S; if (!q) return ['title', 0];
  if (q.stage === 'lost') return null; if (q.stage === 'intro' || q.stage === 'done') return ['title', 0];
  if (q.stage === 'fight') return [F?.goal === 'prior' ? 'bell' : 'fight', 0];
  if (old) return ['halls', 0]; if (!q.depth) return ['town', 0];
  const low = -2 * ((q.depth - 1) >> 1);
  // Once the lock is open or broken there is nothing left to be tense about.
  if (q.stage === 'lock' && !q.talk?.said) return ['lock', low];
  return q.depth === 6 && q.flags?.boss6 ? ['bell', 0] : [['halls', 'bones', 'works'][(q.depth - 1) >> 1], 0];
}

/** The setting "Music" goes through these. */
export const LEVELS = ['Off', 'Quiet', 'Medium', 'Loud'];
const GAIN = [0, .35, .65, 1], AHEAD = .3, scores = {}, place = {};
let bus = null, on = '', next = 0, waves = null, hiss = null;
function silence(A) { if (!bus) return; const b = bus, t = A.currentTime; b.gain.cancelScheduledValues(t); b.gain.setTargetAtTime(0, t, .12); setTimeout(() => b.disconnect(), 1500); bus = null; on = ''; }
/** The narrow pulses of an old console: `d` is the share of every wave that is up. */
function pulse(A, d) { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) re[i] = 2 / (i * Math.PI) * Math.sin(i * Math.PI * d); return A.createPeriodicWave(re, im); }
function voice(A, t, f, len, v, wave, o = {}) {
  const s = A.createOscillator(), a = A.createGain(), end = t + len; a.gain.value = 0; if (typeof wave === 'string') s.type = wave; else s.setPeriodicWave(wave);
  s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, end);
  a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(v, t + .006); a.gain.exponentialRampToValueAtTime(Math.max(.0002, v * (o.fall ?? .5)), end - .02); a.gain.linearRampToValueAtTime(0, end);
  s.connect(a).connect(bus); s.start(t); s.stop(end);
}
function brush(A, t, len, v, f) {
  if (!hiss) { hiss = A.createBuffer(1, A.sampleRate / 2 | 0, A.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = A.createBufferSource(), q = A.createBiquadFilter(), a = A.createGain(); a.gain.value = 0; s.buffer = hiss; q.type = 'highpass'; q.frequency.value = f; a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(q).connect(a).connect(bus); s.start(t); s.stop(t + len);
}
function play(A, T, [what, n, len, v, late = 0], t, up) {
  t += late * T.step; const f = hz(n + up), l = len * T.step;
  if (what === 'lead') voice(A, t, f, Math.max(.09, l * .94), v, waves[0], { fall: .35 });
  else if (what === 'arp') voice(A, t, f, Math.max(.07, l * .9), v, waves[1], { fall: .2 });
  else if (what === 'bass') voice(A, t, f, l * .95, v, 'triangle', { fall: .6 });
  else if (what === 'k') voice(A, t, 150, .13, v, 'triangle', { to: 42, fall: .1 });
  else if (what === 's') brush(A, t, .13, v, 1400); else if (what === 'h') brush(A, t, .04, v, 6000);
  else for (const [k, w, d] of [[1, 1, 1.6], [2.4, .5, .9], [3.02, .3, .6]]) voice(A, t, f * k, d, v * w, 'sine', { fall: .02 });
}
/**
 * Called on every frame with what tuneFor() gave and the setting. It plays a little ahead, so that a slow frame leaves no gap. A page that is not
 * shown has no frames, and so no music. A tune goes on in the bar where it was left, so that the halls do not start over after every fight.
 */
export function updateMusic(want, level) {
  const A = audio(); if (!A) return; const v = sound.mute ? 0 : GAIN[level] ?? GAIN[1];
  if (!want || !v) { silence(A); return; }
  const [k, up] = want, T = TUNES[k], L = scores[k] ||= score(T), bar = T.bass.length;
  if (on !== k) { silence(A); waves ||= [pulse(A, .25), pulse(A, .125)]; bus = A.createGain(); bus.gain.value = v; bus.connect(outlet(A)); bus.v = v; on = k; next = A.currentTime + .25; place[k] = Math.floor((place[k] || 0) / bar) * bar % L.length; }
  if (bus.v !== v) { bus.v = v; bus.gain.setTargetAtTime(v, A.currentTime, .03); }
  if (next < A.currentTime) next = A.currentTime + .05;
  while (next < A.currentTime + AHEAD) { for (const q of L[place[k]]) play(A, T, q, next, up); next += T.step; place[k] = (place[k] + 1) % L.length; }
}
