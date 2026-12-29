// Two screens that open over the halls: what the thief has found, and a lock that is worked by hand.
import { motion, pulse } from './motion.js';
import * as Thief from './thief.js';
import { TOP, feltIn, nextGuess } from './locks.js';
import { TRAPS, trapKind } from './traps.js';
import { behind, front, thrown, quake, blow, COMES, HITS, WORDS } from './sprung.js';
import { drawResult } from './die.js';
import { bust, figure, drawParty, isRolling, beforeRoll, showRoll, endRoll, drawRolling } from './talk.js';
import {
  W,
  CR,
  DIM,
  GOLD,
  OR,
  GREEN,
  RED,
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
import { behold, drawSight } from './walk.js';
import { large, zoomed } from './large.js';
import { readOut } from './voice.js';
import { cap } from './keys.js';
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
  hall(x, y, w, h, 28);
  stands(m, 128, 124);
  if (t.k !== 'trap') {
    drawHidden(G, t, m, x, y, w, h);
    return;
  }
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
/** A door made to look like the wall round it, with light along its edges. One that has been opened shows the dark behind it. */
function slab(X, Y, H, locked, open) {
  rect(X - 1, Y - 1, 46, H + 1, '#16121e');
  rect(X, Y, 44, H, '#6a647a');
  for (let j = 0; j < 5; j++) {
    rect(X, Y + j * 11, 44, 1, '#4a4456');
    rect(X + (j % 2 ? 14 : 29), Y + j * 11, 1, 11, '#4a4456');
  }
  if (open) rect(X, Y, 30, H, '#07060a');
  const glow = 0.35 + 0.2 * pulse(ui.now / 420);
  for (const [a, b, c, d] of [
    [X - 2, Y - 2, 48, 1],
    [X - 2, Y - 2, 1, H + 2],
    [X + 45, Y - 2, 1, H + 2],
  ])
    rect(a, b, c, d, '#ffd890', glow);
  if (locked) {
    rect(X + 35, Y + 25, 5, 8, '#c89a48');
    rect(X + 37, Y + 27, 1, 3, '#16121e');
  } else rect(X + 36, Y + 26, 3, 5, '#16121e');
}
/** A hidden door, just found. */
function drawHidden(G, t, m, x, y, w, h) {
  slab(x + w / 2 - 22, y + 4, h - 32, !!t.lock, false);
  const { picked } = G.S.talk;
  if (picked) {
    mid(W / 2, 138, `${m.name} has picked the lock. The door is still shut.`, OR);
    wrap(picked, 440)
      .slice(0, 3)
      .forEach((l, i) => mid(W / 2, 152 + i * 12, l));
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
/** What the dials show. It belongs to one lock, and starts again from what is known whenever another is opened or a try has been made. */
let dials = { key: '', at: 0, set: [], sure: false };
function dialsOf(G) {
  const t = Thief.subject(G.S),
    key = [G.S.seed, G.S.depth, t.id, t.lock.log.length].join('/');
  if (dials.key !== key)
    dials = {
      key,
      set: nextGuess(t.lock),
      at: Math.max(
        0,
        feltIn(t.lock).findIndex(q => !q.right),
      ),
      sure: false,
    };
  return dials;
}
const canPick = S => {
  const t = Thief.subject(S);
  return !S.talk.said && !t.used && t.lock.left > 0 && !!Thief.thiefOf(S);
};
/** A number that is known to be right stays where it is, and cannot be turned away by mistake. */
const fixed = (G, i) => !!feltIn(Thief.subject(G.S).lock)[i].right;
function turn(G, i, d) {
  const D = dialsOf(G);
  D.at = i;
  D.sure = D.again = false;
  if (!fixed(G, i)) D.set[i] = ((D.set[i] - 1 + d + TOP) % TOP) + 1;
  SFX.dial();
}
/** The next dial in this direction that is not known yet. */
function stepTo(G, d) {
  const D = dialsOf(G),
    n = D.set.length;
  let i = D.at;
  for (let k = 0; k < n; k++) {
    i = (i + d + n) % n;
    if (!fixed(G, i)) break;
  }
  D.at = i;
}
function tryIt(G) {
  if (!canPick(G.S)) return;
  const t = Thief.subject(G.S),
    set = [...dialsOf(G).set],
    F = feltIn(t.lock);
  // Nothing could come of it if every number that is still open is known to be wrong.
  if (set.every((n, i) => F[i].right || F[i].wrong.includes(n))) {
    dials.again = true;
    SFX.no();
    return;
  }
  if (G.act(S => Thief.pick(S, set)) === false) return;
  if (t.used || !t.lock) {
    SFX.unlock();
    opened(G, t);
  } else if (!t.lock.left) SFX.jam();
  else SFX.rattle();
}
/** A door shows what has come of it here. A chest is watched in the halls, where its lid goes up. */
function opened(G, t) {
  if (t.k === 'chest') {
    dials = { key: '', at: 0, set: [], sure: false };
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

export function drawLock(G) {
  const S = G.S,
    T = S.talk,
    t = Thief.subject(S),
    K = t.lock,
    m = Thief.thiefOf(S),
    chest = t.k === 'chest',
    n = K.code.length,
    F = feltIn(K),
    D = dialsOf(G),
    live = canPick(S),
    x0 = 142 - n * 20;
  wash();
  top(
    G,
    `${t.used ? 'An open' : 'A locked'} ${chest ? 'chest' : 'door'}`,
    T.said
      ? ''
      : !m
        ? 'Nobody in the party knows how to pick a lock.'
        : K.left
          ? `${m.name} works on the lock. ${K.left > 1 ? `It jams after ${K.left} more wrong tries.` : 'One more wrong try, and it jams.'}`
          : 'The lock has jammed.',
    live && K.left === 1 ? OR : DIM,
  );
  if (T.said) {
    slab(W / 2 - 22, 50, 52, !t.used, t.used);
    outcome(G, 122, 74);
    drawParty(G);
    return;
  }
  for (let i = 0; i < n; i++) {
    const x = x0 + i * 40,
      known = F[i].right === D.set[i],
      on = live && D.at === i && !known,
      bad = F[i].wrong.includes(D.set[i]);
    if (live && !known)
      for (const [d, y] of [
        [1, 38],
        [-1, 98],
      ]) {
        const b = { x, y, w: 36, h: 14 },
          h = inBox(b);
        panel(x, y, 36, 14, h ? GOLD : '#a88654', h ? '#7a3040' : '#5a2430');
        for (let q = 0; q < 5; q++) rect(x + 18 - q, y + (d > 0 ? 5 + q : 9 - q), q * 2 + 1, 1, CR);
        button(x, y, 36, 14, () => turn(G, i, d));
      }
    if (known) mid(x + 18, 102, 'Right', GREEN);
    panel(x, 54, 36, 42, known ? GREEN : on ? '#ffffff' : bad ? RED : '#5c4a46', known ? '#1c3020' : '#221c2e');
    rect(x + 4, 58, 28, 4, '#0a080e', 0.5);
    rect(x + 4, 88, 28, 4, '#0a080e', 0.5);
    big(x + 19, 65, String(m ? D.set[i] : '?'), known ? '#8af08a' : bad ? '#ff7a6a' : '#f0e6d0', 3);
    if (live && !known)
      button(x, 54, 36, 42, () => {
        D.at = i;
        SFX.tick();
      });
    // Which numbers are still possible on this tumbler, in two rows: in one they stand so close that they read as one long number.
    if (m && !known)
      for (let q = 1; q <= TOP; q++) {
        const X = x + ((q - 1) % 3) * 12 + 4,
          Y = q > 3 ? 126 : 116,
          no = F[i].wrong.includes(q);
        text(X, Y, q, no ? '#5a4650' : CR);
        if (no) rect(X - 1, Y + 3, 7, 1, RED);
      }
  }
  panel(286, 36, 170, 120, '#5c4a46', '#15111d');
  text(294, 41, K.log.length ? 'Tries so far' : 'How it works', OR);
  if (!K.log.length)
    (m
      ? [
          `Each dial hides one number from 1 to ${TOP}. Set them, and try.`,
          'Then every number shows whether it is right (green) or wrong (red).',
          touch ? 'The arrows turn the dials.' : 'Arrow keys turn a dial, and 1 to 6 set it.',
        ]
      : ['Somebody without the skill can only break it.']
    )
      .flatMap((s, i) => [...(i ? [''] : []), ...wrap(s, 154)])
      .slice(0, 9)
      .forEach((l, i) => text(294, 55 + i * 11, l, DIM));
  // The newest try stands out, since the numbers on the left have moved on by then.
  const log = K.log.slice(-9);
  if (log.length) rect(290, 52 + (log.length - 1) * 11, 162, 11, '#ffffff', 0.08);
  log.forEach((q, j) =>
    q.guess.forEach((v, i) => {
      const X = 296 + i * 27,
        y = 54 + j * 11,
        ok = v === K.code[i];
      text(X, y, v, ok ? GREEN : '#ff7a6a');
      if (ok) {
        rect(X + 9, y + 3, 1, 2, GREEN);
        rect(X + 10, y + 4, 1, 2, GREEN);
        rect(X + 11, y + 2, 1, 2, GREEN);
        rect(X + 12, y + 1, 1, 2, GREEN);
      } else
        for (let c = 0; c < 4; c++) {
          rect(X + 9 + c, y + 1 + c, 1, 1, '#ff7a6a');
          rect(X + 12 - c, y + 1 + c, 1, 1, '#ff7a6a');
        }
    }),
  );
  const note =
    (live && D.again && 'All of these are known to be wrong. Another number has to be set first.') ||
    T.note ||
    (live
      ? K.log.length
        ? 'Green is right and stays. The others have moved on to numbers that have not been tried.'
        : `${m.name} has a light hand: about ${Thief.chanceOf(m)} wrong tries in 100 do not count.`
      : K.left
        ? ''
        : 'It can still be broken open.');
  wrap(note, 262)
    .slice(0, 3)
    .forEach((l, i) => text(16, 139 + i * 11, l, T.note && !K.left ? '#ffc0b0' : DIM));
  if (m && K.trap && live) mid(W / 2, 164, 'There is a needle in this lock. It strikes if the lock jams or is broken.', '#ff9a7a');
  const sure = live && D.sure,
    cost = chest ? 'half of the gold and every potion inside' : `${Thief.bruise(S)} hit points`;
  if (sure) mid(W / 2, 176, `Break it open, and lose ${cost}?`, OR);
  else
    mid(
      W / 2,
      176,
      chest
        ? 'Breaking it open always works, but half of the gold and every potion inside is lost.'
        : `Breaking it open always works, but costs whoever does it ${Thief.bruise(S)} hit points.`,
      DIM,
    );
  const L = [
    ...(live ? [[keyed('Try these numbers'), () => tryIt(G)]] : []),
    [by('X', sure ? 'Yes, break it' : 'Break it open'), () => forceIt(G)],
    [by('Esc', 'Leave it'), () => close(G)],
  ];
  let x1 = (W - L.length * 148 + 8) / 2;
  for (const [s, f] of L) {
    wideButton(x1, 194, 140, s, f);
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
      if (!STEP[e.key] && !fixed(G, D.at)) D.set[D.at] = digit(e);
      stepTo(G, STEP[e.key] || 1);
      D.sure = D.again = false;
      (STEP[e.key] ? SFX.tick : SFX.dial)();
    }
  }
  return true;
}
