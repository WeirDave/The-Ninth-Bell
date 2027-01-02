// What people wear can be seen on them: every find, on everybody who may wear it, and the smith's work.
import test from 'node:test';
import assert from 'node:assert/strict';

/** A canvas that remembers what was painted on it, as one line of text. */
const sheet = () => {
  const c = { width: 1, height: 1, style: {}, ops: [], addEventListener() {} },
    q = {
      fillStyle: '',
      setTransform() {},
      scale() {},
      drawImage() {},
      fillRect(x, y, w, h) {
        c.ops.push(x, y, w, h, q.fillStyle);
      },
    };
  c.getContext = () => q;
  return c;
};
const main = sheet();
globalThis.document = { getElementById: () => main, createElement: sheet };
globalThis.matchMedia = () => ({ matches: false });
const { GEAR, placeOf } = await import('../pixel/rules.js'),
  Saga = await import('../pixel/saga.js'),
  Market = await import('../pixel/market.js'),
  { LOOKS, PAL_PEOPLE, person } = await import('../pixel/art-people.js'),
  { PAL } = await import('../pixel/art.js'),
  { ramp } = await import('../pixel/model.js'),
  { RACES } = await import('../pixel/party.js'),
  { CHOICE, WEAPONS } = await import('../pixel/weapons.js');
const { sprite, palOf, dress, looks } = await import('../pixel/draw.js'),
  { figure } = await import('../pixel/talk.js'),
  { game } = await import('./sim/games.mjs');

const seen = S => S.hi.ops.join(),
  UNSEEN = Object.keys(GEAR).filter(k => placeOf(k) === 'ring'),
  SHOWN = Object.keys(GEAR).filter(k => !UNSEEN.includes(k) && !GEAR[k].rolled);
/** A weapon for one hand, so that everything can be worn beside it. */
const single = cls => CHOICE[cls].find(k => WEAPONS[k].near && !WEAPONS[k].both),
  clear = () => {
    for (const k in looks) delete looks[k];
  };
const who = (cls, look, race, finds = [], plus = { w: 0, a: 0 }, wep = single(cls)) => ({ id: 'm1', cls, look, race, wep, finds, plus });
/** What is wrong with a picture: too large, cut off, hanging in the air, or painted in something that is not a colour. */
const sound = (S, what) => {
  assert.ok(S.width < 40 && S.height <= 42 && S.height >= 20, `${what} is ${S.width} x ${S.height}`);
  const O = S.hi.ops;
  let foot = false;
  for (let i = 0; i < O.length; i += 5) {
    assert.ok(/^#[0-9a-f]{6}$/.test(O[i + 4]), `${what}: ${O[i + 4]}`);
    assert.ok(O[i] >= 0 && O[i] + O[i + 2] <= S.hi.width, what);
    if (O[i + 1] === S.hi.height - 1) foot = true;
  }
  assert.ok(foot, `${what} does not stand on the ground`);
};
const peoples = cls => Object.keys(RACES).filter(r => RACES[r].classes.includes(cls) || cls.includes('+'));

for (const part of [0, 1, 2, 3])
  test(`every find but a ring can be seen on everybody who may wear it, part ${part + 1} of 4`, () => {
    Object.keys(LOOKS)
      .filter((_, i) => i % 4 === part)
      .forEach(cls =>
        LOOKS[cls].forEach((l, look) =>
          peoples(cls).forEach((race, n) => {
            const m = who(cls, look, race),
              bare = figure(m),
              had = new Set([seen(bare)]),
              what = `${cls} ${l.name} ${race}`;
            let count = 1;
            for (const k of SHOWN)
              if (Saga.canWear(m, k)) {
                m.finds = [k];
                const S = figure(m);
                sound(S, `${what} with ${k}`);
                had.add(seen(S));
                count++;
                m.finds = [];
                assert.equal(figure(m), bare, `${what} without ${k}`);
              }
            assert.equal(had.size, count, `${what} looks the same with two of them`);
            assert.ok(count > 5);
            // Everything at once, in both directions.
            for (const k of n % 2 ? SHOWN : [...SHOWN].reverse()) if (Saga.canWear(m, k)) m.finds.push(k);
            m.plus = { w: 4, a: 4 };
            const a = figure(m),
              b = figure(m, true);
            sound(a, `${what} with everything`);
            sound(b, what);
            assert.equal(a.width, b.width);
            clear();
          }),
        ),
      );
  });

test('what everybody can still see of themselves: a dwarf keeps the beard under a helm and a hood, and an elf the ears', () => {
  // How many dots have the colours of the hair or of the skin.
  const dots = (cls, race, finds, a, b) => {
    const P = { ...PAL, ...PAL_PEOPLE, ...LOOKS[cls][1].pal },
      R = ramp(P[a], P[b]).slice(2),
      O = figure(who(cls, 1, race, finds)).hi.ops;
    let n = 0;
    for (let i = 0; i < O.length; i += 5) if (R.includes(O[i + 4])) n += O[i + 2];
    return n;
  };
  for (const [cls, k] of [
    ['fighter', 'helm'],
    ['thief', 'hood'],
  ]) {
    assert.ok(dots(cls, 'dwarf', [k], 'd', 'D') > 60, `${k} on a dwarf`);
    assert.ok(dots(cls, 'elf', [k], 's', 'S') > dots(cls, 'human', [k], 's', 'S') + 5, `${k} on an elf`);
  }
});

test('gnomes wear what their look is named after, in its own colours', () => {
  const of = (cls, look) => figure(who(cls, look, 'gnome')).hi.ops;
  // The scarf of a thief is yellow, and nothing on that thief is red.
  const yellow = LOOKS.thief.findIndex(l => l.name === 'Yellow scarf'),
    { r, R } = LOOKS.thief[yellow].pal;
  assert.ok(of('thief', yellow).includes(ramp(r, R)[4]));
  for (const c of ramp('d8483c', '8c2430').slice(1)) assert.ok(!of('thief', yellow).includes(c), c);
  // The plume on a helm.
  const helm = LOOKS.fighter.findIndex(l => l.name === 'Dark plate');
  assert.ok(of('fighter', helm).includes(ramp(LOOKS.fighter[helm].pal.r, LOOKS.fighter[helm].pal.R)[4]));
});

test('a helm that is found takes the place of a plume, so that the two are not taken for each other', () => {
  // How many dots in the upper third of somebody have the colours of the plume.
  const plume = (cls, look, race, finds) => {
    const P = { ...PAL, ...PAL_PEOPLE, ...LOOKS[cls][look].pal },
      R = LOOKS[cls][look].spr === 'vigil' ? ramp(P.i, P.I) : ramp(P.r, P.R),
      S = figure(who(cls, look, race, finds)).hi,
      O = S.ops;
    let n = 0;
    for (let i = 0; i < O.length; i += 5) if (O[i + 1] < S.height / 3 && R.slice(1).includes(O[i + 4])) n += O[i + 2];
    return n;
  };
  for (const cls of ['fighter', 'paladin'])
    LOOKS[cls].forEach((l, look) => {
      if (!['brannoc', 'vigil'].includes(l.spr)) return;
      for (const race of peoples(cls)) {
        assert.ok(plume(cls, look, race, []) > 20, `${race} ${l.name} has a plume`);
        assert.ok(plume(cls, look, race, ['helm']) < 5, `${race} ${l.name} keeps the plume on a helm`);
      }
    });
});

test('throwing knives are held one in each hand, unless a find is in the other', () => {
  const steel = finds => {
    const S = figure(who('thief', 1, 'human', finds, { w: 0, a: 0 }, 'knives')),
      R = ramp(PAL_PEOPLE[1], PAL_PEOPLE[3], PAL_PEOPLE[2]).slice(2),
      n = [0, 0],
      O = S.hi.ops;
    for (let i = 0; i < O.length; i += 5) if (R.includes(O[i + 4])) n[O[i] < S.hi.width / 2 ? 0 : 1] += O[i + 2];
    return n;
  };
  const [left, right] = steel([]);
  assert.ok(left > 15 && right > 15, `${left} and ${right}`);
  assert.ok(steel(['lantern'])[0] < left / 2);
});

test("the smith's work shows at +1, +2 and +3 on every look, and does not carry over to a find", () => {
  for (const cls in LOOKS)
    LOOKS[cls].forEach((l, look) => {
      for (const s of ['w', 'a'])
        for (const finds of [
          [],
          SHOWN.filter(k => placeOf(k) === (s === 'w' ? 'weapon' : 'armour') && Saga.canWear(who(cls, look, 'human'), k)).slice(0, 1),
        ]) {
          const steps = [0, 1, 2, 3].map(n => seen(figure(who(cls, look, 'human', finds, { w: 0, a: 0, [s]: n }))));
          assert.equal(new Set(steps).size, finds.length ? 1 : steps.length, `${cls} ${l.name} ${s} ${finds}`);
        }
      clear();
    });
});

test('everything that is rolled can be drawn on whoever may use it, and shows that it is magic', () => {
  for (const cls of ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage'])
    for (const k of Object.keys(GEAR).filter(q => GEAR[q].rolled && !/-(ward|swift)$/.test(q))) {
      const wep = GEAR[k].arm || (GEAR[k].hand ? { cleric: 'mace' }[cls] || 'sword' : single(cls)),
        m = who(cls, 0, 'human', [], { w: 0, a: 0 }, wep);
      if (!Saga.fits(k, m)) continue;
      const bare = seen(figure(m));
      m.finds = [k];
      const S = figure(m);
      sound(S, `${cls} with ${k}`);
      assert.notEqual(seen(S), bare, `${cls} with ${k}`);
    }
  clear();
});

test('putting something on, taking it off and a visit to the smith change every picture at once', () => {
  const S = game(1, ['fighter', 'mage'], 500),
    m = S.party[0],
    was = figure(m),
    id = m.id;
  m.pack = ['helm'];
  assert.equal(figure(m), was, 'in the bag it is not seen');
  assert.ok(Market.equip(S, id, 0));
  assert.deepEqual(m.finds, ['helm']);
  const on = figure(m);
  assert.notEqual(seen(on), seen(was));
  assert.equal(sprite(id, palOf(id)), on, 'the row at the bottom shows it too');
  assert.ok(Market.takeOff(S, id, 'helm'));
  assert.equal(figure(m), was);
  m.pack = ['lowgate'];
  if (Market.equip(S, id, 0)) assert.notEqual(seen(figure(m)), seen(was));
  const before = seen(figure(m));
  assert.ok(Market.forge(S, id, 'a'));
  assert.notEqual(seen(figure(m)), before);
});

test('two people with the same clothes share a picture, and rings change nothing that could be seen', () => {
  const a = who('fighter', 0, 'human', ['helm']),
    b = { ...a, id: 'm2' };
  dress(a);
  dress(b);
  assert.equal(seen(figure(a)), seen(figure(b)));
  for (const k of UNSEEN) assert.equal(seen(figure({ ...a, finds: ['helm', k] })), seen(figure(a)), k);
});

for (const cls in LOOKS)
  test(`a ${cls} of every people has a picture as a woman and another as a man, in every look and pose`, () => {
    LOOKS[cls].forEach((l, i) => {
      for (const race in RACES) {
        const all = new Set();
        for (const sex of ['f', 'm']) {
          const S = person({ cls, look: i, race, sex });
          assert.ok(S.width > 10 && S.height > 20 && S.face.every(Number.isFinite), `${l.name} ${race} ${sex}`);
          all.add(seen(S));
          const m = { id: `q${sex}`, cls, look: i, race, sex, plus: { w: 0, a: 0 }, finds: [] };
          dress(m);
          for (const [flip, mode] of [
            [false, ''],
            [true, ''],
            [false, 'ear'],
          ])
            all.add(seen(sprite(m.id, palOf(m.id), flip, mode)));
        }
        // The one that stands still is the same in both ways of asking for it.
        assert.ok(all.size >= 6, `${l.name} ${race}: ${all.size}`);
      }
    });
    clear();
  });

test('a helm does not hide whether somebody is a woman or a man', () => {
  for (const cls of ['fighter', 'paladin', 'cleric'])
    LOOKS[cls].forEach((l, i) => {
      const [a, b] = ['f', 'm'].map(sex => {
        const m = { id: 'helm' + sex, cls, look: i, race: 'human', sex, plus: { w: 0, a: 0 }, finds: ['helm'] };
        dress(m);
        return seen(sprite(m.id, palOf(m.id)));
      });
      assert.notEqual(a, b, l.name);
    });
});
