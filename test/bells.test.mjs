// The small bells of the 3D version, the bonus for going on without resting, and what a turn allows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
const M = await load(),
  { R, dist } = M;
function setup(lvl = 'l2', mode = 'free') {
  const ui = fakeUI(),
    g = new M.Game(ui);
  g.lights = () => {};
  ui.said = [];
  ui.onlog = s => ui.said.push(s);
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls: 'fighter',
      sex: 'f',
      align: 'Lawful Good',
      spec: null,
      ab: { str: 15, dex: 15, con: 14, int: 15, wis: 13, cha: 11 },
      exStr: 50,
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    'standard',
    mode,
  );
  if (lvl) g.enter(lvl);
  return g;
}
const run = (g, s) => {
  for (let t = 0; t < s; t += 0.05) {
    if (g.paused) g.setPause(false);
    g.tick(0.05);
    clock.run(0.05);
  }
};
/** The hero beside the first bell, with nobody else on the level but one enemy that never hits and never falls. */
function beside(g) {
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.traps = [];
  const q = g.bells[0],
    h = g.hero;
  assert.ok(q);
  h.x = q.x + 1;
  h.z = q.z;
  h.maxhp = h.hp = 9999;
  const f = g.spawnFoe({ m: 'zombie', x: q.x - 1, z: q.z + 1, alert: true });
  f.maxhp = f.hp = 9999;
  f.target = h;
  return { q, h, f };
}
test('bells hang in the Ossuary and the Foundry only, in the open, and nobody is shut out by one', () => {
  for (const [l, n] of [
    ['l1', 0],
    ['l2', 2],
    ['l3', 0],
    ['l4', 0],
    ['l5', 3],
  ])
    for (let i = 0; i < 3; i++) {
      const g = setup(l);
      assert.ok(n ? g.bells.length > 0 && g.bells.length <= n : !g.bells.length, `${g.bells.length} on ${l}`);
      for (const q of g.bells) {
        let round = 0;
        for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && g.world.walkable(q.x + a, q.z + b)) round++;
        assert.equal(round, 8);
        assert.ok(g.world.path(g.hero, { x: q.x + 1, z: q.z })?.length, 'it can be reached');
      }
    }
});
test('a bell tolls every other round of a fight, raises the dead up to a limit, and is silent after three strikes', () => {
  for (const mode of ['free', 'turns']) {
    const g = setup('l2', mode),
      { q, h } = beside(g);
    run(g, 1);
    assert.ok(g.inFight);
    if (mode === 'turns') {
      for (let i = 0; i < 4000 && !(g.risen(q).length > 1); i++) {
        if (g.mover && !g.mover.act) g.endTurn();
        run(g, 0.05);
        for (const f of g.risen(q)) f.hp = 999;
      }
    } else
      for (let i = 0; i < 90; i++) {
        run(g, 0.1);
        for (const f of g.risen(q)) f.hp = 999;
      }
    const up = g.risen(q).length; // They were kept standing, because the hero may strike one down before it is counted.
    assert.ok(up > 1 && up <= 3, `${up} got up in ${mode}`);
    assert.ok(g.risen(q).every(f => f.mk === 'skeleton'));
    g.capture();
    assert.equal(g.levels.l2.foes.filter(f => f.risen).length, up);
    const u = g.uses.find(u => u.bell === q);
    for (let i = 0; i < 6000 && q.b.n > 0; i++) {
      if (g.turns) {
        if (g.mover && !h.act) {
          const n = q.b.n;
          if (g.turns.acted) {
            assert.equal(g.strikeBell(h, q), false, 'one strike in a turn');
            assert.equal(q.b.n, n);
            g.endTurn();
          } else g.strikeBell(h, q);
        }
      } else if (!h.act && !h.order) g.give(h, { k: 'use', o: u });
      run(g, 0.05);
    }
    assert.equal(q.b.n, 0, mode);
    assert.equal(g.risen(q).length, 0, 'they lie down again');
    assert.ok(u.gone());
    const n = g.foes.length;
    run(g, 8);
    assert.equal(g.foes.length, n, 'nobody gets up any more');
    g.enter('l1');
    g.enter('l2');
    assert.equal(g.bells[0].b.n, 0, 'and it stays silent');
  }
});
test('outside a fight a bell is quiet, the death of the abbot silences all of them, and levels from before keep none', () => {
  const g = setup('l5');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  const n = g.bells.length;
  assert.ok(n);
  g.hero.x = g.bells[0].x + 1;
  g.hero.z = g.bells[0].z;
  run(g, 6);
  assert.equal(g.foes.length, 0);
  g.quietAll();
  assert.ok(g.bells.every(q => q.b.n === 0));
  const old = setup(null);
  old.levels.l2 = { seed: 5, props: {}, v: 7, foes: [] };
  old.enter('l2');
  assert.equal(old.bells.length, 0);
});
test('every fight without a rest makes enemies worth more, up to a quarter, and a night takes it away', () => {
  const g = setup('l2');
  beside(g);
  g.foes[0].dispose();
  g.foes = [];
  const worth = () => {
    const f = g.spawnFoe({ m: 'zombie', x: g.hero.x + 1, z: g.hero.z, alert: true }),
      x = g.hero.ch.xp;
    g.inFight = false;
    run(g, 0.3);
    f.hp = 1;
    g.hero.ch.xp = x;
    g.damage(f, 5, { src: g.hero });
    const got = g.hero.ch.xp - x;
    run(g, 0.3);
    return got;
  };
  const L = Array.from({ length: 8 }, worth);
  assert.ok(L[5] > L[0] * 1.2 && L[5] < L[0] * 1.3, L.join());
  assert.equal(L[7], L[5]);
  assert.equal(g.unrested(), 0.25);
  g.night();
  assert.equal(g.unrested(), 0);
});
test('smashing a barrel takes the action of a turn', () => {
  const g = setup('l1', 'turns'),
    D = g.world.dyn.find(D => ['barrel', 'crate', 'urn'].includes(D.kind)),
    u = g.uses.find(u => u.d === D),
    h = g.hero;
  assert.ok(u);
  g.turns = { cur: h, phase: 'act', acted: 1, swings: 0, order: [], n: 1, t0: 0 };
  u.act(u, h);
  assert.equal(h.act, null);
  g.turns.acted = 0;
  u.act(u, h);
  assert.ok(h.act);
  assert.equal(g.turns.acted, 1);
});
