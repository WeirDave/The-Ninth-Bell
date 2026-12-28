// The sculpted fighter: every outfit builds cleanly, the feet stay on the floor, and both hands hold a long sword.
import test from 'node:test';
import assert from 'node:assert/strict';
import esbuild from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  out = path.join(os.tmpdir(), `ninthbell-fig-${process.pid}.mjs`);
await esbuild.build({
  stdin: { contents: "export { Rig, charSpec } from './src/models.js'; export { Vector3 } from 'three';", resolveDir: root },
  bundle: true,
  format: 'esm',
  outfile: out,
  logLevel: 'error',
});
const { Rig, charSpec, Vector3 } = await import(pathToFileURL(out).href);
fs.unlinkSync(out);
const make = (e = {}, o = {}) =>
  new Rig(
    charSpec({
      name: 'Ada',
      cls: 'fighter',
      race: 'human',
      sex: 'f',
      look: {},
      equip: Object.fromEntries(
        Object.entries({ main: 'longsword', ...e })
          .filter(([, v]) => v)
          .map(([k, v]) => [k, { base: v }]),
      ),
      ...o,
    }),
  );
test('every armour, helmet, weapon and race makes a sound model', () => {
  const L = [];
  for (const armor of [null, 'leather', 'studded', 'ring', 'scale', 'chain', 'splint', 'plate', 'fieldplate'])
    L.push(make({ armor, off: 'shield', cloak: 'cloak' }));
  for (const helm of ['cap', 'helm', 'greathelm']) L.push(make({ helm }, { sex: 'm' }));
  for (const main of ['dagger', 'battleaxe', 'mace', 'halberd', 'greatsword', 'longbow', 'staff', null]) L.push(make({ main }));
  for (const race of ['elf', 'halfelf', 'dwarf', 'gnome', 'halfling'])
    L.push(make({ armor: 'plate' }, { race, sex: 'm', look: { beard: 1 } }));
  for (const r of L) {
    const g = r.mesh.geometry,
      n = g.attributes.position.count;
    for (const k of ['position', 'normal', 'color', 'aMR', 'skinWeight']) {
      const a = g.attributes[k];
      assert.equal(a.count, n, k);
      assert.ok(a.array.every(Number.isFinite), `${k} of ${JSON.stringify(r.spec.armor)}`);
    }
    assert.ok(g.attributes.skinIndex.array.every(i => i < r.bones.length));
    assert.ok(g.index.count / 3 < 95000, 'not too heavy: ' + g.index.count / 3);
  }
});
test('the feet stay on the floor, and do not slide', () => {
  for (const v of [0, 1.6, 3.2, 4.6]) {
    const r = make({ off: 'shield' }),
      p = new Vector3();
    let z = 0,
      last = null,
      slip = 0,
      n = 0;
    for (let i = 0; i < 400; i++) {
      r.update(1 / 60, { move: v, guard: i > 300 });
      z += v / 60;
      r.group.position.z = z;
      r.group.updateMatrixWorld(true);
      const F = [14, 17].map(b => r.bones[b].getWorldPosition(p).toArray()),
        low = Math.min(F[0][1], F[1][1]);
      assert.ok(low > 0.06 && low < 0.2, `speed ${v}: ankle at ${low}`);
      F.forEach((f, k) => {
        if (last && f[1] < 0.105 && last[k][1] < 0.105 && i > 60 && i < 300) {
          slip += Math.abs(f[2] - last[k][2]);
          n++;
        }
      });
      last = F;
    }
    if (v) assert.ok(n > 10 && slip / n < (v / 60) * 0.15, `speed ${v}: slides ${slip / n} of ${v / 60}`);
  }
});
test('the left hand holds a two-handed sword all through a stroke', () => {
  const r = make({ main: 'greatsword' }),
    a = new Vector3(),
    b = new Vector3();
  for (let i = 0; i < 60; i++) r.update(1 / 60, { move: 0, guard: true, two: true });
  for (const k of ['slash', 'swipe', 'chop', 'thrust'])
    for (const v of [0, 1, 2])
      for (let q = 0; q < 1; q += 0.02) {
        r.update(1 / 60, { move: 0, guard: true, two: true, act: { k, t: q, v } });
        r.group.updateMatrixWorld(true);
        const d = r.hand(true, a).distanceTo(r.hand(false, b));
        assert.ok(d < 0.2, `${k} ${v} at ${q.toFixed(2)}: ${d}`);
      }
});
