// Tactics, bosses, talents, camps, the deeper encounters, and the epilogue.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
const M = await load(),
  { R, D, NPCS, dist } = M;
function setup(cls = 'fighter', lvl = 'l3', friends = ['brannoc', 'isaude'], level = 1) {
  const ui = fakeUI(),
    g = new M.Game(ui);
  g.lights = () => {};
  ui.fading = false;
  ui.said = [];
  ui.onlog = s => ui.said.push(s);
  ui.dialog = (id, node) => {
    if (!node) {
      ui.at = ui.dlg = null;
      return;
    }
    const N = NPCS[id].d[node];
    assert.ok(N, `${id}.${node}`);
    const t = typeof N.t === 'function' ? N.t(g) : N.t;
    assert.ok(t && !/undefined|\[object|NaN/.test(t), `${id}.${node}: ${t}`);
    N.do?.(g);
    ui.at = { id, node, o: N.o.filter(o => !o[2]?.if || o[2].if(g)) };
    ui.dlg = id;
    assert.ok(ui.at.o.length, `${id}.${node} has no way out`);
  };
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls,
      sex: 'f',
      align: 'Lawful Good',
      spec: null,
      ab: { str: 15, dex: 15, con: 14, int: 15, wis: 13, cha: 17 },
      exStr: 50,
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    'standard',
  );
  for (let i = 1; i < level; i++) {
    g.hero.ch.xp = R.xpNext(g.hero.ch);
    g.levelHero();
  }
  for (const f of friends) assert.ok(g.join(f));
  if (lvl) {
    g.enter(lvl);
    for (const f of g.foes) f.dispose();
    g.foes = [];
    g.traps = [];
  }
  return g;
}
const run = (g, s) => {
  for (let t = 0; t < s; t += 0.05) {
    if (g.paused) g.setPause(false);
    g.tick(0.05);
    clock.run(0.05);
  }
};
const pick = (g, re, ok) => {
  const a = g.ui.at,
    o = a.o.find(o => re.test(o[0]));
  assert.ok(o, `no ${re} at ${a.id}.${a.node}: ${a.o.map(o => o[0]).join(' | ')}`);
  const c = g.check;
  if (ok !== undefined) g.check = () => ok;
  const nx = g.follow(o);
  g.check = c;
  if (nx === null) {
    g.ui.at = g.ui.dlg = null;
    o[2]?.do?.(g);
  } else {
    o[2]?.do?.(g);
    g.ui.dialog(a.id, nx);
  }
};
const near = (g, mk, r = 3, o = {}) => {
  const h = g.hero;
  for (let q = 0; q < 6.3; q += 0.2)
    for (const k of [r, r * 0.8, r * 0.6]) {
      const x = h.x + Math.cos(q) * k,
        z = h.z + Math.sin(q) * k;
      if (
        g.world.walkable(x, z, 0.4) &&
        g.world.clear(h.x, h.z, x, z) &&
        [...Array(20)].every((_, i) => g.world.walkable(h.x + ((x - h.x) * i) / 20, h.z + ((z - h.z) * i) / 20, 0.4))
      )
        return g.spawnFoe({ m: mk, x, z, alert: true, ...o });
    }
  throw new Error('no room');
};
const open = g => {
  const p = g.pitchAt(g.hero);
  g.hero.x = p.x;
  g.hero.z = p.z;
};

test('every way through every deep encounter leads somewhere, and leaves something in the journal', () => {
  for (const [l, ids] of [
    ['l3', ['paybook', 'parley']],
    ['l4', ['hermit', 'glass']],
    ['l5', ['apprentice', 'choirloft']],
  ])
    for (const id of ids) {
      const seen = new Set(),
        S = NPCS[id],
        ends = new Set(),
        least = id === 'choirloft' ? 1 : 2;
      // The answers are chosen by dice, so it goes on for a while if they have not led to a second end yet.
      for (let k = 0; k < 14 || (ends.size < least && k < 70); k++) {
        const g = setup(k % 2 ? 'cleric' : 'thief', l);
        g.pack.push(M.I.potion('heal'));
        g.set('read_l3_0', 1);
        const n = g.npcs.find(n => n.npc === id);
        assert.ok(n, `${id} is not on ${l}`);
        if (id === 'hermit' && k % 4) g.spawnFoe({ m: 'grummoch', x: n.x, z: n.z, boss: 1 });
        g.talk(n);
        for (let i = 0; g.ui.at && i < 12; i++) {
          const L = g.ui.at.o,
            fresh = L.filter(o => !seen.has(g.ui.at.node + o[0])),
            o = (fresh.length ? fresh : L)[Math.floor(Math.random() * (fresh.length || L.length))];
          seen.add(g.ui.at.node + o[0]);
          pick(g, { test: s => s === o[0] }, k % 3 > 0);
        }
        g.ui.at = g.ui.dlg = null;
        if (g.deed(id) === 'fight') for (const f of [...g.foes]) if (!f.dead) g.kill(f, g.hero);
        const d = g.deed(id);
        if (d) {
          ends.add(d);
          assert.ok(S.j[d], `${id}: ${d} has no journal entry`);
        }
      }
      assert.ok(ends.size >= least, `${id} only ever ended as ${[...ends]}`);
      for (const [k, n] of Object.entries(S.d))
        for (const o of n.o) {
          if (o[1]) assert.ok(S.d[o[1]], `${id}.${k} leads to ${o[1]}`);
          if (o[2]?.fail) assert.ok(S.d[o[2].fail]);
        }
    }
});
test('the deep encounters are only on new levels, so older saved levels do not change', () => {
  for (const l of ['l3', 'l4', 'l5']) {
    const g = setup('fighter', null);
    g.levels[l] = { seed: 5, props: {}, v: 4 };
    g.enter(l);
    assert.ok(!g.npcs.some(n => D.LEVELS[l].deep.includes(n.npc)));
  }
});
test('a creature that charges runs down whoever stays in its way, and stuns itself on a wall', () => {
  const g = setup('fighter', 'l5', []);
  open(g);
  const h = g.hero,
    f = near(g, 'ogre', 4);
  h.maxhp = h.hp = 200;
  f.cd = 0;
  g.rush(f, h, { wind: 0.5, len: 30, v: 11, dmg: '2d6' });
  assert.equal(g.danger.length, 1);
  assert.ok(g.inDanger(g.danger[0], h.x, h.z));
  for (let i = 0; i < 80 && !f.buffs.stun; i++) {
    h.act = null;
    h.path = null;
    g.tick(0.05);
    if (g.paused) g.setPause(false);
  }
  assert.ok(h.hp < 200, 'the hero is hit');
  assert.ok(!f.buffs.stun, 'a charge that lands ends there');
  const g2 = setup('fighter', 'l5', []);
  open(g2);
  const e = near(g2, 'ogre', 3),
    k = g2.hero;
  k.maxhp = k.hp = 200;
  g2.rush(e, k, { wind: 0.5, len: 30, v: 11, dmg: '2d6' });
  const Q = g2.danger[0];
  let away = null;
  for (let a = 0; a < 6.3 && !away; a += 0.2)
    for (let r = 1.5; r < 6 && !away; r += 0.5) {
      const x = e.x + Math.cos(a) * r,
        z = e.z + Math.sin(a) * r;
      if (g2.world.walkable(x, z, 0.4) && !g2.inDanger(Q, x, z)) away = { x, z };
    }
  assert.ok(away);
  k.x = away.x;
  k.z = away.z;
  let hit = false;
  for (let i = 0; i < 160 && !hit; i++) {
    k.x = away.x;
    k.z = away.z;
    e.target = k;
    k.act = null;
    k.path = null;
    g2.tick(0.05);
    hit = !!e.buffs.stun;
    if (g2.paused) g2.setPause(false);
  }
  assert.ok(hit, 'the wall stops it');
});
test('hurting whoever is casting breaks the spell, and takes the warning off the floor', () => {
  const g = setup('fighter', 'l2', []);
  open(g);
  const p = near(g, 'prior', 3);
  p.timers = { a: 0, b: 9 };
  assert.ok(g.bossTactic(p, g.hero, 3, true, 0.05));
  assert.equal(p.act.k, 'raise');
  assert.equal(g.danger.length, 1);
  g.damage(p, 20, { src: g.hero });
  assert.equal(g.danger.length, 0);
  assert.ok(p.buffs.stun);
});
test('companions step out of circles, lanes and rings', () => {
  const g = setup('fighter', 'l5');
  open(g);
  const h = g.hero,
    a = g.party[1];
  a.x = h.x;
  a.z = h.z;
  for (const o of [{ r: 1.6 }, { r: 0.8, o: { len: 5, dx: 1, dz: 0 } }]) {
    g.danger = [];
    a.path = null;
    a.dodge = 0;
    const q = g.telegraph(a.x, a.z, o.r, 9, o.o);
    assert.ok(g.dodge(a));
    assert.ok(a.path?.length);
    const e = a.path.at(-1);
    assert.ok(!g.inDanger(q, e.x, e.z));
  }
  const ring = { x: 0, z: 0, r: 13, in: 4.6 };
  assert.ok(!g.inDanger(ring, 1, 1));
  assert.ok(g.inDanger(ring, 8, 0));
  assert.ok(!g.inDanger(ring, 15, 0));
});
test('the living may run when their leader falls, but the dead never do', () => {
  let ran = 0;
  for (let k = 0; k < 12; k++) {
    const g = setup('fighter', 'l5', []);
    open(g);
    const c = near(g, 'gnollchief', 3),
      L = [near(g, 'gnoll', 2.5), near(g, 'gnoll', 2)],
      s = near(g, 'skeleton', 2);
    g.kill(c, g.hero);
    ran += L.filter(f => f.fear > 0).length;
    assert.ok(!(s.fear > 0));
  }
  assert.ok(ran > 6, `${ran} of 24 ran`);
});
test('the first sight of a boss stops everything, once, and can be skipped', () => {
  const g = setup('fighter', 'l4');
  open(g);
  const f = near(g, 'grummoch', 5, { alert: false });
  g.alertPack(f);
  assert.ok(g.intro);
  const t = g.time;
  for (let i = 0; i < 10; i++) g.tick(0.05);
  assert.equal(g.time, t);
  g.endIntro();
  assert.ok(!g.intro);
  f.alert = false;
  g.alertPack(f);
  assert.ok(!g.intro);
});
test('talents are owed at 3, 5, 7 and 9, change what they say they change, and survive saving', () => {
  const g = setup('fighter', 'l1', ['brannoc'], 9),
    h = g.hero,
    c = h.ch;
  assert.equal(M.owed(c), 4);
  assert.equal(M.owed(g.party[1].ch), 0, 'companions choose for themselves');
  const hp = h.maxhp,
    dmg = h.st.dmg;
  assert.ok(g.learnTalent(h, 'tough'));
  assert.equal(h.maxhp, hp + 18);
  g.learnTalent(h, 'heavy');
  assert.equal(h.st.dmg, dmg + 2);
  assert.ok(!g.learnTalent(h, 'heavy'));
  g.learnTalent(h, 'challenge');
  assert.ok(c.bar.some(b => b.id === 'challenge'));
  assert.ok(M.skillsOf(c).includes('challenge'));
  g.learnTalent(h, 'follow');
  assert.ok(!g.learnTalent(h, 'riposte'));
  g.save('1');
  g.load('1');
  assert.equal(g.hero.ch.tal.length, 4);
  assert.equal(g.hero.maxhp, h.maxhp);
});
test('every talent belongs to a class that can take it, and every companion has choices', () => {
  for (const cls of Object.keys(R.CLASSES)) assert.ok(M.talentsFor(R.CLASSES[cls].group).length >= 5, cls);
  for (const id of ['brannoc', 'wren', 'isaude', 'corvin']) assert.equal(M.like(id).filter(k => M.TALENTS[k]).length, 4);
});
test('the skills that come from talents work', () => {
  let g = setup('fighter', 'l5', ['brannoc'], 3);
  open(g);
  g.learnTalent(g.hero, 'challenge');
  const f = near(g, 'gnoll', 2.5);
  f.hp = f.maxhp = 999;
  /* or it may fall before anybody has roared */ f.target = g.party[1];
  assert.ok(g.skill(g.hero, 'challenge'));
  run(g, 0.6);
  assert.ok(f.target === g.hero, 'equal() would take minutes to print two people');
  const ac = g.hero.st.ac;
  assert.ok(g.hero.buffs.challenge);
  delete g.hero.buffs.challenge;
  g.hero.refresh();
  assert.equal(g.hero.st.ac, ac + 3);
  g = setup('mage', 'l5', [], 3);
  open(g);
  g.learnTalent(g.hero, 'blink');
  const h = g.hero,
    x = h.x,
    z = h.z;
  let to = null;
  for (let q = 0; q < 6.3 && !to; q += 0.3) {
    const p = { x: x + Math.cos(q) * 2, z: z + Math.sin(q) * 2 };
    if (g.world.walkable(p.x, p.z) && g.world.los(h, p)) to = p;
  }
  g.orderSkill(h, 'blink', to);
  run(g, 0.3);
  assert.ok(Math.hypot(h.x - x, h.z - z) > 0.8);
  g = setup('thief', 'l5', [], 3);
  open(g);
  g.learnTalent(g.hero, 'smoke');
  near(g, 'gnoll', 2);
  assert.ok(g.skill(g.hero, 'smoke'));
  assert.ok(g.hero.unseen);
  g = setup('cleric', 'l5', [], 3);
  open(g);
  g.learnTalent(g.hero, 'sanctuary');
  g.hero.hp = 3;
  assert.ok(g.skill(g.hero, 'sanctuary'));
  run(g, 4);
  assert.ok(g.hero.hp > 3);
});
test('a camp seats everybody, tells each story once a night in order, and ends with sleep', () => {
  const g = setup('fighter', 'l4');
  g.levels.l2 ||= { seed: 1, props: {}, v: 5 };
  g.foes = [];
  for (const p of g.party) p.hp = 2;
  const lights = g.world.lights.length;
  g.rest();
  assert.ok(g.camping);
  assert.equal(g.party.filter(p => p.sit).length, 3);
  assert.ok(g.world.lights.length > lights);
  assert.equal(g.ui.at.id, 'camp');
  assert.ok(g.party.every(p => g.world.walkable(p.x, p.z, 0.2)));
  const night = () => {
    while (g.ui.at.o.some(o => /talk/.test(o[2]?.tag || ''))) {
      const o = g.ui.at.o.find(o => /talk/.test(o[2]?.tag || ''));
      pick(g, { test: s => s === o[0] });
      for (let i = 0; i < 9 && !['fire', 'start'].includes(g.ui.at.node); i++) pick(g, /./);
    }
  };
  const was = Math.random;
  night();
  assert.deepEqual(g.flags.told, { brannoc: 1, isaude: 1 });
  Math.random = () => 0.99;
  pick(g, /Sleep/);
  Math.random = was;
  assert.ok(!g.camping);
  assert.equal(g.world.lights.length, lights);
  assert.ok(g.party.every(p => !p.sit));
  for (let k = 0; k < 2; k++) {
    for (const f of g.foes) f.dispose();
    g.foes = [];
    g.inFight = false;
    g.rest();
    night();
    g.ui.at = g.ui.dlg = null;
    run(g, 0.5);
    assert.ok(!g.camping, 'closing the window puts out the fire');
  }
  assert.deepEqual(g.flags.told, { brannoc: 3, isaude: 3 });
  assert.ok(g.party[1].ch.bond && g.party[2].ch.bond);
  assert.equal(g.chapter('brannoc'), null);
});
test('the epilogue has something to say about every choice', () => {
  const g = setup('fighter', 'l1', ['brannoc', 'wren']);
  for (const kind of ['home', 'break', 'rope'])
    for (const sc of [
      {},
      {
        wick: 'rest',
        choir: 'rest',
        parley: 'truce',
        hermit: 'home',
        apprentice: 'home',
        choirloft: 'freed',
        odo: 'deal',
        watch: 'hold',
        glass: 'gave',
      },
      { hermit: 'bait', apprentice: 'slain' },
    ])
      for (const bond of [{}, { brannoc: ['let'], wren: ['read'] }, { brannoc: ['hard', 'swear'], wren: ['burn'] }]) {
        g.flags.sc = sc;
        g.flags.bond = bond;
        const L = M.epilogue(g, kind);
        assert.ok(L.length >= 2);
        for (const q of L) assert.ok((q.t || q).length > 60 && !/undefined/.test(q.t || q));
        assert.equal(new Set(L.map(q => q.t || q)).size, L.length);
      }
});
