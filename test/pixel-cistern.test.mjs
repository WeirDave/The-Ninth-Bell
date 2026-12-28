// The Old Cistern: the chamber full of water, the wheel that empties it, and what lives in it. draw.js asks for a document as soon as it is loaded.
import test from 'node:test';
import assert from 'node:assert/strict';
import './sim/screen.mjs';
const W = await import('../pixel/walk.js'),
  C = await import('../pixel/cistern.js'),
  Saga = await import('../pixel/saga.js'),
  Market = await import('../pixel/market.js'),
  { check } = await import('../pixel/check.js'),
  { makeLevel, houseCistern, roomAt } = await import('../pixel/dungeon.js'),
  { optionsOf, talkOf } = await import('../pixel/story.js'),
  { GW, GH } = await import('../pixel/rules.js'),
  { visitTo } = await import('../pixel/visit.js'),
  { game } = await import('./sim/games.mjs');

const base = +(process.env.SEED || 1) * 1000,
  opt = { events: ['cistern'], notes: [] },
  wheel = L => L.things.find(t => t.event === 'cistern'),
  chest = L => L.things.find(t => t.k === 'chest' && t.room === C.cisternOf(L)?.id);
/** A game that stands on the first level, with the cistern on it. */
const at = (seed, classes = ['fighter', 'cleric', 'mage', 'ranger']) => {
  const S = game(seed, classes);
  Saga.descend(S, 1);
  S.levels[1] = { ...makeLevel(seed, 1, opt), name: S.levels[1].name };
  S.pos = { ...S.levels[1].start };
  S.stage = 'walk';
  return S;
};
/** Gives the answer whose words match, with the lowest or the highest roll. */
const say = (S, re, well) => {
  assert.ok(Saga.meet(S, wheel(S.levels[1]).id));
  const q = optionsOf(talkOf('cistern').nodes[S.talk.node], S).find(o => re.test(o.o.n));
  if (!q) return null;
  assert.ok(q.live);
  assert.ok(Market.answer(S, q, () => (well ? 0.1 : 0.999)));
  Market.goOn(S);
  Saga.goOn(S, 'walk');
  return q;
};
const sound = S => {
  assert.equal(check(structuredClone(S)), true);
  assert.deepEqual(Saga.load(JSON.stringify(S)).levels[1].rooms, S.levels[1].rooms, 'it can be saved and read');
};

test('the wheel hangs on a wall of its own chamber, and the chest lies out of reach in the water', () => {
  let n = 0;
  for (let i = 0; i < 80; i++) {
    const L = makeLevel(base + i, 1 + (i % 2), opt),
      t = wheel(L),
      R = C.cisternOf(L);
    if (!t) continue;
    n++;
    assert.ok(R && R.flooded && R.cleared && !R.pack.length && R.name === C.NAME);
    assert.equal(roomAt(L, t.x, t.y), R);
    const x = t.x - R.x,
      y = t.y - R.y;
    assert.equal(C.stepAt(x, y), 0, 'it can be reached with dry feet');
    assert.ok(!x || !y || x === GW - 1 || y === GH - 1);
    for (const d of R.doors) assert.ok(Math.hypot(d.x - t.x, d.y - t.y) > 1.5, 'a door is not in the way');
    const c = chest(L);
    assert.ok(c && !c.used && c.gold === 50);
    for (let b = 0; b < GH; b++)
      for (let a = 0; a < GW; a++) if (!C.stepAt(a, b)) assert.ok(Math.hypot(a + R.x - c.x, b + R.y - c.y) > 2.2);
  }
  assert.ok(n >= 70, `only ${n}`);
});

test('nobody can walk into the water, and everybody can walk through the basin once it is empty', () => {
  for (let i = 0; i < 12; i++) {
    const L = makeLevel(base + i, 1, opt),
      R = C.cisternOf(L),
      D = W.dress(L);
    const deep = [];
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (D.deep[(R.y + y) * D.w + R.x + x]) deep.push([x, y]);
    assert.equal(deep.length, 7 * 6);
    C.drain(L);
    const E = W.dress(L);
    assert.ok(!E.deep.some(Boolean));
    for (let y = 0; y < GH; y++)
      for (let x = 0; x < GW - 1; x++)
        assert.ok(
          Math.abs(E.floor[(R.y + y) * E.w + R.x + x] - E.floor[(R.y + y) * E.w + R.x + x + 1]) < 0.312,
          'every step can be climbed',
        );
  }
});

test('turning the wheel well empties the basin and leaves the chest to the party', () => {
  const S = at(base + 3),
    L = S.levels[1],
    gold = S.gold;
  assert.equal(Saga.meet(S, chest(L).id, true), false, 'the chest is under water');
  say(S, /^Turn the wheel/, true);
  assert.equal(S.stage, 'walk');
  assert.equal(S.gold, gold, 'the gold is in the chest');
  assert.ok(wheel(L).used && !C.cisternOf(L).flooded);
  sound(S);
  assert.ok(Saga.meet(S, chest(L).id, true));
  assert.ok(chest(L).used && S.gold === gold + 50);
  sound(S);
});

test('turning it badly wakes what lives there, which has to be fought at once', () => {
  const S = at(base + 4),
    L = S.levels[1],
    hp = S.party.map(m => m.hp);
  say(S, /^Turn the wheel/, false);
  const R = C.cisternOf(L);
  assert.equal(S.stage, 'prep');
  assert.equal(S.enc.room, R.id);
  assert.deepEqual(R.pack, [C.DWELLER]);
  assert.deepEqual(
    S.party.map(m => m.hp),
    hp,
    'nobody is hurt before the fight',
  );
  sound(S);
  const F = Saga.battle(S);
  assert.equal(F.foes.length, 1);
  assert.equal(F.foes[0].name, 'Clear Jelly');
  assert.ok(F.heroes.length === 4);
  Saga.stepBack(S, null);
  assert.ok(Saga.meetRoom(S, R.id, 0), 'and waits for whoever comes back');
});

test('it reaches everybody who stands beside it, and nobody else', () => {
  const S = at(base + 6),
    L = S.levels[1];
  say(S, /^Turn the wheel/, false);
  const F = Saga.battle(S),
    f = F.foes[0],
    hit = new Set();
  F.strike = (a, t) => hit.add(t.kind);
  const [a, b, c, d] = F.heroes;
  Object.assign(f, { x: 5, y: 1 });
  Object.assign(a, { x: 4, y: 1 });
  Object.assign(b, { x: 6, y: 1 });
  Object.assign(c, { x: 5, y: 2 });
  Object.assign(d, { x: 5, y: 6 });
  F.foeTurn(f);
  assert.deepEqual([...hit].sort(), [a, b, c].map(h => h.kind).sort());
});

test('a chest that has been brought ashore is gone from the water, and a try that fails can only be made once', () => {
  for (const [re, flag] of [
    [/swims out/, 'cisternswim'],
    [/line and hook/, 'cisternline'],
  ]) {
    const S = at(base + 5);
    assert.ok(say(S, re, false));
    assert.ok(S.flags[flag] && !wheel(S.levels[1]).used && chest(S.levels[1]), 'the wheel is still there to be turned');
    assert.equal(S.stage, 'walk');
    assert.equal(say(S, re, true), null);
    const Q = at(base + 5);
    say(Q, re, true);
    const R = C.cisternOf(Q.levels[1]);
    assert.ok(R.flooded && wheel(Q.levels[1]).used && !chest(Q.levels[1]) && !Object.keys(R.floor.props).length);
    sound(Q);
    W.dress(Q.levels[1]);
  }
});

test('an earlier saved game gets the chamber as long as nobody has settled the matter', () => {
  let n = 0;
  for (let i = 0; i < 60; i++) {
    const L = makeLevel(base + i, 1, { events: ['old'], notes: ['a', 'b'] }),
      t = L.things.find(q => q.event === 'old');
    t.event = 'cistern';
    const done = structuredClone(L);
    wheel(done).used = true;
    const was = JSON.stringify(done);
    assert.equal(houseCistern(done), false);
    assert.equal(JSON.stringify(done), was, 'whoever has the chest keeps the level');
    const rooms = L.rooms.length,
      kept = L.rooms.filter(q => !['quiet', 'crypt'].includes(q.kind)).length;
    if (!houseCistern(L, null, L.start)) continue;
    n++;
    const R = C.cisternOf(L);
    assert.equal(L.rooms.length, rooms);
    assert.equal(L.rooms.filter(q => !['quiet', 'crypt'].includes(q.kind)).length, kept, 'a vault stays a vault');
    const spots = L.things
      .filter(q => !q.room && roomAt(L, q.x, q.y) === R)
      .map(q => {
        assert.equal(C.stepAt(q.x - R.x, q.y - R.y), 0, 'nothing drowns');
        return q.x + ',' + q.y;
      });
    assert.equal(new Set(spots).size, spots.length);
    W.dress(L);
    const now = JSON.stringify(L);
    assert.equal(houseCistern(L), false);
    assert.equal(JSON.stringify(L), now, 'only once');
  }
  assert.equal(n, 60);
});

test('a saved game that is reading about the wheel goes on in front of it, in its new place', () => {
  const S = at(base + 9),
    L = (S.levels[1] = { ...makeLevel(base + 9, 1, { events: ['old'], notes: [] }), name: S.levels[1].name }),
    t = L.things.find(q => q.event === 'old');
  t.event = 'cistern';
  S.pos = { x: t.x + 0.5, y: t.y + 0.5, a: 0 };
  assert.ok(Saga.meet(S, t.id));
  const Q = Saga.load(JSON.stringify(S)),
    w = wheel(Q.levels[1]);
  assert.equal(Q.stage, 'talk');
  assert.equal(roomAt(Q.levels[1], Q.pos.x, Q.pos.y), C.cisternOf(Q.levels[1]));
  assert.ok(Math.hypot(Q.pos.x - w.x - 0.5, Q.pos.y - w.y - 0.5) < 0.7);
  sound(Q);
});

test('a test visit to the room finds it full again, and leaves the game alone', () => {
  const S = at(base + 4);
  say(S, /^Turn the wheel/, false);
  const was = JSON.stringify(S),
    R = C.cisternOf(S.levels[1]),
    V = visitTo(S, { k: 'room', id: R.id, d: 1 }, 5),
    Q = C.cisternOf(V.levels[1]);
  assert.ok(Q.flooded && Q.cleared && !Q.pack.length && chest(V.levels[1]) && !wheel(V.levels[1]).used);
  assert.equal(JSON.stringify(S), was);
});
