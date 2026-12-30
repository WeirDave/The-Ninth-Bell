// What the party can do between two fights, and which enemies and people it finds in the halls.
import test from 'node:test';
import assert from 'node:assert/strict';
import './sim/screen.mjs';
import * as Saga from '../pixel/saga.js';
import * as Skills from '../pixel/skills.js';
import { makeLevel } from '../pixel/dungeon.js';
import { THEMES, areaOf, packFor } from '../pixel/foes.js';
import { FOES, rng, cureOf } from '../pixel/rules.js';
import { EVENTS, remark, talkOf } from '../pixel/story.js';
import { OMENS } from '../pixel/omens.js';
import { dress } from '../pixel/walk.js';
import { isMonster } from '../pixel/monsters.js';
import { cellDoor } from '../pixel/scenes.js';
import { stillUp, restless } from '../pixel/approach.js';
import { sagaKey } from '../pixel/campaign.js';
import { SEED, game } from './sim/games.mjs';
const down = (classes, d = 1) => {
  const S = game(SEED, classes);
  Saga.descend(S, d);
  S.stage = 'walk';
  S.talk = null;
  return S;
};
const G = S => ({
  S,
  went: [],
  act: f => f(S) !== false,
  menu() {
    this.went.push('menu');
  },
  party() {},
  character() {},
  fight() {
    this.went.push('fight');
  },
  go(s) {
    S.stage = s;
  },
  halls() {
    this.went.push('halls');
  },
});
const key = (g, k) => sagaKey(g, { key: k, code: k }, true);

test('a potion or a prayer heals whoever has lost the most between fights, and is used up', () => {
  const S = down(['fighter', 'cleric']),
    [f, c] = S.party;
  S.potions = 1;
  assert.equal(Saga.drink(S), false, 'nobody is hurt');
  assert.equal(S.potions, 1);
  f.hp = 1;
  c.hp = Saga.maxOf(c) - 1;
  assert.ok(Saga.drink(S));
  assert.ok(f.hp >= 9 && f.hp <= 15);
  assert.equal(S.potions, 0);
  assert.equal(Saga.drink(S), false);
  f.hp = 1;
  const n = Saga.nextCure(S).left;
  assert.ok(n > 0);
  assert.ok(Saga.tend(S));
  assert.ok(f.hp > 6);
  assert.equal(Saga.nextCure(S).left, n - 1);
  assert.ok(S.says.includes(c.name) && S.says.includes(f.name));
  for (let i = 1; i < n; i++) {
    f.hp = 1;
    Saga.tend(S);
  }
  f.hp = 1;
  assert.equal(Saga.tend(S), false);
  f.hp = 0;
  c.hp = Saga.maxOf(c);
  S.potions = 1;
  assert.equal(Saga.drink(S), false, 'not for the dead');
});

test('Lay on Hands works in the halls as well, after every prayer', () => {
  const S = down(['paladin', 'cleric']),
    [p, c] = S.party;
  c.prayers = ['cure', 'bless', 'bless'];
  c.hp = 1;
  assert.equal(Saga.nextCure(S).k, 'cure');
  assert.ok(Saga.tend(S));
  c.hp = 1;
  assert.deepEqual(Saga.nextCure(S), { k: 'lay', left: 1 });
  assert.ok(Saga.tend(S));
  assert.equal(p.spent.lay, 1);
  assert.ok(c.hp >= 9 && S.says.includes('uses Lay on Hands on'));
  c.hp = 1;
  assert.equal(Saga.tend(S), false);
  assert.deepEqual(
    [[], ['grace']].map(t => cureOf('lay', 5, 1, t)),
    [
      [2, 6, 7],
      [2, 6, 13],
    ],
    'no weapon improves it',
  );
});

test('Mend Deep Wounds works in the halls as well, after the last Cure Wounds', () => {
  const S = down(['fighter', 'cleric']),
    [f, c] = S.party;
  c.prayers = ['serious', 'cure', 'bless'];
  f.hp = 1;
  assert.deepEqual(Saga.nextCure(S), { k: 'cure', left: 1 });
  assert.ok(Saga.tend(S));
  assert.equal(c.spent.cure, 1);
  assert.ok(S.says.includes('Cure Wounds'));
  f.hp = 1;
  assert.deepEqual(Saga.nextCure(S), { k: 'serious', left: 1 });
  assert.ok(Saga.tend(S));
  assert.equal(c.spent.serious, 1);
  assert.ok(f.hp >= 12);
  assert.ok(S.says.includes('Mend Deep Wounds'));
  f.hp = 1;
  assert.equal(Saga.nextCure(S), undefined);
  assert.equal(Saga.tend(S), false);
});

test('F begins the fight and Escape steps back, and a reward is chosen with its number and taken with F', () => {
  const S = down(['fighter', 'thief']),
    g = G(S);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  S.stage = 'prep';
  assert.ok(key(g, 'f'));
  assert.deepEqual(g.went, ['fight']);
  assert.ok(key(g, 'Escape'));
  assert.equal(S.stage, 'walk');
  assert.ok(!g.went.includes('menu'));
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  S.stage = 'reward';
  S.haul = {};
  S.offers = [
    { k: 'gold', n: 5 },
    { k: 'gold', n: 7 },
  ];
  const was = S.gold;
  assert.ok(!key(g, 'f'), 'a choice is not made by F');
  assert.equal(S.stage, 'reward');
  assert.ok(key(g, '1'));
  assert.ok(key(g, '2'));
  assert.equal(S.stage, 'reward', 'a number only marks a card');
  assert.equal(S.gold, was);
  assert.ok(key(g, 'f'));
  assert.equal(S.gold, was + 7);
});

test('rooms of a level begin with different groups of enemies as long as there are any', () => {
  for (let i = 0; i < 20; i++) {
    const met = [];
    makeLevel(SEED + i, 3, {
      events: {},
      notes: {},
      pack: (r, depth, kind, m) => {
        met.push(m);
        return ['skel'];
      },
    });
    assert.equal(new Set(met).size, 1, 'one list for the whole level');
    for (const d of [1, 3, 5]) {
      const T = THEMES[areaOf(d)],
        r = rng(SEED * 100 + i),
        all = new Set(),
        L = [],
        had = [];
      for (let k = 0; k < 200; k++)
        all.add(
          T.indexOf(
            T.find(q => {
              const P = packFor(r, d);
              return q.every((c, j) => P[j] === c);
            }),
          ),
        );
      for (let k = 0; k < 4; k++) {
        packFor(r, d, 'crypt', had);
        L.push(had.at(-1));
      }
      assert.notEqual(L[0], L[1]);
      assert.ok(all.size > 1);
    }
  }
});

test('after a prayer that worked, only those who still stand are waiting', () => {
  const r = { pack: ['archer', 'skel', 'skel', 'skel', 'sworn'], tries: [{ k: 'prayer', ok: true, who: 'm1' }] },
    L = stillUp(r);
  assert.equal(L.length, r.pack.length - restless(r));
  assert.ok(L.includes('sworn'));
  assert.equal(stillUp({ ...r, tries: [] }).length, 5);
  assert.ok(L.every(k => FOES[k]));
});

test('every event can be told apart in the halls, and nobody repeats a remark', () => {
  for (const k in EVENTS) if (EVENTS[k].area !== undefined) assert.ok(OMENS[k], k);
  for (const k in OMENS) assert.ok(talkOf(k), k);
  // Nobody whom the party can talk to stands there with the sword of those who fight.
  for (const k in OMENS) assert.ok(!OMENS[k].who?.includes('skel'), k);
  const S = down(['fighter', 'mage']),
    L = [];
  for (let i = 0; i < 40; i++) L.push(remark(Math.random, S.party[i % 2], 'hall', 'undercroft'));
  for (let i = 6; i < 40; i++) assert.ok(!L.slice(i - 6, i).includes(L[i]));
});

test('Sister Isaude is in a cell behind bars, and once she is out its door stands open and nobody can walk into it', () => {
  for (let seed = 1; seed < 9; seed++) {
    const L = makeLevel(seed, 3, { events: ['isaude'], notes: [] }),
      t = L.things.find(q => q.event === 'isaude'),
      D = dress(L),
      S = D.spots.find(q => q.t === t),
      own = D.frames.filter(F => F.own === t),
      shown = () => own.filter(F => F.used === !!t.used).map(F => F.tex);
    assert.ok(S.jail, 'there is a cell');
    assert.equal(D.wall[S.jail.j], 0, 'it can be looked into');
    assert.equal(D.block[S.jail.j], 1, 'but not walked into');
    assert.equal(Math.floor(S.jail.at[1]) * D.w + Math.floor(S.jail.at[0]), S.jail.j, 'she stands inside');
    assert.deepEqual(shown().sort(), ['grating', 'jailbones']);
    t.used = true;
    assert.deepEqual(shown(), ['grating'], 'the bones are gone');
    assert.ok(
      own.find(F => F.used).ax !== own.find(F => !F.used).ax || own.find(F => F.used).ay !== own.find(F => !F.used).ay,
      'the door has moved',
    );
  }
});

test('the bars of the cell leave the face free, and are gone once it is open', () => {
  const at = (B, x, y) => B[y * 80 + x],
    shut = cellDoor(false),
    open = cellDoor(true);
  for (let y = 36; y < 60; y++) for (let x = 32; x < 53; x++) assert.equal(at(shut, x, y), null);
  assert.ok(shut.filter(Boolean).length > open.filter(Boolean).length * 2);
  for (let y = 0; y < 96; y++) assert.equal(at(open, 40, y), null);
});

test('Harl and Dunstan both stand at the board that they are fighting over', () => {
  const O = OMENS['boards:place'];
  assert.deepEqual(O.who, ['harl', 'dunstan']);
  assert.ok(O.held && O.art, 'the board is between them');
  for (const k of O.who) assert.ok(isMonster(k) && !FOES[k], k + ' has a picture, and is nobody to fight');
});

test('Brother Odo has a figure of his own and not that of an enemy', () => {
  assert.deepEqual(OMENS.odo.who, ['odo']);
  assert.ok(isMonster('odo') && !FOES.odo, 'he has a picture, and is nobody to fight');
});

test('the dead woman sits in the halls with the wrong skull in her lap', () => {
  assert.deepEqual(OMENS.walter, { table: false, who: ['widow'] }, 'no skull lies there without her');
  assert.ok(isMonster('widow') && !FOES.widow, 'she has a picture, and is nobody to fight');
});

test('whoever an encounter tells of stands in the halls, and is nobody to fight', () => {
  const WHO = {
    coffin: ['father', 'mother'],
    bread: ['baker'],
    bees: ['beekeeper'],
    snow: ['builder1', 'builder2', 'builder4', 'builder3'],
    mason: ['mason'],
    tuner: ['tuner'],
    door: ['caller'],
  };
  for (const k in WHO) {
    assert.deepEqual(OMENS[k].who, WHO[k], k);
    assert.ok(OMENS[k].art, `${k}: what they stand at is there as well`);
    for (const w of WHO[k]) assert.ok(isMonster(w) && !FOES[w], w);
  }
});
