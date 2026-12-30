// Whose turn it is in a fight, played through the real screen with the pointer and the keys. A stand-in that draws nothing takes the place of the page.
import test from 'node:test';
import assert from 'node:assert/strict';
const on = {},
  listen = (t, f) => {
    (on[t] ||= []).push(f);
  },
  ctx = new Proxy(
    {},
    {
      get: (o, k) =>
        k in o
          ? o[k]
          : k === 'getImageData'
            ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
            : k === 'createImageData'
              ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
              : () => ({ addColorStop() {} }),
      set: (o, k, v) => {
        o[k] = v;
        return true;
      },
    },
  );
const sheet = () => ({
  width: 480,
  height: 270,
  style: {},
  getContext: () => ctx,
  addEventListener: listen,
  setPointerCapture() {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 270 }),
});
let next = null,
  t = 1000;
const saved = {};
Object.assign(globalThis, {
  document: { getElementById: sheet, createElement: sheet },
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
const { Fight } = await import('../pixel/rules.js'),
  { keyOf } = await import('../pixel/slots.js'),
  Saga = await import('../pixel/saga.js'),
  Skills = await import('../pixel/skills.js'),
  { game: party } = await import('./sim/games.mjs'),
  { ui, MOVE_AT, barAt } = await import('../pixel/draw.js'),
  { opt } = await import('../pixel/screens.js');
/** An empty floor with a party of four at its edge, and an enemy far away who sleeps. */
{
  const S = party(5, ['mage', 'fighter', 'thief', 'cleric']);
  S.party[2].wep = 'bow';
  S.party[3].wep = 'mace';
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  const f = Saga.battle(S);
  f.units = f.units.filter(u => u.side === 'hero');
  f.props = {};
  f.surf = {};
  f.h = f.h.map(r => r.map(() => 0));
  f.bell = { x: 10, y: 0 };
  f.goal = 'slay';
  f.side = 'hero';
  f.heroes.forEach((h, i) => {
    h.x = 0;
    h.y = i * 2;
  });
  f.foe('skel', 10, 9).asleep = 99;
  f.take();
  S.stage = 'fight';
  S.fight = f.toJSON();
  saved[keyOf(1)] = JSON.stringify(S);
}
(await import('../pixel/belfry.js')).belfry.open = false;
await import('../pixel/view.js');
const B = globalThis.bell,
  start = saved[keyOf(1)];
const frame = async (n = 1) => {
  for (let i = 0; i < n; i++) {
    const f = next;
    f((t += 50));
    await new Promise(r => setImmediate(r));
  }
};
const rest = async () => {
  await frame(2);
  for (let i = 0; i < 600 && B.busy; i++) await frame();
  assert.ok(!B.busy);
  await frame(2);
};
const click = async (find, type = 'mouse') => {
  const b = ui.hot.findLast(q => q.tipKey && find(q.tipKey));
  assert.ok(b, 'there is such a button');
  const e = { clientX: b.x + 5, clientY: b.y + 5, pointerType: type, button: 0, pointerId: 1, preventDefault() {} };
  on.pointerdown.forEach(f => f(e));
  if (type === 'touch') on.pointerup.forEach(f => f({ ...e, type: 'pointerup' }));
  await rest();
};
const finger = (type, x, y, id = 1) =>
  on[type].forEach(f =>
    f({ type, clientX: x, clientY: y, pointerType: 'touch', button: 0, pointerId: id, isPrimary: id === 1, preventDefault() {} }),
  );
const press = async k => {
  on.keydown.forEach(f => f({ key: k, preventDefault() {} }));
  await rest();
};
const press_ = async (k, repeat = false) => {
  on.keydown.forEach(f => f({ key: k, repeat, preventDefault() {} }));
  await frame(2);
};
const tile = async (x, y) => {
  const [a, b] = B.spot(x, y);
  on.pointerdown.forEach(f => f({ clientX: a, clientY: b, pointerType: 'mouse', button: 0, pointerId: 1, preventDefault() {} }));
  await rest();
};
const begin = async () => {
  B.game.act(q => {
    Object.assign(q, JSON.parse(start));
  });
  B.game.resume();
  ui.ptr = { x: -1, y: -1 };
  await frame(3);
};
const who = k => B.F.heroes.find(h => h.cls === k),
  pick = async k => {
    if (B.sel.cls !== k) await click(q => q.hero === who(k).id);
  };

test('"End turn" ends the turn of one person, and the enemies move only after "End round"', async () => {
  B.game.resume();
  await frame(3);
  const seen = [];
  for (let i = 0; i < 3; i++) {
    seen.push(B.sel.kind);
    await click(q => q.end);
    assert.equal(B.F.round, 1, 'the enemies have not moved');
  }
  seen.push(B.sel.kind);
  assert.equal(new Set(seen).size, 4, 'everybody had a turn');
  await click(q => q.end);
  assert.equal(B.F.round, 1, 'the enemies wait');
  await pick('thief');
  await tile(2, who('thief').y);
  assert.equal(who('thief').x, 2, 'there is still time to walk');
  await click(q => q.end);
  assert.equal(B.F.round, 1);
  await click(q => q.end);
  assert.equal(B.F.round, 2);
  assert.ok(B.F.heroes.every(h => !h.passed));
});
test('the round waits as well when nobody has anything left, and ends by itself with the setting off', async () => {
  assert.equal(opt.hold, true, 'on by default');
  const spend = async () => {
    await begin();
    for (const h of B.F.heroes) h.left = 0;
    for (let i = 0; i < 4; i++) await click(q => q.ab === 'ready');
  };
  await spend();
  assert.equal(B.F.round, 1);
  await press(' ');
  assert.equal(B.F.round, 2);
  try {
    opt.hold = false;
    await spend();
    assert.equal(B.F.round, 2);
    await begin();
    for (let i = 0; i < 4; i++) await click(q => q.end);
    assert.equal(B.F.round, 2);
  } finally {
    opt.hold = true;
  }
});
test('Space does the same as the button', async () => {
  await begin();
  const a = B.sel;
  await press(' ');
  assert.equal(B.F.round, 1);
  assert.ok(a.passed && B.sel !== a);
});
test('the two arrows on the screen lead to the portraits beside, also to somebody who has acted', async () => {
  await begin();
  const H = B.F.heroes;
  await click(q => q.ab === 'ready');
  await click(q => q.ab === 'ready');
  assert.equal(B.sel, H[2]);
  await click(q => q.turn === -1);
  assert.equal(B.sel, H[1]);
  await click(q => q.turn === -1);
  assert.equal(B.sel, H[0]);
  assert.ok(H[0].acted);
  await click(q => q.turn === -1);
  assert.equal(B.sel, H[3]);
  await click(q => q.turn === 1);
  assert.equal(B.sel, H[0]);
});
test('a thief who has acted can still hide, and a round that ends by itself waits for that', async () => {
  try {
    opt.hold = false;
    await begin();
    for (const h of B.F.heroes) h.left = 0;
    B.F.props['1,4'] = 'pillar';
    for (let i = 0; i < 4; i++) await click(q => q.ab === 'ready');
    assert.equal(B.F.round, 1);
    await pick('thief');
    await click(q => q.ab === 'hide');
    assert.equal(B.F.round, 2);
    assert.ok(who('thief').hidden);
  } finally {
    opt.hold = true;
  }
});
test('a sound tells that a turn is over, once for each, after an action and after "End turn"', async () => {
  const { SFX } = await import('../pixel/sound.js'),
    was = SFX.next;
  let n = 0;
  SFX.next = () => n++;
  try {
    await begin();
    await click(q => q.ab === 'ready');
    assert.equal(n, 1, 'after Ready');
    await click(q => q.ab === 'ready');
    assert.equal(n, 2, 'after the next one');
    await click(q => q.end);
    assert.equal(n, 3, 'after "End turn"');
    await tile(2, B.sel.y);
    assert.equal(n, 3, 'not after walking, as there is still an action left');
    await click(q => q.ab === 'ready');
    assert.equal(n, 4, 'after the last of them too');
    await click(q => q.end);
    assert.equal(B.F.round, 2);
    assert.equal(n, 4, 'not for "End round"');
  } finally {
    SFX.next = was;
  }
});
test('one click on Challenge does it, and the next person follows', async () => {
  await begin();
  await pick('fighter');
  await click(q => q.ab === 'challenge');
  assert.equal(who('fighter').challenge, 1);
  assert.ok(who('fighter').acted);
  assert.notEqual(B.sel.cls, 'fighter');
  assert.equal(B.F.round, 1);
});
test('a key or a finger shows such an action first and does it the second time', async () => {
  await begin();
  await pick('fighter');
  await press('3');
  assert.ok(!who('fighter').acted);
  await press('3');
  assert.ok(who('fighter').acted);
  await begin();
  await pick('fighter');
  await click(q => q.ab === 'challenge', 'touch');
  assert.ok(!who('fighter').acted);
  await click(q => q.ab === 'challenge', 'touch');
  assert.ok(who('fighter').acted);
});
/** The cleric has Cure Wounds in hand, and the thief lies three squares away. */
const wounded = async () => {
  await begin();
  await pick('cleric');
  Object.assign(who('thief'), { hp: 0, down: true, x: 3, y: who('cleric').y });
  await click(q => q.ab === 'cure');
};
const portrait = (k, type) => click(q => q.hero === who(k).id, type);
test('a healing prayer can be cast on a portrait, also of somebody who has fallen', async () => {
  await wounded();
  await portrait('thief');
  assert.ok(who('thief').hp > 0 && !who('thief').down);
  assert.ok(who('cleric').acted);
});
test('a finger on a portrait shows the healing first and does it the second time', async () => {
  await wounded();
  await portrait('thief', 'touch');
  assert.ok(who('thief').down && !who('cleric').acted);
  await portrait('thief', 'touch');
  assert.ok(!who('thief').down && who('cleric').acted);
});
test('a portrait that cannot be healed costs nothing, and with any other action it chooses that person', async () => {
  await wounded();
  await portrait('fighter');
  assert.equal(B.sel.cls, 'cleric', 'not hurt, so nothing happens');
  assert.ok(!who('cleric').acted);
  who('thief').x = 11;
  await portrait('thief');
  assert.ok(who('thief').down && !who('cleric').acted, 'out of range');
  await click(q => q.move);
  await portrait('fighter');
  assert.equal(B.sel.cls, 'fighter');
  await pick('cleric');
  await click(q => q.ab === 'mace');
  await portrait('fighter');
  assert.equal(B.sel.cls, 'fighter');
});
test('"Move" puts a chosen action away, so that a click on the floor walks', async () => {
  for (const back of [() => click(q => q.move), () => press(MOVE_AT.key)]) {
    await begin();
    await pick('thief');
    const w = who('thief'),
      y = w.y;
    await click(q => q.ab === 'bow');
    await tile(2, y);
    assert.equal(w.x, 0, 'the bow is still chosen');
    await back();
    await tile(2, y);
    assert.equal(who('thief').x, 2);
    assert.equal(B.sel.cls, 'thief', 'and can still act');
    assert.ok(!who('thief').acted);
  }
});
test('whoever has ended the turn can be chosen again and act after all', () => {
  const f = Fight.from(JSON.parse(start).fight),
    [a, b] = f.heroes;
  f.pass(a);
  assert.ok(!f.waiting.includes(a));
  assert.ok(f.move(a, 1, a.y));
  assert.ok(f.waiting.includes(a));
  f.pass(a);
  f.use(b, 'ready');
  f.use(a, 'ready');
  assert.ok(a.acted && f.round === 1);
  assert.ok(Fight.from(JSON.parse(JSON.stringify(f))).heroes[0].acted, 'and it is kept in a saved fight');
});
test('"Move" has its own place in front of every row of buttons', () => {
  for (let n = 4; n <= 15; n++)
    for (const b of barAt(n)) {
      assert.ok(b.x >= MOVE_AT.x + MOVE_AT.w && b.x + b.w <= 416, String(n));
      assert.notEqual(b.key, MOVE_AT.key);
      assert.ok(b.w >= 21, 'wide enough for a picture');
    }
});
test('a click on a barrel walks up to it and kicks it, and ends the turn like any action', async () => {
  await begin();
  B.F.props['3,4'] = 'barrel';
  await pick('thief');
  const w = who('thief');
  w.y = 4;
  for (const h of B.F.heroes) if (h !== w && h.y === 4) h.y = 8;
  await frame(2);
  await tile(3, 4);
  assert.ok(!B.F.props['3,4'], 'the barrel is gone');
  assert.ok(who('thief').acted);
  assert.ok(Object.values(B.F.surf).some(s => s.k === 'grease'));
  assert.equal(B.F.round, 1);
});

test('the picture fills the window, and its dots are only kept square where they all have the same size', async () => {
  const { sizeOf } = await import('../pixel/view.js');
  assert.deepEqual(sizeOf(1920, 1080, 1), { k: 4, whole: true });
  assert.deepEqual(sizeOf(1000, 700, 1), { k: 2, whole: true });
  assert.deepEqual(sizeOf(1680, 945, 1), { k: 3.5, whole: false });
  for (const [w, h, d] of [
    [812, 375, 3],
    [1366, 640, 1],
    [300, 200, 1],
    [2560, 1300, 1.5],
  ]) {
    const { k, whole } = sizeOf(w, h, d);
    assert.ok(480 * k <= w + 1e-9 && 270 * k <= h + 1e-9);
    if (whole) assert.ok(Number.isInteger(+((k * d) / 2).toFixed(9)));
    else assert.ok(Math.abs(480 * k - w) < 1e-6 || Math.abs(270 * k - h) < 1e-6);
  }
});

/** Begins a real fight on the first level, in which the side asked for moves first, and lets the dice come to rest. */
const meet = async want => {
  for (let i = 0; i < 200; i++) {
    const S = party(1 + (i % 10), ['fighter', 'thief', 'cleric', 'mage']);
    Saga.descend(S, 1);
    Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
    S.talk = null;
    S.stage = 'prep';
    S.enc.seed = i * 7919;
    if (want === 'sure') {
      S.stage = 'skills';
      S.talk = { skills: 1 };
      if (!Skills.attempt(S, 'door') || !Saga.roomOf(S).tries[0].ok) continue;
      S.talk = null;
      S.stage = 'prep';
    }
    const e = Saga.battle(S).take()[0];
    if (want === 'sure' ? !e.sure : e.first !== (want === 'we')) continue;
    B.game.start(S.party[0]);
    B.game.act(q => {
      Object.assign(q, S);
    });
    ui.ptr = { x: -1, y: -1 };
    B.game.fight();
    await frame();
    return;
  }
  assert.fail('no such fight');
};
const goOn = () => ui.hot.find(b => b.w === 110 && b.y === 168);
test('who moves first stays on the screen until "Go on", however long that takes', async () => {
  for (const want of ['we', 'they']) {
    await meet(want);
    assert.ok(!goOn(), 'not while the dice still roll');
    await press_(' ');
    await frame(20);
    assert.ok(goOn(), 'a key pressed too early does not close it');
    await frame(400);
    assert.ok(goOn() && B.busy, want + ': it is still there after 20 seconds');
    assert.equal(B.F.round, 1);
    await press_(' ', true);
    assert.ok(goOn(), 'a key that is only held does nothing');
    await press_(want === 'we' ? 'f' : 'Enter');
    assert.ok(!goOn());
    await rest();
    assert.ok(!B.sel.passed, 'the same key does not end a turn');
  }
  await meet('we');
  await frame(20);
  const b = goOn();
  finger('pointerdown', b.x + 5, b.y + 5);
  finger('pointerup', b.x + 5, b.y + 5);
  await rest();
  assert.ok(!goOn());
});
test('a surprise is told in passing, and nothing has to be closed', async () => {
  await meet('sure');
  await rest();
  assert.ok(!goOn());
  assert.equal(B.F.side, 'hero');
});
test('with "Dice in fights" on "Only the result" nothing has to be closed', async () => {
  try {
    opt.rolls = false;
    await meet('we');
    await rest();
    assert.ok(!goOn());
  } finally {
    opt.rolls = true;
  }
});

test('only whoever has the turn stands in a circle, and so does each enemy while it moves', async () => {
  const { GOLD, RED, BLUE } = await import('../pixel/draw.js'),
    row = [];
  ctx.fillRect = (x, y, w, h) => {
    if (h === 0.5 && [GOLD, RED, BLUE].includes(ctx.fillStyle)) row.push([x, y, ctx.fillStyle].join());
  };
  /** Who stands in a circle in the next frame, with its colour: found by its left end, level with the feet. */
  const circled = async () => {
    row.length = 0;
    await frame();
    return B.F.units.flatMap(u => {
      const [x, y] = B.spot(u.x, u.y, 0);
      return [GOLD, RED, BLUE].filter(c => row.includes([x - 11.5, y, c].join())).map(c => [u.id, c]);
    });
  };
  try {
    await begin();
    for (const h of B.F.heroes) {
      await pick(h.cls);
      assert.deepEqual(await circled(), [[h.id, GOLD]]);
    }
    // Two enemies who stand beside somebody strike without a step, so where they are drawn is known.
    const [a, b] = B.F.heroes,
      near = [B.F.foe('skel', 1, a.y), B.F.foe('skel', 1, b.y)],
      seen = new Set();
    near.forEach(f => {
      f.mv = 0;
    });
    a.hp = b.hp = 999;
    for (const h of B.F.heroes) h.passed = true;
    on.keydown.forEach(f => f({ key: ' ', preventDefault() {} }));
    for (let i = 0; i < 600 && B.busy; i++) {
      const L = await circled();
      assert.ok(L.length <= 1, 'never two circles');
      for (const [id, c] of L)
        if (id !== B.sel.id) {
          assert.equal(c, RED);
          seen.add(id);
        }
    }
    assert.deepEqual(
      [...seen],
      near.map(f => f.id),
      'each of them in turn',
    );
    await rest();
    assert.deepEqual(await circled(), [[B.sel.id, GOLD]]);
  } finally {
    delete ctx.fillRect;
  }
});
test('two fingers make the room larger and do nothing else, and a finger that drags moves it', async () => {
  await begin();
  await pick('thief');
  const h = who('thief'),
    at = () => [h.x, h.y, B.sel.kind].join(),
    was = at(),
    [x, y] = B.spot(2, h.y);
  finger('pointerdown', x, y);
  finger('pointerup', x, y);
  await rest();
  assert.equal(at(), was, 'the first tap only shows the way');
  // The same square again would be the second tap, but another finger follows.
  finger('pointerdown', x, y, 1);
  finger('pointerdown', x + 40, y, 2);
  finger('pointermove', x + 80, y, 2);
  finger('pointerup', x + 80, y, 2);
  finger('pointerup', x, y, 1);
  await rest();
  assert.equal(at(), was);
  finger('pointerdown', x, y);
  finger('pointermove', x + 30, y);
  finger('pointerup', x + 30, y);
  finger('pointerdown', x + 30, y);
  finger('pointermove', x, y);
  finger('pointerup', x, y);
  await rest();
  assert.equal(at(), was, 'a drag is no tap');
  // The room is twice as large now, and that square is where it was, so the next one is twice as far away.
  const [p, q] = B.spot(3, h.y),
    tap = () => {
      finger('pointerdown', x + (p - x) * 2, y + (q - y) * 2);
      finger('pointerup', x + (p - x) * 2, y + (q - y) * 2);
    };
  tap();
  await rest();
  tap();
  await rest();
  assert.equal(h.x, 3);
  await begin();
});
test('a finger does something when it is lifted, and not when the browser takes it away', async () => {
  await begin();
  await pick('fighter');
  const b = ui.hot.findLast(q => q.tipKey?.end),
    turn = B.sel.kind;
  finger('pointerdown', b.x + 5, b.y + 5);
  await rest();
  assert.equal(B.sel.kind, turn);
  finger('pointercancel', b.x + 5, b.y + 5);
  await rest();
  assert.equal(B.sel.kind, turn);
  finger('pointerdown', b.x + 5, b.y - 2 + b.h + 4);
  finger('pointerup', b.x + 5, b.y + b.h + 2);
  await rest();
  assert.notEqual(B.sel.kind, turn, 'a near miss counts');
});
