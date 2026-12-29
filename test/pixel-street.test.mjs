// The street of Vessen: every place that can be pointed at says what it is, and nothing stands where it has no business.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../pixel/saga.js';
import { makeMember, rollFor } from '../pixel/party.js';
import { rng } from '../pixel/rules.js';
const context = c =>
  new Proxy(
    { canvas: c },
    {
      get: (o, k) => (k in o ? o[k] : () => {}),
      set: (o, k, v) => {
        o[k] = v;
        return true;
      },
    },
  );
const canvasLike = () => {
  const c = { width: 0, height: 0, addEventListener() {}, style: {} },
    q = context(c);
  c.getContext = () => q;
  return c;
};
const main = canvasLike();
globalThis.document = { getElementById: () => main, createElement: canvasLike };
globalThis.matchMedia = () => ({ matches: false });
globalThis.ImageData = class {
  constructor(w, h) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }
};
const { ui, tw, wrap, W } = await import('../pixel/draw.js'),
  { drawTown, openPlace, inPlace } = await import('../pixel/town.js'),
  { PLACES } = await import('../pixel/street.js');
const street = () => {
  const S = newGame(3, makeMember({ name: 'Rowan', cls: 'fighter', race: 'human', ab: rollFor('fighter', 'human', rng(3)).ab }));
  S.stage = 'town';
  const went = [],
    G = { S, act: f => f(S) !== false, talk: k => went.push(k), menu() {}, character() {}, party() {} };
  ui.ptr = { x: -1, y: -1 };
  ui.tip = null;
  ui.hot = [];
  openPlace();
  drawTown(G);
  return { G, went };
};
test('the abbey on the hill leads to its gate, and the churchyard to the gravedigger', () => {
  const { went } = street(),
    find = k => ui.hot.find(b => b.tipKey?.place === k);
  find('yard').fn();
  assert.deepEqual(went, ['edda']);
  find('abbey').fn();
  assert.equal(inPlace(), 'gate');
  openPlace();
  // The houses stand in front, so what lies over the hill or the yard belongs to them.
  const at = k => ui.hot.findIndex(b => b.tipKey?.place === k);
  for (const k of ['school', 'chapel']) assert.ok(at(k) > at('abbey') && at(k) > at('yard'));
});
test('the line about every place fits on the screen', () => {
  for (const [k, o] of Object.entries(PLACES)) assert.equal(wrap(`${o.n}: ${o.d}`, W - 20).length, 1, `${k}: ${tw(`${o.n}: ${o.d}`)}`);
});
