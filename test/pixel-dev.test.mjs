// The dev tools: the password, what they list, and visits that leave no trace in what is saved.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { begin, button, frame, push, rest, saved } from './pixel-screen.mjs';
import { game } from './sim/games.mjs';
import * as Saga from '../pixel/saga.js';
const KEY = 'ninthbell.pixel.saga',
  real = game(21, ['fighter', 'thief', 'cleric', 'mage'], 50);
Saga.descend(real, 1);
const B = await begin(),
  { places, visitTo } = await import('../pixel/visit.js'),
  { hashOf, KDF } = await import('../pixel/dev.js'),
  { roomAt } = await import('../pixel/dungeon.js'),
  { EVENTS, NOTES } = await import('../pixel/story.js'),
  copy = q => JSON.parse(JSON.stringify(q)),
  find = (S, id) => places(S).find(p => p.id === id);

test('the password is compared as a slow, salted hash', async () => {
  const o = { salt: '00112233445566778899aabbccddeeff', iterations: 1000 };
  assert.equal(await hashOf('a word', o), crypto.pbkdf2Sync('a word', Buffer.from(o.salt, 'hex'), 1000, 32, 'sha256').toString('hex'));
  assert.ok(KDF.iterations >= 600000);
  assert.match(KDF.hash, /^[0-9a-f]{64}$/);
});
test('only what the player has come across counts as met', () => {
  const S = copy(real);
  assert.deepEqual(
    places(S).filter(p => p.met && p.k !== 'room'),
    [],
  );
  S.levels[1].things.find(t => t.k === 'event').used = true;
  const id = S.levels[1].things.find(t => t.used).event;
  assert.deepEqual(
    places(S)
      .filter(p => p.met && p.k === 'event')
      .map(p => p.id),
    [id],
  );
  assert.ok(places(null, [S]).find(p => p.id === id).met, 'another saved game counts');
  assert.ok(places(null, [], ['bread']).find(p => p.id === 'bread').met, 'a finished game counts');
  const r = S.levels[1].rooms[0];
  assert.equal(find(S, r.id).met, false);
  for (let x = 0; x < 11; x++) S.levels[1].seen[[r.x + x, r.y + 1]] = 1;
  assert.equal(find(S, r.id).met, true);
});
test('every encounter and every note can be visited, and the game that is copied stays as it is', () => {
  const was = JSON.stringify(real);
  for (const from of [real, null])
    for (const p of places(from).filter(q => ['event', 'note'].includes(q.k))) {
      const S = visitTo(from, p, 77),
        L = S.levels[p.d],
        t = L.things.find(q => (q.event || q.note) === p.id);
      assert.equal(S.depth, p.d, p.id);
      assert.ok(t && !t.used, p.id);
      assert.notEqual(L.cells[Math.floor(S.pos.y)][Math.floor(S.pos.x)], '#', p.id);
      const r = roomAt(L, t.x, t.y),
        far = Math.hypot(t.x + 0.5 - S.pos.x, t.y + 0.5 - S.pos.y);
      assert.ok(r || far <= 4.5, `${p.id}: ${far} squares away`);
      assert.ok(Saga.load(JSON.stringify(S)), p.id);
    }
  assert.equal(JSON.stringify(real), was);
  assert.ok(places(real).filter(p => p.k === 'event').length >= Object.keys(EVENTS).length);
  assert.equal(places(real).filter(p => p.k === 'note').length, Object.keys(NOTES).length);
});
test('an encounter that was settled can be had from the beginning', () => {
  const S = copy(real);
  S.heard = { 'cistern/a': 1, 'cistern*back': 2, 'bread/a': 1 };
  const V = visitTo(S, find(S, 'cistern'), 5);
  assert.deepEqual(V.heard, { 'bread/a': 1 });
});
test('a room that was won has its enemies again', () => {
  const S = copy(real),
    L = Saga.levelAt(S, 2),
    r = L.rooms.find(q => q.kind === 'boss');
  Object.assign(r, { cleared: true, worn: 2, tries: [{ k: 'x' }] });
  S.flags.boss2 = 1;
  const p = places(S).find(q => q.k === 'room' && q.d === 2 && q.id === r.id),
    V = visitTo(S, p, 5),
    q = V.levels[2].rooms.find(o => o.id === r.id);
  assert.equal(q.cleared, false);
  assert.ok(!q.worn && !q.tries && !V.flags.boss2);
  assert.ok(r.cleared && S.flags.boss2);
});
test('the companion whose story it is has to be there', () => {
  const S = copy(real);
  for (const m of S.party) delete m.tale;
  assert.ok(!places(S).some(p => /^(?!past).*:place/.test(p.id)));
  Saga.descend(S, 1);
  S.party[1].tale ||= { id: 'reed', at: 0, due: 9 };
  const p = places(S).find(q => q.id === S.party[1].tale.id + ':place'),
    V = visitTo(S, p, 9);
  assert.ok(V.levels[p.d].things.some(t => t.event === p.id));
});
test('nothing of a visit is saved, and the game goes on where it was', async () => {
  B.game.restore({ S: copy(real), book: [] });
  await frame(2);
  await push('Continue');
  await frame(3);
  const at = [B.S.pos.x, B.S.pos.y].map(Math.floor),
    was = () => JSON.stringify(Object.entries(saved).sort());
  B.game.store();
  assert.equal(B.game.visit(visitTo(B.game.real, find(real, 'cistern'), 3)), '');
  const before = was();
  await frame(3);
  assert.notEqual(B.S, B.game.real);
  B.game.act(S => {
    S.gold = 9999;
  });
  B.game.record('fallen');
  assert.equal(was(), before);
  // The file also holds the time in milliseconds, and any digits can turn up in that. So it is read, and not searched.
  const file = B.game.fromFile(B.game.toFile());
  assert.equal(file.S.gold, real.gold, 'a file holds the real game');
  assert.equal(file.S.seed, real.seed);
  assert.deepEqual(file.book, [], 'and nobody has fallen');
  // A fight, and the menu over it.
  const S = B.S,
    r = S.levels[S.depth].rooms.find(q => q.goal && q.kind !== 'boss');
  B.game.act(q => Saga.meetRoom(q, r.id, 0));
  B.game.fight();
  await rest();
  assert.equal(was(), before);
  assert.equal(B.game.endVisit(), true);
  await frame(3);
  assert.equal(B.game.visiting, false);
  assert.equal(B.S.stage, 'walk');
  assert.equal(B.S.seed, real.seed);
  assert.notEqual(B.S.gold, 9999);
  assert.deepEqual([B.S.pos.x, B.S.pos.y].map(Math.floor), at);
  assert.equal(B.F, null);
});
test('"Quit" during a visit leads to the title with the real game', async () => {
  B.game.visit(visitTo(B.game.real, find(real, 'bread'), 3));
  await frame(3);
  B.game.toTitle();
  await frame(3);
  assert.ok(B.game.title && !B.game.visiting && button('Continue'));
  assert.equal(B.S.seed, real.seed);
  B.game.visit(visitTo(B.game.real, find(real, 'bread'), 3));
  await frame(3);
  B.game.forget();
  await frame(3);
  assert.equal(B.S.seed, real.seed);
  assert.ok(saved[KEY]);
});
test('"About" in the "Help" of a running game has the button as well', async () => {
  await push('Continue');
  await frame(3);
  B.game.menu();
  await frame(2);
  await push('Help');
  await frame(2);
  await push('About');
  await frame(2);
  assert.ok(button('Dev tools'));
});
