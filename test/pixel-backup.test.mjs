// Saved games: copies in a file, a second window, a browser that does not save, and a saved game that cannot be read.
import test from 'node:test';
import assert from 'node:assert/strict';
import { game, SEED } from './sim/games.mjs';
import * as Past from '../pixel/past.js';
import * as Saga from '../pixel/saga.js';
import { DEEP, PIXEL, backupName, fileName, outcome, pack, plain, save, unpack } from '../pixel/keep.js';

// The whole game runs here on a canvas that only takes notes, with the listeners that the browser would call.
const saved = {},
  on = {},
  files = [];
let full = false,
  picker = null,
  reloaded = 0,
  held = 0,
  next = null;
const listen = (k, f) => {
    (on[k] ||= []).push(f);
  },
  sheetOf = () => {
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
  },
  main = sheetOf();
const make = t =>
  t === 'a'
    ? {
        click() {
          files.push(this.download);
        },
      }
    : t === 'input'
      ? (picker = { click() {} })
      : sheetOf();
Object.defineProperty(globalThis, 'navigator', {
  configurable: true,
  value: {
    storage: {
      persist: async () => {
        held++;
        return true;
      },
    },
  },
});
Object.assign(globalThis, {
  document: { getElementById: () => main, createElement: make },
  matchMedia: () => ({ matches: false }),
  window: globalThis,
  location: {
    reload() {
      reloaded++;
    },
  },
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
  BOOK = 'ninthbell.pixel.book',
  later = '{"v":99}';
saved[KEY] = later;
const { ui } = await import('../pixel/draw.js'),
  { settings } = await import('../pixel/screens.js'),
  { backup } = await import('../pixel/backup.js');
(await import('../pixel/belfry.js')).belfry.open = false;
await import('../pixel/view.js');
const G = globalThis.bell.game;
let clock = 1e6;
const frame = () => {
  clock += 40;
  next(clock);
};
const press = (x, y, w) => {
  frame();
  const b = ui.hot.findLast(q => q.x === x && q.y === y && (!w || q.w === w));
  assert.ok(b?.fn, `a button at ${x}, ${y}`);
  b.fn();
  frame();
};
const event = (k, e) => {
    for (const f of on[k]) f(e);
    frame();
  },
  other = S => {
    saved[KEY] = JSON.stringify(S);
    event('storage', { key: KEY, newValue: saved[KEY] });
  };
const gold = n => {
  const S = game(SEED, ['fighter', 'thief']);
  S.gold = n;
  return S;
};
const give = async text => {
  await picker.onchange({ target: { files: [{ size: text.length, text: async () => text }] } });
  frame();
};

test('a saved game that cannot be read is put aside, and read again by a version that can', () => {
  assert.equal(G.S, null);
  assert.equal(saved[KEY + '.aside'], later);
  assert.match(G.trouble, /could not be read/);
  G.store();
  assert.equal(saved[KEY], undefined);
  assert.equal(saved[KEY + '.aside'], later);
  saved[KEY + '.aside'] = JSON.stringify(gold(77));
  event('storage', { key: KEY, newValue: null });
  assert.equal(G.S.gold, 77);
  assert.equal(JSON.parse(saved[KEY]).gold, 77);
  assert.equal(saved[KEY + '.aside'], undefined);
});

test('a file takes a game to another browser, and asks before it replaces one', async () => {
  other(gold(120));
  const b = [];
  Past.write(b, { ...gold(1), seed: 9, stage: 'done' }, 'home');
  saved[BOOK] = Past.save(b);
  const text = G.toFile();
  delete saved[BOOK];
  other(gold(5));
  settings(true);
  press(366, 236);
  assert.ok(backup());
  press(116, 182);
  assert.equal(files.length, 1);
  assert.match(files[0], /^The Ninth Bell - Backup - .+ - \d{4}-\d\d-\d\d \d\d\.\d\d\.txt$/);
  press(244, 182);
  await give(text);
  assert.equal(G.S.gold, 5, 'nothing happens before the answer');
  press(244, 172);
  assert.equal(G.S.gold, 5);
  assert.ok(backup(), '"No" leads back to the screen');
  press(244, 182);
  await give(text);
  press(126, 172);
  assert.equal(G.S.gold, 120);
  assert.equal(JSON.parse(saved[KEY]).gold, 120);
  assert.deepEqual(
    Past.load(saved[BOOK]).map(e => e.id),
    [9],
  );
  assert.ok(held, 'the browser is asked to keep it');
  press(244, 182);
  await give('a holiday picture');
  assert.equal(G.S.gold, 120);
  settings(false);
  settings(false);
  assert.ok(!settings.open());
});

test('the button "Share" is there only where the browser can share a file, and hands it over', async () => {
  const shown = () => {
      frame();
      return ui.hot.filter(b => b.y === 182 && b.fn).map(b => b.x);
    },
    toBackup = () => {
      settings(true);
      press(366, 236);
    },
    away = () => {
      settings(false);
      settings(false);
    },
    settle = () => new Promise(r => setTimeout(r));
  const sent = [];
  let fails = null;
  other(gold(88));
  navigator.share = async q => {
    if (fails) throw Object.assign(new Error('no'), { name: fails });
    sent.push(q.files[0]);
  };
  navigator.canShare = () => false;
  toBackup();
  assert.deepEqual(shown(), [116, 244], 'a browser that shares links but no files has no button');
  away();
  navigator.canShare = q => q.files[0].name.endsWith('.txt');
  toBackup();
  assert.deepEqual(shown(), [52, 180, 308]);
  press(180, 182);
  await settle();
  assert.match(sent[0].name, /^The Ninth Bell - Backup - .+\.txt$/);
  assert.equal(sent[0].type, 'text/plain');
  assert.equal(G.fromFile(await sent[0].text()).S.gold, 88, 'what was shared can be loaded');
  press(308, 182);
  assert.match(picker.accept, /\.txt/);
  assert.match(picker.accept, /\.json/, 'files from before version 4.110.0 can still be chosen');
  // Only a refusal of the browser is worth a message, not a menu that the player closed.
  const { g } = await import('../pixel/draw.js'),
    was = g.drawImage;
  let said = 0;
  g.drawImage = (s, x, y) => {
    if (s.height === 9 && y === 210) said++;
  };
  for (const [name, n] of [
    ['AbortError', 0],
    ['NotAllowedError', 1],
  ]) {
    fails = name;
    press(180, 182);
    await settle();
    said = 0;
    frame();
    assert.equal(Math.sign(said), n, name);
  }
  g.drawImage = was;
  delete navigator.share;
  delete navigator.canShare;
  away();
});

test('"Save to a file" asks where to put it, and uses the downloads only where it cannot ask or write', async () => {
  const wrote = [];
  let fails = null,
    locked = false,
    asked = null;
  globalThis.showSaveFilePicker = async q => {
    asked = q;
    if (fails) throw Object.assign(new Error('no'), { name: fails });
    return {
      createWritable: async () => {
        if (locked) throw new Error('locked');
        let t = '';
        return {
          write: async s => {
            t += s;
          },
          close: async () => {
            wrote.push(t);
          },
        };
      },
    };
  };
  const n = files.length,
    was = console.error;
  try {
    assert.equal(await save('a.txt', 'one'), 'there');
    assert.equal(asked.suggestedName, 'a.txt');
    assert.deepEqual(asked.types[0].accept, { 'text/plain': ['.txt'] });
    assert.deepEqual(wrote, ['one']);
    fails = 'AbortError';
    assert.equal(await save('a.txt', 'two'), 'none', 'closing the window saves nothing');
    assert.equal(files.length, n);
    fails = 'SecurityError';
    assert.equal(await save('b.txt', 'three'), 'downloads');
    fails = null;
    locked = true;
    console.error = () => {};
    assert.equal(await save('c.txt', 'four'), 'downloads');
    assert.deepEqual(files.slice(n), ['b.txt', 'c.txt']);
    assert.deepEqual(wrote, ['one']);
  } finally {
    console.error = was;
    delete globalThis.showSaveFilePicker;
  }
  assert.equal(await save('d.txt', 'five'), 'downloads');
  for (const how of ['there', 'none', 'downloads']) assert.match(outcome(how), /\.$/);
});

test('the screen "Backup" says what the browser can do with a file, and the line fits', async () => {
  const { aboutFiles } = await import('../pixel/backup.js'),
    { g, tw } = await import('../pixel/draw.js'),
    was = g.drawImage,
    lines = [];
  assert.match(aboutFiles(true, false), /^"Share"/);
  assert.match(aboutFiles(false, true), /cannot share files/);
  assert.doesNotMatch(aboutFiles(false, true), /downloads/, 'it asks where to put the file');
  const L = aboutFiles(false, false);
  assert.match(L, /cannot share files or ask where to save.+downloads/);
  settings(true);
  press(366, 236);
  g.drawImage = (s, x, y) => {
    if (s.height === 9 && y === 222) lines.push([x, s.width - 1]);
  };
  frame();
  g.drawImage = was;
  settings(false);
  settings(false);
  assert.deepEqual(
    lines.map(q => q[1]),
    [tw(L)],
  );
  assert.ok(lines[0][0] >= 4 && lines[0][0] + tw(L) <= 476);
});

test('a file can be loaded during a game, which is left first and does not save itself over the loaded one', async () => {
  const { pause, paused, stepBack } = await import('../pixel/pause.js');
  other(gold(66));
  const text = G.toFile();
  other(gold(5));
  G.resume();
  G.menu();
  pause('settings');
  press(366, 236);
  assert.ok(backup());
  stepBack();
  assert.ok(!backup() && paused() === 'settings', 'Esc goes back one step only');
  press(366, 236);
  press(244, 182);
  await give(text);
  press(126, 172);
  assert.equal(paused(), '');
  assert.ok(backup() && settings.open(), 'the page stays, and says that it is loaded');
  assert.equal(G.S.gold, 66);
  frame();
  assert.equal(JSON.parse(saved[KEY]).gold, 66);
  settings(false);
  settings(false);
  G.resume();
  assert.equal(G.S.gold, 66);
  // Home closes everything at once.
  G.menu();
  pause('settings');
  press(366, 236);
  event('keydown', { key: 'Home', preventDefault() {} });
  assert.ok(!paused() && !backup() && !settings.open());
  G.toTitle();
});

test('a file that is of no use is refused, with the reason', () => {
  for (const t of [null, '', '{', 'null', '[]', '{"game":"Another"}', '{"game":"The Ninth Bell"}'])
    assert.match(unpack(PIXEL, t).why, /no saved game/);
  assert.match(unpack(PIXEL, pack(DEEP, {})).why, /3D version/);
  assert.match(G.fromFile(pack(PIXEL, { saga: later })).why, /cannot be read/);
  // Files from before version 4.71.0 can hold a run of versions 2.0 and 2.1 as well. Alone it is of no use, and beside a game it is passed over.
  const run = '{"v":1,"map":{},"hp":{}}';
  assert.match(G.fromFile(pack(PIXEL, { run })).why, /cannot be read/);
  assert.equal(G.fromFile(pack(PIXEL, { run, saga: JSON.stringify(gold(5)) })).S.gold, 5);
  assert.equal(fileName('A/b:<c>*', new Date(2026, 0, 5)), 'The Ninth Bell - Abc - 2026-01-05.txt');
  assert.equal(fileName('', new Date(2026, 0, 5)), 'The Ninth Bell - 2026-01-05.txt');
  assert.equal(backupName('A/b', new Date(2026, 0, 5, 9, 7)), 'The Ninth Bell - Backup - Ab - 2026-01-05 09.07.txt');
  assert.equal(backupName(undefined, new Date(2026, 0, 5, 21, 30)), 'The Ninth Bell - Backup - 2026-01-05 21.30.txt');
  assert.deepEqual(plain({ a: ['<img src="x">', 3, null] }), { a: ['img src=”x”', 3, null] });
});

test('games of a file are added to the list once, and none is lost', () => {
  const e = id => ({ id, end: 'home', party: [] }),
    L = Past.join([e(1), e(2)], [{ ...e(2), found: 1 }, e(3)]);
  assert.deepEqual(
    L.map(q => q.id),
    [1, 2, 3],
  );
  assert.equal(L[1].found, 1);
});

test('a browser that does not save says so, and the game goes on', () => {
  G.resume();
  full = true;
  G.act(S => {
    S.gold = 60;
  });
  frame();
  assert.equal(G.S.gold, 60);
  assert.match(G.trouble, /does not save/);
  assert.equal(Saga.load(JSON.parse(G.toFile()).saves.saga).gold, 60, 'a file still can');
  full = false;
  G.act(S => {
    S.gold = 61;
  });
  assert.equal(G.trouble, '');
  assert.equal(JSON.parse(saved[KEY]).gold, 61);
});

test('a new game puts the one it replaces aside, and the settings bring it back without losing the new one', () => {
  const wait = () => {
      for (let i = 0; i < 140; i++) frame();
    },
    had = KEY + '.before',
    hero = game(SEED, ['mage']).party[0],
    back = () => ui.hot.findLast(b => b.x === 312 && b.y === 215);
  delete saved[had];
  G.toTitle();
  other(gold(111));
  G.resume();
  G.act(S => {
    S.gold = 112;
  });
  const one = G.S.seed;
  G.start(hero, false);
  G.act(S => {
    S.gold = 7;
  });
  const two = G.S.seed;
  assert.notEqual(one, two);
  assert.equal(JSON.parse(saved[had]).gold, 112);
  G.toTitle();
  settings(true);
  frame();
  assert.ok(back());
  press(312, 215);
  assert.equal(G.S.gold, 112);
  assert.equal(G.S.seed, one);
  assert.equal(JSON.parse(saved[KEY]).gold, 112);
  assert.equal(JSON.parse(saved[had]).gold, 7, 'and the other one is kept in its place');
  assert.ok(!back(), 'the answer stands there for a while');
  wait();
  press(312, 215);
  assert.equal(G.S.gold, 7);
  // Deleted, the game that is played now leaves the other one where it was. A game that is over is not kept.
  G.erase();
  wait();
  press(312, 215);
  assert.equal(G.S.gold, 112);
  assert.equal(saved[had], undefined);
  assert.equal(G.before, null);
  wait();
  assert.ok(!back());
  G.S.stage = 'done';
  G.start(hero, false);
  assert.equal(saved[had], undefined);
  for (const bad of ['{', later]) {
    saved[had] = bad;
    assert.equal(G.bringBack(), false);
    assert.ok(G.S);
  }
  delete saved[had];
  settings(false);
  G.toTitle();
});

test('before a file is loaded it says whether the game that is here is kept, and that is what happens', async () => {
  const { tw, g } = await import('../pixel/draw.js'),
    lines = [];
  other(gold(33));
  const mine = G.S.seed,
    file = JSON.parse(G.toFile()),
    S = JSON.parse(file.saves.saga);
  S.seed = mine + 1;
  S.gold = 44;
  file.saves.saga = JSON.stringify(S);
  const was = g.drawImage;
  g.drawImage = (s, x, y) => {
    if (s.height === 9) lines.push([x, y, s.width - 1]);
  };
  const seen = async t => {
    settings(true);
    press(366, 236);
    press(244, 182);
    await give(t);
    lines.length = 0;
    frame();
    return lines.filter(q => q[1] === 156);
  };
  const kept = tw('The saved game that is here now is kept. "Bring back the earlier game" leads back to it.'),
    gone = tw('The saved game that is here now is lost.');
  let L = await seen(JSON.stringify(file));
  assert.deepEqual(
    L.map(q => q[2]),
    [kept],
  );
  assert.ok(L[0][0] >= 4 && L[0][0] + kept <= 476);
  press(126, 172);
  assert.equal(G.S.gold, 44);
  assert.equal(G.before.gold, 33);
  settings(false);
  settings(false);
  L = await seen(G.toFile());
  assert.deepEqual(
    L.map(q => q[2]),
    [gone],
  );
  press(244, 172);
  settings(false);
  settings(false);
  g.drawImage = was;
  assert.ok(!settings.open());
});
test('two windows do not save over each other', () => {
  G.toTitle();
  other(gold(200));
  assert.equal(G.S.gold, 200, 'the title takes over what the other one saved');
  G.resume();
  delete saved[KEY];
  G.act(S => {
    S.gold = 201;
  });
  assert.equal(JSON.parse(saved[KEY]).gold, 201, 'cleared data is written again');
  saved[KEY] = JSON.stringify(gold(300));
  G.act(S => {
    S.gold = 1;
  });
  assert.equal(JSON.parse(saved[KEY]).gold, 300, 'seen without being told');
  frame();
  assert.equal(ui.hot.length, 1);
  press(180, 146);
  assert.equal(reloaded, 1);
  G.store();
  assert.equal(JSON.parse(saved[KEY]).gold, 300);
});
