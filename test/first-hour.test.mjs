// What a new player of the 3D version ran into in the first hour: each of these was wrong once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clock } from './sim/load.mjs';
import { open } from './sim/ui.mjs';

const make = (U, cls = 'fighter', con = 14, rules = 'ordinary', mode = 'turns') => {
  U.ui.closeAll(true);
  U.g.start(
    U.M.R.makeCharacter({
      name: 'Ada',
      race: 'human',
      sex: 'f',
      align: 'Lawful Good',
      ab: { str: 15, dex: 13, con, int: 17, wis: 13, cha: 12 },
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
      cls,
      spec: cls === 'fighter' ? 'sword' : null,
    }),
    rules,
    mode,
  );
  U.g.endArrive();
  U.g.quest('main', 1);
  U.g.goldN = 200;
  return U;
};

test('a light weapon is not called better than a long sword', () => {
  // 'standard' is a game by the older rules.
  for (const rules of ['ordinary', 'standard']) {
    const U = make(open(), 'fighter', 14, rules),
      { g, ui, M } = U,
      of = b => ui.change(g.hero, Object.assign(M.I.mk(b), { known: true })).v;
    g.hero.ch.equip.main = Object.assign(M.I.mk('longsword'), { known: true });
    g.hero.refresh();
    assert.equal(of('longsword'), 'same');
    assert.equal(of('dagger'), 'worse');
    assert.notEqual(of('shortsword'), 'better');
    assert.equal(of('broadsword'), 'better');
    const better = Object.assign(M.I.mk('longsword'), { known: true, plus: 1 });
    assert.equal(ui.change(g.hero, better).v, 'better');
  }
});

test('the page about a new level says where the hit points come from, and the numbers add up', () => {
  for (const cls of ['fighter', 'cleric', 'thief', 'mage'])
    for (const con of [9, 14, 16, 17, 18]) {
      const U = make(open(), cls, con),
        { g, ui } = U,
        was = g.hero.maxhp;
      g.hero.ch.xp = 1e4;
      ui.open('level', g.levelHero());
      const t = U.$('#modal').textContent,
        [, half, level, tough = 0] = t.match(/half is (\d+), \+(\d+) (?:for the )?level(?:, \+(\d+) Constitution)?/) || assert.fail(t);
      assert.equal(was + +half + +level + +tough, g.hero.maxhp, `${cls}, Constitution ${con}: ${t}`);
    }
});

test('while there is room and gold for more people, what to do now says so, until the party has been below', () => {
  const { g, M } = make(open());
  g.set('drill', 1);
  g.join('brannoc');
  assert.match(M.SG.goalOf(g), /^Two more people can come with you\. .*inn.*abbey door/);
  g.goldN = 3;
  assert.match(M.SG.goalOf(g), /^Go through the abbey door/, 'nobody is sent to the inn without gold');
  g.goldN = 200;
  g.join('wren');
  assert.match(M.SG.goalOf(g), /^One more person can/);
  g.hireBalanced();
  assert.equal(g.party.length, 4);
  assert.match(M.SG.goalOf(g), /^Go through the abbey door/);
});

test('after a fight in turns, whoever led the party before leads it again', () => {
  for (const who of [0, 1]) {
    const { g } = make(open());
    g.join('brannoc');
    g.join('wren');
    g.seed = 7;
    g.enter('l1');
    for (const f of g.foes) f.dispose();
    g.foes = [];
    g.select(g.party[who]);
    const q = [
      [2, 0],
      [-2, 0],
      [0, 2],
      [0, -2],
    ]
      .map(([x, z]) => ({ x: g.hero.x + x, z: g.hero.z + z }))
      .find(q => g.world.walkable(q.x, q.z) && g.world.los(g.hero, q));
    g.spawnFoe({ m: 'skeleton', x: q.x, z: q.z });
    g.alertPack(g.foes[0]);
    for (let i = 0; i < 40 && !g.turns; i++) g.tick(0.05);
    assert.ok(g.turns);
    g.select(g.party[2]);
    assert.equal(g.lead, g.party[2]);
    g.stopTurns();
    assert.equal(g.lead, g.party[who]);
  }
});

test('the way through an open door is free, and only its leaves close it', () => {
  const { g } = make(open());
  g.seed = 7;
  g.enter('l1');
  g.foes.forEach(f => f.dispose());
  Object.assign(g, { foes: [], items: [], npcs: [], traps: [] });
  const u = g.uses.find(q => q.door && !q.door.hidden && !q.door.locked),
    o = u.door,
    at = (x, z, y = 0) => {
      g.mouse.x = x;
      g.mouse.y = y - z;
      return g.pick();
    };
  // Seen from straight in front, one square for one pixel, so that only the places count.
  g.proj = (x, y, z) => ({ x, y: y - z });
  g.cam.fov = 2 * (Math.atan(innerHeight / 2) * (180 / Math.PI));
  g.zc = 1;
  g.uses = [u];
  g.world.known.fill(1);
  assert.equal(u.label, 'Door');
  assert.equal(at(o.x, o.z), u, 'a closed door is opened by a click anywhere on it');
  o.isOpen = true;
  o.dir = 1;
  assert.equal(u.label, 'Door (click to close)');
  assert.notEqual(at(o.x, o.z), u, 'nobody shuts it by walking through');
  const L = [-1, 1].map(s => (o.d.horiz ? { x: o.x + (s * 1.05 * o.d.cells.length) / 2 } : { x: o.x + (0.47 * o.d.cells.length) / 2 }));
  const z = o.d.horiz ? o.z + (0.47 * o.d.cells.length) / 2 : o.z - (1.05 * o.d.cells.length) / 2;
  assert.equal(at(L[1].x, z, 1), u, 'a click on a leaf closes it');
});

test('a party that is carried back wakes by the infirmary, led by the hero, and hears that its spells are still gone', () => {
  const { g, M, ui } = make(open()),
    L = [],
    log = ui.log.bind(ui);
  ui.log = (s, ...a) => (L.push(s), log(s, ...a));
  g.set('drill', 1);
  g.hireBalanced();
  g.goldN = 0;
  assert.ok(!g.tired());
  g.enter('l1');
  const c = g.party.find(p => Object.values(p.ch.ready).some(n => n > 0));
  assert.ok(c);
  g.select(c);
  for (const p of g.party) p.hp = -3;
  const k = Object.keys(c.ch.ready).find(k => c.ch.ready[k] > 0);
  c.ch.ready[k]--;
  g.carried();
  assert.ok(g.lead === g.hero);
  const a = g.npcs.find(n => n.npc === 'anselm');
  assert.ok(Math.hypot(a.x - g.hero.x, a.z - g.hero.z) < 4);
  assert.ok(g.world.walkable(g.hero.x, g.hero.z));
  assert.ok(g.tired());
  assert.match(L.join(), /spells that were used are still gone/);
  assert.match(M.SG.goalOf(g), /^Spells or prayers are used up\. Rest at the inn/);
  g.night();
  clock.run(5);
  assert.ok(!g.tired());
  assert.match(M.SG.goalOf(g), /abbey door/);
});

test('what to do now does not ask for anything that is already done on the way to the abbot', () => {
  const { g, M } = make(open());
  g.join('brannoc');
  g.flags.priorDead = 1;
  g.quest('main', 3);
  g.enter('l3');
  assert.match(M.SG.goalOf(g), /stairs down to the Deep Cut/);
  assert.doesNotMatch(M.SG.goalOf(g), /bronze door/);
  g.enter('l4');
  assert.match(M.SG.goalOf(g), /Something very large/);
  g.set('marrowDead', 1);
  assert.match(M.SG.goalOf(g), /^Take the stairs down to the Foundry/);
});

test('in turn-based fights the shops count in rounds as well', () => {
  const { ui, g, M } = make(open()),
    of = sub => (g.potion(sub, 1), g.pack.find(i => i.sub === sub)),
    p = of('speed');
  assert.match(ui.gist(p), /for \d+ rounds/);
  assert.match(ui.gist(of('heal')), /2d4\+6/, 'and a potion promises what it does in this game');
  g.mode = 'free';
  assert.match(ui.gist(p), /thirty seconds/);
});

test('the shop does not send a fighter off with darts, nor an archer with a sword', () => {
  for (const rules of ['ordinary', 'standard']) {
    const { g, ui, M } = make(open(), 'fighter', 14, rules),
      mk = b => Object.assign(M.I.mk(b), { known: true });
    g.hero.ch.equip.main = mk('broadsword');
    g.hero.refresh();
    assert.equal(ui.change(g.hero, mk('dart')).v, 'mixed');
    assert.ok(!ui.upgrade(g.hero, mk('longbow')));
    g.hero.ch.equip.main = mk('shortbow');
    g.hero.refresh();
    assert.equal(ui.change(g.hero, mk('broadsword')).v, 'mixed');
  }
});

test('a spell that is chosen for a new level takes a new place at once, if there is one for it', () => {
  const { g, ui, M } = make(open(), 'mage'),
    c = g.hero.ch,
    places = m => Object.values(m).reduce((n, k) => n + k, 0);
  let took = 0;
  for (let i = 0; i < 5; i++) {
    const old = { ...c.memo };
    g.levelHero();
    const full = places(c.memo),
      P = { append() {} },
      new_ = Object.keys(c.memo)
        .filter(k => c.memo[k] > (old[k] || 0))
        .map(k => M.D.SPELLS[k].lvl),
      k = M.R.spellChoices(M.D.SPELLS, c.known, g.hero.st.slots.length).find(k => new_.includes(M.D.SPELLS[k].lvl));
    if (!k) continue;
    let b;
    P.append = (...L) => (b = b || L.flatMap(e => [...(e.children || [])]).find(e => e.onclick));
    ui.pickSpell(P, [k], () => {});
    b.onclick();
    assert.equal(c.ready[k], 1, `${k} can be cast at once`);
    assert.equal(places(c.memo), full, 'and no more is memorised than there are places');
    for (const q in old) assert.ok((c.memo[q] || 0) >= old[q], 'what the player had chosen stays');
    took++;
  }
  assert.ok(took >= 3);
});

test('the names of enemies and abilities read well in a sentence', () => {
  const U = open(),
    { g, M } = make(U, 'mage');
  assert.equal(M.plural('Iron Man', 'iron'), 'Iron Men');
  assert.equal(M.plural('Hammerman', 'hammerman'), 'Hammermen');
  let said = '';
  g.log = t => (said = t);
  g.check(['int', 0]);
  assert.match(said, / makes an Intelligence check/);
  g.check(['str', 0]);
  assert.match(said, / makes a Strength check/);
});

test('in a silent room a cantrip does not say that it can be cast as often as you like', () => {
  const { g, ui } = make(open(), 'mage'),
    tip = () => {
      ui.bars();
      return document.querySelector('#bar .act')._tip();
    };
  assert.match(tip(), /as often as you like/);
  g.world.map.odd = { x: 0, z: 0, w: 999, h: 999, hush: 1 };
  assert.ok(g.hushed(g.hero));
  const t = tip();
  assert.doesNotMatch(t, /as often as you like|none left/);
  assert.match(t, /Cantrip\. A spell of silence lies on this room\. Nobody can cast spells or say prayers here\.</);
});

test('in the halls, the names of people who stand together do not lie on top of each other', () => {
  const { g, ui } = make(open(), 'fighter', 14);
  g.enter('l1');
  ui.closeAll(true);
  const h = g.lead,
    who = (npc, name, dx) => ({ ...g.npcs[0], npc, name, x: h.x + dx, z: h.z, op: 1, sit: 0, rig: { height: 1.8 } });
  g.fight = null;
  g.proj = (x, y) => ({ x: 400 + (x - h.x) * 30, y: 300 - y });
  g.items = [];
  g.npcs = [
    who('a', 'People With Lanterns', 1),
    who('b', 'People With Lanterns', 2),
    who('c', 'Drowned Miner', 1.5),
    who('d', 'Drowned Miner', 12),
  ];
  ui.labels();
  const L = document.querySelectorAll('#labels .npc'),
    at = e => e.style.transform.match(/-?\d+(?=px)/g).map(Number);
  assert.deepEqual(L.map(e => e.textContent).sort(), ['Drowned Miner', 'Drowned Miner', 'People With Lanterns']);
  const [a, b] = [L.find(e => /People/.test(e.textContent)), L.find(e => /Miner/.test(e.textContent) && at(e)[0] < 500)].map(at);
  assert.ok(Math.abs(a[1] - b[1]) >= 25, `${a} and ${b}`);
});
