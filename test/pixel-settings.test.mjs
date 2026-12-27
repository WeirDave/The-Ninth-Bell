// The settings of a downloaded copy on a screen that is touched, which has the most of them: two more than the web page on a computer.
import test from 'node:test'; import assert from 'node:assert/strict';

const saved = {}, words = [], sheet = main => {
  const c = { width: 0, height: 0, style: {}, addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 270 }), setPointerCapture() {} };
  const q = new Proxy({ canvas: c }, { get: (o, k) => k in o ? o[k] : k === 'drawImage' ? (s, x, y, w) => { if (main && s.height === 18) words.push([x, y, w ?? s.width / 2]); } : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  c.getContext = () => q; return c;
};
const main = sheet(true);
Object.assign(globalThis, { location: { protocol: 'file:', host: '', pathname: '/x.html' }, document: { getElementById: () => main, createElement: () => sheet(false), fullscreenEnabled: true }, matchMedia: () => ({ matches: true }), window: globalThis, innerWidth: 960, innerHeight: 540, devicePixelRatio: 1, addEventListener() {}, requestAnimationFrame() {},
  localStorage: { getItem: k => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; }, removeItem: k => { delete saved[k]; } }, ImageData: class { constructor(w, h) { this.data = new Uint8ClampedArray(w * h * 4); } } });
const { ui, touch } = await import('../pixel/draw.js'), { drawTitle, settings } = await import('../pixel/screens.js');

test('all thirteen settings fit with their descriptions, whatever is chosen and whatever is saved', () => {
  assert.ok(touch); settings(true);
  for (const [S, R] of [[null, null], [{ stage: 'walk', party: [], grim: true }, { stage: 'map' }]]) {
    const G = { S, R, resume() {}, create() {}, erase() {}, widen() {} }, draw = what => {
      ui.now = (ui.now || 0) + 100; ui.hot = []; words.length = 0; drawTitle(G); const L = words.filter(q => q[1] > 24);
      L.forEach(([x, y, w], i) => { assert.ok(x >= 0 && x + w <= 481 && y <= 261, what); L.slice(i + 1).forEach(([a, b, v]) => assert.ok(Math.abs(y - b) >= 9 || x + w <= a + 1 || a + v <= x + 1, `${what}: words overlap at ${x},${y} and ${a},${b}`)); });
      ui.hot.forEach((a, i) => ui.hot.slice(i + 1).forEach(b => assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${what}: a button at ${a.x},${a.y} lies on one at ${b.x},${b.y}`)));
      return ui.hot.filter(b => b.w === 228);
    };
    assert.equal(draw('at first').length, 13); for (let n = 0; n < 13; n++) for (let i = 0; i < 4; i++) { ui.hot.filter(b => b.w === 228)[n].fn(); draw(`setting ${n + 1}, click ${i + 1}`); }
  }
  settings(false);
});
