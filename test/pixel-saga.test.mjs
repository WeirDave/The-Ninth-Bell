import test from 'node:test';
import assert from 'node:assert/strict';
import { greet } from './sim/greet.mjs';
import { Fight, ABIL, GEAR, KIT, SPELLBOOK, PRAYERBOOK } from '../pixel/rules.js';
import { mayUse } from '../pixel/weapons.js';
import { COST, FOES } from '../pixel/foes.js';
import * as Saga from '../pixel/saga.js';
import * as Market from '../pixel/market.js';
import { EVENTS, NOTES, optionsOf, talkOf } from '../pixel/story.js';
import { wears, xpFor } from '../pixel/party.js';
import { PAIRS, isPair, partsOf } from '../pixel/classes.js';
import { TREE } from '../pixel/talents.js';
import { play } from './pixel-bot.mjs';
import { SEED, ALL, rnd, person, game, settle } from './sim/games.mjs';

test('a level is made once, stays the same for its game, and is different in the next', () => {
  const S = game(SEED, ['mage']),
    A = JSON.stringify(Saga.levelAt(S, 1));
  assert.equal(JSON.stringify(Saga.levelAt(S, 1)), A);
  const T = Saga.load(JSON.stringify(S));
  assert.equal(JSON.stringify(Saga.levelAt(T, 1)), A);
  assert.notEqual(JSON.stringify(Saga.levelAt(game(SEED + 1, ['mage']), 1).cells), JSON.stringify(S.levels[1].cells));
});
test('the fight takes place in the room that was walked into', () => {
  for (let i = 0; i < 20; i++) {
    const S = game(SEED + i, ['fighter', 'ranger', 'paladin', 'thief']);
    Saga.descend(S, 1 + (i % 6));
    const L = S.levels[S.depth];
    for (const R of L.rooms.filter(q => q.pack.length))
      for (let d = 0; d < R.doors.length; d++) {
        Saga.meetRoom(S, R.id, d);
        const F = Saga.battle(S, false);
        assert.deepEqual(F.h, R.floor.h);
        assert.deepEqual(F.props, R.floor.props);
        assert.equal(F.foes.length, R.pack.length);
        assert.equal(F.heroes.length, 4);
        const at = F.units.map(u => u.x + ',' + u.y);
        assert.equal(new Set(at).size, at.length);
        assert.deepEqual(
          Saga.battle(S, false).units.map(u => [u.x, u.y]),
          F.units.map(u => [u.x, u.y]),
        );
        S.stage = 'walk';
        S.enc = null;
        S.talk = null;
      }
  }
});
test('every class can use everything on its bar', () => {
  for (const c of ALL) {
    const S = game(SEED, [c]);
    Saga.descend(S, 1);
    Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
    const [u] = Saga.battle(S).heroes;
    for (const k of KIT[c]) assert.ok(ABIL[k] && u.bar.includes(k), c + ' ' + k);
  }
});
test('four of one class can fight together, and are told apart', () => {
  const S = game(SEED, ['thief', 'thief', 'thief', 'thief']);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
  const F = Saga.battle(S);
  assert.equal(new Set(F.heroes.map(h => h.kind)).size, 4);
  play(F);
  assert.ok(F.over);
  if (F.over === 'won') {
    Saga.won(S, F);
    for (const m of S.party) assert.equal(m.hp > 0, true);
  }
});
test('a fight that is saved halfway goes on the same', () => {
  const S = game(SEED, ['mage', 'fighter', 'cleric', 'ranger']);
  Saga.descend(S, 3);
  Saga.meetRoom(S, S.levels[3].rooms.find(q => q.pack.length).id, 0);
  const F = Saga.battle(S),
    T = Fight.from(JSON.parse(JSON.stringify(F.toJSON())));
  play(F);
  play(T);
  assert.equal(F.over, T.over);
  assert.equal(F.round, T.round);
});
test('finds are worn only by those who can use them', () => {
  for (const [k, G] of Object.entries(GEAR)) {
    assert.ok(G.cls?.length && G.cls.every(c => ALL.includes(c)), k);
    for (const c of ALL)
      assert.equal(
        Saga.canWear(person(c, rnd(3)), k),
        !(G.hand && Saga.handsFull(person(c, rnd(3)))) &&
          (G.arm
            ? partsOf(c).some(h => G.cls.includes(h)) && mayUse(c, G.arm)
            : G.ac
              ? G.cls.includes(wears(c))
              : partsOf(c).some(h => G.cls.includes(h))),
        `${c} ${k}`,
      );
  }
  assert.equal(wears('fighter+mage'), 'mage');
  assert.equal(wears('fighter+thief'), 'thief');
  assert.equal(wears('fighter+cleric'), 'cleric');
});
test('running away, trying again and being carried home', () => {
  const S = game(SEED, ['fighter', 'cleric']);
  Saga.descend(S, 1);
  const R = S.levels[1].rooms.find(q => q.pack.length);
  Saga.meetRoom(S, R.id, 0);
  Saga.stepBack(S, { x: 1, y: 1, a: 0 });
  assert.equal(S.stage, 'walk');
  assert.equal(R.cleared, false);
  Saga.meetRoom(S, R.id, 0);
  S.stage = 'fight';
  Saga.lose(S);
  assert.ok(Saga.again(S));
  assert.equal(S.stage, 'prep');
  S.stage = 'fight';
  Saga.lose(S);
  S.gold = 81;
  assert.ok(Saga.carried(S));
  assert.equal(S.stage, 'town');
  assert.equal(S.gold, 40);
  assert.ok(
    Object.values(S.levels).some(L => L.rooms.some(r => r.worn === 1 && Saga.wornOf(r) < 1)),
    'the enemies stay wounded',
  );
  assert.equal(Saga.wornOf({ worn: 9 }), 0.5);
  for (const m of S.party) assert.equal(m.hp, Saga.maxOf(m));
  assert.equal(S.enc, null);
  S.grim = true;
  S.stage = 'lost';
  assert.equal(Saga.again(S), false);
  assert.equal(Saga.carried(S), false);
});
test('every level has one lantern, which only a party that knows the secret can light, and a lit one leads home and back', () => {
  const S = game(SEED, ['fighter', 'mage']);
  for (let d = 1; d <= Saga.DEEPEST; d++) assert.equal(Saga.levelAt(S, d).things.filter(t => t.k === 'lantern').length, 1, 'level ' + d);
  Saga.descend(S, 2);
  const L = S.levels[2],
    t = L.things.find(q => q.k === 'lantern');
  assert.equal(S.flags.lantern, undefined);
  assert.ok(Saga.meet(S, t.id, true));
  assert.ok(!t.lit);
  assert.equal(S.stage, 'walk');
  assert.match(S.says, /Pell/);
  assert.equal(S.flags.lantern, 1);
  assert.equal(Saga.byLantern(S, true), false);
  S.flags.lanterns = 1;
  assert.ok(Saga.meet(S, t.id, true));
  assert.ok(t.lit);
  assert.equal(S.stage, 'walk', 'it is lit first, and used after that');
  assert.equal(Saga.litOn(S, 2), t);
  assert.equal(Saga.litOn(S, 1), null);
  assert.equal(Saga.litOn(S, 7), null);
  assert.ok(Saga.meet(S, t.id, true));
  assert.equal(S.stage, 'lantern');
  assert.ok(Saga.byLantern(S, false));
  assert.equal(S.stage, 'walk');
  assert.equal(S.depth, 2);
  Saga.meet(S, t.id, true);
  const T = Saga.load(JSON.stringify(S));
  assert.equal(T.stage, 'lantern');
  assert.ok(Saga.byLantern(T, true));
  assert.equal(T.stage, 'town');
  assert.equal(T.depth, 0);
  Saga.descend(T, 2, 'lantern');
  assert.ok(
    Math.abs(T.pos.x - t.x - 0.5) + Math.abs(T.pos.y - t.y - 0.5) <= 4.01,
    'beside the lantern, or at the first corner with a view',
  );
  assert.equal(L.cells[Math.floor(T.pos.y)][Math.floor(T.pos.x)], '.');
  Saga.descend(T, 1, 'lantern');
  assert.deepEqual(T.pos, { ...T.levels[1].start }, 'by the stairs where nothing is lit');
});
test('a game saved when there were campfires has lanterns in their place, and one on a level without a fire', () => {
  for (let i = 0; i < 12; i++) {
    const S = game(SEED + i, ['mage', 'cleric']),
      d = 1 + (i % 6);
    Saga.descend(S, d);
    const L = S.levels[d],
      t = L.things.find(q => q.k === 'lantern'),
      n = L.things.length;
    delete S.camps;
    S.talk = { thing: t.id };
    S.stage = 'camp';
    if (i < 6) Object.assign(t, { k: 'camp', used: true });
    else L.things.splice(L.things.indexOf(t), 1);
    const T = Saga.load(JSON.stringify(S)),
      M = T.levels[d],
      P = M.things.filter(q => q.k === 'lantern'),
      [q] = P;
    assert.equal(T.stage, 'walk');
    assert.equal(T.camps, 0);
    assert.equal(P.length, 1);
    assert.equal(M.things.length, n);
    assert.ok(!q.used && !q.lit);
    assert.equal(M.cells[q.y][q.x], '.');
    if (i < 6) assert.deepEqual([q.id, q.x, q.y], [t.id, t.x, t.y]);
    else {
      assert.equal(M.things.filter(o => o.x === q.x && o.y === q.y).length, 1);
      assert.equal(new Set(M.things.map(o => o.id)).size, n);
    }
    assert.equal(JSON.stringify(Saga.load(JSON.stringify(T)).levels), JSON.stringify(T.levels), 'and only once');
  }
});
test('camping gear is bought for a lot of gold, and gives one full rest anywhere in the halls', () => {
  const S = game(SEED, ['fighter', 'mage', 'cleric'], 75);
  assert.ok(Market.buyCamp(S, S.party[0].id));
  assert.equal(S.camps, 1);
  assert.equal(S.gold, 160);
  S.deepest = 6;
  assert.equal(Market.campCost(S), 195);
  S.gold = 194;
  assert.equal(Market.buyCamp(S, S.party[0].id), false);
  S.deepest = 0;
  assert.equal(Saga.pitch(S), false, 'not in town');
  Saga.descend(S, 1);
  for (const m of S.party) m.hp = 1;
  S.party[2].spent = { cure: 1 };
  assert.ok(Saga.pitch(S));
  assert.ok(Saga.strike(S));
  assert.equal(S.stage, 'walk');
  assert.equal(S.camps, 1, 'nothing is used up by looking');
  assert.ok(Saga.pitch(S));
  assert.equal(Saga.load(JSON.stringify(S)).stage, 'camp');
  assert.ok(Saga.camp(S));
  assert.equal(S.stage, 'spells');
  assert.ok(Saga.wake(S));
  assert.equal(S.stage, 'walk');
  assert.equal(S.camps, 0);
  for (const m of S.party) assert.equal(m.hp, Saga.maxOf(m));
  assert.deepEqual(Saga.wearyOf(S), []);
  assert.equal(Saga.pitch(S), false);
  S.stage = 'camp';
  assert.equal(Saga.camp(S), false);
  assert.equal(Saga.load(JSON.stringify(S)).stage, 'walk');
});
test('what Pell refuses and what Miss CJ teaches lasts until the next room is won', () => {
  const S = game(SEED, ['fighter', 'mage', 'thief']),
    ask = (id, n) => {
      S.stage = 'town';
      Saga.speak(S, id);
      greet(S);
      const T = talkOf(id),
        pick = q => {
          const o = optionsOf(T.nodes[S.talk.node], S).find(z => q.test(z.n));
          return o && (Market.answer(S, o, () => 0.999), true);
        };
      const ok = n.every(pick);
      S.talk = null;
      return ok;
    };
  /* without the skeleton in his shop: see pixel-lesson.test.mjs */ S.flags.drill = 1;
  assert.equal(ask('pell', [/lanterns/]), false, 'nobody asks before one has been seen');
  S.flags.lantern = 1;
  assert.ok(ask('pell', [/lanterns/, /come home/]));
  assert.equal(S.flags.pellno, 1);
  assert.ok(!S.flags.lanterns);
  assert.equal(ask('pell', [/lanterns/, /come home|recipe/]), false);
  S.gold = 100;
  assert.ok(ask('perpetua', [/lesson/]));
  assert.equal(S.gold, 70);
  assert.equal(S.next.casts, 1);
  assert.equal(ask('perpetua', [/lesson/]), false);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
  S.talk = null;
  Saga.won(S, Saga.battle(S));
  assert.ok(!S.flags.pellno && !S.flags.lesson);
  S.stage = 'town';
  Saga.speak(S, 'pell');
  greet(S);
  const at = () => optionsOf(talkOf('pell').nodes[S.talk.node], S);
  Market.answer(
    S,
    at().find(o => /lanterns/.test(o.n)),
  );
  Market.answer(
    S,
    at().find(o => /come home/.test(o.n)),
    () => 0,
  );
  assert.equal(S.flags.lanterns, 1);
  S.talk = null;
  assert.equal(ask('pell', [/lanterns/]), false, 'there is nothing left to ask');
});
test('a night at the inn costs a little gold for each person, and nothing for a party that cannot pay it', () => {
  const S = game(SEED, ['fighter', 'cleric', 'thief']);
  S.gold = 20;
  assert.equal(Saga.nightCost(S), 9);
  assert.ok(Saga.sleep(S));
  assert.equal(S.gold, 11);
  Saga.wake(S);
  Saga.sleep(S);
  assert.equal(S.gold, 2);
  Saga.wake(S);
  S.party[1].spent = { cure: 1 };
  assert.equal(Saga.nightCost(S), 0);
  assert.ok(Saga.sleep(S));
  assert.equal(S.gold, 2);
  assert.deepEqual(Saga.wearyOf(S), []);
});
test('spells and prayers that were used stay used up in the next fight, until a rest', () => {
  const S = game(SEED, ['mage', 'cleric', 'paladin', 'fighter']),
    [m, c, p] = S.party;
  m.spells = ['missile', 'missile', 'web', 'fireball'];
  Saga.descend(S, 1);
  const R = S.levels[1].rooms.filter(q => q.pack.length && q.kind !== 'boss');
  const enter = i => {
      Saga.meetRoom(S, R[i].id, 0);
      S.talk = null;
      return Saga.battle(S);
    },
    of = (F, u) => F.heroes.find(h => h.kind === u.id).uses,
    win = F => {
      Saga.won(S, F);
      S.offers = [];
      S.enc = null;
      S.stage = 'walk';
    };
  let F = enter(0);
  assert.deepEqual(Saga.wearyOf(S), []);
  of(F, m).missile -= 3;
  of(F, m).web--;
  of(F, c).cure--;
  of(F, p).lay--;
  Saga.lose(S);
  assert.ok(Saga.again(S));
  F = Saga.battle(S);
  assert.equal(of(F, m).missile, 4, 'trying again starts with everything as it was');
  of(F, m).missile -= 3;
  of(F, m).web--;
  of(F, c).cure--;
  of(F, p).lay--;
  win(F);
  assert.deepEqual(Saga.wearyOf(S), [m, c, p]);
  assert.equal(JSON.stringify(Saga.load(JSON.stringify(S)).party.map(q => q.spent)), JSON.stringify(S.party.map(q => q.spent)));
  // One more cast for one fight is used before the spell's own.
  S.next.casts = 1;
  F = enter(1);
  assert.deepEqual([of(F, m).missile, of(F, m).web, of(F, m).fireball, of(F, c).cure, of(F, c).bless, of(F, p).lay], [2, 1, 2, 1, 1, 0]);
  of(F, m).web--;
  of(F, m).fireball--;
  win(F);
  F = enter(2);
  assert.deepEqual([of(F, m).missile, of(F, m).web, of(F, m).fireball], [1, 0, 1]);
  assert.ok(F.blocked({ ...F.heroes[0], acted: false }, 'web'));
  S.enc = null;
  S.stage = 'camp';
  S.camps = 1;
  Saga.camp(S);
  assert.deepEqual(Saga.wearyOf(S), []);
  Saga.wake(S);
  F = enter(2);
  assert.deepEqual([of(F, m).missile, of(F, m).web, of(F, c).cure, of(F, p).lay], [4, 1, 2, 1]);
  // A fight that was saved by an older version does not say what it began with.
  for (const h of F.heroes) {
    delete h.had;
    h.uses = {};
  }
  win(F);
  assert.deepEqual(Saga.wearyOf(S), []);
  const N = game(SEED, ['cleric']);
  N.party[0].spent = { bless: 1 };
  assert.ok(Saga.sleep(N));
  assert.equal(N.stage, 'spells', 'a cleric chooses prayers');
  assert.ok(Saga.wake(N));
  const T = game(SEED, ['paladin', 'thief']);
  assert.ok(Saga.sleep(T));
  assert.equal(T.stage, 'town', 'they have nothing to choose');
  assert.deepEqual(Saga.wearyOf(N), []);
});
test('a night at the inn lets mages choose spells, and heals nobody', () => {
  const S = game(SEED, ['fighter', 'thief+mage']);
  S.party[0].hp = 3;
  assert.ok(Saga.sleep(S));
  assert.equal(S.stage, 'spells');
  assert.equal(S.party[0].hp, 3);
  assert.ok(Saga.wake(S));
  assert.equal(S.stage, 'town');
  assert.equal(Saga.wake(S), false);
  {
    const T = game(SEED, ['fighter']);
    assert.ok(Saga.sleep(T));
    assert.equal(T.stage, 'town', 'nobody has spells to choose');
  }
  Saga.descend(S, 1);
  assert.equal(Saga.sleep(S), false, 'not in the halls');
});
test('a thing in the halls is used once, unless the party may come back to it', () => {
  const S = game(SEED, ['mage', 'thief']);
  Saga.descend(S, 1);
  const L = S.levels[1],
    c = L.things.find(t => t.k === 'chest'),
    g = S.gold;
  Saga.meet(S, c.id);
  assert.ok(S.gold > g);
  assert.equal(Saga.meet(S, c.id), false);
  const e = L.things.find(t => t.k === 'event');
  Saga.meet(S, e.id);
  assert.equal(S.stage, 'talk');
  settle(S, rnd(2));
  assert.equal(S.stage, 'walk');
});
test('the inn has a mage, a fighter, a thief and a cleric, whoever the hero is', () => {
  for (let i = 0; i < 30; i++)
    for (const c of ALL) {
      const L = Saga.newGame(SEED * 50 + i, person(c, rnd(i))).recruits.map(m => m.cls);
      for (const k of ['mage', 'fighter', 'thief', 'cleric']) assert.ok(L.includes(k));
      assert.equal(L.length, 8);
    }
});
test('enemies do what is said about them', () => {
  const S = game(SEED, ['fighter', 'thief', 'cleric', 'mage']);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
  const field = (...L) => {
    const F = Saga.battle(S, false);
    F.units = F.heroes;
    F.props = {};
    F.surf = {};
    F.h = F.h.map(r => r.map(() => 0));
    F.heroes.forEach((h, i) => {
      h.x = 2;
      h.y = 1 + i * 2;
    });
    const E = L.map(([k, x, y]) => F.foe(k, x, y));
    F.take();
    F.pct = () => true;
    F.d20 = () => 20;
    return [F, ...E];
  };
  {
    const [F, a] = field(['cinder', 3, 1], ['skel', 9, 9]),
      h = F.heroes[0],
      hp = h.hp;
    F.hurt(a, 5, 'fire');
    assert.equal(a.hp, a.max);
    F.hurt(a, 99, 'hit');
    assert.ok(a.dead);
    assert.ok(h.hp < hp, 'a Cinder bursts');
  }
  {
    const [F, a] = field(['heap', 7, 5]);
    F.goal = 'slay';
    F.hurt(a, 999, 'hit');
    assert.equal(F.foes.filter(f => f.kind === 'skel').length, 2);
    assert.ok(!F.over, 'the pieces still have to be fought');
  }
  {
    const [F, a] = field(['wight', 3, 1]);
    a.hp = 5;
    F.strike(a, F.heroes[0]);
    assert.ok(a.hp > 5);
  }
  {
    const [F, a] = field(['frost', 6, 1], ['skel', 9, 9]),
      h = F.heroes[0];
    F.saves = () => new Set();
    F.strike(a, h);
    assert.ok(h.chill);
  }
  {
    const [F, a] = field(['iron', 3, 1]),
      h = F.heroes[0];
    F.strike(a, h);
    assert.equal(h.x, 1);
  }
  {
    const [F, a] = field(['skel', 3, 1], ['skel', 9, 9]),
      t = F.heroes[1],
      p = F.odds(a, t).p;
    F.foe('chorister', 4, 2);
    assert.equal(F.odds(a, t).p, Math.min(95, p + 15));
  }
  {
    const [F, a] = field(['tallow', 9, 9]);
    a.hp = 5;
    F.foeTurn(a);
    assert.equal(a.hp, 12);
    a.hp = 5;
    a.x = 9;
    a.y = 9;
    F.hurt(a, 1, 'fire');
    F.foeTurn(a);
    assert.equal(a.hp, 4);
  }
  {
    const [F, a] = field(['hound', 9, 5]);
    assert.ok(F.reach(a, a.mv).ok(5, 5));
  }
  {
    const [F, a] = field(['rat', 3, 1], ['skel', 9, 9]),
      t = F.heroes[0],
      p = F.odds(a, t).p;
    F.foe('rat', 3, 2);
    assert.equal(F.odds(a, t).p, p + 10);
    F.foe('rat', 2, 0);
    F.foe('rat', 1, 1);
    const L = F.odds(a, t).notes;
    assert.deepEqual(
      L.find(q => q[0] === 'Swarm'),
      ['Swarm', 20],
      'no more than two count',
    );
  }
  {
    const [F, a, b] = field(['skel', 3, 1], ['pall', 4, 1]),
      h = F.heroes[0],
      p = F.odds(h, a, 'sword').p;
    b.asleep = 2;
    assert.equal(F.odds(h, a, 'sword').p, p + 15);
    b.asleep = 0;
    b.x = 6;
    assert.equal(F.odds(h, a, 'sword').p, p + 15);
    assert.ok(!F.odds(h, b, 'bow').notes.some(q => q[0] === 'Behind a pall'), 'it does not hide itself');
  }
  {
    const [F, a, b, c] = field(['mender', 6, 5], ['guard', 8, 5], ['skel', 9, 9]);
    b.hp = 5;
    c.hp = 1;
    F.foeTurn(a);
    assert.deepEqual([b.hp, c.hp], [12, 1], 'the worst hurt within reach');
    b.hp = 5;
    a.asleep = 2;
    F.foeTurn(a);
    assert.equal(b.hp, 5);
  }
  {
    const [F, a, b] = field(['shroud', 6, 3], ['skel', 6, 3]),
      t = F.heroes[1],
      full = F.foresee(t, 'bow', 6, 3).hits[0];
    b.x = 9;
    assert.ok(full.hi > 1);
    const plain = F.foresee(t, 'bow', 9, 3).hits[0],
      half = F.foresee(t, 'bow', 6, 3);
    assert.equal(half.hits[0].hi, Math.ceil(plain.hi / 2));
    assert.ok(half.notes.some(q => q[0] === 'Half damage'));
    const was = a.hp;
    F.roll = () => 8;
    F.nat = 0;
    F.strike(t, a, 'bow');
    assert.equal(was - a.hp, 4);
    a.hp = was;
    F.strike(F.heroes[0], a, 'sword');
    assert.equal(was - a.hp, 8, 'a blade does all of its damage');
  }
  {
    const [F, a] = field(['spider', 3, 1]),
      h = F.heroes[0];
    assert.deepEqual(F.tags(a), [], 'a spider is not poisoned itself');
    F.saves = L => new Set(L.map(q => q.id));
    F.strike(a, h);
    assert.ok(!h.venom && !h.stuck);
    F.saves = () => new Set();
    h.hp = h.max = 99;
    F.strike(a, h);
    assert.ok(h.stuck);
    assert.ok(F.tags(h).includes('Poisoned'));
    const left = [];
    F.foeTurn = () => {};
    const said = [],
      emit = F.emit;
    F.emit = function (k, o) {
      if (k === 'banner') said.push(o.s);
      return emit.call(this, k, o);
    };
    for (let i = 0; i < 4; i++) {
      const was = h.hp;
      F.endTurn();
      left.push(was - h.hp);
    }
    assert.ok(said.includes('The enemies move') && !said.includes('The dead move'), 'the living are not called dead');
    assert.deepEqual(left, [4, 4, 4, 0], 'three turns, and no longer');
  }
  {
    const [F, a, b] = field(['shadow', 3, 1], ['skel', 9, 9]),
      h = F.heroes[0],
      p = F.odds(h, b, 'sword').p;
    h.hp = h.max = 99;
    F.strike(a, h);
    F.strike(a, h);
    assert.equal(F.odds(h, b, 'sword').p, p - 10, 'once and no more');
  }
  {
    const [F, a, b] = field(['gnoll', 3, 1], ['skel', 3, 2]),
      t = F.heroes[0],
      [p, q] = [a, b].map(f => F.odds(f, t).p),
      m = F.foe('gnollchief', 5, 2);
    assert.equal(F.odds(a, t).p, Math.min(95, p + 10));
    assert.equal(F.odds(b, t).p, q, 'the dead do not follow her');
    m.asleep = 2;
    assert.equal(F.odds(a, t).p, p);
  }
  {
    const [F, a, b] = field(['sworn', 3, 1], ['miner', 3, 2]),
      t = F.heroes[0],
      [p, q] = [a, b].map(f => F.odds(f, t).p),
      m = F.foe('ringer', 5, 2);
    assert.equal(F.odds(a, t).p, Math.min(95, p + 10));
    assert.equal(F.odds(b, t).p, q, 'the dead do not hear his bell');
    t.hp = t.max = 99;
    t.race = 'human';
    F.saves = () => new Set();
    F.strike(m, t);
    assert.ok(t.held);
  }
  {
    // Fire from a hound reaches those who stand close together in front of it, and neither those behind it nor the hound itself.
    const [F, a] = field(['hellhound', 4, 2]),
      [t, by, away] = F.heroes;
    for (const h of F.heroes) h.hp = h.max = 99;
    [t.x, t.y, by.x, by.y, away.x, away.y] = [3, 2, 2, 2, 6, 2];
    F.saves = L => new Set(L.map(q => q.id).filter(q => q === by.id));
    F.breathe(a, t);
    assert.deepEqual([99 - t.hp, 99 - by.hp, 99 - away.hp], [7, 4, 0]);
    assert.equal(a.hp, a.max);
    let n = 0;
    a.breathless = 0;
    F.breathe = () => {
      n++;
      a.breathless = F.round + 3;
    };
    F.strike = () => true;
    for (F.round = 1; F.round < 8; F.round++) F.foeTurn(a);
    assert.equal(n, 3, 'every third round');
  }
  {
    const [F, a] = field(['mimic', 10, 1]),
      at = [a.x, a.y];
    F.foeTurn(a);
    assert.ok(a.lurk && a.x === at[0] && a.y === at[1], 'nobody is close to it');
    F.hurt(a, 1);
    F.foeTurn(a);
    assert.ok(!a.lurk && a.x < at[0], 'it does not stay to be shot');
    const [G, b] = field(['mimic', 5, 1]);
    G.foeTurn(b);
    assert.ok(!b.lurk);
    const drawn = B => B.snap().units.find(u => u.kind === 'mimic').lurk;
    assert.deepEqual([drawn(field(['mimic', 10, 1])[0]), drawn(G)], [1, undefined], 'and it is drawn that way');
  }
  {
    const [F, a] = field(['marrow', 3, 1]),
      h = F.heroes[0];
    h.hp = h.max = 199;
    F.saves = () => new Set();
    a.hp = 50;
    F.foeTurn(a);
    assert.equal(a.mend, Math.round(FOES.marrow.mend * a.max), 'a share of his hit points');
    assert.equal(a.hp, 50 + a.mend);
    F.hurt(a, 1, 'fire');
    const burnt = a.hp;
    for (let i = 0; i < FOES.marrow.sear; i++) F.foeTurn(a);
    assert.equal(a.hp, burnt, 'a burn keeps his wounds open for three turns');
    F.foeTurn(a);
    assert.equal(a.hp, burnt + a.mend);
    h.prone = 0;
    F.strike(a, h);
    assert.ok(h.prone);
  }
  {
    const [F, a] = field(['hammerman', 3, 1]),
      h = F.heroes[0];
    F.saves = L => new Set(L.map(q => q.id));
    F.strike(a, h);
    assert.ok(!h.prone);
    F.saves = () => new Set();
    h.hp = h.max;
    F.strike(a, h);
    assert.ok(h.prone);
  }
  {
    const [F, a] = field(['chainman', 7, 1]),
      h = F.heroes[0];
    h.hp = h.max = 99;
    F.surf['4,1'] = { k: 'fire', t: 3 };
    F.strike(a, h);
    assert.deepEqual([h.x, h.y], [4, 1]);
    assert.ok(h.burned, 'the fire on the floor catches whoever is pulled into it');
    F.strike(a, h);
    assert.deepEqual([h.x, h.y], [6, 1], 'never past whoever pulls');
    F.strike(a, h);
    assert.deepEqual([h.x, h.y], [6, 1]);
  }
});
test('a game that began before there were more events keeps the ones it was dealt', () => {
  const S = game(SEED, ['fighter', 'thief']),
    O = structuredClone(S);
  delete O.tales;
  S.levels = {};
  O.levels = {};
  const L = JSON.stringify(O),
    old = Saga.load(L),
    seen = [],
    ids = (S, d) => {
      Saga.levelAt(S, d);
      return S.levels[d].things.filter(t => t.k === 'event').map(t => t.event);
    };
  for (let d = 1; d <= 6; d++) {
    const E = ids(old, d);
    assert.equal(E.length, 3);
    assert.ok(
      E.every(k => !EVENTS[k].since),
      String(E),
    );
    assert.equal(ids(S, d).length, 4);
    seen.push(...ids(S, d));
  }
  assert.equal(new Set(seen).size, 24);
  assert.ok(seen.some(k => EVENTS[k].since));
  // One from before the last events came.
  const M = structuredClone(S);
  M.levels = {};
  M.tales = 1;
  const N = Saga.load(JSON.stringify(M));
  for (let d = 1; d <= 6; d++) {
    Saga.levelAt(N, d);
    assert.equal(ids(N, d).length, 4);
    for (const t of N.levels[d].things) assert.ok(!((EVENTS[t.event] || NOTES[t.note])?.since > 1), t.event || t.note);
  }
});
test('paladins and rangers', () => {
  const S = game(SEED, ['paladin', 'ranger', 'mage']);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
  const F = Saga.battle(S),
    [p, a] = F.heroes,
    e = F.foes[0];
  F.h = F.h.map(r => r.map(() => 0));
  F.props = {};
  p.x = 1;
  p.y = 1;
  a.x = 2;
  a.y = 1;
  F.heroes[2].x = 0;
  F.heroes[2].y = 9;
  e.x = 5;
  e.y = 1;
  F.foes.slice(1).forEach(f => {
    f.dead = true;
  });
  F.hurt(a, 999, 'hit');
  assert.ok(a.down);
  assert.ok(F.use(p, 'lay', a.x, a.y));
  assert.ok(!a.down && a.hp > 0);
  assert.ok(F.blocked(p, 'lay'));
  a.acted = false;
  const before = F.odds(p, e, 'sword').p;
  assert.ok(F.use(a, 'mark', e.x, e.y));
  assert.equal(a.acted, false, 'marking takes no action');
  assert.equal(F.odds(p, e, 'sword').p, Math.min(95, before + 10));
});
test('the bar of two classes holds both kits, in two rows, with everything that can be learned', () => {
  let endless = 0;
  for (const c of PAIRS)
    for (let k = 0; k < 6; k++) {
      const S = game(SEED + k, [c]),
        m = S.party[0],
        [a, b] = partsOf(c);
      m.level = 8;
      m.points = 8;
      for (const row of TREE[c]) {
        for (const h of [a, b]) {
          const L = TREE[h][TREE[c].indexOf(row)];
          for (const t of k % 2 ? L : [...L].reverse()) Saga.learn(S, m.id, t);
        }
      }
      m.spells = SPELLBOOK.slice(k, k + Saga.slots(m));
      if (m.prayers) m.prayers = PRAYERBOOK.slice(k, k + Saga.praying(m));
      Saga.descend(S, 1);
      Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
      const F = Saga.battle(S),
        [u] = F.heroes;
      assert.equal(new Set(u.bar).size, u.bar.length, `${c}: ${u.bar}`);
      assert.ok(u.top <= 8 && u.bar.length - u.top <= 8 && u.bar.length <= 15, `${c}: ${u.bar}`);
      for (const q of [...KIT[c].filter(q => !ABIL[q].pr), ...m.spells, ...(m.prayers || []), 'potion', 'ready'])
        assert.ok(u.bar.includes(q), `${c} ${q}`);
      for (const q of u.bar) assert.ok(ABIL[q], q);
      assert.deepEqual(Fight.from(JSON.parse(JSON.stringify(F.toJSON()))).heroes[0].bar, u.bar);
      play(F);
      if (!F.over) endless++;
    }
  // The simple player of the tests never leaves full cover for the last archer. That may happen once.
  assert.ok(endless < 2, `${endless} fights without an end`);
});
test('somebody of two classes answers for both, and keeps everything in a saved game', () => {
  const S = game(SEED, ['fighter+thief', 'cleric+mage']);
  for (const [c, i] of [
    ['fighter', 0],
    ['thief', 0],
    ['cleric', 1],
    ['mage', 1],
  ])
    assert.equal(Saga.actor(S, c), S.party[i], c);
  assert.equal(Saga.actor(S, 'ranger'), S.party[0]);
  Saga.descend(S, 1);
  const T = Saga.load(JSON.stringify(S));
  T.party[1].lean = S.party[1].lean;
  assert.deepEqual(JSON.parse(JSON.stringify(T.party)), JSON.parse(JSON.stringify(S.party)));
  for (const m of T.party) {
    assert.ok(Saga.maxOf(m) > 0);
    for (const s of ['w', 'a']) assert.ok(Saga.called(m, s));
  }
});
test('Firefinger goes by Intelligence in the hand of two classes, and the weapon does not', () => {
  const S = game(SEED, ['fighter+mage']),
    m = S.party[0];
  m.ab = { str: 18, dex: 10, con: 10, int: 9, wis: 10, cha: 10 };
  const f = () => {
    Saga.descend(S, 1);
    Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
    const F = Saga.battle(S),
      u = F.heroes[0];
    // Nothing stands between them, and they stand in the same places both times.
    F.props = {};
    F.h = F.h.map(q => q.map(() => 0));
    Object.assign(u, { x: 1, y: 3 });
    Object.assign(F.foes[0], { x: 4, y: 3 });
    S.stage = 'walk';
    S.enc = null;
    S.talk = null;
    return [F.odds(u, F.foes[0], u.arms.lead).p, F.odds(u, F.foes[0], 'ember').p, u.arc.plus];
  };
  const [w, e, n] = f();
  m.ab.str = 10;
  m.ab.int = 18;
  const [w2, e2, n2] = f();
  assert.ok(w > w2);
  assert.ok(e < e2);
  assert.ok(n < n2);
});
test('a spell taken more than once has one place on the bar, and its normal casts for each time', () => {
  for (const c of ['mage', 'cleric+mage']) {
    const S = game(SEED, [c]),
      [m] = S.party;
    m.talents = ['memory'];
    const n = Saga.slots(m),
      fight = () => {
        S.stage = 'prep';
        return Saga.battle(S).heroes[0];
      };
    Saga.descend(S, 1);
    Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
    m.spells = Array(n).fill('missile');
    let u = fight();
    assert.equal(u.bar.filter(k => k === 'missile').length, 1);
    assert.equal(u.uses.missile, 2 * n);
    S.next.casts = 1;
    assert.equal(fight().uses.missile, 2 * n + 1, 'a bonus counts once');
    S.next.casts = 0;
    m.spells = ['fireball', 'missile', 'fireball'];
    u = fight();
    assert.deepEqual([u.uses.fireball, u.uses.missile], [2, 2]);
    assert.equal(new Set(u.bar).size, u.bar.length);
    const T = Saga.load(JSON.stringify(S));
    assert.deepEqual(T.party[0].spells, m.spells, 'a saved game keeps them');
  }
});

/** Wins one room after another without fighting, and hands each result to `see`. */
function winRooms(classes, see) {
  for (let i = 0; i < 12; i++)
    for (let d = 1; d <= Saga.DEEPEST; d++) {
      const S = game(SEED * 40 + i, classes);
      Saga.descend(S, d);
      for (const r of S.levels[d].rooms) {
        Saga.meetRoom(S, r.id, 0);
        S.talk = null;
        S.stage = 'fight';
        const F = Saga.battle(S);
        for (const h of F.heroes) h.hp = Math.ceil(h.max * 0.5);
        for (const f of F.foes) {
          f.hp = 0;
          f.dead = true;
        }
        const gold = S.gold,
          slain = F.units.filter(u => u.side === 'foe').length,
          had = Saga.hasFind(S, r.find);
        Saga.won(S, F);
        see(S, r, { gold, slain, had });
        if (S.stage === 'reward') Saga.take(S, 0);
        S.talk = null;
        S.stage = 'walk';
        S.enc = null;
      }
    }
}
test('rooms differ in their gold, in where the finds are and in what they are', () => {
  let none = 0,
    all = 0,
    last = null,
    sum = 0,
    plain = 0;
  const where = new Set(),
    kinds = new Set();
  winRooms(['fighter', 'thief', 'cleric', 'mage'], (S, r, was) => {
    assert.equal(S.gold, was.gold + S.paid);
    assert.equal(S.haul.slain, was.slain);
    assert.ok(S.haul.healed > 0);
    assert.ok(S.offers.length >= 2 && S.offers.length <= 3, JSON.stringify(S.offers));
    if (last?.S === S) {
      assert.ok(S.haul.where !== last.where || r.kind !== 'crypt', 'the same place twice in a row');
      assert.ok(!(last.paid === 0 && S.paid === 0));
      assert.ok(!(last.all && S.haul.all));
    }
    last = { S, where: S.haul.where, paid: S.paid, all: S.haul.all };
    where.add(S.haul.where);
    kinds.add(
      S.offers
        .map(o => o.k)
        .sort()
        .join(),
    );
    if (r.kind !== 'crypt') {
      assert.ok(S.paid > 0);
      assert.ok(!S.haul.all);
      if (r.find && !was.had) assert.equal(S.offers[0].id, r.find);
      return;
    }
    plain++;
    none += S.paid === 0;
    all += !!S.haul.all;
    sum += S.paid / (r.pack.reduce((q, k) => q + COST[k], 0) * 1.1 + 8 + S.depth * 4);
  });
  assert.ok(none > plain * 0.08 && none < plain * 0.28, `${none} of ${plain} without gold`);
  assert.ok(all > plain * 0.12 && all < plain * 0.45, `${all} of ${plain} keep everything`);
  assert.ok(Math.abs(sum / plain - 1) < 0.2, `the average pay is ${sum / plain}`);
  assert.ok(where.size > 10);
  assert.ok(kinds.size > 6, [...kinds].join(' '));
});
test('where the party may keep everything, one click takes all of it', () => {
  const S = game(SEED, ['fighter', 'thief']);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(r => r.kind === 'crypt').id, 0);
  S.talk = null;
  const m = S.party[0],
    { gold, potions } = S,
    w = m.plus.w;
  S.stage = 'reward';
  S.haul = { all: true };
  S.offers = [
    { k: 'plus', who: m.id, slot: 'w' },
    { k: 'potion', n: 1 },
    { k: 'gold', n: 30 },
  ];
  const T = structuredClone(S);
  assert.ok(Saga.take(S, 1));
  assert.deepEqual([m.plus.w, S.potions, S.gold], [w + 1, potions + 1, gold + 30]);
  assert.equal(S.stage, 'walk');
  assert.deepEqual(S.offers, []);
  delete T.haul;
  assert.ok(Saga.take(T, 1));
  assert.deepEqual([T.party[0].plus.w, T.potions, T.gold], [w, potions + 1, gold], 'a game saved by an older version still takes one');
});
test('those who reach the same level share one line', () => {
  const S = game(SEED, ['fighter', 'fighter', 'fighter']);
  S.party.forEach((m, i) => {
    m.name = 'ABC'[i];
  });
  const T = structuredClone(S);
  T.party[2].xp = -1e6;
  assert.deepEqual(Saga.learnt(S, xpFor('fighter', 2)), ['Everybody reaches level 2.']);
  assert.deepEqual(Saga.learnt(T, xpFor('fighter', 2)), ['A and B reach level 2.']);
  assert.deepEqual(Saga.learnt(game(SEED, ['fighter']), xpFor('fighter', 2)).length, 1);
});

test('a game saved while rooms had raised floors is loaded with flat ones, in the halls and in the middle of a fight', () => {
  const raise = o => {
      o.h = o.h.map((r, y) => r.map((_, x) => (x < 3 && y < 3 ? 16 : x === 3 && y === 1 ? 8 : 0)));
    },
    flat = o => o.h.flat().every(h => h === 0);
  const S = game(SEED, ['mage', 'fighter', 'cleric', 'ranger']);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
  S.fight = Saga.battle(S).toJSON();
  S.stage = 'fight';
  raise(S.fight);
  for (const r of S.levels[1].rooms) raise(r.floor);
  const T = Saga.load(JSON.stringify(S));
  assert.ok(flat(T.fight));
  assert.ok(T.levels[1].rooms.every(r => flat(r.floor)));
  play(Fight.from(T.fight));
});
