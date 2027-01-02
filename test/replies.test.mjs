// The answers in the 3D version's conversations have to fit what has just been said, whatever the party has done before.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI } from './sim/load.mjs';
const M = await load(),
  { R, NPCS } = M;
function setup(flags = {}, quests = {}) {
  const ui = fakeUI(),
    g = new M.Game(ui);
  g.lights = () => {};
  ui.g = g;
  ui.dialog = () => {};
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls: 'fighter',
      sex: 'f',
      align: 'Lawful Good',
      spec: null,
      ab: { str: 15, dex: 13, con: 14, int: 12, wis: 13, cha: 12 },
      exStr: 50,
      look: { hair: '#222222', cloth: '#333333', cloak: '#444444' },
    }),
    'standard',
  );
  Object.assign(g.flags, flags);
  Object.assign(g.quests, quests);
  return g;
}
/** What stands on the screen at one point of a conversation. */
const at = (g, id, k = 'start') => {
  const N = NPCS[id].d[k],
    t = typeof N.t === 'function' ? N.t(g) : N.t;
  N.do?.(g);
  assert.doesNotMatch(t, /undefined|\[object|\$\{/);
  const o = g.answers(id, N, NPCS[id]).map(q => q.op);
  assert.ok(o.length, `${id}.${k} has no answer`);
  return { t, o: o.map(q => q[0]), to: s => o.find(q => q[0] === s)?.[1] };
};

test('Edda is not told what Tam did when he heard her name by somebody who never said it to him', () => {
  const said = 'Yes. He stopped when he heard your name.',
    g = setup({}, { tam: 2 });
  assert.ok(!at(g, 'edda', 'ring').o.includes(said));
  g.note_('called');
  assert.ok(at(g, 'edda', 'ring').o.includes(said));
  const y = at(g, 'edda', 'yes');
  assert.equal(g.q('tam'), 2);
  at(g, 'edda', y.to('Goodbye, Edda.'));
  assert.equal(g.q('tam'), 3);
  assert.ok(g.found.has('stout'));
});
test('nobody is thanked for a service that was refused for want of gold', () => {
  const g = setup();
  g.goldN = 0;
  g.companions.wren = { dead: true, ch: { ab: { con: 10 } } };
  g.unknowns = () => 1;
  g.identifyAll = () => 0;
  for (const [id, k] of [
    ['bastien', 'silver'],
    ['anselm', 'raise'],
    ['perpetua', 'ident'],
  ])
    assert.ok(!at(g, id, k).o.includes('Thank you.'), id);
  g.identifyAll = () => 2;
  assert.deepEqual(at(g, 'perpetua', 'ident').o, ['Thank you.']);
});
test('a companion who is turned down by a full party gets an answer to that', () => {
  const g = setup();
  g.join = () => false;
  assert.deepEqual(at(g, 'wren', 'join').o, ['Another time, then.']);
  assert.deepEqual(at(g, 'isaude', 'join').o, ['Then I know where to find you.']);
  assert.equal(g.levelId, 'town');
  assert.doesNotMatch(at(g, 'corvin', 'join').t, /go up to the town/);
  assert.doesNotMatch(at(g, 'isaude', 'join').t, /wait for you in town/);
});
test('Bastien asks about the smoke of the furnace, and only while it burns', () => {
  const q = 'Halvard Morrow, the old bellfounder.',
    deep = g => {
      g.levels.l5 = {};
      return g;
    },
    g = deep(setup({}, { main: 5 }));
  assert.match(at(g, 'bastien').t, /metal down there/);
  assert.ok(at(g, 'bastien').o.includes(q));
  const e = deep(setup({ ended: 1, founderDead: 1, ending: 'home' }, { main: 8 }));
  assert.doesNotMatch(at(e, 'bastien').t, /down there/);
  assert.ok(!at(e, 'bastien').o.includes(q));
  assert.doesNotMatch(at(e, 'bastien', 'owe').t, /stop to that noise/);
  const w = setup({}, { iron: 3 });
  assert.match(at(w, 'bastien').t, /How is that weapon/);
  assert.ok(at(w, 'bastien').o.includes('The weapon you made is perfect.'));
  assert.equal(at(w, 'bastien', 'forge').o.at(-1), 'Let me think about it first.');
});
test('Anselm is not told that Isaude is alive when she has fallen since', () => {
  const g = setup({}, { isaude: 2 });
  assert.ok(at(g, 'anselm').o.includes('Sister Isaude is alive.'));
  g.companions.isaude = { dead: true };
  const n = at(g, 'anselm');
  assert.ok(!n.o.includes('Sister Isaude is alive.'));
  assert.match(at(g, 'anselm', n.to('It was Sister Isaude. She was alive when I found her, but she has fallen since.')).t, /call her back/);
});
test('people speak of the dead and of the bell in the right tense', () => {
  const g = setup({ corvaneDead: 1, founderDead: 1, name: 1 }, { main: 7 });
  assert.ok(at(g, 'anselm').o.includes('The abbot is at rest now.'));
  assert.ok(!at(g, 'anselm').o.includes('What sort of man is the abbot?'));
  assert.doesNotMatch(at(g, 'apprentice', 'home').t, /calls up the dead/);
  for (const ending of ['home', 'break', 'rope']) {
    const e = setup({ ended: 1, founderDead: 1, corvaneDead: 1, ending, paid: 1 }, { main: 8 });
    e.sceneSet('wick', 'sent');
    assert.doesNotMatch(at(e, 'jem').t, /second night/);
    assert.ok(at(e, 'jem').o.includes('I am sorry, Jem.'));
    assert.equal(/whole night through/.test(at(e, 'odile').t), ending !== 'rope');
    assert.doesNotMatch(at(e, 'odile', 'opinion').t, /fighting that bell/);
    assert.ok(!at(e, 'perpetua').o.includes("I'm going down to her now."));
    assert.ok(at(e, 'odile').o.every(o => !/What should we do|a child/.test(o)));
  }
});
test('Nan can be told whose candles she lights', () => {
  const q = 'The child was called Ysolde Morrow.',
    g = setup();
  assert.ok(!at(g, 'nan').o.includes(q));
  g.set('name', 1);
  assert.ok(at(g, 'nan').o.includes(q));
  at(g, 'nan', 'named');
  assert.ok(!at(g, 'nan').o.includes(q));
  assert.match(at(g, 'nan').t, /^Ysolde/);
});
test('Master Ferrin is not promised the death of a beast that is dead already', () => {
  const g = setup();
  g.levelId = 'l4';
  g.foes = [{ mk: 'grummoch', dead: false }];
  assert.ok(at(g, 'hermit', 'live').o.includes('I am going to kill it.'));
  g.foes[0].dead = true;
  const n = at(g, 'hermit', 'cheese');
  assert.ok(!n.o.includes('I am going to kill it.'));
  assert.equal(n.to('I have already killed it.'), 'dead');
});
test('the word for the old guard is said to come from where it was heard', () => {
  const tag = g => NPCS.watch.d.start.o.filter(o => /Compline/.test(o[0]) && o[2].if(g)).map(o => o[2].tag);
  assert.deepEqual(tag(setup({ word: 1, spied: 1 })), ['You overheard it']);
  assert.deepEqual(tag(setup({ word: 1, priorName: 1 })), ['Odo told you']);
});
test('a reward is never a second one of something the party has already found', () => {
  for (const [first, flag] of [
    ['stout', 'ringback'],
    ['saintbone', 'isaudetold'],
    ['prot2', 'written'],
  ]) {
    for (const had of [false, true]) {
      const g = setup();
      g.pack = [];
      if (had) g.named(first);
      g.note_(flag);
      const keys = g.pack.map(i => i.key).filter(Boolean);
      assert.equal(keys.filter(q => q === first).length, 1, flag);
      assert.equal(new Set(keys).size, had ? 2 : 1, `${flag}: there is still a reward`);
    }
  }
});

test('no two answers in a conversation of this version do the same', () => {
  const bad = [];
  for (const [id, C] of Object.entries(NPCS))
    for (const [k, N] of Object.entries(C.d)) {
      if (id === 'tomb' && k === 'start') continue; // A riddle has more than one wrong answer.
      // What depends on the party stands there once for each case, so only answers that are always offered are compared.
      const plain = N.o.filter(([, , x = {}]) => !x.if && !x.do && !x.chk && !x.bond && !x.bar).map(o => o[1]);
      if (new Set(plain).size < plain.length) bad.push(`${id}.${k}: ${N.o.map(o => o[0]).join(' | ')}`);
    }
  assert.deepEqual(bad, []);
});
