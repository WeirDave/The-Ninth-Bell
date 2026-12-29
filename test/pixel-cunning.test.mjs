// The sounds of shots, throws and the work of a thief: that they can be heard without crackling, and that the rules say which of them is due.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLICK, CRAFT, TOP, craftWave, endOf, flightOf, loudness } from '../pixel/cunning.js';
import { WEAPONS, SIDEARMS } from '../pixel/weapons.js';
import { SFX } from '../pixel/sound.js';
import * as Saga from '../pixel/saga.js';
import { game, SEED } from './sim/games.mjs';

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test('every shot and every deed of a thief is as loud as it should be, never crackles, and ends in silence', () => {
  for (const sr of [44100, 48000])
    for (const [id, [long, loud]] of Object.entries(CRAFT))
      for (let i = 0; i < 4; i++) {
        const w = craftWave(sr, id, rnd);
        assert.equal(w.length, Math.floor(long * sr), id);
        assert.ok(
          w.every(x => Number.isFinite(x) && Math.abs(x) <= TOP + 1e-6),
          id,
        );
        assert.ok(Math.abs(loudness(w, sr) / loud - 1) < 0.25, `${id} ${loudness(w, sr)}`);
        assert.ok(Math.abs(w[0]) < 0.02 && Math.abs(w.at(-1)) < 0.001, id);
      }
});

test('a crossbow is drawn with two bursts, and there is a gap between them', () => {
  const sr = 44100,
    w = craftWave(sr, 'crank', rnd),
    loud = (a, b) => Math.max(...w.subarray(a * sr, b * sr).map(Math.abs));
  assert.ok(loud(0.14, 0.158) < loud(0, 0.11) / 3 && loud(0.14, 0.158) < loud(0.16, 0.27) / 3);
  assert.ok(loud(0.32, 0.38) < loud(0.16, 0.27) / 3);
});

test('a dial turns with three clicks, one after the other', () => {
  const sr = 44100,
    w = craftWave(sr, 'dial', rnd),
    loud = (a, b) => Math.max(...w.subarray(a * sr, b * sr).map(Math.abs));
  for (const i of [0, 1, 2]) {
    const at = i * CLICK;
    assert.ok(loud(at, at + 0.012) > 3 * loud(at + 0.038, at + 0.05), `click ${i + 1}`);
  }
});

test('no two shots of a kind are the same', () => {
  for (const id in CRAFT) {
    const [a, b] = [craftWave(44100, id, rnd), craftWave(44100, id, rnd)];
    assert.ok(
      a.some((x, i) => x !== b[i]),
      id,
    );
  }
});

test('everything that is shot or thrown leaves, strikes and falls with a sound, and no spell does', () => {
  for (const [k, w] of Object.entries({ ...WEAPONS, ...SIDEARMS })) {
    if (w.near) continue;
    const id = flightOf(w.shot || 'arrow', k);
    for (const q of [id, endOf(id, true), endOf(id, false)]) assert.ok(CRAFT[q], `${k} ${q}`);
  }
  assert.equal(flightOf('arrow', 'crossbow'), 'bolt');
  assert.equal(flightOf('arrow', 'skel'), 'arrow');
  for (const k of ['missile', 'frost', 'smite', 'ember', 'chain']) assert.equal(flightOf(k), undefined, k);
  for (const k of ['hide', 'dial', 'rattle', 'unlock', 'jam', 'notice', 'disarm']) assert.ok(CRAFT[k] && typeof SFX[k] === 'function', k);
});

/** An empty floor with a thief who carries this weapon, and enemies near by. */
function field(arm, ...at) {
  const S = game(SEED, ['thief']);
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.kind === 'crypt' && q.pack.length).id, 0);
  const F = Saga.battle(S);
  F.units = F.units.filter(u => u.side === 'hero');
  Object.assign(F, { props: {}, surf: {}, h: F.h.map(r => r.map(() => 0)), goal: 'slay', side: 'hero', over: null, round: 1, meek: 0 });
  const [h] = F.heroes;
  Object.assign(h, { x: 0, y: 2, max: 40, hp: 40, down: false, held: 0, stuck: 0, prone: 0, hidden: 0, first: 1, tal: [], shots: 12 });
  if (WEAPONS[arm]?.range) Object.assign(h.arms, { lead: arm, far: arm });
  F.fresh(h);
  const L = at.map(([x, y]) => Object.assign(F.foe('sworn', x, y), { hp: 500, max: 500 }));
  F.d20 = () => 19;
  F.take();
  return [F, h, ...L];
}
const struck = F => F.take().find(e => e.e === 'melee' || e.e === 'shot');

test('a blow out of hiding is a sneak attack, with a dagger or a thrown knife, and no other is', () => {
  for (const [arm, ab, x] of [
    ['knives', 'dagger', 1],
    ['knives', 'knives', 3],
    ['bow', 'bow', 3],
  ])
    for (const hidden of [0, 1]) {
      const [F, h, f] = field(arm, [x, 2]);
      h.hidden = hidden;
      F.strike(h, f, ab);
      assert.equal(!!struck(F).sneak, !!hidden && ab !== 'bow', `${ab} ${hidden}`);
      h.hidden = 1;
      F.d20 = () => 1;
      F.strike(h, f, ab);
      assert.equal(struck(F).sneak, undefined, 'it missed');
    }
});

test('Hide has a sound of its own, and a Volley with a crossbow draws it once', () => {
  let [F, h] = field('bow', [3, 2]);
  F.props['1,2'] = 'pillar';
  assert.ok(F.use(h, 'hide', h.x, h.y));
  assert.equal(F.take().find(e => e.e === 'aura').hear, 'hide');
  [F, h] = field('crossbow', [4, 2], [5, 2]);
  h.bar.push('volley');
  assert.ok(F.use(h, 'volley', 4, 2));
  const L = F.take().filter(e => e.e === 'shot');
  assert.deepEqual(
    L.map(e => [e.with, !!e.next]),
    [
      ['crossbow', false],
      ['crossbow', true],
    ],
  );
});
