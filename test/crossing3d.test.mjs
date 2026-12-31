// The panels of the 3D version on which a party leaves for the pixel version, and is met when it comes from there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { open } from './sim/ui.mjs';
import { audit } from './sim/audit.mjs';
import { person, rnd } from './sim/games.mjs';
import * as Saga from '../pixel/saga.js';
import * as Journey from '../pixel/journey.js';

const R = {
  name: 'Ada',
  race: 'elf',
  sex: 'f',
  align: 'Neutral Good',
  ab: { str: 15, dex: 13, con: 14, int: 17, wis: 13, cha: 12 },
  look: { hair: '#222', cloth: '#333', cloak: '#444' },
};
async function playing(cls = 'mage') {
  const U = open();
  Object.defineProperty(U.ui, 'beside', { value: '../pixel/' });
  U.went = [];
  U.ui.leave = to => U.went.push(to);
  U.ui.closeAll(true);
  U.g.start(U.M.R.makeCharacter({ ...R, cls, spec: null, exStr: 50 }), 'standard', 'turns');
  U.g.endArrive();
  U.g.join('brannoc');
  await U.run(0.5);
  return U;
}
/** Somebody made in the pixel version, on the way. */
const sent = (seed = 3) => {
  const r = rnd(seed),
    S = Saga.newGame(seed, person('fighter', r, 'm1'));
  S.party.push(person('cleric+mage', r, 'm' + ++S.made));
  Object.assign(S, { stage: 'town', gold: 300 });
  return JSON.parse(JSON.stringify(Journey.depart(S)));
};

test('"Pixel version" in the pause menu asks whether the party comes along', async () => {
  const U = await playing(),
    { ui, g, btn } = U;
  ui.open('menu');
  btn('Pixel version').click();
  assert.equal(ui.panel, 'crossing');
  assert.deepEqual(audit(U.doc), []);
  btn('Go without the party').click();
  assert.deepEqual(U.went, ['../pixel/']);
  assert.equal(Journey.waiting(), null);
  btn('Take the party along').click();
  assert.equal(U.went[1], '../pixel/#party');
  const r = Journey.waiting();
  assert.equal(r.from, '3d');
  assert.deepEqual(
    r.party.map(m => m.name),
    g.party.map(a => a.name),
  );
  assert.equal(U.M.Game.peek('auto').journey, r.journey);
  Journey.gone();
});

test('nobody leaves from below the abbey', async () => {
  const U = await playing();
  U.g.enter('l1');
  await U.run(0.3);
  U.ui.open('crossing');
  assert.ok(U.btn('Take the party along').disabled && U.btn('Save the party to a file').disabled);
  assert.ok(U.$('.crossing [role=status]')?.textContent || U.$$('.note').some(q => q.role === 'status' && q.textContent));
});

test('a party from the pixel version is met on the title, and goes on in Vessen', async () => {
  const U = open(),
    { ui } = U,
    { Game } = U.M,
    r = sent();
  Journey.leave(r);
  ui.guest = Journey.waiting();
  ui.open('guests');
  assert.equal(ui.panel, 'guests');
  assert.deepEqual(audit(U.doc), []);
  let slot = '';
  ui.loading = k => (slot = k);
  U.btn('Go on with them').click();
  assert.equal(slot, 'auto');
  assert.equal(Journey.waiting(), null);
  const s = Game.peek('auto');
  assert.equal(s.journey, r.journey);
  assert.deepEqual(
    s.party.map(q => q.ch.cls),
    ['fighter', 'cleric+mage'],
  );
  assert.deepEqual(Game.homeOf(r)[0], 'auto');
});

test('"Not now" lets the party wait, and "Leave them there" ends the question', () => {
  const U = open();
  Journey.leave(sent(4));
  for (const [t, left] of [
    ['Not now', true],
    ['Leave them there', false],
  ]) {
    U.ui.guest = Journey.waiting();
    U.ui.open('guests');
    U.btn(t).click();
    assert.equal(U.ui.panel, 'title');
    assert.equal(!!Journey.waiting(), left);
  }
});

test('a party gets an empty place, and when there is none, the autosave that it takes the place of is kept', async () => {
  const U = await playing(),
    { Game } = U.M;
  U.g.trySave();
  assert.equal(Game.peek('auto').name, 'Ada');
  U.ui.loading = () => {};
  U.ui.guest = sent(5);
  U.g.world = null;
  U.ui.open('guests');
  U.btn('Go on with them').click();
  assert.equal(Game.at, 2);
  assert.equal(Game.peek('auto').name, 'Ada');
  assert.equal(Game.peek('2.auto').party.length, 2);
  localStorage.setItem('ninthbell.3.auto', Game.raw('auto'));
  Game.choose(1);
  U.ui.guest = { ...sent(5), journey: 'another' };
  U.ui.open('guests');
  U.btn('Go on with them').click();
  assert.equal(Game.at, 1);
  assert.equal(Game.peek('before').name, 'Ada');
  assert.equal(Game.peek('auto').party.length, 2);
});
