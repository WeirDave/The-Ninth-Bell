// The news of a newer version: when GitHub is asked, what is made of the answer, and the way from the title to the screen that says how to update.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const saved = {},
  on = {},
  listen = (k, f) => {
    (on[k] ||= []).push(f);
  },
  sheet = () => {
    const c = {
      width: 0,
      height: 0,
      style: {},
      addEventListener: listen,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 270 }),
      setPointerCapture() {},
    };
    const q = new Proxy(
      { canvas: c },
      {
        get: (o, k) => (k in o ? o[k] : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}),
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
  KEY = 'ninthbell.pixel.update',
  asked = [],
  opened = [];
let next = null,
  answer = null;
const release = (v, s, more) => ({ tag_name: 'v' + v, body: `# ${s}\n\n## What changed\n`, ...more });
Object.assign(globalThis, {
  testVersion: '4.9.0',
  location: { protocol: 'file:', host: '', pathname: '/C:/Games/The%20Ninth%20Bell/The%20Ninth%20Bell.html' },
  document: { getElementById: () => main, createElement: sheet },
  matchMedia: () => ({ matches: false }),
  window: globalThis,
  innerWidth: 960,
  innerHeight: 540,
  devicePixelRatio: 1,
  addEventListener: listen,
  requestAnimationFrame: f => {
    next = f;
  },
  open: (...a) => {
    opened.push(a[0]);
  },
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
  fetch: async u => {
    asked.push(u);
    if (!answer) throw new Error('offline');
    return { ok: true, json: async () => answer };
  },
});
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0 (Windows NT 10.0)' }, configurable: true });
const U = await import('../pixel/update.js'),
  { ui, tw } = await import('../pixel/draw.js'),
  { opt, settings } = await import('../pixel/screens.js');
await import('../pixel/view.js');
let clock = 1e6;
const frame = () => {
    clock += 40;
    next(clock);
  },
  at = (y, w) => ui.hot.findLast(b => b.y === y && (!w || b.w === w)),
  older = ms => {
    const q = JSON.parse(saved[KEY]);
    q.at -= ms;
    saved[KEY] = JSON.stringify(q);
  };

test('versions are compared by their numbers, and what is no version is never newer', () => {
  assert.ok(U.compare('4.10.0', '4.9.9') > 0);
  assert.ok(U.compare('v4.9.0', '4.10.0') < 0);
  assert.equal(U.compare('4.9.0', 'v4.9.0'), 0);
  for (const v of ['', 'latest', '9.9', '9.9.9-beta']) assert.equal(U.compare(v, '1.0.0'), 0);
});

test('the answer of GitHub becomes versions with one line each, and anything else becomes nothing', () => {
  const L = U.read([
    release('4.9.1', 'Old'),
    release('4.10.0', 'Aldous’s “bell” — louder'),
    release('5.0.0', 'x', { draft: true }),
    release('5.0.1', 'x', { prerelease: true }),
    { tag_name: 'nightly' },
    null,
    { tag_name: 'v4.9.2' },
  ]);
  assert.deepEqual(L, [
    { v: '4.10.0', s: 'Aldous\'s "bell" - louder' },
    { v: '4.9.2', s: '' },
    { v: '4.9.1', s: 'Old' },
  ]);
  for (const q of [null, {}, { message: 'rate limit' }, 'x']) assert.deepEqual(U.read(q), []);
});

test('the title shows the version to the right of the name, clear of the speaker', () => {
  ui.words = [];
  frame();
  const L = ui.words,
    name = L.findLast(q => q.s === 'The Ninth Bell'),
    v = L.find(q => q.s === 'v4.9.0');
  ui.words = null;
  assert.ok(v, 'the version is on the title');
  assert.ok(v.x >= name.x + name.w && v.y >= name.y && v.y + v.h <= name.y + name.h);
  assert.ok(v.x + tw('v44.44.44') < 480 - 20, 'a longer number still fits beside the speaker');
});

test('without the internet the game says nothing, and does not ask again for half an hour', async () => {
  assert.deepEqual(asked, [U.LIST], 'the game asks when it starts');
  await U.check(true);
  assert.equal(asked.length, 1);
  assert.deepEqual(U.newer(), []);
  frame();
  assert.ok(!at(256));
  answer = [release('4.10.0', 'More rooms'), release('4.9.0', 'This one')];
  older(31 * 6e4);
  await U.check(true);
  assert.equal(asked.length, 2);
  assert.deepEqual(
    U.newer().map(r => r.v),
    ['4.10.0'],
  );
  older(31 * 6e4);
  await U.check(true);
  assert.equal(asked.length, 2, 'an answer holds for an hour');
  answer = null;
  older(31 * 6e4);
  await U.check(true);
  assert.equal(asked.length, 3);
  assert.equal(U.newer().length, 1, 'what was known stays known');
});

test('the title leads to the screen about the new version, and back', () => {
  frame();
  assert.ok(at(256), 'the line on the title');
  at(256).fn();
  frame();
  assert.ok(U.news());
  assert.ok(settings.open());
  at(240, 110).fn();
  assert.ok(!U.news());
  U.news(true);
  frame();
  ui.hot.find(b => b.y === 240).fn();
  assert.deepEqual(opened, [U.PAGE]);
  for (const f of on.keydown) f({ key: 'Escape', code: 'Escape', preventDefault() {} });
  frame();
  assert.ok(!U.news());
  assert.equal(U.folder(), 'C:\\Games\\The Ninth Bell');
});

test('the screen names the way to update that the computer has', () => {
  const was = navigator.userAgent,
    said = ['Macintosh; Intel Mac OS X 10_15_7', 'X11; Linux x86_64', 'Linux; Android 15'].map(s => {
      navigator.userAgent = `Mozilla/5.0 (${s})`;
      return U.steps().join(' ');
    });
  navigator.userAgent = was;
  assert.match(said[0], /Bell\.command.*Open Anyway/);
  assert.match(said[1], /Bell\.sh.*Run as a Program/);
  assert.match(said[2], /Download the ZIP/);
  assert.match(U.steps().join(' '), /Double-click "Update The Ninth Bell"/);
});

test('switched off, or on the web, GitHub is never asked', async () => {
  const n = asked.length;
  delete saved[KEY];
  await U.check(false);
  assert.deepEqual(U.newer(), []);
  location.protocol = 'https:';
  await U.check(true);
  assert.equal(asked.length, n);
  settings(true);
  frame();
  const web = ui.hot.length;
  location.protocol = 'file:';
  frame();
  assert.equal(ui.hot.length, web + 1, 'the web page has no setting for it');
  const b = ui.hot.filter(q => q.w === 228).at(-1);
  assert.ok(b.y + b.h <= 228);
  b.fn();
  assert.equal(opt.updates, false);
  assert.equal(asked.length, n);
  assert.equal(JSON.parse(saved['ninthbell.pixel.opt']).updates, false);
  settings(false);
});

test('the release holds the updater, and the built game says its version where the updater looks', () => {
  const yml = fs.readFileSync('.github/workflows/release.yml', 'utf8'),
    copied = /cp (.*)\n/.exec(yml)[1],
    ps = fs.readFileSync('updater.ps1', 'utf8'),
    // Not in the loop itself: code scanning cannot read a pattern that follows "of".
    needed = /\$Needed = (.*)/.exec(ps)[1];
  for (const [, f] of needed.matchAll(/'([^']+)'/g)) assert.ok(copied.includes(f), f);
  assert.ok(copied.includes('"The Ninth Bell.html"'));
  const names = [.../needed=\((.*)\)/.exec(fs.readFileSync('updater.sh', 'utf8'))[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.equal(names.length, 6);
  for (const f of names) assert.ok(copied.includes(f), f);
  assert.ok(
    fs
      .readFileSync('The Ninth Bell.html', 'utf8')
      .includes(`<meta name="version" content="${JSON.parse(fs.readFileSync('package.json', 'utf8')).version}">`),
  );
  assert.ok(tw('Version 4.10.0'));
});
