// The three games of the 3D version, each with an autosave and three saves of its own. The pixel version has the same: see pixel-slots.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { open } from './sim/ui.mjs';
const U = open(),
  { ui, g, btn, $, run } = U,
  { Game, R } = U.M,
  hero = (name, cls = 'fighter') =>
    R.makeCharacter({
      name,
      race: 'human',
      cls,
      sex: 'f',
      align: 'Lawful Good',
      spec: null,
      ab: { str: 16, dex: 14, con: 14, int: 15, wis: 14, cha: 14 },
      exStr: 50,
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
  begin = (name, n) => {
    g.into = n;
    g.start(hero(name), 'standard', 'turns');
    ui.closeAll(true);
    assert.ok(g.trySave());
  },
  title = () => {
    g.playing = false;
    g.world = null;
    ui.panel = null;
    ui.open('title');
  },
  gold = n => {
    g.goldN = n;
    g.save();
  },
  says = () => $('#modal').textContent;

test('a new game gets an empty place, and the one before stays as it is', async () => {
  begin('Ada', Game.fresh());
  assert.equal(Game.at, 1);
  gold(777);
  title();
  assert.ok(btn(/^Continue/));
  let got = 0;
  const real = ui.newGame;
  ui.newGame = n => (got = n);
  btn('New game').click();
  ui.newGame = real;
  assert.equal(got, 2, 'nobody is asked');
  assert.equal(ui.panel, 'title');
  begin('Bea', got);
  assert.equal(Game.at, 2);
  assert.equal(localStorage.getItem('ninthbell.slot'), '2');
  assert.deepEqual([Game.peek('auto').name, Game.peek('auto').gold], ['Ada', 777]);
  assert.equal(Game.peek('before'), null);
  assert.equal(Game.peek('2.auto').name, 'Bea');
});
test('the player makes three saves of each game, and is asked before one is replaced', () => {
  gold(10);
  ui.open('saves', 'save');
  assert.match(says(), /Game 2/);
  btn(/^Save 1/).click();
  assert.equal(Game.peek('2.1').gold, 10);
  gold(20);
  ui.open('saves', 'save');
  btn(/Save 1/).click();
  assert.match(says(), /Replace Save 1\?/);
  assert.equal(Game.peek('2.1').gold, 10);
  btn('Yes, replace it').click();
  assert.equal(Game.peek('2.1').gold, 20);
  assert.equal(Game.raw('1'), null, 'the other game has none');
});
test('a save is loaded, and what was played since is kept as the earlier autosave', async () => {
  gold(30);
  ui.open('saves', 'load');
  btn(/Save 1/).click();
  await run(3);
  assert.equal(g.goldN, 20);
  assert.equal(Game.peek('2.before').gold, 30);
  assert.ok(g.load('2.before'));
  assert.equal(g.goldN, 30);
  assert.equal(Game.peek('2.auto').gold, 30);
  assert.equal(Game.peek('2.before').gold, 20, 'the two change places');
});
test('another game is loaded from its tab, and goes on from there', async () => {
  ui.open('saves', 'load');
  btn(/^Game 1/).click();
  btn(/Autosave/).click();
  await run(3);
  assert.deepEqual([g.hero.name, g.goldN, Game.at], ['Ada', 777, 1]);
  g.save();
  assert.equal(Game.peek('2.auto').name, 'Bea');
});
test('a save of a different game, as older versions have them, gets a place of its own when it is loaded', () => {
  const s = { ...Game.peek('2.auto'), seed: 4242, name: 'Cid' };
  localStorage.setItem('ninthbell.2', JSON.stringify(s));
  assert.ok(g.load('2'));
  assert.equal(Game.at, 3);
  assert.equal(Game.peek('3.auto').seed, 4242);
  assert.equal(Game.peek('auto').name, 'Ada');
  assert.equal(Game.peek('before'), null);
});
test('when all three are taken, the player says which one makes room, and nothing goes before the new game begins', () => {
  title();
  btn('New game').click();
  assert.equal(ui.panel, 'again');
  btn(/Game 2/).click();
  assert.match(says(), /Replace Game 2\?/);
  assert.ok(Game.raw('2.1'));
  begin('Dee', 2);
  assert.equal(Game.peek('2.auto').name, 'Dee');
  assert.equal(Game.peek('2.before').name, 'Bea');
  assert.equal(Game.raw('2.1'), null);
  assert.equal(Game.peek('auto').name, 'Ada');
});
test('a game is deleted with all of its saves and no other, and "Continue" goes on with one that is left', () => {
  g.trySave('3');
  title();
  btn('Load game').click();
  btn('Delete this game').click();
  assert.match(says(), /Delete Game 2\?/);
  btn('Yes, delete it').click();
  assert.deepEqual(Game.names(2).filter(Game.raw), []);
  assert.ok(Game.raw('auto') && Game.raw('3.auto'));
  ui.open('title');
  assert.ok(btn(/^Continue/));
  assert.notEqual(Game.at, 2);
});
test('in the middle of a game another one is deleted without leaving it, and then the one that is played', async () => {
  const was = Object.fromEntries(Game.names().map(k => [k, Game.raw(k)])),
    at = Game.at,
    other = [1, 2, 3].find(n => n !== at && !Game.vacant(n)),
    real = globalThis.location;
  ui.closeAll(true);
  assert.ok(g.load(Game.name()));
  await run(3);
  ui.open('saves', 'load');
  btn(new RegExp(`^Game ${other}`)).click();
  btn('Delete this game').click();
  btn('No').click();
  assert.ok(!Game.vacant(other), 'a "No" deletes nothing');
  btn('Delete this game').click();
  btn('Yes, delete it').click();
  assert.ok(Game.vacant(other) && !Game.vacant(at) && g.playing && Game.at === at, 'this one goes on');
  btn(new RegExp(`^Game ${at}`)).click();
  btn('Delete this game').click();
  assert.match(says(), /You are playing it now/);
  let again = 0;
  globalThis.location = { ...real, reload: () => again++ };
  try {
    btn('Yes, delete it').click();
    for (const f of U.win.pagehide || []) f({});
  } finally {
    globalThis.location = real;
  }
  assert.equal(again, 1, 'the title comes back');
  assert.ok(Game.vacant(at), 'nothing writes it back on the way out');
  for (const k in was) if (was[k]) localStorage.setItem('ninthbell.' + k, was[k]);
  Game.choose(at);
  title();
});
test('a file holds all three games, and one with a single game puts it beside the others', () => {
  const L = Game.fromFile(Game.toFile()).games;
  assert.ok(L.auto && L['3.auto']);
  const s = { ...L.auto, seed: 99, name: 'Eve' };
  assert.equal(Game.placeFor(s), 2);
  assert.ok(Game.settleIn(s));
  assert.equal(Game.peek('2.auto').name, 'Eve');
  assert.equal(Game.peek('auto').name, 'Ada');
});
test('a save that fails on the way leaves everything where it was', () => {
  const was = Game.names().map(Game.raw),
    at = Game.at,
    real = g.unfold;
  localStorage.setItem('ninthbell.1', JSON.stringify({ ...Game.peek('auto'), seed: 7 }));
  g.unfold = () => {
    throw new Error('damaged');
  };
  const { error } = console;
  console.error = () => {};
  assert.equal(g.load('1'), false);
  console.error = error;
  g.unfold = real;
  localStorage.removeItem('ninthbell.1');
  assert.equal(Game.at, at);
  assert.deepEqual(Game.names().map(Game.raw), was);
});
