// Whole runs, in a file of their own because one file uses only one processor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play as autoplay } from './pixel-bot.mjs';
import { SPELLBOOK } from '../pixel/rules.js';
import * as Run from '../pixel/run.js';
import { TREE, CLASS } from '../pixel/talents.js';
const base = +(process.env.SEED || 1) * 1000;

/** Plays a run to its end: a camp when hurt, otherwise wherever the dice say. */
function journey(seed, cross, grow = true) {
  let R = Run.newRun(seed);
  for (let step = 0; step < 80 && R.stage !== 'done' && R.stage !== 'lost'; step++) {
    if (cross) R = Run.load(JSON.stringify(R));
    const hurt = Run.WHO.reduce((n, k) => n + R.hp[k] / Run.maxOf(R, k), 0) / 4;
    if (grow)
      for (
        let L;
        (L = Object.values(CLASS)
          .flatMap(c => TREE[c].flat())
          .filter(id => !Run.why(R, id))).length;
      )
        assert.ok(Run.learn(R, L[(seed * 31 + step * 17 + R.talents.length * 7) % L.length]));
    while (R.spells.length < Run.slots(R)) R.spells.push(SPELLBOOK.find(k => !R.spells.includes(k)));
    if (R.stage === 'map') {
      const W = Run.ways(R);
      assert.ok(W.length, 'there is always a way on');
      const score = i => {
        const k = R.map[i].k;
        return (
          (k === 'camp' ? (1 - hurt) * 10 : k === 'smith' ? R.gold / 30 : k === 'vault' ? hurt * 5 - 2 : 2) +
          ((seed * 7 + step * 13 + R.map[i].lane * 5) % 10) / 5
        );
      };
      assert.ok(Run.go(R, W.sort((a, b) => score(b) - score(a))[0]));
    } else if (R.stage === 'prep') {
      const f = Run.battle(R);
      autoplay(f, 40);
      if (f.over === 'won') Run.won(R, f);
      else Run.lose(R);
    } else if (R.stage === 'reward') {
      const i = Math.max(
        0,
        R.offers.findIndex(o => hurt < 0.6 && (o.k === 'salve' || o.k === 'potion')),
      );
      assert.ok(Run.take(R, i));
    } else if (R.stage === 'camp') Run.camp(R, hurt < 0.8 ? 'rest' : 'study');
    else if (R.stage === 'smith') {
      for (const [k, w] of Run.room(R)) Run.forge(R, k, w);
      Run.leave(R);
    } else if (R.stage === 'event') {
      const O = Run.TALES[R.tale.id].o;
      for (let i = 0; i < O.length && !R.tale.said; i++) Run.choose(R, i);
      assert.ok(R.tale.said);
      assert.ok(Run.leave(R));
    }
    for (const k of Run.WHO) assert.ok(R.hp[k] >= 1 && R.hp[k] <= Run.maxOf(R, k), k);
    assert.ok(R.gold >= 0 && R.potions >= 0);
  }
  return R;
}
test('sixty runs can be played to an end, and going through a save at every step changes nothing', () => {
  let won = 0;
  const fell = {};
  for (let i = 0; i < 60; i++) {
    const R = journey(base + i, i % 2 === 0);
    if (R.stage === 'done') won++;
    else {
      const l = Run.here(R).l;
      fell[l] = (fell[l] || 0) + 1;
    }
  }
  console.log(`finished ${won} of 60 runs without a second try; the others fell on step`, JSON.stringify(fell));
  {
    let plain = 0;
    for (let i = 0; i < 60; i++) if (journey(base + i, false, false).stage === 'done') plain++;
    console.log(`${plain} of 60 without learning anything`);
    assert.ok(plain < won, 'talents help');
  }
  assert.ok(won > 3 && won < 50, 'neither hopeless nor a formality: ' + won);
  assert.deepEqual(journey(base + 3, true), journey(base + 3, false));
});
