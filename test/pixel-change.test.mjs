// Changing from the pixel version to the 3D version on the web page: from the menu over a game and from the title, and never without the game being saved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../pixel/saga.js';
import { makeMember, rollFor } from '../pixel/party.js';
import { rng } from '../pixel/rules.js';

const saved = {},
  on = {},
  page = { protocol: 'https:', host: 'x', pathname: '/pixel/', href: '' },
  mark = { dataset: { beside: '../3d/' } };
let full = false,
  next = null,
  clock = 1e6;
const listen = (k, f) => {
    (on[k] ||= []).push(f);
  },
  sheet = () => {
    const c = {
      width: 0,
      height: 0,
      style: {},
      addEventListener: listen,
      setAttribute() {},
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
const main = sheet();
Object.assign(globalThis, {
  location: page,
  document: { getElementById: () => main, createElement: sheet, documentElement: mark },
  matchMedia: () => ({ matches: false }),
  window: globalThis,
  innerWidth: 960,
  innerHeight: 540,
  devicePixelRatio: 1,
  addEventListener: listen,
  requestAnimationFrame: f => {
    next = f;
  },
  localStorage: {
    getItem: k => saved[k] ?? null,
    setItem: (k, v) => {
      if (full) throw new Error('full');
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
const KEY = 'ninthbell.pixel.saga',
  S = newGame(3, makeMember({ name: 'Corvin', cls: 'mage', race: 'human', ab: rollFor('mage', 'human', rng(3)).ab }));
S.stage = 'town';
saved[KEY] = JSON.stringify(S);
const { ui } = await import('../pixel/draw.js'),
  { paused } = await import('../pixel/pause.js');
(await import('../pixel/belfry.js')).belfry.open = false;
await import('../pixel/view.js');
const frame = () => {
    clock += 40;
    next(clock);
  },
  press = key => {
    for (const f of on.keydown) f({ key, code: key, preventDefault() {} });
    frame();
  };
const rows = () => ui.hot.filter(b => b.w === 126).length,
  // "Quit" stands below "3D version".
  change = (up = 2) => {
    press('Escape');
    assert.equal(paused(), 'menu');
    for (let i = 0; i < up; i++) press('ArrowUp');
    press('Enter');
  },
  title = () => ui.hot.find(b => b.s === '3D version' && b.w < 126),
  /** The page that asks whether the party comes along, and its way to leave without. */
  alone = () => {
    frame();
    ui.hot.find(b => b.s === 'Go without the party').fn();
    frame();
  },
  goOn = () => {
    ui.hot.find(b => b.s === 'Continue').fn();
    frame();
  };

test('"3D version" in the menu saves the game and leaves for the 3D version', () => {
  frame();
  assert.ok(title(), 'the game opens on its title');
  goOn();
  assert.ok(!title());
  press('Escape');
  assert.equal(rows(), 6);
  press('Escape');
  delete saved[KEY];
  change();
  assert.equal(page.href, '', 'first the game asks whether the party comes along');
  alone();
  assert.equal(page.href, '../3d/');
  assert.equal(JSON.parse(saved[KEY]).party[0].name, 'Corvin');
  assert.equal(paused(), '');
  assert.ok(title(), '"Back" leads to the title');
});

test('a game that cannot be saved is not left at the first click', () => {
  page.href = '';
  goOn();
  full = true;
  change();
  alone();
  assert.equal(page.href, '', 'the title says what is wrong first');
  title().fn();
  alone();
  assert.equal(page.href, '../3d/', 'a second click leaves all the same');
  full = false;
});

test('a downloaded copy leads to the file beside it, and says so on the title if it is not there', async () => {
  const asked = [],
    head = { append: q => asked.push(q) },
    make = document.createElement;
  document.head = head;
  document.addEventListener ??= () => {};
  document.removeEventListener ??= () => {};
  document.createElement = k => (k === 'script' ? { remove() {} } : make(k));
  let there = '';
  Object.assign(page, {
    protocol: 'file:',
    href: '',
    replace: to => {
      there = to;
    },
  });
  delete mark.dataset.beside;
  frame();
  assert.ok(title());
  assert.ok(
    ui.hot.some(b => b.s === 'Quit'),
    '"Quit" is there as well',
  );
  goOn();
  press('Escape');
  assert.equal(rows(), 6, 'the menu is the same on disk');
  press('Escape');
  change();
  alone();
  assert.equal(asked.length, 1);
  assert.equal(asked[0].src, 'The%20Ninth%20Bell%203D.html');
  assert.equal(page.href, '', 'it waits until it knows that the file is there');
  asked[0].onerror();
  await new Promise(r => setTimeout(r, 90));
  frame();
  assert.equal(there, '');
  assert.ok(title(), 'the game stays on its title');
  title().fn();
  alone();
  asked[1].onload();
  assert.equal(there, 'The%20Ninth%20Bell%203D.html');
  assert.equal(page.href, '', '"Quit" closes the window only while its history holds one page');
});

test('a copy in any other place has no such row, because nothing is known about its surroundings', () => {
  page.protocol = 'https:';
  frame();
  assert.ok(!title());
  goOn();
  press('Escape');
  assert.equal(rows(), 5);
  const quit = ui.hot.filter(b => b.w === 126).at(-1);
  assert.equal(quit.s, 'Quit');
  quit.fn();
  frame();
  assert.equal(paused(), '');
  assert.ok(
    ui.hot.some(b => b.s === 'New game'),
    '"Quit" in the menu leads to the title',
  );
});

test('Home opens and closes the menu over every page, and "Quit" closes the page under it', async () => {
  const { journal } = await import('../pixel/journal.js'),
    { sheet: person } = await import('../pixel/character.js'),
    { game } = globalThis.bell;
  press('Home');
  assert.equal(paused(), '', 'not on the title');
  goOn();
  for (const [open, shown] of [
    [() => {}, () => true],
    [() => game.journal(), () => journal.open],
    [() => game.character('m1'), () => !!person.id],
    [() => game.talk('odile'), () => globalThis.bell.S.stage === 'talk'],
  ]) {
    open();
    frame();
    assert.ok(shown());
    press('Home');
    assert.equal(paused(), 'menu');
    press('Home');
    assert.equal(paused(), '');
    assert.ok(shown(), 'the page is still there');
    if (journal.open || person.id) press('Escape');
  }
  globalThis.bell.S.stage = 'town';
  globalThis.bell.S.talk = null;
  for (const open of [() => game.journal(), () => game.character('m1')]) {
    open();
    press('Home');
    press('ArrowUp');
    press('Enter');
    assert.ok(
      ui.hot.some(b => b.s === 'Continue'),
      'the title',
    );
    assert.ok(!journal.open && !person.id);
    goOn();
  }
});
