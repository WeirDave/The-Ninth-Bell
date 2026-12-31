// What a new level brings, the ability points, and the two screens where people see that and choose.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Saga from '../pixel/saga.js';
import { CLASSES, ABILITIES, RAISE_TO, TOP_LEVEL, xpFor, stats, gains, nextGain, raisesBy } from '../pixel/party.js';
import { TREE } from '../pixel/talents.js';
import { MASTERY, MASTERIES } from '../pixel/mastery.js';
import { partsOf, PAIRS } from '../pixel/classes.js';
import { SEED, ALL, game } from './sim/games.mjs';

const words = [],
  over = [],
  pictures = [];
const context = c =>
  new Proxy(
    { canvas: c },
    {
      get: (o, k) =>
        k in o
          ? o[k]
          : k === 'getImageData'
            ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
            : k === 'drawImage'
              ? (s, x, y, w) => {
                  if (c.main) pictures.push(s);
                  if (c.main && s.height === 18) {
                    words.push([x, y, w]);
                    if (x < 0 || x + w > 481) over.push([x, y, w]);
                  }
                }
              : () => {},
      set: (o, k, v) => {
        o[k] = v;
        return true;
      },
    },
  );
const canvasLike = main => {
  const c = { main, width: 0, height: 0, addEventListener() {}, style: {} },
    q = context(c);
  c.getContext = () => q;
  return c;
};
const main = canvasLike(true);
globalThis.document = { getElementById: () => main, createElement: () => canvasLike(false) };
globalThis.matchMedia = () => ({ matches: false });
globalThis.ImageData = class {
  constructor(w, h) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }
};
const { TALENTS } = await import('../pixel/talents.js');
const { ui, dress, texts, tw } = await import('../pixel/draw.js'),
  { drawSaga, sagaKey } = await import('../pixel/campaign.js'),
  { tree } = await import('../pixel/screens.js'),
  Growth = await import('../pixel/growth.js'),
  { SOLIDS } = await import('../pixel/solids.js');

const LONG = ['Bartholomew', 'Andromolight', 'Maximiliana', 'Wilhelmina'],
  xpTo = (m, n) => xpFor(m.cls, n) - m.xp;
function inTown(classes, level = 1, seed = SEED) {
  const S = game(seed, classes);
  S.stage = 'town';
  S.party.forEach((m, i) => {
    m.name = LONG[i];
    dress(m);
  });
  if (level > 1) {
    Saga.learnt(S, Math.max(...S.party.map(m => xpTo(m, level))));
    S.rises = [];
  }
  const G = {
    S,
    act: f => f(S) !== false,
    menu() {},
    party() {},
    character() {},
    talk() {},
    go: s => {
      S.stage = s;
    },
  };
  return { S, G };
}
const draw = (G, x = -1, y = -1, dt = 3000) => {
  ui.now += dt;
  ui.ptr = { x, y };
  ui.tip = ui.hot.findLast(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h)?.tipKey || null;
  ui.hot = [];
  words.length = over.length = 0;
  texts.clear();
  drawSaga(G, 0);
  return [...texts.keys()].join('\n');
};
const apart = () => {
  assert.deepEqual(over, []);
  const L = words.filter(q => q[1] < 228);
  for (const [i, a] of L.entries())
    for (const b of L.slice(i + 1))
      if (Math.abs(a[1] - b[1]) < 7 && String(a) !== String(b))
        assert.ok(a[0] + a[2] <= b[0] + 1 || b[0] + b[2] <= a[0] + 1, `${a} | ${b}`);
};
const key = (G, k) => sagaKey(G, { key: k, code: k }),
  find = f => ui.hot.find(b => b.tipKey && f(b.tipKey)),
  talents = () => ui.hot.filter(b => b.tipKey?.talent).map(b => b.tipKey.talent.t);

test('levels 4 and 8 give an ability point, and no other level does', () => {
  for (const c of ALL) {
    const { S } = inTown([c]),
      m = S.party[0],
      had = [];
    for (let n = 2; n <= TOP_LEVEL; n++) {
      Saga.learnt(S, xpTo(m, n));
      assert.equal(m.level, n);
      had.push(m.raise);
    }
    assert.deepEqual(had, [0, 0, 1, 1, 1, 1, 2], c);
    assert.equal(m.raise, raisesBy(m.level));
  }
});
test('an ability point raises one score, can be taken back until a fight is won, and stops at the highest score', () => {
  const { S } = inTown(['fighter'], 4),
    m = S.party[0];
  m.ab.cha = 12;
  const was = JSON.stringify([m.ab, m.hp, m.raise]);
  assert.ok(Saga.raise(S, m.id, 'cha'));
  assert.equal(m.ab.cha, 13);
  assert.equal(m.raise, 0);
  assert.ok(!Saga.raise(S, m.id, 'cha'), 'there is only one');
  assert.ok(!Saga.lower(S, m.id, 'str'), 'only what was raised');
  assert.ok(Saga.lower(S, m.id, 'cha'));
  assert.equal(JSON.stringify([m.ab, m.hp, m.raise]), was);
  m.ab.con = RAISE_TO;
  assert.ok(!Saga.raise(S, m.id, 'con'));
  assert.equal(m.raise, 1);
  Saga.raise(S, m.id, 'cha');
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(r => r.kind === 'crypt' && r.pack.length).id, 0);
  S.talk = null;
  const F = Saga.battle(S);
  for (const u of F.units)
    if (u.side === 'foe') {
      u.dead = true;
      u.hp = 0;
    }
  Saga.won(S, F);
  assert.ok(!Saga.lower(S, m.id, 'cha'), 'after a fight it stays');
  assert.equal(m.ab.cha, 13);
});
test('what a point is said to do is what it does', () => {
  for (const c of ALL)
    for (const k of ABILITIES)
      for (let v = 8; v < RAISE_TO; v++) {
        const { S } = inTown([c]),
          m = S.party[0];
        m.ab[k] = v;
        const L = gains(m, k),
          a = stats(m),
          hp = L.find(s => s.endsWith('hit points')),
          next = nextGain(m, k);
        m.ab[k]++;
        const b = stats(m);
        assert.equal(hp ? parseInt(hp) : 0, b.max - a.max);
        assert.equal(
          L.some(s => s.endsWith('% to hit')),
          b.hit !== a.hit,
        );
        for (const q of L) assert.ok(tw(`At 18: ${q}`) <= 138, `${q} is too long for its row`);
        if (L.length) assert.equal(next.to, v + 1);
        else assert.ok(!next || next.to > v + 1);
      }
});
test('a game from before there were ability points gets those of every level that was reached', () => {
  const { S } = inTown(['fighter', 'mage'], 5);
  for (const m of S.party) {
    delete m.raise;
    delete m.raised;
  }
  delete S.rises;
  S.party[1].level = 3;
  const B = Saga.load(JSON.stringify(S));
  assert.deepEqual(
    B.party.map(m => m.raise),
    [1, 0],
  );
  assert.equal(Saga.riseOf(B), undefined);
  assert.ok(Saga.raise(B, B.party[0].id, 'wis'));
  assert.equal(Saga.load(JSON.stringify(B)).party[0].raise, 0, 'and only once');
});
test('a new level is written down until it was looked at, and two in a row are shown as one', () => {
  const { S } = inTown(['fighter', 'thief']),
    [a, b] = S.party;
  Saga.learnt(S, Math.max(xpTo(a, 2), xpTo(b, 2)));
  Saga.learnt(S, xpTo(a, 4));
  const T = Saga.load(JSON.stringify(S)),
    q = Saga.riseOf(T);
  assert.equal(q.id, a.id);
  assert.deepEqual([q.from.level, q.to.level, q.points], [1, 4, 3]);
  assert.equal(q.to.max, Saga.full(T.party[0]).max);
  Saga.seen(T);
  assert.equal(Saga.riseOf(T).id, b.id);
  T.party.pop();
  assert.equal(Saga.riseOf(T), undefined, 'somebody who left is not shown');
});
test('the screen of a new level fits for every class, from the first level to the last, and leads on by key and by click', () => {
  tree(false);
  for (const c of ALL)
    for (const [from, to] of [
      [1, 2],
      [3, 4],
      [1, 8],
    ]) {
      const { S, G } = inTown([c, 'fighter'], from),
        m = S.party[0];
      m.ab.con = 17;
      S.rises = [];
      Saga.learnt(S, xpTo(m, to));
      m.points = 1;
      S.rises = S.rises.filter(q => q.id === m.id);
      draw(G);
      const T = draw(G);
      apart();
      for (const [x, y, w] of words) if (x >= 170 && y > 30 && y < 202) assert.ok(x + w <= 465 && y <= 190, `${c} ${to}: ${x} ${y} ${w}`);
      assert.ok(T.includes('Hit points'));
      assert.equal(/\d ability point/.test(T), to > 3);
      assert.equal(T.includes('No ability point'), to < 4);
      const B = ui.hot.filter(b => b.y === 205);
      assert.equal(B.length, 2);
      if (to === 2) B[0].fn();
      else assert.ok(key(G, 'f'));
      assert.ok(tree.open);
      assert.equal(Saga.riseOf(S), undefined);
      draw(G);
      apart();
      tree(false);
    }
});
test('the screen of a new level names the numbers that changed and what changed them, for every class and level', () => {
  for (const c of ALL)
    for (let to = 2; to <= TOP_LEVEL; to++) {
      const { S, G } = inTown([c], to - 1),
        m = S.party[0],
        was = Saga.full(m);
      m.raise = 0;
      m.ab.con = 17;
      const before = Saga.full(m).max;
      Saga.learnt(S, xpTo(m, to));
      const now = Saga.full(m),
        L = Growth.brought(m, Saga.riseOf(S)),
        row = n => L.find(o => o.n === n),
        roll = m.rolls.at(-1);
      assert.deepEqual([row('Hit points').a, row('Hit points').b], [before, now.max]);
      assert.equal(now.max - before, (roll >> 1) + 2, 'what the words about the die add up to');
      assert.match(row('Hit points').d, new RegExp(`^${roll} on the d.*half is ${roll >> 1}, \\+1 level, \\+1 Constitution$`));
      for (const [n, k] of [
        ['Hit number', 'thac0'],
        ['Saves', 'sv'],
      ]) {
        const o = row(n),
          changed = was[k] !== now[k];
        assert.equal(o.b - o.a, now[k] - was[k], `${c} ${to} ${n}`);
        assert.equal(new RegExp(`level.*\\b${to}\\b`).test(o.d), changed, `${c} ${to}: ${o.d}`);
      }
      assert.equal(!!row('No ability point'), to % 4 !== 0);
      draw(G);
      assert.doesNotMatch(draw(G), /better aim|better saves|more often|Something new/);
      for (const [x, y, w] of words) if (x >= 170 && y > 30 && y < 202) assert.ok(x + w <= 465 && y <= 190, `${c} ${to}: ${x} ${y} ${w}`);
      apart();
    }
});
test('a point that cannot be spent is not offered, and the screen of a new level says why', () => {
  const { S, G } = inTown(['fighter'], 5),
    m = S.party[0];
  for (const t of TREE.fighter.slice(0, 2).flat()) Saga.learn(S, m.id, t);
  m.raise = 0;
  Saga.learnt(S, xpTo(m, 6));
  draw(G);
  const T = draw(G);
  apart();
  assert.match(T, /Not enough yet/);
  assert.match(T, /The talents left cost 2\. The next point: level 7\./);
  assert.match(T, /The next one comes at level 8/);
  assert.equal(ui.hot.filter(b => b.y === 205).length, 1);
});
test('the hit die of a new level is heard once, as it begins to roll', async () => {
  const { SFX } = await import('../pixel/sound.js'),
    was = SFX.tumble,
    L = [];
  SFX.tumble = (v, long) => L.push(long);
  try {
    const { S, G } = inTown(['fighter', 'mage'], 1),
      m = S.party[0];
    S.rises = [];
    Saga.learnt(S, xpTo(m, 2));
    S.rises = S.rises.filter(q => q.id === m.id);
    draw(G);
    draw(G, -1, -1, 100);
    assert.deepEqual(L, [0.9]);
    for (let i = 0; i < 20; i++) draw(G, -1, -1, 100);
    assert.deepEqual(L, [0.9]);
  } finally {
    SFX.tumble = was;
  }
});
test('the figure on the screen for a new level holds the weapon on the same side as on the page about somebody', async () => {
  const { figure } = await import('../pixel/talk.js'),
    { S, G } = inTown(['fighter', 'mage'], 1),
    m = S.party[0],
    shown = F => [3, 4].some(k => pictures.includes(F.large(k)) || pictures.includes(F.large(k).hi));
  Saga.learnt(S, xpTo(m, 2));
  S.rises = S.rises.filter(q => q.id === m.id);
  draw(G);
  pictures.length = 0;
  draw(G);
  assert.ok(shown(figure(m, true)));
  assert.ok(!shown(figure(m)));
});
test('somebody without a talent sees only the first two, and the whole tree after that, for each of their classes', () => {
  for (const c of [...Object.keys(CLASSES)])
    for (const n of [1, 4]) {
      const { S, G } = inTown([c, 'mage', 'thief', 'cleric'].slice(0, n)),
        m = S.party[0],
        first = partsOf(c)[0];
      m.points = 1;
      m.talents = [];
      m.fresh = [];
      Growth.openGrowth(S, m.id);
      draw(G);
      apart();
      assert.deepEqual(talents(), TREE[first][0]);
      for (const b of ui.hot.filter(q => q.tipKey?.talent)) {
        draw(G, b.x + 3, b.y + 3);
        apart();
      }
      draw(G);
      const t = TREE[first][0][1],
        click = () => {
          find(q => q.talent?.t === t).fn();
          draw(G);
        };
      click();
      assert.deepEqual(m.talents, [], 'the first click chooses');
      click();
      assert.deepEqual(m.talents, [t], 'the second learns');
      click();
      assert.deepEqual(m.talents, [t], 'a third does not undo it');
      for (const h of partsOf(c)) {
        find(q => q.tree === h).fn();
        draw(G);
        apart();
        assert.deepEqual(talents(), [...TREE[h].flat(), ...(MASTERY[c] || [])]);
        for (const b of ui.hot.filter(q => q.tipKey?.talent)) {
          draw(G, b.x + 3, b.y + 3);
          apart();
        }
        draw(G);
      }
      find(q => q.tree === first).fn();
      draw(G);
      click();
      ui.hot.find(b => b.x === 314 && b.w === 154).fn();
      draw(G);
      assert.deepEqual(m.talents, [], 'the button takes it back');
    }
  tree(false);
});
test('F learns, and pressed again goes on to what is still open and to the next person, and takes nothing back', () => {
  const { S, G } = inTown(['fighter', 'mage', 'thief'], 8),
    [a, b, c] = S.party,
    who = () => find(q => q.tree)?.tipKey.who;
  b.points = b.raise = 0;
  for (const m of [a, c]) {
    m.points = 1;
    m.raise = 1;
  }
  a.talents = ['wall'];
  a.fresh = [];
  Growth.openGrowth(S, a.id);
  draw(G);
  assert.ok(key(G, 'f'));
  draw(G);
  assert.equal(a.talents.length, 2);
  assert.equal(a.points, 0);
  assert.equal(who(), a.id);
  key(G, 'f');
  draw(G);
  assert.equal(a.talents.length, 2, 'not taken back');
  assert.ok(
    find(q => q.score),
    'the ability point comes next',
  );
  key(G, 'f');
  draw(G);
  assert.equal(a.raise, 0);
  const had = JSON.stringify(a.ab);
  key(G, 'f');
  draw(G);
  assert.equal(who(), c.id, 'past the one who has nothing to choose');
  assert.equal(JSON.stringify(a.ab), had);
  for (let i = 0; i < 6 && tree.open; i++) {
    key(G, 'f');
    draw(G);
  }
  assert.equal(c.points + c.raise, 0);
  assert.ok(!tree.open, 'with nothing left to choose it closes the page');
  Growth.openGrowth(S, c.id);
  draw(G);
  assert.equal(JSON.stringify(a.ab), had);
  assert.equal(a.talents.length, 2);
  const T = c.fresh[0];
  find(q => q.tree && q.tree !== 'scores')?.fn();
  draw(G);
  find(q => q.talent?.t === T).fn();
  draw(G);
  ui.hot.find(b => b.x === 314 && b.w === 154).fn();
  assert.ok(!c.talents.includes(T), 'the button still takes it back');
  tree(false);
});
test('a tree with its masteries fits, open and closed, for the longest names, and a saved point says what it waits for', () => {
  for (const c of Object.keys(MASTERY))
    for (const lv of [5, 8]) {
      const { S, G } = inTown([c, 'fighter'], lv),
        m = S.party[0],
        look = () => {
          draw(G);
          apart();
          for (const b of ui.hot.filter(q => q.tipKey?.talent)) {
            draw(G, b.x + 3, b.y + 3);
            apart();
          }
          draw(G);
        };
      m.name = 'Andromolight';
      for (const t of TREE[c].flat()) Saga.learn(S, m.id, t);
      Growth.openGrowth(S, m.id);
      find(q => q.tree === c)?.fn();
      draw(G);
      find(q => q.tree === c)?.fn();
      look();
      if (lv === 8) {
        find(q => q.talent?.t === MASTERY[c][1]).fn();
        draw(G);
        key(G, 'f');
        assert.ok(m.talents.includes(MASTERY[c][1]));
        look();
        m.fresh = [];
        look();
      }
    }
  for (const t in TALENTS) for (const w of TALENTS[t].n.split(' ')) assert.ok(tw(w) <= 58, `${w} is wider than a card`);
  const { S, G } = inTown(['mage'], 6),
    m = S.party[0];
  for (const t of TREE.mage.slice(0, 2).flat()) Saga.learn(S, m.id, t);
  m.raise = 0;
  assert.equal(m.points, 1);
  Growth.openGrowth(S, m.id);
  assert.match(draw(G), /The talents left cost 2\. The next point: level 7\./);
  apart();
  assert.ok(Object.keys(MASTERIES).length);
});
test('everything that is said about a talent has room, for every class and the longest name, and a talent for two points names the one it closes', () => {
  const said = [];
  for (const c of ALL) {
    const { S, G } = inTown([c, 'fighter'], 7),
      m = S.party[0];
    m.name = 'Andromolight';
    const [a] = TREE[partsOf(c)[0]][0];
    assert.ok(Saga.learn(S, m.id, a));
    m.fresh = [];
    for (const part of partsOf(c)) {
      Growth.openGrowth(S, m.id);
      draw(G);
      find(q => q.tree === part)?.fn();
      draw(G);
      for (const t of talents()) {
        const b = find(q => q.talent?.t === t);
        // The lines of the panel stand below each other, so that the whole text can be read in one piece.
        ui.words = [];
        draw(G, b.x + 3, b.y + 3);
        const all = ui.words.map(q => q.s).join(' '),
          d = TALENTS[t].d.replaceAll('{name}', m.name);
        assert.ok(all.includes(d), `${c}, ${t}: ${d}`);
        const row = TREE[part][2];
        if (row.includes(t) && !m.talents.includes(t)) {
          const other = TALENTS[row.find(q => q !== t)].n;
          assert.ok(all.includes(`Costs 2 points. ${other} then closes.`), `${c}, ${t}`);
          said.push(t);
        }
        ui.words = null;
      }
    }
  }
  assert.ok(said.includes('miracle') && said.includes('light'));
});
test('the ability scores fit for every class and every score, and are raised by click and by key', () => {
  for (const c of ALL) {
    const { S, G } = inTown([c, 'fighter'], 8),
      m = S.party[0];
    assert.equal(m.raise, 2);
    Growth.openGrowth(S, m.id);
    draw(G);
    find(q => q.tree === 'scores').fn();
    for (let v = 3; v <= 19; v += 1) {
      for (const k of ABILITIES) m.ab[k] = v;
      draw(G);
      apart();
      for (const b of ui.hot.filter(q => q.tipKey?.score)) {
        draw(G, b.x + 3, b.y + 3);
        apart();
      }
    }
    for (const k of ABILITIES) m.ab[k] = 12;
    draw(G);
    find(q => q.score === 'cha').fn();
    draw(G);
    find(q => q.score === 'cha').fn();
    assert.equal(m.ab.cha, 13);
    draw(G);
    key(G, 'ArrowUp');
    draw(G);
    key(G, 'f');
    assert.equal(m.ab.wis, 13);
    assert.equal(m.raise, 0);
    draw(G);
    apart();
    key(G, 'f');
    assert.equal(m.ab.wis, 13, 'the same key does not take it back');
    m.points = 0;
    Growth.openGrowth(S, m.id);
    key(G, 'PageDown');
    draw(G);
    assert.ok(find(q => q.tree)?.tipKey.who === S.party[1].id);
  }
  tree(false);
  assert.ok(PAIRS.length);
});
test('two ability points can go into the same score by click, and each can be taken back', () => {
  for (const c of ALL) {
    const { S, G } = inTown([c], 8),
      m = S.party[0],
      row = () => {
        draw(G);
        find(q => q.score === 'str').fn();
        draw(G);
      },
      button = s => ui.hot.find(b => b.s?.includes(s));
    for (const k of ABILITIES) m.ab[k] = 15;
    Growth.openGrowth(S, m.id);
    draw(G);
    find(q => q.tree === 'scores').fn();
    row();
    row();
    assert.equal(m.ab.str, 16);
    apart();
    assert.ok(button('Raise to 17'), 'the second point can follow the first');
    button('Take the point back').fn();
    assert.deepEqual([m.ab.str, m.raise], [15, 2]);
    row();
    row();
    assert.deepEqual([m.ab.str, m.raise], [17, 0]);
    apart();
    row();
    assert.equal(m.ab.str, 17, 'one more click does not take it back');
    assert.ok(!button('Raise to'));
    button('Take the point back').fn();
    assert.deepEqual([m.ab.str, m.raise], [16, 1]);
    // At the highest score a point that is left cannot be used here, but the other can still be taken back.
    m.ab.str = RAISE_TO;
    draw(G);
    button('Take the point back').fn();
    assert.equal(m.ab.str, RAISE_TO - 1);
  }
  tree(false);
});
test('opposite faces of every die add up to one more than its sides', () => {
  for (const [n, L] of Object.entries(SOLIDS)) {
    assert.deepEqual(
      L.map(f => f.n).sort((a, b) => a - b),
      Array.from({ length: +n }, (_, i) => i + 1),
      `d${n} has every number once`,
    );
    if (n === '4') continue;
    for (const f of L) {
      const o = L.find(q => q.look.every((v, i) => Math.abs(v + f.look[i]) < 0.01));
      assert.equal(o && o.n + f.n, +n + 1, `d${n}: ${f.n}`);
    }
  }
});

test('a die at rest shows the rolled number most clearly, and other sides with it', async () => {
  const { lying } = await import('../pixel/solids.js');
  for (const sides of [4, 6, 8, 10, 12, 20])
    for (let n = 1; n <= sides; n++) {
      const { faces } = lying(n, sides),
        [first, second] = faces.toSorted((a, b) => b.look[2] - a.look[2]);
      assert.equal(first.n, n, `d${sides}`);
      assert.ok(second && first.look[2] > second.look[2] + 0.08, `d${sides}: ${n} is not mistaken for ${second?.n}`);
    }
});
test('F learns the talent that is pointed at, and an arrow key takes over from the pointer', () => {
  const { S, G } = inTown(['cleric'], 3),
    m = S.party[0];
  tree.open || tree(true);
  Growth.openGrowth(S, m.id);
  m.talents = [];
  m.points = 3;
  draw(G);
  const L = ui.hot.filter(b => b.tipKey?.talent && !Saga.why(m, b.tipKey.talent.t)),
    b = L.at(-1);
  assert.ok(L.length > 1);
  draw(G, b.x + 5, b.y + 5);
  key(G, 'f');
  assert.deepEqual(m.talents, [b.tipKey.talent.t]);
  Saga.unlearn(S, m.id, m.talents[0]);
  draw(G, b.x + 5, b.y + 5);
  key(G, 'ArrowLeft');
  draw(G, b.x + 5, b.y + 5);
  key(G, 'f');
  assert.ok(!m.talents.includes(b.tipKey.talent.t));
  tree(false);
});
test('no corner of a letter is cut, so that a D does not look like an O', async () => {
  const { finer } = await import('../pixel/shade.js'),
    D = ['ooo.', 'o..o', 'o..o', 'ooo.'];
  assert.equal(finer(D, 2, true)[0].slice(0, 2), 'oo');
  assert.equal(finer(D, 2)[0].slice(0, 2), '.o');
});
test('the page about a person can be opened with a key while a house is pointed at', async () => {
  const { openSheet, sheet } = await import('../pixel/character.js'),
    { S, G } = inTown(['mage']);
  openSheet(S.party[0].id);
  ui.tip = { place: 'inn' };
  ui.hot = [];
  drawSaga(G, 0);
  assert.ok(ui.hot.length > 5);
  sheet.id = null;
});
test('Page Down turns to somebody of another class while the pointer rests on a talent', () => {
  const { S, G } = inTown(['fighter', 'mage'], 3);
  for (const m of S.party) {
    m.points = 3;
    Saga.learn(S, m.id, m.cls === 'fighter' ? 'wall' : 'kindle');
  }
  Growth.openGrowth(S, S.party[0].id);
  draw(G);
  const b = ui.hot.find(q => q.tipKey?.talent?.t === 'cleave');
  assert.ok(b);
  draw(G, b.x + 2, b.y + 2);
  draw(G, b.x + 2, b.y + 2);
  const tip = ui.tip;
  assert.equal(tip.talent.t, 'cleave');
  key(G, 'PageDown');
  ui.tip = tip;
  ui.hot = [];
  assert.doesNotThrow(() => drawSaga(G, 0));
  assert.doesNotThrow(() => key(G, 'ArrowDown'));
  tree(false);
});
test('a six-sided die has as many spots as it counts, and the dice for the nerve tell what they have to beat before they lie still', async () => {
  const { FIRST, drawNerve } = await import('../pixel/die.js'),
    { SPOTS } = await import('../pixel/solids.js');
  for (let n = 1; n < 7; n++) assert.equal(new Set(SPOTS[n].map(String)).size, n);
  const who = ['Drowned Miner', 'Pale Chorister', 'Barrow Wight', 'Bonesetter', 'Grave Hound', 'Skeleton'].map((name, i) => ({
      name,
      nerve: i < 5 ? 5 + i : 0,
      of: 2,
      run: i < 1,
    })),
    e = { a: 2, b: 4, run: 2, stay: 10, who };
  const show = t => {
    words.length = over.length = 0;
    texts.clear();
    drawNerve(e, t, () => {});
    apart();
    return [...texts.keys()].join('\n');
  };
  const early = show(FIRST / 2),
    late = show(FIRST);
  assert.match(early, /Drowned Miner x2: run on 6 or more#/);
  assert.doesNotMatch(early, /Rolled|run away, and/);
  assert.match(late, /Rolled 6/);
  assert.match(late, /2 run away, and 10 stay/);
  assert.match(late, /Skeleton x2: never runs/);
});
