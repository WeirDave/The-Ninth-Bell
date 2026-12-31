// The page "Help", which the title and the menu of a game lead to: the guides, where to report a problem, and "About".
import { W, CR, DIM, GOLD, OR, big, button, cursorAt, icon, inBox, panel, text, ui, wash, wideButton, wrap } from './draw.js';
import { SFX } from './sound.js';
import { about, drawAbout } from './about.js';
import { FIRST, MANUAL, SUPPORT } from './credits.js';
import { PIXEL } from './keep.js';
import { report } from './report.js';
import { VERSION_NOW } from './versions.js';

/** Whether the page is open. Called without a value, it only says so. */
let open = false,
  /** What became of a report. */
  said = '';
export const helpPage = v => {
  const was = open;
  if (v !== undefined && v !== was) {
    open = v;
    said = '';
    SFX.tick();
  }
  return was;
};
/** Opens a page on the web beside the game. */
const go = to => {
  SFX.tick();
  window.open(to, '_blank', 'noopener,noreferrer');
};
/** Heading, and its cards as [picture, name, what is there, address]. The one without an address is the report. */
const PARTS = [
  [
    'Learn to play',
    ['map_lit', 'Getting started', 'The first hour, step by step, for somebody new to games like this.', FIRST],
    ['map_note', 'User manual', 'All the rules, keys, classes, spells, weapons and prices.', MANUAL],
  ],
  [
    'Problems and questions',
    ['map_trap', 'Report a problem', 'Opens a form and saves a log file. Drag the file into the form. Needs a free GitHub account.'],
    ['event', 'Get help', 'Answers to common problems, and where to ask.', SUPPORT],
  ],
];
const send = G => {
  SFX.tick();
  said = report(PIXEL, G.toFile);
};
function card(x, y, w, h, [k, name, says], f) {
  const on = inBox({ x, y, w, h }),
    L = wrap(says, w - 54),
    top = y + Math.round((h - 12 - L.length * 10) / 2) + 1;
  panel(x, y, w, h, on ? GOLD : '#a88654', on ? '#4a2436' : '#1a1524');
  icon(k, x + 9, y + Math.round((h - 26) / 2), 2);
  text(x + 44, top, name, on ? GOLD : OR);
  L.forEach((l, i) => text(x + 44, top + 12 + i * 10, l, CR));
  button(x, y, w, h, f);
  ui.hot.at(-1).s = name;
}
export function drawHelpPage(G) {
  if (about()) {
    drawAbout();
    return;
  }
  wash();
  big(W / 2, 8, 'Help', '#ffd860', 2);
  PARTS.forEach(([head, ...L], r) => {
    const y = 34 + r * 70;
    text(12, y, head, GOLD);
    L.forEach((c, i) => card(10 + i * 232, y + 11, 228, 50, c, () => (c[3] ? go(c[3]) : send(G))));
  });
  text(12, 174, 'The game', GOLD);
  const version = VERSION_NOW ? `Pixel version ${VERSION_NOW}.` : 'The pixel version.';
  card(10, 185, 460, 34, ['core_toll', 'About', `${version} Who made it, the licenses, and what the game sends.`], () => about(true));
  if (said) wrap(said, W - 144).forEach((l, i) => text(12, 236 + i * 11, l, GOLD));
  else text(12, 246, 'The first four open on the web, in a new tab.', DIM);
  wideButton(W - 120, 238, 110, 'Done', () => helpPage(false));
  cursorAt('away');
}
