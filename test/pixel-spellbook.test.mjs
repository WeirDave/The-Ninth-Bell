// "Spells" in the row at the bottom: what everybody has left until the next rest, and whether the party should rest before the next fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, button, click, frame, hover, key, named, playOn, rest, see, words } from './pixel-screen.mjs';
import { game } from './sim/games.mjs';
import * as Saga from '../pixel/saga.js';
import { ABIL, PRAYERBOOK, SPELLBOOK } from '../pixel/rules.js';
import { makeMember, rollFor } from '../pixel/party.js';
import { rng } from '../pixel/rules.js';
const B = await begin(),
  { ui, tw } = await import('../pixel/draw.js'),
  { bigger, placeOf } = await import('../pixel/bar.js'),
  { sheet } = await import('../pixel/character.js'),
  { listOf, verdictOf } = await import('../pixel/spellbook.js'),
  { tree } = await import('../pixel/screens.js');
const FOUR = ['fighter', 'thief', 'cleric', 'mage'],
  on = b => click(b.x + b.w / 2, b.y + b.h / 2),
  open = () => !!sheet.id && sheet.book,
  spend = m => (m.spent = Object.fromEntries(Saga.castsLeft(m).map(q => [q.k, q.n]))),
  fresh = async () => {
    bigger.id = null;
    return playOn(game(1, FOUR, 100));
  };

test('the button and its key open the page, and the same key closes it', async () => {
  const S = await fresh();
  await on(named('(B) Spells'));
  assert.ok(open());
  for (const m of S.party) assert.ok(see(m.name));
  const mage = S.party[3];
  for (const k of mage.spells) assert.ok(see(ABIL[k].brief || ABIL[k].n) || see(ABIL[k].n), k);
  assert.ok(see('Fully rested'));
  await key('b');
  assert.equal(sheet.id, null);
  await key('b');
  assert.ok(open());
  await key('Escape');
  assert.equal(sheet.id, null);
});
test('it changes places with the page about a person and with the talents', async () => {
  const S = await fresh();
  await key('b');
  await key('ArrowRight');
  assert.equal(sheet.id, S.party[1].id);
  assert.ok(open());
  await key('c');
  assert.ok(sheet.id === S.party[1].id && !sheet.book);
  await key('b');
  assert.ok(open());
  await on(named('(C) Bag'));
  assert.ok(sheet.id && !sheet.book);
  await on(named('(B) Spells'));
  assert.ok(open());
  await on(placeOf(2));
  assert.ok(open() && sheet.id === S.party[2].id, 'one click marks somebody');
  await on(placeOf(2));
  assert.ok(sheet.id === S.party[2].id && !sheet.book, 'and the next one opens their own page');
  await key('b');
  await key('t');
  assert.ok(tree.open && !sheet.id);
  await key('Escape');
});
test('pointing at a spell explains it', async () => {
  const S = await fresh(),
    k = S.party[3].spells[0];
  await key('b');
  const b = button(q => q.tipKey?.known === k);
  await hover(b.x + 5, b.y + 5);
  await frame();
  assert.ok(see(/Spell: \d casts? left/), words().join(' | '));
  await key('Escape');
});
test('it says when to rest, and how', async () => {
  const S = await fresh(),
    [, thief, cleric, mage] = S.party,
    says = () => verdictOf(S).n,
    first = Saga.castsLeft(mage)[0].k;
  assert.equal(Saga.readyOf(S), 'fresh');
  mage.spent = { [first]: 1 };
  assert.equal(Saga.readyOf(S), 'ready');
  spend(mage);
  assert.equal(Saga.readyOf(S), 'rest');
  assert.match(says(), /^Rest before/);
  assert.match(verdictOf(S).d, /Spells: 0 of \d+ casts left/);
  assert.match(verdictOf(S).d, /inn/);
  S.depth = 1;
  S.camps = 1;
  assert.match(verdictOf(S).d, /Camping gear: 1\. A camp \(R\)/);
  S.camps = 0;
  assert.match(verdictOf(S).d, /no camping gear/);
  S.depth = 0;
  mage.spent = {};
  spend(cleric);
  assert.equal(Saga.readyOf(S), 'rest', 'prayers count as well');
  cleric.spent = {};
  thief.shot = Saga.stockOf(thief).n;
  assert.equal(Saga.readyOf(S), 'rest', 'and so do arrows');
  thief.shot = 0;
  cleric.hp = 1;
  assert.match(says(), new RegExp(`^Badly hurt: ${cleric.name}`));
  assert.equal(Saga.readyOf(S), 'fresh', 'wounds are not a matter of rest');
});
test('the key for a camp leads from the page to the camp', async () => {
  const S = game(1, FOUR, 100);
  Saga.descend(S, 1);
  Object.assign(S, { talk: null, stage: 'walk', camps: 0 });
  await playOn(S);
  await key('b');
  await key('r');
  assert.ok(open(), 'not without gear');
  B.S.camps = 1;
  await key('r');
  assert.equal(sheet.id, null);
  assert.equal(B.S.stage, 'camp');
});
test('a fight has no such page, because its own row shows what is left', async () => {
  const S = game(1, FOUR, 100);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  S.stage = 'prep';
  await playOn(S);
  await key('b');
  assert.ok(open(), 'but the page before it has');
  await key('b');
  await key('f');
  await rest();
  await key('b');
  assert.equal(sheet.id, null);
  assert.equal(B.S.stage, 'fight');
});
test('the longest lists and names stay inside their windows', async () => {
  const S = await fresh(),
    wide = { cls: 'cleric+mage', race: 'elf' };
  for (const [i, k] of [
    [0, 0],
    [1, 1],
    [2, 2],
    [3, 3],
  ]) {
    const m = makeMember({ ...wide, name: 'Wilhelmina', ab: rollFor(wide.cls, wide.race, rng(3 + k)).ab });
    Object.assign(m, { id: S.party[i].id, level: 8 });
    m.spells = SPELLBOOK.slice(k * 3, k * 3 + Saga.slots(m));
    m.prayers = PRAYERBOOK.slice(k * 2, k * 2 + Saga.praying(m));
    m.hp = Saga.maxOf(m);
    S.party[i] = m;
    assert.ok(listOf(m).length <= 10);
  }
  for (const c of Object.values(ABIL)) if (c.can) assert.ok(tw(c.n) <= 100, c.n);
  for (const camps of [0, 9]) {
    Object.assign(S, { camps, depth: 1 });
    S.next.casts = 1;
    S.party.forEach(m => (m.hp = 1));
    ui.words = [];
    await key('b');
    ui.words = [];
    await frame();
    const L = ui.words.filter(q => q.y < 226);
    for (const q of L) assert.ok(q.x >= 8 && q.x + q.w <= 472, q.s);
    for (const [i, a] of L.entries())
      for (const b of L.slice(i + 1))
        assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + 7 <= b.y || b.y + 7 <= a.y, `${a.s} lies on ${b.s}`);
    await key('b');
  }
});
