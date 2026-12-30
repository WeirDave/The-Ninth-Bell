// What can be searched in the rooms: where it is, what comes out of it, and that it can be reached.
import test from 'node:test';
import assert from 'node:assert/strict';
import './pixel-screen.mjs';
const { KINDS, lootIn, smallIn, search } = await import('../pixel/loot.js'),
  { makeLevel, areaOf } = await import('../pixel/dungeon.js'),
  { fitting, STUFF, PIECES } = await import('../pixel/fittings.js'),
  { rng, GW, GH } = await import('../pixel/rules.js'),
  Saga = await import('../pixel/saga.js'),
  { check, mended } = await import('../pixel/check.js'),
  { recruits } = await import('../pixel/party.js'),
  Walk = await import('../pixel/walk.js'),
  { Fight } = await import('./pixel-four.mjs'),
  { paintRoom } = await import('../pixel/room.js'),
  { WIDE, HIGH } = await import('../pixel/skeleton.js');
const levels = function* (n) {
  for (let seed = 1; seed <= n; seed++) for (let depth = 1; depth <= 6; depth++) yield [makeLevel(seed, depth), seed, depth];
};

test('every kind can be met, and small things stand at a wall, clear of doors and of everything else', () => {
  const met = new Set();
  for (const [L] of levels(25))
    for (const R of L.rooms) {
      const all = lootIn(L, R);
      assert.equal(new Set(all.map(t => t.id)).size, all.length);
      for (const t of all) {
        met.add(t.what);
        assert.ok(KINDS[t.what], t.what);
        assert.ok(t.x >= R.x && t.y >= R.y && t.x < R.x + GW && t.y < R.y + GH);
      }
      const S = smallIn(L, R);
      assert.deepEqual(S, smallIn(L, R), 'the same every time');
      assert.ok(S.length <= 3);
      for (const [x, y, w, k] of S) {
        assert.ok(PIECES.small[k], k);
        assert.ok(w ? x === 0 : y === 0);
        assert.ok(!R.floor.props[[x, y]]);
        assert.ok(R.doors.every(d => Math.hypot(d.at[0] - x, d.at[1] - y) >= 2));
        assert.ok(!L.things.some(t => t.x === R.x + x && t.y === R.y + y && !t.hidden), `${R.name}: something is there already`);
      }
    }
  assert.deepEqual(
    [...met].sort(),
    Object.keys(KINDS)
      .filter(k => k !== 'tomb' || met.has(k))
      .sort(),
  );
});

test('small things and opened ones stay on their squares and are made of known stuff', () => {
  for (const sort of ['long', 'small'])
    for (const k in PIECES[sort])
      for (const turned of [false, true])
        for (const open of [false, true])
          for (const p of fitting(sort, k, turned, open)) {
            const [x0, x1, y0, y1] = p.k === 'box' ? [p.x0, p.x1, p.y0, p.y1] : [p.x - p.r, p.x + p.r, p.y - p.r, p.y + p.r],
              w = sort === 'long' && !turned ? 2 : 1,
              d = sort === 'long' && turned ? 2 : 1;
            assert.ok(STUFF[p.tex], p.tex);
            assert.ok(x0 >= 0 && y0 >= 0 && x1 <= w && y1 <= d && p.z0 < p.z1, `${k} ${JSON.stringify(p)}`);
          }
});

test('a thing is searched once, only where nobody is on guard, and gives a little gold or a potion or nothing', () => {
  const r = rng(5),
    sum = {};
  for (const [L, seed, depth] of levels(20)) {
    let gold = 0,
      potions = 0;
    for (const R of L.rooms) {
      for (const t of lootIn(L, R)) {
        if (R.pack.length && !R.cleared) assert.equal(search(L, t.id, r), null, 'guarded');
      }
      R.cleared = true;
      for (const t of lootIn(L, R)) {
        assert.equal(t.used, false);
        const got = search(L, t.id, r);
        assert.ok(got.says.endsWith('.') && !(got.gold && got.potions), `seed ${seed}`);
        assert.equal(t.used, true);
        assert.equal(search(L, t.id, r), null, 'only once');
        gold += got.gold;
        potions += got.potions;
      }
    }
    const q = (sum[depth] ||= { gold: 0, potions: 0, chests: 0 });
    q.gold += gold / 20;
    q.potions += potions / 20;
    q.chests += L.things.reduce((n, t) => n + (t.gold || 0), 0) / 20;
  }
  // It is worth a look, but never as much as the chests.
  for (const [d, q] of Object.entries(sum)) {
    assert.ok(q.gold > 12 && q.gold < q.chests * 0.6, `level ${d}: ${JSON.stringify(q)}`);
    assert.ok(q.potions < 1.6, `level ${d}: ${JSON.stringify(q)}`);
  }
  assert.equal(search(makeLevel(1, 1), 'loot:r99:1,1', r), null);
});

const game = seed => {
  const [hero, ...rest] = recruits(rng(seed), { n: 6 }),
    S = Saga.newGame(seed, hero);
  S.party.push(...rest.slice(0, 3).map((m, i) => ({ ...m, id: 'v' + i })));
  Saga.descend(S, 1);
  return S;
};

test('what was found is kept in the saved game, and a damaged one is put right', () => {
  const S = game(3),
    L = S.levels[1];
  for (const R of L.rooms) R.cleared = true;
  const t = L.rooms.flatMap(R => lootIn(L, R)).find(Boolean),
    all = L.rooms.flatMap(R => lootIn(L, R)),
    was = [S.gold, S.potions];
  for (const q of all) assert.equal(Saga.meet(S, q.id, true), true);
  assert.ok(S.gold > was[0]);
  assert.ok(S.says && S.stage === 'walk');
  const T = JSON.parse(JSON.stringify(S));
  assert.ok(check(T));
  assert.equal(mended(), 0);
  assert.equal(Saga.meet(T, t.id, true), false, 'still empty');
  T.levels[1].rooms[0].had = 'x';
  assert.ok(check(T));
  assert.equal(mended(), 1);
  assert.deepEqual(
    lootIn(T.levels[1], T.levels[1].rooms[0]).filter(q => q.used),
    [],
  );
});

test('the party can walk to everything, is offered it, and sees that it has been searched', () => {
  let tried = 0;
  for (const [L, seed, depth] of levels(8)) {
    for (const R of L.rooms) {
      R.cleared = true;
      const d = R.doors[0];
      for (const t of lootIn(L, R)) {
        const at = { x: R.x + d.at[0] + 0.5, y: R.y + d.at[1] + 0.5, a: 0 };
        Walk.enterWalk(L, at);
        const D = Walk.dress(L),
          S = D.spots.find(q => q.t.id === t.id),
          near = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].map(([a, b]) => [S.x + a, S.y + b]),
          ways = t.wide ? near.filter(p => !D.block[Math.floor(p[1]) * D.w + Math.floor(p[0])]) : [[t.x + 0.5, t.y + 0.5]],
          goal = ways.find(p => Walk.route(D, at.x, at.y, ...p));
        assert.ok(goal, `${R.name}, seed ${seed}, level ${depth}: nobody gets to ${t.what}`);
        const looks = D.solids.filter(q => q.own === t.id).length;
        assert.ok(looks > 0, t.what);
        // Stand there, look at it and use it.
        Walk.enterWalk(L, { x: goal[0] + 0.001, y: goal[1] + 0.001, a: Math.atan2(S.y - goal[1], S.x - goal[0]) });
        const got = [];
        for (let i = 0; i < 6; i++) Walk.updateWalk(16, {});
        Walk.walkKey({ code: 'KeyF' });
        for (let i = 0; i < 3; i++)
          Walk.updateWalk(16, {
            thing: (q, hand) => {
              if (q.k === 'loot' && hand) (got.push(q), search(L, q.id, () => 0.99));
            },
          });
        // Something else that can be used may stand even nearer.
        if (got[0]?.id === t.id) {
          tried++;
          assert.ok(got[0].used);
        }
      }
      delete R.had;
    }
  }
  assert.ok(tried > 300, `${tried}`);
});

test('a fight shows the small things, and saves them for the picture', () => {
  for (const depth of [1, 3, 5]) {
    const L = makeLevel(2, depth),
      R = L.rooms.find(q => q.goal && smallIn(L, q).length),
      f = new Fight({ seed: 4 });
    Object.assign(f, { h: R.floor.h, props: R.floor.props, bell: R.floor.bell, where: areaOf(depth), look: R.name });
    f.ways = R.doors.map(d => [d.x - R.x, d.y - R.y]);
    const bare = paintRoom(f, f.props, {});
    f.small = smallIn(L, R);
    const full = paintRoom(f, f.props, {});
    assert.equal(bare.props.length, full.props.length, 'nothing more to walk round');
  }
});

test('whoever lies in an opened coffin is a skeleton that stands free in it', () => {
  const parts = fitting('small', 'casket', false, true),
    plates = parts.filter(p => p.tex.startsWith('skeleton')),
    sides = parts.filter(p => p.tex === 'board' && p.y1 > 0.2),
    on = (k, u, v) => STUFF[plates[k].tex][1](u, v) > 0,
    wide = plates[0].x1 - plates[0].x0,
    high = plates[0].z1 - plates[0].z0;
  assert.ok(plates.length > 5);
  assert.ok(
    sides.some(q => q.z0 === 0 && q.x0 <= plates[0].x0 && q.x1 >= plates[0].x1 && Math.abs(q.z1 - plates[0].z0) < 1e-6),
    'it stands on the floor of the coffin',
  );
  let last = Infinity;
  for (const [k, p] of plates.entries()) {
    assert.ok(p.y1 <= Math.min(...sides.map(q => q.y1)), 'it does not stick out of the coffin');
    if (k) assert.ok(Math.abs(p.y0 - plates[k - 1].y1) < 1e-6, 'no gap between two plates');
    let n = 0;
    for (let u = 0; u < 64; u += 0.5)
      for (let v = 0; v < 68; v += 0.5) {
        if (!on(k, u, v)) continue;
        n++;
        assert.ok(
          u >= 0.5 && u < wide * 64 - 0.5 && v >= 0.5 && v < high * 64,
          'the edges are empty, so that no plate is seen from its side',
        );
        assert.ok(!k || on(k - 1, u, v), 'nothing hangs in the air');
        const x = p.x0 + u / 64,
          z = p.z0 + v / 64;
        for (const q of sides) assert.ok(!(x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1), `inside a board at ${x}, ${z}`);
      }
    assert.ok(n > 0 && n <= last, `plate ${k}`);
    last = n;
  }
  // It has gaps between its bones, unlike a block.
  const row = v => Array.from({ length: 80 }, (_, i) => (on(0, i / 4, v) ? '#' : ' ')).join('');
  assert.ok(row(16).trim().split(/ +/).length >= 2, 'two legs');
  assert.ok(row(28).trim().split(/ +/).length >= 3, 'arms beside the spine');
});

test('an opened coffin or tomb is hollow, with a skeleton lying in it, and a grave that was dug up is hollow and empty', () => {
  for (const turned of [false, true])
    for (const [k, open] of [
      ['coffin', true],
      ['effigy', true],
      ['tomb', true],
      ['grave', false],
    ]) {
      const parts = fitting('long', k, turned, open),
        lies = parts.filter(p => p.lie),
        [from, to, left, right] = turned ? ['y0', 'y1', 'x0', 'x1'] : ['x0', 'x1', 'y0', 'y1'],
        // Whatever covers a point near the head end, from the top.
        over = (a, d) => Math.max(...parts.filter(p => !p.lie && p[from] < a && p[to] > a && p[left] < d && p[right] > d).map(p => p.z1)),
        rim = over(0.16, 0.5);
      assert.ok(rim - over(0.5, 0.5) >= 0.07, `${k} is hollow`);
      assert.equal(lies.length, k === 'grave' ? 0 : 1, k);
      for (const p of lies) {
        assert.equal(p.z0, over(0.5, 0.5), 'it lies on the floor of it');
        assert.ok(p.z1 <= rim, 'and not higher than the rim');
        assert.ok(p.z1 <= Math.min(...parts.filter(q => !q.lie && q[from] > 0.9 && q.z0 >= rim).map(q => q.z0)), 'nor through the lid');
        assert.equal(p.turned, turned);
        // The whole relief fits on the box, in both directions.
        assert.ok(Math.abs((p[to] - p[from]) / p.lie - HIGH / 128) < 1e-6 && Math.abs((p[right] - p[left]) / p.lie - WIDE / 128) < 1e-6);
      }
    }
});

test('the skeleton in an opened coffin is seen from beside it', () => {
  let seen = 0;
  for (const [L] of levels(3))
    for (const R of L.rooms) {
      R.cleared = true;
      for (const t of lootIn(L, R)) {
        if (t.what !== 'coffin' || !t.wide) continue;
        const flat = Number.isInteger(t.cx),
          D = Walk.dress(L),
          x = t.cx - (flat ? 0.5 : 0.95),
          y = t.cy - (flat ? 0.95 : 0.5),
          i = Math.floor(y) * D.w + Math.floor(x);
        if (D.block[i] || D.shapes[i]) continue;
        const look = () => {
          L.rev = (L.rev || 0) + 1;
          Walk.enterWalk(L, { x, y, a: Math.atan2(t.cy - (flat ? 0 : 0.3) - y, t.cx - (flat ? 0.3 : 0) - x) });
          for (let n = 0; n < 4; n++) Walk.updateWalk(16, {});
          return new Uint32Array(Walk.paint().data.buffer.slice(0));
        };
        (R.had ||= {})[[t.x - R.x, t.y - R.y]] = 1;
        const full = look(),
          parts = fitting('long', 'coffin', !flat, true),
          p = parts.splice(
            parts.findIndex(q => q.lie),
            1,
          )[0],
          bare = look();
        parts.push(p);
        const n = full.filter((c, j) => c !== bare[j]).length;
        assert.ok(n > 1000, `${n} points of it`);
        if (++seen === 4) return;
      }
    }
  assert.fail('no coffin to look into');
});
