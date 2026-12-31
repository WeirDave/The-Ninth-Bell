// The tunes are read as notes, and the player is given a false sound card, since nobody can listen here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNES, WALKS, score, tuneFor, updateMusic, slumber, pitch } from '../pixel/music.js';
import { wake, sound } from '../pixel/sound.js';
import { MODE, beatOf, lows, plucks, pluckWave, echoWave } from '../pixel/drift.js';
import { bandWave, TUNED, BEATEN, RATE } from '../pixel/band.js';

test('every tune is written out in full bars and stays in a range that can be heard', () => {
  assert.deepEqual(Object.keys(TUNES), ['title', 'camp', 'night', 'slumber', 'lock', 'door', 'fight', 'bell']);
  const seen = new Set();
  for (const [k, T] of Object.entries(TUNES)) {
    const n = T.bass.length;
    assert.equal(T.drum.length, n, k);
    assert.equal(T.arp.length, n * 2, k);
    if (T.strum) assert.equal(T.strum.length, n, k);
    if (T.under) assert.equal(T.under.length, T.order.length, k);
    assert.equal(T.band[0].length, T.order.length, k);
    for (const who of [...T.band.flat(), ...(T.under || []).filter(Boolean)]) assert.ok(TUNED.includes(who), who);
    for (const part of new Set(T.order)) for (const bar of T[part]) assert.equal(bar.split(': ')[1].split(' ').length, n, `${k}: ${bar}`);
    const L = score(T),
      all = L.flat(),
      lead = all.filter(q => q[0] === 'lead');
    assert.ok(L.length * T.step > 25, `${k} comes round too soon`);
    for (const q of all) assert.ok(q.slice(1, 5).every(Number.isFinite), `${k}: ${q}`);
    for (const q of lead) assert.ok(q[1] >= pitch('a3') && q[1] <= pitch('c6'), `${k}: ${q}`);
    seen.add(
      lead
        .slice(0, 12)
        .map(q => q[1])
        .join(),
    );
  }
  assert.equal(seen.size, 8);
});

test('every instrument is in tune, starts and ends in silence, and is made of clean samples', () => {
  let seed = 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const part = (w, f) => {
    let a = 0,
      b = 0;
    for (let i = 2000; i < 24000; i++) {
      a += w[i] * Math.cos((2 * Math.PI * f * i) / RATE);
      b += w[i] * Math.sin((2 * Math.PI * f * i) / RATE);
    }
    return Math.hypot(a, b);
  };
  for (const what of [...TUNED, ...BEATEN])
    for (const f of [98, 330, 988]) {
      const w = bandWave(what, f, rnd);
      let top = 0;
      for (const x of w) {
        assert.ok(Number.isFinite(x));
        top = Math.max(top, Math.abs(x));
      }
      assert.ok(Math.abs(top - 1) < 1e-6, what);
      assert.ok(Math.abs(w[0]) < 0.01 && Math.abs(w.at(-1)) < 0.001, `${what} clicks`);
      if (TUNED.includes(what)) for (const off of [0.97, 1.03]) assert.ok(part(w, f) > 2 * part(w, f * off), `${what} ${f}`);
    }
});

test('a long note of the melody belongs to the chord under it', () => {
  for (const [k, T] of Object.entries(TUNES))
    for (const part of new Set(T.order))
      for (const bar of T[part]) {
        const [c, notes] = bar.split(': '),
          root = pitch(c.replace('m', '').toLowerCase() + '2'),
          fits = [0, c.endsWith('m') ? 3 : 4, 7, 10].map(x => (root + x) % 12),
          row = notes.split(' ');
        row.forEach((q, i) => {
          if (/\d/.test(q) && row[i + 1] === '.' && row[i + 2] === '.' && row[i + 3] === '.')
            assert.ok(fits.includes(pitch(q) % 12), `${k}: ${bar}`);
        });
      }
});

test('a fight sounds graver than a camp: lower, and mostly in minor chords', () => {
  const of = k => {
    const T = TUNES[k],
      bars = [...T.order].flatMap(p => T[p]),
      lead = score(T)
        .flat()
        .filter(q => q[0] === 'lead');
    return {
      minor: bars.filter(b => b.split(':')[0].endsWith('m')).length / bars.length,
      high: lead.reduce((n, q) => n + q[1], 0) / lead.length,
    };
  };
  const F = of('fight'),
    V = of('camp');
  assert.ok(F.minor > 0.6, 'minor');
  assert.ok(F.high < V.high - 2, 'lower');
});

test('the music for walking about is low, sparse and never the same, and has no drums', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [k, m] of Object.entries(WALKS)) {
    const M = MODE[m],
      heard = [];
    let strings = 0;
    for (let beat = 0; beat < 400; beat++) {
      const L = lows(M, beat, rnd),
        P = plucks(M, rnd);
      assert.equal(L.length > 0, beat % 4 === 0, `${k}: low notes begin on every fourth beat`);
      for (const [f, v, d] of L) {
        assert.ok(f >= 27 && f < 260 && v > 0 && v < 0.15, `${k}: ${f} ${v}`);
        // Each one is still there when the next begins, so there is never a gap.
        assert.ok(d > M.d, k);
      }
      for (const [f, v, late] of P) assert.ok(f >= 2 * M.r - 1e-9 && f < 700 && v <= 0.24 && late <= M.d, `${k}: ${f} ${v} ${late}`);
      strings += P.length;
      heard.push(P.map(q => Math.round(q[0])).join());
    }
    assert.ok(strings / (400 * beatOf(M)) < 1.5, `${k}: few notes`);
    assert.notEqual(heard.slice(0, 100).join('|'), heard.slice(100, 200).join('|'));
  }
  for (const w of [pluckWave(8000, 196, rnd), echoWave(8000, 1, rnd)]) {
    assert.ok(w.every(x => Number.isFinite(x) && Math.abs(x) <= 1));
    const loud = (a, b) => w.slice(a, b).reduce((n, x) => n + x * x, 0) / (b - a);
    assert.ok(loud(w.length - 800, w.length) < loud(0, 800) / 10, 'it dies away');
  }
});

test('each part of the game has its tune', () => {
  const at = (stage, depth, o = {}) => tuneFor({ S: { stage, depth }, ...o })?.join();
  assert.equal(at('walk', 1, { title: true }), 'title,0');
  assert.equal(at('town', 0), 'town,0');
  assert.equal(at('talk', 0), 'town,0');
  assert.equal(at('walk', 1), 'halls,0');
  assert.equal(at('note', 3), 'bones,0');
  assert.equal(at('walk', 5), 'works,0');
  assert.equal(at('walk', 6), 'works,0');
  assert.equal(at('fight', 6, { F: { goal: 'slay' } }), 'fight,0');
  assert.equal(at('fight', 2, { F: { goal: 'prior' } }), 'bell,0');
  assert.equal(at('lost', 2), undefined);
  for (const depth of [1, 3, 6]) {
    assert.equal(at('camp', depth), 'camp,0');
    assert.equal(at('spells', depth), 'night,0', 'the choice after the rest is made in the camp');
  }
  assert.equal(at('spells', 0), 'town,0', 'a night at the inn');
  for (const why of ['first', 'anew'])
    assert.equal(tuneFor({ S: { stage: 'spells', depth: 1, [why]: 1 } })[0], 'halls', 'nobody has camped');
  const lock = (depth, talk) => tuneFor({ S: { stage: 'lock', depth, talk } }).join();
  assert.equal(lock(1, { lock: 'a' }), 'lock,0');
  assert.equal(lock(3, { lock: 'a', note: 'jammed' }), 'lock,-2');
  assert.equal(lock(6, { lock: 'a' }), 'lock,-4');
  assert.equal(lock(1, { lock: 'a', said: 'The lock opens.' }), 'halls,0', 'the lock is done with');
  assert.equal(lock(6, { lock: 'a', said: 'The lock opens.' }), 'works,0');
  const found = (depth, k, more) =>
    tuneFor({ S: { stage: 'found', depth, talk: { found: 'a', ...more }, levels: { [depth]: { things: [{ id: 'a', k }] } } } }).join();
  assert.equal(found(1, 'secret'), 'lock,0', 'a hidden door has the music of its lock from the moment it is found');
  assert.equal(found(3, 'secret', { picked: 'experience' }), lock(3, { lock: 'a' }), 'and it goes on until the door is opened');
  assert.equal(found(1, 'trap'), 'halls,0');
  assert.equal(tuneFor({ S: { stage: 'walk', depth: 6, flags: { boss6: 1 } } }).join(), 'deep,0', 'once the last of the three has fallen');
  assert.equal(tuneFor({ title: true, S: null })[0], 'title');
  const enc = { room: 1, door: 0 };
  for (const depth of [1, 6]) {
    const heard = (stage, talk) => tuneFor({ S: { stage, depth, enc, talk } }).join();
    assert.equal(heard('skills', { skills: 1 }), 'door,0', 'the choice at the door');
    assert.equal(heard('skills', { said: 'The door gives way.' }), 'door,0', 'what came of it');
    assert.notEqual(heard('skills', { said: 'They stand aside.', free: 1 }), 'door,0', 'nobody is waiting any more');
    assert.equal(heard('prep'), 'fight,0', 'in the room');
    assert.equal(heard('talk', { id: 'prior:before' }), 'fight,0', 'a boss speaks before the fight');
  }
});

test('the player keeps time, follows the setting, and falls silent with the sound', () => {
  const made = [],
    buses = [],
    old = globalThis.AudioContext;
  let ac;
  const node = kind => {
    const p = () => ({
      value: 0,
      setValueAtTime(v) {
        assert.ok(Number.isFinite(v));
        this.value = v;
      },
      linearRampToValueAtTime() {},
      exponentialRampToValueAtTime(v) {
        assert.ok(v > 0);
      },
      cancelScheduledValues() {},
      setTargetAtTime(v) {
        this.value = v;
      },
    });
    return {
      kind,
      gain: p(),
      frequency: p(),
      playbackRate: p(),
      detune: p(),
      connect(m) {
        if (m === ac.destination) buses.push(this);
        return m;
      },
      disconnect() {},
      setPeriodicWave() {},
      start(t) {
        assert.ok(t >= ac.currentTime, 'never in the past');
        made.push([t, kind, this.frequency.value]);
      },
      stop(t) {
        assert.ok(t > made.at(-1)[0]);
      },
    };
  };
  globalThis.AudioContext = class {
    constructor() {
      ac = this;
    }
    currentTime = 0;
    sampleRate = 8000;
    destination = {};
    resume() {}
    createGain() {
      return node('gain');
    }
    createOscillator() {
      return node('osc');
    }
    createBiquadFilter() {
      return node('filter');
    }
    createConvolver() {
      return node('echo');
    }
    createBufferSource() {
      return node('noise');
    }
    createPeriodicWave() {
      return {};
    }
    createBuffer(c, n) {
      return { getChannelData: () => new Float32Array(n) };
    }
  };
  const run = (want, level, secs) => {
    made.length = 0;
    for (let i = 0; i < secs * 60; i++) {
      ac.currentTime += 1 / 60;
      updateMusic(want, level);
    }
    return made.length;
  };
  try {
    updateMusic(['town', 0], 1);
    wake();
    for (const k in TUNES) {
      const L = score(TUNES[k]),
        due = (L.flat().length / L.length) * (70 / TUNES[k].step);
      assert.ok(run([k, 0], 1, 70) > due * 0.7, k);
    }
    for (const k in WALKS) assert.ok(run([k, 0], 1, 70) > 20, k);
    run(['halls', 0], 1, 5);
    const quiet = buses.at(-1),
      was = quiet.gain.value;
    run(['halls', 0], 3, 1);
    assert.equal(buses.at(-1), quiet);
    assert.ok(quiet.gain.value > was);
    run(['fight', 0], 1, 1);
    assert.equal(quiet.gain.value, 0, 'the tune before it stops');
    assert.equal(run(['fight', 0], 0, 3), 0, 'Off');
    assert.ok(run(['fight', 0], 1, 3));
    sound.mute = true;
    assert.equal(run(['fight', 0], 1, 3), 0, 'no sound');
    assert.equal(buses.at(-1).gain.value, 0);
    sound.mute = false;
    assert.equal(run(null, 1, 3), 0);
    // A night: its tune is played once in place of the music of the place, and gives way to anything more urgent.
    const count = k => score(TUNES[k]).flat().length,
      long = score(TUNES.slumber).length * TUNES.slumber.step;
    run(['town', 0], 1, 3);
    assert.equal(slumber(), true);
    const all = run(['town', 0], 1, long);
    assert.equal(all, count('slumber'), 'every note once, and nothing else');
    const after = run(['town', 0], 1, 70);
    assert.ok(after > 20 && after < 600, 'then the music of the town goes on');
    const notes = (first, then) => {
      run(first, 1, 3);
      slumber();
      run(first, 1, 2);
      const b = buses.at(-1);
      run(then, 1, 1);
      return buses.at(-1) === b;
    };
    assert.ok(notes(['night', 0], ['halls', 0]), 'it goes on when the spells are chosen');
    assert.ok(!notes(['town', 0], ['halls', 0]), 'it ends on the way down');
    assert.ok(!notes(['halls', 0], ['fight', 0]), 'and in a fight');
    assert.ok(!notes(['halls', 0], ['title', 0]));
    run(['town', 0], 0, 1);
    assert.equal(slumber(), false, 'without music, the caller makes a sound instead');
    run(['town', 0], 1, 1);
    ac.currentTime += 600;
    assert.ok(run(['town', 0], 1, 1) < 60, 'nothing is caught up on after a pause');
  } finally {
    sound.mute = false;
    globalThis.AudioContext = old;
  }
});
