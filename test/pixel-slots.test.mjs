// Three games side by side: an older game is the first, each keeps what belongs to it, and none is lost on the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, button, frame, key, push, saved, see, words } from './pixel-screen.mjs';
import { game } from './sim/games.mjs';
const KEY = 'ninthbell.pixel.saga',
  of = (seed, ...cls) => {
    const S = game(seed, cls, 50);
    S.stage = 'town';
    return S;
  },
  old = of(11, 'fighter', 'mage');
saved[KEY] = JSON.stringify(old);
saved[KEY + '.before'] = JSON.stringify(of(12, 'thief', 'cleric'));
const B = await begin(),
  { slots } = await import('../pixel/slots.js'),
  { ui, W } = await import('../pixel/draw.js'),
  seedIn = k => (saved[k] ? JSON.parse(saved[k]).seed : null);
const to = async n => {
  if (!B.game.title) {
    B.game.toTitle();
    await frame(2);
  }
  await push('Saved games');
  await push(`Game ${n}`);
  await frame(2);
};

/** Every line lies on the screen, and every label within its button. */
const whole = what => {
  const L = ui.words.filter(q => q.s.trim());
  for (const q of L) {
    assert.ok(q.x >= 0 && q.x + q.w <= W, `${what}: "${q.s}" is cut`);
    const b = ui.hot.find(b => b.h === 23 && q.x + q.w / 2 >= b.x && q.x + q.w / 2 < b.x + b.w && q.y >= b.y && q.y < b.y + b.h);
    if (b) assert.ok(q.x >= b.x + 2 && q.x + q.w <= b.x + b.w - 2, `${what}: "${q.s}" is wider than its button`);
  }
};

test('an older game is the first of the three, with the one that was set aside', async () => {
  assert.equal(B.S.seed, old.seed);
  assert.equal(B.game.slot, 1);
  assert.ok(button('Continue'));
  assert.ok(B.game.before);
  assert.ok(button('Saved games'));
});
test('three games lie side by side', async () => {
  await to(2);
  assert.equal(B.S, null);
  assert.ok(!button('Continue') && button('New game'));
  assert.equal(B.game.before, null);
  const two = of(22, 'cleric');
  B.game.start(two.party[0]);
  await frame(2);
  const a = B.S.seed;
  assert.equal(seedIn(KEY + '.2'), a);
  await to(3);
  B.game.start(of(33, 'ranger').party[0]);
  await frame(2);
  const c = B.S.seed;
  await to(1);
  assert.equal(B.S.seed, old.seed);
  assert.ok(B.game.before);
  B.game.resume();
  B.game.act(S => {
    S.gold = 777;
  });
  await to(2);
  assert.equal(B.S.seed, a);
  assert.deepEqual([seedIn(KEY), seedIn(KEY + '.2'), seedIn(KEY + '.3')], [old.seed, a, c]);
  assert.equal(JSON.parse(saved[KEY]).gold, 777);
  assert.notEqual(JSON.parse(saved[KEY + '.2']).gold, 777);
});
test('the screen tells what is in each, and works with the keys', async () => {
  whole('the title');
  await push('Settings');
  whole('the settings');
  await push('Text size: Normal');
  whole('the settings with large text');
  await push('Text size: Large');
  await push('Keys');
  whole('the keys');
  await key('Escape');
  await key('Escape');
  await push('Saved games');
  whole('the saved games');
  assert.ok(see('Chosen now'));
  for (const m of old.party) assert.ok(see(m.name), words().join(' | '));
  // The first one shows the cursor on the game that is chosen now, and the second leads to the next.
  assert.equal(B.game.slot, 2);
  for (let i = 0; i < 2; i++) await key('Tab');
  await key('Enter');
  assert.ok(!slots());
  assert.equal(B.game.slot, 3);
  await push('Saved games');
  await key('Escape');
  assert.ok(!slots() && B.game.title);
});
test('the choice is kept, a game that is deleted takes no other with it, and one that is damaged is kept', async () => {
  assert.equal(saved['ninthbell.pixel.slot'], '3');
  B.game.erase();
  assert.ok(!(KEY + '.3' in saved) && saved[KEY] && saved[KEY + '.2']);
  saved[KEY + '.3'] = '{"broken';
  await to(1);
  await push('Saved games');
  assert.ok(see('cannot be read'));
  await push('Game 3');
  assert.equal(B.S, null);
  assert.equal(saved[KEY + '.3.aside'], '{"broken');
  await to(1);
  assert.equal(B.S.seed, old.seed);
});
test('a game that cannot be saved is not left', async () => {
  const set = localStorage.setItem;
  localStorage.setItem = () => {
    throw new Error('full');
  };
  await push('Saved games');
  await push('Game 2');
  assert.equal(B.game.slot, 1);
  assert.ok(see('could not be saved'));
  whole('a game that stays');
  localStorage.setItem = set;
  await key('Escape');
  assert.equal(B.S.seed, old.seed);
});
