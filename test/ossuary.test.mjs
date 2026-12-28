import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, bfs } from '../src/dungeon.js';
import { dress, DRESS, CRYPT } from '../src/crypt.js';
import { LOOK } from '../src/ossuary.js';
const seeds = Array.from({ length: 40 }, (_, i) => i * 977 + 5),
  maps = seeds.map(s => generate('l2', s)),
  inside = (o, p) => p.x >= o.x && p.x < o.x + o.w && p.z >= o.z && p.z < o.z + o.h;
const has = (m, use, k) => {
  const o = m.rooms.find(q => q.use === use);
  return !o || m.props.some(p => p.k === k && inside(o, p));
};
test('every room of the Ossuary has a purpose and is furnished', () => {
  for (const m of maps)
    for (const o of m.rooms) {
      assert.ok(o.use, 'no purpose');
      assert.ok(m.props.filter(p => inside(o, p) && p.k !== 'torch').length >= 2, 'bare ' + o.use);
    }
});
test('the rooms hold what they are named for', () => {
  for (const [use, k] of [
    ['end', 'bonethrone'],
    ['chapel', 'bonealtar'],
    ['boiling', 'cauldron'],
    ['odo', 'linen'],
    ['records', 'desk'],
    ['watch', 'armsrack'],
  ])
    assert.ok(maps.filter(m => has(m, use, k)).length >= maps.length * 0.85, `${use} ${k}`);
});
test('the old guard always has a fire to stand by', () => {
  for (const m of maps) {
    const o = m.rooms.find(q => q.use === 'watch');
    if (o)
      assert.ok(
        m.props.some(p => inside(o, p) && ['brazier', 'torch', 'candles'].includes(p.k)),
        String(m.start),
      );
  }
});
test('furniture never closes a door, a chest or part of a room', () => {
  for (const m of maps) {
    const D = bfs(m, ...m.start),
      ok = (x, z) => D[m.i(x, z)] >= 0;
    for (const d of m.doors) for (const [x, z] of d.cells) assert.ok(ok(x, z), 'door');
    for (const p of m.props)
      if (['chest', 'reliquary', 'lectern', 'sarcophagus'].includes(p.k) && !p.deep) {
        const X = Math.floor(p.x),
          Z = Math.floor(p.z);
        let q = false;
        for (let z = Z - 2; z <= Z + 2; z++) for (let x = X - 2; x <= X + 2; x++) q ||= ok(x, z);
        assert.ok(q, p.k);
      }
    for (const o of m.rooms)
      for (let z = o.z; z < o.z + o.h; z++)
        for (let x = o.x; x < o.x + o.w; x++) if (m.walk(x, z)) assert.ok(ok(x, z), `${o.use} ${x},${z}`);
  }
});
test('bone walls are cut only into solid rock, for new and old layouts', () => {
  for (const v of [1, 2, 3, 4])
    for (const s of seeds.slice(0, 12)) {
      const m = generate('l2', s, {}, v),
        d = dress(m, LOOK);
      assert.ok(d.skip.size > 20);
      assert.equal(d.drips.length, 0);
      for (const p of d.props) assert.ok(DRESS[p.k], p.k);
      for (const k of d.skip) {
        const [x, z, a, b] = k.split(',').map(Number);
        assert.equal(m.g(x, z), 0);
        assert.equal(m.g(x - a, z - b), 0);
        assert.notEqual(m.g(x + a, z + b), 0);
      }
    }
});
test('the bone walls look the same every time the level is opened', () => {
  const f = () => {
    const d = dress(generate('l2', 77), LOOK);
    return JSON.stringify([[...d.skip], d.props]);
  };
  assert.equal(f(), f());
});
test('every bone piece draws without an invalid number', () => {
  for (const T of [DRESS, CRYPT])
    for (const k in T)
      for (let v = 0; v < 6; v++)
        for (const what of ['monk', 'pyramid'])
          T[k](
            (g, m, c) => {
              assert.ok(g?.attributes?.position && c, k);
              assert.ok(m.elements.every(Number.isFinite), k);
            },
            { x: 9.5 + v, z: 4.5, v, w: 2, what },
            'ossuary',
            'ossuary',
          );
});
test('Sister Isaude sits against a bare wall under her tally, in new and old layouts', () => {
  for (const v of [1, 2, 3, 4, 5, 6])
    for (const s of seeds) {
      const m = generate('l2', s, {}, v),
        t = m.tally,
        n = m.npcs.find(q => q.id === 'isaude');
      assert.ok(t, `no place to sit: ${v} ${s}`);
      assert.equal(n.sit, 2);
      assert.equal(Math.floor(n.x), t.x);
      assert.equal(Math.floor(n.z), t.z);
      assert.equal(m.g(t.x - t.dx, t.z - t.dz), 0);
      const D = bfs(m, ...m.start);
      assert.ok(D[m.i(t.x, t.z)] >= 0 && D[m.i(t.x + t.dx, t.z + t.dz)] >= 0);
      const d = dress(m, LOOK);
      assert.equal(d.props.filter(p => p.k === 'daymarks').length, 1);
      assert.ok(!d.skip.has(`${t.x - t.dx},${t.z - t.dz},${t.dx},${t.dz}`), 'the wall is cut away');
    }
});
test('the tally shows thirty-six days', () => {
  let n = 0;
  DRESS.daymarks(() => n++, { x: 5.5, z: 4 });
  assert.equal(n, 36);
});
