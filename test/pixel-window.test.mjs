// The picture in windows of any size, and the whole screen for somebody with a mouse.
import test from 'node:test';
import assert from 'node:assert/strict';

const saved = {},
  asked = [];
const sheet = () => {
  const c = {
    width: 0,
    height: 0,
    style: {},
    attrs: {},
    drawn: [],
    addEventListener() {},
    setAttribute(k, v) {
      c.attrs[k] = v;
    },
  };
  const q = new Proxy(
    { canvas: c },
    {
      get: (o, k) =>
        k in o
          ? o[k]
          : k === 'drawImage'
            ? (...a) => c.drawn.push(a)
            : k === 'getImageData'
              ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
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
  page = {
    getElementById: () => main,
    createElement: sheet,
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
      asked.push('out');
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
  localStorage: {
    getItem: k => saved[k] ?? null,
    setItem: (k, v) => {
      saved[k] = v;
    },
    removeItem: k => {
      delete saved[k];
    },
  },
  ImageData: class {
    constructor(w, h) {
      this.data = new Uint8ClampedArray(w * h * 4);
    }
  },
});
saved['ninthbell.pixel.opt'] = JSON.stringify({ full: true, wide: false, music: 2 });
const { canFill, evenAt, fill, filled, overlay } = await import('../pixel/window.js'),
  { ui } = await import('../pixel/draw.js');
const { drawTitle, settings, opt, filling, silence, drawSpeaker } = await import('../pixel/screens.js'),
  { sound } = await import('../pixel/sound.js');

const G = {
  S: null,

  resume() {},
  create() {},
  erase() {},
  widen() {
    fill(filling());
  },
};
const draw = () => {
  ui.now = (ui.now || 0) + 100;
  ui.ptr = { x: -1, y: -1 };
  ui.hot = [];
  drawTitle(G);
  return ui.hot;
};
const corner = () => draw().find(b => ['Full screen (looks best)', 'In a window'].includes(b.s));

test('a picture between two whole sizes is copied to the larger one, and every other is left alone', () => {
  assert.equal(evenAt(1.75, false), 2);
  assert.equal(evenAt(2.2, false), 3);
  assert.equal(evenAt(3.5, false), 4);
  assert.equal(evenAt(2, true), 0);
  assert.equal(evenAt(0.8, false), 0, 'a small window');
  assert.equal(evenAt(4.5, false), 0, 'larger than is worth it');
});

test('the second picture lies on the first, takes no clicks, and is gone where it is not needed', () => {
  const cv = sheet();
  let top = null;
  cv.width = 960;
  cv.height = 540;
  cv.after = c => {
    top = c;
  };
  const E = overlay(cv);
  E.copy();
  E.fit(0, '1px', '1px');
  assert.equal(top, null, 'not made before it is needed');
  E.fit(2, '840px', '472px');
  assert.ok(top);
  assert.deepEqual([top.width, top.height, top.style.width, top.style.height], [1920, 1080, '840px', '472px']);
  assert.equal(top.style.pointerEvents, 'none');
  assert.equal(top.style.display, 'block');
  assert.equal(top.getContext().imageSmoothingEnabled, false);
  const n = top.drawn.length;
  E.copy();
  assert.deepEqual(top.drawn.at(-1), [cv, 0, 0, 1920, 1080]);
  assert.equal(top.drawn.length, n + 1);
  E.fit(0, '960px', '540px');
  assert.equal(top.style.display, 'none');
  E.copy();
  assert.equal(top.drawn.length, n + 1);
  const old = overlay(sheet());
  old.fit(2, '1px', '1px');
  old.copy(); // A browser without `after` keeps the one picture.
});

test('with a mouse the game is to fill the screen, also for somebody whose settings are older, but the title asks for nothing', () => {
  assert.equal(opt.full, true);
  assert.equal(opt.whole, true);
  assert.equal(opt.wide, undefined);
  assert.equal(filling(), true);
  assert.deepEqual(asked, []);
  settings(true);
  assert.equal(draw().filter(b => b.w === 228).length, 13, '"Full screen" is among the settings');
  settings(false);
});

test('the button on the title fills the screen and leads back, and is kept as the setting', () => {
  const b = corner();
  assert.ok(b && b.x + b.w <= 480);
  b.fn();
  assert.deepEqual(asked, ['in']);
  assert.equal(JSON.parse(saved['ninthbell.pixel.opt']).whole, true);
  assert.equal(opt.full, true, 'that of a phone is another');
  corner().fn();
  assert.deepEqual(asked, ['in', 'out']);
  assert.equal(filling(), false);
  page.fullscreenEnabled = false;
  assert.equal(corner(), undefined, 'not where the browser refuses');
  page.fullscreenEnabled = true;
  globalThis.innerWidth = 1920;
  globalThis.innerHeight = 1080;
  assert.equal(corner(), undefined, 'not where the window fills the screen already');
  globalThis.innerWidth = 1000;
  assert.ok(corner());
});

test('a browser that cannot fill the screen, or refuses, changes nothing', async () => {
  const D = page.documentElement,
    f = D.requestFullscreen;
  page.fullscreenElement = null;
  D.requestFullscreen = undefined;
  fill(true);
  D.requestFullscreen = () => {
    throw new Error('no');
  };
  fill(true);
  D.requestFullscreen = () => Promise.reject(new Error('no'));
  fill(true);
  await new Promise(r => setTimeout(r, 5));
  D.requestFullscreen = f;
  assert.equal(page.fullscreenElement, null);
});

test('Safari before version 16.4 fills the screen under its own names, which answer nothing', () => {
  const D = page.documentElement,
    { requestFullscreen: a } = D,
    { exitFullscreen: b } = page,
    did = [];
  Object.assign(page, { fullscreenEnabled: undefined, exitFullscreen: undefined, webkitFullscreenEnabled: true });
  D.requestFullscreen = undefined;
  D.webkitRequestFullscreen = function () {
    assert.equal(this, D);
    did.push('in');
    page.webkitFullscreenElement = D;
  };
  page.webkitExitFullscreen = function () {
    assert.equal(this, page);
    did.push('out');
    page.webkitFullscreenElement = null;
  };
  assert.ok(canFill());
  fill(true);
  assert.ok(filled());
  fill(true);
  fill(false);
  assert.ok(!filled());
  assert.deepEqual(did, ['in', 'out']);
  Object.assign(page, { fullscreenEnabled: true, exitFullscreen: b, webkitFullscreenEnabled: undefined });
  D.requestFullscreen = a;
});

test('the speaker silences the game, is kept, and brings back the loudness that was set', () => {
  opt.loud = 2;
  ui.hot = [];
  drawSpeaker(5, 5, silence);
  const b = ui.hot[0];
  assert.deepEqual([b.x, b.y, b.w, b.h], [5, 5, 14, 14]);
  b.fn();
  assert.ok(opt.mute && sound.mute);
  assert.equal(JSON.parse(saved['ninthbell.pixel.opt']).mute, true);
  drawSpeaker(5, 5, silence);
  b.fn();
  assert.ok(!opt.mute && !sound.mute);
  assert.equal(opt.loud, 2);
});
