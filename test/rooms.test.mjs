// The storeroom, the workshops and the sleeping room of the smiths in the 3D version.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, bfs } from '../src/dungeon.js';
import { dress, DRESS, CRYPT } from '../src/crypt.js';
import { FORGE } from '../src/forge.js';
const seeds = Array.from({ length: 60 }, (_, i) => i * 733 + 11),
  inside = (o, p) => p.x >= o.x && p.x < o.x + o.w && p.z >= o.z && p.z < o.z + o.h,
  has = (m, o) => m.props.filter(p => inside(o, p)).map(p => p.k),
  NEW = ['storeroom', 'workshop', 'closed', 'smithrest'];
test('each of them holds what its name says, and no fire burns in the cold ones', () => {
  const needs = {
      storeroom: ['storeshelf', 'cratestack'],
      workshop: ['coldforge', 'workbench', 'anvil'],
      closed: ['coldforge', 'sheetbench', 'anvil'],
      smithrest: ['bunk', 'longtable'],
    },
    met = {};
  for (const id of ['l1', 'l5'])
    for (const s of seeds) {
      const m = generate(id, s);
      for (const o of m.rooms.filter(q => NEW.includes(q.use))) {
        const L = has(m, o);
        const c = (met[o.use] ||= { n: 0, full: 0 });
        c.n++;
        c.full += needs[o.use].every(k => L.includes(k));
        if (id === 'l5') assert.ok(!L.includes('furnace'), `${o.use}, seed ${s}`);
      }
    }
  assert.ok(met.storeroom.n > 25 && met.smithrest.n === 60 && met.workshop.n + met.closed.n === 60, JSON.stringify(met));
  for (const k of NEW) assert.ok(met[k].full >= met[k].n * 0.95, k + JSON.stringify(met[k]));
});
test('their furniture leaves every door and every free square within reach', () => {
  for (const id of ['l1', 'l5'])
    for (const s of seeds) {
      const m = generate(id, s),
        D = bfs(m, ...m.start);
      for (const d of m.doors) for (const [x, z] of d.cells) assert.ok(D[m.i(x, z)] >= 0, 'door');
      for (const o of m.rooms.filter(q => NEW.includes(q.use)))
        for (let z = o.z; z < o.z + o.h; z++)
          for (let x = o.x; x < o.x + o.w; x++) if (m.walk(x, z)) assert.ok(D[m.i(x, z)] >= 0, `${id} ${s} ${o.use} ${x},${z}`);
    }
});
test('a level from before them stays as it was', () => {
  for (const id of ['l1', 'l5'])
    for (const s of seeds.slice(0, 20)) assert.ok(!generate(id, s, {}, 7).rooms.some(o => NEW.includes(o.use)));
});
test('tools hang on the walls of the workshops, and every piece draws without an invalid number', () => {
  let n = 0;
  for (const s of seeds) n += dress(generate('l5', s), FORGE).props.filter(p => p.k === 'toolrack').length;
  assert.ok(n > 60, String(n));
  for (const [T, L] of [
    [CRYPT, ['storeshelf', 'cratestack', 'sacks', 'coldforge', 'workbench', 'sheetbench', 'watertrough', 'longtable']],
    [DRESS, ['toolrack']],
  ])
    for (const k of L)
      for (let v = 0; v < 6; v++)
        T[k](
          (g, m, c) => {
            assert.ok(g?.attributes?.position && c, k);
            assert.ok(m.elements.every(Number.isFinite), k);
          },
          { x: 9.5 + v, z: 4.5, v, w: 2 },
        );
});
