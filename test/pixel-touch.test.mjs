// The halls on a screen that is touched. draw.js asks once, as it is loaded, whether there is a finger, so this needs a file of its own.
import test from 'node:test'; import assert from 'node:assert/strict';
const pen = () => new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
const sheet = () => { const q = pen(); return { width: 1, height: 1, style: {}, getContext: () => q }; };
globalThis.document = { getElementById: sheet, createElement: sheet }; globalThis.matchMedia = () => ({ matches: true });
globalThis.ImageData = class { constructor(w, h) { this.data = new Uint8ClampedArray(w * h * 4); } };
const K = await import('../pixel/walk.js'), { makeLevel } = await import('../pixel/dungeon.js');

test('a finger can jump, with a button on the right, and a finger that stays there does not jump again', () => {
  K.enterWalk(makeLevel(5, 1)); K.drawWalk(); const top = () => { let h = 0; for (let i = 0; i < 60; i++) { K.updateWalk(16); h = Math.max(h, K.walkUp()); } return h; };
  assert.ok(K.walkPointer('down', 452, 186)); assert.ok(top() > .2); assert.equal(top(), 0); K.walkPointer('up', 452, 186); assert.equal(top(), 0);
});
