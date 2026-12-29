// Buying, selling, buying back, and what comes off when something else goes on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI } from './sim/load.mjs';
const M = await load(),
  { R, I } = M;
const setup = (cls = 'fighter') => {
  const g = new M.Game(fakeUI());
  g.lights = () => {};
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls,
      sex: 'f',
      align: 'Lawful Good',
      spec: null,
      ab: { str: 15, dex: 15, con: 14, int: 15, wis: 13, cha: 10 },
      exStr: 50,
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    'standard',
  );
  g.pack = [];
  g.goldN = 500;
  return g;
};
test('selling and buying back leaves the gold and the item as they were', () => {
  const g = setup(),
    it = I.mk('longsword');
  g.pack.push(it);
  g.sell(it);
  assert.equal(g.pack.length, 0);
  assert.ok(g.goldN > 500);
  g.buyBack(g.sold[0]);
  assert.equal(g.goldN, 500);
  assert.equal(g.pack[0].name, it.name);
  assert.equal(g.sold.length, 0);
});
test('one of a stack can be sold and bought back', () => {
  const g = setup(),
    it = I.potion('heal', 3);
  g.pack.push(it);
  g.sell(it);
  assert.equal(it.qty, 2);
  assert.equal(g.sold[0].i.qty, 1);
  g.buyBack(g.sold[0]);
  assert.equal(
    g.pack.reduce((s, q) => s + q.qty, 0),
    3,
  );
  assert.equal(g.goldN, 500);
});
test('nothing is bought back without the gold or the room', () => {
  const g = setup(),
    it = I.mk('plate');
  g.pack.push(it);
  g.sell(it);
  g.goldN = 0;
  g.buyBack(g.sold[0]);
  assert.equal(g.pack.length, 0);
  assert.equal(g.sold.length, 1);
  g.goldN = 9999;
  for (let i = 0; i < 48; i++) g.pack.push(I.mk('dagger'));
  g.buyBack(g.sold[0]);
  assert.equal(g.goldN, 9999);
  assert.equal(g.sold.length, 1);
});
test('the comparison takes off exactly what equipping takes off, and changes nothing itself', () => {
  for (const [on, put] of [
    [['longsword', 'shield'], 'greatsword'],
    [['greatsword', null], 'shield'],
    [['longsword', 'shield'], 'mace'],
    [['longsword', null], 'chain'],
    [['longsword', null], 'ringj'],
  ]) {
    const g = setup(),
      a = g.hero;
    a.ch.equip.main = I.mk(on[0]);
    a.ch.equip.off = on[1] && I.mk(on[1]);
    a.rebuild();
    const it = I.mk(put),
      was = { ...a.ch.equip },
      plan = R.putOn(a.ch, it);
    assert.deepEqual(a.ch.equip, was);
    g.pack = [it];
    g.equip(it, a);
    for (const k in plan.E) assert.equal(a.ch.equip[k] || null, plan.E[k] || null, `${put} ${k}`);
    assert.deepEqual(g.pack, plan.back);
  }
});
test('each merchant pays double for what they deal in, and nobody refuses anything', () => {
  const g = setup();
  for (const [it, best] of [
    [I.mk('shortsword'), 'smith'],
    [I.mk('plate'), 'smith'],
    [I.mk('helm'), 'smith'],
    [I.potion('xheal'), 'temple'],
    [I.mk('gem'), 'sage'],
    [I.mk('ringj'), 'sage'],
    [I.mk('scroll'), 'sage'],
  ]) {
    assert.equal(I.buyerOf(it), best, it.name);
    const top = g.offer(it, best);
    assert.equal(g.offer(it), top);
    for (const k of ['smith', 'temple', 'sage'])
      if (k !== best) {
        const p = g.offer(it, k);
        assert.ok(p >= 1 && Math.abs(p - top / 2) <= 1, `${it.name} ${k} ${p} of ${top}`);
      }
  }
});
test('the seller is paid what the merchant in front of them offered', () => {
  for (const k of ['smith', 'sage']) {
    const g = setup(),
      it = I.mk('longbow'),
      p = g.offer(it, k);
    g.pack.push(it);
    g.sell(it, k);
    assert.equal(g.goldN, 500 + p);
    g.buyBack(g.sold[0]);
    assert.equal(g.goldN, 500);
  }
});
test('a merchant does not reveal that an unidentified weapon is holy', () => {
  const it = I.named('vespers');
  it.known = false;
  assert.equal(I.buyerOf(it), 'smith');
  it.known = true;
  assert.equal(I.buyerOf(it), 'temple');
});
test('Charisma raises what is paid, and buying to sell again never makes money', () => {
  const g = setup();
  let last = 0;
  for (const cha of [3, 10, 14, 18, 25]) {
    g.hero.st.ab.cha = cha;
    for (const b of ['plate', 'longbow']) {
      const it = I.mk(b);
      assert.ok(g.offer(it) < g.price(it), `${b} at ${cha}`);
    }
    const p = g.offer(I.mk('plate'));
    assert.ok(p >= last);
    last = p;
  }
  assert.ok(last > 300);
});
test('every gemstone says that it is one, including in games saved earlier', () => {
  for (const n of Object.keys(I.GEMS)) {
    const i = I.mk('gem', { name: n, value: 50, desc: 'An older description.' });
    assert.match(I.displayName(i), /\(gem\)$/);
    assert.match(I.gemText(i), /gemstone/);
  }
});
test('a swap buys the new gear, puts it on and sells the old, for exactly the difference', () => {
  const g = setup(),
    a = g.hero;
  for (const [on, off, b] of [
    ['longsword', 'shield', 'greatsword'],
    ['greatsword', null, 'shortsword'],
    ['longsword', null, 'plate'],
  ]) {
    a.ch.equip.main = I.mk(on);
    a.ch.equip.off = off && I.mk(off);
    a.ch.equip.armor = I.mk('leather');
    a.rebuild();
    g.pack = [];
    g.sold = [];
    g.goldN = 700;
    const i = g.shopStock('smith').find(q => q.base === b),
      c = g.swapCost('smith', i, a);
    assert.equal(c.old.length, off ? 2 : 1);
    assert.ok(g.swapBuy('smith', i, a));
    assert.equal(g.goldN, 700 - c.net);
    assert.ok(Object.values(a.ch.equip).some(q => q?.base === b));
    assert.equal(g.pack.length, 0);
    assert.equal(g.sold.length, c.old.length);
  }
});
test('a swap needs only the difference, and changes nothing when it cannot be paid or carried', () => {
  const g = setup(),
    a = g.hero;
  a.ch.equip.armor = I.mk('plate');
  a.rebuild();
  const i = g.shopStock('smith').find(q => q.base === 'splint'),
    c = g.swapCost('smith', i, a);
  g.goldN = 0;
  assert.ok(c.net < 0);
  assert.ok(g.swapBuy('smith', i, a));
  assert.equal(g.goldN, -c.net);
  const p = g.shopStock('smith').find(q => q.base === 'plate');
  g.goldN = 5;
  assert.equal(g.swapBuy('smith', p, a), false);
  assert.equal(g.goldN, 5);
  assert.equal(a.ch.equip.armor.base, 'splint');
  g.goldN = 9999;
  g.pack = Array.from({ length: 48 }, () => I.mk('dagger'));
  assert.equal(g.swapBuy('smith', p, a), false);
  assert.equal(g.goldN, 9999);
  assert.equal(a.ch.equip.armor.base, 'splint');
});
test('several of a stack are bought in one go, for the full price, and no more than there are', () => {
  const g = setup(),
    i = g.shopStock('temple')[0],
    had = i.qty,
    p = g.price(i);
  g.goldN = p * 7;
  g.buy('temple', i, 6);
  assert.equal(g.goldN, p);
  assert.equal(g.pack.length, 1);
  assert.equal(g.pack[0].qty, 6);
  assert.equal(i.qty, had - 6);
  g.buy('temple', i, 2);
  assert.equal(g.goldN, p);
  assert.equal(g.pack[0].qty, 6);
  g.goldN = 1e5;
  g.buy('temple', i, i.qty);
  assert.equal(g.pack[0].qty, had);
  assert.ok(!g.shopStock('temple').includes(i));
});
test('something just like what is already worn is not offered to be put on', () => {
  const g = setup(),
    a = g.hero,
    worn = I.named('stout'),
    other = I.named('stout');
  assert.ok(!g.twin(other, a));
  a.ch.equip.belt = worn;
  assert.ok(g.twin(other, a));
  assert.ok(!g.twin(I.named('hill'), a));
  assert.ok(!g.twin({ ...other, known: false }, a), 'nothing is given away about what has not been identified');
});
