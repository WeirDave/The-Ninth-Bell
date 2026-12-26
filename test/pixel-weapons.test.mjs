// The ordinary weapons: who can have them, what each one does in a fight, and that older saves keep what they had.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Fight, ABIL, KIT, about, basicOf, diceOf, nameOf, rangeOf, rng } from '../pixel/rules.js';
import { WEAPONS, CHOICE, RARE, kitOf, armsOf, usual } from '../pixel/weapons.js';
import { WEAPON_ICON, HANDS } from '../pixel/art-weapons.js';
import { rowsFor, LOOKS, PAL_PEOPLE } from '../pixel/art-people.js';
import { PAL } from '../pixel/art.js';
import { TALENTS } from '../pixel/talents.js';
import { PAIRS, partsOf, isPair } from '../pixel/classes.js';
import { makeMember, rollFor, CLASSES, RACES } from '../pixel/party.js';
import * as Saga from '../pixel/saga.js';
import * as M from '../pixel/market.js';
import { play } from './pixel-bot.mjs';

const SEED = +(process.env.SEED || 3), ALL = Object.keys(CLASSES);
const each = f => { for (const c of ALL) for (const w of [...CHOICE[c], ...RARE[c]]) f(c, w); };
const mk = (cls, wep, id = 'm1') => makeMember({ id, name: 'Wren', cls, race: 'human', wep, ab: rollFor(cls, 'human', rng(SEED)).ab });
function fight(cls, wep) { const S = Saga.newGame(SEED, mk(cls, wep)); Saga.descend(S, 1); Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0); return Saga.battle(S); }
/** A fight with one enemy at a given distance on an empty, level floor. */
function duel(cls, wep, away = 1) {
  const F = fight(cls, wep), u = F.heroes[0]; F.props = {}; F.surf = {}; for (const r of F.h) r.fill(0);
  const t = F.foes[0]; for (const f of [...F.foes]) if (f !== t) { f.dead = 1; f.x = f.y = 0; }
  u.x = 4; u.y = 4; t.x = 4 + away; t.y = 4; t.hp = t.max = 500; t.ac = 10; u.acted = 0; F.bell && (F.bell = { x: 1, y: 1 });
  return { F, u, t };
}

test('every class arrives with what it always had, and can choose from everything that it may use', () => {
  assert.deepEqual(Object.fromEntries(ALL.map(c => [c, usual(c)])), { fighter: 'sword', paladin: 'sword', ranger: 'bow', cleric: 'mace', thief: 'bow', mage: 'staff', ...Object.fromEntries(PAIRS.map(c => [c, CHOICE[c][0]])) });
  for (const c of PAIRS) for (const w of CHOICE[c]) assert.ok(partsOf(c).includes('cleric') ? CHOICE.cleric.includes(w) : partsOf(c).some(h => CHOICE[h].includes(w)), `${c} ${w}`);
  for (const k of ['darts', 'dirk', 'sling', 'staff']) assert.ok(CHOICE.mage.includes(k)); for (const k of ['short', 'sword', 'broad', 'bow', 'knives']) assert.ok(CHOICE.thief.includes(k));
  assert.ok(!CHOICE.cleric.some(k => ['sword', 'broad', 'short', 'great', 'axe', 'spear', 'halberd', 'dirk', 'bow', 'longbow', 'crossbow', 'darts', 'knives'].includes(k)), 'only blunt weapons for a cleric');
  each((c, w) => { assert.ok(WEAPONS[w] && ABIL[w], w); const u = { cls: c, arms: armsOf(c, w) }; for (const k of kitOf(c, w)) assert.ok(ABIL[k], `${c} ${w} ${k}`); assert.equal(new Set(kitOf(c, w)).size, kitOf(c, w).length); assert.ok(diceOf(u, w)); });
  assert.deepEqual(KIT.fighter, ['sword', 'bash', 'challenge']); assert.deepEqual(KIT.thief, ['bow', 'dagger', 'hide']);
});

test('no two weapons of a class are the same, and none is better than another in everything', () => {
  for (const c of ALL) {
    const L = [...CHOICE[c], ...RARE[c]].map(k => ({ k, W: WEAPONS[k], h: Saga.handles(mk(c), k) })), good = ({ k, W, h }) => [h.mean / (W.cd ? 2 : 1), -h.thac0, -h.ac, h.mv, W.range || W.reach || 1, W.bones || 0, W.plated || 0, W.fells || 0, W.slows || 0, -(W.cd || 0), W.crowded || 0, k === 'knives' ? 1 : 0, W.throws || 0, W.keen || 0, W.snares || 0, W.holy || 0, h.side ? 1 : 0];
    for (const a of L) for (const b of L) if (a !== b && !(b.W.cost && !a.W.cost)) { const A = good(a), B = good(b); assert.ok(A.some((v, i) => v > B[i]), `${c}: ${b.k} beats ${a.k} in everything`); }
  }
});

test('a weapon has its own reach, and its own damage', () => {
  { const { F, u, t } = duel('fighter', 'spear', 2); assert.ok(F.forecast(u, 'spear', t.x, t.y).ok, 'two squares away'); F.props[[5, 4]] = 'pillar'; assert.ok(!F.forecast(u, 'spear', t.x, t.y).ok, 'not through a pillar'); }
  { const { F, u, t } = duel('fighter', 'sword', 2); assert.ok(!F.forecast(u, 'sword', t.x, t.y).ok); }
  { const { F, u, t } = duel('mage', 'darts', 5); assert.ok(F.forecast(u, 'darts', t.x, t.y).ok); t.x = 10; assert.ok(!F.forecast(u, 'darts', t.x, t.y).ok, 'darts do not fly six squares'); }
  assert.equal(rangeOf({ cls: 'ranger', arms: armsOf('ranger', 'longbow') }, 'pin'), 14);
  const u = (c, w) => ({ cls: c, arms: armsOf(c, w), plus: 2 }); assert.deepEqual(diceOf(u('fighter', 'great'), 'great'), [1, 10, 8]); assert.deepEqual(diceOf(u('mage', 'darts'), 'darts', null, true), [1, 4, 0], 'nothing improves a second dart');
  assert.deepEqual(diceOf(u('cleric', 'sling'), 'sling', { bones: 1 }), [1, 6, 5]);
});

test('the special things about weapons happen', () => {
  const many = (c, w, away, f) => { let n = 0; for (let i = 0; i < 60; i++) { const q = duel(c, w, away); q.F.s = q.F.s + i * 7919 >>> 0; q.F.use(q.u, w, q.t.x, q.t.y); n += f(q) ? 1 : 0; } return n; };
  const felled = many('fighter', 'hammer', 1, q => q.t.prone); assert.ok(felled > 2 && felled < 35, 'a hammer knocks some down: ' + felled);
  assert.ok(many('fighter', 'club', 1, q => q.t.chill) > 30, 'a club slows'); assert.equal(many('fighter', 'sword', 1, q => q.t.prone || q.t.chill), 0);
  assert.ok(many('mage', 'darts', 3, q => q.t.max - q.t.hp > 6) > 5, 'two darts do more than one could');
  const { F, u, t } = duel('fighter', 'crossbow', 3); assert.ok(F.use(u, 'crossbow', t.x, t.y)); assert.ok(u.cd.crossbow, 'a crossbow is loaded again'); assert.notEqual(basicOf(u), 'crossbow');
});

test('every action has words, for every class and weapon, before and after every talent', () => {
  each((c, w) => { const u = { name: 'Bartholomew', cls: c, arms: armsOf(c, w), plus: 3, tal: [] };
    for (const tal of [[], ...Object.keys(TALENTS).filter(t => TALENTS[t].says).map(t => [t])]) for (const k of kitOf(c, w)) { const s = about({ ...u, tal }, k); assert.ok(!/[{}]|undefined|NaN/.test(s), `${c} ${w} ${k}: ${s}`); assert.ok(nameOf(u, k)); } });
});

test('a weapon can be exchanged once, for nothing, before the first trip down', () => {
  const S = Saga.newGame(SEED, mk('thief')), [m] = S.party; S.stage = 'town'; m.plus.w = 1; const gold = S.gold;
  assert.ok(!M.trade(S, 'm1', 'great'), 'thieves do not use it'); assert.ok(!M.trade(S, 'm1', 'bow'), 'that is what it is'); assert.ok(M.trade(S, 'm1', 'short')); assert.equal(S.gold, gold);
  assert.equal(Saga.called(m, 'w'), 'Short Sword +1', 'the work of the smith stays'); assert.ok(!M.trade(S, 'm1', 'knives'), 'only once');
  const T = Saga.newGame(SEED, mk('mage')); Saga.descend(T, 1); Saga.toTown(T); assert.ok(!M.mayTrade(T.party[0])); assert.ok(!M.trade(T, 'm1', 'darts'));
  assert.equal(kitOf('thief', 'short')[0], 'dagger', 'and leads with the Backstab');
});

test('games from before there was a choice keep their weapons and cannot exchange them after a trip', () => {
  const S = Saga.newGame(SEED, mk('ranger')); Saga.descend(S, 1); Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0); const f = Saga.battle(S).toJSON();
  for (const u of f.units || f.heroes) delete u.arms; S.fight = f; S.stage = 'fight'; for (const m of S.party) { delete m.wep; delete m.trod; } for (const m of S.recruits) delete m.wep;
  const L = Saga.load(JSON.stringify(S)); assert.equal(L.party[0].wep, 'bow'); assert.ok(!M.mayTrade(L.party[0])); assert.ok(L.recruits.every(m => m.wep === usual(m.cls)));
  const F = Saga.battle(L); for (const k of F.heroes[0].bar) assert.ok(about(F.heroes[0], k)); play(F); assert.ok(F.over);
  const N = Saga.newGame(SEED, mk('mage')); delete N.party[0].wep; assert.ok(M.mayTrade(Saga.load(JSON.stringify(N)).party[0]), 'nobody has been down yet');
});

test('every weapon has a button, and can be seen in the hand of everybody who may use it', () => {
  for (const [k, s] of Object.entries(WEAPON_ICON)) { const R = s.split('/'); assert.equal(R.length, 13, k); assert.ok(R.every(r => r.length === 13), k); assert.ok([...s].every(c => './'.includes(c) || PAL[c]), k); }
  for (const c of ALL) LOOKS[c].forEach((l, i) => { for (const race of Object.keys(RACES)) { if (isPair(c) && !RACES[race].classes.includes(c)) continue; const usualRows = rowsFor(c, i, race).join('\n'), seen = new Set();
    for (const w of [...CHOICE[c], ...RARE[c]]) { const R = rowsFor(c, i, race, w); assert.ok(R.every(r => r.trimEnd().length <= (race === 'dwarf' ? 20 : 18)), `${c} ${race} ${w}`); assert.ok([...R.join('')].every(q => q === '.' || q === ' ' || PAL_PEOPLE[q] || PAL[q] || l.pal?.[q])); seen.add(R.join('\n')); }
    assert.ok(seen.size >= CHOICE[c].length + RARE[c].length - 3, `${c} ${race} ${l.spr}: ${seen.size} pictures`); assert.equal(rowsFor(c, i, race, usual(c)).join('\n'), usualRows); } });
});

test('a picture never keeps the weapon it was drawn with when somebody carries another, not even the usual one of their class', () => {
  for (const c of ALL) LOOKS[c].forEach((l, i) => { const H = HANDS[l.spr];
    for (const w of [null, ...CHOICE[c]]) { const R = rowsFor(c, i, 'human', w); if ((w || usual(c)) === H.has) continue;
      assert.ok(R.some(r => /[1-6]/.test(r)), `${c} ${l.name}: no ${w || usual(c)}`);
      for (const [a, b, y0, y1, k] of H.cut) for (let y = y0; y <= y1; y++) for (let x = a; x <= b; x++) assert.ok(!k.includes(R[y]?.[x] || '.'), `${c} ${l.name} with ${w || usual(c)}: ${R[y]?.[x]} of the ${H.has} is left`); } });
  // Fighters arrive with a long sword, and half of their looks are drawn with an axe.
  const axe = LOOKS.fighter.findIndex(l => l.spr === 'axe'); assert.notDeepEqual(rowsFor('fighter', axe, 'gnome', 'sword'), rowsFor('fighter', axe, 'gnome', 'axe'));
  assert.deepEqual(rowsFor('fighter', axe, 'gnome', 'sword'), rowsFor('fighter', axe, 'gnome'));
});

test('the special things about the rarer weapons happen', () => {
  const many = (c, w, away, f) => { let n = 0; for (let i = 0; i < 120; i++) { const q = duel(c, w, away); q.F.s = q.F.s + i * 7919 >>> 0; q.F.use(q.u, w, q.t.x, q.t.y); n += f(q) ? 1 : 0; } return n; };
  const lost = q => q.t.max - q.t.hp; { const { u } = duel('fighter', 'scimitar'), [n, d, p] = diceOf(u, 'scimitar'), n2 = many('fighter', 'scimitar', 1, q => lost(q) > n * d + p); assert.ok(n2 > 0 && n2 < 40, 'double damage now and then: ' + n2); }
  assert.ok(many('thief', 'whip', 2, q => q.t.stuck) > 20, 'a whip holds'); assert.ok(many('mage', 'blowgun', 4, q => q.t.undead && q.t.holy === 3) > 40, 'holy water burns the undead');
  { const { F, u, t } = duel('fighter', 'pike', 3); assert.ok(F.forecast(u, 'pike', t.x, t.y).ok, 'three squares away'); t.x++; assert.ok(!F.forecast(u, 'pike', t.x, t.y).ok); assert.match(about(u, 'pike'), /within 3 squares/); }
});

test('Bastien sells rarer weapons for gold, a few at a time, and others after every trip', () => {
  assert.ok(!RARE.cleric.some(k => ['bastard', 'scimitar', 'trident', 'pike', 'whip', 'stiletto', 'composite', 'handbow', 'javelins', 'blowgun'].includes(k)));
  const seen = new Set(); for (let v = 0; v < 60; v++) { const L = M.rarities({ seed: SEED, visit: v }); assert.ok(L.length <= 7); assert.deepEqual(L, M.rarities({ seed: SEED, visit: v })); for (const k of L) seen.add(k); for (const c of ALL) assert.ok(L.filter(k => RARE[c].includes(k)).length >= 2, `${c} ${v}`); }
  assert.equal(seen.size, Object.values(WEAPONS).filter(w => w.cost).length, 'every one turns up');
  const S = Saga.newGame(SEED, mk('mage')), [m] = S.party; Saga.descend(S, 1); Saga.toTown(S); M.settle(S); m.plus.w = 2; const [k] = M.raritiesFor(S, m), cost = WEAPONS[k].cost, not = Object.keys(WEAPONS).find(q => WEAPONS[q].cost && !M.rarities(S).includes(q));
  S.gold = cost - 1; assert.ok(!M.buyWeapon(S, 'm1', k), 'too dear'); S.gold = 500; assert.ok(!M.buyWeapon(S, 'm1', 'sling'), 'not one of them'); assert.ok(!not || !M.buyWeapon(S, 'm1', not), 'he does not have it'); assert.ok(!M.trade(S, 'm1', k), 'never for nothing');
  assert.ok(M.buyWeapon(S, 'm1', k), 'on any visit'); assert.equal(S.gold, 500 - cost); assert.equal(m.wep, k); assert.equal(Saga.called(m, 'w'), WEAPONS[k].n + ' +2'); assert.ok(!M.buyWeapon(S, 'm1', k), 'not twice');
  assert.equal(Saga.load(JSON.stringify(S)).party[0].wep, k); m.hp = 0; assert.ok(!M.buyWeapon(S, 'm1', M.raritiesFor(S, m)[0]));
});

test('the holy water on a dart burns the undead for three rounds, and does nothing to the living', () => {
  for (const undead of [1, 0]) {
    const { F, u, t } = duel('mage', 'blowgun', 4); t.undead = undead; t.mend = 0; F.pct = () => true; F.d20 = () => 15; assert.ok(F.use(u, 'blowgun', t.x, t.y)); assert.equal(!!t.holy, !!undead); assert.equal(F.tags(t).includes('Scalded'), !!undead);
    const hp = t.hp; for (let i = 0; i < 5; i++) F.foeTurn(t); assert.equal(hp - t.hp, undead ? 12 : 0);
  }
});
