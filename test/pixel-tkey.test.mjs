// Wherever a button is called "Talents" and names its key, T presses it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, frame, key, named, see, tour } from './pixel-screen.mjs';
const B = await begin();
test('T opens the talents on every screen whose button says so', async () => {
  const seen = [],
    bad = [];
  await tour(async name => {
    await frame(2);
    if (!named('(T)alents')) return;
    seen.push(name);
    const S = JSON.stringify(B.S),
      n = B.S.stage;
    await key('t');
    if (!see(/to spend|experience to level|No points/) || named('(T)alents')) bad.push(name);
    else await key('Escape');
    assert.equal(B.S.stage, n);
    assert.equal(JSON.stringify(B.S), S);
  });
  assert.ok(seen.length > 4, seen.join());
  assert.deepEqual(bad, [], 'of ' + seen.join());
});
