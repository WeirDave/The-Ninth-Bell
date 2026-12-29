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
  { fit } = await import('../pixel/map.js');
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
