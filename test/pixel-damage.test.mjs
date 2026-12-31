// Saved games that were damaged, and the game itself failing: whatever lies in the browser, the title can be used, and nothing stays locked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { game, rnd, lookFor, settle } from './sim/games.mjs';
import * as Saga from '../pixel/saga.js';
import * as Skills from '../pixel/skills.js';
import * as Market from '../pixel/market.js';

// The whole game runs here on a canvas that only takes notes, with the listeners that the browser would call.
const wait = setTimeout;
globalThis.setTimeout = (...a) => {
  const t = wait(...a);
  t.unref();
  return t;
}; // Nothing here waits for a clock.
const saved = {},
  on = {},
  files = [];
let next = null,
  reloaded = 0,
  page = null,
  breaks = false;
const listen = (k, f) => {
    (on[k] ||= []).push(f);
  },
  sheetOf = () => {
    const c = {
        width: 0,
        height: 0,
        style: {},
        addEventListener: listen,
        setAttribute() {},
        after() {},
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 270 }),
        setPointerCapture() {},
      },
      slope = { addColorStop() {} };
    const q = new Proxy(
      { canvas: c },
      {
        get: (o, k) => {
          if (breaks && k === 'clearRect') throw new Error('broken on purpose');
          return k in o
            ? o[k]
            : k === 'getImageData' || k === 'createImageData'
              ? (...a) => ({ data: new Uint8ClampedArray(Math.abs(a.at(-2) * a.at(-1)) * 4) })
              : /^create/.test(String(k))
                ? () => slope
                : () => {};
        },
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
const node = t => ({
  t,
  kids: [],
  append(...L) {
    this.kids.push(...L);
  },
  setAttribute() {},
  focus() {},
  remove() {
    page = null;
  },
  click() {
    files.push(this.download);
  },
});
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'Test' } });
globalThis.URL.createObjectURL = () => 'blob:x';
Object.assign(globalThis, {
  document: {
    getElementById: () => main,
    createElement: t => (t === 'canvas' ? sheetOf() : node(t)),
    body: {
      append(q) {
        page = q;
      },
    },
  },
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
  { ui } = await import('../pixel/draw.js');
(await import('../pixel/belfry.js')).belfry.open = false;
await import('../pixel/view.js');
const bell = globalThis.bell,
  G = bell.game;
let clock = 1e6;
const frame = (n = 1) => {
  while (n--) {
    clock += 40;
    next(clock);
  }
};
/** Another window has written this. The title takes it over. */
const give = t => {
  if (!G.title) G.toTitle();
  saved[KEY] = t;
  for (const f of on.storage) f({ key: KEY, newValue: null });
};
const buttons = () => page.kids[0].kids.filter(q => q.t === 'button'),
  push = s =>
    buttons()
      .find(b => b.textContent === s)
      .onclick();
const quietly = async f => {
  const was = console.error;
  console.error = () => {};
  try {
    return await f();
  } finally {
    console.error = was;
  }
};

/** Saved games of one party in every stage that a game can be saved in. */
function stages() {
  const out = {},
    keep = S => {
      out[S.stage] ||= JSON.stringify(S);
    },
    r = rnd(5),
    S = game(3, ['fighter', 'mage', 'cleric', 'thief']);
  S.camps = 2;
  // Bags with a find and a weapon in them, trap parts, and steps in the shops that can be taken back.
  S.gold = 900;
  S.parts = [{ k: 'blade', n: 8 }];
  Market.settle(S);
  assert.ok(Market.buyWeapon(S, S.party[0].id, 'spear') && Market.buy(S, S.stock[0], S.party[0].id));
  assert.ok(Market.forge(S, S.party[0].id, 'w'));
  keep(S);
  Saga.speak(S, 'odile');
  keep(S);
  S.talk = null;
  S.stage = 'town';
  Saga.descend(S, 1);
  keep(S);
  const L = S.levels[1];
  for (const t of L.things.filter(q => !['up', 'down'].includes(q.k))) {
    lookFor(S, t, r);
    if (!t.used) Saga.meet(S, t.id);
    keep(S);
    settle(S, r);
  }
  Saga.pitch(S);
  keep(S);
  Saga.camp(S);
  keep(S);
  settle(S, r);
  const R = L.rooms.find(q => !q.cleared);
  Skills.stopAt(S, R.id, 0);
  keep(S);
  Skills.leaveDoor(S);
  Saga.meetRoom(S, R.id, 0);
  settle(S, r);
  keep(S);
  S.stage = 'fight';
  const F = Saga.battle(S);
  S.fight = F.toJSON();
  keep(S);
  const W = structuredClone(S),
    A = Saga.battle(S);
  for (const u of A.units)
    if (u.side === 'foe') {
      u.dead = true;
      u.hp = 0;
    }
  A.over = 'won';
  Saga.won(S, A);
  keep(S);
  Saga.lose(W);
  keep(W);
  return out;
}
const SAVES = stages();
/** Every kind of place in a saved game, once: the first of a list stands for the others. */
function places(o, path = [], kind = '', seen = new Set()) {
  const out = [];
  for (const k of Object.keys(o)) {
    const K = kind + '.' + (Array.isArray(o) ? '*' : /^\d+(,\d+)?$/.test(k) ? '#' : k);
    if (seen.has(K)) continue;
    seen.add(K);
    out.push([...path, k]);
    if (o[k] && typeof o[k] === 'object') out.push(...places(o[k], [...path, k], K, seen));
  }
  return out;
}
const damaged = (S, path, v) => {
  const q = structuredClone(S),
    o = path.slice(0, -1).reduce((a, k) => a[k], q);
  if (v === undefined) delete o[path.at(-1)];
  else o[path.at(-1)] = v;
  return JSON.stringify(q);
};

test('there is a saved game of every kind to damage', () => {
  for (const k of ['town', 'talk', 'walk', 'note', 'camp', 'spells', 'skills', 'prep', 'fight', 'reward', 'lost']) assert.ok(SAVES[k], k);
});

// All of it takes more than a minute. EVERY=1 tries everything, and SHOW=1 lists what fails.
const EVERY = +(process.env.EVERY || 11),
  bad = new Map();
let n = 0;
test('whatever is damaged, the title can be used and the game either goes on or is put aside', () =>
  quietly(() => {
    const done = new Set();
    for (const [stage, t] of Object.entries(SAVES)) {
      const S = JSON.parse(t);
      give(t);
      assert.equal(G.trouble, '', `${stage}: a sound game is not touched`);
      assert.ok(G.S);
      frame(2);
      G.resume();
      assert.ok(!G.title);
      frame(3);
      for (const path of places(S))
        for (const v of [undefined, null, 'x', {}, [], -7, 1e9]) {
          // What does not depend on the stage is tried in one of them.
          const id = path.map(k => (/^\d+(,\d+)?$/.test(k) ? '#' : k)).join('.') + JSON.stringify(v);
          if (done.has(id) && !/^(stage|talk|enc|fight|depth|pos|offers|haul|party\.#$)/.test(id)) continue;
          done.add(id);
          if (n++ % EVERY) continue;
          let at = 'title';
          const spoilt = damaged(S, path, v);
          try {
            delete saved[KEY + '.aside'];
            delete saved[KEY + '.broken'];
            give(spoilt);
            frame(1);
            assert.ok(ui.hot.filter(b => b.fn).length >= 3, 'buttons on the title');
            if (!G.S) {
              assert.equal(saved[KEY + '.aside'], spoilt);
              continue;
            }
            at = 'game';
            G.resume();
            assert.ok(!G.title, G.trouble);
            frame(2);
          } catch (e) {
            const s = `${stage} ${path.join('.').replace(/\d+/g, '#')} (${at}) ${e.message.split('\n')[0]}`;
            bad.set(s, (bad.get(s) || []).concat(JSON.stringify(v) ?? 'gone'));
          }
        }
    }
    if (process.env.SHOW) console.log(n, [...bad].map(([k, v]) => k + '  ' + v).join('\n'));
    assert.equal(
      bad.size,
      0,
      [...bad]
        .slice(0, 5)
        .map(q => q.join(' '))
        .join('\n'),
    );
  }));

test('a damaged bag, or a damaged step in the shops, does no harm there', () => {
  const S = JSON.parse(SAVES.town);
  let gone = 0;
  assert.ok(Saga.load(SAVES.town).deals.length === 3 && !Saga.repaired());
  for (const path of places({ deals: S.deals, party: [{ pack: S.party[0].pack }], parts: S.parts }))
    for (const v of [undefined, null, 'x', {}, [], -7]) {
      if (path[0] === 'party' && path.length < 4) continue;
      const T = Saga.load(damaged(S, path, v)),
        name = `${path.join('.')} ${JSON.stringify(v)}`;
      assert.ok(T, name);
      gone += !T.deals;
      while (Market.canUndo(T)) assert.ok(Market.undo(T), name);
      for (const m of T.party) {
        for (const it of Market.packOf(m))
          assert.ok(Market.nameOf(it) && Market.worthOf(it) >= 0 && Market.whyWear(it, m) !== undefined, name);
        assert.ok(Saga.full(m).max > 0, name);
      }
      assert.ok(Number.isFinite(T.gold) && Market.partsWorth(T) >= 0, name);
      assert.ok(Saga.load(JSON.stringify(T)), name);
    }
  assert.ok(gone > 20);
});
test('something that cannot be shown in a fight does not lock it', () =>
  quietly(async () => {
    give(SAVES.fight);
    G.resume();
    const F = bell.F,
      press = k => {
        for (const f of on.keydown) f({ key: k, code: '', preventDefault() {} });
      };
    bell.speed = 50;
    assert.ok(!G.busy);
    F.events.push({ e: 'melee', u: 998, t: 999, to: [0, 0], roll: { n: 3, need: 9 } }, { e: 'dmg', t: 999, n: 1 });
    press(' ');
    assert.ok(G.busy, 'the turn is being shown');
    for (let i = 0; i < 4000 && G.busy; i++) {
      frame();
      await new Promise(setImmediate);
      if (i % 20 === 0) press(' ');
    }
    assert.ok(!G.busy);
    frame(3);
    G.toTitle();
    assert.ok(G.title, 'the fight can be left');
  }));

test('a blow is heard once, by what struck, and a strong one with steel over it', () =>
  quietly(async () => {
    const { SFX } = await import('../pixel/sound.js'),
      was = { swing: SFX.swing, hit: SFX.hit },
      seen = [];
    SFX.swing = id => seen.push(id);
    SFX.hit = () => seen.push('hit');
    try {
      give(SAVES.fight);
      G.resume();
      const F = bell.F,
        u = F.heroes[0],
        t = F.foes[0],
        blow = (o, ...more) =>
          F.emit('melee', { u: u.id, t: t.id, to: [t.x, t.y], k: 1, ...o }) || more.forEach(q => F.emit('dmg', { t: t.id, ...q }));
      bell.speed = 50;
      F.events.length = 0;
      blow({ hit: true, with: 'axe' }, { n: 1, kind: 'hit' }, { n: 1, kind: 'hit' });
      blow({ hit: true, with: 'mace', k: 2 }, { n: 1, kind: 'crit' });
      blow({ hit: false, with: 'axe' });
      blow({ hit: false, with: 'axe', stopped: 1 });
      blow({ hit: true, with: 'rat' }, { n: 1, kind: 'hit' });
      for (const f of on.keydown) f({ key: ' ', code: '', preventDefault() {} });
      for (let i = 0; i < 4000 && G.busy; i++) {
        frame();
        await new Promise(setImmediate);
      }
      assert.ok(!G.busy);
      // The second harm after the axe is another matter, such as a wall that somebody is pushed against.
      assert.deepEqual(seen.slice(0, 9), ['axe', 'hit', 'blunt', 'strong', 'miss', 'stopped', 'hit', 'hit']);
      G.toTitle();
    } finally {
      Object.assign(SFX, was);
    }
  }));

test('a shot is heard as it leaves and as it lands, and its harm is not heard again', () =>
  quietly(async () => {
    const { SFX } = await import('../pixel/sound.js'),
      was = { craft: SFX.craft, hit: SFX.hit, swing: SFX.swing },
      seen = [];
    SFX.craft = id => seen.push(id);
    SFX.swing = id => seen.push(id);
    SFX.hit = () => seen.push('hit');
    try {
      give(SAVES.fight);
      G.resume();
      const F = bell.F,
        u = F.heroes[0],
        t = F.foes[0],
        shot = (e, o) => {
          F.emit(e, { u: u.id, t: t.id, to: [t.x, t.y], k: 1, ...o });
          if (o.hit) F.emit('dmg', { t: t.id, n: 1, kind: 'hit' });
        };
      bell.speed = 50;
      F.events.length = 0;
      shot('shot', { kind: 'arrow', with: 'bow', hit: true });
      shot('shot', { kind: 'stone', with: 'sling', hit: false });
      shot('shot', { kind: 'arrow', with: 'crossbow', hit: true });
      shot('shot', { kind: 'arrow', with: 'crossbow', hit: false, next: 1 });
      shot('shot', { kind: 'knife', with: 'knives', hit: true, sneak: 1, k: 2 });
      shot('melee', { with: 'dagger', hit: true, sneak: 1, k: 2 });
      for (const f of on.keydown) f({ key: ' ', code: '', preventDefault() {} });
      for (let i = 0; i < 4000 && G.busy; i++) {
        frame();
        await new Promise(setImmediate);
      }
      assert.ok(!G.busy);
      assert.deepEqual(seen.slice(0, 12), [
        ...['arrow', 'arrowHits', 'stone', 'stoneFalls', 'crank', 'bolt', 'boltHits'],
        ...['bolt', 'arrowFalls', 'knife', 'sneak', 'sneak'],
      ]);
      G.toTitle();
    } finally {
      Object.assign(SFX, was);
    }
  }));

test('when the picture fails for good, a screen of its own leads out', () =>
  quietly(() => {
    give(SAVES.town);
    G.resume();
    const fails = (n = 1) => {
      while (n--) assert.throws(() => frame(), /on purpose/);
    };
    breaks = true;
    fails(5);
    breaks = false;
    frame();
    assert.equal(page, null, 'a few frames are no reason');
    breaks = true;
    fails(15);
    assert.ok(page, 'half a second of them is');
    breaks = false;
    assert.match(page.kids[0].kids.find(q => q.t === 'textarea').value, /The Ninth Bell[\s\S]*Test[\s\S]*on purpose/);
    const gold = G.S.gold;
    for (const f of on.keydown) f({ key: 'Escape' });
    assert.ok(!G.title, 'the game under it hears no keys');
    push('Save to a file');
    assert.equal(files.length, 1);
    assert.match(files[0], /^The Ninth Bell - /);
    const went = [];
    globalThis.open = to => went.push(to);
    push('Report a problem');
    assert.match(files[1], / - Report - /);
    assert.match(new URL(went[0]).searchParams.get('environment'), /on purpose/);
    assert.ok(page, 'the other ways out are still there');
    push('Reload the game');
    assert.equal(reloaded, 1);
    push('Go to the title');
    assert.equal(page, null);
    assert.ok(G.title);
    frame(2);
    G.resume();
    assert.equal(G.S.gold, gold);
    G.toTitle();
    breaks = true;
    fails(15);
    breaks = false;
    assert.deepEqual(
      buttons().map(b => b.textContent),
      ['Reload the game', 'Save to a file', 'Report a problem', 'Start without the saved game'],
    );
    push('Start without the saved game');
    frame(2);
    assert.equal(G.S, null);
    assert.equal(saved[KEY], undefined);
    assert.ok(Saga.load(saved[KEY + '.broken']));
    assert.match(G.trouble, /A copy of it is kept/);
  }));

test('errors behind buttons lead there as well, but not a single one, and none counts twice', () =>
  quietly(() => {
    const say = e => {
        for (const f of on.error) f({ error: e });
      },
      e = new Error('one');
    for (let i = 0; i < 9; i++) say(e);
    assert.equal(page, null);
    say(null);
    say(new Error('two'));
    assert.equal(page, null);
    for (const f of on.unhandledrejection) f({ reason: new Error('three') });
    assert.ok(page);
    push('Reload the game');
    assert.equal(reloaded, 2);
  }));
