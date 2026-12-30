// Walking through the halls. draw.js asks for a document as soon as it is loaded, so a stand-in that draws nothing is put there first.
import test from 'node:test';
import assert from 'node:assert/strict';
const pen = () =>
  new Proxy(
    {},
    {
      get: (o, k) => (k in o ? o[k] : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}),
      set: (o, k, v) => {
        o[k] = v;
        return true;
      },
    },
  );
const sheet = () => {
  const q = pen();
  return { width: 1, height: 1, style: {}, getContext: () => q };
};
globalThis.document = { getElementById: sheet, createElement: sheet };
globalThis.matchMedia = () => ({ matches: false });
globalThis.ImageData = class {
  constructor(w, h) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }
};
const K = await import('../pixel/walk.js'),
  { makeLevel } = await import('../pixel/dungeon.js');
const Chest = await import('../pixel/chest.js');
const { GEAR, picOf } = await import('../pixel/rules.js'),
  { usual } = await import('../pixel/weapons.js');
const { keyOf, roomMark, waysOn, fit, SHEET, ASIDE, CROSS } = await import('../pixel/map.js'),
  { ICON } = await import('../pixel/icons.js'),
  { tw } = await import('../pixel/draw.js'),
  { NOTES } = await import('../pixel/story.js');
const base = +(process.env.SEED || 1) * 100;

/** A hall in the shape of an L with one room above it: a platform with steps, a bell, and things to bump into. */
function small(o = {}) {
  const C = Array.from({ length: 24 }, () => Array(30).fill('#')),
    dig = (x0, y0, x1, y1, c) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) C[y][x] = c;
    };
  dig(2, 14, 26, 14, '.');
  dig(26, 14, 26, 21, '.');
  dig(4, 2, 14, 11, 'r');
  dig(8, 12, 8, 12, '+');
  dig(8, 13, 8, 13, '.');
  const h = Array.from({ length: 10 }, () => Array(11).fill(0));
  for (let y = 0; y < 3; y++) for (let x = 7; x < 11; x++) h[y][x] = 16;
  h[1][6] = 8;
  const props = { '8,1': 'bell', '3,3': 'pillar', '2,5': 'tombx', '3,5': 'tomb2', '5,2': 'barrel' };
  return {
    depth: 1,
    area: 'undercroft',
    name: 'A hall',
    w: 30,
    h: 24,
    cells: C.map(r => r.join('')),
    start: { x: 3, y: 14, a: 0 },
    seen: {},
    rooms: [
      {
        id: 'r1',
        x: 4,
        y: 2,
        kind: 'crypt',
        name: 'A room',
        doors: [{ x: 8, y: 12, side: 's' }],
        floor: { h, props, bell: { x: 8, y: 1 } },
        pack: ['skel', 'archer'],
        goal: 'seal',
        find: null,
        cleared: false,
        ...o.room,
      },
    ],
    things: o.things || [],
  };
}
const go = (n, hooks) => {
  for (let i = 0; i < n; i++) K.updateWalk(16, hooks);
};
const press = (code, n, hooks) => {
  assert.ok(K.walkKey({ code }, true));
  go(n, hooks);
  K.walkKey({ code }, false);
};

test('the keys walk, turn and sidestep, and walls stop the party', () => {
  K.enterWalk(small());
  assert.deepEqual(K.walkPos(), { x: 3.5, y: 14.5, a: 0 });
  press('KeyW', 60);
  const a = K.walkPos();
  assert.ok(a.x > 5 && Math.abs(a.y - 14.5) < 0.01, JSON.stringify(a));
  press('KeyE', 60);
  const b = K.walkPos();
  assert.ok(b.y > a.y + 0.2 && b.y <= 14.79, 'the wall on the right is a body away: ' + b.y);
  press('ArrowRight', 30);
  assert.ok(K.walkPos().a > 0.5 && K.walkPos().a < 2);
  press('ShiftLeft', 1);
  assert.equal(K.walkKey({ code: 'KeyZ' }, true), false);
});

test('W, A, S and D are enough to walk the halls: A and D turn on the spot, and Q and E sidestep', () => {
  const at = { x: 8.5, y: 14.5, a: 1 },
    after = k => {
      K.enterWalk(small(), at);
      press(k, 20);
      return K.walkPos();
    };
  for (const [k, way] of [
    ['KeyA', -1],
    ['ArrowLeft', -1],
    ['KeyD', 1],
    ['ArrowRight', 1],
  ]) {
    const p = after(k);
    assert.ok((p.a - at.a) * way > 0.3, `${k} turns: ${p.a}`);
    assert.ok(Math.hypot(p.x - at.x, p.y - at.y) < 0.01, `${k} stays on the spot`);
  }
  for (const [k, way] of [
    ['KeyQ', 1],
    ['KeyE', -1],
  ]) {
    const p = after(k);
    assert.ok((p.x - at.x) * way > 0.1, `${k} sidesteps: ${p.x}`);
    assert.equal(p.a, at.a);
  }
});

test('walking at a slant slides along the wall', () => {
  K.enterWalk(small(), { x: 12.5, y: 14.5, a: 0.6 });
  press('KeyW', 120);
  const p = K.walkPos();
  assert.ok(p.x > 15.5, 'still moves along: ' + p.x);
  assert.ok(p.y < 14.8);
});

test('nobody ever ends up inside a wall, a prop or a platform without steps', () => {
  const L = small({ room: { cleared: true } }),
    D = K.dress(L);
  let n = base;
  const r = () => {
    n = (n * 16807 + 11) % 2147483647;
    return n / 2147483647;
  };
  let x = 9.5,
    y = 9.5,
    a = 0,
    high = 0;
  for (let i = 0; i < 60000; i++) {
    if (i % 25 === 0) a = r() * 7;
    [x, y] = K.slide(D, x, y, Math.cos(a) * 0.07, Math.sin(a) * 0.07);
    const c = Math.floor(y) * D.w + Math.floor(x);
    assert.equal(D.block[c], 0, `${x},${y}`);
    high = Math.max(high, D.floor[c]);
    for (const s of D.shapes[c] || []) if (s.r) assert.ok(Math.hypot(x - s.x, y - s.y) > s.r + 0.1, `${x},${y}`);
  }
  assert.ok(high > 0.4, 'the platform is reached by its steps');
  const [px, py] = K.slide(D, 11.5, 6.5, 0, -1.2);
  assert.ok(py > 5.2 && px === 11.5, 'its side is too high to climb');
});

test('the door opens by itself, and the room is announced once, on the step over the threshold', () => {
  const L = small(),
    seen = [];
  let opened = 0;
  const hooks = { room: (r, d) => seen.push([r.id, d.side]), door: () => opened++ };
  K.enterWalk(L, { x: 8.5, y: 14.1, a: -Math.PI / 2 });
  assert.ok(!L.seen['8,8'], 'nothing is seen through a closed door');
  go(60, hooks);
  assert.equal(opened, 1);
  go(40, hooks);
  assert.ok(L.seen['8,10'], 'the room is seen through the door');
  assert.deepEqual(seen, []);
  press('KeyW', 100, hooks);
  assert.deepEqual(seen, [['r1', 's']]);
  press('KeyW', 30, hooks);
  assert.equal(seen.length, 1);
  const out = K.outside(L, L.rooms[0].doors[0]);
  assert.equal(L.cells[Math.floor(out.y)][Math.floor(out.x)], '.');
  K.enterWalk(L, out);
  press('KeyS', 90, hooks);
  assert.equal(seen.length, 2, 'and again after coming back');
  L.rooms[0].cleared = true;
  K.enterWalk(L, out);
  press('KeyS', 90, hooks);
  assert.equal(seen.length, 2, 'an empty room says nothing');
});

test('notes, events and traps happen when they are reached, and the rest waits for a key', () => {
  const t = (k, x) => ({ id: k, k, x, y: 14, used: false }),
    L = small({ things: [t('up', 2), t('chest', 5), t('note', 11), t('trap', 14), t('event', 17)] }),
    got = [],
    hooks = {
      thing: q => {
        got.push(q.k);
        if (q.k !== 'up') q.used = true;
      },
    };
  K.enterWalk(L, { x: 4.4, y: 14.5, a: 0 });
  go(10, hooks);
  assert.deepEqual(got, []);
  K.walkKey({ code: 'Enter' }, true);
  go(2, hooks);
  assert.deepEqual(got, ['chest']);
  // The party has turned to the chest, and goes on along the hall.
  K.enterWalk(L, { x: 5.6, y: 14.5, a: 0 });
  for (const [k, n] of [
    ['note', 2],
    ['trap', 3],
    ['event', 4],
  ]) {
    press('KeyW', 170, hooks);
    assert.equal(got.length, n, k);
    assert.equal(got.at(-1), k);
    K.walkStop();
  }
  K.enterWalk(L, { x: 3.2, y: 14.5, a: Math.PI });
  go(5, hooks);
  assert.equal(got.length, 4, 'stairs do not take anybody by surprise');
  K.walkKey({ code: 'Space' }, true);
  go(40, hooks);
  assert.equal(got.length, 4, 'Space uses nothing');
  K.walkKey({ code: 'KeyF' }, true);
  go(2, hooks);
  assert.equal(got.at(-1), 'up');
});

test('Space jumps once for each press, and the party lands where the walls allow', () => {
  const top = () => {
    let h = 0;
    for (let i = 0; i < 60; i++) {
      go(1);
      h = Math.max(h, K.walkUp());
    }
    return h;
  };
  K.enterWalk(small());
  assert.ok(K.walkKey({ code: 'Space' }, true));
  const h = top();
  assert.ok(h > 0.2 && h < 0.4, 'height ' + h);
  assert.equal(K.walkUp(), 0);
  K.walkKey({ code: 'Space', repeat: true }, true);
  assert.equal(top(), 0, 'holding the key does not jump again');
  K.enterWalk(small(), { x: 12.5, y: 14.5, a: Math.PI / 2 });
  K.walkKey({ code: 'Space' }, true);
  press('KeyW', 60);
  assert.ok(K.walkPos().y <= 14.79, 'not through a wall');
});

test('a jump clears a trap, walking on does not, and coming down on it sets it off', () => {
  const trap = { id: 't', k: 'trap', x: 10, y: 14, used: false, hidden: true },
    bend = { ...trap, x: 26, y: 14 };
  const go1 = (t, at, keys, jump) => {
    let n = 0;
    const hooks = { thing: () => n++ };
    K.enterWalk(small({ things: [t] }), at);
    keys.forEach(code => K.walkKey({ code }, true));
    for (let i = 0; i < 90 && !n; i++) {
      if (i === jump) K.walkKey({ code: 'Space' }, true);
      go(1, hooks);
    }
    return n;
  };
  const hall = { x: 9, y: 14.5, a: 0 };
  assert.equal(go1(trap, hall, ['KeyW']), 1, 'walking');
  assert.equal(go1(trap, hall, ['KeyW'], 20), 0, 'a jump in time');
  assert.ok(K.walkPos().x > 11.5, 'and on to the other side');
  assert.equal(go1(trap, hall, ['KeyW', 'ShiftLeft'], 8), 0, 'running');
  assert.equal(go1(trap, hall, ['KeyW'], 0), 1, 'too early');
  assert.equal(go1(trap, hall, ['KeyW'], 60), 1, 'too late');
  for (const y of [14.25, 14.75]) assert.equal(go1(trap, { ...hall, y }, ['KeyW']), 1, 'nobody gets round it along a wall');
  const at = { x: 26.5, y: 16, a: -Math.PI / 2 };
  assert.equal(go1(bend, at, ['KeyW']), 1, 'at a bend');
});

test('an event that was left alone does not start again until the party has walked away', () => {
  const L = small({ things: [{ id: 'e', k: 'event', x: 10, y: 14, used: false }] });
  let n = 0;
  const hooks = { thing: () => n++ };
  K.enterWalk(L, { x: 8.9, y: 14.5, a: 0 });
  press('KeyW', 30, hooks);
  assert.equal(n, 1);
  const p = K.walkPos();
  K.enterWalk(L, p);
  go(60, hooks);
  assert.equal(n, 1);
  K.enterWalk(L, { x: 14, y: 14.5, a: Math.PI });
  press('KeyW', 90, hooks);
  assert.equal(n, 2);
});

test('the map shows only what has been seen, and never a hidden trap', () => {
  const L = small({
    things: [
      { id: 't', k: 'trap', x: 5, y: 14, used: false, hidden: true },
      { id: 'c', k: 'chest', x: 26, y: 20, used: false },
    ],
  });
  K.enterWalk(L);
  go(5);
  let M = K.mapOf(L);
  assert.ok(M.cells.length > 5 && M.cells.every(c => L.seen[c.x + ',' + c.y] && L.cells[c.y][c.x] !== '#'));
  assert.ok(!M.cells.some(c => c.y > 15), 'not round the corner');
  assert.deepEqual(M.things, []);
  assert.deepEqual(M.rooms, []);
  K.enterWalk(L, { x: 26, y: 18, a: Math.PI / 2 });
  go(5);
  M = K.mapOf(L);
  assert.deepEqual(
    M.things.map(t => t.k),
    ['chest'],
  );
});

test('what was found stays on the map after it is used, and what was not found does not get there', () => {
  const T = [
    ['chest', 5],
    ['note', 7],
    ['event', 10],
    ['lantern', 12],
    ['trap', 14],
  ].map(([k, x]) => ({ id: k, k, x, y: 14, used: true, hidden: k === 'trap' }));
  const L = small({
    things: [...T, { id: 'far', k: 'chest', x: 26, y: 20, used: false }, { id: 'wire', k: 'trap', x: 9, y: 14, used: false, hidden: true }],
  });
  K.enterWalk(L);
  go(5);
  assert.deepEqual(
    K.mapOf(L).things.map(t => t.id),
    T.map(t => t.id),
  );
});

test('a hidden door gets onto the map when it is found, and not before', () => {
  let n = 0;
  for (let i = 0; i < 12; i++) {
    const L = makeLevel(base + i * 7, 2, { events: {}, notes: {} }),
      all = () => {
        L.cells.forEach((r, y) =>
          [...r].forEach((_, x) => {
            L.seen[x + ',' + y] = 1;
          }),
        );
        return K.mapOf(L);
      };
    const T = L.things.filter(t => t.k === 'secret');
    assert.ok(!all().things.some(t => t.k === 'secret'));
    for (const t of T) assert.ok(!all().cells.some(c => c.x === t.x && c.y === t.y));
    unhide(L);
    assert.equal(all().things.filter(t => t.k === 'secret').length, T.length);
    n += T.length;
  }
  assert.ok(n > 5);
});

test('a chest at the far end of a long hall is on the map as soon as it is in plain sight', () => {
  const L = small({ things: [{ id: 'c', k: 'chest', x: 18, y: 14, used: false }] });
  K.enterWalk(L, { x: 3.5, y: 14.5, a: 0 });
  go(2);
  assert.deepEqual(
    K.mapOf(L).things.map(t => t.id),
    ['c'],
  );
});

test('the map has dots where a hall goes on unexplored, and none for a corner that leads nowhere', () => {
  const cells = ['##########', '#....#...#', '####.#.#.#', '####...#.#', '##########'],
    seen = (...L) => L.map(([x, y]) => ({ x, y, k: 'hall' })),
    row = seen([1, 1], [2, 1], [3, 1], [4, 1]);
  // Round the corner: the hall leads down from the last square that was seen.
  assert.deepEqual(waysOn({ cells }, row), [{ x: 4.5, y: 2, dx: 0, dy: 1 }]);
  assert.deepEqual(
    keyOf({ things: [], rooms: [], ways: waysOn({ cells }, row) }).map(q => q.s),
    ['Unexplored'],
  );
  // With every square seen there is nothing left to mark.
  const all = cells.flatMap((r, y) => [...r].flatMap((c, x) => (c === '.' ? [{ x, y, k: 'hall' }] : [])));
  assert.deepEqual(waysOn({ cells }, all), []);
  // A last empty square is not worth the walk. With something on it, it is, but a trap that nobody has found is not told.
  const most = all.filter(s => s.x !== 1),
    on = o => waysOn({ cells, things: [{ x: 1, y: 1, ...o }] }, most).length;
  assert.deepEqual(waysOn({ cells }, most), []);
  assert.equal(on({ k: 'chest' }), 1);
  assert.equal(on({ k: 'trap', hidden: true }), 0);
  // A wide hall has one row of dots, in its middle, and an unseen door counts as a way on.
  const wide = ['######', '#....#', '#....#', '#....#', '######'];
  assert.deepEqual(waysOn({ cells: wide }, seen([1, 1], [1, 2], [1, 3])), [{ x: 2, y: 2.5, dx: 1, dy: 0 }]);
  assert.equal(waysOn({ cells: ['####', '#.+#', '####'] }, seen([1, 1])).length, 1);
});

test('dots never give away a hidden door, and they lead to stairs that nobody has seen', () => {
  let hidden = 0;
  for (let i = 0; i < 12; i++) {
    const L = makeLevel(base + i * 7, 1, { events: {}, notes: {} }),
      doors = L.things.filter(t => t.k === 'secret'),
      hoards = L.things.filter(t => t.behind);
    // A few levels have no hidden door at all.
    assert.equal(!!doors.length, !!hoards.length);
    hidden += doors.length;
    // Everything but the small rooms behind the hidden doors has been seen.
    const from = [[L.start.x, L.start.y]],
      met = new Set([from[0].join()]);
    for (const [x, y] of from)
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const k = [x + a, y + b].join();
        if (L.cells[y + b][x + a] === '#' || met.has(k)) continue;
        met.add(k);
        from.push([x + a, y + b]);
      }
    const see = f => {
      L.seen = Object.fromEntries(from.filter(f).map(p => [p.join(), 1]));
      return waysOn(L, K.mapOf(L).cells);
    };
    assert.ok(!hoards.some(t => met.has([t.x, t.y].join())));
    assert.deepEqual(
      see(() => true),
      [],
    );
    const down = L.things.find(t => t.k === 'down');
    assert.equal(see(([x, y]) => x !== down.x || y !== down.y).length, 1);
  }
  assert.ok(hidden > 6, `${hidden}`);
});

test('the key of the large map names every mark on it', () => {
  const pack = ['skel'],
    things = ['up', 'down', 'lantern', 'note', 'chest', 'event', 'trap', 'secret'].flatMap(k => [
      { k, used: false },
      ...(k === 'lantern' ? [] : [{ k, used: true }]),
    ]);
  const rooms = [
    ...['crypt', 'vault', 'boss'].map(kind => ({ kind, pack })),
    { kind: 'crypt', pack, cleared: true },
    { kind: 'quiet', pack: [], cleared: true },
  ];
  const all = keyOf({ things, rooms, ways: [{}] }),
    { x, y, w, h } = SHEET;
  assert.equal(all.length, 14);
  assert.equal(roomMark(rooms[4]), null);
  for (const q of all) {
    assert.ok(['spent', 'ways'].includes(q.mark) || ICON[q.mark], q.mark);
    assert.ok(32 + tw(q.s) < ASIDE, q.s + ' is too wide');
    assert.ok(q.y - 7 >= y && q.y + 7 <= y + h, q.s + ' is off the sheet');
  }
  for (let i = 1; i < all.length; i++) assert.ok(all[i].y - all[i - 1].y >= 12, 'the lines stand apart');
  const says = t =>
    keyOf({ things: [t], rooms: [] })
      .map(q => q.s)
      .join();
  assert.equal(says({ k: 'lantern' }), 'Dark lantern');
  assert.equal(says({ k: 'lantern', lit: true }), 'Lit lantern');
  assert.ok(ICON.map_lit && 32 + tw('Lit lantern') < ASIDE);
  assert.equal(says({ k: 'up', used: true }), 'Stairs up');
  assert.equal(says({ k: 'chest', used: true }), 'Already used');
  assert.deepEqual(keyOf({ things: [], rooms: [] }), []);
  // The largest level there is still fits beside the key.
  const at = fit([
    { x: 0, y: 0 },
    { x: 71, y: 71 },
  ]);
  assert.ok(at.k >= 2 && at.ox >= x + ASIDE && at.ox + 72 * at.k <= x + w && at.oy >= y && at.oy + 72 * at.k <= y + h);
});

test('the large map closes with a click beside the level, also on the cross, and with Escape, M or Tab, and nobody moves', () => {
  K.enterWalk(small());
  K.drawWalk();
  const was = K.walkPos(),
    open = () => {
      K.walkKey({ code: 'Tab' });
      K.drawWalk();
      assert.ok(K.mapShown());
    };
  const click = (x, y, x2 = x, wait = 1) => {
    assert.ok(K.walkPointer('down', x, y));
    go(wait);
    K.walkPointer('move', x2, y);
    K.walkPointer('up', x2, y);
    go(30);
  };
  // A click that slips, or that is held for a second, closes it too.
  for (const c of [
    [CROSS.x + 9, CROSS.y + 9],
    [240, 60],
    [240, 60, 260],
    [240, 60, 240, 60],
  ]) {
    open();
    click(...c);
    assert.ok(!K.mapShown(), c.join());
    assert.deepEqual(K.walkPos(), was);
  }
  for (const code of ['Escape', 'KeyM', 'Tab']) {
    open();
    assert.ok(K.walkKey({ code }));
    assert.ok(!K.mapShown(), code);
  }
  assert.equal(K.walkKey({ code: 'Escape' }), false, 'without the map it is left to the menu');
  click(450, 30);
  assert.ok(K.mapShown(), 'the small map opens it');
  K.walkKey({ code: 'Tab' });
  // The level is never drawn under the cross.
  const at = fit([
    { x: 0, y: 0 },
    { x: 71, y: 20 },
  ]);
  assert.ok(at.ox + 72 * at.k < CROSS.x && CROSS.x + CROSS.w <= 480);
});

test('the bell is felt more strongly nearby, on the side where the way to it lies, and not once it is silent', () => {
  const L = small();
  K.enterWalk(L, { x: 26, y: 20, a: 0 });
  const far = K.bellNear();
  K.enterWalk(L, { x: 9.5, y: 14.5, a: 0 });
  const near = K.bellNear();
  assert.ok(near > far && far > 0 && near <= 1, `${far} ${near}`);
  K.enterWalk(L, { x: 8.5, y: 14.5, a: 0 });
  assert.ok(K.bellSide() < -0.5, 'the door is on the left');
  K.enterWalk(L, { x: 8.5, y: 14.5, a: Math.PI });
  assert.ok(K.bellSide() > 0.5);
  L.rooms[0].cleared = true;
  K.enterWalk(L, { x: 9.5, y: 14.5, a: 0 });
  assert.equal(K.bellNear(), 0);
});

test('dragging looks round, and a tap walks there', () => {
  K.enterWalk(small());
  K.drawWalk();
  K.walkPointer('down', 200, 100);
  K.walkPointer('move', 260, 100);
  K.walkPointer('up', 260, 100);
  assert.ok(K.walkPos().a > 0.2 && K.walkPos().a < 0.8);
  K.enterWalk(small());
  K.drawWalk();
  K.walkPointer('down', 240, 190);
  K.walkPointer('up', 240, 190);
  go(200);
  const p = K.walkPos();
  assert.ok(p.x > 4 && Math.abs(p.y - 14.5) < 0.3, JSON.stringify(p));
  assert.equal(K.walkPointer('down', 200, 240), false, 'the row of the party is not part of the halls');
});

/** The level with every hidden door found and open. */
const unhide = L => {
  for (const t of L.things)
    if (t.k === 'secret') {
      t.found = t.used = true;
      L.cells[t.y] = L.cells[t.y].slice(0, t.x) + '+' + L.cells[t.y].slice(t.x + 1);
    }
  return L;
};
test('things to find never shut a hall, in any generated level', () => {
  for (let s = 0; s < 6; s++)
    for (let d = 1; d <= 6; d++) {
      const L = unhide(makeLevel(base + s, d)),
        D = K.dress(L);
      for (const o of D.doors) o.open = 1;
      assert.equal(D.spots.filter(q => q.t.k !== 'loot').length, L.things.length);
      for (const S of D.spots.filter(q => q.t.k === 'down' || q.t.k === 'up'))
        assert.ok(S.deep !== undefined, 'stairs have a wall to be cut into');
      // Walks the whole way on foot, from the start to every thing.
      for (const t of L.things) {
        let x = L.start.x + 0.5,
          y = L.start.y + 0.5,
          stuck = 0;
        const way = K.route(D, x, y, t.x + 0.5, t.y + 0.5);
        assert.ok(way || (t.x === L.start.x && t.y === L.start.y), `${base + s}/${d}: no way to ${t.k}`);
        for (const [X, Y] of way || [])
          for (stuck = 0; Math.hypot(X - x, Y - y) > 0.36; stuck++) {
            assert.ok(stuck < 60, `${base + s}/${d}: stuck on the way to ${t.k} at ${x.toFixed(2)},${y.toFixed(2)}`);
            const q = Math.hypot(X - x, Y - y);
            [x, y] = K.slide(D, x, y, ((X - x) / q) * 0.06, ((Y - y) / q) * 0.06);
          }
      }
    }
});

test('every generated level can be drawn, from every room, without a hole in the picture', () => {
  for (let d = 1; d <= 6; d++) {
    const L = makeLevel(base + 3, d);
    K.enterWalk(L);
    go(3);
    K.drawWalk();
    for (const R of L.rooms) {
      R.cleared = !!(R.x % 2);
      K.enterWalk(L, { x: R.x + 5.5, y: R.y + 5.5, a: d });
      const P = new Uint32Array(K.paint().data.buffer);
      assert.ok(P.every(v => v >>> 24 === 255));
    }
  }
});

test('the bell tolls about every 24 seconds, and tells how near it is and on which side', () => {
  K.enterWalk(small(), { x: 20.5, y: 14.5, a: 0 });
  const heard = [];
  let ms = 0;
  for (; ms < 120000; ms += 50) K.updateWalk(50, { toll: (near, side) => heard.push([ms, near, side]) });
  assert.equal(heard.length, 5);
  assert.ok(heard[1][0] - heard[0][0] > 23000);
  const far = heard[0][1];
  K.enterWalk(small(), { x: 9.5, y: 14.5, a: 0 });
  let near = 0;
  for (let i = 0; i < 600; i++)
    K.updateWalk(50, {
      toll: n => {
        near = n;
      },
    });
  assert.ok(near > far && far > 0, `${near} ${far}`);
});

test('a toll nearby is louder and brighter than a distant one, and comes from the side of the bell', async () => {
  const made = [],
    node = kind => {
      const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
      const n = { kind, gain: p(), frequency: p(), pan: p(), connect: m => m, start() {}, stop() {} };
      made.push(n);
      return n;
    };
  const old = globalThis.AudioContext;
  globalThis.AudioContext = class {
    currentTime = 0;
    destination = {};
    resume() {}
    createGain() {
      return node('gain');
    }
    createOscillator() {
      return node('osc');
    }
    createBiquadFilter() {
      return node('filter');
    }
    createStereoPanner() {
      return node('pan');
    }
    createBufferSource() {
      return node('source');
    }
    createBuffer(c, n) {
      const d = new Float32Array(n);
      return { getChannelData: () => d };
    }
  };
  try {
    const { SFX, wake, sound } = await import('../pixel/sound.js');
    wake();
    const hear = (...a) => {
      made.length = 0;
      SFX.toll(...a);
      return {
        v: made.find(n => n.kind === 'gain')?.gain.value,
        f: made.find(n => n.kind === 'filter')?.frequency.value,
        p: made.find(n => n.kind === 'pan')?.pan.value,
      };
    };
    const a = hear(0.1, -1),
      b = hear(1, 1);
    assert.ok(b.v > a.v * 3 && b.f > a.f * 3 && a.p < 0 && b.p > 0, JSON.stringify([a, b]));
    sound.mute = true;
    hear(1);
    assert.equal(made.length, 0);
    sound.mute = false;
  } finally {
    globalThis.AudioContext = old;
  }
});

const hidden = (x, y = 14, o = {}) => ({ id: 't' + x, k: 'trap', x, y, used: false, hidden: true, ...o });
test('the thief looks once on every new square, a few squares ahead, not through walls, and a find stops the party', () => {
  const L = small({ things: [hidden(12)] }),
    asked = [];
  let find = false;
  const hooks = {
    search: q => {
      asked.push([Math.floor(K.walkPos().x), q.length]);
      return find;
    },
    thing: () => assert.fail('not reached'),
  };
  K.enterWalk(L, { x: 5.5, y: 14.5, a: 0 });
  go(30, hooks);
  assert.deepEqual(asked, []);
  press('KeyW', 145, hooks);
  assert.deepEqual(
    asked,
    [
      [8, 1],
      [9, 1],
      [10, 1],
      [11, 1],
    ].slice(0, asked.length),
  );
  assert.ok(asked.length > 1);
  K.walkStop();
  const n = asked.length;
  go(100, hooks);
  assert.equal(asked.length, n, 'standing still asks nothing');
  find = true;
  K.enterWalk(L, { x: 7.5, y: 14.5, a: 0 });
  press('KeyW', 90, hooks);
  const p = K.walkPos();
  assert.ok(p.x < 8.2, 'stopped at ' + p.x);
  L.things[0].found = true;
  asked.length = 0;
  K.enterWalk(L, p);
  press('KeyW', 60, hooks);
  assert.deepEqual(asked, [], 'not for what is known');
  const M = small({ things: [hidden(26, 17)] });
  K.enterWalk(M, { x: 23.5, y: 14.5, a: 0 });
  asked.length = 0;
  find = false;
  go(2, hooks);
  assert.deepEqual(asked, [], 'too far round the corner');
});

test('a trap that was found is used with F by a thief, stepped over by a click, and marked on the map', () => {
  const t = hidden(10),
    L = small({ things: [t] }),
    got = [],
    hooks = { thing: (q, hand) => got.push(hand) },
    near = thief => {
      K.enterWalk(L, { x: 9.2, y: 14.5, a: 0 }, { thief });
      go(2, hooks);
      K.walkKey({ code: 'KeyF' }, true);
      go(2, hooks);
    };
  near(true);
  assert.deepEqual(got, [], 'nothing to use before it is found');
  t.found = true;
  near(false);
  assert.deepEqual(got, []);
  near(true);
  assert.deepEqual(got, [true]);
  got.length = 0;
  for (const found of [true, false]) {
    t.found = found;
    K.enterWalk(L, { x: 7.5, y: 14.5, a: 0 });
    K.drawWalk();
    K.walkPointer('down', 240, 128);
    K.walkPointer('up', 240, 128);
    let up = 0;
    for (let i = 0; i < 260; i++) {
      go(1, hooks);
      up = Math.max(up, K.walkUp());
    }
    assert.equal(got.length, found ? 0 : 1);
    assert.equal(up > 0, found);
    if (found) assert.ok(K.walkPos().x > 11, 'past it: ' + K.walkPos().x);
    got.length = 0;
  }
  K.enterWalk(L, { x: 7.5, y: 14.5, a: 0 });
  go(3);
  assert.deepEqual(K.mapOf(L).things, []);
  t.found = true;
  assert.deepEqual(
    K.mapOf(L).things.map(q => q.k),
    ['trap'],
  );
});

test('a wire is seen from far away once it has been found, and otherwise only from close by', () => {
  const look = (o, x) => {
    const L = small({ things: o ? [hidden(12, 14, o)] : [] });
    K.enterWalk(L, { x, y: 14.5, a: 0 });
    return new Uint32Array(K.paint().data.buffer.slice(0));
  };
  const differs = (o, x) => {
    const a = look(null, x),
      b = look(o, x);
    return a.reduce((n, v, i) => n + (v !== b[i]), 0);
  };
  // The light of the torches flickers with the clock, which stands still here.
  assert.equal(differs(null, 6.5), 0);
  assert.ok(differs({ found: true }, 6.5) > 20);
  assert.equal(differs({}, 6.5), 0, 'not from six squares away');
  assert.ok(differs({}, 10.8) > 20, 'but from close by');
});

test('the halls are painted with fewer points where all of them would take too long, and with all of them otherwise', () => {
  const L = small(),
    wide = () => {
      K.enterWalk(L, { x: 7.5, y: 14.5, a: 0 });
      return K.paint().data.length;
    };
  try {
    K.sharpness(2);
    const all = wide();
    for (let i = 0; i < 300; i++) K.pace(6);
    assert.equal(wide(), all, 'fast enough');
    for (let i = 0; i < 12; i++) K.pace(400);
    K.sharpness(2);
    for (let i = 0; i < 12; i++) K.pace(400);
    for (let i = 0; i < 300; i++) K.pace(6);
    assert.equal(wide(), all, 'the first pictures do not count');
    for (let i = 0; i < 300; i++) K.pace(40);
    assert.equal(wide(), all / 4);
  } finally {
    K.sharpness(2);
  }
});

test('what can be read is in the picture from where it is offered, and the button names it', () => {
  // A crossing without a wall beside it, and a plain hall.
  const at = (id, x, y = 14) => ({ id: 't', k: 'note', note: id, x, y, used: false });
  for (const id of ['roll', 'pillar', 'wall'])
    for (const far of [0.65, 1, 1.25]) {
      const L = small({ things: [at(id, 12)] }),
        S = K.dress(L).spots[0];
      assert.equal(S.on, { roll: 'table' }[id] || id);
      const show = things => {
        const M = small({ things });
        K.enterWalk(M, { x: S.x, y: S.y - S.dy * far, a: Math.atan2(S.dy, S.dx) });
        return Uint32Array.from(new Uint32Array(K.paint().data.buffer));
      };
      if (S.dx) continue;
      const a = show([at(id, 12)]),
        b = show([{ ...at(id, 12), k: 'secret', hidden: true, out: [12, 14] }]);
      let n = 0;
      for (let i = 0; i < a.length; i++) if ([0, 8, 16].some(k => Math.abs(((a[i] >>> k) & 255) - ((b[i] >>> k) & 255)) > 40)) n++; // more than the light of the candle does
      assert.ok(n > a.length * 0.004, `${id} from ${far}: ${n}`);
    }
  for (const [id, N] of Object.entries(NOTES)) {
    const s = K.promptOf(at(id, 12));
    assert.ok(s.includes(N.n));
    assert.ok(tw('(F) ' + s) + 20 < 300, s);
  }
  const X = small({ things: [at('roll', 12)] });
  for (const y of [13, 15]) X.cells[y] = X.cells[y].slice(0, 12) + '.' + X.cells[y].slice(13);
  const D = K.dress(X),
    S = D.spots[0];
  assert.ok(Math.hypot(S.x - 12.5, S.y - 14.5) > 0.4, 'it stands in a corner');
  assert.ok(K.route(D, 10.5, 14.5, 15.5, 14.5), 'and the crossing stays open');
  let x = 11;
  for (let i = 0; i < 40; i++) [x] = K.slide(D, x, 14.5, 0.06, 0);
  assert.ok(x > 13);
});

test('niches go into the wall: the same place in one shows its side from the left, and its dark back from the right', () => {
  const C = Array.from({ length: 12 }, (_, y) => (y === 5 || y === 6 ? '#' + '.'.repeat(58) + '#' : '#'.repeat(60)));
  const L = {
      depth: 1,
      area: 'undercroft',
      name: 'A hall',
      w: 60,
      h: 12,
      cells: C,
      start: { x: 3, y: 5, a: 0 },
      seen: {},
      rooms: [],
      things: [],
    },
    F = K.dress(L).face;
  const X = Array.from({ length: 50 }, (_, i) => i + 5).filter(x => F[(4 * 60 + x) * 4 + 3] === 3);
  assert.ok(X.length, 'there is a niche');
  const n = 2,
    w = K.VW * n,
    px = 47 / 64,
    up = 48 / 64;
  K.sharpness(n);
  const seen = (x, side) => {
    // the brightness round a place on the face of the wall, seen straight ahead from one step to the side
    K.enterWalk(L, { x: x + px + side, y: 6.2, a: -Math.PI / 2 });
    const d = K.paint().data;
    let sum = 0;
    const X = Math.round(w / 2 - (side / 1.2) * 300 * n),
      Y = Math.round((K.VH * n) / 2 - 4 * n - ((up - 0.62) / 1.2) * 300 * n);
    for (let i = -2; i < 3; i++)
      for (let j = -2; j < 3; j++) {
        const o = ((Y + j) * w + X + i) * 4;
        sum += d[o] + d[o + 1] + d[o + 2];
      }
    return sum;
  };
  const x = X[0],
    left = seen(x, -0.6),
    right = seen(x, 0.6);
  assert.ok(left > right * 1.25, `${left} from the left, ${right} from the right`);
});

/** A hall from (1, 1) to (10, 1), or the same one from north to south, with a chest on one of its squares. */
const chestHall = (n, tall) => {
  const C = tall ? ['###', ...Array(10).fill('#.#'), '###'] : ['############', '#..........#', '############'];
  return {
    depth: 1,
    area: 'undercroft',
    name: 'A hall',
    w: C[0].length,
    h: C.length,
    cells: C,
    start: { x: 1, y: 1, a: 0 },
    seen: {},
    rooms: [],
    things: [{ id: 'c', k: 'chest', x: tall ? 1 : n, y: tall ? n : 1, used: false, gold: 20 }],
  };
};
test('a chest at the end of a hall stands against the far wall and looks at whoever comes', () => {
  for (const [n, tall, front] of [
    [10, 0, [-1, 0]],
    [1, 0, [1, 0]],
    [10, 1, [0, -1]],
    [1, 1, [0, 1]],
  ]) {
    const D = K.dress(chestHall(n, tall)),
      C = D.chests[0];
    assert.deepEqual([C.dx + 0, C.dy + 0], front, `${n}, ${tall}`);
    assert.ok((C.x - n - 0.5) * (tall ? 0 : -front[0]) + (C.y - n - 0.5) * (tall ? -front[1] : 0) > 0.2, 'near the far wall');
  }
  // The wire of a trap in the same place still runs from side to side.
  const L = chestHall(10);
  L.things[0].k = 'trap';
  assert.equal(Math.abs(K.dress(L).spots[0].wire[1]), 1);
  for (let d = 1; d <= 6; d++) for (const C of K.dress(makeLevel(base, d)).chests) assert.equal(Math.abs(C.dx) + Math.abs(C.dy), 1);
});

test('the lid of a chest rises behind it, whichever way it looks, and never through the wall', () => {
  for (const t of [0, 200, 500, 780, 5000]) {
    const S = Chest.stateAt(t),
      P = Chest.facesOf(S).flatMap(F => F.p);
    assert.ok(Math.min(...P.map(p => p[1])) > -Chest.DEPTH - Chest.BEHIND, 'clear of the wall at ' + t);
    if (t >= 780)
      for (const F of Chest.facesOf(S).filter(F => F.back))
        for (const p of F.p) assert.ok(p[1] < 0 && p[2] >= Chest.BODY - 0.05, 'nothing of the lid is left over the opening');
  }
  assert.equal(Chest.stateAt(null).lid, 0);
  assert.deepEqual(Chest.stateAt(1e9), { lid: 1, gold: 0, glow: 0 });
  assert.ok(Chest.stateAt(850).gold === 1 && Chest.stateAt(850).glow === 1, 'the gold is seen before it is taken');
});

test('the party turns to a chest that it opens, looks in until the lid is up, and can then walk on', () => {
  for (const [n, tall, x, y, a] of [
    [10, 0, 9.6, 1.5, 0.4],
    [6, 0, 5.6, 1.5, 0],
    [1, 1, 1.5, 2.4, -1.2],
  ]) {
    const L = chestHall(n, tall),
      said = [],
      hooks = {
        thing: t => {
          t.used = true;
        },
        lid: () => said.push('lid'),
        loot: () => said.push('loot'),
      };
    K.enterWalk(L, { x, y, a });
    go(2, hooks);
    K.walkKey({ code: 'KeyF' }, true);
    go(1, hooks);
    assert.ok(L.things[0].used && K.lidMoving());
    K.walkKey({ code: 'KeyS' }, true);
    go(20, hooks);
    assert.ok(K.lidMoving(), 'a key held down does not end it at once');
    K.walkKey({ code: 'KeyS' }, false);
    go(170, hooks);
    assert.ok(!K.lidMoving());
    assert.deepEqual(said, ['lid', 'loot']);
    const C = K.dress(L).chests[0],
      p = K.walkPos(),
      off = Math.atan2(C.y - p.y, C.x - p.x) - p.a;
    assert.ok(Math.cos(off) > 0.98, `faces it: ${off}`);
    assert.ok((p.x - C.x) * C.dx + (p.y - C.y) * C.dy > 0.3, 'and stands in front of it');
    press('KeyS', 30, hooks);
    assert.ok(Math.hypot(K.walkPos().x - p.x, K.walkPos().y - p.y) > 0.2 || !tall, 'the way back is free');
    said.length = 0;
    K.enterWalk(L, { x, y, a });
    go(30, hooks);
    assert.deepEqual(said, [], 'it opens only once');
  }
});

test('a chest that was opened at its lock opens when the party is back in the hall, and one from a saved game is open already', () => {
  const L = chestHall(10);
  let n = 0;
  const hooks = { lid: () => n++ };
  K.enterWalk(L, { x: 9.6, y: 1.5, a: 0 });
  go(3, hooks);
  assert.equal(n, 0);
  L.things[0].used = true;
  K.enterWalk(L, { x: 9.6, y: 1.5, a: 0 });
  go(3, hooks);
  assert.equal(n, 1);
  assert.ok(K.lidMoving());
  K.enterWalk(structuredClone(L), { x: 9.6, y: 1.5, a: 0 });
  go(3, hooks);
  assert.equal(n, 1);
  assert.ok(!K.lidMoving());
});

test('a chest whose bolt is still to be heard stays shut until then, and only that one', () => {
  const L = chestHall(10);
  let n = 0;
  const hooks = { lid: () => n++ };
  K.enterWalk(L, { x: 9.6, y: 1.5, a: 0 });
  L.things[0].used = true;
  K.lidAfter(700);
  K.enterWalk(L, { x: 9.6, y: 1.5, a: 0 });
  go(30, hooks);
  assert.equal(n, 0);
  assert.ok(K.lidMoving());
  go(30, hooks);
  assert.equal(n, 1);
  const M = chestHall(10);
  K.enterWalk(M, { x: 9.6, y: 1.5, a: 0 });
  M.things[0].used = true;
  go(3, hooks);
  assert.equal(n, 2);
});

test('an open chest shows what came out of it: a heap that fits the gold, whole potions, and the find', () => {
  const top = n =>
    Math.max(
      ...Chest.facesOf(Chest.stateAt(800), Chest.heapOf(n))
        .filter(F => F.tex.length && F.warm > 0.6 && F.warm < 0.7)
        .flatMap(F => F.p.map(p => p[2])),
    );
  assert.ok(top(80) > top(6) + 0.02);
  assert.equal(Chest.heapOf(0), 0);
  for (const kind of ['potion', 'find']) {
    assert.deepEqual(Chest.liftAt(800, kind), { up: 0, out: 0 }, 'it lies there first');
    assert.equal(Chest.liftAt(1e9, kind), null, 'and is gone in the end');
  }
  assert.deepEqual(Chest.liftAt(2700, 'find'), { up: 1, out: 0 }, 'a find hangs in the air for a moment');
  const heard = got => {
    const L = chestHall(10),
      S = [];
    K.enterWalk(L, { x: 9.6, y: 1.5, a: 0 });
    go(2);
    Object.assign(L.things[0], { used: true, potions: 1, got });
    for (let i = 0; i < 240; i++) {
      K.updateWalk(16, { loot: k => S.push(k) });
      if (i % 20 === 0) K.paint();
    }
    return S;
  };
  assert.deepEqual(heard({ gold: 20, potions: 0 }), ['gold'], 'broken potions are not shown');
  assert.deepEqual(heard({ gold: 20, potions: 1 }), ['gold', 'potion']);
  assert.deepEqual(heard({ gold: 20, potions: 1, find: 'ring', pic: 'worn_ring' }), ['gold', 'potion', 'find']);
});

test('every find has a picture, and a magic weapon has the shape of what its owner carries', () => {
  for (const k in GEAR) assert.ok(ICON[picOf(k)], k);
  assert.equal(picOf('sword2', { cls: 'fighter', wep: usual('fighter') }), usual('fighter'));
  assert.equal(picOf('ring'), 'worn_ring');
});

test('a click on the chest in the middle of a quiet room leads to it, and it can be opened', () => {
  let n = 0;
  for (let i = 0; i < 40 && n < 3; i++) {
    const L = makeLevel(base + i, 1, { events: {}, notes: {} }),
      t = L.things.find(
        t => t.k === 'chest' && L.rooms.some(R => R.kind === 'quiet' && t.x > R.x && t.x < R.x + 11 && t.y > R.y && t.y < R.y + 10),
      );
    if (!t) continue;
    n++;
    const R = L.rooms.find(R => R.kind === 'quiet'),
      got = [],
      hooks = {
        thing: q => {
          got.push(q);
          q.used = true;
        },
        room() {},
        step() {},
        door() {},
      };
    const D = K.dress(L),
      free = (x, y) => D.roomAt[y * D.w + x] === L.rooms.indexOf(R) && !D.block[y * D.w + x] && !D.shapes[y * D.w + x]?.length,
      [a, b] =
        [
          [2, 0],
          [-2, 0],
          [0, 2],
          [0, -2],
        ].find(([a, b]) => free(t.x + a, t.y + b) && free(t.x + a / 2, t.y + b / 2)) || [];
    if (a === undefined) {
      n--;
      continue;
    }
    // One of these places in the picture is the chest, however the light and the floor lie.
    for (let y = 115; y < 210 && !got.length; y += 6) {
      K.enterWalk(L, { x: t.x + a + 0.5 + b * 0.15, y: t.y + b + 0.5 + a * 0.15, a: Math.atan2(-b, -a) });
      K.updateWalk(16, hooks);
      K.drawWalk();
      K.walkPointer('down', 240, y);
      K.walkPointer('up', 240, y);
      for (let k = 0; k < 60 && !got.length; k++) K.updateWalk(33, hooks);
    }
    assert.equal(got[0]?.id, t.id, 'seed ' + (base + i));
  }
  assert.ok(n > 1);
});

test('the thirty-one children stay thirty-one, also when the last bed stands at the other wall', () => {
  for (let i = 0; i < 12; i++) assert.equal(K.dress(makeLevel(i, 2, { events: ['beds'], notes: [] })).kids.length, 31, `level ${i}`);
});

test('there is a child in each of the thirty-one beds, and the party can walk from the door to the middle of the room', () => {
  for (let i = 0; i < 12; i++)
    assert.equal(K.dress(makeLevel(base + i, 2, { events: ['beds'], notes: [] })).kids.length, 31, 'whichever way the last bed stands');
  const L = makeLevel(base, 2, { events: ['beds'], notes: [] }),
    t = L.things.find(t => t.event === 'beds'),
    R = L.rooms.find(R => R.name === 'The Choir School'),
    D = K.dress(L),
    d = R.doors[0];
  assert.equal(D.kids.length, 31);
  assert.equal(new Set(D.kids.map(q => [q.x, q.y].join())).size, 31);
  assert.ok(K.route(D, R.x + d.at[0] + 0.5, R.y + d.at[1] + 0.5, t.x + 0.5, t.y + 0.5));
  assert.ok(
    D.kids.every(q => D.shapes[q.i]?.length),
    'nobody walks through a bed',
  );
  const got = [],
    hooks = { thing: q => got.push(q.id) },
    side = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].find(([a, b]) => !D.shapes[(t.y + b) * D.w + t.x + a]);
  K.enterWalk(L, { x: t.x + side[0] * 1.4 + 0.5, y: t.y + side[1] * 1.4 + 0.5, a: Math.atan2(-side[1], -side[0]) });
  K.drawWalk();
  press('KeyW', 60, hooks);
  assert.equal(got[0], t.id);
  t.used = true;
  K.drawWalk();
});

test('a party that was saved where shelves stand now is put beside them', () => {
  for (let seed = 1, n = 0; n < 3; seed++) {
    const L = makeLevel(seed, 1),
      R = L.rooms.find(q => q.name === 'The Old Storeroom');
    if (!R) continue;
    n++;
    K.enterWalk(L, L.start);
    const D = K.dress(L),
      at = Object.keys(D.outfits[L.rooms.indexOf(R)].props)[0].split(',').map(Number);
    K.enterWalk(L, { x: R.x + at[0] + 0.5, y: R.y + at[1] + 0.5, a: 0 });
    const p = K.walkPos(),
      here = [Math.floor(p.x) - R.x, Math.floor(p.y) - R.y];
    assert.equal(D.outfits[L.rooms.indexOf(R)].props[here], undefined);
    assert.ok(Math.hypot(here[0] - at[0], here[1] - at[1]) < 4);
    assert.equal(D.shapes[Math.floor(p.y) * D.w + Math.floor(p.x)], undefined);
  }
});

test('the two halves of a cold hearth meet without a wall between them, on whichever side of the room they stand', () => {
  const sides = new Set();
  for (let seed = 1; seed < 80; seed++) {
    const L = makeLevel(seed, 5),
      D = K.dress(L);
    for (const own of Object.values(D.outfits)) {
      const H = own.list.filter(t => t.k === 'hearth');
      if (!H.length) continue;
      const R = L.rooms.find(q => D.outfits[L.rooms.indexOf(q)] === own),
        [e, f] = H;
      sides.add(e.d.join());
      // The bed of coals of each half reaches the line where the two squares touch.
      const x = R.x + (e.x + f.x + 1) / 2,
        y = R.y + (e.y + f.y + 1) / 2,
        beds = D.solids.filter(s => s.k === 'box' && s.tex === 'coal' && H.some(h => s.i === (R.y + h.y) * D.w + R.x + h.x));
      assert.equal(beds.length, 2);
      for (const b of beds)
        assert.ok(
          e.x === f.x ? Math.min(Math.abs(b.y0 - y), Math.abs(b.y1 - y)) < 1e-6 : Math.min(Math.abs(b.x0 - x), Math.abs(b.x1 - x)) < 1e-6,
        );
    }
  }
  assert.ok(sides.size > 2);
});
