// Checks that everything that matters can be reached, over many seeds: node test/reach.mjs <from> <count>
import { generate } from '../src/dungeon.js';
import { DIFF } from '../src/data.js';
const [from, n] = process.argv.slice(2).map(Number);
const bad = {};
let tot = 0;
for (const l of ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'town'])
  for (let s = from; s < from + n; s++) {
    const m = generate(l, s * 7717 + 13, DIFF.standard);
    tot++;
    const ok = (x, z) => m.walk(x, z) && !m.block[m.i(x, z)];
    const S = m.start.map(Math.floor),
      seen = new Set([m.i(...S)]),
      q = [S];
    while (q.length) {
      const [x, z] = q.pop();
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const X = x + a,
          Z = z + b,
          k = m.i(X, Z);
        if (!seen.has(k) && ok(X, Z)) {
          seen.add(k);
          q.push([X, Z]);
        }
      }
    }
    const near = (x, z, r) => {
      x = Math.floor(x);
      z = Math.floor(z);
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (seen.has(m.i(x + a, z + b))) return true;
      return false;
    };
    const fail = w => {
      (bad[l + ' ' + w] ||= []).push(s);
    };
    for (const p of m.props)
      if (
        ['reliquary', 'ore', 'chest', 'sarcophagus', 'stairsDown', 'stairsUp', 'lantern', 'lectern', 'wheel'].includes(p.k) &&
        !p.deep &&
        !(p.cells || [[p.x, p.z]]).some(([x, z]) => near(x, z, 1))
      )
        fail(p.k + (p.give ? ':' + p.give : ''));
    for (const p of m.npcs) if (!near(p.x, p.z, 1)) fail('npc ' + p.id);
    for (const p of m.spawns) if (!near(p.x, p.z, 0)) fail('foe ' + (p.boss || p.unique || p.drop ? p.m + '!' : ''));
  }
console.log(tot, 'levels', JSON.stringify(Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, [v.length, ...v.slice(0, 4)]]))));
