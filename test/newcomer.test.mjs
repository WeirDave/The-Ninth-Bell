// The first hour of the 3D version, for somebody who has never played: what to do next is on the screen, the inn suggests a party, and no hint wipes out another.
import test from 'node:test';
import assert from 'node:assert/strict';
import { open } from './sim/ui.mjs';
import { audit } from './sim/audit.mjs';

const R = {
  name: 'Ada',
  race: 'human',
  sex: 'f',
  align: 'Lawful Good',
  ab: { str: 15, dex: 13, con: 14, int: 17, wis: 13, cha: 12 },
  look: { hair: '#222', cloth: '#333', cloak: '#444' },
};
/** A game that has just begun, with nobody hired. */
async function fresh(cls = 'fighter') {
  const U = open();
  U.ui.closeAll(true);
  U.g.start(U.M.R.makeCharacter({ ...R, cls, spec: cls === 'fighter' ? 'sword' : null }), 'standard', 'turns');
  U.g.endArrive();
  await U.run(0.3);
  return U;
}
const FRONT = ['fighter', 'paladin', 'ranger'];

test('what to do now is on the screen from the first moment, changes with the story and opens the journal', async () => {
  const { g, ui, $, run } = await fresh();
  assert.match($('#hint').textContent, /Click the ground to walk.*Odile Marrick/);
  assert.match($('#party .goal').textContent, /Speak to Odile Marrick/);
  assert.equal($('#party .goal').hidden, false);
  g.quest('main', 1);
  await run(0.5);
  assert.match($('#party .goal').textContent, /Hire some help at the inn/);
  g.goldN = 200;
  g.hireBalanced();
  await run(0.5);
  assert.match($('#party .goal').textContent, /Help Pell Garrow/);
  g.set('drill', 1);
  await run(0.5);
  assert.match($('#party .goal').textContent, /Go through the abbey door/);
  g.inFight = true;
  ui.bars();
  assert.equal($('#party .goal').hidden, true, 'no empty box in a fight');
  g.inFight = false;
  await run(0.5);
  $('#party .goal').click();
  assert.equal(ui.panel, 'journal');
});
for (const cls of ['fighter', 'cleric', 'thief', 'mage', 'paladin', 'ranger'])
  test(`the inn suggests a party around a ${cls}, and one button hires it`, async () => {
    const { g, ui, $$, btn, doc } = await fresh(cls);
    g.quest('main', 1);
    g.goldN = 200;
    ui.open('inn');
    const { hire, cost } = g.balanced();
    assert.ok(hire.length >= 2 && cost <= 200, `${hire.length} for ${cost}`);
    assert.equal($$('.rec').length, hire.length);
    assert.deepEqual(audit(doc), []);
    assert.doesNotMatch(btn('Rest until morning').className, /pri/);
    btn(/^Hire these/).click();
    assert.equal(g.party.length, 1 + hire.length);
    assert.equal(g.goldN, 200 - cost);
    const has = g.party.map(p => p.ch.cls);
    if (hire.length === 3)
      for (const L of [FRONT, ['cleric'], ['mage'], ['thief']])
        assert.ok(
          has.some(c => L.includes(c)),
          has.join(),
        );
    assert.equal(btn(/^Hire th/), undefined);
    assert.match(btn('Back to the town').className, /pri/);
    btn('Back to the town').click();
    assert.equal(ui.panel, null);
  });
test('somebody of two classes does two jobs, and is only suggested if nobody else can do one', async () => {
  const { g, ui, $ } = await fresh('thief'),
    pair = g.atInn().find(q => q.ch.cls.includes('+'));
  assert.ok(pair, 'one of them always waits');
  g.goldN = 1000;
  assert.ok(g.balanced().hire.every(q => !q.ch.cls.includes('+')));
  // Only this one is left, and nobody else could stand in front or cast spells.
  pair.ch.cls = 'fighter+mage';
  g.atInn = () => [pair];
  g.waiting = () => [];
  assert.deepEqual(g.balanced().hire, [pair]);
  ui.open('inn');
  assert.match($('#modal').textContent, /Stands in front.*Casts spells/s);
});
test('nobody is suggested for whom there is no gold or no place', async () => {
  const { g } = await fresh();
  g.goldN = 60;
  assert.ok(g.balanced().cost <= 60);
  g.goldN = 1000;
  while (g.party.length < 4) assert.ok(g.hire(g.atInn()[0].id));
  assert.deepEqual(g.balanced(), { hire: [], cost: 0 });
});
test('hints wait for each other, and the one about turns does not wait', async () => {
  const { ui, $ } = await fresh(),
    real = performance.now;
  let t = real.call(performance) + 60000;
  performance.now = () => t;
  try {
    ui.hints = [];
    ui.hint('One.');
    ui.hint('Two.');
    assert.equal($('#hint').textContent, 'One.');
    t += 1000;
    ui.hint('Now.', true);
    assert.equal($('#hint').textContent, 'Now.');
    for (const s of ['One.', 'Two.']) {
      ui.hintTick();
      assert.notEqual($('#hint').textContent, s, 'too early');
      t += 15000;
      ui.hintTick();
      assert.equal($('#hint').textContent, s);
    }
  } finally {
    performance.now = real;
  }
});

test('dice that nobody asked for give way to some that suit the new class', () => {
  const { ui, btn } = open();
  ui.open('create');
  btn(/^Elf/).click();
  for (let i = 0; i < 12; i++) {
    btn('Mage').click();
    assert.ok(ui.cr.ab.int >= 14, 'a mage has a good Intelligence');
    btn(/^Fighter/).click();
    assert.ok(ui.cr.ab.str >= 14, 'a fighter has a good Strength');
    btn('Two classes').click();
    btn('Fighter/Mage').click();
    assert.ok(ui.cr.ab.str >= 14 && ui.cr.ab.int >= 14, 'both halves have a good score');
    btn('One class').click();
  }
  btn(/^Fighter/).click();
  const same = ui.cr.ab;
  btn(/^Fighter/).click();
  assert.equal(ui.cr.ab, same, 'the class that is chosen already changes nothing');
});
test('dice that the player rolled or swapped stay if the new class allows them', () => {
  const { ui, btn } = open(),
    ab = { str: 14, dex: 13, con: 12, int: 11, wis: 15, cha: 10 };
  for (const how of ['roll', 'swap']) {
    ui.cr = null;
    ui.open('create');
    btn(/^Elf/).click();
    if (how === 'roll') btn('Roll again').click();
    ui.cr.ab = { ...ab };
    ui.draw();
    if (how === 'swap') {
      btn(/^Strength/).click();
      btn(/^Constitution/).click();
    }
    const mine = { ...ui.cr.ab };
    btn('Mage').click();
    assert.deepEqual({ ...ui.cr.ab }, mine, how);
    btn('Choose for me').click();
    assert.ok(!ui.cr.kept, 'a character chosen by the game has dice that nobody asked for');
  }
});
test('while no pair is chosen, the page says which class the character still has', () => {
  const { ui, btn, $ } = open(),
    note = () => $('.create .row[aria-label=Class] .note').textContent;
  ui.open('create');
  btn(/^Elf/).click();
  btn('Two classes').click();
  assert.match(note(), /two classes.*You are still a fighter until you choose another class\.$/);
  btn('Fighter/Mage').click();
  assert.doesNotMatch(note(), /still/);
  btn('One class').click();
  assert.equal(note(), 'You are still a fighter/mage until you choose another class.');
  btn('Mage').click();
  assert.doesNotMatch(note(), /still/);
});
test('the number that ends a talk does not use a skill as well, and a held key answers once', async () => {
  const { g, ui, $, key } = await fresh(),
    used = [];
  g.slotByKey = n => used.push(n);
  // A greeting with a way out among the answers.
  ui.dialog('bastien', 'start');
  const n = $('#dialog .opts').children.length;
  key(String(n));
  assert.equal(ui.dlg, null, 'the last answer ends the talk');
  assert.deepEqual(used, []);
  key('1', { repeat: true });
  assert.deepEqual(used, []);
  key('1');
  assert.deepEqual(used, [0], 'afterwards the same key uses the skill again');
  ui.dialog('bastien', 'start');
  key(String(n), { repeat: true });
  assert.equal(ui.dlg, 'bastien');
});
