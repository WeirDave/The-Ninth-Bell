// Who waits below: the enemies, their pictures, and the packs they come in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FOES, COST, ABOUT, BUDGET, THEMES, RISEN, areaOf, packFor, worth } from '../pixel/foes.js';
import { FOE_SPR, PAL_FOES, CX_FOES, FACE } from '../pixel/art-foes.js';
import { SPR, PAL, FONT, SHOT } from '../pixel/art.js';
import { Fight, basicOf, rng } from '../pixel/rules.js';

const base = +(process.env.SEED || 1) * 1000, kinds = Object.keys(FOES), rows = s => s.split('\n').slice(1);
const count = (L, k) => L.filter(q => q === k).length;
/** Every pack of many seeds, as [depth, kind of room, pack]. */
function* packs(n) {
  for (let i = 0; i < n; i++) for (let d = 1; d < 7; d++) for (const k of ['crypt', 'vault', 'boss']) yield [d, k, packFor(rng(base + i * 97 + d), d, k)];
}
/** How wide the letters are on screen. draw.js measures the same way, but it needs a page. */
const width = s => [...s].reduce((n, c) => {
  const L = c === ' ' ? [0, 0] : FONT[c.charCodeAt(0) - 32].match(/../g).map(q => parseInt(q, 16));
  while (c !== ' ' && L.length && !L[0]) L.shift();
  while (c !== ' ' && L.length && !L.at(-1)) L.pop();
  return n + L.length + 1;
}, -1);

test('every enemy has numbers that a fight can use, a cost and some advice', () => {
  assert.deepEqual(Object.keys(COST).sort(), [...kinds].sort());
  assert.deepEqual(Object.keys(ABOUT).sort(), [...kinds].sort());
  for (const k of kinds) {
    const F = FOES[k];
    for (const f of ['hp', 'ac', 'thac0', 'mv', 'sv']) assert.ok(Number.isInteger(F[f]), `${k} ${f}`);
    assert.ok(F.dmg.length === 3 && F.dmg[0] > 0, k);
    assert.equal(F.undead ? typeof F.turn : 'undefined', typeof F.turn, `${k}: only the undead can be turned`);
    assert.equal(!!F.range, !!F.shot, `${k}: whoever shoots shoots something`);
    for (const other of [F.call, F.split]) if (other) assert.ok(FOES[other] && !FOES[other].split && !FOES[other].call, `${k} would never end`);
    if (F.boss) assert.ok(F.undead && ['burst', 'line', 'ring'].includes(F.doom), k);
  }
  assert.equal(new Set(kinds.map(k => FOES[k].name)).size, kinds.length);
});

test('advice fits in two lines', () => {
  for (const k of kinds) {
    const L = [''];
    for (const w of ABOUT[k].split(' ')) { const l = L.at(-1) ? L.at(-1) + ' ' + w : w; if (width(l) > 416) L.push(w); else L[L.length - 1] = l; }
    assert.ok(L.length <= 2, `${k}: ${L.join(' / ')}`);
  }
});

test('the enemies of the Undercroft are the ones that were always there', () => {
  const was = {
    skel: [9, 7, 17, 4, 30, 1, 6, 2], archer: [8, 7, 17, 4, 30, 1, 6, 1], guard: [24, 3, 15, 4, 45, 1, 8, 3],
    ghoul: [17, 6, 16, 6, 40, 1, 6, 2], sworn: [14, 6, 16, 5, 35, 1, 6, 2], prior: [90, 5, 15, 5, 60, 1, 8, 2],
  };
  for (const k in was) { const { hp, ac, thac0, mv, sv, dmg } = FOES[k]; assert.deepEqual([hp, ac, thac0, mv, sv, ...dmg], was[k], k); }
});

test('every enemy has a picture that can be drawn', () => {
  for (const k in PAL_FOES) assert.ok(!PAL[k] || PAL[k] === PAL_FOES[k], `the letter ${k} already has a colour`);
  for (const k of kinds) assert.ok(FOE_SPR[k] || SPR[k], k);
  const all = { ...PAL, ...PAL_FOES };
  for (const [k, s] of Object.entries(FOE_SPR)) {
    const R = rows(s), w = R[0].length;
    assert.ok(FOES[k], `${k} is nobody`);
    assert.ok(R.every(r => r.length === w), `${k} has uneven rows`);
    assert.ok(w <= (FOES[k].boss ? 30 : 24) && R.length >= 15 && R.length <= (FOES[k].boss ? 34 : 28), `${k} is ${w} x ${R.length}`);
    assert.ok(/[^.]/.test(R[0]) && /[^.]/.test(R.at(-1)), `${k} has an empty row at the top or under the feet`);
    for (const c of R.join('')) assert.ok(c === '.' || all[c], `${k} uses ${c}, which has no colour`);
    // The feet are on both sides of the middle, or the enemy stands beside its square.
    const last = R.slice(-2).join(' '), feet = [...last].map((c, i) => c === '.' || c === ' ' ? -1 : i % (w + 1)).filter(i => i >= 0), mid = CX_FOES[k];
    assert.ok(Math.min(...feet) <= mid && Math.max(...feet) >= mid, `${k} stands beside its square`);
    const [x, y] = FACE[k] || [0, 0], face = R.slice(y, y + 12).map(r => r.slice(x, x + 18)).join('');
    assert.ok([...face].filter(c => c !== '.').length > 45, `the small picture of ${k} is nearly empty`);
  }
});

test('packs are never too large, too strong or out of place', () => {
  const met = {}, seen = new Set();
  for (const [d, kind, P] of packs(400)) {
    const what = `level ${d}, ${kind}: ${P}`;
    assert.ok(P.length >= 3 && P.length <= 10, what);
    for (const k of P) { assert.ok(FOES[k], what); (met[k] ||= new Set()).add(areaOf(d)); }
    if (kind === 'boss') { assert.equal(P.filter(k => FOES[k].boss).length, 1, what); assert.ok(FOES[P[0]].boss, what); continue; }
    seen.add(d + [...P].sort().join());
    assert.ok(!P.some(k => FOES[k].boss), what);
    const top = BUDGET[d] + (kind === 'vault' ? 4 : 1);
    assert.ok(worth(P) <= top && worth(P) >= BUDGET[d] - 5, `${what} is worth ${worth(P)}`);
    assert.ok(P.filter(k => FOES[k].range).length <= 3, `${what}: too many shoot`);
    assert.ok(THEMES[areaOf(d)].some(T => T.every(k => count(P, k) >= count(T, k))), `${what} has no theme`);
    for (const k of ['chorister', 'sexton', 'heap', 'iron', 'slag']) assert.ok(count(P, k) <= 1, what);
  }
  for (const k of kinds) assert.ok(met[k], `${k} is never met`);
  assert.ok(seen.size > 400, `only ${seen.size} different packs`);
  for (const area of ['ossuary', 'foundry']) assert.ok(kinds.filter(k => met[k].size === 1 && met[k].has(area)).length >= 5, `${area} has no cast of its own`);
  for (const area in THEMES) assert.ok(FOES[RISEN[area]]);
});

test('a pack depends on nothing but the dice, and every theme is used', () => {
  assert.deepEqual([...packs(20)], [...packs(20)]);
  const kept = JSON.stringify(THEMES);
  for (const [d] of [[2], [4], [6]]) {
    const L = [...packs(400)].filter(p => p[0] === d && p[1] !== 'boss').map(p => p[2]);
    for (const T of THEMES[areaOf(d)]) assert.ok(L.some(P => String(P.slice(0, T.length)) === String(T)), `level ${d} never has ${T}`);
  }
  packFor(rng(1), 2, 'boss').push('x');
  assert.ok(!packFor(rng(1), 2, 'boss').includes('x'));
  assert.equal(JSON.stringify(THEMES), kept, 'the themes are not changed by using them');
});

test('strange depths and kinds still give a pack', () => {
  for (const [d, k] of [[0, 'crypt'], [9, 'vault'], [undefined, undefined], [3, 'boss'], [2, 'quiet']]) assert.ok(packFor(rng(3), d, k).length > 2);
  assert.ok(packFor(() => 0, 6).length > 2 && packFor(() => .999999, 6).length > 2);
});

/** Walks up to somebody and uses the plainest attack, until the fight is over. */
function play(f) {
  while (!f.over && f.round < 60) {
    for (const u of f.heroes) {
      if (f.over || u.down || u.acted) continue;
      const ab = basicOf(u), near = [...f.foes].sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y));
      let done = false;
      for (const t of near) { const b = f.approach(u, t, ab); if (!b) continue; if (b.path.length) f.move(u, b.x, b.y); done = !u.down && !f.over && !t.dead && f.use(u, ab, t.x, t.y); break; }
      if (!done && !u.acted && !u.down && !f.over) f.use(u, 'ready');
    }
    f.endTurn();
    const at = new Set();
    for (const u of f.units.filter(q => !q.dead)) {
      const k = u.x + ',' + u.y;
      assert.ok(!at.has(k) && !f.props[k], `${u.name} stands where something else is`);
      assert.ok(u.hp >= 0 && u.hp <= u.max, u.name);
      at.add(k);
    }
    f.take();
  }
  return f;
}
test('fights against every kind of pack run to their end', () => {
  let over = 0, n = 0;
  for (const [d, kind, pack] of packs(12)) {
    const f = play(new Fight({ seed: base + n * 7, depth: d >> 1, pack, goal: kind === 'boss' ? 'prior' : 'slay' }));
    n++;
    if (f.over) over++;
  }
  assert.ok(over >= n * .9, `${over} of ${n} fights ended`);
});

test('everything that is shot can be drawn', () => {
  for (const [k, f] of Object.entries(FOES)) if (f.shot && f.shot !== 'arrow') assert.ok(SHOT[f.shot], `${k} shoots ${f.shot}`);
  for (const k of ['ember', 'missile', 'fireball', 'dust', 'grease', 'web']) assert.ok(SHOT[k], k);
});
