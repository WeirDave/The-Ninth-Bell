// Builds the real sound graph on a stand-in AudioContext and measures how loud each kind of sound is at the speakers.
import test from 'node:test';
import assert from 'node:assert/strict';
const nodes = [];
class Node_ {
  constructor(kind) {
    this.kind = kind;
    this.to = [];
    const p = () => ({
      value: 1,
      setTargetAtTime(v) {
        this.value = v;
      },
      setValueAtTime() {},
      linearRampToValueAtTime() {},
      exponentialRampToValueAtTime() {},
    });
    this.gain = p();
    this.frequency = p();
    this.Q = p();
    this.detune = p();
    this.threshold = p();
    this.ratio = p();
    this.playbackRate = p();
    nodes.push(this);
  }
  connect(n) {
    this.to.push(n);
    return n;
  }
  start() {}
  stop() {}
  disconnect() {}
}
class AC {
  constructor() {
    this.sampleRate = 800;
    this.currentTime = 0;
    this.state = 'running';
    this.destination = new Node_('out');
    this.destination.ac = this;
  }
  resume() {}
  createBuffer(c, n) {
    const d = Array.from({ length: c }, () => new Float32Array(n));
    return { getChannelData: i => d[i] };
  }
}
for (const k of ['Gain', 'DynamicsCompressor', 'Convolver', 'Oscillator', 'BiquadFilter', 'BufferSource'])
  AC.prototype['create' + k] = () => new Node_(k);
globalThis.window = { AudioContext: AC };
const realST = globalThis.setTimeout;
globalThis.setTimeout = () => 0;
const rnd = Math.random;
Math.random = () => 0;
const A = await import('../src/audio.js');
A.initAudio();
const music = nodes.filter(n => n.kind === 'Oscillator' || n.kind === 'BufferSource'),
  mark = nodes.length;
A.S.boom();
A.S.gold();
const effects = nodes.slice(mark).filter(n => n.kind === 'Oscillator' || n.kind === 'BufferSource');
globalThis.setTimeout = realST;
Math.random = rnd;
const loud = (n, k = 1) => (n.kind === 'out' ? k : n.to.reduce((s, m) => s + loud(m, k * (m.kind === 'Gain' ? m.gain.value : 1)), 0)),
  total = L => L.reduce((s, n) => s + loud(n), 0);
const at = v => {
  A.setVol({ master: 0.8, sfx: 0.9, music: 0.6, ...v });
  return [total(music), total(effects)];
};
test('there is music and there are effects to measure', () => {
  const [m, e] = at({});
  assert.ok(music.length && effects.length && m > 0 && e > 0);
});
test('Music at zero silences the music, echo included, and leaves effects alone', () => {
  const [, e0] = at({}),
    [m, e] = at({ music: 0 });
  assert.equal(m, 0);
  assert.equal(e, e0);
});
test('Effects at zero silences the effects and leaves music alone', () => {
  const [m0] = at({}),
    [m, e] = at({ sfx: 0 });
  assert.equal(e, 0);
  assert.equal(m, m0);
});
test('Volume at zero silences everything', () => assert.deepEqual(at({ master: 0 }), [0, 0]));
test('every slider gets steadily louder', () => {
  for (const [k, i] of [
    ['music', 0],
    ['sfx', 1],
    ['master', 0],
    ['master', 1],
  ])
    for (let x = 0.05; x <= 1; x += 0.05) assert.ok(at({ [k]: x })[i] > at({ [k]: x - 0.05 })[i]);
});
test('the speaker silences everything, and brings back what was set', () => {
  const L = at({});
  A.mute(true);
  assert.deepEqual([total(music), total(effects)], [0, 0]);
  assert.deepEqual(at({ master: 1 }), [0, 0], 'a slider does not undo it');
  assert.equal(A.getVol().master, 1);
  A.mute(false);
  assert.deepEqual(at({}), L);
});
test('a night has a tune of its own, for which the score steps back until it is over or enemies come', () => {
  const later = [],
    was = globalThis.setTimeout,
    ac = nodes.find(n => n.kind === 'out').ac;
  globalThis.setTimeout = (f, _, q) => later.push([f, q]);
  try {
    at({});
    const score = total(music),
      from = nodes.length,
      made = () => nodes.slice(from).filter(n => n.kind === 'BufferSource'),
      run = secs => {
        for (let t = 0; t < secs; t += 0.15) {
          ac.currentTime += 0.15;
          for (const [f, q] of later.splice(0)) f(q);
        }
      };
    assert.equal(A.lullaby(), true);
    assert.equal(total(music), 0, 'the score is silent');
    run(5);
    const some = made().length;
    assert.ok(some > 10);
    run(30);
    assert.ok(made().length > some * 3);
    assert.equal(total(music), score, 'the score is back');
    const all = made().length;
    run(5);
    assert.equal(made().length, all, 'it is played once');
    for (const stop of [() => A.setDanger(1), () => A.music('crypt')]) {
      A.lullaby();
      assert.equal(total(music), 0);
      stop();
      assert.equal(total(music), score);
    }
    A.setDanger(0);
    A.setVol({ music: 0 });
    assert.equal(A.lullaby(), false, 'without music, the bell is struck instead');
  } finally {
    globalThis.setTimeout = was;
    at({});
  }
});
