import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, bfs } from '../src/dungeon.js';
import { NPCS } from '../src/story.js';
import { NAMED } from '../src/items.js';
for (const id of ['town', 'l1', 'l2', 'l3', 'l4', 'l5', 'l6'])
  test('generates ' + id, () => {
    for (let s = 1; s < (id === 'town' ? 2 : 40); s++) {
      const m = generate(id, s * 1013);
      const D = bfs(m, ...m.start);
      assert.ok(m.walk(...m.start));
      if (m.exit) assert.ok(D[m.i(...m.exit)] >= 0);
      const bad = m.spawns.filter(q => D[m.i(Math.floor(q.x), Math.floor(q.z))] < 0);
      assert.equal(bad.length, 0, id + ' unreachable spawn ' + JSON.stringify(bad[0]) + ' seed ' + s);
      for (const n of m.npcs) assert.ok(NPCS[n.id]);
      for (const p of m.props) if (p.give) assert.ok(NAMED[p.give]);
      if (s === 3) {
        console.log(
          id,
          'spawns',
          m.spawns.length,
          'props',
          m.props.length,
          'doors',
          m.doors.length,
          'secret',
          !!m.secret,
          'vault',
          !!m.vault,
        );
        if (process.env.SHOW)
          for (let z = 0; z < m.h; z++)
            console.log(
              [...Array(m.w).keys()]
                .map(x =>
                  m.spawns.some(q => (q.x | 0) === x && (q.z | 0) === z)
                    ? 'm'
                    : m.start[0] === x && m.start[1] === z
                      ? '@'
                      : m.exit && m.exit[0] === x && m.exit[1] === z
                        ? '>'
                        : m.block[m.i(x, z)]
                          ? 'o'
                          : ' .~:+'[m.g(x, z)],
                )
                .join(''),
            );
      }
    }
  });
test('every dialogue link resolves', () => {
  for (const [id, n] of Object.entries(NPCS))
    for (const [k, v] of Object.entries(n.d))
      for (const o of v.o)
        (assert.ok(o[1] === null || n.d[o[1]] || o[1] === 'shop', `${id}.${k} -> ${o[1]}`),
          assert.ok(!o[2]?.chk || n.d[o[2].fail], `${id}.${k} check has nowhere to go on failure`));
});

test('nobody who stands and waits shuts off a part of a level', () => {
  for (const id of ['l1', 'l2', 'l3', 'l4', 'l5'])
    // Each of these seeds had somebody in the way once; the others are there for good measure.
    for (const seed of [...{ l1: [15873, 31729, 37675], l2: [1008], l3: [32720], l4: [24792], l5: [17855, 64432] }[id], 1013, 2026, 3039]) {
      const m = generate(id, seed),
        size = () => bfs(m, ...m.start).filter(d => d >= 0).length,
        all = size(),
        cells = new Set(m.npcs.map(n => m.i(Math.floor(n.x), Math.floor(n.z))));
      for (const i of cells) m.block[i] = 1;
      const left = size();
      // A cell or two behind somebody in a corner is no loss.
      assert.ok(all - left - cells.size < 12, `${id} ${seed}: ${all - left - cells.size} squares are out of reach`);
    }
});
test('a first level that takes many tries is still made', () => {
  for (const seed of [364186544, 364187707, 364188265, 349790143]) assert.equal(generate('l1', seed, { tough: 1 }).id, 'l1');
});
