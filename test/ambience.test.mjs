// Runs the sound clock forward for several minutes and checks what the background of each place is made of.
import test from 'node:test';
import assert from 'node:assert/strict';
let time = 0,
  started = [],
  next = null;
const par = () => ({
  value: 1,
  setValueAtTime() {},
  linearRampToValueAtTime() {},
  exponentialRampToValueAtTime() {},
  setTargetAtTime(v, t, k) {
    this.moves = [...(this.moves || []), { v, t, k }];
  },
});
class N {
  constructor(kind) {
    this.kind = kind;
    for (const k of ['gain', 'pan', 'playbackRate', 'frequency', 'Q', 'detune', 'threshold', 'ratio']) this[k] = par();
  }
  connect(n) {
    this.to = n;
    return n;
  }
  start(t = time) {
    started.push({ n: this, t });
  }
  stop(t) {
    this.end = t;
  }
}
class AC {
  constructor() {
    this.sampleRate = 800;
    this.state = 'running';
    this.destination = new N('out');
  }
  get currentTime() {
    return time;
  }
  resume() {}
  createBuffer(c, n) {
    const d = Array.from({ length: c }, () => new Float32Array(n));
    return { getChannelData: i => d[i] };
  }
}
for (const k of ['Gain', 'DynamicsCompressor', 'Convolver', 'Oscillator', 'BiquadFilter', 'BufferSource', 'StereoPanner'])
  AC.prototype['create' + k] = () => new N(k);
globalThis.window = { AudioContext: AC };
const real = globalThis.setTimeout;
globalThis.setTimeout = (f, ms) => {
  next = [f, ms];
  return 0;
};
const A = await import('../src/audio.js');
A.initAudio();
const run = (mode, danger, secs) => {
  A.music(mode);
  A.setDanger(danger);
  started = [];
  const end = time + secs;
  while (time < end) {
    const [f, ms] = next;
    time += ms / 1000;
    f();
  }
  return started;
};
const beds = L => L.filter(s => s.n.kind === 'BufferSource' && s.n.loop && s.n.end === undefined),
  gusts = L => L.filter(s => s.n.kind === 'BufferSource' && s.n.loop && s.n.end - s.t > 1.5);
test('the air is one unbroken sound, in every place and in fights', () => {
  const all = [];
  for (const m of ['town', 'crypt', 'bone', 'cave', 'bell'])
    for (const d of [0, 1]) {
      const L = run(m, d, 120);
      all.push(...beds(L));
      assert.equal(gusts(L).length, 0, m);
    }
  assert.equal(all.length, 1);
  const g = all[0].n.to.to.gain.moves;
  assert.ok(g.length > 20 && g.every(x => x.k >= 1.5));
});
test('water drips in the Undercroft and in the mines, with the echo of the pixel version, and nowhere else', () => {
  for (const [mode, lo, hi] of [
    ['crypt', 25, 110],
    ['cave', 40, 160],
    ['town', 0, 0],
    ['bell', 0, 0],
  ]) {
    const L = run(mode, 0, 300).filter(s => s.n.kind === 'BufferSource' && s.n.to.to?.kind === 'StereoPanner');
    assert.ok(L.length >= lo && L.length <= hi, mode + ' ' + L.length);
    for (const s of L) assert.ok(s.n.buffer.getChannelData(0).length > 2 * 800);
    if (lo) assert.equal(new Set(L.map(s => s.n.buffer)).size, 3);
  }
});
test('the town has crickets and an owl, well apart', () => {
  const L = run('town', 0, 300)
    .filter(s => s.n.kind === 'Oscillator' && s.n.type === 'sine')
    .map(s => s.t)
    .sort((a, b) => a - b);
  const groups = L.filter((t, i) => !i || t - L[i - 1] > 2).length;
  assert.ok(groups > 15 && groups < 75, String(groups));
});
test.after(() => {
  globalThis.setTimeout = real;
});
