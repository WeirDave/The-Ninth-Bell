// Turn-based fights, and the rules that characters follow in free-flowing ones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
const M = await load(),
  { R } = M,
  ROUND = 1.7;
function setup(mode = 'turns', cls = 'fighter', rules = 'standard') {
  const ui = fakeUI(),
    g = new M.Game(ui);
  ui.said = [];
  ui.warn = s => ui.said.push(s);
  g.lights = () => {};
  g.opt.auto = { fight: false, hurt: false, done: false, danger: false };
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls,
      sex: 'f',
      align: 'Lawful Good',
      spec: null,
      ab: { str: 15, dex: 13, con: 14, int: 16, wis: 13, cha: 12 },
      exStr: 50,
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    rules,
    mode,
  );
  g.seed = 7;
  g.join('brannoc');
  g.join('wren');
  g.enter('l1');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.traps = [];
  for (const p of g.party) {
    p.refresh = () => {};
    p.hp = p.maxhp = 400;
  }
  return g;
}
const put = (g, m, n = 1, r = 3.4) => {
  const h = g.hero,
    L = [];
  for (let d = r; d < r + 4 && L.length < n; d += 0.8)
    for (let q = 0; q < 6.28 && L.length < n; q += 0.35) {
      const x = h.x + Math.cos(q) * d,
        z = h.z + Math.sin(q) * d;
      if (g.world.walkable(x, z, 0.3) && g.world.clear(h.x, h.z, x, z) && L.every(f => Math.hypot(f.x - x, f.z - z) > 1)) {
        const f = g.spawnFoe({ m, x, z, alert: true });
        f.hp = f.maxhp = 300;
        L.push(f);
      }
    }
  assert.equal(L.length, n);
  return L;
};
const tick = g => {
    g.tick(0.05);
    clock.run(0.05);
  },
  until = (g, f, s = 60) => {
    for (let t = 0; t < s; t += 0.05) {
      if (f()) return true;
      tick(g);
    }
    return false;
  };
const mine = g => until(g, () => g.mover),
  of = (g, a) =>
    until(g, () => {
      if (g.mover === a) return true;
      if (g.mover) g.endTurn();
      return false;
    });

test('a turn-based fight rolls initiative and puts the lowest first', () => {
  const g = setup();
  put(g, 'skeleton', 3);
  assert.ok(until(g, () => g.turns?.n === 1));
  const O = g.turns.order;
  assert.equal(O.length, 6);
  for (let i = 1; i < O.length; i++) assert.ok(O[i - 1].init <= O[i].init);
  for (const o of O) assert.ok(o.roll >= 1 && o.roll <= 10);
});
test('only the one whose turn it is moves, and no further than one move', () => {
  const g = setup();
  put(g, 'zombie', 2, 5);
  for (let k = 0; k < 9; k++) {
    assert.ok(until(g, () => g.turns?.phase === 'act'));
    const c = g.turns.cur,
      rest = [...g.party, ...g.foes].filter(a => a !== c).map(a => [a, a.x, a.z]),
      n = g.turns.stamp;
    if (g.mover) g.handOver();
    let run = 0,
      x = c.x,
      z = c.z;
    const most = g.speed(c) * ROUND + 0.5;
    until(g, () => {
      run += Math.hypot(c.x - x, c.z - z);
      x = c.x;
      z = c.z;
      return !g.turns || g.turns.stamp !== n;
    });
    assert.ok(run <= most + 0.4, `${c.name} went ${run} of ${most}`);
    for (const [a, X, Z] of rest) assert.ok(Math.hypot(a.x - X, a.z - Z) < 1.1, `${a.name} was moved`);
  }
});
test('a character has one action, and is told so when asking for another', () => {
  const g = setup('turns', 'mage');
  put(g, 'zombie');
  assert.ok(of(g, g.hero));
  assert.equal(g.mayAct(g.hero), true);
  g.turns.acted = 1;
  assert.equal(g.mayAct(g.hero, 1), false);
  assert.match(g.ui.said.at(-1), /has already acted/);
  assert.equal(g.mayAct(g.party[1], 1), false);
  assert.match(g.ui.said.at(-1), /It is Ada's turn/);
});
test('a character who has moved can defend, which lasts until their next turn', () => {
  const g = setup(),
    h = g.hero;
  h.refresh = () => {
    h.st = R.derive(h.ch, h.buffs);
  };
  put(g, 'zombie');
  assert.ok(of(g, h));
  const ac = h.ac(),
    n = g.turns.n;
  g.turns.left = 0;
  for (let i = 0; i < 60; i++) tick(g);
  assert.equal(g.mover, h);
  assert.equal(g.defend(), true);
  assert.equal(h.ac(), ac - 4);
  assert.equal(h.st.acShot, ac - 4);
  assert.equal(g.mover, null);
  assert.ok(
    until(g, () => {
      if (g.mover && g.mover !== h) g.endTurn();
      if (g.turns.cur !== h) assert.equal(h.ac(), ac - 4);
      return g.mover === h;
    }),
  );
  assert.ok(g.turns.n > n);
  assert.equal(h.ac(), ac);
  assert.equal(h.buffs.defend, undefined);
  g.turns.acted = 1;
  assert.equal(g.defend(), false);
  assert.match(g.ui.said.at(-1), /has already acted/);
  assert.equal(h.ac(), ac);
});
test('one potion can be drunk in a turn without using the action', () => {
  const g = setup();
  put(g, 'zombie');
  g.pack.push(M.I.mk('potion', { sub: 'heal' }), M.I.mk('potion', { sub: 'heal' }));
  assert.ok(of(g, g.hero));
  g.hero.hp = 50;
  g.quaff();
  assert.ok(g.hero.hp > 50);
  assert.equal(g.turns.acted, 0);
  const hp = g.hero.hp;
  g.quaff();
  assert.equal(g.hero.hp, hp);
  assert.match(g.ui.said.at(-1), /only one potion/);
});
test('ending a turn passes it on, and every enemy gets a turn', () => {
  const g = setup(),
    L = put(g, 'skeleton', 2),
    seen = new Set();
  let last = 0;
  assert.ok(
    until(
      g,
      () => {
        const T = g.turns;
        if (T && T.stamp !== last) {
          last = T.stamp;
          seen.add(T.cur);
        }
        if (g.mover) assert.equal(g.endTurn(), true);
        return T?.n === 3;
      },
      120,
    ),
  );
  for (const a of [...g.party, ...L]) assert.ok(seen.has(a), a.name);
});
test('time spent thinking does not use up a spell or let an enemy act', () => {
  const g = setup();
  const [f] = put(g, 'zombie');
  assert.ok(of(g, g.hero));
  g.hero.buffs.bless = { t: ROUND * 6 };
  const t = g.hero.buffs.bless.t,
    hp = g.party.map(p => p.hp),
    x = f.x;
  for (let i = 0; i < 600; i++) tick(g);
  assert.equal(g.mover, g.hero);
  assert.equal(g.hero.buffs.bless.t, t);
  assert.deepEqual(
    g.party.map(p => p.hp),
    hp,
  );
  assert.equal(f.x, x);
  g.endTurn();
  until(g, () => g.turns.cur !== g.hero);
  assert.ok(Math.abs(g.hero.buffs.bless.t - (t - ROUND)) < 0.01);
});
test('the marked blow of a boss lands on a later turn', () => {
  const g = setup();
  g.set('met_prior', 1);
  g.set('met_founder', 1);
  const [b] = put(g, 'founder');
  b.hp = b.maxhp = 950;
  for (const p of g.party) p.hp = p.maxhp = 9000;
  let q, at;
  assert.ok(
    until(
      g,
      () => {
        if (g.mover) g.endTurn();
        q = g.danger.find(d => d.held);
        return !!q;
      },
      400,
    ),
    'nothing was marked',
  );
  at = g.turns.stamp;
  const by = q.by;
  assert.ok(
    until(
      g,
      () => {
        if (g.mover) g.endTurn();
        return !g.danger.includes(q);
      },
      60,
    ),
  );
  assert.ok(g.turns.stamp >= at + 1);
  assert.equal(g.turns.cur, by);
});
test('turns end with the fight, and the mode cannot be changed before then', () => {
  const g = setup(),
    [f] = put(g, 'rat');
  assert.ok(mine(g));
  assert.equal(g.setMode('free'), false);
  g.kill(f, g.hero);
  assert.ok(until(g, () => !g.fight));
  assert.equal(g.turns, null);
  assert.equal(g.setMode('free'), true);
  assert.equal(g.mode, 'free');
});
test('a free-flowing fight does not stop, and never takes turns', () => {
  const g = setup('free');
  put(g, 'zombie', 2);
  for (let i = 0; i < 200; i++) {
    tick(g);
    assert.equal(g.turns, null);
    assert.equal(g.paused, false);
  }
});
test('characters choose their target by the rule they were given', () => {
  for (const [who, want] of [
    ['weak', 0],
    ['strong', 1],
  ]) {
    const g = setup('free'),
      a = g.party[1],
      L = [...put(g, 'zombie', 2, 4)];
    L[0].hp = 3;
    L[1].M = { ...L[1].M, xp: 900 };
    for (const f of L) {
      f.think = 99;
    }
    a.x = (L[0].x + L[1].x) / 2;
    a.z = (L[0].z + L[1].z) / 2;
    g.setRule(a, 'who', who);
    g.openFight?.();
    a.think = 0;
    g.aiAlly(a, 0.05);
    assert.equal(a.target, L[want], who);
  }
});
test('potions are drunk alone only when the rule says so', () => {
  for (const [rule, n] of [
    ['0', 1],
    ['25', 1],
    ['50', 0],
  ]) {
    const g = setup('free'),
      a = g.party[1];
    put(g, 'zombie');
    g.pack = [M.I.mk('potion', { sub: 'heal' })];
    a.hp = a.maxhp * 0.4;
    g.setRule(a, 'drink', rule);
    g.aiAlly(a, 0.05);
    assert.equal(g.pack.length, n, rule);
  }
});
test('the way of fighting and the rules are saved, and an old save opens turn-based', () => {
  const g = setup('free');
  g.setRule(g.party[1], 'who', 'mine');
  g.setRule(g.party[1], 'where', 'back');
  assert.ok(g.save('1'));
  const s = JSON.parse(localStorage.getItem('ninthbell.1')),
    h = new M.Game(fakeUI());
  h.lights = () => {};
  h.load('1');
  assert.equal(h.mode, 'free');
  assert.equal(h.ruleOf(h.party[1], 'who'), 'mine');
  assert.equal(h.ruleOf(h.party[1], 'where'), 'back');
  delete s.mode;
  localStorage.setItem('ninthbell.1', JSON.stringify(s));
  const o = new M.Game(fakeUI());
  o.lights = () => {};
  o.load('1');
  assert.equal(o.mode, 'turns');
});
test('companions know what their weapons can hurt, and a party that cannot harm shadows does not meet them in the Ossuary', () => {
  const g = setup('free'),
    a = g.party[1],
    i = a.st.weaponItem;
  i.plus = 0;
  i.uniq = null;
  i.props = {};
  const can = m => g.canHurt(a, { M: M.D.MONSTERS[m] });
  assert.equal(can('wight'), false);
  i.props = { silver: 1 };
  assert.equal(can('wight'), true);
  assert.equal(can('shadow'), false);
  i.plus = 1;
  assert.equal(can('shadow'), true);
  g.levelId = 'l2';
  assert.equal(g.fair('shadow'), 'shadow');
  for (const p of g.party) {
    const w = p.st.weaponItem;
    if (w) {
      w.plus = 0;
      w.uniq = null;
      w.props = {};
    }
    p.ch.alt = {};
  }
  assert.equal(g.fair('shadow'), 'ghoul');
  assert.equal(g.fair('zombie'), 'zombie');
});
test('the party can leave a turn-based fight by the stairs', () => {
  const g = setup();
  put(g, 'shadow');
  assert.ok(mine(g));
  g.enter('town');
  assert.equal(g.turns, null);
  assert.equal(g.inFight, false);
});
test('a new weapon can be taken from the pack in the middle of a turn, and the game points it out', () => {
  const g = setup(),
    hints = [];
  g.ui.hint = s => hints.push(s);
  const [f] = put(g, 'shadow');
  assert.ok(of(g, g.hero));
  const w = g.hero.st.weaponItem;
  w.plus = 0;
  w.uniq = null;
  w.props = {};
  const n = M.I.mk('longsword', { plus: 1 });
  n.known = true;
  g.pack.push(n);
  const r = M.rnd.i;
  M.rnd.i = (lo, hi) => hi ?? lo;
  try {
    g.strike(g.hero, f, {});
  } finally {
    M.rnd.i = r;
  }
  assert.equal(f.hp, f.maxhp);
  assert.ok(
    hints.some(s => /already carrying a weapon that can harm it/.test(s)),
    hints.join(),
  );
  g.equip(n, g.hero);
  assert.equal(g.hero.ch.equip.main, n);
  assert.equal(g.mover, g.hero);
});
test('a web and a pool of grease are drawn at full size at once, before the round ends', () => {
  const g = setup('turns', 'mage');
  put(g, 'zombie');
  assert.ok(of(g, g.hero));
  const h = g.hero,
    n = g.turns.n;
  for (const id of ['web', 'grease']) {
    g.effect(h, id, { x: h.x + 1, z: h.z }, 9, 0);
    for (let i = 0; i < 20; i++) tick(g);
    const v = g.zones.at(-1).vis;
    assert.equal(g.turns.n, n);
    assert.ok(g.fx.temp.includes(v), id);
    assert.ok(v.obj.scale.x > 0.95, `${id} is drawn at ${v.obj.scale.x} of its size`);
    if (id === 'web') {
      const t = v.obj.material.uniforms.t.value;
      assert.ok(t >= 0.28 && t < 0.8, `the web has not spread: ${t}`);
    }
  }
});
test('"Decide for me" drinks a healing potion when somebody is badly hurt, and keeps it otherwise', () => {
  const heals = g => g.pack.filter(i => i.base === 'potion').reduce((n, i) => n + i.qty, 0);
  for (const [share, used] of [
    [0.2, 1],
    [0.5, 0],
    [1, 0],
  ]) {
    const g = setup(),
      h = g.hero;
    put(g, 'zombie');
    assert.ok(of(g, h));
    g.pack = [];
    g.potion('heal', 2);
    const was = (h.hp = h.maxhp * share);
    g.handOver();
    assert.equal(heals(g), 2 - used, `${share}`);
    assert.equal(h.hp > was, !!used);
    g.handOver();
    assert.equal(heals(g), 2 - used, 'never two in a turn');
  }
  const g = setup();
  put(g, 'zombie');
  assert.ok(of(g, g.hero));
  g.pack = [];
  g.hero.hp = 3;
  g.ui.said.length = 0;
  g.handOver();
  assert.equal(g.turns.auto, 1, 'without a potion it works as well');
  assert.deepEqual(g.ui.said, []);
});
test('the account of a fight names the boss whose death ends it, although those he called fall with him', () => {
  const g = setup('turns', 'fighter', 'ordinary');
  let said, xp;
  g.ui.after = (s, n) => ([said, xp] = [s, n]);
  const [f] = put(g, 'founder');
  f.boss = 1;
  const [c] = put(g, 'cinder', 1, 5);
  c.called = 1;
  assert.ok(mine(g));
  g.kill(f, g.hero);
  assert.ok(c.dead);
  assert.match(said, /Halvard Morrow/);
  assert.match(said, /Cinder/);
  assert.ok(xp > 0);
});
