// Parties made for the tests, and whole games played by them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SPELLBOOK, PRAYERBOOK, openTo } from '../../pixel/rules.js';
import * as Saga from '../../pixel/saga.js';
import * as Market from '../../pixel/market.js';
import { finder, gain } from '../../pixel/goods.js';
import * as Thief from '../../pixel/thief.js';
import * as Skills from '../../pixel/skills.js';
import { score, TOP } from '../../pixel/locks.js';
import { makeMember, rollFor, CLASSES, RACES } from '../../pixel/party.js';
import { isA } from '../../pixel/classes.js';
import { optionsOf, talkOf, endingOf, ENDINGS } from '../../pixel/story.js';
import { wish } from '../../pixel/tales.js';
import { TREE } from '../../pixel/talents.js';
import { play } from '../pixel-bot.mjs';

/** A code that fits everything the guesses so far have told, as a careful player would choose it. */
export function guessFor({ code, log }) {
  const n = code.length;
  if (!log.length) return Array.from({ length: n }, (_, i) => 1 + (i >> 1));
  for (let k = 0; k < TOP ** n; k++) {
    const g = Array.from({ length: n }, (_, i) => 1 + (Math.floor(k / TOP ** i) % TOP));
    if (
      log.every(q => {
        const a = score(g, q.guess),
          b = score(code, q.guess);
        return a.right === b.right && a.wrongPlace === b.wrongPlace;
      })
    )
      return g;
  }
}
export const SEED = Number(process.env.SEED || 1),
  ALL = Object.keys(CLASSES);
export const rnd = s => () => {
  s = (s + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Humans, unless they cannot be of the class. */
export const person = (cls, r, id = 'm1') => {
  const race = Object.keys(RACES).find(k => RACES[k].classes.includes(cls));
  return makeMember({ id, name: cls + id, cls, race, look: 0, ab: rollFor(cls, race, r).ab });
};
/** A new game whose party has exactly these classes, and has the gold from Odile's letter and two potions. */
export function game(seed, classes, gold = 0) {
  const r = rnd(seed),
    S = Saga.newGame(seed, person(classes[0], r));
  S.party.push(...classes.slice(1).map((c, i) => ({ ...person(c, r, 'x' + i) })));
  for (const m of S.party) m.hp = Saga.maxOf(m);
  S.flags.welcome = 1;
  S.gold = 160 + gold;
  gain(S, 'potion', 2);
  S.stage = 'town';
  return S;
}
/** Does what can be done about a find: disarms a trap, picks a lock with whatever fits, and breaks one that has jammed or that nobody can pick. */
function work(S) {
  const t = Thief.subject(S);
  if (S.talk.said) {
    Thief.leaveIt(S);
    return;
  }
  if (S.stage === 'found') {
    assert.ok(t.k === 'trap' ? Thief.disarm(S) : t.lock ? Thief.toLock(S) : Thief.openDoor(S));
    return;
  }
  if (!Thief.thiefOf(S) || !t.lock.left) assert.ok(Thief.force(S));
  else assert.ok(Thief.pick(S, guessFor(t.lock)));
}
/** What the party would have found before it comes to a thing on foot: one roll for each of the last squares. */
export const lookFor = (S, t, r) => {
  for (let i = 0; i < 4 && !t.found; i++) Thief.search(S, [t.id]);
  settle(S, r);
};
/** Chooses whatever is still to be chosen, because nobody goes on without. */
const fill = S => {
  for (const m of Saga.lackingOf(S)) {
    const [a, b] = Saga.openFor(m);
    for (let i = 0; i < a; i++) m.spells.push('missile');
    for (let i = 0; i < b; i++) (m.prayers ||= []).push('cure');
  }
};
export const settle = (S, r) => {
  for (let i = 0; i < 60 && ['talk', 'note', 'spells', 'found', 'lock'].includes(S.stage); i++) {
    if (S.stage === 'found' || S.stage === 'lock') {
      work(S);
      continue;
    }
    if (S.stage === 'spells') {
      fill(S);
      Saga.wake(S);
      continue;
    }
    if (S.stage === 'note' || !S.talk) {
      Saga.goOn(S, 'walk');
      continue;
    }
    if (S.talk.said !== null) {
      Market.goOn(S);
      continue;
    }
    const O = optionsOf(talkOf(S.talk.id).nodes[S.talk.node], S).filter(q => q.live);
    assert.ok(O.length, S.talk.id + ' has no way out');
    Market.answer(S, O[Math.floor(r() * O.length)]);
  }
};
/** Hears whoever has something to say about themselves, for as long as anybody does. */
export function hear(S, r) {
  for (let i = 0, w; (w = wish(S)) && i < 9; i++) {
    assert.ok(Saga.speak(S, w.id));
    const at = S.depth ? 'walk' : 'town';
    for (let n = 0; S.talk && n < 20; n++)
      if (S.talk.said !== null) Market.goOn(S);
      else {
        const O = optionsOf(talkOf(S.talk.id).nodes[S.talk.node], S).filter(q => q.live);
        Market.answer(S, O[Math.floor(r() * O.length)]);
      }
    Saga.goOn(S, at);
    assert.equal(S.stage, at);
  }
}
/** Everybody puts on what is better than what they wear, first handing it to whoever it helps. The game itself never does that. */
export function dress(S) {
  for (let n = 0; n < 60; n++) {
    let done = true;
    for (const m of S.party)
      for (const [i, k] of Saga.packOf(m).entries()) {
        const to = !k.k && [m, ...S.party].find(q => Saga.lifts(q, k) && !Market.whyWear(k, q));
        if (!to) continue;
        const at = to === m ? i : Saga.packOf(to).length;
        if (to !== m) assert.ok(Market.handOver(S, m.id, i, to.id));
        assert.ok(Market.equip(S, to.id, at));
        done = false;
        break;
      }
    if (done) return;
  }
  assert.fail('dressing never ends');
}
/** What helps nobody is sold. */
function clearOut(S) {
  for (const m of S.party)
    for (let i = Saga.packOf(m).length - 1; i >= 0; i--) {
      const k = m.pack[i];
      if (k.k || !S.party.some(q => Saga.lifts(q, k))) assert.ok(Market.sell(S, m.id, i));
    }
}
export function town(S) {
  dress(S);
  clearOut(S);
  Market.settle(S);
  Market.tend(S);
  if (Saga.sleep(S) && S.stage === 'spells') {
    fill(S);
    Saga.wake(S);
  }
  if (S.gold >= Market.healAllCost(S)) Market.healAll(S);
  while (S.gold >= 100 && S.potions < 5) Market.buyPotion(S, finder(S).id);
  for (const s of ['w', 'a', 'w', 'a']) for (const m of S.party) if (S.gold > 100) Market.forge(S, m.id, s);
  if (S.gold >= 400) Market.buyCamp(S, S.party[0].id);
}
/** One game of the two is played with the first spells and prayers, and the other with the newer ones, as they open. */
function choose(m, newer) {
  const M = newer ? ['ice', 'acid', 'hands', 'orb', 'slow', 'charm', 'shield'] : ['missile', 'fireball', 'web', 'mirror', 'haste'],
    C = ['serious', 'cure', 'hold', 'prayer', 'command', 'protect'];
  if (isA(m, 'mage')) {
    m.spells = M.filter(k => openTo(SPELLBOOK, m.level).includes(k)).slice(0, Saga.slots(m));
    if (newer) m.cantrip = ['spark', 'rime', 'dazzle'][m.level % 3];
  }
  if (isA(m, 'cleric') && newer) m.prayers = C.filter(k => openTo(PRAYERBOOK, m.level).includes(k)).slice(0, Saga.praying(m));
}
/** Plays a whole game with a fixed order of walking: every thing, then every room, then down. */
export function campaign(seed, classes, tries = 8, tough) {
  const r = rnd(seed * 7 + 1),
    S = game(seed, classes, -110),
    log = { talked: 0, low: 0, fights: 0, lost: 0, chests: 0, hoards: 0, camps: 0, hard: {}, first: [] };
  if (tough !== undefined) S.tough = tough;
  for (let d = 1; d <= Saga.DEEPEST; d++) {
    town(S);
    hear(S, r);
    Saga.descend(S, d);
    const L = S.levels[d];
    for (const t of L.things.filter(q => !['up', 'down'].includes(q.k))) {
      if (t.behind && !L.things.find(q => q.id === t.behind).used) continue;
      lookFor(S, t, r);
      if (t.behind) log.hoards++;
      if (!t.used) Saga.meet(S, t.id);
      settle(S, r);
      // What lives in the cistern has come out. It is fought below, with the other rooms.
      if (S.stage === 'prep' && t.event === 'cistern') Saga.stepBack(S);
      assert.equal(S.stage, 'walk', t.k);
    }
    for (const R of [...L.rooms].sort((a, b) => (a.kind === 'boss') - (b.kind === 'boss'))) {
      if (R.cleared) continue;
      if (S.camps && (Saga.wearyOf(S).length > 1 || Saga.shortOf(S).length)) {
        assert.ok(Saga.pitch(S));
        assert.ok(Saga.camp(S));
        settle(S, r);
        assert.equal(S.stage, 'walk');
        log.camps++;
      }
      if (S.party.reduce((n, m) => n + m.hp / Saga.maxOf(m), 0) < S.party.length * 0.6) {
        Saga.toTown(S);
        town(S);
        Saga.descend(S, d);
      }
      assert.ok(Skills.stopAt(S, R.id, 0));
      if (r() < 0.5) {
        for (let i = 0; S.stage === 'skills' && Skills.canTry(S); i++) {
          assert.ok(i < 9);
          const O = Skills.optionsAt(S).filter(o => !o.why);
          assert.ok(Skills.attempt(S, O[Math.floor(r() * O.length)].k));
          assert.ok(Skills.leaveResult(S));
        }
        if (R.cleared) {
          log.talked++;
          assert.equal(S.stage, 'walk');
          continue;
        }
      }
      if (S.stage === 'skills') {
        assert.ok(Skills.goIn(S));
      }
      settle(S, r);
      assert.equal(S.stage, 'prep');
      dress(S);
      for (const m of S.party) choose(m, seed % 2);
      for (let t = 0; ; t++) {
        S.stage = 'fight';
        log.low += Saga.shortOf(S).length;
        const F = Saga.battle(S);
        play(F);
        log.fights++;
        if (!t) log.first.push([d, R.kind === 'boss', F.over === 'won']);
        if (F.over === 'won') {
          Saga.won(S, F);
          break;
        }
        log.lost++;
        log.hard[d] = (log.hard[d] || 0) + 1;
        Saga.lose(S);
        if (t >= tries) return { S, log, end: d };
        // Beaten: home, bandages, whatever healing the gold buys, and back to the same room.
        assert.ok(Saga.carried(S));
        town(S);
        Saga.descend(S, d);
        Saga.meetRoom(S, R.id, 0);
        settle(S, r);
        assert.equal(S.stage, 'prep');
      }
      // Whoever plays takes what helps somebody, if there is such a thing.
      const best = S.offers.findIndex(o => o.k === 'plus' || (o.k === 'find' && S.party.some(m => Saga.lifts(m, o.id))));
      Saga.take(S, Math.max(0, best));
      settle(S, r);
      for (const t of L.things.filter(q => q.room === R.id && !q.used)) {
        Saga.meet(S, t.id, true);
        settle(S, r);
        assert.ok(t.used, 'the chest of a vault can always be opened');
        log.chests++;
      }
      hear(S, r);
      for (const t of L.things.filter(q => /:place$/.test(q.event) && !q.used)) {
        Saga.meet(S, t.id);
        settle(S, r);
      }
      for (const m of S.party) for (const t of TREE[m.cls].flat()) if (r() < 0.7) Saga.learn(S, m.id, t);
    }
    if (d === 6) {
      while (S.stage === 'walk') {
        Saga.meet(S, 'girl');
        settle(S, r);
      }
      return { S, log, end: 7 };
    }
    Saga.toTown(S);
  }
}
/** Each party plays two games. The parties are divided between three test files, because one file uses only one processor. */
export const playGames = part =>
  test(`whole games can be finished by any party, and reach an ending, part ${part} of 3`, t => {
    const P = [
        ['mage', 'fighter', 'thief', 'cleric'],
        ['fighter', 'fighter', 'mage', 'thief'],
        ['thief', 'thief', 'thief', 'thief'],
        ['paladin', 'ranger', 'cleric', 'mage'],
        ['fighter', 'thief', 'cleric'],
        ['ranger', 'ranger', 'paladin', 'cleric'],
        ['fighter+mage', 'fighter+thief', 'cleric+mage', 'ranger+cleric'],
        ['fighter+cleric', 'thief+mage', 'ranger+mage', 'cleric+thief'],
        ['fighter', 'cleric+thief', 'fighter+mage', 'mage'],
      ],
      ends = {};
    for (const [i, p] of P.entries()) {
      if (i % 3 !== part - 1) continue;
      const N = 2,
        out = Array.from({ length: N }, (_, k) => campaign(SEED * 100 + i * 10 + k, p)),
        done = out.filter(o => o.end === 7),
        sum = k => out.reduce((n, o) => n + (typeof k === 'function' ? k(o) : o.log[k]), 0),
        hard = {};
      for (const o of out) {
        for (const d in o.log.hard) hard[d] = (hard[d] || 0) + o.log.hard[d];
      }
      for (const o of done) {
        const e = endingOf(o.S);
        assert.ok(ENDINGS[e]);
        ends[e] = (ends[e] || 0) + 1;
        assert.ok(Saga.load(JSON.stringify(o.S)));
      }
      t.diagnostic(
        `${p.join(' ')}: finished ${done.length} of ${N}, ${sum('fights')} fights, ${sum('lost')} lost, ${sum('talked')} rooms talked round, ${sum('low')} times low on shots, ${sum('chests')} chests, ${sum('hoards')} behind hidden doors, ${sum('camps')} camps, by level ${JSON.stringify(hard)}, levels ${done.map(o => o.S.party[0].level)}, gold ${done.map(o => o.S.gold)}`,
      );
    }
    t.diagnostic('endings ' + JSON.stringify(ends));
    assert.ok(Object.values(ends).reduce((n, k) => n + k, 0) >= 5, 'most games can be finished');
  });
