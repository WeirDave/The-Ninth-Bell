// The potions that lie in the halls: which kinds there are, how often, and that they end up with the others.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, button, frame, key, playOn } from './pixel-screen.mjs';
const B = await begin(),
  { ui } = await import('../pixel/draw.js'),
  { BREWS, bottlesAt, bottlesOf, countOf, isSpecial, kindAt, wordsOf } = await import('../pixel/brews.js'),
  { genItem } = await import('../src/items.js'),
  { SPELLS } = await import('../src/data.js'),
  { makeLock } = await import('../pixel/locks.js'),
  { rng } = await import('../pixel/rules.js'),
  { check } = await import('../pixel/check.js'),
  { lootIn } = await import('../pixel/loot.js'),
  Saga = await import('../pixel/saga.js'),
  Thief = await import('../pixel/thief.js'),
  { game } = await import('./sim/games.mjs');

const KINDS = Object.keys(BREWS),
  at = (seed, depth) => ({ seed, depth });
const party = (depth = 1) => {
  const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
  Saga.descend(S, depth);
  S.talk = null;
  S.stage = 'walk';
  return S;
};
/** A game in which the potion in this chest is of the wished kind. */
const seedFor = (S, id, want) => {
  for (S.seed = 1; !want(bottlesAt(S, id, 1)); S.seed++) assert.ok(S.seed < 5000);
};

test('every kind can be found, about as often as in the 3D version', () => {
  const N = 20000;
  for (const depth of [1, 3, 6]) {
    const here = {},
      there = {};
    for (let i = 0; i < N; i++) {
      const k = kindAt(at(i * 7919, depth), 't' + (i % 9));
      here[k] = (here[k] || 0) + 1;
    }
    let all = 0;
    while (all < N) {
      const it = genItem(depth, 0, SPELLS, new Set());
      if (it.base !== 'potion') continue;
      all++;
      there[it.sub] = (there[it.sub] || 0) + 1;
    }
    // The oil is only sold, in both.
    assert.ok(!here.flameoil && !there.oil);
    for (const k of ['heal', ...KINDS.filter(k => k !== 'flameoil')]) {
      const a = (here[k] || 0) / N,
        b = (there[BREWS[k]?.there || 'heal'] || 0) / N;
      assert.ok(a > 0 && Math.abs(a - b) < 0.025, `${k} on level ${depth}: ${a} and ${b}`);
    }
  }
});

test('a place always holds the same potion, and after a fight a third are special', () => {
  let n = 0;
  for (let i = 0; i < 6000; i++) {
    const S = at(i * 104729, 1 + (i % 6));
    assert.equal(kindAt(S, 'x'), kindAt(S, 'x'));
    assert.ok(BREWS[kindAt(S, 'x', 0, true)], 'never one that only heals');
    n += isSpecial(S, 'x');
  }
  assert.ok(Math.abs(n / 6000 - 1 / 3) < 0.03, `${n}`);
});

test('the words and the pictures fit what was found', () => {
  assert.deepEqual(wordsOf({ potions: 2, brews: { antidote: 1, speed: 2 } }), ['2 healing potions', '2 Potions of Speed', 'an Antidote']);
  assert.deepEqual(wordsOf({ potions: 0 }), []);
  assert.deepEqual(bottlesOf({ potions: 5, brews: { speed: 1 } }), ['speed', 'potion', 'potion']);
  assert.equal(countOf({ potions: 5, brews: { speed: 1 } }), 6);
  assert.equal(countOf({ potions: 1.5, brews: { nonsense: 3, speed: -1 } }), 1);
  assert.deepEqual(bottlesOf({}), []);
});

test('a chest gives a special potion to the party, and the box says what it does', async () => {
  const S = party(),
    t = S.levels[1].things.find(q => q.k === 'chest' && !q.lock);
  t.potions = 1;
  seedFor(S, t.id, q => q.brews);
  const [k] = Object.keys(bottlesAt(S, t.id, 1).brews),
    { potions } = S;
  delete S.brews;
  assert.ok(Saga.meet(S, t.id, true));
  assert.deepEqual([S.potions, S.brews], [potions, { [k]: 1 }]);
  assert.ok(S.says.includes(BREWS[k].n));
  assert.ok(check(JSON.parse(JSON.stringify(S))));
  await playOn(S);
  await frame(300);
  const said = ui.words.map(q => q.s).join(' ');
  assert.ok(said.includes(BREWS[k].n) && said.includes(BREWS[k].says.split(' ').slice(0, 3).join(' ')), said);
  assert.ok(button('Continue'));
  await key('f');
  await frame(3);
  assert.ok(!B.S.opened);
});

test('a chest that is broken open loses them', () => {
  for (const forced of [false, true]) {
    const S = party(),
      t = S.levels[1].things.find(q => q.k === 'chest');
    Object.assign(t, { potions: 1, lock: makeLock(rng(3), S.levels[1].area, 1) });
    seedFor(S, t.id, q => q.brews);
    delete S.brews;
    Saga.meet(S, t.id, true);
    assert.equal(S.stage, 'lock');
    assert.ok(forced ? Thief.force(S) : Thief.pick(S, [...t.lock.code]));
    assert.equal(countOf({ brews: S.brews }), forced ? 0 : 1);
  }
});

test('coffins and crates have them too', () => {
  const got = new Set();
  for (let seed = 1; seed < 400 && got.size < 3; seed++) {
    const S = party(1 + (seed % 3));
    S.seed = seed;
    S.s = seed * 77;
    delete S.brews;
    const L = S.levels[S.depth];
    for (const R of L.rooms) {
      R.cleared = true;
      for (const q of lootIn(L, R)) {
        const n = countOf(S);
        Saga.meet(S, q.id, true);
        const k = Object.keys(BREWS).find(b => S.says.includes(BREWS[b].n));
        if (!k) continue;
        assert.equal(countOf(S), n + 1);
        assert.ok(S.brews[k] && S.says.includes(BREWS[k].says));
        got.add(k);
      }
    }
  }
  assert.ok(got.size >= 3);
});

test('after a fight it is one of the cards, and whoever takes it has it', async () => {
  const S = party();
  S.enc = { room: S.levels[1].rooms.find(q => q.kind === 'crypt').id, door: 0 };
  S.stage = 'reward';
  S.haul = {};
  S.offers = [
    { k: 'brew', id: 'giant' },
    { k: 'gold', n: 30 },
  ];
  delete S.brews;
  const T = JSON.parse(JSON.stringify(S));
  T.offers.push({ k: 'brew', id: 'nonsense' });
  assert.ok(check(T));
  assert.equal(T.offers.length, 2);
  await playOn(S);
  await frame(60);
  const said = ui.words.map(q => q.s).join(' ');
  assert.match(said, /Great\s+Strength/);
  assert.ok(Saga.take(B.S, 0));
  assert.deepEqual(B.S.brews, { giant: 1 });
});
