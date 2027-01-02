// The making of a character: everything on one page, laid out like the same page of the 3D version (`p_create` in src/ui.js). The choices are on the left, and
// the figure stands on a stone on the right. Whatever is chosen, the scores always allow it, so that "Begin" can be pressed at any time.
import {
  g,
  CR,
  DIM,
  GOLD,
  GREEN,
  OR,
  H,
  W,
  rect,
  text,
  tw,
  mid,
  right,
  wrap,
  icon,
  enlarged,
  ui,
  inBox,
  button,
  big,
  touch,
  menuButton,
  cursorAt,
} from './draw.js';
import { KIT, nameOf, about as words, rng } from './rules.js';
import { PAIRS } from './classes.js';
import { armsOf } from './weapons.js';
import { ICON } from './icons.js';
import { extrasOpen, drawExtras, extrasKey, newExtras, chosenExtras } from './extras.js';
import { drawSetup, openSetup, setupKey, setupOpen } from './setup.js';
import { blink, motion } from './motion.js';
import { nameable } from './letters.js';
import { cap } from './keys.js';
import { newSeed } from './chance.js';
import { SFX } from './sound.js';
import { TREE, TALENTS, named } from './talents.js';
import { opt } from './screens.js';
import { drawDie as drawSolid, pictureOf } from './die.js';
import { LOOKS, TINTS, person, tintOf } from './art-people.js';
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
  rollFor,
  lacks,
  qualifies,
  makeMember,
  stats,
  nameFor,
  sexOfName,
  anybody,
} from './party.js';

const r = rng(newSeed()),
  BAD = '#ff9a7a',
  FAINT = '#948aa2';
/** The colours of the 3D version: bronze on nearly black. */
const LINE = '#3a302c',
  BRONZE = '#d3a662',
  LABEL = '#d8aa68',
  DARK = '#171315',
  LIT = '#3b2f20',
  HOT = '#2b231b';
/** The form is from X0 to X1, with what each row is called in front of XC. The figure has the rest. */
const X0 = 4,
  X1 = 352,
  XC = 82,
  FX = 360,
  FW = 116,
  FM = FX + FW / 2;
/** What a row of the form is called stands beside it, at this height. */
const Y = { name: 20, race: 37, sex: 54, cls: 71, info: 101, ab: 184, tint: 238 };
const INFO = 80;

/** Everything chosen so far. `at` is when the dice were thrown and `still` when they came to rest. `kept` is set once the player has thrown or exchanged the dice, which then stay for every class that they allow. `about` is what the panel in the middle describes, and `say` a line about what has just happened. */
const blank = () => ({
  race: 'human',
  sex: null,
  cls: 'fighter',
  pairs: false,
  look: 0,
  hair: 'dark brown',
  cloth: null,
  name: '',
  own: false,
  ab: null,
  dice: null,
  at: 0,
  heard: 0,
  still: 0,
  pick: null,
  swap: null,
  kept: false,
  spun: [],
  about: 'cls',
  say: null,
});
let C = blank(),
  last = null;
/** When the page came up, or when a key that was still meant for the story was last pressed. */
let hurried = null;
/** How long after that such a key still belongs to the story. */
const HURRY = 1000;
export function newCreate() {
  C = blank();
  hurried = null;
  openSetup(false);
  newExtras();
}

// ---------- dice, as red as in the 3D version
const RED = '#a02c22',
  SMALL = 5.4;
const FLY = 620,
  EACH = 90,
  GAP = 40,
  ALL = FLY + EACH * 5 + GAP * 3;
const lands = (i, j) => i * EACH + j * GAP + FLY;
/** How long the dice of a score lie there to be read, before their sum takes their place. */
const LIE = 1240;
/** They count as thrown until the last sum is there, and "Stop" skips the rest of it. */
const settled = () => C.dice && ui.now - C.at > ALL + LIE;
const FALLEN = ALL + LIE + 400;
function throwDice(q) {
  SFX.dice();
  Object.assign(C, {
    ab: q.ab,
    dice: q.dice,
    at: motion.on ? ui.now : ui.now - FALLEN,
    still: ui.now + (motion.on ? ALL + LIE : 0),
    heard: motion.on ? 0 : 25,
    pick: null,
    swap: null,
    spun: Array.from({ length: 24 }, () => [r(), r()]),
  });
}
function hearDice() {
  if (C.heard > 24) return;
  const t = ui.now - C.at;
  let n = 0;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if (t >= lands(i, j) - FLY * 0.14) n++;
  if (n > C.heard) {
    SFX.clack(0.6);
    C.heard = n;
  }
  // The chime belongs to the last sum.
  if (shown(5)) {
    SFX.heal();
    C.heard = 25;
  }
}
/** One of the four dice of a score, dropping into its box and bouncing lower each time. */
function fallingDie(n, x, y, i, j) {
  const t = ui.now - C.at - (lands(i, j) - FLY),
    p = Math.min(1, t / FLY);
  if (p < 0) return;
  const [a, b] = C.spun[i * 4 + j],
    left = 1 - p,
    up = Math.abs(Math.cos(p * Math.PI * 2.5)) * left * (60 + 40 * a);
  drawSolid(x + left * (b - 0.5) * 30, y - up, SMALL, n, left ** 2 * (0.8 + 0.4 * b), RED, 6);
}

// ---------- what the buttons do
/** The character as it would begin. */
export const made = () =>
  makeMember({
    id: 'm1',
    name: C.name.trim() || 'Nobody',
    cls: C.cls,
    race: C.race,
    look: C.look,
    sex: C.sex,
    hair: C.hair,
    cloth: C.cloth,
    ab: C.ab,
  });
/** How long after the dice have settled a click still counts as one that was meant to stop them. */
const PAUSE = 500;
const say = (t, bad = true) => (C.say = { t, bad, at: ui.now });
function roll() {
  if (!settled()) {
    C.at = ui.now - FALLEN;
    C.still = ui.now;
    return;
  }
  if (ui.now - C.still < PAUSE) return;
  C.say = null;
  C.kept = true;
  throwDice(rollFor(C.cls, C.race, r));
}
const and = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L.at(-1) : L[0]);
const an = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s,
  lower = k => CLASSES[k].name.toLowerCase(),
  first = s => s[0].toUpperCase() + s.slice(1);
/** The first of two texts if there is room for it beside "Roll again". */
const short = (a, b) => (tw(a) < X1 - 62 - 60 ? a : b);
const needs = (k, L) => `${an(lower(k))} needs ${and(L.map(([a, v]) => `${ABILITY_NAME[a]} ${v}`))}.`;
/** New dice, but only if the ones that lie there do not allow what was chosen. */
function allow() {
  const L = lacks(C.cls, C.race, C.ab);
  if (!L.length) return;
  throwDice(rollFor(C.cls, C.race, r));
  say(short(`Rolled again: ${needs(C.cls, L)}`, `Rolled again: the scores were too low.`), false);
}
function setClass(k) {
  const other = C.cls !== k;
  if (other) C.look = 0;
  C.cls = k;
  C.about = 'cls';
  C.say = null;
  // Nobody has asked for the dice that lie there, so they give way to some that suit the class.
  if (other && !C.kept) throwDice(rollFor(k, C.race, r));
  else allow();
  SFX.tick();
}
function setRace(k) {
  C.race = k;
  C.about = 'race';
  C.say = null;
  if (!C.own) C.name = nameFor(k, r, [], C.sex);
  if (!RACES[k].classes.some(c => PAIRS.includes(c))) C.pairs = false;
  if (!RACES[k].classes.includes(C.cls)) {
    C.cls = 'fighter';
    C.look = 0;
  }
  allow();
  SFX.tick();
}
/** Another picture and, unless the player has typed one, another name. Nothing else depends on it. */
function setSex(k) {
  SFX.tick();
  if (C.sex === k) return;
  C.sex = k;
  if (!C.own) C.name = nameFor(C.race, r, [], k);
}
function touchScore(k) {
  if (!settled()) return;
  if (!C.pick || C.pick === k) {
    C.pick = C.pick ? null : k;
    SFX.tick();
    return;
  }
  const a = C.pick,
    ab = { ...C.ab, [a]: C.ab[k], [k]: C.ab[a] };
  C.pick = null;
  if (!qualifies(C.cls, C.race, ab)) {
    say(short(first(needs(C.cls, lacks(C.cls, C.race, ab))), `Then the scores are too low for ${an(lower(C.cls))}.`));
    return SFX.no();
  }
  C.ab = ab;
  [C.dice[a], C.dice[k]] = [C.dice[k], C.dice[a]];
  C.kept = true;
  C.swap = { a, b: k, at: ui.now };
  C.say = null;
  SFX.magic();
}
const anyOf = L => L[Math.floor(r() * L.length)][0];
/** Everything at once, for somebody who would rather play. A name that was typed stays. */
function chooseForMe() {
  const q = anybody(r);
  Object.assign(C, { cls: q.cls, race: q.race, sex: q.sex, look: q.look, pairs: PAIRS.includes(q.cls), about: 'cls', say: null });
  Object.assign(C, { hair: anyOf(TINTS.hair), cloth: anyOf(TINTS.cloth) });
  if (!C.own) C.name = q.name;
  C.kept = false;
  throwDice(q);
}
/** The character is done, and the choices for the game come next. */
function begin() {
  if (!C.name.trim()) C.name = nameFor(C.race, r, [], C.sex);
  openSetup(true);
  SFX.tick();
}
function start() {
  const m = made();
  SFX.bell();
  C = blank();
  openSetup(false);
  last.start(m, opt.grim, chosenExtras());
}
function another() {
  const was = C.name;
  do C.name = nameFor(C.race, r, [], C.sex);
  while (C.name === was);
  C.own = false;
  SFX.tick();
}
/** Longer names are cut short only on the small cards of a fight. */
export const fits = name => name.length <= 14 && tw(name) <= 76;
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
function turnLook(d) {
  const n = LOOKS[C.cls].length;
  C.look = (C.look + d + n) % n;
  SFX.tick();
}

// ---------- the pieces of the page
/** A box as the 3D version has them: dark with a thin edge, and bronze when it is chosen. */
function box(x, y, w, h, { on = false, hot = false, edge = null, bg = null } = {}) {
  rect(x, y, w, h, on || hot ? BRONZE : edge || LINE);
  rect(x + 1, y + 1, w - 2, h - 2, bg || (on ? LIT : hot ? HOT : DARK));
}
/** A button with words on it. Returns whether the pointer is over it. */
function key(x, y, w, h, s, f, { on = false, live = true, main = false } = {}) {
  const over = inBox({ x, y, w, h }),
    hot = live && over;
  if (main) {
    box(x, y, w, h, { bg: hot ? '#eac07c' : BRONZE, edge: '#eac07c', hot });
    mid(x + w / 2, y + (h >> 1) - 3, s, '#1b120a', false);
  } else {
    box(x, y, w, h, { on, hot });
    // Rounded down, so that the last letter never lies on the edge of a narrow button.
    text(Math.floor(x + (w - tw(s)) / 2), y + (h >> 1) - 3, s, !live ? FAINT : on || hot ? '#f6e3bd' : CR);
  }
  if (f) {
    button(x, y, w, h, f);
    ui.hot.at(-1).s = s;
  }
  return over;
}
/** A row of buttons, going on below when it is full. Each is { k, n, on, live, f }. Returns the one that is pointed at. */
function row(L, x, y, { h = 13, pad = 8, gap = 2 } = {}) {
  const x0 = x;
  let seen = null;
  for (const o of L) {
    const w = tw(o.n) + pad;
    if (x + w > X1) {
      x = x0;
      y += h + 1;
    }
    if (key(x, y, w, h, o.n, o.f, o)) seen = o.k;
    x += w + gap;
  }
  return seen;
}
const label = (y, s, h = 13) => {
  rect(X0, y - 2, X1 - X0, 1, LINE);
  text(X0 + 2, y + (h >> 1) - 3, s, LABEL);
};

/** What the numbers of a character mean, for somebody who has never seen them. */
const MEANS = {
  hp: 'Hit points: how much harm somebody can take before they fall.',
  ac: 'Armour class: how hard somebody is to hit. Lower is better.',
  hit: 'Hit number: how well somebody hits. Lower is better.',
  sv: 'Saves: the chance to shrug off a spell, a trap or a paralysing touch.',
  mv: 'Moves: how many squares somebody can walk in one turn.',
};
const TX = X0 + 7,
  IN = X1 - X0 - 14;
function aboutRace(k) {
  const R = RACES[k],
    y = Y.info + 5;
  text(TX, y, R.name, OR);
  let x = X1 - 7;
  for (const [t, good] of traitsOf(k).toReversed()) {
    right(x, y, t, good ? GREEN : BAD);
    x -= tw(t) + 9;
  }
  const L = wrap(R.blurb, IN);
  L.forEach((l, i) => text(TX, y + 13 + i * 10, l));
  wrap(R.play, IN).forEach((l, i) => text(TX, y + 16 + (L.length + i) * 10, l, '#ffe9a0'));
}
function aboutClass(k) {
  const c = CLASSES[k],
    y0 = Y.info + 5,
    name = lower(k),
    open = RACES[C.race].classes.includes(k),
    s = k === C.cls ? stats(made()) : { dmg: 0, arc: 0 };
  let told = '';
  text(TX, y0, c.name, OR);
  if (!open) {
    right(X1 - 7, y0, `${first(an(RACES[C.race].name.toLowerCase()))} cannot be ${an(name)}`, BAD);
  } else {
    const high = [k => ABILITY_NAME[k], k => ABILITY_NAME[k].slice(0, 3)].map(f => `Best with high ${and(c.prime.map(f))}`);
    right(X1 - 7, y0, high.find(s => tw(s) + tw(c.name) < IN - 12) || high[1], DIM);
  }
  // What it can do from the start, and after that the two best things that it can learn.
  let x = TX,
    can = [...KIT[k], ...(c.spells || [])],
    // Whoever can do a lot needs three rows, which then stand closer.
    gap = can.length > 4 ? 12 : 14,
    y = y0 + (gap === 12 ? 39 : 43);
  const entry = (k, n, d, pic, colour) => {
    const w = (pic ? 16 : 0) + tw(n);
    if (x + w > X1 - 5) {
      x = TX;
      y += gap;
    }
    const h = inBox({ x: x - 2, y, w: w + 4, h: 12 });
    if (h) told = d.replaceAll('{name}', `the ${name}`);
    if (pic) icon(k, x, y);
    text(x + (pic ? 16 : 0), y + 3, n, h ? CR : colour);
    x += w + 8;
  };
  const hand = { name: '{name}', cls: k, arms: armsOf(k), plus: s.dmg, arc: s.arc };
  for (const a of can) entry(a, nameOf(hand, a), words(hand, a), !!ICON[a], OR);
  const later = TREE[k][2],
    n = later.reduce((n, t) => n + tw(TALENTS[t].n) + 8, tw('Later:') + 6);
  if (y < y0 + 60) {
    if (x + n > X1 - 5) {
      x = TX;
      // These have no pictures, so a third row can stand closer, clear of the edge below.
      y += y > y0 + 50 ? gap - 2 : gap;
    }
    text(x, y + 3, 'Later:', DIM);
    x += tw('Later:') + 6;
    for (const t of later) {
      if (x + tw(TALENTS[t].n) > X1 - 5) break;
      entry(t, TALENTS[t].n, named(TALENTS[t].d, `the ${name}`), false, '#d8b0ff');
    }
  }
  wrap(told ? first(told) : c.about, IN)
    .slice(0, 3)
    .forEach((l, i) => text(TX, y0 + 12 + i * 10, l, told ? '#ffe9a0' : CR));
}
/** A score with the four dice that it was made of. */
function aboutScore(k) {
  const y = Y.info + 5,
    A = adjusted(C.race, C.ab),
    d = A[k] - C.ab[k],
    D = C.dice[k],
    low = D.indexOf(Math.min(...D)),
    e = effectOf(k, A[k]);
  text(TX, y, `${ABILITY_NAME[k]} ${A[k]}`, OR);
  if (e) right(X1 - 7, y, e, A[k] > 10 ? GREEN : BAD);
  text(TX, y + 13, `${ABILITY_USE[k]}.`);
  D.forEach((n, i) => {
    g.globalAlpha = i === low ? 0.35 : 1;
    g.drawImage(pictureOf(n, 6, 28, 12, RED), TX - 4 + i * 26, y + 26);
    g.globalAlpha = 1;
  });
  text(TX + 108, y + 31, `= ${C.ab[k]}, without the lowest die`, DIM);
  if (d) text(TX + 108, y + 42, `${d > 0 ? '+' : '-'}${Math.abs(d)} because of the race`, d > 0 ? GREEN : BAD);
  text(
    TX,
    y + 60,
    C.pick && C.pick !== k ? `Exchange it with ${ABILITY_NAME[C.pick]}.` : 'To exchange two scores, choose one and then the other.',
    DIM,
  );
}
/** The boxes of the six scores, as wide as their words need, as [x, w]. */
let boxes = null;
function scoreBoxes() {
  if (boxes) return boxes;
  const names = ABILITIES.map(k => tw(ABILITY_NAME[k])),
    room = (X1 - X0 - 10 - names.reduce((a, b) => a + b, 0)) / 6;
  let x = X0;
  return (boxes = names.map((n, i) => {
    const w = i === 5 ? X1 - x : Math.round(n + room),
      b = [x, w];
    x += w + 2;
    return b;
  }));
}
/** How high the boxes of the scores are. */
const HIGH = 34;
/** Returns the score that is pointed at. */
function drawScores() {
  hearDice();
  const y = Y.ab,
    done = settled(),
    A = adjusted(C.race, C.ab),
    total = ABILITIES.reduce((n, k) => n + C.ab[k], 0),
    news = C.say && ui.now - C.say.at < 7000 ? C.say : null;
  label(y, 'Abilities', 12);
  text(
    56,
    y + 3,
    news
      ? news.t
      : C.pick
        ? `Choose what to exchange with ${ABILITY_NAME[C.pick]}.`
        : `Best three of four dice.${done ? ` The total is ${total}.` : ''}`,
    news ? (news.bad ? BAD : '#ffe9a0') : C.pick ? CR : DIM,
  );
  key(X1 - 62, y, 62, 12, done ? 'Roll again' : 'Stop', roll);
  let seen = null;
  ABILITIES.forEach((k, i) => {
    const [x, w] = scoreBoxes()[i],
      b = { x, y: y + 14, w, h: HIGH },
      hot = done && inBox(b),
      m = x + w / 2,
      v = A[k];
    box(x, b.y, w, b.h, { on: C.pick === k, hot, edge: CLASSES[C.cls].prime.includes(k) ? BRONZE : LINE });
    if (hot) seen = k;
    mid(m, y + 37, ABILITY_NAME[k], hot || C.pick === k ? CR : DIM);
    if (shown(i)) {
      if (motion.on && C.swap && [C.swap.a, C.swap.b].includes(k) && ui.now - C.swap.at < 300) rect(x + 1, y + 15, w - 2, 19, GOLD, 0.3);
      big(m, y + 17, String(v), v >= 17 ? GOLD : v >= 15 ? GREEN : v >= 8 ? '#f6ead2' : BAD);
    }
    if (done) button(x, b.y, w, b.h, () => touchScore(k));
  });
  return seen;
}
/** Whether the dice of a score have lain long enough to be read, and give way to their sum. */
const shown = i => ui.now - C.at > lands(i, 3) + LIE;
/** They fall over everything else, because they come from above. */
function drawDice() {
  ABILITIES.forEach((k, i) => {
    if (shown(i)) return;
    const [x, w] = scoreBoxes()[i];
    C.dice[k].forEach((n, j) => fallingDie(n, x + w / 2 + (j - 1.5) * Math.min(11.5, (w - 4) / 4), Y.ab + 24, i, j));
  });
}

/** Two rows of colours, hair above cloth. */
function drawTints() {
  label(Y.tint, 'Hair and cloth', 20);
  ['hair', 'cloth'].forEach((kind, j) => {
    const now = tintOf(C, kind);
    let x = XC;
    for (const [name, c] of TINTS[kind]) {
      const b = { x, y: Y.tint + j * 10, w: 18, h: 10 },
        on = name === now,
        hot = inBox(b);
      rect(x, b.y, 17, 9, on ? GOLD : hot ? CR : '#0a080e');
      rect(x + 1, b.y + 1, 15, 7, '#0a080e');
      rect(x + (on ? 2 : 1), b.y + (on ? 2 : 1), on ? 13 : 15, on ? 5 : 7, '#' + c);
      if (hot) text(XC + 146, Y.tint + 6, `${first(kind)}: ${name}`, CR);
      button(b.x, b.y, b.w, b.h, () => {
        C[kind] = name;
        SFX.tick();
      });
      ui.hot.at(-1).s = `${first(kind)}: ${name}`;
      x += 20;
    }
  });
}

// ---------- the figure on the right
const STONE = 131;
/** How thick the stone is, and its side from left to right, as the light falls on it. */
const THICK = 11,
  SIDE = ['#6c564a', '#7a6254', '#705a4d', '#625045', '#54443b', '#473932', '#3a2f2a', '#2f2622'];
/** A round slab of stone, lit from the upper left, with the figure on it. */
function drawStone(y) {
  const R = 54,
    r = 13;
  // The side goes straight down from the front half of the edge, to an edge of the same shape.
  for (let x = -R; x < R; x++) {
    const low = y + Math.round(r * Math.sqrt(1 - ((x + 0.5) / R) ** 2));
    rect(FM + x, y, 1, low - y + THICK, SIDE[Math.floor(((x + R) / (R * 2)) * SIDE.length)]);
    rect(FM + x, low + THICK - 1, 1, 1, '#241812');
  }
  for (let j = -r; j <= r; j++) {
    const w = Math.round(R * Math.sqrt(1 - (j / (r + 0.5)) ** 2));
    rect(FM - w, y + j, w * 2, 1, j < -4 ? '#8a7060' : j < 5 ? '#806656' : '#765c4c');
    rect(FM - w, y + j, Math.round(w * 0.7), 1, j < -4 ? '#9a7e6a' : j < 5 ? '#907460' : '#846856');
    if (j > 0) rect(FM - w, y + j, 2, 1, '#b8967c');
  }
  // Marks of the chisel. They are always in the same places.
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      q = 0.25 + ((i * 37) % 60) / 90;
    rect(FM + Math.cos(a) * R * q, y + Math.sin(a) * r * q, 2 + (i % 3), 1, i % 2 ? '#6a5244' : '#a48872');
  }
  for (let j = -4; j <= 4; j++) {
    const w = Math.round(30 * Math.sqrt(1 - (j / 4.5) ** 2));
    rect(FM - w + 10, y + j, w * 2, 1, '#1c1210', 0.35);
  }
}
/** Returns the number that is pointed at, as a name in MEANS. */
function drawFigure() {
  drawStone(STONE);
  const S = person(C);
  enlarged(S, Math.round(FM - S.width * 1.5), STONE + 5 - S.height * 3, 3);
  mid(FM, 161, C.name || 'Nobody yet', C.name ? OR : DIM);
  mid(FM, 171, kindOf(), DIM);
  const n = LOOKS[C.cls].length;
  key(FX, 181, 16, 13, '<', () => turnLook(-1));
  key(FX + FW - 16, 181, 16, 13, '>', () => turnLook(1));
  mid(FM, 184, `Look ${C.look + 1} of ${n}`, CR);
  const s = stats(made());
  let seen = null;
  [
    ['hp', 'Hit points', s.max],
    ['ac', 'Armour class', s.ac],
    ['hit', 'Hit number', s.thac0 - s.hit],
    ['sv', 'Saves', s.sv + '%'],
    ['mv', 'Squares a turn', s.mv],
  ].forEach(([k, n, v], i) => {
    const y = 199 + i * 10,
      hot = inBox({ x: FX, y: y - 1, w: FW, h: 10 });
    if (hot) seen = k;
    text(FX + 4, y, n, hot ? CR : DIM);
    if (shown(5)) right(FX + FW - 4, y, v, OR);
  });
  return seen;
}
const kindOf = () => `${RACES[C.race].name} ${lower(C.cls)}`;
/** The two lines under the figure, and its class, for the tests. */
export const caption = () => [C.name, kindOf()],
  shownClass = () => C.cls;

// ---------- the page
/** Pairs of classes with the short names first, so that as many as possible stand in a row. */
const byWidth = [...PAIRS].sort((a, b) => tw(CLASSES[a].name) - tw(CLASSES[b].name));
export function drawCreate(G) {
  last = G;
  if (extrasOpen()) {
    drawExtras();
    return;
  }
  if (setupOpen()) {
    drawSetup(G.book || [], start);
    return;
  }
  hurried ??= ui.now;
  if (!C.ab) {
    throwDice(rollFor(C.cls, C.race, r));
    C.name ||= nameFor(C.race, r);
    C.sex ||= sexOfName(C.name);
  }
  rect(0, 0, W, H, '#08070a');
  for (let i = 0; i < 34; i++) rect((i * 97 + 31) % W, (i * 53 + 17) % 110, 1, 1, '#c8b8a0', 0.12 + (i % 5) * 0.08);
  rect(X0 - 2, 0, X1 - X0 + 4, H, '#0f0d0f');
  menuButton(G.menu);
  mid(164, 6, 'Who answered the fifth letter?', '#f0e0c0');
  key(X1 - 78, 3, 78, 14, 'Choose for me', chooseForMe);

  label(Y.name, 'Name');
  const nb = { x: XC, y: Y.name, w: 150, h: 13 };
  box(nb.x, nb.y, nb.w, nb.h, { hot: inBox(nb), bg: '#0c0a0c' });
  text(XC + 5, Y.name + 3, C.name, CR);
  if (blink(ui.now, 450)) rect(XC + 6 + (C.name ? tw(C.name) + 1 : 0), Y.name + 2, 1, 9, GOLD);
  if (touch) button(nb.x, nb.y, nb.w, nb.h, askName);
  else if (!C.own) right(XC + 146, Y.name + 3, 'Type your own', FAINT);
  key(XC + 154, Y.name, 76, 13, 'Another name', another);

  label(Y.race, 'Race');
  const race = row(
    Object.keys(RACES).map(k => ({ k, n: RACES[k].name, on: C.race === k, f: () => setRace(k) })),
    XC,
    Y.race,
  );
  label(Y.sex, 'Sex');
  row(
    [
      ['m', 'Male'],
      ['f', 'Female'],
    ].map(([k, n]) => ({ k, n, on: C.sex === k, f: () => setSex(k) })),
    XC,
    Y.sex,
  );
  label(Y.cls, 'Class');
  const mine = RACES[C.race].classes,
    two = PAIRS.some(k => mine.includes(k));
  if (
    key(
      X0,
      Y.cls + 14,
      68,
      13,
      C.pairs ? 'Single class' : 'Multi-class',
      two || C.pairs ? () => ((C.pairs = !C.pairs), SFX.tick()) : null,
      {
        live: two,
      },
    ) &&
    !two
  )
    text(XC, Y.cls + 17, `${first(RACES[C.race].many)} can only have one class.`, BAD);
  else if (!C.pairs)
    text(XC, Y.cls + 17, C.cls === 'fighter' ? 'A fighter suits a first game.' : PAIRS.includes(C.cls) ? CLASSES[C.cls].name : '', DIM);
  const cls = row(
    (C.pairs ? byWidth.filter(k => mine.includes(k)) : SINGLE).map(k => ({
      k,
      n: CLASSES[k].name,
      on: C.cls === k,
      live: mine.includes(k),
      f: mine.includes(k) ? () => setClass(k) : null,
    })),
    XC,
    Y.cls,
    C.pairs ? { pad: 4, gap: 1 } : { pad: 10 },
  );

  // The panel in the middle has to be drawn after everything that it may have to describe.
  const score = drawScores();
  drawTints();
  const number = drawFigure();
  box(X0, Y.info, X1 - X0, INFO, { bg: '#141014' });
  const kind = race ? 'race' : cls ? 'cls' : C.about;
  if (number) wrap(MEANS[number], IN).forEach((l, i) => text(TX, Y.info + 5 + i * 10, l, '#ffe9a0'));
  else if (score) aboutScore(score);
  else if (kind === 'race') aboutRace(race || C.race);
  else aboutClass(cls || C.cls);
  key(FX, 251, 36, 16, 'Back', () => G.toTitle?.());
  key(FX + 40, 251, FW - 40, 16, 'Begin', begin, { main: true });
  cursorAt();
  drawDice();
}

/** Whether what is typed now goes into the name. */
export const naming = () => !extrasOpen() && !setupOpen();
/** Keys for this screen. True if the key was used, so that M in a name does not turn off the sound. */
export function createKey(e) {
  if (extrasOpen()) return extrasKey(e);
  if (setupOpen()) return setupKey(e, start);
  const k = e.key;
  if (k === 'Enter') {
    // Whoever hurries through the story with this key must not begin with somebody they have never seen.
    if (!e.repeat && settled() && ui.now - C.still > PAUSE) begin();
    return true;
  }
  if (k === 'Backspace') {
    C.name = C.name.slice(0, -1);
    C.own = true;
    return true;
  }
  if (/^(\p{L}|[' -])$/u.test(k)) {
    // Whoever hurried through the story with this key has not begun to type a name.
    if (!C.own && [' ', cap('F').toLowerCase()].includes(k.toLowerCase()) && ui.now - (hurried ?? ui.now) < HURRY) {
      hurried = ui.now;
      return true;
    }
    // The first letter replaces a name that was only a suggestion.
    const c = nameable(k),
      n = ((C.own ? C.name : '') + c).trimStart();
    if (c && fits(n) && (n || C.own)) {
      C.name = n;
      C.own = true;
    } else SFX.no();
    return true;
  }
  return false;
}
