// The lesson in fighting: a skeleton in the back room of Pell's shop. When it is offered, how it is played on the real screen, what every line says
// and where it fits, that it can be saved in the middle, and that nothing is lost by it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, click, frame, hover, key, playOn, push, rest, saved, see, words } from './pixel-screen.mjs';
const B = await begin(),
  Saga = await import('../pixel/saga.js'),
  Market = await import('../pixel/market.js'),
  Story = await import('../pixel/story.js'),
  Help = await import('../pixel/help.js'),
  Practice = await import('../pixel/practice.js'),
  Town = await import('../pixel/town.js'),
  { calls, lessonFor, LESSON, SECOND, SHOP } = await import('../pixel/lesson.js'),
  { Fight } = await import('./pixel-four.mjs'),
  { ui, wrap, tw } = await import('../pixel/draw.js'),
  { large } = await import('../pixel/large.js'),
  { opt } = await import('../pixel/screens.js'),
  { POOL } = await import('../pixel/themes.js'),
  { play } = await import('./pixel-bot.mjs'),
  { game } = await import('./sim/games.mjs');
const FOUR = ['fighter', 'thief', 'cleric', 'mage'];
/** A game in town before the first trip, with Odile's errand done. */
const town = (classes = FOUR, seed = 1) => {
  const S = game(seed, classes);
  S.stage = 'town';
  S.flags.odile = 1;
  for (const m of S.party) m.pack ||= [];
  return S;
};
/** What nothing in the lesson may change. */
const kept = S =>
  JSON.stringify({
    // Pell's potion is the only thing that anybody has more of.
    party: S.party.map(({ goods, ...m }) => m),
    gold: S.gold,
    potions: S.potions,
    tally: S.tally,
    next: S.next,
    deepest: S.deepest,
    losses: S.losses,
    fame: S.fame,
    made: S.made,
  });
const answer = async i => {
  /* the words of a conversation come one by one, and the first key shows them all */ await frame(60, 100);
  await key(String(i));
  await frame(2);
};
/** Goes into the shop, and says yes. */
const start = async S => {
  opt.help = true;
  await playOn(S);
  B.game.talk('pell');
  assert.equal(B.S.talk.id, 'lesson:call');
  await answer(1);
  await rest();
  /* until the banner has gone */ await frame(60);
  assert.equal(B.S.stage, 'fight');
  return B.F;
};
const shown = () => ui.hot.some(b => b.tipKey?.hide),
  line = () => (shown() ? Help.lineIn(B.S, B.F, B.sel, {}) : null);
/** Ends the fight at once. */
const finish = async won => {
  if (won) {
    B.F.follows = null;
    for (const f of B.F.foes) f.dead = true;
  }
  B.F.over = won ? 'won' : 'lost';
  B.S.fight = B.F.toJSON();
  B.game.resume();
  await rest();
};

test('Pell calls a party of two or more, once a game, and only before the first trip', () => {
  assert.ok(calls(town()));
  assert.ok(calls(town(['mage', 'cleric'])));
  assert.ok(!calls(town(['fighter'])), 'nobody is sent alone');
  assert.ok(!calls({ ...town(), deepest: 1 }));
  assert.ok(!calls({ ...town(), depth: 1 }));
  assert.ok(!calls({ ...town(), flags: { drill: 1 } }));
  // The inn comes first, and then the line at the top leads to the shop.
  const one = town(['fighter']);
  one.gold = 500;
  assert.equal(Market.advice(one).place, 'inn');
  const two = town(['fighter', 'thief']);
  two.gold = 500;
  assert.equal(Market.advice(two).place, 'inn', 'there is still room and gold');
  const all = town();
  assert.equal(Market.advice(all).place, 'shop');
  assert.ok(tw(Market.advice(all).t) <= 470);
  assert.ok(Story.hasNews(all, 'pell'));
  all.flags.drill = 1;
  assert.notEqual(Market.advice(all).place, 'shop');
  assert.ok(Saga.speak(one, 'pell') && one.talk.id === 'pell');
});
test('the words fit the screen of a conversation, and Pell can still be asked about other things', () => {
  for (const k in LESSON) {
    const T = Story.talkOf('lesson:' + k);
    assert.equal(T, LESSON[k]);
    for (const q of Object.values(T.nodes)) {
      const all = [q.t, ...q.o.map(o => o.ok?.say).filter(Boolean)];
      for (const t of all) {
        assert.ok(t.length <= 330 && wrap(t, 322).length <= 8, `${t.length}: ${t}`);
        assert.match(t, /^[\x20-\x7e]*$/);
      }
      assert.ok(q.o.length <= 4);
      for (const o of q.o) assert.ok(o.n.length <= 60, o.n);
    }
  }
  const S = town(),
    pick = n => {
      const O = Story.optionsOf(Story.talkOf(S.talk.id).nodes[S.talk.node], S);
      assert.ok(Market.answer(S, O[n]));
    };
  Saga.speak(S, 'pell');
  pick(2);
  assert.deepEqual([S.talk.id, S.talk.node, S.talk.said], ['pell', 'a', null]);
  assert.ok(calls(S), 'the offer stays open');
  Saga.speak(S, 'pell');
  pick(3);
  assert.equal(S.talk, null);
  assert.ok(calls(S));
  Saga.speak(S, 'pell');
  const was = kept(S);
  pick(1);
  assert.match(S.talk.said, /Bastien/);
  assert.ok(S.flags.drill && !calls(S));
  assert.equal(kept(S), was, 'to decline costs nothing');
});
test('the first step into the shop leads to Pell, and later ones to his goods', async () => {
  opt.help = true;
  const S = town();
  /* somebody who was here alone before has not been called */ S.flags.spoke_pell = 1;
  await playOn(S);
  Town.openPlace();
  await frame(2);
  const into = async () => {
    const b = ui.hot.findLast(q => q.tipKey?.place === 'shop');
    await click(b.x + b.w / 2, b.y + b.h / 2);
  };
  await into();
  assert.equal(B.S.talk?.id, 'lesson:call');
  await frame(40, 100);
  assert.ok(see('We will fight it'));
  await key('Escape');
  assert.equal(B.S.stage, 'town');
  Town.openPlace();
  await frame(2);
  await into();
  assert.equal(B.S.stage, 'town');
  await frame(2);
  await push('Talk to Pell');
  assert.equal(B.S.talk?.id, 'lesson:call', 'and he can be asked again');
  await answer(2);
  await frame(60, 100);
  await key('Enter');
  await frame(3);
  assert.equal(B.S.stage, 'town');
  await push('Talk to Pell');
  assert.equal(B.S.talk?.id, 'pell');
});
test('the lesson is played on the real screen, line after line, and nothing is lost by it', async () => {
  const S = town(),
    m = S.party.find(q => q.cls === 'cleric');
  S.party[0].hp -= 2;
  m.spent = { cure: 1 };
  const was = kept(S);
  opt.helped = false;
  const F = await start(S);
  assert.deepEqual(
    F.foes.map(f => f.kind),
    ['skel'],
  );
  assert.equal(F.side, 'hero');
  assert.ok(see(SHOP) && see('Round 1'));
  assert.equal(line()?.k, 'walk');
  await hover(1, 1);
  // Everybody goes to the enemy or ends their turn, for three rounds. The skeleton hits nobody for real.
  const seen = new Set(),
    foe = F.foes[0];
  foe.hp = foe.max = 400;
  for (let n = 0; n < 60 && !B.F.over && B.F.round < 7; n++) {
    B.F.heroes.forEach(h => {
      if (h.hp < 4) h.hp = h.max;
    });
    if (shown()) for (const w of [Help.lineIn(B.S, B.F, B.sel, {})]) if (w) seen.add(w.k);
    const u = B.sel,
      from = u && !u.acted && B.F.approach(u, B.F.foes[0], u.bar[0]);
    if (from && shown() && (from.x !== u.x || from.y !== u.y)) await click(...B.spot(from.x, from.y));
    if (from && !u.acted) await click(...B.spot(B.F.foes[0].x, B.F.foes[0].y - 0.2));
    await rest();
    if (B.sel === u && !B.F.over) await key(' ');
    await rest();
    await frame(30);
  }
  for (const k of ['walk', 'hit', 'both']) assert.ok(B.S.drill?.[k], `${k}: ${JSON.stringify(B.S.drill)}`);
  assert.ok(seen.size >= 5, [...seen].join());
  assert.equal(B.F.units.filter(u => u.side === 'foe').length, 2, 'the second one has come in');
  assert.equal(B.F.unit(foe.id).dead, false);
  for (const h of B.F.heroes) delete h.goods;
  B.F.heroes[1].hp = 0;
  B.F.heroes[1].down = true;
  await finish(true);
  assert.deepEqual([B.S.stage, B.S.talk.id, B.S.fight, B.S.drill], ['talk', 'lesson:won', null, undefined]);
  assert.equal(kept(B.S), was);
  await answer(1);
  await frame(60, 100);
  await key('Enter');
  await frame(3);
  assert.equal(B.S.stage, 'town');
  assert.equal(B.S.potions, S.potions + 1, 'Pell gives a potion');
  assert.equal(kept({ ...B.S, potions: S.potions }), was);
  assert.ok(!calls(B.S));
  assert.ok(!opt.helped, 'it is not the first victory');
});
test('after it the first real fight explains only what is new', () => {
  const S = town();
  opt.help = true;
  opt.helped = false;
  S.drill = {};
  Practice.ends(S, { over: 'won' });
  assert.ok(Help.helping(S));
  const u = { name: 'Wren', left: 5 },
    F = { side: 'hero', waiting: [u], goal: 'seal', seal: 3, bell: { x: 1, y: 1 } };
  assert.equal(Help.lineIn(S, F, u, {}).k, 'goal');
  assert.equal(Help.lineIn(town(), F, u, {}).k, 'walk', 'without the lesson it begins at the beginning');
});
test('whoever loses or gives up can try again, or leave it, also in a game that ends with a defeat', async () => {
  for (const grim of [false, true]) {
    const S = town();
    S.grim = grim;
    const was = kept(S);
    await start(S);
    await key('Escape');
    await push('Give up the fight');
    assert.ok(see('Nothing is') && see('lost by it'), words().join('|'));
    assert.ok(!see('for good') && !see('half of'));
    await key('y');
    await rest();
    assert.deepEqual([B.S.stage, B.S.talk.id, B.S.drill], ['talk', 'lesson:lost', undefined]);
    assert.equal(kept(B.S), was);
    assert.ok(calls(B.S), 'it is still open');
    await answer(1);
    await rest();
    assert.equal(B.S.stage, 'fight');
    assert.equal(B.F.round, 1);
    assert.equal(B.F.foes[0].hp, B.F.foes[0].max);
    await finish(false);
    assert.equal(B.S.talk.id, 'lesson:lost');
    await answer(2);
    await frame(60, 100);
    await key('Enter');
    await frame(3);
    assert.equal(B.S.stage, 'town');
    assert.ok(!calls(B.S));
    assert.equal(kept(B.S), was);
  }
});
test('it can be saved in the middle and goes on from there, and a damaged one leads back to town', async () => {
  const S = town();
  await start(S);
  const u = B.sel,
    at = Object.keys(B.F.reach(u).D)
      .map(k => k.split(',').map(Number))
      .find(([x, y]) => (x !== u.x || y !== u.y) && B.F.reach(u).ok(x, y));
  await click(...B.spot(...at));
  await rest();
  assert.ok(B.S.drill.walk);
  const text = JSON.stringify(B.S),
    L = Saga.load(text);
  assert.equal(L.stage, 'fight');
  assert.deepEqual(L.drill, { walk: 1 });
  assert.deepEqual(L.fight, JSON.parse(text).fight);
  assert.ok(Object.values(saved).some(t => /"drill":\{"walk":1/.test(t)));
  await playOn(L);
  await rest();
  await frame(60);
  assert.equal(line().k, B.F.round && line().k);
  assert.notEqual(line().k, 'walk');
  assert.deepEqual([B.F.unit(u.id).x, B.F.unit(u.id).y], at);
  assert.deepEqual(B.F.follows, SECOND);
  await finish(true);
  assert.equal(B.S.talk.id, 'lesson:won');
  assert.equal(Saga.load(JSON.stringify(B.S)).talk.id, 'lesson:won');
  const bad = JSON.parse(text);
  bad.fight.units = [];
  const T = Saga.load(JSON.stringify(bad));
  assert.deepEqual([T.stage, T.drill, T.fight], ['town', undefined, null]);
  assert.ok(calls(T));
  const odd = JSON.parse(text);
  odd.stage = 'town';
  assert.equal(Saga.load(JSON.stringify(odd)).drill, undefined);
});
test('"Hide help" works in it, and to ask for the lesson switches the help on', async () => {
  const S = town();
  await start(S);
  const b = ui.hot.find(q => q.tipKey?.hide);
  await click(b.x + 5, b.y + 5);
  assert.ok(!shown() && !opt.help);
  assert.equal(B.S.stage, 'fight');
  await playOn(town());
  B.game.talk('pell');
  await answer(1);
  await rest();
  await frame(60);
  assert.ok(opt.help && shown());
});

/** The lesson of a party, with everybody beside the skeleton. */
const beside = (classes, edit) => {
  const F = Practice.battle(town(classes)),
    foe = F.foes[0];
  F.heroes.forEach((h, i) => Object.assign(h, { x: foe.x - 1 + (i > 1 ? 1 : 0), y: foe.y + (i % 2 ? 1 : 0) - (i > 1 ? 1 : 0) }));
  edit?.(F);
  return F;
};
test('every lesson has its moment, and one that does not fit is left out', () => {
  const seen = {},
    all = done => ({ walk: 1, hit: 1, both: 1, suggest: 1, second: 1, sides: 1, odds: 1, defend: 1, cover: 1, end: 1, ...done }),
    say = (F, u, o = {}) => {
      const l = lessonFor(F, u, { near: F.foes[0], done: {}, ...o });
      if (l) seen[l.k] = l;
      return l?.k;
    },
    F = beside(FOUR),
    [fighter, thief, cleric, mage] = F.heroes;
  assert.equal(say(F, fighter), 'walk');
  assert.equal(say(F, fighter, { room: false }), 'hit');
  assert.equal(say(F, fighter, { done: { walk: 1, hit: 1 } }), 'both');
  const o = { done: all() };
  assert.equal(say(F, fighter, o), 'challenge');
  assert.equal(say(F, thief, o), 'dagger');
  assert.equal(say(F, cleric, o), 'turn');
  assert.equal(say(F, mage, o), 'cantrip');
  for (const [u, k] of [
    [fighter, 'challenge'],
    [thief, 'dagger'],
    [cleric, 'turn'],
    [mage, 'cantrip'],
  ])
    assert.equal(say(F, u, { done: all({ [k]: 1 }) }), undefined, 'each is said once');
  assert.equal(say(F, fighter, { done: all({ suggest: 0 }) }), 'suggest');
  const own = { suggest: 1, challenge: 1, dagger: 1, turn: 1, cantrip: 1 };
  assert.equal(say(F, fighter, { done: { walk: 1, hit: 1, both: 1, ...own } }), 'sides');
  assert.equal(say(F, mage, { done: { walk: 1, hit: 1, both: 1, ...own } }), 'odds', 'a mage does not stand on the other side');
  assert.equal(say(F, fighter, { near: null, done: all({ ...own, defend: 0 }) }), 'defend');
  assert.equal(say(F, fighter, { done: all({ ...own, cover: 0 }) }), 'cover');
  assert.equal(say(F, fighter, { near: null, done: all({ ...own, end: 0 }) }), 'end');
  fighter.hp = 1;
  assert.equal(say(F, cleric, o), 'heal');
  assert.match(seen.heal.t, /Cure Wounds/);
  assert.equal(say(F, fighter, o), 'heal');
  assert.match(seen.heal.t, /potion/);
  for (const h of F.heroes) delete h.goods;
  assert.equal(say(F, fighter, o), 'challenge', 'nothing to heal with');
  fighter.hp = fighter.max;
  const R = beside(['ranger', 'fighter']);
  assert.equal(say(R, R.heroes[0], o), 'mark');
  for (const u of R.heroes) assert.notEqual(say(R, u, o), 'turn', 'there is no cleric');
  F.follow();
  assert.equal(say(F, mage, { done: all({ second: 0 }) }), 'second');
  fighter.acted = true;
  assert.equal(say(F, fighter, { done: { walk: 1 } }), 'both');
  for (const h of F.heroes) h.acted = true;
  assert.equal(say(F, fighter), 'round');
  assert.deepEqual(
    Object.keys(seen).sort(),
    'both cantrip challenge cover dagger defend end heal hit mark odds round second sides suggest turn walk'.split(' ').sort(),
  );
  F.over = 'won';
  assert.equal(say(F, fighter), undefined);
});
test('every line fits its box, also in large text, with long names and any class', () => {
  const lines = new Set();
  for (const classes of [FOUR, ['paladin', 'ranger', 'cleric', 'mage'], ['fighter', 'cleric']])
    for (const hurt of [0, 1, 2])
      for (const two of [false, true]) {
        const F = beside(classes, f => {
          for (const u of f.heroes) u.name = 'Wilhelminaa';
          if (hurt) Object.assign(f.heroes[0], hurt > 1 ? { hp: 0, down: true } : { hp: 4, max: 103 });
          if (two) f.follow();
        });
        for (const u of F.heroes)
          for (const near of [null, F.foes[0]])
            for (const [keys, touch] of [
              [false, false],
              [true, false],
              [false, true],
            ]) {
              const done = {};
              for (let n = 0; n < 30; n++) {
                const l = lessonFor(F, u, { done, near, keys, touch });
                if (!l) break;
                lines.add(l.t);
                done[l.k] = 1;
              }
            }
      }
  assert.ok(lines.size > 20);
  try {
    for (const on of [false, true]) {
      large.on = on;
      for (const t of lines) {
        const b = Help.lineBox(t);
        assert.match(t, /^[\x20-\x7e]*$/);
        assert.doesNotMatch(t, /undefined|NaN/);
        assert.ok(b.L.length <= (on ? 3 : 2), `${b.L.length} lines: ${t}`);
        assert.ok(b.x >= (on ? 0 : 92) && b.x + b.w <= (on ? 480 : 414), `${b.x} ${b.w}: ${t}`);
        if (!on) assert.ok(b.y + b.h <= 56);
      }
    }
  } finally {
    large.on = false;
  }
});
test('the second skeleton comes in by the door, in the third round or when the first has fallen', () => {
  const F = Practice.battle(town());
  F.foes[0].asleep = 99;
  for (let r = 1; r < SECOND.round; r++) {
    assert.equal(F.foes.length, 1);
    F.endTurn();
  }
  assert.equal(F.foes.length, 2);
  assert.ok(Math.hypot(F.foes[1].x - F.door[0], F.foes[1].y - F.door[1]) < 2);
  const G = Practice.battle(town());
  G.hurt(G.foes[0], 99);
  assert.deepEqual([G.over, G.foes.length], [null, 1]);
  const again = Object.getPrototypeOf(G).constructor.from(JSON.parse(JSON.stringify(G)));
  again.hurt(again.foes[0], 99);
  assert.equal(again.over, 'won');
  // No other room has anybody who is late, and no level has this one.
  assert.ok(!new Fight({ seed: 3 }).follows);
  assert.ok(!JSON.stringify(POOL).includes(SHOP));
});
test('it is easy, but not without danger', () => {
  const N = 60,
    go = classes => {
      let won = 0,
        hurt = 0;
      for (let seed = 1; seed <= N; seed++) {
        const F = Practice.battle(town(classes, seed)),
          full = F.heroes.reduce((n, h) => n + h.hp, 0);
        play(F);
        if (F.over === 'won') won++;
        if (F.heroes.reduce((n, h) => n + h.hp, 0) < full) hurt++;
      }
      return [won / N, hurt / N];
    };
  for (const L of [FOUR, ['fighter', 'cleric'], ['mage', 'thief']]) {
    const [won, hurt] = go(L);
    assert.ok(won >= (L.length > 2 ? 0.95 : 0.7), `${L}: won ${won}`);
    assert.ok(hurt >= 0.3, `${L}: hurt ${hurt}`);
  }
});

test('the line in town names one step at a time, and everybody at once who can learn a talent', () => {
  const S = game(1, ['fighter', 'cleric', 'thief', 'mage'], 0);
  S.flags.odile = S.flags.drill = 1;
  S.recruits = [];
  for (const m of S.party) m.points = 1;
  const said = () => Market.advice(S);
  assert.equal(said().place, 'talents');
  assert.match(said().t, /^Everybody can learn a talent/);
  S.party[0].points = S.party[1].points = 0;
  assert.ok(said().t.startsWith(`${S.party[2].name} and ${S.party[3].name} can learn a talent`), said().t);
  assert.doesNotMatch(said().t, /gate/);
});

test('whoever goes to the inn before they have met Odile is sent to her for the gold', async () => {
  const S = game(1, ['mage'], 0);
  S.gold = 10;
  delete S.flags.welcome;
  await playOn(S);
  const Town = await import('../pixel/town.js');
  for (const k of ['inn', 'hire']) {
    Town.openPlace(k);
    await frame(3);
    assert.ok(see('She owes you 160 gold'), `${k}: ${words().join(' | ')}`);
  }
  B.S.flags.welcome = 1;
  await frame(2);
  assert.ok(!see('She owes you 160 gold'));
});
