// The levels under the abbey: many games' worth of them are made here and walked through as squares.
import { STAND } from '../pixel/goals.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  makeLevel,
  layRoom,
  place,
  doorIn,
  mapOf,
  planOf,
  areaOf,
  deal,
  cellAt,
  roomAt,
  houseBeds,
  doorAt,
  ROOM_PLANS,
  LEVEL_PLANS,
  DEPTHS,
} from '../pixel/dungeon.js';
import { FOES as RULES_FOES, GW, GH, rng } from '../pixel/rules.js';
import { Fight } from './pixel-four.mjs';
import { FOES } from '../pixel/foes.js';

const base = +(process.env.SEED || 1) * 100000,
  GAMES = 60,
  N4 = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
const ids = (k, n) => {
  const AREAS = ['undercroft', 'ossuary', 'foundry'];
  return Object.fromEntries(Array.from({ length: n }, (_, i) => [k + i, { area: i % 5 === 4 ? AREAS[i % 3] : null }]));
};
const EVENTS = ids('e', 24),
  NOTES = ids('n', 24),
  opt = { events: EVENTS, notes: NOTES },
  all = [];
for (let g = 0; g < GAMES; g++) for (let d = 1; d <= DEPTHS; d++) all.push({ seed: base + g * 7, d, L: makeLevel(base + g * 7, d, opt) });
const each = f => {
  for (const q of all) {
    try {
      f(q.L, q);
    } catch (e) {
      e.message += `\nseed ${q.seed}, depth ${q.d}, plan ${q.L.plan}\n${mapOf(q.L)}`;
      throw e;
    }
  }
};

/** The level once every hidden door has been found. */
const bare = L => ({
  ...L,
  cells: L.cells.map((r, y) => [...r].map((c, x) => (L.things.some(t => t.k === 'secret' && t.x === x && t.y === y) ? '+' : c)).join('')),
});

/** The fewest occupied rooms on the way from one square to every other. Rooms are walked by their floor, so props and platforms count. */
function crossing(L, from, solid = () => false) {
  const D = new Map([[from.join(), 0]]),
    later = [],
    owner = (x, y) => roomAt(L, x, y);
  let now = [from];
  const high = (x, y) => {
      const R = owner(x, y);
      return R ? R.floor.h[y - R.y][x - R.x] : 0;
    },
    blocked = (x, y) => {
      const R = owner(x, y);
      return cellAt(L, x, y) === '#' || solid(x, y) || !!(R && R.floor.props[[x - R.x, y - R.y]]);
    };
  while (now.length || later.length) {
    if (!now.length) {
      later.sort((a, b) => D.get(b.join()) - D.get(a.join()));
      now = [later.pop()];
    }
    const [x, y] = now.pop(),
      c = D.get([x, y].join());
    for (const [a, b] of N4) {
      const X = x + a,
        Y = y + b;
      if (blocked(X, Y) || Math.abs(high(X, Y) - high(x, y)) > 8) continue;
      const R = owner(X, Y),
        n = c + (R && !owner(x, y) && R.pack.length ? 1 : 0);
      if (n < (D.get([X, Y].join()) ?? 99)) {
        D.set([X, Y].join(), n);
        (n > c ? later : now).push([X, Y]);
      }
    }
  }
  return D;
}

test('levels have the agreed format: walls all round, rooms of 11 x 10, and doors between a hall and a room', () =>
  each((L, { d }) => {
    assert.equal(L.depth, d);
    assert.equal(L.area, areaOf(d));
    assert.equal(L.cells.length, L.h);
    assert.ok(L.cells.every(r => r.length === L.w && /^[#.r+]+$/.test(r)));
    assert.ok(L.w <= 72 && L.h <= 72, 'not too large');
    assert.ok(/^#+$/.test(L.cells[0]) && /^#+$/.test(L.cells.at(-1)) && L.cells.every(r => r[0] === '#' && r.at(-1) === '#'), 'closed');
    let inside = 0,
      doors = 0;
    const solid = R => (x, y) => R.floor.props[[x, y]] === 'wall';
    assert.ok(L.rooms.length >= 5 && L.rooms.length <= 7);
    assert.equal(new Set(L.rooms.map(R => R.name)).size, L.rooms.length, 'names differ');
    for (const R of L.rooms) {
      for (let y = -1; y <= GH; y++)
        for (let x = -1; x <= GW; x++) {
          const c = cellAt(L, R.x + x, R.y + y),
            rim = x < 0 || y < 0 || x === GW || y === GH;
          assert.ok(rim ? c === '#' || c === '+' : c === (solid(R)(x, y) ? '#' : 'r'), 'a whole room with its own walls');
          if (!rim && c === 'r') inside++;
        }
      assert.ok(R.doors.length > 0);
      for (const q of R.doors) {
        doors++;
        const [a, b] = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[q.side];
        assert.equal(cellAt(L, q.x, q.y), '+');
        assert.equal(cellAt(L, q.x + a, q.y + b), '.', 'a hall outside');
        assert.equal(cellAt(L, q.x - a, q.y - b), 'r', 'the room inside');
        assert.deepEqual(q.at, [q.x - a - R.x, q.y - b - R.y]);
        assert.equal(R.floor.h[q.at[1]][q.at[0]], 0);
        assert.ok(!R.floor.props[q.at], 'the doorway is free');
        assert.equal(doorAt(L, q.x, q.y).room, R);
      }
    }
    const text = L.cells.join('');
    assert.equal(text.split('r').length - 1, inside);
    assert.equal(text.split('+').length - 1, doors);
  }));

test('everything can be reached, and the way down leads through at least two occupied rooms, on boss levels through the boss', () =>
  each((L, { d }) => {
    const from = [L.start.x, L.start.y],
      D = crossing(bare(L), from),
      hid = crossing(L, from);
    assert.equal(cellAt(L, ...from), '.');
    for (let y = 0; y < L.h; y++)
      for (let x = 0; x < L.w; x++) if ('.+'.includes(L.cells[y][x])) assert.ok(D.has(x + ',' + y), `${x},${y} is shut off`);
    // While they stay hidden, only what lies behind them is missing.
    for (const t of L.things) if (t.k !== 'secret') assert.equal(hid.has([t.x, t.y].join()), !t.behind, t.k);
    for (const R of L.rooms)
      for (let y = 0; y < GH; y++)
        for (let x = 0; x < GW; x++) {
          if (!R.floor.props[[x, y]]) assert.ok(hid.has([R.x + x, R.y + y].join()), 'a shut-off corner in ' + R.id);
        }
    // Large things may be solid, so nothing may stand in the only way.
    const S = crossing(bare(L), from, (x, y) => L.things.some(t => t.x === x && t.y === y && !['note', 'trap', 'secret'].includes(t.k)));
    for (const t of L.things)
      assert.ok(
        N4.some(([a, b]) => S.has([t.x + a, t.y + b].join())),
        t.k + ' cannot be reached',
      );
    for (const R of L.rooms)
      assert.ok(
        R.doors.some(q => S.has([q.x, q.y].join())),
        R.id + ' stands behind something solid',
      );
    const down = L.things.filter(t => t.k === 'down'),
      up = L.things.filter(t => t.k === 'up'),
      boss = L.rooms.filter(R => R.kind === 'boss');
    assert.equal(up.length, 1);
    assert.equal(down.length, d < DEPTHS ? 1 : 0);
    assert.equal(boss.length, d % 2 ? 0 : 1);
    if (down[0]) assert.ok(D.get([down[0].x, down[0].y].join()) >= 2, 'the stairs are too easy to reach');
    if (boss[0]) {
      const R = boss[0],
        q = crossing(L, from, (x, y) => roomAt(L, x, y) === R);
      assert.ok(!down[0] || !q.has([down[0].x, down[0].y].join()), 'the boss can be passed by');
      assert.ok(R.doors.some(p => D.get([p.x, p.y].join()) >= 1));
    }
  }));

test('the party arrives beside the stairs and looks into the hall', () =>
  each(L => {
    const up = L.things.find(t => t.k === 'up'),
      { x, y, a } = L.start;
    assert.equal(Math.abs(up.x - x) + Math.abs(up.y - y), 1);
    assert.equal(cellAt(L, x + Math.round(Math.cos(a)), y + Math.round(Math.sin(a))), '.');
    assert.deepEqual([x - Math.round(Math.cos(a)), y - Math.round(Math.sin(a))], [up.x, up.y], 'the stairs are behind them');
  }));

test('no hall is a dead end with nothing in it', () =>
  each(L => {
    for (let y = 0; y < L.h; y++)
      for (let x = 0; x < L.w; x++)
        if (L.cells[y][x] === '.') {
          const ways = N4.filter(([a, b]) => cellAt(L, x + a, y + b) !== '#').length;
          if (ways < 2)
            assert.ok(
              L.things.some(t => t.x === x && t.y === y),
              `nothing at ${x},${y}`,
            );
        }
  }));

test('rooms hold what their kind promises, and things are complete', () =>
  each((L, { d }) => {
    const K = L.rooms.map(R => R.kind);
    assert.ok(K.includes('vault') && K.includes('crypt'));
    assert.equal(new Set(L.things.map(t => t.id)).size, L.things.length);
    assert.equal(new Set(L.things.map(t => t.x + ',' + t.y)).size, L.things.length, 'one thing to a square');
    for (const R of L.rooms) {
      const has = Object.values(R.floor.props);
      assert.equal(
        R.goal,
        { quiet: null, boss: 'prior', vault: 'slay' }[R.kind] !== undefined
          ? { quiet: null, boss: 'prior', vault: 'slay' }[R.kind]
          : R.goal,
      );
      assert.equal(R.cleared, R.kind === 'quiet');
      assert.equal(!R.pack.length, R.kind === 'quiet');
      if (!R.goal) {
        assert.equal(R.floor.bell, null);
        assert.ok(!has.some(k => Object.values(STAND).includes(k)));
      } else assert.equal(R.floor.props[[R.floor.bell.x, R.floor.bell.y]], STAND[R.goal]);
      if (R.kind === 'vault') assert.ok(R.find);
      assert.ok(R.pack.every(k => FOES[k]));
      assert.ok(R.pack.length < 12);
    }
    for (const t of L.things) {
      assert.equal(t.used, false);
      const R = roomAt(L, t.x, t.y);
      assert.ok(
        R ? R.kind === 'quiet' && !R.floor.props[[t.x - R.x, t.y - R.y]] : cellAt(L, t.x, t.y) === (t.k === 'secret' ? '#' : '.'),
        'in a hall or a quiet room',
      );
      if (t.k === 'chest') assert.ok(t.gold > 0 && t.potions >= 0);
      if (t.k === 'trap') assert.ok(t.hidden && t.dmg > 0 && t.dmg < 14);
      if (t.k === 'event') assert.ok(!EVENTS[t.event].area || EVENTS[t.event].area === areaOf(d));
      if (t.k === 'note') assert.ok(NOTES[t.note]);
    }
    assert.ok(L.things.some(t => t.k === 'chest') && L.things.some(t => t.k === 'event') && L.things.some(t => t.k === 'note'));
  }));

test('nearly every level has a hidden door, and only a locked chest behind it', () => {
  let doors = 0,
    locked = 0,
    without = 0;
  each(L => {
    const H = L.things.filter(t => t.k === 'secret'),
      B = L.things.filter(t => t.behind);
    assert.ok(H.length <= 2);
    assert.equal(B.length, H.length);
    without += !H.length;
    for (const t of H) {
      doors++;
      locked += !!t.lock;
      assert.ok(t.hidden && !t.found);
      assert.equal(Math.abs(t.x - t.out[0]) + Math.abs(t.y - t.out[1]), 1);
      assert.equal(cellAt(L, ...t.out), '.');
      assert.equal(cellAt(L, 2 * t.x - t.out[0], 2 * t.y - t.out[1]), '.', 'the chamber');
      const q = B.filter(b => b.behind === t.id);
      assert.equal(q.length, 1);
      assert.ok(q[0].k === 'chest' && q[0].lock && q[0].gold > 0);
    }
  });
  assert.ok(without < all.length * 0.05, without + ' levels without one');
  assert.ok(locked / doors > 0.3 && locked / doors < 0.5, 'locked ' + locked / doors);
});

test('no event, note or find comes twice in one game', () => {
  for (let g = 0; g < GAMES; g++) {
    const T = all.slice(g * DEPTHS, (g + 1) * DEPTHS).map(q => q.L),
      once = L => assert.equal(new Set(L).size, L.length);
    once(T.flatMap(L => L.things.filter(t => t.event).map(t => t.event)));
    once(T.flatMap(L => L.things.filter(t => t.note).map(t => t.note)));
    once(T.flatMap(L => L.rooms.map(R => R.find).filter(Boolean)));
  }
  assert.equal(
    deal(['a', 'b'], 5, 6, [2, 2, 2, 2, 2, 2]).length,
    2,
    'a list of what is still free is not dealt out to the levels above first',
  );
});

test('the same seed makes the same level, whatever was made before it, and a save stays small', () => {
  for (const { seed, d, L } of all.slice(0, 40)) assert.deepEqual(makeLevel(seed, d, opt), L);
  each(L => {
    const s = JSON.stringify(L);
    assert.ok(s.length < 25000);
    assert.deepEqual(JSON.parse(s), L);
  });
});

test('games differ: all plans of a level and of a room come up, and no two levels are alike', () => {
  assert.ok(LEVEL_PLANS.length >= 10 && ROOM_PLANS.length >= 8);
  assert.equal(new Set(all.map(q => q.L.cells.join())).size, all.length);
  assert.equal(new Set(all.slice(0, DEPTHS).map(q => q.L.plan)).size, DEPTHS, 'six different plans in one game');
  const count = (L, k) => L.filter(q => q === k).length,
    plans = all.map(q => q.L.plan),
    rooms = all.flatMap(q => q.L.rooms.map(R => R.floor.plan));
  assert.ok(all.filter(q => q.L.plan === planOf(q.seed, q.d)).length > all.length * 0.97, 'plans seldom have to be given up');
  for (const k of LEVEL_PLANS) assert.ok(count(plans, k) > all.length / LEVEL_PLANS.length / 2, k);
  for (const k of ROOM_PLANS) assert.ok(count(rooms, k) > rooms.length / ROOM_PLANS.length / 5, k + ' ' + count(rooms, k));
  each(L => {
    const P = L.rooms.map(R => R.floor.plan);
    assert.ok(new Set(P).size >= P.length - 1, 'rooms of one level differ: ' + P);
  });
  const first = all.filter(q => q.d === 1).map(q => q.L);
  assert.ok(new Set(first.map(L => L.plan)).size >= 9, 'the first level is not always the same');
});

/** Everything that is promised about where people stand. */
function standing(floor, door, pack, P) {
  const at = door.at || [Math.max(0, Math.min(GW - 1, door.x)), Math.max(0, Math.min(GH - 1, door.y))],
    far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  assert.equal(P.home.length, 4);
  assert.equal(P.lairs.length, pack.length);
  const spots = [...P.home, ...P.lairs, P.door].map(String);
  assert.equal(new Set(spots).size, spots.length, 'one to a square');
  for (const p of [...P.home, ...P.lairs, P.door]) assert.ok(floor.h[p[1]]?.[p[0]] !== undefined && !floor.props[p], 'on the floor');
  for (const a of P.home) {
    assert.ok(far(a, at) < 6, 'near the door');
    for (const b of P.home) if (a !== b) assert.ok(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) > 1, 'not side by side');
    for (const e of [...P.lairs, P.door]) assert.ok(far(a, e) >= 5, 'enemies keep away');
  }
  assert.ok(P.door[0] === 0 || P.door[1] === 0, 'the risen come through a wall that the fight shows');
  assert.equal(floor.h[P.door[1]][P.door[0]], 0);
}

test('at every door of every room there is space for the party and for eleven enemies', () => {
  each((L, { seed, d }) => {
    const r = rng(seed + d),
      eleven = ['skel', 'archer', 'guard', 'skel', 'skel', 'archer', 'ghoul', 'sworn', 'skel', 'guard', 'skel'];
    for (const R of L.rooms)
      for (const q of R.doors)
        for (const pack of [R.pack, eleven]) {
          const P = place(R.floor, q, pack, r, R.doors);
          standing(R.floor, q, pack, P);
        }
    const R = L.rooms[0];
    const [p, q] = [R.doors[0], doorIn(R, R.doors[0])].map(door => place(R.floor, door, R.pack, rng(3)));
    assert.deepEqual(p, q, 'a door of the level and the same place in room coordinates mean the same');
  });
});

test('the floor of every room is flat, and the bell is not right beside a door', () =>
  each(L => {
    for (const R of L.rooms) {
      assert.ok(
        R.floor.h.flat().every(h => h === 0),
        R.floor.plan,
      );
      if (R.floor.bell)
        for (const d of R.doors) assert.ok(Math.hypot(d.at[0] - R.floor.bell.x, d.at[1] - R.floor.bell.y) >= 3, R.floor.plan);
    }
  }));

test('a room can be laid for any one door in any area, and for doors on all four sides', () => {
  const r = rng(base);
  const doors = [];
  for (let i = 1; i < GW - 1; i++) doors.push({ x: i, y: -1, side: 'n' }, { x: i, y: GH, side: 's' });
  for (let i = 1; i < GH - 1; i++) doors.push({ x: -1, y: i, side: 'w' }, { x: GW, y: i, side: 'e' });
  const pack = ['skel', 'archer', 'ghoul', 'skel', 'skel'];
  for (const area of ['undercroft', 'ossuary', 'foundry'])
    for (const goal of ['seal', 'slay', 'prior'])
      for (const door of doors) {
        const f = layRoom(r, { area, goal, doors: [door] });
        assert.ok(f.h.flat().every(h => h === 0));
        standing(f, door, pack, place(f, door, pack, r));
      }
  for (let i = 0; i < 200; i++) {
    const four = ['n', 'e', 's', 'w'].map(s => {
        const L = doors.filter(q => q.side === s);
        return L[Math.floor(r() * L.length)];
      }),
      f = layRoom(r, { doors: four });
    for (const q of four) standing(f, q, pack, place(f, q, pack, r, four));
  }
});

test('fights take place on these floors: everybody is within reach, and the bell can be struck', () => {
  let n = 0;
  for (const { seed, L } of all.slice(0, 120))
    for (const R of L.rooms)
      if (R.goal)
        for (const q of R.doors) {
          const pack = R.pack.map(k => (RULES_FOES[k] ? k : FOES[k].boss ? 'prior' : 'skel'));
          const f = new Fight({ seed, pack, goal: R.goal, room: { ...R.floor, ...place(R.floor, q, pack, rng(seed)) } });
          const D = f.reach({ ...f.heroes[0] }, 99, true).D;
          n++;
          assert.ok(f.foes.length === pack.length && f.foes.every(e => D[[e.x, e.y]] !== undefined));
          if (R.goal === 'seal')
            assert.ok(
              Object.keys(D).some(k => {
                const [x, y] = k.split(',').map(Number);
                return f.forecast(f.heroes[0], 'seal', R.floor.bell.x, R.floor.bell.y, { x, y }).ok;
              }),
              'the bell',
            );
        }
  assert.ok(n > 500);
});

/** Beds in a room, and whether everything between them can be walked to from every door. */
function school(L, seed) {
  const R = L.rooms.find(R => R.name === 'The Choir School'),
    t = L.things.filter(t => t.event === 'beds');
  assert.ok(R, 'no room, seed ' + seed);
  assert.equal(t.length, 1);
  const P = Object.values(R.floor.props),
    n = P.filter(p => /^beds[ns]$/.test(p)).length * 2 + P.filter(p => /^bed[ns]$/.test(p)).length;
  assert.equal(n, 31, 'seed ' + seed);
  assert.equal(roomAt(L, t[0].x, t[0].y), R);
  assert.ok(!R.pack.length && !R.goal && R.cleared && R.kind === 'quiet');
  assert.ok(R.doors.every(d => !R.floor.props[d.at]));
  const D = crossing(bare(L), [L.start.x, L.start.y]);
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) if (!R.floor.props[[x, y]]) assert.ok(D.has([R.x + x, R.y + y].join()), 'a shut-off corner, seed ' + seed);
  for (const t of L.things) {
    const q = roomAt(L, t.x, t.y);
    assert.ok(!q?.floor.props[[t.x - q.x, t.y - q.y]], 'nothing stands in a bed');
  }
  assert.equal(new Set(L.things.map(t => t.x + ',' + t.y)).size, L.things.length);
  return R;
}
const TALES = ['beds', 'shoe', 'coffin', 'ropes'];
test('the thirty-one small beds stand in a room of their own, and no fight is lost to it', () => {
  for (let i = 0; i < 40; i++)
    for (const d of [1, 2]) {
      const L = makeLevel(base + i, d, { events: TALES, notes: [] });
      school(L, base + i);
      assert.ok(L.rooms.length >= 6 && L.rooms.length <= 8 && L.w <= 72 && L.h <= 72);
      assert.equal(L.things.filter(t => t.k === 'event').length, 4);
      assert.ok(L.rooms.filter(R => R.pack.length).length >= 4);
    }
});

test('in a saved level the single bed at the end of a hall becomes the room', () => {
  for (let i = 0; i < 40; i++) {
    const L = makeLevel(base + i, 2, { events: TALES.map(k => (k === 'beds' ? 'old' : k)), notes: [] }),
      t = L.things.find(t => t.event === 'old');
    t.event = 'beds';
    const used = structuredClone(L);
    used.things.find(q => q.id === t.id).used = true;
    const was = JSON.stringify(used);
    houseBeds(used);
    assert.equal(JSON.stringify(used), was, 'whoever has said good night keeps the level');
    const busy = L.rooms.find(R => R.kind === 'crypt').id,
      before = L.rooms.length;
    houseBeds(L, busy, L.start);
    const R = school(L, base + i);
    assert.notEqual(R.id, busy);
    assert.equal(L.rooms.length, before);
    assert.ok(L.rooms.some(R => R.kind === 'boss' && R.pack.length) && L.rooms.some(R => R.kind === 'vault'));
    const now = JSON.stringify(L);
    houseBeds(L);
    assert.equal(JSON.stringify(L), now, 'only once');
  }
  // The party may stand in the only room there is for it.
  const L = makeLevel(base, 2, { events: ['old'], notes: [] });
  L.things.find(t => t.event === 'old').event = 'beds';
  const C = L.rooms.filter(R => ['crypt', 'quiet'].includes(R.kind));
  L.rooms = L.rooms.filter(R => !C.includes(R) || R === C[0]);
  const at = C[0].doors[0].at,
    pos = { x: C[0].x + (at[0] < 5 ? 3 : 7) + 0.5, y: C[0].y + 3.5 };
  houseBeds(L, null, pos);
  assert.equal(C[0].name, 'The Choir School');
  assert.ok(!C[0].floor.props[[Math.floor(pos.x) - C[0].x, 3]], 'nobody wakes up inside a bed');
});

test('storerooms, workshops and the rest of the smiths have what their name says, and leave the way free', async () => {
  const { outfit } = await import('../pixel/outfit.js'),
    needs = {
      'The Old Storeroom': ['shelf', 'crates', 'sacks', 'barrel'],
      'The Cold Workshop': ['hearth', 'anvil', 'bench'],
      'A Closed Workshop': ['hearth', 'anvil', 'sheeted'],
      "The Smiths' Rest": ['bunk', 'table', 'barrel'],
    },
    met = new Set();
  for (let seed = 1; seed <= 60; seed++)
    for (const depth of [1, 2, 5, 6]) {
      const L = makeLevel(seed, depth);
      for (const R of L.rooms) {
        const was = JSON.stringify(R),
          F = outfit(L, R);
        assert.equal(!!F, R.kind === 'quiet' && R.name in needs, R.name);
        if (!F) continue;
        met.add(R.name);
        const has = F.list.map(t => t.k),
          at = `${R.name}, seed ${seed}, level ${depth}`;
        for (const k of needs[R.name]) assert.ok(has.includes(k), `${at}: no ${k}`);
        assert.equal(has.filter(k => k === 'hearth').length % 2, 0, at);
        // Every door, every free square and whatever lies in the room can be reached.
        const seen = new Set([R.doors[0].at.join()]);
        for (const k of seen) {
          const [x, y] = k.split(',').map(Number);
          for (const [X, Y] of [
            [x + 1, y],
            [x - 1, y],
            [x, y + 1],
            [x, y - 1],
          ])
            if (X >= 0 && Y >= 0 && X < 11 && Y < 10 && !F.props[[X, Y]]) seen.add([X, Y].join());
        }
        for (const d of R.doors) assert.ok(seen.has(d.at.join()), at);
        for (const t of L.things) if (roomAt(L, t.x, t.y) === R) assert.ok(seen.has([t.x - R.x, t.y - R.y].join()), at);
        assert.equal(seen.size + Object.keys(F.props).length, 110, at);
        assert.deepEqual(outfit(L, R), F, 'the same every time');
        assert.equal(JSON.stringify(R), was, 'nothing of it goes into a saved game');
      }
    }
  assert.equal(met.size, 4);
});

test('the first door on level 1 never leads to the room where no spell works, and that room is still there in other places', () => {
  let quiet = 0;
  for (let g = 0; g < 200; g++) {
    const L = makeLevel(base + 7919 + g * 13, 1, opt),
      Q = [[L.start.x, L.start.y].map(Math.floor)],
      seen = new Set([Q[0].join()]);
    let first = null;
    for (const [x, y] of Q) {
      const R = L.rooms.find(r => r.doors.some(d => d.x === x && d.y === y));
      if (R?.pack.length) {
        first = R;
        break;
      }
      if (R) continue;
      for (const [a, b] of N4) {
        const k = [x + a, y + b];
        if (cellAt(L, ...k) === '#' || seen.has(k.join())) continue;
        seen.add(k.join());
        Q.push(k);
      }
    }
    assert.ok(first, `seed ${base + 7919 + g * 13}`);
    assert.notEqual(first.name, 'The Quiet Room', `seed ${base + 7919 + g * 13}`);
    quiet += L.rooms.some(r => r.name === 'The Quiet Room');
  }
  assert.ok(quiet > 50, `${quiet} of 200`);
});
