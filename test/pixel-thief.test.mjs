// The work of a thief: looking for hidden things, traps, locks, and the two screens that open for them.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Saga from '../pixel/saga.js';
import * as Thief from '../pixel/thief.js';
import * as M from '../pixel/market.js';
import { TRAPS, trapKind } from '../pixel/traps.js';
import { makeLock, tryLock, score, nextGuess, feelOf, noticeOf, disarmOf, TUMBLERS, TOP, TRIES, ROLLS } from '../pixel/locks.js';
import { SEED, rnd, game, guessFor } from './sim/games.mjs';

const words = [],
  over = [];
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
const { ui, dress, texts } = await import('../pixel/draw.js'),
  { drawSaga, sagaKey } = await import('../pixel/campaign.js'),
  { opt } = await import('../pixel/screens.js'),
  { motion } = await import('../pixel/motion.js'),
  { openedBy } = await import('../pixel/found.js'),
  { catches, boltAt } = await import('../pixel/tumblers.js'),
  Walk = await import('../pixel/walk.js');

const copy = q => JSON.parse(JSON.stringify(q));
/** A party in the halls of a level, and what the screens may ask of the game. */
function below(classes, depth = 1, seed = SEED) {
  const S = game(seed, classes);
  Saga.descend(S, depth);
  S.party.forEach(dress);
  const G = {
    S,
    back: 0,
    act: f => f(S) !== false,
    menu() {},
    party() {},
    character() {},
    go: s => {
      S.stage = s;
    },
    halls() {
      G.back++;
      Walk.enterWalk(S.levels[S.depth], S.pos, { thief: !!Thief.thiefOf(S) });
    },
  };
  return { S, G, L: S.levels[depth] };
}
const draw = G => {
  ui.now += 3000;
  ui.ptr = { x: -1, y: -1 };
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
const key = (G, k, more = {}) => sagaKey(G, { key: k, code: k, ...more });
/** A trap of the level. A few levels have no place for one, and get it at the start. */
const trapOf = L => {
  let t = L.things.find(q => q.k === 'trap');
  if (!t) L.things.push((t = { id: 'extra', k: 'trap', x: L.start.x, y: L.start.y, used: false, hidden: true, dmg: 4 }));
  return t;
};
/** Wins the vault of a level, as far as its chest is concerned, and opens the screen of the lock. */
function vault(classes, depth = 1, seed = SEED) {
  const q = below(classes, depth, seed),
    r = q.L.rooms.find(R => R.kind === 'vault');
  Saga.meetRoom(q.S, r.id, 0);
  q.S.talk = null;
  Saga.won(q.S, { heroes: [], units: [], potions: q.S.potions, round: 1 });
  q.S.offers = [{ k: 'gold', n: 1 }];
  Saga.take(q.S, 0);
  q.r = r;
  q.t = q.L.things.find(t => t.room === r.id);
  return q;
}

test('Mastermind feedback counts duplicates once and keeps positions secret', () => {
  assert.deepEqual(score([1, 1, 2, 3], [1, 2, 1, 1]), { right: 1, wrongPlace: 2 });
  assert.deepEqual(score([1, 1, 2], [2, 2, 2]), { right: 1, wrongPlace: 0 });
  assert.deepEqual(score([1, 2, 3], [3, 2, 1]), { right: 1, wrongPlace: 2 });
  const r = rnd(SEED),
    L = { ...makeLock(r, 'ossuary', 3), code: [1, 1, 2, 3] };
  assert.equal(tryLock(L, [1, 2], 0), null);
  assert.equal(tryLock(L, [1, 2, 1, 1], 0), 'go on');
  assert.deepEqual(L.log[0], { guess: [1, 2, 1, 1], right: 1, wrongPlace: 2 });
  assert.deepEqual(nextGuess(L), [1, 2, 1, 1]);
  assert.equal(tryLock(L, [1, 1, 2, 3], 0), 'open');
});

test('a lock jams after its limited guesses and a skilled thief gets extra guesses', () => {
  const r = rnd(SEED),
    L = { ...makeLock(r, 'undercroft', 1), code: [6, 6, 6] };
  for (let i = 1; i < TRIES; i++) assert.equal(tryLock(L, [1, 1, 1], 0), 'go on');
  assert.equal(tryLock(L, [1, 1, 1], 0), 'jam');
  assert.equal(tryLock(L, [6, 6, 6], 0), null);
  const E = { ...makeLock(r, 'undercroft', 1), code: [6, 6, 6] };
  for (let i = 1; i < TRIES + 2; i++) assert.equal(tryLock(E, [1, 1, 1], 80), 'go on');
  assert.equal(tryLock(E, [1, 1, 1], 80), 'jam');
});

test('locks use more positions deeper down and six symbols', () => {
  const r = rnd(SEED);
  assert.deepEqual(TUMBLERS, { undercroft: 3, ossuary: 4, foundry: 5 });
  for (const area of Object.keys(TUMBLERS)) {
    for (let i = 0; i < 100; i++) {
      const L = makeLock(r, area, 1);
      assert.equal(L.code.length, TUMBLERS[area]);
      assert.ok(L.code.every(q => q >= 1 && q <= TOP));
    }
  }
  for (const f of [feelOf, noticeOf, disarmOf]) for (let l = 1; l < 8; l++) assert.ok(f(l + 1) >= f(l) && f(l) > 35 && f(l + 1) <= 95);
  for (let l = 1; l < 9; l++) assert.equal(disarmOf(l) % 5, 0);
});

test('a thief has a few rolls for each hidden thing, more after a new level, and a find is announced once', () => {
  let found = 0;
  const N = 300;
  for (let i = 0; i < N; i++) {
    const { S, L } = below(['fighter', 'thief'], 1, SEED * 1000 + i),
      t = trapOf(L);
    let n = 0;
    while (Thief.seeks(S, [t]).length) {
      Thief.search(S, [t.id]);
      assert.ok(++n <= ROLLS);
    }
    if (t.found) {
      found++;
      assert.equal(S.stage, 'found');
      assert.equal(S.talk.found, t.id);
      Thief.leaveIt(S);
      S.party[1].level = 5;
      assert.deepEqual(Thief.seeks(S, [t]), [], 'never announced again');
      assert.ok(!t.used, 'it is still there');
    } else {
      assert.equal(n, ROLLS);
      const s = S.s;
      Thief.search(S, [t.id]);
      assert.equal(S.s, s, 'nothing more is rolled');
      S.party[1].level++;
      assert.equal(Thief.seeks(S, [t]).length, 1);
    }
  }
  assert.ok(found / N > 0.65 && found / N < 0.9, 'found ' + found / N);
  const { S, L } = below(['fighter', 'cleric']);
  assert.deepEqual(Thief.seeks(S, L.things), []);
  assert.equal(Thief.search(S, [trapOf(L).id]), false);
  for (const c of ['fighter+thief', 'cleric+thief', 'thief+mage']) {
    const q = below(['mage', c]);
    assert.equal(Thief.thiefOf(q.S), q.S.party[1], c);
  }
});

test('disarming a trap is one roll of the die: it pays, or it goes off in the hands of the thief', () => {
  const seen = {},
    worth = new Set();
  for (let i = 0; i < 60 || (i < 600 && !(seen.true && seen.false && seen.best)); i++) {
    const { S, L } = below(['fighter', 'thief'], 1, SEED * 500 + i),
      t = trapOf(L);
    t.found = true;
    assert.ok(Saga.meet(S, t.id, true));
    assert.equal(S.stage, 'found');
    assert.ok(!t.used, 'looking at it does not set it off');
    const gold = S.gold,
      hp = S.party[1].hp;
    assert.ok(Thief.disarm(S));
    assert.equal(Thief.disarm(S), false, 'once');
    assert.ok(t.used);
    const { ok, roll } = S.talk;
    assert.equal(ok, roll.n >= roll.need);
    seen[ok] = 1;
    if (roll.n === 20) seen.best = 1;
    assert.equal(!!roll.bonus, roll.n === 20, 'a natural 20 brings its bonus here as well');
    assert.equal(S.gold, gold, 'there is no gold in a trap');
    assert.equal(M.partsOf(S).length, ok ? 1 : 0);
    if (ok) {
      const [{ k, n }] = S.parts;
      worth.add(n);
      assert.equal(k, trapKind(S, t));
      assert.ok(n >= 4 && n <= 12, 'worth ' + n);
      assert.match(S.talk.said, new RegExp(`trap parts: ${TRAPS[k].loot}\\. Pell will pay ${n} gold`));
    }
    assert.equal(S.party[1].hp < hp, !ok);
    assert.ok(S.party[1].hp >= 1);
    Thief.leaveIt(S);
    assert.equal(S.stage, 'walk');
  }
  assert.ok(seen.true && seen.false && seen.best);
  assert.ok(worth.size > 3, 'the value is not always the same');
  const { S, L } = below(['thief']),
    t = trapOf(L);
  t.found = true;
  Saga.meet(S, t.id);
  assert.ok(t.used);
  assert.equal(S.stage, 'found', 'walking into a wire that is known still sets it off');
  assert.match(S.talk.said, /walks into a wire/);
  Thief.leaveIt(S);
  assert.equal(S.stage, 'walk');
});

/** A trap of this kind, found by moving it about until its place gives it that kind. */
const ofKind = (S, t, kind) => {
  for (t.x = 1; trapKind(S, t) !== kind; t.x++) assert.ok(t.x < 200);
  return t;
};

test('there are four kinds of trap, all about as common, and each says what it did', () => {
  const n = {};
  for (let i = 0; i < 2000; i++) {
    const k = trapKind({ seed: SEED * 31 + i, depth: 1 + (i % 9) }, { x: 5 + (i % 37), y: 3 + (i % 23) });
    n[k] = (n[k] || 0) + 1;
  }
  assert.deepEqual(Object.keys(n).sort(), Object.keys(TRAPS).sort());
  for (const k in n) assert.ok(n[k] > 400 && n[k] < 600, k + ' ' + n[k]);
  for (const kind of Object.keys(TRAPS)) {
    const { S, G, L } = below(['fighter', 'thief', 'mage', 'cleric']),
      t = ofKind(S, trapOf(L), kind);
    t.dmg = 7;
    const hp = S.party.map(m => m.hp);
    S.party.forEach(m => {
      m.name = 'Andromolighto';
    });
    Saga.meet(S, t.id);
    assert.ok(S.talk.said.includes(TRAPS[kind].hit('Andromolighto', 7)));
    assert.equal(hp.reduce((a, b) => a + b) - S.party.reduce((a, m) => a + m.hp, 0), 7, 'one person, as much as the trap does');
    const who = S.party.findIndex(m => m.id === S.talk.who),
      step = ms => {
        ui.now += ms;
        ui.hot = [];
        words.length = over.length = 0;
        texts.clear();
        drawSaga(G, 0);
        apart();
        return [...texts.keys()].join('\n');
      };
    const T = step(0);
    assert.doesNotMatch(T, /Continue|loses/);
    assert.ok(T.includes(`${hp[who]}/`), 'nobody is hurt before it hits');
    step(300);
    assert.ok(step(200).includes(`${hp[who] - 7}/`));
    assert.ok(key(G, 'f'));
    assert.equal(S.stage, 'found', 'a key while it goes off only shows the end');
    assert.match(step(10), /Continue/);
    S.party.forEach(m => {
      m.hp = 1;
    });
    assert.equal(Saga.load(JSON.stringify(S)).talk.said, S.talk.said);
    assert.ok(key(G, 'f'));
    assert.equal(S.stage, 'walk');
    t.used = false;
    t.found = true;
    Saga.meet(S, t.id, true);
    assert.ok(draw(G).includes(TRAPS[kind].sign), 'a thief sees what it is');
    apart();
  }
});

test('the chest of a vault is locked, holds what the fight no longer pays, and can be broken by anybody', () => {
  for (const depth of [1, 3, 5]) {
    const a = vault(['thief', 'fighter'], depth),
      { S, t, L, r } = a;
    assert.ok(t.gold > 0 && t.potions === 1 && !t.used);
    assert.match(S.says, /locked/);
    assert.equal(r.floor.props[[t.x - r.x, t.y - r.y]], 'chest');
    let g = S.gold,
      p = S.potions;
    Saga.meet(S, t.id, true);
    assert.equal(S.stage, 'lock');
    assert.ok(Thief.pick(S, [...t.lock.code]));
    assert.ok(t.used);
    assert.equal(S.gold - g, t.gold);
    assert.equal(S.potions, p + 1);
    assert.equal(S.stage, 'walk', 'the chest is looked into in the halls');
    assert.match(S.says, /The chest holds .* gold pieces.*experience/);
    assert.equal(Thief.force(S), false);
    assert.equal(Thief.pick(S, t.lock.code), false);
    assert.equal(Saga.meet(S, t.id, true), false);
    const b = vault(['cleric', 'fighter'], depth);
    g = b.S.gold;
    p = b.S.potions;
    Saga.meet(b.S, b.t.id, true);
    assert.equal(Thief.pick(b.S, [...b.t.lock.code]), false, 'nobody can pick it');
    const hp = b.S.party.map(m => m.hp);
    b.t.lock.trap = 5;
    assert.ok(Thief.force(b.S));
    assert.equal(b.S.gold - g, Math.ceil(b.t.gold / 2));
    assert.equal(b.S.potions, p);
    assert.equal(b.S.party.filter((m, i) => m.hp < hp[i]).length, 1, 'the needle');
    assert.ok(L.rooms.includes(r));
  }
  const { S, t } = vault(['thief']);
  Saga.meet(S, t.id, true);
  const bad = t.lock.code.map(n => (n % TOP) + 1);
  t.lock.trap = 4;
  const hp = S.party[0].hp;
  for (let i = 0; t.lock.left; i++) assert.ok(i < 200 && Thief.pick(S, bad));
  assert.match(S.talk.note, /jammed.*needle/);
  assert.equal(S.party[0].hp, Math.max(1, hp - 4));
  assert.equal(Thief.pick(S, t.lock.code), false);
  assert.ok(!t.used);
  Thief.leaveIt(S);
  Saga.meet(S, t.id, true);
  assert.ok(Thief.force(S));
  assert.doesNotMatch(S.says, /needle/, 'it strikes once');
});

test('the chest of a vault can be reached and opened in every level, and looks shut until then', () => {
  for (let s = 0; s < 8; s++)
    for (let d = 1; d <= 6; d++) {
      const { S, L, t, r } = vault(['thief'], d, SEED * 40 + s),
        D = Walk.dress(L);
      r.cleared = true;
      for (const o of D.doors) o.open = 1;
      const at = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]
        .map(([a, b]) => [t.x + a, t.y + b])
        .filter(([x, y]) => !D.block[y * L.w + x] && Walk.route(D, L.start.x + 0.5, L.start.y + 0.5, x + 0.5, y + 0.5));
      assert.ok(at.length, `${s}/${d}`);
      const got = [];
      const [x, y] = at[0];
      Walk.enterWalk(L, { x: x + 0.5, y: y + 0.5, a: Math.atan2(t.y - y, t.x - x) }, { thief: true });
      Walk.updateWalk(16, {});
      Walk.walkKey({ code: 'KeyF' }, true);
      Walk.updateWalk(16, { thing: (q, hand) => got.push([q.id, hand]) });
      assert.deepEqual(got, [[t.id, true]]);
      void S;
    }
});

test('games saved before there were locks load, and so does one saved while either screen is open', () => {
  const { S, L } = below(['thief', 'fighter']),
    old = copy(S);
  for (const R of old.levels[1].rooms) if (R.kind === 'vault') R.cleared = true;
  const T = Saga.load(JSON.stringify(old));
  assert.ok(!T.levels[1].things.some(t => t.lock && t.room), 'an emptied vault stays empty');
  Walk.enterWalk(T.levels[1]);
  Walk.paint();
  const t = trapOf(L);
  t.found = true;
  Saga.meet(S, t.id, true);
  let U = Saga.load(JSON.stringify(S));
  assert.equal(U.stage, 'found');
  assert.ok(Thief.disarm(U));
  const v = vault(['thief']);
  Saga.meet(v.S, v.t.id, true);
  Thief.pick(
    v.S,
    v.t.lock.code.map(n => (n % TOP) + 1),
  );
  U = Saga.load(JSON.stringify(v.S));
  assert.equal(U.stage, 'lock');
  assert.equal(Thief.subject(U).lock.log.length, 1);
  assert.equal(Thief.subject(U).lock.log.length, 1);
  assert.ok(Thief.pick(U, v.t.lock.code));
  U = copy(v.S);
  U.talk = { lock: 'gone' };
  assert.equal(Saga.load(JSON.stringify(U)).stage, 'walk');
});

test('the screen of a find: F disarms, Esc leaves, and neither Space nor a held key does anything', () => {
  const was = opt.dice;
  try {
    opt.dice = false;
    const open = () => {
      const q = below(['fighter', 'thief']),
        t = trapOf(q.L);
      t.found = true;
      q.S.talk = { found: t.id, who: q.S.party[1].id };
      q.S.stage = 'found';
      q.t = t;
      draw(q.G);
      apart();
      return q;
    };
    let q = open();
    assert.ok(!key(q.G, ' '));
    assert.ok(key(q.G, 'f', { repeat: true }));
    assert.ok(!key(q.G, 'w'));
    assert.equal(q.S.stage, 'found');
    assert.ok(!q.t.used);
    assert.ok(key(q.G, 'Escape'));
    assert.equal(q.S.stage, 'walk');
    assert.ok(!q.t.used);
    assert.equal(q.G.back, 1);
    for (const k of ['f', 'Enter']) {
      q = open();
      assert.ok(key(q.G, k));
      assert.ok(q.t.used);
      draw(q.G);
      assert.match(draw(q.G), /Continue/);
      apart();
      assert.ok(key(q.G, k, { repeat: true }));
      assert.equal(q.S.stage, 'found');
      assert.ok(key(q.G, k));
      assert.equal(q.S.stage, 'walk');
    }
    q = open();
    const [go, no] = ui.hot.filter(b => b.w === 128);
    no.fn();
    assert.equal(q.S.stage, 'walk');
    q = open();
    ui.hot.filter(b => b.w === 128)[0].fn();
    assert.ok(q.t.used);
    void go;
    q = open();
    q.t.used = true;
    Object.assign(q.S.talk, {
      ok: true,
      said: 'The wire goes slack, and nothing happens, which is the point. The party takes the trap parts: the spring and the hooks. Pell will pay 18 gold pieces for them.',
      roll: {
        n: 20,
        need: 5,
        bonus: ['The next fight begins with Bless.', '+100 experience', 'Andromolight reaches level 4.', 'Corvinian reaches level 4.'],
      },
    });
    draw(q.G);
    apart();
    opt.dice = true;
    q = open();
    const gold = q.S.gold;
    key(q.G, 'f');
    assert.ok(q.S.talk.roll);
    // A 20 is announced in words of its own.
    q.S.talk.roll.n = Math.min(19, q.S.talk.roll.n);
    ui.hot = [];
    texts.clear();
    ui.now += 100;
    drawSaga(q.G, 0);
    const T = [...texts.keys()].join();
    assert.match(T, /rolls/);
    assert.doesNotMatch(T, /enough|[Nn]eeded|goes slack|snaps/);
    void gold;
    assert.ok(key(q.G, 'f'));
    texts.clear();
    drawSaga(q.G, 0);
    assert.match([...texts.keys()].join(), /Needed/, 'a key while it tumbles only brings it to rest');
    ui.now += 60000;
    assert.match(draw(q.G), /Needed/, 'and it lies there for as long as anybody likes');
    assert.ok(key(q.G, 'f'));
    draw(q.G);
    assert.match(draw(q.G), /Continue/);
    apart();
    assert.equal(q.S.stage, 'found', 'the key that ends the roll does not leave as well');
  } finally {
    opt.dice = was;
  }
});

test('the lock can be worked with keys or with the pointer alone, and what is known can be read', () => {
  for (const depth of [1, 3, 5])
    for (const mouse of [false, true]) {
      const { S, G, t } = vault(['fighter', 'thief'], depth);
      Saga.meet(S, t.id, true);
      t.lock.code = t.lock.code.map((_, i) => 2 + (i % 4));
      const n = t.lock.code.length;
      draw(G);
      apart();
      if (depth === 1) assert.match(draw(G).replace(/#\w+\n/g, ' '), /7 guesses left before the lock jams/);
      if (mouse)
        t.lock.code.forEach((c, i) => {
          for (let k = 1; k < c; k++) {
            draw(G);
            ui.hot.filter(b => b.w === 36 && b.h === 14 && b.y === 50)[i].fn();
          }
        });
      else {
        assert.ok(key(G, 'w', { repeat: true }));
        key(G, 'ArrowUp');
        key(G, 'ArrowDown');
        for (const c of t.lock.code) assert.ok(key(G, String(c)));
      }
      if (mouse) {
        draw(G);
        ui.hot.find(b => b.w === 140).fn();
      } else {
        assert.ok(!key(G, ' '));
        assert.ok(key(G, 'f', { repeat: true }));
        assert.ok(!t.used);
        assert.ok(key(G, 'f'));
      }
      assert.ok(!t.used, 'the lock is watched while it opens');
      draw(G);
      assert.ok(t.used, `${n} tumblers, ${mouse ? 'pointer' : 'keys'}`);
      assert.equal(S.stage, 'walk');
      assert.match(S.says, /The chest holds/);
      assert.equal(G.back, 1);
    }
  const { S, G, t } = vault(['thief'], 5);
  Saga.meet(S, t.id, true);
  t.lock.code = [6, 6, 6, 6, 6];
  t.lock.trap = 5;
  for (let i = 0; t.lock.left; i++) {
    assert.ok(i < 200);
    draw(G);
    apart();
    Thief.pick(S, [1, 2, 3, 4, 5]);
  }
  assert.match(draw(G), /jammed/);
  apart();
  assert.ok(key(G, 'f'));
  assert.ok(!t.used);
  assert.ok(key(G, 'x'));
  assert.ok(t.used);
  const w = vault(['mage', 'fighter']);
  Saga.meet(w.S, w.t.id, true);
  assert.match(draw(w.G), /Nobody in the party/);
  apart();
  assert.ok(key(w.G, 'f'));
  assert.ok(!w.t.used, 'F does not break anything');
  ui.hot.filter(b => b.w === 140)[0].fn();
  assert.ok(w.t.used);
});

test('a solved lock is seen to open: a dial with each note, and then the bar', () => {
  for (const n of [3, 4, 5]) {
    const at = catches(n);
    assert.equal(openedBy(n, 0).lit, 0);
    at.forEach((q, i) => assert.equal(openedBy(n, q + 0.001).lit, i + 1));
    assert.equal(openedBy(n, at[n - 1] + 0.05).back, 0, 'the bar waits for the last dial');
    assert.equal(openedBy(n, boltAt(n)).back, 1, 'it is back when its blow is heard');
    assert.ok(!openedBy(n, boltAt(n) + 0.3).over && openedBy(n, boltAt(n) + 1).over);
  }
  for (const hidden of [false, true]) {
    const solve = () => {
      const { S, G, t } = vault(['thief', 'fighter']);
      Saga.meet(S, t.id, true);
      if (hidden) t.k = 'secret';
      draw(G);
      for (const c of t.lock.code) key(G, String(c));
      key(G, 'f');
      return { S, G, t };
    };
    let { S, G, t } = solve();
    const code = t.lock.code,
      shows = ms => {
        ui.now += ms - 3000;
        return draw(G);
      };
    assert.match(shows(100), /The code is right/);
    assert.match(shows(boltAt(code.length) * 1000), /The lock is open/);
    apart();
    assert.ok(key(G, 'f', { repeat: true }), 'a key that is still held does not end it');
    assert.equal(S.stage, 'lock');
    draw(G);
    assert.equal(S.stage, hidden ? 'found' : 'walk');
    if (hidden) assert.match(draw(G), /has picked the lock/);
    // A key or a click does not wait for it.
    ({ S, G, t } = solve());
    assert.ok(key(G, 'Enter'));
    assert.equal(S.stage, hidden ? 'found' : 'walk');
    ({ S, G, t } = solve());
    shows(50);
    ui.hot[0].fn();
    assert.equal(S.stage, hidden ? 'found' : 'walk');
  }
});

test('a careful player opens most locks, and a lock deep down is harder without skill', () => {
  const r = rnd(SEED + 5),
    odds = (area, level) => {
      let n = 0;
      for (let i = 0; i < 150; i++) {
        const L = makeLock(r, area, 1);
        let how;
        do how = tryLock(L, guessFor(L), feelOf(level));
        while (how === 'go on');
        n += how === 'open';
      }
      return n / 150;
    };
  const all = [odds('undercroft', 1), odds('ossuary', 4), odds('foundry', 6), odds('foundry', 1)];
  if (process.env.ODDS) console.log(all);
  assert.ok(all[0] > 0.85 && all[1] > 0.85 && all[2] > 0.7, String(all));
  assert.ok(all[3] < all[2], String(all));
});

test('nine guesses fit on the screen, and tries from an older saved game are counted as well', () => {
  const { S, G, t } = vault(['thief'], 5);
  Saga.meet(S, t.id, true);
  t.lock.code = [6, 6, 6, 6, 6];
  t.lock.log = Array.from({ length: 9 }, (_, i) => ({ guess: [1, 1, 1, 1 + (i % 5), 6] }));
  t.lock.left = 1;
  assert.doesNotMatch(draw(G), /undefined/);
  apart();
});

test('every try that a lock allows has a numbered row, before the first guess as well as after it', () => {
  const { S, G, t } = vault(['fighter', 'thief'], 5);
  Saga.meet(S, t.id, true);
  t.lock.code = [6, 6, 6, 6, 6];
  const rows = () => {
    draw(G);
    apart();
    return words.filter(q => q[0] >= 306 && q[0] <= 310 && q[1] >= 50 && q[1] < 142).length;
  };
  assert.equal(rows(), TRIES);
  assert.ok(Thief.pick(S, [1, 2, 3, 4, 5]));
  assert.equal(rows(), TRIES);
  t.lock.log = [];
  t.lock.left = TRIES;
  S.party[1].level = 7;
  assert.equal(rows(), TRIES + 2, 'the extra tries of a skilled thief are there from the start');
});

test('without a thief there is no list of tries, and what breaking the lock costs is said', () => {
  const { S, G, t } = vault(['fighter'], 5);
  Saga.meet(S, t.id, true);
  const T = draw(G);
  apart();
  assert.match(T, /Nobody in the party knows how to pick a lock/);
  assert.match(T, /It can be broken open, but half of the gold/);
  assert.doesNotMatch(T, /Misplaced|Tries|guess/);
});

test('a guess shows whole-code feedback without revealing positions', () => {
  const { S, G, t } = vault(['fighter', 'thief'], 3);
  Saga.meet(S, t.id, true);
  t.lock.code = [1, 1, 5, 6];
  draw(G);
  assert.ok(key(G, 'f'));
  assert.deepEqual(t.lock.log[0].guess, [1, 1, 1, 1]);
  assert.deepEqual({ right: t.lock.log[0].right, wrongPlace: t.lock.log[0].wrongPlace }, { right: 2, wrongPlace: 0 });
  assert.match(draw(G), /2 right: .*correct dial/);
  assert.match(draw(G), /0 misplaced: .*another dial/);
  apart();
  assert.equal(ui.hot.filter(b => b.w === 36 && b.h === 14).length, 8, 'all dials remain editable');
  assert.ok(key(G, 'f'));
  assert.equal(t.lock.log.length, 1, 'a repeated guess costs nothing');
  assert.match(draw(G).replace(/#\w+\n/g, ' '), /already tried/);
  apart();
  key(G, 'ArrowRight');
  key(G, 'ArrowRight');
  key(G, '5');
  key(G, '6');
  assert.ok(key(G, 'f'));
  draw(G);
  assert.ok(t.used);
});

test('right and misplaced are explained before the first guess and after it, also on a lock with a needle', () => {
  const { S, G, t } = vault(['fighter', 'thief'], 5);
  Saga.meet(S, t.id, true);
  t.lock.code = [6, 6, 6, 6, 6];
  for (const trap of [0, 4]) {
    t.lock.trap = trap;
    t.lock.log = [];
    for (const q of [/Right: .*correct dial/, /1 right: .*correct dial/]) {
      const T = draw(G);
      apart();
      assert.match(T, q);
      assert.match(T, /isplaced: .*another dial/);
      assert.equal(/It strikes if the lock jams or is broken/.test(T), !!trap, 'nothing is cut off');
      Thief.pick(S, [1, 2, 3, 4, 6]);
    }
  }
});

test('breaking a lock that can still be picked is asked for twice, and anything else done in between takes it back', () => {
  const { S, G, t } = vault(['fighter', 'thief'], 5);
  Saga.meet(S, t.id, true);
  draw(G);
  for (const k of ['w', 'ArrowRight', '3', 'Escape']) {
    assert.ok(key(G, 'x'));
    assert.ok(!t.used, k);
    assert.match(draw(G), /Break it open, and lose half of the gold/);
    apart();
    key(G, k);
    if (k === 'Escape') Saga.meet(S, t.id, true);
    assert.doesNotMatch(draw(G), /Yes, break it/, k);
  }
  key(G, 'x');
  assert.ok(key(G, 'x', { repeat: true }));
  assert.ok(!t.used, 'a key that is held down');
  key(G, 'x');
  assert.ok(t.used);
  assert.equal(S.stage, 'walk');
  assert.match(S.says, /breaks the lid.*Half|breaks the lid.*half/);
});

test('each step of the work on a lock has a sound of its own', async () => {
  const { SFX } = await import('../pixel/sound.js'),
    names = ['dial', 'rattle', 'unlock', 'jam', 'heal', 'die', 'knock'],
    was = Object.fromEntries(names.map(k => [k, SFX[k]])),
    heard = [];
  for (const k of names) SFX[k] = () => heard.push(k);
  try {
    for (const opens of [true, false]) {
      const { S, G, t } = vault(['fighter', 'thief'], 1);
      Saga.meet(S, t.id, true);
      t.lock.code = [2, 2, 2];
      draw(G);
      heard.length = 0;
      key(G, 'w');
      assert.deepEqual(heard, ['dial']);
      if (opens) {
        key(G, 'ArrowRight');
        key(G, '2');
        key(G, '2');
        heard.length = 0;
        key(G, 'f');
      } else {
        // Wrong guesses rattle until the lock jams.
        for (let i = 0; t.lock.left; i++) {
          assert.ok(i < 200);
          t.lock.log.length = 0;
          draw(G);
          heard.length = 0;
          key(G, 'f');
          if (t.lock.left) assert.deepEqual(heard, ['rattle']);
        }
      }
      assert.deepEqual(heard, [opens ? 'unlock' : 'jam']);
    }
  } finally {
    Object.assign(SFX, was);
  }
});

test('a dial moves on with each click of its ratchet, and stands on the new number after the third', () => {
  const { S, G, t } = vault(['fighter', 'thief'], 1);
  Saga.meet(S, t.id, true);
  draw(G);
  // The dials may still stand where another test has left them.
  key(G, '1');
  key(G, 'ArrowLeft');
  draw(G);
  const shown = ms => {
    ui.now += ms;
    ui.hot = [];
    ui.words = [];
    drawSaga(G, 0);
    const L = ui.words.filter(q => q.x < 120 && q.h === 27).map(q => [q.s, q.y]);
    ui.words = null;
    return L;
  };
  key(G, 'ArrowUp');
  const steps = [shown(0), shown(55), shown(60)];
  assert.deepEqual(
    steps.map(L => L.map(q => q[0]).join()),
    ['1,2', '1,2', '2'],
  );
  assert.equal(steps[1][0][1] - steps[0][0][1], 11, 'one notch');
  assert.equal(steps[2][0][1], 77);
  motion.on = false;
  try {
    key(G, 'ArrowUp');
    assert.deepEqual(shown(0), [['3', 77]], 'without motion it is there at once');
  } finally {
    motion.on = true;
  }
});

test('a lock that jams shows the last try, and every word about the needle', () => {
  const { S, G, t } = vault(['fighter', 'thief'], 5);
  S.party[1].name = 'Andromolight';
  Saga.meet(S, t.id, true);
  t.lock.code = [6, 6, 6, 6, 6];
  t.lock.trap = 7;
  for (let i = 0; t.lock.left > 1; i++) assert.ok(i < 200 && Thief.pick(S, [1, 1, 1, 1, 1]));
  assert.match(draw(G), /1 guess left/);
  apart();
  for (let i = 0; t.lock.left; i++) assert.ok(i < 200 && Thief.pick(S, [2, 3, 4, 5, 1]));
  const T = draw(G);
  apart();
  assert.match(T.replace(/#\w+\n/g, ' '), /Andromolight loses 7 hit points\./);
  assert.match(T.replace(/#\w+\n/g, ' ').replace(/\s+/g, ' '), /every potion inside is lost\./, 'the price of breaking it fits below');
  assert.equal(ui.hot.filter(b => b.w === 36).length, 0);
  assert.deepEqual(nextGuess(t.lock), [2, 3, 4, 5, 1]);
});

/** A level with a hidden door that is locked, or one that is not. */
function hiding(classes, locked, depth = 1) {
  for (let i = 0; i < 60; i++) {
    const q = below(classes, depth, SEED * 700 + i),
      t = q.L.things.find(o => o.k === 'secret' && !!o.lock === locked);
    if (t) return { ...q, t, c: q.L.things.find(o => o.behind === t.id) };
  }
  assert.fail('no such door');
}
const find = (S, t) => {
  for (let i = 0; !t.found; i++) {
    assert.ok(i < 400);
    t.sought = 0;
    Thief.search(S, [t.id]);
  }
};
const wayTo = (L, t) => {
  const D = Walk.dress(L);
  for (const o of D.doors) if (!o.thing) o.open = 1;
  return [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].some(([a, b]) => !D.block[(t.y + b) * L.w + t.x + a] && Walk.route(D, L.start.x + 0.5, L.start.y + 0.5, t.x + a + 0.5, t.y + b + 0.5));
};

test('a hidden door is found, then its lock is picked if it has one, and only then it is opened', () => {
  for (const depth of [1, 3, 5])
    for (const locked of [false, true]) {
      const { S, L, t, c } = hiding(['fighter', 'thief'], locked, depth);
      assert.equal(L.cells[t.y][t.x], '#');
      assert.ok(!wayTo(L, c));
      assert.equal(Saga.meet(S, t.id, true), false, 'nobody can use what is not known');
      const torches = JSON.stringify(Walk.dress(L).lamps.filter(q => q.kind !== 'door'));
      find(S, t);
      assert.equal(S.stage, 'found');
      assert.equal(L.cells[t.y][t.x], '+');
      assert.equal(
        JSON.stringify(
          Walk.dress(L)
            .lamps.filter(q => q.kind !== 'door')
            .map(({ ...q }) => q),
        ),
        torches,
        'nothing else moves',
      );
      assert.ok(!wayTo(L, c), 'finding it does not open it');
      assert.ok(!t.used);
      assert.deepEqual(Thief.seeks(S, [t]), []);
      const U = Saga.load(JSON.stringify(S));
      assert.equal(U.stage, 'found');
      assert.equal(U.levels[depth].cells[t.y][t.x], '+');
      if (!locked) {
        assert.equal(Thief.toLock(S), false);
        Thief.leaveIt(S);
        assert.ok(!t.used, 'a door that was left alone stays shut');
        assert.equal(Saga.meet(S, t.id), true, 'and is opened in the halls');
        assert.equal(S.stage, 'walk');
        assert.ok(wayTo(L, c));
        assert.ok(Thief.openDoor(U));
        assert.equal(U.stage, 'walk');
        assert.ok(U.levels[depth].things.find(o => o.id === t.id).used, 'or on the screen');
        continue;
      }
      assert.equal(Thief.openDoor(S), false, 'not while it is locked');
      Thief.leaveIt(S);
      assert.ok(Saga.meet(S, t.id, true));
      assert.equal(S.stage, 'lock');
      const gold = S.gold;
      assert.ok(Thief.pick(S, [...t.lock.code]));
      assert.equal(S.gold, gold, 'a door holds nothing');
      assert.ok(!wayTo(L, c), 'picking the lock does not open the door');
      const V = Saga.load(JSON.stringify(S));
      assert.equal(V.stage, 'found');
      assert.match(V.talk.picked, /experience/);
      assert.ok(Thief.openDoor(S));
      assert.equal(S.stage, 'walk');
      assert.ok(wayTo(L, c));
    }
  const { S, L, t, c } = hiding(['fighter', 'thief'], true);
  find(S, t);
  assert.ok(Thief.toLock(S));
  t.lock.trap = 0;
  const hp = S.party[0].hp + S.party[1].hp;
  assert.ok(Thief.force(S));
  assert.equal(S.party[0].hp + S.party[1].hp, hp - Thief.bruise(S));
  assert.ok(wayTo(L, c));
  assert.ok(!c.used, 'the chest is not harmed');
});

test('a chest behind a hidden door gives its find even when it is broken, and never the same one twice', () => {
  let some = 0;
  for (let i = 0; i < 40; i++) {
    const { S, L } = below(['fighter', 'thief'], 1, SEED * 900 + i),
      c = L.things.find(o => o.behind && o.find);
    if (!c) continue;
    some++;
    const prize = c.find,
      has = () => S.party.flatMap(m => [...m.finds, ...(m.pack || [])]).filter(k => k === prize).length;
    assert.ok(!L.rooms.some(R => R.find === prize));
    assert.equal(has(), 0);
    Saga.meet(S, c.id, true);
    assert.ok(Thief.force(S));
    assert.ok(has() >= 1);
    assert.match(S.says, /healing|gold pieces and/);
    assert.match(S.says, /\((a magic|magic|worn|held) ?.*\)/, 'and says what kind of thing it is');
    const n = has();
    c.used = false;
    Saga.meet(S, c.id, true);
    Thief.force(S);
    assert.equal(has(), n);
  }
  assert.ok(some > 5);
});

test('the halls ask about a hidden door from the square before it, and show nothing of it until it is found', () => {
  const { S, L, t } = hiding(['fighter', 'thief'], true),
    asked = new Set(),
    hooks = {
      search: T => {
        for (const q of T) asked.add(q.id ?? q);
      },
    };
  const [x, y] = t.out;
  Walk.enterWalk(L, { x: x + 0.5, y: y + 0.5, a: Math.atan2(t.y - y, t.x - x) }, { thief: true });
  Walk.updateWalk(16, hooks);
  assert.ok(asked.has(t.id));
  const got = [];
  Walk.walkKey({ code: 'KeyF' }, true);
  Walk.updateWalk(16, { thing: (q, hand) => got.push([q.id, hand]) });
  assert.ok(!got.some(q => q[0] === t.id));
  Walk.paint();
  find(S, t);
  Thief.leaveIt(S);
  Walk.enterWalk(L, { x: x + 0.5, y: y + 0.5, a: Math.atan2(t.y - y, t.x - x) }, { thief: true });
  Walk.updateWalk(16, {});
  Walk.paint();
  Walk.walkKey({ code: 'KeyF' }, true);
  Walk.updateWalk(16, { thing: (q, hand) => got.push([q.id, hand]) });
  assert.ok(
    got.some(q => q[0] === t.id && q[1]),
    'F opens the lock',
  );
});

test('a hidden door is found from right beside it, and the party then stands before it', () => {
  const { S, L, t } = hiding(['fighter', 'thief'], false),
    [x, y] = t.out,
    D = Walk.dress(L);
  let near = 0,
    far = 0;
  for (let Y = 0; Y < L.h; Y++)
    for (let X = 0; X < L.w; X++) {
      const n = Math.abs(X - x) + Math.abs(Y - y);
      if (n > 4 || D.block[Y * L.w + X] || D.roomAt[Y * L.w + X] >= 0 || D.doorAt[Y * L.w + X] >= 0) continue;
      let asked = false;
      Walk.enterWalk(L, { x: X + 0.5, y: Y + 0.5, a: 0 }, { thief: true });
      Walk.updateWalk(16, { search: T => void (asked ||= T.some(q => q.id === t.id)) });
      if (n > 1) {
        assert.ok(!asked, `from ${n} squares away`);
        far++;
      } else near += asked;
    }
  assert.ok(near > 1 && far > 0, `${near} ${far}`);
  S.pos = { x: x + 1.5, y: y + 0.5, a: 0 };
  find(S, t);
  assert.deepEqual([S.pos.x, S.pos.y], [x + 0.5, y + 0.5]);
  assert.ok(Math.abs(Math.cos(S.pos.a) - (t.x - x)) < 1e-9 && Math.abs(Math.sin(S.pos.a) - (t.y - y)) < 1e-9, 'and looks at it');
});

test('whatever a thief notices in the halls is announced with a sound of its own', async () => {
  const { SFX } = await import('../pixel/sound.js'),
    was = { notice: SFX.notice, knock: SFX.knock },
    heard = [];
  for (const k in was) SFX[k] = () => heard.push(k);
  try {
    const { S, G, t } = hiding(['fighter', 'thief'], true),
      [x, y] = t.out;
    for (let i = 0; S.stage === 'walk'; i++) {
      assert.ok(i < 200);
      t.sought = 0;
      S.pos = { x: x + 0.5, y: y + 0.5, a: Math.atan2(t.y - y, t.x - x) };
      G.halls();
      draw(G);
    }
    assert.equal(S.stage, 'found');
    assert.deepEqual(heard, ['notice']);
  } finally {
    Object.assign(SFX, was);
  }
});

test('a find is first shown in the halls, with who has found it, and only then its screen opens', () => {
  for (const still of [false, true])
    for (const [secret, end] of [
      [true, 'wait'],
      [true, 'f'],
      [true, 'Escape'],
      [true, 'click'],
      [false, 'wait'],
      [false, 'f'],
    ]) {
      motion.on = !still;
      const { S, G, L, t } = secret ? hiding(['fighter', 'thief'], false) : { ...below(['fighter', 'thief']) },
        T = t || trapOf(L),
        // A square from which the thief notices it, looking the other way.
        D = Walk.dress(L),
        [x, y] = secret
          ? T.out
          : [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ]
              .map(([a, b]) => [T.x + a, T.y + b])
              .find(([a, b]) => !D.block[b * L.w + a] && D.doorAt[b * L.w + a] < 0),
        to = Math.atan2(T.y - y, T.x - x);
      for (let i = 0; S.stage === 'walk'; i++) {
        assert.ok(i < 400);
        for (const q of L.things) q.sought = q === T ? 0 : 99;
        for (const q of L.things) if (q !== T) q.by = 99;
        S.pos = { x: x + 0.5, y: y + 0.5, a: to + 2 };
        G.halls();
        ui.now += 3000;
        ui.hot = [];
        drawSaga(G, 0.016);
      }
      const thief = S.party[1],
        frame = ms => {
          ui.now += ms;
          ui.hot = [];
          words.length = over.length = 0;
          texts.clear();
          drawSaga(G, 0.016);
          return [...texts.keys()].join('\n');
        },
        off = () => Math.abs(Math.cos(Walk.walkPos().a - to) - 1);
      assert.equal(S.talk.found, T.id);
      if (still) assert.ok(off() < 1e-3, 'without motion the party looks at it at once');
      else assert.ok(off() > 0.5, 'the party still has to turn');
      const s = frame(500);
      assert.ok(off() < 1e-3, 'it has turned to the find');
      assert.ok(s.includes(`${thief.name} notices something.`), s);
      assert.match(s, secret ? /There is a hidden door here\./ : /There is a trap here\./);
      assert.doesNotMatch(s, /Leave it/);
      apart();
      assert.ok(!key(G, 'w'));
      key(G, 'f', { repeat: true });
      assert.doesNotMatch(frame(16), /Leave it/, 'a key that is still held does not end it');
      if (end === 'click') ui.hot.at(-1).fn();
      else if (end !== 'wait') key(G, end);
      assert.equal(S.stage, 'found', 'nothing is done to the find yet');
      assert.ok(!T.used);
      assert.match(frame(end === 'wait' ? 3000 : 16), /Leave it/);
      key(G, 'Escape');
      assert.equal(S.stage, 'walk');
      if (secret) continue;
      Saga.meet(S, T.id, true);
      assert.match(frame(16), /Leave it/, 'a trap that is looked at again has its screen at once');
    }
  motion.on = true;
});

test('the screens of a hidden door, with keys and with the pointer alone', () => {
  for (const mouse of [false, true]) {
    const a = hiding(['fighter', 'thief'], false);
    find(a.S, a.t);
    assert.match(draw(a.G), /A hidden door/);
    apart();
    assert.ok(!key(a.G, ' '));
    key(a.G, 'f', { repeat: true });
    assert.equal(a.S.stage, 'found');
    draw(a.G);
    if (mouse) ui.hot.filter(b => b.w === 128)[0].fn();
    else key(a.G, 'f');
    assert.equal(a.S.stage, 'walk');
    assert.ok(a.t.used);
    const l = hiding(['fighter', 'thief'], false);
    find(l.S, l.t);
    draw(l.G);
    if (mouse) ui.hot.filter(b => b.w === 128)[1].fn();
    else key(l.G, 'Escape');
    assert.equal(l.S.stage, 'walk');
    assert.ok(!l.t.used);
    const p = hiding(['fighter', 'thief'], true);
    find(p.S, p.t);
    Thief.toLock(p.S);
    const code = p.t.lock.code;
    p.t.lock.code = code.map(() => 1);
    draw(p.G);
    if (mouse) ui.hot.filter(q => q.w === 140)[0].fn();
    else key(p.G, 'f');
    draw(p.G);
    assert.match(draw(p.G), /has picked the lock\. The door is still shut/);
    apart();
    assert.ok(!p.t.used);
    if (mouse) ui.hot.filter(b => b.w === 128)[0].fn();
    else key(p.G, 'f');
    assert.equal(p.S.stage, 'walk');
    assert.ok(p.t.used);
    const b = hiding(['fighter', 'thief'], true, 5);
    find(b.S, b.t);
    assert.match(draw(b.G), /It is locked/);
    apart();
    if (mouse) ui.hot.filter(q => q.w === 128)[0].fn();
    else key(b.G, 'f');
    assert.equal(b.S.stage, 'lock');
    assert.match(draw(b.G), /A locked door/);
    apart();
    assert.doesNotMatch(draw(b.G), /chest|gold/);
    for (let i = 0; i < 2; i++) {
      assert.ok(!b.t.used, 'asked first');
      if (mouse) {
        draw(b.G);
        ui.hot.filter(q => q.w === 140)[1].fn();
      } else key(b.G, 'x');
      if (!i) {
        assert.match(draw(b.G), /Yes, break it/);
        apart();
      }
    }
    assert.ok(b.t.used);
    assert.match(draw(b.G), /breaks the door in/);
    apart();
    key(b.G, 'f');
    assert.equal(b.S.stage, 'walk');
    const c = hiding(['fighter', 'thief'], true);
    find(c.S, c.t);
    draw(c.G);
    if (mouse) ui.hot.filter(q => q.w === 128)[1].fn();
    else key(c.G, 'Escape');
    assert.equal(c.S.stage, 'walk');
    assert.ok(!c.t.used);
  }
});
