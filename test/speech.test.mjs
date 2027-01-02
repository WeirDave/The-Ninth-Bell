// What people in the 3D version say when they are spoken to more than once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI } from './sim/load.mjs';
const M = await load(),
  { R, NPCS } = M,
  TOWN = [
    'odile',
    'edda',
    'bastien',
    'anselm',
    'perpetua',
    'brannoc',
    'wren',
    'isaude',
    'corvin',
    'hob',
    'dorrit',
    'nan',
    'pell',
    'jem',
    'joss',
  ];
/** A game whose window shows what the real one would. */
function setup() {
  const ui = fakeUI(),
    g = new M.Game(ui);
  g.lights = () => {};
  ui.g = g;
  ui.dialog = (id, k) => {
    if (!k) {
      ui.at = null;
      return;
    }
    const D = NPCS[id],
      N = D.d[k],
      t = g.words(id, k, D, ui.at?.id === id);
    N.do?.(g);
    ui.at = { id, k, t, o: g.answers(id, N, D) };
  };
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
  return g;
}
const open = (g, id) => {
  g.ui.at = null;
  const D = NPCS[id];
  g.ui.dialog(id, D.entry ? D.entry(g) : 'start');
  return g.ui.at;
};
const choose = (g, { op }) => {
  const o = op[2] || {},
    id = g.ui.at.id;
  if (o.shop) {
    g.ui.at = null;
    return;
  }
  const nx = g.follow(op);
  if (nx === null) {
    g.ui.at = null;
    o.do?.(g);
  } else {
    o.do?.(g);
    g.ui.dialog(id, nx);
  }
};
const take = (g, re) => {
  const q = g.ui.at.o.find(q => re.test(q.op[0]));
  assert.ok(q, `${re} is not among ${g.ui.at.o.map(q => q.op[0]).join(' | ')}`);
  choose(g, q);
  return g.ui.at;
};

test('nobody in Vessen says the same thing twice, unless the same question is asked again', () => {
  // These are services and refusals, which are given as often as they are wanted, and the news of the day.
  const free = /^(shop|heal|raise|ident|silver|temper|bounty|claim|join|dismiss)$/;
  for (const id of TOWN)
    for (let i = 0; i < 12; i++) {
      const g = setup(),
        full = new Set();
      g.join = () => false;
      g.sceneSet('wick', ['rest', 'sent', 'slain', 'later'][i % 4]);
      for (let visit = 0; visit < 5; visit++) {
        let was = null,
          again = false;
        open(g, id);
        for (let step = 0; g.ui.at && step < 14; step++) {
          const { k, t, o } = g.ui.at;
          assert.ok(t && !/undefined|\[object|false/.test(t), `${id}.${k}: ${t}`);
          assert.ok(o.length, `${id}.${k} has no way out`);
          assert.notEqual(t, was, `${id} says it twice running: ${t}`);
          was = t;
          const n = t.length > 100 && !free.test(k);
          if (n && !again) assert.ok(!full.has(t), `${id}.${k} repeats: ${t}`);
          if (n) full.add(t);
          const Q = o.slice(0, -1).map(q => q.asked);
          assert.deepEqual(
            Q,
            [...Q].sort((a, b) => a - b),
          );
          const q = M.rnd.pick(o);
          if (k === 'start') again = false;
          if (q.asked) again = true;
          choose(g, q);
        }
      }
    }
});
test('a greeting is given once, then a short line, and in full again when the story has moved on', () => {
  const g = setup(),
    first = open(g, 'anselm').t;
  assert.match(first, /eleven bandages/);
  take(g, /What sort of man/);
  take(g, /What was in those books/);
  const again = take(g, /night when the eight bells stopped/);
  assert.ok(NPCS.anselm.again.includes(again.t));
  assert.equal(again.o.find(q => /What sort/.test(q.op[0])).asked, true);
  assert.equal(again.o.find(q => /Did you go down/.test(q.op[0])).asked, false);
  assert.match(again.o.at(-1).op[0], /Peace/);
  assert.ok(NPCS.anselm.back.includes(open(g, 'anselm').t));
  g.quests.isaude = 2;
  assert.match(open(g, 'anselm').t, /Is it true/);
  assert.match(open(g, 'anselm').t, /Which of our sisters/, 'a reminder while the answer is waiting');
});
test('what has been asked is kept in the saved game, and an older save simply starts again', () => {
  const g = setup();
  open(g, 'odile');
  take(g, /Only what was in your letter/);
  assert.ok(g.save('3'));
  const q = setup();
  assert.ok(q.load('3'));
  assert.ok(!/I wrote that letter/.test(open(q, 'odile').t));
  assert.ok(q.ui.at.o.find(o => /What is happening/.test(o.op[0])).asked);
  delete q.flags.heard;
  assert.match(open(q, 'odile').t, /I wrote that letter/);
});
test('looking at the answers never pays, heals or posts anything', () => {
  const g = setup();
  g.quests.main = 2;
  g.flags.champs = [{ name: 'Rake', m: 'gnoll', at: 'l3', marks: ['swift'], dead: 1 }];
  // The first meeting pays what her letter promised.
  open(g, 'odile');
  const gold = g.goldN,
    b = JSON.stringify(g.flags.champs);
  for (let i = 0; i < 3; i++) open(g, 'odile');
  assert.equal(g.goldN, gold);
  assert.equal(JSON.stringify(g.flags.champs), b);
});
test('Isaude waits for an answer about the others, and asks no more once she has it', () => {
  const g = setup();
  open(g, 'isaude');
  assert.match(open(g, 'isaude').t, /Did he get the others out/);
  take(g, /All nine/);
  assert.ok(!open(g, 'isaude').o.some(q => /All nine/.test(q.op[0])));
  assert.doesNotMatch(g.ui.at.t, /Did he get/);
});
test('Bastien does not joke with somebody who has told him that his nephew is dead', () => {
  const g = setup();
  g.set('tobinTold', 1);
  g.quests.main = 5;
  assert.match(open(g, 'bastien').t, /does not look up/);
  for (let i = 0; i < 4; i++) assert.match(open(g, 'bastien').t, /hammering|does not turn/);
});

test('an encounter is told in full only once, however often the party steps back or returns', () => {
  const away = /^(Leave|Walk|Goodbye|Go back the|I will come back|Stay hidden|Step away|Go around|There is nothing)/;
  for (const id of ['choir', 'wick', 'cistern', 'odo', 'tomb', 'watch', 'paybook', 'parley', 'hermit', 'glass', 'choirloft']) {
    assert.ok(NPCS[id].back, id);
    const g = setup(),
      seen = new Set();
    for (let i = 0; i < 3; i++) {
      const { t, o } = open(g, id);
      assert.ok(!seen.has(t) || t.length < 200, `${id} repeats: ${t}`);
      seen.add(t);
      const q = o.find(q => away.test(q.op[0]));
      assert.ok(q, `${id} cannot be left`);
      choose(g, q);
      assert.equal(g.ui.at, null);
    }
  }
  // Every encounter that leads back to its first words has something short to say there.
  for (const [id, C] of Object.entries(NPCS))
    if (id !== 'camp' && Object.values(C.d).some(N => N.o.some(o => o[1] === 'start')))
      assert.ok(C.again || C.back || TOWN.includes(id) || id === 'ysolde', id);
});
test('stepping back within an encounter gives a short line that fits what has happened', () => {
  const g = setup();
  open(g, 'choir');
  take(g, /Listen/);
  assert.match(take(g, /Go closer/).t, /this time you know/);
  assert.match(open(g, 'choir').t, /you could tell them/);
  open(g, 'wick');
  assert.match(take(g, /Who are you/).t, /I'm Jem Wick/);
  take(g, /come back for you/);
  assert.match(open(g, 'wick').t, /Jem has heard/);
  assert.match(take(g, /me again/).t, /You came back/);
  assert.ok(g.ui.at.o.some(q => /late, and that/.test(q.op[0])));
  open(g, 'paybook');
  take(g, /Ask who/);
  const p = take(g, /Go back/);
  assert.match(p.t, /gone back to his list/);
  g.sceneSet('watch', 'ready');
  g.ui.at = null;
  g.ui.dialog('watch', 'orders');
  assert.match(g.ui.at.t, /What are our orders/);
  take(g, /Wait here/);
  g.ui.dialog('watch', 'orders');
  assert.match(g.ui.at.t, /await our orders/);
});
