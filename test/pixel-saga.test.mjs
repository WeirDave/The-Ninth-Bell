import test from 'node:test'; import assert from 'node:assert/strict';
import { Fight, ABIL, GEAR, KIT, SPELLBOOK } from '../pixel/rules.js';
import * as Saga from '../pixel/saga.js';
import * as Market from '../pixel/market.js';
import { makeMember, rollFor, CLASSES, RACES, wears } from '../pixel/party.js';
import { PAIRS, isPair, partsOf, isA } from '../pixel/classes.js';
import { optionsOf, talkOf, endingOf, ENDINGS } from '../pixel/story.js';
import { TREE } from '../pixel/talents.js';
import { play } from './pixel-bot.mjs';

const SEED = Number(process.env.SEED || 1), ALL = Object.keys(CLASSES);
const rnd = s => () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Humans, unless they cannot be of the class. */
const person = (cls, r, id = 'm1') => { const race = Object.keys(RACES).find(k => RACES[k].classes.includes(cls)); return makeMember({ id, name: cls + id, cls, race, look: 0, ab: rollFor(cls, race, r).ab }); };
/** A new game whose party has exactly these classes. */
function game(seed, classes, gold = 0) {
  const r = rnd(seed), S = Saga.newGame(seed, person(classes[0], r)); S.party.push(...classes.slice(1).map((c, i) => ({ ...person(c, r, 'x' + i) })));
  for (const m of S.party) m.hp = Saga.maxOf(m); S.gold += gold; S.stage = 'town'; return S;
}
const settle = (S, r) => {
  for (let i = 0; i < 60 && ['talk', 'note', 'camp'].includes(S.stage); i++) {
    if (S.stage === 'camp') { Saga.camp(S, 'rest'); continue; } if (S.stage === 'note' || !S.talk) { Saga.goOn(S, 'walk'); continue; }
    if (S.talk.said !== null) { Market.goOn(S); continue; }
    const O = optionsOf(talkOf(S.talk.id).nodes[S.talk.node], S).filter(q => q.live); assert.ok(O.length, S.talk.id + ' has no way out'); Market.answer(S, O[Math.floor(r() * O.length)]);
  }
};
function town(S) {
  Market.settle(S); Market.tend(S); if (S.gold >= Market.healAllCost(S)) Market.healAll(S); while (S.gold >= 100 && S.potions < 5) Market.buyPotion(S);
  for (const s of ['w', 'a', 'w', 'a']) for (const m of S.party) if (S.gold > 100) Market.forge(S, m.id, s);
}
/** Plays a whole game with a fixed order of walking: every thing, then every room, then down. */
function campaign(seed, classes, tries = 8) {
  const r = rnd(seed * 7 + 1), S = game(seed, classes, -110), log = { fights: 0, lost: 0, hard: {} };
  for (let d = 1; d <= Saga.DEEPEST; d++) {
    town(S);
    Saga.descend(S, d); const L = S.levels[d];
    for (const t of L.things.filter(q => !['up', 'down'].includes(q.k))) { Saga.meet(S, t.id); settle(S, r); assert.equal(S.stage, 'walk', t.k); }
    for (const R of [...L.rooms].sort((a, b) => (a.kind === 'boss') - (b.kind === 'boss'))) {
      if (R.cleared) continue; if (S.party.reduce((n, m) => n + m.hp / Saga.maxOf(m), 0) < S.party.length * .6) { Saga.toTown(S); town(S); Saga.descend(S, d); }
      Saga.meetRoom(S, R.id, 0); settle(S, r); assert.equal(S.stage, 'prep');
      for (const m of S.party) if (isA(m, 'mage')) m.spells = ['missile', 'fireball', 'web', 'mirror', 'haste'].filter(k => SPELLBOOK.includes(k)).slice(0, Saga.slots(m));
      for (let t = 0; ; t++) {
        S.stage = 'fight'; const F = Saga.battle(S); play(F); log.fights++; if (F.over === 'won') { Saga.won(S, F); break; }
        log.lost++; log.hard[d] = (log.hard[d] || 0) + 1; Saga.lose(S); if (t >= tries) return { S, log, end: d };
        // Beaten: home, bandages, whatever healing the gold buys, and back to the same room.
        assert.ok(Saga.carried(S)); town(S); Saga.descend(S, d); Saga.meetRoom(S, R.id, 0); settle(S, r); assert.equal(S.stage, 'prep');
      }
      Saga.take(S, 0); settle(S, r);
      for (const m of S.party) for (const t of TREE[m.cls].flat()) if (r() < .7) Saga.learn(S, m.id, t);
    }
    if (d === 6) { while (S.stage === 'walk') { Saga.meet(S, 'girl'); settle(S, r); } return { S, log, end: 7 }; }
    Saga.toTown(S);
  }
}

test('a level is made once, stays the same for its game, and is different in the next', () => {
  const S = game(SEED, ['mage']), A = JSON.stringify(Saga.levelAt(S, 1)); assert.equal(JSON.stringify(Saga.levelAt(S, 1)), A);
  const T = Saga.load(JSON.stringify(S)); assert.equal(JSON.stringify(Saga.levelAt(T, 1)), A); assert.notEqual(JSON.stringify(Saga.levelAt(game(SEED + 1, ['mage']), 1).cells), JSON.stringify(S.levels[1].cells));
});
test('the fight takes place in the room that was walked into', () => {
  for (let i = 0; i < 20; i++) {
    const S = game(SEED + i, ['fighter', 'ranger', 'paladin', 'thief']); Saga.descend(S, 1 + i % 6); const L = S.levels[S.depth];
    for (const R of L.rooms.filter(q => q.pack.length)) for (let d = 0; d < R.doors.length; d++) {
      Saga.meetRoom(S, R.id, d); const F = Saga.battle(S); assert.deepEqual(F.h, R.floor.h); assert.deepEqual(F.props, R.floor.props); assert.equal(F.foes.length, R.pack.length); assert.equal(F.heroes.length, 4);
      const at = F.units.map(u => u.x + ',' + u.y); assert.equal(new Set(at).size, at.length); assert.deepEqual(Saga.battle(S).units.map(u => [u.x, u.y]), F.units.map(u => [u.x, u.y])); S.stage = 'walk'; S.enc = null; S.talk = null;
    }
  }
});
test('every class can use everything on its bar', () => {
  for (const c of ALL) { const S = game(SEED, [c]); Saga.descend(S, 1); Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0); const [u] = Saga.battle(S).heroes; for (const k of KIT[c]) assert.ok(ABIL[k] && u.bar.includes(k), c + ' ' + k); }
});
test('four of one class can fight together, and are told apart', () => {
  const S = game(SEED, ['thief', 'thief', 'thief', 'thief']); Saga.descend(S, 1); Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0); const F = Saga.battle(S); assert.equal(new Set(F.heroes.map(h => h.kind)).size, 4); play(F); assert.ok(F.over);
  if (F.over === 'won') { Saga.won(S, F); for (const m of S.party) assert.equal(m.hp > 0, true); }
});
test('a fight that is saved halfway goes on the same', () => {
  const S = game(SEED, ['mage', 'fighter', 'cleric', 'ranger']); Saga.descend(S, 3); Saga.meetRoom(S, S.levels[3].rooms.find(q => q.pack.length).id, 0); const F = Saga.battle(S), T = Fight.from(JSON.parse(JSON.stringify(F.toJSON())));
  play(F); play(T); assert.equal(F.over, T.over); assert.equal(F.round, T.round);
});
test('finds are worn only by those who can use them', () => {
  for (const [k, G] of Object.entries(GEAR)) { assert.ok(G.cls?.length && G.cls.every(c => ALL.includes(c)), k); for (const c of ALL) assert.equal(Saga.canWear(person(c, rnd(3)), k), G.ac ? G.cls.includes(wears(c)) : partsOf(c).some(h => G.cls.includes(h)), `${c} ${k}`); }
  assert.equal(wears('fighter+mage'), 'mage'); assert.equal(wears('fighter+thief'), 'thief'); assert.equal(wears('fighter+cleric'), 'cleric');
});
test('running away, trying again and being carried home', () => {
  const S = game(SEED, ['fighter', 'cleric']); Saga.descend(S, 1); const R = S.levels[1].rooms.find(q => q.pack.length); Saga.meetRoom(S, R.id, 0); Saga.stepBack(S, { x: 1, y: 1, a: 0 }); assert.equal(S.stage, 'walk'); assert.equal(R.cleared, false);
  Saga.meetRoom(S, R.id, 0); S.stage = 'fight'; Saga.lose(S); assert.ok(Saga.again(S)); assert.equal(S.stage, 'prep'); S.stage = 'fight'; Saga.lose(S); S.gold = 81; assert.ok(Saga.carried(S)); assert.equal(S.stage, 'town'); assert.equal(S.gold, 40); assert.ok(Object.values(S.levels).some(L => L.rooms.some(r => r.worn === 1 && Saga.wornOf(r) < 1)), 'the enemies stay wounded'); assert.equal(Saga.wornOf({ worn: 9 }), .5); for (const m of S.party) assert.equal(m.hp, Saga.maxOf(m)); assert.equal(S.enc, null);
  S.grim = true; S.stage = 'lost'; assert.equal(Saga.again(S), false); assert.equal(Saga.carried(S), false);
});
test('a thing in the halls is used once, unless the party may come back to it', () => {
  const S = game(SEED, ['mage', 'thief']); Saga.descend(S, 1); const L = S.levels[1], c = L.things.find(t => t.k === 'chest'), g = S.gold; Saga.meet(S, c.id); assert.ok(S.gold > g); assert.equal(Saga.meet(S, c.id), false);
  const e = L.things.find(t => t.k === 'event'); Saga.meet(S, e.id); assert.equal(S.stage, 'talk'); settle(S, rnd(2)); assert.equal(S.stage, 'walk');
});
test('whole games can be finished by any party, and reach an ending', t => {
  const P = [['mage', 'fighter', 'thief', 'cleric'], ['fighter', 'fighter', 'mage', 'thief'], ['thief', 'thief', 'thief', 'thief'], ['paladin', 'ranger', 'cleric', 'mage'], ['fighter', 'thief', 'cleric'], ['ranger', 'ranger', 'paladin', 'cleric'],
    ['fighter+mage', 'fighter+thief', 'cleric+mage', 'ranger+cleric'], ['fighter+cleric', 'thief+mage', 'ranger+mage', 'cleric+thief'], ['fighter', 'cleric+thief', 'fighter+mage', 'mage']], ends = {};
  for (const [i, p] of P.entries()) {
    const N = 2, out = Array.from({ length: N }, (_, k) => campaign(SEED * 100 + i * 10 + k, p)), done = out.filter(o => o.end === 7), sum = k => out.reduce((n, o) => n + (typeof k === 'function' ? k(o) : o.log[k]), 0), hard = {};
    for (const o of out) { for (const d in o.log.hard) hard[d] = (hard[d] || 0) + o.log.hard[d]; } for (const o of done) { const e = endingOf(o.S); assert.ok(ENDINGS[e]); ends[e] = (ends[e] || 0) + 1; assert.ok(Saga.load(JSON.stringify(o.S))); }
    t.diagnostic(`${p.join(' ')}: finished ${done.length} of ${N}, ${sum('fights')} fights, ${sum('lost')} lost, by level ${JSON.stringify(hard)}, levels ${done.map(o => o.S.party[0].level)}, gold ${done.map(o => o.S.gold)}`);
  }
  t.diagnostic('endings ' + JSON.stringify(ends)); assert.ok(Object.values(ends).reduce((n, k) => n + k, 0) >= 15, 'most games can be finished');
});
test('the inn has a mage, a fighter, a thief and a cleric, a rarer class, and enough of the leader\'s own to fill the party with one class', () => {
  for (let i = 0; i < 30; i++) for (const c of ALL) { const L = Saga.newGame(SEED * 50 + i, person(c, rnd(i))).recruits.map(m => m.cls); for (const k of ['mage', 'fighter', 'thief', 'cleric']) assert.ok(L.includes(k)); assert.ok(L.some(k => ['paladin', 'ranger'].includes(k) && k !== c)); assert.ok(L.filter(k => k === c).length >= (['fighter', 'cleric', 'thief', 'mage'].includes(c) ? 3 : 2)); assert.ok(L.some(isPair)); assert.equal(L.length, 8); }
});
test('enemies do what is said about them', () => {
  const S = game(SEED, ['fighter', 'thief', 'cleric', 'mage']); Saga.descend(S, 1); Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
  const field = (...L) => { const F = Saga.battle(S); F.units = F.heroes; F.props = {}; F.surf = {}; F.h = F.h.map(r => r.map(() => 0)); F.heroes.forEach((h, i) => { h.x = 2; h.y = 1 + i * 2; }); const E = L.map(([k, x, y]) => F.foe(k, x, y)); F.take(); F.pct = () => true; return [F, ...E]; };
  { const [F, a] = field(['cinder', 3, 1], ['skel', 9, 9]), h = F.heroes[0], hp = h.hp; F.hurt(a, 5, 'fire'); assert.equal(a.hp, a.max); F.hurt(a, 99, 'hit'); assert.ok(a.dead); assert.ok(h.hp < hp, 'a Cinder bursts'); }
  { const [F, a] = field(['heap', 7, 5]); F.goal = 'slay'; F.hurt(a, 999, 'hit'); assert.equal(F.foes.filter(f => f.kind === 'skel').length, 2); assert.ok(!F.over, 'the pieces still have to be fought'); }
  { const [F, a] = field(['wight', 3, 1]); a.hp = 5; F.strike(a, F.heroes[0]); assert.ok(a.hp > 5); }
  { const [F, a] = field(['frost', 6, 1], ['skel', 9, 9]), h = F.heroes[0]; F.strike(a, h); assert.ok(h.chill); }
  { const [F, a] = field(['iron', 3, 1]), h = F.heroes[0]; F.strike(a, h); assert.equal(h.x, 1); }
  { const [F, a] = field(['skel', 3, 1], ['skel', 9, 9]), t = F.heroes[1], p = F.odds(a, t).p; F.foe('chorister', 4, 2); assert.equal(F.odds(a, t).p, Math.min(95, p + 10)); }
  { const [F, a] = field(['tallow', 9, 9]); a.hp = 5; F.foeTurn(a); assert.equal(a.hp, 12); a.hp = 5; a.x = 9; a.y = 9; F.hurt(a, 1, 'fire'); F.foeTurn(a); assert.equal(a.hp, 4); }
  { const [F, a] = field(['hound', 9, 5]); assert.ok(F.reach(a, a.mv).ok(5, 5)); }
});
test('paladins and rangers', () => {
  const S = game(SEED, ['paladin', 'ranger', 'mage']); Saga.descend(S, 1); Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0); const F = Saga.battle(S), [p, a] = F.heroes, e = F.foes[0];
  F.h = F.h.map(r => r.map(() => 0)); F.props = {}; p.x = 1; p.y = 1; a.x = 2; a.y = 1; F.heroes[2].x = 0; F.heroes[2].y = 9; e.x = 5; e.y = 1; F.foes.slice(1).forEach(f => { f.dead = true; });
  F.hurt(a, 999, 'hit'); assert.ok(a.down); assert.ok(F.use(p, 'lay', a.x, a.y)); assert.ok(!a.down && a.hp > 0); assert.ok(F.blocked(p, 'lay'));
  a.acted = false; const before = F.odds(p, e, 'sword').p; assert.ok(F.use(a, 'mark', e.x, e.y)); assert.equal(a.acted, false, 'marking takes no action'); assert.equal(F.odds(p, e, 'sword').p, Math.min(95, before + 10));
});
test('the bar of two classes holds both kits, in two rows, with everything that can be learned', () => {
  for (const c of PAIRS) for (let k = 0; k < 6; k++) {
    const S = game(SEED + k, [c]), m = S.party[0], [a, b] = partsOf(c); m.level = 8; m.points = 8; for (const row of TREE[c]) { for (const h of [a, b]) { const L = TREE[h][TREE[c].indexOf(row)]; for (const t of k % 2 ? L : [...L].reverse()) Saga.learn(S, m.id, t); } }
    m.spells = SPELLBOOK.slice(0, Saga.slots(m)); Saga.descend(S, 1); Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0); const F = Saga.battle(S), [u] = F.heroes;
    assert.equal(new Set(u.bar).size, u.bar.length, `${c}: ${u.bar}`); assert.ok(u.top <= 8 && u.bar.length - u.top <= 8 && u.bar.length <= 12, `${c}: ${u.bar}`);
    for (const q of [...KIT[c], ...m.spells, 'potion', 'ready']) assert.ok(u.bar.includes(q), `${c} ${q}`); for (const q of u.bar) assert.ok(ABIL[q], q);
    assert.deepEqual(Fight.from(JSON.parse(JSON.stringify(F.toJSON()))).heroes[0].bar, u.bar); play(F); assert.ok(F.over);
  }
});
test('somebody of two classes answers for both, and keeps everything in a saved game', () => {
  const S = game(SEED, ['fighter+thief', 'cleric+mage']), o = c => ({ need: { cls: c } });
  for (const [c, i] of [['fighter', 0], ['thief', 0], ['cleric', 1], ['mage', 1]]) assert.equal(Saga.actor(S, c), S.party[i], c); assert.equal(Saga.actor(S, 'ranger'), S.party[0]);
  Saga.descend(S, 1); const T = Saga.load(JSON.stringify(S)); T.party[1].lean = S.party[1].lean; assert.deepEqual(JSON.parse(JSON.stringify(T.party)), JSON.parse(JSON.stringify(S.party))); for (const m of T.party) { assert.ok(Saga.maxOf(m) > 0); for (const s of ['w', 'a']) assert.ok(Saga.called(m, s)); }
});
test('Firefinger goes by Intelligence in the hand of two classes, and the weapon does not', () => {
  const S = game(SEED, ['fighter+mage']), m = S.party[0]; m.ab = { str: 18, dex: 10, con: 10, int: 9, wis: 10, cha: 10 }; const f = () => { Saga.descend(S, 1); Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0); const F = Saga.battle(S), u = F.heroes[0]; S.stage = 'walk'; S.enc = null; S.talk = null; return [F.odds(u, F.foes[0], u.arms.lead).p, F.odds(u, F.foes[0], 'ember').p, u.arc.plus]; };
  const [w, e, n] = f(); m.ab.str = 10; m.ab.int = 18; const [w2, e2, n2] = f(); assert.ok(w > w2); assert.ok(e < e2); assert.ok(n < n2);
});
test('a spell taken more than once has one place on the bar, and its normal casts for each time', () => {
  for (const c of ['mage', 'cleric+mage']) {
    const S = game(SEED, [c]), [m] = S.party; m.talents = ['memory']; const n = Saga.slots(m), fight = () => { S.stage = 'prep'; return Saga.battle(S).heroes[0]; };
    Saga.descend(S, 1); Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
    m.spells = Array(n).fill('missile'); let u = fight(); assert.equal(u.bar.filter(k => k === 'missile').length, 1); assert.equal(u.uses.missile, 2 * n);
    S.next.casts = 1; assert.equal(fight().uses.missile, 2 * n + 1, 'a bonus counts once'); S.next.casts = 0;
    m.spells = ['fireball', 'missile', 'fireball']; u = fight(); assert.deepEqual([u.uses.fireball, u.uses.missile], [2, 2]); assert.equal(new Set(u.bar).size, u.bar.length);
    const T = Saga.load(JSON.stringify(S)); assert.deepEqual(T.party[0].spells, m.spells, 'a saved game keeps them');
  }
});
