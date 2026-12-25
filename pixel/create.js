// The first screen of a new game: roll the dice, choose what they make, and give it a name and a face.
import { g, W, H, CR, DIM, GOLD, GREEN, OR, rect, text, tw, mid, right, wrap, panel, icon, flame, canvas, ui, inBox, button, wideButton, big, wash, touch } from './draw.js';
import { ABIL, KIT } from './rules.js';
import { ICON } from './art.js';
import { SFX } from './sound.js';
import { LOOKS, person } from './art-people.js';
import {
  ABILITIES, ABILITY_NAME, ABILITY_USE, RACES, CLASSES, traitsOf, adjusted, effectOf, rollAbilities, rollFor, lacks, qualifies, suits, makeMember, stats, nameFor, anybody,
} from './party.js';

const r = Math.random, BAD = '#ff9a7a', FAINT = '#857a92';
const STEPS = ['The dice', 'Race and class', 'Name and look'];
const X0 = 152, X1 = 474, WIDE = X1 - X0;
/** Everything chosen so far. `at` is when the dice were thrown, and `cls` is null until there are scores.
    `mine` is set once the player has picked the class: before that it is only a guess from the dice, and must not be shown as a choice. */
const blank = () => ({ step: 0, race: 'human', cls: null, mine: false, look: 0, name: '', own: false, ab: null, dice: null, at: 0, heard: 0, pick: null, swap: null, grim: false, spun: [] });
let C = blank(), last = null;
export function newCreate() { C = blank(); }

// ---------- dice
const PIPS = { 1: [[8, 8]], 2: [[4, 4], [12, 12]], 3: [[4, 4], [8, 8], [12, 12]], 4: [[4, 4], [12, 4], [4, 12], [12, 12]] };
PIPS[5] = [...PIPS[4], [8, 8]]; PIPS[6] = [...PIPS[4], [4, 8], [12, 8]];
const faces = {};
function face(n) {
  if (faces[n]) return faces[n];
  const c = canvas(18, 18), q = c.getContext('2d'), box = (x, y, w, h, col) => { q.fillStyle = col; q.fillRect(x, y, w, h); };
  box(1, 0, 16, 18, '#0c0912'); box(0, 1, 18, 16, '#0c0912'); box(1, 1, 16, 16, '#a89a7c'); box(1, 1, 15, 15, '#ece2c4'); box(2, 1, 13, 1, '#fffaea'); box(1, 2, 1, 13, '#fffaea');
  for (const [x, y] of PIPS[n]) { box(x - 1, y - 1, 3, 3, n === 6 ? '#9a2430' : '#2a2030'); box(x - 1, y - 1, 3, 1, n === 6 ? '#64141e' : '#0c0912'); }
  return faces[n] = c;
}
const FLY = 760, ROW = 250, GAP = 70, ALL = FLY + ROW * 5 + GAP * 3;
const lands = (row, i) => row * ROW + i * GAP + FLY;
const settled = () => C.dice && ui.now - C.at > ALL;
function throwDice(q) {
  SFX.magic();
  Object.assign(C, { ab: q.ab, dice: q.dice, at: ui.now, heard: 0, pick: null, swap: null, spun: Array.from({ length: 24 }, () => [r(), r()]) });
}
/** One die on its way from the right-hand edge to its place, bouncing lower each time. */
function drawDie(n, x, y, row, i, lost) {
  const t = ui.now - C.at - (lands(row, i) - FLY), p = t / FLY;
  if (p < 0) return;
  if (p >= 1) {
    if (lost) g.globalAlpha = Math.max(.28, 1 - (t - FLY - 160) / 260);
    g.drawImage(face(n), x, y); g.globalAlpha = 1; return;
  }
  const [a, b] = C.spun[row * 4 + i], left = 1 - p, X = x + left * (330 - i * 18), up = Math.abs(Math.sin(p * Math.PI * 2.5)) * left * (34 + 30 * a), Y = y + (b - .5) * 60 * left;
  rect(X + 3, Y + 16, 13, 3, '#000000', .35);
  g.save(); g.translate(Math.round(X + 9), Math.round(Y + 9 - up)); g.rotate((a > .5 ? 1 : -1) * left * (9 + 6 * b));
  g.drawImage(face(p > .86 ? n : 1 + Math.floor(ui.now / 55 + a * 6 + i) % 6), -9, -9); g.restore();
}
function hearDice() {
  if (!C.dice || C.heard >= 24) return;
  const t = ui.now - C.at; let n = 0;
  for (let row = 0; row < 6; row++) for (let i = 0; i < 4; i++) if (t >= lands(row, i) - FLY * .14) n++;
  if (n > C.heard) { SFX.tick(); C.heard = n; if (n === 24) SFX.heal(); }
}

// ---------- what the buttons do
const chosen = () => C.cls && qualifies(C.cls, C.race, C.ab);
const asMember = () => makeMember({ id: 'm1', name: C.name.trim() || 'Nobody', cls: C.cls, race: C.race, look: C.look, ab: C.ab });
function roll() {
  if (C.dice && !settled()) { C.at = ui.now - ALL - 400; return; }
  throwDice(rollAbilities(r));
  if (C.cls && !qualifies(C.cls, C.race, C.ab)) C.cls = null;
  if (!C.cls) C.mine = false;
  // Until a class is chosen, each roll shows whom it suits best, never with the same face twice running.
  if (!C.mine) {
    const was = C.cls, look = C.look; C.cls = suits(C.race, C.ab)[0] || null;
    if (C.cls) do C.look = Math.floor(r() * LOOKS[C.cls].length); while (C.cls === was && C.look === look && LOOKS[C.cls].length > 1);
  }
}
function goTo(n) {
  if (n === 1 && !settled()) return SFX.no();
  if (n === 2 && !chosen()) return SFX.no();
  if (n === 1 && !C.cls) setClass(suits(C.race, C.ab)[0] || 'fighter');
  if (n === 2) C.mine = true;
  if (n === 2 && !C.name) C.name = nameFor(C.race, r);
  C.step = n; C.pick = null; SFX.tick();
}
function setClass(cls) { if (C.cls !== cls) C.look = 0; C.cls = cls; }
function setRace(race) {
  C.race = race; if (!C.own) C.name = '';
  if (!RACES[race].classes.includes(C.cls)) setClass(suits(race, C.ab)[0] || 'fighter');
}
function fits(name) { return name.length <= 10 && tw(name) <= 47; }
function swap(a, b) {
  for (const o of [C.ab, C.dice]) [o[a], o[b]] = [o[b], o[a]];
  C.swap = { a, b, at: ui.now }; C.pick = null; SFX.magic();
  if (!C.mine || !qualifies(C.cls, C.race, C.ab)) { C.mine = false; setClass(suits(C.race, C.ab)[0] || null); }
}
/** Everything at once, for somebody who would rather play. */
function chooseForMe() {
  const q = anybody(r); throwDice(q); C.at = ui.now - ALL - 400; C.heard = 24;
  Object.assign(C, { cls: q.cls, race: q.race, look: q.look, name: q.name, own: false, mine: true, step: 2 }); SFX.heal();
}
function begin() {
  if (!chosen()) return SFX.no();
  if (!C.name.trim()) C.name = nameFor(C.race, r);
  const m = asMember(), grim = C.grim; SFX.bell(); C = blank(); last.start(m, grim);
}
const another = () => { let n; do n = nameFor(C.race, r); while (n === C.name); C.name = n; C.own = false; SFX.tick(); };
function askName() {
  if (!touch) return;
  const n = (prompt('What is the name?', C.name) || '').replace(/[^A-Za-z' -]/g, '').trim();
  let s = n; while (s && !fits(s)) s = s.slice(0, -1);
  if (s) { C.name = s; C.own = true; }
}

// ---------- the figure on the left
let arch = null;
/** A window on the abbey hill at night, drawn once. */
function scene() {
  if (arch) return arch;
  arch = canvas(132, 162); const q = arch.getContext('2d'), box = (x, y, w, h, c) => { q.fillStyle = c; q.fillRect(x, y, w, h); };
  box(0, 0, 132, 162, '#1c1728');
  for (let y = 0; y < 17; y++) for (let x = -1; x < 8; x++) box(x * 18 + (y % 2) * 9, y * 9, 17, 8, (x * 7 + y * 5) % 4 ? '#262036' : '#2c253e');
  const half = y => y < 40 ? Math.sqrt(Math.max(0, 1 - ((40 - y) / 40) ** 2)) * 42 : 42;
  for (let y = 2; y < 128; y++) { const h = Math.round(half(y)); box(66 - h - 4, y, h * 2 + 8, 1, '#4a4058'); }
  for (let y = 5; y < 128; y++) {
    const h = Math.round(half(y)), t = y / 128;
    box(66 - h, y, h * 2, 1, `rgb(${24 + 50 * t | 0},${22 + 24 * t | 0},${62 + 38 * t | 0})`);
  }
  for (let i = 0; i < 26; i++) { const x = 30 + (i * 37) % 72, y = 14 + (i * 23) % 60; if (Math.abs(x - 66) < half(y) - 3) box(x, y, 1, 1, i % 3 ? '#8a80b8' : '#f0e6d0'); }
  for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) if (x * x + y * y < 50 && (x + 4) ** 2 + (y + 2) ** 2 > 38) box(94 + x, 34 + y, 1, 1, '#f0e6d0');
  // The hill, and the abbey tower on it.
  for (let x = 24; x < 108; x++) { const y = Math.round(104 - 14 * Math.sin((x - 24) / 27) - 5 * Math.sin(x / 9)); box(x, y, 1, 128 - y, '#15101f'); }
  box(34, 70, 9, 34, '#15101f'); for (let i = 0; i < 6; i++) box(34 + i - (i > 4 ? 1 : 0), 69 - i, 9 - i * 2 > 0 ? 9 - i * 2 : 1, 1, '#15101f'); box(42, 82, 17, 16, '#15101f'); box(37, 74, 3, 5, '#a060f0');
  box(0, 128, 132, 34, '#2a2236');
  for (let y = 0; y < 5; y++) for (let x = -1; x < 6; x++) box(x * 28 + (y % 2) * 14, 129 + y * 7, 27, 6, (x + y) % 3 ? '#352c44' : '#3b324c');
  for (const x of [8, 119]) { box(x - 1, 96, 7, 2, '#a87428'); box(x + 1, 98, 3, 5, '#6c4a20'); box(x + 1, 86, 3, 10, '#ece2c4'); }
  return arch;
}
/** The two lines under the figure. A class guessed from the dice is never given as if it had been chosen. */
export function caption() {
  if (!C.cls || !C.step && !settled()) return ['Who will it be?', 'Race and class come next'];
  if (!C.step && !C.mine) return [`Suits a ${CLASSES[C.cls].name.toLowerCase()}`, 'Race and class come next'];
  if (C.step === 2 && C.name) return [C.name, `${RACES[C.race].name} ${CLASSES[C.cls].name.toLowerCase()}`];
  return [CLASSES[C.cls].name, C.mine ? RACES[C.race].name : `${touch ? 'Tap' : 'Click'} any class to change`];
}
/** Which of the faces of its class the figure has. */
export const shownLook = () => C.look;
function drawFigure() {
  panel(8, 34, 136, 166, '#5c4a46'); g.drawImage(scene(), 10, 36);
  const glow = .1 + .04 * Math.sin(ui.now / 420); g.fillStyle = '#ffb050';
  for (const x of [19, 130]) for (const k of [9, 15]) { g.globalAlpha = glow; g.beginPath(); g.arc(x, 117, k, 0, 7); g.fill(); }
  g.globalAlpha = 1; for (const x of [19, 130]) flame(g, x, 122, Math.floor(ui.now / 140 + x) % 2, 4);
  g.globalAlpha = .4; g.fillStyle = '#08060c'; g.beginPath(); g.ellipse(76, 186, 42, 7, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  const known = C.cls && (C.step || settled()), all = Object.keys(CLASSES), turn = Math.floor(ui.now / 1100);
  const who = known ? C : { cls: all[turn % 6], look: 0, race: 'human' }, S = person(who, { mode: known ? '' : 'dark' }), k = 5;
  // The weapon reaches further out than the body, so that the body stands in the middle and not the picture.
  g.drawImage(S, Math.round(76 - S.width * k / 2 + 5), 190 - S.height * k + (Math.floor(ui.now / 560) % 2), S.width * k, S.height * k);
  const [name, below] = caption(); if (known && (C.step || C.mine)) big(76, 205, name, OR); else mid(76, 209, name, OR); mid(76, 223, below, DIM);
}

// ---------- the three steps
const head = (y, s, c = CR) => text(X0, y, s, c);
function drawDice() {
  const wait = !C.dice, done = settled(), A = C.ab;
  hearDice();
  ABILITIES.forEach((k, row) => {
    const y = 36 + row * 28, h = 26, on = done && inBox({ x: X0, y, w: WIDE, h }), held = C.pick === k, sum = C.dice && ui.now - C.at > lands(row, 3) + 120;
    panel(X0, y, WIDE, h, held ? GOLD : on ? '#a88654' : '#3c3448', held ? '#3a2430' : on ? '#2a2036' : '#1a1524');
    text(X0 + 8, y + 5, ABILITY_NAME[k], held || on ? CR : '#d8ccc0'); text(X0 + 8, y + 15, ABILITY_USE[k], FAINT);
    for (let i = 0; i < 4; i++) { rect(X0 + 112 + i * 21, y + 4, 18, 18, '#0f0b16', .7); }
    if (sum) {
      const age = ui.now - C.at - lands(row, 3) - 120, v = A[k], c = v >= 17 ? GOLD : v >= 15 ? GREEN : v >= 8 ? CR : BAD;
      if (age < 220) rect(X0 + 201, y + 3, 32, 20, '#ffe9a0', .5 * (1 - age / 220));
      big(X0 + 217, y + 6, String(v), c); const e = effectOf(k, v); if (e) text(X0 + 240, y + 10, e, c);
    }
    if (done) button(X0, y, WIDE, h, () => { if (C.pick && C.pick !== k) swap(C.pick, k); else { C.pick = held ? null : k; SFX.tick(); } });
  });
  // The dice lie over every row, because they cross the lower ones on their way in.
  if (C.dice) ABILITIES.forEach((k, row) => {
    const D = C.dice[k], low = D.indexOf(Math.min(...D)); let y = 40 + row * 28;
    if (C.swap && (C.swap.a === k || C.swap.b === k)) { const p = Math.min(1, (ui.now - C.swap.at) / 240), o = ABILITIES.indexOf(C.swap.a === k ? C.swap.b : C.swap.a); y += (o - row) * 28 * (1 - p) ** 2; }
    D.forEach((n, i) => drawDie(n, X0 + 112 + i * 21, Math.round(y), row, i, i === low));
  });
  const m = X0 + WIDE / 2;
  if (wait) { mid(m, 209, 'Each score is four dice, without the lowest.', DIM); mid(m, 221, 'Roll as often as you like.', DIM); }
  else if (!done) mid(m, 214, `${touch ? 'Tap' : 'Click'} "Stop the dice" to see them all at once.`, FAINT);
  else {
    const L = suits(C.race, A).map(c => CLASSES[c].name.toLowerCase()), n = ABILITIES.reduce((s, k) => s + A[k], 0);
    const praise = n >= 84 ? 'Remarkable dice!' : n >= 77 ? 'Good dice.' : n >= 68 ? 'Fair dice.' : 'Poor dice.';
    const suit = `Good enough for ${L.length === Object.keys(CLASSES).length ? 'any class' : and(L)}.`, both = `${praise} ${suit}`;
    mid(m, 209, L.length ? tw(both) < WIDE - 6 ? both : suit : `${praise} They do not suit any class.`, L.length ? '#ffe9a0' : BAD);
    mid(m, 221, C.pick ? `${touch ? 'Tap' : 'Click'} another score to exchange it with ${ABILITY_NAME[C.pick]}.` : `To exchange two scores, ${touch ? 'tap' : 'click'} one and then the other.`, C.pick ? CR : DIM);
  }
  wideButton(X0, 238, 116, wait ? 'Roll the dice' : done ? 'Roll again' : 'Stop the dice', roll);
  if (wait && Math.floor(ui.now / 420) % 2) { rect(X0 + 1, 237, 114, 1, GOLD); rect(X0 + 1, 261, 114, 1, GOLD); }
  wideButton(X1 - 132, 238, 132, 'Choose race and class', () => goTo(1), !!done);
}
const and = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L.at(-1) : L[0];
function drawClass() {
  const A = adjusted(C.race, C.ab), races = Object.keys(RACES);
  races.forEach((k, i) => {
    const w = 52, x = X0 + i * 54, on = C.race === k, h = inBox({ x, y: 34, w, h: 17 });
    panel(x, 34, w, 17, on ? GOLD : h ? '#a88654' : '#5c4a46', on ? '#5a2430' : '#1a1524'); mid(x + w / 2, 39, RACES[k].name, on || h ? CR : DIM); button(x, 34, w, 17, () => { setRace(k); SFX.tick(); });
  });
  const over = races.find((k, i) => inBox({ x: X0 + i * 54, y: 34, w: 52, h: 17 })), shown = over || C.race;
  wrap(RACES[shown].blurb, WIDE - 4).forEach((l, i) => text(X0 + 2, 55 + i * 10, l, over && over !== C.race ? CR : '#c8bcc4'));
  let tx = X0 + 2; for (const [t, good] of traitsOf(shown)) { text(tx, 86, t, good ? GREEN : BAD); tx += tw(t) + 14; }
  Object.keys(CLASSES).forEach((k, i) => {
    const w = 106, h = 33, x = X0 + (i % 3) * 108, y = 98 + (i / 3 | 0) * 35, can = RACES[C.race].classes.includes(k), low = can ? lacks(k, C.race, C.ab) : [], ok = can && !low.length, on = C.cls === k, hot = inBox({ x, y, w, h });
    panel(x, y, w, h, on ? GOLD : hot ? '#a88654' : '#5c4a46', on ? '#5a2430' : hot ? '#2a2036' : '#1a1524');
    const S = person({ cls: k, look: on ? C.look : 0, race: can ? C.race : 'human' }, { mode: ok ? '' : 'dark' }); g.drawImage(S, x + 5, y + h - 3 - S.height);
    text(x + 30, y + 8, CLASSES[k].name, ok ? on || hot ? CR : '#d8ccc0' : DIM);
    const why = !can ? `No ${RACES[C.race].many}` : low.length ? 'Dice too low' : suits(C.race, C.ab)[0] === k ? 'Suits best' : '';
    text(x + 30, y + 19, why, ok ? GREEN : BAD);
    button(x, y, w, h, () => { if (!can) { SFX.no(); return; } setClass(k); C.mine = true; SFX.tick(); });
  });
  const c = CLASSES[C.cls], low = lacks(C.cls, C.race, C.ab); panel(X0, 169, WIDE, 65, low.length ? '#a04848' : '#5c4a46');
  if (low.length) {
    text(X0 + 8, 174, `This ${c.name.toLowerCase()} needs better dice`, BAD);
    wrap(`A ${c.name.toLowerCase()} must have ${and(low.map(([k, v]) => `${ABILITY_NAME[k]} ${v}`))}. These dice give ${and(low.map(([k]) => String(A[k])))}.`, WIDE - 16)
      .slice(0, 2).forEach((l, i) => text(X0 + 8, 186 + i * 10, l));
    wideButton(X0 + 208, 208, 106, 'Exchange scores', () => goTo(0));
    wideButton(X0 + 8, 208, 194, `Roll until it is a ${c.name.toLowerCase()}`, () => { const cls = C.cls; throwDice(rollFor(cls, C.race, r)); C.cls = cls; C.mine = true; C.step = 0; });
  } else {
    wrap(c.blurb, WIDE - 16).slice(0, 2).forEach((l, i) => text(X0 + 8, 174 + i * 10, l));
    const L = [...KIT[C.cls], ...(c.spells || []).slice(0, 3)]; let x = X0 + 8, about = '';
    for (const k of L) {
      const n = ABIL[k].n, w = 17 + tw(n), h = inBox({ x: x - 3, y: 193, w: w + 6, h: 17 }); if (h) about = ABIL[k].d.replaceAll('{name}', `the ${c.name.toLowerCase()}`);
      if (ICON[k]) icon(k, x, 195); text(x + 16, 198, n, h ? CR : OR); x += w + 8;
    }
    wrap(about || `${touch ? 'Tap' : 'Point at'} one of these to read about it.`, WIDE - 16).slice(0, 2).forEach((l, i) => text(X0 + 8, 212 + i * 10, l, about ? '#ffe9a0' : DIM));
  }
  wideButton(X0, 238, 70, 'Back', () => goTo(0)); wideButton(X1 - 132, 238, 132, 'Choose name and look', () => goTo(2), !low.length);
}
function drawLook() {
  const L = LOOKS[C.cls], w = Math.floor((WIDE - (L.length - 1) * 2) / L.length);
  L.forEach((l, i) => {
    const x = X0 + i * (w + 2), on = C.look === i, h = inBox({ x, y: 36, w, h: 60 }), S = person({ cls: C.cls, look: i, race: C.race });
    panel(x, 36, w, 60, on ? GOLD : h ? '#a88654' : '#5c4a46', on ? '#3a2430' : '#1a1524');
    g.drawImage(S, Math.round(x + w / 2 - S.width), 92 - S.height * 2, S.width * 2, S.height * 2); button(x, 36, w, 60, () => { C.look = i; SFX.tick(); });
  });
  mid(X0 + WIDE / 2, 101, L[C.look].name, DIM);
  const nx = X0 + 38; text(X0 + 2, 121, 'Name', DIM); panel(nx, 114, 150, 22, inBox({ x: nx, y: 114, w: 150, h: 22 }) ? GOLD : '#a88654', '#0f0b16'); text(nx + 8, 121, C.name, CR);
  if (Math.floor(ui.now / 450) % 2) rect(nx + 9 + (C.name ? tw(C.name) + 1 : 0), 120, 1, 9, GOLD);
  if (touch) button(nx, 114, 150, 22, askName); else if (!C.own) right(nx + 144, 121, 'Type your own', FAINT);
  wideButton(nx + 156, 114, X1 - nx - 156, 'Another name', another, true, 22);
  const m = asMember(), s = stats(m); panel(X0, 142, WIDE, 68, '#5c4a46');
  ABILITIES.forEach((k, i) => { const x = X0 + 10 + (i % 3) * 104, y = 149 + (i / 3 | 0) * 12, v = m.ab[k]; text(x, y, ABILITY_NAME[k], DIM); right(x + 88, y, v, v >= 17 ? GOLD : v >= 15 ? GREEN : v >= 8 ? CR : BAD); });
  rect(X0 + 8, 175, WIDE - 16, 1, '#3c3448');
  const row = [['Hit points', s.max], ['Armour class', s.ac], ['THAC0', s.thac0 - s.hit], ['Saves', s.sv + '%'], ['Squares a turn', s.mv]]; const room = ([n, v]) => Math.max(tw(n), 2 * tw(v));
  let x = X0 + 10; const free = (WIDE - 20 - row.reduce((n, q) => n + room(q), 0)) / (row.length - 1);
  for (const [n, v] of row) { const w = room([n, v]); mid(x + w / 2, 181, n, DIM); big(x + w / 2, 191, String(v), OR); x += w + free; }
  const h = inBox({ x: X0, y: 215, w: WIDE, h: 15 }); text(X0 + 2, 219, 'When everybody falls', h ? CR : DIM); right(X1 - 2, 219, C.grim ? 'The game is over' : 'Try again, or go home', h ? GOLD : OR);
  button(X0, 215, WIDE, 15, () => { C.grim = !C.grim; SFX.tick(); });
  wideButton(X0, 238, 70, 'Back', () => goTo(1)); if (Math.floor(ui.now / 420) % 2) rect(X1 - 118, 236, 120, 27, GOLD, .5); wideButton(X1 - 116, 238, 116, 'Begin', begin);
}

export function drawCreate(G) {
  last = G; wash();
  text(8, 6, 'Menu', inBox({ x: 4, y: 2, w: 40, h: 16 }) ? GOLD : '#7a6c80'); button(4, 2, 40, 16, G.menu); mid(98, 6, 'A new character', GOLD);
  let x = X0; STEPS.forEach((s, i) => {
    const n = `${i + 1}. ${s}`, w = tw(n), can = i < C.step, h = can && inBox({ x, y: 14, w, h: 16 }); text(x, 19, n, i === C.step ? GOLD : h ? CR : can ? DIM : FAINT);
    if (i === C.step) rect(x, 29, w, 1, GOLD); if (can) button(x, 14, w, 16, () => goTo(i)); x += w + 22;
  });
  drawFigure(); wideButton(14, 238, 124, 'Choose for me', chooseForMe);
  [drawDice, drawClass, drawLook][C.step]();
}

/** Keys for this screen. True if the key was used, so that M in a name does not turn off the sound. */
export function createKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  const k = e.key, enter = k === 'Enter', arrow = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[k];
  if (k === 'Escape') { if (!C.step) return false; goTo(C.step - 1); return true; }
  if (enter && e.repeat) return true;
  if (C.step === 0) {
    if (enter) { if (settled()) goTo(1); else roll(); return true; }
    if ((k === ' ' || k.toLowerCase() === 'r') && !e.repeat) { roll(); return true; }
    return k === ' ';
  }
  if (C.step === 1) {
    const L = RACES[C.race].classes;
    if (arrow) { setClass(L[(L.indexOf(C.cls) + arrow + L.length) % L.length]); SFX.tick(); return true; }
    if (enter) { goTo(2); return true; }
    return false;
  }
  if (arrow) { const n = LOOKS[C.cls].length; C.look = (C.look + arrow + n) % n; SFX.tick(); return true; }
  if (enter) { begin(); return true; }
  if (k === 'Backspace') { C.name = C.name.slice(0, -1); C.own = true; return true; }
  if (/^[A-Za-z' -]$/.test(k)) {
    // The first letter replaces a name that was only a suggestion.
    const n = ((C.own ? C.name : '') + k).trimStart(); if (fits(n)) { C.name = n; C.own = true; } else SFX.no();
    return true;
  }
  return false;
}
