// Keys that a player can change, and a turn-based fight without a mouse.
import test from 'node:test';
import assert from 'node:assert/strict';
import { open } from './sim/ui.mjs';
import { audit } from './sim/audit.mjs';
import { ACTIONS, GROUPS, actionOf, keyName, keysOf, mayUse, setKey } from '../src/keys.js';

test('every key does one thing, and a swap leaves nothing without a key', () => {
  const all = Object.values(ACTIONS).flatMap(a => a.k);
  assert.equal(new Set(all).size, all.length);
  assert.ok(all.every(mayUse));
  assert.equal(GROUPS.flatMap(g => g[1]).length, Object.keys(ACTIONS).length);
  const o = {};
  assert.equal(setKey(o, 'inv', 'q'), 'quaff');
  assert.deepEqual(keysOf(o, 'inv'), ['q']);
  assert.deepEqual(keysOf(o, 'quaff'), ['i']);
  assert.equal(actionOf(o, 'q'), 'inv');
  assert.equal(actionOf(o, 'i'), 'quaff');
  assert.equal(actionOf(o, 'c'), undefined);
  assert.equal(setKey(o, 'map', 'arrowup'), 'up');
  assert.deepEqual(keysOf(o, 'up'), ['w']);
  assert.equal(setKey(o, 'inv', 'escape'), undefined);
  assert.equal(actionOf(o, 'q'), 'inv');
  const ids = Object.keys(ACTIONS),
    keys = [...'abcdefghijklmnopqrstuvwxyz1234567890', 'f1', 'enter', ' ', 'tab'];
  let r = 7;
  for (let i = 0; i < 600; i++) {
    r = (r * 48271) % 2147483647;
    setKey(o, ids[r % ids.length], keys[(r >> 8) % keys.length]);
    const L = ids.flatMap(id => keysOf(o, id));
    assert.ok(ids.every(id => keysOf(o, id).length));
    assert.equal(new Set(L).size, L.length);
  }
});
test('settings that make no sense do no harm', () => {
  for (const keys of [null, 5, 'x', { inv: 'q' }, { inv: [] }, { inv: [3, null] }, { nothing: ['q'] }, { inv: ['escape'] }]) {
    assert.deepEqual(keysOf({ keys }, 'inv'), ['i', 'c']);
    assert.equal(actionOf({ keys }, 'q'), 'quaff');
  }
  assert.equal(keyName(' '), 'Space');
});

async function game(opt) {
  const U = open(opt),
    { M, g, ui } = U;
  g.opt.auto = { fight: false, hurt: false, done: false, danger: false };
  ui.closeAll(true);
  const { R } = M;
  g.start(
    R.makeCharacter({
      name: 'Ada',
      race: 'human',
      cls: 'fighter',
      sex: 'f',
      align: 'Lawful Good',
      spec: 'sword',
      ab: { str: 17, dex: 13, con: 14, int: 12, wis: 13, cha: 12 },
      exStr: 50,
      look: { hair: '#222', cloth: '#333', cloak: '#444' },
    }),
    'standard',
    'turns',
  );
  g.pack.push(M.I.mk('longsword'));
  g.equip(g.pack.at(-1), g.hero);
  g.endArrive();
  return U;
}
test('a key is changed under "Settings", "Keys", survives a reload, and is shown wherever the game names it', async () => {
  const U = await game(),
    { ui, g, key, btn, $ } = U;
  await U.run(0.1);
  ui.open('settings');
  btn('Keys').focus();
  key('Enter');
  assert.equal(ui.panel, 'keys');
  assert.deepEqual(audit(U.doc), []);
  btn(/^Inventory:/).focus();
  key('Enter');
  assert.equal(ui.hear, 'inv');
  key('u');
  assert.equal(ui.hear, null);
  assert.ok(btn('Inventory: U'));
  assert.equal(U.doc.activeElement, btn('Inventory: U'));
  btn(/^Make camp/).focus();
  key('Enter');
  key('Escape');
  assert.equal(ui.panel, 'keys', 'Escape only stops waiting');
  assert.ok(btn('Make camp: R'));
  btn(/^Make camp/).focus();
  key('Enter');
  key('j');
  assert.match($('.keys footer').textContent, /Journal is on R now/);
  key('Escape');
  assert.equal(ui.panel, 'settings');
  ui.closeAll(true);
  key('u');
  assert.equal(ui.panel, 'inv');
  key('u');
  assert.equal(ui.panel, null);
  key('i');
  assert.equal(ui.panel, null);
  key('r');
  assert.equal(ui.panel, 'journal');
  ui.closeAll(true);
  ui.open('help');
  assert.match($('.part').textContent, /U, B, M, R/);
  const saved = JSON.parse(localStorage.getItem('ninthbell.opt'));
  assert.deepEqual(saved.keys.inv, ['u']);
  const V = await game({ keys: saved.keys });
  V.key('u');
  assert.equal(V.ui.panel, 'inv');
  V.ui.open('keys');
  V.btn('Use the original keys').click();
  assert.ok(V.btn('Inventory: I or C'));
  assert.equal(JSON.parse(localStorage.getItem('ninthbell.opt')).keys, undefined);
});
test('a turn-based fight is won from the keyboard alone', async () => {
  const U = await game(),
    { g, key, run, M } = U;
  g.join('brannoc');
  g.join('wren');
  g.enter('l1');
  for (const f of g.foes) f.dispose();
  g.foes = [];
  g.traps = [];
  for (const p of g.party) p.hp = p.maxhp = 200;
  g.mouse.x = g.mouse.y = -4000;
  const h = g.hero;
  let n = 0;
  for (let r = 3; r < 8 && n < 3; r += 0.8)
    for (let q = 0; q < 6.28 && n < 3; q += 0.6) {
      const x = h.x + Math.cos(q) * r,
        z = h.z + Math.sin(q) * r;
      if (g.world.walkable(x, z, 0.3) && g.world.los(h, { x, z }) && !g.foes.some(f => M.dist(f, { x, z }) < 1.2)) {
        g.spawnFoe({ m: 'skeleton', x, z, alert: true });
        n++;
      }
    }
  assert.equal(n, 3);
  const said = new Set();
  let turns = 0,
    stamp = 0;
  for (let i = 0; i < 6000 && g.foes.some(f => !f.dead); i++) {
    await run(0.05);
    if (!g.mover) continue;
    if (g.turns.stamp !== stamp) {
      stamp = g.turns.stamp;
      turns++;
    }
    const a = g.mover;
    if (a.act || a.order || a.pend || g.busy()) continue;
    if ((g.turns.acted && g.turns.swings < 1) || (a.tried === stamp && g.turns.left < 0.1)) {
      key(' ');
      continue;
    }
    if (a.tries !== stamp) {
      a.tries = stamp;
      a.k = 0;
    }
    if (++a.k > 5) {
      key(' ');
      await run(0.05);
      continue;
    }
    key('t');
    assert.ok(g.keyMark?.foe);
    assert.equal(g.hover, g.keyMark);
    said.add(U.$('#say').textContent);
    key('Enter');
  }
  assert.ok(
    g.foes.every(f => f.dead),
    'every enemy is dead',
  );
  assert.ok(turns > 1);
  assert.match([...said][0], /skeleton.*feet away/i);
  await run(3);
  assert.equal(g.turns, null, 'and the fight is over');
});
test('marking goes round, back with Shift, and lets go when the mouse moves', async () => {
  const U = await game(),
    { g, key, win } = U;
  const L = g.markable('thing');
  assert.ok(L.length > 2);
  key('y');
  const a = g.keyMark;
  assert.equal(a, L[0]);
  key('y');
  assert.notEqual(g.keyMark, a);
  key('Y', { shiftKey: true });
  assert.equal(g.keyMark, a);
  g.pick();
  assert.equal(g.hover, a);
  for (const f of win.mousemove) f({ clientX: 5, clientY: 6, target: null });
  assert.equal(g.keyMark, null);
});
test('somebody in the town can be spoken to without a mouse', async () => {
  const U = await game(),
    { g, ui, key, run } = U,
    n = g.npcs[0];
  Object.assign(g.hero, g.freeNear(n.x + 3, n.z + 1));
  g.mouse.x = g.mouse.y = -4000;
  for (let i = 0; i < 60 && g.keyMark !== n; i++) key('y');
  assert.equal(g.keyMark, n);
  key('Enter');
  await run(8);
  assert.ok(ui.dlg || ui.panel, 'a conversation has begun');
});
test('a spell goes to what is marked, or waits for a mark if there is none', async () => {
  const U = await game(),
    { g, key, run } = U;
  const h = g.hero;
  h.ch.cls = 'cleric';
  h.ch.ready = { cureLight: 1, bless: 1 };
  h.ch.cant = [];
  h.ch.bar = [{ t: 'spell', id: 'cureLight' }];
  h.refresh();
  h.hp = 1;
  g.mouse.x = g.mouse.y = -4000;
  g.join('brannoc');
  g.setPause(true);
  key('1');
  assert.equal(g.aim, 'use');
  key('y');
  assert.ok(g.party.includes(g.keyMark));
  for (let i = 0; i < 6 && g.keyMark !== h; i++) key('y');
  assert.equal(g.keyMark, h);
  key('Enter');
  assert.equal(g.aim, null);
  g.setPause(false);
  await run(4);
  assert.ok(!(h.ch.ready.cureLight > 0), 'the spell has been cast');
});
test('nothing that the game keeps hides one of its own rules', async () => {
  const { g } = await game(),
    clash = Object.keys(g).filter(
      k =>
        !['lights', 'warm'].includes(k) &&
        /* the bench puts its own there */ (() => {
          for (let p = Object.getPrototypeOf(g); p && p !== Object.prototype; p = Object.getPrototypeOf(p))
            if (typeof Object.getOwnPropertyDescriptor(p, k)?.value === 'function') return true;
          return false;
        })(),
    );
  assert.deepEqual(clash, []);
});
