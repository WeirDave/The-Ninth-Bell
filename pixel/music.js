// The music: ten tunes in the manner of old dances and airs, written out below and played on the spot by the instruments of band.js. There are no recordings.
import { LOUD, sound, audio, outlet } from './sound.js';
import { RATE, bandWave } from './band.js';
import { bellWave } from './bronze.js';

/**
 * A tune is sections of bars, played in the order that `order` gives, and then again from the start. A bar is its chord, a colon, and one entry
 * for every step: a note, `.` to hold the one before, or `-` for silence. The voices under the melody follow from the chord. `step` is in seconds.
 *
 * - `band`: who plays the melody, one name for each entry of `order`, then who plays the chords, and who the bass.
 * - `bass`: one entry a step, 1 the root, 5 the fifth, 8 the octave.
 * - `arp`: two entries a step, each a note of the chord, counted from 0; 3 is the root again, an octave higher.
 * - `pick`: how loud those notes are and how many steps they last, where that differs.
 * - `strum`: one entry a step, d a stroke down over all strings, u a lighter one back up over the high ones.
 * - `hold`: how many steps a note of the bass lasts and how loud it is, where that differs.
 * - `under`: who plays the melody as well, an octave lower or `below` half steps, one name or null for each entry of `order`.
 * - `drum`: one entry a step, k the hand drum, s its rim, h the jingles of a tambourine, c clapping hands.
 * - `toll`: steps of every other bar on which a bell is struck.
 */
export const TUNES = {
  // A slow dance in three, in the Dorian mode. The last chord of a minor tune turns major, as was the custom.
  title: {
    step: 0.21,
    order: 'AABB',
    lead: 0.075,
    band: [['flute', 'harpsichord', 'flute', 'harpsichord'], 'harp', 'lute'],
    bass: '1---5-',
    arp: '0-1-2-3-2-1-',
    drum: 'k---h-',
    A: [
      'Dm: d5 . . e5 f5 .',
      'C: e5 . d5 c5 g4 .',
      'Dm: a4 . . b4 c5 .',
      'Am: a4 . . . e4 .',
      'F: f4 . a4 . c5 .',
      'C: e5 . . d5 c5 .',
      'A: c#5 . d5 . e5 .',
      'Dm: d5 . . . . -',
    ],
    B: [
      'F: a5 . . g5 f5 .',
      'C: g5 . e5 . c5 .',
      'Dm: f5 . . e5 d5 .',
      'Am: e5 . c5 . a4 .',
      'A#: d5 . . c5 a#4 .',
      'F: c5 . a4 . f4 .',
      'A: e5 . d5 . c#5 .',
      'D: d5 . . . . -',
    ],
  },
  // A jig, six steps to the bar. Its seventh note is flat, as on a bagpipe.
  town: {
    step: 0.18,
    order: 'AABB',
    lead: 0.09,
    band: [['flute', 'harpsichord', 'flute', 'harpsichord'], 'harp', 'lute'],
    bass: '1--5--',
    arp: '0-1-2---1-2-',
    drum: 'k-hs-h',
    A: [
      'G: g4 a4 b4 d5 . b4',
      'F: c5 . a4 f4 . a4',
      'G: b4 . d5 g5 . d5',
      'Dm: f5 e5 d5 a4 . -',
      'G: g4 a4 b4 d5 . g5',
      'F: f5 . c5 a4 . c5',
      'D: a4 b4 a4 f#4 . a4',
      'G: g4 . g4 g4 . -',
    ],
    B: [
      'G: g5 . d5 g5 a5 b5',
      'F: a5 . f5 c5 . f5',
      'G: g5 f5 e5 d5 . b4',
      'C: c5 d5 e5 g4 . -',
      'G: g5 . d5 g5 a5 b5',
      'F: a5 g5 f5 c5 . a4',
      'D: d5 . a4 f#4 g4 a4',
      'G: b4 . g4 g4 . -',
    ],
  },
  // The Undercroft: a harp, slow and sparse, with rests between the notes. Section C has no melody, because the halls are heard for longer than anything else.
  halls: {
    step: 0.32,
    order: 'ABAC',
    lead: 0.0975,
    band: [['harp', 'harp', 'harp', 'harp'], 'harp', 'lute'],
    bass: '1-------',
    hold: [1, 0.078],
    arp: '0---2---3---1---',
    pick: [0.047, 3],
    drum: '--------',
    A: [
      'Am: - - - - e5 . . .',
      'Em: d5 . . . b4 . . .',
      'F: - - - - c5 . . .',
      'G: b4 . . . d5 . . .',
      'Am: - - - - e5 . g5 .',
      'D: f#5 . . . d5 . . .',
      'F: c5 . . . a4 . . .',
      'E: b4 . . . . . - -',
    ],
    B: [
      'C: - - g5 . e5 . . .',
      'G: d5 . . . . . - -',
      'Dm: - - f5 . d5 . . .',
      'Am: c5 . . . . . - -',
      'F: - - a4 . c5 . e5 .',
      'C: g4 . . . . . - -',
      'Dm: - - f4 . a4 . d5 .',
      'E: b4 . . . g#4 . . .',
    ],
    C: ['Am: - - - - - - - -', 'F: - - - - - - - -', 'C: - - - - - - - -', 'E: - - - - - - - -'],
  },
  // The Ossuary: monks hum an old chant in two parts, always a fourth apart, over one long, low note of a viol. Between the verses only the viol is left.
  bones: {
    step: 0.4,
    order: 'ACBC',
    lead: 0.075,
    band: [['hum', 'hum', 'hum', 'hum'], 'harp', 'viol'],
    under: ['hum', 'hum', 'hum', 'hum'],
    below: 5,
    bass: '1-------',
    hold: [8, 0.03],
    arp: '----------------',
    drum: '--------',
    A: [
      'Dm: d4 . e4 . f4 . e4 .',
      'Dm: d4 . . . . . - -',
      'Dm: f4 . g4 . a4 . g4 .',
      'C: e4 . . . . . - -',
      'Dm: a4 . a4 . g4 . f4 .',
      'C: g4 . . . e4 . . .',
      'Dm: f4 . e4 . d4 . c4 .',
      'Dm: d4 . . . . . - -',
    ],
    B: [
      'F: a4 . . . c5 . a4 .',
      'C: g4 . . . . . - -',
      'F: a4 . g4 . f4 . g4 .',
      'Dm: a4 . . . . . - -',
      'Gm: a#4 . a4 . g4 . a4 .',
      'Dm: f4 . . . . . - -',
      'C: e4 . f4 . g4 . e4 .',
      'Dm: d4 . . . . . - -',
    ],
    C: ['Dm: - - - - - - - -', 'Dm: - - - - - - - -'],
  },
  // The Foundry: a hammer that never stops, and over it short phrases that wait for it.
  works: {
    step: 0.24,
    order: 'ACBAC',
    lead: 0.08,
    band: [['lute', 'lute', 'flute', 'harpsichord', 'lute'], 'harpsichord', 'lute'],
    bass: '1-1---5-',
    arp: '0-------2-------',
    drum: 'k-----s-',
    A: [
      'Em: e4 . - - g4 . - -',
      'Em: b4 . . a4 g4 . - -',
      'D: a4 . . . f#4 . - -',
      'B: f#4 . . . d#4 . - -',
      'Em: e4 . - - g4 . - -',
      'G: b4 . . c5 d5 . - -',
      'D: a4 . . . d5 . - -',
      'Em: b4 . . . . . - -',
    ],
    B: [
      'G: d5 . b4 . g4 . . .',
      'D: f#4 . a4 . d5 . . .',
      'Em: e5 . d5 . b4 . . .',
      'B: d#5 . . . b4 . . .',
      'C: c5 . e5 . g4 . . .',
      'G: b4 . d5 . g4 . . .',
      'Am: c5 . a4 . e4 . . .',
      'B: f#4 . . . d#4 . . .',
    ],
    C: ['Em: - - - - - - - -', 'D: - - - - - - - -', 'C: - - - - - - - -', 'B: - - - - - - - -'],
  },
  // Setting up camp: a song that everybody knows, with strumming, a drum and clapping hands. The lute joins in the second time.
  camp: {
    step: 0.19,
    order: 'ABAB',
    lead: 0.088,
    band: [['flute', 'flute', 'flute', 'flute'], 'lute', 'lute'],
    under: [null, null, 'lute', 'lute'],
    bass: '1---5---',
    arp: '----------------',
    strum: 'd-dud-du',
    drum: 'k-c-k-c-',
    A: [
      'D: d5 . a4 . b4 a4 f#4 .',
      'D: a4 . b4 . d5 . . -',
      'C: e5 . d5 . c5 . g4 .',
      'D: a4 . . . . . - -',
      'D: d5 . a4 . b4 a4 f#4 .',
      'G: g4 . b4 . d5 . b4 .',
      'A: c#5 . b4 . a4 . e4 .',
      'D: d4 . . . d4 . - -',
    ],
    B: [
      'G: b4 . b4 d5 g5 . d5 .',
      'D: f#5 . e5 . d5 . a4 .',
      'G: b4 . d5 . b4 . g4 .',
      'A: a4 . . . . . - -',
      'G: b4 . b4 d5 g5 . d5 .',
      'D: f#5 . e5 . d5 . a4 .',
      'C: c5 . e5 . d5 . c5 .',
      'D: d5 . . . d5 . - -',
    ],
  },
  // The camp once everybody has rested: a few of them hum, and somebody picks a lute.
  night: {
    step: 0.3,
    order: 'ABA',
    lead: 0.075,
    band: [['hum', 'hum', 'hum'], 'lute', 'lute'],
    bass: '1---5---',
    arp: '--0-1-2-1-0-1-2-',
    pick: [0.03, 2],
    drum: '--------',
    A: [
      'C: e4 . . . g4 . e4 .',
      'G: d4 . . . . . - -',
      'Am: c4 . . . e4 . c4 .',
      'F: a3 . . . . . - -',
      'C: e4 . . . g4 . a4 .',
      'G: g4 . . . d4 . - -',
      'F: f4 . . e4 d4 . c4 .',
      'C: c4 . . . . . - -',
    ],
    B: [
      'F: a4 . . . g4 . f4 .',
      'C: g4 . . . e4 . - -',
      'F: a4 . . . c5 . a4 .',
      'G: g4 . . . . . - -',
      'Am: a4 . . . g4 . e4 .',
      'F: f4 . . . a4 . - -',
      'G: g4 . . f4 e4 . d4 .',
      'C: c4 . . . . . - -',
    ],
  },
  // A lock that is being worked on: short, picked notes over a ticking that never stops.
  lock: {
    step: 0.19,
    order: 'AABB',
    lead: 0.085,
    band: [['lute', 'lute', 'harpsichord', 'lute'], 'harp', 'lute'],
    bass: '1-----1-',
    arp: '0-----1-----2---',
    drum: 'h-h-h-hh',
    A: [
      'Am: a4 - - e4 - - a4 -',
      'Am: c5 - b4 - g#4 - - -',
      'F: a4 - - f4 - - a4 -',
      'E: g#4 - f4 - e4 - - -',
      'Am: a4 - - e4 - - a4 -',
      'Dm: d5 - c5 - a4 - - -',
      'E: b4 - - g#4 - - f4 -',
      'E: e4 . . . - - - -',
    ],
    B: [
      'Dm: d5 - - a4 - - d5 -',
      'Am: c5 - - a4 - - e4 -',
      'A#: d5 - - a#4 - - f4 -',
      'E: e4 - f4 - g#4 - b4 -',
      'Dm: f5 - e5 - d5 - - -',
      'Am: e5 - c5 - a4 - - -',
      'F: c5 - a4 - f4 - - -',
      'E: e4 . . . - - - -',
    ],
  },
  // Low and heavy, over war drums. Most chords are minor. A run of major chords with high, quick notes makes a fight sound merry.
  fight: {
    step: 0.205,
    order: 'AABB',
    lead: 0.095,
    band: [['harpsichord', 'flute', 'harpsichord', 'flute'], 'harpsichord', 'lute'],
    bass: '11-111-5',
    arp: '0---1---0---2---',
    drum: 'k-kks-k-',
    toll: [0],
    A: [
      'Em: e4 . . f#4 g4 . e4 .',
      'Em: b4 . . a4 g4 . e4 .',
      'D: f#4 . . e4 d4 . a3 .',
      'Em: b3 . . . e4 . - -',
      'Em: e4 . . f#4 g4 . b4 .',
      'Am: c5 . . b4 a4 . e4 .',
      'Bm: f#4 . . g4 f#4 . d4 .',
      'Em: e4 . . . . . - -',
    ],
    B: [
      'Am: c5 . . b4 a4 . e4 .',
      'Em: b4 . . a4 g4 . e4 .',
      'Am: a4 . . g4 e4 . c4 .',
      'Bm: b3 . . . d4 . f#4 .',
      'Em: g4 . . a4 b4 . g4 .',
      'Dm: a4 . . g4 f4 . d4 .',
      'F: f4 . . e4 c4 . a3 .',
      'B: b3 . . . d#4 . f#4 .',
    ],
  },
  // Two short strokes and a rest, as the ninth bell rings in the story.
  bell: {
    step: 0.2,
    order: 'AABB',
    lead: 0.09,
    band: [['flute', 'harpsichord', 'flute', 'harpsichord'], 'harpsichord', 'lute'],
    bass: '1-11--5-',
    arp: '3210321032103210',
    drum: 'k--ks---',
    toll: [0, 2],
    A: [
      'Cm: c5 . . g4 d#5 . . d5',
      'Cm: c5 . g4 . . . - -',
      'G#: c5 . . g#4 d#5 . . f5',
      'G: d5 . . . b4 . . -',
      'Cm: g5 . . d#5 c5 . . d5',
      'Fm: d#5 . . c5 g#4 . . -',
      'C#: f5 . . c#5 g#4 . . c#5',
      'G: b4 . d5 . g5 . . -',
    ],
    B: [
      'G#: d#5 . c5 . g#4 . c5 .',
      'A#: d5 . a#4 . f4 . . -',
      'Cm: d#5 . g5 . c6 . a#5 .',
      'Cm: g5 . . . d#5 . . -',
      'Fm: g#5 . g5 . f5 . d#5 .',
      'Cm: d#5 . d5 . c5 . . -',
      'C#: c#5 . f5 . g#5 . f5 .',
      'G: g5 . f5 . d5 . b4 .',
    ],
  },
};
const NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
/** Notes are counted in half steps, 69 being the a of 440. */
export const pitch = s => {
  const m = /^([a-g]#?)(\d)$/.exec(s),
    n = m ? NAMES.indexOf(m[1]) : -1;
  if (n < 0) throw Error(`no such note: ${s}`);
  return 12 * (+m[2] + 1) + n;
};
const hz = n => 440 * 2 ** ((n - 69) / 12);

/** Everything a tune plays, by step: [voice, pitch, length in steps, loudness, steps late, instrument]. */
export function score(T) {
  const out = [];
  let nth = 0;
  const [first, chords, low] = T.band,
    [soft, long] = T.pick || [0.035, 0.5],
    [deep, firm] = T.hold || [1, 0.06];
  for (const [p, part] of [...T.order].entries())
    for (const line of T[part]) {
      const [chord, notes] = line.split(': '),
        row = notes.split(' '),
        n = row.length,
        root = pitch(chord.replace('m', '').toLowerCase() + '2'),
        triad = [0, chord.endsWith('m') ? 3 : 4, 7, 12];
      for (let i = 0; i < n; i++) {
        const at = [];
        out.push(at);
        if (row[i] !== '.' && row[i] !== '-') {
          let l = 1;
          while (row[i + l] === '.') l++;
          at.push(['lead', pitch(row[i]), l, T.lead, 0, first[p]]);
          if (T.under?.[p]) at.push(['under', pitch(row[i]) - (T.below || 12), l, T.lead * 0.55, 0, T.under[p]]);
        }
        const b = T.bass[i],
          d = T.drum[i];
        if (b !== '-') at.push(['bass', root + { 1: 0, 5: 7, 8: 12 }[b], deep, firm, 0, low]);
        for (const k of [0, 1]) {
          const a = T.arp[i * 2 + k];
          if (a !== '-') at.push(['arp', root + 24 + triad[a], long, soft, k / 2, chords]);
        }
        const s = T.strum?.[i],
          base = root + (root < 45 ? 12 : 0),
          strings = [0, 7, 12, 12 + triad[1], 19].map(x => base + x);
        // The strings are struck one after another, about a hundredth of a second apart.
        if (s === 'd') strings.forEach((x, k) => at.push(['strum', x, 1.6, 0.0175, (k * 0.011) / T.step, chords]));
        if (s === 'u') for (const k of [0, 1, 2]) at.push(['strum', strings[4 - k], 1, 0.011, (k * 0.009) / T.step, chords]);
        if (d !== '-') at.push([d, 0, 0, { k: 0.13, s: 0.05, h: 0.018, c: 0.08 }[d]]);
        if (nth % 2 === 0 && T.toll?.includes(i)) at.push(['toll', root + 12, 0, 0.07]);
      }
      nth++;
    }
  return out;
}

/** What is heard where: [tune, half steps up or down], or null for silence. The tune of the halls sinks with every new kind of level. */
export function tuneFor({ title, making, old, S, R, F }) {
  if (title || making) return ['title', 0];
  const q = old ? R : S;
  if (!q) return ['title', 0];
  if (q.stage === 'lost') return null;
  if (q.stage === 'intro' || q.stage === 'done') return ['title', 0];
  if (q.stage === 'fight') return [F?.goal === 'prior' ? 'bell' : 'fight', 0];
  if (q.stage === 'camp') return ['camp', 0];
  // The spells chosen after a rest in the halls still belong to the camp. Those chosen on the way down from Vessen do not.
  if (!old && q.stage === 'spells' && q.depth && !q.first && !q.anew) return ['night', 0];
  if (old) return ['halls', 0];
  if (!q.depth) return ['town', 0];
  const low = -2 * ((q.depth - 1) >> 1);
  // Behind the door somebody is waiting. Once they have stood aside, nobody is tense any more.
  if ((q.stage === 'skills' && !q.talk?.free) || q.stage === 'prep') return ['fight', 0];
  // Once the lock is open or broken there is nothing left to be tense about.
  if (q.stage === 'lock' && !q.talk?.said) return ['lock', low];
  return q.depth === 6 && q.flags?.boss6 ? ['bell', 0] : [['halls', 'bones', 'works'][(q.depth - 1) >> 1], 0];
}

/** What the settings "Music" and "Sound" can be. The number is what is saved, so "Whisper", which came later, stands last. */
export const LEVELS = ['Off', 'Quiet', 'Medium', 'Loud', 'Whisper'];
/** The order in which a click goes through them. */
const ORDER = [0, 4, 1, 2, 3];
export const nextLevel = n => ORDER[(ORDER.indexOf(n) + 1) % ORDER.length];
const GAIN = LOUD,
  AHEAD = 1.4,
  scores = {},
  place = {};
let bus = null,
  on = '',
  todo = null,
  next = 0;
function silence(A) {
  if (!bus) return;
  const b = bus,
    t = A.currentTime;
  b.gain.cancelScheduledValues(t);
  b.gain.setTargetAtTime(0, t, 0.12);
  setTimeout(() => b.disconnect(), 1500);
  bus = null;
  on = '';
}
/** How loud each instrument is against the others, and how many seconds a string rings on after its note. */
const PLAYERS = { harpsichord: [2.3, 0.16], harp: [1, 1.1], lute: [1.9, 0.3], flute: [0.75, 0.05], hum: [1, 0.35], viol: [0.8, 0.45] },
  notes = {};
/** Every third half step is worked out, and the notes between are played from the nearest, a little faster or slower. */
const third = n => Math.round(n / 3) * 3,
  keyOf = ([what, n, , , , who], up) => (who || what === 'toll' ? `${who || what} ${third(n + up)}` : `${what} 0`);
/** Works out one note, which takes some thousandths of a second. */
function prepare(A, k) {
  const [what, at] = k.split(' '),
    w = what === 'toll' ? bellWave(RATE, hz(+at), 3, 0.2) : bandWave(what, hz(+at)),
    b = (notes[k] = A.createBuffer(1, w.length, RATE));
  b.getChannelData(0).set(w);
}
function wave(A, what, n) {
  const at = third(n),
    k = `${what} ${at}`;
  if (!notes[k]) prepare(A, k);
  const s = A.createBufferSource();
  s.buffer = notes[k];
  if (n !== at) s.playbackRate.value = 2 ** ((n - at) / 12);
  return s;
}
function play(A, T, [what, n, len, v, late = 0, who], t, up) {
  t += late * T.step;
  const a = A.createGain();
  a.gain.value = 0;
  if (what === 'toll') {
    const s = wave(A, what, n + up);
    a.gain.setValueAtTime(v * 2.4, t);
    s.connect(a).connect(bus);
    s.start(t);
  } else if (!who) {
    const s = wave(A, what, 0);
    a.gain.setValueAtTime(v, t);
    s.connect(a).connect(bus);
    s.start(t);
  } else {
    const [loud, ring] = PLAYERS[who],
      s = wave(A, who, n + up),
      end = t + len * T.step * 0.96,
      l = v * loud;
    a.gain.setValueAtTime(l, t);
    a.gain.setValueAtTime(l, end);
    a.gain.linearRampToValueAtTime(0, end + ring);
    s.connect(a).connect(bus);
    s.start(t);
    s.stop(end + ring);
  }
}
/**
 * Called on every frame with what tuneFor() gave and the setting. It plays more than a second ahead, so that no slow frame leaves a gap, and works out
 * at most one new note in a frame, long before it is needed. A page that is not shown has no frames, and so no music. A tune goes on in the bar where it was left, so that the halls do not start over after every fight.
 */
export function updateMusic(want, level) {
  const A = audio();
  if (!A) return;
  const v = sound.mute ? 0 : (GAIN[level] ?? GAIN[1]);
  if (!want || !v) {
    silence(A);
    return;
  }
  const [k, up] = want,
    T = TUNES[k],
    L = (scores[k] ||= score(T)),
    bar = T.bass.length;
  if (on !== k) {
    silence(A);
    bus = A.createGain();
    bus.gain.value = v;
    bus.connect(outlet(A));
    bus.v = v;
    on = k;
    next = A.currentTime + 0.5;
    // The notes that are still to be worked out, in the order in which they are played.
    todo = [];
    place[k] = (Math.floor((place[k] || 0) / bar) * bar) % L.length;
  }
  if (bus.v !== v) {
    bus.v = v;
    bus.gain.setTargetAtTime(v, A.currentTime, 0.03);
  }
  if (next < A.currentTime) next = A.currentTime + 0.05;
  let made = false;
  while (next < A.currentTime + AHEAD) {
    const lack = L[place[k]].map(q => keyOf(q, up)).find(q => q && !notes[q]);
    if (lack) {
      // One in a frame, unless it has to be heard at once.
      if (made && next > A.currentTime + 0.12) break;
      prepare(A, lack);
      made = true;
      continue;
    }
    for (const q of L[place[k]]) play(A, T, q, next, up);
    next += T.step;
    place[k] = (place[k] + 1) % L.length;
  }
  if (made || !todo) return;
  if (!todo.length) todo = [...new Set([...L.slice(place[k]), ...L.slice(0, place[k])].flat().map(q => keyOf(q, up)))];
  todo = todo.filter(q => q && !notes[q]);
  if (todo.length) prepare(A, todo.shift());
  else todo = null;
}
