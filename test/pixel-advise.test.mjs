// The suggestion for whoever is new to fights: that it never touches the fight, that the fight accepts all of it, that it says the truth, and that it is good.
import test from 'node:test';
import assert from 'node:assert/strict';
import './sim/screen.mjs';
import { SEED, ALL, game } from './sim/games.mjs';
import { Fight } from './pixel-four.mjs';
import { check, play } from './pixel-bot.mjs';
import { SPELLBOOK, PRAYERBOOK, openTo } from '../pixel/rules.js';
import { PAIRS, isA, isPair } from '../pixel/classes.js';
import { NEED, STAND } from '../pixel/goals.js';
import { TREE } from '../pixel/talents.js';
import { MASTERY } from '../pixel/mastery.js';
import { ORDINARY } from '../pixel/danger.js';
import * as Saga from '../pixel/saga.js';
import { follow, planOf, suggest } from '../pixel/advise.js';

const copy = f => Fight.from(JSON.parse(JSON.stringify(f)));
/** Every fight of a level of the abbey for these classes. With `rich` everybody has learned everything and takes along a part of all spells, by `turn`. */
function* fightsOf(seed, depth, classes, { rich = 0, turn = 0 } = {}) {
  const S = game(seed, classes);
  S.tough = ORDINARY;
  for (const [i, m] of S.party.entries()) {
    m.level = Math.min(8, depth + (rich ? 2 : 0));
    if (rich) {
      m.talents = [...TREE[m.cls].flat(), ...(isPair(m.cls) ? [] : MASTERY[m.cls])];
      const some = L => [0, 1, 2, 3, 4].map(n => L[(n + (turn + i) * 4) % L.length]);
      if (isA(m, 'mage')) {
        m.spells = [...new Set(some(openTo(SPELLBOOK, m.level)))];
        m.cantrip = ['ember', 'spark', 'rime', 'dazzle'][(turn + i) % 4];
      }
      if (isA(m, 'cleric')) m.prayers = [...new Set(some(openTo(PRAYERBOOK, m.level)))];
    }
    m.hp = Saga.maxOf(m);
  }
  Saga.descend(S, depth);
  for (const r of S.levels[depth].rooms.filter(q => q.pack?.length)) {
    Saga.meetRoom(S, r.id, 0);
    S.talk = null;
    const F = Saga.battle(S);
    F.take();
    yield F;
  }
}
/** Plays a fight with nothing but suggestions. `look` sees each of them before it is carried out. */
function advised(F, look = () => {}, max = 80) {
  while (!F.over && F.round <= max) {
    for (const u of F.heroes)
      for (let i = 0; !F.over && !u.down; i++) {
        assert.ok(i < 20, `${u.name} never comes to an end`);
        const s = suggest(F, u);
        if (!s) break;
        look(F, u, s);
        assert.ok(follow(F, u, s), `refused: ${s.what}`);
        check(F);
        if (s.end) break;
      }
    F.endTurn();
    check(F);
  }
  return F;
}
const PARTY = ['fighter', 'cleric', 'thief', 'mage'];

const PARTIES = [];
for (let i = 0; i < ALL.length; i += 4) PARTIES.push([0, 1, 2, 3].map(n => ALL[(i + n) % ALL.length]));
const goals = new Set(),
  used = new Set();
let asked = 0;
// One level in each test, because all of them together would take too long.
for (const [i, d] of [1, 2, 3, 4, 5, 6].entries())
  test(`a suggestion never changes the fight, and the fight accepts all of them, on level ${d}`, () => {
    for (const F of fightsOf(SEED * 100 + d, d, PARTIES[i % PARTIES.length], { rich: 1, turn: i })) {
      goals.add(F.goal);
      advised(F, (f, u, s) => {
        used.add(s.ab);
        // To compare everything each time would take longer than the fights.
        if (asked++ % 5) return;
        const was = JSON.stringify(f),
          events = f.events.length,
          again = suggest(f, u),
          P = planOf(f, u, again);
        assert.equal(JSON.stringify(f), was);
        assert.equal(f.events.length, events);
        assert.deepEqual(again, s, 'the same fight has the same suggestion');
        assert.equal(!P, s.end);
        if (P?.ab) assert.ok(P.D.ok, `${s.what}: ${P.D.why}`);
        if (P && s.walk) assert.deepEqual(P.walk.at(-1), s.walk);
      });
      assert.ok(F.over, `${F.goal} comes to an end`);
    }
  });
test('these fights had every class, every goal and every sort of action in them', () => {
  for (const c of [...PARTY, 'paladin', 'ranger', ...PAIRS]) assert.ok(PARTIES.flat().includes(c), c);
  for (const g of Object.keys(STAND)) assert.ok(goals.has(g), g);
  for (const k of ['seal', 'wick', 'hide', 'turn', 'defend', 'ready', 'kick', 'potion'])
    assert.ok(used.has(k), `${k} is suggested somewhere`);
  // Which of the healing prayers it is depends on what each cleric has with them.
  assert.ok(
    ['cure', 'serious', 'lay'].some(k => used.has(k)),
    'a healing prayer is suggested somewhere',
  );
});
test('what is said is true: the chance, the hit points, and that nobody can strike at a square', () => {
  let chances = 0;
  for (const d of [1, 3, 5])
    for (const F of fightsOf(SEED * 50 + d, d, PARTY))
      advised(F, (f, u, s) => {
        assert.ok(s.what && s.why.length >= 1 && s.why.length <= 2);
        for (const w of [s.what, ...s.why]) {
          assert.ok(w.length <= 100, w);
          assert.doesNotMatch(w, /undefined|NaN|null|\[object/);
          assert.match(w, /^[A-Zfcmt]/);
        }
        const g = copy(f),
          h = g.unit(u.id),
          t = s.at && g.at(...s.at);
        if (s.end) return;
        if (s.walk && !g.move(h, ...s.walk)) assert.fail(s.what);
        if (h.down || (s.walk && (h.x !== s.walk[0] || h.y !== s.walk[1]))) return;
        if (s.chance !== null) {
          const D = g.forecast(h, s.ab, ...s.at);
          chances++;
          assert.equal(Math.round(D.hits[0].p), s.chance);
          const left = s.why.join().match(/It has (\d+) hit points? left, and this does (\d+)/);
          if (left && s.ab !== 'missile') assert.deepEqual([t.hp, D.hits[0].lo], left.slice(1).map(Number));
        }
        if (s.why.some(w => /No enemy in the room/.test(w)) && !f.foes.some(q => q.like)) {
          if (s.ab) g.use(h, s.ab, ...s.at);
          if (g.over) return;
          const here = new Set(g.foes.map(q => q.id)),
            at = [h.x, h.y].join();
          g.take();
          g.endTurn();
          const L = g.take(),
            hit = L.find(e => ['melee', 'shot'].includes(e.e) && e.t === u.id && here.has(e.u));
          if (hit && hit.to.join() === at) assert.fail(`${g.unit(hit.u).name} struck: ${s.what}. ${s.why}`);
        }
      });
  // That a square is safe is said too rarely to count on it here. The next test makes sure of it.
  assert.ok(chances > 50, `${chances}`);
});
test('a balanced party that follows it nearly always wins on the first two levels, and no less often than the simulated player', t => {
  for (const d of [1, 2]) {
    let n = 0,
      own = 0,
      bot = 0;
    for (let i = 0; i < 3; i++)
      for (const F of fightsOf(SEED * 1000 + i, d, PARTY)) {
        if (F.goal === 'prior') continue;
        n++;
        bot += play(copy(F)).over === 'won' ? 1 : 0;
        own += advised(F).over === 'won' ? 1 : 0;
      }
    t.diagnostic(`level ${d}: ${own} of ${n} won, the simulated player ${bot}`);
    assert.ok(own >= n * 0.95 && own >= bot - 1);
  }
});
test('a suggestion comes quickly', t => {
  // The time of this process alone, because other tests run beside it.
  const once = (F, u) => {
    const from = process.cpuUsage();
    suggest(F, u);
    const { user, system } = process.cpuUsage(from);
    return (user + system) / 1000;
  };
  const time = (d, p, o) => {
    let n = 0,
      ms = 0;
    for (const F of fightsOf(SEED * 70, d, p, o))
      for (const u of F.up) {
        // The quickest of six says how much work there is. The others also say how busy the computer was, and whether the code was compiled already.
        ms += Math.min(...Array.from({ length: 6 }, () => once(F, u)));
        n++;
      }
    assert.ok(n > 0);
    return ms / n;
  };
  const plain = time(1, PARTY),
    rich = time(5, ['cleric+mage', 'thief', 'mage', 'ranger'], { rich: 1 });
  t.diagnostic(`${plain.toFixed(1)} ms on level 1, and ${rich.toFixed(1)} ms with everything that can be learned`);
  // Nobody notices a tenth of a second. A computer of GitHub can take twice as long as usual, and must not stop a release.
  assert.ok(plain < 50 && rich < 100, `${plain.toFixed(1)} and ${rich.toFixed(1)} ms`);
});

// ---------- single situations
/** An empty floor. The four stand far from everything unless they are put somewhere. */
function floor(goal, foes, o = {}) {
  const f = new Fight({ seed: 5, goal, ...o });
  f.units = f.heroes;
  f.props = {};
  f.surf = {};
  f.h = f.h.map(r => r.map(() => 0));
  f.bell = { x: 6, y: 5 };
  f.toll = 99;
  f.heroes.forEach((h, i) => Object.assign(h, { x: 0, y: i * 3 }));
  const L = foes.map(([k, x, y]) => f.foe(k, x, y));
  f.take();
  return [f, Object.fromEntries(f.heroes.map(h => [h.kind, h])), ...L];
}
const put = (u, x, y) => Object.assign(u, { x, y });

test('somebody on the far side of an enemy is a reason, with the real numbers', () => {
  const [f, H, e] = floor('slay', [['guard', 5, 5]]);
  put(H.wren, 6, 5);
  put(H.brannoc, 3, 5);
  const s = suggest(f, H.brannoc);
  assert.deepEqual([s.ab, s.at, s.walk], ['sword', [5, 5], [4, 5]]);
  assert.equal(s.what, 'Walk up to the Abbey Guard and use Long Sword');
  assert.ok(s.why.includes(`Wren stands on its far side, so the chance to hit rises from ${s.chance - 10}% to ${s.chance}%`), s.why.join());
  e.hp = 3;
  assert.ok(suggest(f, H.brannoc).why.includes('It has 3 hit points left, and this does 5 or more'));
});
test('a cantrip for one weak enemy, and a spell for an area only without friends in it', () => {
  const [f, H, e] = floor('slay', [
    ['skel', 6, 5],
    ['archer', 10, 9],
  ]);
  put(H.corvin, 2, 5);
  e.hp = 5;
  const s = suggest(f, H.corvin);
  assert.equal(s.ab, 'ember');
  const [g, G] = floor('slay', [
    ['guard', 6, 4],
    ['guard', 6, 5],
    ['guard', 6, 6],
    ['guard', 7, 5],
  ]);
  put(G.corvin, 1, 5);
  assert.equal(suggest(g, G.corvin).ab, 'fireball');
  put(G.brannoc, 5, 5);
  put(G.wren, 8, 5);
  const q = suggest(g, G.corvin);
  assert.ok(planOf(g, G.corvin, q)?.D?.hits.every(h => !h.ally) ?? true, q.what);
});
test('Sleep is for the living, and Turn Undead for the undead', () => {
  const four = k => [6, 7].flatMap(x => [4, 5].map(y => [k, x, y])),
    mage = k => {
      const [f, H] = floor('slay', four(k), { spells: ['sleep'] });
      put(H.corvin, 1, 5);
      return suggest(f, H.corvin).ab;
    },
    priest = k => {
      const [f, H] = floor('slay', four(k));
      // Alone she would do better to walk away.
      put(H.isaude, 3, 5);
      put(H.brannoc, 5, 4);
      put(H.wren, 5, 5);
      H.isaude.uses.bless = 0;
      return suggest(f, H.isaude).ab;
    };
  assert.equal(mage('sworn'), 'sleep');
  assert.notEqual(mage('skel'), 'sleep');
  assert.equal(priest('skel'), 'turn');
  assert.notEqual(priest('sworn'), 'turn');
});
test('somebody who has fallen is helped up, and the marked floor is left', () => {
  const [f, H] = floor('slay', [['guard', 9, 9]]);
  put(H.brannoc, 3, 3);
  Object.assign(H.brannoc, { hp: 0, down: true });
  put(H.isaude, 1, 3);
  const s = suggest(f, H.isaude);
  assert.deepEqual([s.ab, s.at], ['cure', [3, 3]]);
  assert.equal(s.why[0], 'Brannoc has fallen, and any healing gets them up again');
  const [g, G] = floor('prior', [['prior', 9, 9]]);
  put(G.brannoc, 4, 4);
  g.doom = { x: 4, y: 4, tiles: g.area({ x: 4, y: 4 }, 1.5) };
  const q = suggest(g, G.brannoc);
  assert.ok(q.walk && !g.doom.tiles.some(p => p.join() === q.walk.join()));
  assert.ok(q.why.includes('The marked floor will burst, so it is dangerous to stay on it'), q.why.join());
});
test('the goal of the room: the bell, the candles and the hourglass', () => {
  const [f, H] = floor('seal', [
    ['guard', 10, 9],
    ['guard', 10, 0],
  ]);
  f.props['6,5'] = 'bell';
  put(H.brannoc, 4, 5);
  assert.deepEqual([suggest(f, H.brannoc).ab, suggest(f, H.brannoc).at], ['seal', [6, 5]]);
  const [g, G] = floor('candles', [
    ['guard', 10, 9],
    ['guard', 10, 0],
  ]);
  g.props['6,5'] = 'candle';
  g.seal = 1;
  put(G.brannoc, 4, 5);
  const s = suggest(g, G.brannoc);
  assert.deepEqual([s.ab, s.why[0]], ['wick', 'This is the last dark candle, and lighting it wins the fight']);
  // Nobody lights a candle from afar as surely as somebody with a flame.
  put(G.corvin, 2, 5);
  assert.deepEqual(suggest(g, G.corvin).at, [6, 5]);
  const [h, I] = floor('glass', [['guard', 10, 9]]);
  h.props['6,5'] = 'glass';
  put(I.brannoc, 4, 5);
  const q = suggest(h, I.brannoc);
  assert.ok(Math.max(Math.abs(q.walk[0] - 6), Math.abs(q.walk[1] - 5)) <= 1);
  assert.ok(q.why.includes('The sand runs only while somebody stands beside the hourglass'));
  assert.equal(h.seal, NEED.glass);
});
test('a square is only called safe if no way to it can open before the enemies move', () => {
  const SAFE = /No enemy in the room can strike at Corvin there/,
    // Corvin has acted, is badly hurt, and can only walk away.
    flees = (foes, x, y, more = () => {}) => {
      const [f, H, ...L] = floor('slay', foes);
      put(H.corvin, x, y);
      Object.assign(H.corvin, { hp: 3, acted: true });
      more(f, H, L);
      const s = suggest(f, H.corvin);
      assert.ok(s.walk, s.what);
      return s.why.join();
    },
    // A wall across the room with one gap in it, and a guard on its other side. The Iron Man is why Corvin runs.
    behind = fill =>
      flees(
        [
          ['iron', 2, 2],
          ['guard', 5, 5],
        ],
        3,
        3,
        (f, H) => {
          for (let y = 0; y < 10; y++) if (y !== 5) f.props['4,' + y] = 'pillar';
          if (fill === 'friend') put(H.brannoc, 4, 5);
          else f.props['4,5'] = fill;
        },
      );
  assert.match(flees([['iron', 5, 5]], 4, 5), SAFE);
  // As slow as an Iron Man, but the Cinders that it leaves behind are fast.
  assert.doesNotMatch(flees([['slag', 5, 5]], 4, 5), SAFE);
  assert.match(behind('pillar'), SAFE);
  // A barrel can be rolled away, and a friend can fall.
  assert.doesNotMatch(behind('barrel'), SAFE);
  assert.doesNotMatch(behind('friend'), SAFE);
});
test('a barrel is kicked at an enemy that it is sure to fell, but never at a friend', () => {
  const set = () => {
      const [f, H, e] = floor('slay', [
        ['guard', 7, 5],
        ['guard', 10, 9],
      ]);
      f.props['4,5'] = 'barrel';
      put(H.isaude, 3, 5);
      H.isaude.uses = Object.fromEntries(Object.keys(H.isaude.uses).map(k => [k, 0]));
      e.hp = 3;
      return [f, H, e];
    },
    [f, H, e] = set(),
    s = suggest(f, H.isaude);
  assert.deepEqual([s.ab, s.at, s.walk], ['kick', [4, 5], null]);
  assert.equal(s.what, 'Kick the barrel at the Abbey Guard');
  assert.equal(s.why[0], 'The barrel always hits the Abbey Guard, for 3 to 8 damage');
  assert.ok(planOf(f, H.isaude, s).D.ok);
  assert.ok(follow(f, H.isaude, s));
  assert.ok(e.dead);
  const [g, G] = set();
  put(G.wren, 6, 5);
  assert.notEqual(suggest(g, G.isaude).ab, 'kick');
  // Through fire it explodes, and that does nothing to whoever is fireproof.
  const fiery = k => {
    const [q, Q, ...L] = floor('slay', [
      [k, 7, 4],
      [k, 7, 5],
      [k, 7, 6],
    ]);
    for (const e of L) e.hp = 4;
    q.props['4,5'] = 'barrel';
    q.surf['6,5'] = { k: 'fire', t: 2 };
    put(Q.isaude, 3, 5);
    Q.isaude.uses = Object.fromEntries(Object.keys(Q.isaude.uses).map(n => [n, 0]));
    assert.ok(q.forecast(Q.isaude, 'kick', 4, 5).fiery);
    return suggest(q, Q.isaude).ab;
  };
  assert.equal(fiery('guard'), 'kick');
  assert.notEqual(fiery('cinder'), 'kick');
});
test('there is nothing to say when it is not their turn, and the end of a turn is said', () => {
  const [f, H, e] = floor('slay', [['guard', 9, 9]]);
  assert.equal(suggest(f, null), null);
  assert.equal(suggest(f, e), null);
  assert.equal(suggest(f, { ...H.wren, down: true }), null);
  H.brannoc.acted = true;
  H.brannoc.left = 0;
  const s = suggest(f, H.brannoc);
  assert.deepEqual([s.end, s.what, s.ab, s.walk], [true, 'End the turn', null, null]);
  assert.equal(planOf(f, H.brannoc, s), null);
  f.side = 'foe';
  assert.equal(suggest(f, H.wren), null);
});
