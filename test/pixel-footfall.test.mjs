// Footsteps: what is heard on each floor, how loud it is, and that the halls ask for the right one.
import test from 'node:test';
import assert from 'node:assert/strict';
import './sim/screen.mjs';
const { FLOORS, stepWave } = await import('../pixel/footfall.js'),
  W = await import('../pixel/walk.js'),
  C = await import('../pixel/cistern.js'),
  { makeLevel } = await import('../pixel/dungeon.js');
const SR = 22050,
  base = +(process.env.SEED || 1) * 1000;
let seed = 5;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const loud = (w, a, b) => {
  const L = w.subarray((a * SR) | 0, (b * SR) | 0);
  return Math.sqrt(L.reduce((e, x) => e + x * x, 0) / L.length);
};
/** How strong one pitch is in the part of a sound that begins at `at`. */
const part = (w, hz, at, long) => {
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

test('every step is quiet, short, dies away, and differs from the one before', () => {
  for (const floor in FLOORS) {
    const L = Array.from({ length: 8 }, () => stepWave(SR, floor, rnd));
    for (const w of L) {
      const end = w.length / SR,
        peak = Math.max(...w.map(Math.abs)) * FLOORS[floor][1];
      assert.ok(w.every(Number.isFinite), floor);
      assert.ok(Math.abs(w[0]) < 0.05, floor);
      assert.ok(peak > 0.02 && peak < 0.25, `${floor} ${peak}`);
      assert.ok(end <= 0.5 && loud(w, end - 0.02, end) < 0.005, `${floor} ${loud(w, end - 0.02, end)}`);
      assert.ok(loud(w, 0, 0.1) > loud(w, end - 0.1, end) * 4, floor);
    }
    assert.ok(
      L[0].some((x, i) => Math.abs(x - L[1][i]) > 0.05),
      floor,
    );
  }
});

test('a grate rings on when a step on stone is over, and water lasts longer than stone', () => {
  let ring = 0,
    dull = 0,
    wet = 0,
    dry = 0;
  for (let i = 0; i < 12; i++) {
    const g = stepWave(SR, 'grate', rnd),
      s = stepWave(SR, 'stone', rnd),
      w = stepWave(SR, 'wet', rnd);
    for (const hz of [405, 411, 417, 690, 698, 706]) {
      ring += part(g, hz, 0.1, 0.12);
      dull += part(s, hz, 0.1, 0.12);
    }
    wet += loud(w, 0.13, 0.23);
    dry += loud(s, 0.13, 0.23);
  }
  assert.ok(ring > dull * 2, `${ring} ${dull}`);
  assert.ok(wet > dry * 2, `${wet} ${dry}`);
});

test('the halls tell what is underfoot: stone, the grates of the foundry, and the wet basin of the cistern', () => {
  let grates = 0;
  for (let i = 0; i < 4; i++) {
    const L = makeLevel(base + i, 5, { events: [], notes: [] }),
      D = W.dress(L);
    for (let y = 0; y < L.h; y++)
      for (let x = 0; x < L.w; x++) {
        const floor = W.underfoot(D, x + 0.5, y + 0.5);
        assert.ok(FLOORS[floor], floor);
        if (floor === 'grate') grates++;
      }
    if (L.area !== 'foundry') assert.equal(grates, 0);
  }
  assert.ok(grates > 0, 'the fifth level is in the foundry');
  const L = makeLevel(base, 1, { events: ['cistern'], notes: [] }),
    R = C.cisternOf(L);
  C.drain(L);
  const D = W.dress(L);
  for (let y = 0; y < 10; y++)
    for (let x = 0; x < 11; x++) assert.equal(W.underfoot(D, R.x + x + 0.5, R.y + y + 0.5), C.stepAt(x, y) ? 'wet' : 'stone', `${x} ${y}`);
  const heard = [],
    hooks = { step: f => heard.push(f) };
  // From the middle of a side of the room into the basin.
  W.enterWalk(L, { x: R.x + 1.5, y: R.y + 3.5, a: 0 });
  assert.ok(W.walkKey({ code: 'KeyW' }, true));
  for (let i = 0; i < 90; i++) W.updateWalk(16, hooks);
  W.walkKey({ code: 'KeyW' }, false);
  assert.ok(heard.length >= 2 && heard.includes('wet'), heard.join());
});

test('steps are played for the floor they are on, left and right in turn, and not when the sound is off', async () => {
  const played = [],
    sides = [],
    old = globalThis.AudioContext;
  const node = () => ({
    gain: {},
    playbackRate: {},
    pan: {
      set value(v) {
        sides.push(v);
      },
    },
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
    createGain = node;
    createBufferSource = node;
    createStereoPanner = node;
    createBuffer(c, n) {
      const d = new Float32Array(n);
      return { n, getChannelData: () => d };
    }
  };
  try {
    const { SFX, wake, sound } = await import('../pixel/sound.js');
    wake();
    SFX.step();
    SFX.step('grate');
    SFX.step('wet');
    assert.deepEqual(
      played,
      ['stone', 'grate', 'wet'].map(f => stepWave(SR, f, rnd).length),
    );
    assert.ok(sides[0] * sides[1] < 0 && sides[1] * sides[2] < 0);
    sound.mute = true;
    SFX.step();
    assert.equal(played.length, 3);
    sound.mute = false;
  } finally {
    globalThis.AudioContext = old;
  }
});
