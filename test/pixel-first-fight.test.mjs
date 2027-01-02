// What makes a fight easier to follow: the help in the first one, taking back a step, the box about an enemy, the record, the menu over the game,
// and playing with the keys alone. All of it goes through the real screen, with a stand-in that keeps where words were drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
const on = {},
  listen = (t, f) => {
    (on[t] ||= []).push(f);
  };
let words = [],
  shifts = [],
  next = null,
  t = 1000;
const sheet = main => {
  const pen = new Proxy(
    {},
    {
      get: (o, k) =>
        k in o
          ? o[k]
          : k === 'getImageData' || k === 'createImageData'
            ? (...a) => ({ data: new Uint8ClampedArray(a.at(-2) * a.at(-1) * 4) })
            : k === 'drawImage'
              ? (s, x, y, w) => {
                  if (main && s?.height === 18) words.push([x, y, w ?? s.width / 2]);
                }
              : // What a page covers is not read any more.
                k === 'fillRect'
                ? (x, y, w, h) => {
                    if (main && w >= 480 && h >= 270) words = [];
                  }
                : k === 'translate'
                  ? (...a) => {
                      if (main) shifts.push(a);
                    }
                  : () => ({ addColorStop() {} }),
      set: (o, k, v) => {
        o[k] = v;
        return true;
      },
    },
  );
  return {
    width: 480,
    height: 270,
    style: {},
    getContext: () => pen,
    addEventListener: listen,
    setPointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 270 }),
  };
};
const saved = {},
  main = sheet(true);
Object.assign(globalThis, {
  document: { getElementById: () => main, createElement: () => sheet(false), addEventListener: listen, hidden: false },
  matchMedia: () => ({ matches: false }),
  addEventListener: listen,
  requestAnimationFrame: f => {
    next = f;
  },
  innerWidth: 960,
  innerHeight: 540,
  devicePixelRatio: 1,
  window: globalThis,
  ImageData: class {
    constructor(w, h) {
      this.data = new Uint8ClampedArray(w * h * 4);
      this.width = w;
      this.height = h;
    }
  },
  localStorage: {
    getItem: k => saved[k] ?? null,
    setItem: (k, v) => {
      saved[k] = v;
    },
    removeItem: k => {
      delete saved[k];
    },
  },
});
const { ABIL } = await import('../pixel/rules.js'),
  { Fight } = await import('./pixel-four.mjs'),
  { ui, tw, wrap } = await import('../pixel/draw.js'),
  { opt } = await import('../pixel/screens.js'),
  { FOES, ABOUT } = await import('../pixel/foes.js');
const Saga = await import('../pixel/saga.js'),
  Help = await import('../pixel/help.js'),
  Pause = await import('../pixel/pause.js'),
  Log = await import('../pixel/log.js');
const Undo = await import('../pixel/undo.js'),
  Threat = await import('../pixel/threat.js'),
  Who = await import('../pixel/whois.js'),
  { motion } = await import('../pixel/motion.js');
const { game } = await import('./sim/games.mjs');
await import('../pixel/view.js');
const B = globalThis.bell;

const frame = async (n = 1, ms = 50) => {
  for (let i = 0; i < n; i++) {
    const f = next;
    words = [];
    shifts = [];
    f((t += ms));
    await new Promise(r => setImmediate(r));
  }
};
const key = (k, repeat = false, type = 'keydown') => {
  for (const f of on[type]) f({ key: k, code: k, repeat, preventDefault() {} });
};
const rest = async () => {
  await frame(2);
  for (let i = 0; i < 900 && B.busy; i++) {
    await frame();
    if (i % 40 === 39) {
      key('Enter');
      key('Enter', false, 'keyup');
    }
  }
  assert.ok(!B.busy);
  await frame(2);
};
const press = async k => {
  key(k);
  key(k, false, 'keyup');
  await rest();
};
const point = (type, x, y) => {
  for (const f of on[type]) f({ type, clientX: x, clientY: y, pointerType: 'mouse', button: 0, pointerId: 1, preventDefault() {} });
};
const click = async (x, y) => {
  point('pointermove', x, y);
  await frame();
  point('pointerdown', x, y);
  point('pointerup', x, y);
  await rest();
};
const tile = (x, y) => click(...B.spot(x, y)),
  find = tip => ui.hot.findLast(b => b.tipKey?.[tip]),
  push = async b => {
    assert.ok(b, 'there is such a button');
    await click(b.x + 5, b.y + 5);
  };

/** A real fight on the first level with nobody hurt, an empty room, and one skeleton far away. */
const fight = async ({ goal = 'slay', fights = 0, grim = false, edit } = {}) => {
  const S = game(1, ['fighter', 'thief', 'cleric', 'mage'], 100);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  S.tally.fights = fights;
  S.grim = grim;
  const f = Saga.battle(S);
  f.units = f.units.filter(u => u.side === 'hero');
  f.props = {};
  f.surf = {};
  f.h = f.h.map(r => r.map(() => 0));
  f.goal = goal;
  f.bell = { x: 10, y: 0 };
  f.side = 'hero';
  f.heroes.forEach((h, i) => {
    h.x = 0;
    h.y = i * 2;
    h.acted = h.passed = false;
    h.left = h.mv;
  });
  f.foe('skel', 10, 9).asleep = 99;
  edit?.(f, S);
  f.take();
  S.stage = 'fight';
  S.fight = f.toJSON();
  Pause.goOn();
  B.game.start(S.party[0]);
  B.game.act(q => {
    Object.assign(q, S);
  });
  B.game.resume();
  ui.ptr = { x: -1, y: -1 };
  await rest();
  /* until the banner has gone */ await frame(80);
  return B.F;
};
const fresh = () => {
  opt.help = true;
  opt.helped = false;
};
const helpShown = () => !!find('hide');

test('the help follows what the player does, and points out one thing at a time', () => {
  const u = { name: 'Wren', left: 5 },
    foe = {},
    F = { side: 'hero', waiting: [u], goal: 'seal', seal: 3 },
    say = (done, near = null, more = {}) => Help.lineFor({ ...F, ...more }, u, { done, near })?.k;
  assert.equal(say({}), 'walk');
  assert.equal(say({ walk: 1 }), 'far');
  assert.equal(say({ walk: 1 }, foe), 'hit');
  assert.equal(say({ walk: 1, hit: 1 }), 'both');
  assert.equal(say({ walk: 1, hit: 1, both: 1 }), 'goal');
  assert.equal(say({ walk: 1, hit: 1, both: 1, goal: 1 }), undefined);
  assert.equal(say({}, null, { waiting: [] }), 'round');
  assert.equal(say({ round: 1 }, null, { waiting: [] }), undefined);
  assert.equal(say({}, null, { side: 'foe' }), undefined);
  assert.equal(say({}, null, { over: 'won' }), undefined);
  assert.match(
    Help.lineFor({ ...F, goal: 'something new' }, u, { done: { walk: 1, hit: 1, both: 1 } }).t,
    /upper right/,
    'a goal that nobody has written a line for',
  );
});
test('the help sends nobody past a bell that can be struck, or away from the hourglass', async () => {
  const u = { name: 'Wren', left: 5, x: 3, y: 3 },
    F = { side: 'hero', waiting: [u, {}], goal: 'seal', seal: 3, bell: { x: 4, y: 4 } },
    say = (more, o = {}) => Help.lineFor({ ...F, ...more }, u, { done: { walk: 1, goal: 1 }, ...o });
  assert.equal(say({}).k, 'far');
  assert.match(say({}).t, /next in the party/);
  assert.doesNotMatch(say({ waiting: [u] }).t, /next in the party/, 'there is nobody after the last');
  assert.deepEqual([say({}, { task: F.bell }).k, say({}, { task: F.bell }).at], ['goal', F.bell]);
  assert.match(say({ goal: 'glass' }).t, /good place to stay/);
  assert.equal(say({ goal: 'glass', bell: { x: 9, y: 9 } }).k, 'far');
  assert.equal(say({}, { near: {}, task: F.bell }).k, 'hit', 'an enemy comes first');
  assert.match(say({}, { near: {}, keys: true, key: '2' }).t, /Press 2/);
  // On the screen: beside the bell, and with the keys until the pointer moves.
  fresh();
  await fight({
    goal: 'seal',
    edit: f => {
      f.seal = 3;
      f.bell = { x: 3, y: 0 };
      f.props['3,0'] = 'bell';
    },
  });
  const said = s => {
    const w = Help.lineBox(s).L.map(l => tw(l) + 1);
    assert.ok(Help.lineBox(s).x >= 92, `clear of "(L)og": ${s}`);
    return w.every(n => words.some(q => q[1] >= 26 && q[1] <= 50 && Math.abs(q[2] - n) < 1));
  };
  await tile(2, B.sel.y);
  assert.ok(said(Help.lineFor(B.F, B.sel, { done: { walk: 1 }, task: B.F.bell }).t));
  await press('s');
  await press('Escape');
  assert.ok(said(Help.lineFor(B.F, B.sel, { done: { walk: 1 }, task: B.F.bell, keys: true }).t));
  point('pointermove', 1, 1);
  await frame(2);
  assert.ok(said(Help.lineFor(B.F, B.sel, { done: { walk: 1 }, task: B.F.bell }).t));
});
test('the button for potions opens a shelf when there is more than one kind', async () => {
  const start = async brews => {
    await fight();
    const u = B.sel;
    u.goods = { potion: 1, ...brews };
    return { u, key: String(u.bar.indexOf('potion') + 1), on: () => ui.hot.filter(b => b.tipKey?.taken).map(b => b.tipKey.ab) };
  };
  let { u, key: k, on: shown } = await start({});
  await press(k);
  assert.deepEqual(shown(), [], 'one kind needs no shelf');
  await press('Escape');
  ({ u, key: k, on: shown } = await start({ speed: 1, antidote: 2 }));
  await press(k);
  assert.deepEqual(shown(), ['potion', 'speed', 'antidote']);
  await press('Escape');
  assert.deepEqual(shown(), []);
  await press(k);
  await press('2');
  assert.deepEqual(shown(), []);
  await tile(u.x, u.y);
  assert.deepEqual(B.F.unit(u.id).goods, { potion: 1, antidote: 2 });
  assert.ok(B.F.unit(u.id).quick || B.F.unit(u.id).extra);
  // With no healing potion left the others can still be reached, by a click as well.
  delete B.F.unit(u.id).goods.potion;
  await push(ui.hot.findLast(b => b.tipKey?.ab === 'potion'));
  assert.deepEqual(
    shown(),
    ['potion', 'speed', 'antidote'].filter(q => q !== 'speed'),
  );
  await push(ui.hot.findLast(b => b.tipKey?.taken && b.tipKey.ab === 'antidote'));
  await tile(B.sel.x, B.sel.y);
  assert.deepEqual(B.F.unit(u.id).goods, { antidote: 1 });
});
test('a chosen bottle can be handed over instead, with a click or with P, also after the action', async () => {
  await fight();
  const u = B.sel,
    v = B.F.heroes.find(h => h !== u),
    k = String(u.bar.indexOf('potion') + 1),
    other = () => ui.hot.findLast(b => b.tipKey?.other);
  Object.assign(v, { x: u.x + 1, y: u.y, hp: v.max });
  B.F.props = {};
  B.F.h = B.F.h.map(r => r.map(() => 0));
  u.goods = { potion: 2 };
  delete v.goods;
  await frame(2);
  assert.ok(!other());
  await press(k);
  assert.equal(other().tipKey.ab, 'give_potion');
  await push(other());
  assert.equal(B.ab, 'give_potion');
  await press('p');
  assert.equal(B.ab, 'potion');
  await press('p');
  await press(k);
  assert.ok(!B.ab, 'chosen again, it is put away');
  await press(k);
  await press('p');
  await tile(v.x, v.y);
  assert.deepEqual([B.F.unit(u.id).goods, B.F.unit(v.id).goods, B.F.unit(u.id).acted], [{ potion: 1 }, { potion: 1 }, false]);
  Object.assign(B.F.unit(u.id), { handed: 0, acted: true });
  await frame(2);
  await press(k);
  assert.equal(B.ab, 'give_potion', 'after the action only this is left');
  assert.ok(!other());
});
test('every line of the help has two lines at most, and stands between "Log" and the goal', () => {
  const u = { name: 'Wilhelmina', left: 5 };
  for (const goal of ['seal', 'slay', 'prior', 'candles', 'glass', 'hold'])
    for (const seal of [1, 3])
      for (const keys of [false, true])
        for (const near of [null, {}])
          for (const ab of [null, ...Object.keys(ABIL)])
            for (const task of [null, { x: 1, y: 1 }])
              for (const waiting of [[], [u], [u, {}]]) {
                for (const done of [{}, { walk: 1 }, { walk: 1, hit: 1 }, { walk: 1, hit: 1, both: 1 }]) {
                  const l = Help.lineFor(
                    { side: 'hero', goal, seal, waiting, bell: { x: 0, y: 0 } },
                    { ...u, x: 0, y: 1 },
                    { done, near, task: ['seal', 'candles'].includes(goal) ? task : null, keys, ab },
                  );
                  if (!l) continue;
                  const b = Help.lineBox(l.t);
                  assert.ok(b.L.length <= 2, l.t);
                  assert.ok(b.x >= 92 && b.x + b.w <= 414 && b.y >= 24 && b.y + b.h <= 56, l.t);
                }
              }
});
test('nothing about an enemy lies under the dice for who moves first', async () => {
  fresh();
  await fight();
  opt.rolls = true;
  const S = B.S;
  S.stage = 'prep';
  S.fight = null;
  S.levels[1].rooms.find(q => q.id === S.enc.room).cleared = false;
  B.game.resume();
  await frame(3);
  key('f');
  key('f', false, 'keyup');
  const on = () => ui.hot.some(b => b.w === 110 && b.y === 168);
  for (let i = 0; i < 200 && !on(); i++) await frame();
  assert.ok(on(), 'the dice are shown');
  const foe = B.F.units.find(u => u.side === 'foe');
  point('pointermove', ...B.spot(foe.x, foe.y));
  await frame(2);
  assert.ok(on());
  assert.ok(!words.some(q => q[0] === 10 && q[1] > 60 && q[1] < 205));
  await press('f');
  assert.ok(!on());
  for (let i = 0; i < 60; i++) await frame();
  point('pointermove', ...B.spot(foe.x, foe.y));
  await frame(2);
  assert.ok(
    words.some(q => q[0] === 10 && q[1] > 60 && q[1] < 205),
    'and it is there afterwards',
  );
});
test('a crowd at the top covers neither the name of the room nor the goal, and the help covers no warning', async () => {
  for (const n of [2, 9, 15]) {
    fresh();
    await fight({
      goal: 'glass',
      edit: f => {
        f.seal = 4;
        f.bell = { x: 3, y: 0 };
        f.props['3,0'] = 'glass';
        for (let i = 1; i < n; i++) f.foe('skel', 4 + (i % 6), 5 + Math.floor(i / 6)).asleep = 99;
      },
    });
    const L = ui.hot.filter(b => b.tipKey?.foe);
    assert.equal(L.length, n);
    for (const b of L)
      for (const [x, y, w] of words.filter(q => q[1] < 24))
        assert.ok(x + w <= b.x + 1 || x >= b.x + b.w - 1, `${n} enemies: ${b.x} lies on a word at ${x},${y}`);
    L.slice(1).forEach((b, i) => assert.ok(b.x - L[i].x >= 10));
    assert.ok(helpShown());
    const h = find('hide');
    assert.ok(h.y >= 37, 'below "Nobody stands beside it"');
  }
});
test('the first fight has the help, clicks go through it, and "Hide help" ends it for good', async () => {
  fresh();
  await fight();
  assert.ok(helpShown());
  assert.ok(!B.S.help?.walk);
  const h = B.sel,
    y = h.y;
  await tile(2, y);
  assert.equal(h.x, 2);
  assert.ok(B.S.help.walk, 'the first line is done');
  const b = find('hide');
  ui.hot.forEach(q =>
    assert.ok(q === b || q.x >= b.x + b.w || q.x + q.w <= b.x || q.y >= b.y + b.h || q.y + q.h <= b.y, 'nothing lies under the button'),
  );
  await push(b);
  assert.ok(!helpShown());
  assert.equal(JSON.parse(saved['ninthbell.pixel.opt']).help, false);
  await fight();
  assert.ok(!helpShown(), 'also in another game');
});
test('nobody who has won a fight sees the help, until they ask for it', async () => {
  fresh();
  await fight({ fights: 3 });
  assert.ok(!helpShown());
  await press('Escape');
  assert.equal(Pause.paused(), 'menu');
  for (let i = 0; i < 3; i++) await press('ArrowDown');
  await press('Enter');
  assert.equal(Pause.paused(), 'how');
  await push(ui.hot.find(b => b.s === 'Fights'));
  const wide = ui.hot.find(b => b.w === 180);
  await push(wide);
  assert.ok(Help.helping(B.S));
  await press('Escape');
  assert.equal(Pause.paused(), '');
  assert.ok(helpShown());
  opt.helped = true;
  await fight();
  assert.ok(!helpShown(), 'a second game does not explain it again');
  fresh();
});

test('a step that nothing came of can be taken back, with the button and with Z', async () => {
  for (const how of [() => push(find('back')), () => press('z')]) {
    await fight();
    const h = B.sel,
      y = h.y,
      left = h.left,
      dice = B.F.s;
    assert.ok(!find('back'));
    await tile(3, y);
    assert.equal(h.x, 3);
    assert.ok(find('back'));
    await how();
    assert.deepEqual([h.x, h.y, h.left, B.F.s, B.sel.id], [0, y, left, dice, h.id]);
    assert.ok(!find('back'), 'only once');
    await press('z');
    assert.equal(h.x, 0);
    assert.equal(Fight.from(B.S.fight).unit(h.id).x, 0, 'and it is saved');
  }
});
test('nothing can be taken back after an action, another turn, or a step with a consequence', async () => {
  const F = await fight(),
    h = B.sel;
  await tile(2, h.y);
  assert.ok(find('back'));
  await press(' ');
  assert.ok(!find('back'));
  await press('z');
  assert.equal(F.unit(h.id).x, 2);
  const g = await fight(),
    w = B.sel;
  await tile(2, w.y);
  await press('g');
  await press('g');
  assert.ok(g.unit(w.id).acted);
  assert.ok(!find('back'));
  const f = Fight.from(B.S.fight),
    u = f.heroes[1];
  u.left = 5;
  u.acted = false;
  f.surf['2,2'] = { k: 'fire', t: 9 };
  f.take();
  const was = Undo.before(f);
  f.move(u, 4, u.y);
  // The path may lead round the fire, so the step is also made right into it.
  const into = Fight.from(JSON.parse(was)),
    v = into.unit(u.id),
    old = Undo.before(into);
  into.move(v, 2, 2);
  assert.equal(Undo.stepOf(old, into, v.id), null, 'whoever was burned stays burned');
  assert.equal(Undo.stepOf(Undo.before(f), f, u.id) && u.x, u.x, 'the fight itself is not changed by asking');
  const c = Fight.from(JSON.parse(was)),
    q = Undo.before(c),
    a = c.unit(u.id);
  c.move(a, 1, a.y);
  c.s++;
  assert.equal(Undo.stepOf(q, c, a.id), null, 'a die was rolled');
});

test('the box about an enemy says all it can do, and always fits', () => {
  const f = new Fight({ seed: 3 }),
    all = ['Asleep', 'Held in a web', 'Knocked down', 'Challenged', 'Slowed'];
  f.units = f.units.filter(u => u.side === 'hero');
  for (const kind of Object.keys(FOES)) {
    f.units = f.units.filter(u => u.side === 'hero');
    const u = f.foe(kind, 5, 5),
      L = Who.linesOf(f, u, { hp: u.max, tags: all, wide: 122 }),
      b = Who.placeOf(u, L);
    assert.ok(b.y >= 0 && b.y + b.h <= 206, kind);
    for (const [s, , r] of L) assert.ok(tw(s) + (r ? tw(r) + 4 : 0) <= 122, `${kind}: ${s} ${r || ''}`);
    const said = L.map(l => l[0]).join(' ');
    for (const s of all) assert.ok(said.includes(s), kind + ' ' + s);
    if (ABOUT[kind]) assert.ok(said.includes(wrap(ABOUT[kind], 122)[0]));
    const [lo, hi] = Threat.blowsOf(u).match(/\d+/g).map(Number);
    assert.deepEqual([lo, hi], [u.dmg[0] + u.dmg[2], u.dmg[0] * u.dmg[1] + u.dmg[2]]);
    assert.equal(/twice|times/.test(Threat.blowsOf(u)), (u.swings || 1) > 1, kind);
    const under = Who.placeOf(u, L, [60, 150]);
    assert.ok(under.x > 300, 'it makes room for the enemy itself');
  }
  assert.ok(
    Who.linesOf(f, { ...f.foes[0], kind: 'new', name: 'Somebody' }, { hp: 1, tags: [], wide: 122 }).length >= 4,
    'an enemy without a text',
  );
});
test('the box about somebody of the party ends with what a click does', () => {
  const f = new Fight({ seed: 3 }),
    u = f.heroes[0],
    o = { hp: 0, tags: ['Blessed'], hint: 'Click to read more', wide: 102 };
  assert.equal(Who.linesOf(f, u, o).at(-1)[0], 'Click to read more');
  u.down = true;
  assert.deepEqual(
    Who.linesOf(f, u, o).map(l => l[0]),
    [u.name, 'Blessed', 'Down', 'Click to read more'],
  );
});
test('the squares an enemy can strike are those it could really reach, and none while it sleeps', () => {
  const f = new Fight({ seed: 3 });
  f.units = f.units.filter(u => u.side === 'hero');
  f.props = {};
  f.surf = {};
  f.h = f.h.map(r => r.map(() => 0));
  f.heroes.forEach((h, i) => {
    h.x = 0;
    h.y = i;
  });
  const u = f.foe('skel', 8, 8),
    Z = Threat.dangerOf(f, u),
    has = (L, x, y) => L.some(p => p[0] === x && p[1] === y);
  u.left = u.mv;
  assert.ok(has(Z.hit, 8 - u.mv - 1, 8) || u.mv >= 8);
  assert.ok(!has(Z.walk, 8 - u.mv - 1, 8));
  assert.ok(!has(Z.hit, 8 - u.mv - 2, 8));
  u.slowed = 1;
  assert.ok(Threat.dangerOf(f, u).walk.length < Z.walk.length);
  u.asleep = 2;
  assert.deepEqual(Threat.dangerOf(f, u), { walk: [], hit: [] });
  const bow = f.foe('archer', 5, 5),
    A = Threat.dangerOf(f, bow);
  assert.ok(A.hit.length > A.walk.length);
  f.props['4,5'] = 'pillar';
  assert.ok(!Threat.dangerOf(f, bow).hit.some(([x, y]) => x === 4 && y === 5), 'nobody stands in a pillar');
});

test('the enemies move faster while Space or the pointer is held, but not for a mere click or without the focus', async () => {
  const long = async hold => {
    await fight({
      edit: f => {
        f.foes[0].asleep = 0;
        f.foes[0].mv = 4;
        for (const h of f.heroes) h.passed = true;
      },
    });
    opt.speed = 0;
    if (hold === 'mouse') point('pointermove', 240, 240);
    key(' ');
    await frame();
    if (!hold || hold === 'blur' || hold === 'mouse') key(' ', false, 'keyup');
    if (hold === 'mouse') point('pointerdown', 240, 240);
    if (hold === 'blur') {
      key(' ');
      for (const f of on.blur) f({});
    }
    let n = 0;
    while (B.busy && n < 900) {
      await frame();
      n++;
    }
    key(' ', false, 'keyup');
    point('pointerup', 240, 240);
    return n;
  };
  const slow = await long(null);
  assert.ok(slow > 20, String(slow));
  for (const how of ['key', 'mouse']) {
    const n = await long(how);
    assert.ok(n < slow * 0.75, `${how}: ${n} of ${slow}`);
  }
  assert.ok((await long('blur')) > slow * 0.85, 'a window that lost the focus holds nothing');
});
test('the record tells what was seen, by rounds, and every page fits', async () => {
  await fight({
    edit: f => {
      f.foes[0].asleep = 0;
      f.foes[0].x = 1;
      f.foes[0].y = 0;
      f.heroes.forEach(h => {
        h.hp = h.max = 900;
      });
    },
  });
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9 && B.F.round < r + 2; i++) await press(' ');
  const all = Log.rounds(B.game.log, B.F);
  assert.ok(all.length >= 3);
  assert.ok(all.every((q, i) => !i || q.r > all[i - 1].r));
  const said = all.flatMap(q => q.L.map(l => l[0]));
  assert.ok(
    said.some(s => /^Skeleton (hits|misses) /.test(s)),
    said.join('\n'),
  );
  assert.ok(
    said.every(s => !/undefined|NaN|\.\./.test(s)),
    said.join('\n'),
  );
  await press('l');
  assert.equal(Pause.paused(), 'log');
  await press('ArrowLeft');
  assert.equal(Pause.paused(), 'log');
  await press('l');
  assert.equal(Pause.paused(), '');
});
test('the record of whole fights never says anything broken, and is as wide as its columns', () => {
  const odd = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const f = new Fight({ seed, depth: 1 + (seed % 6) }),
      log = Log.newLog();
    let n = 0;
    const play = () => {
      for (const e of f.take()) Log.write(log, f, e);
    };
    play();
    while (!f.over && n++ < 60) {
      for (const h of [...f.waiting]) {
        if (f.over || h.acted) continue;
        const foe = f.foes[0];
        if (!foe) break;
        for (const ab of h.bar) {
          const D = f.forecast(h, ab, foe.x, foe.y);
          if (D?.ok) {
            Log.begins(log, h, ab);
            f.use(h, ab, foe.x, foe.y);
            play();
            break;
          }
        }
      }
      for (const h of f.heroes) if (!f.over && f.side === 'hero') f.pass(h);
      play();
    }
    assert.ok(log.L.length > 8, 'something happened');
    for (const q of Log.rounds(log, f)) for (const [s] of q.L) if (/undefined|NaN|null|\.\.|  /.test(s)) odd.add(s);
    for (const p of Pause.leaves(log, f)) {
      assert.ok(p.L.length <= 32);
      for (const l of p.L) assert.ok(tw(l.s) + l.in <= 222, l.s);
    }
  }
  assert.deepEqual([...odd], []);
});

test('the menu lies over the game, which stands still, and everything on it fits', async () => {
  await fight();
  await press('Escape');
  assert.equal(Pause.paused(), 'menu');
  const h = B.sel,
    round = B.F.round;
  await press(' ');
  assert.equal(Pause.paused(), '', 'Space chooses "Resume"');
  assert.equal(B.F.round, round);
  assert.ok(!h.passed);
  for (const [down, what] of [
    [1, 'save'],
    [2, 'load'],
    [3, 'how'],
    [4, 'settings'],
    [5, 'help'],
    [6, 'log'],
    [7, 'yield'],
  ]) {
    await press('Escape');
    for (let i = 0; i < down; i++) await press('ArrowDown');
    await press('Enter');
    assert.equal(Pause.paused(), what);
    words = [];
    await frame();
    if (what !== 'yield') {
      const L = words.filter(q => q[1] > 24);
      L.forEach(([x, y, w], i) => {
        assert.ok(x >= 0 && x + w <= 481 && y <= 261, what);
        L.slice(i + 1).forEach(([a, b, v]) =>
          assert.ok(Math.abs(y - b) >= 9 || x + w <= a + 1 || a + v <= x + 1, `${what}: words overlap at ${x},${y} and ${a},${b}`),
        );
      });
    }
    await press('Escape');
    assert.equal(Pause.paused(), '');
  }
});
test('"Give up" asks first, and leads to the defeat, which the keys answer', async () => {
  await fight();
  const ask = async () => {
    await press('Escape');
    for (let i = 0; i < 7; i++) await press('ArrowDown');
    await press('Enter');
    assert.equal(Pause.paused(), 'yield');
  };
  await ask();
  await press('Enter');
  assert.equal(B.S.stage, 'fight', 'Enter does not give up');
  await press('Escape');
  assert.equal(B.S.stage, 'fight');
  await ask();
  await press('y');
  assert.equal(B.S.stage, 'lost');
  assert.equal(B.S.fight, null);
  words = [];
  await frame();
  for (const [x, y, w] of words) assert.ok(x >= 8 && x + w <= 472, `words at ${x},${y} leave the screen`);
  await press('f');
  assert.equal(B.S.stage, 'lost', 'a key that was still meant for the fight');
  await frame(20);
  await press('f');
  assert.equal(B.S.stage, 'prep');
  await fight();
  await ask();
  await press('y');
  await frame(20);
  const gold = B.S.gold;
  await press('h');
  assert.equal(B.S.stage, 'town');
  assert.equal(B.S.gold, gold >> 1);
});
test('a fight can be played with the keys alone', async () => {
  await fight({
    edit: f => {
      f.foes[0].x = 3;
      f.foes[0].y = 3;
      f.foes[0].hp = 999;
    },
  });
  const h = B.sel,
    foe = B.F.foes[0];
  h.y === 0 || (await press('Tab'));
  const u = B.sel,
    y = u.y;
  await press('Enter');
  assert.deepEqual([u.x, u.y, u.passed], [0, y, false], 'the first Enter only shows where the choice begins');
  await press('d');
  await press('d');
  assert.equal(u.x, 0);
  await press('Enter');
  assert.equal(u.x, 2);
  await press('z');
  assert.equal(u.x, 0);
  while (B.sel.kind !== 'mage' && B.sel.bar.length < 8) await press('Tab');
  const m = B.sel;
  await press('1');
  await press('ArrowRight');
  await press('Enter');
  assert.ok(m.acted || m.x !== 0 || foe.hp < 999, 'the chosen enemy was attacked');
  await press('s');
  await press('Escape');
  assert.equal(Pause.paused(), '', 'Escape first puts the choice away');
  await press('Escape');
  assert.equal(Pause.paused(), 'menu');
  await press('Escape');
});
test('why something cannot be done, and who is in the way of it, stay inside the panel at the right', async () => {
  const at = async (x, y) => {
      point('pointermove', ...B.spot(x, y));
      await frame();
      ui.words = [];
      await frame();
      const L = ui.words;
      ui.words = null;
      for (const q of L) assert.ok(q.x >= 0 && q.x + q.w <= 480, `"${q.s}" from ${q.x} to ${q.x + q.w}`);
      return L.map(q => q.s).join(' ');
    },
    choose = async (cls, ab) => {
      while (B.sel.cls !== cls) await press('Tab');
      await press(String(B.sel.bar.indexOf(ab) + 1));
    },
    f = await fight({
      edit: q => {
        const c = q.heroes.find(h => h.cls === 'cleric'),
          m = q.heroes.find(h => h.cls === 'mage');
        [c.x, c.y, m.x, m.y] = [8, 3, 5, 3];
        c.bar[1] = 'unseen';
        m.bar[1] = 'fireball';
        m.uses.fireball = c.uses.unseen = 2;
        c.name = 'Andromolight';
        [q.foes[0].x, q.foes[0].y] = [9, 3];
      },
    }),
    [foe] = f.foes;
  await choose('cleric', 'unseen');
  assert.match(await at(foe.x, foe.y), /Pick an ally or yourself/);
  await press('Escape');
  await choose('mage', 'fireball');
  assert.match(await at(foe.x, foe.y), /Hits Andromolight!|Andromolight will burn!/);
  await press('Escape');
});
test('with "Shaking and flashing" off the picture never moves', async () => {
  const { quake, HITS } = await import('../pixel/sprung.js'),
    falls = () => [...Array(20)].some((_, i) => quake('stones', HITS + i * 20).some(Boolean)),
    moves = async () => {
      await fight({
        edit: f => {
          f.foes[0].asleep = 0;
          f.foes[0].x = 1;
          f.foes[0].y = 0;
          f.foes[0].hit = 99;
          f.foes[0].dmg = [9, 9, 9];
          f.heroes.forEach(h => {
            h.hp = h.max = 900;
            h.passed = true;
          });
        },
      });
      key(' ');
      key(' ', false, 'keyup');
      let n = 0;
      for (let i = 0; i < 200 && B.busy; i++) {
        await frame();
        n += shifts.filter(([x, y]) => x && Math.hypot(x, y) < 12).length;
      }
      await rest();
      return n;
    };
  try {
    motion.on = true;
    let a = 0;
    /* a blow can miss */ for (let i = 0; i < 6 && !a; i++) a = await moves();
    assert.ok(a > 0, 'it shakes');
    assert.ok(falls());
    motion.on = false;
    assert.ok(!falls(), 'nor under falling stones');
    assert.equal(await moves(), 0);
  } finally {
    motion.on = true;
  }
});
test('the volume belongs to the sounds alone, and the music does not hear it', async () => {
  const old = globalThis.AudioContext,
    gains = [],
    node = () => {
      const n = {
        gain: {},
        playbackRate: {},
        frequency: {},
        connect(to) {
          n.to = to;
          return to;
        },
        start() {},
        stop() {},
      };
      return n;
    };
  globalThis.AudioContext = class {
    currentTime = 0;
    sampleRate = 22050;
    destination = {};
    resume() {}
    createGain() {
      const n = node();
      gains.push(n);
      return n;
    }
    createBufferSource() {
      return node();
    }
    createBuffer(c, n) {
      const d = new Float32Array(n);
      return { getChannelData: () => d };
    }
  };
  try {
    const { SFX, wake, sound, outlet, audio, LOUD } = await import('../pixel/sound.js');
    wake();
    const A = audio?.() || new globalThis.AudioContext();
    sound.loud = LOUD[1];
    SFX.door(false);
    assert.ok(
      gains.some(n => n.gain.value === LOUD[1]),
      'the sounds are quieter',
    );
    assert.notEqual(outlet(A).gain?.value, LOUD[1]);
    sound.loud = 1;
  } finally {
    globalThis.AudioContext = old;
  }
});
