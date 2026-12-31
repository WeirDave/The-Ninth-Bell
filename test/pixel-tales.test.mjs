// The stories of the people for hire: who gets one, where it leads, and that it can always be brought to an end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { game, rnd, hear, SEED } from './sim/games.mjs';
import * as Saga from '../pixel/saga.js';
import * as Market from '../pixel/market.js';
import { TALES, wish, talesOf, talesAfter, isHere, WAIT } from '../pixel/tales.js';
import { CLASSES } from '../pixel/party.js';
import { partsOf } from '../pixel/classes.js';
import { optionsOf, textOf, talkOf, endingPages } from '../pixel/story.js';
import { OMENS } from '../pixel/omens.js';
import { addTale, makeLevel, roomAt } from '../pixel/dungeon.js';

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
{
  const S = game(SEED, ['fighter', 'thief', 'mage']);
  Saga.descend(S, 1);
  S.levels[1].things = S.levels[1].things.filter(t => !t.hidden && !t.behind);
  /* or the thief stops for a trap */ S.told.push('level1');
  S.says = '';
  S.tally.fights = WAIT;
  saved['ninthbell.pixel.saga'] = JSON.stringify(S);
}
const { questsOf } = await import('../pixel/journal.js'),
  { ui, tw } = await import('../pixel/draw.js');
(await import('../pixel/belfry.js')).belfry.open = false;
await import('../pixel/view.js');
const { dress, route } = await import('../pixel/walk.js'),
  { lives, townsman } = await import('../pixel/townsfolk.js'),
  { PAL } = await import('../pixel/art.js');
const B = globalThis.bell;
let clock = 1e6;
const frame = () => {
    clock += 40;
    next(clock);
  },
  press = (key, code = key) => {
    for (const f of on.keydown) f({ key, code, preventDefault() {} });
  };

const show = S => ({ t: textOf(talkOf(S.talk.id).nodes[S.talk.node], S), O: optionsOf(talkOf(S.talk.id).nodes[S.talk.node], S) });
/** Answers until the conversation is over, by the number that `pick` returns for the answers there are. */
const answer = (S, pick, die = 0.5) => {
  for (let i = 0; S.talk && i < 20; i++)
    if (S.talk.said !== null) Market.goOn(S);
    else {
      const { t, O } = show(S);
      assert.doesNotMatch(t + O.map(o => o.n).join(), /[{}]/);
      Market.answer(S, O[pick(O)], () => die);
    }
  Saga.goOn(S, S.depth ? 'walk' : 'town');
};
const thingOf = (S, m) => S.levels[m.tale.d]?.things.find(t => t.event === m.tale.id + ':place');
/** A party of two on the first level, whose second has exactly this story and has just told it. */
function told(id, seed = SEED) {
  const S = game(seed, ['fighter', TALES[id].cls]),
    m = S.party[1];
  Saga.descend(S, 1);
  m.tale = { id, at: 0, due: 0 };
  assert.ok(Saga.speak(S, wish(S).id));
  answer(S, () => 0);
  return { S, m };
}

test('the last words about Corporal Reed fit whether the guard was taken over with the right words', () => {
  for (const [die, fits, not] of [
    [0.01, /they were the right ones/, /got five words wrong/],
    [0.99, /got five words wrong/, /they were the right ones/],
  ]) {
    const { S, m } = told('reed');
    Saga.descend(S, 2);
    Saga.meet(S, thingOf(S, m).id);
    answer(S, () => 0, die);
    assert.equal(m.tale.end, 'a');
    S.tally.fights++;
    Saga.speak(S, wish(S).id);
    assert.match(show(S).t, fits);
    assert.doesNotMatch(show(S).t, not);
  }
});

test('everybody who is hired gets one story of their own class, and nobody else in that game has it', () => {
  for (const [c, seed] of Object.keys(CLASSES).flatMap(k => Array.from({ length: 9 }, (_, i) => [k, SEED * 10 + i]))) {
    const S = game(seed, ['fighter', c, c, c === 'mage' ? 'thief' : 'mage']);
    Saga.descend(S, 1);
    assert.equal(S.party[0].tale, undefined, 'not the player');
    const L = S.party.slice(1).map(m => m.tale);
    S.party.slice(1).forEach(m => assert.ok(partsOf(m.cls).includes(TALES[m.tale.id].cls), m.cls));
    assert.equal(new Set(L.map(q => q.id)).size, 3);
    assert.deepEqual(
      L.map(q => q.due),
      [WAIT, 2 * WAIT, 3 * WAIT],
      'one after the other',
    );
  }
  for (const c of ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage'])
    assert.equal(Object.values(TALES).filter(t => t.cls === c).length, 2);
});

test('the story is the same whether or not it is told: it takes no dice from the rest of the game', () => {
  const S = game(SEED, ['fighter', 'thief']),
    T = JSON.parse(JSON.stringify(S));
  T.party[1].tale = { id: 'kit', at: 3, end: 'a' };
  Saga.descend(S, 1);
  Saga.descend(T, 1);
  assert.ok(S.party[1].tale);
  assert.equal(S.s, T.s);
});

test('nobody asks for a word before the party has fought together', () => {
  const S = game(SEED, ['fighter', 'cleric']),
    m = S.party[1];
  Saga.descend(S, 1);
  assert.equal(wish(S), undefined);
  S.tally.fights = WAIT;
  assert.equal(wish(S).m, m);
});

test('"Not now" costs nothing, and the same person asks again', () => {
  const S = game(SEED, ['fighter', 'thief']);
  Saga.descend(S, 1);
  S.tally.fights = WAIT;
  const { id, m } = wish(S);
  Saga.speak(S, id);
  answer(S, O => O.length - 1);
  assert.equal(m.tale.at, 0);
  assert.equal(wish(S).id, id);
  Saga.speak(S, id);
  assert.ok(show(S).t.includes(m.name) || show(S).t.startsWith('"'));
  assert.notEqual(show(S).t, talkOf(id).nodes.a.t, 'it is not told in full again');
});

for (const id of Object.keys(TALES))
  test(`"${TALES[id].n}" can be told to both of its ends`, () => {
    for (const end of ['a', 'b'])
      for (const die of [0.01, 0.5, 0.99]) {
        const { S, m } = told(id),
          xp = m.raise;
        assert.equal(m.tale.at, 1);
        assert.equal(m.tale.d, 2);
        assert.match(questsOf(S).find(q => q.id === 'tale:' + id).t, /on level 2\.$/);
        Saga.descend(S, 2);
        const t = thingOf(S, m);
        assert.ok(t && OMENS[t.event]);
        if (TALES[id].room) assert.equal(roomAt(S.levels[2], t.x, t.y).name, TALES[id].room);
        else assert.equal(roomAt(S.levels[2], t.x, t.y), null);
        Saga.meet(S, t.id);
        assert.equal(S.stage, 'talk');
        answer(S, O => O.length - 1);
        assert.ok(!t.used, 'it can be left for later');
        Saga.meet(S, t.id);
        answer(S, () => (end === 'a' ? 0 : 1), die);
        assert.ok(t.used);
        assert.equal(m.tale.end, end);
        assert.equal(m.tale.at, 2);
        assert.equal(wish(S), undefined, 'not at once');
        S.tally.fights++;
        const w = wish(S);
        assert.equal(w.id, id + ':last');
        Saga.speak(S, w.id);
        assert.ok(show(S).t.includes(m.name) || show(S).t.length);
        const other = JSON.parse(JSON.stringify(S));
        other.party[1].tale.end = end === 'a' ? 'b' : 'a';
        assert.notEqual(show(S).t, show(other).t);
        answer(S, () => 0);
        assert.equal(m.tale.at, 3);
        assert.equal(m.raise, xp + 1);
        assert.equal(wish(S), undefined);
        assert.ok(questsOf(S).find(q => q.id === 'tale:' + id).done);
        S.flags.end_home = 1;
        assert.ok(endingPages(S).some(p => p === talesAfter(S)[0] && p.includes(m.name)));
        S.party.length = 1;
        assert.deepEqual(talesAfter(S), []);
      }
  });

test('the place can be reached on every level, a room for it still has its guards, and two people are not sent to the same level at once', () => {
  for (let seed = SEED; seed < SEED + 12; seed++)
    for (const id of ['reed', 'wil'])
      for (let d = 1; d <= 6; d++) {
        const S = game(seed, ['mage', 'fighter']),
          m = S.party[1];
        m.tale = { id, at: 1, d };
        Saga.descend(S, d);
        const L = S.levels[d],
          t = thingOf(S, m),
          R = roomAt(L, t.x, t.y);
        assert.equal(L.things.filter(q => q.x === t.x && q.y === t.y).length, 1);
        if (R) {
          assert.equal(R.kind, 'crypt');
          assert.ok(!R.floor.props[[t.x - R.x, t.y - R.y]] && R.pack.length && !R.cleared);
        } else assert.equal(L.cells[t.y][t.x], '.');
        Saga.toTown(S);
        Saga.descend(S, d);
        assert.equal(L.things.filter(q => q.event === t.event).length, 1, 'only once');
      }
  const S = game(SEED, ['mage', 'fighter', 'cleric']);
  Saga.descend(S, 1);
  S.tally.fights = 9;
  hear(S, () => 0);
  assert.deepEqual(
    S.party.slice(1).map(m => m.tale.d),
    [2, 3],
  );
});

test('without the one whose story it is, the place waits; when that person is gone for good, so is the place', () => {
  const { S, m } = told('fenn');
  Saga.descend(S, 2);
  const t = thingOf(S, m);
  S.party.pop();
  (S.friends ||= []).push(m);
  assert.ok(!isHere(S, 'fenn'));
  S.stage = 'walk';
  Saga.meet(S, t.id);
  assert.equal(S.stage, 'walk');
  assert.ok(!t.used);
  assert.match(S.says, new RegExp(m.name + ', who is not here'));
  assert.match(talesOf(S)[0].t, /not with us/);
  S.friends.pop();
  S.party.push(m);
  assert.ok(isHere(S, 'fenn'));
  Saga.toTown(S);
  Market.settle(S);
  Market.dismiss(S, m.id);
  assert.match(talesOf(S)[0].t, /not with us/);
  assert.ok(thingOf(S, m));
  Saga.descend(S, 1);
  Saga.toTown(S);
  Market.settle(S);
  assert.ok(S.recruits.includes(m), 'back at the inn');
  assert.ok(thingOf(S, m));
  Saga.descend(S, 1);
  Saga.toTown(S);
  Market.settle(S);
  assert.ok(S.recruits.includes(m), 'and stays there');
  assert.ok(thingOf(S, m));
  S.recruits = S.recruits.filter(q => q !== m);
  S.friends = S.friends.filter(q => q.id !== m.id);
  Saga.descend(S, 1);
  Saga.toTown(S);
  Market.settle(S);
  assert.ok(!S.recruits.includes(m));
  assert.ok(!thingOf(S, m));
  assert.deepEqual(talesOf(S), []);
});

test('a game from before there were stories gets them the next time that the party goes down, and one that is under way is kept', () => {
  const S = game(SEED, ['fighter', 'ranger']);
  Saga.descend(S, 1);
  Saga.toTown(S);
  for (const m of S.party) delete m.tale;
  S.told = S.told.filter(q => !q.startsWith('tale:'));
  const B = Saga.load(JSON.stringify(S));
  assert.equal(wish(B), undefined);
  assert.deepEqual(talesOf(B), []);
  Saga.descend(B, 1);
  assert.ok(B.party[1].tale);
  const C = Saga.load(JSON.stringify(B));
  assert.deepEqual(C.party[1].tale, B.party[1].tale);
  hear(C, rnd(SEED));
});

test('T begins the story in the halls and in the street, every screen of it is drawn, and the party stays where it was', () => {
  frame();
  press('Enter');
  frame();
  assert.equal(B.S.stage, 'walk');
  const at = { ...B.S.pos },
    m = B.S.party[1];
  m.tale.id = 'crane';
  frame();
  press('t', 'KeyT');
  assert.equal(B.S.talk.id, 'crane:tell');
  const on_ = () => {
    for (let i = 0; i < 40 && B.S.stage === 'talk'; i++) {
      frame();
      clock += 60000;
      frame();
      press(B.S.talk.said !== null ? 'Enter' : '1', B.S.talk.said !== null ? 'Enter' : 'Digit1');
      clock += 60000;
      frame();
    }
  };
  on_();
  assert.equal(B.S.stage, 'walk');
  assert.equal(m.tale.at, 1);
  assert.ok(Math.hypot(B.S.pos.x - at.x, B.S.pos.y - at.y) < 0.8, JSON.stringify([at, B.S.pos]));
  for (const id in TALES)
    for (const k of ['tell', 'place', 'last']) {
      m.tale = { id, at: 1, d: 2, end: 'a' };
      B.S.party[2].tale = { id: '', at: 3 };
      Saga.speak(B.S, id + ':' + k);
      clock += 60000;
      frame();
      clock += 60000;
      frame();
      assert.equal(B.S.talk.id, id + ':' + k);
      assert.ok(ui.hot.length > 2);
    }
  B.S.talk = null;
  Saga.toTown(B.S);
  m.tale = { id: 'kit', at: 2, end: 'b', due: 0 };
  frame();
  const w = ui.hot.find(q => q.tip?.place === 'word' || q.place === 'word' || Object.values(q).some(v => v?.place === 'word'));
  assert.ok(w, 'there is a sign over the figure');
  press('t', 'KeyT');
  assert.equal(B.S.talk.id, 'kit:last');
  on_();
  assert.equal(B.S.stage, 'town');
  assert.equal(m.tale.at, 3);
});

test('what is said about a story fits on its line', () => {
  for (const T of Object.values(TALES))
    for (const s of [T.room, T.n])
      if (s) {
        assert.ok(tw(s) < 290, s);
        assert.match(s, /^[ -~]+$/);
      }
  for (const T of Object.values(TALES))
    for (const s of [T.seek, T.late.a, T.late.b, T.after.a, T.after.b]) {
      assert.match(s, /^[ -~]+$/);
      assert.ok(s.length <= 330, s);
    }
});

test('every story says who or what to look for, and on which level', () => {
  for (const [id, T] of Object.entries(TALES)) assert.match(T.lead, /on level \{d\}\.$/, id);
  assert.equal(TALES.kit.lead.replace('{d}', 3), 'I last saw him on level 3.');
});

test('Kit is in a strongroom behind an iron door in the wall, which nobody can enter before it is opened', () => {
  const steps = (D, t) =>
    route(D, t.x + 0.5, t.y + 0.5, t.strong[0] + 0.5 + 2 * (t.strong[0] - t.x), t.strong[1] + 0.5 + 2 * (t.strong[1] - t.y));
  for (let d = 1; d <= 6; d++)
    for (let seed = SEED; seed < SEED + 25; seed++) {
      const L = makeLevel(seed, d);
      addTale(L, 'kit', TALES.kit.room, null, TALES.kit.strong);
      const t = L.things.find(q => q.event === 'kit:place'),
        R = roomAt(L, t.x, t.y),
        [x, y] = t.strong;
      assert.equal(R.name, TALES.kit.room);
      assert.equal(roomAt(L, x, y), null, 'the door is in the wall, not on the floor');
      assert.equal(L.cells[y][x], '+');
      let D = dress(L);
      const S = D.spots.find(q => q.t === t);
      assert.equal(L.cells[Math.floor(S.strong.at[1])][Math.floor(S.strong.at[0])], '.', 'Kit stands behind it');
      assert.equal(steps(D, t), null, 'it is shut, and there is no other way in');
      t.used = true;
      D = dress(L);
      assert.ok(steps(D, t).length, 'now it is open');
    }
  assert.ok(lives('kit') && townsman('kit', { ...PAL }), 'and he has a picture');
});

test('in a game that was saved when the door was a thing on the floor, it moves into a wall', () => {
  for (let seed = SEED; seed < SEED + 60; seed++) {
    const L = makeLevel(seed, 3);
    addTale(L, 'kit', TALES.kit.room);
    addTale(L, 'kit', TALES.kit.room, null, TALES.kit.strong);
    const T = L.things.filter(q => q.event === 'kit:place');
    assert.equal(T.length, 1);
    assert.ok(T[0].strong);
    assert.equal(roomAt(L, T[0].x, T[0].y).name, TALES.kit.room);
    assert.equal(L.rooms.filter(R => R.name === TALES.kit.room).length, 1);
  }
});
