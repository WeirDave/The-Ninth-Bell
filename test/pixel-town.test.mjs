// The town of the pixel game: what everything costs, who can be hired, what answers do, and whether every screen can be drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GEAR, SPELLBOOK, PRAYERBOOK, CANTRIPS, FOES, about, explain, nameOf, rng } from '../pixel/rules.js';
import { TALENTS, TREE } from '../pixel/talents.js';
import { CHOICE, RARE, WEAPONS, armsOf, kitOf } from '../pixel/weapons.js';
import { makeMember, rollFor, CLASSES, LEANINGS, leaningOf } from '../pixel/party.js';
import { newGame, restock, toTown, load, levelAt, handles, descend, improved, speak } from '../pixel/saga.js';
import { TALK, EVENTS, BOSS, talkOf, optionsOf, textOf, GOALS } from '../pixel/story.js';
import * as M from '../pixel/market.js';
import { PAIRS, partsOf, isPair } from '../pixel/classes.js';
import { CORES, CORE_COST, SECOND_COST } from '../pixel/late.js';
import { seeded } from './seeded.mjs';

const SEED = +(process.env.SEED || 3),
  copy = q => JSON.parse(JSON.stringify(q));
function game(cls = 'mage', gold = 1000, seed = SEED) {
  const S = newGame(seed, makeMember({ name: 'Corvin', cls, race: 'human', ab: rollFor(cls, 'human', rng(seed)).ab }));
  S.gold = gold;
  S.stage = 'town';
  M.settle(S);
  return S;
}

// ---------- the screens, drawn on a canvas that only takes notes. All of this comes before the first test, as tests begin while the file still waits for an import.

// The dice of character creation, so that a failure can be repeated with the same SEED.
seeded(rng(SEED));
const over = [],
  words = [],
  pictures = [];
const context = c =>
  new Proxy(
    { canvas: c },
    {
      get: (o, k) =>
        k in o
          ? o[k]
          : k === 'drawImage'
            ? (s, x, y, w) => {
                if (c.main) pictures.push(s);
                if (c.main && s.height === 18) words.push([x, y, w]);
                if (c.main && s.height === 18 && (x < 0 || x + w > 481)) over.push([x, y, w]);
              }
            : () => {},
      set: (o, k, v) => {
        o[k] = v;
        return true;
      },
    },
  );
const canvasLike = main => {
  const c = { main, width: 0, height: 0, addEventListener() {}, style: {} };
  const q = context(c);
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
const { ui, wrap, tw, texts, lookOf } = await import('../pixel/draw.js'),
  { drawTown, openPlace, inPlace, townKey, drawBehind, lessonOf } = await import('../pixel/town.js'),
  { drawTalk, talkKey, hasFace, isRolling, endRoll } = await import('../pixel/talk.js'),
  { sheet, openSheet, sheetKey } = await import('../pixel/character.js'),
  { SPOTS, NUMBERS, held, lookAt, mark, shade } = await import('../pixel/doll.js');
/** The button about something, and the one with these words on it. */
const spotOf = f => ui.hot.find(b => b.tipKey && f(b.tipKey)),
  press = re => {
    const b = ui.hot.find(q => re.test(q.s || ''));
    assert.ok(b, `no button ${re}, only ${ui.hot.map(q => q.s).filter(Boolean)}`);
    b.fn();
  };
/** Everything on the shelves of a shop, page by page, also what the person who is shown cannot use. `draw` shows the screen once more. */
function wares(draw) {
  const all = ui.hot.find(b => b.tipKey?.showall),
    L = [];
  if (all) {
    all.fn();
    draw();
  }
  for (;;) {
    const page = ui.hot.filter(b => b.tipKey?.good);
    if (L.some(b => b.tipKey.good === page[0].tipKey.good)) return L;
    L.push(...page);
    const next = ui.hot.find(b => b.tipKey?.shelf);
    if (!next) return L;
    next.fn();
    draw();
  }
}
function stageOf(S) {
  const G = {
    S,
    went: [],
    act: fn => fn(G.S) !== false,
    go: s => {
      S.stage = s;
    },
    menu() {},
    party() {},
    character: id => openSheet(id),
    talk: id => G.went.push(id),
    descend: d => G.went.push(d),
  };
  return G;
}
/** No two words that were drawn lie over each other. The shadow of a letter is not a word, so the same place twice is allowed. */
const assertApart = () => {
  const L = words.filter(q => q[1] < 228);
  for (const [i, a] of L.entries())
    for (const b of L.slice(i + 1))
      if ((Math.abs(a[1] - b[1]) < 7 && a[1] !== b[1] + 1 && a[1] + 1 !== b[1]) || (a[1] === b[1] && a[0] !== b[0]))
        assert.ok(a[0] + a[2] <= b[0] + 1 || b[0] + b[2] <= a[0] + 1, `${a} | ${b}`);
};
const frame = (G, draw, x = -1, y = -1) => {
  ui.now += 5000;
  ui.ptr = { x, y };
  ui.tip = ui.hot.findLast(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h)?.tipKey || null;
  ui.hot = [];
  draw();
};

test('people are hired for their fee, up to a party of four, in any mix of classes', () => {
  const S = game();
  for (let i = 0; i < 3; i++) {
    const m = S.recruits[0],
      before = S.gold;
    assert.equal(M.hire(S, m.id), true);
    assert.equal(S.gold, before - m.paid);
    assert.equal(S.party.at(-1), m);
    assert.ok(!S.recruits.includes(m));
    assert.equal(m.fee, undefined);
  }
  assert.equal(M.hire(S, S.recruits[0].id), false, 'a fifth person');
  assert.equal(S.party.length, 4);
  assert.equal(new Set(S.party.map(m => m.id)).size, 4);
  const T = game('thief');
  T.recruits.forEach(m => {
    m.cls = 'thief';
  });
  for (let i = 0; i < 3; i++) assert.ok(M.hire(T, T.recruits[0].id));
  assert.ok(T.party.every(m => m.cls === 'thief'));
  const P = game('mage', 0),
    same = copy(P),
    dear = P.recruits.reduce((a, b) => (b.fee > a.fee ? b : a));
  assert.equal(M.hire(P, dear.id), false);
  assert.equal(M.hire(P, 'nobody'), false);
  assert.deepEqual(copy(P), same, 'a refusal changes nothing');
});

test('somebody hired by mistake can be sent back for the whole fee, and what they carry stays', () => {
  const S = game(),
    id = S.recruits[0].id,
    gold = S.gold,
    fee = S.recruits[0].fee;
  M.hire(S, id);
  S.party[1].finds.push('boots');
  S.party[1].pack = [{ k: 'short', plus: 1, shot: 0 }];
  assert.equal(M.refundOf(S, S.party[1]), fee);
  assert.equal(M.dismiss(S, id), true);
  assert.equal(S.gold, gold);
  assert.deepEqual(S.party[0].pack, ['boots', { k: 'short', plus: 1, shot: 0 }]);
  assert.equal(S.recruits.find(m => m.id === id).fee, fee);
  assert.equal(M.dismiss(S, S.party[0].id), false, 'the first of the party cannot be sent away');
  assert.equal(S.party.length, 1);
});

test('an old companion waits at the inn for nothing, and the inn and the shop are new after a trip', () => {
  const S = game(),
    id = S.recruits[0].id;
  M.hire(S, id);
  const faces = S.recruits.map(m => m.id).join();
  assert.equal(M.settle(S), false, 'nothing changes during one visit');
  toTown(S);
  assert.equal(M.settle(S), true);
  assert.notEqual(S.recruits.map(m => m.id).join(), faces);
  assert.equal(M.refundOf(S, S.party[1]), 0);
  const gold = S.gold;
  M.dismiss(S, id);
  assert.equal(S.gold, gold);
  toTown(S);
  M.settle(S);
  assert.equal(S.recruits.filter(m => m.id === id).length, 1);
  assert.equal(S.recruits.find(m => m.id === id).fee, 0);
  assert.ok(M.hire(S, id));
  assert.equal(S.gold, gold);
  assert.equal(M.refundOf(S, S.party[1]), 0, 'and never pays anything back');
  restock(S);
  M.settle(S);
  assert.ok(!S.recruits.some(m => m.id === id), 'nobody is in two places');
});

test('the chapel heals, binds wounds for nothing, blesses once and calls back the dead', () => {
  const S = game(),
    hero = S.party[0],
    max = M.maxOf(hero);
  M.hire(S, S.recruits[0].id);
  const m = S.party[1];
  assert.equal(M.heal(S, hero.id), false, 'nobody pays for nothing');
  hero.hp = 1;
  let gold = S.gold;
  const c = M.healCost(hero);
  assert.ok(c > 0);
  assert.ok(M.heal(S, hero.id));
  assert.equal(hero.hp, max);
  assert.equal(S.gold, gold - c);
  hero.hp = 1;
  m.hp = 1;
  const both = M.healAllCost(S);
  gold = S.gold;
  assert.ok(M.healAll(S));
  assert.equal(S.gold, gold - both);
  assert.equal(m.hp, M.maxOf(m));
  S.gold = 0;
  hero.hp = 1;
  assert.equal(M.heal(S, hero.id), false);
  assert.ok(M.tend(S));
  assert.equal(hero.hp, Math.ceil(max / 2));
  assert.equal(M.tend(S), false);
  S.gold = 500;
  assert.ok(M.bless(S));
  assert.equal(S.next.blessed, 1);
  assert.equal(M.bless(S), false);
});

test('what is bought goes into a bag, and is worn, handed over and sold for half only when somebody says so', () => {
  const S = game('fighter'),
    [f] = S.party;
  M.hire(S, S.recruits[0].id);
  const o = S.party[1];
  S.gold = 1000;
  S.stock = ['sword2', 'cinder', 'cloak'];
  for (const id in GEAR) {
    assert.ok(M.priceOf(id) >= 50, id);
    assert.equal(M.worthOf(id), Math.floor(M.priceOf(id) / 2));
  }
  let gold = S.gold;
  assert.ok(M.buy(S, 'sword2', f.id));
  assert.equal(S.gold, gold - M.priceOf('sword2'));
  assert.deepEqual([f.finds, f.pack], [[], ['sword2']], 'nobody puts it on');
  assert.ok(!S.stock.includes('sword2'));
  assert.equal(M.buy(S, 'sword2', f.id), false, 'it is sold');
  assert.ok(M.buy(S, 'cinder', f.id));
  assert.ok(M.equip(S, f.id, 0));
  assert.ok(M.equip(S, f.id, 0));
  assert.deepEqual([f.finds, f.wep], [['cinder'], 'broad'], 'one weapon at a time');
  assert.deepEqual(f.pack, [{ k: 'sword', plus: 0, shot: 0 }, 'sword2'], 'and the old one is in the bag');
  f.pack.shift();
  assert.ok(M.buy(S, 'cloak', f.id), 'anybody can carry anything');
  assert.equal(M.whyWear('cloak', f), 'Cannot use it');
  assert.equal(M.equip(S, f.id, 1), false);
  assert.ok(M.handOver(S, f.id, 1, o.id));
  assert.deepEqual([f.pack, o.pack], [['sword2'], ['cloak']]);
  assert.equal(M.handOver(S, f.id, 0, f.id), false);
  assert.equal(M.handOver(S, f.id, 9, o.id), false);
  gold = S.gold;
  assert.ok(M.sell(S, f.id, 0));
  assert.equal(S.gold, gold + M.worthOf('sword2'));
  assert.equal(M.sell(S, f.id, 0), false);
  assert.equal(M.takeOff(S, f.id, 'cinder'), false, 'a weapon is only changed for another');
  S.gold = 24;
  assert.equal(M.buyPotion(S, S.party[0].id), false);
  S.gold = 25;
  const n = S.potions;
  assert.ok(M.buyPotion(S, S.party[0].id));
  assert.equal(S.potions, n + 1);
  assert.equal(S.gold, 0);
});

test('a weapon is sold for half of its price and half of what its improvements cost', () => {
  const S = game('thief', 0),
    m = S.party[0];
  for (const [it, n] of [
    [{ k: 'knives', plus: 0 }, 25],
    [{ k: 'knives', plus: 1 }, 45],
    [{ k: 'knives', plus: 2 }, 80],
    [{ k: 'knives', plus: 3 }, 130],
  ])
    assert.equal(M.worthOf(it), n);
  for (const k in WEAPONS)
    assert.equal(M.worthOf(M.newArm(k)), Math.floor((WEAPONS[k].cost || M.PLAIN) / 2), 'never more than half of what he asks');
  Object.assign(m, { wep: 'knives', trod: 1 });
  m.plus.w = 2;
  m.pack = [M.newArm('short')];
  assert.ok(M.equip(S, m.id, 0));
  assert.equal(M.called(m, 'w'), 'Short Sword', 'improvements stay with the old weapon');
  assert.equal(S.gold, 0, 'nothing is sold by itself');
  assert.ok(M.sell(S, m.id, 0));
  assert.equal(S.gold, 80);
});

test('somebody else in the party can get a weapon, with its improvements', () => {
  const S = game('fighter'),
    [a] = S.party,
    b = { ...copy(a), id: 'x1', name: 'Tam', wep: 'mace' };
  S.party.push(b);
  a.wep = 'sword';
  a.pack = [{ k: 'short', plus: 2, shot: 0 }];
  assert.ok(M.handOver(S, a.id, 0, 'x1'));
  assert.ok(M.equip(S, 'x1', 0));
  assert.deepEqual([M.called(a, 'w'), M.called(b, 'w'), b.pack.map(M.nameOf)], ['Long Sword', 'Short Sword +2', ['Mace']]);
});

test('a game that was saved with one bag for the whole party gives it to the first of them', () => {
  const S = game('thief', 500);
  S.party[0].finds = ['cloak'];
  M.hire(S, S.recruits[0].id);
  const old = copy(S);
  for (const m of [...old.party, ...old.recruits]) delete m.pack;
  delete old.deals;
  Object.assign(old, { bag: ['sword2', 'ring'], sold: 'boots', forged: [{ id: 'm1', gold: 40 }] });
  const T = load(JSON.stringify(old));
  assert.deepEqual([T.party[0].pack, T.party[0].finds, T.gold], [['sword2', 'ring'], ['cloak'], S.gold]);
  for (const k of ['bag', 'sold', 'forged']) assert.ok(!(k in T), k);
  assert.equal(M.undo(T), false);
  assert.deepEqual(load(JSON.stringify(T)).party[0].pack, ['sword2', 'ring'], 'and only once');
  delete old.bag;
  assert.ok(load(JSON.stringify(old)));
});

test('the shop always has something that the party can use', () => {
  for (const cls in CLASSES)
    for (let s = 1; s < 12; s++) {
      const S = game(cls, 0, s * 7 + SEED);
      assert.equal(new Set(S.stock).size, 3);
      assert.ok(
        S.stock.some(id => M.fits(id, S.party[0])),
        cls,
      );
    }
});

test('whatever can be worn is sold at the forge, and only the lantern in the shop of Pell', () => {
  const S = game('fighter', 5000),
    [m] = S.party,
    G = stageOf(S),
    goods = place => {
      const draw = () => {
        words.length = 0;
        frame(G, () => drawTown(G));
        assertApart();
      };
      openPlace(place);
      draw();
      const L = wares(draw);
      assert.ok(L.every(b => b.y + b.h <= 144 && b.x + b.w <= 236));
      return L.map(b => b.tipKey.good);
    };
  over.length = 0;
  for (const id in GEAR) {
    S.stock = [id];
    const pell = id === 'lantern';
    assert.deepEqual([goods('shop').includes(id), goods('forge').includes(id)], [pell, !pell], id);
  }
  // The most that there can be at once: every weapon that Bastien has, and three finds.
  S.stock = ['plate+2', 'shield+1', 'dirk+3-flame'];
  assert.deepEqual(goods('shop'), ['potion', ...M.brewsFor(S), 'camp']);
  assert.equal(M.brewsFor(S).length, 5);
  for (let v = 0; v < 12; v++) {
    S.visit = S.made = v;
    assert.deepEqual(goods('forge').slice(0, 3), S.stock);
  }
  spotOf(t => t.good === 'plate+2').fn();
  frame(G, () => drawTown(G));
  press(/Buy: 200 gold/);
  assert.deepEqual([S.gold, m.pack, S.stock], [4800, ['plate+2'], ['shield+1', 'dirk+3-flame']]);
  // Bastien asks everybody the same.
  for (const fame of [-9, 9]) assert.equal(M.askedFor({ ...S, fame }, 'shield+1'), M.priceOf('shield+1'));
  openPlace();
  assert.deepEqual(over, []);
});

test('the smith improves each thing three times, for 40, 70 and 100 gold', () => {
  const S = game(),
    m = S.party[0],
    paid = [];
  for (let i = 0; i < 3; i++) {
    const was = S.gold;
    assert.ok(M.forge(S, m.id, 'w'));
    paid.push(was - S.gold);
  }
  assert.deepEqual(paid, [40, 70, 100]);
  assert.equal(m.plus.w, 3);
  assert.equal(M.forge(S, m.id, 'w'), false);
  assert.match(M.called(m, 'w'), /\+3$/);
  S.gold = 39;
  assert.equal(M.forge(S, m.id, 'a'), false);
});

test('whoever has been below can still buy an ordinary weapon', () => {
  const S = game('thief', M.PLAIN),
    m = S.party[0];
  m.wep = 'knives';
  m.trod = 1;
  m.plus.w = 1;
  assert.ok(!M.trade(S, m.id, 'short'), 'no longer for nothing');
  S.gold--;
  assert.ok(!M.buyWeapon(S, m.id, 'short'), 'too dear');
  S.gold++;
  assert.ok(M.buyWeapon(S, m.id, 'short'));
  assert.equal(S.gold, 0);
  assert.equal(M.called(m, 'w'), 'Throwing Knives +1', 'still in hand');
  assert.ok(M.equip(S, m.id, 0));
  assert.equal(M.called(m, 'w'), 'Short Sword');
  assert.deepEqual(m.pack.map(M.nameOf), ['Throwing Knives +1']);
  m.pack = [M.newArm('halberd')];
  assert.equal(M.equip(S, m.id, 0), false, 'a thief cannot use it');
});

test('everything done with things in town can be taken back in turn, until the party goes down', () => {
  const S = game('fighter', 2000),
    m = S.party[0],
    shield = Object.keys(GEAR).find(k => GEAR[k].hand && M.fits(k, m));
  S.deepest = 5;
  S.party.push({ ...copy(m), id: 'x1', name: 'Tam', goods: undefined });
  S.stock = ['cinder', 'boots', 'cloak'];
  m.finds = [shield];
  m.shot = 3;
  const states = [],
    now = () => copy([S.gold, S.potions, S.camps || 0, S.stock, S.party.map(q => ({ ...q, pack: q.pack || [] }))]),
    step = f => {
      states.push(now());
      assert.ok(f());
    };
  assert.equal(M.undo(S), false, 'nothing yet');
  step(() => M.trade(S, m.id, 'halberd'));
  assert.deepEqual([m.finds, m.pack], [[], [shield]], 'no hand is free for the shield');
  step(() => M.forge(S, m.id, 'w'));
  step(() => M.forge(S, m.id, 'a'));
  step(() => M.buyWeapon(S, m.id, M.rarities(S)[0]));
  step(() => M.buyWeapon(S, m.id, 'spear'));
  step(() => M.equip(S, m.id, 2));
  step(() => M.sell(S, m.id, 2));
  step(() => M.temper(S, m.id, 'ember'));
  step(() => M.buy(S, 'cinder', 'x1'));
  step(() => M.handOver(S, 'x1', 0, m.id));
  step(() => M.buyPotion(S, S.party[0].id));
  step(() => M.buyCamp(S, S.party[0].id));
  const T = load(JSON.stringify(S));
  assert.ok(M.undo(T), 'also in a game that was saved and loaded');
  while (states.length) {
    assert.ok(M.undo(S));
    assert.deepEqual(now(), states.pop());
  }
  assert.equal(M.undo(S), false);
  assert.ok(M.sell(S, m.id, 0) === false);
  m.pack = ['cinder'];
  assert.ok(M.sell(S, m.id, 0));
  S.gold = 0;
  assert.equal(M.undo(S), false, 'the gold has to be there to give back');
  S.gold = 500;
  assert.ok(M.forge(S, m.id, 'w'));
  descend(S, 1);
  assert.equal(M.undo(S), false, 'not after a trip');
  m.pack = ['cinder'];
  assert.ok(M.equip(S, m.id, 0));
  assert.ok(!S.deals, 'in the halls nothing is written down');
});

test('at the forge a click only marks something, and the button below it improves, buys or takes back', () => {
  over.length = 0;
  for (const cls of Object.keys(CHOICE))
    for (const s of ['w', 'a'])
      for (const deepest of [0, 5]) {
        const S = game(cls, 500),
          G = stageOf(S),
          m = S.party[0],
          draw = () => {
            words.length = 0;
            frame(G, () => drawTown(G));
            assertApart();
          },
          names = () => ui.hot.map(b => b.s).filter(Boolean);
        S.deepest = deepest;
        m.name = 'Bartholomew';
        openPlace('forge');
        draw();
        assert.ok(!names().some(n => /Improve|Undo|Buy/.test(n)));
        spotOf(t => t.place === { w: 'weapon', a: 'armour' }[s]).fn();
        draw();
        assert.equal(S.gold, 500, 'nothing is paid yet');
        press(/Improve: 40 gold/);
        assert.deepEqual([S.gold, m.plus[s]], [460, 1]);
        draw();
        assert.ok(townKey(G, { key: 'Enter', code: 'Enter' }), 'the key does the same');
        assert.equal(S.gold, 390);
        draw();
        for (let i = 0; i < 2; i++) {
          press(/^Undo/);
          draw();
        }
        assert.deepEqual([S.gold, m.plus[s] || 0], [500, 0]);
        assert.ok(!names().some(n => /Undo/.test(n)));
      }
  assert.deepEqual(over, []);
});

test('the forge says of everything that is worn, but weapons and body armour, that it cannot be improved', () => {
  over.length = 0;
  const says = () =>
    [...texts.keys()]
      .map(q => q.replace(/#.*$/, ''))
      .join(' ')
      .replace(/ +/g, ' ')
      .includes('Bastien only improves weapons and body armour.');
  for (const cls of Object.keys(CHOICE)) {
    const finds = Object.keys(GEAR).filter(k => !GEAR[k].rolled && GEAR[k].cls.includes(cls));
    for (const shop of ['forge', 'shop'])
      for (const k of [null, ...(shop === 'forge' ? finds : [])]) {
        const S = game(cls, 500),
          G = stageOf(S);
        S.party[0].finds = k ? [k] : [];
        openPlace(shop);
        frame(G, () => drawTown(G));
        const spots = ui.hot.filter(b => b.tipKey?.spot !== undefined).map(b => b.tipKey);
        assert.ok(spots.length > 5);
        for (const t of spots) {
          spotOf(q => q.spot === t.spot).fn();
          texts.clear();
          frame(G, () => drawTown(G));
          assert.equal(says(), shop === 'forge' && !['weapon', 'armour'].includes(t.place), `${shop}, ${cls}, ${k}, ${t.place}`);
        }
      }
  }
  openPlace();
  assert.deepEqual(over, []);
});

test('in a shop somebody buys, equips, gives and sells with a button for each', () => {
  over.length = 0;
  const S = game('thief', 500),
    G = stageOf(S),
    m = S.party[0],
    draw = () => {
      words.length = 0;
      frame(G, () => drawTown(G));
      assertApart();
    },
    go = f => {
      f();
      draw();
    };
  m.wep = 'knives';
  m.trod = 1;
  S.party.push({ ...copy(m), id: 'x1', name: 'Andromolight' });
  lookAt(m.id);
  openPlace('forge');
  draw();
  go(() => spotOf(t => t.good === 'short').fn());
  assert.equal(S.gold, 500);
  go(() => press(/Buy: 50 gold/));
  assert.deepEqual([S.gold, m.wep, held.sel], [450, 'knives', { pack: 0 }], 'what was bought is marked in the bag');
  go(() => press(/^Give to/));
  go(() => press(/^Cancel/));
  go(() => press(/^Give to/));
  go(() => spotOf(t => t.give === 'x1').fn());
  assert.deepEqual([m.pack, S.party[1].pack.length], [[], 1]);
  go(() => spotOf(t => t.member === 'x1').fn());
  assert.equal(held.who, 'x1');
  go(() => spotOf(t => t.pack === 0).fn());
  go(() => press(/Equip/));
  assert.equal(S.party[1].wep, 'short');
  go(() => spotOf(t => t.pack === 0).fn());
  go(() => press(/Sell: 25 gold/));
  assert.deepEqual([S.gold, S.party[1].pack], [475, []]);
  assert.ok(townKey(G, { key: 'ArrowRight' }));
  assert.equal(held.who, m.id, 'the arrows turn to the next person');
  assert.ok(!spotOf(t => t.good === 'halberd'), 'a thief is not shown what only others can use');
  go(() => spotOf(t => t.showall).fn());
  go(() => spotOf(t => t.good === 'halberd').fn());
  assert.ok(texts.size);
  go(() => press(/Buy: 50 gold/));
  assert.ok(!ui.hot.some(b => /Equip/.test(b.s || '')), 'a thief cannot use it, only carry it');
  assert.ok(townKey(G, { key: 'Escape' }));
  assert.deepEqual([held.sel, inPlace()], [null, 'forge'], 'Escape takes back the mark first');
  townKey(G, { key: 'Escape' });
  assert.equal(inPlace(), null);
  assert.deepEqual(over, []);
});

test('a double click on something in the bag equips it', () => {
  const S = game('thief', 500),
    G = stageOf(S),
    m = S.party[0],
    click = (i, ms) => {
      ui.now += ms;
      spotOf(t => t.pack === i).fn();
      ui.hot = [];
      drawTown(G);
    },
    fresh = (...pack) => {
      S.stage = 'town';
      Object.assign(m, { wep: 'knives', pack: pack.map(M.newArm), finds: [] });
      mark(null);
      ui.now += 5000;
      ui.hot = [];
      drawTown(G);
    };
  lookAt(m.id);
  openPlace('forge');
  fresh('short');
  click(0, 0);
  assert.deepEqual([m.wep, held.sel], ['knives', { pack: 0 }], 'one click only marks');
  click(0, 200);
  assert.equal(m.wep, 'short');
  assert.equal(SPOTS[held.sel.spot].place, 'weapon', 'the place that it went to is marked');
  click(0, 200);
  assert.deepEqual([m.wep, held.sel], ['short', { pack: 0 }], 'a third click does not put the old one back on');
  fresh('short');
  click(0, 0);
  click(0, 2000);
  assert.equal(m.wep, 'knives', 'two slow clicks are not a double click');
  fresh('short', 'short');
  click(0, 0);
  click(1, 200);
  assert.deepEqual([m.wep, held.sel], ['knives', { pack: 1 }], 'nor are clicks on two things');
  fresh('halberd');
  click(0, 0);
  click(0, 200);
  assert.deepEqual([m.wep, held.sel], ['knives', { pack: 0 }], 'what cannot be used is only marked');
  fresh('short');
  S.stage = 'fight';
  click(0, 0);
  click(0, 200);
  assert.equal(m.wep, 'knives', 'nothing is exchanged in a fight');
  S.stage = 'town';
  openPlace();
});

test('the line at the top always says what to do next', () => {
  const S = game('mage', 200),
    at = () => M.advice(S).place;
  assert.equal(at(), 'odile');
  S.flags.odile = 1;
  assert.equal(at(), 'inn');
  assert.equal(M.goalPlace(GOALS(S)), 'inn');
  while (S.party.length < 4) {
    S.gold = 200;
    M.hire(S, S.recruits[0].id);
  }
  assert.equal(at(), 'shop', 'a skeleton to learn on');
  S.flags.drill = 1;
  assert.equal(at(), 'talents');
  for (const m of S.party) m.points = 0;
  assert.equal(at(), 'gate');
  S.party[2].hp = 1;
  assert.equal(at(), 'chapel');
  M.tend(S);
  S.party[1].points = 1;
  assert.equal(at(), 'talents');
  S.party[1].points = 0;
  S.party[3].hp = Math.ceil(M.maxOf(S.party[3]) / 2);
  S.gold = 500;
  S.deepest = 2;
  assert.equal(at(), 'chapel', 'half of the hit points are not "ready"');
  assert.ok(M.healAll(S));
  assert.equal(at(), 'forge');
  assert.match(M.advice(S).t, /or go to the abbey gate/, 'the forge is only a suggestion');
  const G = stageOf(S);
  openPlace();
  ui.hot = [];
  drawTown(G);
  assert.equal(at(), 'forge', 'seeing the street is not a visit');
  spotOf(t => t.place === 'forge').fn();
  assert.equal(inPlace(), 'forge');
  assert.ok(S.gold >= M.forgeCost(S.party[0], 'w'), 'there is still gold for an improvement');
  assert.equal(at(), 'gate', 'the forge has been visited');
  S.deepest = 5;
  S.gold = 5000;
  assert.equal(at(), 'gate', 'the bronze does not bring it back either');
  assert.equal(M.advice(load(JSON.stringify(S))).place, 'gate', 'a saved game remembers it');
  toTown(S);
  assert.equal(at(), 'forge', 'after the next trip it is named again');
  openPlace();
  S.deepest = 2;
  S.gold = 0;
  assert.equal(at(), 'gate');
  const P = game('thief', 0);
  P.flags.odile = 1;
  P.party[0].points = 0;
  assert.equal(M.advice(P).place, 'inn', 'nobody goes down alone, with gold or without');
  assert.deepEqual(M.levelsOpen(P), [1]);
  P.deepest = 4;
  assert.deepEqual(M.levelsOpen(P), [1, 2, 3, 4]);
});

test('the line at the top never calls a party ready that has wounds or used spells, and an errand does not hide a wound', () => {
  const S = game('mage', 0),
    m = S.party[0],
    at = () => M.advice(S).place;
  S.party.push({ ...copy(m), id: 'q', points: 0, traded: 1 });
  S.flags.odile = S.flags.drill = 1;
  m.points = 0;
  m.traded = 1;
  assert.equal(at(), 'gate');
  m.spent = { [m.spells[0]]: 1 };
  assert.equal(at(), 'inn');
  assert.match(M.advice(S).t, /Sleep at the inn/);
  m.spent = {};
  assert.equal(at(), 'gate');
  m.hp = Math.floor(M.maxOf(m) * 0.7);
  assert.equal(at(), 'gate', 'without gold the chapel can do nothing more');
  S.gold = 20;
  assert.equal(at(), 'chapel');
  m.hp = M.maxOf(m);
  S.gold = 0;
  Object.assign(S.flags, { tam: 1 });
  S.deepest = 2;
  assert.equal(at(), 'edda');
  m.hp = 1;
  assert.equal(at(), 'chapel');
  m.hp = M.maxOf(m);
  // A point that has to wait for a second one is no reason to open the talents.
  S.flags = { odile: 1, drill: 1 };
  S.deepest = 0;
  m.level = 6;
  m.points = 1;
  m.talents = TREE.mage.slice(0, 2).flat();
  assert.equal(at(), 'gate');
  m.points = 2;
  assert.equal(at(), 'talents');
});

test('an old companion waits at the inn until the game ends, and the page asks before letting one go', () => {
  const S = game('fighter', 400),
    G = stageOf(S),
    id = S.recruits[0].id,
    look = () => {
      words.length = 0;
      frame(G, () => drawTown(G));
    },
    small = f => ui.hot.findLast(b => b.x === 346 && b.y === f);
  M.hire(S, id);
  const m = S.party[1];
  m.trod = 1;
  for (let trip = 0; trip < 4; trip++) {
    S.made++;
    restock(S);
    M.settle(S);
    if (!trip) {
      openPlace('hire');
      frame(G, () => drawTown(G));
      ui.hot.findLast(b => b.tipKey?.member === id).fn();
      words.length = 0;
      frame(G, () => drawTown(G));
      assertApart();
      small(181).fn();
      assert.equal(S.party.length, 2, 'the first click only asks');
      look();
      assertApart();
      small(202).fn();
      look();
      small(181).fn();
      look();
      small(181).fn();
      assert.equal(S.party.length, 1);
      look();
      assertApart();
    }
    const T = load(JSON.stringify(S)),
      q = T.recruits.find(o => o.id === id);
    assert.ok(q, `still there after ${trip} trips`);
    assert.equal(q.fee, 0);
    assert.ok(M.isFriend(T, q));
    assert.ok(S.recruits.length < 10);
    assert.equal(new Set(S.recruits.map(o => o.id)).size, S.recruits.length);
  }
  // Hired and let go again on the same visit, a friend stays a friend.
  assert.ok(M.hire(S, id));
  assert.ok(M.dismiss(S, id));
  S.made++;
  restock(S);
  M.settle(S);
  assert.ok(S.recruits.some(o => o.id === id));
  // However many wait, everybody can be seen and chosen.
  for (let i = 0; i < 9; i++) S.friends.push({ ...copy(S.friends[0]), id: 'old' + i, name: 'Bartholomew' });
  S.made++;
  restock(S);
  M.settle(S);
  assert.equal(S.recruits.length, 12);
  openPlace('hire');
  words.length = 0;
  over.length = 0;
  look();
  assert.deepEqual(over, []);
});

test('a double click on "Hire" hires somebody, and does not send them back at once', () => {
  const S = game('fighter', 400),
    G = stageOf(S),
    draw = () => frame(G, () => drawTown(G)),
    press = () => {
      ui.hot.findLast(b => b.x === 346 && b.y === 181).fn();
      draw();
    };
  openPlace('hire');
  draw();
  ui.hot.findLast(b => b.tipKey?.hire === S.recruits[0].id).fn();
  draw();
  press();
  assert.equal(S.party.length, 2);
  // Every picture here is five seconds after the last one.
  ui.now -= 4800;
  press();
  assert.equal(S.party.length, 2);
  press();
  assert.equal(S.party.length, 1, 'later it is meant');
});

test('nobody pays for a night that brings nothing back, and other spells can be chosen without one', () => {
  const S = game('mage', 100),
    G = stageOf(S),
    find = k => ui.hot.find(b => b.tipKey?.[k]);
  openPlace('inn');
  frame(G, () => drawTown(G));
  find('sleep').fn();
  assert.deepEqual([S.stage, S.gold], ['town', 100], 'a night would bring nothing back');
  find('choose').fn();
  assert.equal(S.stage, 'spells');
  assert.equal(S.gold, 100);
  assert.ok(S.anew, 'the page does not say that a night has passed');
  S.stage = 'town';
  S.party[0].spent = { [S.party[0].spells[0]]: 1 };
  frame(G, () => drawTown(G));
  find('choose').fn();
  assert.equal(S.stage, 'town', 'somebody who is tired sleeps first');
  find('sleep').fn();
  assert.equal(S.gold, 100 - 3);
  assert.equal(S.stage, 'spells');
  const F = game('fighter', 100),
    H = stageOf(F);
  openPlace('inn');
  frame(H, () => drawTown(H));
  assert.ok(!find('choose'), 'nobody here has spells');
});

test('bell bronze is worked into a weapon twice, from the fifth level on, and is seen and kept', () => {
  const S = game('fighter', 900),
    G = stageOf(S),
    m = S.party[0];
  S.deepest = 4;
  assert.equal(M.temper(S, m.id, 'ember'), false);
  openPlace('forge');
  frame(G, () => drawTown(G));
  assert.ok(!ui.hot.some(b => b.tipKey?.bronze));
  S.deepest = 5;
  m.name = 'Bartholomew';
  frame(G, () => drawTown(G));
  ui.hot.find(b => b.tipKey?.bronze).fn();
  over.length = 0;
  for (const c of Object.keys(CORES)) {
    frame(G, () => drawTown(G));
    ui.hot.find(b => b.tipKey?.core === c).fn();
    words.length = 0;
    frame(G, () => drawTown(G));
    assertApart();
  }
  const plain = lookOf(m);
  assert.ok(townKey(G, { key: 'Enter', code: 'Enter' }));
  assert.equal(m.core, 'weight');
  assert.equal(S.gold, 900 - CORE_COST);
  assert.notEqual(lookOf(m), plain);
  assert.equal(M.temper(S, m.id, 'ember'), false, 'too little gold for a second kind');
  S.gold = 5000;
  assert.equal(M.temper(S, m.id, 'weight'), false, 'not the same again');
  townKey(G, { key: 'Enter', code: 'Enter' });
  assert.ok(!m.core2, 'a double press buys only one');
  ui.now += 2000;
  words.length = 0;
  frame(G, () => drawTown(G));
  assertApart();
  assert.ok(townKey(G, { key: 'Enter', code: 'Enter' }));
  assert.ok(m.core2 && m.core2 !== 'weight');
  assert.equal(S.gold, 5000 - SECOND_COST);
  assert.equal(M.temper(S, m.id, 'toll'), false, 'and no third');
  ui.now -= 2000;
  words.length = 0;
  frame(G, () => drawTown(G));
  assertApart();
  assert.deepEqual(over, []);
  assert.equal(load(JSON.stringify(S)).party[0].core, 'weight');
  m.wep = 'axe';
  assert.equal(m.core, 'weight', 'it stays with the person');
  for (const k in GEAR)
    if (GEAR[k].slot) for (const c in CORES) assert.ok(wrap(`${GEAR[k].d} ${CORES[c].s}`, 458).length <= 2, `${k} with ${c}`);
});

test('what the last levels hold is not found or sold before the party has reached them', () => {
  const late = Object.keys(GEAR).filter(k => GEAR[k].late);
  assert.ok(late.length >= 8);
  for (let s = 0; s < 40; s++) {
    const S = game('fighter', 0, SEED + s);
    S.deepest = s % 5;
    S.made++;
    M.settle(S);
    assert.ok(!S.stock.some(k => late.includes(k)));
  }
  const seen = new Set();
  for (let s = 0; s < 60; s++) {
    const S = game('ranger', 0, SEED + s);
    S.deepest = 5;
    S.made++;
    M.settle(S);
    S.stock.forEach(k => seen.add(k));
  }
  assert.ok(late.some(k => seen.has(k)));
});

test('somebody whom the story sends the party to comes first, and has the arrow', () => {
  const S = game('mage', 0);
  S.deepest = 2;
  Object.assign(S.flags, { odile: 1, tam: 1 });
  assert.deepEqual(M.advice(S), { place: 'edda', t: GOALS(S) });
  S.flags.ringback = 1;
  S.flags.prior = 1;
  assert.deepEqual(M.advice(S), { place: 'odile', t: GOALS(S) });
});

test('Miss CJ is found at the schoolhouse, which has the arrow when the story sends the party to her', () => {
  const S = game(),
    G = stageOf(S),
    at = k => ui.hot.findLast(b => b.tipKey?.place === k);
  openPlace();
  frame(G, () => drawTown(G));
  assert.equal(at('perpetua'), undefined, 'she does not stand in the street');
  at('school').fn();
  assert.deepEqual(G.went, [], 'the door leads into the schoolroom');
  frame(G, () => drawTown(G));
  ui.hot.findLast(b => b.tipKey?.talk === 'perpetua').fn();
  assert.deepEqual(G.went, ['perpetua']);
  assert.equal(inPlace(), 'school', 'leaving the conversation leads back to the schoolroom');
  openPlace();
  assert.equal(S.flags.spoke_perpetua, 1 + S.deepest);
  Object.assign(S, { deepest: 4 });
  Object.assign(S.flags, { odile: 1, prior: 1, paid1: 1, corvane: 1, paid2: 1, shoe: 1 });
  assert.match(GOALS(S), /Miss CJ/);
  assert.equal(M.advice(S).place, 'school');
  words.length = 0;
  frame(G, () => drawTown(G));
});

test('the houses of the town stand side by side, inside the screen, and each has its name on its own front', () => {
  const S = game(),
    G = stageOf(S),
    L = ['forge', 'inn', 'shop', 'school', 'chapel', 'gate'];
  S.flags.odile = 1;
  openPlace();
  words.length = 0;
  frame(G, () => drawTown(G));
  const B = L.map(k => ui.hot.find(b => b.tipKey?.place === k));
  assert.ok(B[0].x >= 0 && B.at(-1).x + B.at(-1).w <= 480);
  for (let i = 1; i < B.length; i++) assert.ok(B[i].x >= B[i - 1].x + B[i - 1].w, L[i]);
  const own = B.map(b => words.filter(q => q[0] >= b.x && q[0] + q[2] <= b.x + b.w && q[1] >= b.y && q[1] + 9 <= 160));
  for (const [i, k] of L.entries()) assert.equal(new Set(own[i].map(String)).size, 1, k);
  assert.ok(!words.some(q => q[1] >= 160 && q[1] < 214), 'the street is free of names');
  assertApart();
  // Pointing at anything says in one line below what it is, and a person's name is shown then.
  for (const k of [...L, 'odile', 'edda']) {
    const b = ui.hot.findLast(q => q.tipKey?.place === k);
    words.length = 0;
    frame(G, () => drawTown(G), b.x + b.w / 2, b.y + 20);
    assert.equal(ui.tip.place, k);
    assert.ok(words.some(q => q[1] === 218));
    assertApart();
  }
});

test('the people who run a place can be spoken to inside it', () => {
  for (const [k, who] of [
    ['inn', 'innkeeper'],
    ['hire', 'innkeeper'],
    ['school', 'perpetua'],
    ['forge', 'bastien'],
    ['chapel', 'anselm'],
    ['shop', 'pell'],
  ]) {
    const G = stageOf(game());
    openPlace(k);
    frame(G, () => drawTown(G));
    ui.hot.findLast(b => b.tipKey?.talk === who).fn();
    assert.deepEqual(G.went, [who]);
  }
});

test('a conversation in Vessen shows the place where it is held', () => {
  const S = game();
  for (const k of ['innkeeper', 'bastien', 'anselm', 'odile', 'perpetua', 'edda', 'pell']) assert.equal(drawBehind(S, k), true, k);
  assert.equal(drawBehind(S, 'nobody'), false);
});

test('nothing that looks like snow drifts through the chapel', () => {
  const G = stageOf(game()),
    q = main.getContext(),
    specks = [];
  let at = 0;
  openPlace('chapel');
  frame(G, () => drawTown(G));
  q.fillRect = (x, y, w, h) => {
    if (w < 2 && h < 2 && y > 30 && y < 100 && x !== 180) specks.push([x, y]);
  };
  try {
    for (; at < 12; at++) {
      ui.now += 777;
      ui.hot = [];
      drawTown(G);
    }
  } finally {
    delete q.fillRect;
    openPlace();
  }
  assert.deepEqual(specks, []);
});

test('the chapel says when there is not enough gold, and blesses before the first trip', () => {
  const S = game('mage', 20),
    G = stageOf(S),
    says = s => words.some(q => q[2] === tw(s) + 1 && q[1] === 126 + 59 + 15),
    blessing = () => ui.hot.filter(b => b.x === 285 && b.y === 185);
  const look = () => {
    words.length = 0;
    openPlace('chapel');
    frame(G, () => drawTown(G));
  };
  look();
  assert.ok(says('Not enough gold. You have 20.'));
  assert.equal(blessing().length, 0);
  S.gold = 30;
  look();
  assert.ok(says('+10% to hit for three rounds.'));
  assert.equal(S.deepest, 0);
  blessing()[0].fn();
  assert.equal(S.next.blessed, 1);
  assert.equal(S.gold, 0);
  look();
  assert.ok(says('Blessed already.'));
  openPlace();
});

test('the inn begins at the bar, and Joss explains hiring before the people for hire are first shown', () => {
  const at = k => b => b.tipKey?.place === k,
    hire = b => b.s === 'Hire somebody';
  // Through the bar, or straight from an empty place in the row at the bottom.
  for (const ways of [[at('inn'), hire], [b => b.y === 231 && b.w === 42 && !b.tipKey]]) {
    const S = game(),
      G = stageOf(S),
      go = () => {
        openPlace();
        for (const way of ways) {
          frame(G, () => drawTown(G));
          ui.hot.findLast(way).fn();
        }
      };
    go();
    assert.deepEqual(G.went, ['innkeeper']);
    assert.equal(inPlace(), 'hire', 'the conversation leads to the people for hire');
    go();
    assert.deepEqual(G.went, ['innkeeper']);
    S.deepest = 1;
    go();
    assert.deepEqual(G.went, ['innkeeper']);
  }
  const S = game(),
    G = stageOf(S);
  openPlace();
  frame(G, () => drawTown(G));
  ui.hot.findLast(at('inn')).fn();
  assert.deepEqual([G.went, inPlace()], [[], 'inn'], 'nobody is spoken to at the door');
  frame(G, () => drawTown(G));
  ui.hot.findLast(hire).fn();
  frame(G, () => drawTown(G));
  press(/To the bar/);
  assert.equal(inPlace(), 'inn');
  frame(G, () => drawTown(G));
  press(/Back to town/);
  assert.equal(inPlace(), null);
  openPlace();
  frame(G, () => drawTown(G));
  ui.hot.findLast(at('chapel')).fn();
  assert.equal(G.went.length, 1);
});

test('at the bar F does what the arrow has led there for: hiring, or a night that each pays 3 gold for', () => {
  const S = game('mage', 100),
    G = stageOf(S),
    draw = () => frame(G, () => drawTown(G));
  S.flags.odile = S.flags.spoke_innkeeper = 1;
  openPlace('inn');
  draw();
  assert.ok(townKey(G, { key: 'f' }));
  assert.equal(inPlace(), 'hire');
  M.hire(S, S.recruits[0].id);
  S.party[0].spent = { [S.party[0].spells[0]]: 1 };
  const gold = S.gold;
  openPlace('inn');
  draw();
  assert.ok(ui.hot.some(b => b.s === 'Spend the night: 6 gold'));
  assert.ok(townKey(G, { key: 'f' }));
  assert.deepEqual([S.stage, S.gold], ['spells', gold - 6]);
  S.stage = 'town';
  S.gold = 5;
  S.party[0].spent = { [S.party[0].spells[0]]: 1 };
  draw();
  assert.ok(ui.hot.some(b => b.s === 'Spend the night: free'));
  openPlace();
});

test('after a night everybody who casts has their turn to choose, one after another', async () => {
  const { drawSaga, sagaKey } = await import('../pixel/campaign.js'),
    S = game('mage', 100),
    G = stageOf(S),
    draw = () => frame(G, () => drawSaga(G, 0));
  for (const [id, cls] of [
    ['f', 'fighter'],
    ['c', 'cleric'],
    ['n', 'mage'],
  ])
    S.party.push(makeMember({ id, name: 'Ash' + id, cls, race: 'human', ab: rollFor(cls, 'human', rng(SEED)).ab }));
  S.party[0].spent = { [S.party[0].spells[0]]: 1 };
  openPlace('inn');
  draw();
  ui.hot.find(b => b.tipKey?.sleep).fn();
  for (const s of ['Next: Ashc', 'Next: Ashn', 'Done']) {
    assert.equal(S.stage, 'spells');
    draw();
    draw();
    assert.ok(
      ui.hot.some(b => b.y === 202 && b.s.endsWith(s)),
      s,
    );
    assert.ok(sagaKey(G, { key: 'f' }));
  }
  assert.deepEqual([S.stage, inPlace()], ['town', 'inn']);
  openPlace();
});

test('at the school there is a lesson for a mage, and a hint on the blackboard for the level that comes next', () => {
  const S = game('mage', 50),
    G = stageOf(S),
    draw = () => {
      words.length = 0;
      frame(G, () => drawTown(G));
      assertApart();
    },
    lesson = () => ui.hot.find(b => b.tipKey?.lesson).fn();
  over.length = 0;
  openPlace('school');
  draw();
  lesson();
  assert.deepEqual([S.gold, S.next.casts, S.flags.lesson], [20, 1, 1]);
  draw();
  lesson();
  assert.equal(S.gold, 20, 'one lesson before each fight');
  const all = new Set();
  for (let d = 0; d <= 6; d++) {
    S.deepest = d;
    draw();
    const { n, t } = lessonOf(S);
    assert.match(n, new RegExp(`level ${Math.min(6, d + 1)}$`));
    assert.ok(wrap(t, 126).length <= 3, t);
    assert.doesNotMatch(t, /prior|abbot|girl|Aldous|Corvane|Ysolde|Morrow/i);
    all.add(t);
  }
  assert.equal(all.size, 6);
  const F = game('fighter', 100);
  assert.equal(M.lesson(F), false);
  assert.equal(F.gold, 100);
  openPlace();
  assert.deepEqual(over, []);
});

test('the welcome from Joss says how to hire, and sends the party back into town to talk to people', () => {
  const S = game(),
    t = textOf(talkOf('innkeeper').nodes.a, S);
  assert.match(t, /people at the tables are for hire/);
  assert.match(t, /go back into town and talk to people/);
});

test('nobody for hire stands in front of Joss, however many there are', () => {
  for (const n of [1, 8, 11]) {
    const S = game(),
      G = stageOf(S),
      R = S.recruits;
    S.recruits = Array.from({ length: n }, (_, i) => ({ ...R[i % R.length], id: 'n' + i }));
    openPlace('hire');
    frame(G, () => drawTown(G));
    const joss = ui.hot.filter(b => b.tipKey?.talk),
      rest = ui.hot.filter(b => b.tipKey?.hire);
    assert.equal(joss.length, 2, 'he himself, and the button');
    assert.equal(rest.length, n);
    assert.ok(rest.every(b => b.x >= Math.max(...joss.map(q => q.x + q.w)) && b.x + b.w <= 480));
  }
});

test('an answer rolls its chance, does what it says, and ends or leads on', () => {
  const talk = {
    id: 'x',
    n: 'A Box',
    who: null,
    start: 'a',
    nodes: {
      a: {
        t: 'A box.',
        o: [
          {
            n: 'Open it',
            p: 50,
            ok: { say: '{who} opens it.', fx: { gold: 20, flag: 'open' } },
            bad: { say: 'It bites.', fx: { hp: -3 } },
          },
          { n: 'Pay', need: { gold: 10 }, to: 'b', fx: { gold: -10 } },
          { n: 'Pick it', need: { cls: 'thief' }, ok: { say: 'Click.' } },
          { n: 'Leave', to: null, later: 1 },
        ],
      },
      b: { t: 'Thanks.', o: [{ n: 'Go', to: null }] },
    },
  };
  const S = game('mage', 50),
    at = () => optionsOf(talk.nodes[S.talk.node], S),
    start = () => {
      S.talk = { thing: 't1' };
      M.openTalk(S, talk);
    };
  start();
  assert.ok(M.answer(S, at()[0], () => 0.1));
  assert.equal(S.talk.said, 'Corvin opens it.');
  assert.equal(S.gold, 70);
  assert.equal(S.flags.open, 1);
  assert.deepEqual(S.talk.gains, ['+20 gold']);
  assert.equal(
    M.answer(S, at()[0], () => 0.1),
    false,
    'only once',
  );
  M.goOn(S);
  assert.equal(S.talk, null);
  assert.deepEqual(S.left, { thing: 't1', later: 0 });
  start();
  const hp = S.party[0].hp;
  M.answer(S, at()[0], () => 0.9);
  assert.equal(S.talk.ok, false);
  assert.equal(S.party[0].hp, hp - 3);
  start();
  assert.equal(M.answer(S, at()[2]), false, 'there is no thief');
  assert.ok(M.answer(S, at()[1]));
  assert.equal(S.gold, 60);
  assert.equal(S.talk.node, 'b');
  assert.ok(M.answer(S, at()[0]));
  assert.equal(S.talk, null);
  start();
  M.answer(S, at()[3]);
  assert.deepEqual(S.left, { thing: 't1', later: 1 });
});

test('a chance is one roll of a die with twenty sides, and as likely as it was written for an average score', async () => {
  const { FACES } = await import('../pixel/solids.js');
  assert.equal(FACES.length, 20);
  assert.deepEqual(
    FACES.map(f => f.n).sort((a, b) => a - b),
    Array.from({ length: 20 }, (_, i) => i + 1),
  );
  for (const f of FACES)
    assert.equal(FACES.find(q => q.look.every((v, i) => Math.abs(v + f.look[i]) < 0.01)).n, 21 - f.n, 'opposite faces add up to 21');
  let seen = 0;
  for (const [id, T] of Object.entries(EVENTS))
    for (const N of Object.values(T.nodes))
      for (const o of N.o)
        if (o.p !== undefined) {
          let good = 0;
          seen++;
          for (let i = 0; i < 20; i++) {
            const S = game('mage', 100);
            S.depth = 1;
            for (const k in S.party[0].ab) S.party[0].ab[k] = 10;
            S.talk = { id };
            M.openTalk(S, { ...T, id });
            M.answer(S, { o, who: S.party[0], live: true }, () => (i + 0.5) / 20);
            const { n, need } = S.talk.roll;
            assert.equal(n, 20 - i);
            assert.ok(Number.isInteger(need) && need > 1 && need <= 20, `${id}: ${o.n}`);
            assert.equal(S.talk.ok, n >= need);
            if (S.talk.ok) good++;
          }
          assert.equal(good * 5, o.p, `${id}: ${o.n}`);
        }
  assert.ok(seen > 20);
});

test('a check is made by whoever is best at it, their score moves the number needed, and the choice names it without the odds', () => {
  const crowd = () => {
    const S = game('mage', 300);
    S.recruits.forEach((m, i) => {
      m.cls = ['thief', 'thief', 'cleric'][i] || m.cls;
    });
    for (let i = 0; i < 3; i++) {
      S.gold = 300;
      M.hire(S, S.recruits[0].id);
    }
    S.depth = 1;
    for (const m of S.party) for (const k in m.ab) m.ab[k] = 10;
    return S;
  };
  const S = crowd(),
    [me, , b, c] = S.party,
    talk = { ...talkOf('coffin'), id: 'coffin' },
    list = () => optionsOf(talk.nodes.a, S),
    told = () => list().find(o => o.n.startsWith('Tell')),
    slip = () => list().find(o => o.o.need?.cls === 'thief');
  M.openTalk(S, talk);
  assert.equal(told().who, me, 'the first of those who are equal');
  c.ab.cha = 16;
  assert.equal(told().who, c);
  b.ab.dex = 15;
  c.ab.dex = 18;
  assert.equal(slip().who, b, 'the better thief, though somebody else is nimbler');
  assert.match(slip().n, new RegExp(b.name));
  const need = (cha, p = 50) => M.needFor({ p, check: 'cha' }, { ab: { cha } }).need;
  assert.deepEqual(
    [3, 8, 9, 10, 11, 12, 16, 18].map(q => need(q)),
    [14, 12, 11, 11, 11, 10, 8, 7],
  );
  assert.equal(need(19, 90), 2, 'a 1 always fails');
  assert.equal(need(3, 5), 20, 'a 20 always succeeds');
  S.stage = 'talk';
  const G = stageOf(S);
  texts.clear();
  frame(G, () => drawTalk(G, talk));
  let L = [...texts.keys()].join(' ');
  assert.match(L, /Charisma check#/);
  assert.match(L, /Dexterity check#/);
  assert.doesNotMatch(L, /easier|[Nn]eeded|or more/);
  M.answer(S, told(), () => 0.5);
  assert.equal(S.talk.who, c.id);
  assert.deepEqual(S.talk.roll, { n: 10, need: 8, check: 'cha', score: 16, mod: 3, base: 11 });
  texts.clear();
  frame(G, () => drawTalk(G, talk));
  L = [...texts.keys()].join(' ');
  assert.ok(L.includes('Rolled 10 + 3 Charisma = 13. Needed 11.'));
  assert.deepEqual(over, []);
});

test('what Brother Odo gives stands in yellow below his words, the potions as well as the experience', () => {
  const S = game('cleric', 300),
    talk = { ...talkOf('odo'), id: 'odo' };
  S.stage = 'talk';
  M.openTalk(S, talk);
  M.answer(
    S,
    optionsOf(talk.nodes.a, S).find(o => o.o.need?.cls === 'cleric'),
  );
  texts.clear();
  frame(stageOf(S), () => drawTalk(stageOf(S), talk));
  const L = [...texts.keys()];
  assert.ok(
    L.some(t => t.startsWith('+60 experience, +2 healing potions#ffe9a0')),
    L.join(' | '),
  );
  assert.deepEqual(over, []);
});

test('the line of a roll shows the whole sum', async () => {
  const { needed } = await import('../pixel/die.js');
  const line = (n, score, p) => needed({ n, ...M.needFor({ p, check: 'dex' }, { ab: { dex: score } }) });
  assert.equal(line(13, 18, 60), 'Rolled 13 + 4 Dexterity = 17. Needed 9.');
  assert.equal(line(13, 8, 60), 'Rolled 13 - 1 Dexterity = 12. Needed 9.');
  assert.equal(line(13, 10, 60), 'Rolled 13. Needed 9.');
  assert.equal(line(1, 18, 90), 'Natural 1 + 4 Dexterity = 5. Needed 3. A 1 always fails.');
  assert.equal(line(20, 4, 5), 'Natural 20 - 3 Dexterity = 17. Needed 20. A 20 always works.');
  assert.equal(needed({ n: 9, need: 7 }), 'Rolled 9. Needed 7.');
});
test('a natural 20 is called one and always brings a bonus, whatever the choice, and a natural 1 only has the name', () => {
  for (const [id, T] of Object.entries(EVENTS))
    for (const N of Object.values(T.nodes))
      for (const o of N.o)
        if (o.p !== undefined) {
          const roll = (luck, blessed) => {
            const S = game('mage', 100);
            S.depth = 1;
            S.stage = 'talk';
            S.talk = { id };
            if (blessed) S.next.blessed = 1;
            M.openTalk(S, { ...T, id });
            M.answer(S, { o, who: S.party[0], live: true }, () => luck);
            return S;
          };
          const plain = roll(0.06),
            best = roll(0),
            again = roll(0, true),
            worst = roll(0.99),
            at = `${id}: ${o.n}`;
          assert.equal(best.party[0].xp, plain.party[0].xp + 100, at);
          assert.ok(best.next.blessed);
          assert.deepEqual(best.talk.gains, plain.talk.gains, 'the bonus is listed by itself');
          assert.equal(again.potions, plain.potions + 1, 'a potion for those who have Bless already');
          assert.ok(best.talk.roll.bonus.length >= 2);
          for (const S of [plain, worst]) assert.equal(S.talk.roll.bonus, undefined);
          for (const S of [best, again, worst]) {
            const G = stageOf(S);
            texts.clear();
            words.length = 0;
            frame(G, () => drawTalk(G, { ...T, id }));
            const L = [...texts.keys()].join(' ');
            if (S === worst) {
              assert.match(L, /Natural 1\b.*Needed/);
              assert.doesNotMatch(L, /Bonus/);
            } else assert.match(L, /Natural 20\b.*Needed.*Bonus: /);
            assertApart();
            assert.ok(
              words.filter(q => q[1] < 228).every(q => q[1] <= 218),
              at,
            );
          }
        }
  assert.deepEqual(over, []);
});

test('a die is seen to roll before anything tells how it went, and a click, a key or the setting passes over it', async () => {
  const { opt } = await import('../pixel/screens.js'),
    { TUMBLE } = await import('../pixel/die.js'),
    was = opt.dice,
    talk = { ...talkOf('dice'), id: 'dice' };
  const draw = (G, ms) => {
    ui.now += ms;
    ui.hot = [];
    texts.clear();
    drawTalk(G, talk);
    return [...texts.keys()].join(' ');
  };
  const begin = () => {
    const S = game('mage', 100);
    S.depth = 1;
    S.stage = 'talk';
    S.talk = { id: 'dice' };
    const G = stageOf(S);
    draw(G, 0);
    talkKey(G, talk, { key: '1' });
    return G;
  };
  const told = G => new RegExp(`(Rolled|Natural) ${G.S.talk.roll.n}\\b.*\\. Needed \\d+\\.|Bonus: `);
  try {
    opt.dice = true;
    let G = begin();
    assert.notEqual(G.S.gold, 100, 'it is settled at once');
    for (const ms of [0, 200, 300, 300, 200]) {
      const T = draw(G, ms);
      assert.match(T, /Corvin rolls/);
      assert.doesNotMatch(T, /enough|[Nn]eeded/);
      assert.ok(texts.has('100#f0e6d0true'), 'the gold is still what it was');
      assert.equal(ui.hot.length, 1);
    }
    let T = draw(G, TUMBLE - 1000);
    assert.match(T, told(G));
    assert.match(T, /rolls/);
    assert.match(draw(G, 60000), /rolls.*Continue/, 'it lies there until somebody goes on');
    ui.hot.at(-1).fn();
    T = draw(G, 0);
    assert.doesNotMatch(T, /rolls/);
    assert.doesNotMatch(T, /Needed/, 'the numbers have been read already');
    assert.match(T, /Continue/);
    G = begin();
    draw(G, 50);
    ui.hot[0].fn();
    assert.match(draw(G, 0), /rolls.*Continue/, 'a click brings it to rest');
    ui.hot[0].fn();
    assert.doesNotMatch(draw(G, 0), /rolls/, 'and the next one goes on');
    G = begin();
    draw(G, 50);
    assert.ok(talkKey(G, talk, { key: 'Enter' }));
    assert.match(draw(G, 0), /rolls.*Continue/);
    assert.ok(talkKey(G, talk, { key: 'Enter' }));
    assert.notEqual(G.S.talk, null, 'the key does not leave as well');
    assert.match(draw(G, 0), /Continue/, 'a key');
    opt.dice = false;
    G = begin();
    T = draw(G, 0);
    assert.match(T, /Continue/, 'the setting');
    assert.match(T, told(G));
    // A game that was saved before there was a die, while the result was on the screen
    opt.dice = true;
    delete G.S.talk.roll;
    assert.match(draw(G, 0), /Continue/);
  } finally {
    opt.dice = was;
  }
});

test('a die is heard each time it is seen to strike the table, and several of them in the hand as well', async () => {
  const { SFX } = await import('../pixel/sound.js'),
    { opt } = await import('../pixel/screens.js'),
    { TUMBLE, KNOCKS } = await import('../pixel/die.js'),
    { drawCreate, newCreate } = await import('../pixel/create.js'),
    was = { dice: SFX.dice, clack: SFX.clack, opt: opt.dice },
    n = { dice: 0, clack: 0 },
    heard = () => {
      const s = `${n.dice} ${n.clack}`;
      n.dice = n.clack = 0;
      return s;
    },
    pass = (G, draw, ms) => {
      for (let i = 0; i < ms; i += 20) {
        ui.now += 20;
        ui.hot = [];
        draw();
      }
    };
  SFX.dice = () => n.dice++;
  SFX.clack = () => n.clack++;
  try {
    opt.dice = true;
    const talk = { ...talkOf('dice'), id: 'dice' },
      S = game('mage', 100);
    S.depth = 1;
    S.stage = 'talk';
    S.talk = { id: 'dice' };
    const G = stageOf(S);
    frame(G, () => drawTalk(G, talk));
    talkKey(G, talk, { key: '1' });
    pass(G, () => drawTalk(G, talk), TUMBLE + 200);
    assert.match(
      heard(),
      new RegExp(`^0 (${KNOCKS.length}|${KNOCKS.length + 1})$`),
      'one die in a check: nothing to click against in the hand',
    );

    const C = { menu() {}, start() {} };
    newCreate();
    frame(C, () => drawCreate(C));
    pass(C, () => drawCreate(C), 4000);
    assert.match(heard(), /^1 ([6-9]|1\d|2[0-4])$/, 'the scores of somebody new');
  } finally {
    SFX.dice = was.dice;
    SFX.clack = was.clack;
    opt.dice = was.opt;
  }
});

test('every place in town can be drawn, pointed at and clicked, and no words leave the screen', () => {
  for (const n of [0, 1, 3]) {
    const S = game('mage', 400),
      G = stageOf(S);
    for (let i = 0; i < n; i++) {
      S.gold += 200;
      M.hire(S, S.recruits[i ? 0 : 1].id);
    }
    S.deepest = n * 2;
    S.party[0].pack = [...Object.keys(GEAR).slice(0, n * 9), ...(n ? [{ k: 'halberd', plus: 2, shot: 0 }] : [])];
    if (n) {
      S.party[1].hp = 3;
      S.party[0].finds.push('cloak');
    }
    if (n > 1) S.party[2].hp = 1;
    for (const k of [null, 'inn', 'hire', 'school', 'forge', 'chapel', 'shop', 'gate'])
      for (let y = 34; y < 226; y += 8)
        for (let x = 14; x < 470; x += 38) {
          openPlace(k);
          frame(G, () => drawTown(G), x, y);
          const b = ui.hot.findLast(q => x >= q.x && y >= q.y && x < q.x + q.w && y < q.y + q.h);
          const keep = copy(S);
          b?.fn?.();
          frame(G, () => drawTown(G), x, y);
          G.S = Object.assign(S, keep);
          if (!keep.deals) delete S.deals;
          // A click on somebody of the party has opened the page about them.
          sheet.id = null;
        }
  }
  assert.deepEqual(over, []);
});

test('what every weapon does fits the panel in a fight and the wall of the forge', () => {
  for (const cls of Object.keys(CHOICE))
    for (const w of [...CHOICE[cls], ...RARE[cls]]) {
      const u = { name: 'Bartholomew', cls, arms: armsOf(cls, w), plus: 7, tal: [] },
        tal = TREE[cls].flat().filter(t => TALENTS[t].says);
      for (const t of [[], ...tal.map(q => [q])])
        for (const k of [...kitOf(cls, w), 'whirl', 'pin', 'volley']
          .filter(q => !['whirl'].includes(q) || u.arms.near)
          .filter(q => !['pin', 'volley'].includes(q) || u.arms.far)) {
          const s = about({ ...u, tal: t }, k);
          assert.ok(wrap(s, 103).length <= 4, `${cls} ${w} ${t}: ${s}`);
          assert.ok(wrap(nameOf(u, k), 103).length === 1);
        }
    }
  over.length = 0;
  for (const cls of Object.keys(CHOICE))
    for (let v = 0; v < 6; v++) {
      const S = game(cls),
        G = stageOf(S),
        m = S.party[0],
        own = m.wep,
        draw = () => {
          words.length = 0;
          texts.clear();
          frame(G, () => drawTown(G));
          assertApart();
        };
      S.visit = S.made = 50 + v;
      m.name = 'Bartholomew';
      if (v > 2) m.trod = 1;
      openPlace('forge');
      draw();
      const goods = wares(draw);
      assert.deepEqual(
        goods.map(b => b.tipKey.good),
        [...M.findsAt(S, true), ...M.armsFor(S)],
      );
      for (const k of M.armsFor(S)) {
        goods.find(b => b.tipKey.good === k).fn();
        draw();
        const said = [...texts.keys()].join(' ');
        for (const w of WEAPONS[k].d.split(' ')) assert.ok(said.includes(w), `${k}: ${w}`);
        assert.equal(/Damage/.test(said), !M.whyWear(M.newArm(k), m), k);
        assert.equal(
          ui.hot.some(b => /Swap/.test(b.s || '')),
          v < 3 && k !== own && CHOICE[cls].includes(k),
          k,
        );
      }
      const w = CHOICE[cls].at(-1);
      goods.find(b => b.tipKey.good === w).fn();
      draw();
      if (v < 3 && w !== own) {
        press(/Swap/);
        assert.deepEqual([m.wep, m.traded, S.gold], [w, 1, 1000]);
        draw();
        goods.find(b => b.tipKey.good === own).fn();
        draw();
        assert.ok(!ui.hot.some(b => /Swap/.test(b.s || '')), 'for nothing only once');
      }
    }
  openPlace();
  assert.deepEqual(over, []);
});

test('the forge names the range of a weapon, beside the other numbers', () => {
  const far = (cls, k) => {
    const h = handles(game(cls).party[0], k);
    return [h.where, h.far];
  };
  assert.deepEqual(far('fighter', 'sword'), ['Beside you', 1]);
  assert.deepEqual(far('fighter', 'spear'), ['Up to 2 squares', 2]);
  assert.deepEqual(far('fighter', 'pike'), ['Up to 3 squares', 3]);
  assert.deepEqual(far('thief', 'bow'), ['Up to 9 squares', 9]);
  const S = game('thief'),
    G = stageOf(S);
  openPlace('forge');
  for (const [k, n] of [
    ['bow', 9],
    ['short', 1],
  ]) {
    frame(G, () => drawTown(G));
    spotOf(t => t.good === k).fn();
    words.length = 0;
    texts.clear();
    frame(G, () => drawTown(G));
    const L = [...texts.keys()].map(q => q.replace(/#.*$/, ''));
    assert.ok(L.some(q => q.startsWith('Reach')) && L.some(q => q === String(n)), `${k}: ${L}`);
  }
  openPlace();
});

test('people for hire can be compared in one list, however many there are, and nothing lies over anything', () => {
  over.length = 0;
  for (const [cls, n] of [
    ['ranger', 0],
    ['thief', 3],
  ]) {
    const S = game(cls, 4000),
      G = stageOf(S),
      key = k => townKey(G, { key: k }),
      row = () => ui.hot.filter(b => b.tipKey?.row);
    for (let i = 0; i < n; i++) M.hire(S, S.recruits[0].id);
    S.recruits.push(
      ...copy(S.recruits)
        .slice(0, 3)
        .map((m, i) => ({ ...m, id: 'old' + i, name: 'Bartholomew', fee: 0 })),
    );
    openPlace('hire');
    frame(G, () => drawTown(G));
    for (const m of [...S.recruits]) {
      ui.hot.findLast(b => b.tipKey?.hire === m.id).fn();
      words.length = 0;
      frame(G, () => drawTown(G));
      assertApart();
    }
    ui.hot.findLast(b => b.w === 118 && b.h === 17).fn();
    words.length = 0;
    frame(G, () => drawTown(G));
    assertApart();
    assert.equal(row().length, S.recruits.length + S.party.length);
    assert.ok(row().every(b => b.y + b.h <= 226));
    const last = S.recruits.at(-1).id;
    row()
      .find(b => b.tipKey.row === last)
      .fn();
    frame(G, () => drawTown(G));
    assert.equal(row().length, 0);
    const gold = S.gold;
    // With no room left the key is free for the button that the cursor is on.
    assert.equal(key('Enter'), n < 3);
    assert.equal(S.gold, gold);
    assert.equal(
      S.party.some(m => m.id === last),
      n < 3,
    );
    openPlace('hire');
    frame(G, () => drawTown(G));
    ui.hot.findLast(b => b.w === 118 && b.h === 17).fn();
    frame(G, () => drawTown(G));
    assert.ok(key('Escape'));
    frame(G, () => drawTown(G));
    assert.equal(row().length, 0);
    assert.ok(key('Escape'));
    assert.ok(key('Escape'));
    assert.equal(key('Escape'), false);
  }
  assert.deepEqual(over, []);
});

test('what a leaning means is said in two lines', () => {
  for (const L of Object.values(LEANINGS)) for (const q of Object.values(L)) assert.ok(wrap(q.d, 176).length <= 2, q.d);
});

test('games from before there were leanings get one for everybody but the leader', () => {
  const S = game('fighter');
  M.hire(S, S.recruits[0].id);
  for (const m of [...S.party, ...S.recruits]) delete m.lean;
  const L = load(JSON.stringify(S));
  assert.ok([...L.recruits, L.party[1]].every(m => leaningOf(m)));
  assert.equal(leaningOf(L.party[0]), null);
});

test('the arrow keys choose at the inn, Enter hires, and Escape goes back to the street', () => {
  const S = game('mage', 400),
    G = stageOf(S),
    key = k => townKey(G, { key: k });
  openPlace();
  assert.equal(key('Escape'), false);
  openPlace('hire');
  frame(G, () => drawTown(G));
  const second = S.recruits[1].id;
  assert.ok(key('ArrowRight'));
  assert.ok(key('Enter'));
  assert.equal(S.party[1].id, second);
  assert.ok(key('Escape'));
  assert.equal(inPlace(), 'inn', 'to the bar first');
  assert.ok(key('Escape'));
  assert.equal(key('Escape'), false);
  openPlace('gate');
  frame(G, () => drawTown(G));
  assert.ok(key('Enter'));
  assert.deepEqual(G.went, [1]);
});

test('every conversation in the story can be shown whole, answered and left', () => {
  const ids = [...Object.keys(TALK), ...Object.keys(EVENTS), ...Object.keys(BOSS).flatMap(k => [k + ':before', k + ':after'])];
  for (const id of ids) {
    const talk = { ...talkOf(id), id },
      S = game('thief', 300);
    S.recruits.forEach((m, i) => {
      m.cls = ['cleric', 'mage', 'fighter'][i] || m.cls;
    });
    while (S.party.length < 4) {
      S.gold = 300;
      M.hire(S, S.recruits[0].id);
    }
    S.depth = 1;
    const G = stageOf(S),
      r = rng(SEED);
    assert.ok(!talk.who || hasFace(talk.who), `${talk.who} has no face`);
    for (const node in talk.nodes)
      for (const e of [talk.nodes[node]].flatMap(q => (Array.isArray(q.t) ? q.t.map(z => z.t) : [q.t])))
        assert.ok(wrap(e, 322).length <= 8, `${id} ${node} is too long for the box`);
    S.stage = 'talk';
    S.talk = { id };
    for (let i = 0; i < 40 && S.talk; i++) {
      texts.clear();
      frame(G, () => drawTalk(G, talk));
      // A die covers the words under it, so it is taken away first.
      while (isRolling(G)) endRoll(G);
      words.length = 0;
      frame(G, () => drawTalk(G, talk, () => true));
      assertApart();
      assert.ok(texts.size > 0);
      for (const t of texts.keys()) assert.doesNotMatch(t, /%|chance#/, `${id} tells how likely an answer is to go well`);
      if (S.talk.said !== null) {
        const L = S.talk.gains.length;
        assert.ok(wrap(S.talk.said, 322).length * 11 + Math.min(3, L) * 11 <= 104, `${id}: ${S.talk.said}`);
      }
      if (!talkKey(G, talk, { key: 'Enter' })) {
        const O = optionsOf(talk.nodes[S.talk.node], S);
        talkKey(G, talk, { key: String(i > 24 ? O.length : 1 + Math.floor(r() * O.length)) });
      }
    }
    assert.equal(S.talk, null, id + ' never ends');
    assert.equal(S.stage, 'walk');
  }
  assert.deepEqual(over, []);
});

test('the words of a conversation come at once with the answers, or at the pace of speech', async () => {
  const { opt } = await import('../pixel/screens.js'),
    { speech } = await import('../pixel/talk.js'),
    was = opt.spoken;
  const id = Object.keys(TALK).find(k => {
    const S = game('mage', 300);
    S.talk = { id: k };
    M.openTalk(S, { ...talkOf(k), id: k });
    return optionsOf(talkOf(k).nodes[S.talk.node], S).length > 1;
  });
  const talk = { ...talkOf(id), id };
  const look = (G, ms) => {
    ui.now += ms;
    ui.hot = [];
    words.length = 0;
    drawTalk(G, talk);
    return { said: words.filter(q => q[0] === 130 && q[1] < 130).length, answers: ui.hot.filter(b => b.w === 440).length };
  };
  const start = () => {
    const S = game('mage', 300);
    S.stage = 'talk';
    S.talk = { id };
    const G = stageOf(S);
    return G;
  };
  // Another conversation in between, so that this one begins anew.
  const other = () => {
    const k = Object.keys(TALK).find(q => q !== id),
      S = game('mage', 300);
    S.talk = { id: k };
    drawTalk(stageOf(S), { ...talkOf(k), id: k });
  };
  try {
    opt.spoken = false;
    other();
    let G = start();
    const whole = look(G, 0);
    assert.ok(whole.said > 0);
    assert.ok(whole.answers > 1, 'the answers are there in the first picture');
    opt.spoken = true;
    other();
    G = start();
    assert.equal(look(G, 0).answers, 0);
    const { end } = speech(wrap(textOf(talk.nodes[G.S.talk.node], G.S), 322));
    assert.ok(end > 2000);
    assert.equal(look(G, end - 1).answers, 0, 'no answer while somebody speaks');
    assert.equal(look(G, 1).answers, 1);
    assert.equal(look(G, 400).answers, 2, 'the answers follow one by one');
    other();
    G = start();
    look(G, 0);
    assert.ok(talkKey(G, talk, { key: 'Enter' }));
    assert.deepEqual(look(G, 0), whole, 'Enter shows the rest');
    other();
    G = start();
    look(G, 0);
    ui.hot.find(b => b.w === 480 && b.h === 227).fn();
    assert.deepEqual(look(G, 0), whole, 'and so does a click');
  } finally {
    opt.spoken = was;
  }
  const { L, end } = speech(['One, two. ', 'Three']);
  assert.deepEqual(
    L.flat().map(q => q[0]),
    ['One, ', 'two. ', 'Three'],
  );
  const [a, b, c] = L.flat().map(q => q[1]);
  assert.ok(a === 0 && c - b > b - a && end > c, 'a full stop takes longer than a comma');
});

test('every race is described in full, and its line of strengths and weaknesses fits', async () => {
  const { RACES, traitsOf } = await import('../pixel/party.js'),
    { tw } = await import('../pixel/draw.js');
  for (const k in RACES) {
    assert.ok(wrap(RACES[k].blurb, 318).length <= 3, `${k} is too long`);
    assert.ok(wrap(RACES[k].blurb, 318).length > 1);
    const L = traitsOf(k);
    assert.ok(L.length, k);
    assert.ok(L.reduce((n, [t]) => n + tw(t) + 14, -14) <= 320, `the traits of ${k} are too wide`);
    assert.equal(L.filter(q => !q[1]).length, Object.values(RACES[k].adj).filter(v => v < 0).length);
  }
  assert.deepEqual(
    traitsOf('dwarf').map(q => q[0]),
    ['Constitution +1', 'Charisma -1', '+2 hit points', '+5% saves'],
  );
});

test('a long name can be typed, and is cut only where there is no room', async () => {
  const { drawCreate, newCreate, createKey, caption } = await import('../pixel/create.js'),
    { short, tw } = await import('../pixel/draw.js');
  const G = {
      menu() {},
      start: m => {
        G.m = m;
      },
    },
    draw = () => frame(G, () => drawCreate(G)),
    key = k => createKey({ key: k });
  newCreate();
  draw();
  for (const c of 'Andromolight') key(c);
  draw();
  assert.equal(caption()[0], 'Andromolight');
  key('Enter');
  draw();
  key('Enter');
  assert.equal(G.m.name, 'Andromolight');
  assert.ok(tw(short('Andromolight', 45)) <= 45);
  assert.match(short('Andromolight', 45), /^Androm.*\.$/);
  assert.equal(short('Marra', 45), 'Marra');
  const S = game('mage', 400),
    T = stageOf(S);
  S.party[0].name = 'WWWWMMMMAAAA';
  for (const k of [null, 'inn', 'hire', 'school', 'forge', 'chapel', 'shop', 'gate']) {
    openPlace(k);
    frame(T, () => drawTown(T));
  }
  assert.deepEqual(over, []);
});

test('no words lie over others on the title and in its settings, whatever is saved and whatever was clicked', async () => {
  const { drawTitle, settings } = await import('../pixel/screens.js'),
    G = { S: game('mage', 100), resume() {}, create() {}, erase() {} };
  const check = what => {
    ui.now += 100;
    ui.hot = [];
    words.length = 0;
    drawTitle(G);
    assert.ok(words.length > 4);
    words.splice(0, words.length, ...words.filter(q => q[1] > 9)); // The name of the game lies on its own shadow.
    words.forEach(([x, y, w], i) =>
      words
        .slice(i + 1)
        .forEach(([a, b, v]) =>
          assert.ok(Math.abs(y - b) >= 9 || x + w <= a + 1 || a + v <= x + 1, `${what}: words overlap at ${x},${y} and ${a},${b}`),
        ),
    );
  };
  settings(false);
  check('at first');
  assert.equal(ui.hot.filter(b => b.w === 228).length, 0, 'the title itself has no settings on it');
  ui.hot.find(b => b.s === 'Settings').fn();
  check('Settings');
  for (let n = 0; n < 12; n++)
    for (let i = 0; i < 4; i++) {
      const rows = ui.hot.filter(b => b.w === 228);
      assert.equal(rows.length, 12);
      rows[n].fn();
      check(`row ${n + 1}, click ${i + 1}`);
    }
  ui.hot.find(b => b.s === 'Done').fn();
  check('Done');
  assert.equal(ui.hot.filter(b => b.w === 228).length, 0, '"Done" leads back to the title');
  ui.now += 5000;
});

test('a message at the top of the halls stands between the buttons and the map', async () => {
  const { sayBox } = await import('../pixel/campaign.js'),
    L = wrap(
      'Next: Find the stairs to level 2. Prior Aldous has the key to the stairs, and he does not mean to give it to anybody who asks.',
      330,
    ).slice(0, 3);
  const b = sayBox(L, true);
  assert.ok(b.x - b.w / 2 >= 106 && b.x + b.w / 2 <= 412, `${b.x} ${b.w}`);
  assert.equal(b.L.join(' '), L.join(' '));
  assert.deepEqual(sayBox(L, false).L, L);
});

test('"Earlier games" is on the title once a game has ended, and its pages fit whatever is in the book', async () => {
  const { drawTitle, settings } = await import('../pixel/screens.js'),
    { ENDINGS } = await import('../pixel/story.js'),
    { FELL } = await import('../pixel/past.js');
  over.length = 0;
  settings(false);
  const { party } = pairGame(),
    ends = [...Object.keys(ENDINGS), FELL],
    book = Array.from({ length: 10 }, (_, i) => ({
      id: i,
      end: ends[i % 5],
      d: 6,
      fights: 120,
      foes: 400,
      fell: 20,
      tales: ['kit:a'],
      keep: i % 5 < 4 && i % 2 ? 'gauntlets' : null,
      left: null,
      found: i > 5,
      party: party.slice(0, 1 + (i % 4)),
    }));
  const G = { S: null, book: [], resume() {}, create() {}, erase() {} },
    draw = (x, y) => {
      words.length = 0;
      frame(G, () => drawTitle(G), x, y);
    },
    opener = () => ui.hot.find(b => b.s === 'Earlier games');
  for (const S of [null, game('mage', 100)]) {
    G.S = S;
    G.book = [];
    draw();
    assert.equal(opener(), undefined);
    G.book = book;
    draw();
    const L = ui.hot;
    for (const [i, b] of L.entries()) {
      assert.ok(b.x >= 0 && b.x + b.w <= 480);
      if (i) assert.ok(b.y > L[i - 1].y || b.x >= L[i - 1].x + L[i - 1].w);
    }
    if (S) {
      assertApart();
    }
    opener().fn();
    assert.ok(settings.open());
    draw();
    assertApart();
    const seen = [ui.hot.length];
    for (let n = 0; n < 2; n++) {
      ui.hot.find(b => b.x === 398).fn();
      draw();
      assertApart();
      seen.push(ui.hot.length);
    }
    assert.deepEqual(seen, [2, 3, 2], 'three pages, without a way past either end');
    assert.equal(settings(false), true, 'Esc closes it');
    assert.ok(!settings.open());
  }
  assert.deepEqual(over, []);
});

test('"Quit" on the title closes the game at one click, and names another way if the browser refuses', async t => {
  let on = 'Win32';
  const own = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      get platform() {
        return on;
      },
    },
  });
  t.after(() => {
    delete globalThis.navigator;
    if (own) Object.defineProperty(globalThis, 'navigator', own);
  });
  const { drawTitle, settings } = await import('../pixel/screens.js'),
    { touch } = await import('../pixel/draw.js');
  assert.ok(!touch);
  settings(false);
  for (const [S, keys] of [
    [null, 'Ctrl+W closes the tab, and Alt+F4 the window.'],
    [game('mage', 100), 'Cmd+W closes the tab, and Cmd+Q the browser.'],
  ]) {
    on = keys.startsWith('Cmd') ? 'MacIntel' : 'Win32';
    let n = 0;
    const G = { S, resume() {}, create() {}, erase() {}, quit: () => n++ },
      draw = ms => {
        ui.now += ms;
        ui.hot = [];
        words.length = 0;
        drawTitle(G);
        return Math.max(0, ...words.filter(q => q[1] === 260).map(q => q[2]));
      };
    const was = draw(10000),
      about = 'The story deals with the death of children, with grief, and with undead violence.';
    assert.equal(
      was,
      tw(S ? `${S.party[0].name}, level ${S.party[0].level}, in ${S.levels[S.depth]?.name || 'Vessen'}` : about) + 1,
      'below the buttons stands what the story is about before a first game, and after that with whom it goes on',
    );
    const b = ui.hot.filter(q => q.s === 'Quit');
    assert.equal(b.length, 1);
    b[0].fn();
    assert.equal(n, 1);
    assert.equal(draw(100), was, 'nothing is said while the window closes');
    assert.equal(draw(900), tw(`The browser keeps the game open. ${keys}`) + 1);
    assert.equal(draw(10000), was);
  }
  assert.deepEqual(over, []);
});

test('the copy played on the web has "3D version" on the title in place of "Quit"', async () => {
  const { drawTitle, settings } = await import('../pixel/screens.js'),
    { crossing } = await import('../pixel/crossing.js');
  settings(false);
  const was = document.documentElement;
  try {
    document.documentElement = { dataset: { beside: '3d/' } };
    for (const S of [null, game('mage', 100)]) {
      const to = [],
        G = { S, resume() {}, create() {}, erase() {}, quit: () => assert.fail('nothing quits'), leave: p => to.push(p) };
      ui.now += 10000;
      ui.hot = [];
      words.length = 0;
      drawTitle(G);
      assert.equal(ui.hot.filter(b => b.s === 'Quit').length, 0);
      const b = ui.hot.filter(q => q.s === '3D version');
      assert.equal(b.length, 1);
      b[0].fn();
      // With a party, the game asks first whether it comes along.
      assert.deepEqual(to, S ? [] : ['3d/']);
      assert.equal(crossing(''), S ? 'go' : '');
    }
  } finally {
    document.documentElement = was;
  }
  assert.deepEqual(over, []);
});

test('a downloaded copy has "3D version" beside "Quit", and room for every button and for what is said below them', async () => {
  const { drawTitle, notThere, settings } = await import('../pixel/screens.js');
  settings(false);
  const was = globalThis.location;
  globalThis.location = { protocol: 'file:' };
  try {
    const done = game('mage', 100);
    done.stage = 'done';
    done.depth = 6;
    done.levels = { ...done.levels, 6: { things: [{ id: 'girl', k: 'event', event: 'ysolde', used: true }], rooms: [] } };
    for (const S of [null, game('mage', 100), done])
      for (const book of [[], [{}]]) {
        const G = { S, book, resume() {}, create() {}, erase() {}, quit() {}, leave() {} };
        ui.now += 10000;
        ui.hot = [];
        words.length = 0;
        drawTitle(G);
        const all = ui.hot.filter(b => b.s),
          labels = all.map(b => b.s);
        assert.deepEqual(labels, [
          ...(S === done ? ['The last page'] : S ? ['Continue'] : []),
          'New game',
          'Load game',
          ...(book.length ? ['Earlier games'] : []),
          'How to play',
          'Settings',
          'Help',
          '3D version',
          'Quit',
        ]);
        for (const b of all) {
          assert.ok(b.y > 216 && b.y + b.h < 258, `${b.s} is below the picture`);
          assert.ok(b.x >= 4 && b.x + b.w <= 476 && tw(b.s) + 6 <= b.w, b.s);
          for (const o of all)
            assert.ok(o === b || o.y !== b.y || Math.abs(o.x - b.x) === 0 || Math.abs(o.x - b.x) >= b.w + 8, `${b.s} and ${o.s}`);
        }
        if (S === done) {
          let n = 0;
          G.goOn = () => n++;
          all[0].fn();
          assert.equal(n, 1, 'the way back to the last page');
        }
        notThere();
        words.length = 0;
        drawTitle(G);
        assert.ok(words.some(q => q[1] === 260));
      }
  } finally {
    globalThis.location = was;
  }
  assert.deepEqual(over, []);
});

test('every race and class is described in full, whatever is pointed at, and nothing lies over anything', async () => {
  const { drawCreate, newCreate, shownClass } = await import('../pixel/create.js'),
    { RACES } = await import('../pixel/party.js');
  for (const k in RACES) {
    assert.ok(wrap(RACES[k].play, 334).length <= 2, `the advice for ${k}`);
    assert.ok(wrap(RACES[k].blurb, 334).length <= 3, k);
  }
  for (const k in CLASSES) assert.ok(wrap(CLASSES[k].about, 334).length <= 3, k);
  const G = { menu() {}, start() {} },
    draw = (x, y) => {
      words.length = 0;
      frame(G, () => drawCreate(G), x, y);
      assertApart();
      assert.ok(!words.some(w => w[0] < 352 && w[1] > 173 && w[1] < 182), 'the words end above the edge of the panel');
    },
    spot = s => ui.hot.find(b => b.s === s);
  over.length = 0;
  newCreate();
  draw();
  const done = new Set();
  for (const race in RACES) {
    spot(RACES[race].name).fn();
    draw();
    for (const cls of RACES[race].classes) {
      spot(isPair(cls) ? 'Multi-class' : 'Single class')?.fn();
      draw();
      for (const b of ui.hot.filter(b => b.y >= 71 && b.y < 101)) assert.ok(b.x + b.w <= 352 && b.y + b.h <= 100, `${race}: ${b.s}`);
      spot(CLASSES[cls].name).fn();
      draw();
      assert.equal(shownClass(), cls);
      done.add(race + cls);
      for (let y = 22; y < 268; y += 6) for (let x = 6; x < 478; x += 22) draw(x, y);
    }
    spot('Single class')?.fn();
    draw();
  }
  assert.equal(
    done.size,
    Object.values(RACES).reduce((n, R) => n + R.classes.length, 0),
  );
  assert.deepEqual(over, []);
});

test('a class that was picked is kept when another race can have it as well', async () => {
  const { drawCreate, newCreate, caption } = await import('../pixel/create.js');
  const G = { menu() {}, start() {} },
    push = s => {
      ui.hot.find(b => b.s === s).fn();
      frame(G, () => drawCreate(G));
    };
  newCreate();
  frame(G, () => drawCreate(G));
  push('Cleric');
  push('Elf');
  assert.equal(caption()[1], 'Elf cleric');
  push('Human');
  push('Paladin');
  push('Dwarf');
  assert.equal(caption()[1], 'Dwarf fighter');
});

test('F reads on and puts a note away, and neither Space nor a held key does', async () => {
  const { drawSaga, sagaKey } = await import('../pixel/campaign.js'),
    { NOTES } = await import('../pixel/story.js'),
    S = game('thief', 100);
  let back = 0;
  const G = { ...stageOf(S), halls: () => back++ },
    open = () => {
      S.stage = 'note';
      S.depth = 1;
      S.talk = { note: Object.keys(NOTES)[0] };
      words.length = 0;
      frame(G, () => drawSaga(G, 0));
    };
  open();
  assert.ok(
    ui.hot.some(b => b.w > tw('(F) Put it away') + 6 && b.y === 203),
    'the words fit the button',
  );
  assertApart();
  assert.ok(!sagaKey(G, { key: ' ' }));
  assert.ok(sagaKey(G, { key: 'f', repeat: true }));
  assert.equal(S.stage, 'note');
  for (const key of ['f', 'F', 'Enter']) {
    open();
    assert.ok(sagaKey(G, { key }));
    assert.equal(S.stage, 'walk');
    assert.equal(S.talk, null);
  }
  assert.equal(back, 3);
  const id = Object.keys(TALK)[0],
    talk = { ...talkOf(id), id };
  S.stage = 'talk';
  S.talk = { id };
  frame(G, () => drawTalk(G, talk));
  S.talk.said = 'Well.';
  assert.ok(!talkKey(G, talk, { key: ' ' }));
  assert.ok(talkKey(G, talk, { key: 'f', repeat: true }));
  assert.equal(S.talk.said, 'Well.');
  assert.ok(talkKey(G, talk, { key: 'f' }));
  assert.notEqual(S.talk?.said, 'Well.');
});

test('the story is told before the dice, and the arrival accounts for the gold and the potions', async () => {
  const O = await import('../pixel/opening.js'),
    { INTRO, ARRIVAL, TALK } = await import('../pixel/story.js'),
    { drawSaga, sagaKey } = await import('../pixel/campaign.js');
  const enter = { key: 'Enter' },
    S = newGame(SEED, makeMember({ name: 'Andromolight', cls: 'mage', race: 'elf', ab: rollFor('mage', 'elf', rng(SEED)).ab })),
    G = { ...stageOf(S), making: true };
  O.newOpening();
  for (let i = 0; i < INTRO.length; i++) {
    assert.ok(O.telling());
    frame(G, () => drawSaga(G, 0));
    assert.ok(sagaKey(G, enter));
  }
  assert.ok(!O.telling());
  O.newOpening();
  frame(G, () => drawSaga(G, 0));
  ui.hot.find(b => b.x === 400).fn();
  assert.ok(!O.telling(), 'it can be skipped');
  // The letter lies over the foot of the picture, and leaves most of it to be seen.
  INTRO.forEach(t => assert.ok(wrap(t, 450).length <= 5, t));
  assert.equal(S.gold, 10);
  assert.match(INTRO.at(-1), /10 gold pieces for the journey.* 160 more/);
  G.making = false;
  assert.equal(S.stage, 'intro');
  frame(G, () => drawSaga(G, 0));
  assert.ok(sagaKey(G, enter));
  assert.equal(S.stage, 'town');
  assert.ok(wrap(ARRIVAL.replace('{hero}', 'WWWWMMMMAAAA'), 340).length <= 5);
  assert.match(ARRIVAL, new RegExp(`${S.gold} gold pieces`));
  assert.equal(S.potions, 0);
  const N = TALK.odile.nodes,
    gift = N.go.o[0].ok.fx;
  assert.equal(gift.potion, 3);
  for (const { t } of N.go.t) {
    assert.match(t, new RegExp(`${gift.gold} gold pieces`));
    assert.match(t, /three healing potions/);
  }
  assert.deepEqual(over, []);
});

test('Odile pays what her letter promised when she first meets the party, and only then', () => {
  for (const flags of [{}, { prior: 1 }, { prior: 1, corvane: 1 }]) {
    const S = game('mage');
    S.flags = { ...flags };
    S.deepest = flags.corvane ? 5 : flags.prior ? 2 : 0;
    S.gold = 10;
    const words = () => textOf(talkOf('odile').nodes[S.talk.node], S);
    assert.ok(speak(S, 'odile'));
    assert.match(words(), /^You came! .*160/);
    assert.equal(S.gold, 170);
    S.talk = null;
    assert.ok(speak(S, 'odile'));
    assert.doesNotMatch(words(), /^You came!/);
    assert.equal(S.gold, 170);
  }
});

test('the ninth bell is heard once in the opening, when its second page opens', async () => {
  const O = await import('../pixel/opening.js'),
    { INTRO } = await import('../pixel/story.js'),
    { SFX } = await import('../pixel/sound.js'),
    real = SFX.toll,
    enter = { key: 'Enter' },
    at = [];
  let page = 0;
  SFX.toll = () => at.push(page);
  try {
    O.newOpening();
    for (page = 1; page <= INTRO.length; page++) O.openingKey(enter);
    assert.ok(!O.telling());
    assert.deepEqual(at, [1]);
  } finally {
    SFX.toll = real;
  }
});

test('it is winter in Vessen, and snow falls on every visit', async () => {
  const { INTRO } = await import('../pixel/story.js'),
    { snowfall } = await import('../pixel/town.js'),
    { g } = await import('../pixel/draw.js');
  assert.match(INTRO.join(' '), /middle of winter/);
  let n = 0;
  const real = g.fillRect;
  g.fillRect = (x, y) => {
    n++;
    assert.ok(y <= 228);
  };
  try {
    for (const [k, w] of [
      [0.8, 0],
      [1.7, 0.3],
      [1.3, 1.5],
    ]) {
      n = 0;
      snowfall(123456, k, w);
      assert.ok(n > 100, 'there is snow in the air');
    }
  } finally {
    g.fillRect = real;
  }
});

test('the setting on the title screen decides what happens when everybody falls in a new game', async () => {
  const { drawCreate, newCreate, createKey } = await import('../pixel/create.js'),
    { opt } = await import('../pixel/screens.js'),
    was = opt.grim;
  const G = {
      menu() {},
      start(m, grim) {
        G.grim = grim;
      },
    },
    draw = () => frame(G, () => drawCreate(G));
  try {
    for (const v of [true, false]) {
      opt.grim = v;
      newCreate();
      draw();
      draw();
      createKey({ key: 'Enter' });
      draw();
      createKey({ key: 'Enter' });
      assert.equal(G.grim, v);
    }
  } finally {
    opt.grim = was;
  }
});

const pairGame = (gold = 4000) => {
  const S = game('fighter', gold),
    P = ['cleric+mage', 'fighter+cleric', 'ranger+cleric', 'fighter+thief'],
    who = (cls, i) => ({
      ...makeMember({ id: 'p' + i, name: 'Andromolight', cls, race: 'halfelf', ab: rollFor(cls, 'halfelf', rng(SEED + i)).ab }),
      lean: Object.keys(LEANINGS[cls])[0],
      fee: 95,
      line: 'Here.',
    });
  S.party = P.map(who);
  S.recruits = PAIRS.map((c, i) => who(c, i + 10));
  return S;
};
test('people of two classes fit everywhere in town, on their page, before a fight and after it', async () => {
  const { drawSaga } = await import('../pixel/campaign.js'),
    Saga = await import('../pixel/saga.js');
  over.length = 0;
  for (const n of [1, 4]) {
    const S = pairGame(),
      G = stageOf(S),
      draw = (f, x, y) => {
        words.length = 0;
        frame(G, f, x, y);
        assertApart();
      },
      saga = (x, y) => draw(() => drawSaga(G, 0), x, y);
    S.party.length = n;
    for (const k of ['inn', 'hire', 'school', 'forge', 'chapel', 'shop']) {
      openPlace(k);
      draw(() => drawTown(G));
    }
    openPlace('hire');
    draw(() => drawTown(G));
    for (const m of S.recruits) {
      ui.hot.findLast(b => b.tipKey?.hire === m.id).fn();
      draw(() => drawTown(G));
    }
    ui.hot.findLast(b => b.w === 118 && b.h === 17).fn();
    draw(() => drawTown(G));
    assert.equal(ui.hot.filter(b => b.tipKey?.row).length, 8 + n);
    openPlace();
    Saga.descend(S, 1);
    Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
    S.talk = null;
    S.stage = 'prep';
    saga();
    S.stage = 'spells';
    saga();
    for (const m of S.party)
      if (partsOf(m.cls).includes('mage')) {
        m.spells = [];
        saga();
        const c = ui.hot.filter(b => b.tipKey?.spell);
        for (const b of c) b.fn();
        assert.equal(m.spells.length, 2);
      }
    S.offers = S.party
      .slice(0, 2)
      .flatMap(m => ['w', 'a'].map(s => ({ who: m.id, k: 'plus', s })))
      .slice(0, 3);
    S.stage = 'done';
    S.flags.end_home = 1;
    let shut = 0;
    G.forget = () => {
      shut = 1;
    };
    G.record = () => ({ keep: 'chain' });
    S.party[0].finds = ['chain', 'helm', 'greaves', 'gauntlets', 'slippers', 'pilgrim', 'lowgate', 'warding', 'steady', 'bellhammer'];
    while (!shut) {
      saga();
      ui.hot.find(q => q.w === 110 && q.y === 222).fn();
    }
  }
  assert.deepEqual(over, []);
});

test('what is used up is told before a fight, at the gate, at the inn and on the page of a person', async () => {
  const { drawSaga } = await import('../pixel/campaign.js'),
    Saga = await import('../pixel/saga.js');
  over.length = 0;
  for (const L of [
    ['mage', 'cleric', 'cleric+mage', 'paladin'],
    ['cleric', 'paladin', 'cleric', 'fighter'],
  ]) {
    const S = game(L[0]),
      G = stageOf(S),
      draw = (x, y) => {
        words.length = 0;
        frame(G, () => drawSaga(G, 0), x, y);
        assertApart();
      };
    S.party = L.map((cls, i) => {
      const race = cls.includes('+') ? 'halfelf' : 'human';
      return { ...makeMember({ id: 'q' + i, name: 'Bartholomew', cls, race, ab: rollFor(cls, race, rng(SEED + i)).ab }) };
    });
    for (const m of S.party) m.spent = Object.fromEntries(Saga.castsLeft(m).map(q => [q.k, 1]));
    S.next = { blessed: 1, casts: 1, dread: 1 };
    for (const k of ['gate', 'inn', 'hire']) {
      openPlace(k);
      draw();
    }
    for (const m of S.party) {
      openSheet(m.id);
      draw();
    }
    sheet.id = null;
    openPlace('inn');
    draw();
    ui.hot.find(b => b.tipKey?.sleep).fn();
    assert.deepEqual(Saga.wearyOf(S), []);
    if (S.stage === 'spells') Saga.wake(S);
    draw();
    openPlace();
    for (const m of S.party) m.spent = Object.fromEntries(Saga.castsLeft(m).map(q => [q.k, 1]));
    S.next = {};
    Saga.descend(S, 1);
    for (S.camps of [1, 12])
      for (const k of ['camp', 'walk']) {
        S.stage = k;
        draw();
      }
    S.levels[1].things.find(t => t.k === 'lantern').lit = true;
    S.stage = 'lantern';
    draw();
    openPlace('gate');
    S.stage = 'town';
    draw();
    openPlace();
    S.stage = 'walk';
    Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
    S.talk = null;
    S.stage = 'prep';
    draw();
  }
  assert.deepEqual(over, []);
});

test('every spell, prayer and cantrip has a picture that explains it, on the page about a person and at the inn before anybody is hired', async () => {
  const { drawSaga } = await import('../pixel/campaign.js'),
    Saga = await import('../pixel/saga.js');
  over.length = 0;
  const said = () =>
      [...texts.keys()]
        .join('\n')
        .replace(/#\S*|\n/g, ' ')
        .replace(/\s+/g, ' '),
    pictured = () => ui.hot.filter(b => b.tipKey?.known);
  for (const cls of ['fighter', 'paladin', 'cleric', 'mage', 'cleric+mage']) {
    const S = game('fighter'),
      G = stageOf(S),
      race = isPair(cls) ? 'halfelf' : 'human',
      m = makeMember({ id: 'q0', name: 'Bartholomew', cls, race, ab: rollFor(cls, race, rng(SEED)).ab }),
      draw = (x, y) => {
        words.length = 0;
        texts.clear();
        frame(G, () => drawSaga(G, 0), x, y);
      };
    // Everything that brings one more action with a number, and the most spells there is room for.
    m.level = 8;
    m.talents = TREE[cls].flat().filter(t => TALENTS[t].ab || t === 'memory');
    if (partsOf(cls).includes('mage')) m.spells = SPELLBOOK.slice(0, Saga.slots(m));
    if (partsOf(cls).includes('cleric')) m.prayers = PRAYERBOOK.slice(0, 3);
    const all = [...new Set([...Saga.castsLeft(m).map(q => q.k), ...(partsOf(cls).includes('mage') ? [m.cantrip] : [])])].sort();
    const check = (what, right) => {
      draw();
      const L = pictured();
      assert.deepEqual(L.map(b => b.tipKey.known).sort(), all, `${what}, ${cls}`);
      assertApart();
      for (const [i, b] of L.entries()) {
        assert.ok(b.x + b.w <= right && (!i || b.x >= L[i - 1].x + L[i - 1].w), `${what}, ${cls}: ${b.x}`);
        draw(b.x + 3, b.y + 3);
        draw(b.x + 3, b.y + 3);
        assert.match(said(), /(Spell|Prayer|Cantrip|Skill): (unlimited|\d+ (cast|use)s? left)/, `${what}, ${cls}, ${b.tipKey.known}`);
      }
    };
    S.recruits = [{ ...m, id: 'n0', fee: 50, line: 'Good evening.' }];
    openPlace('hire');
    check('inn', 240);
    openPlace();
    S.party = [m];
    openSheet(m.id);
    check('page', 236);
    const k = Saga.castsLeft(m)[0]?.k;
    if (k) {
      // During a fight, the fight knows what is left.
      G.usesOf = () => ({ ...Object.fromEntries(all.map(q => [q, 1])), [k]: 0 });
      draw();
      const b = pictured().find(q => q.tipKey.known === k);
      draw(b.x + 3, b.y + 3);
      draw(b.x + 3, b.y + 3);
      assert.match(said(), /used up until the next rest/);
    }
    sheet.id = null;
  }
  assert.deepEqual(over, []);
});

test('the page of a person names what is still available until the next rest', async () => {
  const { drawSaga } = await import('../pixel/campaign.js'),
    Saga = await import('../pixel/saga.js');
  over.length = 0;
  for (const [cls, k] of [
    ['mage', 'missile'],
    ['cleric', 'cure'],
    ['cleric+mage', 'cure'],
  ]) {
    const S = game('mage'),
      G = stageOf(S),
      race = cls.includes('+') ? 'halfelf' : 'human';
    S.party = [makeMember({ id: 'q0', name: 'Rowan', cls, race, ab: rollFor(cls, race, rng(SEED)).ab })];
    const m = S.party[0];
    m.spent = { [k]: 1 };
    const { n, left } = Saga.castsLeft(m).find(q => q.k === k);
    openSheet(m.id);
    words.length = 0;
    texts.clear();
    frame(G, () => drawSaga(G, 0));
    assertApart();
    sheet.id = null;
    const said = [...texts.keys()].join('\n');
    assert.match(said.replace(/#\S*|\n/g, ' ').replace(/\s+/g, ' '), /Until the next rest:/);
    assert.ok(said.includes(`${left} of ${n}`), said);
    assert.ok(!said.includes('used up'), said);
  }
  assert.deepEqual(over, []);
});

test('spells are chosen after a rest, never one too few, and only shown before a fight', async () => {
  const { drawSaga, sagaKey } = await import('../pixel/campaign.js'),
    Saga = await import('../pixel/saga.js');
  over.length = 0;
  for (const two of [false, true]) {
    const S = game('mage'),
      G = stageOf(S),
      draw = (x, y) => {
        words.length = 0;
        frame(G, () => drawSaga(G, 0), x, y);
        assertApart();
      },
      spells = () => ui.hot.filter(b => b.tipKey?.spell || b.tipKey?.less),
      known = () => ui.hot.filter(b => b.tipKey?.known);
    let began = 0;
    G.fight = () => {
      began++;
    };
    G.halls = () => {};
    if (two) S.party.push({ ...copy(S.party[0]), id: 'second', name: 'Andromolight' });
    const done = () => {
      draw();
      ui.hot.find(b => b.w === 110 && b.y === 202).fn();
    };
    openPlace('inn');
    draw();
    ui.hot.find(b => b.tipKey?.choose).fn();
    assert.equal(S.stage, 'spells');
    if (two) {
      draw();
      press(/Next: Andromolight/);
    }
    done();
    assert.equal(S.stage, 'town', 'with every spell chosen there is no warning');
    const m = S.party.at(-1);
    assert.ok(Saga.learn(S, m.id, 'memory'));
    Saga.descend(S, 1);
    Saga.meetRoom(S, S.levels[1].rooms.find(q => q.pack.length).id, 0);
    S.talk = null;
    S.stage = 'prep';
    const was = copy(S.party.map(q => q.spells));
    for (const n of [0, 1]) {
      draw();
      if (n && two) {
        ui.hot.find(b => b.h === 14 && b.y === 36).fn();
        draw();
      }
      assert.equal(spells().length, 0, 'nothing to choose before a fight');
      assert.equal(known().length, 5, 'four spells and the cantrip');
      for (const b of ui.hot.filter(q => q.tipKey?.known)) {
        assert.equal(b.fn, null);
        draw(b.x + 2, b.y + 2);
      }
    }
    ui.hot.find(b => b.w === 120 && b.y === 202 && b.x > 240).fn();
    assert.equal(began, 1, 'and nothing holds the party up');
    assert.deepEqual(
      S.party.map(q => q.spells),
      was,
    );
    for (const L of [[], ['web', 'web'], ['web', 'sleep', 'bolt', 'haste', 'missile']]) {
      m.spells = L;
      draw();
    }
    m.spells = was.at(-1);
    S.enc = null;
    S.camps = 1;
    S.stage = 'camp';
    draw();
    assert.ok(sagaKey(G, { key: 'f' }));
    assert.equal(S.stage, 'spells');
    done();
    done();
    assert.equal(S.stage, 'spells', 'and clicking again does not help');
    draw();
    assert.equal(ui.hot.filter(b => b.tipKey?.spell).length, 8);
    const free = ui.hot.find(b => b.tipKey?.spell && !m.spells.includes(b.tipKey.spell));
    free.fn();
    assert.equal(m.spells.length, Saga.slots(m), 'the spells on show are those of the mage who is short');
    done();
    assert.equal(S.stage, 'walk');
    m.spells = [];
    S.stage = 'spells';
    draw();
    assert.ok(sagaKey(G, { key: 'f' }));
    assert.equal(S.stage, 'spells');
    m.spells = Array(Saga.slots(m)).fill('web');
    draw();
    sagaKey(G, { key: 'f' });
    assert.equal(S.stage, 'walk');
  }
  openPlace();
  assert.deepEqual(over, []);
});

test('what every spell does can be read in full, and every number of dice is also given as a range', () => {
  for (const k of [...SPELLBOOK, ...PRAYERBOOK, ...CANTRIPS, 'turn'])
    for (const tal of [[], ['bolts', 'extend', 'sculpt', 'kindle', 'balm', 'ward']]) {
      const s = explain({ name: 'Bartholomew', tal }, k);
      assert.ok(wrap(s, 416).length <= 3, `${k}: ${s}`);
      assert.doesNotMatch(s, /undefined|NaN/);
      if (/\dd\d/.test(s)) assert.match(s, /\d to \d+ damage( \(|,)/);
      assert.ok(wrap(about({ name: 'Bartholomew', tal }, k), 103).length <= 5, k);
    }
  assert.match(explain({ tal: [] }, 'fireball'), /your own people too/);
  assert.match(explain({ tal: ['sculpt'] }, 'fireball'), /not harmed/);
});

test('the screen before a fight does not tell what the room holds, and has room for every kind of enemy', async () => {
  const { drawSaga } = await import('../pixel/campaign.js'),
    Saga = await import('../pixel/saga.js');
  over.length = 0;
  for (const cls of ['mage', 'fighter', 'cleric']) {
    const S = game(cls),
      G = stageOf(S);
    while (S.party.length < 4) S.party.push({ ...copy(S.party[0]), id: 'q' + S.party.length, name: 'Bartholomew' });
    Saga.descend(S, 1);
    const r = S.levels[1].rooms.find(q => q.pack.length);
    r.find = 'cloak';
    Saga.meetRoom(S, r.id, 0);
    S.talk = null;
    S.stage = 'prep';
    r.tries = [{ k: 'listen', ok: true }];
    for (const pack of [
      r.pack,
      ...[0, 6, 12].map(i =>
        Object.keys(FOES)
          .slice(i, i + 6)
          .flatMap(k => [k, k, k]),
      ),
      Object.keys(FOES).slice(0, 9),
    ]) {
      r.pack = pack;
      words.length = 0;
      texts.clear();
      frame(G, () => drawSaga(G, 0));
      assertApart();
      const said = [...texts.keys()].join('|');
      assert.match(said, /Waiting inside/);
      assert.doesNotMatch(said, /guard\b.*Cloak|They guard|Cloak of/);
      for (const b of ui.hot.filter(q => q.tipKey?.kind || q.tipKey?.known)) {
        words.length = 0;
        frame(G, () => drawSaga(G, 0), b.x + 2, b.y + 2);
        assertApart();
      }
      assert.equal(new Set(ui.hot.filter(b => b.tipKey?.kind).map(b => b.tipKey.kind)).size, new Set(pack).size);
    }
  }
  assert.deepEqual(over, []);
});

test('selling at the shop sounds of coins, and only when something was sold', async () => {
  const { SFX } = await import('../pixel/sound.js'),
    S = game('fighter'),
    G = stageOf(S),
    was = SFX.coins,
    id = Object.keys(GEAR).find(k => GEAR[k].cls.includes('fighter'));
  let n = 0;
  SFX.coins = () => {
    n++;
  };
  try {
    S.party[0].pack = [id];
    openPlace('shop');
    const draw = () => frame(G, () => drawTown(G)),
      sell = () => ui.hot.find(b => /^Sell/.test(b.s || ''));
    draw();
    spotOf(t => t.pack === 0).fn();
    draw();
    const b = sell(),
      gold = S.gold;
    b.fn();
    assert.ok(S.gold > gold);
    assert.equal(n, 1);
    b.fn();
    assert.equal(n, 1);
  } finally {
    SFX.coins = was;
    openPlace();
  }
});

test('a click takes a spell again while there is room, and "-" puts one back', async () => {
  const { drawSaga } = await import('../pixel/campaign.js'),
    Saga = await import('../pixel/saga.js');
  over.length = 0;
  const S = game('mage');
  Saga.descend(S, 1);
  S.stage = 'spells';
  frame(stageOf(S), () => drawSaga(stageOf(S), 0));
  ui.hot.find(b => b.tipKey?.leaf === 'harm').fn();
  {
    const who = S.party[0],
      G = stageOf(S);
    who.spells = ['fireball'];
    const draw = (x, y) => {
        words.length = 0;
        frame(G, () => drawSaga(G, 0), x, y);
        assertApart();
      },
      find = (t, k) => ui.hot.findLast(b => b.tipKey?.[t] === k),
      click = (t, k) => {
        draw();
        const b = find(t, k);
        draw(b.x + 2, b.y + 2);
        find(t, k).fn();
        draw(b.x + 2, b.y + 2);
      };
    draw();
    assert.equal(ui.hot.filter(b => b.tipKey?.less).length, 1, 'only a spell that was taken can be put back');
    for (let i = 0; i < 5; i++) click('spell', 'missile');
    assert.deepEqual(who.spells, ['fireball', 'missile', 'missile', 'missile'], 'no more than there is room for');
    click('less', 'missile');
    assert.deepEqual(who.spells, ['fireball', 'missile', 'missile']);
    click('less', 'fireball');
    assert.deepEqual(who.spells, ['missile', 'missile']);
    who.spells = Array(4).fill('bolt');
    click('spell', 'bolt');
    click('spell', 'missile');
    assert.deepEqual(who.spells, Array(4).fill('bolt'));
  }
  assert.deepEqual(over, []);
});

test('the buttons of a fight never touch, have a key each, and stay in their panel', async () => {
  const { barAt, MOVE_AT } = await import('../pixel/draw.js');
  for (let n = 4; n <= 15; n++)
    for (const top of n < 9 ? [0, 4] : [0, n - 5, 8].filter(t => t <= 8 && n - t <= 8)) {
      const B = barAt(n, top);
      assert.equal(new Set(B.map(b => b.key)).size, n);
      assert.ok(
        B.every(b => b.key && b.x >= MOVE_AT.x + MOVE_AT.w && b.x + b.w <= 416 && b.y >= 231 && b.y + b.h <= 269),
        `${n} ${top}`,
      );
      for (const [i, a] of B.entries())
        for (const b of B.slice(i + 1))
          assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${n} ${top}`);
    }
});

test('a reward card says whether it is a weapon, armour or something else, and whose, inside its card', async () => {
  const { forWhom } = await import('../pixel/screens.js'),
    { drawSaga } = await import('../pixel/campaign.js'),
    { tw } = await import('../pixel/draw.js'),
    { NAMES } = await import('../pixel/party.js');
  const say = (o, n = 2) => forWhom(o, 'Edric', n),
    find = id => ({ k: 'find', id });
  assert.equal(say(find('oath')), 'Magic Long Sword for Edric');
  assert.equal(say(find('plate')), 'Magic armour for Edric');
  assert.equal(say(find('ring')), 'Magic ring for Edric');
  assert.equal(say(find('boots')), 'Magic shoes for Edric');
  assert.equal(say(find('needle')), 'Magic Short Sword for Edric');
  assert.equal(say({ k: 'plus', slot: 'w' }), 'Better weapon for Edric');
  assert.equal(say({ k: 'plus', slot: 'a' }), 'Better armour for Edric');
  const all = [...Object.keys(GEAR).map(find), { k: 'plus', slot: 'w' }, { k: 'plus', slot: 'a' }];
  for (const o of all)
    for (const n of [2, 3]) {
      for (const name of Object.values(NAMES).flat()) assert.ok(forWhom(o, name, n).endsWith(' for ' + name), `${name} is cut`);
      assert.ok(tw(forWhom(o, 'Bartholomew', n)) <= (n > 2 ? 138 : 186));
      assert.ok(tw(forWhom(o, 'WWWWWWWWWWWWWW', n)) <= (n > 2 ? 138 : 186));
    }
  for (const k in GEAR) assert.ok(wrap(GEAR[k].n, 138).length <= 2 && tw(`Only to sell: ${M.worthOf(k)} gold`) <= 138, k);
  for (const k in GEAR) assert.ok(wrap(GEAR[k].d, 136).length <= 4, `${k} is cut on a card`);
  // The card itself, as it is drawn after a fight.
  const S = game('fighter'),
    G = stageOf(S),
    who = S.party[0].id;
  S.depth = 1;
  const r = levelAt(S, 1).rooms.find(q => q.pack?.length);
  S.enc = { room: r.id, door: 0 };
  S.paid = 5;
  S.stage = 'reward';
  S.offers = [
    { ...find('sword2'), who },
    { k: 'plus', slot: 'a', who },
    { k: 'potion', n: 2 },
  ];
  words.length = 0;
  over.length = 0;
  frame(G, () => drawSaga(G, 0));
  assert.deepEqual(over, []);
  for (const o of S.offers.slice(0, 2))
    assert.ok(
      words.some(q => q[2] === tw(forWhom(o, S.party[0].name, 3, S.party[0])) + 1),
      'the line is on the card',
    );
});

test('a reward card shows the numbers of the thing in the hands of whoever it is for, inside its card', async () => {
  const { drawSaga } = await import('../pixel/campaign.js'),
    { changes } = await import('../pixel/doll.js'),
    { numberRows } = await import('../pixel/screens.js');
  for (const cls of Object.keys(CLASSES)) {
    const S = game(cls),
      G = stageOf(S),
      m = S.party[0];
    S.depth = 1;
    S.enc = { room: levelAt(S, 1).rooms.find(q => q.pack?.length).id, door: 0 };
    S.stage = 'reward';
    const L = [
      ...Object.keys(GEAR)
        .filter(id => (!GEAR[id].rolled || /\+5/.test(id)) && !M.whyWear(id, m))
        .map(id => ({ k: 'find', id })),
      { k: 'plus', slot: 'w' },
    ];
    for (const o of L) {
      const stats = o.id ? changes(m, M.withOn(o.id, m), M.placeFor(o.id) === 'weapon') : changes(m, improved(m, 'w'), true);
      if (o.k === 'plus' || M.placeFor(o.id) === 'weapon') assert.equal(stats[0][0], 'Damage');
      assert.ok(numberRows(stats, 140).length <= 2, o.id);
      S.offers = [1, 2, 3].map(() => ({ ...o, who: m.id }));
      words.length = 0;
      over.length = 0;
      frame(G, () => drawSaga(G, 0));
      assert.deepEqual(over, []);
      assertApart();
      const card = words.filter(q => q[1] >= 75 && q[1] < 204);
      for (const [n, v] of stats)
        assert.ok(
          card.some(a => a[2] === tw(n) + 1 && card.some(b => b[1] === a[1] && b[2] === tw(v) + 1 && b[0] === a[0] + tw(n + ' '))),
          `${o.id}: ${n} ${v}`,
        );
      assert.ok(
        card.every(q => q[1] + 8 <= 203),
        `${o.id} runs out of its card`,
      );
    }
  }
});

test('the colour of a number says whether the thing is really better in a fight, with its fire and the time to load', async () => {
  const { changes } = await import('../pixel/doll.js'),
    { full } = await import('../pixel/sheet.js'),
    GOOD = '#6ad46a',
    BAD = '#ff9a7a',
    wanted = d => (d > 1e-9 ? GOOD : d < -1e-9 ? BAD : undefined),
    leads = m => WEAPONS[armsOf(m.cls, m.finds.map(k => GEAR[k].arm).find(Boolean) || m.wep).lead],
    // Worked out here from the weapon itself, and not with the numbers that the colours are made from.
    harm = m => {
      const W = leads(m),
        [n, s] = W.dice,
        blow = (n * (s + 1)) / 2 + (W.dmg || 0),
        fire = m.finds.some(k => GEAR[k].fire) ? 3.5 : 0,
        // Skill, Strength and the like are the same for everybody's own weapon, so they are read from the words.
        more = +(handles(m).dmg.split(',')[0].split('+')[1] || 0) - (W.dmg || 0);
      const once = blow + more + fire,
        twice = W.throws ? blow + fire : 0;
      return (once + twice) / (W.cd && !m.finds.includes('quiver') ? 2 : 1);
    };
  let n = 0;
  for (const cls of Object.keys(CLASSES)) {
    const own = game(cls).party[0],
      all = [
        ...Object.keys(WEAPONS).map(k => ({ k, plus: 0, shot: 0 })),
        ...Object.keys(GEAR).filter(k => !GEAR[k].rolled || /\+[15]/.test(k)),
      ].filter(it => !M.whyWear(it, own)),
      held = ['crossbow', 'great', 'darts', 'crossbow+1-flame', 'darts+1-flame', 'cinder', 'staff+1-flame'];
    for (const m of [own, ...all.filter(it => held.includes(it.k || it)).map(it => M.withOn(it, own))])
      for (const it of all) {
        if (M.whyWear(it, m)) continue;
        const q = M.withOn(it, m),
          A = full(m),
          B = full(q),
          hit = (F, W) => F.hit + (W.hit || 0) - F.thac0,
          L = changes(m, q, M.placeFor(it) === 'weapon');
        for (const [name, d] of [
          ['Damage', harm(q) - harm(m)],
          ['Hit', hit(B, leads(q)) - hit(A, leads(m))],
          ['Armour', A.ac - B.ac],
          ['Moves', B.mv - A.mv],
          ['Hit points', B.max - A.max],
          ['Saves', B.sv - A.sv],
        ]) {
          const c = L.find(r => r[0] === name)?.[2];
          assert.equal([GOOD, BAD].includes(c) ? c : undefined, wanted(d), `${cls}, ${M.nameOf(it)} for ${handles(m).n}: ${name}`);
          n++;
        }
      }
  }
  assert.ok(n > 10000, `${n} compared`);
  // And what it goes by can be read.
  const m = game('fighter').party[0],
    row = (it, name, who = m) => changes(who, M.withOn(it, who), true).find(q => q[0] === name);
  assert.deepEqual(row({ k: 'crossbow', plus: 0, shot: 0 }, 'Reload').slice(1), [1, BAD]);
  assert.match(row('dirk+1-flame', 'Damage')[1], /\+1d6$/);
  assert.equal(row('sword+1', 'Reload'), undefined);
});

test('a reward card shows the thing itself and not who it is for', async () => {
  const { drawSaga } = await import('../pixel/campaign.js'),
    { emblem } = await import('../pixel/icons.js'),
    { picOf } = await import('../pixel/rules.js'),
    S = game('fighter'),
    G = stageOf(S),
    m = S.party[0];
  S.depth = 1;
  S.enc = { room: levelAt(S, 1).rooms.find(q => q.pack?.length).id, door: 0 };
  S.stage = 'reward';
  const shows = (o, pic) => {
    S.offers = [{ ...o, who: m.id }];
    pictures.length = 0;
    frame(G, () => drawSaga(G, 0));
    assert.ok(pictures.includes(emblem(pic, false, 4).hi), `${o.id || o.slot}: ${pic}`);
  };
  for (const id in GEAR) shows({ k: 'find', id }, picOf(id, m));
  shows({ k: 'plus', slot: 'w' }, m.wep);
  shows({ k: 'plus', slot: 'a' }, 'worn_armour');
  // What is not made of plate has a picture of its own.
  for (const id of ['cloak', 'shadow', 'chain', 'hood', 'circlet', 'breeches', 'slippers']) assert.match(picOf(id), /^find_/);
});

test('the cards after a fight stand in the same place with and without new levels, and no words overlap', async () => {
  const { drawSaga } = await import('../pixel/campaign.js'),
    S = game('fighter'),
    G = stageOf(S),
    who = S.party[0].id;
  G.halls = () => {};
  S.depth = 1;
  S.enc = { room: levelAt(S, 1).rooms.find(q => q.kind === 'crypt').id, door: 0 };
  S.stage = 'reward';
  const draw = more => {
    Object.assign(
      S,
      {
        paid: 13,
        rose: [],
        haul: { slain: 3, healed: 12, where: 'An Abbey Guard was carrying something.' },
        offers: [
          { k: 'plus', slot: 'w', who },
          { k: 'potion', n: 1 },
          { k: 'gold', n: 50 },
        ],
      },
      more,
    );
    words.length = 0;
    over.length = 0;
    frame(G, () => drawSaga(G, 0));
    assert.deepEqual(over, []);
    assertApart();
    return ui.hot.filter(q => q.h === 128).map(q => [q.x, q.y]);
  };
  const at = draw({});
  assert.equal(at.length, 3);
  const N = ['Bartholomew', 'Andromolight', 'Maximiliana', 'Wilhelmina'];
  for (const rose of [
    ['Everybody reaches level 2.'],
    [`${N[0]} reaches level 2.`, `${N.slice(1).join(' and ')} reach level 3.`],
    N.map(q => `${q} reaches level 2.`),
  ])
    assert.deepEqual(draw({ rose }), at);
  // A crowd, some of whom ran away, and what the next fight brings beside the party.
  draw({ paid: 1200, gain: 1640, haul: { slain: 7, fled: 2, healed: 12 }, next: { blessed: 1, casts: 1 } });
  // "(Home) Menu" stands in a button of its own at the very edge.
  assert.ok(
    words.every(([x, y, w]) => (y < 12 && x < 6) || (x >= 6 && x + w <= 476)),
    'every line keeps clear of the edges',
  );
  delete S.gain;
  delete S.next;
  draw({ paid: 0 });
  // A click on a card only marks it, and the button takes it.
  const take = () => ui.hot.find(q => q.w === 110),
    was = S.gold;
  assert.ok(!take(), 'nothing can be taken before a choice');
  for (const i of [2, 1, 1]) ui.hot.filter(q => q.h === 128)[i].fn();
  assert.equal(S.stage, 'reward');
  assert.equal(S.gold, was);
  frame(G, () => drawSaga(G, 0));
  assert.ok(take());
  draw({});
  assert.ok(!take(), 'the next reward begins without a choice');
  draw({ haul: undefined });
  draw({
    haul: { slain: 1, healed: 0, where: 'Something is hidden behind the skulls on a shelf.', all: true },
    rose: ['Everybody reaches level 2.'],
  });
  const b = ui.hot.find(q => q.w === 110);
  assert.ok(b.y >= 203 && b.y + b.h <= 227);
  b.fn();
  assert.equal(S.gold, 1050);
  assert.equal(S.stage, 'walk');
});

test('a find goes to its place, and what was there goes into the bag, wherever it comes from', async () => {
  const Saga = await import('../pixel/saga.js'),
    { placeOf, PLACES } = await import('../pixel/rules.js');
  for (const k in GEAR) assert.ok(PLACES.includes(placeOf(k)), k);
  for (const p of PLACES)
    assert.ok(
      SPOTS.some(o => o.place === p),
      p,
    );
  const S = game('fighter'),
    m = S.party[0];
  Object.assign(m, { finds: ['sword2', 'ring'], wep: 'sword' });
  S.stage = 'reward';
  S.depth = 1;
  Saga.descend(S, 1);
  S.enc = { room: S.levels[1].rooms.find(r => r.kind !== 'boss' && r.pack.length).id };
  S.stage = 'reward';
  S.offers = [{ k: 'find', id: 'cinder', who: m.id }];
  assert.ok(Saga.take(S, 0));
  assert.deepEqual([m.finds, m.pack], [['sword2', 'ring'], ['cinder']], 'it waits in the bag');
  assert.match(S.says, /Cinderlight.* is in the bag of/);
  assert.ok(M.equip(S, m.id, 0));
  assert.deepEqual([m.finds, m.pack], [['ring', 'cinder'], ['sword2']]);
  const ac = Saga.full(m).ac;
  assert.ok(M.equip(S, m.id, 0));
  assert.ok(M.takeOff(S, m.id, 'ring'));
  assert.deepEqual([m.finds, m.pack], [['sword2'], ['cinder', 'ring']]);
  assert.equal(Saga.called(m, 'w'), 'The Old Guard +2');
  assert.equal(Saga.full(m).ac, ac);
  const T = game('thief');
  T.party[0].finds = ['boots', 'slippers', 'cloak'];
  const back = load(JSON.stringify(T));
  assert.deepEqual(back.party[0].finds, ['boots', 'cloak']);
  assert.deepEqual(back.party[0].pack, ['slippers']);
});

test('the page about somebody says who they are, and equips, gives and takes off whatever they carry', async () => {
  const { drawSaga } = await import('../pixel/campaign.js'),
    { tree } = await import('../pixel/screens.js'),
    { ICON } = await import('../pixel/icons.js');
  over.length = 0;
  tree(false);
  // The box holds seven lines, or two and a line of numbers above the buttons.
  for (const c of Object.keys(CLASSES)) {
    assert.ok(wrap(CLASSES[c].about, 218).length <= 6, c);
    for (const w of [...CHOICE[c], ...RARE[c]]) assert.ok(ICON[w], w);
  }
  for (const k in GEAR) assert.ok(wrap(GEAR[k].d, 218).length <= 3, k);
  for (const k in WEAPONS) assert.ok(wrap(WEAPONS[k].d, 218).length <= 3, k);
  for (const s of Object.values(NUMBERS)) assert.ok(wrap(s, 218).length <= 4, s);
  for (const k of ['head', 'armour', 'hands', 'legs', 'feet', 'neck', 'ring']) assert.ok(ICON['worn_' + k], k);
  for (const cls of Object.keys(CLASSES)) {
    const S = game(cls),
      G = stageOf(S),
      m = S.party[0],
      draw = (x, y) => {
        words.length = 0;
        texts.clear();
        frame(G, () => drawSaga(G, 0), x, y);
        if (sheet.id) assertApart();
      },
      click = f => {
        const b = spotOf(f);
        assert.ok(b);
        b.fn();
        draw();
      };
    G.party = () => tree(true);
    m.name = 'Andromolight';
    m.level = 8;
    M.hire(S, S.recruits[0].id);
    const o = S.party[1];
    o.name = 'Bartholomew';
    openPlace();
    S.stage = 'camp';
    draw();
    click(t => t.member === 'm1');
    assert.equal(sheet.id, 'm1', 'a click on a portrait opens the page');
    for (const w of [...CHOICE[cls], ...RARE[cls]]) {
      m.wep = w;
      draw();
      assert.equal(ui.hot.filter(b => b.tipKey?.spot >= 0).length, SPOTS.length);
    }
    m.wep = CHOICE[cls].find(w => !WEAPONS[w].both && !WEAPONS[w].range);
    // Everything can be pointed at, also on the later pages of a full bag.
    m.pack = [...Object.keys(GEAR).filter(k => !GEAR[k].rolled), 'bow+2-swift', 'studded+1', { k: 'halberd', plus: 3, shot: 0 }];
    const seen = new Set();
    for (let pg = 0; pg < 3; pg++) {
      held.page = pg;
      draw();
      for (const b of ui.hot.filter(q => q.tipKey?.pack >= 0 || q.tipKey?.place || q.tipKey?.number)) {
        draw(b.x + 3, b.y + 3);
        if (b.tipKey.pack >= 0) seen.add(b.tipKey.pack);
      }
    }
    assert.equal(seen.size, m.pack.length);
    const plain = m.wep;
    for (const k of Object.keys(GEAR).filter(q => !GEAR[q].rolled || /\+2(-flame)?$/.test(q))) {
      Object.assign(m, { pack: [k], finds: [], wep: plain });
      mark(null);
      draw();
      click(t => t.pack === 0);
      assert.deepEqual(m.finds, [], 'a click only marks it');
      const equip = ui.hot.some(b => /Equip/.test(b.s || ''));
      assert.equal(equip, M.fits(k, m), k);
      if (!equip) continue;
      press(/Equip/);
      draw();
      if (GEAR[k].arm) {
        assert.deepEqual([m.finds, m.wep, m.pack.map(q => q.k)], [[k], GEAR[k].arm, [plain]]);
        assert.ok(!ui.hot.some(b => /Take off/.test(b.s || '')));
        continue;
      }
      assert.deepEqual([m.finds, m.pack], [[k], []]);
      press(/Take off/);
      draw();
      assert.deepEqual([m.finds, m.pack], [[], [k]], 'and off again');
      assert.ok(!ui.hot.some(b => /Sell|Buy|Improve/.test(b.s || '')), 'there is no shop here');
    }
    const k = Object.keys(GEAR).find(q => M.fits(q, m));
    Object.assign(m, { pack: [k], finds: [] });
    o.pack = [];
    draw();
    click(t => t.pack === 0);
    press(/Give to/);
    draw();
    assert.ok(sheetKey(G, 'escape'));
    assert.deepEqual([held.giving, sheet.id], [false, 'm1'], 'Esc goes back one step');
    draw();
    press(/Give to/);
    draw();
    click(t => t.give === o.id);
    assert.deepEqual([m.pack, o.pack], [[], [k]], 'from one to the other');
    assert.ok(sheetKey(G, 'arrowright'));
    assert.equal(sheet.id, o.id);
    draw();
    click(t => t.member === 'm1');
    assert.equal(sheet.id, 'm1');
    m.pack = [k];
    S.stage = 'fight';
    draw();
    click(t => t.pack === 0);
    assert.ok(!ui.hot.some(b => /Equip|Give/.test(b.s || '')), 'nothing changes hands in a fight');
    assert.ok(sheetKey(G, 'escape'));
    S.stage = 'camp';
    assert.ok(sheetKey(G, 'escape'));
    assert.equal(sheet.id, null);
    draw();
    assert.ok(!spotOf(t => t.place));
    openSheet('nobody');
    draw();
    assert.equal(sheet.id, null);
    tree(true);
    draw();
    click(t => t.member === 'm1');
    assert.equal(sheet.id, null, 'on the page with the talents a portrait shows the talents of that person');
    tree(false);
  }
  assert.deepEqual(over, []);
});

test('there is a place for everything from head to foot, a ring goes on each hand, and a weapon for both hands leaves none for a shield', async () => {
  const Saga = await import('../pixel/saga.js'),
    { drawSaga } = await import('../pixel/campaign.js'),
    S = game('fighter'),
    G = stageOf(S),
    m = S.party[0];
  S.stage = 'camp';
  over.length = 0;
  assert.deepEqual(
    SPOTS.map(o => o.name),
    ['Head', 'Body', 'Weapon', 'Ring', 'Legs', 'Neck', 'Hands', 'Off hand', 'Ring', 'Feet'],
  );
  const place = p => SPOTS.find(o => o.place === p);
  assert.ok(place('weapon').x < place('offhand').x, 'the weapon is on the left and the off hand on the right');
  assert.equal(place('weapon').y, place('offhand').y, 'in one row');
  assert.ok(place('neck').y < place('weapon').y, 'the neck is above both');
  for (const p of new Set(SPOTS.map(o => o.place)))
    for (const c of ['fighter', 'thief', 'mage'])
      assert.ok(
        p === 'hands' ||
          p === 'offhand' ||
          p === 'feet' ||
          p === 'neck' ||
          Object.values(GEAR).some(q => q.cls.includes(c) && (q.slot ? 'weapon' : q.at || 'armour') === p),
        `${p} ${c}`,
      );
  const draw = () => {
      words.length = 0;
      frame(G, () => drawSaga(G, 0));
      assertApart();
    },
    put = (k, spot) => {
      draw();
      spotOf(t => t.pack === m.pack.indexOf(k)).fn();
      draw();
      press(/Equip/);
      assert.equal(held.sel.spot, spot, 'the place that it went to is marked');
    };
  m.wep = 'sword';
  m.finds = [];
  m.pack = ['ring', 'steady', 'warding', 'lowgate'];
  openSheet(m.id);
  put('ring', 3);
  put('steady', 8);
  assert.deepEqual(m.finds, ['ring', 'steady'], 'two rings');
  // A third ring replaces the weaker one, unless another one was taken off before.
  put('warding', 8);
  assert.deepEqual(
    [[...m.finds].sort(), m.pack],
    [
      ['ring', 'warding'],
      ['lowgate', 'steady'],
    ],
  );
  const back = load(JSON.stringify(S));
  assert.deepEqual(back.party[0].finds, m.finds, 'and a saved game keeps both');
  const ac = Saga.full(m).ac;
  put('lowgate', 7);
  assert.equal(Saga.full(m).ac, ac - 2);
  assert.ok(M.mayTrade(m) && M.trade(S, m.id, 'great'));
  assert.ok(!m.finds.includes('lowgate'));
  assert.ok(m.pack.includes('lowgate'));
  assert.equal(M.whyWear('lowgate', m), 'No hand is free');
  draw();
  spotOf(t => t.spot === 7).fn();
  draw();
  sheet.id = null;
  assert.deepEqual(over, []);
});

test('the figure on the page about somebody is mirrored, so that the weapon is held on the side of its place', async () => {
  const { drawSaga } = await import('../pixel/campaign.js'),
    { figure } = await import('../pixel/talk.js'),
    S = game('fighter'),
    G = stageOf(S);
  S.stage = 'camp';
  openSheet(S.party[0].id);
  const shown = F => [2, 3].some(k => pictures.includes(F.large(k)) || pictures.includes(F.large(k).hi));
  frame(G, () => drawSaga(G, 0));
  pictures.length = 0;
  frame(G, () => drawSaga(G, 0));
  assert.ok(shown(figure(S.party[0], true)));
  assert.ok(!shown(figure(S.party[0])));
  sheet.id = null;
});

test('the page about somebody shows the number and the level of what they wear and carry without pointing at it', async () => {
  const { drawSaga } = await import('../pixel/campaign.js'),
    { plusAt } = await import('../pixel/saga.js');
  const S = game('fighter'),
    G = stageOf(S),
    m = S.party[0],
    draw = () => {
      words.length = 0;
      frame(G, () => drawSaga(G, 0));
      assertApart();
    },
    on = (b, s) => words.some(q => q[2] === tw(s) + 1 && q[0] >= b.x && q[0] + q[2] <= b.x + b.w + 1 && q[1] > b.y && q[1] < b.y + b.h),
    at = p => spotOf(t => t.place === p);
  over.length = 0;
  S.stage = 'camp';
  m.finds = [];
  openSheet(m.id);
  draw();
  assert.ok(!on(at('weapon'), '+2'));
  m.finds = ['sword2'];
  draw();
  assert.ok(on(at('weapon'), '+2'));
  m.plus.w = 1;
  m.plus.a = 1;
  assert.equal(plusAt(m, 'weapon'), 2);
  m.pack = [{ k: 'halberd', plus: 2, shot: 0 }];
  draw();
  assert.ok(on(at('weapon'), '+2'), "without the smith's work");
  assert.ok(on(at('armour'), '+1'));
  assert.ok(
    on(
      spotOf(t => t.pack === 0),
      '+2',
    ),
  );
  assert.equal(new Set([shade(0), shade(0, 'ring'), shade(1), shade(2), shade(3)].map(q => q[1])).size, 5, 'each level has its own colour');
  assert.deepEqual(shade(6), shade(3));
  sheet.id = null;
  assert.deepEqual(over, []);
});

test('trap parts are sold together with one button, can be taken back, and are kept in a saved game', async () => {
  const Saga = await import('../pixel/saga.js'),
    { drawSaga } = await import('../pixel/campaign.js'),
    S = game('fighter', 100),
    G = stageOf(S),
    draw = (x, y) => {
      words.length = 0;
      frame(G, () => drawTown(G), x, y);
      assertApart();
    };
  over.length = 0;
  assert.equal(M.sellParts(S), false);
  S.parts = [
    { k: 'hooks', n: 11 },
    { k: 'darts', n: 7 },
  ];
  assert.deepEqual(Saga.load(JSON.stringify(S)).parts, S.parts);
  assert.deepEqual(
    Saga.load(JSON.stringify({ ...S, parts: [...S.parts, { k: 'nonsense', n: 5 }, { k: 'blade', n: 'x' }, null] })).parts,
    S.parts,
  );
  openPlace('shop');
  draw();
  press(/^Sell trap parts: 18 gold/);
  assert.deepEqual([S.gold, M.partsOf(S).length], [118, 0]);
  draw();
  assert.ok(!spotOf(t => t.parts));
  press(/^Undo/);
  assert.deepEqual([S.gold, S.parts.length], [100, 2]);
  // Many sets, and a bag with more than one page beside them.
  S.parts = Array.from({ length: 30 }, () => ({ k: 'blade', n: 20 }));
  S.party[0].pack = Object.keys(GEAR).slice(0, 50);
  for (const n of [30, 12]) {
    S.parts.length = n;
    draw();
    const b = spotOf(t => t.parts);
    draw(b.x + 4, b.y + 4);
  }
  openPlace();
  S.stage = 'camp';
  openSheet(S.party[0].id);
  words.length = 0;
  frame(G, () => drawSaga(G, 0));
  assertApart();
  sheet.id = null;
  assert.deepEqual(over, []);
});

test("the goods in Pell's shop are marked with a click, and the keys go through them", () => {
  const S = game(),
    G = stageOf(S),
    draw = () => {
      words.length = 0;
      frame(G, () => drawTown(G));
      assertApart();
    };
  over.length = 0;
  S.potions = 3;
  // The smith has the ring and the armour. Only the lantern is Pell's.
  S.stock = ['ring', 'plate+1', 'lantern'];
  openPlace('shop');
  draw();
  spotOf(t => t.good === 'potion').fn();
  draw();
  press(/Buy: 25 gold/);
  assert.equal(S.potions, 4);
  draw();
  for (const k of [...M.brewsFor(S), 'camp', 'lantern', 'potion']) {
    assert.ok(townKey(G, { key: 'ArrowDown' }));
    assert.equal(held.sel.good, k);
    draw();
  }
  assert.ok(townKey(G, { key: 'ArrowUp' }));
  assert.equal(held.sel.good, S.stock.at(-1));
  draw();
  const k = held.sel.good;
  assert.ok(townKey(G, { key: 'f' }));
  assert.deepEqual([S.party[0].pack, held.sel], [[k], { pack: 0 }]);
  openPlace();
  assert.deepEqual(over, []);
});

test('everything in both shops is explained inside its box, clear of the buttons, and offered to everybody', () => {
  over.length = 0;
  const S = game('fighter', 900),
    G = stageOf(S),
    draw = (x, y) => {
      words.length = 0;
      frame(G, () => drawTown(G), x, y);
      assertApart();
      const acts = ui.hot.filter(q => q.y === 204);
      for (const [X, Y, w] of words.filter(q => q[1] >= 145 && q[1] < 226 && q[0] < 236)) {
        assert.ok(X >= 6 && X + w <= 238, `${[X, Y, w]} leaves the box`);
        for (const q of acts)
          assert.ok(
            X >= q.x + q.w || X + w <= q.x || Y >= q.y + q.h || Y + 8 <= q.y || (X >= q.x && X + w <= q.x + q.w + 1),
            `${[X, Y, w]} is under a button`,
          );
      }
      return acts;
    };
  while (S.party.length < 4) S.party.push({ ...copy(S.party[0]), id: 'x' + S.party.length, name: 'Andromolight', finds: [], pack: [] });
  S.camps = 1;
  S.deepest = 5;
  Object.assign(S.party[0], {
    finds: ['plate', 'cinder', 'ring', 'steady'],
    wep: 'broad',
    core: 'ember',
    core2: 'toll',
    name: 'Bartholomew',
  });
  for (const place of ['shop', 'forge']) {
    openPlace(place);
    lookAt(S.party[0].id);
    for (const it of [...Object.keys(GEAR), ...Object.keys(WEAPONS).map(k => ({ k, plus: 9, shot: 0 }))]) {
      S.party[0].pack = [it];
      S.stock = it.k ? [] : [it];
      const sold = !it.k && M.findsAt(S, place === 'forge').includes(it);
      mark({ pack: 0 });
      texts.clear();
      assert.equal(draw().length, 3 - !!M.whyWear(it, S.party[0]), M.nameOf(it));
      const said = [...texts.keys()].join(' ');
      if (M.whyWear(it, S.party[0])) assert.match(said, /Bartholomew:/, 'the reason is there');
      else if (M.putOff(it, S.party[0]).length) assert.match(said, /Replaces/, M.nameOf(it));
      press(/Give to/);
      assert.equal(draw().length, 4);
      draw(ui.hot.find(b => b.tipKey?.give).x + 3, 210);
      held.giving = false;
      if (sold) {
        mark({ good: it });
        draw();
      }
    }
    for (const o of SPOTS) {
      mark({ spot: o.i });
      draw();
    }
  }
  openPlace();
  assert.deepEqual(over, []);
});
test("camping gear is sold in Pell's shop, and used with a button in the halls that asks first", async () => {
  const { drawSaga, sagaKey } = await import('../pixel/campaign.js'),
    Saga = await import('../pixel/saga.js');
  over.length = 0;
  const S = game('fighter', 400),
    G = stageOf(S),
    draw = () => {
      words.length = 0;
      frame(G, () => drawSaga(G, 0));
      assertApart();
    },
    gear = () => ui.hot.find(b => b.tipKey?.supply === 'camp'),
    type = o => sagaKey(G, o);
  G.halls = () => {};
  openPlace('shop');
  draw();
  const sale = ui.hot.filter(b => b.tipKey?.good);
  assert.equal(sale.length, 2 + M.brewsFor(S).length + M.findsAt(S, false).length);
  assert.ok(sale.at(-1).y + sale.at(-1).h <= 144, 'the goods stay above the box');
  spotOf(t => t.good === 'camp').fn();
  draw();
  const gold = S.gold;
  press(/Buy: 75 gold/);
  assert.deepEqual([S.camps, S.gold], [1, gold - 75]);
  draw();
  openPlace();
  Saga.descend(S, 1);
  draw();
  gear().fn();
  assert.equal(S.stage, 'camp');
  draw();
  type({ key: 'Escape' });
  assert.deepEqual([S.stage, S.camps], ['walk', 1]);
  S.party[0].hp = 1;
  type({ key: 'r', code: 'KeyR' });
  assert.equal(S.stage, 'camp');
  draw();
  type({ key: 'f' });
  assert.deepEqual([S.stage, S.camps, S.party[0].hp], ['walk', 0, Saga.maxOf(S.party[0])]);
  draw();
  assert.ok(!gear().fn, 'nothing to press without gear');
  assert.equal(type({ key: 'r', code: 'KeyR' }), false);
  assert.deepEqual(over, []);
});
test('a lit lantern is used from its screen and from the gate, which still has the stairs', async () => {
  const { drawSaga, sagaKey } = await import('../pixel/campaign.js'),
    Saga = await import('../pixel/saga.js');
  over.length = 0;
  const S = game('fighter'),
    went = [];
  M.hire(S, S.recruits[0].id);
  const G = { ...stageOf(S), halls: () => {}, descend: (...a) => went.push(a) },
    draw = () => {
      words.length = 0;
      frame(G, () => drawSaga(G, 0));
      assertApart();
    },
    press = key => sagaKey(G, { key });
  Saga.descend(S, 1);
  const t = S.levels[1].things.find(q => q.k === 'lantern');
  t.lit = true;
  Saga.meet(S, t.id, true);
  draw();
  press('Escape');
  assert.equal(S.stage, 'walk');
  Saga.meet(S, t.id, true);
  draw();
  press('f');
  assert.equal(S.stage, 'town');
  draw();
  openPlace('gate');
  draw();
  ui.hot.find(b => b.w === 96 && b.h === 28).fn();
  openPlace('gate');
  draw();
  press('Enter');
  assert.deepEqual(went, [
    [1, 'up'],
    [1, 'lantern'],
  ]);
  S.deepest = 2;
  openPlace('gate');
  draw();
  assert.ok(!ui.hot.some(b => b.w === 96 && b.h === 28), 'nothing is lit on level 2');
  openPlace();
  assert.deepEqual(over, []);
});
test('the gate says what to do next, lists only levels that can be chosen, and its door leads down', () => {
  over.length = 0;
  const rows = () => ui.hot.filter(b => b.w === 230 && b.h === 15),
    door = () => ui.hot.find(b => b.x === 334 && b.w === 64);
  for (let n = 0; n <= 6; n++)
    for (const flags of [{}, { odile: 1 }, { odile: 1, prior: 1, paid1: 1 }, { odile: 1, prior: 1, corvane: 1, paid2: 1, founder: 1 }])
      for (const size of [2, 4]) {
        const S = game('mage', 2000),
          G = stageOf(S),
          draw = () => {
            words.length = 0;
            frame(G, () => drawTown(G));
            assertApart();
          };
        Object.assign(S.flags, flags);
        S.deepest = n;
        while (S.party.length < size) M.hire(S, S.recruits[0].id);
        openPlace('gate');
        draw();
        assert.ok(wrap(GOALS(S), 222).length <= 2, GOALS(S));
        // The two panels on the left begin at 36 and at 76, and no line may stand on the edge between them.
        assert.ok(!words.some(([x, y]) => x === 16 && y > 61 && y < 76), 'the task fits its panel');
        assert.equal(rows().length, n > 1 ? n : 0);
        if (n > 1) {
          rows()[0].fn();
          draw();
        }
        door().fn();
        assert.deepEqual(G.went, [1]);
        openPlace();
      }
  assert.deepEqual(over, []);
});

test('the gate calls a level cleared only when no room has enemies left, and tells a dead boss apart', () => {
  const S = game('mage', 2000),
    G = stageOf(S);
  M.hire(S, S.recruits[0].id);
  for (const d of [1, 2]) descend(S, d);
  S.stage = 'town';
  const says = (...L) => {
      openPlace('gate');
      texts.clear();
      frame(G, () => drawTown(G));
      const all = [...texts.keys()];
      for (const s of ['Cleared', 'Boss defeated', 'The Undercroft'])
        assert.equal(
          all.some(q => q.startsWith(s + '#')),
          L.includes(s),
          `${s}, with ${L}`,
        );
      openPlace();
    },
    held = d => S.levels[d].rooms.filter(r => r.pack.length);
  says('The Undercroft');
  held(1).forEach((r, i) => (r.cleared = i > 0));
  says('The Undercroft');
  held(1)[0].cleared = true;
  says('Cleared', 'The Undercroft');
  held(2).find(r => r.kind === 'boss').cleared = true;
  S.flags.boss2 = 1;
  says('Cleared', 'Boss defeated');
  held(1)[0].cleared = false;
  says('The Undercroft', 'Boss defeated');
  for (const d of [1, 2]) for (const r of held(d)) r.cleared = true;
  says('Cleared');
});

test('nobody goes down alone, and somebody without gold is never stuck', () => {
  over.length = 0;
  const S = game('fighter', 0),
    G = stageOf(S),
    door = () => ui.hot.find(b => b.x === 334 && b.w === 64),
    draw = () => {
      words.length = 0;
      frame(G, () => drawTown(G));
      assertApart();
    };
  for (const d of [0, 3]) {
    S.flags.odile = 1;
    S.deepest = d;
    openPlace('gate');
    draw();
    assert.equal(door(), undefined);
    for (const b of ui.hot.filter(b => b.h === 28)) b.fn?.();
    townKey(G, { key: 'f' });
    assert.deepEqual(G.went, []);
  }
  const L = S.recruits,
    low = Math.min(...L.map(m => m.fee)),
    free = L.filter(m => !M.whyHire(S, m.id));
  assert.equal(free.length, 1, 'Joss pays for one of them');
  assert.equal(free[0].fee, low);
  assert.ok(M.hire(S, free[0].id));
  assert.equal(S.gold, 0);
  assert.equal(M.refundOf(S, S.party[1]), 0, 'which is no way to earn gold');
  assert.ok(
    L.every(m => M.whyHire(S, m.id)),
    'and for nobody else',
  );
  openPlace('gate');
  draw();
  door().fn();
  assert.equal(G.went.length, 1);
  S.party.length = 1;
  assert.ok(M.alone(S));
  openPlace('gate');
  draw();
  assert.equal(door(), undefined);
  openPlace();
  assert.deepEqual(over, []);
});
test('a blessing costs nothing once Brother Anselm knows who left half of the pay for seed', () => {
  const S = { gold: 0, flags: {}, next: {} };
  assert.equal(M.bless(S), false);
  S.flags.kind = 1;
  assert.equal(M.blessCost(S), M.BLESSING, 'nobody has told him yet');
  S.flags.paid1 = 1;
  assert.equal(M.blessCost(S), 0);
  assert.ok(M.bless(S));
  assert.equal(S.gold, 0);
  assert.equal(S.next.blessed, 1);
  assert.equal(M.bless(S), false);
});

test('at the gate, advice that is too long for the line is said in fewer words, and never speaks of the dead', () => {
  const S = game('fighter', 900),
    G = stageOf(S);
  while (S.party.length < 4) M.hire(S, S.recruits[0].id);
  S.gold = 900;
  for (const m of S.party) m.points = 0;
  // The lesson in Pell's shop is over, or it would come first.
  S.flags.odile = S.flags.drill = 1;
  S.party[1].hp = Math.floor(M.maxOf(S.party[1]) * 0.7);
  assert.equal(M.advice(S).place, 'chapel');
  openPlace('gate');
  texts.clear();
  frame(G, () => drawTown(G));
  const said = [...texts.keys()].join(' ');
  assert.match(said, /Not everybody is well\. Brother Anselm at the chapel can help/);
  assert.doesNotMatch(said, /alive/);
  openPlace();
});
