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
    assert.equal(played.length, 2);
    sound.mute = false;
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
