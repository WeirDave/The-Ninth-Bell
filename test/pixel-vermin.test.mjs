// The small animal that runs from the torch in the halls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COATS, SHAPES, nobody, seen, stir } from '../pixel/vermin.js';
import { areaOf } from '../pixel/foes.js';

/** A hall of twenty squares that turns a corner at its end, with a side hall that is shut after two. */
const level = (things = []) => ({
  things,
  cells: [
    '######################',
    '#....................#',
    '####################.#',
    '####################.#',
    '####################.#',
    '######################',
  ],
});
const wait = (L, me, s = 40) => {
  for (let i = 0; i < s * 30 && !seen(me.a); i++) stir(1 / 30, L, me);
  return seen(me.a);
};

test('it sits ahead at the foot of a wall, runs when the torch comes, stays in the halls and is gone', () => {
  for (let i = 0; i < 40; i++) {
    const L = level(),
      me = { x: 2.5, y: 1.5, a: 0 };
    nobody();
    const p = wait(L, me);
    assert.ok(p, 'it comes');
    assert.equal(p.k, 'sit');
    assert.ok(p.x > 6 && p.x < 11, `${p.x}`);
    assert.ok(Math.abs(p.y - 1.5) > 0.2 && Math.abs(p.y - 1.5) < 0.4, 'beside the wall');
    let ran = false,
      far = 0;
    for (let n = 0; n < 900; n++) {
      me.x = Math.min(19.5, me.x + 2.7 / 30);
      stir(1 / 30, L, me);
      const q = seen(me.a);
      if (!q) break;
      assert.equal(L.cells[Math.floor(q.y)][Math.floor(q.x)], '.', `in a wall at ${q.x},${q.y}`);
      if (q.k !== 'sit') {
        ran = true;
        assert.ok(q.x >= far - 0.01, 'never back');
        far = q.x;
      }
    }
    assert.ok(ran);
  }
});

test('it runs by itself after a while, and does not sit on anything that lies in the halls', () => {
  const me = { x: 2.5, y: 1.5, a: 0 },
    L = level();
  nobody();
  assert.ok(wait(L, me));
  let n = 0;
  while (seen(0) && n++ < 900) stir(1 / 30, L, me);
  assert.ok(n < 900, 'nobody has to chase it');
  const full = level([4, 5, 6, 7, 8, 9].map(x => ({ x: x + 2, y: 1 })));
  nobody();
  for (let i = 0; i < 1200; i++) {
    stir(1 / 30, full, me);
    assert.ok(!seen(0) || (seen(0).x > 0 && !full.things.some(t => t.x === Math.floor(seen(0).x) && seen(0).k === 'sit')));
  }
});

test('it is not there in a dead end, in a room, or when the party has just arrived', () => {
  nobody();
  assert.equal(seen(0), null);
  assert.equal(wait({ things: [], cells: ['#####', '#...#', '#####'] }, { x: 1.5, y: 1.5, a: 0 }), null);
  nobody();
  assert.equal(wait({ things: [], cells: Array(9).fill('rrrrrrrrrrrr') }, { x: 1.5, y: 1.5, a: 0 }), null);
});

test('every area has a coat of its own, and every letter of the pictures has a colour', () => {
  for (let d = 1; d <= 6; d++) assert.ok(COATS[areaOf(d)]);
  assert.equal(new Set(Object.values(COATS).map(c => c.map.b)).size, 3);
  for (const k in SHAPES) {
    assert.equal(SHAPES[k].length, 2);
    for (const L of SHAPES[k]) {
      assert.equal(new Set(L.map(r => r.length)).size, 1, k);
      for (const c of L.join('')) for (const a in COATS) assert.ok(c === '.' || COATS[a].map[c], `${a} ${k} ${c}`);
    }
  }
});
