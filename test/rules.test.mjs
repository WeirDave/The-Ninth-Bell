import test from 'node:test';
import assert from 'node:assert/strict';
import { RNG } from '../src/util.js';
import * as R from '../src/rules.js';
import * as I from '../src/items.js';
import { SPELLS, MONSTERS, LEVELS } from '../src/data.js';
const ab = (s, d, c, i, w, h) => ({ str: s, dex: d, con: c, int: i, wis: w, cha: h });
test('hit number progressions', () => {
  assert.equal(R.thac0('warrior', 1), 20);
  assert.equal(R.thac0('warrior', 7), 14);
  assert.equal(R.thac0('priest', 4), 18);
  assert.equal(R.thac0('rogue', 3), 19);
  assert.equal(R.thac0('wizard', 4), 19);
});
test('exceptional strength', () => {
  assert.deepEqual(R.strRow(18, 100).slice(0, 2), [3, 6]);
  assert.deepEqual(R.strRow(18, 51).slice(0, 2), [2, 3]);
  assert.deepEqual(R.strRow(18, 0).slice(0, 2), [1, 2]);
});
test('turning table', () => {
  assert.equal(R.turnTarget(1, 1), 10);
  assert.equal(R.turnTarget(4, 1), 'T');
  assert.equal(R.turnTarget(6, 1), 'D');
  assert.equal(R.turnTarget(1, 3), 16);
  assert.equal(R.turnTarget(1, 6), null);
});
test('plate, shield and dexterity give AC 0', () => {
  const c = R.makeCharacter({ name: 'x', race: 'human', cls: 'fighter', ab: ab(12, 16, 10, 10, 10, 10) });
  c.equip = { armor: I.mk('plate'), off: I.mk('shield'), main: I.mk('longsword') };
  assert.equal(R.derive(c).ac, 0);
  c.equip.main = I.mk('greatsword');
  assert.equal(R.derive(c).ac, 1);
});
test('specialist fighter attacks 3/2', () => {
  const c = R.makeCharacter({ name: 'x', race: 'human', cls: 'fighter', spec: 'sword', ab: ab(16, 10, 10, 10, 10, 10) });
  c.equip = { main: I.mk('longsword') };
  const s = R.derive(c);
  assert.equal(s.apr, 1.5);
  assert.equal(s.hit, 1);
  assert.equal(s.dmg, 3);
});
test('attack roll hit chance matches the hit number', () => {
  const r = new RNG(5);
  let h = 0;
  for (let i = 0; i < 40000; i++) h += R.attackRoll(20, 0, 5, r).hit;
  assert.ok(Math.abs(h / 40000 - 0.3) < 0.01);
});
test('every class and race combination can be rolled', () => {
  for (const c in R.CLASSES)
    for (const r in R.RACES)
      if (R.RACES[r].classes.includes(c)) {
        const a = R.rollFor(c, r, new RNG(9));
        assert.ok(R.qualifies(c, r, a), c + r);
      }
});
test('cleric wisdom bonus spells', () => assert.deepEqual(R.spellSlots('cleric', 1, ab(9, 9, 9, 9, 18, 9)), [3]));
test('treasure generation is valid and artefacts never repeat', () => {
  const f = new Set(),
    r = new RNG(3),
    names = [];
  for (let i = 0; i < 3000; i++) {
    const it = I.genItem(1 + (i % 6), i % 3, SPELLS, f, r);
    assert.ok(it.name && I.BASES[it.base], JSON.stringify(it));
    if (it.uniq) names.push(it.key);
  }
  assert.equal(new Set(names).size, names.length);
  for (const k in I.NAMED) assert.ok(I.BASES[I.NAMED[k].base], k);
});
test('level tables name real monsters', () => {
  for (const l of Object.values(LEVELS))
    for (const [m] of l.table || []) {
      assert.ok(MONSTERS[m], m);
      assert.ok(l.packs[m], m);
    }
});

test('items in an older saved game get their new names, whoever has them', () => {
  const was = [
      { base: 'mace', name: "Footman's Mace +1", props: {} },
      { base: 'flail', name: "Silvered Footman's Flail", props: {} },
      { base: 'potion', sub: 'antidote', name: 'Elixir of Health', desc: 'old' },
      { base: 'potion', sub: 'giant', name: 'Potion of Giant Strength' },
      { base: 'ringj', key: 'freering', name: 'Ring of Free Action' },
      { base: 'ringj', key: 'wizring', name: 'Ring of Wizardry' },
      { base: 'scroll', sub: 'chromaticOrb', name: 'Scroll of Chromatic Orb' },
      { base: 'longsword', name: 'Unrung' },
    ],
    s = {
      name: 'Elixir of Health',
      pack: was.slice(0, 5),
      party: [{ ch: { equip: { ring1: was[5] } } }],
      levels: { l1: { items: [{ it: was[6] }, { it: was[7] }] } },
    };
  I.refreshText(s, SPELLS);
  assert.deepEqual(
    was.map(i => i.name),
    [
      'Mace +1',
      'Silvered Flail',
      'Antidote',
      'Potion of Great Strength',
      'Ring of Slipped Bonds',
      'Ring of the Open Book',
      'Scroll of Shining Orb',
      'Unrung',
    ],
  );
  assert.equal(s.name, 'Elixir of Health', 'the name of a person stays');
});
