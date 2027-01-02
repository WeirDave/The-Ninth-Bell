// Wherever a button is called "Talents" and names its key, T presses it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, frame, key, named, see, tour } from './pixel-screen.mjs';
const B = await begin(),
  { tree } = await import('../pixel/screens.js');
test('T opens the talents on every screen whose button says so', async () => {
  const seen = [],
    bad = [];
  await tour(async name => {
    await frame(2);
    if (!named('(T)alents')) return;
    seen.push(name);
    const S = JSON.stringify(B.S),
      n = B.S.stage;
    const was = tree.open;
    await key('t');
    // On the page itself the same key closes it.
    if (was ? tree.open : !tree.open || !see(/to spend|experience to level|No points/)) bad.push(name);
    else if (!was) await key('Escape');
    assert.equal(B.S.stage, n);
    assert.equal(JSON.stringify(B.S), S);
  });
  assert.ok(seen.length > 4, seen.join());
  assert.deepEqual(bad, [], 'of ' + seen.join());
});
