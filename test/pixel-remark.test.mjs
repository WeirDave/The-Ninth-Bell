// When somebody in the party speaks up in the halls: never right after a conversation or a fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import './sim/screen.mjs';
import * as Saga from '../pixel/saga.js';
import { game } from './sim/games.mjs';

const said = [];
globalThis.document = {
  ...document,
  getElementById: id => (id === 'say' ? { append: q => said.push(q.textContent), children: [] } : document.createElement()),
};
const { drawSaga } = await import('../pixel/campaign.js'),
  { ui } = await import('../pixel/draw.js');
ui.now = 1000;
const G = {
  S: null,
  act: f => f(G.S) !== false,
  menu() {},
  halls() {},
  character() {},
};
const halls = change => {
  const S = game(1, ['fighter', 'thief', 'cleric', 'mage']);
  Saga.descend(S, 2);
  S.stage = 'walk';
  S.talk = null;
  S.says = '';
  delete S.aims;
  for (const m of S.party) delete m.tale;
  change?.(S);
  G.S = S;
  // The words of the test before are gone, and so is the time that was walked in it.
  S.says = 'Hello.';
  wait(10);
  said.length = 0;
};
/** Seconds go by, in steps short enough to count as walking. */
const wait = s => {
  for (let i = 0; i < s * 2.5; i++) {
    ui.now += 400;
    drawSaga(G, 0);
  }
};
/** What somebody of the party has said since the last time. */
const heard = () => said.splice(0).filter(s => G.S.party.some(m => s.startsWith(m.name + ': ')));
/** A conversation that takes this many seconds. */
const talk = s => {
  Saga.speak(G.S, 'odile');
  wait(s);
  assert.equal(G.S.stage, 'talk');
  heard();
  Saga.goOn(G.S, 'walk');
};

test('a long conversation is not followed by a remark, and only walking brings the next one closer', () => {
  halls();
  wait(60);
  talk(150);
  wait(30);
  assert.deepEqual(heard(), []);
  wait(15);
  assert.equal(heard().length, 1);
});

test('a remark that is due waits until the party has walked on for a while', () => {
  halls();
  wait(85);
  talk(5);
  wait(18);
  assert.deepEqual(heard(), []);
  wait(5);
  assert.equal(heard().length, 1);
});

test('somebody with a story of their own does not ask for a word right after a conversation either', () => {
  halls(S => {
    S.party[1].tale = { id: 'reed', at: 0, due: S.tally.fights + 1 };
  });
  talk(30);
  G.S.tally.fights++;
  wait(18);
  assert.deepEqual(heard(), []);
  wait(5);
  assert.match(heard().join(), /Can I have a word/);
});
