// What a screen reader is told: conversations, notes, messages, the record of a fight and how it ends, the screens that open, and the button with the ring.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, frame, key, playOn, rest, spoken } from './pixel-screen.mjs';
const B = await begin(),
  Saga = await import('../pixel/saga.js'),
  Story = await import('../pixel/story.js'),
  { sentences } = await import('../pixel/voice.js'),
  { large } = await import('../pixel/large.js'),
  { ui } = await import('../pixel/draw.js'),
  { opt } = await import('../pixel/screens.js'),
  { game } = await import('./sim/games.mjs');
const heard = async f => {
  spoken.length = 0;
  await f();
  await frame(8);
  return spoken.join('\n');
};

test('the title is read out, and the ring tells which button it is on', async () => {
  await frame(8);
  assert.match(spoken.join(' '), /The Ninth Bell\. Something is ringing under the abbey/);
  assert.equal(spoken.join(' ').match(/The Ninth Bell/g).length, 1);
  const s = await heard(async () => {
    // Six buttons, and the speaker after them.
    for (let i = 0; i < 7; i++) await key('Tab');
  });
  assert.match(s, /^New game$/m);
  assert.match(s, /^How to play$/m);
  assert.match(s, /^Settings$/m);
  assert.match(s, /^Sound on or off$/m);
});
test('a changed setting is told', async () => {
  await key('Escape');
  for (let i = 0; i < 9 && !/Settings$/.test(spoken.at(-1)); i++) await key('Tab');
  const s = await heard(() => key('Enter'));
  assert.match(s, /When everybody falls/);
  for (let i = 0; i < 30 && !/^Dice in fights/.test(spoken.at(-1)); i++) await key('Tab');
  assert.match(spoken.at(-1), /Visible dice roll/);
  assert.match(await heard(() => key('Enter')), /Only the result/);
  await key('Enter');
  await key('Escape');
});
test('a conversation: what is said, the answers, and what comes of them', async () => {
  await playOn(game(1, ['fighter', 'thief', 'cleric', 'mage'], 100));
  opt.dice = false;
  const s = await heard(async () => {
    B.game.talk('odile');
  });
  const T = Story.talkOf('odile'),
    node = T.nodes[B.S.talk.node];
  assert.ok(s.includes('Odile Marrick.') && s.includes(Story.textOf(node, B.S)), s);
  const O = Story.optionsOf(node, B.S);
  O.forEach((o, i) => assert.ok(s.includes(`${i + 1}: ${o.n}`), o.n));
  assert.equal(spoken.length, 1, 'once');
  const next = await heard(() => key('1'));
  assert.ok(next.length > 30 && next !== s);
  opt.dice = true;
});
test('a whole fight: whose turn it is, what is chosen, what happens, and how it ends', async () => {
  const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  S.stage = 'prep';
  await playOn(S);
  ui.ptr = { x: -1, y: -1 };
  spoken.length = 0;
  await key('Enter');
  await rest();
  await frame(3);
  assert.match(spoken.join('\n'), /moves? first/);
  const name = B.sel.name;
  assert.match(spoken.join('\n'), new RegExp(`${name}: \\d+ of \\d+ hit points\\. \\d+ steps left\\.`));
  const f = B.F.foes[0];
  assert.match(
    await heard(async () => {
      await key('1');
      await key('Enter');
    }),
    new RegExp(`(${B.F.foes.map(q => q.name).join('|')}), \\d+ of \\d+ hit points`),
  );
  B.F.goal = 'slay';
  for (const q of B.F.foes) q.hp = 1;
  void f;
  await key('Escape');
  await key('Escape');
  spoken.length = 0;
  for (let i = 0; i < 300 && B.S.stage === 'fight'; i++) {
    const u = B.sel;
    await key('1');
    await key('Enter');
    await key('Enter');
    await rest();
    if (B.S.stage === 'fight' && B.sel === u) {
      await key('Escape');
      await key(' ');
      await rest();
    }
  }
  const s = spoken.join('\n');
  assert.match(s, / (hits|misses) /);
  assert.match(s, /falls\./);
  assert.match(s, /The fight is (won|lost)\./);
  assert.doesNotMatch(s, /undefined|NaN|null/);
  await frame(20);
  assert.ok(spoken.at(-1).length > 10);
});
test('notes and messages in the halls', async () => {
  const S = game(1, ['fighter', 'thief'], 100);
  Saga.descend(S, 1);
  S.talk = null;
  S.stage = 'walk';
  S.says = 'Something moves behind the wall.';
  await playOn(S);
  assert.ok(
    (
      await heard(async () => {
        B.S.says = 'A door falls shut.';
      })
    ).includes('A door falls shut.'),
  );
  const k = Object.keys(Story.NOTES)[0],
    N = Story.NOTES[k];
  assert.ok(
    (
      await heard(async () => {
        B.S.talk = { note: k };
        B.S.stage = 'note';
      })
    ).includes(N.t),
  );
  assert.equal(spoken.filter(q => q.includes(N.t)).length, 1);
});
test('the pages of the journal, in both sizes of the text', async () => {
  await key('f');
  assert.equal(B.S.stage, 'walk');
  for (const on of [false, true]) {
    large.on = on;
    const s = await heard(async () => {
      B.game.journal();
    });
    assert.match(s, /What to do next\. /);
    assert.match(s, /starts at the abbey gate\. Prior Aldous has the key to the lower stairs\./);
    await key('Escape');
  }
  large.on = false;
});
test('lines below each other are one sentence, and others are not', () => {
  assert.equal(
    sentences([
      { x: 5, y: 10, s: 'It is a long' },
      { x: 5, y: 20, s: 'way down.' },
      { x: 90, y: 20, s: '(F) Go on' },
      { x: 5, y: 60, s: 'Done' },
      { x: 90, y: 60, s: '(J)ournal' },
    ]),
    'It is a long way down. F, Go on. Done. J, Journal',
  );
});
