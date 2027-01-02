// Both shops: what is on the shelves, how many are bought at once and for whom, the offer before the first trip, and how large the pictures are.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, button, click, frame, hover, key, playOn, push, see, tap, words } from './pixel-screen.mjs';
import { game } from './sim/games.mjs';

const B = await begin(),
  M = await import('../pixel/market.js'),
  Town = await import('../pixel/town.js'),
  { ui } = await import('../pixel/draw.js'),
  { held, lookAt } = await import('../pixel/doll.js'),
  { NOTICES, noticesFor } = await import('../pixel/notices.js'),
  { ICON, filling } = await import('../pixel/icons.js'),
  { GEAR, picOf } = await import('../pixel/rules.js'),
  { WEAPONS } = await import('../pixel/weapons.js');
const NAMES = ['Minnow', 'Wimble', 'Ansa', 'Tock'],
  shelf = () => ui.hot.filter(b => b.tipKey?.good).map(b => b.tipKey.good),
  hit = async f => {
    const b = button(q => q.tipKey && f(q.tipKey));
    assert.ok(b);
    await click(b.x + 4, b.y + 4);
  },
  sign = s => ui.hot.filter(b => b.s === s);
/** Four people in a shop: a fighter, a thief, a cleric and a mage. */
async function inShop(place, gold = 500, more = {}) {
  const S = game(3, ['fighter', 'thief', 'cleric', 'mage'], 0);
  NAMES.forEach((n, i) => (S.party[i].name = n));
  Object.assign(S, { stage: 'town', gold, stock: [], ...more });
  for (const m of S.party) Object.assign(m, { trod: 1, pack: [] });
  await playOn(S);
  B.S.stock = [...S.stock];
  lookAt(B.S.party[0].id);
  Town.openPlace(place);
  await frame(2);
  return B.S;
}

test('three healing potions cost as much as two until the first trip down, and only in one purchase', () => {
  const S = game(3, ['fighter'], 0);
  Object.assign(S, { stage: 'town', gold: 1000, deepest: 0 });
  const c = M.potionCost(S);
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6, 7].map(n => M.totalOf(S, 'potion', n) / c),
    [1, 2, 2, 3, 4, 4, 5],
  );
  assert.equal(M.totalOf(S, 'speed', 3), 3 * M.brewCost(S, 'speed'), 'nothing else is part of the offer');
  assert.equal(M.totalOf(S, 'camp', 3), 3 * M.campCost(S));
  const had = S.potions;
  for (const n of [0, -1, 1.5, NaN]) assert.equal(M.buyPotion(S, 'm1', n), false, `${n}`);
  assert.ok(M.buyPotion(S, S.party[0].id, 3));
  assert.deepEqual([S.potions, S.gold], [had + 3, 1000 - 2 * c]);
  assert.ok(M.undo(S));
  assert.deepEqual([S.potions, S.gold], [had, 1000], 'one step takes all three back');
  S.deepest = 1;
  assert.equal(M.totalOf(S, 'potion', 3), 3 * c);
});
test('the notice of Pell tells of the offer while there is one, and afterwards what he really does', () => {
  const at = (deepest, extra) => {
    const S = { flags: {}, deepest, extra };
    return NOTICES.filter(q => q.by === 'Pell' && q.if(S)).map(q => q.n);
  };
  assert.deepEqual(
    [0, 1, 2, 3, 6].map(d => at(d).join()),
    ['Special offer', 'I buy', 'I buy', 'I buy,Burning oil', 'I buy,Burning oil'],
  );
  assert.deepEqual(at(0, ['potion']), ['I buy'], 'an extra rule keeps potions out of the shop');
  for (let visit = 0; visit < 99; visit += 8) assert.ok(noticesFor({ flags: {}, deepest: 0, visit }).some(q => q.n === 'Special offer'));
});
test('weapons for several people are one purchase, and one step back', () => {
  const S = game(3, ['fighter', 'thief'], 0),
    [a, b] = S.party;
  Object.assign(S, { stage: 'town', gold: 149 });
  for (const m of S.party) m.pack = [];
  assert.equal(M.buyArms(S, 'bow', { [a.id]: 1, [b.id]: 2 }), false, 'too dear');
  assert.equal(M.buyArms(S, 'bow', { nobody: 1 }), false);
  assert.equal(M.buyArms(S, 'bow', { [a.id]: 0 }), false);
  assert.equal(M.buyArms(S, 'bow', { [a.id]: -1, [b.id]: 2 }), false);
  S.gold = 150;
  assert.ok(M.buyArms(S, 'bow', { [a.id]: 1, [b.id]: 2 }));
  assert.deepEqual([S.gold, a.pack.length, b.pack.length], [0, 1, 2]);
  assert.notEqual(b.pack[0], b.pack[1]);
  assert.equal(S.deals.length, 1);
  assert.ok(M.undo(S));
  assert.deepEqual([S.gold, a.pack, b.pack], [150, [], []]);
});

test("Pell's shop has a count with - and +, for the mouse, the keys and a finger", async () => {
  const S = await inShop('shop'),
    had = S.potions;
  assert.ok(see('three healing potions for the price of two'));
  await hit(t => t.good === 'potion');
  await push('+');
  await key('+');
  assert.ok(see('Buy 3: 50 gold') && see('One of them is free.'));
  await push('-');
  assert.ok(see('Buy 2: 50 gold') && see('It costs nothing'));
  const plus = button('+');
  await tap(plus.x + 5, plus.y + 5);
  await key('f');
  assert.deepEqual([S.potions, S.gold], [had + 3, 450]);
  assert.ok(see("3 bought. They are in Minnow's bag now."));
  assert.ok(see('Buy: 25 gold'), 'the next purchase begins with one again');
  await key('f');
  assert.deepEqual([S.potions, S.gold], [had + 4, 425], 'one still takes a single press');
  await push('Undo');
  // Two quick clicks count as one.
  await frame(20);
  await push('Undo');
  assert.deepEqual([S.potions, S.gold], [had, 500]);
  S.gold = 80;
  await hit(t => t.good === 'camp');
  await key('+');
  assert.equal(held.n, 1, 'no more than there is gold for');
});
test('the forge shows what the chosen person can use, with prices, and everything only if asked', async () => {
  const S = await inShop('forge', 900, { stock: ['plate+1', 'shield+1'], deepest: 2 }),
    mage = S.party[3],
    usable = m => [...M.findsAt(S, true), ...M.armsFor(S)].filter(k => M.suits(GEAR[k] ? k : M.newArm(k), m));
  assert.ok(words().filter(w => w === '50').length > 10, 'prices');
  assert.ok(shelf().includes('plate+1'));
  await key('ArrowLeft');
  assert.equal(held.who, mage.id);
  assert.deepEqual(shelf(), usable(mage));
  assert.ok(!shelf().includes('halberd'));
  await hit(t => t.showall);
  assert.ok(shelf().includes('halberd') && see('Show less'));
  await hit(t => t.good === 'halberd');
  assert.ok(see('Tock: cannot use it.'));
  await hit(t => t.showall);
  assert.deepEqual(shelf(), usable(mage));
  await key('ArrowRight');
  // More than one page: the keys turn it.
  const all = usable(S.party[0]);
  assert.ok(all.length > 20 && see('More (1 of 2)'));
  for (let i = 0; i < 21; i++) await key('ArrowDown');
  assert.equal(held.sel.good, all[20]);
  assert.ok(shelf().includes(all[20]) && see('More (2 of 2)'));
});
test('one purchase at the forge can be for several people, and says first who cannot use it', async () => {
  const S = await inShop('forge', 210, { deepest: 2 }),
    [minnow, wimble, , tock] = S.party;
  await hit(t => t.good === 'bow');
  await push('Several...');
  assert.deepEqual(held.many, { [minnow.id]: 1 });
  assert.ok(see('50 gold each') && see("Can't use it"));
  await click(sign('+')[1].x + 4, sign('+')[1].y + 4);
  assert.ok(see('Buy 2: 100 gold'));
  await key('ArrowUp');
  assert.equal(held.who, tock.id);
  await key('ArrowRight');
  assert.ok(see('Buy 3: 150 gold') && see(/^Tock can only carry it/));
  assert.equal(S.gold, 210, 'nothing has been paid yet');
  await key('ArrowLeft');
  await key('+');
  await key('+');
  await key('+');
  assert.equal(held.many[tock.id], 2, 'no more than there is gold for');
  await key('-');
  await key('-');
  await key('f');
  assert.deepEqual([S.gold, minnow.pack.length, wimble.pack.length, tock.pack.length], [110, 1, 1, 0]);
  await hover(240, 250);
  assert.match(words().join(' '), /Bought, and now in the bags of Minnow and Wimble\./);
  await push('Undo');
  assert.deepEqual([S.gold, minnow.pack, wimble.pack], [210, [], []]);
  // Escape goes back one step at a time.
  lookAt(minnow.id);
  await frame();
  await hit(t => t.good === 'bow');
  await push('Several...');
  await key('Escape');
  assert.deepEqual([held.many, held.sel], [null, { good: 'bow' }]);
  await key('f');
  assert.deepEqual([S.gold, minnow.pack.length, held.sel], [160, 1, { pack: 0 }], 'one for the person shown takes a single press');
  assert.ok(see("It is in Minnow's bag now."));
});
test('the box says what the colour of a frame means', async () => {
  const S = await inShop('forge', 900, { deepest: 2 });
  S.party[0].pack = ['ring', 'shield+1', 'shield+2', 'plate+3', { k: 'spear', plus: 0, shot: 0 }];
  await frame();
  for (const [i, s] of [/^Green: magic/, 'Blue: +1', 'Purple: +2', 'Orange: +3'].entries()) {
    await hit(t => t.pack === i);
    assert.ok(see(s), `${s}`);
  }
  await hit(t => t.pack === 4);
  assert.ok(!see(/^(Green|Blue|Purple|Orange):/));
  Town.openPlace();
});
test('every thing fills its frame', () => {
  const all = new Set([...Object.keys(GEAR).map(picOf), ...Object.keys(WEAPONS), 'potion', 'camp']);
  for (const k of all) {
    assert.ok(ICON[k], k);
    const real = document.createElement;
    let x0 = 99,
      y0 = 99,
      x1 = 0,
      y1 = 0;
    document.createElement = () => ({
      getContext: () => ({
        fillRect(x, y, w, h) {
          x0 = Math.min(x0, x);
          y0 = Math.min(y0, y);
          x1 = Math.max(x1, x + w);
          y1 = Math.max(y1, y + h);
        },
      }),
    });
    // A size that no screen uses, or the picture would be there already.
    filling(k, 37);
    document.createElement = real;
    assert.ok(x0 >= 0 && y0 >= 0 && x1 <= 37 && y1 <= 37, `${k} is cut off`);
    assert.ok(Math.max(x1 - x0, y1 - y0) >= 34, `${k} is small: ${x1 - x0} by ${y1 - y0}`);
  }
});
