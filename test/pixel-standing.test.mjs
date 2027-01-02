// What Vessen thinks of the party: what counts, what it changes, and the two scenes in which the party can own up to something.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Saga from '../pixel/saga.js';
import * as Market from '../pixel/market.js';
import { makeMember, rollFor } from '../pixel/party.js';
import { rng } from '../pixel/rules.js';
import { TALK, EVENTS, optionsOf, talkOf, textOf, endingPages } from '../pixel/story.js';
import { LIKED, WARY, opinion, standingOf } from '../pixel/standing.js';
import { remark } from '../pixel/notices.js';

const SEED = +(process.env.SEED || 5);
const game = (fame = 0, cls = 'thief') => {
  const S = Saga.newGame(SEED, makeMember({ name: 'Wren', cls, race: 'human', ab: rollFor(cls, 'human', rng(3)).ab }));
  Object.assign(S, { stage: 'town', gold: 900, fame });
  S.flags.welcome = 1;
  return S;
};
/** Goes through a conversation by the beginnings of its answers. A die shows 19, or 2 if `luck` is false. Returns what was last told below the words. */
function talk(S, id, says, luck = true) {
  Market.openTalk(S, talkOf(id));
  let gains = [];
  for (const s of says) {
    const o = optionsOf(talkOf(id).nodes[S.talk.node], S).find(q => q.n.startsWith(s));
    assert.ok(o?.live, `${id}: ${s}`);
    assert.ok(Market.answer(S, o, () => (luck ? 0.05 : 0.94)));
    gains = S.talk?.gains || [];
    if (S.talk?.said) Market.goOn(S);
  }
  return gains;
}
const lineOf = L => L.find(t => t.startsWith('Vessen'));

test('kind and cruel answers count, whether or not the roll succeeds, and a line says so in a place where it can be read', () => {
  for (const luck of [true, false]) {
    const S = game();
    assert.equal(lineOf(talk(S, 'poorbox', ['Wren picks'], luck)), 'Vessen will think worse of you.');
    assert.equal(S.fame, -2);
    assert.equal(lineOf(talk(S, 'search', ['Attack'], luck)), 'Vessen does not trust you any more.');
    assert.equal(S.fame, -5);
  }
  const S = game(3);
  assert.equal(lineOf(talk(S, 'poorbox', ['Put 10', 'Go on'])), 'Vessen trusts you now.');
  // Three lines have room below what comes of an answer, and one below the next words.
  for (const [id, T] of Object.entries({ ...TALK, ...EVENTS }))
    for (const N of Object.values(T.nodes))
      for (const o of N.o)
        for (const end of [o.ok, o.bad])
          if (end?.fx?.fame) {
            const q = game(0, 'fighter');
            q.party[0].hp = 9;
            q.talk = { id, node: 'a', said: null };
            Market.answer(q, { o, live: true, who: q.party[0] }, () => (end === o.ok ? 0.05 : 0.94));
            const L = Market.sumUp(q.talk.gains, q.talk.said);
            assert.ok(
              L.slice(0, 3).some(t => t.startsWith('Vessen')),
              `${id}: ${L}`,
            );
          }
});

test('the same promise counts once', () => {
  const S = game();
  Saga.apply(S, { flag: 'kind', fame: 2 });
  Saga.apply(S, { flag: 'kind', fame: 2 });
  assert.equal(S.fame, 2);
});

test('a game from before, without the number, is in the middle', () => {
  const S = game();
  delete S.fame;
  assert.equal(standingOf(S), 0);
  assert.equal(Market.potionCost(S), Market.POTION);
  assert.equal(opinion(S), 'Vessen has not made up its mind about us.');
});

test('Pell asks less or more, pays the same, and never less than he asks', () => {
  const [mid, up, down] = [0, LIKED, WARY].map(f => game(f)),
    id = 'steady';
  up.stock = [id];
  assert.deepEqual([mid, up, down].map(Market.potionCost), [25, 23, 28]);
  assert.ok(Market.askedFor(up, id) < Market.askedFor(mid, id) && Market.askedFor(mid, id) < Market.askedFor(down, id));
  assert.ok(Market.worthOf(id) < Market.askedFor(up, id));
  const gold = up.gold,
    cost = Market.askedFor(up, id);
  assert.ok(Market.buy(up, id, 'm1'));
  assert.equal(up.gold, gold - cost);
  assert.ok(Market.undo(up));
  assert.equal(up.gold, gold);
});

test('the inn asks less or more, takes paladins and clerics most to heart, and always gives back what was paid', () => {
  for (const fame of [LIKED, WARY]) {
    const S = game(fame);
    for (const m of [...S.recruits]) {
      const fee = m.fee,
        asks = Market.askingOf(S, m),
        gold = (S.gold = 900);
      assert.ok(fame > 0 ? asks <= fee : asks >= fee, `${m.cls}: ${fee} to ${asks}`);
      if (fame < 0 && m.cls === 'cleric') assert.ok(asks >= fee * 1.15);
      assert.ok(Market.hire(S, m.id));
      assert.equal(S.gold, gold - asks);
      assert.ok(Market.dismiss(S, m.id));
      assert.equal(S.gold, gold);
      assert.equal(
        Market.askingOf(
          S,
          S.recruits.find(q => q.id === m.id),
        ),
        asks,
        'it does not add up',
      );
    }
  }
  for (const fame of [LIKED, WARY]) assert.equal(Market.askingOf(game(fame), { cls: 'cleric', fee: 0 }), 0, 'an old companion is free');
  const S = game(WARY);
  S.gold = 0;
  assert.ok(
    S.recruits.some(m => !Market.whyHire(S, m.id)),
    'nobody is left without help',
  );
});

test('people in town and in the street show what they think, and so do the journal and the last pages', () => {
  for (const [fame, k] of [
    [LIKED, 'liked'],
    [WARY, 'wary'],
  ]) {
    const S = game(fame);
    for (const [id, T] of Object.entries(TALK)) {
      if (id === 'ysolde') continue;
      assert.equal(T[k].length, 2, id);
      // Odile asks what the party knows until she has an answer.
      talk(S, id, id === 'odile' ? ['Only what was in your letter'] : []);
      S.talk = null;
      Market.openTalk(S, T);
      assert.equal(textOf(T.nodes.a, S), T[k][0].replace('{hero}', 'Wren'), id);
      S.talk = null;
    }
    for (const who of ['villager', 'watchman']) {
      const L = [0, 1, 2, 3].map(i => remark(S, who, i));
      assert.equal(new Set(L).size, 4);
      assert.equal(L[0].includes('Wren'), fame > 0);
    }
    S.flags.end_home = 1;
    const usual = endingPages({ ...S, fame: 0 });
    assert.equal(endingPages(S).length, usual.length + 1);
  }
  assert.equal(opinion(game(LIKED)), 'Vessen trusts us.');
  assert.equal(opinion(game(WARY)), 'Vessen does not trust us.');
});

test('whoever took the ring from Tam is asked about it by Edda, and is given the same for the truth and for a lie', () => {
  for (const [says, fame] of [
    [['We took it', 'We are sorry'], 1],
    [['He gave it', 'Good night'], -1],
  ]) {
    const S = game();
    talk(S, 'tam', ['Wren slips']);
    assert.equal(S.fame, 0);
    talk(S, 'edda', ['Give her the ring', 'Yes.', ...says]);
    assert.equal(S.fame, fame);
    assert.ok(S.flags.ringback);
  }
  const S = game(0, 'fighter');
  talk(S, 'tam', ['Wren picks up']);
  talk(S, 'edda', ['Give her the ring', 'Yes.', 'Good night']);
  assert.equal(S.fame, 1, 'nobody else is asked');
});

test("the soldiers' purse can be handed over or kept, and only whoever has found it is asked", () => {
  for (const [says, fame, gold] of [
    ['They left', 1, 900],
    ['Say nothing', -1, 920],
  ]) {
    const S = game();
    talk(S, 'soldiers', ['Take the letters']);
    talk(S, 'odile', ['We found your soldiers', says]);
    assert.equal(S.fame, fame);
    assert.equal(S.gold, gold);
  }
  const S = game(0, 'fighter');
  talk(S, 'soldiers', ['Wren takes the letters and the']);
  talk(S, 'odile', ['We found your soldiers', 'They got further']);
  assert.equal(S.fame, 0);
});
