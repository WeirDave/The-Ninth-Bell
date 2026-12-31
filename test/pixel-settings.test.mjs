// The settings of a downloaded copy on a screen that is touched, which has the most of them: two more than the web page on a computer.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const saved = {},
  words = [],
  sheet = main => {
    const c = {
      width: 0,
      height: 0,
      style: {},
      addEventListener() {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 270 }),
      setPointerCapture() {},
    };
    const q = new Proxy(
      { canvas: c },
      {
        get: (o, k) =>
          k in o
            ? o[k]
            : k === 'drawImage'
              ? (s, x, y, w) => {
                  if (main && s.height === 18) words.push([x, y, w ?? s.width / 2]);
                }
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
const main = sheet(true);
Object.assign(globalThis, {
  location: { protocol: 'file:', host: '', pathname: '/x.html' },
  document: { getElementById: () => main, createElement: () => sheet(false), fullscreenEnabled: true },
  matchMedia: () => ({ matches: true }),
  window: globalThis,
  innerWidth: 960,
  innerHeight: 540,
  devicePixelRatio: 1,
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
const { ui, touch } = await import('../pixel/draw.js'),
  { drawTitle, settings } = await import('../pixel/screens.js');

test('all fourteen settings fit with their descriptions, whatever is chosen and whatever is saved', () => {
  assert.ok(touch);
  settings(true);
  for (const [S, before] of [
    [null],
    [null, {}],
    [{ stage: 'walk', party: [], grim: true }],
    [{ stage: 'walk', party: [], grim: true }, {}],
  ]) {
    const G = { S, before, bringBack: () => true, resume() {}, create() {}, erase() {}, widen() {} },
      draw = what => {
        ui.now = (ui.now || 0) + 100;
        ui.hot = [];
        words.length = 0;
        drawTitle(G);
        const L = words.filter(q => q[1] > 24);
        L.forEach(([x, y, w], i) => {
          assert.ok(x >= 0 && x + w <= 481 && y <= 261, what);
          L.slice(i + 1).forEach(([a, b, v]) =>
            assert.ok(Math.abs(y - b) >= 9 || x + w <= a + 1 || a + v <= x + 1, `${what}: words overlap at ${x},${y} and ${a},${b}`),
          );
        });
        ui.hot.forEach((a, i) =>
          ui.hot
            .slice(i + 1)
            .forEach(b =>
              assert.ok(
                a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y,
                `${what}: a button at ${a.x},${a.y} lies on one at ${b.x},${b.y}`,
              ),
            ),
        );
        const rows = ui.hot.filter(b => b.w === 228);
        rows.forEach(b => {
          const own = L.filter(q => q[0] >= b.x && q[0] < b.x + b.w && q[1] >= b.y - 1 && q[1] < b.y + b.h - 1),
            Y = own.map(q => q[1]);
          assert.equal(own.length, 3, `${what}: a name, a value and one line about it`);
          assert.ok(
            own.every(q => q[0] + q[2] <= b.x + b.w),
            `${what}: a line is too long`,
          );
          assert.ok(b.h - (Math.max(...Y) - Math.min(...Y)) >= 18, `${what}: no empty line below a setting`);
        });
        return rows;
      };
    assert.equal(draw('at first').length, 14);
    for (let n = 0; n < 14; n++)
      for (let i = 0; i < 4; i++) {
        ui.hot.filter(b => b.w === 228)[n].fn();
        draw(`setting ${n + 1}, click ${i + 1}`);
      }
    if (before) {
      ui.hot.find(b => b.w === 158).fn();
      draw('what is said once the earlier game is back');
      ui.now += 5000;
    }
  }
  settings(false);
});
test('the settings are the same during a game, and only what would take that game away cannot be pressed', async () => {
  const { drawSettings } = await import('../pixel/screens.js'),
    G = { S: { stage: 'fight', party: [], grim: true }, before: {} },
    seen = during => {
      ui.hot = [];
      words.length = 0;
      drawSettings(G, during);
      return { hot: ui.hot.map(b => [b.x, b.y, b.w, b.s].join()), words: words.map(String) };
    };
  settings(true);
  ui.ptr = { x: -1, y: -1 };
  const title = seen(false),
    game = seen(() => {});
  assert.deepEqual(game.words, title.words, 'every word is in the same place');
  assert.deepEqual(
    title.hot.filter(b => !game.hot.includes(b)).map(b => b.split(',')[3]),
    ['Bring back the earlier game', 'Delete saved game'],
  );
  assert.ok(game.hot.every(b => title.hot.includes(b)));
  // Pointed at or tapped, a grey button says why.
  ui.ptr = { x: 20, y: 240 };
  const said = seen(() => {}).words.filter(w => !game.words.includes(w));
  assert.equal(said.length, 1);
  assert.ok(+said[0].split(',')[2] < 380, 'the version of the game stands to the right of it');
  ui.ptr = { x: -1, y: -1 };
  settings(false);
});
test('"Sound" goes through every volume to "Off", and old settings are as loud as before', async () => {
  const { opt } = await import('../pixel/screens.js'),
    { sound, LOUD } = await import('../pixel/sound.js'),
    G = { S: null, resume() {}, create() {}, erase() {}, widen() {} };
  assert.equal(sound.loud, 1);
  // The test before this one has clicked every row, so the sound may be off by now.
  Object.assign(opt, { mute: false, loud: 3 });
  sound.mute = false;
  settings(true);
  const next = () => {
    ui.now += 100;
    ui.hot = [];
    words.length = 0;
    drawTitle(G);
    ui.hot
      .filter(b => b.w === 228)
      .find((b, i) => row(i))
      .fn();
    return [opt.mute, opt.loud, sound.loud];
  };
  // Which row it is may change with new settings, so it is found by what it does.
  let at = -1;
  const row = i => i === at;
  for (at = 0; at < 14; at++) {
    const was = opt.mute;
    next();
    if (opt.mute !== was) break;
  }
  assert.ok(sound.mute);
  assert.deepEqual(next(), [false, 4, LOUD[1] / 4], '"Whisper"');
  assert.deepEqual(next(), [false, 1, LOUD[1]]);
  assert.deepEqual(next(), [false, 2, LOUD[2]]);
  assert.deepEqual(next(), [false, 3, 1]);
  assert.equal(next()[0], true);
  for (let i = 0; i < 4; i++) next();
  settings(false);
});
test('"Music" has "Whisper" between "Off" and "Quiet", and saved settings mean what they did', async () => {
  const { LEVELS, nextLevel } = await import('../pixel/music.js');
  assert.deepEqual(LEVELS.slice(0, 4), ['Off', 'Quiet', 'Medium', 'Loud']);
  const L = [0];
  for (let i = 0; i < 5; i++) L.push(nextLevel(L.at(-1)));
  assert.deepEqual(
    L.map(n => LEVELS[n]),
    ['Off', 'Whisper', 'Quiet', 'Medium', 'Loud', 'Off'],
  );
});
test('"Enemies" shows what the current game has, and a click changes that game and those after it', async () => {
  const { opt } = await import('../pixel/screens.js');
  settings(true);
  let kept = 0;
  const S = { stage: 'walk', party: [], tough: 0 },
    G = {
      S,

      store() {
        kept++;
      },
    };
  opt.tough = 2;
  const click = () => {
    ui.hot = [];
    drawTitle(G);
    ui.hot.filter(b => b.w === 228)[1].fn();
  };
  click();
  assert.deepEqual([S.tough, opt.tough, kept], [2, 2, 1]);
  click();
  assert.deepEqual([S.tough, opt.tough], [1, 1]);
  click();
  assert.deepEqual([S.tough, opt.tough], [0, 0]);
  delete S.tough;
  opt.tough = 2;
  click();
  assert.equal(S.tough, 2, 'a game from an older version was "Gentle"');
  G.S = null;
  click();
  assert.equal(opt.tough, 1);
  settings(false);
});
test('"Help" and "About" fit their pages, lead to the web in a new tab, and close one step at a time', async () => {
  const { about } = await import('../pixel/about.js'),
    { helpPage } = await import('../pixel/helppage.js'),
    G = { S: null, resume() {}, create() {}, erase() {}, widen() {} },
    was = globalThis.open,
    went = [];
  globalThis.open = (...a) => went.push(a);
  const draw = () => {
      ui.now += 100;
      ui.hot = [];
      words.length = 0;
      drawTitle(G);
    },
    push = s => {
      ui.hot.find(b => b.s === s).fn();
      draw();
    },
    fits = () => {
      for (const [x, y, w] of words) assert.ok(x >= 10 && x + w <= 470 && y < 262, `${x},${y},${w}`);
    };
  draw();
  push('Help');
  assert.ok(helpPage() && settings.open());
  fits();
  assert.deepEqual(
    ui.hot.map(b => b.s),
    ['Getting started', 'User manual', 'Report a problem', 'Get help', 'About', 'Done'],
  );
  for (const s of ['Getting started', 'User manual', 'Report a problem', 'Get help']) push(s);
  const HUB = 'https://github.com/WeirDave/The-Ninth-Bell',
    root = new URL('../', import.meta.url);
  assert.equal(new Set(went.map(q => q[0])).size, 4);
  for (const [to, where, how] of went) {
    assert.ok(to.startsWith(HUB) && where === '_blank' && how.includes('noopener'), to);
    // What it leads to is in this repository.
    const file = to.match(/\/blob\/main\/(.+)$/)?.[1],
      form = to.match(/template=([^&]+)/)?.[1],
      part = to.match(/#(.+)$/)?.[1];
    if (file) assert.ok(fs.existsSync(new URL(file, root)), file);
    else if (form) assert.ok(fs.existsSync(new URL('.github/ISSUE_TEMPLATE/' + form, root)), form);
    else
      assert.ok(new RegExp(`^## ${part.replaceAll('-', ' ')}\\r?$`, 'im').test(fs.readFileSync(new URL('README.md', root), 'utf8')), part);
  }
  push('About');
  assert.ok(about());
  fits();
  for (const [, y] of words) assert.ok(y < 224 || y >= 238, 'nothing lies across the frame');
  assert.deepEqual(
    ui.hot.map(b => b.s),
    ['Licenses', 'Dev tools', 'Done'],
  );
  push('Licenses');
  assert.equal(went.at(-1)[0], HUB + '#license');
  globalThis.open = was;
  settings(false);
  assert.ok(!about() && helpPage(), 'Esc goes back one step');
  draw();
  push('About');
  push('Done');
  assert.ok(!about() && helpPage());
  push('Done');
  assert.ok(!helpPage() && !settings.open() && ui.hot.some(b => b.s === 'New game'));
  push('Settings');
  assert.ok(!ui.hot.some(b => b.s === 'About'), 'it is in one place only');
  settings(false);
});
