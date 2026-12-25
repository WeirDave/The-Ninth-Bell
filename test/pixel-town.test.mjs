// The town of the pixel game: what everything costs, who can be hired, what answers do, and whether every screen can be drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GEAR, rng } from '../pixel/rules.js';
import { makeMember, rollFor, CLASSES } from '../pixel/party.js';
import { newGame, restock, toTown } from '../pixel/saga.js';
import { TALK, EVENTS, BOSS, talkOf, optionsOf, GOALS } from '../pixel/story.js';
import * as M from '../pixel/market.js';

const SEED = +(process.env.SEED || 3), copy = q => JSON.parse(JSON.stringify(q));
function game(cls = 'mage', gold = 1000, seed = SEED) {
  const S = newGame(seed, makeMember({ name: 'Corvin', cls, race: 'human', ab: rollFor(cls, 'human', rng(seed)).ab }));
  S.gold = gold; S.stage = 'town'; M.settle(S);
  return S;
}

test('people are hired for their fee, up to a party of four, in any mix of classes', () => {
  const S = game();
  for (let i = 0; i < 3; i++) {
    const m = S.recruits[0], before = S.gold;
    assert.equal(M.hire(S, m.id), true);
    assert.equal(S.gold, before - m.paid); assert.equal(S.party.at(-1), m); assert.ok(!S.recruits.includes(m)); assert.equal(m.fee, undefined);
  }
  assert.equal(M.hire(S, S.recruits[0].id), false, 'a fifth person'); assert.equal(S.party.length, 4);
  assert.equal(new Set(S.party.map(m => m.id)).size, 4);
  const T = game('thief'); T.recruits.forEach(m => { m.cls = 'thief'; });
  for (let i = 0; i < 3; i++) assert.ok(M.hire(T, T.recruits[0].id));
  assert.ok(T.party.every(m => m.cls === 'thief'));
  const P = game('mage', 0), same = copy(P);
  assert.equal(M.hire(P, P.recruits[0].id), false); assert.equal(M.hire(P, 'nobody'), false); assert.deepEqual(copy(P), same, 'a refusal changes nothing');
});

test('somebody hired by mistake can be sent back for the whole fee, and what they carry stays', () => {
  const S = game(), id = S.recruits[0].id, gold = S.gold, fee = S.recruits[0].fee;
  M.hire(S, id); S.party[1].finds.push('boots');
  assert.equal(M.refundOf(S, S.party[1]), fee); assert.equal(M.dismiss(S, id), true);
  assert.equal(S.gold, gold); assert.deepEqual(S.bag, ['boots']); assert.equal(S.recruits.find(m => m.id === id).fee, fee);
  assert.equal(M.dismiss(S, S.party[0].id), false, 'the first of the party cannot be sent away'); assert.equal(S.party.length, 1);
});

test('an old companion waits at the inn for nothing, once, and the inn and the shop are new after a trip', () => {
  const S = game(), id = S.recruits[0].id; M.hire(S, id);
  const faces = S.recruits.map(m => m.id).join(); assert.equal(M.settle(S), false, 'nothing changes during one visit');
  toTown(S); assert.equal(M.settle(S), true); assert.notEqual(S.recruits.map(m => m.id).join(), faces);
  assert.equal(M.refundOf(S, S.party[1]), 0); const gold = S.gold; M.dismiss(S, id); assert.equal(S.gold, gold);
  toTown(S); M.settle(S); assert.equal(S.recruits.filter(m => m.id === id).length, 1); assert.equal(S.recruits.find(m => m.id === id).fee, 0);
  assert.ok(M.hire(S, id)); assert.equal(S.gold, gold); assert.equal(M.refundOf(S, S.party[1]), 0, 'and never pays anything back');
  restock(S); M.settle(S); assert.ok(!S.recruits.some(m => m.id === id), 'nobody is in two places');
});

test('the chapel heals, binds wounds for nothing, blesses once and calls back the dead', () => {
  const S = game(), hero = S.party[0], max = M.maxOf(hero); M.hire(S, S.recruits[0].id); const m = S.party[1];
  assert.equal(M.heal(S, hero.id), false, 'nobody pays for nothing'); hero.hp = 1; let gold = S.gold; const c = M.healCost(hero);
  assert.ok(c > 0); assert.ok(M.heal(S, hero.id)); assert.equal(hero.hp, max); assert.equal(S.gold, gold - c);
  hero.hp = 1; m.hp = 1;
  const both = M.healAllCost(S); gold = S.gold; assert.ok(M.healAll(S)); assert.equal(S.gold, gold - both);
  assert.equal(m.hp, M.maxOf(m));
  S.gold = 0; hero.hp = 1; assert.equal(M.heal(S, hero.id), false); assert.ok(M.tend(S));
  assert.equal(hero.hp, Math.ceil(max / 2)); assert.equal(M.tend(S), false);
  S.gold = 500; m.hp = 0; assert.equal(M.heal(S, m.id), false); assert.ok(M.raise(S, m.id)); assert.ok(m.hp > 0); assert.equal(S.gold, 500 - M.raiseCost(m));
  assert.ok(M.bless(S)); assert.equal(S.next.blessed, 1); assert.equal(M.bless(S), false);
});

test('finds are bought, worn, handed over and sold for half, and only by those who can use them', () => {
  const S = game('fighter'), f = S.party[0]; S.stock = ['sword2', 'cinder', 'cloak'];
  for (const id in GEAR) { assert.ok(M.priceOf(id) >= 50, id); assert.ok(M.worthOf(id) < M.priceOf(id)); }
  let gold = S.gold; assert.ok(M.buy(S, 'sword2', f.id)); assert.equal(S.gold, gold - M.priceOf('sword2'));
  assert.deepEqual(f.finds, ['sword2']); assert.ok(!S.stock.includes('sword2'));
  assert.equal(M.buy(S, 'sword2', f.id), false, 'it is sold');
  assert.ok(M.buy(S, 'cinder', f.id)); assert.deepEqual(f.finds, ['cinder'], 'one weapon at a time'); assert.deepEqual(S.bag, ['sword2']);
  if (!M.fits('cloak', f)) assert.equal(M.buy(S, 'cloak', f.id), false);
  gold = S.gold; assert.ok(M.sell(S, 'cinder', f.id)); assert.equal(S.gold, gold + M.worthOf('cinder')); assert.deepEqual(f.finds, []);
  assert.ok(M.give(S, 'sword2', f.id)); assert.deepEqual(S.bag, []); assert.deepEqual(f.finds, ['sword2']);
  assert.ok(M.takeOff(S, 'sword2', f.id)); assert.deepEqual(S.bag, ['sword2']);
  assert.equal(M.sell(S, 'plate'), false); S.gold = 24; assert.equal(M.buyPotion(S), false); S.gold = 25;
  const n = S.potions; assert.ok(M.buyPotion(S)); assert.equal(S.potions, n + 1); assert.equal(S.gold, 0);
});

test('the shop always has something that the party can use', () => {
  for (const cls in CLASSES) for (let s = 1; s < 12; s++) {
    const S = game(cls, 0, s * 7 + SEED); assert.equal(new Set(S.stock).size, 3); assert.ok(S.stock.some(id => M.fits(id, S.party[0])), cls);
  }
});

test('the smith improves each thing three times, for 40, 70 and 100 gold', () => {
  const S = game(), m = S.party[0], paid = [];
  for (let i = 0; i < 3; i++) { const was = S.gold; assert.ok(M.forge(S, m.id, 'w')); paid.push(was - S.gold); }
  assert.deepEqual(paid, [40, 70, 100]); assert.equal(m.plus.w, 3); assert.equal(M.forge(S, m.id, 'w'), false);
  assert.match(M.called(m, 'w'), /\+3$/); S.gold = 39; assert.equal(M.forge(S, m.id, 'a'), false);
});

test('the line at the top always says what to do next', () => {
  const S = game('mage', 200), at = () => M.advice(S).place; assert.equal(at(), 'odile'); S.flags.odile = 1;
  assert.equal(at(), 'inn'); assert.equal(M.goalPlace(GOALS(S)), 'inn');
  while (S.party.length < 4) { S.gold = 200; M.hire(S, S.recruits[0].id); } assert.equal(at(), 'talents'); for (const m of S.party) m.points = 0; assert.equal(at(), 'gate');
  S.party[2].hp = 1; assert.equal(at(), 'chapel'); M.tend(S); S.party[1].points = 1; assert.equal(at(), 'talents');
  S.party[1].points = 0; S.party[3].hp = 0; S.gold = 500; assert.equal(at(), 'chapel');
  M.raise(S, S.party[3].id); S.deepest = 2; assert.equal(at(), 'forge'); S.gold = 0; assert.equal(at(), 'gate');
  const P = game('thief', 0); P.flags.odile = 1; P.party[0].points = 0; assert.equal(M.advice(P).place, 'gate', 'nobody is sent to the inn without gold');
  assert.deepEqual(M.levelsOpen(P), [1]); P.deepest = 4; assert.deepEqual(M.levelsOpen(P), [1, 2, 3, 4]);
});

test('somebody whom the story sends the party to comes first, and has the arrow', () => {
  const S = game('mage', 0); S.deepest = 2; Object.assign(S.flags, { odile: 1, tam: 1 }); assert.deepEqual(M.advice(S), { place: 'edda', t: GOALS(S) });
  S.flags.ringback = 1; S.flags.prior = 1; assert.deepEqual(M.advice(S), { place: 'odile', t: GOALS(S) });
});

test('the people who run a place can be spoken to inside it', () => {
  for (const [k, who] of [['inn', 'innkeeper'], ['forge', 'bastien'], ['chapel', 'anselm']]) {
    const G = stageOf(game()); openPlace(k); frame(G, () => drawTown(G));
    for (const b of [...ui.hot]) if (b.w === 96 && b.h === 18) b.fn(); assert.deepEqual(G.went, [who]);
  }
});

test('an answer rolls its chance, does what it says, and ends or leads on', () => {
  const talk = { id: 'x', n: 'A Box', who: null, start: 'a', nodes: { a: { t: 'A box.', o: [
    { n: 'Open it', p: 50, ok: { say: '{who} opens it.', fx: { gold: 20, flag: 'open' } }, bad: { say: 'It bites.', fx: { hp: -3 } } },
    { n: 'Pay', need: { gold: 10 }, to: 'b', fx: { gold: -10 } }, { n: 'Pick it', need: { cls: 'thief' }, ok: { say: 'Click.' } },
      { n: 'Leave', to: null, later: 1 }] }, b: { t: 'Thanks.', o: [{ n: 'Go', to: null }] } } };
  const S = game('mage', 50), at = () => optionsOf(talk.nodes[S.talk.node], S), start = () => { S.talk = { thing: 't1' }; M.openTalk(S, talk); };
  start(); assert.ok(M.answer(S, at()[0], () => .1)); assert.equal(S.talk.said, 'Corvin opens it.');
  assert.equal(S.gold, 70); assert.equal(S.flags.open, 1); assert.deepEqual(S.talk.gains, ['+20 gold']);
  assert.equal(M.answer(S, at()[0], () => .1), false, 'only once'); M.goOn(S); assert.equal(S.talk, null);
  assert.deepEqual(S.left, { thing: 't1', later: 0 });
  start(); const hp = S.party[0].hp; M.answer(S, at()[0], () => .9); assert.equal(S.talk.ok, false); assert.equal(S.party[0].hp, hp - 3);
  start(); assert.equal(M.answer(S, at()[2]), false, 'there is no thief'); assert.ok(M.answer(S, at()[1]));
  assert.equal(S.gold, 60); assert.equal(S.talk.node, 'b'); assert.ok(M.answer(S, at()[0]));
  assert.equal(S.talk, null);
  start(); M.answer(S, at()[3]); assert.deepEqual(S.left, { thing: 't1', later: 1 });
});

// ---------- the screens, drawn on a canvas that only takes notes

const over = [];
const context = c => new Proxy({ canvas: c }, {
  get: (o, k) => k in o ? o[k] : k === 'drawImage' ? (s, x, y) => {
    if (c.main && s.height === 9 && (x < 0 || x + s.width > 481)) over.push([x, y, s.width]);
  } : () => {},
  set: (o, k, v) => { o[k] = v; return true; },
});
const canvasLike = main => {
  const c = { main, width: 0, height: 0, addEventListener() {}, style: {} }; const q = context(c); c.getContext = () => q; return c;
};
const main = canvasLike(true);
globalThis.document = { getElementById: () => main, createElement: () => canvasLike(false) };
globalThis.matchMedia = () => ({ matches: false });
const { ui, wrap } = await import('../pixel/draw.js'), { drawTown, openPlace, townKey } = await import('../pixel/town.js'),
  { drawTalk, talkKey, hasFace } = await import('../pixel/talk.js');
function stageOf(S) {
  const G = { S, went: [], act: fn => fn(G.S) !== false, go: s => { S.stage = s; }, menu() {}, party() {}, talk: id => G.went.push(id),
    descend: d => G.went.push(d) };
  return G;
}
const frame = (G, draw, x = -1, y = -1) => {
  ui.now += 5000; ui.ptr = { x, y };
  ui.tip = ui.hot.findLast(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h)?.tipKey || null; ui.hot = [];
  draw();
};

test('every place in town can be drawn, pointed at and clicked, and no words leave the screen', () => {
  for (const n of [0, 1, 3]) {
    const S = game('mage', 400), G = stageOf(S);
    for (let i = 0; i < n; i++) { S.gold += 200; M.hire(S, S.recruits[i ? 0 : 1].id); } S.deepest = n * 2;
    S.bag.push(...Object.keys(GEAR).slice(0, n * 2));
    if (n) { S.party[1].hp = 3; S.party[0].finds.push('cloak'); }
    if (n > 1) S.party[2].hp = 0;
    for (const k of [null, 'inn', 'forge', 'chapel', 'shop', 'gate']) for (let y = 34; y < 226; y += 8) for (let x = 14; x < 470; x += 38) {
      openPlace(k); frame(G, () => drawTown(G), x, y);
      const b = ui.hot.findLast(q => x >= q.x && y >= q.y && x < q.x + q.w && y < q.y + q.h);
      const keep = copy(S); b?.fn?.(); frame(G, () => drawTown(G), x, y); G.S = Object.assign(S, keep);
    }
  }
  assert.deepEqual(over, []);
});

test('the arrow keys choose at the inn, Enter hires, and Escape goes back to the street', () => {
  const S = game('mage', 400), G = stageOf(S), key = k => townKey(G, { key: k }); openPlace(); assert.equal(key('Escape'), false);
  openPlace('inn'); frame(G, () => drawTown(G));
  const second = S.recruits[1].id; assert.ok(key('ArrowRight')); assert.ok(key('Enter'));
  assert.equal(S.party[1].id, second); assert.ok(key('Escape')); assert.equal(key('Escape'), false);
  openPlace('gate'); frame(G, () => drawTown(G)); assert.ok(key('Enter')); assert.deepEqual(G.went, [1]);
});

test('every conversation in the story can be shown whole, answered and left', () => {
  const ids = [...Object.keys(TALK), ...Object.keys(EVENTS), ...Object.keys(BOSS).flatMap(k => [k + ':before', k + ':after'])];
  for (const id of ids) {
    const talk = { ...talkOf(id), id }, S = game('thief', 300);
    S.recruits.forEach((m, i) => { m.cls = ['cleric', 'mage', 'fighter'][i] || m.cls; });
    while (S.party.length < 4) { S.gold = 300; M.hire(S, S.recruits[0].id); } S.depth = 1;
    const G = stageOf(S), r = rng(SEED); assert.ok(!talk.who || hasFace(talk.who), `${talk.who} has no face`);
    for (const node in talk.nodes) for (const e of [talk.nodes[node]].flatMap(q => Array.isArray(q.t) ? q.t.map(z => z.t) : [q.t])) assert.ok(wrap(e,
      322).length <= 8, `${id} ${node} is too long for the box`);
    S.stage = 'talk'; S.talk = { id };
    for (let i = 0; i < 40 && S.talk; i++) {
      frame(G, () => drawTalk(G, talk)); frame(G, () => drawTalk(G, talk));
      if (S.talk.said !== null) {
        const L = S.talk.gains.length; assert.ok(wrap(S.talk.said, 322).length * 11 + Math.min(3, L) * 11 <= 104, `${id}: ${S.talk.said}`);
      }
      if (!talkKey(G, talk, { key: 'Enter' })) {
        const O = optionsOf(talk.nodes[S.talk.node], S); talkKey(G, talk, { key: String(i > 24 ? O.length : 1 + Math.floor(r() * O.length)) });
      }
    }
    assert.equal(S.talk, null, id + ' never ends'); assert.equal(S.stage, 'walk');
  }
  assert.deepEqual(over, []);
});

test('every race is described in full, and its line of strengths and weaknesses fits', async () => {
  const { RACES, traitsOf } = await import('../pixel/party.js'), { tw } = await import('../pixel/draw.js');
  for (const k in RACES) {
    assert.ok(wrap(RACES[k].blurb, 318).length <= 3, `${k} is too long`); assert.ok(wrap(RACES[k].blurb, 318).length > 1);
    const L = traitsOf(k); assert.ok(L.length, k); assert.ok(L.reduce((n, [t]) => n + tw(t) + 14, -14) <= 320, `the traits of ${k} are too wide`);
    assert.equal(L.filter(q => !q[1]).length, Object.values(RACES[k].adj).filter(v => v < 0).length);
  }
  assert.deepEqual(traitsOf('dwarf').map(q => q[0]), ['Constitution +1', 'Charisma -1', '+2 hit points', '+5% saves']);
});

test('a long name can be typed, and is cut only where there is no room', async () => {
  const { drawCreate, newCreate, createKey, caption } = await import('../pixel/create.js'), { short, tw } = await import('../pixel/draw.js');
  const G = { menu() {}, start: m => { G.m = m; } }, draw = () => frame(G, () => drawCreate(G)), key = k => createKey({ key: k });
  newCreate(); draw(); do { key('r'); draw(); draw(); } while (caption()[0][0] !== 'S'); key('Enter'); draw(); key('Enter'); draw();
  for (const c of 'Andromolight') key(c); draw(); assert.equal(caption()[0], 'Andromolight'); key('Enter'); assert.equal(G.m.name, 'Andromolight');
  assert.ok(tw(short('Andromolight', 45)) <= 45); assert.match(short('Andromolight', 45), /^Androm.*\.$/); assert.equal(short('Marra', 45), 'Marra');
  const S = game('mage', 400), T = stageOf(S); S.party[0].name = 'WWWWMMMMAAAA'; for (const k of [null, 'inn', 'forge', 'chapel', 'shop', 'gate']) { openPlace(k); frame(T, () => drawTown(T)); }
  assert.deepEqual(over, []);
});

test('a new character has no class until one is chosen, and no words leave the screen', async () => {
  const { drawCreate, newCreate, createKey, caption, shownLook } = await import('../pixel/create.js');
  const G = { menu() {}, start() {} }, draw = () => frame(G, () => drawCreate(G)), key = k => createKey({ key: k });
  const click = (x, y) => { ui.hot.findLast(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h).fn(); draw(); };
  for (let i = 0; i < 60; i++) {
    newCreate(); draw(); assert.equal(caption()[0], 'Who will it be?');
    let was = '';
    for (let n = 0; n < 4; n++) {
      key('r'); draw(); draw(); const now = caption()[0] + shownLook();
      assert.match(caption()[0], /^(Suits a |Who will)/, 'the dice alone only suggest'); if (caption()[0][0] === 'S') assert.notEqual(now, was, 'the picture changes with each roll'); was = now;
    }
    for (let n = 0; n < 6; n++) { click(200, 48 + n * 28); click(200, 48 + n * 28); }
    key('Enter'); draw(); assert.match(caption()[1], /any class/, 'the class that suits best is only a suggestion');
    click(420, 150); assert.equal(caption()[0], 'Mage'); assert.equal(caption()[1], 'Human');
  }
  assert.deepEqual(over, []);
});

test('a saved game can be deleted from the title, after asking once more', async () => {
  const { drawTitle } = await import('../pixel/screens.js'), S = game('mage', 100), gone = [];
  const G = { S, R: null, resume() {}, create() {}, erase: run => { gone.push(run); if (!run) G.S = null; else G.R = null; } }, row = y => ui.hot.findLast(b => b.y === y - 3 && b.w === 260);
  const draw = () => { ui.now += 100; ui.hot = []; drawTitle(G); };
  draw(); row(223).fn(); draw(); assert.deepEqual(gone, [], 'one click deletes nothing');
  ui.now += 5000; draw(); row(223).fn(); draw(); assert.deepEqual(gone, [], 'and it forgets that it was asked'); row(223).fn(); assert.deepEqual(gone, [false]);
  draw(); assert.equal(row(223), undefined, 'nothing is left to delete'); assert.deepEqual(over, []);
});
