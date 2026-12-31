// The save folder in the pixel version: every save is a file as well, and a game that has gone on elsewhere is asked about.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calm, dir, disk, world } from './sim/folder.mjs';
import { begin, button, frame, key, push, saved, see, words } from './pixel-screen.mjs';
import { game } from './sim/games.mjs';
const KEY = 'ninthbell.pixel.saga',
  S = game(11, ['fighter', 'mage'], 50);
S.stage = 'town';
S.when = 1000;
saved[KEY] = JSON.stringify(S);
const B = await begin(),
  F = await import('../pixel/folder.js'),
  { slots } = await import('../pixel/slots.js'),
  { ui, W } = await import('../pixel/draw.js'),
  AUTO = `The Ninth Bell - Pixel - ${S.party[0].name} (b) - Autosave.txt`,
  read = n => JSON.parse(JSON.parse(disk.get(n).text).saves.saga),
  gold = n =>
    B.game.act(S => {
      S.gold = n;
    }),
  settle = async () => {
    await calm();
    await frame(2);
  },
  /** The same game as another computer has written it. */
  elsewhere = (gold, when) => {
    const q = JSON.parse(disk.get(AUTO).text),
      s = { ...JSON.parse(q.saves.saga), gold, when };
    q.saves.saga = JSON.stringify(s);
    q.saves.info = JSON.stringify({ ...JSON.parse(q.saves.info), when });
    disk.set(AUTO, { text: JSON.stringify(q), at: when });
  },
  whole = what => {
    for (const q of ui.words.filter(q => q.s.trim())) {
      assert.ok(q.x >= 0 && q.x + q.w <= W, `${what}: "${q.s}" is cut`);
      const b = ui.hot.find(b => b.h === 23 && q.x + q.w / 2 >= b.x && q.x + q.w / 2 < b.x + b.w && q.y >= b.y && q.y < b.y + b.h);
      if (b) assert.ok(q.x >= b.x + 2 && q.x + q.w <= b.x + b.w - 2, `${what}: "${q.s}" is wider than its button`);
    }
  };

test('without a folder nothing is written, and one is chosen under "Backup"', async () => {
  B.game.store();
  await settle();
  assert.equal(disk.size, 0);
  await push('Settings');
  await push('Backup');
  whole('Backup');
  await push('Choose a save folder');
  await settle();
  assert.equal(world.picks, 1);
  assert.ok(see('Every save is also written to the folder "Saves".'), words().join(' | '));
  whole('Backup with a folder');
  assert.deepEqual([...disk.keys()], [AUTO]);
  assert.equal(read(AUTO).when, 1000, 'what has not changed has the time it had');
  for (let i = 0; i < 3; i++) await key('Escape');
});
test('an autosave is written now and then and when a game is left, and a save of the player at once', async () => {
  B.game.resume();
  gold(60);
  gold(61);
  await settle();
  const n = read(AUTO).gold;
  B.game.toTitle();
  await settle();
  assert.equal(read(AUTO).gold, 61);
  assert.notEqual(n, 61, 'not after every action');
  B.game.resume();
  B.game.saveTo(2);
  await settle();
  assert.equal(read(AUTO.replace('Autosave', 'Save 2')).gold, 61);
  // The file is an ordinary backup as well.
  assert.equal(B.game.fromFile(disk.get(AUTO).text).S.gold, 61);
  B.game.toTitle();
  await settle();
});
test('a game that has gone on elsewhere is asked about, and is not written over before that', async () => {
  const later = Date.now() + 50000;
  elsewhere(500, later);
  await F.readFolder();
  B.game.store();
  F.flushFolder();
  await settle();
  assert.equal(read(AUTO).gold, 500, 'the newer one is still there');
  for (const k of ['Enter', 'Escape']) {
    await key(k);
    assert.equal(slots(), 'newer', `${k} on the title asks as well`);
    await push('Back');
  }
  await push('Continue');
  assert.equal(slots(), 'newer');
  whole('the question');
  await push('Take the one from the folder');
  assert.equal(B.S.gold, 500);
  assert.equal(JSON.parse(saved[KEY + '.before']).gold, 61);
  B.game.toTitle();
  await settle();
  await push('Continue');
  assert.ok(!slots() && !B.game.title, 'once is enough');
});
test('"Keep the one here" goes on with it, and nobody is asked again', async () => {
  B.game.toTitle();
  await settle();
  elsewhere(900, Date.now() + 90000);
  await F.readFolder();
  await push('Continue');
  await push('Keep the one here');
  assert.equal(B.S.gold, 500);
  assert.ok(!B.game.title);
  B.game.toTitle();
  await settle();
  assert.equal(B.game.newer, null);
});
test('an older file of another computer is not thrown away, but kept under a name of its own', async () => {
  gold(501);
  F.flushFolder();
  await settle();
  elsewhere(3, 5000);
  gold(502);
  F.flushFolder();
  await settle();
  assert.equal(read(AUTO).gold, 502);
  const other = [...disk.keys()].find(k => /other computer/.test(k));
  assert.equal(read(other).gold, 3);
});
test('"Load game" shows what is in the folder, and a game from there gets a place of its own', async () => {
  const q = JSON.parse(disk.get(AUTO).text),
    s = { ...JSON.parse(q.saves.saga), seed: 77, gold: 7 };
  q.saves.saga = JSON.stringify(s);
  q.saves.info = JSON.stringify({ ...JSON.parse(q.saves.info), seed: 77, name: 'Zoe', when: Date.now() + 99999 });
  disk.set('The Ninth Bell - Pixel - Zoe (25) - Autosave.txt', { text: JSON.stringify(q), at: 9e9 });
  disk.set('The Ninth Bell - Pixel - broken.txt', { text: '{', at: 1 });
  disk.set('holiday.txt', { text: 'sun', at: 1 });
  await push('Load game');
  await push('Save folder');
  await settle();
  whole('the folder');
  assert.equal(slots(), 'folder');
  await key('Escape');
  assert.equal(slots(), 'load', 'Escape goes back one step');
  await push('Save folder');
  await push('Zoe');
  assert.deepEqual([B.S.seed, B.S.gold, B.game.slot], [77, 7, 2]);
  assert.equal(JSON.parse(saved[KEY]).gold, 502);
  B.game.toTitle();
  await settle();
});
test('after a restart the browser has to be asked again: the title says so, and a click is enough', async () => {
  world.may = 'prompt';
  await F.wakeFolder();
  await frame(2);
  assert.equal(F.folder.how, 'asks');
  assert.ok(button('The save folder is not connected'));
  whole('the title');
  gold(8);
  await settle();
  assert.equal(B.S.gold, 8, 'the game itself goes on');
  await push('The save folder is not connected');
  await settle();
  assert.equal(F.folder.how, 'ready');
  assert.ok(!see('not connected'));
});
test('a folder that is gone is said to be, and stops nothing', async () => {
  world.gone = true;
  gold(9);
  F.flushFolder();
  await settle();
  assert.equal(F.folder.how, 'lost');
  assert.ok(see('was not found'));
  assert.equal(JSON.parse(saved[KEY + '.2']).gold, 9);
  world.gone = false;
  await F.leaveFolder();
  assert.equal(F.folder.how, 'off');
  assert.ok(disk.size > 3, 'the files stay');
  assert.equal(dir.name, 'Saves');
});
