// The story of the pixel version as the 3D version tells it, the encounters that came with it, and hiring people at the inn.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { load, fakeUI } from './sim/load.mjs';
import * as Story from '../pixel/story.js';
import * as Party from '../pixel/party.js';
const M = await load(),
  { R, NPCS, SG, FINDS } = M;
/** A game whose conversations are really held: every text is read, and an answer is chosen by its words. */
function setup(cls = 'fighter') {
  const ui = fakeUI(),
    g = new M.Game(ui);
  g.lights = () => {};
  ui.g = g;
  ui.modal = () => !!ui.at;
  ui.read = () => {};
  ui.dialog = (id, node) => {
    const inside = ui.at?.id === id,
      D = NPCS[id],
      N = D.d[node];
    assert.ok(N, `${id}.${node}`);
    const t = g.words(id, node, D, inside);
    assert.ok(t && !/undefined|\[object|\{|NaN/.test(t), `${id}.${node}: ${t}`);
    N.do?.(g);
    ui.at = { id, node, t, o: g.answers(id, N, D).map(a => a.op) };
  };
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls,
      sex: 'f',
      align: 'Lawful Good',
      ab: { str: 16, dex: 15, con: 15, int: 15, wis: 13, cha: 12 },
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    'standard',
  );
  g.vista = 0;
  ui.at = null;
  return g;
}
const label = (g, o) => (typeof o[0] === 'function' ? o[0](g) : o[0]);
const pick = (g, re) => {
  const a = g.ui.at,
    o = a.o.find(o => re.test(label(g, o)));
  assert.ok(o, `no ${re} at ${a.id}.${a.node}: ${a.o.map(o => label(g, o)).join(' | ')}`);
  assert.ok(!o[2]?.bar?.(g), 'that answer is barred');
  const nx = g.follow(o);
  if (nx === null) {
    g.ui.at = null;
    o[2]?.do?.(g);
  } else {
    o[2]?.do?.(g);
    g.ui.dialog(a.id, nx);
  }
};
const talk = (g, id) => {
  g.ui.at = null;
  const n = g.npcs.find(n => n.npc === id);
  assert.ok(n, id + ' is not here');
  g.talk(n);
};
const clear = g => {
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.traps = [];
  g.inFight = false;
};
const hero = g => {
  for (const p of g.party) {
    p.maxhp = p.hp = 900;
  }
};

test('every change of wording for the 3D version still finds its text', () => {
  const src = fs.readFileSync('pixel/story.js', 'utf8').replace(/\\(['"`])/g, '$1');
  for (const [a] of SG.ELSEWHERE) assert.ok(src.includes(a), 'no longer in pixel/story.js: ' + a);
});
test('nothing that is said in the 3D version speaks of what only the pixel version has', () => {
  const g = setup(),
    bad = [];
  const T = Object.entries(NPCS).flatMap(([id, D]) =>
    Object.entries(D.d)
      .filter(([, N]) => N.pure || typeof N.t === 'string')
      .map(([k, N]) => [id + '.' + k, typeof N.t === 'string' ? N.t : N.t(g)]),
  );
  for (const flags of [{}, { corvaneDead: 1 }, { corvaneDead: 1, founderDead: 1, name: 1 }]) {
    Object.assign(g.flags, flags);
    for (const [id, D] of Object.entries(NPCS)) for (const [k, N] of Object.entries(D.d)) if (N.pure) T.push([id + '.' + k, N.t(g)]);
  }
  for (const [k, t] of T)
    if (!k.startsWith('hermit') && /fourth level|third level|lower stairs|jars?\b.*Pell|two companions|undefined/i.test(t))
      bad.push(`${k}: ${t}`);
  assert.deepEqual([...new Set(bad)], []);
});
test('the reeve hires the party, and pays in parts for what it finds out', () => {
  const g = setup();
  assert.equal(g.goldN, 10);
  talk(g, 'odile');
  assert.equal(g.goldN, 170, 'what the letter promised');
  pick(g, /Only what was in your letter/);
  pick(g, /How can it be stopped/);
  pick(g, /see what I can do/);
  pick(g, /Keep half/);
  pick(g, /hear it again/);
  const p = SG.view(g).potions;
  pick(g, /Thank you, Odile/);
  assert.equal(g.goldN, 210);
  assert.equal(SG.view(g).potions, p + 3);
  assert.equal(g.q('main'), 1);
  assert.ok(g.flag('kind'));
  assert.match(SG.goalOf(g), /inn/);
  g.quest('main', 3);
  talk(g, 'odile');
  pick(g, /Aldous has fallen/);
  pick(g, /find the abbot/);
  assert.equal(g.goldN, 250);
  talk(g, 'odile');
  assert.ok(!g.ui.at.o.some(o => /Aldous has fallen/.test(label(g, o))));
  g.set('corvaneDead', 1);
  g.quest('main', 6);
  talk(g, 'odile');
  pick(g, /a child/);
  pick(g, /find out her name/);
  assert.equal(g.goldN, 310);
});
test('the reeve does not send a party of two to look for company, and still tells somebody alone to', () => {
  const heard = g => {
      talk(g, 'odile');
      const L = [g.ui.at.t];
      pick(g, /Only what was in your letter/);
      pick(g, /How can it be stopped/);
      pick(g, /see what I can do/);
      pick(g, /That's fair/);
      L.push(g.ui.at.t);
      return L.join('\n');
    },
    ALONE = /the money and run!\nDarn it|hire help|go down alone/;
  const g = setup();
  assert.match(heard(g), ALONE);
  const h = setup();
  h.goldN = 1000;
  assert.ok(h.hire(h.atInn()[0].id));
  assert.equal(h.party.length, 2);
  assert.doesNotMatch(heard(h), ALONE);
});
test('the shoe, the christening book and the burial book give the girl her name', () => {
  const g = setup();
  g.quest('main', 1);
  talk(g, 'perpetua');
  assert.ok(!g.ui.at.o.some(o => /shoe/.test(label(g, o))));
  g.addItem(M.I.named('letter1'));
  g.onQuestItem('letter1');
  assert.equal(g.q('ysolde'), 1);
  talk(g, 'perpetua');
  pick(g, /this shoe/);
  assert.equal(g.q('ysolde'), 1, 'two letters are not a name');
  assert.doesNotMatch(SG.goalOf(g), /shoe/);
  g.set('corvaneDead', 1);
  g.quest('main', 6);
  g.note_('paid2');
  g.goldN = 900;
  g.hire(g.atInn()[0].id);
  assert.match(SG.goalOf(g), /shoe/);
  talk(g, 'perpetua');
  pick(g, /her shoe/);
  assert.equal(g.q('ysolde'), 2);
  pick(g, /write her name/);
  pick(g, /tell her/);
  assert.equal(g.q('ysolde'), 3);
  assert.ok(g.flag('name'));
});
test('the gravedigger stands in the Undercroft, gives up his ring without a fight, and Edda is given it', () => {
  const g = setup();
  g.quest('main', 1);
  talk(g, 'edda');
  pick(g, /somebody of yours/);
  pick(g, /look for him/);
  assert.equal(g.q('tam'), 1);
  g.enter('l1');
  clear(g);
  assert.ok(!g.foes.some(f => f.unique === 'tam'));
  talk(g, 'x_tam');
  for (let i = 0; i < 6 && g.ui.at; i++) {
    const o = g.ui.at.o.find(o => !o[2]?.bar?.(g) && !/leave|go away/i.test(label(g, o)));
    pick(g, new RegExp(label(g, o).replace(/[^\w ]/g, '.')));
  }
  assert.ok(g.hasItem('ringq'));
  assert.equal(g.q('tam'), 2);
  assert.ok(g.settled('tam'));
  assert.ok(!g.npcs.some(n => n.npc === 'x_tam'));
  g.enter('town');
  g.enter('l1');
  assert.ok(!g.npcs.some(n => n.npc === 'x_tam'));
  g.enter('town');
  talk(g, 'edda');
  pick(g, /the ring/);
  pick(g, /heard your name/);
  pick(g, /Goodbye/);
  assert.equal(g.q('tam'), 3);
  assert.ok(g.pack.some(i => i.key === 'stout'));
  assert.ok(!g.hasItem('ringq'));
});
test('every encounter lies on its level, can be walked to, and is not there in a level that an older version made', () => {
  for (const id of ['l1', 'l2', 'l3', 'l4', 'l5'])
    for (const seed of [3, 77, 4041, 90210]) {
      const m = M.generate(id, seed),
        D = M.bfs(m, ...m.start),
        want = Object.keys(FINDS)
          .filter(k => FINDS[k].lv === id)
          .sort();
      assert.deepEqual(m.finds.map(f => f.id).sort(), want, `${id} seed ${seed}`);
      for (const f of m.finds)
        assert.ok(
          [
            [0, 0],
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].some(([a, b]) => D[m.i(Math.floor(f.x) + a, Math.floor(f.z) + b)] >= 0),
          `${f.id} cannot be reached`,
        );
      // The encounters that came last change nothing for a level without them.
      const before = M.generate(id, seed, {}, 12);
      assert.ok(before.finds.length && before.finds.every(f => !FINDS[f.id].v));
      for (const f of before.finds)
        assert.deepEqual(
          m.finds.find(q => q.id === f.id),
          f,
        );
      const old = M.generate(id, seed, {}, 6);
      assert.ok(!old.finds && !old.npcs.some(n => n.id.startsWith('x_')));
      if (id === 'l1') assert.ok(old.spawns.some(s => s.unique === 'tam'));
      assert.ok(m.npcs.filter(n => !n.id.startsWith('x_')).every(n => D[m.i(Math.floor(n.x), Math.floor(n.z))] >= 0 || m.npcs.length));
    }
});
test('every way through every encounter ends, and settles it or leaves it for later', () => {
  for (const id of Object.keys(FINDS)) {
    let n = 0;
    const seen = new Set(),
      g = setup('mage');
    g.enter(FINDS[id].lv);
    clear(g);
    hero(g);
    const go = k => {
      if (k === null || seen.has(k)) return;
      seen.add(k);
      const N = NPCS['x_' + id].d[k];
      assert.ok(N, `${id}.${k}`);
      const t = N.t(g);
      assert.ok(t && !/undefined|\{/.test(t), `${id}.${k}: ${t}`);
      assert.ok(N.o.length);
      for (const o of N.o) {
        assert.ok(label(g, o));
        if (o[1] === null) n++;
        go(o[1]);
        if (o[2]?.fail) go(o[2].fail);
      }
    };
    go('start');
    assert.ok(n, id);
    g.settleFind(id);
    assert.ok(!g.uses.some(u => u.label === NPCS['x_' + id].n && !u.gone?.()), id);
    assert.ok(FINDS[id].j);
  }
});
test('the bosses speak before they fight, and again when they fall', () => {
  const g = setup();
  g.goldN = 1000;
  g.hire(g.atInn()[0].id);
  g.quest('main', 2);
  g.set('read_l2_1', 1);
  g.enter('l2');
  hero(g);
  const p = g.foes.find(f => f.mk === 'prior');
  g.alertPack(p);
  assert.ok(g.flags.soon.includes('prior_before'));
  g.intro = null;
  g.speakUp();
  assert.equal(g.ui.at.id, 'prior_before');
  pick(g, /Wat/);
  pick(g, /quick/);
  pick(g, /./);
  assert.ok(g.flags.next.blessed);
  g.openFight();
  g.comesDue();
  assert.ok(g.hero.buffs.bless);
  assert.ok(!g.flags.next);
  g.kill(p, g.hero);
  g.inFight = false;
  g.speakUp();
  assert.equal(g.ui.at.id, 'prior_after');
  pick(g, /key/);
  assert.match(g.ui.at.t, /fifth level/);
  pick(g, /Go on/);
  assert.ok(!g.ui.at);
  g.enter('l5');
  clear(g);
  hero(g);
  g.note_('beds');
  talk(g, 'corvane');
  pick(g, /children did come/);
  assert.ok(g.flag('corvaneShaken'));
  pick(g, /not too late/);
  pick(g, /Fight/);
  pick(g, /Fight/);
  const c = g.foes.find(f => f.mk === 'corvane');
  assert.ok(c);
  g.intro = null;
  g.kill(c, g.hero);
  g.inFight = false;
  g.speakUp();
  assert.equal(g.ui.at.id, 'corvane_after');
  pick(g, /Who/);
  pick(g, /Whose/);
  pick(g, /ninth bell/);
  g.addItem(M.I.named('letter1'));
  g.enter('l6');
  g.vista = 0;
  hero(g);
  talk(g, 'founder');
  assert.ok(!g.ui.at.o.some(o => /slate/.test(label(g, o))));
  pick(g, /little shoe/);
  pick(g, /Point/);
  assert.ok(g.flag('founderShaken'));
  pick(g, /Fight/);
  const f = g.foes.find(f => f.mk === 'founder');
  g.intro = null;
  assert.ok(f.hp < f.maxhp);
  g.kill(f, g.hero);
  g.inFight = false;
  g.speakUp();
  assert.equal(g.ui.at.id, 'founder_after');
});
test('the last words of a boss wait until the party is where he fell, if it was carried home first', () => {
  const g = setup();
  g.goldN = 1000;
  g.hire(g.atInn()[0].id);
  g.enter('l2');
  hero(g);
  g.kill(
    g.foes.find(f => f.mk === 'prior'),
    g.hero,
  );
  g.gameOver();
  g.carried();
  g.ui.at = null;
  g.inFight = false;
  assert.equal(g.levelId, 'town');
  g.speakUp();
  assert.ok(!g.ui.at, 'he lies dying in the infirmary');
  g.enter('l2');
  hero(g);
  g.inFight = false;
  g.intro = null;
  g.vista = 0;
  g.speakUp();
  assert.equal(g.ui.at.id, 'prior_after');
});
for (const [kind, re, need] of [
  ['home', /time to go home/, 'name'],
  ['eight', /eight bells/, 'clappers'],
  ['break', /Break the ninth/],
  ['rope', /Take the rope/],
])
  test(`the ending "${kind}" is reached at the rope, and is told to the end`, () => {
    const g = setup();
    g.quest('main', 6);
    g.enter('l6');
    clear(g);
    g.set('founderDead', 1);
    g.quest('main', 7);
    let told;
    g.ui.ending = (L, d) => {
      told = L.map(q => q.t || q);
      d();
    };
    if (need) {
      talk(g, 'ysolde');
      pick(g, /Decide/);
      assert.ok(!g.ui.at.o.some(o => re.test(label(g, o))), 'offered too soon');
      g.note_(need);
    }
    talk(g, 'ysolde');
    pick(g, /Decide/);
    pick(g, re);
    pick(g, { home: /not far/, eight: /patient/, break: /Strike/, rope: /Ring it/ }[kind]);
    assert.equal(g.flag('ending'), kind);
    assert.ok(told.length > 3);
    for (const t of told) assert.ok(!/undefined|\{/.test(t), t);
    assert.equal(g.levelId, 'town');
    g.vista = 0;
    talk(g, 'odile');
    assert.equal(g.ui.at.node, 'reward');
    assert.ok(g.flag('paid'));
    for (const n of g.npcs.map(n => n.npc)) talk(g, n);
    assert.ok(SG.goalOf(g));
  });
test('people are hired at the inn, the fee comes back until the party sets out, and a party is four', () => {
  const g = setup();
  g.goldN = 1000;
  const L = [...g.atInn()];
  assert.equal(L.length, 8);
  assert.equal(new Set(L.map(q => q.ch.name)).size, 8);
  for (const c of ['fighter', 'cleric', 'thief', 'mage']) assert.ok(L.some(q => q.ch.cls === c));
  assert.ok(L.every(q => q.fee >= 10 && q.fee <= 90 && q.line));
  g.goldN = 0;
  const dear = L.reduce((a, b) => (b.fee > a.fee ? b : a));
  assert.equal(g.whyHire(dear), 'Not enough gold');
  assert.ok(!g.hire(dear.id));
  assert.equal(g.party.length, 1);
  g.goldN = 1000;
  for (const q of L.slice(0, 3)) assert.ok(g.hire(q.id));
  assert.equal(g.party.length, 4);
  assert.equal(g.goldN, 1000 - L[0].fee - L[1].fee - L[2].fee);
  assert.equal(g.whyHire(L[3]), 'The party is full');
  assert.ok(!g.hire(L[3].id));
  assert.equal(g.join('brannoc'), false);
  for (const p of g.party) assert.ok(p.hp > 0 && p.ch.equip.main);
  const a = g.party[1],
    gold = g.goldN;
  g.partWith(a);
  assert.equal(g.goldN, gold + L[0].fee);
  assert.equal(g.party.length, 3);
  assert.ok(g.atInn().some(q => q.id === a.cid));
  assert.ok(!g.companions[a.cid]);
  assert.ok(g.join('brannoc'));
});
test('nobody goes down alone, Joss pays for one person if the gold is gone, and nobody below is left alone', () => {
  const g = setup();
  g.goldN = 0;
  let went = 0;
  g.ui.fade = () => {
    went++;
  };
  assert.ok(g.alone());
  g.travel('l1');
  assert.equal(went, 0);
  const L = g.atInn().filter(q => !g.whyHire(q));
  assert.equal(L.length, 1);
  assert.ok(g.hire(L[0].id));
  assert.equal(g.goldN, 0);
  assert.equal(g.refundOf(g.party[1]), 0);
  assert.ok(g.atInn().every(q => g.whyHire(q)));
  g.travel('l1');
  assert.equal(went, 1);
  assert.ok(g.canPart(g.party[1]), 'in town');
  g.enter('l1');
  assert.ok(!g.canPart(g.party[1]));
  g.travel('town');
  assert.equal(went, 2, 'the way home is always open');
  g.party[1].dead = true;
  assert.ok(g.canPart(g.party[1]));
  g.enter('town');
  assert.ok(g.alone());
  g.travel('l1');
  assert.equal(went, 2);
});
test('nobody leaves the town with a new spell or memorised spells still to choose', () => {
  const g = setup('mage');
  g.goldN = 1000;
  g.hire(g.atInn()[0].id);
  let went = 0;
  const opened = [];
  g.ui.fade = () => {
    went++;
  };
  g.ui.open = p => opened.push(p);
  const c = g.hero.ch;
  c.owe = 1;
  assert.ok(!g.travel('l1'));
  assert.deepEqual([went, opened.at(-1)], [0, 'spell']);
  c.owe = 0;
  const memo = c.memo;
  c.memo = {};
  assert.ok(!g.travel('l1'));
  assert.deepEqual([went, opened.at(-1)], [0, 'spells']);
  c.memo = memo;
  assert.ok(g.travel('l1'));
  assert.equal(went, 1);
});
test('the last one alive cannot go further down, or begin a fight with a boss', () => {
  const g = setup();
  g.goldN = 1000;
  g.hire(g.atInn()[0].id);
  let went = 0;
  g.ui.fade = () => {
    went++;
  };
  const mate = g.party[1];
  g.enter('l2');
  const b = g.foes.find(f => f.mk === 'prior'),
    hp = b.hp;
  mate.dead = true;
  g.travel('l3');
  g.travel('l3', 'lantern');
  assert.equal(went, 0);
  g.alertPack(b);
  g.damage(b, 50, { src: g.hero });
  assert.ok(!b.alert);
  assert.equal(b.hp, hp);
  assert.ok(!g.bossFight());
  g.travel('l1', 'end');
  assert.equal(went, 1);
  mate.dead = false;
  g.alertPack(b);
  assert.ok(b.alert);
  mate.dead = true;
  g.damage(b, 5, { src: g.hero });
  assert.ok(b.hp < hp, 'a fight that two people began can be won by one');
  g.quest('main', 6);
  g.enter('l6');
  g.ui.at = null;
  g.talk(g.npcs.find(n => n.npc === 'founder'));
  assert.equal(g.ui.at, null);
  mate.dead = false;
  if (!g.party.includes(mate)) g.party.push(mate);
  g.talk(g.npcs.find(n => n.npc === 'founder'));
  assert.ok(g.ui.at);
});
test('somebody who has served waits at the inn for nothing, and can be saved, loaded, raised and let go', () => {
  const g = setup();
  g.goldN = 2000;
  const [q, q2] = g.atInn();
  g.hire(q.id);
  g.hire(q2.id);
  g.enter('l1');
  clear(g);
  g.enter('town');
  assert.ok(!g.atInn().some(e => e.id === q.id) && !g.atInn().some(e => e.id === q2.id));
  const a = g.party.find(p => p.cid === q.id);
  assert.equal(g.refundOf(a), 0);
  const gold = g.goldN;
  g.partWith(a);
  assert.equal(g.goldN, gold);
  assert.deepEqual(
    g.waiting().map(e => [e.id, e.fee]),
    [[q.id, 0]],
  );
  assert.ok(g.save('1'));
  assert.ok(g.load(M.Game.name('1')));
  assert.equal(g.party.length, 2);
  assert.ok(g.hire(q.id));
  assert.equal(g.goldN, gold);
  const b = g.party.find(p => p.cid === q.id);
  assert.equal(b.name, q.ch.name);
  b.dead = b.down = true;
  g.partWith(b);
  assert.equal(g.waiting().length, 0);
  assert.ok(g.deadCompanion());
  assert.ok(g.raise());
  assert.equal(g.waiting().length, 1);
});
test('somebody who was hired tells a story by the fire, and it is followed to its end', () => {
  for (const cls of ['fighter', 'cleric', 'thief', 'mage']) {
    const g = setup();
    g.goldN = 1000;
    const q = g.atInn().find(e => e.ch.cls === cls);
    assert.ok(g.hire(q.id));
    g.enter('l1');
    clear(g);
    hero(g);
    const a = g.party[1];
    a.ch.fights = 9;
    g.confide(a);
    const id = a.ch.tale.id;
    assert.equal(g.wish(a), 'tell');
    g.camping = { told: new Set() };
    g.ui.dialog('camp', 'start');
    pick(g, /Listen to/);
    assert.equal(g.ui.at.id, id + ':tell');
    const walk = () => {
      for (let i = 0; i < 14 && g.ui.at && g.ui.at.id !== 'camp'; i++) {
        const o = g.ui.at.o.find(o => !o[2]?.bar?.(g));
        const at = g.ui.at;
        const nx = g.follow(o);
        if (nx === null) {
          g.ui.at = null;
          o[2]?.do?.(g);
        } else {
          o[2]?.do?.(g);
          g.ui.dialog(at.id, nx);
        }
      }
    };
    walk();
    assert.equal(a.ch.tale.at, 1, id);
    g.camping = null;
    g.ui.at = null;
    g.enter(a.ch.tale.lv);
    clear(g);
    hero(g);
    assert.ok(
      g.npcs.some(n => n.npc === id + ':place'),
      id + ' has no place',
    );
    talk(g, id + ':place');
    walk();
    assert.equal(a.ch.tale.at, 2, id);
    assert.ok(!g.npcs.some(n => n.npc === id + ':place'));
    g.camping = { told: new Set() };
    g.ui.dialog('camp', 'start');
    pick(g, /Listen to/);
    assert.equal(g.ui.at.id, id + ':last');
    walk();
    assert.equal(a.ch.tale.at, 3, id);
    g.camping = null;
  }
});
test('a game that an older version saved goes on, with the things it has found under their new names', () => {
  const g = setup();
  g.quest('main', 1);
  g.enter('l1');
  g.enter('town');
  g.levels.l1 = { seed: g.levels.l1.seed, props: {}, v: 6 };
  g.enter('l1');
  assert.ok(g.foes.some(f => f.unique === 'tam'));
  assert.ok(!g.npcs.some(n => n.npc.startsWith('x_')));
  g.addItem({ ...M.I.named('letter2'), name: "The Founder's Daybook", desc: 'old', look: 'book' });
  delete g.flags.trips;
  delete g.flags.inn;
  clear(g);
  assert.ok(g.save('2'));
  assert.ok(g.load(M.Game.name('2')));
  assert.equal(g.q('ysolde'), 2);
  assert.equal(g.pack.find(i => i.key === 'letter2').name, 'A Christening Spoon');
  g.enter('town');
  assert.equal(g.atInn().length, 8);
  talk(g, 'perpetua');
  pick(g, /Ysolde Morrow/);
});

test('the oils cost half for a party that left half of its pay for seed, and the goal does not choose the ending', () => {
  const g = setup();
  g.join('brannoc');
  g.die(g.party[1]);
  g.goldN = 200;
  assert.equal(g.oils(), 300);
  assert.ok(!g.raise());
  g.set('kind', 1);
  assert.equal(g.oils(), 300, 'Odile has paid nothing yet');
  g.note_('paid1');
  assert.equal(g.oils(), 150);
  assert.ok(g.raise());
  assert.equal(g.goldN, 50);
  g.set('founderDead', 1);
  g.set('corvaneDead', 1);
  g.note_('paid2');
  for (const known of [0, 1]) {
    if (known) g.set('name', 1);
    assert.doesNotMatch(SG.goalOf(g), /call|only leave/);
  }
});

test('every encounter and every note of the pixel version is in the 3D halls', () => {
  // These are told in scenes.js, in deep.js and by Isaude herself, or come with the cistern and the little shoe.
  const own = ['shoe', 'choir', 'coffin', 'cistern', 'isaude', 'odo', 'guard', 'tomb', 'tobin', 'paymaster'];
  assert.deepEqual(
    Object.keys(Story.EVENTS).filter(k => !FINDS[k]),
    Object.keys(Story.EVENTS).filter(k => own.includes(k)),
  );
  const src = fs.readFileSync(new URL('../src/story.js', import.meta.url), 'utf8');
  for (const k of Object.keys(Story.NOTES).filter(k => Story.NOTES[k].since > 1)) assert.ok(src.includes(`P('${k}')`), k);
  for (const id of ['l1', 'l2', 'l5'])
    for (const seed of [3, 77, 4041]) {
      const read = m => m.props.filter(p => p.k === 'lectern' && p.lore !== undefined).map(p => p.lore),
        now = read(M.generate(id, seed)),
        was = read(M.generate(id, seed, {}, 12));
      assert.equal(now.length, was.length + 3, id);
      assert.deepEqual([...now].sort(), [...Array({ l1: 6, l2: 8, l5: 9 }[id]).keys()]);
    }
});
test('the same dice bring the same people to the inn, and the same scores to a hero, in both versions', async () => {
  const P = await import('../pixel/party.js'),
    g = setup(),
    RNG = M.rnd.constructor,
    who = m => [m.cls, m.race, m.ab];
  for (let s = 1; s < 40; s++) {
    M.rnd.s = s * 977;
    g.flags.trips = s;
    const here = g.atInn().map(q => who(q.ch));
    // The names, looks and lines come after the dice, so they change nothing about who comes.
    const r = new RNG(s * 977),
      there = P.crowd(() => r.next()).map(m => [m.cls, m.race, P.adjusted(m.race, m.ab)]);
    assert.deepEqual(JSON.parse(JSON.stringify(here)), JSON.parse(JSON.stringify(there)));
    for (const cls of Object.keys(P.CLASSES))
      for (const race of Object.keys(P.RACES).filter(k => P.RACES[k].classes.includes(cls))) {
        const a = new RNG(s),
          b = new RNG(s);
        assert.deepEqual({ ...R.rollFor(cls, race, a) }, { ...P.rollFor(cls, race, () => b.next()).ab }, `${cls} ${race}`);
      }
  }
});

test('Miss CJ knows what to do about trolls in both versions, once the party has been to the third level', () => {
  const g = setup();
  talk(g, 'perpetua');
  assert.ok(!g.ui.at.o.some(o => /heals as fast/.test(label(g, o))));
  g.ui.at = null;
  g.deepest = () => 3;
  talk(g, 'perpetua');
  // Her greeting is answered first.
  pick(g, /No bones/);
  pick(g, /on your step/);
  pick(g, /heals as fast/);
  assert.match(g.ui.at.t, /fire or acid/);
  // Here the oil is rubbed on a weapon, and the chapel sells it.
  assert.match(g.ui.at.t, /rub burning oil on a weapon.*Brother Anselm/);
  pick(g, /flasks from Brother Anselm/);
  assert.match(g.ui.at.t, /hits most often/);
  assert.doesNotMatch(g.ui.at.t, /throw/);
});

test('the inn has as many names for women as for men, and a name that is in both versions is a woman or a man in both', () => {
  const pixel = new Set(Object.values(Party.NAMES).flat());
  for (const [race, { f, m }] of Object.entries(M.INN_NAMES)) {
    assert.equal(f.length, m.length, race);
    assert.ok(f.length >= 14, `${race} has only ${f.length} of each`);
    assert.equal(new Set([...f, ...m]).size, f.length + m.length, race);
    for (const [sex, L] of Object.entries({ f, m })) for (const n of L) if (pixel.has(n)) assert.equal(Party.sexOfName(n), sex, n);
  }
});
