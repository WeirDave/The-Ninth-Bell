// The room with a spell of silence on it, where neither side can cast spells or say prayers. That it takes the sounds away is in pixel-sound.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ABIL, CANTRIPS, SPELLBOOK, PRAYERBOOK, Fight, aloud, basicOf } from '../pixel/rules.js';
import { FOES } from '../pixel/foes.js';
import { makeLevel } from '../pixel/dungeon.js';
import * as Saga from '../pixel/saga.js';
import * as Skills from '../pixel/skills.js';
import { play, check } from './pixel-bot.mjs';
import { game, SEED } from './sim/games.mjs';

/** A party in front of a crypt of this name. */
function before(name, classes = ['mage', 'cleric', 'paladin', 'fighter'], seed = SEED) {
  const S = game(seed, classes);
  Saga.descend(S, 1);
  const r = S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length);
  r.name = name;
  Saga.meetRoom(S, r.id, 0);
  return [S, r];
}
const QUIET = 'The Quiet Room';

test('what has to be said aloud is every spell, cantrip and prayer, and nothing else', () => {
  for (const k of [...SPELLBOOK, ...CANTRIPS]) assert.equal(aloud(k), 'spells', k);
  for (const k of [...PRAYERBOOK, 'turn', 'smite', 'miracle', 'light']) assert.equal(aloud(k), 'prayers', k);
  for (const k of ['sword', 'sling', 'potion', 'lay', 'bash', 'challenge', 'hide', 'defend', 'ready', 'surge', 'step'])
    assert.ok(ABIL[k] && !aloud(k), k);
});

test('in the silent room nobody of the party can cast or pray, and a mage strikes with the weapon', () => {
  const [S] = before(QUIET),
    F = Saga.battle(S);
  assert.ok(F.hush);
  for (const u of F.heroes) {
    u.acted = false;
    u.held = 0;
    for (const k of u.bar) {
      if (!aloud(k)) assert.doesNotMatch(F.blocked(u, k), /Silence/, k);
      else {
        const left = u.uses[k];
        assert.equal(F.blocked(u, k), `Silence: no ${aloud(k)}`);
        F.side = 'hero';
        assert.ok(!F.use(u, k));
        assert.equal(u.uses[k], left, 'nothing is used up');
      }
    }
    assert.ok(!aloud(basicOf(u)), `${u.cls}: ${basicOf(u)}`);
  }
  const mage = F.heroes.find(u => u.cls === 'mage');
  assert.equal(basicOf(mage), mage.arms.lead);
  // It stays so in a fight that is saved and loaded.
  const G = Fight.from(JSON.parse(JSON.stringify(F)));
  assert.match(
    G.blocked(
      G.heroes.find(u => u.cls === 'mage'),
      mage.bar[0],
    ) || '',
    /Silence/,
  );
});

test('elsewhere they can, with the cantrip first', () => {
  const [S] = before('The Scroll Room'),
    F = Saga.battle(S),
    mage = F.heroes.find(u => u.cls === 'mage');
  assert.ok(!F.hush);
  assert.equal(aloud(basicOf(mage)), 'spells');
  assert.doesNotMatch(F.blocked(mage, basicOf(mage)), /Silence/);
});

test('enemies cannot sing, call others, put others together or mark the floor in silence, also those who come later', () => {
  const [S] = before(QUIET),
    F = Saga.battle(S);
  F.units = F.units.filter(u => u.side === 'hero');
  const L = ['chorister', 'sexton', 'mender', 'prior'].map((k, i) => F.foe(k, 1 + i, 1));
  for (const f of L) assert.ok(!f.sing && !f.call && !f.knit, f.kind);
  assert.ok(FOES.chorister.sing && FOES.sexton.call && FOES.mender.knit, 'they can everywhere else');
  assert.equal(F.doomTurn(L[3]), false);
  assert.ok(!F.doom);
  delete F.hush;
  assert.equal(F.doomTurn(L[3]), true);
});

test('the silent room is on the first level only, is full of shelves, and has a fight without a bell', () => {
  let n = 0;
  for (let seed = 1; seed <= 120; seed++)
    for (let depth = 1; depth <= 6; depth++) {
      const L = makeLevel(seed, depth),
        names = L.rooms.map(r => r.name);
      assert.equal(new Set(names.filter(q => q === QUIET)).size, names.filter(q => q === QUIET).length);
      const r = L.rooms.find(q => q.name === QUIET);
      if (!r) continue;
      n++;
      assert.equal(depth, 1);
      assert.equal(r.goal, 'slay');
      const P = Object.values(r.floor.props);
      assert.ok(P.filter(k => /^tomb[xy]$/.test(k)).length >= 3, `seed ${seed}`);
      assert.ok(!P.includes('barrel') && !P.includes('bell'));
    }
  assert.ok(n > 30 && n < 80, `${n} of 120`);
});

test('four friar librarians are in the silent room, two clerics and two bards, whoever comes in', () => {
  const four = ['friar', 'friar', 'bard', 'bard'];
  for (const L of [['mage'], ['fighter', 'thief'], ['mage', 'mage', 'cleric', 'cleric']]) {
    const [S, r] = before(QUIET, L);
    assert.deepEqual(r.pack, four);
    const F = Saga.battle(S);
    assert.deepEqual(
      F.foes.map(f => f.kind),
      four,
    );
    assert.ok(F.foes.every(f => f.undead && !f.sing && !f.knit));
  }
  for (let seed = 1; seed <= 60; seed++) for (const r of makeLevel(seed, 1).rooms) if (r.name === QUIET) assert.deepEqual(r.pack, four);
  assert.ok(FOES.friar.knit && FOES.bard.sing, 'the silence takes something from them');
  const [, other] = before('The Scroll Room');
  assert.ok(!other.pack.some(k => four.includes(k)));
});

test('a game from version 4.72.0 with its enemies in it goes on with the librarians', () => {
  const [S, r] = before(QUIET),
    F = Saga.battle(S);
  r.pack = ['deadmage', 'deadcleric'];
  S.fight = F.toJSON();
  F.foes[0].kind = 'deadcleric';
  F.foes[0].name = 'Dead Cleric';
  S.stage = 'fight';
  const T = Saga.load(JSON.stringify(S));
  assert.deepEqual(T.levels[1].rooms.find(q => q.id === r.id).pack, ['bard', 'friar']);
  assert.equal(T.fight.units.filter(u => u.side === 'foe')[0].name, 'Friar Librarian');
  assert.equal(Saga.load(null), null);
});

test('fights in the silent room can be played to the end', () => {
  for (let i = 0; i < 12; i++) {
    const [S] = before(QUIET, ['mage', 'cleric', 'mage', 'fighter'], SEED + i),
      F = Saga.battle(S);
    play(F);
    check(F);
    assert.ok(F.over, `fight ${i} ends`);
  }
});

test('between fights no healing prayer works there, but Lay on Hands does', () => {
  const [S, r] = before(QUIET, ['cleric', 'paladin']);
  S.enc = null;
  S.talk = null;
  S.stage = 'walk';
  S.party[0].hp = 1;
  const inside = { x: r.x + 5.5, y: r.y + 5.5, a: 0 };
  S.pos = inside;
  assert.equal(Saga.nextCure(S).k, 'lay');
  assert.ok(Saga.tend(S) !== false);
  assert.ok(!S.party[0].spent?.cure);
  S.party[1].spent = { lay: 9 };
  S.party[0].hp = 1;
  assert.equal(Saga.nextCure(S), undefined);
  assert.equal(Saga.tend(S), false);
  r.name = 'The Scroll Room';
  assert.equal(Saga.nextCure(S).k, 'cure');
});

test('a prayer at the door of the silent room is not heard inside', () => {
  const [S, r] = before(QUIET, ['cleric']);
  S.stage = 'walk';
  S.talk = null;
  Skills.stopAt(S, r.id, 0);
  assert.ok(Skills.attempt(S, 'prayer'));
  assert.equal(S.talk.ok, false);
  assert.match(S.talk.said, /silence/);
  assert.match(S.talk.plain, /No prayer can be heard/);
});
