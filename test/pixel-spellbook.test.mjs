// "Spells" in the row at the bottom: the book of one person, what is left until the next rest, and whether that person should rest.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, button, click, frame, hover, key, named, playOn, rest, see, words } from './pixel-screen.mjs';
import { game } from './sim/games.mjs';
import * as Saga from '../pixel/saga.js';
import { ABIL, PRAYERBOOK, SPELLBOOK } from '../pixel/rules.js';
import { makeMember, rollFor } from '../pixel/party.js';
import { rng } from '../pixel/rules.js';
const B = await begin(),
  { ui } = await import('../pixel/draw.js'),
  { bigger, placeOf } = await import('../pixel/bar.js'),
  { sheet } = await import('../pixel/character.js'),
  { chaptersOf, restOf } = await import('../pixel/spellbook.js'),
  { tree } = await import('../pixel/screens.js');
const FOUR = ['fighter', 'thief', 'cleric', 'mage'],
  on = b => click(b.x + b.w / 2, b.y + b.h / 2),
  open = () => !!sheet.id && sheet.book,
  spend = m => (m.spent = Object.fromEntries(Saga.castsLeft(m).map(q => [q.k, q.n]))),
  fresh = async () => {
    bigger.id = null;
    return playOn(game(1, FOUR, 100));
  };

test('the button and its key open the book of one person, and the same key closes it', async () => {
  const S = await fresh(),
    mage = S.party[3],
    cleric = S.party[2];
  bigger.id = mage.id;
  await frame(2);
  await on(named('(B) Spells'));
  assert.ok(open());
  for (const k of mage.spells) assert.ok(see(ABIL[k].n), k);
  assert.ok(see(/^Spells$/) && see('2 of 2') && see('Unlimited'));
  assert.ok(!see(/^Prayers$/) && !see(/always/) && !see('Cure Wounds'));
  assert.ok(see(`${mage.name} is fully rested`));
  await key('b');
  assert.equal(sheet.id, null);
  bigger.id = cleric.id;
  await key('b');
  assert.ok(open() && see(/^Prayers$/) && see('Turn Undead') && !ui.words.some(q => q.s === 'Spells' && q.y < 200));
  await key('Escape');
  assert.equal(sheet.id, null);
});
test('a portrait and the arrows show somebody else, and it changes places with the other pages', async () => {
  const S = await fresh();
  await key('b');
  await key('ArrowRight');
  assert.ok(open() && sheet.id === S.party[1].id);
  await on(button(q => q.tipKey?.turn === -1));
  assert.ok(open() && sheet.id === S.party[0].id);
  await key('ArrowLeft');
  assert.equal(sheet.id, S.party[3].id);
  await key('c');
  assert.ok(sheet.id === S.party[3].id && !sheet.book);
  await key('b');
  await on(placeOf(2));
  assert.ok(open() && sheet.id === S.party[2].id);
  await on(placeOf(2));
  assert.ok(open() && sheet.id === S.party[2].id, 'the book stays open');
  await key('t');
  assert.ok(tree.open && !sheet.id);
  await key('Escape');
  assert.ok(!tree.open && !sheet.id);
});
test('whoever has no spells is told so, and arrows do not count as spells', async () => {
  const S = await fresh(),
    [fighter, thief] = S.party;
  thief.wep = 'bow';
  for (const [m, s] of [
    [fighter, 'fighter'],
    [thief, 'thief'],
  ]) {
    B.game.spells(m.id);
    await frame(2);
    assert.deepEqual(chaptersOf(m), []);
    assert.ok(words().join(' ').includes(`${m.name} is a ${s} and has no spells.`), words().join(' | '));
  }
  thief.shot = 9;
  await key('c');
  assert.ok(see(/^3 arrows$/), 'the page about a person has them beside the weapon');
  await key('Escape');
});
test('what paladins and clerics ask for stands among the prayers', () => {
  const of = (cls, more = {}) => {
    const m = makeMember({
      cls,
      race: cls.includes('+') ? 'elf' : 'human',
      name: 'Tam',
      ab: rollFor(cls, cls.includes('+') ? 'elf' : 'human', rng(1)).ab,
    });
    return chaptersOf(Object.assign(m, { id: 'x' }, more)).map(c => [c[0], c[1].map(q => q.k)]);
  };
  assert.deepEqual(of('paladin'), [['Prayers', ['lay']]]);
  const [a, b] = of('cleric+mage', { talents: ['miracle'] });
  assert.ok(a[0] === 'Spells' && b[0] === 'Prayers');
  assert.ok(b[1].includes('miracle') && b[1].includes('turn') && !a[1].includes('turn'));
});
test('a spell is explained when it is pointed at, and stays when it is chosen', async () => {
  const S = await fresh(),
    [a, b] = S.party[3].spells,
    at = k => button(q => q.tipKey?.known === k),
    big = () => ui.words.filter(q => q.x > 240 && q.y < 60).map(q => q.s);
  bigger.id = S.party[3].id;
  await key('b');
  assert.ok(big().includes(ABIL[a].n), 'the first one at the beginning');
  const q = at(b);
  await hover(q.x + 5, q.y + 5);
  await frame();
  assert.ok(big().includes(ABIL[b].n));
  await hover(470, 5);
  await frame();
  assert.ok(big().includes(ABIL[a].n));
  await on(at(b));
  await hover(470, 5);
  await frame();
  assert.ok(big().includes(ABIL[b].n));
  await key('ArrowUp');
  assert.ok(big().includes(ABIL[a].n), 'the arrows up and down choose as well');
  await key('Escape');
});
test('it says whether that person should rest, and how', async () => {
  const S = await fresh(),
    [fighter, thief, cleric, mage] = S.party,
    at = m => restOf(S, m);
  assert.match(at(mage).n, /fully rested/);
  mage.spent = { [Saga.castsLeft(mage)[0].k]: 1 };
  assert.match(at(mage).n, /can go on without a rest/);
  spend(mage);
  assert.match(at(mage).n, /should rest/);
  assert.match(at(mage).d, /^A night at the inn brings the spells back\.$/);
  assert.match(at(fighter).n, /fully rested/, 'only that person counts');
  S.depth = 1;
  S.stage = 'walk';
  S.camps = 1;
  assert.match(at(mage).d, /^A camp \(R\) brings the spells back/);
  S.camps = 0;
  assert.match(at(mage).d, /^Only a night at the inn/);
  S.depth = 0;
  S.stage = 'town';
  spend(cleric);
  assert.match(at(cleric).d, /the prayers back/);
  thief.shot = Saga.stockOf(thief).n;
  assert.match(at(thief).n, /should rest/);
  fighter.hp = 1;
  assert.match(at(fighter).n, /badly hurt/);
  assert.match(at(fighter).d, /chapel/);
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
test('the fullest books and the longest names stay inside their pages', async () => {
  const S = await fresh(),
    wide = { cls: 'cleric+mage', race: 'elf' };
  for (const k of [0, 1, 2, 3]) {
    const m = makeMember({ ...wide, name: 'Wilhelmina', ab: rollFor(wide.cls, wide.race, rng(3 + k)).ab });
    Object.assign(m, { id: S.party[k].id, level: 8, talents: ['miracle', 'light'], cantrip: 'dazzle' });
    m.spells = SPELLBOOK.slice(k * 3, k * 3 + Saga.slots(m));
    m.prayers = PRAYERBOOK.slice(k * 2, k * 2 + Saga.praying(m));
    spend(m);
    S.party[k] = m;
  }
  const lone = S.party[3];
  Object.assign(lone, { cls: 'mage', spells: SPELLBOOK.slice(-Saga.slots({ ...lone, cls: 'mage' })) });
  for (const camps of [0, 9]) {
    Object.assign(S, { camps, depth: 1 });
    S.next.casts = 1;
    S.party.forEach(m => (m.hp = 1));
    for (const m of S.party)
      for (const k of chaptersOf(m).flatMap(c => c[1].map(q => q.k))) {
        B.game.spells(m.id);
        await frame();
        await on(button(q => q.tipKey?.known === k));
        ui.words = [];
        await frame();
        const L = ui.words.filter(q => q.y < 226);
        for (const q of L) {
          assert.ok(q.x >= 24 && q.x + q.w <= 455, q.s);
          assert.ok(q.y + q.h <= 211, `${m.cls} ${k}: ${q.s}`);
          assert.ok(q.y < 20 || q.x + q.w < 236 || q.x > 250, `${q.s} lies in the fold`);
        }
        for (const [i, a] of L.entries())
          for (const b of L.slice(i + 1))
            assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + 7 <= b.y || b.y + 7 <= a.y, `${a.s} lies on ${b.s}`);
      }
    await key('b');
  }
  ui.words = null;
});
