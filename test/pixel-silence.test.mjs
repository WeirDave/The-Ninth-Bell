// The room with a spell of silence on it, where neither side can cast spells or say prayers. That it takes the sounds away is in pixel-sound.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ABIL, CANTRIPS, SPELLBOOK, PRAYERBOOK, Fight, aloud, basicOf } from '../pixel/rules.js';
import { FOES, mirrorOf } from '../pixel/foes.js';
import { makeLevel } from '../pixel/dungeon.js';
import { CLASSES } from '../pixel/party.js';
import { PAIRS } from '../pixel/classes.js';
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

test('the enemies in the silent room are the dead like the party, whoever is in it', () => {
  assert.deepEqual(mirrorOf(['mage', 'mage', 'cleric', 'cleric']), ['deadmage', 'deadmage', 'deadcleric', 'deadcleric']);
  assert.deepEqual(mirrorOf(['fighter', 'paladin', 'ranger', 'thief']), ['guard', 'guard', 'archer', 'skel']);
  for (const c of [...Object.keys(CLASSES), ...PAIRS]) {
    const [k] = mirrorOf([c]);
    assert.ok(FOES[k]?.undead, c);
    if (/mage/.test(c)) assert.equal(k, 'deadmage');
    else if (/cleric/.test(c)) assert.equal(k, 'deadcleric');
  }
  const [S, r] = before(QUIET, ['mage', 'mage', 'cleric', 'cleric']);
  assert.deepEqual(r.pack, ['deadmage', 'deadmage', 'deadcleric', 'deadcleric']);
  assert.deepEqual(
    Saga.battle(S).foes.map(f => f.kind),
    r.pack,
  );
  // Whoever comes back with others meets others, until something has been tried at the door.
  Saga.stepBack(S);
  S.party.pop();
  Skills.stopAt(S, r.id, 0);
  assert.deepEqual(r.pack, ['deadmage', 'deadmage', 'deadcleric']);
  Skills.attempt(S, 'listen');
  S.party.pop();
  S.stage = 'walk';
  Saga.meetRoom(S, r.id, 0);
  assert.equal(r.pack.length, 3);
  // Nobody has it easier alone.
  const [, q] = before(QUIET, ['mage']);
  assert.deepEqual(q.pack, Array(4).fill('deadmage'));
  const [, other] = before('The Scroll Room');
  assert.ok(!other.pack.some(k => /^dead/.test(k)));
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
