// What spells look and sound like: that each has a picture and a sound of its own, that they end, and that nothing flashes when it may not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, spy } from './pixel-screen.mjs';
import { game, SEED } from './sim/games.mjs';
await begin();
const { ABIL, SPELLBOOK, CANTRIPS, PRAYERBOOK } = await import('../pixel/rules.js'),
  Saga = await import('../pixel/saga.js'),
  { motion } = await import('../pixel/motion.js'),
  { SFX } = await import('../pixel/sound.js'),
  { SCORES } = await import('../pixel/choir.js'),
  { RATE, SPELLS, spellWave } = await import('../pixel/arcana.js'),
  { loudness } = await import('../pixel/blows.js'),
  { make } = await import('../pixel/spellsound.js'),
  { W, H } = await import('../pixel/draw.js'),
  { EFFECTS, FLIES, BLASTS, CALLS, FOR_ALL, LANDS, HUE, clear, drawFlying, drawSpells, spell } = await import('../pixel/spellfx.js');

/** What is painted while `f` runs. */
function painted(f) {
  const L = [];
  spy.paint = (k, a) => {
    if (k === 'fillRect' || k === 'drawImage') L.push([k, ...a.filter(v => typeof v === 'number')]);
  };
  f();
  spy.paint = null;
  return L;
}
/** What the rules report when this is cast at somebody who can be hit by it. */
function cast(k) {
  const S = game(SEED, ['mage', 'cleric', 'fighter']);
  for (const m of S.party) m.level = 8;
  Saga.descend(S, 1);
  Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
  const F = Saga.battle(S);
  F.units = F.units.filter(u => u.side === 'hero');
  F.props = {};
  F.surf = {};
  F.h = F.h.map(r => r.map(() => 0));
  F.goal = 'slay';
  F.side = 'hero';
  F.heroes.forEach((h, i) => {
    Object.assign(h, { x: 1, y: 2 + i, hp: 3 });
    F.fresh(h);
  });
  F.foe('sworn', 3, 3).hp = 99;
  F.saves = () => new Set();
  F.d20 = () => 15;
  F.take();
  const [mage, cleric, fighter] = F.heroes,
    A = ABIL[k],
    u = A.pr || ['turn', 'lay'].includes(k) ? cleric : mage,
    to = A.t === 'self' ? u : ['friend', 'ally'].includes(A.t) || k === 'haste' ? fighter : { x: 3, y: 3 };
  u.uses[k] = 1;
  if (!u.bar.includes(k)) u.bar.push(k);
  assert.ok(F.use(u, k, to.x, to.y), k);
  return F.take();
}

test('every spell, cantrip and prayer has a picture and a sound, and no two for oneself or a friend look alike', () => {
  const seen = {};
  for (const k of [...SPELLBOOK, ...CANTRIPS, ...PRAYERBOOK, 'turn', 'lay']) {
    const e = cast(k).find(q => ['shot', 'aura', 'heal', 'zap', 'cone', 'hail', 'pillar'].includes(q.e));
    assert.ok(e, k);
    if (e.e === 'shot') {
      assert.ok(FLIES.includes(e.kind) && HUE[e.kind], k);
      for (const s of CALLS[e.kind]) assert.equal(typeof SFX[s], 'function', `${k}: ${s}`);
      // A fireball bursts by itself, right after it has flown.
      if (e.kind !== 'fireball') assert.ok(EFFECTS.includes(LANDS[e.kind].fx), k);
    }
    if (e.e === 'aura') {
      assert.ok(e.fx && !seen[e.fx], `${k} looks like ${seen[e.fx]}`);
      seen[e.fx] = k;
      assert.equal(typeof SFX[e.s], 'function', k);
      if (!FOR_ALL[e.fx]) assert.ok(EFFECTS.includes(e.fx), k);
    }
    if (e.e === 'heal') {
      assert.ok(EFFECTS.includes(e.fx) && SFX[e.fx] && !seen[e.fx], k);
      seen[e.fx] = k;
    }
  }
});

test('Bless, Prayer and Miracle share no picture, and only Prayer is seen on enemies', () => {
  const L = Object.values(FOR_ALL).flatMap(q => Object.values(q));
  assert.deepEqual(Object.keys(FOR_ALL), ['bless', 'prayer', 'miracle']);
  assert.equal(new Set(L).size, L.length);
  for (const k of L) assert.ok(EFFECTS.includes(k), k);
  assert.deepEqual(Object.keys(FOR_ALL).filter(k => FOR_ALL[k].foes), ['prayer']); // prettier-ignore
});

test('each picture is seen while it lasts, stays finite, and is gone afterwards', () => {
  const o = { c: '#ffffff', r: 40, C: BLASTS.fire, L: [[100, 100], [140, 120], [180, 140]] }; // prettier-ignore
  for (const k of EFFECTS) {
    clear();
    spell(k, 200, 120, 1000, o);
    let n = 0;
    for (let t = 1000; t < 2600; t += 40)
      for (const floor of [true, false]) {
        const L = painted(() => drawSpells(t, floor));
        n += L.length;
        assert.ok(
          L.flat().every(v => typeof v === 'string' || Number.isFinite(v)),
          k,
        );
      }
    assert.ok(n > 20, k);
    assert.equal(painted(() => [true, false].forEach(f => drawSpells(2700, f))).length, 0, k);
  }
  clear();
});

test('what flies is painted, and an arrow is not taken for a spell', () => {
  for (const kind of FLIES) {
    const s = { kind, x: 100, y: 100, from: [100, 100], a: 0 };
    for (let i = 0; i < 8; i++) {
      s.x += 8;
      const L = painted(() => assert.ok(drawFlying(s, 1000 + i * 16), kind));
      assert.ok(
        L.flat().every(v => typeof v === 'string' || Number.isFinite(v)),
        kind,
      );
      if (i > 2) assert.ok(L.length, kind);
    }
  }
  assert.equal(drawFlying({ kind: 'arrow', x: 0, y: 0 }, 0), false);
});

test('nothing lights up or darkens the whole room when "Shaking and flashing" is off', () => {
  const was = motion.on,
    whole = () => {
      const bad = new Set();
      for (const k of EFFECTS) {
        clear();
        spell(k, 200, 120, 1000, { c: '#ffffff', r: 40, C: BLASTS.fire, big: 1, L: [[100, 100], [140, 120]] }); // prettier-ignore
        for (let t = 1000; t < 2600; t += 20)
          for (const floor of [true, false])
            if (painted(() => drawSpells(t, floor)).some(q => q[0] === 'fillRect' && q[3] >= W && q[4] >= H)) bad.add(k);
      }
      clear();
      return [...bad];
    };
  try {
    motion.on = true;
    assert.ok(whole().includes('zap'), 'the same test does find it');
    motion.on = false;
    assert.deepEqual(whole(), []);
  } finally {
    motion.on = was;
  }
});

test('every sound of a spell is made of tones that can be heard, begins at once and is over soon', () => {
  let L = [];
  const S = make({
    tone: (f, t, o = {}) => L.push({ f, t, v: o.v, at: o.at || 0, rise: o.rise || 0 }),
    noise: (t, f, v, to, o = {}) => L.push({ f, t, v, at: o.at || 0, rise: o.rise || 0 }),
    bell: () => L.push({ f: 587, t: 2, v: 0.2, at: 0, rise: 0 }),
    conjure: id => L.push({ f: 440, t: SPELLS[id][0], v: 0.2, at: 0, rise: 0 }),
    pray: id => L.push({ f: 293, t: SCORES[id].long, v: 0.2, at: 0, rise: 0 }),
  });
  for (const k in S)
    for (let n = 0; n < 6; n++) {
      L = [];
      S[k](n);
      assert.ok(L.length, k);
      assert.ok(Math.min(...L.map(q => q.at)) < 0.02, `${k} is late`);
      for (const q of L) {
        assert.ok(q.f > 20 && q.f < 12000 && q.t > 0 && q.v > 0 && q.v <= 0.5, `${k} ${JSON.stringify(q)}`);
        assert.ok(q.rise < q.t, `${k} swells longer than it lasts`);
        assert.ok(q.at + q.t < 3.1, k);
      }
    }
});

test('the spells that are worked out sample by sample can be heard, never crackle, end in silence, and are the same every time', () => {
  const db = Object.keys(SPELLS).map(id => {
    const w = spellWave(id),
      peak = w.reduce((p, x) => Math.max(p, Math.abs(x)), 0);
    assert.equal(w.length, Math.round(SPELLS[id][0] * RATE), id);
    assert.ok(w.every(Number.isFinite) && peak > 0.05 && peak <= 0.75, `${id} ${peak}`);
    assert.ok(Math.abs(w[0]) < 0.01 && Math.abs(w.at(-1)) < 0.01, id);
    // It is heard as soon as it is seen.
    assert.ok(
      w.slice(0, RATE * 0.1).some(x => Math.abs(x) > peak * 0.04),
      `${id} is late`,
    );
    assert.deepEqual(spellWave(id), w, id);
    return loudness(w, RATE);
  });
  assert.ok(Math.max(...db) - Math.min(...db) < 9, `${db}`);
});

test('a fireball is heard as one, and a barrel of oil is not', () => {
  assert.equal(cast('fireball').find(e => e.e === 'boom').hear, 'fireball');
  assert.ok(SPELLS.fireball && SFX.burst !== SFX.fireball);
});

test('Firefinger does not share its sounds with traps and candles', () => {
  assert.deepEqual(CALLS.ember, ['jet', 'flare']);
  assert.notEqual(SFX.flare, SFX.fire);
});
