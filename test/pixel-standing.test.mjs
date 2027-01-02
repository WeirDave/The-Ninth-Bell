// What Vessen thinks of the party: what counts, what it changes, and the two scenes in which the party can own up to something.
import test from 'node:test';
import assert from 'node:assert/strict';
import { greet } from './sim/greet.mjs';
import * as Saga from '../pixel/saga.js';
import * as Market from '../pixel/market.js';
import { makeMember, rollFor } from '../pixel/party.js';
import { rng } from '../pixel/rules.js';
import { TALK, EVENTS, deal, optionsOf, talkOf, textOf, endingPages } from '../pixel/story.js';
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
  // Whoever wants to ask something answers the greeting first.
  if (says.length && !optionsOf(talkOf(id).nodes[S.talk.node], S).some(q => q.n.startsWith(says[0]))) greet(S);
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
  const S = game(LIKED - 1);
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
    id = 'lantern';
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
    [['I took it', "I'm sorry"], 1],
    [['He gave it', 'Goodbye'], -1],
  ]) {
    const S = game();
    talk(S, 'tam', ['Wren steals']);
    assert.equal(S.fame, -2);
    talk(S, 'edda', ['Give her the ring', 'Yes.', ...says]);
    assert.equal(S.fame, fame - 2);
    assert.ok(S.flags.ringback);
  }
  const S = game(0, 'fighter');
  talk(S, 'tam', ['Wren picks up']);
  talk(S, 'edda', ['Give her the ring', 'Yes.', 'Goodbye']);
  assert.equal(S.fame, 1, 'nobody else is asked');
});

test("the soldiers' purse can be handed over or kept, and only whoever has found it is asked", () => {
  for (const [says, fame, gold] of [
    ['They left', 1, 900],
    ['Say nothing', -2, 920],
  ]) {
    const S = game();
    S.flags.odile = S.flags.welcome = 1;
    talk(S, 'soldiers', ['Take the letters']);
    talk(S, 'odile', ['I found your soldiers', says]);
    assert.equal(S.fame, fame);
    assert.equal(S.gold, gold);
  }
  const S = game(0, 'fighter');
  S.flags.odile = S.flags.welcome = 1;
  talk(S, 'soldiers', ['Wren takes the letters, and loots']);
  talk(S, 'odile', ['I found your soldiers', 'They got further']);
  assert.equal(S.fame, -1);
});

// Every answer that counts, with its size. The rule is at the top of pixel/standing.js.
const COUNTS = {
  odile: {
    "Keep half of it. You'll need seed in the spring.": 2,
    'They left a purse, to pay for their supper.': 1,
    'Say nothing about the purse that they left.': -2,
    'A sound door for every house: 250 gold.': 2,
    'Grain until the harvest: 350 gold.': 2,
    'A roof and a stove for the school: 500 gold.': 2,
  },
  pell: { '{who} reads the recipe over his shoulder': -1 },
  edda: { "I'm sorry, Edda.": 1, 'Goodbye, Edda.': -1 },
  shoe: { '{who} takes it, and steals a coin from the lining': -2, '{who} says a prayer for the owner': 1 },
  tam: {
    '{who} picks up a second spade': 1,
    '{who} steals the ring from his finger, unnoticed': -2,
    'Pull the ring off his hand by force.': -3,
    'Take the ring to Edda, in the churchyard.': 1,
  },
  poorbox: { '{who} picks the lock and steals the money': -2, '{who} breaks it open and steals the money': -2, 'Go on.': 1 },
  choir: {
    '{who} knows the line, and sings it': 1,
    '{who} reads it from the hymn book': 1,
    'Stand in the empty place and hum the line.': 1,
  },
  beds: { '{who} tells them a story': 1, '{who} tucks them in, one by one': 1, 'Go out on tiptoe.': 1 },
  coffin: {
    '{who} promises to see the boy home': 2,
    '{who} gets the boy out behind their backs': 2,
    "Tell his parents that it's past his bedtime.": 2,
  },
  bread: { '{who} helps him to knead the dough': 1, '{who} says grace over the loaves': 1 },
  porter: { "{who} claims somebody else's purse": -2, '{who} asks for a sword, to return it to its owner': 1 },
  bees: { '{who} tells the bees in the proper way': 1, '{who} robs the hives': -2, 'Tell the bees that their keeper has died.': 1 },
  copyist: { '{who} adds the missing word to the page': 1, 'Offer to take the spoons back.': 1, 'Steal the silver spoons.': -2 },
  sandals: { '{who} sneaks in to rob the sleeping monks': -2, '{who} mends the straps of the worst pair': 1 },
  snow: { '{who} finds a hat for the snowman': 1, '{who} casts a spell so that it never melts': 1, 'Wave goodbye and go on.': 1 },
  isaude: {
    '{who} takes the bones away quietly': 2,
    '{who} blesses her through the bars': 2,
    'It is. Brother Anselm has kept the lamp lit for you.': 2,
    'It is. You can go straight up to Brother Anselm.': 2,
  },
  odo: { '{who} hears his confession': 1, '"Compline, Brother Odo."': 1 },
  soldiers: { '{who} takes the letters, and loots the camp': -1 },
  skull: { '{who} tells him the total': 1, 'Turn him round.': 1 },
  book: { 'Undo the chain, and let it go.': 1 },
  legs: {
    '{who} gives each of them the right legs': 1,
    '{who} swaps the legs with one good pull': 1,
    'Suggest that they walk arm in arm.': 1,
  },
  candles: { '{who} helps him to choose': 1, '{who} makes a light for every skull by magic': 1, 'Light the first row for him.': 1 },
  mason: { '{who} finds another grave that needs a stone': 1 },
  walter: { '{who} looks for the skull of her husband': 1 },
  tobin: { '{who} makes the bellows work by itself': 2, '{who} leads him out by the drains': 2, 'Take over the bellows while he runs.': 2 },
  paymaster: {
    '{who} signs, and promises to tell the family': 1,
    'Pretend to be Col Pike, and take his wages.': -2,
    '{who} checks the sums in his ledger': 1,
  },
  scales: {
    '{who} steals some gold, and swaps in a brick': -2,
    '{who} blesses the people who gave the gold': 1,
    'Take it, and close the drawer.': 1,
  },
  prints: { '{who} walks beside them for a while': 1, 'Go on.': 1 },
  canary: { '{who} opens the cage and sets it free': 1 },
  journeyman: { '{who} tries it out and judges it': 1, "{who} says that he's passed, as a master would": 1, 'Go on.': -2 },
  stampers: { '{who} tells them that the shift is over': 1 },
  coats: { '{who} mends what the moths have done': 1, '{who} steals from the pockets': -2 },
  pails: {
    "{who} eats the brothers' dinner": -1,
    '{who} searches the pails for money to steal': -2,
    '{who} says grace for the two of them': 1,
  },
  tube: { '{who} tells them the way out': 1, '{who} opens the big valve to drain the tunnel': 1, 'Put the whistle back.': 1 },
  tuner: { "{who} finds the bell that's out of tune": 1, '{who} secretly steals the bad one': -1 },
  dice: { '{who} cheats them with a pair of loaded dice': -2 },
  door: { '{who} picks the lock for him': 1, '{who} carries the door for him for a while': 1, 'Wish him a good evening.': 1 },
  search: { '{who} lights their lanterns': 1, "Attack them while they're standing there.": -3 },
};
// Every other answer in the halls that leads to something. Whoever adds an answer has to decide in which of the two lists it belongs.
const NOT = {
  shoe: ['Take the shoe along.'],
  tam: ['"Edda says to come in now. It\'s late."'],
  ropes: ['{who} climbs up to have a look', '{who} sniffs at the wine', 'Remember that, and go on.'],
  cistern: ['{who} swims out to the chest', '{who} draws it in with a line and hook', 'Turn the wheel, and let the water out.'],
  bread: ['Taste one of them.'],
  porter: ['Ask him to go on looking out for her.'],
  copyist: ['{who} says that nobody would have obeyed it'],
  sandals: ['Take off your boots, and tiptoe past.'],
  clappers: ['{who} sends them all up in one go', '{who} listens to one of them', 'Go on.'],
  odo: ['What should we look out for down here?', '{who} asks what the Prior was like'],
  guard: ['{who} inspects the line like an officer', '{who} announces that the war is over', 'Well done, Captain.'],
  tomb: ['"Your soul."', '"Your money."', 'Take it, and thank him.', '{who} promises to put it right'],
  soldiers: ['Take the letters back to Odile.', '{who} takes the letters and follows the tracks'],
  skull: ['{who} looks at the wall in front of him'],
  book: ['{who} reads something aloud to the book', '{who} treats it like a dog'],
  barber: ['{who} sits down in the chair without fear', '{who} asks to see his instruments', 'Ask him for a haircut.'],
  mason: ['{who} hides the gravestone at the back', 'Leave him to his work.'],
  walter: ["{who} quietly puts Walter's name back", 'Leave the two of them to talk.'],
  moulds: ['{who} makes the name visible by magic', '{who} reads the letters by touch', 'Ysolde. Remember the name.'],
  slag: ['{who} freezes a path across', '{who} shoots a rope over the beam', '{who} jumps over it', 'Go on.'],
  prints: ['{who} follows them to the end'],
  canary: ['{who} whistles the song back', 'Sit down and listen for a while.'],
  journeyman: ["Tell him that it's very good work."],
  stampers: ['{who} steps into the ring, and stamps', 'Join in, all together.'],
  coats: ['Hang them up again as they were.'],
  tuner: ['Tell him that it sounds lovely.'],
  cat: ['{who} asks it for directions', '{who} opens the prayer book beside it', 'Scratch it behind the ears.'],
  dice: ['Join the game and bet 20 gold', '{who} settles the argument'],
  search: ['{who} draws a question mark on the floor', 'Go on.'],
};
/** Every answer as { at, o, fx }, with all that it can lead to at once. */
const every = T =>
  Object.entries(T).flatMap(([id, C]) =>
    Object.values(C.nodes).flatMap(N => N.o.map(o => ({ id, o, fx: [o.fx, o.ok?.fx, o.bad?.fx].filter(Boolean) }))),
  );

test('the rule: every answer that counts is written down here with its size, and so is every one that does not', () => {
  const counts = {},
    not = {};
  for (const { id, o, fx } of every({ ...TALK, ...EVENTS })) {
    const n = fx.find(q => q.fame)?.fame;
    if (n) (counts[id] ??= {})[o.n] = n;
    else if (EVENTS[id] && (o.ok || o.fx) && !(not[id] ??= []).includes(o.n)) not[id].push(o.n);
  }
  assert.deepEqual(counts, COUNTS);
  assert.deepEqual(not, NOT);
});

test('whatever counts, counts the same whether or not the roll succeeds, and never twice', () => {
  for (const { id, o, fx } of every({ ...TALK, ...EVENTS })) {
    if (o.bad) assert.equal(o.ok.fx?.fame, o.bad.fx?.fame, `${id}: ${o.n}`);
    for (const q of fx.filter(q => q.fame)) {
      const again = o.later || o.ok?.later || o.bad?.later || TALK[id] || q === o.fx;
      // The purse can only be spoken of once: its question has a flag of its own.
      if (again && !/purse/.test(o.n)) assert.ok(q.flag || q.mark, `${id}: ${o.n} could be chosen for ever`);
    }
  }
  const S = game();
  for (let i = 0; i < 3; i++) {
    S.flags.lantern = 1;
    talk(S, 'pell', ['Tell me about the old lanterns', 'Wren reads'], false);
    delete S.flags.pellno;
    S.talk = null;
  }
  assert.equal(S.fame, -1, 'however often he catches somebody');
});

test('an answer that is a theft, a deceit or an attack says so', () => {
  const plain = /\b(steals?|robs?|loots|cheats|Attack|by force|claims somebody else's purse|Pretend|eats the brothers' dinner)\b/i;
  for (const { id, o, fx } of every(EVENTS))
    if (fx.some(q => q.fame < 0)) {
      const before = Object.values(EVENTS[id].nodes)
        .flatMap(N => N.o)
        .find(q => q.to && EVENTS[id].nodes[q.to].o.includes(o));
      assert.ok(plain.test(o.n) || /^Lie\b/.test(before?.n), `${id}: ${o.n}`);
    }
});

test('a kind party is trusted in time, one that steals is soon distrusted, and one that does as it comes is neither', () => {
  const ALL = ['x', 'fighter', 'cleric', 'thief', 'mage'];
  /** What each way through an encounter comes to, for this party. */
  const ways = (T, k = 'a', n = 0, seen = [k]) =>
    T.nodes[k].o
      .filter(o => (!o.need?.cls || ALL.includes(o.need.cls)) && !o.if?.flag)
      .flatMap(o => {
        const m = n + (o.fx?.fame || 0);
        return o.ok ? [m + (o.ok.fx?.fame || 0)] : !o.to ? [m] : seen.includes(o.to) ? [] : ways(T, o.to, m, [...seen, o.to]);
      });
  const temper = {
    kind: L => Math.max(...L),
    thief: L => (Math.min(...L) < 0 ? Math.min(...L) : 0),
    mixed: (L, r) => L[Math.floor(r() * L.length)],
  };
  const after = (how, depth) => {
    const L = [];
    for (let i = 0; i < 200; i++) {
      const r = rng(i * 7 + 1),
        D = deal(r);
      let n = 0;
      for (let d = 1; d <= depth; d++) for (const id of D[d].events.slice(0, 4)) n += temper[how](ways(EVENTS[id]), r);
      L.push(n);
    }
    return L.sort((a, b) => a - b)[100];
  };
  assert.equal(standingOf({ fame: after('kind', 1) }), 0, 'not for the first few good deeds');
  assert.equal(standingOf({ fame: after('kind', 4) }), 1);
  assert.equal(standingOf({ fame: after('thief', 2) }), -1);
  for (const d of [1, 2, 3, 4, 5, 6]) assert.equal(standingOf({ fame: after('mixed', d) }), 0, `level ${d}`);
});
