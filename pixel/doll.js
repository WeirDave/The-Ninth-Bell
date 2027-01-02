// Somebody with everything they wear round them and their bag below, and beside it the box that explains one thing and has the buttons for it.
// Both shops and the page about a person are made of these. A click only marks a thing; nothing changes hands without a button that says so. A double click in the bag equips.
import { pulse } from './motion.js';
import { GEAR, SAVES, saveOf, picOf, placeOf, suitOf } from './rules.js';
import { ABILITY_NAME, ABILITY_USE } from './party.js';
import { full, handles, called, calledWhole, plusAt, numberOf, handsFull, hasShield, mayImprove, stepOf, stockOf } from './saga.js';
import { WEAPONS, weaponOf } from './weapons.js';
import { isA } from './classes.js';
import { CORES, coresOf } from './late.js';
import {
  g,
  CR,
  DIM,
  GOLD,
  GREEN,
  OR,
  rect,
  text,
  tw,
  mid,
  right,
  wrap,
  panel,
  iconIn,
  ui,
  inBox,
  button,
  touch,
  short,
  wideButton,
  keyed,
  cursorAt,
} from './draw.js';
import { figure, stand, bust, className, blend } from './talk.js';
import { indoors } from './town.js';
import { stone, dither, glow } from './street.js';
import { SFX } from './sound.js';
import { ring } from './focus.js';
import { numberRows } from './screens.js';
import { BREWS } from './brews.js';
import { GOODS, goodsIn, has } from './goods.js';
import * as Shop from './market.js';

export const LEFT = { x: 6, w: 230 },
  /** Every thing has a frame of this size, in the shops, on the doll and in the bag. */
  CELL = 21;
const RIGHT = { x: 242, y: 32, w: 232, h: 193 },
  BOX = { y: 145, h: 81 },
  COLS = 10,
  ROOM = COLS * 2,
  BAG_Y = 171,
  RED = '#ff9a7a';

/** Whose doll is shown, what is marked — { spot }, { pack }, { own } or { good } — and whether the box asks who should get it. `own` is a kind of potion or camping gear in the bag,
 *  `good` is for sale, and `giving` can be how many. `n` is how many of it will be bought, `many` how many of a weapon each of the party gets, by id, while that
 *  is being chosen, and `told` where the last purchase went. */
export const held = { who: null, sel: null, giving: false, page: 0, n: 1, many: null, told: '' };
export function mark(sel) {
  held.sel = sel;
  held.giving = false;
  held.n = 1;
  held.many = null;
  held.told = '';
}
/** Shows another person. Goods stay marked, because the question may be who they are for. */
export function lookAt(id) {
  if (held.who !== id && held.sel?.good === undefined) held.sel = null;
  held.who = id;
  held.giving = false;
  held.page = 0;
  held.told = '';
}
export const turn = (S, d) => {
  const L = S.party,
    i = L.findIndex(m => m.id === held.who);
  lookAt(L[(i + d + L.length) % L.length].id);
};

/** The places round the figure, the left side first. Both sides go from head to foot, and what belongs together stands in one row: the weapon on the left with the off hand on the right, and a ring on either side. */
export const SPOTS = [
  ['head', 'Head'],
  ['armour', 'Body'],
  ['weapon', 'Weapon'],
  ['ring', 'Ring', 0],
  ['legs', 'Legs'],
  ['neck', 'Neck'],
  ['hands', 'Hands'],
  ['offhand', 'Off hand'],
  ['ring', 'Ring', 1],
  ['feet', 'Feet'],
].map(([place, name, nth = 0], i) => ({ place, name, nth, i, x: i > 4 ? 448 : 247, y: 48 + (i % 5) * 22, side: i > 4 }));
export const NUMBERS = {
  hp: 'How much harm somebody can take before falling.',
  ac: 'How hard somebody is to hit. Lower is better, and each point is worth 5%.',
  hit: 'What a twenty-sided die must show to hit armour class 0. Lower is better.',
  dmg: 'The harm of one blow. 1d8+4 means a roll of one eight-sided die, and 4 more.',
  sv: 'The chance to escape the worst of a spell, a blast or a curse.',
  mv: 'How many squares somebody can walk in one turn of a fight.',
};
const spotPic = (place, id) => (id && place !== 'weapon' ? picOf(id) : place === 'offhand' ? 'wall' : 'worn_' + place);
/** The picture of a thing. */
export const picFor = it => (it.k ? it.k : picOf(it));
/** What stands in one of the places: `id` is a find, `own` is true for what the class always has, and `both` says that a weapon for both hands leaves no room. */
export function at(m, { place, nth }) {
  const id = m.finds.filter(q => placeOf(q) === place)[nth],
    n =
      place === 'weapon'
        ? called(m, 'w')
        : place === 'armour'
          ? called(m, 'a')
          : id
            ? GEAR[id].n
            : place === 'offhand' && hasShield(m)
              ? 'Shield'
              : '';
  const both = place === 'offhand' && !id && handsFull(m),
    pic = place === 'weapon' || both ? weaponOf(m) : place === 'armour' && !id ? suitOf(n) : spotPic(place, id);
  return { id, n, own: !id && !!n, both, pic, plus: place === 'weapon' || place === 'armour' ? plusAt(m, place) : id ? numberOf(id) : 0 };
}
/** The border and the background that show how good a thing is: +1, +2, and +3 or more. A find without a number is green, and an ordinary thing has neither. */
export const shade = (plus, find) =>
  plus > 2
    ? ['#ffb050', '#8a4c10']
    : plus === 2
      ? ['#c080ff', '#562a80']
      : plus === 1
        ? ['#58b8ff', '#1c4680']
        : find
          ? ['#6ad46a', '#1e5436']
          : [];
/** What the colour of such a frame means, as [words, colour]. Empty for an ordinary thing. */
const meaning = (plus, find) =>
  plus || find
    ? [`${plus > 2 ? 'Orange' : plus === 2 ? 'Purple' : plus ? 'Blue' : 'Green'}: ${plus ? '+' + plus : 'magic'}`, shade(plus, find)[0]]
    : [];
const shadeOf = it => (it.k ? shade(it.plus) : shade(numberOf(it), it));
const plusOf = it => (it.k ? it.plus : numberOf(it));

/** One picture in its frame, which it fills. `n` is how large the frame is, `many` how many lie in it, `no` fades what this person cannot use, and `faint` shows what belongs in an empty place. */
export function cell(x, y, n, pic, { plus = 0, many = 0, tone = [], on, hot, no, faint, fits } = {}) {
  const [edge, back] = no ? ['#5e5a66', '#1c1a22'] : tone;
  rect(x - 1, y - 1, n + 2, n + 2, on ? GOLD : hot ? '#ffffff' : fits ? GREEN : '#08060c');
  rect(x, y, n, n, on ? GOLD : hot ? '#ffffff' : edge || (pic && !faint ? '#a88654' : '#3c3448'));
  rect(x + 1, y + 1, n - 2, n - 2, on ? '#4a281e' : back || (pic && !faint ? '#33293c' : '#15101d'));
  if (!pic) return;
  if (faint) g.globalAlpha = 0.28;
  else if (no) g.globalAlpha = 0.4;
  iconIn(pic, x + 1.5, y + 1.5, n - 3);
  g.globalAlpha = 1;
  if (plus) right(x + n - 1, y + n - 9, '+' + plus, '#ffffff');
  if (many) right(x + n - 1, y + n - 9, many, '#ffffff');
}
const HUE = { fighter: '#8a2c2c', paladin: '#a07828', ranger: '#2f6a3c', cleric: '#5a6a9a', thief: '#4a3a78', mage: '#2c4a9a' };
/** The alcove that the person stands in: an arch in a wall, a floor, and a hanging in the colour of the class. */
const alcove = hue =>
  indoors('niche' + hue, p => {
    const X = 358,
      dots = (x0, y0, x1, y1, f) => {
        for (let y = y0; y < y1; y += 0.5)
          for (let x = x0; x < x1; x += 0.5) {
            const c = f(x, y);
            if (c) p(x, y, 0.5, 0.5, c);
          }
      },
      arch = (x, y, r) => (y > 90 ? Math.abs(x - X) < r : Math.hypot(x - X, (y - 90) * 1.05) < r);
    stone(p, 244, 47, 228, 92, '#463c58', 13);
    dots(244, 139, 472, 158, (x, y) => {
      const d = (y - 133) / 6,
        u = (x - X) / d / 6,
        v = 64 / d,
        seam = Math.abs(u - Math.round(u)) < 0.05 || Math.abs(v - Math.round(v)) < 0.06;
      return blend(seam ? '#120e1a' : '#40364e', '#100c18', Math.min(1, Math.abs(x - X) / 150 + dither(x, y) * 0.12 + 0.1));
    });
    p(244, 138, 228, 1.5, '#1a1424');
    dots(312, 47, 404, 146, (x, y) => {
      if (arch(x, y, 38)) {
        const c = blend('#191226', '#0c0914', Math.min(1, Math.hypot(x - X, y - 98) / 66 + dither(x, y) * 0.15)),
          a = Math.abs(x - X);
        if (a > 24 || y > 134 - Math.abs(a - 12) * 0.5) return c;
        const fold = Math.sin((x - X) / 3) * 0.16,
          q = blend(c, blend(hue, fold > 0 ? '#ffffff' : '#000000', Math.abs(fold)), 0.72);
        return Math.abs(a - 22) < 0.6 ? blend(q, '#ffd070', 0.6) : q;
      }
      if (!arch(x, y, 44)) return null;
      const a = y > 90 ? y / 8 : Math.atan2(y - 90, x - X) * 5.4;
      return Math.abs(a - Math.round(a)) < 0.07
        ? '#1a1424'
        : blend('#8a7a94', x < X ? '#ffd8a8' : '#2c2440', arch(x, y, 40) ? 0.5 : 0.15 + dither(x, y) * 0.15);
    });
  });
/** An arrow to the person before (-1) or after (1). */
function arrow(S, x, y, d) {
  const b = { x, y, w: 16, h: 13 },
    c = inBox(b) ? '#ffffff' : GOLD;
  for (let i = 0; i < 4; i++) rect(d < 0 ? x + 5 + i : x + 10 - i, y + 6 - i, 1, 1 + i * 2, c);
  button(
    x,
    y,
    b.w,
    b.h,
    () => {
      SFX.tick();
      turn(S, d);
    },
    { turn: d },
  );
  cursorAt('away');
}
/** Puts on something from the bag, and marks the place that it went to. A ring can be on either hand. */
function putOn(G, m, i) {
  const it = Shop.packOf(m)[i];
  if (!G.act(s => Shop.equip(s, m.id, i))) return;
  SFX.heal();
  const w = Shop.member(G.S, m.id),
    L = SPOTS.filter(o => o.place === Shop.placeFor(it));
  mark({ spot: (L.find(o => at(w, o).id === it) || L[0]).i });
}
/** The potions, the flasks and the camping gear in somebody's bag, by kind. In a fight these are what is left now. */
export function stacksOf(S, m) {
  const u = S.stage === 'fight' && S.fight?.units?.find(q => q.side === 'hero' && q.kind === m.id);
  return u ? { ...goodsIn(u.goods), ...(has(m, 'camp') && { camp: has(m, 'camp') }) } : goodsIn(m.goods);
}
/** The last click in a bag: whose, on which thing, and when. */
let tapped = null;
const DOUBLE = 500;
function tap(G, m, i) {
  const again = tapped?.who === m.id && tapped.i === i && held.sel?.pack === i && ui.now - tapped.t < DOUBLE;
  // After a double click something else may lie here, and a third click must not count as its second.
  tapped = again ? null : { who: m.id, i, t: ui.now };
  if (again && G.S.stage !== 'fight' && !Shop.whyWear(Shop.packOf(m)[i], m)) return putOn(G, m, i);
  SFX.tick();
  mark({ pack: i });
}
/** The right half: who it is, what they wear, and what they carry. */
export function drawDoll(G, m) {
  const S = G.S,
    { x, y, w, h } = RIGHT,
    tip = ui.tip,
    sel = held.sel,
    pack = Shop.packOf(m),
    goods = stacksOf(S, m),
    // Gear comes first, so that a thing and its place in the bag have the same number.
    bag = [...pack, ...GOODS.filter(k => goods[k]).map(own => ({ own }))],
    now = tip?.spot ?? (sel && sel.spot);
  panel(x, y, w, h, '#a88654', '#17121f');
  g.drawImage(alcove(HUE[m.cls.split('+')[0]]), 0, 0);
  const who = `${short(m.name, 100)}, ${short(className(m).toLowerCase(), 86)}`;
  mid(x + w / 2, y + 4, who, GOLD);
  if (S.party.length > 1) {
    arrow(S, x + 3, y + 2, -1);
    arrow(S, x + w - 19, y + 2, 1);
  }
  // Mirrored, so that the weapon is held on the side of its place, and what the other hand holds is beside the off hand.
  const F = figure(m, true),
    k = F.height * 3 > 118 ? 2 : 3;
  glow(358, 76, 44, '#ff9a40', 0.3 + 0.04 * pulse(ui.now / 200));
  rect(330, 151, 56, 3, '#000000', 0.35);
  stand(F, 358, 153, k);
  for (const o of SPOTS) {
    const q = at(m, o),
      has = q.id || q.own;
    cell(o.x, o.y, CELL, q.pic, {
      plus: q.plus,
      tone: shade(q.plus, q.id),
      faint: !has,
      on: sel?.spot === o.i,
      hot: tip?.spot === o.i,
    });
    // What there is to shoot or throw stands below the word "Weapon".
    const Q = o.place === 'weapon' && stockOf(m);
    if (Q)
      text(
        o.x + CELL + 4,
        o.y + 12,
        `${Q.left} ${Q.left === 1 ? Q.ammo.replace('ves', 'fe').replace(/s$/, '') : Q.ammo}`,
        Q.left * 3 <= Q.n ? RED : Q.left < Q.n ? GOLD : GREEN,
      );
    (o.side ? right : text)(o.side ? o.x - 4 : o.x + CELL + 4, o.y + (Q ? 2 : 7), o.name, tip?.spot === o.i ? GOLD : has ? CR : '#b8acbc');
    button(
      o.side ? o.x - 44 : o.x,
      o.y,
      CELL + 44,
      CELL,
      () => {
        SFX.tick();
        mark({ spot: o.i });
      },
      { place: o.place, spot: o.i },
    );
  }
  const pages = Math.max(1, Math.ceil(bag.length / ROOM)),
    pg = Math.min(held.page, pages - 1);
  text(x + 6, 161, bag.length ? `Bag (${bag.length})` : 'Bag: empty', GOLD);
  // They belong to nobody in particular, so they are named beside every bag.
  if (Shop.partsOf(S).length) (pages > 1 ? mid : right)(pages > 1 ? x + 98 : x + w - 6, 161, `Trap parts: ${Shop.partsWorth(S)} gold`, DIM);
  if (pages > 1) {
    const b = { x: x + 138, y: 159, w: 90, h: 11 };
    right(x + w - 6, 161, `More (${pg + 1} of ${pages})`, inBox(b) ? GOLD : OR);
    button(b.x, b.y, b.w, b.h, () => {
      SFX.tick();
      held.page = (pg + 1) % pages;
    });
  }
  for (let j = 0; j < ROOM; j++) {
    const i = pg * ROOM + j,
      it = bag[i],
      X = x + 5 + (j % COLS) * 22.4,
      Y = BAG_Y + Math.floor(j / COLS) * 25,
      cx = Math.round(X);
    if (it === undefined) {
      cell(cx, Y, CELL, null);
      continue;
    }
    if (it.own) {
      cell(cx, Y, CELL, it.own, { many: goods[it.own], on: sel?.own === it.own, hot: tip?.own === it.own });
      button(
        cx,
        Y,
        CELL,
        CELL,
        () => {
          SFX.tick();
          mark({ own: it.own });
        },
        { own: it.own },
      );
      continue;
    }
    const no = Shop.whyWear(it, m);
    cell(cx, Y, CELL, picFor(it, m), {
      plus: plusOf(it),
      tone: shadeOf(it),
      on: sel?.pack === i,
      hot: tip?.pack === i,
      no: !!no,
      // A place that is pointed at or marked shows what in the bag could go there.
      fits: now !== undefined && now !== null && !no && Shop.placeFor(it) === SPOTS[now].place,
    });
    button(cx, Y, CELL, CELL, () => tap(G, m, i), { pack: i });
  }
}

/** Said below the numbers, because a smaller one in green looks like a mistake. */
const lowIsGood = L => {
  const N = L.filter(([n, , c]) => c !== CR && (n === 'Hit' || n === 'Armour')).map(q => q[0]);
  return N.length ? `${N.join(' and ')}: lower is better.` : '';
};
/** The numbers that an item changes, as [name, value, colour]. A weapon always shows what it does. */
export function changes(m, q, arm) {
  const A = { ...handles(m), ...pickOf(full(m)) },
    B = { ...handles(q), ...pickOf(full(q)) },
    out = [],
    say = (n, k, v, low, always) => {
      if (A[k] !== B[k] || always) out.push([n, v, A[k] === B[k] ? CR : (low ? B[k] < A[k] : B[k] > A[k]) ? GREEN : RED]);
    };
  // The colour goes by a whole round, so the fire and the time to load that it counts are shown as well.
  const blow = B.dmg.split(',')[0] + (B.fire ? '+1d6' : '');
  say('Damage', 'round', blow + (B.dmg.includes(',') ? ' x2' : ''), false, arm);
  say('Hit', 'thac0', B.thac0, true, arm);
  say('Reach', 'far', B.far, false, arm);
  if (B.slow || A.slow) say('Reload', 'slow', B.slow ? 1 : 0, true);
  say('Armour', 'ac', B.ac, true);
  say('Moves', 'mv', B.mv);
  say('Hit points', 'max', B.max);
  say('Saves', 'sv', `${B.sv}%`);
  return out;
}
const pickOf = ({ max, sv, ac, mv }) => ({ max, sv, ac, mv });
const bronzeOf = m => {
  const C = coresOf(m).map(k => CORES[k]);
  return C.length ? ` It carries ${C.map(c => c.n).join(' and ')}.` : '';
};
/** What Pell always has, as many as somebody wants. */
export const isPlain = k => k === 'potion' || k === 'camp' || !!BREWS[k];
const goodOf = k => (isPlain(k) ? k : WEAPONS[k] ? Shop.newArm(k) : k);
/** The armour of the class stays with somebody who puts on a find in its place, with the smith's work on it. */
const own = m => called({ ...m, finds: m.finds.filter(k => placeOf(k) !== 'armour') }, 'a');
const instead = (it, m) => (!it.k && placeOf(it) === 'armour' ? `${m.name} keeps ${own(m)} as well.` : '');
/** What a thing does. The numbers below it show how good a magic weapon is, so this only says what else it can do, and what its kind is like. */
const wordsOf = (it, m) => {
  if (it.k) return WEAPONS[it.k].d;
  const { d, arm, rolled, power, hit } = GEAR[it];
  if (!arm) return d;
  if (!rolled) return `${WEAPONS[arm].n}. ${d}`;
  return [WEAPONS[arm].d, power, m && isA(m, 'mage') && `Spells are ${5 * hit}% harder to resist.`].filter(Boolean).join(' ');
};
/** How many of a kind somebody carries, and the whole party. */
const carriedBy = (S, m, k) => {
  const all = S.party.reduce((n, q) => n + has(q, k), 0),
    n = has(m, k);
  return `${m.name} carries ${n || 'none'}${all > n ? `, and the party has ${all}` : ''}.`;
};
/** What somebody has left to shoot or throw with the weapon in hand, in words. */
const stockLine = m => {
  const Q = stockOf(m);
  return Q
    ? ` ${m.name} has ${Q.left} of ${Q.n} ${Q.ammo} left. ${Q.thrown ? 'A night in town replaces lost ones.' : 'A rest brings them all back.'}`
    : '';
};
/** Everything the box says about a thing: its name, what it does, a note, and the numbers that it changes. */
function explain(S, m, q) {
  if (q.own) {
    const n = stacksOf(S, m)[q.own];
    if (!n) return null;
    const e = explain(S, m, { good: q.own });
    return {
      ...e,
      n: n > 1 ? `${e.n} (${n})` : e.n,
      note: q.own === 'camp' ? '"Set up camp" is in the halls.' : `In a fight, only ${m.name} can use ${n > 1 ? 'these' : 'this'}.`,
    };
  }
  if (q.good === 'potion')
    return {
      n: 'Healing Potion',
      d: 'Heals 8 to 14 hit points, and gets the fallen up. It also works on a neighbour.',
      note: carriedBy(S, m, 'potion'),
      deal: Shop.threeForTwo(S) ? (held.sel?.good === 'potion' && free(S)) || 'Special offer: three for the price of two.' : '',
    };
  if (BREWS[q.good]) return { n: BREWS[q.good].n, d: BREWS[q.good].says, note: carriedBy(S, m, q.good) };
  if (q.good === 'camp')
    return {
      n: 'Camping gear',
      d: 'One rest, anywhere in the halls. It heals everybody and brings back all spells.',
      note: S.camps ? `${carriedBy(S, m, 'camp')} "Set up camp" is in the halls.` : 'It costs more with every new level reached.',
    };
  if (q.spot === undefined) {
    const it = q.good === undefined ? Shop.packOf(m)[q.pack] : goodOf(q.good);
    if (!it) return null;
    const no = Shop.whyWear(it, m),
      off = no ? [] : Shop.putOff(it, m).map(Shop.nameOf);
    return {
      it,
      no,
      n: Shop.nameOf(it),
      d: wordsOf(it, no ? null : m),
      note: no ? `${m.name}: ${no.toLowerCase()}.` : off.length ? `Replaces ${off.join(' and ')}.` : instead(it, m),
      stats: no ? [] : changes(m, Shop.withOn(it, m), Shop.placeFor(it) === 'weapon'),
    };
  }
  const o = SPOTS[q.spot],
    p = o.place,
    w = at(m, o),
    fits = Shop.packOf(m).some(it => Shop.placeFor(it) === p && !Shop.whyWear(it, m)) ? 'A green frame in the bag shows what fits.' : '';
  if (w.id)
    return {
      id: w.id,
      n: p === 'weapon' ? calledWhole(m) : p === 'armour' ? w.n : GEAR[w.id].n,
      d: wordsOf(w.id, m) + (p === 'weapon' ? bronzeOf(m) + stockLine(m) : ''),
      note: p === 'armour' ? `${m.name} keeps ${own(m)} as well.` : fits,
      stats: p === 'weapon' ? changes(m, m, true) : [],
    };
  if (p === 'weapon') return { n: w.n, d: WEAPONS[weaponOf(m)].d + bronzeOf(m) + stockLine(m), note: fits, stats: changes(m, m, true) };
  if (p === 'armour') return { n: w.n, d: 'What this class always wears. Finds and the smith make it better.', note: fits };
  if (w.own) return { n: w.n, d: 'What this class always carries beside a weapon for one hand.' };
  if (w.both) return { n: o.name, d: `The ${WEAPONS[weaponOf(m)].n} needs both hands, so there is none for a shield.`, dim: 1 };
  const can = S.party.flatMap(a =>
    Shop.packOf(a)
      .filter(it => Shop.placeFor(it) === p && !Shop.whyWear(it, m))
      .map(() => a.name),
  );
  return {
    n: `${o.name}: nothing`,
    d: can.length
      ? `Something that fits is in the bag of ${[...new Set(can)].join(', ')}.`
      : `Nobody carries anything for it that ${m.name} can use.`,
    dim: 1,
  };
}
const wornBy = (m, it) =>
  at(
    m,
    SPOTS.find(o => o.place === Shop.placeFor(it)),
  ).n || 'nothing';
function aboutNumber(m, k) {
  if (k === 'sv')
    return {
      n: 'Saves',
      d: `The chance to escape the worst: ${Object.keys(SAVES)
        .map(s => `${SAVES[s].n.toLowerCase()} ${saveOf(full(m).sv, m.cls, s)}%`)
        .join(', ')}.`,
    };
  return {
    n: ABILITY_NAME[k] || { hp: 'Hit points', ac: 'Armour class', hit: 'Hit number', dmg: 'Damage', mv: 'Moves' }[k],
    d: ABILITY_USE[k] ? `${ABILITY_USE[k]}. Also ${ABILITY_NAME[k]} checks with the die.` : NUMBERS[k],
  };
}
const free = S => {
  const n = Shop.freeOf(S, 'potion', held.n);
  return held.n % 3 === 2 ? 'Take one more. It costs nothing.' : n > 1 ? `${n} of them are free.` : n ? 'One of them is free.' : '';
};
/** One more or one less of what is being bought: of a weapon for the person who is shown, or of what Pell always has. True if there was anything to count. */
export function count(S, d, id = held.who) {
  const k = held.sel?.good;
  if (!k || (!held.many && !isPlain(k))) return false;
  if (held.many) {
    const n = Math.max(0, (held.many[id] || 0) + d);
    if (d < 0 || (pieces() + 1) * Shop.costOf(Shop.newArm(k)) <= S.gold) held.many[id] = n;
  } else if (held.n + d > 0 && (d < 0 || Shop.totalOf(S, k, held.n + d) <= S.gold)) held.n += d;
  SFX.tick();
  return true;
}
const pieces = () => Object.values(held.many).reduce((a, n) => a + n, 0);
/** "-", a number and "+", 62 wide. */
function counter(S, x, y, h, n, { min, more, id }) {
  wideButton(x, y, 20, '-', () => count(S, -1, id), n > min, h);
  mid(x + 31, y + (h >> 1) - 3, n, n ? '#ffffff' : DIM);
  wideButton(x + 42, y, 20, '+', () => count(S, 1, id), more, h);
}
/** Marks what somebody has just been given, which lies at the end of the bag, so that it can be equipped or handed on. */
function markLast(S, id) {
  const n = Shop.packOf(Shop.member(S, id)).length - 1;
  held.page = Math.floor(n / ROOM);
  mark({ pack: n });
}
const listed = L => (L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L.at(-1)}` : L[0]);
/** In place of the goods and the box: how many of a weapon each of the party gets, in one purchase. Returns what the key does, or null. */
export function drawMany(G, top) {
  const S = G.S,
    { x, w } = LEFT,
    k = held.sel.good,
    it = Shop.newArm(k),
    c = Shop.costOf(it),
    n = pieces(),
    gets = S.party.filter(m => held.many[m.id]),
    vain = gets.filter(m => !Shop.suits(it, m)),
    h = BOX.y + BOX.h - top;
  panel(x, top, w, h, '#a88654', '#17121f');
  // What lies under this cannot be clicked.
  button(x, top, w, h, null);
  cell(x + 6, top + 6, CELL, k, { plus: it.plus, tone: shade(it.plus) });
  text(x + 33, top + 7, short(Shop.nameOf(it), 120), GOLD);
  right(x + w - 6, top + 7, `${c} gold each`, OR);
  text(x + 33, top + 18, 'How many for each of you?', DIM);
  S.party.forEach((m, i) => {
    const y = top + 31 + i * 19,
      no = !Shop.suits(it, m),
      on = m.id === held.who;
    if (on) rect(x + 3, y, w - 6, 19, '#4a281e');
    button(x + 3, y, w - 72, 19, () => {
      SFX.tick();
      held.who = m.id;
      held.page = 0;
    });
    cursorAt('away');
    bust(m, x + 6, y + 2, 15);
    text(x + 30, y + 6, short(m.name, 62), on ? GOLD : CR);
    text(x + 96, y + 6, no ? "Can't use it" : 'Can use it', no ? RED : GREEN);
    counter(S, x + w - 67, y + 1, 17, held.many[m.id] || 0, { min: 0, more: (n + 1) * c <= S.gold, id: m.id });
  });
  wrap(
    vain.length
      ? `${listed(vain.map(m => m.name))} can only carry it for somebody else.`
      : n
        ? `${n === 1 ? 'It goes' : 'They go'} into the bag of whoever gets ${n === 1 ? 'it' : 'them'}.`
        : 'Use + beside a name. One purchase can be for several people.',
    w - 12,
  )
    .slice(0, 2)
    .forEach((l, i) => text(x + 6, top + 110 + i * 9, l, vain.length ? RED : DIM));
  const ok = n > 0 && n * c <= S.gold,
    buy = () => {
      if (!G.act(s => Shop.buyArms(s, k, held.many))) return;
      SFX.coins();
      // The first who got one is shown, with it marked in the bag, as after every other purchase.
      held.who = gets[0].id;
      markLast(S, gets[0].id);
      held.told = `Bought, and now in the ${gets.length > 1 ? 'bags' : 'bag'} of ${listed(gets.map(m => m.name))}.`;
    };
  wideButton(x + 4, 204, 150, n ? keyed(`Buy ${n}: ${n * c} gold`) : 'Nothing chosen yet', buy, ok, 19);
  wideButton(
    x + 157,
    204,
    w - 161,
    'Cancel',
    () => {
      SFX.tick();
      held.many = null;
    },
    true,
    19,
  );
  return ok ? buy : null;
}
/** The buttons for what is marked: [label, what it does, whether it can be pressed]. The first one that can is also what the key does. */
function acts(G, m, q, e, shop) {
  const S = G.S,
    L = [],
    do_ = (fn, sound, after) => () => {
      if (!G.act(fn)) return;
      sound();
      after?.();
    },
    last = id => () => markLast(G.S, id),
    bought = (id, n) => () => {
      held.n = 1;
      held.told = `${n > 1 ? n + ' bought. They are' : 'Bought. It is'} in ${Shop.member(G.S, id).name}'s bag now.`;
    },
    none = () => mark(null);
  if (q.good !== undefined) {
    const k = q.good;
    if (isPlain(k)) {
      const n = held.n,
        c = Shop.totalOf(S, k, n);
      if (!Shop.sells(S, k === 'camp' ? k : 'potion')) L.push(['Not for sale: an extra rule', null, false]);
      else
        L.push([
          S.gold < c ? `Needs ${c} gold` : `Buy${n > 1 ? ' ' + n : ''}: ${c} gold`,
          do_(
            s => (k === 'camp' ? Shop.buyCamp(s, m.id, n) : k === 'potion' ? Shop.buyPotion(s, m.id, n) : Shop.buyBrew(s, m.id, k, n)),
            SFX.coins,
            bought(m.id, n),
          ),
          S.gold >= c,
        ]);
      return L;
    }
    const c = Shop.askedFor(S, e.it);
    if (shop === 'forge' && Shop.mayTrade(m) && Shop.choiceOf(m).includes(k) && k !== weaponOf(m))
      L.push([
        'Swap: free',
        do_(
          s => Shop.trade(s, m.id, k),
          SFX.hit,
          () => mark({ spot: SPOTS.find(o => o.place === 'weapon').i }),
        ),
        true,
      ]);
    L.push([
      S.gold < c ? `Needs ${c} gold` : `Buy: ${c} gold`,
      do_(
        s => (e.it.k ? Shop.buyWeapon(s, m.id, k) : Shop.buy(s, k, m.id)),
        SFX.coins,
        () => {
          last(m.id)();
          bought(m.id, 1)();
        },
      ),
      S.gold >= c,
    ]);
    if (shop === 'forge' && e.it.k)
      L.push([
        'Several...',
        () => {
          SFX.tick();
          held.many = { [m.id]: c <= S.gold ? 1 : 0 };
        },
        S.gold >= c,
      ]);
    return L;
  }
  if (q.own) {
    const n = has(m, q.own),
      give = (s, many) => [
        s,
        () => {
          SFX.tick();
          held.giving = many;
        },
        true,
      ];
    if (S.party.length > 1) L.push(give(n > 1 ? 'Give one' : 'Give to...', 1), ...(n > 1 ? [give(`Give all ${n}`, n)] : []));
    if (shop === 'shop')
      L.push([
        `Sell: ${Shop.goodWorth(q.own)} gold`,
        do_(
          s => Shop.sellGood(s, m.id, q.own),
          SFX.coins,
          () => has(Shop.member(G.S, m.id), q.own) || none(),
        ),
        true,
      ]);
    return L;
  }
  if (q.pack !== undefined) {
    L.push(['Equip', () => putOn(G, m, q.pack), !e.no]);
    if (S.party.length > 1)
      L.push([
        'Give to...',
        () => {
          SFX.tick();
          held.giving = true;
        },
        true,
      ]);
    if (shop) L.push([`Sell: ${Shop.worthOf(e.it)} gold`, do_(s => Shop.sell(s, m.id, q.pack), SFX.coins, none), true]);
    return L;
  }
  const s = { weapon: 'w', armour: 'a' }[SPOTS[q.spot].place];
  if (shop === 'forge' && s) {
    const c = Shop.forgeCost(m, s),
      magic = !mayImprove(m, s),
      max = stepOf(m, s) >= Shop.topOf(S);
    L.push([
      magic ? 'Cannot be improved' : max ? 'At its best for now' : S.gold < c ? `Needs ${c} gold` : `Improve: ${c} gold`,
      do_(x => Shop.forge(x, m.id, s), SFX.hit),
      !magic && !max && S.gold >= c,
    ]);
  }
  if (e.id && !GEAR[e.id].arm) L.push(['Take off', do_(x => Shop.takeOff(x, m.id, e.id), SFX.tick, last(m.id)), true]);
  return L;
}
/** The box at the lower left. `idle` is what it says while nothing is marked or pointed at, and `ask` are the buttons under a question in `over`. Returns what the key does, or null. */
export function drawBox(G, m, { shop = null, idle, over = null, ask = null, top = BOX.y } = {}) {
  // The last one of a stack may have been used or handed on.
  if (held.sel?.own && !stacksOf(G.S, m)[held.sel.own]) mark(null);
  const S = G.S,
    { x, w } = LEFT,
    // With the keys, the ring goes past everything else on its way to the buttons of what is marked, and they have to stay.
    tip = ring.at && held.sel ? null : ui.tip,
    fight = S.stage === 'fight',
    pointed =
      tip?.spot !== undefined
        ? { spot: tip.spot }
        : tip?.pack !== undefined
          ? { pack: tip.pack }
          : tip?.own !== undefined
            ? { own: tip.own }
            : tip?.good !== undefined
              ? { good: tip.good }
              : null,
    same = pointed && held.sel && ['spot', 'pack', 'own', 'good'].every(k => pointed[k] === held.sel[k]),
    q = held.giving ? held.sel : pointed || held.sel,
    e = over || (tip?.number && aboutNumber(m, tip.number)) || (q && explain(S, m, q)) || idle;
  panel(x, top, w, BOX.y + BOX.h - top, '#a88654', '#17121f');
  const price = q?.good !== undefined && !tip?.number && e.it ? `${Shop.askedFor(S, e.it)} gold` : '';
  text(x + 6, top + 4, short(e.n, w - 14 - tw(price)), e.dim ? DIM : GOLD);
  if (price) right(x + w - 6, top + 4, price, OR);
  // What the colour of the frame means stands beside the name, or below everything else if the name is too long.
  const worn = q?.spot !== undefined && at(m, SPOTS[q.spot]),
    [colour, hue] = tip?.number || over ? [] : worn ? meaning(worn.plus, worn.id) : e.it ? meaning(plusOf(e.it), !e.it.k) : [],
    room = colour && tw(e.n) + tw(colour) + tw(price) + 30 <= w;
  if (room) right(x + w - (price ? 16 : 6) - tw(price), top + 4, colour, hue);
  const marked = held.sel && !over && !tip?.number && (!pointed || same || held.giving),
    L = ask ? ask : marked && !fight ? acts(G, m, held.sel, e, shop) : [],
    told = marked && !ask && held.told ? wrap(held.told, w - 12).slice(0, 2) : [],
    rows = Math.floor((BOX.y + BOX.h - top - (L.length ? 38 : 16)) / 9) - told.length;
  let y = top + 14;
  const D = wrap(e.d, w - 12).slice(0, rows);
  D.forEach(l => {
    text(x + 6, y, l);
    y += 9;
  });
  if (held.giving && marked) {
    const to = S.party.find(q => q.id === ui.tip?.give),
      own = held.sel.own,
      why = to && !own && Shop.whyWear(e.it, to);
    text(
      x + 6,
      194,
      !to
        ? own && held.giving > 1
          ? `Who should get all ${held.giving}?`
          : 'Who should get it?'
        : own
          ? carriedBy(S, to, own)
          : short(why ? `${to.name} can only carry it for others.` : `${to.name} can use it. Has now: ${wornBy(to, e.it)}.`, w - 12),
      why ? RED : '#ffe9a0',
    );
    const P = S.party.filter(q => q !== m),
      n = (w - 8) / (P.length + 1);
    P.forEach((q, i) => {
      const b = { x: Math.round(x + 4 + i * n), y: 204, w: Math.floor(n) - 3, h: 19 },
        no = !own && Shop.whyWear(e.it, q),
        hot = inBox(b);
      panel(b.x, b.y, b.w, b.h, hot ? GOLD : '#a88654', hot ? '#7a3040' : '#5a2430');
      bust(q, b.x + 2, b.y + 2, 15);
      text(b.x + 21, b.y + 6, short(q.name, b.w - 23), no ? '#c8a8a0' : CR);
      button(
        b.x,
        b.y,
        b.w,
        b.h,
        () => {
          const n = held.giving;
          if (!G.act(s => (own ? Shop.giveGood(s, m.id, own, q.id, n) : Shop.handOver(s, m.id, held.sel.pack, q.id)))) return;
          SFX.heal();
          // While there are more of them, the question stays, so that they can be handed round one by one.
          if (!own || !has(Shop.member(G.S, m.id), own)) mark(null);
        },
        { give: q.id },
      );
    });
    wideButton(
      Math.round(x + 4 + P.length * n),
      204,
      Math.floor(n) - 1,
      'Cancel',
      () => {
        SFX.tick();
        held.giving = false;
      },
      true,
      19,
    );
    return null;
  }
  told.forEach((l, i) => text(x + 6, 203 - (told.length - i) * 9, l, GREEN));
  const end = (L.length ? 204 : BOX.y + BOX.h - 1) - told.length * 9,
    stats = e.stats || [];
  let X = x + 6;
  for (const R of numberRows(stats, w - 12)) {
    if (y + 9 > end) break;
    X = x + 6;
    for (const [n, v, c] of R) {
      text(X, y, n, DIM);
      text(X + tw(n + ' '), y, v, c);
      X += tw(n + ' ') + tw(v) + 5;
    }
    y += 9;
  }
  if (fight && q && !tip?.number) text(x + 6, 215, 'Nothing can be exchanged during a fight.', DIM);
  else {
    // At the forge, whatever has no "Improve" button says why.
    const fixed = shop === 'forge' && !over && !tip?.number && q?.spot !== undefined && !['weapon', 'armour'].includes(SPOTS[q.spot].place);
    for (const s of [
      fixed && 'Bastien only improves weapons and body armour.',
      e.deal,
      e.note,
      lowIsGood(stats),
      colour && !room && colour,
    ]) {
      // A note that has no room is left out, because half of a sentence helps nobody.
      const N = s ? wrap(s, w - 12) : [];
      if (y + N.length * 9 > end) {
        // Behind the last numbers there is often room for a short one.
        const wide = x + w - 6 - X;
        if (s === e.note && stats.length && wide > 75) right(x + w - 6, y - 9, short(s, wide), DIM);
        continue;
      }
      N.forEach((l, i) => text(x + 6, y + i * 9, l, s === e.deal ? GREEN : s === colour ? hue : e.no ? RED : DIM));
      y += N.length * 9;
    }
  }
  if (pointed && !marked && !ask && !fight && !tip?.number && y + 27 < BOX.y + BOX.h)
    right(x + w - 6, 215, `${touch ? 'Tap' : 'Click'} to choose it`, GREEN);
  // Beside the button that buys something, how many of it.
  const k = marked && !fight && !ask && isPlain(held.sel.good) && L.length && L[0][1] && held.sel.good,
    from = k ? 66 : 0,
    n = (w - 8 - from) / Math.max(1, L.length);
  if (k) counter(S, x + 4, 204, 19, held.n, { min: 1, more: Shop.totalOf(S, k, held.n + 1) <= S.gold });
  L.forEach(([s, fn, ok], i) =>
    wideButton(
      Math.round(x + 4 + from + i * n),
      204,
      Math.floor(n) - (i < L.length - 1 ? 3 : 0),
      ok && !i ? keyed(s) : s,
      () => fn(),
      ok,
      19,
    ),
  );
  const first = L.find(a => a[2]);
  return first ? first[1] : null;
}
