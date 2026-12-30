// Two screens that open over the halls: what the thief has found, and a lock that is worked by hand.
import { motion, pulse } from './motion.js';
import * as Thief from './thief.js';
import { TOP, nextGuess, bonusOf, score } from './locks.js';
import { TRAPS, trapKind } from './traps.js';
import { behind, front, thrown, quake, blow, COMES, HITS, WORDS } from './sprung.js';
import { drawResult } from './die.js';
import { bust, figure, stand, drawParty, isRolling, beforeRoll, showRoll, endRoll, drawRolling } from './talk.js';
import {
  W,
  CR,
  DIM,
  GOLD,
  OR,
  GREEN,
  rect,
  text,
  tw,
  mid,
  wrap,
  panel,
  enlarged,
  ui,
  inBox,
  button,
  wideButton,
  big,
  wash,
  touch,
  uses,
  keyed,
  withKey as by,
  digit,
  g,
  sprite,
  palOf,
  menuButton,
} from './draw.js';
import { SFX } from './sound.js';
import { behold, drawSight, lidAfter } from './walk.js';
import { lockKey } from './music.js';
import { large, zoomed } from './large.js';
import { readOut } from './voice.js';
import { cap } from './keys.js';
import { CLICK } from './cunning.js';
import { catches, boltAt } from './tumblers.js';
import { areaOf } from './dungeon.js';
import { drawDoor } from './hidden.js';
import { leaderOf } from './classes.js';

const top = (G, s, sub, c = DIM) => {
  mid(W / 2, 10, s, GOLD);
  if (sub) mid(W / 2, 22, sub, c);
  menuButton(() => G.menu());
};
/** Somebody of the party, twice their size, with their feet on the point. */
const stands = (m, x, y) => {
  const F = figure(m);
  enlarged(F, Math.round(x - F.width), y - F.height * 2 + 2, 2);
};
/** The words of an outcome in a frame, and the way back to the halls. */
function outcome(G, y, h) {
  const T = G.S.talk;
  panel(70, y, 340, h, T.ok ? '#6a9a58' : '#a04848', '#17121f');
  const L = wrap(T.said, 316).slice(0, (h / 11) | 0);
  L.forEach((l, i) => text(82, y + (h - L.length * 11) / 2 + 2 + i * 11, l, T.ok ? '#d8f0c8' : '#ffc0b0'));
  wideButton(W / 2 - 60, 200, 120, keyed('Go on'), () => close(G), true, 22);
}
function close(G) {
  SFX.tick();
  dials.sure = false;
  G.act(Thief.leaveIt);
  G.halls();
}

// ---------- the moment of finding it
/** How long the party looks at a find in the halls before its screen opens. */
export const LOOKS = 2600;
/** The find that is being looked at, and since when. It is not saved, so a game that is loaded goes on with the screen. */
let seeing = { T: null, from: 0, over: true };
/** Something has just been found in the halls: everybody turns to it. */
export function spotted(G) {
  const T = G.S.talk,
    t = Thief.subject(G.S);
  seeing = { T, from: ui.now, over: false };
  behold(t, () => G.halls());
}
const lookingOn = T => seeing.T === T && ui.now - seeing.from < LOOKS;
const finder = S => S.party.find(q => q.id === S.talk.who) || Thief.thiefOf(S) || leaderOf(S.party);
const noticed = S => [`${finder(S).name} notices something.`, `There is a ${Thief.subject(S).k === 'trap' ? 'trap' : 'hidden door'} here.`];
/** An exclamation mark with a dark edge, 8 wide and 32 high. */
function mark(x, y) {
  for (const [d, c] of [
    [1, '#0a080e'],
    [0, '#ffd860'],
  ]) {
    rect(x - d, y - d, 8 + d * 2, 13 + d * 2, c);
    rect(x + 1 - d, y + 12 - d, 6 + d * 2, 9 + d * 2, c);
    rect(x + 1 - d, y + 25 - d, 6 + d * 2, 7 + d * 2, c);
  }
  rect(x + 1, y + 1, 2, 11, '#fff6c8');
}
/** The halls with the find in front, and who has found it. Any click opens the screen at once. */
function drawSeeing(G) {
  const S = G.S,
    m = finder(S),
    L = noticed(S),
    w = Math.max(...L.map(tw)) + 86,
    x = Math.round(W / 2 - w / 2),
    y = 14,
    at = ui.now - seeing.from,
    // It drops into its place and bounces once.
    up = motion.on && at < 420 ? Math.round(Math.abs(Math.cos((at / 420) * Math.PI * 1.5)) * 9 * (1 - at / 420)) : 0;
  drawSight();
  const box = () => {
    panel(x, y, w, 44, '#ffd860', '#17121f');
    mark(x + 10, y + 6 - up);
    panel(x + 27, y + 4, 40, 36, '#a88654', '#0a080e');
    g.save();
    g.translate(x + 28, y + 6);
    g.scale(2, 2);
    bust(m, 0, 0, 16);
    g.restore();
    text(x + 76, y + 11, L[0], OR);
    text(x + 76, y + 25, L[1]);
  };
  if (large.on) zoomed(W / 2, 4, box);
  else box();
  drawParty(G, { on: m.id });
  ui.hot = [];
  button(0, 0, W, 270, () => look(S.talk));
}
/** Ends the look, and with it the screen of the find opens. */
function look(T) {
  if (seeing.T === T) seeing.from = ui.now - LOOKS;
}

// ---------- what was found
/** A stretch of hall as seen from low down: a wall of stone, a floor of flags. */
function hall(x, y, w, h, floor) {
  panel(x - 2, y - 2, w + 4, h + 4, '#5c4a46');
  rect(x, y, w, h, '#4a4456');
  for (let j = 0; j * 11 < h - floor; j++)
    for (let i = -1; i * 24 < w; i++) {
      const a = Math.max(0, i * 24 + (j % 2) * 12),
        b = Math.min(w, i * 24 + (j % 2) * 12 + 23);
      if (b > a) rect(x + a, y + j * 11, b - a, Math.min(10, h - floor - j * 11), (i * 7 + j * 5) % 3 ? '#5c566a' : '#544e62');
    }
  rect(x, y + h - floor, w, floor, '#383242');
  for (let j = 0; j < 3; j++) rect(x, y + h - floor + [0, 6, 16][j], w, 1, '#262030');
  for (let i = 0; i < 9; i++)
    for (let k = 0; k < floor; k++)
      rect(x + Math.max(0, Math.min(w - 1, w / 2 + (i - 4) * (26 + k * 0.7))), y + h - floor + k, 1, 1, '#262030');
}
/** The trap that is going off, since when, and which of its sounds have been heard. It belongs to one find, so that opening
 *  the menu and coming back does not set the trap off again. */
let going = { T: null, from: 0, heard: 0 };
/** How long ago the trap of this screen went off. */
function since(T) {
  if (going.T !== T) going = { T, from: ui.now, heard: 0 };
  return ui.now - going.from;
}
/** Whether the words are still to come. Until then a key or a click only shows the end. */
const goingOff = T => !!T.hurt && (going.T !== T || ui.now - going.from < WORDS);
const skip = T => {
  going = { T, from: ui.now - WORDS, heard: 2 };
};
/** The trap goes off under whoever set it off. The hit points at the bottom fall when it hits, and not before. */
function goesOff(G, t, m, x, y, w, h) {
  const S = G.S,
    T = S.talk,
    kind = trapKind(S, t),
    at = since(T),
    [sx, sy] = quake(kind, at),
    [dx, dy] = thrown(kind, at),
    F = at >= HITS && at < HITS + 90 ? sprite(m.id, palOf(m.id), false, 'white') : figure(m),
    X = x + w / 2 + dx,
    Y = y + h - 4 + dy;
  if (going.heard < 1 && at >= COMES - 60) {
    going.heard = 1;
    SFX.spring(kind);
  }
  if (going.heard < 2 && at >= HITS) {
    going.heard = 2;
    if (kind === 'stones') SFX.crash();
    else SFX.hit();
  }
  g.save();
  g.translate(sx, sy);
  hall(x, y, w, h, 28);
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  behind(kind, at, x, y, w, h);
  const broken = Math.min(80, at / 2);
  for (const [a, n] of [
    [0, 100 - broken],
    [100 + broken, 100 - broken],
  ])
    rect(x + a, y + h - 13, Math.round(n), 1, '#ffd890');
  enlarged(F, Math.round(X - F.width), Math.round(Y - F.height * 2 + 2), 2);
  front(kind, at, x, y, w, h);
  blow(at, T.hurt, X, Y - F.height * 2 - 6, x, y, w, h);
  g.restore();
  if (at >= WORDS) {
    outcome(G, 130, 46);
    if (T.roll) drawResult(T.roll, 178);
    drawParty(G);
    return;
  }
  drawParty(at >= HITS ? G : Object.create(G, { S: { value: { ...S, party: S.party.map(q => (q === m ? { ...q, hp: T.was } : q)) } } }));
  ui.hot = [];
  button(0, 0, W, 270, () => skip(T));
}
export function drawFound(G) {
  if (isRolling(G)) {
    drawRolling(G, drawFound);
    return;
  }
  if (lookingOn(G.S.talk)) {
    drawSeeing(G);
    return;
  }
  // It is the same stage of the game, so the screen would not be read out by itself.
  if (!seeing.over) {
    seeing.over = true;
    readOut(true);
  }
  const S = G.S,
    T = S.talk,
    t = Thief.subject(S),
    m = finder(S),
    x = 178,
    y = 42,
    w = 200,
    h = 84;
  wash();
  top(G, t.k === 'trap' ? 'A trap' : 'A hidden door');
  if (t.k === 'trap' && T.hurt) {
    goesOff(G, t, m, x, y, w, h);
    return;
  }
  if (t.k !== 'trap') {
    drawHidden(G, t, m);
    return;
  }
  hall(x, y, w, h, 28);
  stands(m, 128, 124);
  behind(trapKind(S, t), -1, x, y, w, h);
  const slack = T.said && T.ok;
  for (let i = 0; i < w; i++) {
    const k = i / w,
      glint = !T.said && Math.abs(k - ((ui.now / 1400) % 1.6)) < 0.04;
    if (!T.said || T.ok || i < 60 || i > 120)
      rect(x + i, y + h - 13 + (slack ? Math.round(Math.sin(k * Math.PI) * 9) : 0), 1, 1, glint ? '#ffffff' : '#ffd890');
  }
  for (const i of [0, w - 5]) {
    rect(x + i, y + h - 18, 5, 9, '#2a2430');
    rect(x + i + 1, y + h - 15, 3, 3, '#a8a0a8');
  }
  if (T.said) {
    outcome(G, 130, 46);
    if (T.roll) drawResult(T.roll, 178);
    drawParty(G);
    return;
  }
  mid(W / 2, 142, T.who ? `${m.name} holds up a hand, and everybody stops.` : 'The wire is where it was.', OR);
  mid(W / 2, 156, TRAPS[trapKind(S, t)].sign);
  mid(W / 2, 170, `${m.name} can try to disarm it. Or leave it, and jump over the wire${touch ? '' : ` with ${cap('Space')}`}.`, DIM);
  wideButton(W / 2 - 132, 194, 128, keyed('Disarm it'), () => disarm(G));
  wideButton(W / 2 + 4, 194, 128, by('Esc', 'Leave it'), () => close(G));
  drawParty(G);
}
/** The party in front of a hidden door, across the whole screen. `how` is 'locked', 'shut', 'picked' or 'broken'. */
function atDoor(S, how) {
  drawDoor(areaOf(S.depth), how);
  const m = finder(S),
    others = S.party.filter(q => q !== m && q.hp > 0);
  others.forEach((q, i) => stand(figure(q), 196 - i * 58, 125 + (i % 2) * 5, 2));
  stand(figure(m), 274, 128, 2);
}
/** A hidden door, just found. */
function drawHidden(G, t, m) {
  const { picked } = G.S.talk;
  atDoor(G.S, t.lock ? 'locked' : picked ? 'picked' : 'shut');
  if (picked) {
    mid(W / 2, 142, `${m.name} has picked the lock. The door is still shut.`, OR);
    wrap(picked, 440)
      .slice(0, 3)
      .forEach((l, i) => mid(W / 2, 156 + i * 12, l));
  } else {
    mid(W / 2, 142, `${m.name} runs a hand along the wall, and stops.`, OR);
    mid(W / 2, 156, 'There is a door here that somebody took great care to hide.');
    mid(W / 2, 170, t.lock ? 'It is locked.' : 'It is shut, but not locked.', DIM);
  }
  if (t.lock) wideButton(W / 2 - 132, 194, 128, keyed('Look at the lock'), () => toLock(G));
  else wideButton(W / 2 - 132, 194, 128, keyed('Open the door'), () => openDoor(G));
  wideButton(W / 2 + 4, 194, 128, by('Esc', 'Leave it'), () => close(G));
  drawParty(G);
}
/** The door swings open in the halls, where it is heard as well. */
function openDoor(G) {
  if (G.act(Thief.openDoor) !== false) G.halls();
}
function toLock(G) {
  SFX.tick();
  G.act(Thief.toLock);
}
function disarm(G) {
  const before = beforeRoll(G);
  if (G.act(Thief.disarm) !== false) showRoll(G, before);
}

// ---------- a lock
/** What the dials show. It belongs to one lock, and starts again from the last guess whenever another is opened or a try has been made. */
let dials = { key: '', at: 0, set: [], rolls: [], sure: false };
function dialsOf(G) {
  const t = Thief.subject(G.S),
    key = [G.S.seed, G.S.depth, t.id, t.lock.log.length].join('/');
  // Another game may have been loaded while a lock was opening.
  if (dials.key !== key || (dials.open && dials.open.T !== G.S.talk)) {
    SFX.readyLock(t.lock.code.length, lockKey(G.S.depth));
    dials = {
      key,
      set: nextGuess(t.lock),
      rolls: [],
      at: 0,
      sure: false,
    };
  }
  return dials;
}
const canPick = S => {
  const t = Thief.subject(S);
  return !S.talk.said && !t.used && t.lock.left > 0 && !dials.open && !!Thief.thiefOf(S);
};
function turn(G, i, d) {
  const D = dialsOf(G);
  D.at = i;
  D.sure = D.again = false;
  setTo(D, i, ((D.set[i] - 1 + d + TOP) % TOP) + 1, d);
}
/** Turns a dial to a number, with the clicks of a ratchet. `d` is the way it turns. */
function setTo(D, i, n, d) {
  D.rolls[i] = { from: ui.now, was: D.set[i], d };
  D.set[i] = n;
  SFX.dial();
}
/** The top of the dials. */
const DIALS = 66;
/** The number on a dial. It moves on by one notch with each click that is heard, and the old number leaves as the new one comes. */
function number(D, i, x) {
  const q = D.rolls[i],
    notch = q && motion.on ? Math.floor((ui.now - q.from) / 1000 / CLICK) + 1 : 3;
  if (notch >= 3 || q.was === D.set[i]) {
    big(x + 19, DIALS + 11, String(D.set[i]), '#f0e6d0', 3);
    return;
  }
  const y = DIALS + 11 + q.d * notch * 11;
  g.save();
  g.beginPath();
  g.rect(x + 2, DIALS + 2, 32, 38);
  g.clip();
  big(x + 19, y, String(q.was), '#a89cac', 3);
  big(x + 19, y - q.d * 33, String(D.set[i]), '#f0e6d0', 3);
  g.restore();
}
function stepTo(G, d) {
  const D = dialsOf(G),
    n = D.set.length;
  D.at = (D.at + d + n) % n;
}
function tryIt(G) {
  if (!canPick(G.S)) return;
  const t = Thief.subject(G.S),
    set = [...dialsOf(G).set];
  if (t.lock.log.some(q => q.guess.every((n, i) => n === set[i]))) {
    dials.again = true;
    SFX.no();
    return;
  }
  if (set.every((n, i) => n === t.lock.code[i])) {
    // The lock is watched while it opens. What is behind it comes afterwards.
    dials.sure = dials.again = false;
    const heard = SFX.unlock(set.length, lockKey(G.S.depth)) > 0;
    // The last frame may be a while ago, so the clock is read again.
    dials.open = { T: G.S.talk, from: ui.wall ? performance.now() : ui.now, heard };
    return;
  }
  if (G.act(S => Thief.pick(S, set)) === false) return;
  if (!t.lock.left) SFX.jam();
  else SFX.rattle();
}
/** The clock on the wall. The game's own clock falls behind when frames are slow, and the sound does not wait for it. */
const wall = () => ui.wall ?? ui.now;
/** Seconds that the bar takes to slide back, and how long the open lock is shown after that. */
const SLIDE = 0.09,
  SHOWN = 0.75;
/** How far a lock with `n` dials has opened after `at` seconds: how many dials have caught, and how far the bar is drawn back, from 0 to 1. */
export const openedBy = (n, at) => ({
  lit: catches(n).filter(q => at >= q).length,
  // The bar comes to rest at the moment its blow is heard.
  back: Math.max(0, Math.min(1, (at - boltAt(n) + SLIDE) / SLIDE)),
  over: at >= boltAt(n) + SHOWN,
});
/** The lock is open: the lid of a chest goes up, or the door is seen again. Whoever does not wait for it gets there at once. */
function swing(G) {
  const { open, set } = dials,
    t = Thief.subject(G.S),
    rest = boltAt(set.length) * 1000 - (wall() - open.from);
  dials.open = null;
  if (G.act(S => Thief.pick(S, [...set])) === false) return;
  // The lid does not creak over the notes that are still to come.
  if (t.k === 'chest' && open.heard) lidAfter(Math.max(0, rest));
  opened(G, t);
}
/** A door shows what has come of it here. A chest is watched in the halls, where its lid goes up. */
function opened(G, t) {
  if (t.k === 'chest') {
    dials = { key: '', at: 0, set: [], rolls: [], sure: false };
    G.halls();
  }
}
/** While the lock can still be picked, breaking it has to be asked for twice: X lies next to the keys that turn the numbers, and what breaks is gone. */
function forceIt(G) {
  if (G.S.talk.said) return;
  const D = dialsOf(G);
  if (canPick(G.S) && !D.sure) {
    D.sure = true;
    SFX.tick();
    return;
  }
  const t = Thief.subject(G.S);
  if (G.act(Thief.force) === false) return;
  SFX.crash();
  if (t.k === 'chest') opened(G, t);
}

/** What the lock sits in: the front of a chest with boards that lie, or a door with boards that stand. Both have two straps of iron. */
function boards(x, y, w, h, chest) {
  panel(x, y, w, h, '#3a2418', '#74482c');
  const long = chest ? w - 4 : h - 4,
    across = chest ? h - 4 : w - 4,
    bit = (a, b, n, m, c, o = 1) => (chest ? rect(x + 2 + a, y + 2 + b, n, m, c, o) : rect(x + 2 + b, y + 2 + a, m, n, c, o));
  for (let b = 0, i = 0; b < across; b += 15, i++) {
    const m = Math.min(15, across - b);
    if (i % 3) bit(0, b, long, m, i % 3 === 1 ? '#8a5836' : '#5e3822', 0.45);
    bit(0, b, long, 1, '#a06c44', 0.6);
    if (m === 15) bit(0, b + 14, long, 1, '#2a180e');
    for (let q = 0; q < 4; q++) {
      const from = (q * 47 + i * 29) % (long - 26);
      if (4 + ((q * 5 + i) % 9) < m - 1) bit(from, b + 4 + ((q * 5 + i) % 9), 12 + ((q * 7) % 14), 1, '#3a2214', 0.45);
    }
  }
  const strap = (X, Y, W, H) => {
    rect(X, Y, W, H, '#5e5a66');
    rect(X, Y, W > H ? W : 1, W > H ? 1 : H, '#928e9c');
    rect(W > H ? X : X + W - 1, W > H ? Y + H - 1 : Y, W > H ? W : 1, W > H ? 1 : H, '#2c2834');
  };
  const nail = (X, Y) => {
    rect(X, Y, 4, 4, '#2c2834');
    rect(X, Y, 3, 3, '#a8a4b0');
  };
  if (chest) {
    for (const X of [x + 8, x + w - 20]) {
      strap(X, y + 2, 12, h - 4);
      for (let Y = y + 14; Y < y + h - 6; Y += 19) nail(X + 4, Y);
    }
    // The gilded rim under the lid.
    rect(x + 2, y + 2, w - 4, 5, '#d8a640');
    rect(x + 2, y + 2, w - 4, 1, '#ffe08a');
    rect(x + 2, y + 6, w - 4, 1, '#6a4a1c');
  } else
    for (const Y of [y + 5, y + h - 13]) {
      strap(x + 2, Y, w - 4, 8);
      for (let X = x + 10; X < x + w - 8; X += 24) nail(X, Y + 2);
    }
}
/** The brass plate that holds the dials. */
function plate(x, y, w, h) {
  rect(x + 2, y + 3, w, h, '#0a080e', 0.45);
  panel(x, y, w, h, '#e8bc5c', '#9a7434');
  rect(x + 2, y + 2, w - 4, 2, '#c8983e');
  rect(x + 2, y + h - 4, w - 4, 2, '#6a4c20');
  for (const X of [x + 4, x + w - 8])
    for (const Y of [y + 6, y + h - 10]) {
      rect(X, Y, 4, 4, '#5a3e18');
      rect(X, Y, 3, 3, '#ffe08a');
    }
}
/** The steel bar that keeps the lock shut. It reaches from under the plate, which ends at `x`, into an iron catch, which ends at `end`. `back` is how far it is drawn back. */
function bar(x, end, back) {
  const y = DIALS + 11,
    hold = end - 12,
    tip = Math.round(end - 4 - (end - 7 - x) * back);
  panel(hold, y - 8, 12, 36, '#928e9c', '#4a4654');
  for (const Y of [y - 5, y + 22]) rect(hold + 4, Y, 3, 3, '#a8a4b0');
  rect(hold, y - 1, 9, 22, '#0a080e');
  rect(x, y + 3, tip - x + 1, 18, '#0a080e', 0.5);
  rect(x, y, tip - x, 20, '#4b4f5c');
  rect(x, y + 1, tip - x - 1, 18, '#9aa0ad');
  rect(x, y + 1, tip - x - 1, 4, '#dfe3ea');
  rect(x, y + 15, tip - x - 1, 4, '#737887');
}
/** A dial is a drum of dark steel, lighter where it comes towards the eye. It is green once its tumbler has caught. */
function drum(x, y, on, lit) {
  panel(x, y, 36, 42, lit ? '#b8f0a0' : on ? '#ffffff' : '#3a2812', lit ? '#2f7d4a' : '#1a1622');
  for (const [d, a] of [
    [6, 0.05],
    [11, 0.06],
    [16, 0.07],
  ])
    rect(x + 2, y + d, 32, 42 - d * 2, '#c8c0e0', a);
}
/** Every try that the lock allows has a numbered row, so that the empty ones show how many are left. */
function triesOf(K, remaining) {
  const all = K.log.length + remaining,
    from = Math.max(0, all - 9),
    x = 296,
    y = 34;
  panel(x, y, 170, 108, '#a88654', '#15111d');
  rect(x + 2, y + 2, 166, 12, '#3a2030');
  text(x + 8, y + 5, 'Tries', GOLD);
  text(x + 104 - tw('Right'), y + 5, 'Right', GREEN);
  text(x + 162 - tw('Misplaced'), y + 5, 'Misplaced', '#f0c060');
  for (let i = from; i < all; i++) {
    const Y = y + 17 + (i - from) * 10,
      q = K.log[i],
      // The newest guess stands out.
      last = q && i === K.log.length - 1;
    if (last || (i - from) % 2) rect(x + 3, Y - 2, 164, 10, '#ffffff', last ? 0.16 : 0.04);
    text(x + 12, Y, i + 1, q ? DIM : OR);
    if (!q) continue;
    // It is counted again here, because the tries of older saved games have no counts.
    const { right, wrongPlace } = score(K.code, q.guess);
    text(x + 32, Y, q.guess.join(' '), CR);
    text(x + 90, Y, right, GREEN);
    text(x + 136, Y, wrongPlace, '#f0c060');
  }
}
/** What the two columns of the list count, with the counts of the newest guess once there is one. */
function meaning(K) {
  const q = K.log.at(-1),
    { right, wrongPlace } = q ? score(K.code, q.guess) : {};
  return [
    [`${q ? right + ' right' : 'Right'}: correct numbers that are on the correct dial.`, GREEN],
    [`${q ? wrongPlace + ' misplaced' : 'Misplaced'}: numbers that are in the code, but belong on another dial.`, '#f0c060'],
  ];
}
/** Everything that is said about the lock, beside the face of whoever works on it. `L` holds pairs of words and their colour. */
function says(m, L) {
  panel(14, 146, 452, 44, '#a88654', '#17121f');
  panel(18, 150, 40, 36, '#5c4a46', '#0a080e');
  g.save();
  g.translate(19, 152);
  g.scale(2, 2);
  bust(m, 0, 0, 16);
  g.restore();
  const lines = L.flatMap(([s, c]) => wrap(s, 390).map(l => [l, c])).slice(0, 4),
    high = lines.length > 3 ? 10 : 12;
  lines.forEach(([l, c], i) => text(68, Math.round(165 - ((lines.length - 1) * high) / 2) + i * high, l, c));
}

export function drawLock(G) {
  const S = G.S,
    T = S.talk,
    t = Thief.subject(S),
    K = t.lock,
    m = Thief.thiefOf(S),
    chest = t.k === 'chest',
    n = K.code.length,
    D = dialsOf(G),
    live = canPick(S),
    since = D.open ? (wall() - D.open.from) / 1000 : 0,
    open = D.open && openedBy(n, since),
    free = open?.back === 1,
    remaining = K.left + (!K.log.length && m ? bonusOf(Thief.chanceOf(m)) : 0);
  wash();
  top(
    G,
    `${t.used ? 'An open' : free ? 'An unlocked' : 'A locked'} ${chest ? 'chest' : 'door'}`,
    live ? `${remaining} ${remaining === 1 ? 'guess' : 'guesses'} left before the lock jams` : '',
    remaining === 1 ? OR : DIM,
  );
  if (T.said) {
    atDoor(S, 'broken');
    outcome(G, 140, 54);
    drawParty(G);
    return;
  }
  // Without a thief there are no tries to show, and the lock stands in the middle.
  const middle = m ? 150 : W / 2,
    // A little to the left, so that the bar has room on the right.
    x0 = middle - n * 20 - 6;
  boards(middle - 136, 34, 272, 108, chest);
  bar(x0 + n * 40 + 10, middle + 134, !open ? 0 : motion.on ? open.back : +free);
  plate(x0 - 14, DIALS - 21, n * 40 + 24, 84);
  if (m) triesOf(open ? { ...K, log: [...K.log, { guess: D.set }] } : K, open ? remaining - 1 : remaining);
  for (let i = 0; i < n; i++) {
    const x = x0 + i * 40;
    if (live)
      for (const [d, y] of [
        [1, DIALS - 16],
        [-1, DIALS + 44],
      ]) {
        const h = inBox({ x, y, w: 36, h: 14 });
        panel(x, y, 36, 14, h ? GOLD : '#3a2812', h ? '#7a3040' : '#5a2430');
        for (let q = 0; q < 5; q++) rect(x + 18 - q, y + (d > 0 ? 5 + q : 9 - q), q * 2 + 1, 1, CR);
        button(x, y, 36, 14, () => turn(G, i, d));
      }
    drum(x, DIALS, live && D.at === i, open && i < open.lit);
    if (m) number(D, i, x);
    else big(x + 19, DIALS + 11, '?', '#f0e6d0', 3);
    if (live)
      button(x, DIALS, 36, 42, () => {
        D.at = i;
        SFX.tick();
      });
  }
  if (open) {
    says(m, [[free ? 'The lock is open.' : 'The code is right.', GREEN]]);
    drawParty(G);
    ui.hot = [];
    button(0, 0, W, 270, () => swing(G));
    if (open.over) swing(G);
    return;
  }
  const sure = live && D.sure,
    cost = chest ? 'half of the gold and every potion inside' : `${Thief.bruise(S)} hit points`,
    breaking = chest
      ? 'It can be broken open, but half of the gold and every potion inside is lost.'
      : `It can be broken open, but that costs whoever does it ${Thief.bruise(S)} hit points.`,
    needle = K.trap ? [['There is a needle in this lock. It strikes if the lock jams or is broken.', '#ff9a7a']] : [];
  says(
    m || finder(S),
    sure
      ? [[`Break it open, and lose ${cost}?`, OR], ...needle]
      : !m
        ? [['Nobody in the party knows how to pick a lock.'], [breaking, DIM]]
        : !live
          ? [
              [T.note || 'The lock has jammed. No pick will open it now.', '#ffc0b0'],
              [breaking, DIM],
            ]
          : [
              ...(D.again
                ? [['You already tried that code. Change a number first.', OR]]
                : K.log.length
                  ? []
                  : [[`Find ${n} numbers from 1 to ${TOP}. They can repeat. ${touch ? 'The arrows' : 'Arrow keys'} turn the dials.`]]),
              ...meaning(K),
              ...(K.log.length && !D.again ? [['The lock does not show which numbers these are.', DIM]] : []),
              ...needle,
            ],
  );
  const L = [
    ...(live ? [[keyed('Try this code'), () => tryIt(G)]] : []),
    [by('X', sure ? 'Yes, break it' : 'Break it open'), () => forceIt(G)],
    [by('Esc', 'Leave it'), () => close(G)],
  ];
  let x1 = (W - L.length * 148 + 8) / 2;
  for (const [s, f] of L) {
    wideButton(x1, 196, 140, s, f);
    x1 += 148;
  }
  drawParty(G);
}

const TURN = { ArrowUp: 1, w: 1, W: 1, ArrowDown: -1, s: -1, S: -1 },
  STEP = { ArrowRight: 1, d: 1, D: 1, ArrowLeft: -1, a: -1, A: -1 };
/** Keys on both screens. A key that is still held down from walking does nothing here. Returns true if the key was used. */
export function foundKey(G, e) {
  const S = G.S,
    lock = S.stage === 'lock',
    go = uses(e),
    esc = e.key === 'Escape',
    x = lock && /^x$/i.test(e.key),
    dial = lock && canPick(S) && (TURN[e.key] || STEP[e.key] || (digit(e) >= 1 && digit(e) <= TOP));
  if (isRolling(G)) {
    if (!go && !(digit(e) > 0) && e.key !== ' ') return false;
    if (!e.repeat) endRoll(G);
    return true;
  }
  if (!go && !esc && !x && !dial) return false;
  if (e.repeat) return true;
  if (lock && dials.open) {
    swing(G);
    return true;
  }
  if (S.stage === 'found' && lookingOn(S.talk)) {
    look(S.talk);
    return true;
  }
  if (S.stage === 'found' && goingOff(S.talk)) {
    skip(S.talk);
    return true;
  }
  if (esc) close(G);
  else if (S.talk.said) {
    if (go) close(G);
  } else if (x) forceIt(G);
  else if (go) {
    const t = Thief.subject(S);
    if (lock) tryIt(G);
    else if (t.k === 'trap') disarm(G);
    else if (t.lock) toLock(G);
    else openDoor(G);
  } else {
    const D = dialsOf(G);
    if (TURN[e.key]) turn(G, D.at, TURN[e.key]);
    else {
      if (STEP[e.key]) SFX.tick();
      else setTo(D, D.at, digit(e), digit(e) < D.set[D.at] ? -1 : 1);
      stepTo(G, STEP[e.key] || 1);
      D.sure = D.again = false;
    }
  }
  return true;
}
