// The keys, on the real screen: on every kind of keyboard, on the title, in a conversation and in a fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, button, frame, key, playOn, rest, see, words } from './pixel-screen.mjs';
const B = await begin(),
  Skills = await import('../pixel/skills.js'),
  Saga = await import('../pixel/saga.js'),
  { ABIL } = await import('../pixel/rules.js'),
  { ui } = await import('../pixel/draw.js'),
  { opt } = await import('../pixel/screens.js'),
  { game } = await import('./sim/games.mjs');
/** The number keys of a French keyboard write these without Shift. */
const FRENCH = ['à', '&', 'é', '"', "'", '(', '-', 'è', '_', 'ç'],
  french = n => key(FRENCH[n], { code: 'Digit' + n });
/** Before a fight on the first level, with an empty floor and one skeleton close by that has much to lose. */
async function fight(classes = ['fighter', 'thief', 'cleric', 'mage'], edit = () => {}) {
  const S = game(1, classes, 100);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  const f = Saga.battle(S);
  f.units = f.units.filter(u => u.side === 'hero');
  f.props = {};
  f.surf = {};
  f.goal = 'slay';
  f.bell = { x: 10, y: 0 };
  f.side = 'hero';
  f.heroes.forEach((h, i) => {
    h.x = 0;
    h.y = i * 2;
    h.acted = h.passed = false;
    h.left = h.mv;
  });
  const s = f.foe('skel', 5, 3);
  s.asleep = 99;
  s.hp = s.max = 900;
  edit(f, S);
  f.take();
  S.stage = 'fight';
  S.fight = f.toJSON();
  await playOn(S);
  ui.ptr = { x: -1, y: -1 };
  await rest();
  await frame(60);
  return B.F;
}
const helpLine = () =>
  words()
    .filter((s, i) => ui.words[i].c === '#ffe9a0')
    .join(' ');

test('the number keys work by their place, whatever they write', async () => {
  const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  S.stage = 'walk';
  assert.ok(Skills.stopAt(S, S.enc.room, 0));
  await playOn(S);
  opt.dice = false;
  await french(2);
  assert.ok(B.S.talk.said, 'a skill was tried at the door');
  opt.dice = true;
  S.stage = 'town';
  S.talk = null;
  S.enc = null;
  S.depth = 0;
  await playOn(S);
  B.game.talk('odile');
  await frame(2);
  const { node } = B.S.talk;
  await french(1);
  assert.ok(!B.S.talk || B.S.talk.node !== node || B.S.talk.said !== null, 'an answer was given');
  const F = await fight();
  while (B.sel.kind !== 'x2') await key('Tab');
  const bar = B.sel.bar,
    i = bar.findIndex((k, n) => n && n < 9 && ABIL[k].t !== 'self' && !F.blocked(B.sel, k));
  assert.ok(i > 0);
  await french(i + 1);
  assert.ok(see(ABIL[bar[i]].n));
  await key('Escape');
  await key(String(i + 1));
  assert.ok(see(ABIL[bar[i]].n), 'and as before on an English one');
});
test('the first help fits the action that is chosen', async () => {
  opt.help = true;
  opt.helped = false;
  const F = await fight();
  while (B.sel.kind !== 'x2') await key('Tab');
  assert.match(helpLine(), /blue square/);
  const n = B.sel.bar.findIndex(k => ABIL[k].t === 'enemy');
  await key(String(n + 1));
  assert.doesNotMatch(helpLine(), /blue square/);
  assert.match(helpLine(), new RegExp(`${ABIL[B.sel.bar[n]].n}: .*an enemy`));
  await key('Escape');
  assert.match(helpLine(), /blue square/);
  // Nobody can walk out of a corner that is full.
  await fight(undefined, f => {
    const [a, ...L] = f.heroes;
    a.x = a.y = 0;
    for (const k of ['1,0', '0,1', '1,1']) f.props[k] = 'pillar';
    L.forEach((h, i) => {
      h.x = 3;
      h.y = i;
      h.passed = true;
    });
  });
  assert.doesNotMatch(helpLine(), /blue square/);
});
test('Enter on the title does what the first button does', async () => {
  const S = game(5, ['fighter', 'thief'], 0);
  S.stage = 'done';
  S.flags.end_home = 1;
  S.depth = 6;
  S.levels[6] = { things: [{ id: 'girl', k: 'event', event: 'ysolde', used: true }], rooms: [] };
  await playOn(S);
  B.game.toTitle();
  await frame(2);
  assert.ok(button('The last page'));
  await key('Enter');
  assert.ok(!B.game.title && !B.game.making);
  assert.equal(B.S.stage, 'done');
  // One that leads nowhere any more has no such button.
  B.game.act(q => {
    q.grim = true;
  });
  B.game.toTitle();
  await frame(2);
  assert.ok(!button('The last page'));
  await key('Enter');
  assert.ok(B.game.making);
});
