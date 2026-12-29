// The Mirror Room: the enemies are undead copies of the party, and cast what the party can cast.
import test from 'node:test';
import assert from 'node:assert/strict';
import './pixel-screen.mjs';
import * as Saga from '../pixel/saga.js';
import { makeLevel } from '../pixel/dungeon.js';
import { ABIL, Fight, diceOf, SPELLBOOK, PRAYERBOOK } from '../pixel/rules.js';
import { STRENGTHS } from '../pixel/danger.js';
import * as Mirror from '../pixel/mirror.js';
import { play } from './pixel-bot.mjs';
import { game } from './sim/games.mjs';
import { CLASSES } from '../pixel/party.js';
import { dress } from '../pixel/walk.js';
import { BLACK } from '../pixel/masonry.js';
import * as Draw from '../pixel/draw.js';

const NAME = 'The Mirror Room';
/** A party at the door of the room. */
function before(classes, seed = 1) {
  for (; ; seed++) {
    const S = game(seed, classes);
    Saga.descend(S, 3);
    const r = S.levels[3].rooms.find(q => q.name === NAME);
    if (!r) continue;
    Saga.meetRoom(S, r.id, 0);
    return [S, r];
  }
}

test('the Mirror Room is in the Ossuary only, and all of its enemies have to be defeated', () => {
  let n = 0;
  for (let seed = 1; seed <= 60; seed++)
    for (let depth = 1; depth <= 6; depth++)
      for (const r of makeLevel(seed, depth).rooms.filter(q => q.name === NAME)) {
        n++;
        assert.ok(depth === 3 || depth === 4);
        assert.equal(r.goal, 'slay');
        assert.ok(r.pack.every(k => k === 'copy'));
      }
  assert.ok(n > 15, `${n}`);
});

test('there is one undead copy for each of the party, with the same class, weapon, armour and spells', () => {
  for (const classes of [
    ['fighter', 'cleric', 'thief', 'mage'],
    ['mage', 'ranger'],
    ['paladin', 'cleric', 'mage'],
  ]) {
    const [S, r] = before(classes);
    assert.equal(r.pack.length, classes.length);
    const F = Saga.battle(S, false);
    F.foes.forEach((f, i) => {
      const h = F.heroes[i];
      assert.equal(f.name, `Undead ${h.name}`);
      assert.ok(f.undead);
      for (const k of ['cls', 'ac', 'thac0', 'sv', 'mv']) assert.equal(f[k], h[k], k);
      for (const k of ['arms', 'spells', 'prayers', 'uses']) assert.deepEqual(f[k], h[k], k);
      assert.equal(f.like, h.kind);
      assert.equal(f.max, Saga.copyHpIn(S, S.party[i]));
      assert.ok(f.dmg.every(Number.isFinite) && Number.isFinite(f.hit));
    });
  }
  // Somebody alone meets only themselves.
  const [S, r] = before(['fighter']);
  assert.equal(r.pack.length, 1);
  assert.deepEqual(
    Saga.battle(S, false).foes.map(f => f.name),
    [`Undead ${S.party[0].name}`],
  );
});

test('a copy is exactly as strong as the person, for one, two, three or four people and with every setting', () => {
  for (const L of [['fighter'], ['fighter', 'mage'], ['fighter', 'mage', 'cleric'], ['fighter', 'mage', 'cleric', 'thief']])
    for (const { k } of STRENGTHS) {
      const [S] = before(L);
      S.tough = k;
      const F = Saga.battle(S, false);
      assert.equal(F.foes.length, L.length);
      F.foes.forEach((f, i) => {
        const h = F.heroes[i],
          w = Mirror.wielding(Mirror.copyOf(h), f.way);
        assert.equal(f.max, h.max);
        assert.deepEqual([f.dmg, f.hit], [w.dmg, w.hit]);
        const [n, s, p] = diceOf(h, f.way);
        assert.deepEqual(f.dmg, [n, s, p]);
      });
    }
});

test('the floor of the Mirror Room is black in the halls, and no other floor is', () => {
  for (let seed = 1, met = 0; met < 3; seed++) {
    const L = makeLevel(seed, 3),
      D = dress(L);
    for (const R of L.rooms) {
      const at = D.ground[(R.y + 5) * D.w + R.x + 5];
      assert.equal(at === BLACK, R.name === NAME, R.name);
      if (R.name === NAME) met++;
    }
  }
});

test('the copies follow a change in the party until the fight, and nothing they do changes the party', () => {
  const [S, r] = before(['fighter', 'cleric', 'mage']);
  Saga.stepBack(S);
  S.party.pop();
  Saga.meetRoom(S, r.id, 0);
  assert.equal(r.pack.length, 2);
  // Also after something has been tried at the door.
  r.tries = [{ k: 'listen', ok: true }];
  S.party.pop();
  Saga.meetRoom(S, r.id, 0);
  assert.equal(r.pack.length, 1);
  r.tries = [];
  const F = Saga.battle(S, false),
    [h] = F.heroes,
    [f] = F.foes;
  f.arms.lead = 'club';
  f.uses.x = 1;
  assert.notEqual(h.arms.lead, 'club');
  assert.ok(!('x' in h.uses));
});

test('every spell and prayer that a copy knows how to use can be cast, and costs a cast', () => {
  const [S] = before(['mage', 'cleric', 'ranger', 'cleric']);
  const cast = [...SPELLBOOK, ...PRAYERBOOK, 'lay', 'smite', 'light', 'miracle'],
    done = [];
  for (const k of cast) {
    for (let i = 0; i < 12 && !done.includes(k); i++) {
      const F = Saga.battle(S, false),
        u = F.foes[i % 2];
      // Two of the party stand together near the caster, and one of its own side is hurt.
      F.surf = {};
      u.bar = [k];
      u.uses = { [k]: 1 };
      const free = F.area(u, i % 2 ? 3 : 2).filter(p => !F.props[p] && !F.at(...p));
      for (const [n, h] of F.heroes.entries()) if (free[n * (1 + (i % 3))]) [h.x, h.y] = free[n * (1 + (i % 3))];
      for (const f of F.foes) if (f !== u) f.hp = Math.ceil(f.max * 0.3);
      const P = Mirror.plan(F, u, F.up);
      if (!P) continue;
      assert.equal(P.k, k);
      Mirror.cast(F, u, P);
      assert.equal(u.uses[k], 0, k);
      assert.equal(Mirror.plan(F, u, F.up), null, `${k} is used up`);
      assert.ok(F.take().some(e => e.e === 'txt' && e.s === ABIL[k].n));
      assert.ok(F.units.every(q => Number.isFinite(q.hp) && q.hp <= q.max));
      done.push(k);
    }
  }
  // Charm works on nobody in the party, and nobody can vanish from their own mirror. The hammer is left out as well.
  assert.deepEqual(
    cast.filter(k => !done.includes(k)),
    ['charm', 'unseen', 'spirit'].filter(k => cast.includes(k)),
  );
});

test('fights against the copies can be played, saved and loaded, with every class', () => {
  let casts = 0;
  for (const [i, c] of Object.keys(CLASSES).entries()) {
    const [S] = before([c, 'cleric', 'mage', 'fighter'], 1 + i * 7),
      F = Saga.battle(S),
      emit = F.emit;
    F.emit = function (e, o = {}) {
      if (e === 'txt' && Object.values(ABIL).some(A => A.n === o.s && (A.sp || A.pr))) casts++;
      return emit.call(this, e, o);
    };
    play(F, 2);
    delete F.emit;
    if (F.over) continue;
    S.fight = F.toJSON();
    S.stage = 'fight';
    const T = Saga.load(JSON.stringify(S));
    assert.ok(T, c);
    const G = Fight.from(T.fight);
    play(G);
    assert.ok(G.over, c);
  }
  assert.ok(casts > 8, `${casts}`);
});

test('a copy has a picture of its own, which is not the one of the living', () => {
  const [S] = before(['mage', 'fighter']);
  for (const m of S.party) {
    Draw.dress(m);
    const k = Draw.shapeOf({ kind: 'copy', like: m.id });
    assert.notEqual(k, m.id);
    assert.ok(Draw.sprite(k, Draw.palOf(k)).height > 20);
  }
  assert.equal(Draw.shapeOf({ kind: 'skel' }), 'skel');
});
