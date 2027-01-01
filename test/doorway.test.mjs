// Locks with numbers, and what can be tried at a closed door, in the 3D version.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FOES } from '../pixel/foes.js';
import { load, fakeUI, clock } from './sim/load.mjs';
const M = await load(),
  { R } = M;
const hero = (cls, name = 'Ada') =>
  R.makeCharacter({
    name,
    race: 'human',
    cls,
    sex: 'f',
    align: 'Lawful Good',
    spec: null,
    ab: { str: 15, dex: 15, con: 14, int: 15, wis: 15, cha: 17 },
    exStr: 50,
    look: { hair: '#222', cloth: '#333', cloak: '#444' },
  });
/** A party in front of a door of the Undercroft with these enemies in the room behind it. Nothing else is on the level. */
function before(cls = 'fighter', kinds = ['skeleton', 'skeleton', 'skeleton', 'zombie', 'zombie', 'zombie'], mode = 'turns') {
  const g = new M.Game(fakeUI());
  g.lights = () => {};
  g.start(hero(cls), 'standard', mode);
  g.seed = 7;
  g.join('brannoc');
  g.join('wren');
  g.enter('l1');
  for (const f of g.foes) f.dispose();
  Object.assign(g, { foes: [], traps: [], items: [] });
  g.opt.auto = {};
  g.ui.open = p => (g.ui.last = p);
  g.ui.closeAll = () => (g.ui.last = null);
  const W = g.world,
    m = W.map;
  let at;
  for (const o of W.doors) {
    if (o.hidden || o.locked) continue;
    const r = m.rooms.find(q => q.id === o.d.room),
      free = [];
    if (r.type === 'end' || r.type === 'start') continue;
    for (let z = r.z; z < r.z + r.h; z++) for (let x = r.x; x < r.x + r.w; x++) if (m.walk(x, z)) free.push({ x: x + 0.5, z: z + 0.5 });
    const out = [-2, 2]
      .map(k => ({ x: o.x + (o.d.horiz ? 0 : k), z: o.z + (o.d.horiz ? k : 0) }))
      .find(p => W.walkable(p.x, p.z) && !(p.x >= r.x && p.x < r.x + r.w && p.z >= r.z && p.z < r.z + r.h));
    if (free.length > 25 && out) {
      at = { o, r, free, out };
      break;
    }
  }
  assert.ok(at, 'a door with a room');
  at.free.sort((a, b) => Math.hypot(a.x - at.o.x, a.z - at.o.z) - Math.hypot(b.x - at.o.x, b.z - at.o.z));
  kinds.forEach((k, i) => g.spawnFoe({ m: k, ...at.free[6 + i * 2] }));
  for (const p of g.party) {
    Object.assign(p, at.out, { path: null });
    p.refresh = () => {};
    p.hp = p.maxhp = 400;
  }
  return { g, ...at };
}
/** The result of the next roll at a door. */
const sure = (g, k, ok) => {
  M.rnd.i = (lo, hi) => (ok ? lo : hi);
  try {
    return g.tryAt(k);
  } finally {
    delete M.rnd.i;
  }
};
const run = (g, s, f = () => false) => {
  for (let t = 0; t < s && !f(); t += 0.05) {
    g.tick(0.05);
    clock.run(0.05);
  }
};

test('the party stops at a closed door with enemies behind it, on foot and by clicking, and stepping back leaves it closed', () => {
  const { g, o, r } = before();
  assert.ok(g.stopAt(o, g.hero));
  assert.equal(g.ui.last, 'door');
  g.stepBack();
  assert.ok(!o.isOpen && !g.atDoor);
  g.uses.find(u => u.door === o).act();
  assert.ok(g.atDoor && !o.isOpen);
  g.stepBack();
  g.goto(g.hero, { x: r.cx + 0.5, z: r.cz + 0.5 });
  if (g.world.doors.filter(q => q.d.room === r.id).length === 1 && r.deg === 1) {
    run(g, 5, () => g.atDoor);
    assert.ok(g.atDoor);
  }
  g.atDoor ||= null;
  if (!g.atDoor) g.stopAt(o, g.hero);
  g.goIn();
  assert.ok(o.isOpen && !g.atDoor);
});
test('whoever opens a door by clicking it goes into the room, and does not stay in front of it', () => {
  for (const how of ['open', 'talk', 'sneak']) {
    const { g, o, r } = before('fighter', undefined, 'real'),
      within = a => a.x >= r.x && a.x < r.x + r.w && a.z >= r.z && a.z < r.z + r.h;
    g.uses.find(u => u.door === o).act();
    assert.ok(g.atDoor && !within(g.lead));
    if (how === 'open') g.goIn();
    else {
      sure(g, how, true);
      g.goOnAtDoor();
    }
    assert.ok(o.isOpen);
    run(g, 6, () => within(g.lead));
    assert.ok(within(g.lead), how);
  }
});
test('an empty room, a room that has noticed the party, and somebody inside are no reason to stop', () => {
  const { g, o, r } = before();
  const f = g.foes[0];
  f.alert = true;
  assert.ok(!g.stopAt(o, g.hero));
  f.alert = false;
  assert.ok(!g.stopAt(o, { side: 'party', x: r.cx, z: r.cz }));
  assert.ok(!g.stopAt(o, { ...f, side: 'foe' }));
  g.sendOff([...g.foes]);
  assert.ok(!g.stopAt(o, g.hero));
});
test('one person listens for free, everybody has one attempt, and nobody learns beforehand what cannot work', () => {
  const { g, o } = before('cleric', ['rat', 'rat', 'rat']);
  g.stopAt(o, g.hero);
  let W = g.waysIn();
  assert.equal(W.find(q => q.k === 'listen').who.ch.cls, 'thief');
  assert.ok(W.every(q => !q.why));
  assert.equal(g.inside(), '');
  sure(g, 'prayer', true);
  assert.ok(!g.atDoor.said.ok && !g.atDoor.said.roll, 'a prayer for rats');
  g.goOnAtDoor();
  sure(g, 'listen', true);
  assert.match(g.inside(), /three Giant Rats/i);
  g.goOnAtDoor();
  W = g.waysIn();
  assert.equal(W.find(q => q.k === 'listen').why, 'It worked');
  assert.equal(W.find(q => q.k === 'prayer').why, 'Nobody here can be laid to rest');
  assert.equal(W.find(q => q.k === 'talk').why, 'They do not understand words');
  assert.ok(W.slice(-2).every(q => q.opens));
});
test('talking can clear a room, with experience and without gold, and otherwise makes the enemies harder', () => {
  let { g, o } = before();
  const xp = g.hero.ch.xp;
  g.stopAt(o, g.hero);
  assert.ok(sure(g, 'talk', true));
  assert.equal(g.foes.length, 0);
  assert.ok(g.hero.ch.xp > xp);
  assert.ok(!g.items.length);
  g.goOnAtDoor();
  assert.ok(o.isOpen);
  ({ g, o } = before());
  const hp = g.foes.map(f => f.maxhp);
  g.stopAt(o, g.hero);
  sure(g, 'talk', false);
  g.goOnAtDoor();
  assert.equal(g.waysIn().find(q => q.k === 'talk').why, 'Tried already');
  g.goIn();
  for (const f of g.foes) g.alertPack(f);
  run(g, 8, () => g.fight?.begun);
  assert.ok(g.fight.begun);
  g.foes.forEach((f, i) => assert.equal(f.maxhp, Math.round(hp[i] * 1.25)));
});
test('talking and praying at a door bring the bonus for going on without resting, like a fight', () => {
  for (const [k, cls] of [
    ['talk', 'fighter'],
    ['prayer', 'cleric'],
  ]) {
    const [rested, on] = [0, 5].map(streak => {
      const { g, o } = before(cls),
        all = [...g.foes];
      g.flags.streak = streak;
      g.stopAt(o, g.hero);
      const xp = g.hero.ch.xp;
      assert.ok(sure(g, k, true) && g.atDoor.said.ok, k);
      const gone = all.filter(f => !g.foes.includes(f)),
        killed = gone.reduce((n, f) => n + Math.round(f.M.xp * 1.7 * g.diff.xp * (1 + g.unrested())), 0);
      assert.ok(gone.length && g.hero.ch.xp > xp);
      assert.equal(g.atDoor.said.xp, g.award(killed), k);
      return g.worthOf(gone);
    });
    assert.ok(Math.abs(on / rested - 1.25) < 0.03, `${k}: ${rested}, ${on}`);
  }
});
test('bosses, champions and whoever carries something for the story do not leave their post', () => {
  const { g, o } = before();
  g.foes[0].drop = 'ringq';
  g.stopAt(o, g.hero);
  sure(g, 'talk', true);
  assert.ok(!g.atDoor.said.ok);
  assert.equal(g.foes.length, 6);
});
test('a door that is broken in knocks four down and gives the party the first round, and one that holds does the opposite', () => {
  for (const ok of [true, false]) {
    const { g, o } = before();
    g.stopAt(o, g.hero);
    sure(g, 'door', ok);
    g.goOnAtDoor();
    assert.ok(o.isOpen);
    assert.ok(g.foes.every(f => f.alert));
    run(g, 6, () => g.turns?.n);
    assert.equal(g.foes.filter(f => f.buffs.prone).length, ok ? 4 : 0);
    const first = g.turns.order.slice(0, 3).map(q => !!q.a.foe);
    assert.deepEqual(first, ok ? [false, false, false] : [true, true, true]);
  }
});
test('sneaking in leaves the enemies unaware and the party unseen', () => {
  const { g, o } = before();
  g.stopAt(o, g.hero);
  sure(g, 'sneak', true);
  g.goOnAtDoor();
  assert.ok(o.isOpen && g.party.every(p => p.buffs.stealth));
  assert.ok(g.foes.every(f => !f.alert));
  assert.equal(g.edge(g.hero, g.foes[0]).hit, 4);
  assert.equal(g.edge(g.hero, g.foes[0]).hit, 0);
});
test('a prayer lays some of the dead to rest, a broken ward stays broken in a saved game, snares hold and an oath scares', () => {
  for (const [cls, k] of [
    ['cleric', 'prayer'],
    ['mage', 'marks'],
    ['ranger', 'snare'],
    ['paladin', 'oath'],
  ]) {
    const { g, o } = before(cls),
      n = g.foes.length,
      ac = g.foes[0].ac(),
      sv = g.foes.length;
    g.stopAt(o, g.hero);
    assert.ok(sure(g, k, true), k);
    assert.ok(g.atDoor.said.ok, k);
    g.goOnAtDoor();
    assert.ok(g.atDoor, 'the door is still closed after ' + k);
    if (k === 'prayer') assert.equal(g.foes.length, n - 1);
    g.goIn();
    for (const f of g.foes) g.alertPack(f);
    run(g, 6, () => g.fight?.begun);
    if (k === 'snare') assert.equal(g.foes.filter(f => f.immobile).length, 4);
    if (k === 'oath') assert.equal(g.foes.filter(f => f.fear > 0).length, 4);
    if (k === 'marks') {
      assert.equal(g.foes[0].ac(), ac + 2);
      g.capture();
      assert.equal(g.levels.l1.foes.filter(f => f.ward).length, sv);
    }
  }
});
test('what was tried is in the saved game, and cannot be tried again after loading', () => {
  const { g, o } = before();
  g.stopAt(o, g.hero);
  sure(g, 'talk', false);
  g.stepBack();
  assert.ok(g.save('1') !== false);
  const T = JSON.parse(JSON.stringify(g.levels.l1.tries));
  assert.ok(g.load(M.Game.name('1')));
  assert.deepEqual(JSON.parse(JSON.stringify(g.levels.l1.tries)), T);
});
test('every enemy who counts as one of the dead at a door is one, and none is left out', () => {
  for (const [k, q] of Object.entries(M.D.MONSTERS)) {
    if (!q.boss) assert.equal(!!q.rank, !!FOES[M.KIN[k]]?.undead, k);
  }
});

const lockOf = (o = {}) => {
  const { g } = before('thief');
  let end;
  g.workLock('p1', { pen: 10, ...o }, b => (end = b));
  return { g, Q: g.atLock, end: () => end };
};
test('a lock tells how many numbers are right and misplaced, opens when all are right, and brings experience', () => {
  const { g, Q, end } = lockOf(),
    xp = g.hero.ch.xp;
  assert.equal(Q.lock.code.length, 3);
  Q.lock.code = [2, 4, 5];
  assert.equal(g.tryNumbers([2, 5, 1]), 'go on');
  assert.deepEqual(g.dials().said, [{ guess: [2, 5, 1], right: 1, wrongPlace: 1 }]);
  assert.deepEqual(g.dials().set, [2, 5, 1], 'the dials start on the last guess');
  const left = g.dials().left;
  assert.equal(g.tryNumbers([2, 5, 1]), null, 'the same numbers again');
  assert.equal(g.dials().left, left);
  assert.equal(g.tryNumbers([2, 4, 5]), 'open');
  assert.equal(end(), false);
  assert.ok(g.hero.ch.xp > xp);
});
test('a lock jams after seven wrong guesses, stays so, and its needle strikes once', () => {
  const { g, Q, end } = lockOf({ needle: 1 });
  g.lightness = () => 0;
  assert.ok(Q.lock.trap > 0);
  Q.lock.code = [6, 6, 6];
  const hp = Q.by.hp;
  assert.deepEqual(
    [1, 2, 3, 4, 5]
      .flatMap(n => [
        [n, 1, 1],
        [n, 2, 2],
      ])
      .slice(0, 7)
      .map(q => g.tryNumbers(q)),
    [...Array(6).fill('go on'), 'jam'],
  );
  assert.ok(Q.by.hp < hp);
  assert.equal(g.tryNumbers([...Q.lock.code]), null);
  g.atLock = null;
  g.workLock('p1', {}, () => {});
  assert.equal(g.atLock.lock.left, 0);
  g.atLock.done = Q.done;
  g.breakLock();
  assert.equal(end(), true);
});
test('a good thief has more guesses, and a lock from an older game starts again unless it has jammed', () => {
  const { g } = lockOf();
  g.lightness = () => 65;
  assert.equal(g.dials().left, 8);
  g.tryNumbers(g.atLock.lock.code.map(c => (c % 6) + 1));
  assert.equal(g.dials().left, 7);
  const L = g.levels.l1;
  L.locks.p2 = { code: [3, 4, 5], left: 2, trap: 4, log: [{ guess: [3, 1, 2] }] };
  L.locks.p3 = { code: [3, 4, 5], left: 0, trap: 0, log: [{ guess: [3, 1, 2] }] };
  g.workLock('p2', {}, () => {});
  assert.deepEqual([g.atLock.lock.left, g.atLock.lock.trap, g.atLock.lock.log.length], [7, 4, 0]);
  g.workLock('p3', {}, () => {});
  assert.equal(g.atLock.lock.left, 0);
});
test('the name of a chest says whether it is still locked', () => {
  const { g } = before('thief');
  let u;
  for (let s = 1; s < 30 && !u; s++) {
    g.enter('town');
    g.seed = s;
    delete g.levels.l1;
    g.enter('l1');
    u = g.uses.find(q => q.d?.kind === 'chest' && q.p.locked && !q.p.mimic);
  }
  assert.match(u.label, /locked/);
  u.act();
  g.tryNumbers([...g.atLock.lock.code]);
  assert.equal(u.label, 'Empty chest');
});
test('a chest that is broken open has no potions, and one that is picked opens as before', () => {
  const { g } = before('thief');
  for (let n = 0; n < 60; n++) g.chestLoot({ q: 1, x: g.hero.x, z: g.hero.z, broken: true });
  assert.ok(g.items.length > 60);
  assert.ok(!g.items.some(i => i.item?.base === 'potion'));
  for (let n = 0; n < 60; n++) g.chestLoot({ q: 1, x: g.hero.x, z: g.hero.z });
  assert.ok(g.items.some(i => i.item?.base === 'potion'));
});
test('a locked door leads on to the screen at the door once it is picked, and wakes everybody when it is broken', () => {
  for (const broken of [false, true]) {
    const { g, o } = before('thief');
    o.locked = true;
    const at = g.world.doors.indexOf(o);
    g.uses.find(u => u.door === o).act();
    assert.equal(g.ui.last, 'lock');
    assert.ok(g.levels.l1.locks['d' + at]);
    if (broken) g.breakLock();
    else g.tryNumbers([...g.atLock.lock.code]);
    assert.ok(!o.locked && !g.atLock);
    assert.equal(o.isOpen, broken);
    assert.equal(!!g.atDoor, !broken);
    assert.equal(
      g.foes.every(f => f.alert),
      broken,
    );
  }
});
test('in a free-flowing fight, what worked at the door shows as well', () => {
  const { g, o } = before('fighter', undefined, 'free');
  g.stopAt(o, g.hero);
  sure(g, 'door', true);
  g.goOnAtDoor();
  run(g, 8, () => g.fight?.begun);
  assert.equal(g.foes.filter(f => f.buffs.prone).length, 4);
  assert.ok(g.foes.every(f => f.buffs.stun));
});
test('a prayer also lays a single one to rest, and then there is nobody left to fight', () => {
  const { g, o } = before('cleric', ['skeleton']);
  assert.ok(g.stopAt(o, g.hero));
  assert.ok(sure(g, 'prayer', true));
  assert.match(g.atDoor.said.plain, /^It worked\. The only one in there lies down for good/);
  assert.equal(g.foes.length, 0);
  g.goOnAtDoor();
  assert.ok(o.isOpen && !g.atDoor && !g.fight);
  // Two of them are as in the pixel version: one always stays.
  const two = before('cleric', ['skeleton', 'skeleton']);
  two.g.stopAt(two.o, two.g.hero);
  sure(two.g, 'prayer', true);
  assert.equal(two.g.foes.length, 1);
  // Somebody with a key or a name stays as well.
  const one = before('cleric', ['skeleton']);
  one.g.foes[0].drop = 'key';
  one.g.stopAt(one.o, one.g.hero);
  sure(one.g, 'prayer', true);
  assert.equal(one.g.foes.length, 1);
});
