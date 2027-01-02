// The journal: which quests it holds and when, that it gives nothing away, that its words fit on its pages, and how it is opened, turned and closed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, load, descend, toTown, meet } from '../pixel/saga.js';
import { makeMember, rollFor } from '../pixel/party.js';
import { rng, GEAR } from '../pixel/rules.js';
import { EVENTS, NOTES, TALK, GOALS, FIRST, check, deal } from '../pixel/story.js';
import { LIKED, WARY } from '../pixel/standing.js';

// The whole game runs here on a canvas that only takes notes, with the listeners that the browser would call.
const SEED = +(process.env.SEED || 3),
  saved = {},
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
const hero = () => makeMember({ name: 'Corvin', cls: 'mage', race: 'human', ab: rollFor('mage', 'human', rng(SEED)).ab }),
  fresh = (seed = SEED) => {
    const S = newGame(seed, hero());
    S.stage = 'town';
    return S;
  };
{
  const S = fresh();
  S.party[0].trod = 1;
  saved['ninthbell.pixel.saga'] = JSON.stringify(S);
} // or the first way down begins with the choice of spells
const J = await import('../pixel/journal.js'),
  { ui, tw } = await import('../pixel/draw.js');
await import('../pixel/view.js');
const B = globalThis.bell;
let clock = 1e6;
const frame = () => {
    words.length = 0;
    clock += 40;
    next(clock);
  },
  press = (key, o = {}) => {
    let kept = false;
    for (const f of on.keydown)
      f({
        key,
        code: o.code || key,
        preventDefault() {
          kept = true;
        },
        ...o,
      });
    return kept;
  };
const click = (x, y, pointerType = 'mouse') => {
  frame();
  for (const k of ['pointerdown', 'pointerup'])
    for (const f of on[k] || []) f({ type: k, pointerType, clientX: x, clientY: y, button: 0, pointerId: 1, preventDefault() {} });
};

const quest = (S, id) => J.questsOf(S).find(q => q.id === id),
  all = S =>
    J.bookOf(S)
      .pages.flat()
      .map(r => r.s)
      .join(' ');
/** A game with everything on the first `deep` levels settled, or only looked at. */
function visited(deep, { settled = true, seed = SEED } = {}) {
  const S = fresh(seed);
  for (let d = 1; d <= deep; d++) {
    descend(S, d);
    for (const t of S.levels[d].things)
      if (t.k === 'event') {
        S.heard[t.event + '/a:0'] = 1;
        t.used = settled;
      } else if (t.k === 'note') t.used = settled;
  }
  return S;
}
const FLAGS = [
  'odile',
  'kind',
  'wat',
  'prior',
  'corvane',
  'founder',
  'shoe',
  'name',
  'written',
  'paid1',
  'paid2',
  'edda',
  'tam',
  'ringback',
  'isaude',
  'isaudetold',
  'tobin',
  'tobintold',
  'jem',
  'jemtold',
  'clappers',
  'clapperstold',
  'list',
  'mrspell',
  'childtold',
  'beds',
  'soldiers',
  'toldsoldiers',
  'word',
  'lantern',
  'lanterns',
  'pellno',
  'resttold',
];
const NODES = Object.values(TALK)
  .flatMap(T => Object.keys(T.nodes).map(k => `${T.id}/${k}:0`))
  .concat('odo/b:0', 'guard/b:0', 'ropes/b:0', 'corvane:before/beds:0');
/** Games in every state that anybody can think of, and some that cannot be reached. */
function* states(n = 70) {
  const r = rng(SEED * 77);
  for (let i = 0; i < n; i++) {
    const S = visited(1 + (i % 6), { settled: false, seed: i }),
      k = r();
    for (const L of Object.values(S.levels)) {
      for (const t of L.things) t.used = r() < k;
      for (const q of L.rooms) q.cleared = r() < k;
    }
    for (const f of FLAGS) if (r() < k) S.flags[f] = 1;
    for (const h of NODES) if (r() < k) S.heard[h] = 1;
    S.tally = { fights: i, foes: i * 9, fell: i % 4 };
    yield S;
  }
}
const ANYWHERE = [...states()];

test('a new game has one quest, and nothing of what is to come', () => {
  const S = fresh();
  assert.deepEqual(
    J.questsOf(S).map(q => [q.id, q.done]),
    [['bell', false]],
  );
  assert.deepEqual(J.notesOf(S), []);
  assert.deepEqual(J.leftOf(S), []);
  const t = all(S);
  assert.ok(t.replace(/\s+/g, ' ').includes('Speak to Odile Marrick, the reeve'));
  for (const w of [
    'Ysolde',
    'child',
    'girl',
    'Corvane',
    'Halvard',
    'Morrow',
    'Aldous',
    'Tam',
    'Tobin',
    'Jem',
    'Isaude',
    'tongue',
    'tenth',
    'Compline',
    'lantern',
    'father',
  ])
    assert.ok(!t.includes(w), w);
});

test('nothing is told before the party can know it', () => {
  for (const S of ANYWHERE) {
    const f = S.flags,
      t = [...J.questsOf(S).map(q => q.n + ' ' + q.t), ...J.deedsOf(S).flatMap(q => q.L)].join(' ');
    if (!f.name && !f.written) assert.doesNotMatch(t, /Ysolde/);
    if (!check({ flag: 'corvane' }, S) && !check({ flag: 'founder' }, S))
      assert.doesNotMatch(t, /child is ringing|tenth bell|deaf|child at the rope/);
    if (!f.mrspell && !f.childtold) assert.doesNotMatch(t, /mother of Pell|his mother/);
    if (!f.lanterns) assert.doesNotMatch(t, /potion on the wick/);
    if (!f.word) assert.doesNotMatch(t, /Compline/);
    if (!check({ flag: 'prior' }, S)) assert.doesNotMatch(t, /Prior Aldous (has fallen|fell)/);
  }
});

test('every quest begins, goes on and ends with what has happened', () => {
  const steps = {
    tam: ['edda', 'tam', 'ringback'],
    isaude: ['', 'isaude', 'isaudetold'],
    tobin: ['', 'tobin', 'tobintold'],
    jem: ['', 'jem', 'jemtold'],
    clappers: ['', 'clappers', 'clapperstold'],
    pell: ['list', 'mrspell', 'childtold'],
    soldiers: ['', 'soldiers', 'toldsoldiers'],
    name: ['shoe', 'name', 'written'],
    lantern: ['lantern', 'pellno', 'lanterns'],
    odile: ['prior', 'paid1', 'corvane', 'paid2'],
    tenth: ['corvane', 'founder'],
    beds: ['beds', 'corvane'],
  };
  for (const [id, L] of Object.entries(steps)) {
    const S = fresh();
    assert.equal(quest(S, id), undefined, id);
    let was = null;
    for (const f of L) {
      if (!f) continue;
      S.flags[f] = 1;
      const q = quest(S, id);
      assert.ok(q, `${id}: ${f}`);
      assert.notEqual(q.t, was);
      assert.equal(q.done, f === L.at(-1), `${id}: ${f}`);
      was = q.t;
    }
    assert.equal(J.questsOf(S).at(-1).done, true, 'what is done stands last');
  }
  const S = fresh(),
    told = new Set();
  for (const f of ['', 'odile', 'prior', 'corvane', 'founder']) {
    if (f) S.flags[f] = 1;
    told.add(quest(S, 'bell').t);
    assert.equal(quest(S, 'bell').done, false);
  }
  assert.equal(told.size, 5);
  S.flags.end_home = 1;
  assert.equal(quest(S, 'bell').done, true);
});

test('what somebody in town asks for becomes a quest once they have said it', () => {
  for (const [node, id] of [
    ['bastien/boy', 'tobin'],
    ['anselm/down', 'isaude'],
    ['innkeeper/gran', 'name'],
    ['perpetua/rec', 'name'],
  ]) {
    const S = fresh();
    S.heard[node + ':0'] = 1;
    assert.equal(quest(S, id)?.done, false, node);
  }
});

test('something in the halls that was looked at and left is written down until it is settled', () => {
  const S = visited(3, { settled: false }),
    id = Object.keys(EVENTS).find(k => J.leftOf(S).some(([n]) => n === EVENTS[k].n));
  assert.ok(id);
  assert.ok(quest(S, 'isaude') && quest(S, 'beds') && quest(S, 'clappers'));
  const T = visited(3);
  assert.deepEqual(J.leftOf(T), []);
  const U = visited(1, { settled: false });
  U.heard = {};
  assert.deepEqual(J.leftOf(U), [], 'and nothing that nobody has seen');
  assert.deepEqual(
    J.questsOf(U).map(q => q.id),
    ['bell'],
  );
});

test('a note can be read again after it has been read, and not before', () => {
  const S = fresh();
  descend(S, 1);
  const t = S.levels[1].things.find(q => q.k === 'note');
  assert.deepEqual(J.notesOf(S), []);
  assert.ok(meet(S, t.id, true));
  assert.deepEqual(J.notesOf(S), [{ id: t.note, d: 1, n: NOTES[t.note].n, t: NOTES[t.note].t }]);
  assert.ok(all(S).includes(NOTES[t.note].t));
  const { pages, first } = J.bookOf(visited(6));
  for (const { n } of J.notesOf(visited(6)))
    assert.ok(
      pages
        .slice(first[2])
        .flat()
        .some(r => n.startsWith(r.s)),
      n,
    );
});

test('whatever has happened, every line fits on its page and no two share a line', () => {
  let longest = 0;
  for (const S of ANYWHERE) {
    const { pages, first } = J.bookOf(S);
    longest = Math.max(longest, pages.length);
    assert.equal(pages.length % 2, 0);
    assert.deepEqual(
      first.map(p => p % 2),
      [0, 0, 0],
    );
    pages.forEach((P, i) => {
      assert.equal(new Set(P.map(r => r.y)).size, P.length);
      for (const r of P) {
        assert.ok(r.x + tw(r.s) + 2 <= J.PAGE[0].w, r.s);
        assert.ok(r.y >= (first.includes(i) ? 3 : 0) && r.y < J.ROWS);
      }
    });
    const t = pages
      .flat()
      .map(r => r.s)
      .join(' ');
    for (const q of J.questsOf(S)) assert.ok(t.includes(q.t), q.t);
    assert.ok(t.includes(GOALS(S)));
  }
  assert.ok(longest > 8);
});

test('the pages are drawn without words over each other, and all of them can be reached', () => {
  const S = B.S,
    T = visited(6);
  for (const f of FLAGS) T.flags[f] = 1;
  T.tally = { fights: 9, foes: 80, fell: 2 };
  toTown(T);
  for (const k in S) delete S[k];
  Object.assign(S, T);
  B.game.resume();
  frame();
  press('j');
  assert.ok(J.journal.open);
  const { pages } = J.bookOf(S),
    seen = new Set();
  for (let i = 0; i < pages.length; i += 2) {
    ui.ptr = { x: -1, y: -1 };
    frame();
    for (const [i, a] of words.entries()) {
      assert.ok(a[0] >= 14 && a[0] + a[2] <= 466, `${a}`);
      assert.ok(a[1] >= 3 && a[1] <= 262);
      for (const b of words.slice(i + 1))
        if (Math.abs(a[1] - b[1]) < 8) assert.ok(a[0] + a[2] <= b[0] + 2 || b[0] + b[2] <= a[0] + 2, `${a} | ${b}`);
    }
    seen.add(words.map(String).join());
    assert.ok(press('ArrowRight'));
  }
  assert.equal(seen.size, pages.length / 2);
  press('Escape');
  assert.ok(!J.journal.open);
});

test('J opens it in the street and in the halls, and J, F, Enter, Escape and the cross close it', () => {
  const S = B.S;
  for (const stage of ['town', 'walk']) {
    if (stage === 'walk') B.game.descend(1);
    else toTown(S);
    frame();
    for (const key of ['j', 'J', 'f', 'Enter', 'Escape']) {
      press('j');
      assert.ok(J.journal.open, stage);
      frame();
      press(key, { repeat: true });
      assert.ok(J.journal.open, 'a key that is only held closes nothing');
      press(key);
      assert.ok(!J.journal.open, key);
      assert.equal(B.game.title, false, 'and Escape does not lead to the title');
    }
    press('j');
    click(437, 12);
    assert.ok(!J.journal.open);
    const b = [454, 258];
    click(...b);
    assert.ok(J.journal.open, 'the button "Journal"');
    click(437, 12, 'touch');
    assert.ok(!J.journal.open);
  }
  S.stage = 'reward';
  press('j');
  assert.ok(!J.journal.open, 'not on other screens, where the story may be a step further than what has been said');
  S.stage = 'walk';
});

test('nobody walks and nothing else happens behind the open journal', async () => {
  const S = B.S,
    { walkPos, mapShown } = await import('../pixel/walk.js'),
    { sheet } = await import('../pixel/character.js');
  S.camps = 1;
  B.game.descend(1);
  frame();
  press('w', { code: 'KeyW' });
  press('j');
  const was = JSON.stringify([walkPos(), S]);
  for (const [k, code] of [
    ['w', 'KeyW'],
    ['a', 'KeyA'],
    ['Tab', 'Tab'],
    ['r', 'KeyR'],
    ['c', 'KeyC'],
    ['t', 'KeyT'],
    [' ', 'Space'],
  ]) {
    press(k, { code });
    frame();
  }
  click(100, 120);
  click(400, 120);
  click(230, 250);
  assert.ok(J.journal.open && !mapShown() && !sheet.id);
  assert.equal(S.stage, 'walk');
  press('j');
  assert.equal(JSON.stringify([walkPos(), S]), was);
  for (let i = 0; i < 5; i++) frame();
  assert.equal(JSON.stringify(walkPos()), JSON.stringify(JSON.parse(was)[0]), 'and nobody walks on afterwards');
});

test('a finger or a click on a page turns it, and a tab leads to its chapter', () => {
  press('j');
  frame();
  const page = () => {
      ui.ptr = { x: -1, y: -1 };
      frame();
      return words.map(String).join();
    },
    one = page();
  click(400, 150, 'touch');
  const two = page();
  assert.notEqual(two, one);
  click(80, 150, 'touch');
  assert.equal(page(), one);
  click(80, 150);
  assert.equal(page(), one, 'there is nothing before the first page');
  press('3');
  const notes = page();
  press('1');
  assert.equal(page(), one);
  const tab = ui.hot.find(b => b.tipKey?.chapter === 2);
  click(tab.x + 5, 8);
  assert.equal(page(), notes);
  press('j');
});

test('a game from an earlier version has a journal, and opening it changes nothing in the save', () => {
  const S = visited(4);
  Object.assign(S.flags, { shoe: 1, tam: 1, boss2: 1, prior: 1, list: 1 });
  for (const k of ['heard', 'told', 'tally', 'camps', 'bag']) delete S[k];
  const O = load(JSON.stringify(S));
  assert.ok(O);
  const was = JSON.stringify(O);
  assert.ok(all(O).length > 500);
  assert.equal(JSON.stringify(O), was);
  for (const id of ['bell', 'name', 'tam', 'pell', 'odile', 'clappers']) assert.equal(quest(O, id)?.done, false, id);
  assert.ok(J.notesOf(O).length > 6);
  delete O.heard;
  delete O.tally;
  assert.ok(all(O).length > 500, 'not even without what loading adds');
});

test('what somebody in the story sends the party to is there in every new game', () => {
  for (const id of ['tobin', 'guard', 'isaude', 'tam']) {
    assert.ok(FIRST.includes(id));
    for (let i = 0; i < 60; i++)
      assert.ok(
        deal(rng(SEED + i))
          [EVENTS[id].depth].events.slice(0, 3)
          .includes(id),
        id,
      );
  }
});

test('the button stands clear of the words in the street, in every house and on the lists inside them', async () => {
  const S = B.S,
    { openPlace, inPlace } = await import('../pixel/town.js');
  S.flags.spoke_innkeeper = 9;
  const clear = where => {
    ui.ptr = { x: -1, y: -1 };
    frame();
    const b = ui.hot.find(q => q.s === '(J)ournal'),
      L = new Set(words.filter(([x, y, w]) => y > 249 && x < 478 && x + w > 417).map(q => q.join('/')));
    // The list for comparing everybody at the inn covers the bottom, and the key still works there.
    // Only its name and its key.
    if (b) assert.equal(L.size, 2, `${where}: ${[...L]}`);
    if (!where.includes('list')) assert.ok(b, where);
  };
  toTown(S);
  openPlace();
  clear('street');
  for (const k of ['inn', 'forge', 'shop', 'chapel', 'gate']) {
    openPlace(k);
    clear(k);
    assert.equal(inPlace(), k);
    press('j');
    assert.ok(J.journal.open);
    press('Escape');
    assert.equal(inPlace(), k, 'Escape closes only the journal');
    frame();
    const more = ui.hot.find(b => b.tipKey?.swap || (k === 'inn' && b.w === 118 && b.h === 17));
    if (more) {
      more.fn();
      clear(k + ', the list');
    }
  }
  openPlace();
});

test('a second click in the same place straight after a deal does nothing, and a sale can be undone', async () => {
  const S = B.S,
    { openPlace } = await import('../pixel/town.js');
  toTown(S);
  S.flags.spoke_innkeeper = 9;
  S.gold = 900;
  S.party[0].pack = [Object.keys(GEAR)[0]];
  frame();
  openPlace('shop');
  for (let i = 0; i < 12; i++) frame();
  const at = f => {
      frame();
      const b = ui.hot.findLast(f);
      return [b.x + b.w / 2, b.y + b.h / 2];
    },
    was = S.gold;
  ui.hot.find(b => b.tipKey?.pack === 0).fn();
  const [x, y] = at(b => /^Sell/.test(b.s));
  click(x, y);
  const paid = S.gold;
  assert.ok(paid > was);
  assert.ok(!S.party[0].pack.length);
  S.party[0].pack = [Object.keys(GEAR)[1]];
  ui.hot.push({ x: x - 5, y: y - 5, w: 10, h: 10, fn: () => assert.fail('too soon') });
  click(x, y);
  S.party[0].pack = [];
  assert.equal(S.gold, paid);
  const back = at(b => /^Undo/.test(b.s));
  click(...back);
  assert.equal(S.gold, was, 'another button works at once');
  assert.equal(S.party[0].pack.length, 1);
  openPlace();
});
test('mages and clerics choose before the first step into the abbey, and only that once', () => {
  const S = B.S;
  toTown(S);
  delete S.party[0].trod;
  B.game.descend(1);
  assert.equal(S.stage, 'spells');
  frame();
  press('Enter');
  if (S.stage === 'spells') press('Enter');
  assert.equal(S.stage, 'walk');
  assert.ok(!S.first);
  toTown(S);
  B.game.descend(1);
  assert.equal(S.stage, 'walk');
  const was = S.party;
  toTown(S);
  S.party = [makeMember({ name: 'Ada', cls: 'cleric', race: 'human', ab: rollFor('cleric', 'human', rng(4)).ab })];
  B.game.descend(1);
  assert.equal(S.stage, 'spells', 'a cleric chooses prayers');
  frame();
  press('Enter');
  if (S.stage === 'spells') press('Enter');
  assert.equal(S.stage, 'walk');
  S.party = was;
});
test('nobody goes through the gate with spells still to choose, and used ones need a night at the inn first', () => {
  const S = B.S,
    was = S.party;
  toTown(S);
  const m = makeMember({ name: 'Ada', cls: 'mage', race: 'human', ab: rollFor('mage', 'human', rng(4)).ab });
  m.trod = 1;
  S.party = [m];
  const [k] = m.spells;
  m.spells.pop();
  m.spent = { [k]: 1 };
  B.game.descend(1);
  assert.equal(S.stage, 'town', 'a used spell cannot be exchanged at the gate');
  m.spent = {};
  B.game.descend(1);
  assert.equal(S.stage, 'spells');
  frame();
  press('Enter');
  press('Enter');
  assert.equal(S.stage, 'spells');
  m.spells.push(k);
  press('Enter');
  assert.equal(S.stage, 'walk');
  S.party = was;
});
test('Enter goes on from the title, and Escape leads back to the game', () => {
  B.game.toTitle();
  frame();
  assert.ok(B.game.title);
  press('Enter');
  assert.equal(B.game.title, false);
  B.game.toTitle();
  press('Escape');
  assert.equal(B.game.title, false);
});

test('the journal says what Vessen thinks of the party', () => {
  const S = newGame(SEED, hero()),
    says = fame => J.deedsOf({ ...S, fame })[0].L[1];
  assert.equal(says(0), 'Vessen has not made up its mind about us.');
  assert.equal(says(LIKED), 'Vessen trusts us.');
  assert.equal(says(WARY), 'Vessen does not trust us.');
});
