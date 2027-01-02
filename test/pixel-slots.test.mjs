// Three games side by side, each with an autosave and three saves of its own: an older game is the first, a new one gets an empty place, and none is lost on the way.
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
  old = of(11, 'fighter', 'mage'),
  older = of(12, 'thief', 'cleric');
saved[KEY] = JSON.stringify(old);
saved[KEY + '.before'] = JSON.stringify(older);
const B = await begin(),
  { slots } = await import('../pixel/slots.js'),
  { settings } = await import('../pixel/screens.js'),
  { ui, W } = await import('../pixel/draw.js'),
  { paused } = await import('../pixel/pause.js'),
  read = k => (saved[k] ? JSON.parse(saved[k]) : null),
  seedIn = k => read(k)?.seed ?? null,
  hero = cls => of(22, cls).party[0],
  gold = n =>
    B.game.act(S => {
      S.gold = n;
    }),
  title = async () => {
    if (!B.game.title) B.game.toTitle();
    await frame(2);
  },
  menu = async s => {
    if (B.game.title) B.game.resume();
    await frame(2);
    await key('Home');
    await push(s);
  };

/** Every line lies on the screen, no two lie on each other, and every label is within its button. */
const whole = what => {
  const L = ui.words.filter(q => q.s.trim());
  for (const [i, q] of L.entries()) {
    assert.ok(q.x >= 0 && q.x + q.w <= W, `${what}: "${q.s}" is cut`);
    const b = ui.hot.find(b => b.h === 23 && q.x + q.w / 2 >= b.x && q.x + q.w / 2 < b.x + b.w && q.y >= b.y && q.y < b.y + b.h);
    if (b) assert.ok(q.x >= b.x + 2 && q.x + q.w <= b.x + b.w - 2, `${what}: "${q.s}" is wider than its button`);
    for (const o of L.slice(i + 1))
      assert.ok(Math.abs(q.y - o.y) >= 8 || q.x + q.w <= o.x || o.x + o.w <= q.x || q.s === o.s, `${what}: "${q.s}" lies on "${o.s}"`);
  }
};

test('an older game is the first of the three, with the one that was set aside', async () => {
  assert.equal(B.S.seed, old.seed);
  assert.equal(B.game.slot, 1);
  for (const s of ['Continue', 'New game', 'Load game']) assert.ok(button(s), s);
  await push('Load game');
  assert.ok(see('Autosave') && see('Earlier autosave') && see('Current'));
  whole('Load game');
  await key('Escape');
  assert.ok(!slots() && B.game.title);
});
test('a new game gets an empty place by itself, and only when it begins', async () => {
  B.game.resume();
  gold(777);
  await title();
  await push('New game');
  assert.ok(B.game.making && !slots(), 'nobody is asked');
  assert.equal(B.game.slot, 1);
  B.game.toTitle();
  assert.equal(B.S.seed, old.seed, 'the way back to the title changes nothing');
  assert.equal(B.game.fresh(), 2);
  B.game.create(2);
  B.game.start(hero('cleric'));
  await frame(2);
  assert.equal(B.game.slot, 2);
  assert.equal(saved['ninthbell.pixel.slot'], '2');
  assert.deepEqual([read(KEY).gold, seedIn(KEY), seedIn(KEY + '.before')], [777, old.seed, older.seed]);
  assert.equal(seedIn(KEY + '.2'), B.S.seed);
  assert.ok(read(KEY + '.2').when > Date.now() - 60000);
});
test('the player makes three saves of a game, and is asked before one is replaced', async () => {
  gold(10);
  await menu('Save');
  whole('Save');
  await push('Save 1');
  assert.ok(see('Save 1 is written.'));
  assert.equal(read(KEY + '.2.save.1').gold, 10);
  await key('Escape');
  assert.ok(!paused() && !B.game.title);
  gold(20);
  await menu('Save');
  await push('Save 1');
  assert.ok(see('Replace Save 1?'));
  whole('the question');
  await key('Escape');
  assert.equal(slots(), 'save', 'Escape only leaves the question');
  assert.equal(read(KEY + '.2.save.1').gold, 10);
  await push('Save 1');
  await push('Yes, replace it');
  assert.equal(read(KEY + '.2.save.1').gold, 20);
  await push('Save 3');
  assert.equal(read(KEY + '.2.save.3').gold, 20);
  assert.equal(saved[KEY + '.save.1'], undefined, 'the other game has none');
  await push('Done');
});
test('a save is loaded from the menu, and what was played since is kept as the earlier autosave', async () => {
  gold(30);
  await menu('Load game');
  whole('Load in a game');
  await push('Save 1');
  await frame(2);
  assert.ok(!slots() && !paused() && !B.game.title, words().join(' | '));
  assert.equal(B.S.gold, 20);
  assert.equal(read(KEY + '.2.before').gold, 30);
  await menu('Load game');
  await push('Earlier autosave');
  assert.equal(B.S.gold, 30);
  assert.equal(read(KEY + '.2.before').gold, 20, 'the two change places');
});
test('another game is loaded from its autosave, and goes on from there', async () => {
  const two = B.S.seed;
  await menu('Load game');
  await push('Game 1');
  await push('Autosave');
  assert.deepEqual([B.S.seed, B.S.gold, B.game.slot], [old.seed, 777, 1]);
  assert.equal(seedIn(KEY + '.2'), two);
});
test('an earlier game of an older version gets a place of its own when it is loaded', async () => {
  await menu('Load game');
  await push('Earlier autosave');
  assert.deepEqual([B.S.seed, B.game.slot], [older.seed, 3]);
  assert.equal(seedIn(KEY), old.seed);
  assert.equal(saved[KEY + '.before'], undefined, 'it has moved');
});
test('when all three are taken, the player says which one makes room, and nothing goes before the new game begins', async () => {
  const two = seedIn(KEY + '.2');
  await title();
  await push('New game');
  assert.equal(slots(), 'new');
  assert.ok(see('All three games are taken') && !B.game.making);
  whole('which one makes room');
  await push('Game 2');
  whole('the question about it');
  await push('No');
  assert.equal(slots(), 'new');
  await push('Game 2');
  await push('Yes, replace it');
  assert.ok(B.game.making && !slots());
  B.game.toTitle();
  assert.equal(seedIn(KEY + '.2'), two);
  assert.ok(saved[KEY + '.2.save.1']);
  B.game.create(2);
  B.game.start(hero('ranger'));
  assert.equal(B.game.slot, 2);
  assert.notEqual(seedIn(KEY + '.2'), two);
  assert.equal(seedIn(KEY + '.2.before'), two);
  for (const k of [1, 2, 3]) assert.equal(saved[`${KEY}.2.save.${k}`], undefined);
  assert.deepEqual([seedIn(KEY), seedIn(KEY + '.3')], [old.seed, older.seed]);
});
test('a game is deleted with all of its saves and no other, and "Continue" goes on with one that is left', async () => {
  B.game.saveTo(2);
  await title();
  await push('Load game');
  const b = button('Delete this game');
  await push('Delete this game');
  assert.ok(see('Delete Game 2'));
  for (const q of ui.hot)
    assert.ok(q.x >= b.x + b.w || q.x + q.w <= b.x || q.y >= b.y + b.h || q.y + q.h <= b.y, 'a double click answers nothing');
  whole('the question about deleting');
  await push('Yes, delete it');
  assert.deepEqual(
    Object.keys(saved).filter(k => k.startsWith(KEY + '.2')),
    [],
  );
  assert.deepEqual([seedIn(KEY), seedIn(KEY + '.3')], [old.seed, older.seed]);
  await key('Escape');
  assert.ok(button('Continue'));
  assert.equal(B.S.seed, old.seed);
});
test('in the middle of a game another one is deleted without leaving it, and then the one that is played', async () => {
  const was = { ...saved },
    at = B.game.slot,
    other = [1, 2, 3].find(n => n !== at && seedIn(KEY + (n > 1 ? '.' + n : ''))),
    mine = (n, k) => k.startsWith(KEY) && (/^\.(\d)/.exec(k.slice(KEY.length))?.[1] || '1') === String(n),
    left = n => Object.keys(saved).filter(k => mine(n, k));
  await menu('Load game');
  await push(`Game ${other}`);
  await push('Delete this game');
  whole('the question about another game');
  await push('No');
  assert.ok(left(other).length, 'a "No" deletes nothing');
  await push('Delete this game');
  await push('Yes, delete it');
  assert.deepEqual(left(other), []);
  assert.ok(!B.game.title && B.game.slot === at && left(at).length, 'this one goes on');
  await push(`Game ${at}`);
  await push('Delete this game');
  assert.ok(see('which you are playing now'));
  whole('the question about this game');
  await push('Yes, delete it');
  await frame(3);
  assert.ok(B.game.title && !slots() && !paused(), words().join(' | '));
  assert.deepEqual([left(1), left(2), left(3)], [[], [], []], 'nothing writes it back');
  assert.ok(button('New game') && !button('Continue'));
  // The tests below go on with the games from before.
  Object.assign(saved, was);
  B.game.choose(at === 1 ? 2 : 1);
  B.game.choose(at);
  await frame(2);
});
test('a save that cannot be read is said to be there, and hides none of the others', async () => {
  saved[KEY + '.save.2'] = '{"broken';
  await push('Load game');
  assert.ok(see('cannot be read') && see('Autosave'));
  whole('a broken save');
  assert.match(B.game.loadFrom(1, 2), /cannot be read/);
  assert.equal(B.S.seed, old.seed);
  await key('Escape');
  assert.equal(B.game.fresh(), 2);
});
test('a game in which a lost fight is the end has no saves to go back to', async () => {
  B.game.create(2);
  B.game.start(hero('fighter'), true);
  assert.match(B.game.saveTo(1), /only the autosave/);
  assert.equal(saved[KEY + '.2.save.1'], undefined);
  await title();
  B.game.choose(1);
});
test('where there is no room, nothing is left, replaced or begun without being kept', async () => {
  await title();
  const set = localStorage.setItem;
  localStorage.setItem = () => {
    throw new Error('full');
  };
  const was = JSON.stringify(saved);
  await push('Load game');
  await push('Game 2');
  await push('Autosave');
  assert.equal(B.game.slot, 1);
  assert.ok(see('could not be saved'));
  whole('a game that stays');
  await key('Escape');
  await push('New game');
  assert.equal(slots(), 'new', 'the player is told instead');
  await push('Game 3');
  await push('Yes, replace it');
  assert.ok(see('could not be saved') && !B.game.making);
  await key('Escape');
  assert.ok(!settings.open());
  assert.notEqual(B.game.saveTo(1), '');
  localStorage.setItem = set;
  assert.equal(JSON.stringify(saved), was);
  assert.equal(B.S.seed, old.seed);
});
