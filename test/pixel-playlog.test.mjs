// The log that is switched on in the dev tools: only on the web page, only when it is on, and what stands in it.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.location = { protocol: 'https:', host: 'x', pathname: '/' };
const { begin, click, frame, key, named, playOn, push, rest, button, saved, tabbed } = await import('./pixel-screen.mjs'),
  Saga = await import('../pixel/saga.js'),
  { game, SEED } = await import('./sim/games.mjs'),
  { sum, story } = await import('./sim/readlog.mjs'),
  { unpack, pack, PIXEL } = await import('../pixel/keep.js'),
  Log = await import('../pixel/playlog.js'),
  { opt } = await import('../pixel/screens.js');
await begin();
await playOn(game(SEED, ['fighter', 'thief', 'cleric', 'mage'], 50));
/** Lets the clock of the log go on, which is the real one. */
const later = async () => {
  await new Promise(r => setTimeout(r, 450));
  await frame(3);
};

test('nothing is recorded until it is switched on', async () => {
  await click(200, 100);
  await key('j');
  await key('Escape');
  await later();
  assert.equal(Log.recording(), false);
  assert.deepEqual(await Log.entries(), []);
});
test('buttons are recorded by their names, and pages, keys and clicks on nothing as well', async () => {
  Log.record(true, '1.2.3', opt);
  assert.equal(saved['ninthbell.log'], '1', 'it goes on after the page is loaded again');
  await frame(2);
  await push('(J)ournal');
  await later();
  await key('Escape');
  await later();
  const L = await Log.entries();
  assert.equal(L[0].k, 'begin');
  assert.equal(L[0].version, '1.2.3');
  assert.ok(L.some(e => e.k === 'button' && e.s.includes('ournal')), JSON.stringify(L)); // prettier-ignore
  assert.ok(L.some(e => e.k === 'now' && e.page === 'journal'));
  assert.ok(L.some(e => e.k === 'key' && e.s === 'Escape'));
  const first = L.find(e => e.k === 'now');
  assert.equal(first.stage, 'town');
  assert.equal(first.party.split(' ').filter(s => s.includes(':')).length, 4);
  assert.ok(L.every((e, i) => !i || e.t >= L[i - 1].t));
  assert.ok(named('(J)ournal'));
});
test('the browser, what was rolled, changed settings and every line of a fight are recorded', async () => {
  const B = globalThis.bell,
    all = async k => (await Log.entries()).filter(e => e.k === k);
  assert.ok('browser' in (await all('begin'))[0]);
  opt.speed = 2;
  B.S.talk = { found: 't9', roll: { n: 7, need: 12 }, ok: false, said: 'The wire snaps.', gains: [] };
  await later();
  assert.ok((await all('settings')).some(e => e.speed === 2));
  const q = (await all('now')).findLast(e => e.talk);
  assert.deepEqual([q.talk, q.roll, q.result], ['found:t9', '7 of 12', 'no: The wire snaps.']);
  B.S.talk = null;
  Saga.descend(B.S, 1);
  const room = B.S.levels[1].rooms.find(r => r.kind === 'crypt' && r.pack.length).id;
  Saga.meetRoom(B.S, room, 0);
  Object.assign(B.S, { talk: null, stage: 'prep' });
  B.game.fight();
  await rest();
  await later();
  const ab = button(b => b.fn && b.tipKey?.ab);
  await click(ab.x + 4, ab.y + 4);
  await push('End turn');
  await rest();
  await later();
  assert.ok(
    (await all('button')).some(e => e.is === `ab: ${ab.tipKey.ab}`),
    'an action by its name, not only by its key',
  );
  const L = await all('fight');
  assert.ok(L.length && L.every(e => e.r > 0 && e.s), JSON.stringify(L));
  assert.match((await all('now')).findLast(e => e.at).at, /^\d+,\d+.* \/ .*\d+,\d+$/);
});
test('an error is recorded once with the game, also one that the game has caught, and not again with every frame', async () => {
  const say = console.error;
  await Log.wipe();
  await frame(2);
  for (let i = 0; i < 12; i++) console.error('broken');
  const L = (await Log.entries()).filter(q => q.k === 'error');
  assert.equal(say, console.error);
  assert.deepEqual(L.map(q => q.n), [undefined, 10]); // prettier-ignore
  assert.equal(JSON.parse(L[0].save).seed, globalThis.bell.S.seed);
});
test('after it was emptied, the log begins anew with the version', async () => {
  await Log.wipe();
  await frame(2);
  assert.equal((await Log.entries())[0].k, 'begin');
});
test('pictures that come late are counted, with the time the game drew, but not after the page was hidden', async () => {
  await Log.wipe();
  await frame(1);
  await frame(1, 3000);
  tabbed(true);
  tabbed(false);
  await frame(1, 9000);
  assert.deepEqual((await Log.entries()).filter(e => e.k === 'stall').map(e => e.ms), [3000]); // prettier-ignore
});
test('the file holds the saved games in the form that "Backup" reads', () => {
  const q = JSON.parse(Log.fileOf([], '1', unpack(PIXEL, globalThis.bell.game.toFile()).saves));
  assert.equal(q.kind, 'log');
  assert.equal(globalThis.bell.game.fromFile(pack(PIXEL, q.saves)).S.seed, globalThis.bell.S.seed);
});
test('it can be emptied, and stops when it is switched off', async () => {
  await Log.wipe();
  assert.deepEqual(await Log.entries(), []);
  Log.record(false);
  assert.equal('ninthbell.log' in saved, false);
  await Log.wipe();
  await click(200, 100);
  await later();
  assert.deepEqual(await Log.entries(), []);
});
test('a game that is opened from disk cannot record', () => {
  const was = globalThis.location;
  globalThis.location = { protocol: 'file:' };
  assert.equal(Log.record(true, '1', opt), false);
  globalThis.location = was;
});
test('a saved log is summed up: fights, idle times, errors and clicks that hit nothing', () => {
  const q = sum([
    { t: 0, k: 'begin' },
    { t: 10, k: 'now', page: 'game', stage: 'walk', level: 1, room: 'The Tithe Room', round: 0 },
    { t: 500, k: 'nothing', at: [1, 2] },
    { t: 1000, k: 'now', stage: 'fight', round: 1, goal: 'slay', heroes: 'mage 1:10 thief 1:12', foes: 'rat :3' },
    { t: 41000, k: 'now', round: 2, heroes: 'mage 1:4 thief 1:0' },
    { t: 42000, k: 'now', round: 0, heroes: '', stage: 'walk' },
    { t: 42500, k: 'error', s: 'Error: x' },
    { t: 43000, k: 'away' },
    { t: 99000, k: 'back' },
  ]);
  assert.equal(q.sessions, 1);
  assert.equal(q.played, 43000);
  assert.deepEqual(q.nothing, { 'game, walk, The Tithe Room': 1 });
  assert.deepEqual(
    q.fights.map(f => [f.rounds, f.hp, f.left, f.ms]),
    [[2, 22, 4, 41000]],
  );
  assert.equal(q.waits[0].ms, 40000);
  assert.equal(q.errors.length, 1);
  assert.deepEqual(story([{ t: 1000, k: 'fight', r: 2, s: 'Wren hits Ghoul for 6.' }, { t: 1100, k: 'key', s: 'a' }]), ['1 s  fight  round 2: Wren hits Ghoul for 6.']); // prettier-ignore
});
