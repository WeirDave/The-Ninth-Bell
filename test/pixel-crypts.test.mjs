// Many random fights, in a file of their own because one file uses only one processor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play as autoplay, check } from './pixel-bot.mjs';
import { SPELLBOOK } from '../pixel/rules.js';
import { Fight } from './pixel-four.mjs';
const base = +(process.env.SEED || 1) * 1000;
const spellsFor = i => {
  const L = [...SPELLBOOK];
  return Array.from({ length: 4 }, (_, k) => L.splice((i * 7 + k * 3) % L.length, 1)[0]);
};

test('three hundred random crypts can be walked, and every fight in them runs to an end', () => {
  const T = {};
  let won = 0,
    rounds = 0,
    down = 0;
  for (let i = 0; i < 300; i++) {
    const f = new Fight({ seed: base + i, depth: i % 3, spells: spellsFor(i) });
    check(f);
    const all = f.reach({ ...f.heroes[0], side: 'hero' }, 99, true);
    assert.ok(
      f.foes.every(e => all.D[[e.x, e.y]] !== undefined),
      'every enemy can be reached',
    );
    autoplay(f, 40);
    T[f.depth] ||= [0, 0];
    T[f.depth][1]++;
    if (f.over === 'won') {
      won++;
      T[f.depth][0]++;
      rounds += f.round;
      down += f.heroes.filter(h => h.down).length;
    }
  }
  console.log(`won ${won} of 300, ${(rounds / won).toFixed(1)} rounds, ${(down / won).toFixed(2)} fallen`, JSON.stringify(T));
  assert.ok(won > 60 && won < 297, 'neither hopeless nor a formality: ' + won);
});
