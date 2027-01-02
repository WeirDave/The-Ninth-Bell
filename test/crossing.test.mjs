// The pages in the pixel version on which a party leaves for the 3D version, and is met when it comes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, frame, playOn, push, saved, see } from './pixel-screen.mjs';
import { person, rnd } from './sim/games.mjs';
import * as Saga from '../pixel/saga.js';
import * as Journey from '../pixel/journey.js';
import { PIXEL, pack, unpack } from '../pixel/keep.js';

document.documentElement = { dataset: { beside: '3d/' } };
globalThis.location = { protocol: 'https:', hash: '', href: '' };
const { crossing, drawCrossing } = await import('../pixel/crossing.js'),
  { ui } = await import('../pixel/draw.js'),
  { pause, goOn } = await import('../pixel/pause.js');
const B = await begin();
const party = (seed, classes = ['fighter', 'cleric+mage']) => {
  const r = rnd(seed),
    S = Saga.newGame(seed, person(classes[0], r, 'm1'));
  S.party.push(...classes.slice(1).map(c => person(c, r, 'm' + ++S.made)));
  Object.assign(S, { stage: 'town', gold: 300 });
  return S;
};
const KEY = 'ninthbell.pixel.saga',
  names = S => S.party.map(m => m.name),
  /** The same party, as the 3D version sends it back with more gold. */
  back = (S, gold = 900) => ({ ...JSON.parse(JSON.stringify(Journey.depart(S))), from: '3d', gold, when: Date.now() + 5 });

test('the party leaves with a record that the other version can read, and the game stays where it is', async () => {
  const S = await playOn(party(3));
  pause('cross');
  await frame();
  assert.ok(see('To the 3D version') && see(S.party[1].name));
  await push('Take the party along');
  assert.equal(location.href, '3d/#party');
  const r = Journey.waiting();
  assert.equal(r.from, 'pixel');
  assert.deepEqual(
    r.party.map(m => m.name),
    names(B.S),
  );
  assert.equal(JSON.parse(saved[KEY]).journey, r.journey, 'the game that stays knows who has left');
  assert.equal(crossing(), '');
});

test('no words lie under the buttons of the page, whatever keeps the party here', async () => {
  for (const change of [{}, { stage: 'talk' }, { stage: 'shop' }, { depth: 1 }, { flags: { end_home: 1 } }]) {
    const S = await playOn(party(5, ['fighter', 'cleric+mage', 'thief', 'mage']));
    Object.assign(S, change);
    crossing('go');
    ui.words = [];
    ui.hot = [];
    drawCrossing({ S, stuck: () => Journey.mayLeave(S) });
    const top = Math.min(...ui.hot.map(b => b.y));
    const labels = ['Take the party along', 'Go without the party', 'Save the party to a file', 'Stay here'],
      low = ui.words.filter(w => !labels.includes(w.s) && w.y + 9 > top);
    assert.ok(ui.words.length > 8);
    assert.deepEqual(
      low.map(w => w.s),
      [],
      JSON.stringify(change),
    );
    crossing('');
  }
  ui.words = null;
});
test('nobody leaves from below the abbey, and the page says why', async () => {
  const S = await playOn(party(4));
  Saga.levelAt(S, 1);
  S.stage = 'walk';
  S.depth = 1;
  const why = B.game.stuck();
  assert.ok(why);
  location.href = '';
  pause('cross');
  await frame();
  assert.equal(B.game.cross(), why);
  assert.equal(location.href, '');
  crossing('');
  goOn();
});

test('a browser that saves nothing says so, and the party stays', async () => {
  await playOn(party(5));
  location.href = '';
  const was = localStorage.setItem;
  localStorage.setItem = () => {
    throw new Error('full');
  };
  pause('cross');
  await frame();
  try {
    await push('Take the party along');
  } finally {
    localStorage.setItem = was;
  }
  assert.equal(location.href, '');
  assert.ok(see('does not save'));
  crossing('');
  goOn();
});

test('a party that comes back goes on in the game that it left, and the state before is kept', async () => {
  const S = await playOn(party(6)),
    r = back(S);
  B.game.leave('x');
  Journey.leave(r);
  assert.deepEqual([B.game.homeOf(r).n, B.game.homeOf(r).same], [1, true]);
  crossing('come', Journey.waiting());
  await frame();
  assert.ok(see('A party from the 3D version') && see('They come back'));
  await push('Continue with them');
  assert.equal(B.S.gold, 900);
  assert.equal(B.S.stage, 'town');
  assert.equal(JSON.parse(saved[KEY]).gold, 900);
  assert.equal(JSON.parse(saved[KEY + '.before']).gold, 300);
  assert.equal(Journey.waiting(), null);
});

test('a party that began in the 3D version takes an empty place and leaves the game here alone', async () => {
  const S = await playOn(party(7)),
    r = { ...back(party(8)), journey: 'j-elsewhere' };
  B.game.leave('x');
  delete saved[KEY + '.2'];
  delete saved[KEY + '.3'];
  const h = B.game.homeOf(r);
  assert.deepEqual([h.n, h.same, h.takes], [2, false, false]);
  Journey.leave(r);
  assert.equal(B.game.welcome(Journey.waiting()), '');
  assert.deepEqual(JSON.parse(saved[KEY]).party[0].name, S.party[0].name);
  assert.equal(JSON.parse(saved[KEY + '.2']).journey, 'j-elsewhere');
  assert.equal(B.S.journey, 'j-elsewhere');
});

test('"Not now" lets the party wait, and "Leave them there" ends the question', async () => {
  const r = back(await playOn(party(9)));
  B.game.leave('x');
  Journey.leave(r);
  crossing('come', Journey.waiting());
  await frame();
  await push('Not now');
  assert.ok(Journey.waiting());
  crossing('come', Journey.waiting());
  await frame();
  await push('Leave them there');
  assert.equal(Journey.waiting(), null);
  assert.equal(crossing(), '');
});

test('a party travels in a file as well, which is not a saved game, and leaves another one waiting', async () => {
  const S = await playOn(party(10)),
    t = B.game.partyFile();
  assert.ok(unpack(PIXEL, t).why, 'it is not taken for a backup');
  const { guest } = B.game.fromFile(t);
  assert.deepEqual(
    guest.party.map(m => m.name),
    names(S),
  );
  assert.ok(B.game.fromFile(pack(Journey.PARTY, { party: '{"v":1}' })).why);
  const other = back(party(11));
  Journey.leave(other);
  B.game.leave('x');
  assert.equal(B.game.welcome({ ...guest, from: '3d' }), '');
  assert.equal(Journey.waiting().journey, other.journey);
  Journey.gone();
});
