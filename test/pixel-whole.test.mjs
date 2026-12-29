// A game that is begun or continued with a mouse fills the screen, unless that is turned off or there is nothing to fill.
import test from 'node:test';
import assert from 'node:assert/strict';

const sheet = () => {
  const c = { width: 0, height: 0, style: {}, addEventListener() {}, setAttribute() {}, after() {} },
    slope = { addColorStop() {} };
  const q = new Proxy(
    { canvas: c },
    {
      get: (o, k) =>
        k in o
          ? o[k]
          : k === 'getImageData' || k === 'createImageData'
            ? (...a) => ({ data: new Uint8ClampedArray(a.at(-2) * a.at(-1) * 4) })
            : /^create/.test(String(k))
              ? () => slope
              : () => {},
      set: (o, k, v) => {
        o[k] = v;
        return true;
      },
    },
  );
  c.getContext = () => q;
  return c;
};
const main = sheet(),
  asked = [],
  page = {
    getElementById: () => main,
    createElement: sheet,
    addEventListener() {},
    fullscreenEnabled: true,
    fullscreenElement: null,
    documentElement: {
      dataset: {},
      requestFullscreen() {
        asked.push('in');
        page.fullscreenElement = this;
        return Promise.resolve();
      },
    },
    exitFullscreen() {
      page.fullscreenElement = null;
      return Promise.resolve();
    },
  };
Object.assign(globalThis, {
  location: { protocol: 'https:', host: 'x', pathname: '/' },
  document: page,
  matchMedia: () => ({ matches: false }),
  window: globalThis,
  innerWidth: 1000,
  innerHeight: 600,
  devicePixelRatio: 1,
  screen: { width: 1920, height: 1080 },
  addEventListener() {},
  requestAnimationFrame() {},
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  ImageData: class {
    constructor(w, h) {
      this.data = new Uint8ClampedArray(w * h * 4);
    }
  },
});
(await import('../pixel/belfry.js')).belfry.open = false;
await import('../pixel/view.js');
const { opt } = await import('../pixel/screens.js'),
  game = globalThis.bell.game;

test('a new game fills the screen, unless the setting is off or the window fills it already', () => {
  game.create();
  assert.deepEqual(asked, ['in']);
  game.create();
  assert.equal(asked.length, 1, 'it does already');
  page.fullscreenElement = null;
  opt.whole = false;
  game.create();
  assert.equal(asked.length, 1, 'turned off');
  opt.whole = true;
  Object.assign(globalThis, { innerWidth: 1920, innerHeight: 1080 });
  game.create();
  assert.equal(asked.length, 1, 'opened by a start file');
  Object.assign(globalThis, { innerWidth: 1000, innerHeight: 600 });
  game.create();
  assert.equal(asked.length, 2);
});
