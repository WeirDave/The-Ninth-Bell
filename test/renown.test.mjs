// The party's standing in Vessen, the reeve's bounties, and recognising magical items by lore.
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI } from './sim/load.mjs';
import { LIKED, WARY } from '../pixel/standing.js';
const M = await load(),
  { R, I, NPCS, LN } = M;
function setup(cls = 'fighter', ab = {}) {
  const g = new M.Game(fakeUI());
  g.lights = () => {};
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls,
      sex: 'f',
      align: 'Lawful Good',
      spec: null,
      ab: { str: 15, dex: 13, con: 14, int: 12, wis: 13, cha: 12, ...ab },
      exStr: 50,
      look: { hair: '#222222', cloth: '#333333', cloak: '#444444' },
    }),
    'standard',
  );
  g.quest('main', 1);
  return g;
}
const say = (g, node) => {
  const N = NPCS.odile.d[node],
    t = typeof N.t === 'function' ? N.t(g) : N.t;
  assert.ok(!/undefined|NaN|\[object/.test(t), t);
  return t;
};
const offers = (g, node) => NPCS.odile.d.start.o.find(o => o[1] === node)[2].if(g);

test('a stranger pays the usual price, good deeds lower it and bad ones raise it', () => {
  const g = setup(),
    i = I.mk('plate'),
    p = g.price(i);
  assert.equal(g.standing(), 10);
  assert.equal(p, i.value);
  assert.equal(g.favourText(), '');
  g.sceneSet('choirloft', 'freed');
  assert.equal(g.standing(), 13);
  assert.ok(g.price(i) < p);
  assert.match(g.favourText(), /4\.5% lower/);
  g.sceneSet('choirloft', null);
  g.set('tobinTold', 1);
  assert.equal(g.standing(), 7);
  assert.ok(g.price(i) > p);
  assert.match(g.favourText(), /4\.5% higher/);
});
test('the standing stays between 1 and 20, and buying to sell again never makes money', () => {
  const g = setup();
  Object.assign(g.flags, { kind: 1, eddaTold: 1 });
  Object.assign(g.quests, { tam: 3, isaude: 3, ysolde: 3 });
  for (const [k, v] of [
    ['wick', 'rest'],
    ['watch', 'hold'],
    ['hermit', 'home'],
    ['apprentice', 'home'],
    ['choirloft', 'freed'],
  ])
    g.sceneSet(k, v);
  assert.equal(g.standing(), 20);
  assert.equal(g.regard(), 'Beloved');
  g.hero.st.ab.cha = 25;
  for (const b of ['plate', 'longbow', 'longsword']) {
    const i = I.mk(b);
    assert.ok(g.offer(i) < g.price(i), b);
  }
  const q = setup();
  Object.assign(q.flags, { ending: 'rope', tobinTold: 1, eddaTold: 2 });
  assert.equal(q.standing(), 1);
});
test('the town says when it has changed its mind, once, and not on the first visit', () => {
  const g = setup(),
    said = [];
  g.ui.onlog = s => said.push(s);
  g.markers();
  assert.ok(!said.some(s => /standing/.test(s)));
  g.sceneSet('choirloft', 'freed');
  g.markers();
  g.markers();
  assert.deepEqual(
    said.filter(s => /standing in Vessen/.test(s)),
    ['Your standing in Vessen has risen to 13 out of 20: Welcome'],
  );
});
test('the reeve has an opinion at every standing', () => {
  const g = setup();
  for (let n = 1; n <= 20; n++) {
    g.standing = () => n;
    assert.match(say(g, 'opinion'), /[.]$/);
  }
});

test('the reeve names the enemies that were missed on visited levels, and only those', () => {
  const g = setup();
  assert.equal(g.postBounties().length, 0);
  say(g, 'bounty');
  g.enter('l1');
  const f = g.foes.find(f => f.champ);
  g.enter('town');
  assert.match(say(g, 'bounty'), new RegExp(f.name));
  assert.equal(g.flags.champs.length, 1);
  say(g, 'bounty');
  assert.equal(g.flags.champs.length, 1);
  g.enter('l1');
  const e = g.foes.find(q => q.champ),
    shown = [];
  g.ui.toast = s => shown.push(s);
  g.meet(e);
  g.meet(e);
  assert.deepEqual(shown, [e.name], 'it is still introduced when it is met');
  assert.equal(g.flags.champs.length, 1);
});
test('the reeve describes no more than three enemies at a time, and the journal has the rest', () => {
  const g = setup();
  for (const id of ['l1', 'l2', 'l3', 'town']) g.enter(id);
  assert.match(say(g, 'bounty'), /There are 2 more besides/);
  assert.equal(g.wanted().length, 5);
});
test('a bounty is paid once, is more on deeper levels, and raises the standing', () => {
  const g = setup();
  for (const [id, gold] of [
    ['l1', 100],
    ['l3', 300],
  ]) {
    g.enter(id);
    const f = g.foes.find(f => f.champ);
    g.meet(f);
    g.kill(f, g.hero);
    g.enter('town');
    assert.ok(offers(g, 'claim'));
    const was = g.goldN,
      st = g.standing();
    assert.match(say(g, 'claim'), new RegExp(f.name));
    assert.equal(g.goldN, was + gold);
    assert.equal(g.standing(), st + 1);
    assert.ok(!offers(g, 'claim'));
    assert.equal(g.claimBounties(), 0);
  }
});
test('enemies killed in a game saved before there were bounties can still be claimed', () => {
  const g = setup();
  g.flags.champs = [{ name: 'Rake the Swift', m: 'gnoll', at: 'l3', marks: ['swift'], dead: 1 }];
  delete g.flags.standing;
  g.save('6');
  const q = new M.Game(fakeUI());
  q.lights = () => {};
  assert.ok(q.load('6'));
  assert.equal(q.earned().length, 1);
  assert.equal(q.claimBounties(), 300);
});

test('lore grows with level, fastest for mages and thieves', () => {
  const at = (cls, lv, ab) => {
    const h = setup(cls, ab).hero;
    h.st.lv = lv;
    return LN.loreOf(h);
  };
  assert.equal(at('fighter', 5), 5);
  assert.equal(at('thief', 5), 15);
  assert.equal(at('mage', 5, { int: 17 }), 20);
  assert.equal(at('mage', 9, { int: 18 }), 37);
});
test('better magic takes more lore', () => {
  const e = n => LN.loreFor(I.enchant(I.mk('longsword'), n));
  assert.deepEqual([e(1), e(2), e(3)], [10, 20, 30]);
  assert.ok(LN.loreFor(I.named('prot1')) < LN.loreFor(I.named('ogre')));
  assert.ok(LN.loreFor(I.named('ogre')) <= 40);
});
test('an item is recognised when it is picked up, or when somebody has learned enough', () => {
  const g = setup('mage', { int: 17 }),
    h = g.hero,
    sword = I.enchant(I.mk('longsword'), 1);
  g.pack = [];
  g.addItem(sword);
  assert.equal(sword.known, false);
  h.ch.xp = 1e5;
  g.levelHero();
  assert.equal(h.st.lv, 2);
  assert.equal(sword.known, true, '2 levels of 3 and 5 for Intelligence make 11');
  const next = I.enchant(I.mk('mace'), 1);
  g.addItem(next);
  assert.ok(next.known);
  const hard = I.enchant(I.mk('mace'), 3);
  g.addItem(hard);
  assert.ok(!hard.known);
});
test('the dead recognise nothing', () => {
  const g = setup('fighter');
  g.join('wren');
  const w = g.party[1];
  w.st.lv = 9;
  const i = I.enchant(I.mk('mace'), 1);
  w.dead = true;
  assert.equal(g.appraise(i), null);
  w.dead = false;
  assert.equal(g.appraise(i), w);
});
test('no two parts of the game define the same function, because the later one would replace the other', () => {
  const src = fs.readFileSync(new URL('../src/game.js', import.meta.url), 'utf8'),
    L = /const PARTS = \[([^\]]+)\]/.exec(src)[1].match(/\w+/g),
    own = {};
  assert.deepEqual([...L].sort(), Object.keys(M.MIXINS).sort());
  for (const m of L)
    for (const k of Object.keys(M.MIXINS[m])) {
      assert.ok(!own[k], `${k} is in both ${own[k]} and ${m}`);
      own[k] = m;
      assert.ok(!new RegExp(`^  (async |get |set )?${k}\\(.*\\) \\{$`, 'm').test(src), `${k} is in ${m} and in game.js`);
    }
});

// ---------- by the rules of the pixel version
const px = () => {
  const g = setup();
  g.diffId = 'ordinary';
  assert.ok(g.px);
  return g;
};
test('answers count as in the pixel version, and Vessen says so', () => {
  const g = px(),
    L = [];
  g.log = s => L.push(s);
  assert.equal(g.fame(), 0);
  g.pay({ fame: 2, flag: 'giftdoors' });
  g.pay({ fame: 2, flag: 'giftdoors' });
  assert.equal(g.fame(), 2, 'an answer with a flag counts once');
  g.pay({ fame: 2, flag: 'kind' });
  assert.equal(g.fame(), 4, 'and so does the seed, which has a flag of its own');
  assert.equal(g.trust(), 0);
  assert.ok(L.includes('Vessen will think better of you.'));
  for (let i = 0; i < 2; i++) g.pay({ fame: -1, flag: 'pellno' + i, mark: 'peeked' });
  assert.equal(g.fame(), 3, 'and so does one with a mark');
  g.pay({ fame: LIKED - 3 });
  assert.equal(g.trust(), 1);
  g.pay({ fame: WARY - LIKED });
  assert.equal(g.trust(), -1);
  assert.ok(L.includes('Vessen does not trust you any more.'));
  assert.equal(g.regard(), 'Doubted');
  g.pay({ mark: 'supper' });
  assert.equal(g.flags.px.supper, 1);
});
test('prices, fees and greetings follow what Vessen thinks', () => {
  const at = fame => {
      const g = px();
      g.flags.esteem = fame;
      return g;
    },
    [bad, mid, good] = [WARY, 0, LIKED].map(at),
    i = I.mk('ringj');
  i.value = 1000;
  assert.ok(good.price(i) < mid.price(i) && mid.price(i) < bad.price(i));
  assert.ok(Math.abs(good.price(i) / i.value - 0.9) < 0.01);
  const plate = [bad, mid, good].map(g => g.price(I.mk('plate')));
  assert.ok(
    plate.every(p => p === plate[0]),
    'Bastien asks everybody the same',
  );
  for (const g of [bad, mid, good]) g.goldN = 9999;
  const q = mid.atInn().find(e => e.fee >= 50);
  assert.equal(mid.asking(q), q.fee);
  assert.ok(good.asking(q) < q.fee && bad.asking(q) > q.fee);
  assert.match(good.feeText(), /10% less/);
  assert.equal(mid.feeText(), '');
  const words = g => {
    g.words('odile', 'start', NPCS.odile, false);
    return g.words('odile', 'start', NPCS.odile, false);
  };
  const said = [good, bad, mid].map(words);
  assert.equal(new Set(said).size, 3);
  assert.ok(said.every(t => !/[{}]/.test(t)));
});
test('hiring somebody and letting them go again does not make them cheaper', () => {
  const g = px();
  Object.assign(g, { goldN: 5000 });
  g.flags.esteem = LIKED;
  const q = g.atInn().find(e => e.fee >= 50),
    { id, fee } = q,
    gold = g.goldN;
  g.save = () => true;
  assert.ok(g.hire(id));
  g.partWith(g.party.find(p => p.cid === id));
  assert.equal(g.goldN, gold);
  assert.equal(g.atInn().find(e => e.id === id).fee, fee);
});
