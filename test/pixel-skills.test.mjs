// What each class can try at the door of a room, and the arrows, bolts and knives that run out until the party rests.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Saga from '../pixel/saga.js';
import * as Skills from '../pixel/skills.js';
import * as Market from '../pixel/market.js';
import { SKILLS, heard, outlook, restless, surprised } from '../pixel/approach.js';
import { WEAPONS, CHOICE, RARE, armsOf } from '../pixel/weapons.js';
import { basicOf, shotsOf } from '../pixel/rules.js';
import { FOES } from '../pixel/foes.js';
import { isA } from '../pixel/classes.js';
import { SEED, ALL, game } from './sim/games.mjs';
import { play } from './pixel-bot.mjs';

const words = [],
  over = [];
const context = c =>
  new Proxy(
    { canvas: c },
    {
      get: (o, k) =>
        k in o
          ? o[k]
          : k === 'getImageData'
            ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
            : k === 'drawImage'
              ? (s, x, y, w) => {
                  if (c.main && s.height === 18) {
                    words.push([x, y, w]);
                    if (x < 0 || x + w > 481) over.push([x, y, w]);
                  }
                }
              : () => {},
      set: (o, k, v) => {
        o[k] = v;
        return true;
      },
    },
  );
const canvasLike = main => {
  const c = { main, width: 0, height: 0, addEventListener() {}, style: {} },
    q = context(c);
  c.getContext = () => q;
  return c;
};
const main = canvasLike(true);
globalThis.document = { getElementById: () => main, createElement: () => canvasLike(false) };
globalThis.matchMedia = () => ({ matches: false });
globalThis.ImageData = class {
  constructor(w, h) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }
};
const { ui, dress, texts, tw, wrap } = await import('../pixel/draw.js'),
  { drawSaga, sagaKey } = await import('../pixel/campaign.js'),
  { STORY } = await import('../pixel/listening.js'),
  { textsOf } = await import('../pixel/doorstep.js'),
  Walk = await import('../pixel/walk.js');

const copy = q => JSON.parse(JSON.stringify(q)),
  SIX = ['fighter', 'paladin', 'ranger', 'cleric', 'thief', 'mage'];
/** A party at the door of an ordinary room that has `pack` in it. */
function atDoor(classes, { pack, kind = 'crypt', seed = SEED } = {}) {
  const S = game(seed, classes);
  Saga.descend(S, 1);
  S.party.forEach(dress);
  const r = S.levels[1].rooms.find(q => q.kind === kind && q.pack.length);
  if (pack) r.pack = pack;
  r.worth = Saga.packWorth({ pack: r.pack });
  S.stage = 'walk';
  assert.ok(Skills.stopAt(S, r.id, 0));
  const G = {
    S,
    back: 0,
    act: f => f(S) !== false,
    menu() {},
    party() {},
    character() {},
    fight() {},
    go: s => {
      S.stage = s;
    },
    halls() {
      G.back++;
      Walk.enterWalk(S.levels[S.depth], S.pos, {});
    },
  };
  return { S, r, G };
}
/** Tries `k` with other dice until it goes the way that is wanted. */
function until(ok, k, classes, how = {}) {
  for (let i = 0; i < 400; i++) {
    const q = atDoor(classes, { ...how, seed: SEED * 1000 + i });
    assert.ok(Skills.attempt(q.S, k), k);
    // Where a prayer or a word cannot work for anybody, it says nothing about the second attempt.
    if (q.r.tries[0].ok === ok && !q.r.tries[0].vain) return q;
  }
  assert.fail(`${k} never ${ok ? 'works' : 'fails'}`);
}
const DEAD = Object.keys(FOES)
  .filter(k => FOES[k].undead && !FOES[k].boss && !['hound', 'heap', 'cinder', 'slag', 'iron'].includes(k))
  .slice(0, 1)
  .flatMap(k => Array(8).fill(k));
const battle = (S, begin) => {
  S.stage = 'fight';
  return Saga.battle(S, begin);
};
const draw = G => {
  ui.now += 3000;
  ui.ptr = { x: -1, y: -1 };
  ui.hot = [];
  words.length = over.length = 0;
  texts.clear();
  drawSaga(G, 0);
  return [...texts.keys()].join('\n');
};
const apart = () => {
  assert.deepEqual(over, []);
  const L = words.filter(q => q[1] < 228);
  for (const [i, a] of L.entries())
    for (const b of L.slice(i + 1))
      if (Math.abs(a[1] - b[1]) < 7 && String(a) !== String(b))
        assert.ok(a[0] + a[2] <= b[0] + 1 || b[0] + b[2] <= a[0] + 1, `${a} | ${b}`);
};
const key = (G, k) => sagaKey(G, { key: k, code: k });

test('every class has something of its own to try at a door, and anybody can talk', () => {
  for (const c of ALL) {
    const { S } = atDoor([c], { pack: DEAD }),
      L = Skills.optionsAt(S).map(o => o.k);
    assert.ok(L.includes('talk'));
    assert.ok(L.length >= 2, c);
    for (const k of L) assert.ok(!SKILLS[k].cls || isA(S.party[0], SKILLS[k].cls));
  }
  assert.deepEqual(
    SIX.map(c => Object.values(SKILLS).filter(q => q.cls === c).length),
    [1, 1, 1, 1, 1, 1],
  );
});

test('talking clears a room without a fight, with the experience of one and without its gold', () => {
  const { S, r } = until(true, 'talk', ['fighter', 'mage'], { pack: DEAD }),
    xp = Saga.packWorth(r) * 4;
  assert.ok(r.cleared);
  assert.ok(S.talk.gains[0].includes(`+${xp} `));
  assert.equal(S.gold, game(SEED, ['fighter', 'mage']).gold);
  assert.equal(S.tally.fights, 0);
  assert.ok(S.party.every(m => m.xp >= xp || m.level > 1));
  assert.ok(Skills.leaveResult(S));
  assert.equal(S.stage, 'walk');
  assert.equal(S.enc, null);
  const bad = until(false, 'talk', ['fighter', 'mage'], { pack: DEAD });
  assert.ok(!bad.r.cleared);
  assert.ok(Skills.leaveResult(bad.S));
  assert.equal(bad.S.stage, 'skills');
  assert.equal(Saga.hardness(bad.S), 1);
  assert.ok(outlook(bad.r).includes('angry'));
});

test('the list at a closed door is the same whatever waits behind it, and only an attempt tells', () => {
  const P = ['fighter', 'cleric', 'cleric'],
    rooms = [{ pack: DEAD }, { pack: ['hound', 'hound'] }, { kind: 'vault' }, { pack: [DEAD[0]] }],
    list = q => Skills.optionsAt(q.S).map(({ k, n, d, why }) => [k, n, d, why]);
  for (const how of rooms) assert.deepEqual(list(atDoor(P, how)), list(atDoor(P, rooms[0])));
  for (const [k, how, word] of [
    ['talk', rooms[1], 'understand'],
    ['talk', rooms[2], 'post'],
    ['prayer', rooms[3], 'laid to rest'],
  ]) {
    const { S, G, r } = atDoor(P, how),
      hard = Saga.hardness(S);
    assert.ok(!draw(G).includes(word));
    assert.ok(key(G, String(Skills.optionsAt(S).findIndex(o => o.k === k) + 1)));
    const s = draw(G).replaceAll('\n', ' ');
    assert.ok(s.includes('It failed.') && s.includes(word), s);
    apart();
    assert.equal(S.talk.roll, undefined);
    assert.ok(!r.cleared);
    assert.equal(Saga.hardness(S), hard, 'nobody is angry');
    assert.ok(Saga.load(JSON.stringify(S)).talk.plain);
    S.party[0].name = S.party[1].name = 'Andromolights';
    assert.ok(Skills.leaveResult(S));
    assert.equal(Skills.optionsAt(S).find(o => o.k === k).why, 'Tried already');
    assert.equal(Skills.attempt(S, k), false);
    draw(G);
    apart();
  }
});

test('only listening tells who is behind the door, and a thief does it best', () => {
  const pack = ['hound', 'hound', DEAD[0]],
    { S, G, r } = until(true, 'listen', ['fighter', 'thief', 'cleric'], { pack });
  assert.equal(S.talk.who, S.party[1].id, 'the thief goes first');
  let s = '';
  for (let i = 0; i < 3; i++) s = draw(G).replaceAll('\n', ' ');
  assert.ok(s.includes(FOES.hound.name) && s.includes('x2') && s.includes(FOES[DEAD[0]].name), s);
  apart();
  Skills.leaveResult(S);
  s = draw(G);
  assert.ok(s.includes('Inside: ') && s.includes(FOES.hound.name));
  apart();
  assert.ok(
    Skills.optionsAt(S)
      .find(o => o.k === 'talk')
      .why.includes('understand'),
    'now the party knows',
  );
  assert.ok(!surprised(r), 'nobody is surprised by it');
  const no = until(false, 'listen', ['fighter', 'thief'], { pack });
  for (let i = 0; i < 3; i++) s = draw(no.G);
  assert.ok(!s.includes(FOES.hound.name));
  Skills.leaveResult(no.S);
  assert.ok(!draw(no.G).includes(FOES.hound.name));
  const o = Skills.optionsAt(no.S).find(q => q.k === 'listen');
  assert.equal(o.why, 'Tried already', 'one listens for the whole party');
  assert.equal(o.who.id, no.S.party[1].id);
  assert.equal(Skills.attempt(no.S, 'listen'), false);
  assert.ok(Skills.attempt(no.S, 'door'), 'and it is free');
  const need = c => {
    const q = atDoor([c], { pack });
    q.S.party[0].ab.wis = 10;
    Skills.attempt(q.S, 'listen');
    return q.S.talk.roll.need;
  };
  assert.ok(need('thief') < need('cleric'));
});

test('the screen before a fight shows only what the party found out at the door', () => {
  const pack = ['hound', 'hound', DEAD[0]],
    { S, G, r } = atDoor(['thief', 'mage'], { pack }),
    before = tries => {
      r.tries = tries.map(k => ({ k, ok: true, who: S.party[0].id }));
      S.talk = null;
      S.stage = 'prep';
      const s = draw(G);
      apart();
      return [s.includes(FOES.hound.name), s.includes(r.name)];
    };
  assert.deepEqual(before([]), [false, false]);
  assert.ok(draw(G).includes('Nobody knows who is inside'));
  assert.deepEqual(before(['listen']), [true, false], 'the one who listened tells who is inside');
  assert.deepEqual(before(['marks']), [false, true], 'the mage tells which room it is');
  assert.deepEqual(before(['listen', 'marks']), [true, true]);
  // After a lost fight they have seen it all.
  before([]);
  Saga.lose(S);
  assert.ok(Saga.again(S));
  assert.deepEqual(before([]), [true, true]);
  S.stage = 'skills';
  S.talk = { skills: 1 };
  assert.equal(Skills.optionsAt(S).find(o => o.k === 'listen').why, 'Known already');
  assert.equal(Saga.roomOf(Saga.load(JSON.stringify(S))).met, 1);
});

test('whoever has listened stands beside a list with a line for every kind of enemy', () => {
  for (const ok of [true, false]) {
    const { S, G, r } = until(ok, 'listen', ['thief', 'fighter'], { pack: DEAD });
    for (const n of [1, 5, 9]) {
      r.pack = Object.keys(FOES)
        .filter(k => k !== 'copy')
        .slice(0, n);
      const s = draw(G);
      apart();
      for (const k of r.pack) assert.equal(s.includes(FOES[k].name), ok, k);
    }
    for (const said of textsOf('listen', ok ? 'ok' : 'bad'))
      assert.ok(wrap(said.replaceAll('{who}', 'Andromolights'), STORY.w).length <= STORY.lines, said);
    assert.ok(S.talk.said);
  }
});

test('listening does not use up what somebody can try at the door, and the other way round', () => {
  for (const ok of [true, false]) {
    const { S, r } = until(ok, 'listen', ['cleric'], { pack: DEAD });
    Skills.leaveResult(S);
    const O = Skills.optionsAt(S);
    assert.equal(O.find(o => o.k === 'prayer').why, '');
    assert.equal(O.find(o => o.k === 'listen').why, ok ? 'It worked' : 'Tried already', 'once');
    assert.equal(Skills.attempt(S, 'listen'), false);
    assert.ok(Skills.attempt(S, 'prayer'));
    Skills.leaveResult(S);
    assert.equal(r.tries.length, 2);
    assert.ok(!Skills.canTry(S));
  }
  const { S } = until(false, 'prayer', ['cleric'], { pack: DEAD });
  Skills.leaveResult(S);
  assert.ok(Skills.attempt(S, 'listen'));
});

test('whatever is heard fits on the screen, for every room, and so does a party with every class', () => {
  const { S, G, r } = until(true, 'listen', ['thief', 'fighter+mage', 'ranger+cleric', 'paladin'], { pack: DEAD });
  Skills.leaveResult(S);
  assert.equal(Skills.optionsAt(S).length, 8);
  draw(G);
  apart();
  const B = ui.hot.filter(b => b.tipKey?.skill);
  assert.ok(B.length === 9 && B.every(b => b.y + b.h <= 202), 'the ninth is to simply open the door');
  r.pack = ['sexton', 'guard', 'bowman', 'ghoul', 'hound', 'heap', 'cinder'].filter(k => FOES[k]);
  const s = draw(G).replaceAll('\n', ' ');
  apart();
  assert.ok(
    r.pack.every(k => s.includes(FOES[k].name)),
    s,
  );
  for (let d = 1; d <= Saga.DEEPEST; d++)
    for (let i = 0; i < 40; i++) {
      const T = game(SEED + i, ['thief']);
      Saga.descend(T, d);
      for (const q of T.levels[d].rooms.filter(q => q.pack?.length)) {
        r.pack = q.pack;
        const s = heard(r);
        // The list at the top of the door names everybody, clear of the button of the menu.
        ui.words = [];
        draw(G);
        apart();
        const told = ui.words.map(t => t.s).join(' ');
        ui.words = null;
        assert.ok(
          q.pack.every(k => told.includes(FOES[k].name)),
          s,
        );
        assert.ok(
          wrap(`It worked. Behind the door: ${s}.`, 316).length + wrap(SKILLS.listen.ok.replaceAll('{who}', 'Andromolights'), 316).length <=
            6,
          s,
        );
      }
    }
});

test('each skill changes the fight as it says', () => {
  const plain = battle(atDoor(['fighter'], { pack: DEAD }).S),
    count = (F, k) => F.foes.filter(f => f[k]).length;
  assert.equal(plain.foes.length, 8);
  assert.equal(count(plain, 'prone') + count(plain, 'stuck') + count(plain, 'turned'), 0);
  const F = Object.fromEntries(
    [
      ['door', 'fighter'],
      ['oath', 'paladin'],
      ['snare', 'ranger'],
      ['prayer', 'cleric'],
      ['marks', 'mage'],
      ['sneak', 'thief'],
    ].map(([k, c]) => {
      const q = until(true, k, [c], { pack: DEAD });
      Skills.leaveResult(q.S);
      assert.ok(outlook(q.r));
      return [k, battle(q.S, false)];
    }),
  );
  assert.equal(count(F.door, 'prone'), 4);
  assert.equal(count(F.oath, 'turned'), 4);
  assert.equal(count(F.snare, 'stuck'), 4);
  assert.equal(F.prayer.foes.length, 6);
  assert.equal(F.marks.foes[0].ac, plain.foes[0].ac + 2);
  assert.ok(F.marks.foes[0].sv < plain.foes[0].sv);
  assert.ok(F.sneak.heroes.every(h => h.hidden));
  for (const k in F) assert.equal(play(F[k]).over !== undefined, true);
  for (const [k, c] of [
    ['door', 'fighter'],
    ['sneak', 'thief'],
  ]) {
    const q = until(false, k, [c], { pack: DEAD });
    Skills.leaveResult(q.S);
    const B = battle(q.S);
    assert.equal(count(B, 'prone'), 0);
    assert.ok(!B.heroes[0].hidden);
  }
});

test('a prayer always leaves somebody to fight', () => {
  for (let n = 1; n < 12; n++) {
    const r = { pack: Array(n).fill(DEAD[0]) };
    assert.ok(restless(r) < n);
    assert.equal(restless(r) > 0, n > 1);
  }
});

/** Lets everybody whose skill is in `L` try it, with dice that make all of them work. */
function together(L, classes) {
  for (let i = 0; i < 20000; i++) {
    const q = atDoor(classes, { pack: DEAD, seed: SEED * 1000 + (i % 50) });
    q.S.dice = i;
    for (const k of L) {
      assert.ok(Skills.attempt(q.S, k), k);
      if (!q.S.talk.ok) break;
      Skills.leaveResult(q.S);
    }
    if (q.r.tries.length === L.length && q.r.tries.every(t => t.ok)) return q;
  }
  assert.fail('never all of them');
}

test('everybody in the party has one attempt at each door, and none of it waits for a rest', () => {
  const { S, r } = until(false, 'oath', ['paladin', 'ranger', 'mage', 'cleric'], { pack: DEAD });
  assert.equal(Skills.attempt(S, 'snare'), false, 'one roll at a time');
  for (const k of ['snare', 'marks', 'prayer']) {
    assert.ok(Skills.leaveResult(S));
    assert.equal(S.stage, 'skills', 'back to the list');
    assert.equal(Skills.attempt(S, 'oath'), false, 'the paladin has had a turn');
    assert.ok(Skills.attempt(S, k), k);
  }
  assert.equal(new Set(r.tries.map(t => t.who)).size, 4);
  assert.deepEqual(
    Skills.optionsAt(S)
      .filter(o => !o.why)
      .map(o => o.k),
    ['listen'],
  );
  assert.ok(Skills.leaveResult(S));
  assert.equal(S.stage, 'skills');
  delete r.tries;
  for (const o of Skills.optionsAt(S)) assert.equal(o.why, '', 'everything can be used at the next door');
});

test('two of one class have an attempt each, until one of them works', () => {
  const { S } = until(false, 'prayer', ['cleric', 'cleric'], { pack: DEAD }),
    one = S.talk.who;
  Skills.leaveResult(S);
  assert.ok(Skills.attempt(S, 'prayer'));
  assert.notEqual(S.talk.who, one);
  const q = until(true, 'prayer', ['cleric', 'cleric'], { pack: DEAD });
  Skills.leaveResult(q.S);
  assert.equal(Skills.attempt(q.S, 'prayer'), false);
  assert.ok(!Skills.optionsAt(q.S).find(o => o.k === 'talk').why);
});

test('one person with two classes has one attempt, and only one person talks', () => {
  const a = until(false, 'marks', ['fighter+mage'], { pack: DEAD });
  assert.deepEqual(
    Skills.optionsAt(a.S)
      .filter(o => !o.why)
      .map(o => o.k),
    ['listen', 'door'],
    'opening the door is apart from that',
  );
  Skills.leaveResult(a.S);
  assert.equal(a.S.stage, 'skills');
  const q = until(false, 'talk', ['fighter', 'fighter'], { pack: DEAD });
  Skills.leaveResult(q.S);
  assert.ok(Skills.optionsAt(q.S).find(o => o.k === 'talk').why);
  assert.ok(Skills.attempt(q.S, 'door'));
  assert.equal(Saga.hardness(q.S), 1, 'still angry');
});

test('everything that works at one door counts in the same fight, and can be read before it', () => {
  const { S, G, r } = together(['snare', 'prayer', 'marks', 'door'], ['fighter', 'ranger', 'cleric', 'mage']);
  S.stage = 'prep';
  draw(G);
  apart();
  assert.ok(tw(outlook(r)) < 416 * 3);
  const L = draw(G).replace(/#\w{6}(true|false)\n?/g, ' ');
  for (const w of ['on the floor', 'snares', 'lain down', 'ward']) assert.ok(L.includes(w), w);
  const F = battle(S, false);
  assert.equal(F.foes.length, 6);
  assert.equal(F.foes.filter(f => f.prone).length, 4);
  assert.equal(F.foes.filter(f => f.stuck).length, 4);
  assert.ok(
    F.foes.every(f => f.prone || f.stuck),
    'snares catch those who still stand first',
  );
});

test('every result says in plain words whether it worked and what that means for the fight', () => {
  for (const k in SKILLS)
    for (const ok of [true, false]) {
      const { G, S } = until(ok, k, [SKILLS[k].cls || 'fighter'], { pack: DEAD });
      draw(G);
      const L = draw(G).replaceAll('\n', ' ');
      assert.ok(L.includes(ok ? 'It worked.' : 'It failed.'), k);
      apart();
      S.party[0].name = 'Andromolights';
      assert.ok(
        wrap(SKILLS[k][ok ? 'won' : 'lost'], 316).length +
          wrap(SKILLS[k][ok ? 'ok' : 'bad'].replaceAll('{who}', S.party[0].name), 316).length <=
          6,
        `${k} ${ok} does not fit`,
      );
    }
});

test('a game from before everybody had an attempt keeps what was tried', () => {
  const { S, r } = atDoor(['fighter', 'thief'], { pack: DEAD });
  r.tried = { k: 'door', ok: true };
  S.party[0].did = { door: 1 };
  const T = Saga.load(JSON.stringify(S)),
    q = Saga.roomOf(T);
  assert.deepEqual(q.tries, [{ k: 'door', ok: true, who: T.party[0].id }]);
  assert.equal(q.tried, undefined);
  assert.ok(T.party.every(m => !m.did));
  assert.ok(!Skills.canTry(T));
  assert.equal(Skills.attempt(T, 'sneak'), false, 'the door is open already');
  assert.ok(Skills.leaveDoor(T));
});

test('a game saved on the screen of the skills comes back to it, before and after the roll', () => {
  const q = atDoor(['fighter', 'thief'], { pack: DEAD });
  assert.equal(Saga.load(JSON.stringify(q.S)).stage, 'skills');
  const a = copy(q.S),
    b = copy(q.S);
  Skills.attempt(a, 'door');
  Skills.attempt(b, 'door');
  assert.deepEqual(a, b, 'loading does not roll again');
  const c = Saga.load(JSON.stringify(a));
  assert.equal(c.talk.said, a.talk.said);
  assert.ok(Skills.leaveResult(c));
});

test('the screen of the skills can be read, clicked and played with the keys', () => {
  for (const p of [
    ['fighter', 'paladin', 'ranger', 'cleric'],
    ['thief', 'mage', 'cleric', 'fighter'],
    ['fighter+mage', 'cleric+thief', 'ranger+cleric', 'paladin'],
  ]) {
    const { S, G, r } = atDoor(p, { pack: DEAD });
    assert.ok(draw(G).includes('Talk') || draw(G).includes('talks'));
    apart();
    const n = Skills.optionsAt(S).length;
    assert.ok(ui.hot.filter(b => b.tipKey?.skill).length === n + 1);
    assert.ok(key(G, '3'));
    assert.ok(r.tries);
    assert.ok(draw(G).includes('Continue'), 'the die lies there until somebody goes on');
    ui.now += 60000;
    assert.match(draw(G), /Needed|Bonus/);
    if (S.talk.roll) key(G, 'f');
    assert.ok(S.talk.said);
    draw(G);
    apart();
    for (let i = 0; i < 2 && S.stage === 'skills'; i++) {
      key(G, 'Escape');
      draw(G);
      apart();
    }
    assert.equal(S.stage, 'walk');
  }
  for (const k in SKILLS)
    for (const d of [SKILLS[k].d, SKILLS[k].news || '', SKILLS[k].pixel || '']) assert.ok(tw(d) <= 382, `${k} runs out of its row`);
  for (const k in SKILLS)
    for (const ok of [true, false]) {
      const q = until(ok, k, [SKILLS[k].cls || 'fighter'], { pack: DEAD });
      draw(q.G);
      draw(q.G);
      apart();
      Skills.leaveResult(q.S);
      if (q.S.stage === 'skills') {
        draw(q.G);
        apart();
        q.S.stage = 'prep';
        q.S.talk = null;
        assert.ok(!draw(q.G).includes('Use a skill'));
        apart();
      }
    }
});

test('the party stops at a closed door, and sees the room only after opening it', () => {
  const { S, G, r } = atDoor(['fighter', 'thief', 'cleric', 'mage'], { pack: DEAD }),
    L = S.levels[1],
    d = r.doors[0],
    hold = down => Walk.walkKey({ code: 'KeyW' }, down),
    k = `${r.x + 8},${r.y + 6}`;
  const walk = (n, until) => {
    for (let i = 0; i < n && !until(); i++) {
      if (S.stage === 'walk') hold(true);
      ui.hot = [];
      drawSaga(G, 0.05);
    }
    hold(false);
  };
  S.stage = 'walk';
  S.enc = S.talk = null;
  S.pos = Walk.outside(L, d, true);
  L.seen = {};
  L.things = [];
  G.halls();
  walk(40, () => S.stage !== 'walk');
  assert.equal(S.stage, 'skills');
  assert.equal(S.enc.room, r.id);
  assert.ok(!L.seen[k], 'nothing of the room has been seen');
  let s = draw(G);
  for (const w of ['Step back', 'Simply open it', 'closed']) assert.ok(s.includes(w), w);
  apart();
  assert.ok(!s.includes('Waiting inside'));
  assert.ok(tw('(Esc) Step back') <= 100, 'it fits its button');
  // Stepping back leaves the door closed, and the party is stopped again when it returns.
  const faces = () => {
    const p = Walk.walkPos(),
      off = p.a - Math.atan2(d.y + 0.5 - p.y, d.x + 0.5 - p.x);
    assert.ok(Math.cos(off) > 0.99, 'the party faces the door');
  };
  assert.ok(key(G, 'Escape'));
  faces();
  assert.equal(S.stage, 'walk');
  for (let i = 0; i < 20; i++) drawSaga(G, 0.05);
  assert.equal(S.stage, 'walk');
  S.pos = Walk.outside(L, d, true);
  G.halls();
  walk(40, () => S.stage !== 'walk');
  assert.equal(S.stage, 'skills');
  // Opening it leads straight into the room.
  assert.ok(key(G, 'f'));
  if (S.stage === 'talk') S.stage = 'prep';
  assert.equal(S.stage, 'prep');
  s = draw(G);
  assert.equal(S.enc.room, r.id);
  assert.ok(s.includes('Waiting inside'));
  apart();
  // Whoever thinks better of it is outside again, and still faces the door.
  assert.ok(key(G, 'Escape'));
  assert.equal(S.stage, 'walk');
  faces();
});

test('breaking in or sneaking in is the last thing at a door, and leads straight into the room', () => {
  for (const [k, c] of [
    ['door', 'fighter'],
    ['sneak', 'thief'],
  ]) {
    for (const ok of [true, false]) {
      const { S, r, G } = until(ok, k, [c, 'cleric'], { pack: DEAD });
      assert.ok(!Skills.canTry(S), 'nothing more can be tried');
      assert.equal(S.talk.gains.length > 0, ok, 'what works brings experience');
      assert.ok(draw(G).includes('Continue'));
      assert.ok(key(G, 'f'));
      assert.equal(S.stage, 'prep');
      assert.equal(S.enc.room, r.id);
      assert.ok(draw(G).includes('Waiting inside'));
    }
  }
});

test('a call to arms is heard once the party is in the room, however the door was opened, and at no other time', async () => {
  const { SFX } = await import('../pixel/sound.js'),
    was = { muster: SFX.muster, meet: SFX.meet };
  let heard = [];
  for (const k of ['muster', 'meet']) SFX[k] = () => heard.push(k);
  try {
    for (const [q, how] of [
      [atDoor(['fighter', 'cleric'], { pack: DEAD }), 'opened'],
      [until(true, 'door', ['fighter', 'cleric'], { pack: DEAD }), 'broken in'],
    ]) {
      heard = [];
      draw(q.G);
      assert.deepEqual(heard, []);
      assert.ok(key(q.G, 'f'));
      assert.equal(q.S.stage, 'prep');
      assert.deepEqual(heard, ['muster'], how);
      assert.ok(key(q.G, 'Escape'));
      assert.deepEqual(heard, ['muster'], 'not when stepping back');
    }
  } finally {
    Object.assign(SFX, was);
  }
});

// ---------- arrows, bolts, stones and knives

/** A fight of one class with one weapon, against a single enemy that does not die. */
function duel(cls, wep) {
  const { S } = atDoor([cls], { pack: DEAD });
  S.party[0].wep = wep;
  const F = battle(S),
    u = F.heroes[0];
  F.props = {};
  F.surf = {};
  for (const r of F.h) r.fill(0);
  const t = F.foes[0];
  for (const f of [...F.foes])
    if (f !== t) {
      f.dead = 1;
      f.x = f.y = 0;
    }
  Object.assign(u, { x: 4, y: 4 });
  Object.assign(t, { x: 8, y: 4, hp: 5000, max: 5000 });
  return { S, F, u, t };
}
const again = u => {
  u.acted = 0;
  u.cd = {};
};

test('every weapon that shoots or is thrown has a supply, and something to fight with when it is gone', () => {
  for (const c of ALL)
    for (const w of [...CHOICE[c], ...RARE[c]]) {
      const { S, F, u } = duel(c, w),
        Q = Saga.stockOf(S.party[0]);
      if (!armsOf(c, w).far) {
        assert.equal(Q, null);
        continue;
      }
      assert.ok(Q.n >= 4 && Q.left === Q.n && Q.ammo, `${c} ${w}`);
      assert.equal(u.shots, Q.n);
      u.shots = 0;
      const b = basicOf(u);
      assert.equal(F.blocked(u, b), '', `${c} with ${w} has nothing to do`);
    }
});

test('each shot is counted, and with none left the weapon says so', () => {
  const { F, u, t } = duel('ranger', 'bow'),
    b = basicOf(u),
    n = shotsOf(u, b);
  assert.ok(n > 0);
  assert.ok(F.use(u, b, t.x, t.y));
  assert.equal(u.shots, n - 1);
  while (u.shots) {
    again(u);
    u.hidden = 0;
    assert.ok(F.use(u, b, t.x, t.y));
  }
  again(u);
  assert.equal(F.blocked(u, b), 'No arrows left');
  assert.equal(F.use(u, b, t.x, t.y), false);
  assert.notEqual(basicOf(u), b);
});

test('two darts leave the hand at once, and the last one goes alone', () => {
  const c = ALL.find(k => [...CHOICE[k], ...RARE[k]].includes('darts')),
    { F, u, t } = duel(c, 'darts'),
    b = u.bar.find(k => shotsOf(u, k) !== undefined),
    n = u.shots;
  assert.equal(F.forecast(u, b, t.x, t.y).hits[0].times, 2);
  assert.ok(F.use(u, b, t.x, t.y));
  assert.equal(u.shots, n - 2);
  again(u);
  u.shots = 1;
  assert.equal(F.forecast(u, b, t.x, t.y).hits[0].times, undefined);
  assert.ok(F.use(u, b, t.x, t.y));
  assert.equal(u.shots, 0);
});

test('half of what was used is found again after a fight, and a rest brings back the remainder', () => {
  const { S, F, u } = duel('ranger', 'bow'),
    n = u.shots;
  u.shots = n - 5;
  Saga.won(S, F);
  assert.equal(Saga.stockOf(S.party[0]).left, n - 3);
  S.party[0].shot = n;
  assert.equal(Saga.shortOf(S).length, 1);
  const T = copy(S);
  T.stage = 'camp';
  T.camps = 1;
  Saga.camp(T);
  assert.equal(Saga.stockOf(T.party[0]).left, n);
  S.stage = 'town';
  assert.ok(Saga.sleep(S));
  assert.equal(Saga.stockOf(S.party[0]).left, n);
});

test('games and fights from before supplies were counted go on without running out', () => {
  const S = game(SEED, ['ranger']);
  delete S.party[0].shot;
  const T = Saga.load(JSON.stringify(S));
  assert.equal(Saga.stockOf(T.party[0]).left, WEAPONS[T.party[0].wep || 'bow'].carry);
  T.party[0].hp = 1;
  Market.settle(T);
  const { S: Q, F, u, t } = duel('ranger', 'bow'),
    b = basicOf(u);
  delete u.shots;
  delete u.quiver;
  for (let i = 0; i < 30; i++) {
    again(u);
    assert.ok(F.use(u, b, t.x, t.y));
  }
  Saga.won(Q, F);
  assert.ok(!Q.party[0].shot);
});

test('no result at a door is told in the same words again until all the others have been used, and every text fits', async () => {
  const { TOLD, textsOf, tell } = await import('../pixel/doorstep.js'),
    won = { ok: 'won', living: 'won', girl: 'won' },
    long = 'Andromolights',
    { SKILLS } = await import('../pixel/approach.js');
  for (const k in SKILLS)
    for (const how of Object.keys(TOLD[k])) {
      const L = textsOf(k, how);
      assert.ok(L.length >= 3, k + how);
      assert.equal(new Set(L).size, L.length);
      for (const t of k === 'talk' && how === 'ok' ? [SKILLS.talk.ok, ...L] : L) {
        assert.match(t, /^[ -~]+$/);
        const n = wrap(SKILLS[k][won[how] || 'lost'], 316).length + wrap(t.replaceAll('{who}', long), 316).length;
        assert.ok(n <= 6, `${n} lines: ${t}`);
      }
    }
  for (const [k, pack, flags, re] of [
    ['talk', DEAD, {}, null],
    ['talk', DEAD, { corvane: 1 }, /girl|fetch her|where she is/],
    ['talk', ['sworn', 'sworn'], { corvane: 1 }, null],
    ['door', DEAD, {}, null],
  ]) {
    const { S, r } = atDoor(['fighter'], { pack });
    S.flags = flags;
    const dice = S.s,
      L = Array.from({ length: 9 }, () => tell(S, r, k, true, 'Ash', !!flags.corvane));
    assert.equal(S.s, dice, 'no dice are used');
    for (let i = 1; i + 3 <= 9; i++) assert.equal(new Set(L.slice(i, i + 3)).size, 3);
    if (re) assert.ok(L.slice(0, 3).some(t => re.test(t)) && !L.some(t => /what they want/.test(t)));
    else if (k === 'talk') assert.ok(L.filter(t => /Nobody has ever asked/.test(t)).length <= 1);
  }
});
test('once the abbot has said whom they are looking for, the dead can be told, and are easier to talk to', () => {
  const need = (pack, corvane, kind) => {
    const { S } = atDoor(['fighter'], { pack, ...(kind && { kind }) });
    S.party[0].ab.cha = 10;
    if (corvane) S.flags.corvane = 1;
    const d = Skills.optionsAt(S).find(o => o.k === 'talk').d;
    assert.equal(/News of the girl/.test(d), !!corvane);
    assert.ok(Skills.attempt(S, 'talk'));
    assert.doesNotMatch(S.talk.said, corvane ? /what they want/ : /girl of nine|child/);
    return S.talk.roll.need;
  };
  assert.equal(need(DEAD, false) - need(DEAD, true), 4);
  assert.equal(need(['sworn', 'sworn'], false), need(['sworn', 'sworn'], true), 'the living know what they are doing');
  const { S } = atDoor(['fighter'], { pack: DEAD });
  delete S.heard;
  assert.ok(Skills.attempt(S, 'talk'), 'also in a game from before anything was written down');
});
