// Walking to a place that was clicked on the large map. draw.js asks for a document as soon as it is loaded, so a stand-in that draws nothing is put there first.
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
  { makeLevel } = await import('../pixel/dungeon.js'),
  { fit, plot, been, namesOn, PANE, signAt, markOf, SHEET, ASIDE, CROSS, HALF } = await import('../pixel/map.js');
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

/** Opens the large map and clicks the middle of a square on it. */
const clickMap = (L, x, y) => {
  K.openMap();
  K.drawWalk();
  const { k, ox, oy } = fit(K.mapOf(L).cells),
    p = [ox + (x + 0.5) * k, oy + (y + 0.5) * k];
  assert.ok(K.walkPointer('down', ...p));
  K.walkPointer('up', ...p);
  assert.ok(!K.mapShown());
};
const seeAll = L => {
  L.cells.forEach((r, y) => [...r].forEach((c, x) => c !== '#' && (L.seen[x + ',' + y] = 1)));
  return L;
};
test('a click on the large map walks the party there through squares that have been seen, and a key stops it', () => {
  const L = seeAll(small());
  K.enterWalk(L);
  clickMap(L, 26, 20);
  // The second half of a double click changes nothing.
  K.walkPointer('down', 240, 190);
  K.walkPointer('up', 240, 190);
  go(700);
  const p = K.walkPos();
  assert.ok(Math.hypot(p.x - 26.5, p.y - 20.5) < 0.4, JSON.stringify(p));
  clickMap(L, 3, 14);
  go(60);
  press('KeyA', 5);
  go(30);
  const q = K.walkPos();
  go(100);
  assert.deepEqual(K.walkPos(), q);
  // Between here and there nobody has been: the click only closes the map.
  const M = small();
  K.enterWalk(M);
  M.seen = { '3,14': 1, '4,14': 1, '26,20': 1 };
  const was = K.walkPos();
  clickMap(M, 26, 20);
  go(60);
  assert.deepEqual(K.walkPos(), was);
});

test('from the large map the party goes to what stands there, looks at it, and leaves it to the player to use it', () => {
  const L = seeAll(small({ things: [{ id: 'c', k: 'chest', x: 26, y: 21, gold: 5 }] })),
    got = [];
  K.enterWalk(L);
  clickMap(L, 26, 21);
  const hooks = { thing: t => got.push(t.id) };
  go(800, hooks);
  assert.deepEqual(got, []);
  press('KeyF', 5, hooks);
  assert.deepEqual(got, ['c']);
});

test('the way from the large map stops at the door of a room with enemies, and what was left alone does not ask again', () => {
  const L = seeAll(small({ things: [{ id: 'e', k: 'event', event: 'dice', x: 15, y: 14 }] })),
    got = [],
    hooks = { thing: t => got.push(t.id), stop: R => got.push(R.id) };
  K.enterWalk(L);
  clickMap(L, 25, 14);
  go(700, hooks);
  assert.deepEqual(got, ['e'], 'the first time it is met like on any walk');
  clickMap(L, 25, 14);
  go(500, hooks);
  assert.ok(K.walkPos().x > 24.8);
  clickMap(L, 3, 14);
  go(900, hooks);
  assert.ok(K.walkPos().x < 4.2);
  assert.deepEqual(got, ['e'], 'not again on the way past');
  clickMap(L, 15, 14);
  go(500, hooks);
  assert.deepEqual(got, ['e', 'e'], 'but whoever is sent to it gets it');
  clickMap(L, 8, 8);
  for (let i = 0; i < 700 && got.length < 3; i++) go(1, hooks);
  assert.equal(got[2], 'r1');
  assert.ok(K.walkPos().y > 12);
});

test('in generated levels the party gets from the start to everything on the large map', () => {
  for (const depth of [1, 3, 5]) {
    const L = seeAll(makeLevel(base + depth, depth));
    for (const R of L.rooms) R.cleared = true;
    // A way that goes past a door is not the matter here, and what is used up starts nothing.
    for (const t of L.things) if (!['up', 'down', 'chest', 'lantern'].includes(t.k)) t.used = true;
    K.enterWalk(L);
    for (const t of L.things.filter(t => ['up', 'down', 'lantern', 'chest'].includes(t.k) && !t.room && !t.hidden)) {
      const from = K.walkPos();
      const spot = fit(K.mapOf(L).cells),
        to = K.mapWay(spot.ox + (t.x + 0.5) * spot.k, spot.oy + (t.y + 0.5) * spot.k);
      // Behind a hidden door that is still locked nothing can be reached.
      if (!to) continue;
      clickMap(L, t.x, t.y);
      go(400 + to.way.length * 25);
      const p = K.walkPos();
      assert.ok(Math.hypot(p.x - to.x - 0.5, p.y - to.y - 0.5) < 1.2, JSON.stringify({ depth, t, from, p, to: [to.x, to.y] }));
    }
  }
});

test('on the large map no sign lies on another, on the mark of a room or off the sheet, and what is used up has none', () => {
  let signs = 0;
  for (let i = 0; i < 40; i++) {
    const L = seeAll(makeLevel(base + i * 3, 1 + (i % 5)));
    for (const t of L.things) if (t.hidden) t.found = true;
    L.things.forEach((t, n) => (t.used = n % 4 === 0));
    const M = K.mapOf(L),
      at = plot(L, M);
    assert.ok(!at.signs.some(s => s.t.used && ['chest', 'note', 'event', 'trap'].includes(s.t.k)));
    at.signs.forEach((s, n) => {
      signs++;
      const say = JSON.stringify({ i, k: s.t.k, x: s.x, y: s.y });
      assert.ok(markOf(s.t), say);
      assert.ok(
        s.x - HALF > SHEET.x + ASIDE && s.x + HALF < SHEET.x + SHEET.w && s.y - HALF > SHEET.y && s.y + HALF < SHEET.y + SHEET.h,
        say,
      );
      assert.ok(s.x + HALF < CROSS.x || s.y - HALF > CROSS.y + CROSS.h, say);
      for (const o of at.signs.slice(n + 1))
        assert.ok(Math.abs(o.x - s.x) >= HALF * 2 || Math.abs(o.y - s.y) >= HALF * 2, say + ' and ' + o.t.k);
      for (const r of M.rooms.filter(r => r.pack?.length)) {
        const [x, y] = at.roomSpot(r);
        assert.ok(Math.abs(x - s.x) >= HALF * 2 || Math.abs(y - s.y) >= HALF * 2, say + ' and ' + r.kind);
      }
      assert.equal(signAt(at, s.x, s.y), s);
    });
  }
  assert.ok(signs > 200, `${signs}`);
});

test('the mark of a room lies on its floor, whatever its shape, and makes way for the party', () => {
  for (let i = 0; i < 20; i++) {
    const L = seeAll(makeLevel(base + i * 3, 1 + (i % 5))),
      at = plot(L, K.mapOf(L)),
      on = ([x, y]) => L.cells[Math.floor((y - at.oy) / at.k)][Math.floor((x - at.ox) / at.k)] === 'r';
    for (const r of L.rooms.filter(r => r.pack?.length)) {
      const p = at.roomSpot(r),
        me = { x: (p[0] - at.ox) / at.k, y: (p[1] - at.oy) / at.k },
        q = at.roomSpot(r, me);
      assert.ok(on(p) && on(q), r.name);
      assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) > 6, r.name + ' ' + [p, q]);
    }
  }
});

test('a click on a sign that lies beside its hall leads to what it stands for', () => {
  const L = seeAll(small({ things: [{ id: 'c', k: 'chest', x: 20, y: 14, gold: 5 }] }));
  K.enterWalk(L);
  const s = plot(L, K.mapOf(L)).signs[0];
  assert.ok(Math.hypot(s.x - s.ax, s.y - s.ay) > HALF, 'it does not cover the hall');
  assert.equal(K.mapWay(s.x + 6, s.y + 6).S.t.id, 'c');
});

test('a room has its name on the map once the party has been in it, and not after a look through the door', () => {
  const L = small(),
    names = () => {
      const M = K.mapOf(L);
      return namesOn(L, M, plot(L, M), [], 1).map(n => n.L.join(' '));
    };
  for (let x = 2; x < 27; x++) L.seen[x + ',14'] = 1;
  for (let y = 5; y < 14; y++) for (let x = 6; x < 11; x++) L.seen[x + ',' + y] = 1;
  assert.deepEqual(names(), []);
  for (let y = 2; y < 12; y++) for (let x = 4; x < 15; x++) L.seen[x + ',' + y] = 1;
  assert.deepEqual(names(), ['A room']);
});
test('on every level all names are on the sheet, near their rooms, and none runs into another, however large the map is', () => {
  for (let d = 1; d <= 6; d++) {
    const L = makeLevel(base + d, d);
    L.seen = {};
    L.cells.forEach((c, y) => [...c].forEach((q, x) => q !== '#' && (L.seen[x + ',' + y] = 1)));
    const M = K.mapOf(L),
      known = new Set(M.cells.map(c => c.x + ',' + c.y)),
      at = plot(L, M);
    for (const k of [1, 1.5, 2, 5]) {
      const N = namesOn(L, M, at, [], k);
      assert.equal(N.length, M.rooms.filter(r => r.name && been(L, r, known)).length);
      assert.ok(N.length > 3);
      N.forEach((a, i) => {
        assert.ok(
          a.x - a.w / 2 >= PANE.x && a.x + a.w / 2 <= PANE.x + PANE.w && a.y - a.h / 2 >= PANE.y && a.y + a.h / 2 <= PANE.y + PANE.h,
        );
        for (const b of N.slice(i + 1))
          assert.ok(
            Math.abs(a.x - b.x) > (a.w + b.w) / 2 - 1 || Math.abs(a.y - b.y) > (a.h + b.h) / 2 - 1,
            `level ${d}, ${k} times as large: ${a.L} and ${b.L}`,
          );
      });
    }
  }
});
