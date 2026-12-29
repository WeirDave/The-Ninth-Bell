import { load, fakeUI, clock } from './sim/load.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { generate, bfs } from '../src/dungeon.js';
import { NPCS } from '../src/story.js';
import { BUILD } from '../src/town.js';
const m = generate('town', 1),
  D = bfs(m, ...m.start),
  at = (x, z) => D[m.i(Math.floor(x), Math.floor(z))];
test('everyone in Vessen can be reached, and nobody stands inside a wall', () => {
  for (const n of m.npcs) {
    assert.ok(NPCS[n.id], n.id);
    assert.ok(m.walk(Math.floor(n.x), Math.floor(n.z)), `${n.id} is standing in something`);
    assert.ok(at(n.x, n.z) >= 0, `${n.id} cannot be reached`);
  }
});
test('the abbey door, the inn and the lantern can be reached', () => {
  const near = (x, z, r) => {
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (at(x + a, z + b) >= 0) return true;
    return false;
  };
  for (const k of ['abbeydoor', 'innbed', 'lantern']) {
    const p = m.props.find(q => q.k === k);
    assert.ok(near(p.x, p.z, 2), k);
  }
  assert.ok(at(...m.exit) >= 0);
});
test('there is no way out of the town except through the abbey', () => {
  for (let i = 0; i < m.w; i++)
    for (const [x, z] of [
      [1, i],
      [m.w - 2, i],
      [i, m.h - 2],
      [i, 1],
    ])
      assert.ok(!(D[m.i(x, z)] >= 0), `${x},${z}`);
});
test('no two buildings overlap', () => {
  const own = new Map();
  for (const p of m.props)
    if (p.cells && ['house', 'inn', 'forge', 'school', 'infirmary', 'mill', 'ruin', 'abbey', 'gatehouse'].includes(p.k))
      for (const c of p.cells) {
        const k = c.join();
        assert.ok(!own.has(k), `${p.k} and ${own.get(k)} at ${k}`);
        own.set(k, p.k);
      }
});
test('every part of every building has a real shape', () => {
  for (const p of m.props) {
    const f = BUILD[p.k];
    if (!f) continue;
    let n = 0;
    f(
      (g, M) => {
        n++;
        assert.ok(g.attributes.position.count, p.k);
        for (const e of M.elements) assert.ok(Number.isFinite(e), `${p.k} has a broken part`);
      },
      { v: 0, ...p },
    );
    assert.ok(n, p.k);
    for (const e of p.em || []) assert.ok([e.x, e.y, e.z].every(Number.isFinite), p.k);
  }
});
const M = await load(),
  on = {};
globalThis.addEventListener = (k, f) => {
  on[k] = f;
};
const start = () => {
  const g = new M.Game(fakeUI());
  g.lights = () => {};
  g.start(
    M.R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls: 'fighter',
      sex: 'f',
      align: 'Lawful Good',
      spec: 'sword',
      ab: { str: 15, dex: 13, con: 14, int: 17, wis: 13, cha: 12 },
      exStr: 50,
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    'standard',
  );
  return g;
};
const run = (g, s) => {
  for (let t = 0; t < s; t += 0.05) {
    g.tick(0.05);
    clock.run(0.05);
  }
};
test('the first view of the town plays once, ends by itself and gives the camera back', () => {
  const g = start();
  assert.ok(g.vista > 0);
  run(g, 10);
  assert.equal(g.vista, 0);
  assert.equal(g.cam.fov, 31);
  assert.equal(g.scene.fog.far, g.world.T.fog[1]);
  g.enter('l1');
  g.enter('town');
  assert.ok(!(g.vista > 0));
});
test('any key ends the first view', () => {
  const g = start();
  on.keydown({ key: ' ', target: { tagName: 'BODY' }, preventDefault() {} });
  assert.equal(g.vista, 0);
  assert.ok(!g.paused);
});
test('a save made in the old town opens at a sensible place in the new one', () => {
  const g = start();
  g.levels.town = { seed: 1, props: { 3: 1 }, v: 2, known: 'zzzz' };
  g.enter('town', { x: 18.5, z: 34.5 });
  assert.equal(g.levels.town.v, 3);
  assert.ok(g.world.walkable(g.hero.x, g.hero.z, 0.2));
  assert.ok(Math.hypot(g.hero.x - 36.5, g.hero.z - 44.5) < 2);
  g.enter('town', { x: 60.5, z: 38.5 });
  assert.ok(Math.hypot(g.hero.x - 60.5, g.hero.z - 38.5) < 1.5);
});
test('the mill wheel is frozen into the river and does not turn', () => {
  const g = start();
  const wheel = g.world.group.getObjectByName('millwheel');
  assert.ok(wheel);
  const before = wheel.quaternion.clone();
  for (let i = 0; i < 60; i++) g.world.update(0.1);
  assert.ok(wheel.quaternion.equals(before));
});
