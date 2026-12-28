// The first screen of a new game: roll the dice, choose what they make, and give it a name and a face.
import {
  g,
  W,
  H,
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
  enlarged,
  canvas,
  ui,
  inBox,
  button,
  wideButton,
  big,
  wash,
  touch,
} from './draw.js';
import { ABIL, KIT, nameOf, about as words } from './rules.js';
import { PAIRS, isPair, partsOf } from './classes.js';
import { armsOf } from './weapons.js';
import { ICON } from './icons.js';
import { mayAdd, extrasButton, extrasOpen, drawExtras, extrasKey, newExtras, chosenExtras } from './extras.js';
import { blink, motion } from './motion.js';
import { nameable } from './letters.js';
import { SFX } from './sound.js';
import { TREE, TALENTS, named } from './talents.js';
import { opt, keepOpt } from './screens.js';
import { harder, strength } from './danger.js';
import { LOOKS, person } from './art-people.js';
import {
  ABILITIES,
  ABILITY_NAME,
  ABILITY_USE,
  RACES,
  CLASSES,
  SINGLE,
  traitsOf,
  adjusted,
  effectOf,
  rollAbilities,
  rollFor,
  lacks,
  qualifies,
  suits,
  makeMember,
  stats,
  nameFor,
  anybody,
  byTheDice,
} from './party.js';

const r = Math.random,
  BAD = '#ff9a7a',
  FAINT = '#948aa2';
const STEPS = ['The dice', 'Race', 'Class', 'Name and look'];
const X0 = 152,
  X1 = 474,
  WIDE = X1 - X0;
/** Everything chosen so far. `at` is when the dice were thrown, `still` when they came to rest, and `cls` is null until there are scores.
    `mine` is set once the player has picked the class: before that it is only a guess from the dice, and must not be shown as a choice. */
const blank = () => ({
  step: 0,
  race: 'human',
  cls: null,
  mine: false,
  look: 0,
  name: '',
  own: false,
  ab: null,
  dice: null,
  at: 0,
  heard: 0,
  still: 0,
  pick: null,
  swap: null,
  spun: [],
  ways: false,
});
let C = blank(),
  last = null;
export function newCreate() {
  C = blank();
  newExtras();
}

// ---------- dice
const PIPS = {
  1: [[8, 8]],
  2: [
    [4, 4],
    [12, 12],
  ],
  3: [
    [4, 4],
    [8, 8],
    [12, 12],
  ],
  4: [
    [4, 4],
    [12, 4],
    [4, 12],
    [12, 12],
  ],
};
PIPS[5] = [...PIPS[4], [8, 8]];
PIPS[6] = [...PIPS[4], [4, 8], [12, 8]];
const faces = {};
function face(n) {
  if (faces[n]) return faces[n];
  const c = canvas(18, 18),
    q = c.getContext('2d'),
    box = (x, y, w, h, col) => {
      q.fillStyle = col;
      q.fillRect(x, y, w, h);
    };
  box(1, 0, 16, 18, '#0c0912');
  box(0, 1, 18, 16, '#0c0912');
  box(1, 1, 16, 16, '#a89a7c');
  box(1, 1, 15, 15, '#ece2c4');
  box(2, 1, 13, 1, '#fffaea');
  box(1, 2, 1, 13, '#fffaea');
  for (const [x, y] of PIPS[n]) {
    box(x - 1, y - 1, 3, 3, n === 6 ? '#9a2430' : '#2a2030');
    box(x - 1, y - 1, 3, 1, n === 6 ? '#64141e' : '#0c0912');
  }
  return (faces[n] = c);
}
const FLY = 760,
  ROW = 250,
  GAP = 70,
  ALL = FLY + ROW * 5 + GAP * 3;
const lands = (row, i) => row * ROW + i * GAP + FLY;
const settled = () => C.dice && ui.now - C.at > ALL;
function throwDice(q) {
  SFX.magic();
  Object.assign(C, {
    ab: q.ab,
    dice: q.dice,
    at: ui.now,
    still: ui.now + ALL,
    heard: 0,
    pick: null,
    swap: null,
    ways: false,
    spun: Array.from({ length: 24 }, () => [r(), r()]),
  });
}
/** One die on its way from the right-hand edge to its place, bouncing lower each time. */
function drawDie(n, x, y, row, i, lost) {
  const t = ui.now - C.at - (lands(row, i) - FLY),
    p = t / FLY;
  if (p < 0) return;
  if (p >= 1) {
    if (lost) g.globalAlpha = Math.max(0.28, 1 - (t - FLY - 160) / 260);
    g.drawImage(face(n), x, y);
    g.globalAlpha = 1;
    return;
  }
  const [a, b] = C.spun[row * 4 + i],
    left = 1 - p,
    X = x + left * (330 - i * 18),
    up = Math.abs(Math.sin(p * Math.PI * 2.5)) * left * (34 + 30 * a),
    Y = y + (b - 0.5) * 60 * left;
  rect(X + 3, Y + 16, 13, 3, '#000000', 0.35);
  g.save();
  g.translate(Math.round(X + 9), Math.round(Y + 9 - up));
  g.rotate((a > 0.5 ? 1 : -1) * left * (9 + 6 * b));
  g.drawImage(face(p > 0.86 ? n : 1 + (Math.floor(ui.now / 55 + a * 6 + i) % 6)), -9, -9);
  g.restore();
}
function hearDice() {
  if (!C.dice || C.heard >= 24) return;
  const t = ui.now - C.at;
  let n = 0;
  for (let row = 0; row < 6; row++) for (let i = 0; i < 4; i++) if (t >= lands(row, i) - FLY * 0.14) n++;
  if (n > C.heard) {
    SFX.tick();
    C.heard = n;
    if (n === 24) SFX.heal();
  }
}

// ---------- what the buttons do
const chosen = () => C.cls && qualifies(C.cls, C.race, C.ab);
const asMember = () => makeMember({ id: 'm1', name: C.name.trim() || 'Nobody', cls: C.cls, race: C.race, look: C.look, ab: C.ab });
/** How long after the dice have settled a click still counts as one that was meant to stop them. */
const PAUSE = 500;
function roll() {
  if (C.dice && !settled()) {
    C.at = ui.now - ALL - 400;
    C.still = ui.now;
    return;
  }
  if (C.dice && ui.now - C.still < PAUSE) return;
  throwDice(rollAbilities(r));
  if (C.cls && !qualifies(C.cls, C.race, C.ab)) C.cls = null;
  if (!C.cls) C.mine = false;
  // Until a class is chosen, each roll shows whom it suits best, never with the same face twice running.
  if (!C.mine) {
    const was = C.cls,
      look = C.look;
    C.cls = suits(C.race, C.ab)[0] || null;
    if (C.cls)
      do C.look = Math.floor(r() * LOOKS[C.cls].length);
      while (C.cls === was && C.look === look && LOOKS[C.cls].length > 1);
  }
}
function goTo(n) {
  if (n && !settled()) return SFX.no();
  if (n === 3 && !chosen()) return SFX.no();
  if (n && !C.cls) setClass(suits(C.race, C.ab)[0] || 'fighter');
  if (n === 3) C.mine = true;
  if (n === 3 && !C.name) C.name = nameFor(C.race, r);
  if (n === 2 && !C.mine) {
    const best = suits(C.race, C.ab)[0];
    if (best) setClass(best);
  }
  C.step = n;
  C.pick = null;
  C.ways = false;
  SFX.tick();
}
/** From one class to two, or back: whatever these scores suit best, or else the first that this race may be, so that there is always one to read about. */
function showPairs(on) {
  const L = on ? PAIRS : SINGLE;
  setClass(suits(C.race, C.ab, L)[0] || L.find(k => RACES[C.race].classes.includes(k)) || L[0]);
  C.mine = true;
}
function setClass(cls) {
  if (C.cls !== cls) C.look = 0;
  C.cls = cls;
}
function setRace(race) {
  C.race = race;
  if (!C.own) C.name = '';
  // The class is kept for as long as the new race can have it. A suggestion is kept too, so that only the race changes in the pictures,
  // and is made anew on the way to the next step.
  if (!RACES[race].classes.includes(C.cls) || (!C.mine && !qualifies(C.cls, race, C.ab))) {
    C.mine = false;
    setClass(suits(race, C.ab)[0] || 'fighter');
  }
}
/** Longer names are cut short only on the small cards of a fight. */
export const fits = name => name.length <= 14 && tw(name) <= 76;
function swap(a, b) {
  for (const o of [C.ab, C.dice]) [o[a], o[b]] = [o[b], o[a]];
  C.swap = { a, b, at: ui.now };
  C.pick = null;
  SFX.magic();
  if (!C.mine || !qualifies(C.cls, C.race, C.ab)) {
    C.mine = false;
    setClass(suits(C.race, C.ab)[0] || null);
  }
}
/** Everything at once, for somebody who would rather play. */
function chooseForMe(how) {
  const q = how(r);
  throwDice(q);
  C.at = ui.now - ALL - 400;
  C.heard = 24;
  Object.assign(C, { cls: q.cls, race: q.race, look: q.look, name: q.name, own: false, mine: true, step: 3 });
  SFX.heal();
}
function begin() {
  if (!chosen()) return SFX.no();
  if (!C.name.trim()) C.name = nameFor(C.race, r);
  const m = asMember();
  SFX.bell();
  C = blank();
  last.start(m, opt.grim, chosenExtras());
}
const another = () => {
  let n;
  do n = nameFor(C.race, r);
  while (n === C.name);
  C.name = n;
  C.own = false;
  SFX.tick();
};
function askName() {
  if (!touch) return;
  const n = nameable(prompt('What is the name?', C.name) || '').trim();
  let s = n;
  while (s && !fits(s)) s = s.slice(0, -1);
  if (s) {
    C.name = s;
    C.own = true;
  }
}

const showWays = on => {
  C.ways = on;
  SFX.tick();
};

// ---------- the figure on the left
/** Nine squares of the floor that fights are played on, so that the figure is seen as it will be in the game. */
let floor = null;
function ground() {
  if (floor) return floor;
  floor = canvas(96, 54);
  const q = floor.getContext('2d'),
    box = (x, y, w, c) => {
      q.fillStyle = c;
      q.fillRect(x, y, w, 1);
    };
  for (let a = 0; a < 3; a++)
    for (let b = 0; b < 3; b++)
      for (let k = 0; k < 16; k++) {
        const x = 48 + (a - b) * 16,
          y = (a + b) * 8 + k,
          w = k < 8 ? (k + 1) * 2 : (16 - k) * 2;
        box(x - w, y, w * 2, ['#4c465c', '#524b62', '#474157'][(a * 2 + b) % 3]);
        box(x - w, y, 2, k < 8 ? '#6a627c' : '#322c40');
        box(x + w - 2, y, 2, k < 8 ? '#6a627c' : '#322c40');
      }
  for (let x = 0; x < 96; x++)
    for (let d = 0; d < 5; d++) box(x, 24 + (x < 48 ? x >> 1 : (95 - x) >> 1) + d, 1, x < 48 ? '#2a2438' : '#352e44');
  return floor;
}
/** The two lines under the figure. A class guessed from the dice is never given as if it had been chosen. */
export function caption() {
  if (!C.cls || (!C.step && !settled())) return ['Who will it be?', C.step ? 'Choose a class next' : 'Choose a race next'];
  if (!C.step && !C.mine) return [`Suits a ${CLASSES[C.cls].name.toLowerCase()} best`, 'Choose a race next'];
  if (C.step === 1) return [RACES[C.race].name, C.mine ? CLASSES[C.cls].name : 'Choose a class next'];
  if (C.step === 3 && C.name) return [C.name, `${RACES[C.race].name} ${CLASSES[C.cls].name.toLowerCase()}`];
  return [CLASSES[C.cls].name, C.mine ? RACES[C.race].name : `Or ${touch ? 'tap' : 'click'} any class`];
}
/** The two ways in which "Choose for me" can go about it. */
const WAYS = [
  ['Follow the dice', 'The class suits the roll', byTheDice],
  ['Totally random', 'Any of the basic classes', anybody],
];
/** Which of the faces of its class the figure has. */
export const shownLook = () => C.look,
  shownClass = () => C.cls;
function drawFigure() {
  const X = 8,
    Y = 34,
    w = 136,
    m = X + w / 2;
  panel(X, Y, w, 194, '#5c4a46', '#14101d');
  const known = C.cls && (C.step || settled()),
    all = SINGLE,
    turn = Math.floor(ui.now / 1100);
  const S = person(known ? C : { cls: all[turn % 6], look: 0, race: 'human' }, { mode: known ? '' : 'dark' });
  if (C.step === 1) {
    // As large as at the inn, beside the shadow of a human, because the races differ most in height.
    const O = person({ cls: C.cls, look: C.look, race: 'human' }, { mode: 'dark' }),
      foot = 108,
      both = C.race !== 'human';
    rect(X + 10, foot - 1, w - 20, 1, '#3c3448');
    if (both) {
      g.globalAlpha = 0.7;
      enlarged(O, m + 31 - O.width, foot - O.height * 2, 2);
      g.globalAlpha = 1;
      text(m + 31 - (tw('A human') >> 1), 113 - O.height * 2 - 14, 'A human', FAINT);
    }
    enlarged(S, (both ? m - 31 : m) - S.width, foot - S.height * 2, 2);
  } else {
    g.drawImage(ground(), m - 48, 56);
    rect(m - 9, 80, 18, 3, '#08060c', 0.4);
    g.drawImage(S, Math.round(m - S.width / 2), 83 - S.height + (Math.floor(ui.now / 560) % 2));
  }
  const [name, below] = caption();
  if (known && (C.step || C.mine) && tw(name) * 2 <= w - 8) big(m, 117, name, OR);
  else mid(m, 121, name, OR);
  mid(m, 136, below, DIM);
  rect(X + 8, 149, w - 16, 1, '#3c3448');
  if (C.step === 1 || C.step === 2) {
    const A = adjusted(C.race, C.ab);
    ABILITIES.forEach((k, i) => {
      const y = 156 + i * 11,
        d = A[k] - C.ab[k];
      text(X + 10, y, ABILITY_NAME[k], DIM);
      right(X + w - 10, y, A[k], d > 0 ? GREEN : d < 0 ? BAD : CR);
    });
  } else if (C.ways)
    WAYS.forEach(([n, about, how], i) => {
      const y = 153 + i * 37;
      wideButton(X + 6, y, w - 12, n, () => chooseForMe(how), true, 17);
      mid(m, y + 22, about, DIM);
    });
  else
    wrap(known ? CLASSES[C.cls].blurb : 'The dice will show who they suit.', w - 18)
      .slice(0, 7)
      .forEach((l, i) => text(X + 9, 156 + i * 10, l, '#c8bcc4'));
}

// ---------- the four steps
const head = (y, s, c = CR) => text(X0, y, s, c);
function drawDice() {
  const wait = !C.dice,
    done = settled(),
    A = C.ab;
  hearDice();
  ABILITIES.forEach((k, row) => {
    const y = 36 + row * 28,
      h = 26,
      on = done && inBox({ x: X0, y, w: WIDE, h }),
      held = C.pick === k,
      sum = C.dice && ui.now - C.at > lands(row, 3) + 120;
    panel(X0, y, WIDE, h, held ? GOLD : on ? '#a88654' : '#3c3448', held ? '#3a2430' : on ? '#2a2036' : '#1a1524');
    text(X0 + 8, y + 5, ABILITY_NAME[k], held || on ? CR : '#d8ccc0');
    text(X0 + 8, y + 15, ABILITY_USE[k], FAINT);
    for (let i = 0; i < 4; i++) {
      rect(X0 + 112 + i * 21, y + 4, 18, 18, '#0f0b16', 0.7);
    }
    if (sum) {
      const age = ui.now - C.at - lands(row, 3) - 120,
        v = A[k],
        c = v >= 17 ? GOLD : v >= 15 ? GREEN : v >= 8 ? CR : BAD;
      if (age < 220 && motion.on) rect(X0 + 201, y + 3, 32, 20, '#ffe9a0', 0.5 * (1 - age / 220));
      big(X0 + 217, y + 6, String(v), c);
      const e = effectOf(k, v);
      if (e) text(X0 + 240, y + 10, e, c);
    }
    if (done)
      button(X0, y, WIDE, h, () => {
        if (C.pick && C.pick !== k) swap(C.pick, k);
        else {
          C.pick = held ? null : k;
          SFX.tick();
        }
      });
  });
  // The dice lie over every row, because they cross the lower ones on their way in.
  if (C.dice)
    ABILITIES.forEach((k, row) => {
      const D = C.dice[k],
        low = D.indexOf(Math.min(...D));
      let y = 40 + row * 28;
      if (C.swap && (C.swap.a === k || C.swap.b === k)) {
        const p = Math.min(1, (ui.now - C.swap.at) / 240),
          o = ABILITIES.indexOf(C.swap.a === k ? C.swap.b : C.swap.a);
        y += (o - row) * 28 * (1 - p) ** 2;
      }
      D.forEach((n, i) => drawDie(n, X0 + 112 + i * 21, Math.round(y), row, i, i === low));
    });
  const m = X0 + WIDE / 2;
  if (wait) {
    mid(m, 209, 'Each score is four dice, without the lowest.', DIM);
    mid(m, 221, 'Roll as often as you like.', DIM);
  } else if (!done) mid(m, 214, `${touch ? 'Tap' : 'Click'} "Stop the dice" to see them all at once.`, FAINT);
  else {
    const L = suits(C.race, A).map(c => CLASSES[c].name.toLowerCase()),
      n = ABILITIES.reduce((s, k) => s + A[k], 0);
    const praise = n >= 84 ? 'Remarkable dice!' : n >= 77 ? 'Good dice.' : n >= 68 ? 'Fair dice.' : 'Poor dice.';
    const suit = `Suits ${L.length === SINGLE.length ? 'any class' : 'a ' + or(L)}.`,
      both = `${praise} ${suit}`;
    mid(m, 209, L.length ? (tw(both) < WIDE - 6 ? both : suit) : `${praise} They do not suit any class.`, L.length ? '#ffe9a0' : BAD);
    mid(
      m,
      221,
      C.pick
        ? `${touch ? 'Tap' : 'Click'} another score to exchange it with ${ABILITY_NAME[C.pick]}.`
        : `To exchange two scores, ${touch ? 'tap' : 'click'} one and then the other.`,
      C.pick ? CR : DIM,
    );
  }
  wideButton(X0, 238, 116, wait ? 'Roll the dice' : done ? 'Roll again' : 'Stop the dice', roll);
  if (wait && blink(ui.now, 420)) {
    rect(X0 + 1, 237, 114, 1, GOLD);
    rect(X0 + 1, 261, 114, 1, GOLD);
  }
  wideButton(X1 - 132, 238, 132, 'Choose a race', () => goTo(1), !!done);
}
const or = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' or ' + L.at(-1) : L[0]);
const and = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L.at(-1) : L[0]);
const an = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s,
  lower = k => CLASSES[k].name.toLowerCase(),
  first = s => s[0].toUpperCase() + s.slice(1);
/** Cards in two rows, with a picture, a name and a line in a colour of its own. Where they are low, the feet of the pictures are cut off. */
function six(L, top = 34, h = 33, across = 3) {
  L.forEach((o, i) => {
    const w = ((WIDE - 2 * (across - 1)) / across) | 0,
      x = X0 + (i % across) * (w + 2),
      y = top + ((i / across) | 0) * (h + (h < 33 ? 1 : 2)),
      far = across > 3 ? 23 : 30,
      hot = inBox({ x, y, w, h });
    panel(x, y, w, h, o.on ? GOLD : hot ? '#a88654' : '#5c4a46', o.on ? '#5a2430' : hot ? '#2a2036' : '#1a1524');
    const seen = Math.min(o.pic.height, h - 4);
    g.drawImage(o.pic, 0, 0, o.pic.width, seen, x + (across > 3 ? 2 : 5), y + h - (h < 33 ? 2 : 3) - seen, o.pic.width, seen);
    text(x + far, y + (h < 33 ? 5 : 8), o.n, o.dim ? DIM : o.on || hot ? CR : '#d8ccc0');
    text(x + far, y + (h < 33 ? 15 : 19), o.t, o.c);
    button(x, y, w, h, o.f);
  });
}
const TOP = 105,
  TX = X0 + 8,
  IN = WIDE - 16;
function drawRace() {
  const R = RACES[C.race],
    all = SINGLE,
    two = R.classes.filter(isPair);
  six(
    Object.keys(RACES).map(k => ({
      n: RACES[k].name,
      t: RACES[k].gift,
      c: C.race === k ? '#ffe9a0' : DIM,
      on: C.race === k,
      f: () => {
        setRace(k);
        SFX.tick();
      },
      pic: person({ cls: RACES[k].classes.includes(C.cls) ? C.cls : 'fighter', look: C.look, race: k }),
    })),
  );
  panel(X0, TOP, WIDE, 129, '#5c4a46');
  text(TX, TOP + 6, R.name, OR);
  wrap(R.blurb, IN).forEach((l, i) => text(TX, TOP + 18 + i * 10, l));
  wrap(R.play, IN).forEach((l, i) => text(TX, TOP + 52 + i * 10, l, '#ffe9a0'));
  rect(TX, TOP + 75, IN, 1, '#3c3448');
  let x = TX;
  for (const [t, good] of traitsOf(C.race)) {
    text(x, TOP + 79, t, good ? GREEN : BAD);
    x += tw(t) + 13;
  }
  const row = (y, label, L, c) => {
    let x = TX;
    text(x, y, label, DIM);
    x += tw(label) + 9;
    for (const k of L) {
      text(x, y, CLASSES[k].name, c(k));
      x += tw(CLASSES[k].name) + 9;
    }
  };
  const no = all.filter(k => !R.classes.includes(k)),
    one = R.classes.filter(k => !isPair(k)),
    low = one.filter(k => lacks(k, C.race, C.ab).length);
  row(TOP + 89, 'Can be:', one, k => (low.includes(k) ? FAINT : CR));
  if (no.length) row(TOP + 98, 'Cannot be:', no, () => BAD);
  // The shorter list: those they can be, or those they cannot.
  const not = PAIRS.filter(k => !two.includes(k)),
    names = L => L.map(k => CLASSES[k].name).join(', '),
    alike = not.length > 1 && all.find(k => not.every(p => partsOf(p).includes(k)));
  const ty = TOP + (no.length ? 107 : 98);
  text(TX, ty, 'Two at once:', DIM);
  text(
    TX + tw('Two at once:') + 9,
    ty,
    !two.length
      ? 'none, only one class for life'
      : two.length > 2
        ? alike
          ? `every pair without a ${lower(alike)}`
          : `every pair but ${names(not)}`
        : names(two),
    two.length ? CR : BAD,
  );
  if (low.length)
    text(TX, ty + 9, low.length > 1 ? 'The classes in grey need better dice.' : `${first(an(lower(low[0])))} needs better dice.`, FAINT);
  wideButton(X0, 238, 70, 'Back', () => goTo(0));
  wideButton(X1 - 132, 238, 132, 'Choose a class', () => goTo(2));
}
/** What the numbers of a character mean, for somebody who has never seen them. */
const MEANS = {
  hp: 'Hit points: how much harm somebody can take before they fall.',
  ac: 'Armour class: how hard somebody is to hit. Lower is better.',
  hit: 'Hit number: how well somebody hits. Lower is better.',
  sv: 'Saves: the chance to shrug off a spell, a trap or a paralysing touch.',
  mv: 'Moves: how many squares somebody can walk in one turn.',
};
function drawClass() {
  const A = adjusted(C.race, C.ab),
    R = RACES[C.race],
    pair = isPair(C.cls),
    best = suits(C.race, C.ab, pair ? PAIRS : SINGLE)[0];
  ['One class', 'Two classes'].forEach((s, i) => {
    const x = X0 + i * (WIDE / 2 + 1),
      w = WIDE / 2 - 1,
      on = pair === !!i,
      h = inBox({ x, y: 33, w, h: 14 });
    panel(x, 33, w, 14, on ? GOLD : h ? '#a88654' : '#3c3448', on ? '#5a2430' : h ? '#2a2036' : '#14101d');
    mid(x + w / 2, 36, s, on || h ? CR : DIM);
    if (!on)
      button(x, 33, w, 14, () => {
        showPairs(!!i);
        SFX.tick();
      });
  });
  six(
    (pair ? PAIRS : SINGLE).map(k => {
      const can = R.classes.includes(k),
        low = can && lacks(k, C.race, C.ab).length,
        on = C.cls === k;
      return {
        n: pair ? CLASSES[partsOf(k)[0]].name : CLASSES[k].name,
        t: pair
          ? `and ${CLASSES[partsOf(k)[1]].name}`
          : !can
            ? `No ${R.many}`
            : low
              ? 'Dice too low'
              : best === k
                ? 'Suits best'
                : CLASSES[k].role,
        c: !can || low ? BAD : best === k ? GREEN : on ? '#ffe9a0' : DIM,
        on,
        dim: !can || low,
        pic: person({ cls: k, look: on ? C.look : 0, race: can ? C.race : 'human' }, { mode: can && !low ? '' : 'dark' }),
        f: () => {
          setClass(k);
          C.mine = true;
          SFX.tick();
        },
      };
    }),
    48,
    28,
    pair ? 4 : 3,
  );
  const c = CLASSES[C.cls],
    name = lower(C.cls),
    open = R.classes.includes(C.cls),
    low = open ? lacks(C.cls, C.race, C.ab) : [],
    s = stats(asMember());
  let about = '';
  panel(X0, TOP, WIDE, 129, open && !low.length ? '#5c4a46' : '#a04848');
  text(TX, TOP + 6, c.name, OR);
  const high = [k => ABILITY_NAME[k], k => ABILITY_NAME[k].slice(0, 3)].map(f => `Best with high ${and(c.prime.map(f))}`);
  right(X1 - 8, TOP + 6, high.find(s => tw(s) + tw(c.name) < IN - 12) || high[1], DIM);
  wrap(c.about, IN).forEach((l, i) => text(TX, TOP + 18 + i * 10, l));
  const row = [
      ['hp', 'Hit points', s.max],
      ['ac', 'Armour class', s.ac],
      ['hit', 'To hit', s.thac0 - s.hit],
      ['sv', 'Saves', s.sv + '%'],
      ['mv', 'Moves', s.mv],
    ],
    gap = Math.min(12, (IN - row.reduce((n, q) => n + tw(q[1]) + 4 + tw(q[2]), 0)) / 4);
  let x = TX;
  for (const [k, n, v] of row) {
    const w = tw(n) + 4 + tw(v),
      h = inBox({ x: x - 3, y: TOP + 49, w: w + 6, h: 12 });
    if (h) about = MEANS[k];
    text(x, TOP + 51, n, h ? CR : DIM);
    text(x + tw(n) + 4, TOP + 51, v, OR);
    x += w + gap;
  }
  // What it can do from the start, and after that the two best things that it can learn.
  let y = TOP + 64,
    step = 14;
  x = TX;
  const entry = (k, n, d, pic, c1) => {
    const w = (pic ? 16 : 0) + tw(n);
    if (x + w > X1 - 6) {
      x = TX;
      y += step;
    }
    const h = inBox({ x: x - 3, y: pic ? y - 1 : y + 2, w: w + 6, h: pic ? 14 : 10 });
    if (h) about = d.replaceAll('{name}', `the ${name}`);
    if (pic) icon(k, x, y);
    text(x + (pic ? 16 : 0), y + 3, n, h ? CR : c1);
    x += w + 8;
  };
  const hand = { name: '{name}', cls: C.cls, arms: armsOf(C.cls), plus: s.dmg, arc: s.arc };
  for (const k of [...KIT[C.cls], ...(c.spells || [])]) entry(k, nameOf(hand, k), words(hand, k), !!ICON[k], OR);
  // There is room for a third row only while nothing stands in the way that must be said there.
  const last = TREE[C.cls][2],
    room = tw('Later:') + 6 + last.reduce((n, t, i) => n + tw(TALENTS[t].n) + (i % 2 ? 14 + tw('or') : i ? 13 : 8), -8);
  const turn = y === TOP + 64 || (pair && x + 110 > X1);
  if ((y + (turn ? 14 : 0) <= TOP + 78 && (turn ? TX : x) + room <= X1 - 6) || (open && !low.length)) {
    if (turn) {
      x = TX;
      y += 14;
    }
    // The longest names take a fourth row, which only fits when it is close under the third.
    if (y > TOP + 78 && x + room > X1 - 6) {
      y -= 2;
      step = 8;
    }
    text(x, y + 3, 'Later:', DIM);
    x += tw('Later:') + 6;
    last.forEach((t, i) => {
      // An "or" stays with the talent after it.
      if (i % 2) {
        if (x + tw('or') + 6 + tw(TALENTS[t].n) > X1 - 6) {
          x = TX;
          y += step;
        }
        text(x, y + 3, 'or', DIM);
        x += tw('or') + 6;
      } else if (i) x += 5;
      entry(t, TALENTS[t].n, named(TALENTS[t].d, `the ${name}`), false, '#d8b0ff');
    });
  }
  const long = y > TOP + 78;
  if (step === 14) rect(TX, TOP + (long ? 107 : 93), IN, 1, '#3c3448');
  about = about && first(about);
  const why = !open
    ? `${first(an(R.name.toLowerCase()))} cannot be ${an(name)}. ${and(
        Object.keys(RACES)
          .filter(k => RACES[k].classes.includes(C.cls))
          .map(k => first(RACES[k].many)),
      )} can.`
    : low.length
      ? `${first(an(name))} must have ${and(low.map(([k, v]) => `${ABILITY_NAME[k]} ${v}`))}. These dice give ${and(low.map(([k]) => String(A[k])))}.`
      : '';
  wrap(about || why || `${touch ? 'Tap' : 'Point at'} anything here to read what it means.`, IN)
    .slice(0, 2)
    .forEach((l, i) => text(TX, TOP + (step < 14 ? 110 : long ? 109 : why ? 95 : 100) + i * 9, l, about ? '#ffe9a0' : why ? BAD : DIM));
  if (!open) wideButton(TX, TOP + 112, 130, 'Choose another race', () => goTo(1), true, 14);
  else if (low.length) {
    wideButton(
      TX,
      TOP + 112,
      180,
      `Roll until it is ${an(name)}`,
      () => {
        const cls = C.cls;
        throwDice(rollFor(cls, C.race, r));
        C.cls = cls;
        C.mine = true;
        C.step = 0;
      },
      true,
      14,
    );
    wideButton(X1 - 8 - 110, TOP + 112, 110, 'Exchange scores', () => goTo(0), true, 14);
  }
  wideButton(X0, 238, 70, 'Back', () => goTo(1));
  wideButton(X1 - 132, 238, 132, 'Choose name and look', () => goTo(3), !why);
}
function drawLook() {
  const L = LOOKS[C.cls],
    w = Math.floor((WIDE - (L.length - 1) * 2) / L.length);
  L.forEach((l, i) => {
    const x = X0 + i * (w + 2),
      on = C.look === i,
      h = inBox({ x, y: 36, w, h: 60 }),
      S = person({ cls: C.cls, look: i, race: C.race });
    panel(x, 36, w, 60, on ? GOLD : h ? '#a88654' : '#5c4a46', on ? '#3a2430' : '#1a1524');
    enlarged(S, Math.round(x + w / 2 - S.width), 92 - S.height * 2, 2);
    button(x, 36, w, 60, () => {
      C.look = i;
      SFX.tick();
    });
  });
  mid(X0 + WIDE / 2, 101, L[C.look].name, DIM);
  const nx = X0 + 38;
  text(X0 + 2, 121, 'Name', DIM);
  panel(nx, 114, 150, 22, inBox({ x: nx, y: 114, w: 150, h: 22 }) ? GOLD : '#a88654', '#0f0b16');
  text(nx + 8, 121, C.name, CR);
  if (blink(ui.now, 450)) rect(nx + 9 + (C.name ? tw(C.name) + 1 : 0), 120, 1, 9, GOLD);
  if (touch) button(nx, 114, 150, 22, askName);
  else if (!C.own) right(nx + 144, 121, 'Type your own', FAINT);
  wideButton(nx + 156, 114, X1 - nx - 156, 'Another name', another, true, 22);
  const m = asMember(),
    s = stats(m);
  panel(X0, 142, WIDE, 68, '#5c4a46');
  ABILITIES.forEach((k, i) => {
    const x = X0 + 10 + (i % 3) * 104,
      y = 149 + ((i / 3) | 0) * 12,
      v = m.ab[k];
    text(x, y, ABILITY_NAME[k], DIM);
    right(x + 88, y, v, v >= 17 ? GOLD : v >= 15 ? GREEN : v >= 8 ? CR : BAD);
  });
  rect(X0 + 8, 175, WIDE - 16, 1, '#3c3448');
  const row = [
    ['Hit points', s.max],
    ['Armour class', s.ac],
    ['Hit number', s.thac0 - s.hit],
    ['Saves', s.sv + '%'],
    ['Squares a turn', s.mv],
  ];
  const room = ([n, v]) => Math.max(tw(n), 2 * tw(v));
  let x = X0 + 10;
  const free = (WIDE - 20 - row.reduce((n, q) => n + room(q), 0)) / (row.length - 1);
  for (const [n, v] of row) {
    const w = room([n, v]);
    mid(x + w / 2, 181, n, DIM);
    big(x + w / 2, 191, String(v), OR);
    x += w + free;
  }
  const rule = (x, w, n, v, f) => {
    const h = inBox({ x, y: 213, w, h: 17 });
    text(x + 2, 218, n, h ? CR : DIM);
    right(x + w - 2, 218, v, h ? GOLD : OR);
    button(x, 213, w, 17, () => {
      f();
      keepOpt();
      SFX.tick();
    });
  };
  rule(X0, 210, 'When everybody falls', opt.grim ? 'The game is over' : 'Retry, or go home', () => {
    opt.grim = !opt.grim;
  });
  rule(X0 + 222, WIDE - 222, 'Enemies', strength(opt.tough).n, () => {
    opt.tough = harder(opt.tough);
  });
  wideButton(X0, 238, 70, 'Back', () => goTo(2));
  if (blink(ui.now, 420)) rect(X1 - 118, 236, 120, 27, GOLD, 0.5);
  wideButton(X1 - 116, 238, 116, 'Begin', begin);
}

export function drawCreate(G) {
  last = G;
  if (extrasOpen()) {
    drawExtras();
    return;
  }
  wash();
  text(8, 6, 'Menu', inBox({ x: 4, y: 2, w: 40, h: 16 }) ? GOLD : '#b4a6ba');
  button(4, 2, 40, 16, G.menu);
  mid(105, 6, 'A new character', GOLD);
  let x = X0;
  STEPS.forEach((s, i) => {
    const n = `${i + 1}. ${s}`,
      w = tw(n),
      can = i < C.step,
      h = can && inBox({ x, y: 14, w, h: 16 });
    text(x, 19, n, i === C.step ? GOLD : h ? CR : can ? DIM : FAINT);
    if (i === C.step) rect(x, 29, w, 1, GOLD);
    if (can) button(x, 14, w, 16, () => goTo(i));
    x += w + 22;
  });
  // Later it would wipe out what was chosen by hand, without a question.
  drawFigure();
  if (!C.step) wideButton(14, 238, 124, C.ways ? 'Never mind' : 'Choose for me', () => showWays(!C.ways));
  if (C.step === 3 && mayAdd(G.book || [])) extrasButton(14, 238, 124);
  [drawDice, drawRace, drawClass, drawLook][C.step]();
}

/** Whether what is typed now goes into the name. */
export const naming = () => !extrasOpen() && C.step === 3;
/** Keys for this screen. True if the key was used, so that M in a name does not turn off the sound. */
export function createKey(e) {
  if (extrasOpen()) return extrasKey(e);
  const k = e.key,
    enter = k === 'Enter',
    arrow = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[k];
  if (k === 'Escape') {
    if (C.ways) {
      showWays(false);
      return true;
    }
    if (!C.step) return false;
    goTo(C.step - 1);
    return true;
  }
  if (enter && e.repeat) return true;
  if (C.step === 0) {
    if (enter) {
      if (settled()) goTo(1);
      else roll();
      return true;
    }
    if ((k === ' ' || k.toLowerCase() === 'r') && !e.repeat) {
      roll();
      return true;
    }
    return k === ' ';
  }
  if (C.step === 1 || C.step === 2) {
    const L = Object.keys(C.step === 1 ? RACES : CLASSES),
      n = (L.indexOf(C.step === 1 ? C.race : C.cls) + arrow + L.length) % L.length;
    if (arrow) {
      if (C.step === 1) setRace(L[n]);
      else {
        setClass(L[n]);
        C.mine = true;
      }
      SFX.tick();
      return true;
    }
    if (enter) {
      goTo(C.step + 1);
      return true;
    }
    return false;
  }
  if (arrow) {
    const n = LOOKS[C.cls].length;
    C.look = (C.look + arrow + n) % n;
    SFX.tick();
    return true;
  }
  if (enter) {
    begin();
    return true;
  }
  if (k === 'Backspace') {
    C.name = C.name.slice(0, -1);
    C.own = true;
    return true;
  }
  if (/^(\p{L}|[' -])$/u.test(k)) {
    // The first letter replaces a name that was only a suggestion.
    const c = nameable(k),
      n = ((C.own ? C.name : '') + c).trimStart();
    if (c && fits(n)) {
      C.name = n;
      C.own = true;
    } else SFX.no();
    return true;
  }
  return false;
}
