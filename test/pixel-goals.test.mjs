// What has to be done in the rooms with enemies: the bell, the candles, the hourglass, and how a boss changes at half of his strength.
import test from 'node:test';
import assert from 'node:assert/strict';
import './sim/screen.mjs';
import { play as autoplay } from './pixel-bot.mjs';
import { SEED, game } from './sim/games.mjs';
import { ABIL } from '../pixel/rules.js';
import { Fight } from './pixel-four.mjs';
import { FOES, ROUSED, OTHER, aboutOf } from '../pixel/foes.js';
import * as Saga from '../pixel/saga.js';
import { makeLevel } from '../pixel/dungeon.js';
import { tw, wrap } from '../pixel/draw.js';
import { AIM, LAST_TOLL, LESSON, NEED, STAND, TASK, taskOf, deckOf, status } from '../pixel/goals.js';
import { edgeOf, ORDINARY } from '../pixel/danger.js';
import { isStand, stand } from '../pixel/stands.js';
import { ICON } from '../pixel/icons.js';
const copy = f => Fight.from(JSON.parse(JSON.stringify(f))),
  kinds = f => f.take().map(e => e.e);

/** An empty, flat floor with the four of the first edition in the left column, and these enemies. */
function floor(goal, foes = [], o = {}) {
  const f = new Fight({ seed: 5, goal, ...o });
  f.units = f.units.filter(u => u.side === 'hero');
  f.props = {};
  f.surf = {};
  f.h = f.h.map(r => r.map(() => 0));
  f.bell = { x: 6, y: 5 };
  f.heroes.forEach((h, i) => {
    h.x = 0;
    h.y = i;
  });
  f.toll = 99;
  const L = foes.map(([k, x, y]) => f.foe(k, x, y));
  f.take();
  return [f, Object.fromEntries(f.heroes.map(h => [h.kind, h])), ...L];
}
const candles = (foes, o) => {
  const L = floor('candles', foes, o);
  for (const k of ['6,5', '10,9', '10,0']) L[0].props[k] = 'candle';
  return L;
};
const put = (u, x, y) => Object.assign(u, { x, y, acted: false, passed: false, left: u.mv });

// ---------- the bell
test('the third strike lays those to rest who rose from the bell, and only them', () => {
  const [f, H, old] = floor('seal', [['guard', 10, 8]]);
  f.props['6,5'] = 'bell';
  f.toll = 1;
  f.newRound();
  const up = f.foes.find(u => u.risen);
  assert.ok(up && up !== old);
  put(H.brannoc, 5, 5);
  const g = copy(f);
  f.take();
  const strike = q => {
    const b = q.heroes.find(h => h.kind === 'brannoc');
    for (let i = 0; i < 3; i++) {
      b.acted = false;
      assert.ok(q.use(b, 'seal', 6, 5));
    }
  };
  strike(f);
  assert.ok(up.dead && !old.dead);
  assert.equal(f.over, null);
  assert.deepEqual(f.take().find(e => e.e === 'rest').L, [up.id]);
  for (const u of g.foes) delete u.risen;
  strike(g);
  assert.equal(g.foes.length, 2, 'a fight from an older version goes on with everybody in it');
});

// ---------- the candles
test('the third candle wins the fight: the dead lie down, and the living run away', () => {
  const [f, H, a, b] = candles([
    ['guard', 0, 9],
    ['hammerman', 1, 9],
  ]);
  assert.equal(f.seal, 3);
  put(H.brannoc, 5, 5);
  assert.ok(!f.forecast(H.wren, 'wick', 6, 5).ok, 'too far away');
  assert.ok(f.use(H.brannoc, 'wick', 6, 5));
  assert.equal(f.seal, 2);
  assert.equal(f.props['6,5'], 'lit');
  assert.ok(!f.forecast(put(H.wren, 6, 4), 'wick', 6, 5).ok, 'it burns already');
  f.use(put(H.wren, 9, 9), 'wick', 10, 9);
  assert.equal(f.over, null);
  f.take();
  f.use(put(H.isaude, 9, 0), 'wick', 10, 0);
  assert.equal(f.over, 'won');
  assert.ok(a.dead && !a.fled);
  assert.ok(b.dead);
  assert.equal(!!b.fled, !!b.nerve && !b.undead);
  const L = f.take();
  assert.equal(L[0].e, 'wick');
  assert.equal(L[0].u, H.isaude.id);
  assert.equal(L.at(-1).e, 'won');
});
test('fire lights candles from afar, one or all that it reaches', () => {
  const [f, H] = candles([['guard', 0, 9]]);
  put(H.corvin, 3, 5);
  assert.ok(f.forecast(H.corvin, 'ember', 6, 5).ok);
  assert.ok(f.use(H.corvin, 'ember', 6, 5));
  assert.equal(f.props['6,5'], 'lit');
  assert.equal(f.seal, 2);
  const [g, G] = candles([['guard', 9, 9]]);
  g.foes[0].hp = 900;
  put(G.corvin, 5, 8);
  assert.ok(g.use(G.corvin, 'fireball', 9, 9));
  assert.equal(g.props['10,9'], 'lit');
});
test('one enemy a round blows out a candle that nobody stands beside, and no candle goes out twice', () => {
  const [f, H, a, b] = candles([
    ['guard', 9, 9],
    ['guard', 5, 5],
  ]);
  f.props['10,9'] = f.props['6,5'] = 'lit';
  f.seal = 1;
  f.take();
  f.foeTurn(a);
  assert.equal(f.props['10,9'], 'candle');
  assert.equal(f.seal, 2);
  const e = f.take().find(q => q.e === 'snuff');
  assert.equal(e.u, a.id);
  f.foeTurn(b);
  assert.equal(f.props['6,5'], 'lit', 'only one a round');
  f.round++;
  put(H.brannoc, 6, 4);
  f.foeTurn(b);
  assert.equal(f.props['6,5'], 'lit', 'somebody stands beside it');
  f.props['10,9'] = 'lit';
  f.seal = 1;
  f.round++;
  f.foeTurn(a);
  assert.equal(f.props['10,9'], 'lit', 'it went out once already');
});

// ---------- the hourglass
test('the sand runs while somebody stands beside the glass, and then the fight is won', () => {
  const [f, H, a] = floor('glass', [['guard', 10, 8]]);
  f.props['6,5'] = 'glass';
  assert.equal(f.seal, NEED.glass);
  f.newRound();
  assert.equal(f.seal, NEED.glass, 'nobody is there');
  assert.ok(!f.kept);
  put(H.wren, 5, 4);
  assert.ok(f.kept);
  f.take();
  for (let i = 1; i < NEED.glass; i++) f.newRound();
  assert.equal(f.over, null);
  assert.equal(f.seal, 1);
  assert.equal(f.take().find(e => e.e === 'sand').u, H.wren.id);
  H.wren.down = true;
  f.newRound();
  assert.equal(f.seal, 1, 'whoever is down does not count');
  H.wren.down = false;
  f.newRound();
  assert.equal(f.over, 'won');
  assert.ok(a.dead);
});
test('both new goals are also won when everybody has fallen, and a saved fight goes on the same way', () => {
  for (const goal of ['candles', 'glass']) {
    const [f, , a] = floor(goal, [['skel', 9, 9]]);
    f.hurt(a, 999);
    assert.equal(f.over, 'won');
    const g = new Fight({ seed: SEED + 3, goal, pack: ['skel', 'skel'] });
    autoplay(g, 1);
    if (g.over) continue;
    const h = copy(g);
    autoplay(g, 40);
    autoplay(h, 40);
    assert.equal(JSON.stringify(g), JSON.stringify(h));
    assert.ok(g.over);
  }
});

// ---------- the rooms
test('the levels deal out the new goals from the second on, with the candles far apart and within reach', () => {
  const seen = {};
  for (let s = 0; s < 12; s++)
    for (let d = 1; d <= 6; d++)
      for (const R of makeLevel(SEED * 100 + s, d).rooms) {
        if (!R.goal) continue;
        (seen[d] ||= new Set()).add(R.goal);
        const at = k =>
          Object.keys(R.floor.props)
            .filter(p => R.floor.props[p] === k)
            .map(p => p.split(',').map(Number));
        assert.equal(at('glass').length, R.goal === 'glass' ? 1 : 0);
        const C = at('candle');
        assert.equal(C.length, R.goal === 'candles' ? 3 : 0);
        C.forEach((p, i) => C.slice(i + 1).forEach(q => assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) >= 4)));
        if (R.kind === 'vault') assert.equal(R.goal, 'slay');
        if (R.kind === 'boss') assert.equal(R.goal, 'prior');
      }
  assert.deepEqual([...seen[1]].sort(), ['seal', 'slay']);
  assert.ok(seen[2].has('glass') && !seen[2].has('candles'));
  for (const d of [3, 4, 5, 6]) assert.ok(seen[d].has('glass') && seen[d].has('candles'), `level ${d}`);
});
test('every goal has its words and its picture, and they fit', () => {
  for (const k of Object.keys(STAND)) assert.ok(AIM[k], k);
  for (const n of Object.values(FOES)
    .filter(F => F.boss)
    .map(F => F.name))
    assert.ok(tw(taskOf('prior', n)) <= 464, n);
  for (let d = 1; d < 7; d++) for (const k of deckOf(d)) assert.ok(TASK[k] && tw(TASK[k]) <= 464, `${k}: ${tw(TASK[k])}`);
  for (const [a, b] of Object.values(LESSON)) {
    assert.ok(tw(a) <= 416);
    assert.ok(wrap(b, 416).length <= 2, b);
  }
  for (const s of [
    { toll: 2, round: 1 },
    { toll: 2, round: LAST_TOLL },
  ])
    for (const goal of Object.keys(STAND))
      for (const seal of [0, 1, 4])
        for (const kept of [true, false])
          for (const q of status(goal, { ...s, seal }, 12, 'Halvard Ninefinger', kept))
            assert.ok(tw(q) <= (goal === 'prior' ? 190 : 147), `${q}: ${tw(q)}`); // the row of enemies begins there
  for (const k of ['candle', 'lit', 'glass', 'sandy', 'spent']) {
    assert.ok(isStand(k));
    const S = stand(k);
    assert.ok(S.width > 8 && S.height > 18 && S.height < 40, `${k} ${S.width} by ${S.height}`);
  }
  assert.ok(ICON.wick && ABIL.wick);
  assert.ok(wrap(ABIL.wick.d, 103).length <= 5);
  for (const k in ROUSED) for (const s of [ROUSED[k].s, OTHER[k].s]) assert.ok(tw(s) + 40 <= 480, k);
});

// ---------- enemies and bosses
test('a new try at a lost fight has new dice', () => {
  const S = game(SEED, ['fighter', 'cleric']);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt').id, 0);
  const seed = S.enc.seed;
  Saga.battle(S, false);
  Saga.lose(S);
  assert.ok(Saga.again(S));
  assert.notEqual(S.enc.seed, seed);
});
test('an enemy with several blows does not strike whoever has been thrown out of its reach', () => {
  const [f, H, a] = floor('slay', [['halvard', 5, 5]]);
  for (const h of f.heroes) if (h !== H.brannoc) h.down = true;
  put(H.brannoc, 6, 5);
  H.brannoc.hp = H.brannoc.max = 900;
  a.doom = null;
  a.slam = 0;
  let n = 0;
  f.strike = () => {
    n++;
    H.brannoc.x = 10;
  };
  f.doomTurn = () => false;
  a.left = 0;
  f.foeTurn(a);
  assert.equal(n, 1);
  H.brannoc.x = 6;
  n = 0;
  f.strike = () => {
    n++;
  };
  f.foeTurn(a);
  assert.equal(n, a.swings);
});
test('Halvard stays where he is in the turn in which he marks a ring', () => {
  const [f, H, a] = floor('prior', [['halvard', 6, 5]]);
  for (const h of f.heroes) h.hp = h.max = 900;
  put(H.brannoc, 0, 5);
  f.foeTurn(a);
  assert.ok(f.doom);
  assert.deepEqual([a.x, a.y], [6, 5]);
  assert.ok(f.doom.tiles.every(([x, y]) => Math.hypot(x - a.x, y - a.y) > 1.6));
});
test('at half of his strength a boss fights in another way, but not in a fight from an older version', () => {
  for (const kind of ['prior', 'corvane', 'halvard'])
    for (const edge of [null, edgeOf(ORDINARY, 4, 4)]) {
      const [f, H, a] = floor('prior', [[kind, 6, 5]], { edge });
      for (const h of f.heroes) h.hp = h.max = 900;
      put(H.brannoc, 5, 5);
      put(H.wren, 5, 4);
      put(H.isaude, 0, 9);
      a.hp = Math.floor(a.max / 2);
      f.take();
      f.foeTurn(a);
      const L = f.take(),
        e = L.find(q => q.e === 'rouse');
      if (!edge) {
        assert.ok(!e, kind);
        continue;
      }
      assert.equal(e.u, a.id);
      assert.equal(e.s, ROUSED[kind].s);
      assert.ok(f.doom);
      if (kind === 'prior') {
        assert.ok(f.doom.tiles.some(p => p.join() === '0,9') && f.doom.tiles.some(p => p[0] > 3), 'two places');
        f.foeTurn(a);
        assert.equal(f.take().filter(q => q.e === 'boom').length, 2);
      }
      if (kind === 'corvane') {
        assert.ok(L.some(q => q.e === 'vanish'));
        assert.ok(
          f.heroes.every(h => Math.hypot(h.x - a.x, h.y - a.y) > 3),
          'he is far away',
        );
      }
      if (kind === 'halvard') {
        assert.ok(
          f.doom.tiles.every(([x, y]) => Math.hypot(x - a.x, y - a.y) <= 2.6),
          'the middle',
        );
        f.foeTurn(a);
        f.foeTurn(a);
        assert.ok(
          f.doom.tiles.every(([x, y]) => Math.hypot(x - a.x, y - a.y) > 1.6),
          'and then the ring',
        );
      }
      f.foeTurn(a);
      assert.equal(f.take().filter(q => q.e === 'rouse').length, 0, 'only once');
    }
});

test('in half of all abbeys the leaders mark the floor in another way, and there is always a square to go to', () => {
  const kits = {};
  for (let s = 0; s < 40; s++)
    for (const d of [2, 4, 6]) {
      const S = game(SEED * 100 + s, ['fighter', 'cleric']);
      Saga.descend(S, d);
      const r = S.levels[d].rooms.find(q => q.kind === 'boss');
      (kits[d] ||= new Set()).add(r.kit || 0);
      if (!r.kit) continue;
      Saga.meetRoom(S, r.id, 0);
      S.talk = null;
      const b = Saga.battle(S, false).units.find(u => u.boss);
      assert.equal(b.doom, OTHER[b.kind].doom);
      assert.equal(aboutOf(b.kind, b.doom), OTHER[b.kind].d);
    }
  for (const d in kits) assert.equal(kits[d].size, 2, 'both are met on level ' + d);
  for (const kind in OTHER)
    for (const roused of kind === 'halvard' ? [0] : [0, 1]) {
      const [f, H, a] = floor('prior', [[kind, 6, 5]], { edge: edgeOf(ORDINARY, 4, 4) });
      Object.assign(a, { doom: OTHER[kind].doom, roused });
      for (const h of f.heroes) h.hp = h.max = 900;
      put(H.brannoc, 2, 5);
      put(H.wren, 9, 1);
      put(H.isaude, 10, 9);
      put(H.corvin, 0, 0);
      f.foeTurn(a);
      assert.ok(f.doom?.tiles.length > 3, kind);
      const T = new Set(f.doom.tiles.map(String));
      assert.ok(
        f.up.some(h => T.has([h.x, h.y].join())),
        kind + ' marks somebody',
      );
      // Nobody is caught without a way out: a few steps lead to a square that is not marked.
      for (const h of f.up)
        assert.ok(
          [...Array(11 * 10).keys()].some(i => {
            const x = i % 11,
              y = (i / 11) | 0;
            return Math.hypot(x - h.x, y - h.y) <= 5 && !T.has([x, y].join());
          }),
          kind,
        );
      if (kind === 'halvard') assert.deepEqual([a.x, a.y], [6, 5], 'or the marks would not be in front of him');
      const n = f.heroes.map(h => h.hp);
      f.foeTurn(a);
      assert.ok(
        f.heroes.some((h, i) => h.hp < n[i]),
        kind + ' bursts',
      );
    }
  const [f, H, a] = floor('prior', [['halvard', 6, 5]], { edge: edgeOf(ORDINARY, 4, 4) });
  a.doom = 'front';
  a.hp = 1;
  a.max = 200;
  for (const h of f.heroes) {
    h.hp = h.max = 900;
    put(h, 2, 5);
  }
  put(H.wren, 2, 4);
  put(H.isaude, 2, 6);
  put(H.corvin, 1, 5);
  f.take();
  f.foeTurn(a);
  assert.equal(f.take().find(q => q.e === 'rouse').s, OTHER.halvard.s);
  assert.ok(
    f.doom.tiles.every(p => p[0] > 5),
    'behind him',
  );
  f.foeTurn(a);
  f.foeTurn(a);
  assert.ok(
    f.doom.tiles.every(p => p[0] < 7),
    'and before him',
  );
});

// ---------- no fight without an end
test('nobody comes to help the enemies after the thirtieth round, and the line above the fight says so', () => {
  const risen = round => {
    const [f] = floor('seal', [['sexton', 10, 9]]);
    f.round = round - 1;
    f.toll = 1;
    f.newRound();
    return f.foes.length;
  };
  assert.equal(risen(LAST_TOLL), 2);
  assert.equal(risen(LAST_TOLL + 1), 1);
  const called = round => {
    const [f] = floor('slay', [['sexton', 10, 9]]);
    f.door = [5, 9];
    f.round = round;
    f.foeTurn(f.foes[0]);
    return f.foes.length;
  };
  assert.equal(called(LAST_TOLL), 2);
  assert.equal(called(LAST_TOLL + 3), 1);
  assert.match(status('seal', { toll: 2, seal: 1, round: LAST_TOLL - 2 }, 3)[1], /in 2 rounds/);
  assert.match(status('seal', { toll: 2, seal: 1, round: LAST_TOLL - 1 }, 3)[1], /no more/);
});
test('somebody who is shut in behind the fallen is reached in the end', () => {
  const [f, H, a] = floor('slay', [
      ['guard', 0, 7],
      ['guard', 1, 7],
      ['guard', 2, 7],
      ['guard', 2, 8],
      ['guard', 2, 9],
    ]),
    h = H.brannoc,
    L = f.heroes.filter(u => u !== h);
  put(h, 0, 9);
  h.hp = h.max = 900;
  for (const [i, [x, y]] of [
    [0, 8],
    [1, 8],
    [1, 9],
  ].entries()) {
    put(L[i], x, y);
    L[i].hp = 0;
    L[i].down = true;
  }
  const g = copy(f),
    quiet = q => {
      for (let i = 0; i < 4; i++) {
        assert.equal(q.heroes.find(u => u.kind === 'brannoc').hp, 900);
        q.endTurn();
      }
    };
  quiet(g);
  const moved = g.take().filter(e => e.e === 'push');
  assert.equal(moved.length, 1);
  assert.ok(g.unit(moved[0].t).down);
  for (let i = 0; i < 40 && g.heroes.find(u => u.kind === 'brannoc').hp === 900; i++) g.endTurn();
  assert.ok(g.heroes.find(u => u.kind === 'brannoc').hp < 900);
  const [o, I] = floor('slay', [['guard', 10, 9]]);
  put(I.brannoc, 0, 9);
  I.wren.down = true;
  I.wren.hp = 0;
  put(I.wren, 1, 9);
  o.foes[0].held = 9;
  for (let i = 0; i < 6; i++) o.endTurn();
  assert.ok(!o.take().some(e => e.e === 'push'), 'not if there is a way out');
  assert.equal(a.dead, false);
});
test('enemies go round to a free square beside somebody, and do not stop in front of the fallen', () => {
  const [f, H] = floor('slay', [['skel', 3, 3]]),
    h = H.brannoc;
  put(h, 5, 3);
  h.hp = h.max = 900;
  for (const u of f.heroes)
    if (u !== h) {
      u.down = true;
      u.hp = 0;
    }
  put(H.wren, 4, 3);
  put(H.corvin, 4, 4);
  put(H.isaude, 0, 0);
  for (const k of ['4,2', '6,2', '5,4', '6,4']) f.props[k] = 'table';
  f.goal = 'slay';
  for (let i = 0; i < 12 && h.hp === 900; i++) f.endTurn();
  assert.ok(h.hp < 900);
});
