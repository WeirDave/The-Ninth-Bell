// Everything that somebody can carry in the pixel version, in this one: it is the same thing there and back, the same people can use it, and it has the same numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI, clock } from './sim/load.mjs';
import { GEAR, placeOf } from '../pixel/rules.js';
import { WEAPONS, mayUse } from '../pixel/weapons.js';
import { CLASSES } from '../pixel/party.js';
import { fits } from '../pixel/saga.js';
import { full } from '../pixel/sheet.js';
import { isPair } from '../pixel/classes.js';
const M = await load(),
  { R, I, D, MS, PX } = M,
  KEYS = Object.keys(GEAR),
  NAMED = KEYS.filter(k => !GEAR[k].rolled),
  NEW = Object.keys(I.BASES).filter(b => I.BASES[b].rare),
  ROUND = 1.7,
  AB = { str: 17, dex: 15, con: 16, int: 17, wis: 16, cha: 17 };
const make = (cls, level = 1, race = 'human') =>
  R.makeCharacter({ name: 'Ada', race, cls, spec: cls === 'fighter' ? 'sword' : null, ab: { ...AB }, exStr: 50, look: {}, level });
/** Somebody of any class of the pixel version, with only what `canUse` and `putOn` look at. */
const anybody = cls => ({ cls, race: 'human', measured: 1, equip: {} });
function setup(cls, equip = {}, diff = 'standard', mode = 'free', level = 5) {
  const g = new M.Game(fakeUI());
  g.lights = () => {};
  g.poseActor = a => {
    a.op = 1;
    a.rig.group.position.set(a.x, 0, a.z);
  };
  g.start(make(cls, level), diff, mode);
  g.enter('l1');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.traps = [];
  g.opt.auto = {};
  g.hero.ch.equip = equip;
  g.hero.refresh();
  g.hero.hp = g.hero.maxhp = 400;
  return g;
}
function foe(g, m = 'ogre', far = 1.2) {
  const h = g.hero,
    // Somewhere that far away with nothing in between.
    q = Array.from({ length: 40 }, (_, i) => [h.x + Math.cos(i * 0.16) * far, h.z + Math.sin(i * 0.16) * far]).find(
      ([x, z]) => g.world.walkable(x, z, 0.3) && g.world.clear(h.x, h.z, x, z) && g.foes.every(f => Math.hypot(f.x - x, f.z - z) > 1),
    );
  assert.ok(q, 'there is no room');
  const f = g.spawnFoe({ m, x: q[0], z: q[1] });
  f.hp = f.maxhp = 9000;
  f.alert = true;
  f.target = h;
  return f;
}
/** Whether there is room for an enemy to step back from the hero. */
const roomBehind = (g, f) => {
  const h = g.hero;
  return g.world.walkable(f.x + (f.x - h.x) * 0.5, f.z + (f.z - h.z) * 0.5, 0.3);
};
/** Strikes until `n` blows have hit, and calls `then` after each of them. */
function hits(g, f, n, then = () => {}, o = {}) {
  for (let i = 0, got = 0; got < n && i < n * 60; i++) {
    f.hp = 9000;
    g.strike(g.hero, f, o);
    if (f.hp < 9000) {
      got++;
      then();
    }
  }
}

test('every weapon of the pixel version has its like here', () => {
  assert.deepEqual([...new Set(Object.values(MS.SAME))].sort(), Object.keys(WEAPONS).sort());
  assert.equal(NEW.length, 14);
  for (const k in WEAPONS) {
    const i = PX.armOf({ k, plus: 0 });
    assert.equal(I.BASES[i.base].t, 'weapon', k);
    assert.equal(i.pix, undefined);
    assert.deepEqual(PX.keyOf(i), { k, plus: 0 });
    assert.deepEqual(PX.keyOf(PX.armOf({ k, plus: 3 })), { k, plus: 3 });
  }
  assert.deepEqual(PX.keyOf(PX.armOf({ k: 'bow', plus: 1, shot: 4 })), { k: 'bow', plus: 1, shot: 4 });
});
test('every find comes back as the same find, and can be read', () => {
  for (const k of KEYS) {
    const i = PX.itemOf(k);
    assert.equal(i.pix, k);
    assert.equal(PX.keyOf(i), k);
    assert.equal(PX.keyOf(structuredClone(i)), k, 'a saved one too');
    assert.equal(i.name, GEAR[k].n);
    assert.ok(i.desc?.length > 10 && !/undefined|NaN|null/.test(i.desc), `${k}: ${i.desc}`);
    assert.doesNotMatch(i.desc, /square|never used up/, `${k} speaks of things that are not here`);
    assert.ok(i.plus || Object.keys(i.props).length, `${k} does nothing`);
    assert.ok(i.value > 0 && Number.isInteger(i.value), k);
    assert.ok(I.isMagic(i), k);
  }
  assert.equal(PX.itemOf('nonsense'), null);
  assert.equal(PX.itemOf('constructor'), null);
});
test('the same people can use a find in both versions, and it goes where it belongs', () => {
  const at = {
    weapon: 'main',
    offhand: 'off',
    head: 'helm',
    hands: 'gloves',
    feet: 'boots',
    ring: 'ring1',
    neck: 'amulet',
    legs: 'legs',
    armour: 'armor',
  };
  for (const cls of Object.keys(CLASSES))
    for (const k of KEYS) {
      const ch = anybody(cls),
        i = PX.itemOf(k),
        may = fits(k, { cls, wep: cls.includes('cleric') ? 'mace' : cls.startsWith('mage') ? 'dirk' : 'short' });
      assert.equal(R.canUse(ch, i), may, `${cls} ${k}`);
      if (!may) continue;
      const slot = Object.entries(R.putOn(ch, i).E).find(e => e[1] === i)?.[0];
      assert.equal(slot, k === 'lantern' ? 'belt' : ['cloak', 'soot'].includes(k) ? 'cloak' : at[placeOf(k)], k);
    }
});
test('people with the numbers of the pixel version have the same ones with every find', () => {
  let n = 0;
  for (const cls of Object.keys(CLASSES).filter(c => !isPair(c)))
    for (const k of KEYS) {
      if (!mayUse(cls, GEAR[k].arm || 'staff') && GEAR[k].arm) continue;
      const wep = cls === 'mage' ? 'dirk' : cls === 'cleric' ? 'mace' : 'short',
        who = { cls, race: 'human', wep };
      if (!fits(k, who)) continue;
      const ch = MS.adopt(make(cls, 4)),
        i = PX.itemOf(k);
      ch.equip = { main: PX.armOf({ k: wep }) };
      ch.equip = R.putOn(ch, i).E;
      const s = R.derive(ch),
        // A find that is a weapon takes the place of the ordinary one.
        F = full({
          ...who,
          ab: ch.ab,
          level: 4,
          rolls: ch.rolls,
          talents: [],
          finds: [k],
          plus: { w: 0, a: 0 },
          wep: GEAR[k].arm || wep,
        }),
        W = WEAPONS[GEAR[k].arm || wep],
        why = `${cls} ${k}`;
      assert.equal(s.ac, F.ac, why + ' armour class');
      assert.equal(s.hit, F.hit + (W.hit || 0), why + ' to hit');
      assert.equal(s.maxhp, F.max, why + ' hit points');
      const bare = { ...ch, equip: { main: PX.armOf({ k: GEAR[k].arm || wep }) } },
        B = full({ ...who, ab: ch.ab, level: 4, rolls: ch.rolls, talents: [], finds: [], plus: { w: 0, a: 0 }, wep: GEAR[k].arm || wep });
      const b = R.derive(bare);
      assert.equal(s.dmg - b.dmg, F.dmg - B.dmg, why + ' damage');
      assert.ok(Math.abs((s.pace - b.pace) * ROUND * 4.7 - (F.mv - B.mv)) < 0.01, why + ' squares');
      assert.equal(s.pow - b.pow, F.pow - B.pow, why + ' harder to resist');
      assert.equal(s.mend, GEAR[k].regen || 0, why);
      n++;
    }
  assert.ok(n > 1000, `${n} compared`);
});
test('what is only here has its nearest like there, or none', () => {
  const plain = o => ({ ...I.mk('longsword'), ...o });
  assert.equal(PX.keyOf(I.named('cinder')), 'cinder');
  assert.equal(PX.keyOf(I.named('shortwatch')), 'hedge');
  assert.equal(PX.keyOf(I.named('founderplate')), 'plate');
  assert.equal(PX.keyOf(I.named('matins')), 'sword+2');
  assert.equal(PX.keyOf(I.named('scholar')), 'robe+3');
  assert.deepEqual(PX.keyOf(I.mk('handaxe')), { k: 'axe', plus: 0 });
  assert.equal(PX.keyOf(plain({ plus: 1 })), 'sword+1');
  assert.equal(PX.keyOf(plain({ plus: 2, props: { fire: '1d4' } })), 'sword+2-flame');
  assert.equal(PX.keyOf({ ...I.mk('scale'), plus: 2 }), 'mail+2');
  assert.equal(PX.keyOf({ ...I.mk('scale'), plus: 2 }, 'fighter'), 'plate+2', 'made for whoever wears it');
  assert.equal(PX.keyOf({ ...I.mk('leather'), plus: 1 }, 'thief+mage'), 'robe+1');
  assert.equal(PX.keyOf({ ...I.mk('buckler'), plus: 1 }), 'shield+1');
  for (const i of [
    null,
    I.mk('plate'),
    I.potion('heal'),
    plain({ plus: 1, known: false }),
    I.named('hill'),
    I.named('letter1'),
    { base: 'nothing' },
  ])
    assert.equal(PX.keyOf(i), null);
  // Whatever it says is something that is really there.
  const FOUND =
    'matins widow gravel longwatch oathaxe tower ash quillrain sexton hushmail nightleather pilgrim ogre speedb prot2 cloake regen'.split(
      ' ',
    );
  for (const k of FOUND) assert.ok(GEAR[PX.keyOf(I.named(k))], k);
});
test('the smith improves what was rolled, and not what has a name of its own', () => {
  const g = setup('fighter');
  g.goldN = 1e6;
  g.flags.iron = 99;
  const i = PX.itemOf('sword+2-flame'),
    r = PX.itemOf('robe+1'),
    own = PX.armOf({ k: 'spear', plus: 1 });
  assert.equal(g.improve(i), true);
  assert.equal(i.pix, 'sword+3-flame');
  assert.equal(i.name, GEAR['sword+3-flame'].n);
  assert.equal(i.desc, PX.itemOf('sword+3-flame').desc);
  assert.equal(PX.keyOf(i), 'sword+3-flame');
  assert.equal(g.improve(r), true);
  assert.equal(PX.keyOf(r), 'robe+2');
  assert.equal(g.improve(own), true);
  assert.deepEqual(PX.keyOf(own), { k: 'spear', plus: 2 });
  for (const k of NAMED) assert.equal(g.temper(PX.itemOf(k)), null, k);
  g.hero.ch.equip = { main: PX.itemOf('sword2') };
  for (let n = 0; n < 5; n++) g.sharpen('any', 1);
  assert.equal(PX.keyOf(g.hero.ch.equip.main), 'sword2');
  g.hero.ch.equip = { main: PX.itemOf('axe+1') };
  g.sharpen('w', 1);
  assert.equal(PX.keyOf(g.hero.ch.equip.main), 'axe+2');
  assert.equal(g.hero.ch.equip.main.name, 'Battle Axe +2');
});
test('the words of a find in a saved game are those of today', () => {
  const o = { bag: [{ ...PX.itemOf('pilgrim'), name: 'Old name', desc: 'Old words.' }] };
  I.refreshText(o, D.SPELLS);
  assert.deepEqual([o.bag[0].name, o.bag[0].desc], [GEAR.pilgrim.n, PX.itemOf('pilgrim').desc]);
});
test('a saved game keeps the finds that somebody wears', () => {
  const g = setup('cleric', { main: PX.itemOf('vespers'), legs: PX.itemOf('greaves'), belt: PX.itemOf('lantern') });
  g.save('1');
  assert.ok(g.load(M.Game.name('1')));
  const E = g.hero.ch.equip;
  assert.deepEqual(
    [E.main, E.legs, E.belt].map(i => PX.keyOf(i)),
    ['vespers', 'greaves', 'lantern'],
  );
});
for (const diff of ['standard', 'ordinary'])
  for (const mode of ['free', 'turns'])
    test(`the fourteen weapons can be used in a fight: ${diff}, ${mode}`, () => {
      for (const b of NEW) {
        const cls = Object.keys(R.CLASSES).find(c => mayUse(c, MS.SAME[b])),
          g = setup(cls, { main: I.mk(b) }, diff, mode),
          h = g.hero,
          w = h.st.w;
        assert.ok(R.canUse(h.ch, h.ch.equip.main), `${cls} ${b}`);
        const f = foe(g, 'ogre', w.range ? 3 : 1.2);
        let hurt = 0;
        const was = g.damage;
        g.damage = function (t, n, o) {
          if (t === f && o?.src === h) hurt += n;
          t.hp = 9000;
          return was.call(this, t, 0.001, o);
        };
        f.buff('held', 9999);
        for (let i = 0; i < 1200 && !hurt; i++) {
          h.hp = 400;
          f.buff('held', 9999);
          if (mode === 'free' ? h.cd <= 0 && !h.act : g.mover === h) g.tryAttack(h, f);
          g.tick(0.05);
          clock.run(0.05);
        }
        assert.ok(hurt > 0, `${b} does no damage`);
      }
    });
test('a crossbow takes a round to load, except with the Gloves of the Endless Quiver', () => {
  for (const measured of [0, 1]) {
    const ch = make('fighter', 5);
    if (measured) MS.adopt(ch);
    ch.equip = { main: I.mk('crossbow') };
    assert.equal(R.derive(ch).apr, 0.5);
    ch.equip.gloves = PX.itemOf('quiver');
    assert.equal(R.derive(ch).apr, 1);
  }
});
test('in turns, a crossbow shoots in every second round', () => {
  for (const [gloves, want] of [
    [null, 5],
    [PX.itemOf('quiver'), 10],
  ]) {
    const g = setup('fighter', { main: I.mk('crossbow'), gloves }, 'ordinary', 'turns'),
      h = g.hero,
      f = foe(g, 'ogre', 3),
      shots = [];
    const was = g.fx.shoot;
    g.fx.shoot = function (o) {
      if (o.k === 'bolt') shots.push(g.turns.n);
      return was.call(this, o);
    };
    let first = 0;
    for (let i = 0; i < 9000 && !(first && g.turns?.n >= first + 10); i++) {
      h.hp = 400;
      f.hp = 9000;
      f.buff('held', 9999);
      if (g.mover === h) {
        first ||= g.turns.n;
        if (!h.act && (g.turns.acted || !g.tryAttack(h, f)) && !h.act && !g.turns.swings) g.endTurn();
      }
      g.tick(0.05);
      clock.run(0.05);
    }
    assert.ok(Math.abs(shots.length - want) <= 1, `${shots}`);
  }
});
test('the whip and the trident hold, the hammer on a pole knocks down, and holy water burns the dead', () => {
  for (const [b, k] of [
    ['whip', 'pinned'],
    ['trident', 'pinned'],
    ['lucerne', 'prone'],
  ]) {
    const g = setup('fighter', { main: I.mk(b) }),
      f = foe(g);
    let n = 0;
    hits(g, f, 300, () => {
      n += !!f.buffs[k];
      f.buffs = {};
    });
    assert.ok(n > 20 && n < 220, `${b}: ${n}`);
  }
  const g = setup('ranger', { main: I.mk('blowgun') }),
    dead = foe(g, 'skeleton'),
    live = foe(g, 'ogre');
  hits(g, dead, 1, undefined, { ranged: true });
  hits(g, live, 1, undefined, { ranged: true });
  assert.ok(dead.buffs.scald);
  assert.ok(!live.buffs.scald);
});
test('a throwing knife from hiding is a Backstab for a thief', () => {
  const g = setup('thief', { main: I.mk('knives') }),
    f = foe(g, 'ogre', 3);
  let most = 0;
  for (let i = 0; i < 60; i++) {
    g.hero.buff('stealth', 9);
    f.hp = 9000;
    g.strike(g.hero, f, { ranged: true });
    most = Math.max(most, 9000 - f.hp);
  }
  assert.ok(most > 8, `${most}`);
});
test('what the finds do beside their numbers happens', () => {
  // Every spell once more after a rest.
  let g = setup('mage', { main: PX.itemOf('reader') });
  const once = c => {
    const L = Object.keys(c.memo).filter(k => c.memo[k] > 0);
    assert.ok(L.length);
    for (const k of L) assert.equal(c.ready[k], c.memo[k] + 1, k);
  };
  g.fullPrep(g.hero);
  once(g.hero.ch);
  g = setup('cleric', { main: I.mk('mace'), belt: PX.itemOf('lantern') });
  g.fullPrep(g.hero);
  once(g.hero.ch);
  // Whoever strikes the armour of Morrow is burned.
  g = setup('fighter', { main: I.mk('longsword'), armor: PX.itemOf('casting') });
  let f = foe(g),
    burnt = 0;
  for (let i = 0; i < 200; i++) {
    f.hp = 9000;
    g.hero.hp = 400;
    g.strike(f, g.hero);
    if (f.hp < 9000) burnt++;
  }
  assert.ok(burnt > 5, `${burnt}`);
  // The hammer rings through the one beside, and the hands push.
  g = setup('fighter', { main: PX.itemOf('tenth'), gloves: PX.itemOf('founder') });
  const L = [];
  for (let n = 0; n < 3; n++) L.push(foe(g));
  f = L.find(q => roomBehind(g, q));
  const near = L.filter(q => q !== f).sort((p, q) => M.dist(p, f) - M.dist(q, f))[0],
    far = () => Math.hypot(f.x - g.hero.x, f.z - g.hero.z),
    was = far();
  hits(g, f, 1);
  assert.ok(near.hp < 9000);
  assert.ok(far() > was, 'it stands further away');
  // The mantle hides, and the crown answers a fall.
  g = setup('thief', { main: I.mk('dagger'), cloak: PX.itemOf('soot') });
  g.sooty();
  assert.ok(g.hero.buffs.stealth);
  g = setup('fighter', { helm: PX.itemOf('warden') });
  g.join('wren');
  g.inFight = true;
  g.alone_(g.party[1]);
  assert.ok(g.hero.buffs.haste);
  // The beads protect whoever is healed.
  g = setup('cleric', { amulet: PX.itemOf('beads') });
  g.inFight = true;
  g.cure(g.hero, g.hero, 5);
  assert.ok(g.hero.buffs.beads);
  // Lay on Hands once more.
  const ch = make('paladin', 5);
  ch.abilUsed = { layhands: 1 };
  assert.equal(M.laysOn(ch), false);
  ch.equip = { main: PX.itemOf('oath') };
  assert.equal(M.laysOn(ch), true);
});
test('Longshadow keeps about half of the shots from hiding a secret', () => {
  const g = setup('ranger', { main: PX.itemOf('longshadow') }),
    f = foe(g, 'ogre', 4);
  let n = 0;
  for (let i = 0; i < 300; i++) {
    g.hero.buffs = {};
    g.hero.buff('stealth', 30);
    f.hp = 9000;
    g.strike(g.hero, f, { ranged: true });
    n += !!g.hero.buffs.stealth;
  }
  assert.ok(n > 100 && n < 200, `${n}`);
});
test('Bastien sells the fourteen, after everything that he sold before', () => {
  const g = setup('fighter'),
    L = g.shopStock('smith');
  assert.deepEqual(
    L.slice(-14).map(i => i.base),
    NEW,
  );
  assert.ok(L.slice(0, -14).every(i => !I.BASES[i.base].rare));
});
test('nobody finds one of the fourteen by chance', () => {
  for (let n = 0; n < 3000; n++) assert.ok(!I.BASES[I.genItem(1 + (n % 6), 1, D.SPELLS, new Set()).base].rare);
});
