// The notice board, the people who walk by, the numbers of a lock, and what the next level brings.
import test from 'node:test';
import assert from 'node:assert/strict';
import { greet } from './sim/greet.mjs';
import { SEED, game } from './sim/games.mjs';
const words = [],
  signed = [],
  over = [];
const context = c =>
  new Proxy(
    { canvas: c },
    {
      get: (o, k) =>
        k in o
          ? o[k]
          : k === 'getImageData'
            ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
            : k === 'drawImage'
              ? (s, x, y, w) => {
                  if (c.main && s.height === 18) {
                    words.push([x, y, w]);
                    if (x < 0 || x + w > 481) over.push([x, y, w]);
                  }
                }
              : k === 'fillText'
                ? (s, x, y) => signed.push([s, o.font, x, y])
                : () => {},
      set: (o, k, v) => {
        o[k] = v;
        return true;
      },
    },
  );
const canvasLike = main => {
  const c = { main, width: 0, height: 0, addEventListener() {}, style: {} },
    q = context(c);
  c.getContext = () => q;
  return c;
};
const main = canvasLike(true);
globalThis.document = { getElementById: () => main, createElement: () => canvasLike(false) };
globalThis.matchMedia = () => ({ matches: false });
globalThis.ImageData = class {
  constructor(w, h) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }
};
const { ui, texts, wrap, tw } = await import('../pixel/draw.js'),
  { NOTICES, noticesFor, remark } = await import('../pixel/notices.js'),
  { drawTown, openPlace, inPlace, townKey } = await import('../pixel/town.js'),
  Shop = await import('../pixel/market.js'),
  { brought } = await import('../pixel/growth.js'),
  { motion } = await import('../pixel/motion.js');

const FLAGS = [{}, { prior: 1 }, { prior: 1, corvane: 1 }, { prior: 1, corvane: 1, founder: 1 }],
  GIVEN = { giftdoors: 1, giftgrain: 1, giftschool: 1 },
  TOLD = FLAGS.slice(2).flatMap(f => [
    { ...f, paid2: 1 },
    { ...f, paid2: 1, ...GIVEN },
  ]);
const town = classes => {
  const S = game(SEED, classes);
  S.stage = 'town';
  Shop.settle(S);
  S.visit = S.made;
  const G = { S, act: f => f(S) !== false, menu() {}, party() {}, character() {}, talk() {} };
  return {
    S,
    G,
    draw: () => {
      ui.now += 100;
      ui.hot = [];
      words.length = over.length = 0;
      texts.clear();
      drawTown(G);
      assert.deepEqual(over, []);
      return [...texts.keys()].join('\n');
    },
  };
};

test('the board always has four notices, each fits on its paper, and they follow the story', () => {
  for (const q of NOTICES) {
    assert.ok(wrap(q.t, 200).length <= 5, q.t);
    assert.ok(tw(q.n) < 200);
  }
  const seen = new Set();
  for (const [i, flags] of [...FLAGS.entries(), ...TOLD.map((f, i) => [(i >> 1) + 2, f])])
    for (const deepest of [0, 2, 3, 5, 6]) {
      if (deepest < i * 2) continue;
      for (let visit = 0; visit < 12; visit++) {
        const L = noticesFor({ flags, deepest, visit: visit * 8 });
        assert.equal(new Set(L).size, 4, `${i} ${deepest}`);
        L.forEach(q => seen.add(q));
      }
    }
  assert.equal(seen.size, NOTICES.length, 'every notice hangs there at some time');
  const { G, draw } = town(['fighter', 'mage']);
  openPlace();
  draw();
  ui.hot.findLast(b => b.tipKey?.place === 'board').fn();
  assert.equal(inPlace(), 'board');
  signed.length = 0;
  const lines = draw();
  assert.match(lines, /By order of the reeve/);
  assert.equal(signed.length, 4, 'every notice is signed by hand');
  for (const [s, font] of signed) {
    assert.ok(NOTICES.some(q => q.by === s));
    assert.match(font, /La Belle Aurore/);
  }
  assert.ok(townKey(G, { key: 'Escape' }));
  assert.equal(inPlace(), null);
});
test('while the bell still rings, no notice and nobody in the street says that it is over', () => {
  for (const flags of [...FLAGS, ...TOLD]) {
    const S = { flags, deepest: 6, party: [{ hp: 9 }] },
      said = [
        ...NOTICES.filter(q => q.if(S)).map(q => q.t),
        ...['villager', 'watchman'].flatMap(w => Array.from({ length: 9 }, (_, i) => remark(S, w, i))),
      ].join('\n');
    assert.doesNotMatch(said, /slept through|All present|without anybody getting up|ask him to leave/);
    if (flags.founder) assert.doesNotMatch(said, /feel the hammer|smoke coming out of the hill/);
  }
});
test('whatever somebody who walks by says fits on the screen', () => {
  for (const who of ['villager', 'watchman'])
    for (const flags of FLAGS) for (let i = 0; i < 9; i++) assert.ok(tw(remark({ flags, deepest: 6, party: [{ hp: 9 }] }, who, i)) < 440);
});
test('somebody in the street says something by themselves now and then, but not to a new party, in between other words, or without motion', () => {
  const LINES = S => ['villager', 'watchman'].flatMap(w => Array.from({ length: 30 }, (_, i) => remark(S, w, i))),
    /** How many seconds of the next three minutes somebody speaks. */
    spoken = (T, tip = null) => {
      let n = 0;
      const L = LINES(T.S);
      openPlace();
      for (let i = 0; i < 1800; i++) {
        ui.tip = tip;
        const q = T.draw();
        if (L.some(s => q.includes(s))) n++;
      }
      ui.tip = null;
      return n / 10;
    },
    T = town(['fighter', 'mage']);
  ui.now += 1e5;
  T.S.deepest = 0;
  T.S.flags = {};
  assert.equal(spoken(T), 0, 'Odile comes first');
  T.S.flags = { odile: 1 };
  ui.now += 1e5;
  const n = spoken(T);
  assert.ok(n >= 4 && n < 40, `${n} seconds`);
  ui.now += 1e5;
  assert.equal(spoken(T, { place: 'forge' }), 0, 'the player reads about the forge');
  motion.on = false;
  ui.now += 1e5;
  assert.equal(spoken(T), 0);
  motion.on = true;
  assert.ok(!ui.hot.some(b => b.tipKey?.walker !== undefined), 'and nobody can point at them');
});
test('F in the shop does what the first button about the marked thing does, and nothing while nothing is marked', () => {
  const { S, G, draw } = town(['fighter']);
  S.gold = 200;
  openPlace('shop');
  draw();
  const n = S.potions;
  townKey(G, { key: 'f' });
  assert.deepEqual([S.potions, S.gold], [n, 200], 'nothing is marked');
  ui.hot.find(b => b.tipKey?.good === 'potion').fn();
  draw();
  assert.equal(S.potions, n);
  assert.ok(townKey(G, { key: 'f' }));
  assert.equal(S.potions, n + 1);
  openPlace();
});
test('the screen of a new level says at which later one a number changes', async () => {
  const Saga = await import('../pixel/saga.js'),
    S = game(SEED, ['mage']),
    [m] = S.party,
    next = n => brought(m, Saga.riseOf(S)).find(o => o.n === n)?.next;
  Saga.learnt(S, 100);
  assert.equal(m.level, 2);
  assert.match(next('Hit number'), /^\d+ at level 5$/);
  assert.match(next('Saves'), /^\d+% at level 4$/);
  assert.equal(next('New spells'), 'at level 3');
});
test('gold that is left over can be given to the town once the abbot has fallen, and the last pages tell what became of it', async () => {
  const { optionsOf, talkOf, endingPages } = await import('../pixel/story.js'),
    Saga = await import('../pixel/saga.js'),
    S = town(['fighter']).S;
  S.gold = 1200;
  S.deepest = 5;
  S.flags = { welcome: 1, odile: 1, prior: 1, corvane: 1, paid1: 1, paid2: 1 };
  Object.assign(S.party[0], { talents: [], points: 0, raise: 0, raised: [], core: 'ember', core2: 'toll', plus: { w: 9, a: 9 } });
  S.party.push(...['a', 'b', 'c'].map(id => ({ ...structuredClone(S.party[0]), id })));
  for (const m of S.party) m.hp = Saga.maxOf(m);
  const say = pred => {
      const q = optionsOf(talkOf('odile').nodes[S.talk.node], S).find(pred);
      assert.ok(q, S.talk.node);
      assert.ok(Shop.answer(S, q));
    },
    given = [];
  for (const [flag, cost] of [
    ['giftdoors', 250],
    ['giftgrain', 350],
    ['giftschool', 500],
  ]) {
    if (S.gold >= 600) assert.equal(Shop.advice(S).place, 'odile', Shop.advice(S).t);
    const before = S.gold;
    Saga.speak(S, 'odile');
    greet(S);
    say(o => o.to === 'needs');
    say(o => o.o.need?.gold === cost);
    assert.equal(S.gold, before - cost);
    assert.ok(S.flags[flag]);
    given.push(flag);
    S.talk = null;
  }
  Saga.speak(S, 'odile');
  say(o => o.to === 'needs');
  assert.equal(optionsOf(talkOf('odile').nodes.needs, S).length, 1, 'nothing is given twice');
  S.talk = null;
  S.gold = 5000;
  assert.notEqual(Shop.advice(S).place, 'odile');
  S.flags.end_home = 1;
  const all = endingPages(S).join(' ');
  for (const w of [/brass knocker/, /Three carts/, /eleven new pupils/]) assert.match(all, w);
});
