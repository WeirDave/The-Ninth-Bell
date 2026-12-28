import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, bfs } from '../src/dungeon.js';
import { dress, DRESS, CRYPT } from '../src/crypt.js';
const seeds = Array.from({ length: 40 }, (_, i) => i * 977 + 5),
  maps = seeds.map(s => generate('l1', s)),
  inside = (o, p) => p.x >= o.x && p.x < o.x + o.w && p.z >= o.z && p.z < o.z + o.h;
test('every room of the Undercroft has a purpose and is furnished', () => {
  for (const m of maps)
    for (const o of m.rooms) {
      assert.ok(o.use, 'no purpose');
      if (o.use !== 'cistern') assert.ok(m.props.filter(p => inside(o, p) && p.k !== 'torch').length >= 2, 'bare ' + o.use);
    }
});
test('the hall of shelves and the embalming room appear in most Undercrofts', () => {
  for (const k of ['urnrack', 'slab']) assert.ok(maps.filter(m => m.props.some(p => p.k === k)).length >= maps.length * 0.7, k);
});
test('no room has an urn in each corner', () => {
  for (const m of maps)
    for (const o of m.rooms) {
      const c = [
        [o.x, o.z],
        [o.x + o.w - 1, o.z],
        [o.x, o.z + o.h - 1],
        [o.x + o.w - 1, o.z + o.h - 1],
      ].filter(([x, z]) => m.props.some(p => p.k === 'urn' && Math.floor(p.x) === x && Math.floor(p.z) === z));
      assert.ok(c.length < 3);
    }
});
test('furniture never closes a door, a chest or part of a room', () => {
  for (const m of maps) {
    const D = bfs(m, ...m.start),
      ok = (x, z) => D[m.i(x, z)] >= 0;
    for (const d of m.doors) for (const [x, z] of d.cells) assert.ok(ok(x, z), 'door');
    for (const p of m.props)
      if (['chest', 'reliquary', 'lectern'].includes(p.k) && !p.deep) {
        const x = Math.floor(p.x),
          z = Math.floor(p.z);
        assert.ok(
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].some(([a, b]) => ok(x + a, z + b)),
          p.k,
        );
      }
    for (const o of m.rooms)
      if (o.use !== 'cistern')
        for (let z = o.z; z < o.z + o.h; z++)
          for (let x = o.x; x < o.x + o.w; x++) if (m.walk(x, z)) assert.ok(ok(x, z), `${o.use} ${x},${z}`);
  }
});
test('burial walls are cut only into solid rock, for new and old layouts', () => {
  for (const v of [1, 2, 3])
    for (const s of seeds.slice(0, 12)) {
      const m = generate('l1', s, {}, v),
        d = dress(m);
      assert.ok(d.skip.size > 20);
      for (const p of d.props) assert.ok(DRESS[p.k], p.k);
      for (const k of d.skip) {
        const [x, z, a, b] = k.split(',').map(Number);
        assert.equal(m.g(x, z), 0);
        assert.equal(m.g(x - a, z - b), 0);
        assert.notEqual(m.g(x + a, z + b), 0);
      }
    }
});
test('the walls look the same every time a level is opened', () => {
  const f = () => {
    const d = dress(generate('l1', 77));
    return JSON.stringify([[...d.skip], d.props]);
  };
  assert.equal(f(), f());
});
test('every piece draws without an invalid number', () => {
  for (const T of [DRESS, CRYPT])
    for (const k in T)
      for (let v = 0; v < 4; v++)
        T[k](
          (g, m, c) => {
            assert.ok(g?.attributes?.position && c, k);
            assert.ok(m.elements.every(Number.isFinite), k);
          },
          { x: 9.5 + v, z: 4.5, v, w: 2 },
          'crypt',
          'crypt',
        );
});
