// The row at the bottom: who is shown larger, what a click on a portrait does, what can be used from there, and that nothing in it lies on anything else.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, button, click, frame, key, named, playOn, rest, see, spy, system } from './pixel-screen.mjs';
import { game } from './sim/games.mjs';
import * as Saga from '../pixel/saga.js';
system.touch = false;
const B = await begin(),
  { ui } = await import('../pixel/draw.js'),
  { bigger, placeOf, WIDE } = await import('../pixel/bar.js'),
  { sheet } = await import('../pixel/character.js'),
  { mapShown } = await import('../pixel/walk.js'),
  { tree } = await import('../pixel/screens.js'),
  { journal } = await import('../pixel/journal.js'),
  { inPlace, openPlace } = await import('../pixel/town.js'),
  Shop = await import('../pixel/market.js');
const FOUR = ['fighter', 'thief', 'cleric', 'mage'],
  on = b => click(b.x + b.w / 2, b.y + b.h / 2),
  portrait = i => on(placeOf(i)),
  has = k => button(b => b.tipKey?.supply === k),
  walk = async () => {
    const S = game(1, FOUR, 100);
    Saga.descend(S, 1);
    S.talk = null;
    S.stage = 'walk';
    return playOn(S);
  };
/** Nothing in the row may touch anything else in it. */
function apart(what) {
  const L = ui.hot.filter(b => b.y >= 205 && b.w < 200);
  assert.ok(L.length > 6, what);
  for (const [i, a] of L.entries()) {
    assert.ok(a.x >= 0 && a.x + a.w <= 480 && a.y + a.h <= 270, what);
    for (const b of L.slice(i + 1))
      assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${what}: ${JSON.stringify([a, b])}`);
  }
}

test('the first click on a portrait shows that person larger, and the next one opens the page', async () => {
  const S = await playOn(game(1, FOUR, 100));
  bigger.id = null;
  await frame(2);
  apart('street');
  await portrait(2);
  assert.equal(bigger.id, S.party[2].id);
  assert.equal(sheet.id, null);
  await portrait(2);
  assert.equal(sheet.id, S.party[2].id);
  await key('Escape');
  await key('c');
  assert.equal(sheet.id, S.party[2].id, 'the key opens the same page');
  await portrait(1);
  assert.equal(sheet.id, S.party[1].id, 'and there one click is enough');
  await key('Escape');
  await on(button(b => b.w === WIDE));
  assert.equal(sheet.id, S.party[1].id, 'the large picture leads there too');
  await key('Escape');
  await on(named('(C) Bag'));
  assert.equal(sheet.id, S.party[1].id);
  await key('Escape');
});
test('somebody who has left is no longer shown', async () => {
  const S = await playOn(game(1, FOUR, 100));
  bigger.id = S.party[3].id;
  S.party.pop();
  await frame(2);
  assert.ok(see(`${S.party[0].hp}/${Saga.maxOf(S.party[0])}`));
  await key('c');
  assert.equal(sheet.id, S.party[0].id);
  await key('Escape');
});
test('every page leads to every other one, and its own button or key closes it where the party was', async () => {
  const S = await playOn(game(1, FOUR, 100)),
    shown = () =>
      [sheet.id && !sheet.book && 'bag', sheet.id && sheet.book && 'spells', tree.open && 'talents', journal.open && 'journal'].filter(
        Boolean,
      ),
    ways = { bag: ['c', '(C) Bag'], spells: ['b', '(B) Spells'], talents: ['t', '(T)alents'], journal: ['j', '(J)ournal'] };
  for (const from of ['', 'shop', 'forge', 'inn'])
    for (const a in ways)
      for (const b in ways) {
        openPlace(from || undefined);
        await frame(2);
        await on(named(ways[a][1]));
        assert.deepEqual(shown(), [a], `${from}: ${a}`);
        if (a !== b) await on(a === 'journal' ? named(ways[b][1].replace(/^\(\w\) /, '').replace(/[()]/g, '')) : named(ways[b][1]));
        assert.deepEqual(shown(), [b], `${from}: ${a} to ${b}`);
        // The journal has no row, and its cross closes it.
        if (b === 'journal') await on(button(q => q.tipKey?.back));
        else await on(named(ways[b][1]));
        assert.deepEqual(shown(), [], `${from}: ${b} is closed`);
        assert.equal(!!inPlace(), !!from);
        await key(ways[a][0]);
        await key(ways[b][0]);
        assert.deepEqual(shown(), a === b ? [] : [b], `${from}: the keys for ${a} and ${b}`);
        if (a !== b) await key(ways[b][0]);
        assert.deepEqual(shown(), []);
        assert.equal(!!inPlace(), !!from);
      }
  openPlace();
  assert.equal(S.stage, 'town');
});
test('"Talents" flashes only once everything that comes first in a new game is done, and never while somebody speaks', async () => {
  const S = game(1, FOUR, 100);
  Object.assign(S, { deepest: 0, flags: {}, party: S.party });
  for (const m of S.party) m.points = 1;
  await playOn(S);
  const q = B.S,
    rest3 = q.party.splice(1),
    flashes = async () => {
      let seen = false;
      for (let i = 0; i < 20; i++) {
        spy.paint = (k, a, pen) => {
          // The upper edge of the gold frame round that button.
          if (k === 'fillRect' && a[0] === 419 && a[1] === 232 && a[2] === 57 && a[3] === 2 && /ffd860/i.test(pen.fillStyle)) seen = true;
        };
        await frame(1, 60);
      }
      spy.paint = null;
      return seen;
    };
  q.recruits = [];
  assert.equal(Shop.advice(q).place, 'odile');
  assert.ok(!(await flashes()), 'before Odile');
  q.flags.odile = 1;
  assert.equal(Shop.advice(q).place, 'inn');
  assert.ok(!(await flashes()), 'alone');
  q.party.push(...rest3);
  assert.equal(Shop.advice(q).place, 'shop');
  assert.ok(!(await flashes()), 'before the lesson');
  q.flags.drill = 1;
  assert.equal(Shop.advice(q).place, 'talents');
  assert.ok(await flashes(), 'now it is the next thing to do');
  B.game.talk('odile');
  assert.ok(!(await flashes()), 'in a conversation');
  q.talk = null;
  q.stage = 'town';
  for (const m of q.party) m.points = 0;
  await frame(2);
  assert.ok(!(await flashes()), 'nothing to spend');
  assert.equal(Shop.advice(q).place, 'gate');
});
test('on the page with the talents a portrait leads to the talents of that person', async () => {
  const S = await playOn(game(1, FOUR, 100));
  await on(named('(T)alents'));
  assert.ok(tree.open);
  await portrait(3);
  assert.ok(tree.open && !sheet.id);
  assert.ok(see(`${S.party[3].name} has`));
  await key('Escape');
});
test('in the halls a potion and the camp are used from the row, and only where they are of use', async () => {
  const S = await walk();
  S.potions = 2;
  S.camps = 0;
  await frame(2);
  apart('halls');
  assert.ok(!has('potion').fn, 'nobody is hurt');
  assert.ok(!has('camp').fn, 'there is no gear');
  S.party[1].hp = 5;
  S.camps = 1;
  await frame(2);
  await on(has('potion'));
  assert.equal(S.potions, 1);
  assert.ok(S.party[1].hp > 5);
  S.party[1].hp = 5;
  await key('m');
  assert.ok(mapShown());
  await frame(2);
  assert.ok(!has('potion').fn && !has('camp').fn, 'not while the map is open');
  await key('m');
  await frame(2);
  await on(has('camp'));
  assert.equal(S.stage, 'camp');
  await frame(2);
  assert.ok(!see('nothing to camp with'), 'the words about the button do not stay on the next page');
});
test('what is waiting for the next fight takes turns with the experience', async () => {
  const S = await playOn(game(1, FOUR, 100));
  S.next.blessed = 1;
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    await frame(1, 40);
    seen.add(see('Bless is ready') ? 'note' : see(/^XP$/) ? 'xp' : 'none');
  }
  assert.deepEqual([...seen].sort(), ['note', 'xp']);
});
test('the row speaks of spells and prayers only when all of them are used up', async () => {
  const S = await playOn(game(1, FOUR, 100)),
    [, , c, m] = S.party,
    notes = async () => {
      const seen = new Set();
      for (let i = 0; i < 200; i++) {
        await frame(1, 40);
        for (const n of ['Fewer', 'Out of spells', 'Out of prayers']) if (see(n)) seen.add(n);
      }
      return [...seen];
    },
    spend = q => (q.spent = Object.fromEntries(Saga.castsLeft(q).map(u => [u.k, u.n])));
  m.spent = { [Saga.castsLeft(m)[0].k]: 1 };
  c.spent = { cure: 1 };
  assert.equal(Saga.wearyOf(S).length, 2);
  assert.deepEqual(await notes(), [], 'one cast is not worth a word');
  spend(c);
  assert.deepEqual(await notes(), ['Out of prayers']);
  spend(m);
  assert.deepEqual(await notes(), ['Out of spells']);
  S.next.casts = 1;
  assert.equal(Saga.goneOf(S), 'prayers');
  S.next.casts = 0;
});
test('in a fight whoever has the turn is shown larger, and the arrows lead to the others', async () => {
  const S = game(1, FOUR, 100);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  S.stage = 'prep';
  await playOn(S);
  await key('f');
  await rest();
  apart('fight');
  const first = B.sel;
  assert.ok(see(/^1\/4$/));
  await on(button(b => b.tipKey?.turn === 1));
  assert.notEqual(B.sel, first);
  await on(button(b => b.tipKey?.turn === -1));
  assert.equal(B.sel, first);
  await on(button(b => b.w === WIDE));
  assert.equal(sheet.id, first.kind);
  await key('Escape');
  assert.equal(B.S.stage, 'fight');
});
test('"Next" leads to the spells of the next person, whoever is shown larger in the row', async () => {
  const S = game(1, FOUR, 100);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  S.talk = null;
  S.stage = 'prep';
  await playOn(S);
  const [cleric, mage] = [S.party[2], S.party[3]],
    next = async (from, to) => {
      assert.ok(see(`Prayers of ${from.name}`) || see(`Spells of ${from.name}`), from.name);
      await on(named(`Next: ${to.name}`));
      await frame(2);
      assert.ok(see(`Prayers of ${to.name}`) || see(`Spells of ${to.name}`), to.name);
      assert.equal(bigger.id, to.id, 'the row shows the same person');
    };
  await portrait(2);
  await next(cleric, mage);
  await next(mage, cleric);
  await portrait(0);
  await next(cleric, mage);
});
test('"Done" shows the spells of whoever still has to choose, whoever is shown larger in the row', async () => {
  const S = game(1, FOUR, 100);
  S.talk = null;
  S.stage = 'spells';
  S.party[3].spells = [];
  await playOn(S);
  // Everybody who casts has had their turn, and then the cleric is looked at again.
  await portrait(3);
  await portrait(2);
  assert.ok(see(`prayers for ${S.party[2].name}`));
  await on(named('(F) Done'));
  await frame(2);
  assert.ok(see(`spells for ${S.party[3].name}`));
  assert.equal(S.stage, 'spells');
});
