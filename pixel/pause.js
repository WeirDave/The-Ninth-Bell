// What lies over a game while it stands still: the menu, and what it leads to. The game underneath is seen, but neither moves nor hears a click.
import {
  W,
  H,
  CR,
  DIM,
  GOLD,
  OR,
  rect,
  text,
  mid,
  wrap,
  panel,
  ui,
  inBox,
  wideButton,
  cursorAt,
  wash,
  big,
  uses,
  withKey,
} from './draw.js';
import { SFX } from './sound.js';
import { beside, drawSettings, settings } from './screens.js';
import { drawHowTo, howTo } from './help.js';
import { drawHelpPage, helpPage } from './helppage.js';
import { rounds } from './log.js';
import { crossing, drawCrossing } from './crossing.js';
import { drawSlots, slots } from './slots.js';

/** What is open: '', 'menu', 'settings', 'help', 'how', 'log', 'yield', 'cross', 'save' or 'load'. */
let what = '',
  pick = 0,
  page = 0;
export const paused = () => what;
export function pause(k = 'menu', G = null) {
  if (what === k) return;
  what = k;
  pick = 0;
  page = -1;
  if (k === 'settings') settings(true);
  else if (k === 'help') helpPage(true);
  else if (k === 'cross') crossing('go');
  else if (k === 'save' || k === 'load') slots(k, G);
  else if (k === 'how') howTo(true, G?.fighting);
  else SFX.tick();
}
/** What has pages of its own, which the title has as well. */
const LEADS = ['settings', 'help', 'how', 'cross', 'save', 'load'];
export function goOn() {
  if (!what) return;
  // Pages that the settings and "Help" lead to may lie over them, and each is closed by itself.
  if (LEADS.includes(what)) for (let i = 0; i < 4 && settings.open(); i++) settings(false);
  else SFX.tick();
  what = '';
}
/** One step back: from a page that the settings or "Help" lead to only to these. */
export function stepBack() {
  if (LEADS.includes(what)) {
    settings(false);
    if (settings.open()) return;
    what = '';
  } else goOn();
}

/** The rows of the menu, as [words, what it does, why not]. In the middle of the enemies' turn the game cannot be left. */
function rows(G) {
  const wait = G.busy ? 'Not while somebody moves' : '';
  return [
    ['Resume', goOn],
    ['Save', () => pause('save', G), G.unsavable()],
    ['Load game', () => pause('load', G), wait],
    ['How to play', () => pause('how', G)],
    ['Settings', () => pause('settings')],
    ['Help', () => pause('help')],
    ...(G.fighting
      ? [
          ['What has happened', () => pause('log')],
          ['Give up the fight', () => pause('yield'), wait],
        ]
      : []),
    ...(beside() ? [['3D version', () => pause('cross'), wait]] : []),
    // Back to the title, where a downloaded copy has the "Quit" that closes the window.
    [
      'Quit',
      () => {
        goOn();
        G.toTitle();
      },
      wait,
    ],
  ];
}
function drawMenu(G) {
  const L = rows(G),
    w = 150,
    // In a fight there are more of them.
    step = L.length > 8 ? 20 : 24,
    h = L.length * step + 26,
    x = (W - w) / 2,
    y = Math.max(2, Math.round((227 - h) / 2));
  rect(0, 0, W, H, '#07050c', 0.6);
  panel(x, y, w, h, '#a88654');
  mid(W / 2, y + 8, 'The game is paused', OR);
  L.forEach(([s, f, why], i) => {
    const b = { x: x + 12, y: y + 20 + i * step, w: w - 24, h: step - 3 };
    if (!ui.typed && inBox(b)) pick = i;
    if (pick === i) rect(b.x - 1, b.y - 1, b.w + 2, b.h + 2, GOLD);
    wideButton(b.x, b.y, b.w, s, f, !why, b.h);
  });
  if (L[pick][2]) {
    const s = L[pick][2];
    mid(W / 2, y + h + 5, s, '#ff9a7a');
  }
}
/** "Give up": the way out of a fight that is lost already. */
function drawYield(G) {
  const S = G.S,
    grim = S.grim && !S.drill;
  rect(0, 0, W, H, '#07050c', 0.7);
  panel(70, 62, 340, 104, '#a88654');
  big(W / 2, 70, 'Give up the fight?', '#ffd860', 2);
  const t = S.drill
    ? 'Bastien then drives the skeleton out of the room. Nothing is lost by it, and Pell asks whether the party wants to try again.'
    : grim
      ? 'The setting "When everybody falls" is "The game is over", so this ends the game for good.'
      : 'It counts as a fight that is lost. After that it can be tried again, or the party can be carried home for half of its gold.';
  wrap(t, 316).forEach((l, i) => mid(W / 2, 94 + i * 11, l, grim ? '#ff9a7a' : CR));
  // Not where the button that led here was, so that a double click gives nothing up.
  wideButton(84, 134, 150, withKey('Esc', 'No, fight on'), goOn);
  cursorAt('start');
  wideButton(246, 134, 150, withKey('Y', 'Yes, give up'), () => {
    what = '';
    G.giveUp();
  });
}

/** Lines of the record in a column, and columns on a page. */
const HIGH = 16,
  WIDE = 222;
/** The record cut into pages: each page belongs to one round, and has two columns. */
export function leaves(log, F) {
  const out = [];
  for (const { r, L } of rounds(log, F)) {
    const all = L.flatMap(([s, side]) => wrap(s, WIDE - 8).map((l, i) => ({ s: l, side, in: i ? 8 : 0 })));
    for (let i = 0; i < all.length; i += HIGH * 2) out.push({ r, L: all.slice(i, i + HIGH * 2), part: i > 0 });
  }
  return out;
}
const turnPage = (n, d) => {
  const to = Math.max(0, Math.min(n - 1, page + d));
  if (to === page) SFX.no();
  else {
    page = to;
    SFX.tick();
  }
};
let count = 0;
function drawLog(G) {
  const P = leaves(G.log, G.F);
  count = P.length;
  if (page < 0 || page >= count) page = Math.max(0, count - 1);
  const q = P[page];
  wash();
  big(W / 2, 8, 'What has happened', '#ffd860', 2);
  mid(W / 2, 30, q ? `Round ${q.r}${q.part ? ', continued' : ''}` : 'Nothing yet, or not since the game was opened.', OR);
  if (q) {
    panel(8, 42, 464, HIGH * 11 + 9, '#5c4a46');
    q.L.forEach((l, i) =>
      text(
        14 + Math.floor(i / HIGH) * (WIDE + 8) + l.in,
        48 + (i % HIGH) * 11,
        l.s,
        l.side === 'hero' ? CR : l.side === 'foe' ? '#ffb0a0' : DIM,
      ),
    );
  }
  const y = 238;
  wideButton(8, y, 100, withKey('Left', 'Earlier'), () => turnPage(count, -1), page > 0);
  wideButton(112, y, 100, withKey('Right', 'Later'), () => turnPage(count, 1), page < count - 1);
  wideButton(W - 118, y, 110, 'Done', goOn);
  cursorAt('start');
}

export function drawPause(G) {
  if (what === 'settings') {
    if (settings.open())
      drawSettings(G, () => {
        what = ''; // The settings stay open, and lie over the title then.
        G.toTitle();
      });
    else what = '';
  } else if (what === 'help') {
    if (helpPage()) drawHelpPage(G);
    else what = '';
  } else if (what === 'cross') {
    if (crossing()) drawCrossing(G);
    else what = '';
  } else if (what === 'save' || what === 'load') {
    if (slots())
      drawSlots(G, () => {
        if (G.busy) return false;
        what = ''; // The page stays open, and lies over the title until the save is read.
        G.toTitle();
        return true;
      });
    else what = '';
  } else if (what === 'how') {
    if (howTo()) drawHowTo(G, goOn);
    else what = '';
  } else if (what === 'log') drawLog(G);
  else if (what === 'yield') drawYield(G);
  else if (what) drawMenu(G);
}
/** Every key belongs to it while it is open, except the one for the sound. */
export function pauseKey(G, e) {
  const k = e.key.toLowerCase(),
    d = { arrowup: -1, arrowleft: -1, arrowdown: 1, arrowright: 1 }[k] || (k === 'tab' ? (e.shiftKey ? -1 : 1) : 0);
  if (k === 'delete') return false;
  if (k === 'escape') {
    if (!e.repeat) stepBack();
    return true;
  }
  if (what === 'menu') {
    const L = rows(G);
    if (d) {
      pick = (pick + d + L.length) % L.length;
      SFX.tick();
    } else if ((uses(e) || k === ' ') && !e.repeat) {
      if (L[pick][2]) SFX.no();
      else L[pick][1]();
    }
  } else if (what === 'yield') {
    if (k === 'y' && !e.repeat) {
      what = '';
      G.giveUp();
    }
  } else if (what === 'log') {
    if (d) turnPage(count, d);
    else if ((uses(e) || k === 'l') && !e.repeat) goOn();
  } else if (uses(e) && !e.repeat) goOn();
  return true;
}
