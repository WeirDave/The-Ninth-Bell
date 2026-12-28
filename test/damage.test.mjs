// Saved games of the 3D version that were damaged: none of them may leave the game in pieces, and none is changed by the attempt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, fakeUI } from './sim/load.mjs';
const M = await load(),
  { R } = M,
  { Game } = M,
  put = (k, t) => localStorage.setItem('ninthbell.' + k, t),
  raw = k => localStorage.getItem('ninthbell.' + k);
const hero = (name, cls = 'mage') =>
  R.makeCharacter({
    name,
    race: 'human',
    cls,
    sex: 'f',
    align: 'Lawful Good',
    spec: null,
    ab: { str: 15, dex: 13, con: 14, int: 16, wis: 13, cha: 12 },
    exStr: 50,
    look: { hair: '#222', cloth: '#333', cloak: '#444' },
  });
const fresh = () => {
    const g = new Game(fakeUI());
    g.lights = () => {};
    return g;
  },
  quietly = f => {
    const was = console.error;
    console.error = () => {};
    try {
      return f();
    } finally {
      console.error = was;
    }
  };
const g = fresh();
g.start(hero('Ada'), 'standard', 'turns');
g.join('brannoc');
g.enter('l1');
assert.ok(g.save('auto'));
const GOOD = raw('auto');

/** Every kind of place in a saved game, once. */
function places(o, path = [], kind = '', seen = new Set()) {
  const out = [];
  for (const k of Object.keys(o)) {
    const K = kind + '.' + (Array.isArray(o) || /^-?\d+(,-?\d+)?$/.test(k) ? '#' : k);
    if (seen.has(K)) continue;
    seen.add(K);
    out.push([...path, k]);
    if (o[k] && typeof o[k] === 'object') out.push(...places(o[k], [...path, k], K, seen));
  }
  return out;
}
const spoil = (path, v) => {
  const q = JSON.parse(GOOD),
    o = path.slice(0, -1).reduce((a, k) => a[k], q);
  if (v === undefined) delete o[path.at(-1)];
  else o[path.at(-1)] = v;
  return JSON.stringify(q);
};
test('a damaged save is loaded, or refused with nothing left of it, and is not changed', () =>
  quietly(() => {
    // All of it takes long. EVERY=1 tries everything, and SHOW=1 lists what fails.
    const every = +(process.env.EVERY || 37),
      bad = [];
    let n = 0,
      refused = 0,
      tried = 0;
    for (const path of places(JSON.parse(GOOD)))
      for (const v of [undefined, null, 'x', {}, [], -7]) {
        if (n++ % every) continue;
        tried++;
        const t = spoil(path, v),
          h = fresh();
        put('1', t);
        put('auto', GOOD);
        let ok;
        const name = `${path.join('.')} ${JSON.stringify(v)}`;
        try {
          ok = h.load('1');
        } catch (e) {
          bad.push(`${name}: load threw ${e.message}`);
          continue;
        }
        if (!ok) {
          refused++;
          if (h.playing || h.world || h.party.length) bad.push(`${name}: something is left`);
          if (raw('auto') !== GOOD) bad.push(`${name}: the autosave was changed`);
        }
        if (raw('1') !== t) bad.push(`${name}: the save was changed`);
        if (!ok) {
          put('1', GOOD);
          if (!h.load('1')) bad.push(`${name}: a sound one cannot be loaded after it`);
        }
      }
    if (process.env.SHOW) console.log(n, tried, refused, bad.join('\n'));
    assert.ok(refused > 0 && refused < tried);
    assert.deepEqual(bad.slice(0, 5), []);
  }));

test('a save that cannot be read is refused before the game that is being played is touched', () => {
  put('auto', GOOD);
  const h = fresh();
  assert.ok(h.load('auto'));
  h.goldN = 321;
  for (const t of [
    '{',
    '{}',
    'null',
    '[]',
    JSON.stringify({ ...JSON.parse(GOOD), levelId: 'l99' }),
    JSON.stringify({ ...JSON.parse(GOOD), party: [] }),
    JSON.stringify({ ...JSON.parse(GOOD), v: 99 }),
  ]) {
    put('2', t);
    assert.equal(Game.peek('2'), null);
    assert.ok(Game.broken('2'), 'which is not the same as empty');
    assert.equal(h.load('2'), false);
    assert.ok(h.playing && h.world);
    assert.equal(h.goldN, 321);
    assert.equal(raw('2'), t);
  }
  assert.ok(!Game.broken('3'));
  assert.equal(Game.peek('3'), null);
});

test('a slot that cannot be read hides none of the others, and is in the file as it is', () => {
  put('auto', '{}');
  put('1', GOOD);
  assert.ok(Game.peek('1'));
  assert.equal(JSON.parse(Game.toFile()).saves.auto, '{}');
  assert.deepEqual(Object.keys(JSON.parse(Game.toFile(['auto'])).saves), ['auto']);
  assert.ok(Game.fromFile(Game.toFile()).games['1']);
});

test('a new game keeps the autosave of the one before', () => {
  put('auto', GOOD);
  const h = fresh();
  h.start(hero('Bea', 'fighter'), 'standard', 'turns');
  assert.ok(h.save());
  assert.equal(Game.peek('auto').name, 'Bea');
  assert.equal(Game.peek('before').name, 'Ada');
  assert.ok(h.load('before'));
  assert.equal(h.hero.name, 'Ada');
  h.failed = true;
  h.goldN = 1;
  assert.equal(h.save(), false, 'a game that has failed saves nothing more');
});

test('the screen for errors comes after many failed frames in a row, or after a second of them on a slow computer', async t => {
  const { watcher } = await import('../pixel/rescue.js');
  t.mock.timers.enable({ apis: ['Date'], now: 1000 });
  const run = (n, ms) => {
    let shown = 0;
    const w = watcher(() => {
      shown++;
    });
    for (let i = 1; i <= n; i++) {
      w.failed(new Error('x'));
      if (shown) return i;
      t.mock.timers.tick(ms);
    }
    return 0;
  };
  assert.equal(run(30, 16), 15);
  assert.equal(run(30, 300), 5);
  assert.equal(run(30, 700), 3);
  assert.equal(run(2, 5000), 0, 'two of them are not enough');
  let shown = 0;
  const w = watcher(() => {
    shown++;
  });
  for (let i = 0; i < 40; i++) {
    w.failed(new Error('x'));
    t.mock.timers.tick(600);
    w.fine();
  }
  assert.equal(shown, 0, 'one that fails now and then goes by unseen');
});
