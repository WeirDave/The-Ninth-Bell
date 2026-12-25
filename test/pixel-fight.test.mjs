// Fights and whole runs. The rules draw nothing, so everything can be played here.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Fight, ABIL, SPELLBOOK, GEAR, GW, GH, basicOf } from '../pixel/rules.js'; import * as Run from '../pixel/run.js'; import { TREE, TALENTS, whose, cost, before } from '../pixel/talents.js'; import { ICON } from '../pixel/art.js';
const base = +(process.env.SEED || 1) * 1000;
/** A plain player: the best attack in reach, no thought for later. Good enough to find crashes and to compare changes. */
function autoplay(f, max = 25) {
  while (!f.over && f.round <= max) {
    for (const u of f.heroes) for (let turn = 0; turn < 3 && !f.over && !u.down && !u.acted; turn++) {
      const seen = f.up.filter(h => h !== u); let best = null, bs = .5; const spots = [{ x: u.x, y: u.y }], R = u.stuck ? null : f.reach(u); if (R) for (const k in R.D) { const [x, y] = k.split(',').map(Number); if (R.ok(x, y) && !f.surf[k]) spots.push({ x, y }); }
      const near = f.foes.length ? Math.min(...f.foes.map(e => Math.hypot(e.x - u.x, e.y - u.y))) : 99;
      for (const ab of [...u.bar, 'seal']) { if (ab === 'ready' || f.blocked(u, ab)) continue; const A = ABIL[ab], goals = A.t === 'seal' ? [f.bell] : A.t === 'self' ? [u] : A.t === 'ally' || A.t === 'other' ? [...f.heroes] : f.foes;
        for (const g of goals) for (const s of A.t === 'self' && ab !== 'whirl' ? [u] : spots) { const F = f.forecast(u, ab, g.x, g.y, s); if (!F.ok) continue; let v = 0; if (ab === 'seal') v = 14; else if (ab === 'potion') { const q = f.unit(F.hits[0].id); v = q.down ? 18 : q.hp < q.max * .35 ? 9 : 0; } else if (ab === 'cure') { const q = f.unit(F.hits[0].id); v = q.down ? 20 : (q.max - q.hp) > 12 ? 8 : 0; } else if (ab === 'miracle') { v = f.heroes.reduce((n, h) => n + (h.down ? 12 : Math.min(15, h.max - h.hp) * .4), 0) - 8; } else if (ab === 'haste') v = near < 6 ? 6 : 0; else if (ab === 'bless') v = near < 6 ? 5 : 0; else if (ab === 'mirror') v = near < 5 ? 5 : 0; else if (ab === 'turn' || ab === 'web' || ab === 'grease' || ab === 'sleep') v = F.hits.reduce((n, h) => n + (h.ally ? -5 : 3), 0) - 2; else if (ab === 'challenge') v = f.foes.filter(e => Math.hypot(e.x - u.x, e.y - u.y) < 5).length * 1.5; else for (const h of F.hits) { const q = f.unit(h.id), a = Math.min(q.hp, h.avg ?? (h.lo + h.hi) / 2) * (h.p / 100); v += h.ally ? -a * 2 : a + (a >= q.hp * .8 ? 3 : 0); }
          v += f.shelter(s.x, s.y) * .3 - (s === spots[0] ? 0 : .1); if (v > bs) { bs = v; best = { ab, g, s }; } } }
      if (best && f.doom && f.doom.tiles.some(p => p[0] === best.s.x && p[1] === best.s.y)) { const o = spots.find(s => !f.doom.tiles.some(p => p[0] === s.x && p[1] === s.y) && f.forecast(u, best.ab, best.g.x, best.g.y, s).ok); if (o) best.s = o; }
      if (best) { if (best.s.x !== u.x || best.s.y !== u.y) f.move(u, best.s.x, best.s.y); if (!u.down && !f.over) f.use(u, best.ab, best.g.x, best.g.y) || f.use(u, 'ready'); check(f); continue; }
      if (R) { const G = f.reach(u, 60, true); let b = null, bd = 1e9; const goal = f.goal === 'seal' ? f.bell : f.foes[0] || f.bell; for (const s of spots) { const d = Math.hypot(s.x - goal.x, s.y - goal.y) + (f.h[s.y][s.x] ? -1 : 0); if (d < bd) { bd = d; b = s; } } if (b && (b.x !== u.x || b.y !== u.y)) f.move(u, b.x, b.y); } if (!u.acted && !u.down) f.use(u, 'ready'); void seen;
    }
    f.endTurn(); check(f);
  }
  return f;
}
function check(f) {
  const seen = new Set(); for (const u of f.units) { if (u.dead) continue; const k = u.x + ',' + u.y; assert.ok(u.x >= 0 && u.y >= 0 && u.x < GW && u.y < GH, 'inside the room'); assert.ok(!f.props[k], `${u.name} stands in a ${f.props[k]}`); assert.ok(!seen.has(k), 'two people on one square'); seen.add(k); assert.ok(u.hp >= 0 && u.hp <= u.max); assert.equal(u.hp === 0, u.down, u.name); }
  for (const e of f.take()) assert.ok(e.e && e.snap);
}
const spellsFor = i => { const L = [...SPELLBOOK]; return Array.from({ length: 4 }, (_, k) => L.splice((i * 7 + k * 3) % L.length, 1)[0]); };

test('three hundred random crypts can be walked, and every fight in them runs to an end', () => {
  const T = {}; let won = 0, rounds = 0, down = 0; for (let i = 0; i < 300; i++) { const f = new Fight({ seed: base + i, depth: i % 3, spells: spellsFor(i) }); check(f); const all = f.reach({ ...f.heroes[0], side: 'hero' }, 99, true); assert.ok(f.foes.every(e => all.D[[e.x, e.y]] !== undefined), 'every enemy can be reached'); autoplay(f, 40); T[f.depth] ||= [0, 0]; T[f.depth][1]++; if (f.over === 'won') { won++; T[f.depth][0]++; rounds += f.round; down += f.heroes.filter(h => h.down).length; } }
  console.log(`won ${won} of 300, ${(rounds / won).toFixed(1)} rounds, ${(down / won).toFixed(2)} fallen`, JSON.stringify(T)); assert.ok(won > 60 && won < 297, 'neither hopeless nor a formality: ' + won);
});
/** An empty floor with exactly these people on it. */
function floor(...foes) { const f = new Fight({ seed: 5 }); f.units = f.units.filter(u => u.side === 'hero'); f.props = {}; f.surf = {}; f.h = f.h.map(r => r.map(() => 0)); f.bell = { x: 10, y: 0 }; f.heroes.forEach((h, i) => { h.x = 0; h.y = i; }); const L = foes.map(([k, x, y]) => f.foe(k, x, y)); f.pct = p => p > 50; f.take(); return [f, Object.fromEntries(f.heroes.map(h => [h.kind, h])), ...L]; }

test('a fireball burns friends as well, and says so beforehand', () => {
  const [f, H, a] = floor(['guard', 5, 5]); H.brannoc.x = 5; H.brannoc.y = 4; const F = f.forecast(H.corvin, 'fireball', 5, 5); assert.ok(F.hits.some(h => h.id === H.brannoc.id && h.ally)); f.use(H.corvin, 'fireball', 5, 5); assert.ok(H.brannoc.hp < 44 && a.hp < a.max);
});
test('fire spreads through grease and sets off a barrel beside it', () => {
  const [f, H, a] = floor(['guard', 6, 5]); f.props['8,5'] = 'barrel'; H.corvin.y = 5; H.isaude.y = 0; f.use(H.corvin, 'grease', 6, 5); assert.equal(Object.keys(f.surf).length, 9); H.corvin.acted = false; f.use(H.corvin, 'ember', 5, 5); assert.equal(f.surf['6,5']?.k, 'fire'); assert.ok(!f.props['8,5'], 'the barrel is gone'); assert.ok(a.hp < a.max);
});
test('cover makes a shot harder, and a flank or height makes a blow easier', () => {
  const [f, H, a] = floor(['skel', 6, 2]), w = H.wren; w.x = 1; w.y = 2; const p = f.odds(w, a, 'bow').p; f.props['5,2'] = 'tombx'; assert.equal(f.odds(w, a, 'bow').p, p - 20); f.props['5,2'] = 'pillar'; assert.equal(f.odds(w, a, 'bow').p, p - 35); delete f.props['5,2']; f.h[2][1] = 16; assert.equal(f.odds(w, a, 'bow').p, Math.min(95, p + 10));
  f.h[2][1] = 0; w.x = 5; const q = f.odds(w, a, 'dagger').p; H.brannoc.x = 7; H.brannoc.y = 2; assert.equal(f.odds(w, a, 'dagger').p, Math.min(95, q + 10)); assert.equal(f.forecast(w, 'dagger', 6, 2).hits[0].k, 2);
});
test('a shield bash pushes an enemy off a ledge', () => { const [f, H, a] = floor(['guard', 5, 5]); H.brannoc.x = 4; H.brannoc.y = 5; f.h[5][4] = f.h[5][5] = 16; f.pct = () => true; f.use(H.brannoc, 'bash', 5, 5); assert.deepEqual([a.x, a.y], [7, 5]); assert.ok(a.hp < a.max - 3 && a.prone); });
test('somebody who is ready strikes the first enemy that comes close', () => { const [f, H, a] = floor(['skel', 5, 1]); for (const h of f.heroes) if (h !== H.brannoc) h.hidden = 1; H.brannoc.x = 1; f.pct = () => true; f.use(H.brannoc, 'ready'); f.endTurn(); assert.ok(a.hp < a.max || a.dead); });
test('haste gives a whole second turn, whether or not the first has been used', () => { const [f, H] = floor(['skel', 9, 9]); f.move(H.wren, 3, 2); f.use(H.wren, 'ready'); f.use(H.corvin, 'haste', 3, 2); assert.ok(!H.wren.acted && H.wren.left === H.wren.mv); H.corvin.acted = false; H.corvin.uses.haste = 1; f.use(H.corvin, 'haste', H.brannoc.x, H.brannoc.y); f.use(H.brannoc, 'ready'); assert.ok(!H.brannoc.acted); });
test('three strikes on the bell win, and everybody down loses', () => { const [f, H] = floor(['skel', 0, 9]); f.props['10,0'] = 'bell'; f.h[0][10] = f.h[0][9] = 16; H.brannoc.x = 9; H.brannoc.y = 0; for (let i = 0; i < 3; i++) { H.brannoc.acted = false; assert.ok(f.use(H.brannoc, 'seal', 10, 0)); } assert.equal(f.over, 'won'); const [g] = floor(['skel', 5, 5]); for (const h of g.heroes) g.hurt(h, 99); assert.equal(g.over, 'lost'); });
test('every find belongs to somebody and changes something', () => { for (const [k, G] of Object.entries(GEAR)) { const a = new Fight({ seed: 3 }), b = new Fight({ seed: 3, gear: [k] }), pick = f => { const u = f.heroes.find(h => h.kind === G.who); return JSON.stringify([u.ac, u.mv, u.hit, u.plus, u.fire, u.triple, u.regen, u.uses]); }; assert.notEqual(pick(a), pick(b), k); assert.ok(basicOf({ kind: G.who })); } });

// ---------- runs
/** Plays a run to its end: a camp when hurt, otherwise wherever the dice say. */
function journey(seed, cross, grow = true) {
  let R = Run.newRun(seed); for (let step = 0; step < 80 && R.stage !== 'done' && R.stage !== 'lost'; step++) {
    if (cross) R = Run.load(JSON.stringify(R)); const hurt = Run.WHO.reduce((n, k) => n + R.hp[k] / Run.maxOf(R, k), 0) / 4; if (grow) for (let L; (L = Object.keys(TALENTS).filter(id => !Run.why(R, id))).length;) assert.ok(Run.learn(R, L[(seed * 31 + step * 17 + R.talents.length * 7) % L.length])); while (R.spells.length < Run.slots(R)) R.spells.push(SPELLBOOK.find(k => !R.spells.includes(k)));
    if (R.stage === 'map') { const W = Run.ways(R); assert.ok(W.length, 'there is always a way on'); const score = i => { const k = R.map[i].k; return (k === 'camp' ? (1 - hurt) * 10 : k === 'smith' ? R.gold / 30 : k === 'vault' ? hurt * 5 - 2 : 2) + ((seed * 7 + step * 13 + R.map[i].lane * 5) % 10) / 5; }; assert.ok(Run.go(R, W.sort((a, b) => score(b) - score(a))[0])); }
    else if (R.stage === 'prep') { const f = Run.battle(R); autoplay(f, 40); if (f.over === 'won') Run.won(R, f); else Run.lose(R); }
    else if (R.stage === 'reward') { const i = Math.max(0, R.offers.findIndex(o => hurt < .6 && (o.k === 'salve' || o.k === 'potion'))); assert.ok(Run.take(R, i)); }
    else if (R.stage === 'camp') Run.camp(R, hurt < .8 ? 'rest' : 'study'); else if (R.stage === 'smith') { for (const [k, w] of Run.room(R)) Run.forge(R, k, w); Run.leave(R); }
    else if (R.stage === 'event') { const O = Run.TALES[R.tale.id].o; for (let i = 0; i < O.length && !R.tale.said; i++) Run.choose(R, i); assert.ok(R.tale.said); assert.ok(Run.leave(R)); }
    for (const k of Run.WHO) assert.ok(R.hp[k] >= 1 && R.hp[k] <= Run.maxOf(R, k), k); assert.ok(R.gold >= 0 && R.potions >= 0);
  }
  return R;
}
test('every talent can be reached, has a picture, and is paid for once', () => {
  const all = Object.keys(TALENTS); assert.equal(all.length, 28); for (const id of all) { const T = TALENTS[id]; assert.ok(whose(id), id); assert.ok(ICON[T.icon || id], id + ' has no picture'); if (T.ab) assert.ok(ABIL[T.ab] && ICON[T.ab]); for (const a in T.says || {}) assert.ok(ABIL[a], a); }
  for (const id of all) { const R = Run.newRun(2); R.points = 9; const path = [id]; while (before(path[0]).length) path.unshift(before(path[0])[0]); if (path.length > 1) assert.ok(!Run.learn(R, id), 'not before what it rests on'); for (const q of path) assert.ok(Run.learn(R, q), q); assert.equal(R.points, 9 - path.reduce((n, q) => n + cost(q), 0)); assert.ok(!Run.learn(R, id)); if (path.length > 1) assert.ok(!Run.unlearn(R, path[0]), 'something rests on it'); for (const q of path.reverse()) assert.ok(Run.unlearn(R, q)); assert.deepEqual([R.points, R.talents, R.hp], [9, [], Run.newRun(2).hp]); }
  const R = Run.newRun(2); R.points = 20; for (const q of ['wall', 'ram', 'unbroken']) assert.ok(Run.learn(R, q)); assert.equal(Run.why(R, 'whirl'), 'Only one of these two');
});
test('every step of the way has a name and something to say about it', () => { assert.equal(Run.STEPS.length, Run.LAST + 1); for (const [n, d] of Run.STEPS) assert.ok(n && d.length < 80); const R = Run.newRun(6); assert.equal(Run.step(R), 0); Run.go(R, Run.ways(R)[0]); R.stage = 'map'; assert.equal(Run.step(R), 1); });
test('points come from fights, and a talent is settled once the next fight is won', () => {
  const R = Run.newRun(4); Run.go(R, Run.ways(R)[0]); R.points = 1; Run.learn(R, 'tough'); Run.learn(R, 'wall'); const f = Run.battle(R); assert.deepEqual(f.heroes.find(h => h.kind === 'brannoc').tal, ['wall']); f.over = 'won'; Run.won(R, f); assert.equal(R.points, 2); assert.ok(!Run.unlearn(R, 'wall'));
  const old = Run.newRun(4); old.tally.fights = 3; for (const k of ['talents', 'fresh', 'points']) delete old[k]; const L = Run.load(JSON.stringify(old)); assert.deepEqual([L.talents, L.fresh, L.points], [[], [], 6]);
});
/** A floor where everybody has learned these. */
const wise = (T, ...foes) => { const r = floor(...foes); for (const h of r[0].heroes) h.tal = T.filter(t => whose(t) === h.kind); r[0].pct = () => true; return r; };
test("Corvin's talents", () => {
  let [f, H, a, b] = wise(['kindle'], ['guard', 4, 0], ['guard', 6, 0]); f.use(H.corvin, 'ember', 4, 0); assert.ok(a.hp < a.max && b.hp < b.max);
  [f, H, a] = wise(['sculpt'], ['guard', 5, 5]); H.wren.x = 5; H.wren.y = 4; f.pct = () => false; assert.ok(!f.forecast(H.corvin, 'fireball', 5, 5).hits.some(h => h.ally)); f.use(H.corvin, 'fireball', 5, 5); assert.ok(H.wren.hp === H.wren.max && a.hp < a.max);
  [f, H, a] = wise(['bolts'], ['prior', 5, 0]); assert.equal(f.forecast(H.corvin, 'missile', 5, 0).hits[0].lo, 10); f.use(H.corvin, 'missile', 5, 0); assert.ok(a.max - a.hp >= 10);
  [f, H, a] = wise(['inferno'], ['guard', 5, 5]); H.wren.x = 4; H.wren.y = 5; f.surf['4,5'] = f.surf['5,5'] = { k: 'grease', t: 5 }; f.ignite([[5, 5]]); assert.ok(H.wren.hp === H.wren.max && a.max - a.hp >= 4);
  [f, H, a] = wise(['twin'], ['prior', 5, 0]); const n = H.corvin.uses.missile; f.use(H.corvin, 'missile', 5, 0); assert.ok(!H.corvin.acted && H.corvin.uses.missile === n); f.use(H.corvin, 'missile', 5, 0); assert.ok(H.corvin.acted && H.corvin.uses.missile === n - 1);
  assert.equal(new Fight({ seed: 3, talents: ['veil'] }).heroes[0].images, 2); const R = Run.newRun(1); R.points = 1; Run.learn(R, 'memory'); assert.equal(Run.slots(R), 5); R.spells.push('sleep'); Run.unlearn(R, 'memory'); assert.equal(R.spells.length, 4);
});
test("Brannoc's talents", () => {
  let [f, H, a, b] = wise(['wall'], ['skel', 5, 5]); H.brannoc.x = 4; H.brannoc.y = 4; H.wren.x = 4; H.wren.y = 5; const p = f.odds(a, H.wren, null).p; H.brannoc.tal = []; assert.equal(f.odds(a, H.wren, null).p, p + 10);
  [f, H, a, b] = wise(['cleave'], ['skel', 5, 5], ['skel', 4, 6]); H.brannoc.x = 4; H.brannoc.y = 5; a.hp = b.hp = 1; f.use(H.brannoc, 'sword', 5, 5); assert.ok(a.dead && b.dead);
  [f, H, a, b] = wise(['ram'], ['guard', 5, 5], ['guard', 8, 5]); H.brannoc.x = 4; H.brannoc.y = 5; f.use(H.brannoc, 'bash', 5, 5); assert.equal(a.x, 7); assert.ok(b.hp < b.max);
  [f, H, a] = wise(['riposte'], ['guard', 1, 1]); f.pct = x => x !== f.odds(a, H.brannoc, null).p; f.strike(a, H.brannoc, null); assert.ok(a.hp < a.max); const hp = a.hp; f.strike(a, H.brannoc, null); assert.equal(a.hp, hp, 'only once a round');
  [f, H] = wise(['unbroken'], ['guard', 5, 5]); f.hurt(H.brannoc, 99); assert.deepEqual([H.brannoc.hp, H.brannoc.down], [12, false]); f.hurt(H.brannoc, 99); assert.ok(H.brannoc.down);
  [f, H, a, b] = wise(['whirl'], ['guard', 5, 5], ['guard', 3, 4]); H.brannoc.x = 4; H.brannoc.y = 5; f.use(H.brannoc, 'whirl'); assert.ok(a.hp < a.max && b.hp < b.max); assert.ok(f.blocked(H.brannoc, 'whirl')); assert.equal(new Fight({ seed: 3, talents: ['tough'] }).heroes[1].max, 56);
});
test("Wren's talents", () => {
  let [f, H, a, b] = wise(['dusk'], ['guard', 9, 9]); assert.ok(f.use(H.wren, 'hide')); [f, H, a] = wise(['steady'], ['skel', 6, 2]); H.wren.x = 1; H.wren.y = 2; const p = f.odds(H.wren, a, 'bow').p; f.props['5,2'] = 'tombx'; assert.equal(f.odds(H.wren, a, 'bow').p, p); f.props['5,2'] = 'pillar'; assert.equal(f.odds(H.wren, a, 'bow').p, p - 20);
  [f, H, a] = wise(['poison'], ['prior', 5, 5]); H.wren.x = 4; H.wren.y = 5; f.use(H.wren, 'dagger', 5, 5); assert.equal(a.poison, 3); const hp = a.hp; f.foeTurn(a); assert.equal(a.hp, hp - 4);
  [f, H, a] = wise(['fleet'], ['prior', 5, 2]); H.wren.left = 0; f.use(H.wren, 'bow', 5, 2); assert.equal(H.wren.left, 3); assert.ok(f.move(H.wren, 2, 2)); [f, H, a] = wise(['pin'], ['guard', 5, 2]); f.use(H.wren, 'pin', 5, 2); assert.ok(a.stuck);
  [f, H, a, b] = wise(['deathblow'], ['skel', 5, 5], ['skel', 4, 6]); H.wren.x = 4; H.wren.y = 5; a.hp = b.hp = 1; f.use(H.wren, 'dagger', 5, 5); assert.ok(!H.wren.acted); f.use(H.wren, 'dagger', 4, 6); assert.ok(H.wren.acted, 'once a round');
  [f, H, a, b] = wise(['volley'], ['guard', 5, 3], ['guard', 6, 3]); H.brannoc.x = 5; H.brannoc.y = 4; f.use(H.wren, 'volley', 5, 3); assert.ok(a.hp < a.max && b.hp < b.max && H.brannoc.hp === H.brannoc.max);
});
test("Isaude's talents", () => {
  assert.equal(new Fight({ seed: 3, talents: ['balm'] }).heroes[3].uses.cure, 3); let [f, H, a] = wise(['circle', 'balm'], ['guard', 9, 9]); H.wren.hp = H.brannoc.hp = 5; f.use(H.isaude, 'cure', H.wren.x, H.wren.y); assert.ok(H.wren.hp >= 15 && H.brannoc.hp >= 10);
  [f, H, a] = wise(['scour'], ['guard', 2, 3]); f.use(H.isaude, 'turn'); assert.ok(a.hp < a.max); [f, H, a] = wise(['ward'], ['skel', 5, 5]); const p = f.odds(a, H.wren, null).p; f.use(H.isaude, 'bless'); assert.equal(H.wren.blessed, 5); assert.equal(f.odds(a, H.wren, null).p, p - 10);
  [f, H, a] = wise(['smite'], ['prior', 1, 3]); f.use(H.isaude, 'smite', 1, 3); assert.ok(a.max - a.hp >= 7); [f, H] = wise(['miracle'], ['guard', 9, 9]); f.hurt(H.wren, 99); H.isaude.uses.miracle = 1; f.use(H.isaude, 'miracle'); assert.ok(!H.wren.down && H.wren.hp === 15);
  [f, H, a] = wise(['light'], ['guard', 5, 3]); H.wren.x = 5; H.wren.y = 4; H.isaude.uses.light = 1; f.use(H.isaude, 'light', 5, 3); assert.ok(a.hp < a.max && H.wren.hp === H.wren.max);
});
test('two hundred fights with everything learned that can be learned together run to an end', () => { for (let i = 0; i < 200; i++) { const T = Object.values(TREE).flatMap((t, j) => [...t[0], ...t[1], t[2][(i >> j) & 1]]), f = new Fight({ seed: base + i, depth: 2, talents: T, potions: 1, goal: ['seal', 'slay', 'prior'][i % 3], ...(i % 3 === 2 ? { pack: ['prior', 'ghoul', 'skel', 'archer'] } : {}) }); autoplay(f, 40); if (i % 20 === 0) assert.deepEqual(JSON.parse(JSON.stringify(Fight.from(JSON.parse(JSON.stringify(f))))), JSON.parse(JSON.stringify(f))); } });

test('every map offers a choice at most steps, and every stop on it can be reached and left', () => {
  let forks = 0, steps = 0; for (let i = 0; i < 300; i++) { const N = Object.values(Run.newRun(base + i).map); for (const n of N) { if (n.l < Run.LAST) { assert.ok(n.to.length, 'a dead end'); steps++; if (n.to.length > 1) forks++; } if (n.l) assert.ok(N.some(m => m.to.includes(n.id)), 'nobody can get here'); for (const t of n.to) for (const m of N) if (m.l === n.l && m.lane > n.lane) for (const u of m.to) assert.ok(Number(u.split('-')[1]) >= Number(t.split('-')[1]), 'paths cross'); } for (const [l, k] of [[3, 'vault'], [4, 'camp'], [5, 'vault'], [7, 'camp']]) assert.ok(N.some(n => n.l === l && n.k === k), `no ${k} on step ${l}`); }
  assert.ok(forks / steps > .45, (forks / steps).toFixed(2));
});
test('no way through the map has fewer than three fights before the Prior', () => { for (let s = 1; s < 300; s++) { const M = Run.newRun(s).map, least = n => (n.k === 'fight' || n.k === 'vault' ? 1 : 0) + (n.to.length ? Math.min(...n.to.map(i => least(M[i]))) : 0); for (const n of Object.values(M)) if (!n.l) assert.ok(least(n) >= 3, `map ${s}`); } });
test('sixty runs can be played to an end, and going through a save at every step changes nothing', () => {
  let won = 0; const fell = {}; for (let i = 0; i < 60; i++) { const R = journey(base + i, i % 2 === 0); if (R.stage === 'done') won++; else { const l = Run.here(R).l; fell[l] = (fell[l] || 0) + 1; } } console.log(`finished ${won} of 60 runs without a second try; the others fell on step`, JSON.stringify(fell)); { let plain = 0; for (let i = 0; i < 60; i++) if (journey(base + i, false, false).stage === 'done') plain++; console.log(`${plain} of 60 without learning anything`); assert.ok(plain < won, 'talents help'); } assert.ok(won > 3 && won < 50, 'neither hopeless nor a formality: ' + won); assert.deepEqual(journey(base + 3, true), journey(base + 3, false));
});
test('a fight saved half way goes on exactly as it would have', () => {
  const f = new Fight({ seed: base + 9, depth: 1, potions: 2 }); autoplay(f, 2); if (f.over) return; const g = Fight.from(JSON.parse(JSON.stringify(f))); autoplay(f, 40); autoplay(g, 40); assert.equal(JSON.stringify(f), JSON.stringify(g));
});
test('a fight that was decided when the game was closed is still decided after loading', () => { const R = Run.newRun(4); Run.go(R, Run.ways(R)[0]); R.stage = 'fight'; const F = Run.battle(R); F.over = 'won'; F.events.push({ k: 'won' }); R.fight = F.toJSON(); const Q = Run.load(JSON.stringify(R)), G = Fight.from(Q.fight); assert.equal(G.over, 'won'); assert.equal(G.take().length, 0); Run.won(Q, G); assert.equal(Q.stage, 'reward'); assert.equal(Q.offers.length, 3); });
test('a vault is won when everybody in it has fallen, and the Prior ends his fight when he falls', () => {
  const v = new Fight({ seed: 4, goal: 'slay', pack: ['skel', 'skel'] }); assert.ok(Object.values(v.props).includes('chest')); assert.ok(!v.forecast(v.heroes[0], 'seal', v.bell.x, v.bell.y).ok); for (const e of [...v.foes]) v.hurt(e, 99); assert.equal(v.over, 'won');
  const p = new Fight({ seed: 4, goal: 'prior', pack: ['prior', 'skel'] }), b = p.foes.find(e => e.boss); p.hurt(p.foes.find(e => !e.boss), 99); assert.equal(p.over, null); p.foeTurn(b); assert.ok(p.doom.tiles.length, 'the floor is marked a turn before it bursts'); assert.ok(p.snap().doom); p.hurt(b, 999); assert.equal(p.over, 'won');
});
test('improvements and finds add up in the name and in the fight', () => {
  const R = Run.newRun(3); assert.equal(Run.called(R, 'brannoc', 'w'), 'Long Sword'); Run.improve(R, 'brannoc', 'w'); assert.equal(Run.called(R, 'brannoc', 'w'), 'Long Sword +1'); R.gear.push('sword2'); assert.equal(Run.called(R, 'brannoc', 'w'), 'Long Sword +3'); Run.improve(R, 'corvin', 'w'); Run.go(R, Run.ways(R)[0]); const f = Run.battle(R), b = f.heroes.find(h => h.kind === 'brannoc'), c = f.heroes.find(h => h.kind === 'corvin'); assert.deepEqual([b.hit, b.plus], [3, 3]); assert.equal(f.save(f.foes[0], c), f.foes[0].sv - 5);
});
test('a lost fight can be tried again unless the run is grim, and a broken save is refused', () => {
  const R = Run.newRun(3); Run.go(R, Run.ways(R)[0]); const hp = { ...R.hp }; Run.lose(R); assert.ok(Run.again(R)); assert.equal(R.stage, 'prep'); assert.deepEqual(R.hp, hp); const G = Run.newRun(3, true); Run.go(G, Run.ways(G)[0]); Run.lose(G); assert.ok(!Run.again(G)); assert.equal(Run.load('{'), null); assert.equal(Run.load('{"v":9}'), null); assert.equal(Run.load(null), null);
});
test('every choice met on the way does something and can be read', () => { for (const [id, T] of Object.entries(Run.TALES)) T.o.forEach((o, i) => { for (const luck of [0, 1]) { const R = Run.newRun(5); R.stage = 'event'; R.tale = { id, said: null }; R.gold = 100; R.s = luck ? 77 : 1234; assert.ok(Run.choose(R, i), `${id} ${i}`); assert.ok(R.tale.said.length > 20 && !R.tale.said.includes('undefined')); } }); });
