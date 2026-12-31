// The page "Keys": a changed key works everywhere, is named everywhere, and is still there after the page has been loaded again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, button, frame, key, named, playOn, push, rest, saved, see, words } from './pixel-screen.mjs';
const B = await begin(),
  Keys = await import('../pixel/keys.js'),
  Saga = await import('../pixel/saga.js'),
  { ui } = await import('../pixel/draw.js'),
  { settings } = await import('../pixel/screens.js'),
  { walkPos } = await import('../pixel/walk.js'),
  { game } = await import('./sim/games.mjs');
const STORE = 'ninthbell.pixel.keys',
  fresh = n => import(`../pixel/keys.js?${n}`);
async function change(row, k, more) {
  await push(row);
  await key(k, more);
}

test('a key is changed on the page, and the two change places', async () => {
  await push('Settings');
  await push('Keys');
  await change('Use, go on', 'v');
  assert.ok(see('"Use, go on" is now V.'));
  assert.equal(Keys.cap('F'), 'V');
  assert.equal(Keys.cap('V'), 'F');
  await push('Walk ahead');
  assert.ok(see('Press a key'));
  await key('5');
  assert.ok(see('always keeps'));
  await key('ArrowUp');
  assert.ok(see('Press a key'));
  await key('Escape');
  assert.ok(!see('Press a key') && see('Use, go on'));
  assert.equal(Keys.cap('W'), 'W');
  await change('Fight: end the turn', 'b');
  assert.equal(Keys.cap('Space'), 'B');
  assert.equal(Keys.cap('B'), 'Space');
  await key('Escape');
  assert.ok(settings.open() && see('Backup'));
  await key('Escape');
  assert.ok(!settings.open());
});
test('M opens the map and does not touch the sound, and Del turns the sound off and on', async () => {
  const { mapShown } = await import('../pixel/walk.js'),
    { opt } = await import('../pixel/screens.js');
  const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
  Saga.descend(S, 1);
  S.talk = null;
  S.stage = 'walk';
  await playOn(S);
  const was = opt.mute;
  assert.ok(named('(J)ournal') && named('(T)alents'), words().join(' | '));
  for (const shown of [true, false]) {
    await key('m');
    assert.equal(mapShown(), shown);
    assert.equal(opt.mute, was);
  }
  await push('(M)ap');
  assert.ok(mapShown(), 'the button below the small map opens it too');
  await key('m');
  assert.ok(!mapShown());
  await key('Delete', { code: 'Delete' });
  assert.equal(opt.mute, !was);
  await key('Delete', { code: 'Delete' });
  assert.equal(opt.mute, was);
  B.game.toTitle();
  await frame(2);
});
test('it survives a reload, and what is damaged is left out', async () => {
  const again = await fresh(1);
  assert.equal(again.cap('F'), 'V');
  assert.equal(again.translate({ code: 'KeyV', key: 'v' }).key, 'f');
  assert.equal(again.translate({ code: 'KeyF', key: 'f' }).key, 'v');
  assert.equal(again.translate({ code: 'KeyB', key: 'b' }).key, ' ');
  const was = saved[STORE];
  for (const [i, s] of [
    '{',
    '[]',
    '7',
    '{"KeyF":{"code":"KeyV","label":"V"}}',
    '{"KeyF":{"code":"Digit1","label":"1"},"Digit1":{"code":"KeyF","label":"F"}}',
  ].entries()) {
    saved[STORE] = s;
    assert.ok(!(await fresh('bad' + i)).changed(), s);
  }
  saved[STORE] = was;
});
test('in the halls and in a fight the new key does it, and the buttons name it', async () => {
  const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  S.stage = 'prep';
  await playOn(S);
  assert.ok(button('(V) Begin the fight'), words().join(' | '));
  await key('f');
  assert.equal(B.S.stage, 'prep');
  await key('v');
  await rest();
  assert.equal(B.S.stage, 'fight');
  assert.ok(!see(/^Space$/));
  const [menu, log] = ['(Home) Menu', '(L)og'].map(button);
  assert.ok(menu && log && menu.x + menu.w <= log.x, 'neither covers the other');
  const u = B.sel;
  await key(' ');
  await rest();
  assert.equal(B.sel, u);
  await key('b');
  await rest();
  assert.notEqual(B.sel, u);
  B.S.stage = 'walk';
  B.game.halls();
  await frame(2);
  await key('c');
  assert.ok(named('(T)alents') && see('Who they are'));
  await key('t');
  assert.ok(see('to spend') || see('experience to level'), words().join(' | '));
  await key('Escape');
  Keys.assign('KeyD', { code: 'KeyK', key: 'k' });
  const a = walkPos().a;
  await key('d');
  assert.equal(walkPos().a, a);
  await key('k');
  assert.notEqual(walkPos().a, a);
});
test('the screen before a fight in the silent room says that nobody can cast or pray', async () => {
  for (const told of [[], ['goal:candles', 'goal:glass']]) {
    const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
    Saga.descend(S, 1);
    const r = S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length);
    r.name = 'The Quiet Room';
    r.goal = 'candles';
    r.tries = [{ k: 'marks', ok: true }];
    S.told.push(...told);
    Saga.meetRoom(S, r.id, 0);
    S.talk = null;
    S.stage = 'prep';
    await playOn(S);
    const all = words().join(' ');
    assert.match(all, /No spells and no prayers in this room/);
    assert.match(all, /the enemies too/);
    assert.match(all, /Lay on Hands work/);
    if (!told.length) assert.match(all, /When all three candles burn, the fight is won/);
    // Without a mage who has read the door, nobody knows it yet.
    B.S.levels[1].rooms.find(q => q.id === r.id).tries = [];
    await frame(2);
    assert.doesNotMatch(words().join(' '), /No spells and no prayers/);
  }
  B.game.toTitle();
  await frame(2);
});
test('a name is typed with the letters as they are', async () => {
  B.game.toTitle();
  B.game.create();
  while (!button('Choose for me')) await key('Enter');
  for (let i = 0; i < 20; i++) await key('Backspace');
  for (const c of 'Fvk') await key(c);
  assert.ok(see('Fvk'));
  await key('Escape');
  B.game.toTitle();
});
test('every combination stays whole, and one button brings back the usual keys', async () => {
  let n = 7;
  const pick = L => L[(n = (n * 16807) % 2147483647) % L.length],
    places = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c => 'Key' + c).concat('Space', 'Tab', 'Delete', 'Comma', 'Semicolon');
  for (let i = 0; i < 300; i++) {
    const c = pick(Keys.USES)[0],
      p = pick(places);
    Keys.assign(c, { code: p, key: 'x' });
    assert.equal(Keys.translate({ code: p, key: 'x' }).code ?? p, c);
    assert.equal(new Set(places.map(q => Keys.translate({ code: q }).code)).size, places.length);
  }
  await frame(2);
  await push('Settings');
  await push('Keys');
  ui.ptr = { x: -1, y: -1 };
  await push('The usual keys');
  assert.ok(!Keys.changed() && !(STORE in saved));
  assert.equal(Keys.cap('F'), 'F');
  settings(false);
  settings(false);
});
test('"Help" in the menu of a game is used with the keys, goes back one step at a time, and Home closes all of it', async () => {
  const { ring } = await import('../pixel/focus.js'),
    { paused } = await import('../pixel/pause.js'),
    { helpPage } = await import('../pixel/helppage.js'),
    { about } = await import('../pixel/about.js');
  await playOn(game(1, ['fighter', 'thief'], 100));
  await key('Home');
  await push('Help');
  assert.ok(see('Learn to play') && see('Report a problem'));
  await key('ArrowDown');
  assert.equal(ui.hot.find(b => b.x === ring.at.x && b.y === ring.at.y).s, 'Getting started');
  await key('ArrowDown');
  await key('ArrowDown');
  assert.equal(ui.hot.find(b => b.x === ring.at.x && b.y === ring.at.y).s, 'About');
  await key('Enter');
  assert.ok(about() && see('Licenses'));
  await key('Escape');
  assert.ok(!about() && helpPage() && see('Learn to play'));
  await key('Escape');
  assert.ok(!helpPage() && !paused());
  await key('Home');
  await push('Help');
  await push('About');
  await key('Home');
  assert.ok(!about() && !helpPage() && !paused());
  B.game.toTitle();
  await frame(2);
});
