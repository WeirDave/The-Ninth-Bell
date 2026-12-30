// The pool of rooms: every room has a purpose, with furniture and walls to go with it, and none of that changes a fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import './pixel-screen.mjs';
const { POOL, WALLS, themeOf, numbered, pieceAt } = await import('../pixel/themes.js'),
  { PIECES, STUFF, fitting, fromBehind } = await import('../pixel/fittings.js'),
  { NATIVE, OLD, SIGN, hanging } = await import('../pixel/hangings.js'),
  { makeLevel } = await import('../pixel/dungeon.js'),
  { END_ROOMS } = await import('../pixel/endrooms.js'),
  { outfit } = await import('../pixel/outfit.js'),
  { dress } = await import('../pixel/walk.js'),
  { GW, GH } = await import('../pixel/rules.js'),
  { Fight } = await import('./pixel-four.mjs'),
  { paintRoom, noticeOn } = await import('../pixel/room.js'),
  { spot } = await import('../pixel/ground.js'),
  { wrap } = await import('../pixel/draw.js');
const ALL = Object.values(POOL).flatMap(q => Object.values(q).flat());

test('every room of the pool has a name of its own, a purpose, and things that exist', () => {
  assert.ok(ALL.length >= 60);
  assert.equal(new Set(ALL.map(q => q[0])).size, ALL.length);
  for (const [n, t] of ALL) {
    for (const k of t.long) assert.ok(PIECES.long[k], `${n}: ${k}`);
    for (const k of t.tall) assert.ok(k === 'pillar' || PIECES.tall[k], `${n}: ${k}`);
    for (const w of t.wall) {
      assert.ok(NATIVE.includes(w) || hanging(w), `${n}: ${w}`);
      if (w.includes(' '))
        assert.ok(
          SIGN[w.split(' ')[0]].every(r => r.length === 13),
          w,
        );
    }
  }
  for (const area of Object.values(POOL))
    for (const [n, t] of [...area.crypt, ...area.vault]) {
      assert.match(t.told, /^[A-Z].*\.$/, n);
      assert.ok(wrap(t.told, 440).length <= 2, n);
    }
  for (const q of Object.values(END_ROOMS)) assert.ok(themeOf(q.n), q.n);
  // Two rooms of one area never look the same.
  for (const area of Object.values(POOL)) {
    const L = [...area.crypt, ...area.vault].map(([, t]) => JSON.stringify([t.long, t.tall, t.wall]));
    assert.equal(new Set(L).size, L.length);
  }
  assert.ok(WALLS.length < 240, 'the number of a wall has to fit into a byte');
});

test('furniture stays on its squares, and is painted from the back to the front', () => {
  for (const sort of ['long', 'tall'])
    for (const k in PIECES[sort])
      for (const turned of [false, true]) {
        const L = fitting(sort, k, turned),
          w = sort === 'long' && !turned ? 2 : 1,
          d = sort === 'long' && turned ? 2 : 1;
        for (const p of L) {
          const [x0, x1, y0, y1] = p.k === 'box' ? [p.x0, p.x1, p.y0, p.y1] : [p.x - p.r, p.x + p.r, p.y - p.r, p.y + p.r];
          assert.ok(STUFF[p.tex], `${k}: ${p.tex}`);
          assert.ok(x0 >= 0 && y0 >= 0 && x1 <= w && y1 <= d && x0 < x1 && y0 < y1 && p.z0 < p.z1, `${k} ${JSON.stringify(p)}`);
          // Whoever stands behind a long thing is still seen, and nothing goes through the ceiling.
          assert.ok(p.z1 <= (sort === 'long' ? 0.8 : 2.1), k);
        }
        const order = fromBehind(L);
        assert.deepEqual(new Set(order), new Set(L));
      }
  const under = { k: 'box', x0: 0, x1: 1, y0: 0, y1: 1, z0: 0, z1: 1 },
    over = { ...under, z0: 1, z1: 2 },
    front = { ...under, x0: 1, x1: 2 };
  assert.deepEqual(fromBehind([over, front, under]).indexOf(under), 0);
});

test('the Bonesetters have a monster on their tables, and five separate tools on a board', () => {
  const t = themeOf("The Bonesetters' Workshop");
  assert.deepEqual(new Set(t.long), new Set(['giant', 'boneboard', 'limb']));
  assert.ok(t.wall.includes('bonetools') && !t.wall.includes('tools'), 'not the tools of a smith');
  for (const k of ['giant', 'boneboard'])
    assert.ok(
      fitting('long', k).some(p => p.tex === 'teeth'),
      `${k} has a skull with a face`,
    );
  // Each tool is an island on the dark board.
  const f = hanging('bonetools'),
    left = new Set();
  for (let u = -27; u < 27; u += 0.5)
    for (let v = 36; v < 80; v += 0.5) if (!['20141a', '6a4430'].includes(f(u + 0.25, v + 0.25)[0])) left.add(`${u},${v}`);
  const sizes = [];
  while (left.size) {
    const todo = [[...left][0]];
    let n = 0;
    while (todo.length) {
      const k = todo.pop();
      if (!left.delete(k)) continue;
      n++;
      const [u, v] = k.split(',').map(Number);
      for (const [a, b] of [
        [0.5, 0],
        [-0.5, 0],
        [0, 0.5],
        [0, -0.5],
      ])
        todo.push(`${u + a},${v + b}`);
    }
    sizes.push(n);
  }
  assert.equal(sizes.filter(n => n > 40).length, 5, sizes.join());
});

test('levels are cobbled together from the pool, and each room shows what belongs to it', () => {
  const met = new Set();
  for (let seed = 1; seed <= 60; seed++)
    for (let depth = 1; depth <= 6; depth++) {
      const L = makeLevel(seed, depth),
        plain = L.rooms.filter(R => !outfit(L, R) && themeOf(R.name));
      for (const R of L.rooms) if (themeOf(R.name)) met.add(R.name);
      if (seed > 6) continue;
      const D = dress(L);
      for (const R of plain) {
        const t = themeOf(R.name),
          shown = new Set();
        for (let y = R.y - 1; y <= R.y + GH; y++)
          for (let x = R.x - 1; x <= R.x + GW; x++)
            for (let k = 0; k < 4; k++) {
              const n = D.face[(y * D.w + x) * 4 + k];
              if (n >= 10) shown.add(WALLS[n - 10]);
              else for (const [w, m] of Object.entries(OLD[L.area])) if (m === n) shown.add(w);
            }
        for (const w of t.wall) assert.ok(shown.has(w), `${R.name}, seed ${seed}, level ${depth}: no ${w}`);
        const N = numbered(R.floor.props);
        for (const k in N) {
          const piece = fitting(N[k].sort, pieceAt(t, N[k].sort, N[k].n)),
            [x, y] = k.split(',').map(Number);
          assert.ok(D.shapes[(R.y + y) * D.w + R.x + x], 'nobody walks through it');
          if (piece)
            assert.ok(
              piece.some(p => D.solids.some(s => s.tex === p.tex && Math.floor(s.x0 ?? s.x) >= R.x)),
              R.name,
            );
        }
      }
    }
  assert.deepEqual(
    ALL.map(q => q[0]).filter(n => !met.has(n)),
    [],
    'every room comes up',
  );
});

test('a fight can be painted in every room, and a room without a theme looks as before', () => {
  const f = new Fight({ seed: 4 });
  f.ways = [[0, 4]];
  for (const area in POOL)
    for (const [n] of [...Object.values(POOL[area]).flat(), ['A room of an older version']]) {
      f.where = area;
      f.look = n;
      const P = paintRoom(f, f.props, {});
      assert.equal(P.props.filter(p => p.c).length, Object.values(f.props).filter(k => /^(pillar|tomb[xy]|barrel)$/.test(k)).length, n);
    }
  assert.equal(themeOf('A room of an older version'), null);
});

test('the notice in the library says NO TALKING, and has a place on a wall wherever the doors are', () => {
  const f = hanging('notice'),
    ink = (u, v) => f(u, v)?.[0] === '7a1820';
  let upper = 0,
    lower = 0;
  for (let u = -32; u < 32; u++) for (let v = 30; v < 74; v++) if (ink(u, v)) v > 52 ? upper++ : lower++;
  assert.ok(upper > 30 && lower > upper * 2, `${upper} ${lower}`);
  assert.equal(f(31, 52), null);
  let met = 0;
  for (let seed = 1; seed <= 60; seed++)
    for (const R of makeLevel(seed, 1).rooms.filter(q => q.name === 'The Quiet Room')) {
      met++;
      const s = noticeOn(
        R.doors.map(d => [d.x - R.x, d.y - R.y]).flatMap(([x, y]) => (x <= 0 ? [['l', y * 32 - 2]] : y <= 0 ? [['r', x * 32 - 2]] : [])),
        () => true,
      );
      assert.ok(s?.half >= 42, `seed ${seed}`);
    }
  assert.ok(met > 10);
});

test('the Crooked Room is crooked, in the level and in a fight, and everybody in it can be seen', () => {
  let met = 0;
  for (let seed = 1; seed <= 60; seed++)
    for (const depth of [1, 2]) {
      const L = makeLevel(seed, depth);
      for (const R of L.rooms) {
        const P = R.floor.props,
          wall = (x, y) => P[[x, y]] === 'wall',
          n = Object.values(P).filter(k => k === 'wall').length;
        if (R.name !== 'The Crooked Room') {
          assert.equal(n, 0, R.name);
          continue;
        }
        met++;
        assert.ok(n >= 4, `seed ${seed}: ${n}`);
        for (let y = 0; y < GH; y++)
          for (let x = 0; x < GW; x++) {
            assert.equal(L.cells[R.y + y][R.x + x], wall(x, y) ? '#' : 'r');
            // Wall fills the room from a corner on, so there is never a wall with people on both sides of it.
            if (wall(x, y)) {
              const run = (a, b) => {
                let [i, j] = [x, y];
                while (wall(i, j)) [i, j] = [i + a, j + b];
                return i < 0 || j < 0 || i >= GW || j >= GH;
              };
              assert.ok((run(-1, 0) || run(1, 0)) && (run(0, -1) || run(0, 1)), `seed ${seed}: ${x},${y}`);
            }
          }
        const f = new Fight({ seed, goal: 'slay' });
        Object.assign(f, { h: R.floor.h, props: P, bell: R.floor.bell || f.bell, where: L.area, look: R.name });
        f.ways = R.doors.map(d => [d.x - R.x, d.y - R.y]);
        const { seen } = paintRoom(f, P, {});
        for (let y = 0; y < GH; y++)
          for (let x = 0; x < GW; x++) {
            const [X, Y] = spot(x, y);
            assert.deepEqual(seen.at(X, Y), wall(x, y) ? null : [x, y]);
          }
      }
    }
  assert.ok(met > 10, `met ${met} times`);
});

test('a wall inside a room stops arrows, fire and bolts like a pillar', () => {
  const f = new Fight({ seed: 4 });
  f.props = { '5,5': 'wall' };
  assert.equal(f.sees({ x: 2, y: 5 }, { x: 8, y: 5 }), false);
  assert.ok(!f.area({ x: 5, y: 5 }, 2).some(([x, y]) => x === 5 && y === 5));
  assert.deepEqual(f.ray({ x: 2, y: 5 }, { x: 8, y: 5 }).at(-1), [4, 5]);
});
