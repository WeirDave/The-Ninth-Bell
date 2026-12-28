import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, bfs } from '../src/dungeon.js';
import { NPCS, QUESTS } from '../src/story.js';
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
