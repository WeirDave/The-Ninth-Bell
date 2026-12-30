// The halls on a screen that is touched. draw.js asks once, as it is loaded, whether there is a finger, so this needs a file of its own.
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
globalThis.matchMedia = () => ({ matches: true });
globalThis.ImageData = class {
  constructor(w, h) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }
};
const T = await import('../pixel/touch.js'),
  { barAt, MOVE_AT } = await import('../pixel/draw.js');
const K = await import('../pixel/walk.js'),
  M = await import('../pixel/map.js'),
  { makeLevel } = await import('../pixel/dungeon.js');

test('a finger can jump, with a button on the right, and a finger that stays there does not jump again', () => {
  K.enterWalk(makeLevel(5, 1));
  K.drawWalk();
  const top = () => {
    let h = 0;
    for (let i = 0; i < 60; i++) {
      K.updateWalk(16);
      h = Math.max(h, K.walkUp());
    }
    return h;
  };
  assert.ok(K.walkPointer('down', 452, 186));
  assert.ok(top() > 0.2);
  assert.equal(top(), 0);
  K.walkPointer('up', 452, 186);
  assert.equal(top(), 0);
});
test('one thumb walks while the other looks round or jumps', () => {
  K.enterWalk(makeLevel(5, 1));
  K.drawWalk();
  const go = n => {
      for (let i = 0; i < n; i++) K.updateWalk(16);
    },
    a = K.walkPos();
  K.walkPointer('down', 62, 160, 1);
  go(20);
  const b = K.walkPos();
  assert.ok(Math.hypot(b.x - a.x, b.y - a.y) > 0.05, 'it walks');
  K.walkPointer('down', 300, 80, 2);
  K.walkPointer('move', 360, 80, 2);
  go(20);
  const c = K.walkPos();
  assert.ok(Math.abs(c.a - b.a) > 0.1, 'it turns');
  assert.ok(Math.hypot(c.x - b.x, c.y - b.y) > 0.05, 'and still walks');
  K.walkPointer('up', 360, 80, 2);
  K.walkPointer('down', 452, 186, 3);
  go(8);
  assert.ok(K.walkUp() > 0.1);
  K.walkPointer('up', 452, 186, 3);
  K.walkPointer('up', 62, 160, 1);
  go(80);
  const d = K.walkPos();
  go(20);
  const e = K.walkPos();
  assert.ok(Math.hypot(d.x - e.x, d.y - e.y) < 0.01, 'it stands when the finger is lifted');
});
test('the stick goes as fast as it is pushed, turns to the side, walks back, and rests in its middle', () => {
  const go = (x, y, n = 40) => {
    K.enterWalk(makeLevel(5, 1));
    K.drawWalk();
    const a = K.walkPos();
    K.walkPointer('down', 60, 172, 1);
    K.walkPointer('move', x, y, 1);
    for (let i = 0; i < n; i++) K.updateWalk(16);
    const b = K.walkPos();
    K.walkPointer('up', x, y, 1);
    const dx = b.x - a.x,
      dy = b.y - a.y;
    return { on: dx * Math.cos(a.a) + dy * Math.sin(a.a), far: Math.hypot(dx, dy), turned: Math.sin(b.a - a.a) };
  };
  const full = go(60, 130, 20),
    half = go(60, 152, 20);
  assert.ok(full.on > 0.3, JSON.stringify(full));
  assert.ok(half.on > 0.05 && half.on < full.on * 0.75, JSON.stringify({ full, half }));
  assert.ok(Math.abs(full.turned) < 0.01, JSON.stringify(full));
  const rests = go(63, 169);
  // The angle is given in thousandths.
  assert.ok(rests.far < 1e-9 && Math.abs(rests.turned) < 0.001);
  const right = go(100, 172),
    left = go(20, 172);
  assert.ok(right.turned > 0.3 && left.turned < -0.3);
  assert.ok(right.far < 0.01 && left.far < 0.01, 'it turns on the spot');
  assert.ok(Math.abs(go(68, 130).turned) < 0.1, 'a thumb that is not quite straight hardly turns');
});
test('two fingers make the large map larger, one moves it, and only a tap sends the party', () => {
  const L = makeLevel(5, 1);
  L.cells.forEach((r, y) => [...r].forEach((c, x) => c !== '#' && ((L.seen ||= {})[x + ',' + y] = 1)));
  for (const t of L.things) t.used = true;
  K.enterWalk(L);
  K.openMap();
  K.drawWalk();
  const lift = (x, y, id) => K.walkPointer('up', x, y, id);
  // A swipe over the whole level does nothing.
  K.walkPointer('down', 280, 120, 1);
  K.walkPointer('move', 330, 120, 1);
  lift(330, 120, 1);
  assert.ok(K.mapShown());
  const was = M.plot(L, K.mapOf(L));
  K.walkPointer('down', 260, 120, 1);
  K.walkPointer('down', 300, 120, 2);
  K.walkPointer('move', 220, 120, 1);
  K.walkPointer('move', 340, 120, 2);
  assert.ok(Math.abs(M.enlarged() - 3) < 1e-9);
  const p = M.onMap(280, 120);
  assert.ok(Math.hypot(p[0] - 280, p[1] - 120) < 1e-9, 'what was between the fingers stays there');
  // The finger that is left moves it, and is no tap.
  lift(340, 120, 2);
  K.walkPointer('move', 230, 125, 1);
  const q = M.onMap(290, 125);
  assert.ok(Math.hypot(q[0] - 280, q[1] - 120) < 1e-9);
  lift(230, 125, 1);
  assert.ok(K.mapShown());
  assert.deepEqual([was.k, was.ox], [M.plot(L, K.mapOf(L)).k, M.plot(L, K.mapOf(L)).ox]);
  assert.equal(K.mapWay(60, 120), null, 'the key is no place');
  assert.ok(K.mapShown());
  // Every square that is seen can be hit, exactly.
  let n = 0;
  for (let y = 40.3; y < 215; y += 7)
    for (let x = 140.3; x < 450; x += 7) {
      const [a, b] = M.onMap(x, y),
        X = Math.floor((a - was.ox) / was.k),
        Y = Math.floor((b - was.oy) / was.k),
        to = K.mapWay(x, y);
      if (!to || to.S || L.cells[Y]?.[X] !== '.' || M.signAt(was, a, b)) continue;
      n++;
      assert.deepEqual([to.x, to.y], [X, Y], JSON.stringify([(a - was.ox) / was.k, (b - was.oy) / was.k, L.cells[Y][X]]));
      if (n > 1) continue;
      K.walkPointer('down', x, y, 3);
      assert.ok(K.mapShown(), 'not before it is lifted');
      lift(x, y, 3);
      assert.ok(!K.mapShown());
      K.openMap();
      const me = K.walkPos();
      assert.ok(M.enlarged() > 2.9, 'it stays as large');
      M.zoomMap(0.01, 280, 120);
      assert.equal(M.enlarged(), 1);
      K.enterWalk(makeLevel(6, 1));
      K.enterWalk(L, me);
      K.openMap();
      K.walkPointer('down', 260, 120, 1);
      K.walkPointer('down', 300, 120, 2);
      K.walkPointer('move', 220, 120, 1);
      K.walkPointer('move', 340, 120, 2);
      lift(340, 120, 2);
      lift(220, 120, 1);
    }
  assert.ok(n > 5, `${n}`);
  K.walkStop();
});
test('a tap that just misses a button counts, and one that hits something stays where it is', () => {
  const f = () => {},
    hot = [
      { x: 10, y: 10, w: 20, h: 10, fn: f },
      { x: 40, y: 10, w: 20, h: 10, fn: f },
      { x: 100, y: 100, w: 20, h: 20, fn: null },
    ];
  assert.deepEqual(T.meant(hot, { x: 15, y: 25 }), { x: 15, y: 19 });
  assert.deepEqual(T.meant(hot, { x: 38, y: 12 }), { x: 40, y: 12 }, 'the nearer of two');
  assert.deepEqual(T.meant(hot, { x: 15, y: 45 }), { x: 15, y: 45 }, 'too far');
  assert.deepEqual(T.meant(hot, { x: 105, y: 105 }), { x: 105, y: 105 });
  assert.deepEqual(T.meant(hot, { x: 98, y: 105 }), { x: 98, y: 105 }, 'nothing to press there');
});
test('words stay in the view, also when the picture is enlarged', () => {
  const z = T.whole(480, 270);
  assert.equal(T.fitting(z, 240, 120), 240);
  assert.equal(T.fitting(z, 430, 120), 418);
  assert.equal(T.fitting(z, 10, 120), 62);
  assert.equal(T.fitting(z, 100, 900), 452, 'words too long for it can be read from the start');
  // Twice as large and moved to the right: from 200 to 440 is seen.
  assert.equal(T.fitting({ ...z, k: 2, x: -400 }, 430, 100), 388);
  assert.equal(T.fitting({ ...z, k: 2, x: -400 }, 210, 100), 252);
});
test('what is between two fingers stays there, and the edge of the picture never comes into view', () => {
  const z = T.whole(480, 270),
    from = [
      { x: 200, y: 100 },
      { x: 240, y: 100 },
    ],
    to = [
      { x: 190, y: 110 },
      { x: 270, y: 110 },
    ],
    n = T.pinch(z, from, to);
  assert.equal(n.k, 2);
  const p = T.inside(n, { x: 230, y: 110 });
  assert.ok(Math.abs(p.x - 220) < 1e-9 && Math.abs(p.y - 100) < 1e-9);
  for (const [a, b] of [
    [10, 900],
    [900, 10],
  ])
    for (const x of [0, 240, 480]) {
      const q = T.pinch(
        n,
        [
          { x, y: 5 },
          { x: x + a, y: 5 },
        ],
        [
          { x, y: 5 },
          { x: x + b, y: 5 },
        ],
      );
      assert.ok(q.k >= 1 && q.k <= T.MOST);
      assert.ok(q.x <= 0 && q.y <= 0 && q.x >= 480 - 480 * q.k && q.y >= 270 - 270 * q.k);
      if (q.k === 1) assert.deepEqual([Math.abs(q.x), Math.abs(q.y)], [0, 0]);
    }
  const w = T.upon(T.whole(480, 227), 1.8, { x: 240, y: 60 });
  for (let i = 0; i < 400; i++) if (T.follow(w, { x: 400, y: 180 }, 0.1)) break;
  const X = 400 * w.k + w.x,
    Y = 180 * w.k + w.y;
  assert.ok(X > 0 && X < 480 && Y > 0 && Y < 227, 'whoever has the turn is in sight');
});
test('two rows of actions are large enough for a finger, and none lies over another button', () => {
  for (let n = 9; n <= 15; n++) {
    const B = barAt(n),
      hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    assert.equal(new Set(B.map(b => b.key)).size, n);
    B.forEach((b, i) => {
      assert.ok(b.w >= 22 && b.h >= 28 && b.x + b.w <= 416 && b.y + b.h <= 270, n + '');
      assert.ok(!hit(b, MOVE_AT));
      for (const o of B.slice(i + 1)) assert.ok(!hit(b, o));
    });
  }
});
