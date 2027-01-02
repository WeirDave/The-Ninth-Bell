// Women and men: the choice, the pictures, the names, and that nothing else depends on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, button, click, frame, key, push, settle } from './pixel-screen.mjs';
const B = await begin(),
  P = await import('../pixel/party.js'),
  { LOOKS, person, sexOf } = await import('../pixel/art-people.js'),
  { dress, sprite, palOf } = await import('../pixel/draw.js'),
  { made } = await import('../pixel/create.js'),
  { full } = await import('../pixel/sheet.js'),
  Saga = await import('../pixel/saga.js'),
  Past = await import('../pixel/past.js'),
  Journey = await import('../pixel/journey.js'),
  { game, rnd: rng } = await import('./sim/games.mjs');
const look = S => S.hi.ops.join();
const copy = q => JSON.parse(JSON.stringify(q));

for (const cls in LOOKS)
  test(`a ${cls} of every people has a picture as a woman and another as a man, in every look and pose`, () => {
    LOOKS[cls].forEach((l, i) => {
      for (const race in P.RACES) {
        const seen = new Set();
        for (const sex of ['f', 'm']) {
          const S = person({ cls, look: i, race, sex });
          assert.ok(S.width > 10 && S.height > 20 && S.face.every(Number.isFinite), `${l.name} ${race} ${sex}`);
          seen.add(look(S));
          const m = { id: `q${sex}`, cls, look: i, race, sex, plus: { w: 0, a: 0 }, finds: [] };
          dress(m);
          for (const [flip, mode] of [
            [false, ''],
            [true, ''],
            [false, 'ear'],
          ])
            seen.add(look(sprite(m.id, palOf(m.id), flip, mode)));
        }
        // The one that stands still is the same in both ways of asking for it.
        assert.ok(seen.size >= 6, `${l.name} ${race}: ${seen.size}`);
      }
    });
  });

test('a helm does not hide whether somebody is a woman or a man', () => {
  for (const cls of ['fighter', 'paladin', 'cleric'])
    LOOKS[cls].forEach((l, i) => {
      const [a, b] = ['f', 'm'].map(sex => {
        const m = { id: 'helm' + sex, cls, look: i, race: 'human', sex, plus: { w: 0, a: 0 }, finds: ['helm'] };
        dress(m);
        return look(sprite(m.id, palOf(m.id)));
      });
      assert.notEqual(a, b, l.name);
    });
});

test('every people has as many names for women as for men, and no name is for both', () => {
  for (const race in P.NAMES) {
    const L = P.NAMES[race],
      f = L.filter(n => P.sexOfName(n) === 'f');
    assert.equal(new Set(L).size, L.length);
    assert.equal(f.length * 2, L.length, race);
    for (const sex of ['f', 'm']) for (let s = 0; s < 40; s++) assert.equal(P.sexOfName(P.nameFor(race, rng(s), [], sex)), sex);
  }
});

test('people for hire are what their name says, and there are always both', () => {
  const n = { f: 0, m: 0 };
  for (let s = 0; s < 200; s++) {
    const L = P.recruits(rng(s), { depth: 1 });
    for (const m of L) {
      assert.equal(m.sex, P.sexOfName(m.name), m.name);
      n[m.sex]++;
    }
    for (const q of ['f', 'm']) assert.ok(L.filter(m => m.sex === q).length >= 2, `${s}: ${L.map(m => m.name)}`);
  }
  assert.ok(Math.abs(n.f - n.m) < 100, JSON.stringify(n));
});

test('it changes nothing about scores, hit points, spells or fees', () => {
  for (const cls in P.CLASSES)
    for (const race in P.RACES) {
      if (!P.RACES[race].classes.includes(cls)) continue;
      const { ab } = P.rollFor(cls, race, rng(5)),
        [a, b] = ['f', 'm'].map(sex => P.makeMember({ name: 'Ash', cls, race, ab, sex }));
      assert.deepEqual([a.sex, b.sex], ['f', 'm']);
      assert.deepEqual(P.stats(a), P.stats(b));
      assert.deepEqual(full(a), full(b));
      assert.equal(P.feeOf(a), P.feeOf(b));
      assert.deepEqual({ ...a, sex: 0 }, { ...b, sex: 0 });
    }
});

test('"Choose for me" picks a woman as often as a man, with a name to match', () => {
  let f = 0;
  for (let s = 0; s < 1000; s++) {
    const q = P.anybody(rng(s));
    assert.equal(P.sexOfName(q.name), q.sex);
    if (q.sex === 'f') f++;
  }
  assert.ok(f > 430 && f < 570, `${f} of 1000`);
});

test('a saved game keeps it, and an older one without it gets what the picture shows', () => {
  const S = game(3, ['fighter', 'thief', 'cleric', 'mage'], 0);
  S.party.forEach((m, i) => (m.sex = i % 2 ? 'f' : 'm'));
  assert.deepEqual(
    Saga.load(JSON.stringify(S)).party.map(m => m.sex),
    ['m', 'f', 'm', 'f'],
  );
  const old = copy(S);
  for (const m of [...old.party, ...old.recruits]) delete m.sex;
  old.party.forEach((m, i) => Object.assign(m, { look: 0, race: i === 2 ? 'dwarf' : 'human' }));
  // A red shield, a green hood, a dwarf, who always had a beard, and a pointed hat.
  const L = Saga.load(JSON.stringify(old));
  assert.deepEqual(
    L.party.map(m => m.sex),
    ['m', 'f', 'm', 'm'],
  );
  for (const m of L.recruits) assert.equal(m.sex, sexOf({ ...m, sex: undefined }));
  const broken = copy(S);
  broken.party[1].sex = 7;
  assert.ok(['f', 'm'].includes(Saga.load(JSON.stringify(broken)).party[1].sex));
});

test('the book of old games and the way to the 3D version keep it', () => {
  const S = game(3, ['fighter', 'thief', 'cleric', 'mage'], 0);
  S.stage = 'town';
  for (const s of ['f', 'm']) {
    S.party.forEach(m => (m.sex = s));
    const [e] = [Past.write([], S, 'home')];
    assert.ok(e.party.every(m => m.sex === s));
    const R = Journey.depart(copy(S));
    assert.ok(R.party.every(m => m.sex === s));
    assert.ok(Journey.arrive(R).party.every(m => m.sex === s));
    R.party.forEach(m => delete m.sex);
    assert.ok(Journey.read(R).party.every(m => m.sex === sexOf({ ...m, sex: undefined })));
  }
});

test('the choice is beside the race: it changes the name and the picture at once, and a name that was typed stays', async () => {
  B.game.toTitle();
  B.game.create();
  await frame();
  while (!button('Choose for me')) await key('Enter');
  await settle();
  const ab = copy(made().ab);
  for (const [n, s] of [
    ['Female', 'f'],
    ['Male', 'm'],
    ['Female', 'f'],
  ]) {
    const b = button(n);
    await click(b.x + 4, b.y + 4);
    assert.equal(made().sex, s);
    assert.equal(P.sexOfName(made().name), s);
    assert.deepEqual(made().ab, ab, 'the dice stay as they are');
  }
  const was = made().name;
  await push('Female');
  assert.equal(made().name, was, 'nothing happens if it is chosen already');
  for (let i = 0; i < 12; i++) {
    await push('Another name');
    assert.equal(P.sexOfName(made().name), 'f');
  }
  for (const race of ['Dwarf', 'Elf']) {
    await push(race);
    await settle();
    assert.equal(made().sex, 'f');
    assert.equal(P.sexOfName(made().name), 'f');
  }
  for (const k of 'Ash') await key(k);
  await push('Male');
  assert.deepEqual([made().name, made().sex], ['Ash', 'm']);
  const got = new Set();
  for (let i = 0; i < 40; i++) {
    await push('Choose for me');
    got.add(made().sex);
    assert.equal(made().name, 'Ash');
  }
  assert.equal(got.size, 2);
});
