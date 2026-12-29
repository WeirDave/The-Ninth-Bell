// The log that is switched on in the dev tools: only on the web page, only when it is on, and what stands in it.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.location = { protocol: 'https:', host: 'x', pathname: '/' };
const { begin, click, frame, key, named, playOn, push, button, saved } = await import('./pixel-screen.mjs'),
  { game, SEED } = await import('./sim/games.mjs'),
  { sum } = await import('./sim/readlog.mjs'),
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
});
