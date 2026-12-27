// What lasts between games: the book of games that came to an end, the find that one hero leaves, and the pack of a party that fell.
import test from 'node:test'; import assert from 'node:assert/strict';
import { game, person, rnd, SEED } from './sim/games.mjs';
import * as Saga from '../pixel/saga.js'; import * as Market from '../pixel/market.js'; import * as Past from '../pixel/past.js';
import { GEAR } from '../pixel/rules.js'; import { ENDINGS, optionsOf, textOf, talkOf, hasNews } from '../pixel/story.js';
import { roomAt } from '../pixel/dungeon.js';

// The whole game runs here on a canvas that only takes notes, with the listeners that the browser would call.
const saved = {}, on = {}, words = [];
const listen = (k, f) => { (on[k] ||= []).push(f); }, sheetOf = main => {
  const c = { width: 0, height: 0, style: {}, addEventListener: listen, getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 270 }), setPointerCapture() {} };
  const q = new Proxy({ canvas: c }, { get: (o, k) => k in o ? o[k] : k === 'drawImage' ? (s, x, y, w) => { if (main && s.height === 18) words.push([x, y, w ?? s.width / 2]); } : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  c.getContext = () => q; return c;
};
const main = sheetOf(true); let next = null;
Object.assign(globalThis, { document: { getElementById: () => main, createElement: () => sheetOf(false) }, matchMedia: () => ({ matches: false }), window: globalThis, innerWidth: 960, innerHeight: 540, devicePixelRatio: 1, addEventListener: listen, requestAnimationFrame: f => { next = f; },
  localStorage: { getItem: k => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; }, removeItem: k => { delete saved[k]; } }, ImageData: class { constructor(w, h) { this.data = new Uint8ClampedArray(w * h * 4); } } });
const KEY = { saga: 'ninthbell.pixel.saga', book: 'ninthbell.pixel.book' };
/** A game that is over, whose hero wears these. */
const over = (seed, end, finds = [], classes = ['fighter', 'thief']) => { const S = game(seed, classes); Saga.descend(S, 1); S.party[0].finds = finds; if (end === Past.FELL) { S.grim = true; S.stage = 'lost'; } else { S.flags[ENDINGS[end].if.flag] = 1; S.deepest = 6; S.stage = 'done'; } return S; };
saved[KEY.saga] = JSON.stringify(over(SEED, 'home', ['helm', 'ring', 'sword2']));
const { ui } = await import('../pixel/draw.js'), { opt } = await import('../pixel/screens.js'), { shelf } = await import('../pixel/shelf.js'), { deedsOf, leftOf } = await import('../pixel/journal.js'); await import('../pixel/view.js');
let clock = 1e6; const frame = () => { clock += 40; next(clock); }, press = (key, code = key) => { for (const f of on.keydown) f({ key, code, preventDefault() {} }); }, book = () => Past.load(saved[KEY.book]);
const show = S => { const N = talkOf(S.talk.id).nodes[S.talk.node]; return { t: textOf(N, S), O: optionsOf(N, S) }; }, start = (seed, past, classes = ['fighter', 'cleric']) => { const S = game(seed, classes); S.past = past; return S; };

test('a game that is over is written down once, with who was there and how it ended', () => {
  const L = [], S = over(5, 'eight', ['ring', 'gravemark']); S.party[1].tale = { id: 'kit', at: 3, end: 'b' }; const e = Past.write(L, S, 'eight'); assert.equal(Past.write(L, S, 'eight'), e); assert.equal(L.length, 1);
  assert.deepEqual([e.end, e.d, e.keep, e.tales], ['eight', 6, 'gravemark', ['kit:b']]); assert.deepEqual(e.party.map(m => m.cls), ['fighter', 'thief']);
  Past.write(L, over(6, Past.FELL, ['ring']), Past.FELL); assert.deepEqual([L[1].d, L[1].left, L[1].keep], [1, 'ring', null]);
  assert.deepEqual(Past.load(Past.save(L)), L); const { ends, tales } = Past.seen(L); assert.deepEqual(ends, { eight: 1, fallen: 1 }); assert.deepEqual([...tales], ['kit']);
  for (let i = 0; i < 250; i++) Past.write(L, over(100 + i, 'home'), 'home'); assert.equal(L.length, 200); assert.equal(L.at(-1).id, 349);
});

test('a broken book is an empty one, and an entry that cannot be used does not spoil the others', () => {
  for (const t of [null, '', '{', '[]', '{"games":4}', 'null']) assert.deepEqual(Past.load(t), []);
  const L = []; Past.write(L, over(1, 'home', ['ring']), 'home'); const bad = JSON.parse(Past.save(L)); bad.games.push(null, { end: 'home', party: [] }, { end: 'home', party: [{ name: 'X', cls: 'baker', race: 'human' }] }); bad.games[0].keep = 'nothing'; bad.games[0].party[0].finds.push('nothing');
  const [e, ...more] = Past.load(JSON.stringify(bad)); assert.equal(more.length, 0); assert.equal(e.keep, null); assert.deepEqual(e.party[0].finds, ['ring']);
});

test('a new game gets the find of the last hero who saw an ending, and the pack of the last party that fell', () => {
  assert.equal(Past.bequest([]), null); const L = []; Past.write(L, over(1, 'home', ['ring']), 'home'); Past.write(L, over(2, Past.FELL, ['helm']), Past.FELL); Past.write(L, over(3, 'break', ['steady']), 'break');
  const P = Past.bequest(L); assert.equal(P.gift.k, 'steady'); assert.deepEqual([P.grave.k, P.grave.d, P.grave.id, P.grave.others.length], ['helm', 1, 2, 1]);
  L[2].keep = 'helm'; assert.equal(Past.bequest(L).grave.k, null, 'the same find is not there twice'); L[1].found = 1; assert.equal(Past.bequest(L).grave, undefined);
  const S = Saga.newGame(SEED, person('fighter', rnd(1)), false, P), T = Saga.newGame(SEED, person('fighter', rnd(1))); assert.equal(S.s, T.s, 'it takes no dice from the rest of the game'); assert.equal(T.past, undefined); assert.notEqual(S.past.gift, P.gift);
});

test('Joss hands over the parcel once the party has been down far enough, and only once', () => {
  for (const [k, d] of [['ring', 1], ['greaves', 1], ['sword2', 2], ['gravemark', 3]]) {
    const S = start(SEED, { gift: { k, by: 'Marigold' } }); for (let q = 0; q < d; q++) { S.deepest = q; assert.ok(!Past.waiting(S), k); Saga.speak(S, 'innkeeper'); assert.equal(S.talk.id, 'innkeeper'); S.talk = null; }
    S.deepest = d; S.stage = 'town'; assert.ok(hasNews(S, 'innkeeper')); assert.ok(!Saga.usable(S).includes(k), 'it is not found anywhere else'); Saga.speak(S, 'innkeeper'); assert.equal(S.talk.id, 'past:gift'); const { t, O } = show(S); assert.match(t, /Marigold/); assert.doesNotMatch(t, /[{}]/);
    Market.answer(S, O[0]); assert.ok(S.talk.said.includes(GEAR[k].n)); assert.equal([...S.party.flatMap(m => m.finds), ...S.bag].filter(q => q === k).length, 1); Market.goOn(S); Saga.goOn(S, 'town'); assert.equal(S.stage, 'town');
    assert.ok(!Past.waiting(S)); Saga.speak(S, 'innkeeper'); assert.equal(S.talk.id, 'innkeeper'); assert.ok(deedsOf(S)[0].L.some(s => /Marigold/.test(s))); assert.ok(Saga.load(JSON.stringify(S)).past.gift.had);
  }
  const S = start(SEED, { gift: { k: 'circlet', by: 'Marigold' } }, ['fighter', 'thief']); S.deepest = 1; Saga.speak(S, 'innkeeper'); Market.answer(S, show(S).O[0]); assert.deepEqual(S.bag, ['circlet']); assert.match(S.talk.gains.join(), /into the bag/);
});

test('the pack of a fallen party lies on its level, in the halls, and can be left for later', () => {
  for (let d = 1; d <= 6; d++) for (const k of ['helm', null]) {
    const S = start(SEED + d, { grave: { k, by: 'Marigold', others: ['Tam', 'Ivo'], d, id: 9 } }); for (let q = 1; q <= 6; q++) assert.equal(Saga.levelAt(S, q).things.filter(t => t.event === 'past:place').length, +(q === d));
    Saga.descend(S, d); const t = S.levels[d].things.find(q => q.event === 'past:place'), book = [{ id: 9 }]; assert.equal(roomAt(S.levels[d], t.x, t.y), null); Saga.meet(S, t.id); assert.match(show(S).t, /Marigold\. Below it are the names of Tam and Ivo\./);
    Market.answer(S, show(S).O[1]); Saga.goOn(S, 'walk'); assert.ok(!t.used); assert.ok(!Past.cross(book, S)); assert.deepEqual(leftOf(S), [['Somebody Was Here Before', d]]);
    const had = S.potions; Saga.meet(S, t.id); Market.answer(S, show(S).O[0]); assert.match(S.talk.said, k ? /Gatekeeper's Helm/ : /two healing potions/); Market.goOn(S); Saga.goOn(S, 'walk'); assert.ok(t.used); assert.equal(S.potions - had, k ? 0 : 2); if (k) assert.ok(S.party.some(m => m.finds.includes(k)));
    assert.ok(Past.cross(book, S)); assert.equal(book[0].found, 1); assert.ok(!Past.cross(book, S)); assert.deepEqual(leftOf(S), []); assert.ok(deedsOf(S).some(q => q.L.some(s => /pack/.test(s))));
  }
});

const B = globalThis.bell, G = B.game, click = (pred, what) => { const b = ui.hot.findLast(pred); assert.ok(b?.fn, what); b.fn(); frame(); }, kept = () => JSON.parse(saved[KEY.saga]);
const hero = (n, finds = []) => ({ ...person('fighter', rnd(n)), name: 'Marigold', finds });

test('the ending asks what to leave, and the next game has it, unless the setting says "Never"', () => {
  assert.deepEqual(book(), []); G.resume(); frame(); assert.equal(book().length, 1); assert.equal(book()[0].keep, 'sword2', 'the best find, if nothing is chosen');
  for (let i = 0; i < 20 && !ui.hot.some(b => b.tipKey?.leave); i++) { press('f'); frame(); } assert.deepEqual(ui.hot.filter(b => b.tipKey?.leave).map(b => b.tipKey.leave).sort(), ['helm', 'ring', 'sword2']);
  click(b => b.tipKey?.leave === 'ring', 'a find to leave'); assert.equal(book()[0].keep, 'ring'); press('f'); frame(); press('f'); frame(); assert.equal(B.S.stage, 'done', 'the last page is left with its button only'); click(b => b.w === 110 && b.y === 222, 'back to the title');
  assert.equal(B.S, null); assert.equal(book().length, 1, 'deleting the game leaves the book as it was'); assert.equal(G.title, true);
  click(b => b.w === 84, 'Earlier games'); assert.ok(shelf()); press('Escape'); frame(); assert.ok(!shelf());
  G.start(hero(1), false); assert.equal(kept().past.gift.k, 'ring'); opt.past = false; G.start(hero(2), false); assert.equal(kept().past, undefined); opt.past = true;
});

test('a party whose game is over is written down, and its pack is crossed off once it has been taken', () => {
  G.start(hero(3, ['helm']), true); G.act(S => { Saga.descend(S, 1); S.enc = { room: S.levels[1].rooms[0].id, door: 0, seed: 1 }; Saga.lose(S); }); frame(); frame(); const e = book().at(-1); assert.deepEqual([e.end, e.d, e.left], [Past.FELL, 1, 'helm']); assert.equal(book().filter(q => q.id === e.id).length, 1);
  G.start(hero(4), false); assert.equal(kept().past.grave.id, e.id); G.act(S => { Saga.descend(S, 1); }); assert.ok(!book().at(-1).found); G.act(S => { Saga.meet(S, 'past:place'); return Market.answer(S, show(S).O[0]); }); assert.equal(book().at(-1).found, 1);
  G.start(hero(5), false); assert.equal(kept().past.grave, undefined);
});

test('a game that may be tried again is not over, and nothing is written down', () => {
  const n = book().length; G.start(hero(6), false); G.act(S => { Saga.descend(S, 1); S.enc = { room: S.levels[1].rooms[0].id, door: 0, seed: 1 }; Saga.lose(S); }); frame(); assert.equal(book().length, n);
});
