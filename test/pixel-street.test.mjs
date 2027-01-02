// The street of Vessen: every place that can be pointed at says what it is, and nothing stands where it has no business.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../pixel/saga.js';
import { makeMember, rollFor } from '../pixel/party.js';
import { rng } from '../pixel/rules.js';
const context = c =>
  new Proxy(
    { canvas: c },
    {
      get: (o, k) => (k in o ? o[k] : () => {}),
      set: (o, k, v) => {
        o[k] = v;
        return true;
      },
    },
  );
const canvasLike = () => {
  const c = { width: 0, height: 0, addEventListener() {}, style: {} },
    q = context(c);
  c.getContext = () => q;
  return c;
};
const main = canvasLike();
globalThis.document = { getElementById: () => main, createElement: canvasLike };
globalThis.matchMedia = () => ({ matches: false });
globalThis.ImageData = class {
  constructor(w, h) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }
};
const { ui, tw, wrap, W, menuButton } = await import('../pixel/draw.js'),
  { drawTown, openPlace, inPlace } = await import('../pixel/town.js'),
  { PLACES } = await import('../pixel/street.js'),
  Shop = await import('../pixel/market.js');
const street = change => {
  const S = newGame(3, makeMember({ name: 'Rowan', cls: 'fighter', race: 'human', ab: rollFor('fighter', 'human', rng(3)).ab }));
  S.stage = 'town';
  change?.(S);
  const went = [],
    G = { S, act: f => f(S) !== false, talk: k => went.push(k), menu() {}, character: k => went.push(k), party() {} };
  ui.ptr = { x: -1, y: -1 };
  ui.tip = null;
  ui.hot = [];
  openPlace();
  drawTown(G);
  return { G, went };
};
test('the abbey on the hill leads to its gate, and the churchyard to the gravedigger', () => {
  const { went } = street(),
    find = k => ui.hot.find(b => b.tipKey?.place === k);
  find('yard').fn();
  assert.deepEqual(went, ['edda']);
  find('abbey').fn();
  assert.equal(inPlace(), 'gate');
  openPlace();
  // The houses stand in front, so what lies over the hill or the yard belongs to them.
  const at = k => ui.hot.findIndex(b => b.tipKey?.place === k);
  for (const k of ['school', 'chapel']) assert.ok(at(k) > at('abbey') && at(k) > at('yard'));
});
test('the line about every place fits on the screen', () => {
  for (const [k, o] of Object.entries(PLACES)) assert.equal(wrap(`${o.n}: ${o.d}`, W - 20).length, 1, `${k}: ${tw(`${o.n}: ${o.d}`)}`);
});
/** Everything that is written in the street now, as [words, x, y, width]. */
const written = (G, tip = null) => {
  ui.now += 100;
  ui.tip = tip;
  ui.hot = [];
  ui.words = [];
  drawTown(G);
  const L = ui.words;
  ui.words = null;
  ui.tip = null;
  return L;
};
const has = (L, s) => L.some(q => q.s === s);
test('the player sees which of the people in the street is their own character, and who the others are', () => {
  ui.now = 5e5;
  const { G, went } = street(S => {
      S.flags = {};
      S.seed = 99;
    }),
    me = 'Rowan, fighter (you)';
  assert.ok(has(written(G), me), 'by itself at the beginning');
  ui.now += 9000;
  assert.ok(!has(written(G), me), 'and only for a moment');
  const own = { mate: G.S.party[0].id };
  assert.ok(has(written(G, own), me));
  G.S.flags.odile = 1;
  G.S.gold = 900;
  Shop.hire(G.S, G.S.recruits[0].id);
  const m = G.S.party[1];
  const L = written(G, { mate: m.id });
  assert.ok(
    L.some(q => q.s.startsWith(`${m.name}, `) && !q.s.includes('(you)')),
    L.map(q => q.s).join(' | '),
  );
  ui.hot.find(b => b.tipKey?.mate === m.id).fn();
  assert.deepEqual(went, [m.id], 'a click opens the page about them');
});
test('a new party is led from one person to the next by the signs', () => {
  const asks = q => {
      const { G } = street(S => {
          S.flags = {};
          q(S);
        }),
        L = new Set();
      // A sign is the only thing in this red.
      const c = main.getContext('2d');
      let red = 0;
      c.fillRect = (x, y) => {
        if (c.fillStyle === '#b83a40') red++;
      };
      ui.hot = [];
      drawTown(G);
      delete c.fillRect;
      return red / 2;
    },
    hire = S => {
      S.gold = 900;
      Shop.settle(S);
      Shop.hire(S, S.recruits[0].id);
    };
  assert.equal(
    asks(() => {}),
    0,
    'only the arrow over Odile',
  );
  // The arrow is over the inn then, in place of the sign.
  assert.equal(
    asks(S => (S.flags.odile = 1)),
    0,
  );
  const pell = S => {
    S.flags.odile = 1;
    hire(S);
  };
  assert.equal(asks(pell), 1, 'Pell, whose skeleton is waiting');
  assert.ok(
    asks(S => {
      pell(S);
      S.flags.drill = 1;
    }) > 3,
    'then everybody',
  );
  assert.ok(asks(S => (S.deepest = 2)) > 3, 'and whoever has been below is not led by the hand');
});
test('the line at the top lies beside the button for the menu, whatever it says and however long a name is', () => {
  ui.hot = [];
  const end = menuButton(() => {});
  assert.ok(end >= tw('(Home) Menu') + 12, 'there is air on both sides of the words');
  for (const change of [
    () => {},
    S => (S.flags.odile = 1),
    S => {
      Object.assign(S.flags, { odile: 1, drill: 1 });
      S.gold = 0;
      S.party.push({ ...S.party[0], id: 'q', name: 'WWWWMMMMAAAA', points: 1 });
      S.recruits = [];
      for (const m of S.party) m.name = 'WWWWMMMMAAAA';
    },
  ]) {
    const { G } = street(change),
      L = written(G).filter(q => q.y < 28 && q.s !== '(Home) Menu');
    assert.ok(L.length >= 2);
    for (const q of L) assert.ok(q.x > end && q.x + q.w <= W, `${q.s} at ${q.x}`);
  }
});
test('the moon and the abbey stand clear of the words and of each other, and the roofs reach from side to side', async () => {
  const { ABBEY, FOOT, HOUSES, MOON, hillAt } = await import('../pixel/vista.js'),
    { afar } = await import('../pixel/abbey.js');
  let [left, right, top] = [480, 0, 270];
  afar(
    (x, y, w) => {
      left = Math.min(left, x);
      right = Math.max(right, x + w);
      top = Math.min(top, y);
    },
    ABBEY.x,
    ABBEY.y,
    ABBEY.size,
  );
  assert.ok(MOON.y + MOON.r < hillAt(MOON.x) && MOON.x - MOON.r > right);
  assert.ok(top > 96);
  // It stands on the hill from one end to the other, and the chapel is the only house with a point.
  for (let x = left; x < right; x++) assert.ok(Math.abs(hillAt(x) - ABBEY.y) < 2.5, `the hill at ${x}`);
  assert.equal(HOUSES.filter(h => h.chapel).length, 1);
  assert.ok(HOUSES.every(h => h.top + 16 <= FOOT));
  assert.ok(HOUSES.at(-1).x + HOUSES.at(-1).w >= 480);
});

test('the party arrives in the evening, and comes back from the abbey by day, when no window is lit', async () => {
  const { daylight, HOUSES } = await import('../pixel/street.js'),
    { isDay } = await import('../pixel/town.js'),
    q = { globalAlpha: 1, clearRect() {} },
    /** How much of a house has the yellow of a lit window. */
    lit = (k, day) => {
      let n = 0;
      const p = (x, y, w, h, c) => {
        const [r, v, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
        if (r > 225 && v > 180 && b > 80 && b < 190) n += w * h;
      };
      day ? daylight(p, 0.27, b => HOUSES[k].paint(b, q)) : HOUSES[k].paint(p, q);
      return n;
    };
  assert.deepEqual([null, { deepest: 0 }, { deepest: 1 }, { deepest: 6 }].map(isDay), [false, false, true, true]);
  for (const k of ['inn', 'shop', 'school']) assert.ok(lit(k, true) < lit(k, false) / 4, `${k}: ${lit(k, true)} of ${lit(k, false)}`);
});
