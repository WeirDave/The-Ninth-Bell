// The hand-made encounters: what each outcome gives, and what it changes later.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
const M = await load(),
  { R, NPCS, dist } = M;
const LV = { choir: 'l1', wick: 'l1', cistern: 'l1', odo: 'l2', tomb: 'l2', watch: 'l2' };
function setup(cls = 'fighter', lvl = null, friends = []) {
  const ui = fakeUI(),
    g = new M.Game(ui);
  g.lights = () => {};
  g.said = [];
  ui.onlog = s => g.said.push(s);
  ui.dialog = (id, node) => {
    if (!node) {
      ui.at = null;
      return;
    }
    const N = NPCS[id].d[node];
    assert.ok(N, `${id}.${node}`);
    const t = typeof N.t === 'function' ? N.t(g) : N.t;
    assert.ok(t && !/undefined|\[object/.test(t), `${id}.${node}: ${t}`);
    N.do?.(g);
    ui.at = { id, node, o: N.o.filter(o => !o[2]?.if || o[2].if(g)) };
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
  for (const f of friends) assert.ok(g.join(f));
  if (lvl) at(g, lvl);
  return g;
}
function at(g, l) {
  g.enter(l);
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.traps = [];
}
const run = (g, s) => {
  for (let t = 0; t < s; t += 0.05) {
    g.tick(0.05);
    clock.run(0.05);
  }
};
const visit = (g, id) => {
  const n = g.npcs.find(n => n.npc === id),
    u = g.uses.find(u => u.scene === id && !u.gone?.());
  assert.ok(n || u, 'nothing to talk to at ' + id);
  if (n) g.talk(n);
  else u.act(u);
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
    g.ui.at = null;
    o[2]?.do?.(g);
  } else {
    o[2]?.do?.(g);
    g.ui.dialog(a.id, nx);
  }
};
const slay = g => {
  for (const f of [...g.foes]) if (!f.dead) g.kill(f, g.hero);
};

test('singing for the choir lays it to rest, gives its reward once, and stays that way', () => {
  const g = setup('cleric', 'l1'),
    n = g.pack.length;
  assert.equal(g.npcs.filter(n => n.npc === 'choir').length, 5);
  visit(g, 'choir');
  pick(g, /missing line/);
  assert.equal(g.deed('choir'), 'rest');
  assert.equal(g.pack.length, n + 1);
  assert.ok(!g.npcs.some(n => n.npc === 'choir'));
  g.enter('town');
  g.enter('l1');
  assert.ok(!g.npcs.some(n => n.npc === 'choir'));
});
test('a fight that is left half finished is still there on returning, and is settled by the last of them', () => {
  const g = setup('fighter', 'l1');
  visit(g, 'choir');
  pick(g, /Attack/);
  pick(g, /Fight/);
  assert.equal(g.deed('choir'), 'fight');
  assert.equal(g.foes.length, 5);
  g.kill(g.foes[0], g.hero);
  assert.equal(g.deed('choir'), 'fight');
  g.enter('town');
  g.enter('l1');
  assert.equal(g.foes.filter(f => f.unique === 'sc_choir').length, 4);
  assert.ok(!g.npcs.some(n => n.npc === 'choir'));
  slay(g);
  assert.equal(g.deed('choir'), 'slain');
});
test('Jem Wick is found in town, and what he says depends on what became of his parents', () => {
  const end = how => {
    const g = setup('fighter', 'l1');
    if (how === 'rest') g.set('read_l1_0', 1);
    visit(g, 'wick');
    pick(g, /alive/);
    if (how === 'rest') pick(g, /ninth row/);
    else if (how === 'sent') pick(g, /late/, true);
    else {
      pick(g, /Stay down/);
      slay(g);
    }
    assert.equal(g.deed('wick'), how);
    run(g, 1);
    assert.ok(!g.uses.some(u => u.scene === 'wick' && !u.gone()));
    g.enter('town');
    return g;
  };
  let g = end('rest');
  g.talk(g.npcs.find(n => n.npc === 'jem'));
  const n = g.pack.length;
  pick(g, /Thank you/);
  assert.equal(g.pack.length, n + 1);
  pick(g, /./);
  g.talk(g.npcs.find(n => n.npc === 'jem'));
  assert.ok(!g.ui.at.o.some(o => /Thank you/.test(o[0])));
  g = end('sent');
  g.talk(g.npcs.find(n => n.npc === 'jem'));
  pick(g, /wait by the well/);
  assert.equal(g.deed('wick'), 'slain');
  g = end('sent');
  g.set('read_l1_0', 1);
  g.talk(g.npcs.find(n => n.npc === 'jem'));
  pick(g, /Take me/);
  assert.equal(g.deed('wick'), 'later');
  g = end('slain');
  g.talk(g.npcs.find(n => n.npc === 'jem'));
  pick(g, /sorry/);
  assert.ok(!setup().npcs.some(n => n.npc === 'jem'), 'he is not in town before');
});
test('draining the cistern uncovers the strongbox, wakes what is in it once, and dries up the town well', () => {
  const g = setup('fighter', 'l1'),
    box = () => g.uses.find(u => /coffer/i.test(u.label) && u.p?.deep),
    pool = g.world.map.pool,
    dry = () => pool.filter(([x, z]) => g.world.walkable(x + 0.5, z + 0.5)).length;
  assert.equal(dry(), 0);
  assert.ok(!box());
  const potion = M.I.potion('heal'),
    before = g.price(potion);
  visit(g, 'cistern');
  pick(g, /Turn the wheel/);
  run(g, 3);
  assert.equal(g.deed('cistern'), 'drained');
  assert.ok(dry() > pool.length - 3);
  assert.ok(box());
  assert.equal(g.foes.filter(f => f.unique === 'cistern').length, 1);
  assert.ok(g.price(potion) > before);
  assert.ok(g.save('2'));
  assert.ok(g.load('2'));
  assert.ok(dry() > 0);
  assert.equal(g.foes.filter(f => f.unique === 'cistern').length, 1);
  g.hero.x = pool[0][0] + 0.5;
  g.hero.z = pool[0][1] + 0.5;
  g.dropAt(M.I.named('stout'), pool[3][0] + 0.5, pool[3][1] + 0.5);
  visit(g, 'cistern');
  pick(g, /Turn the wheel back/);
  run(g, 3);
  assert.equal(dry(), 0);
  assert.ok(g.party.every(p => g.world.walkable(p.x, p.z)));
  assert.ok(
    g.items.every(i => !pool.some(([x, z]) => x === Math.floor(i.x) && z === Math.floor(i.z))),
    'nothing is lost under the water',
  );
  assert.equal(g.foes.filter(f => f.unique === 'cistern' && !f.dead).length, 0);
  assert.equal(g.price(potion), before);
  visit(g, 'cistern');
  pick(g, /Turn the wheel/);
  run(g, 3);
  slay(g);
  visit(g, 'cistern');
  pick(g, /back/);
  run(g, 3);
  visit(g, 'cistern');
  pick(g, /Turn the wheel/);
  run(g, 3);
  assert.equal(g.foes.filter(f => f.unique === 'cistern' && !f.dead).length, 0, 'once killed, it stays dead');
});
test('the strongbox pays out once, whether by swimming or by draining', () => {
  const g = setup('fighter', 'l1');
  visit(g, 'cistern');
  pick(g, /Swim/, true);
  run(g, 1);
  assert.ok(g.items.length > 0);
  pick(g, /./);
  visit(g, 'cistern');
  pick(g, /Turn the wheel/);
  run(g, 3);
  assert.ok(g.uses.find(u => u.p?.deep).label.startsWith('Empty'));
});
test("Brother Odo's bargain gives a name and a word, and is found out in the churchyard", () => {
  const g = setup('fighter', 'l2');
  visit(g, 'odo');
  pick(g, /What do you want/);
  pick(g, /bargain\.$/);
  const xp = g.hero.ch.xp;
  assert.ok(g.flag('priorName') && g.flag('word'));
  pick(g, /./);
  visit(g, 'odo');
  assert.equal(g.hero.ch.xp, xp);
  g.quests.main = 3;
  g.enter('town');
  g.talk(g.npcs.find(n => n.npc === 'edda'));
  pick(g, /graves/);
  pick(g, /I let him live/);
  assert.equal(g.deed('odo'), 'edda');
  g.enter('l2');
  assert.ok(!g.npcs.some(n => n.npc === 'odo'));
});
test('the first abbot gives one weapon, or both at a price, and never twice', () => {
  const has = (g, k) => g.pack.some(i => i?.key === k);
  let g = setup('fighter', 'l2');
  visit(g, 'tomb');
  g.hero.ch.level = 3;
  g.hero.refresh();
  pick(g, /Your soul/);
  assert.equal(g.hero.ch.drained, 1);
  pick(g, /again/);
  pick(g, /Your name/);
  g.ui.at = null;
  visit(g, 'tomb');
  assert.equal(g.ui.at.node, 'choose');
  pick(g, /Matins/);
  assert.ok(has(g, 'matins') && !has(g, 'vespers'));
  assert.ok(!g.uses.some(u => u.scene === 'tomb' && !u.gone()));
  assert.equal(g.foes.length, 0);
  g = setup('fighter', 'l2');
  visit(g, 'tomb');
  pick(g, /Your name/);
  pick(g, /both/);
  assert.ok(has(g, 'matins') && has(g, 'vespers'));
  assert.equal(g.foes.length, 3);
  g = setup('fighter', 'l2');
  const w = g.hero.st.ab.wis;
  visit(g, 'tomb');
  pick(g, /Your name/);
  pick(g, /Keep them/);
  assert.equal(g.hero.st.ab.wis, w + 1);
  assert.ok(!has(g, 'matins'));
});
test('the old guard takes orders once, and each order matters', () => {
  let g = setup('fighter', 'l2', ['brannoc']);
  visit(g, 'watch');
  pick(g, /Brannoc/);
  pick(g, /orders/);
  const xp = g.hero.ch.xp;
  pick(g, /Wait here/);
  visit(g, 'watch');
  assert.equal(g.ui.at.node, 'orders');
  assert.equal(g.hero.ch.xp, xp, 'asking again pays nothing');
  pick(g, /Hold these/);
  assert.equal(g.deed('watch'), 'hold');
  assert.ok(!g.npcs.some(n => n.npc === 'watch'));
  g = setup('fighter', 'l2');
  g.set('word', 1);
  g.quests.main = 3;
  visit(g, 'watch');
  pick(g, /Compline/);
  assert.ok(!g.ui.at.o.some(o => /March/.test(o[0])), 'no marching on a dead prior');
});
test('the Prior suffers for what was done above', () => {
  const fight = f => {
    const g = setup('fighter');
    f(g);
    g.enter('l2');
    g.foes = g.foes.filter(
      f =>
        f.mk === 'prior' ||
        (f.mk === 'ghoul' &&
          dist(
            f,
            g.foes.find(q => q.mk === 'prior'),
          ) < 12) ||
        (f.dispose(), false),
    );
    const p = g.foes.find(f => f.mk === 'prior'),
      gh = g.foes.filter(f => f.mk === 'ghoul').length;
    g.omens(p);
    return { g, p, gh, left: g.foes.filter(f => f.mk === 'ghoul' && !f.dead).length };
  };
  let r = fight(() => {});
  assert.equal(r.p.hp, r.p.maxhp);
  assert.equal(r.left, r.gh);
  assert.ok(!r.p.buffs.held);
  r = fight(g => g.sceneSet('watch', 'march'));
  assert.equal(r.left, 0);
  assert.ok(r.gh > 0 && r.p.hp < r.p.maxhp);
  run(r.g, 2);
  assert.equal(r.g.foes.filter(f => f.mk === 'ghoul' && !f.dead).length, 0);
  r = fight(g => g.sceneSet('choir', 'rest'));
  assert.ok(r.p.buffs.held);
  r = fight(g => g.set('priorName', 1));
  assert.equal(r.p.phase, 1);
  const hp = r.p.hp;
  r.g.omens(r.p);
  assert.equal(r.p.hp, hp, 'only once');
});
test('a level visited in an older save keeps its old layout, and new levels get the encounters', () => {
  const g = setup('fighter', 'l1');
  assert.ok(g.save('2'));
  const k = 'ninthbell.2',
    s = JSON.parse(localStorage.getItem(k)),
    L = (s.g || s).levels || s.levels;
  delete L.l1.v;
  for (const x of ['props', 'foes', 'doors', 'traps', 'known']) x === 'props' ? (L.l1.props = {}) : delete L.l1[x];
  localStorage.setItem(k, JSON.stringify(s));
  assert.ok(g.load('2'));
  assert.ok(!g.world.map.scenes);
  run(g, 1);
  g.enter('l2');
  assert.equal(g.world.map.scenes.length, 3);
});
test('the party is told when an encounter is near', () => {
  const g = setup('fighter', 'l1', ['brannoc']),
    s = g.world.map.scenes.find(s => s.id === 'choir'),
    p = g.freeNear(s.x, s.z);
  g.hero.x = p.x;
  g.hero.z = p.z;
  run(g, 1);
  assert.ok(
    g.said.some(s => /voices are singing/.test(s)),
    g.said.slice(-4).join('|'),
  );
  const n = g.said.length;
  run(g, 1);
  assert.equal(g.said.slice(n).filter(s => /voices are singing/.test(s)).length, 0);
});
