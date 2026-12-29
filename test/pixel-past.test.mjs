// What lasts between games: the book of games that came to an end, the find that one hero leaves, and the pack of a party that fell.
import test from 'node:test';
import assert from 'node:assert/strict';
import { game, person, rnd, SEED } from './sim/games.mjs';
import * as Saga from '../pixel/saga.js';
import * as Market from '../pixel/market.js';
import * as Past from '../pixel/past.js';
import { GEAR, rng } from '../pixel/rules.js';
import { ENDINGS, optionsOf, textOf, talkOf, hasNews } from '../pixel/story.js';
import { roomAt } from '../pixel/dungeon.js';
import { deal, FIRST, EVENTS, NOTES, TALES_NOW } from '../pixel/story.js';
import { RULES } from '../pixel/extra-rules.js';

// The whole game runs here on a canvas that only takes notes, with the listeners that the browser would call.
const saved = {},
  on = {},
  words = [];
const listen = (k, f) => {
    (on[k] ||= []).push(f);
  },
  sheetOf = main => {
    const c = {
      width: 0,
      height: 0,
      style: {},
      addEventListener: listen,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 270 }),
      setPointerCapture() {},
    };
    const q = new Proxy(
      { canvas: c },
      {
        get: (o, k) =>
          k in o
            ? o[k]
            : k === 'drawImage'
              ? (s, x, y, w) => {
                  if (main && s.height === 18) words.push([x, y, w ?? s.width / 2]);
                }
              : k === 'getImageData'
                ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
                : () => {},
        set: (o, k, v) => {
          o[k] = v;
          return true;
        },
      },
    );
    c.getContext = () => q;
    return c;
  };
const main = sheetOf(true);
let next = null;
Object.assign(globalThis, {
  document: { getElementById: () => main, createElement: () => sheetOf(false) },
  matchMedia: () => ({ matches: false }),
  window: globalThis,
  innerWidth: 960,
  innerHeight: 540,
  devicePixelRatio: 1,
  addEventListener: listen,
  requestAnimationFrame: f => {
    next = f;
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
  ImageData: class {
    constructor(w, h) {
      this.data = new Uint8ClampedArray(w * h * 4);
    }
  },
});
const KEY = { saga: 'ninthbell.pixel.saga', book: 'ninthbell.pixel.book' };
/** A game that is over, whose hero wears these. */
const over = (seed, end, finds = [], classes = ['fighter', 'thief']) => {
  const S = game(seed, classes);
  Saga.descend(S, 1);
  S.party[0].finds = finds;
  if (end === Past.FELL) {
    S.grim = true;
    S.stage = 'lost';
  } else {
    S.flags[ENDINGS[end].if.flag] = 1;
    S.deepest = 6;
    S.stage = 'done';
  }
  return S;
};
saved[KEY.saga] = JSON.stringify(over(SEED, 'home', ['helm', 'ring', 'sword2']));
const { newCreate } = await import('../pixel/create.js'),
  { chosenExtras, extrasOpen } = await import('../pixel/extras.js'),
  { openPlace } = await import('../pixel/town.js');
const { ui } = await import('../pixel/draw.js'),
  { opt } = await import('../pixel/screens.js'),
  { shelf } = await import('../pixel/shelf.js'),
  { deedsOf, leftOf } = await import('../pixel/journal.js');
await import('../pixel/view.js');
let clock = 1e6;
const frame = () => {
    clock += 40;
    next(clock);
  },
  press = (key, code = key) => {
    for (const f of on.keydown) f({ key, code, preventDefault() {} });
  },
  book = () => Past.load(saved[KEY.book]);
const show = S => {
    const N = talkOf(S.talk.id).nodes[S.talk.node];
    return { t: textOf(N, S), O: optionsOf(N, S) };
  },
  start = (seed, past, classes = ['fighter', 'cleric']) => {
    const S = game(seed, classes);
    S.past = past;
    return S;
  };

test('a game that is over is written down once, with who was there and how it ended', () => {
  const L = [],
    S = over(5, 'eight', ['ring', 'gravemark']);
  S.party[1].tale = { id: 'kit', at: 3, end: 'b' };
  const e = Past.write(L, S, 'eight');
  assert.equal(Past.write(L, S, 'eight'), e);
  assert.equal(L.length, 1);
  assert.deepEqual([e.end, e.d, e.keep, e.tales], ['eight', 6, 'gravemark', ['kit:b']]);
  assert.deepEqual(
    e.party.map(m => m.cls),
    ['fighter', 'thief'],
  );
  Past.write(L, over(6, Past.FELL, ['ring']), Past.FELL);
  assert.deepEqual([L[1].d, L[1].left, L[1].keep], [1, 'ring', null]);
  assert.deepEqual(Past.load(Past.save(L)), L);
  const { ends, tales } = Past.seen(L);
  assert.deepEqual(ends, { eight: 1, fallen: 1 });
  assert.deepEqual([...tales], ['kit']);
  for (let i = 0; i < 250; i++) Past.write(L, over(100 + i, 'home'), 'home');
  assert.equal(L.length, 200);
  assert.equal(L.at(-1).id, 349);
});

test('a broken book is an empty one, and an entry that cannot be used does not spoil the others', () => {
  for (const t of [null, '', '{', '[]', '{"games":4}', 'null']) assert.deepEqual(Past.load(t), []);
  const L = [];
  Past.write(L, over(1, 'home', ['ring']), 'home');
  const bad = JSON.parse(Past.save(L));
  bad.games.push(null, { end: 'home', party: [] }, { end: 'home', party: [{ name: 'X', cls: 'baker', race: 'human' }] });
  bad.games[0].keep = 'nothing';
  bad.games[0].party[0].finds.push('nothing');
  const [e, ...more] = Past.load(JSON.stringify(bad));
  assert.equal(more.length, 0);
  assert.equal(e.keep, null);
  assert.deepEqual(e.party[0].finds, ['ring']);
});

test('a new game gets the find of the last hero who saw an ending, and the pack of the last party that fell', () => {
  assert.equal(Past.bequest([]), null);
  const L = [];
  Past.write(L, over(1, 'home', ['ring']), 'home');
  Past.write(L, over(2, Past.FELL, ['helm']), Past.FELL);
  Past.write(L, over(3, 'break', ['steady']), 'break');
  const P = Past.bequest(L);
  assert.equal(P.gift.k, 'steady');
  assert.deepEqual([P.grave.k, P.grave.d, P.grave.id, P.grave.others.length], ['helm', 1, 2, 1]);
  L[2].keep = 'helm';
  assert.equal(Past.bequest(L).grave.k, null, 'the same find is not there twice');
  L[1].found = 1;
  assert.equal(Past.bequest(L).grave, undefined);
  const S = Saga.newGame(SEED, person('fighter', rnd(1)), false, P),
    T = Saga.newGame(SEED, person('fighter', rnd(1)));
  assert.equal(S.s, T.s, 'it takes no dice from the rest of the game');
  assert.equal(T.past, undefined);
  assert.notEqual(S.past.gift, P.gift);
});

test('Joss hands over the parcel once the party has been down far enough, and only once', () => {
  for (const [k, d] of [
    ['ring', 1],
    ['greaves', 1],
    ['sword2', 2],
    ['gravemark', 3],
  ]) {
    const S = start(SEED, { gift: { k, by: 'Marigold' } });
    for (let q = 0; q < d; q++) {
      S.deepest = q;
      assert.ok(!Past.waiting(S), k);
      Saga.speak(S, 'innkeeper');
      assert.equal(S.talk.id, 'innkeeper');
      S.talk = null;
    }
    S.deepest = d;
    S.stage = 'town';
    assert.ok(hasNews(S, 'innkeeper'));
    assert.ok(!Saga.mayTurnUp(S).includes(k), 'it is not found anywhere else');
    Saga.speak(S, 'innkeeper');
    assert.equal(S.talk.id, 'past:gift');
    const { t, O } = show(S);
    assert.match(t, /Marigold/);
    assert.doesNotMatch(t, /[{}]/);
    Market.answer(S, O[0]);
    assert.ok(S.talk.said.includes(GEAR[k].n));
    assert.equal([...S.party.flatMap(m => m.finds), ...S.party.flatMap(m => m.pack || [])].filter(q => q === k).length, 1);
    Market.goOn(S);
    Saga.goOn(S, 'town');
    assert.equal(S.stage, 'town');
    assert.ok(!Past.waiting(S));
    Saga.speak(S, 'innkeeper');
    assert.equal(S.talk.id, 'innkeeper');
    assert.ok(deedsOf(S)[0].L.some(s => /Marigold/.test(s)));
    assert.ok(Saga.load(JSON.stringify(S)).past.gift.had);
  }
  const S = start(SEED, { gift: { k: 'circlet', by: 'Marigold' } }, ['fighter', 'thief']);
  S.deepest = 1;
  Saga.speak(S, 'innkeeper');
  Market.answer(S, show(S).O[0]);
  assert.deepEqual(S.party[0].pack, ['circlet']);
  assert.match(S.talk.gains.join(), /in the bag of/);
});

test('the pack of a fallen party lies on its level, in the halls, and can be left for later', () => {
  for (let d = 1; d <= 6; d++)
    for (const k of ['helm', null]) {
      const S = start(SEED + d, { grave: { k, by: 'Marigold', others: ['Tam', 'Ivo'], d, id: 9 } });
      for (let q = 1; q <= 6; q++) assert.equal(Saga.levelAt(S, q).things.filter(t => t.event === 'past:place').length, +(q === d));
      Saga.descend(S, d);
      const t = S.levels[d].things.find(q => q.event === 'past:place'),
        book = [{ id: 9 }];
      assert.equal(roomAt(S.levels[d], t.x, t.y), null);
      Saga.meet(S, t.id);
      assert.match(show(S).t, /Marigold\. Below it are the names of Tam and Ivo\./);
      Market.answer(S, show(S).O[1]);
      Saga.goOn(S, 'walk');
      assert.ok(!t.used);
      assert.ok(!Past.cross(book, S));
      assert.deepEqual(leftOf(S), [['Somebody Was Here Before', d]]);
      const had = S.potions;
      Saga.meet(S, t.id);
      Market.answer(S, show(S).O[0]);
      assert.match(S.talk.said, k ? /Gatekeeper's Helm/ : /two healing potions/);
      Market.goOn(S);
      Saga.goOn(S, 'walk');
      assert.ok(t.used);
      assert.equal(S.potions - had, k ? 0 : 2);
      if (k) assert.ok(S.party.some(m => m.pack?.includes(k)));
      assert.ok(Past.cross(book, S));
      assert.equal(book[0].found, 1);
      assert.ok(!Past.cross(book, S));
      assert.deepEqual(leftOf(S), []);
      assert.ok(deedsOf(S).some(q => q.L.some(s => /pack/.test(s))));
    }
});

const B = globalThis.bell,
  G = B.game,
  click = (pred, what) => {
    const b = ui.hot.findLast(pred);
    assert.ok(b?.fn, what);
    b.fn();
    frame();
  },
  kept = () => JSON.parse(saved[KEY.saga]);
const hero = (n, finds = []) => ({ ...person('fighter', rnd(n)), name: 'Marigold', finds });

test('the ending asks what to leave, and the next game has it, unless the setting says "Never"', () => {
  assert.deepEqual(book(), []);
  G.resume();
  frame();
  assert.equal(book().length, 1);
  assert.equal(book()[0].keep, 'sword2', 'the best find, if nothing is chosen');
  for (let i = 0; i < 20 && !ui.hot.some(b => b.tipKey?.leave); i++) {
    press('f');
    frame();
  }
  assert.deepEqual(
    ui.hot
      .filter(b => b.tipKey?.leave)
      .map(b => b.tipKey.leave)
      .sort(),
    ['helm', 'ring', 'sword2'],
  );
  click(b => b.tipKey?.leave === 'ring', 'a find to leave');
  assert.equal(book()[0].keep, 'ring');
  press('f');
  frame();
  press('f');
  frame();
  assert.equal(B.S.stage, 'done', 'the last page is left with its button only');
  click(b => b.w === 110 && b.y === 222, 'back to the title');
  assert.equal(B.S, null);
  assert.equal(book().length, 1, 'deleting the game leaves the book as it was');
  assert.equal(G.title, true);
  click(b => b.s === 'Earlier games', 'Earlier games');
  assert.ok(shelf());
  press('Escape');
  frame();
  assert.ok(!shelf());
  G.start(hero(1), false);
  assert.equal(kept().past.gift.k, 'ring');
  opt.past = false;
  G.start(hero(2), false);
  assert.equal(kept().past, undefined);
  opt.past = true;
});

test('a party whose game is over is written down, and its pack is crossed off once it has been taken', () => {
  G.start(hero(3, ['helm']), true);
  G.act(S => {
    Saga.descend(S, 1);
    S.enc = { room: S.levels[1].rooms[0].id, door: 0, seed: 1 };
    Saga.lose(S);
  });
  frame();
  frame();
  const e = book().at(-1);
  assert.deepEqual([e.end, e.d, e.left], [Past.FELL, 1, 'helm']);
  assert.equal(book().filter(q => q.id === e.id).length, 1);
  G.start(hero(4), false);
  assert.equal(kept().past.grave.id, e.id);
  G.act(S => {
    Saga.descend(S, 1);
  });
  assert.ok(!book().at(-1).found);
  G.act(S => {
    Saga.meet(S, 'past:place');
    return Market.answer(S, show(S).O[0]);
  });
  assert.equal(book().at(-1).found, 1);
  G.start(hero(5), false);
  assert.equal(kept().past.grave, undefined);
});

test('a game that may be tried again is not over, and nothing is written down', () => {
  const n = book().length;
  G.start(hero(6), false);
  G.act(S => {
    Saga.descend(S, 1);
    S.enc = { room: S.levels[1].rooms[0].id, door: 0, seed: 1 };
    Saga.lose(S);
  });
  frame();
  assert.equal(book().length, n);
});

test('the last page leads back to the rope, and the choice can be made again without being paid for twice', () => {
  delete saved[KEY.book];
  G.start(hero(20, ['helm', 'ring']), false);
  const toEnd = end => {
    G.act(S => {
      const O = show(S).O;
      Market.answer(
        S,
        O.find(o => /Decide/.test(o.n)),
      );
      Market.answer(
        S,
        show(S).O.find(o => o.to === end),
      );
      Market.answer(
        S,
        show(S).O.find(o => o.to === null),
      );
      return Saga.goOn(S, 'walk');
    });
    frame();
  };
  const last = () => {
      for (let i = 0; i < 25 && !ui.hot.some(b => b.w === 110 && b.y === 222 && b.x === 253); i++) {
        press('f');
        frame();
      }
    },
    rope = b => b.w === 128 && b.y === 222;
  G.act(S => {
    S.deepest = 6;
    Saga.descend(S, 6);
    S.flags = { prior: 1, corvane: 1, founder: 1, name: 1 };
    S.levels[6].things.push({ id: 'girl', k: 'event', event: 'ysolde', x: 3, y: 3, used: false });
    return Saga.meet(S, 'girl');
  });
  const before = JSON.stringify([B.S.party, B.S.gold, B.S.flags, B.S.tally]),
    done = opt.done;
  toEnd('break');
  assert.equal(B.S.stage, 'done');
  assert.equal(book().length, 1);
  const id = book()[0].id;
  for (let i = 0; i < 20 && !ui.hot.some(b => b.tipKey?.leave); i++) {
    press('f');
    frame();
  }
  click(b => b.tipKey?.leave === 'ring', 'a find');
  last();
  words.length = 0;
  frame();
  for (const [x, y, w] of words) assert.ok(x >= 4 && x + w <= 476, `a line on the last page is too long: ${[x, y, w]}`);
  click(rope, 'Go back to the rope');
  assert.equal(B.S.stage, 'talk');
  assert.equal(B.S.talk.id, 'ysolde');
  assert.equal(JSON.stringify([B.S.party, B.S.gold, B.S.flags, B.S.tally]), before);
  assert.ok(Saga.load(saved[KEY.saga]));
  // The party can also walk away from her, and come back.
  G.act(S => {
    Market.answer(S, show(S).O.at(-1));
    return Saga.goOn(S, 'walk');
  });
  assert.equal(B.S.stage, 'walk');
  assert.ok(!B.S.levels[6].things.find(t => t.id === 'girl').used);
  G.act(S => Saga.meet(S, 'girl'));
  toEnd('home');
  let e = book();
  assert.equal(e.length, 1);
  assert.deepEqual([e[0].id, e[0].end, e[0].ends, e[0].keep], [id, 'home', ['break', 'home'], 'ring']);
  assert.deepEqual(Past.seen(e).ends, { break: 1, home: 1 });
  assert.equal(opt.done, done + 1, 'one game');
  last();
  click(rope, 'and once more');
  toEnd('break');
  e = book();
  assert.deepEqual([e.length, e[0].end, e[0].ends.length], [1, 'break', 2]);
  last();
  click(b => b.w === 110 && b.y === 222, 'Back to the title');
  // The title leads to the last page again, also after the window has been closed, and nothing has to be read twice.
  assert.ok(G.title);
  assert.equal(Saga.load(saved[KEY.saga]).stage, 'done');
  words.length = 0;
  frame();
  assert.ok(words.length);
  G.resume();
  frame();
  click(rope, 'on the last page at once');
  assert.equal(B.S.stage, 'talk');
  toEnd('rope');
  assert.ok(!ui.hot.some(rope), 'another ending is read from its beginning');
  G.toTitle();
  frame();
  G.start(hero(21), false);
  assert.equal(kept().past.gift.k, 'ring');
  assert.equal(kept().past.grave, undefined);
});
test('a game that ends when everybody falls keeps its last choice, and so does one that is not over', () => {
  const S = over(30, 'home');
  S.depth = 6;
  S.levels[6] = { things: [{ id: 'girl', k: 'event', event: 'ysolde', used: true }], rooms: [] };
  const T = JSON.parse(JSON.stringify(S));
  T.grim = true;
  assert.ok(!Saga.toRope(T) && T.flags.end_home);
  T.grim = false;
  T.stage = 'walk';
  assert.ok(!Saga.toRope(T));
  assert.ok(Saga.toRope(S), 'also in a game that was saved on its last page by an older version');
  assert.equal(S.flags.end_home, undefined);
  assert.equal(S.levels[6].things[0].used, false);
});
test('several endings of one game survive saving, joining and a broken list', async () => {
  const { sayHow } = await import('../pixel/shelf.js'),
    { tw } = await import('../pixel/draw.js'),
    L = [],
    S = over(40, 'home', ['ring']);
  Past.write(L, S, 'home');
  assert.equal(L[0].ends, undefined);
  for (const k of ['eight', 'rope', 'break']) Past.write(L, S, k);
  assert.equal(L.length, 1);
  assert.deepEqual(Past.load(Past.save(L)), L);
  assert.equal(sayHow(L[0]), 'The Broken Bell, and 3 more');
  for (const end in ENDINGS) assert.ok(tw(sayHow({ end, ends: [1, 2, 3, 4] })) < 460 - 122 - 130, 'beside the longest name');
  const one = [{ ...structuredClone(L[0]), end: 'home' }];
  delete one[0].ends;
  Past.join(one, L);
  assert.equal(one.length, 1);
  assert.deepEqual([...one[0].ends].sort(), ['break', 'eight', 'home', 'rope']);
  assert.equal(one[0].end, 'home');
  const bad = JSON.parse(Past.save(L));
  bad.games[0].ends = [4, null, 'fallen'];
  assert.equal(Past.load(JSON.stringify(bad))[0].ends, undefined);
  bad.games[0].ends = 'home';
  assert.equal(Past.load(JSON.stringify(bad))[0].ends, undefined);
  S.party[0].finds = ['helm'];
  assert.equal(Past.write(L, S, 'home').keep, 'helm', 'what the hero does not have any more cannot be left behind');
});

test('no more than sixty in a hundred of the events and notes of a second game were in the first', () => {
  const shown = D => Object.values(D).flatMap((d, i) => [...d.events.slice(0, 4), ...d.notes.slice(0, i === 2 ? 4 : 3)]);
  let again = 0,
    all = 0,
    worst = 0;
  for (let i = 0; i < 200; i++) {
    const one = shown(deal(rng(SEED * 7919 + i))),
      two = shown(deal(rng(SEED * 104729 + i), TALES_NOW, one)),
      n = two.filter(k => one.includes(k)).length;
    again += n;
    all += two.length;
    worst = Math.max(worst, n / two.length);
  }
  if (process.env.SAY) console.log('again', again / all, 'worst', worst);
  assert.ok(worst <= 0.6, `${worst}`);
  assert.ok(again / all <= 0.5, `${again / all}`);
});
test('what an earlier game has shown comes last in the next one, what the story needs still comes first, and without it nothing is dealt differently', () => {
  const fresh = deal(rnd(SEED)),
    top = D => Object.values(D).flatMap(d => d.events.slice(0, 4));
  assert.deepEqual(deal(rnd(SEED), TALES_NOW, []), fresh);
  let old = 0;
  for (let s = 0; s < 60; s++) {
    const seen = top(deal(rnd(s))),
      D = deal(rnd(s + 999), TALES_NOW, seen),
      T = top(D);
    assert.equal(new Set(T).size, 24);
    assert.ok(
      T.every(
        k =>
          !seen.includes(k) ||
          FIRST.includes(k) ||
          EVENTS[k].depth ||
          !D[Object.keys(D).find(d => D[d].events.includes(k))].events.slice(4).some(q => !seen.includes(q)),
      ),
      'nothing comes again while something new is left over on that level',
    );
    for (const k of FIRST) if (EVENTS[k]) assert.ok(T.includes(k), k);
    assert.equal(Object.values(D).flatMap(d => d.events).length, Object.keys(EVENTS).length);
    old += top(deal(rnd(s + 999))).filter(k => !seen.includes(k)).length;
  }
  assert.ok(old < 60 * 12, 'without the list more of it comes again');
  // From the end of one game, through the book, into the levels of the next.
  const S = Saga.newGame(100 + SEED, person('fighter', rnd(1))),
    L = [];
  for (let d = 1; d <= 3; d++) {
    Saga.descend(S, d);
    for (const t of S.levels[d].things) if (t.event || t.note) t.used = 1;
  }
  const e = Past.write(L, S, 'home'),
    seen = Past.met(Past.load(Past.save(L)));
  assert.ok(seen.length >= 15);
  assert.deepEqual(e.seen, seen);
  const T = Saga.newGame(900 + SEED, person('fighter', rnd(1)), false, null, { seen }),
    had = T.levels,
    N = Saga.load(JSON.stringify(T));
  assert.deepEqual(N.seen, seen);
  Saga.levelAt(N, 1);
  assert.ok(Object.keys(had).length === 0);
  const shown = N.levels[1].things.filter(t => t.event).map(t => t.event),
    want = deal(rng(T.seed ^ 0x5eed), TALES_NOW, seen)[1].events.slice(0, 4);
  assert.deepEqual([...shown].sort(), [...want].sort());
  assert.deepEqual(Past.met([{ id: 1 }]), [], 'a game from before this was written down');
});

test('extra rules are offered after an ending, hold for one game, and are remembered in "Earlier games"', () => {
  let way = 0;
  const steps = () => {
    newCreate();
    G.create();
    while (G.making && !ui.hot.some(b => b.w === 124)) {
      press('Enter');
      frame();
    }
    click(b => b.w === 124 && b.y === 238, 'Choose for me');
    words.length = 0;
    frame();
    fits();
    press('Escape');
    frame();
    assert.ok(G.making && !ui.hot.some(b => b.w === 124 && b.h === 17), 'Escape only takes the two ways away');
    words.length = 0;
    click(b => b.w === 124 && b.y === 238, 'Choose for me');
    for (const [x, y, w] of words) if (x < 144 && y > 150 && y < 232) assert.ok(x >= 11 && x + w <= 141, `${x} ${w} in the panel`);
    const ways = ui.hot.filter(b => b.w === 124 && b.h === 17);
    assert.equal(ways.length, 2);
    ways[way++ % 2].fn();
    frame();
  };
  delete saved[KEY.book];
  for (const f of on.storage || []) f({ key: KEY.book });
  steps();
  assert.ok(!ui.hot.some(b => b.x === 14 && b.y === 238), 'neither "Choose for me" nor the rules on the last step');
  const L = [];
  Past.write(L, over(5, 'home', ['ring']), 'home');
  saved[KEY.book] = Past.save(L);
  for (const f of on.storage || []) f({ key: KEY.book });
  steps();
  click(b => b.x === 14 && b.y === 238, 'Extra rules');
  words.length = 0;
  frame();
  fits();
  press('1');
  press('3');
  frame();
  assert.deepEqual(chosenExtras(), ['camp', 'deep']);
  press('1');
  press('2');
  press('Escape');
  frame();
  assert.ok(!extrasOpen());
  press('Enter');
  frame();
  const S = B.S;
  assert.deepEqual(S.extra, ['potion', 'deep']);
  S.stage = 'town';
  S.gold = 500;
  Market.settle(S);
  assert.equal(Market.buyPotion(S), false);
  assert.ok(Market.buyCamp(S));
  assert.equal(Market.advice(S).place !== 'shop', true);
  openPlace('shop');
  for (const y of [111, 121]) {
    ui.hot.find(b => b.x < 20 && Math.abs(b.y - y) < 6)?.fn();
    words.length = 0;
    frame();
    fits();
    for (const [x, , w] of words.filter(q => q[1] > 162 && q[1] < 222)) assert.ok(x + w <= 477, `${x} ${w} in the panel`);
  }
  openPlace();
  Saga.descend(S, 1);
  S.enc = { room: S.levels[1].rooms.find(r => r.pack.length).id, door: 0, seed: 1 };
  assert.equal(Saga.hardness(S), 1);
  assert.deepEqual(Saga.load(JSON.stringify(S)).extra, ['potion', 'deep']);
  // The longest line of rules, beside the longest names.
  const T = over(77, Past.FELL, ['ring']);
  T.extra = Object.keys(RULES);
  T.party[0].name = 'Andromolight';
  Past.write(L, T, Past.FELL);
  saved[KEY.book] = Past.save(L);
  assert.deepEqual(book().at(-1).extra, Object.keys(RULES));
  G.toTitle();
  for (const f of on.storage || []) f({ key: KEY.book });
  shelf(true);
  words.length = 0;
  frame();
  fits();
  shelf(false);
  assert.deepEqual(Saga.newGame(1, person('fighter', rnd(1)), false, null, { extra: ['camp', 'nonsense'] }).extra, ['camp']);
  assert.equal(Saga.newGame(1, person('fighter', rnd(1))).extra, undefined);
});
const fits = () => {
  for (const [x, , w] of words) assert.ok(x >= 0 && x + w <= 481, `${x} ${w}`);
  for (const [i, a] of words.entries())
    for (const b of words.slice(i + 1))
      if (Math.abs(a[1] - b[1]) < 7 && String(a) !== String(b))
        assert.ok(a[0] + a[2] <= b[0] + 1 || b[0] + b[2] <= a[0] + 1, `${a} | ${b}`);
};

test('a find of the last levels that an earlier hero left is not handed over before the party has been that deep', () => {
  const S = start(SEED, { gift: { k: 'shortway', by: 'Marigold' } });
  S.deepest = 4;
  assert.ok(!Past.waiting(S));
  S.deepest = 5;
  assert.ok(Past.waiting(S));
});
