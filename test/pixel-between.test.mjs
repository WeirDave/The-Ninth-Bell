// What belongs to one saved game stays with it, and what is taken back leaves nothing behind.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, frame, hover, key, push, saved, see, spoken } from './pixel-screen.mjs';
import { game } from './sim/games.mjs';

const KEY = 'ninthbell.pixel.saga',
  of = (seed, ...c) => {
    const S = game(seed, c, 500);
    S.stage = 'town';
    S.flags.spoke_innkeeper = 9;
    return S;
  };
saved[KEY] = JSON.stringify(of(11, 'fighter', 'mage'));
saved[KEY + '.2'] = JSON.stringify(of(22, 'cleric', 'thief'));
const B = await begin(),
  { inPlace, openPlace } = await import('../pixel/town.js'),
  { tree } = await import('../pixel/screens.js'),
  { sheet } = await import('../pixel/character.js'),
  { mapShown } = await import('../pixel/walk.js'),
  { assign, asUsual, translate } = await import('../pixel/keys.js'),
  Saga = await import('../pixel/saga.js'),
  { addTale } = await import('../pixel/dungeon.js'),
  { visitTo } = await import('../pixel/visit.js');
const quit = async () => {
    await key('Home');
    await push('Quit');
    await frame(2);
  },
  slot = async n => {
    await push('Saved games');
    await push('Game ' + n);
    await frame(2);
  };

test('a page or a house that was open in one game is not open in the next', async () => {
  await push('Continue');
  await key('t');
  assert.ok(tree.open);
  await quit();
  await slot(2);
  await push('Continue');
  assert.ok(!tree.open);
  assert.equal(B.S.seed, 22);
  openPlace('forge');
  await frame();
  await quit();
  await slot(1);
  await push('Continue');
  assert.equal(B.S.seed, 11);
  assert.equal(inPlace(), null);
});

test('a key that is held opens a page once', async () => {
  for (let i = 0; i < 4; i++) {
    await key('c', { repeat: i > 0 });
    assert.ok(sheet.id);
  }
  await key('Escape');
  for (let i = 0; i < 4; i++) {
    await key('t', { repeat: i > 0 });
    assert.ok(tree.open);
  }
  tree(false);
});

test('the line about the size of the text goes away while a game stands still under the settings', async () => {
  const line = 'For conversations, notes';
  await key('Home');
  await push('Settings');
  await push('Text size');
  await hover(5, 5);
  await frame(400);
  assert.ok(!see(line));
  await push('Text size');
  await key('Escape');
  await key('Escape');
  await key('Escape');
});

test('a conversation that is opened again is read out again', async () => {
  const S = of(33, 'fighter');
  B.game.restore({ S, book: [] });
  B.game.resume();
  await frame(3);
  const heard = async () => {
    const n = spoken.length;
    B.game.talk('innkeeper');
    await frame(3);
    return spoken.slice(n).join(' ');
  };
  assert.match(await heard(), /Joss Tully/);
  for (let i = 0; i < 9 && B.S.talk; i++) await key('Escape');
  assert.equal(B.S.stage, 'town');
  assert.match(await heard(), /Joss Tully/);
});

test('nobody makes camp while the large map lies over the halls, and the map is closed on the title', async () => {
  const S = of(44, 'fighter');
  Saga.descend(S, 1);
  Object.assign(S, { talk: null, says: '', stage: 'walk', camps: 2, aims: null });
  B.game.restore({ S, book: [] });
  B.game.resume();
  await frame(40);
  await key('m');
  assert.ok(mapShown());
  await key('r');
  assert.equal(B.S.stage, 'walk');
  await key('Home');
  B.game.toTitle();
  assert.ok(!mapShown());
});

test('an earlier game that cannot be brought back leaves the present one where it is', () => {
  B.S.stage = 'done';
  saved[KEY + '.before'] = JSON.stringify(of(55, 'cleric'));
  const { setItem } = localStorage,
    was = B.S;
  localStorage.setItem = () => {
    throw new Error('full');
  };
  assert.equal(B.game.bringBack(), false);
  localStorage.setItem = setItem;
  assert.equal(B.S, was);
});

test('both Shift keys follow when running is given to another key', () => {
  const press = code => translate({ code, key: 'Shift' }).code;
  assert.ok(assign('ShiftLeft', { code: 'KeyX', key: 'x' }));
  assert.equal(press('ShiftRight'), press('ShiftLeft'));
  assert.equal(press('ShiftRight'), 'KeyX');
  asUsual();
  assert.equal(press('ShiftRight'), 'ShiftRight');
});

test('taking a talent back takes back the hit points that came with it', () => {
  const S = game(1, ['fighter']),
    m = S.party[0];
  Object.assign(m, { level: 8, points: 5, talents: ['wall'], fresh: [], hp: 10 });
  assert.ok(Saga.learn(S, m.id, 'tough'));
  assert.equal(m.hp, 22);
  assert.ok(Saga.unlearn(S, m.id, 'tough'));
  assert.equal(m.hp, 10);
});

test("the Mirror Room never becomes the room of a companion's story", () => {
  let n = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const S = game(seed, ['thief']);
    Saga.descend(S, 3);
    const L = S.levels[3],
      R = L.rooms.find(q => q.name === 'The Mirror Room');
    if (!R) continue;
    n++;
    // Every other room is taken, so that only this one is left.
    for (const q of L.rooms) if (q !== R) q.worn = 1;
    addTale(L, 'kit:place', 'The Counting House', null);
    assert.equal(R.name, 'The Mirror Room', `seed ${seed}`);
  }
  assert.ok(n > 5);
});

test('a visit to a room knows nothing of an earlier fight there, and a lost name is replaced by the class', () => {
  const S = game(9, ['fighter']);
  Saga.descend(S, 1);
  const r = S.levels[1].rooms.find(q => q.kind === 'crypt');
  r.met = 1;
  const V = visitTo(S, { k: 'room', id: r.id, d: 1 }, 5);
  assert.ok(!V.levels[1].rooms.find(q => q.id === r.id).met);
  S.party[0].name = null;
  assert.equal(Saga.load(JSON.stringify(S)).party[0].name, 'Fighter');
});

test('whoever was dead in an old saved game is alive again, and nobody else is changed', () => {
  const S = game(5, ['fighter', 'thief']);
  S.stage = 'town';
  S.party[1].hp = 0;
  const [a, b] = Saga.load(JSON.stringify(S)).party;
  assert.equal(a.hp, S.party[0].hp);
  assert.equal(b.hp, Math.ceil(Saga.maxOf(b) / 2));
});
