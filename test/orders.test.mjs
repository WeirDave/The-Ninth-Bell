import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
const M = await load(),
  { R, dist } = M;
const A = { str: 15, dex: 13, con: 14, int: 16, wis: 13, cha: 12 };
/** A quiet level with the hero and two companions, and no enemies except those a test adds. */
function setup(cls = 'fighter') {
  const g = new M.Game(fakeUI());
  g.lights = () => {};
  g.poseActor = a => {
    a.op = 1;
    a.rig.group.position.set(a.x, 0, a.z);
  };
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls,
      sex: 'f',
      align: 'Lawful Good',
      spec: cls === 'fighter' ? 'sword' : null,
      ab: A,
      exStr: 50,
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    'standard',
  );
  g.join('brannoc');
  g.join('wren');
  g.enter('l1');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.traps = [];
  for (const p of g.party) {
    p.maxhp = p.hp = 400;
    p.refresh = () => {};
    p.hp = 400;
  }
  return g;
}
const foe = (g, d = 3, hp = 500) => {
  const h = g.hero;
  for (const e of [0, 0.3, -0.3, 0.6, -0.6, 0.9])
    for (let q = 0; q < 6.28; q += 0.15) {
      const x = h.x + Math.cos(q) * (d + e),
        z = h.z + Math.sin(q) * (d + e);
      if (g.world.walkable(x, z, 0.3) && g.world.clear(h.x, h.z, x, z)) {
        const f = g.spawnFoe({ m: 'skeleton', x, z, alert: true });
        f.hp = f.maxhp = hp;
        return f;
      }
    }
  throw new Error('no room for a foe');
};
const run = (g, s) => {
  for (let t = 0; t < s; t += 0.05) {
    g.tick(0.05);
    clock.run(0.05);
  }
};
const quiet = g => {
  g.opt.auto = { fight: false, hurt: false, done: false };
  return g;
};

test('the game pauses once when a fight starts, and time stands still until the player carries on', () => {
  const g = setup();
  foe(g);
  run(g, 1);
  assert.equal(g.paused, true);
  const t = g.time;
  run(g, 2);
  assert.equal(g.time, t);
  g.setPause(false);
  run(g, 2);
  assert.equal(g.paused, false);
  assert.ok(g.time > t + 1);
});
test('each automatic pause obeys its own setting', () => {
  const g = quiet(setup());
  const f = foe(g);
  run(g, 1);
  assert.equal(g.paused, false);
  g.party[1].hp = 20;
  run(g, 0.3);
  assert.equal(g.paused, false);
  g.party[1].hp = 400;
  run(g, 0.3);
  g.opt.auto.hurt = true;
  g.party[1].hp = 20;
  run(g, 0.3);
  assert.equal(g.paused, true);
  g.setPause(false);
  run(g, 0.5);
  assert.equal(g.paused, false, 'it should not ask twice about the same wound');
  f.buffs.held = { t: 99, max: 99 };
  g.setStance(g.party[1], 'wait');
  g.opt.auto = { fight: false, hurt: false, done: true };
  const w = g.party[2];
  g.foes = [f];
  const far = () => {
    g.idle = p => p === w && !p.order && !p.pend && g.stance(p) === 'wait';
  };
  far();
  g.setPause(true);
  g.select(w);
  g.orderMove({ x: w.x + 0.1, z: w.z });
  g.setPause(false);
  run(g, 4);
  assert.equal(g.paused, false, 'someone who fights freely needs no order');
  g.setStance(w, 'wait');
  run(g, 0.3);
  g.select(g.hero);
  g.setPause(true);
  g.select(w);
  g.orderMove({ x: w.x + 0.1, z: w.z });
  g.select(g.hero);
  g.setPause(false);
  run(g, 1);
  assert.equal(g.paused, false, 'never again within a moment of carrying on');
  run(g, 3);
  assert.equal(g.paused, true);
  assert.equal(g.lead, w);
  assert.ok(!f.dead);
});
test('orders given while paused wait, and are then carried out by the character who received them', () => {
  const g = quiet(setup()),
    a = foe(g, 3),
    b = foe(g, 2);
  run(g, 0.3);
  g.setPause(true);
  const br = g.party[1];
  assert.ok(g.select(br));
  assert.equal(g.lead, br);
  g.hover = a;
  g.click();
  assert.equal(br.order.t, a);
  assert.equal(g.hero.order, null);
  assert.match(g.orderText(br), /Attack/);
  const t0 = g.time;
  run(g, 1);
  assert.equal(g.time, t0);
  br.act = null;
  g.setPause(false);
  const hits = [];
  const st = g.strike;
  g.strike = function (x, t, o) {
    if (x === br) hits.push(t);
    return st.call(this, x, t, o);
  };
  run(g, 5);
  assert.ok(hits.length > 0);
  assert.ok(hits.every(t => t === a));
  assert.ok(b);
});
test('a spell order is spent only when it is cast, and walks into range first', () => {
  const g = quiet(setup('mage')),
    h = g.hero,
    f = foe(g, 4);
  h.ch.ready = { magicMissile: 1 };
  g.setPause(true);
  assert.ok(g.orderSpell(h, 'magicMissile', { target: f, x: f.x, z: f.z }));
  assert.equal(h.ch.ready.magicMissile, 1);
  run(g, 1);
  assert.equal(h.ch.ready.magicMissile, 1);
  g.setPause(false);
  run(g, 3);
  assert.equal(h.ch.ready.magicMissile, 0);
  assert.ok(f.hp < 500);
  assert.equal(h.order, null);
  assert.equal(g.orderSpell(h, 'magicMissile', { target: f, x: f.x, z: f.z }), false);
});
test('an order against a target that dies does not leave anyone stuck', () => {
  const g = quiet(setup()),
    f = foe(g, 4);
  foe(g, 3);
  g.setPause(true);
  g.select(g.party[1]);
  g.hover = f;
  g.click();
  g.setPause(false);
  f.hp = 0;
  g.kill(f, g.hero);
  run(g, 2);
  assert.equal(g.party[1].order, null);
  assert.ok(g.party[1].target && !g.party[1].target.dead);
});
test('companions without an order, and an unselected hero, fight for themselves', () => {
  const g = quiet(setup()),
    f = foe(g, 3);
  g.select(g.party[1]);
  const who = new Set(),
    st = g.strike;
  g.strike = function (x, t, o) {
    if (x.side === 'party') who.add(x);
    return st.call(this, x, t, o);
  };
  run(g, 12);
  assert.ok(who.has(g.hero));
  assert.ok(who.has(g.party[1]));
  assert.ok(f);
});
test('the hero strikes back at an enemy in reach but does not chase one that is not', () => {
  const g = quiet(setup()),
    h = g.hero,
    f = foe(g, 3.5);
  f.buffs.held = { t: 99, max: 99 };
  const x = h.x,
    z = h.z;
  run(g, 3);
  assert.ok(Math.hypot(h.x - x, h.z - z) < 0.8);
  assert.ok(!h.order);
});
test('command passes on when the selected character falls, and a fallen character cannot be chosen', () => {
  const g = quiet(setup());
  foe(g);
  const w = g.party[2];
  g.select(w);
  g.fall(w);
  assert.equal(g.lead, g.hero);
  assert.equal(g.select(w), false);
  g.fall(g.hero);
  assert.equal(g.lead, g.party[1]);
});
test('each character has a skill bar, and an older save keeps the one the hero had', () => {
  const g = quiet(setup());
  g.select(g.party[1]);
  const b = g.bar;
  g.select(g.party[2]);
  assert.notEqual(g.bar, b);
  g.hero.ch.bar = [{ t: 'skill', id: 'sweep' }];
  g.save('1');
  const s = JSON.parse(localStorage.getItem('ninthbell.1'));
  assert.deepEqual(s.party[0].ch.bar, [{ t: 'skill', id: 'sweep' }]);
  s.bar = [{ t: 'skill', id: 'knock' }];
  s.ready = s.bar[0];
  for (const p of s.party) {
    delete p.ch.bar;
    delete p.ch.pick;
  }
  localStorage.setItem('ninthbell.1', JSON.stringify(s));
  assert.ok(g.load(M.Game.name('1')));
  assert.deepEqual(g.hero.ch.bar, [{ t: 'skill', id: 'knock' }]);
  assert.equal(g.lead, g.hero);
  assert.ok(g.party[1].ch.cls && g.makeBar(g.party[1]));
});
test('nothing is left under an open coffin lid, including items from an older save', () => {
  let seen = 0;
  for (let n = 0; n < 12; n++) {
    const g = quiet(setup()),
      L = g.levels[g.levelId],
      C = g.world.dyn.filter(d => d.kind === 'sarcophagus');
    const covered = () =>
      g.items.filter(i => C.some(({ p }) => L.props[p.i] && i.x > p.x - 0.5 && i.x < p.x + 1.25 && Math.abs(i.z - p.z) < 1.1));
    for (const { p } of C) {
      g.scatter(p.x + 1, p.z, 0, 1, 1);
      L.props[p.i] = 1;
    }
    seen += covered().length;
    g.clearLids();
    assert.equal(covered().length, 0);
    for (const { p } of C) g.scatter(p.x, p.z, 0, 3, 1);
    assert.equal(covered().length, 0);
    for (const i of g.items) assert.ok(g.world.walkable(i.x, i.z, 0.15), 'loot must be reachable');
  }
  assert.ok(seen > 5, 'the test must start with covered items');
});
test('a marked trap is never set off by walking, and only a roll of 96 or more sets it off when disarming', () => {
  const g = quiet(setup()),
    h = g.hero,
    real = M.rnd.i;
  let sprung = 0;
  g.spring = () => {
    sprung++;
  };
  const mark = () => {
    const t = { x: h.x, z: h.z, type: 'dart', seen: true, done: false };
    g.traps = [t];
    return t;
  };
  let t = mark();
  g.select(h);
  run(g, 1);
  assert.equal(sprung, 0);
  assert.equal(t.done, false);
  try {
    M.rnd.i = () => 95;
    g.disarm(t);
    assert.equal(sprung, 0);
    assert.equal(t.done, false);
    M.rnd.i = () => 1;
    g.disarm(t);
    assert.equal(t.done, false, 'no second try at the same level');
    t = mark();
    g.disarm(t);
    assert.equal(t.done, true);
    assert.equal(sprung, 0);
    t = mark();
    M.rnd.i = () => 96;
    g.disarm(t);
    assert.equal(sprung, 1);
    assert.equal(t.done, true);
  } finally {
    M.rnd.i = real;
  }
  t = mark();
  t.seen = false;
  h.id = 'x';
  t.by = Object.fromEntries(g.party.map(p => [p.id, 1]));
  run(g, 1);
  assert.equal(sprung, 2, 'a hidden trap still goes off');
});
test('a trap is not noticed through a wall, and its marker has an outline that shows through walls', () => {
  const g = quiet(setup()),
    h = g.hero,
    W = g.world,
    real = M.rnd.i,
    los = W.los;
  const t = { x: h.x + 2, z: h.z, type: 'dart', seen: false, done: false };
  g.traps = [t];
  g.spring = () => {};
  try {
    M.rnd.i = () => 1;
    W.los = () => false;
    run(g, 1);
    assert.equal(t.seen, false);
    assert.deepEqual(t.by, {}, 'nobody uses up their chance behind a wall');
    W.los = () => true;
    run(g, 1);
    assert.equal(t.seen, true);
  } finally {
    M.rnd.i = real;
    W.los = los;
  }
  assert.equal(t.mesh.children.length, 1);
  assert.equal(t.mesh.children[0].material.depthFunc, 6, 'drawn only where something is in front');
});
test('everybody walks round a marked trap, and crosses it only where there is no way round', () => {
  const g = quiet(setup()),
    h = g.hero,
    W = g.world,
    open = (x, z) => W.walkable(x, z, 0.3);
  let c;
  for (let z = 3; z < W.map.h - 3 && !c; z++)
    for (let x = 3; x < W.map.w - 3 && !c; x++) {
      let ok = true;
      for (let i = -3; i <= 3; i++) for (let j = -1; j <= 1; j++) ok &&= open(x + i + 0.5, z + j + 0.5) && W.map.g(x + i, z + j) === 1;
      if (ok && g.npcs.every(n => Math.hypot(n.x - x, n.z - z) > 6)) c = { x: x + 0.5, z: z + 0.5 };
    }
  assert.ok(c, 'no open floor');
  const a = { x: c.x - 2.5, z: c.z },
    b = { x: c.x + 2.5, z: c.z },
    bad = P => {
      let q = a;
      return P.some(k => {
        const r = W.onTrap(q.x, q.z, k.x, k.z);
        q = k;
        return r;
      });
    };
  const t = { ...c, type: 'dart', seen: true, done: false };
  g.traps = [t];
  for (const p of g.party)
    if (p !== h) {
      p.x = a.x - 0.5;
      p.z = a.z;
    }
  h.x = a.x;
  h.z = a.z;
  g.select(h);
  g.orderMove(b);
  assert.equal(h.path.length, 1, 'straight across until the trap is marked');
  g.showTrap(t);
  assert.ok(!bad(h.path), 'a walk under way is changed');
  let near = 9;
  for (let i = 0; i < 80; i++) {
    run(g, 0.05);
    near = Math.min(near, ...g.party.map(p => dist(p, t)));
  }
  assert.ok(near > 0.55, 'came within ' + near);
  assert.ok(dist(h, b) < 0.5, 'and still arrives');
  assert.ok(!bad(W.path(a, b)));
  const was = W.map.block.slice();
  for (let z = 0; z < W.map.h; z++) if (z !== Math.floor(c.z)) W.map.block[W.map.i(Math.floor(c.x), z)] = 1;
  const P = W.path(a, b);
  assert.ok(P && dist(P.at(-1), b) < 0.1, 'a blocked passage can still be crossed');
  assert.ok(bad(P));
  W.map.block.set(was);
  t.done = true;
  assert.ok(W.direct(a.x, a.z, b.x, b.z), 'a disarmed trap is ignored');
});
test('a walk goes round a bystander, and ends beside one who stands on the spot', () => {
  const g = quiet(setup()),
    h = g.hero,
    W = g.world,
    n = g.npcs[0];
  assert.ok(n, 'the level has a bystander');
  g.npcs.splice(1);
  for (const p of [...g.party])
    if (p !== h) {
      p.dispose();
      g.party.splice(g.party.indexOf(p), 1);
    }
  let c;
  for (let z = 3; z < W.map.h - 3 && !c; z++)
    for (let x = 3; x < W.map.w - 3 && !c; x++) {
      let ok = true;
      for (let i = -3; i <= 3; i++)
        for (let j = -1; j <= 1; j++) ok &&= W.walkable(x + i + 0.5, z + j + 0.5, 0.3) && W.map.g(x + i, z + j) === 1;
      if (ok) c = { x: x + 0.5, z: z + 0.5 };
    }
  assert.ok(c, 'no open floor');
  g.select(h);
  for (const [ox, oz] of [
    [0, 0],
    [0.3, 0.2],
    [-0.4, 0],
    [0.5, 0.5],
  ])
    for (const s of [1, -1])
      for (const gap of [2.5, 0.75]) {
        n.x = c.x + ox;
        n.z = c.z + oz;
        h.x = n.x - gap * s;
        h.z = n.z;
        const b = { x: c.x + 2.5 * s, z: n.z };
        h.path = h.order = null;
        h.queue = [];
        g.orderMove(b);
        run(g, 4);
        assert.ok(dist(h, b) < 0.5, `stopped ${dist(h, b).toFixed(2)} short, bystander at ${ox}, ${oz}, starting ${gap * s} away`);
      }
  n.x = c.x;
  n.z = c.z;
  h.x = c.x - 2.5;
  h.z = c.z;
  h.path = h.order = null;
  g.orderMove({ x: c.x + 0.1, z: c.z });
  run(g, 4);
  assert.ok(dist(h, n) < 1.2);
  assert.ok(!h.path?.length, 'does not keep walking on the spot');
  assert.equal(h.order, null);
});
test('everyone arrives on open floor when the party enters a level', () => {
  for (let n = 0; n < 25; n++) {
    const g = quiet(setup());
    for (const p of g.party) {
      assert.ok(g.world.walkable(p.x, p.z), p.name);
      assert.ok(dist(p, g.hero) < 6, p.name);
    }
  }
});
test('a walk to a spot where an enemy stands ends beside it', () => {
  const g = quiet(setup()),
    f = foe(g),
    w = g.party[2];
  f.buffs.held = { t: 99, max: 99 };
  g.setStance(w, 'wait');
  g.setPause(true);
  g.select(w);
  g.orderMove({ x: f.x, z: f.z });
  g.setPause(false);
  // Every step is undone, as it is by somebody who does not make room.
  run(g, 3);
  const at = { x: w.x, z: w.z },
    tick = g.tick;
  w.order ||= { k: 'move', p: 1, p0: { x: at.x + 0.3, z: at.z } };
  w.due = 0;
  w.path = [{ x: at.x + 0.3, z: at.z }];
  g.tick = function (dt) {
    tick.call(this, dt);
    if (w.order) {
      w.x = at.x;
      w.z = at.z;
      w.path = [{ x: at.x + 0.3, z: at.z }];
    }
  };
  run(g, 1);
  assert.ok(w.order, 'somebody in the way may still move');
  run(g, 1.5);
  assert.equal(w.order, null);
  assert.equal(w.due, 1);
});
