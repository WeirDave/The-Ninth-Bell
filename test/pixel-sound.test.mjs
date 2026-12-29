// Measures the sounds that are worked out sample by sample, since nobody can listen to them here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { doorWave } from '../pixel/creak.js';
const SR = 22050;
let seed = 1;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const loud = (w, a, b) => {
  let e = 0;
  const L = w.subarray((a * SR) | 0, (b * SR) | 0);
  for (const x of L) e += x * x;
  return Math.sqrt(e / L.length);
};

test('a door has a latch, a creak that can be heard under it, and dies away', () => {
  for (let i = 0; i < 12; i++)
    for (const great of [false, true]) {
      const w = doorWave(SR, great, rnd),
        end = w.length / SR,
        [a, b] = great ? [0.4, 1.5] : [0.2, 0.8],
        m = JSON.stringify([great, loud(w, 0, 0.1), loud(w, a, b), loud(w, end - 0.1, end)]);
      let peak = 0;
      for (const x of w) {
        assert.ok(Number.isFinite(x));
        peak = Math.max(peak, Math.abs(x));
      }
      assert.ok(Math.abs(peak - 1) < 1e-6);
      assert.ok(loud(w, 0, 0.1) > 0.03 && loud(w, a, b) > 0.06 && loud(w, end - 0.1, end) < 0.005, m);
    }
});

test('the door of a guardian takes longer than any other', () => {
  assert.ok(doorWave(SR, true, rnd).length > doorWave(SR, false, rnd).length * 1.4);
});

test('a door in the halls plays its own sound, and none when the sound is off', async () => {
  const played = [],
    old = globalThis.AudioContext,
    node = () => ({
      gain: {},
      playbackRate: {},
      connect: n => n,
      start() {
        played.push(this.buffer.n);
      },
    });
  globalThis.AudioContext = class {
    currentTime = 0;
    sampleRate = SR;
    destination = {};
    resume() {}
    createGain() {
      return node();
    }
    createBufferSource() {
      return node();
    }
    createBuffer(c, n) {
      const d = new Float32Array(n);
      return { n, getChannelData: () => d };
    }
  };
  try {
    const { SFX, wake, sound } = await import('../pixel/sound.js');
    wake();
    SFX.door(false);
    SFX.door(true);
    assert.equal(played.length, 2);
    assert.ok(played[1] > played[0]);
    sound.mute = true;
    SFX.door();
    SFX.bless();
    assert.equal(played.length, 2);
    sound.mute = false;
    SFX.bless();
    assert.equal(played.length, 3);
  } finally {
    globalThis.AudioContext = old;
  }
});

test('a drop of water is short and low, and comes back from the stone quieter each time', async () => {
  const { dropWave, DROPS } = await import('../pixel/drip.js'),
    sr = 44100;
  for (const k of DROPS.keys()) {
    const w = dropWave(sr, k),
      loud = (from, to) => Math.max(...w.subarray(from * sr, to * sr).map(Math.abs));
    assert.ok(w.every(Number.isFinite));
    assert.ok(loud(0, 0.06) > 0.99);
    // The echoes stand out from what lies between them, and die away.
    const E = [loud(0.17, 0.2), loud(0.375, 0.405), loud(0.615, 0.645)];
    assert.ok(E[0] > 0.1 && E[0] < 0.6, `${E}`);
    assert.ok(E[0] > E[1] && E[1] > E[2] && E[2] > 0.005, `${E}`);
    assert.ok(loud(0.14, 0.165) < E[0] / 1.5);
    assert.ok(loud(2.3, 2.4) < 0.01);
    // No higher than a bubble rings: crossings of zero within the first drop.
    let n = 0;
    for (let i = 0.006 * sr; i < 0.05 * sr; i++) if (w[i | 0] < 0 !== w[(i | 0) + 1] < 0) n++;
    assert.ok(n / 2 / 0.044 < 1100, `${n}`);
  }
});

test('a bell begins with a bright stroke, has the parts of a real bell, and ends in a low hum', async () => {
  const { bellWave, GREAT, SMALL } = await import('../pixel/bronze.js');
  for (const [f, long] of [
    [GREAT, 10],
    [SMALL, 4],
  ]) {
    const w = bellWave(SR, f, long),
      // How much of one pitch there is in a fifth of a second.
      part = (hz, at) => {
        let a = 0,
          b = 0;
        const from = (at * SR) | 0,
          n = SR / 5;
        for (let i = 0; i < n; i++) {
          const v = w[from + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
          a += v * Math.cos((2 * Math.PI * hz * i) / SR);
          b += v * Math.sin((2 * Math.PI * hz * i) / SR);
        }
        return Math.hypot(a, b);
      };
    assert.ok(w.every(x => Number.isFinite(x) && Math.abs(x) <= 1));
    // The stroke: 2, 3 and 4.1 times the pitch are as strong as the pitch itself or nearly so, and stand out from what lies between them.
    for (const r of [2, 3, 4.1]) assert.ok(part(f * r, 0) > part(f, 0) * 0.5 && part(f * r, 0) > part(f * (r + 0.55), 0) * 2, `${f} ${r}`);
    // A minor third, not a major one.
    assert.ok(part(f * 1.2, 0.3) > part(f * 1.26, 0.3) * 1.5);
    // What is left at the end is the hum.
    const late = long * 0.6;
    assert.ok(part(f / 2, late) > part(f * 2, late) * 3 && part(f / 2, late) > part(f * 3, late) * 10);
    assert.ok(loud(w, long - 0.05, long) < 0.002);
  }
});

test('dice click dry and high in the hand, and knock lower and longer on the table', async () => {
  const { clickWave, strikeWave, shaken, thrown } = await import('../pixel/clatter.js'),
    sr = 48000;
  /** How much of a sound lies between two pitches. */
  const part = (w, lo, hi) => {
    let all = 0,
      own = 0;
    for (let f = 100; f < 12000; f += 50) {
      let a = 0,
        b = 0;
      for (let i = 0; i < 960; i++) {
        a += w[i] * Math.cos((2 * Math.PI * f * i) / sr);
        b += w[i] * Math.sin((2 * Math.PI * f * i) / sr);
      }
      const e = a * a + b * b;
      all += e;
      if (f >= lo && f < hi) own += e;
    }
    return own / all;
  };
  /** Milliseconds until no more than a tenth is left. */
  const fades = w => {
    let i = w.length - 1;
    while (Math.abs(w[i]) < 0.1) i--;
    return (i / sr) * 1000;
  };
  for (let i = 0; i < 20; i++) {
    const c = clickWave(sr, rnd),
      s = strikeWave(sr, rnd);
    for (const w of [c, s]) {
      assert.ok(w.every(Number.isFinite));
      assert.ok(Math.abs(Math.max(...w.map(Math.abs)) - 1) < 1e-6);
      assert.ok(Math.abs(w[0]) < 0.01 && Math.abs(w.at(-1)) < 0.01);
    }
    assert.ok(fades(c) < 9, `${fades(c)}`);
    assert.ok(fades(s) > 6 && fades(s) < 35, `${fades(s)}`);
    assert.ok(part(c, 2200, 8000) > 0.8, `${part(c, 2200, 8000)}`);
    assert.ok(part(s, 700, 4500) > 0.8 && part(s, 1000, 3100) > 0.45, `${part(s, 1000, 3100)}`);
    const L = shaken(rnd);
    assert.ok(L.length > 4 && L.length < 18);
    const T = thrown(0.55, rnd),
      gaps = T.slice(1).map((q, j) => q[0] - T[j][0]);
    assert.ok(T.length >= 9 && T.length <= 20, `${T.length}`);
    assert.ok(T.at(-1)[0] < 0.55 && T[0][1] > 0.85 && T.at(-1)[1] < 0.35);
    assert.ok(gaps[0] > gaps.at(-1) * 1.5, 'ever faster');
  }
});

test('the call before a fight is a drum and a rising bugle, with nothing low in it', async () => {
  const { musterWave, CALL } = await import('../pixel/muster.js'),
    w = musterWave(SR, rnd),
    part = (hz, at, long) => {
      let a = 0,
        b = 0;
      const from = (at * SR) | 0,
        n = (long * SR) | 0;
      for (let i = 0; i < n; i++) {
        const v = w[from + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
        a += v * Math.cos((2 * Math.PI * hz * i) / SR);
        b += v * Math.sin((2 * Math.PI * hz * i) / SR);
      }
      return Math.hypot(a, b) / n;
    };
  assert.ok(w.every(x => Number.isFinite(x) && Math.abs(x) <= 1));
  assert.ok(w.length / SR < 2);
  assert.ok(loud(w, 0.2, 0.3) > loud(w, 0, 0.1), 'the roll swells');
  for (const [at, long, f] of CALL) assert.ok(part(f, at, long) > part(f * 1.26, at, long) * 2, `${f}`);
  for (const hz of [45, 70, 95]) assert.ok(part(hz, 1.1, 0.4) < part(659.3, 1.1, 0.4) / 20, `${hz}`);
  assert.ok(loud(w, 1.85, 1.9) < 0.01);
});

test('every prayer has a sound that can be heard, is no longer than three seconds, and dies away', async () => {
  const { prayerWave, SCORES } = await import('../pixel/choir.js'),
    most = w => Math.max(...Array.from({ length: Math.ceil(w.length / SR / 0.3) }, (_, i) => loud(w, i * 0.3, (i + 1) * 0.3)));
  assert.equal(Object.keys(SCORES).length, 13);
  for (const id in SCORES) {
    const w = prayerWave(SR, id),
      end = w.length / SR;
    assert.ok(
      w.every(x => Number.isFinite(x) && Math.abs(x) <= 1),
      id,
    );
    assert.ok(end <= 3, id);
    assert.ok(most(w) > 0.12 && most(w) < 0.26, `${id} ${most(w)}`);
    assert.ok(loud(w, end - 0.05, end) < 0.004, `${id} ${loud(w, end - 0.05, end)}`);
  }
});

test('the monks of Turn Undead sing three slow notes, and a chord fills the second half', async () => {
  const { SCORES } = await import('../pixel/choir.js'),
    { sing, long, toll } = SCORES.turn,
    from = toll[0][2];
  assert.deepEqual(
    sing.filter(q => q[0] >= 50 && q[2] < from).map(q => q[0]),
    [50, 53, 55],
  );
  assert.ok(from > long * 0.4 && from < long * 0.55);
  assert.ok(sing.filter(q => q[2] === from).length > 3);
});

test('a room with a spell of silence takes every sound away, and it comes back outside', async () => {
  const gains = [],
    old = globalThis.AudioContext,
    param = () => ({
      value: 1,
      cancelScheduledValues() {},
      setTargetAtTime(v) {
        this.value = v;
      },
    });
  class Fake {
    currentTime = 0;
    destination = { end: true };
    resume() {}
    createGain() {
      const n = { gain: param(), connect: to => ((n.to = to), to) };
      gains.push(n);
      return n;
    }
    createDynamicsCompressor() {
      return Object.assign(Object.fromEntries(['threshold', 'knee', 'ratio', 'attack', 'release'].map(k => [k, param()])), {
        connect: to => to,
      });
    }
  }
  globalThis.AudioContext = Fake;
  try {
    // A copy of its own, because the other tests have woken the first one.
    const { audio, outlet, quell, wake } = await import('../pixel/sound.js?silence');
    wake();
    outlet(audio());
    const last = gains.filter(n => n.to?.end);
    assert.equal(last.length, 1, 'everything goes through one place');
    quell(true);
    assert.equal(last[0].gain.value, 0);
    quell(false);
    assert.equal(last[0].gain.value, 1);
    // Whoever loads a game in the silent room hears nothing from the start.
    quell(true);
    const other = new Fake();
    outlet(other);
    assert.equal(gains.filter(n => n.to?.end).at(-1).gain.value, 0);
  } finally {
    globalThis.AudioContext = old;
  }
});
