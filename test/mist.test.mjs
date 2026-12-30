import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { load, fakeUI, clock } from './sim/load.mjs';
import { MIST, MOST, AMOUNT, sheets, perSheet, amount, mistSheet } from '../src/mist.js';
import { THEME } from '../src/world.js';
import { LEVELS } from '../src/data.js';
import { generate, ROCK, VOID } from '../src/dungeon.js';
const M = await load(),
  { R } = M,
  DUNGEON = Object.keys(LEVELS).filter(l => l !== 'town');
const start = () => {
  const g = new M.Game(fakeUI());
  g.lights = () => {};
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls: 'fighter',
      sex: 'f',
      align: 'Lawful Good',
      spec: 'sword',
      ab: { str: 16, dex: 14, con: 15, int: 11, wis: 11, cha: 11 },
      look: {},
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
const all = n => 1 - (1 - n[0]) ** n[1];

test('each of the six levels has air of its own, and the town has none', () => {
  assert.equal(DUNGEON.length, 6);
  for (const l of DUNGEON) assert.ok(MIST[LEVELS[l].theme], l);
  assert.equal(MIST.town, undefined);
});
test('the Drowned Workings are the wettest and thickest, and the Ossuary is nearly clear', () => {
  for (const k in MIST) {
    if (k !== 'cave') {
      assert.ok(MIST.cave.a > MIST[k].a, k);
      assert.ok(THEME.cave.wet > (THEME[k].wet || 0), k);
    }
    if (k !== 'ossuary') assert.ok(MIST.ossuary.a < MIST[k].a, k);
  }
});
test('no setting hides the floor, and High hides as much as Ultra with fewer sheets', () => {
  assert.ok(sheets('high') < sheets('ultra'));
  for (const k in MIST)
    for (const s in AMOUNT) {
      const t = MIST[k].a * AMOUNT[s],
        [h, u] = ['high', 'ultra'].map(q => all([perSheet(t, sheets(q)), sheets(q)]));
      assert.ok(Math.abs(h - u) < 1e-9);
      assert.ok(u <= MOST + 1e-9);
    }
});
test('the mist covers every place that can be walked on, and fades out inside the rock', () => {
  for (const l of DUNGEON) {
    const m = generate(l, 77),
      S = mistSheet(m, MIST[LEVELS[l].theme].bell),
      D = new Map();
    for (let i = 0; i < S.pos.length; i += 3) D.set(S.pos[i] + ',' + S.pos[i + 2], S.den[i]);
    assert.ok(S.pos.every(Number.isFinite) && S.den.every(v => v >= 0 && v <= 1), l);
    assert.equal(S.idx.length % 3, 0);
    assert.ok(S.idx.every(i => i < S.pos.length / 3));
    for (let z = 0; z < m.h; z++)
      for (let x = 0; x < m.w; x++) {
        const c = m.g(x, z),
          d = D.get(x + 0.5 + ',' + (z + 0.5));
        if (c === ROCK) assert.ok(!d, `${l} rock ${x},${z}`);
        else if (c !== VOID) assert.equal(d, 1, `${l} floor ${x},${z}`);
      }
  }
});
test('the setting is Light until it is changed, and an unknown value counts as Light', () => {
  assert.equal(amount({}), 1);
  assert.equal(amount({ mist: 'thick' }), 1);
  assert.equal(amount({ mist: 'off' }), 0);
  assert.match(
    fs
      .readFileSync(new URL('../src/panels.js', import.meta.url), 'utf8')
      .replace(/\s+/g, '')
      .replace(/,(?=[\])])/g, ''),
    /'Mistinthehalls',\[\['Off','off'\],\['Light','light'\],\['Heavy','heavy'\]\],\(\)=>o\.mist\|\|'light'/,
  );
});
test('the mist follows the setting at once, on every level, and leaves nothing behind in town', () => {
  const g = start();
  for (const l of DUNGEON) {
    g.enter(l);
    g.vista = 0;
    delete g.opt.mist;
    run(g, 0.2);
    assert.ok(g.mist.mesh.visible, l);
    const light = g.mist.u.uA.value;
    g.opt.mist = 'heavy';
    run(g, 0.1);
    assert.ok(g.mist.u.uA.value > light, l);
    g.opt.mist = 'off';
    run(g, 0.1);
    assert.equal(g.mist.mesh.visible, false, l);
    assert.ok(
      g.mist.heat.every(h => h.w === 0),
      l,
    );
  }
  delete g.opt.mist;
  g.enter('town');
  run(g, 0.1);
  assert.equal(g.mist.mesh, null);
});
test('the mist opens around the party and over marked traps', () => {
  const g = start();
  g.enter('l1');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.items = [];
  const h = g.hero;
  g.traps = [
    { x: h.x + 0.6, z: h.z, seen: true },
    { x: h.x, z: h.z + 0.6, seen: false },
  ];
  g.mist.update(0.05, g);
  const P = g.mist.u.uP.value.filter(p => p.z > 0),
    at = (x, z) => P.some(p => Math.abs(p.x - x) < 0.01 && Math.abs(p.y - z) < 0.01);
  assert.ok(at(h.x, h.z));
  assert.ok(at(h.x + 0.6, h.z));
  assert.ok(!at(h.x, h.z + 0.6), 'a hidden trap must not show in the mist');
});
test('the Foundry has steam', () => {
  const g = start();
  g.enter('l5');
  assert.ok(g.mist.vents.length > 3);
});
test('the air above a fire does not waver with "Shaking and flashing" off', () => {
  const g = start();
  g.enter('l5');
  g.vista = 0;
  const o = g.world.flames.find(o => o.s >= 1);
  assert.ok(o);
  g.world.sees = () => true;
  Object.assign(g.focus, { x: o.x, z: o.z });
  const bent = () => {
    g.mist.update(0.05, g, 0.05);
    return g.mist.heat.some(h => h.w > 0);
  };
  g.opt.motion = 1;
  assert.ok(bent());
  g.opt.motion = 0;
  assert.ok(!bent());
  g.opt.motion = 1;
  assert.ok(bent());
});
