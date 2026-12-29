// The page about one person: who they are, and what they wear and carry. Opened with a click on a portrait.
import { pulse } from './motion.js';
import { ABIL, GEAR, SAVES, saveOf, picOf, placeOf } from './rules.js';
import { ABILITIES, ABILITY_NAME, ABILITY_USE, CLASSES } from './party.js';
import { full, handles, called, calledWhole, fits, plusAt, numberOf, handsFull, hasShield, castsLeft, stockOf } from './saga.js';
import { WEAPONS, weaponOf } from './weapons.js';
import {
  g,
  W,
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
  icon,
  ui,
  inBox,
  button,
  wash,
  touch,
  short,
  wideButton,
  withKey,
} from './draw.js';
import { TALENTS } from './talents.js';
import { figure, stand, drawParty, whoIs, blend, moveButtons } from './talk.js';
import { indoors, stone, dither, glow } from './town.js';
import { SFX } from './sound.js';
import * as Shop from './market.js';
import { CORES, coresOf } from './late.js';

/** Whose page is open, by id. Everything else on the screen waits for as long as there is one. */
export const sheet = { id: null };
/** The place that something is being chosen for, as its position in SPOTS, or null. BAG stands for the list of everything that nobody wears. */
const BAG = 'bag';
let choosing = null,
  page = 0;
export const openSheet = id => {
  sheet.id = id;
  choosing = null;
};
const close = () => {
  SFX.tick();
  sheet.id = null;
};

/** The places round the figure, from head to foot on the left, and what is held and the jewellery on the right. The second ring has a place of its own. */
export const SPOTS = [
  ['head', 'Head'],
  ['armour', 'Body'],
  ['hands', 'Hands'],
  ['legs', 'Legs'],
  ['feet', 'Feet'],
  ['weapon', 'Weapon'],
  ['offhand', 'Off hand'],
  ['ring', 'Ring', 0],
  ['ring', 'Ring', 1],
  ['neck', 'Neck'],
].map(([place, name, nth = 0], i) => ({ place, name, nth, i, x: i > 4 ? 441 : 188, y: 28 + (i % 5) * 32, side: i > 4 }));
export const NUMBERS = {
  hp: 'How much harm somebody can take before falling.',
  ac: 'How hard somebody is to hit. Lower is better, and each point is worth 5%.',
  hit: 'What a twenty-sided die must show to hit armour class 0. Lower is better.',
  dmg: 'The harm of one blow. 1d8+4 means a roll of one eight-sided die, and 4 more.',
  sv: 'The chance to escape the worst of a spell, a blast or a curse.',
  mv: 'How many squares somebody can walk in one turn of a fight.',
};
/** Everything the party has that this person could wear in one place instead of what is there now. The bag comes before what others wear. */
export const choices = (S, m, place) =>
  Shop.ownedBy(S)
    .filter(o => o.from !== m.id && placeOf(o.id) === place && fits(o.id, m))
    .sort((a, b) => !!a.from - !!b.from);
/** What stands in one of the places: `id` is a find, `own` is true for what the class always has, and `full` says that a weapon for both hands leaves no room. */
function at(m, { place, nth }) {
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
    pic =
      place === 'weapon' || both
        ? weaponOf(m)
        : place === 'armour' && !id
          ? /robe/i.test(n)
            ? 'worn_robe'
            : /leather/i.test(n)
              ? 'worn_leather'
              : 'worn_armour'
          : spotPic(place, id);
  return { id, n, own: !id && !!n, both, pic, plus: place === 'weapon' || place === 'armour' ? plusAt(m, place) : id ? numberOf(id) : 0 };
}
const spotPic = (place, id) => (id && place !== 'weapon' ? picOf(id) : place === 'offhand' ? 'wall' : 'worn_' + place);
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
export function drawCharacter(G) {
  const S = G.S,
    m = Shop.member(S, sheet.id),
    F = full(m),
    A = handles(m),
    C = CLASSES[m.cls],
    fight = S.stage === 'fight',
    tip = ui.tip,
    hp = Math.max(0, G.hpOf?.(m) ?? m.hp);
  wash();
  mid(W / 2, 10, 'Who they are, and what they wear', GOLD);
  if (!fight && S.party.length > 1) moveButtons(G, m, 4, 3, 64, 17);
  wideButton(W - 82, 3, 58, withKey('Esc', 'Back'), close, true, 17);

  panel(4, 24, 176, 168, '#5c4a46', '#17121f');
  text(10, 30, m.name, GOLD);
  right(174, 30, short(C.role, 160 - tw(m.name)), DIM);
  text(10, 41, whoIs(m));
  const lines = wrap(C.about, 164).slice(0, 7),
    can = [...new Set([...castsLeft(m).map(q => ABIL[q.k].n), ...m.talents.map(t => TALENTS[t].n)])];
  lines.forEach((l, i) => text(10, 54 + i * 10, l, '#e0c8a8'));
  // What this person can do, as far as there is room below the description.
  if (can.length && lines.length < 7) {
    const n = 7 - lines.length,
      say = k => wrap(`Knows: ${can.slice(0, k).join(', ')}${k < can.length ? ` and ${can.length - k} more` : ''}`, 164);
    let k = can.length;
    while (k > 1 && say(k).length > n) k--;
    if (say(k).length <= n) say(k).forEach((l, i) => text(10, 54 + (lines.length + i) * 10, l, '#d8b0ff'));
  }
  // `at` is where the second column begins.
  const cell = (i, y, at, n, v, key) => {
    const x = i > 2 ? at : 10,
      w = (i > 2 ? 174 : at - 6) - x,
      Y = y + (i % 3) * 10;
    if (key === 'dmg' && tw(n) + tw(v) + 3 > w) n = 'Dmg';
    text(x, Y, n, tip?.number === key ? GOLD : DIM);
    right(x + w, Y, v);
    button(x, Y - 1, w, 10, null, { number: key });
  };
  ABILITIES.forEach((k, i) => cell(i, 128, 95, ABILITY_NAME[k], m.ab[k], k));
  rect(10, 158, 164, 1, '#3c3448');
  [
    ['Hit points', `${hp}/${F.max}`, 'hp'],
    ['Armour class', F.ac, 'ac'],
    ['Hit number', A.thac0, 'hit'],
    ['Damage', A.dmg.split(',')[0] + (WEAPONS[weaponOf(m)].throws ? ' x2' : ''), 'dmg'],
    ['Saves', F.sv + '%', 'sv'],
    ['Moves', F.mv, 'mv'],
  ].forEach(([n, v, k], i) => cell(i, 162, 108, n, v, k));

  panel(183, 24, 293, 168, '#a88654', '#17121f');
  if (choosing === BAG) drawBag(S, m, tip, fight);
  else if (choosing !== null && !fight) drawChoices(G, S, m, tip);
  else drawWorn(S, m, tip, fight);

  panel(4, 194, 472, 32, '#5c4a46');
  const [n, d, c, act] = about(S, m, tip, fight),
    D = wrap(d, 458),
    y0 = D.length > 1 ? 197 : 200;
  text(11, y0, n, c || OR);
  if (act) right(469, y0, act, act === 'Cannot use it' ? '#ff9a7a' : GREEN);
  D.slice(0, 2).forEach((l, i) => text(11, (D.length > 1 ? 207 : 212) + i * 9, l));
  drawParty(G, {
    on: m.id,
    quiet: 1,
    pick: q => openSheet(q.id),
    button: fight
      ? { n: 'Back', f: close }
      : {
          n: withKey('T', 'Talents'),
          f: () => toTalents(G),
        },
  });
}
const HUE = { fighter: '#8a2c2c', paladin: '#a07828', ranger: '#2f6a3c', cleric: '#5a6a9a', thief: '#4a3a78', mage: '#2c4a9a' };
/** The alcove that the person stands in: an arch in a wall, a step to stand on, and a hanging in the colour of the class. */
const alcove = hue =>
  indoors('alcove' + hue, p => {
    const X = 330,
      dots = (x0, y0, x1, y1, f) => {
        for (let y = y0; y < y1; y += 0.5)
          for (let x = x0; x < x1; x += 0.5) {
            const c = f(x, y);
            if (c) p(x, y, 0.5, 0.5, c);
          }
      };
    const arch = (x, y, r) => (y > 88 ? Math.abs(x - X) < r : Math.hypot(x - X, (y - 88) * 1.12) < r);
    stone(p, 185, 26, 289, 126, '#463c58', 13);
    dots(185, 152, 474, 190, (x, y) => {
      const d = (y - 146) / 6,
        u = (x - X) / d / 6,
        v = 64 / d,
        seam = Math.abs(u - Math.round(u)) < 0.05 || Math.abs(v - Math.round(v)) < 0.06;
      return blend(seam ? '#120e1a' : '#40364e', '#100c18', Math.min(1, Math.abs(x - X) / 190 + dither(x, y) * 0.12 + 0.1));
    });
    p(185, 151, 289, 1.5, '#1a1424');
    dots(260, 26, 400, 160, (x, y) => {
      if (arch(x, y, 56)) {
        const c = blend('#191226', '#0c0914', Math.min(1, Math.hypot(x - X, y - 100) / 90 + dither(x, y) * 0.15)),
          a = Math.abs(x - X);
        if (a > 34 || y > 146 - Math.abs(a - 17) * 0.5) return c;
        const fold = Math.sin((x - X) / 4.2) * 0.16,
          q = blend(c, blend(hue, fold > 0 ? '#ffffff' : '#000000', Math.abs(fold)), 0.72);
        return Math.abs(a - 31) < 1 ? blend(q, '#ffd070', 0.6) : q;
      }
      if (!arch(x, y, 64)) return null;
      const a = y > 88 ? y / 9 : Math.atan2(y - 88, x - X) * 6.4;
      return Math.abs(a - Math.round(a)) < 0.06
        ? '#1a1424'
        : blend('#8a7a94', x < X ? '#ffd8a8' : '#2c2440', arch(x, y, 58) ? 0.5 : 0.15 + dither(x, y) * 0.15);
    });
    for (const [r, y, h] of [
      [70, 172, 9],
      [60, 166, 8],
    ])
      dots(-r, -h, r, h + 5, (i, j) => {
        const w = (i * i) / r / r;
        if (w + (j * j) / h / h < 1)
          p(X + i, y + j, 0.5, 0.5, blend('#8a7a94', '#2a2238', 0.25 + Math.abs(i + 10) / 100 + dither(i, j) * 0.1));
        else if (j > 0 && w + (j - 4) ** 2 / h / h < 1) p(X + i, y + j, 0.5, 0.5, blend('#4c4058', '#140f1c', (Math.abs(i) / r) * 0.7));
      });
  });
/** The person in the middle, with the places for everything they wear and hold round them. */
function drawWorn(S, m, tip, fight) {
  const cls = m.cls.split('+')[0];
  g.drawImage(alcove(HUE[cls]), 0, 0);
  glow(330, 60, 60, '#ff9a40', 0.3 + 0.04 * pulse(ui.now / 200));
  rect(288, 167, 84, 4, '#000000', 0.35);
  stand(figure(m), 330, 169, 4);
  const n = S.bag.length + putAway(m).length + (Shop.partsOf(S).length ? 1 : 0);
  wideButton(
    284,
    175,
    92,
    `Not worn (${n})`,
    () => {
      SFX.tick();
      choosing = BAG;
      page = 0;
    },
    true,
    15,
  );
  for (const o of SPOTS) {
    const { place: p, x, y, side } = o,
      w = at(m, o),
      has = w.id || w.own,
      on = tip?.spot === o.i,
      [edge, back] = shade(w.plus, w.id),
      spare = spareFor(S, m, o),
      n = 30;
    rect(x - 1, y - 1, n + 2, n + 2, '#08060c');
    rect(x, y, n, n, on ? '#ffffff' : edge || (has ? '#c09a5c' : '#5a4c5e'));
    rect(x + 1, y + 1, n - 2, n - 2, '#08060c');
    rect(x + 2, y + 2, n - 4, n - 4, back || '#15101d');
    if (has)
      for (const [a, b] of [
        [0, 0],
        [n - 2, 0],
        [0, n - 2],
        [n - 2, n - 2],
      ])
        rect(x + a, y + b, 2, 2, '#ffe6a0');
    // An empty place shows a faint picture of what belongs there.
    if (!has) g.globalAlpha = 0.28;
    icon(w.pic, x + 2, y + 2, 2);
    g.globalAlpha = 1;
    if (w.plus) right(x + n - 2, y + n - 10, '+' + w.plus, '#ffffff');
    const say = (dy, s, c) => (side ? right : text)(side ? x - 4 : x + n + 4, y + dy, s, c);
    say(w.both ? 6 : 11, o.name, on ? GOLD : has ? CR : '#b8acbc');
    if (w.both) say(15, 'Both hands', DIM);
    if (spare) {
      const X = x + (side ? -4 : 23);
      rect(X, y - 1, 11, 11, '#08060c');
      rect(X + 1, y, 9, 9, '#3c9a3c');
      mid(X + 6, y + 1, spare, '#ffffff');
    }
    button(
      side ? x - 46 : x,
      y,
      n + 46,
      n,
      () => {
        if (fight) SFX.no();
        else {
          SFX.tick();
          if (canChange(S, m, o)) {
            choosing = o.i;
            page = 0;
          }
        }
      },
      { place: p, spot: o.i },
    );
  }
}
/** How many things in the bag could go to a place. The second hand counts them for rings only when the first one has a ring. */
const spareFor = (S, m, o) =>
  o.place === 'ring' && !at(m, o).id && o.nth && !at(m, SPOTS[o.i - 1]).id ? 0 : choices(S, m, o.place).filter(q => !q.from).length;
const canChange = (S, m, o) => !!at(m, o).id || choices(S, m, o.place).length > 0;
const CLOSE = { x: 426, y: 26, w: 47, h: 15 },
  leave = () => {
    SFX.tick();
    choosing = null;
  };
/** The button that leads from one page of a list to the next. */
const more = (pg, pages) =>
  wideButton(
    334,
    26,
    84,
    `More (${pg + 1} of ${pages})`,
    () => {
      SFX.tick();
      page = (pg + 1) % pages;
    },
    true,
    15,
  );
/** The ordinary weapon and armour that somebody had before a find took the place. They keep them, and take them up again when the find is taken off. */
export const putAway = m =>
  ['weapon', 'armour']
    .map((p, i) => {
      const id = m.finds.find(q => placeOf(q) === p);
      return id && { place: p, n: called({ ...m, finds: m.finds.filter(q => placeOf(q) !== p) }, i ? 'a' : 'w'), id };
    })
    .filter(Boolean);
/** Everything that is not worn: what is in the bag of the party, and what this person has put away for a find. A click on something from the bag puts it on. */
function drawBag(S, m, tip, fight) {
  const L = [
      ...S.bag.map(id => ({ id })),
      ...putAway(m).map(own => ({ own })),
      ...(Shop.partsOf(S).length ? [{ parts: Shop.partsOf(S) }] : []),
    ],
    pages = Math.max(1, Math.ceil(L.length / 5)),
    pg = Math.min(page, pages - 1);
  text(190, 30, 'Not worn now', GOLD);
  wideButton(CLOSE.x, CLOSE.y, CLOSE.w, 'Close', leave, true, CLOSE.h);
  if (pages > 1) more(pg, pages);
  if (!L.length) {
    mid(330, 92, 'The bag is empty.', OR);
    mid(330, 106, 'Finds that nobody wears are kept here.', DIM);
  }
  L.slice(pg * 5, pg * 5 + 5).forEach(({ id, own, parts }, i) => {
    const y = 44 + i * 29;
    if (parts) {
      panel(187, y, 285, 28, '#3c3448', '#221c2e');
      icon('parts', 193, y + 8);
      text(213, y + 3, parts.length > 1 ? `Trap parts (${parts.length})` : 'Trap parts');
      right(467, y + 3, 'To sell', DIM);
      text(213, y + 12, `Pell in Vessen pays ${Shop.partsWorth(S)} gold for ${parts.length > 1 ? 'all of them' : 'them'}.`, DIM);
      return;
    }
    const p = own ? own.place : placeOf(id),
      no = own ? '' : Shop.whyGive(id, m),
      live = !own && !no && !fight,
      on = live && tip?.thing === id,
      [edge, back] = own ? [] : shade(numberOf(id), id),
      pic = own
        ? at(
            { ...m, finds: m.finds.filter(q => placeOf(q) !== p) },
            SPOTS.find(o => o.place === p),
          ).pic
        : spotPic(p, id);
    panel(187, y, 285, 28, on ? '#ffffff' : '#3c3448', on ? '#4a281e' : '#221c2e');
    if (edge) rect(189, y + 2, 20, 24, back);
    icon(pic, 193, y + 8);
    const [s, c] = own ? ['Put away', DIM] : no ? [no, DIM] : fight ? ['In the bag', GREEN] : ['Put it on', GREEN];
    text(213, y + 3, short(own ? own.n : GEAR[id].n, 248 - tw(s)), own || no ? DIM : CR);
    right(467, y + 3, s, c);
    wrap(own ? `Used again when ${GEAR[own.id].n} is taken off.` : GEAR[id].d, 254)
      .slice(0, 2)
      .forEach((l, j) => text(213, y + 12 + j * 8, l, DIM));
    button(
      187,
      y,
      285,
      28,
      () => {
        if (!live) SFX.no();
        else {
          SFX.tick();
          // A ring may go on either hand, and what is worn there now can be compared first.
          choosing = SPOTS.findIndex(o => o.place === p);
          page = 0;
        }
      },
      own ? { put: own.n } : { thing: id, from: null },
    );
  });
}
/** The list for one place: what is there now, and what could be there instead. */
function drawChoices(G, S, m, tip) {
  const spot = SPOTS[choosing],
    p = spot.place,
    own = at(m, spot),
    id = own.id,
    done = () => {
      choosing = null;
    },
    b = CLOSE;
  text(190, 30, `${spot.name} for ${m.name}`, GOLD);
  wideButton(b.x, b.y, b.w, 'Close', leave, true, b.h);
  const L = [...(own.n ? [{ place: p, id }] : []), ...choices(S, m, p)],
    pages = Math.max(1, Math.ceil(L.length / 5)),
    pg = Math.min(page, pages - 1);
  // Somebody of two classes can have more to choose from than the frame holds.
  if (pages > 1) {
    more(pg, pages);
  }
  L.slice(pg * 5, pg * 5 + 5).forEach((o, i) => {
    const y = 44 + i * 29,
      now = !!o.place,
      live = now ? !!id : !Shop.whyGive(o.id, m),
      on = now ? tip?.place === p : tip?.thing === o.id && tip.from === o.from,
      [edge, back] = shade(now ? own.plus : numberOf(o.id), o.id);
    panel(187, y, 285, 28, on && live ? '#ffffff' : now ? '#a88654' : '#3c3448', on && live ? '#4a281e' : '#221c2e');
    if (edge) rect(189, y + 2, 20, 24, back);
    icon(now ? own.pic : spotPic(p, o.id), 193, y + 8);
    const [s, c] = now
      ? id
        ? ['Take it off', OR]
        : ['Worn now', DIM]
      : o.from
        ? [`Worn by ${Shop.member(S, o.from).name}`, DIM]
        : ['In the bag', GREEN];
    text(213, y + 3, short(now ? own.n : GEAR[o.id].n, 248 - tw(s)), live || now ? CR : DIM);
    right(467, y + 3, s, c);
    wrap(o.id ? GEAR[o.id].d : 'Goes back on when a find is taken off.', 254).forEach((l, j) => text(213, y + 12 + j * 8, l, DIM));
    button(
      187,
      y,
      285,
      28,
      () => {
        if (!live) {
          SFX.no();
          return;
        }
        if (now) {
          if (G.act(q => Shop.takeOff(q, id, m.id))) {
            SFX.tick();
            done();
          }
        } else if (G.act(q => Shop.give(q, o.id, m.id, o.from, id))) {
          SFX.heal();
          done();
        }
      },
      now ? { place: p, spot: choosing } : { thing: o.id, from: o.from },
    );
  });
}
/** What the line at the bottom says about the thing under the pointer: a name, what it does, a colour, and what a click would do. */
function about(S, m, tip, fight) {
  const click = touch ? 'Tap' : 'Click';
  if (tip?.line)
    return [
      `${m.name} is ${['first', 'second', 'third', 'last'][S.party.length - 1 === S.party.indexOf(m) ? 3 : S.party.indexOf(m)]} in line.`,
      'In a fight, the first in line stands in front and has the first turn.',
    ];
  if (tip?.number === 'sv')
    return [
      'Saves',
      `The chance to escape the worst: ${Object.keys(SAVES)
        .map(k => `${SAVES[k].n.toLowerCase()} ${saveOf(full(m).sv, m.cls, k)}%`)
        .join(', ')}.`,
    ];
  if (tip?.number)
    return [
      ABILITY_NAME[tip.number] ||
        { hp: 'Hit points', ac: 'Armour class', hit: 'Hit number', dmg: 'Damage', sv: 'Saves', mv: 'Moves' }[tip.number],
      (ABILITY_USE[tip.number] && `${ABILITY_USE[tip.number]}. Also ${ABILITY_NAME[tip.number]} checks with the die.`) ||
        NUMBERS[tip.number],
    ];
  if (tip?.thing) {
    const G = GEAR[tip.thing],
      no = Shop.whyGive(tip.thing, m),
      old = choosing !== null && choosing !== BAG && at(m, SPOTS[choosing]).id;
    return [
      `${G.n}${old && !no ? `, in place of ${GEAR[old].n}` : ''}`,
      G.d,
      no ? DIM : GOLD,
      no || `${click} to ${choosing === BAG ? 'choose it' : 'put it on'}`,
    ];
  }
  if (choosing === BAG)
    return [
      'Finds in the bag belong to the whole party.',
      'An ordinary weapon or armour that was replaced is kept, and used again when the find is taken off.',
    ];
  if (tip?.place && tip.spot !== undefined) {
    const o = SPOTS[tip.spot],
      p = o.place,
      w = at(m, o),
      act = fight
        ? ''
        : choosing !== null
          ? w.id
            ? `${click} to put it in the bag`
            : ''
          : canChange(S, m, o)
            ? `${click} to change it`
            : '';
    // Bell bronze is a part of the weapon, and there is one line for both.
    if (p === 'weapon' && m.core) {
      const C = coresOf(m).map(k => CORES[k]),
        all = C.map(c => c.s).join(' ');
      return [
        `${w.id ? calledWhole(m) : w.n}, with ${C.map(c => c.n).join(' and ')}`,
        w.id ? `${GEAR[w.id].d} ${all}` : C.length > 1 ? all : C[0].d,
        GOLD,
        act,
      ];
    }
    if (w.id) return [p === 'weapon' ? calledWhole(m) : GEAR[w.id].n, GEAR[w.id].d, GOLD, act];
    if (p === 'weapon') return [w.n, WEAPONS[weaponOf(m)].d, OR, act];
    if (p === 'armour') return [w.n, 'What this class always wears. Finds and the smith make it better.', OR, act];
    if (w.own) return [w.n, 'What this class always carries beside a weapon for one hand.', OR, act];
    if (w.both) return [o.name, `The ${WEAPONS[weaponOf(m)].n} needs both hands, so there is none for a shield.`, DIM, act];
    return [
      o.name,
      act
        ? 'Nothing is worn here, but the party has something that fits.'
        : `Nothing is worn here, and the party has nothing for it that ${m.name} can use.`,
      DIM,
      act,
    ];
  }
  if (fight)
    return [
      'Nothing can be exchanged during a fight.',
      touch ? 'Tap anything to read what it is.' : 'Point at anything to read what it is.',
    ];
  const Q = stockOf(m),
    A = [
      ...castsLeft(m).map(q => ({ ...q, s: ABIL[q.k].brief || ABIL[q.k].n })),
      ...(Q ? [{ ...Q, s: Q.ammo[0].toUpperCase() + Q.ammo.slice(1) }] : []),
    ].map(q => [q.left < q.n, `${q.s} ${q.left} of ${q.n}`]);
  const C = castsLeft(m),
    K = [C.some(q => ABIL[q.k].sp) && 'spells', C.some(q => !ABIL[q.k].sp) && 'prayers', Q?.ammo].filter(Boolean);
  if (A.some(q => q[0]))
    return [`Available ${K.join(', ').replace(/, (?=[^,]*$)/, ' and ')} until the next rest:`, A.map(q => q[1]).join(', ') + '.', OR];
  return [
    touch ? 'Tap anything to read what it is.' : 'Point at anything to read what it is.',
    choosing !== null
      ? `${click} something in the list to put it on.`
      : `${click} a place to change what is worn there. "Not worn" shows the bag.`,
  ];
}
/** Escape goes back from a list to the page. Escape and C close the page, and the arrows turn to the next person, and with Shift they move this one in line. True if the key was used. */
const toTalents = G => {
  const id = sheet.id;
  sheet.id = null;
  G.party(true, id);
};
export function sheetKey(G, key, shift = false) {
  const L = G.S.party,
    i = L.findIndex(m => m.id === sheet.id),
    d = { arrowleft: -1, arrowup: -1, arrowright: 1, arrowdown: 1, tab: 1 }[key];
  if (key === 'escape' && choosing !== null) {
    SFX.tick();
    choosing = null;
    return true;
  }
  if (key === 'escape' || key === 'c') {
    close();
    return true;
  }
  if (key === 't' && G.S.stage !== 'fight') {
    toTalents(G);
    return true;
  }
  if (!d) return false;
  if (shift && key !== 'tab') {
    if (G.act(q => Shop.move(q, sheet.id, d))) SFX.tick();
    return true;
  }
  SFX.tick();
  openSheet(L[(i + d + L.length) % L.length].id);
  return true;
}
