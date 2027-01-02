// The row at the bottom of the screen, in the look of a menu on a console of about 1992: the party, whoever is chosen from it, what the party has with it,
// and the ways to its pages. talk.js fills it outside a fight and view.js in one.
import {
  g,
  H,
  W,
  CR,
  DIM,
  GOLD,
  GREEN,
  OR,
  BLUE,
  button,
  fine,
  icon,
  inBox,
  mid,
  rect,
  right,
  short,
  text,
  touch,
  tw,
  ui,
  withKey,
} from './draw.js';
import { badges } from './badges.js';
import { nextXp, xpFor } from './party.js';

/** Where the row begins, and how high the windows in it are. */
export const Y = 231,
  TALL = 36;
/** Who is shown larger beside the portraits outside a fight. Whoever draws falls back on the first in line. */
export const bigger = { id: null };

const FILLS = {
    blue: ['383270', '181434'],
    lit: ['544a96', '2c245c'],
    red: ['7a2c3c', '421426'],
    dull: ['2c2840', '181426'],
    down: ['1c0810', '4a1c26'],
  },
  EDGES = {
    blue: ['#d8b070', '#7a5638'],
    lit: ['#ffe9a0', '#d89030'],
    red: ['#d8b070', '#7a5638'],
    dull: ['#6e5c5c', '#443a44'],
    down: ['#3a2220', '#ffe0a0'],
  },
  parts = s => [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16)),
  STEPS = 6,
  BANDS = Object.fromEntries(
    Object.entries(FILLS).map(([k, q]) => {
      const [a, b] = q.map(parts);
      return [k, Array.from({ length: STEPS }, (_, i) => a.map((v, j) => Math.round(v + ((b[j] - v) * i) / (STEPS - 1))))];
    }),
  );
/** A window with cut corners, lit from above, whose ground gets darker downwards in a few steps. `kind` is one of FILLS. */
export function plate(x, y, w, h, kind = 'blue') {
  const [light, dark] = EDGES[kind],
    at = i => Math.round((i * (h - 4)) / STEPS);
  rect(x + 1, y, w - 2, h, '#08060c');
  rect(x, y + 1, w, h - 2, '#08060c');
  rect(x + 2, y + 1, w - 4, 1, light);
  rect(x + 1, y + 2, 1, h - 4, light);
  rect(x + 2, y + h - 2, w - 4, 1, dark);
  rect(x + w - 2, y + 2, 1, h - 4, dark);
  BANDS[kind].forEach((c, i) => rect(x + 2, y + 2 + at(i), w - 4, at(i + 1) - at(i), c));
}
/** The ground that the windows stand on. */
export function ground() {
  rect(0, 227, W, H - 227, '#08060c');
  rect(0, 228, W, 1, '#d8b070');
  rect(0, 229, W, H - 229, '#15102a');
}

const INKS = {
    k: '120c16',
    b: 'c89858',
    o: '9a5c30',
    h: 'ffe0a0',
    d: '6a3a24',
    y: 'ffd050',
    g: 'd8981c',
    r: 'a83448',
    R: '6c1c2c',
    w: 'f0e6d0',
    f: 'ffffff',
    s: 'c8b48c',
    q: '8a7048',
    m: '5a7cd8',
    n: '2c4a9a',
    N: '1a2c64',
  },
  // Each fills 14 by 14 dots. One with 28 lines is painted in half dots.
  PICTURES = {
    bag: [
      '.....kkkk.....',
      '....kbbbbk....',
      '...kbkkkkbk...',
      '..kkbkkkkbkk..',
      '.kobbbbbbbbok.',
      'kooooooooooook',
      'kohoooooooodok',
      'kohooyyyyoodok',
      'kooooykkyooook',
      'kohooyyyyoodok',
      'kohoooooooodok',
      'kooddddddddook',
      '.koooooooooook',
      '..kkkkkkkkkk..',
    ],
    star: [
      '............................',
      '.............kk.............',
      '............khgk............',
      '............khgk............',
      '...........khhggk...........',
      '...........khhggk...........',
      '..........khhhgggk..........',
      '..........khhhgggk..........',
      '.......kkkhhhhggggkkk.......',
      '..kkkkkggghhhhggggyyykkkkk..',
      '.kggggggggghhhgggyyyyyyyyyk.',
      '..kyyggggggghhggyyyyyyyggk..',
      '...kyyyyggggghgyyyyyggggk...',
      '....kyyyyyygghgyyggggggk....',
      '.....kyyyyyyyyggggggggk.....',
      '......kyyyyggygyyggggk......',
      '.......kggggyyggyyyyk.......',
      '.......kggggyyggyyyyk.......',
      '......kggggyyygggyyyyk......',
      '......kgggyyyyggggyyyk......',
      '......kgggyyyyggggyyyk......',
      '......kggyyyykkggggyyk......',
      '......kgyyykk..kkgggyk......',
      '.....kgyykk......kkggyk.....',
      '.....kgkk..........kkyk.....',
      '......k..............k......',
      '............................',
      '............................',
    ],
    // A closed book of spells, with a star on its cover.
    spells: [
      '............................',
      '....kkkkkkkkkkkkkkkkkkkk....',
      '...kNNNNmmmmmmmmmmmmmyyyk...',
      '...kNNNNmnnnnnnnnnnnnnyykk..',
      '...kNNNNmnnnnnnnnnnnnnnywsk.',
      '...kNNNNmnnnnnnnnnnnnnnnwsk.',
      '...kggggmnnnnnnNNnnnnnnnwsk.',
      '...kNNNNmnnnnnnNNnnnnnnnwsk.',
      '...kNNNNmnnnnnnygnnnnnnnwsk.',
      '...kNNNNmnnnnnNygNnnnnnnwsk.',
      '...kNNNNmnnnNNyyggNNnnnnwsk.',
      '...kNNNNmNyyyyyyggggggNnwsk.',
      '...kNNNNmnNyyyyygggggNnnwsk.',
      '...kNNNNmnnNyyyyggggNnnnwsk.',
      '...kNNNNmnnnNyyygggNnnnnwsk.',
      '...kNNNNmnnnNyyygggNnnnnwsk.',
      '...kNNNNmnnnNyyygggNnnnnwsk.',
      '...kNNNNmnnnyyNnnNggnnnnwsk.',
      '...kNNNNmnnnyNnnnnNgnnnnwsk.',
      '...kggggmnnNnnnnnnnnNnnnwsk.',
      '...kNNNNmnnnnnnnnnnnnnnnwsk.',
      '...kNNNNmnnnnnnnnnnnnnnywsk.',
      '...kNNNNmnnnnnnnnnnnnnyywsk.',
      '...kNNNNmnnnnnnnnnnnnyyywsk.',
      '...kNNwwwwwwwwwwwwwwwwwwwwk.',
      '...kNNssssssssssssssssssssk.',
      '...kNNNNNNNNNNNNNNNNNNNNNNk.',
      '....kkkkkkkkkkkkkkkkkkkkkk..',
    ],
    // An open book with a quill, for the journal.
    book: [
      '......................kkffkk',
      '.....................kkffggk',
      '.....................kkfggfk',
      '....................kkffgffk',
      '...................kkffggfkk',
      '...................kkffgffkk',
      '..................kkffggfkk.',
      '..................kkfggffkk.',
      '..................kkfgffkk..',
      '..................kkggfkk...',
      '.....kkkkkk......kkfgfkk....',
      '.kkkkwwwwwwkk..kkwkggkwkkkk.',
      'krwwwwwwwwwwwkkwwkggkwwwwwRk',
      'krwwwwwwwwwwwsswwkgkwwwwwwRk',
      'krwwqqqqqqqwwsswkkkkwwwwwwRk',
      'krwwwwwwwwwwwsswkkkwwwwwwwRk',
      'krwwwwwwwwwwwsswkkkwwwwwwwRk',
      'krwwqqqqqqqwwsswwkwwwwwwwwRk',
      'krwwwwwwwwwwwsswwwwwwwwwwwRk',
      'krwwwwwwwwwwwsswwwwwwwwwwwRk',
      'krwwqqqqqqqwwsswqqqwwwwwwwRk',
      'krwwwwwwwwwwwsswwwwwwwwwwwRk',
      'krwwwwwwwwwwwsswwwwwwwwwwwRk',
      'krssssssssssssssssssssssssRk',
      'krrrrrrrrrrrrrrrrrrrrrrrrrrk',
      'kRRRRRRRRRRRRRRRRRRRRRRRRRRk',
      '.kkkkkkkkkkkkkkkkkkkkkkkkkk.',
      '............................',
    ],
  },
  drawn = {};
function picture(k, x, y) {
  const S = (drawn[k] ||= (() => {
    const S = fine(14, 14),
      q = S.getContext('2d'),
      d = 14 / PICTURES[k].length;
    PICTURES[k].forEach((r, j) =>
      [...r].forEach((c, i) => {
        if (!INKS[c]) return;
        q.fillStyle = '#' + INKS[c];
        q.fillRect(i * d, j * d, d, d);
      }),
    );
    return S;
  })());
  g.drawImage(S, x, y);
}
/** Head and shoulders of a picture of somebody, `k` times its size. */
function head(S, x, y, k, rows) {
  const [a, b] = S.face,
    n = Math.min(rows, S.height - b);
  g.drawImage(S, a + 1, b, 18, n, x, y, 18 * k, n * k);
}
const LOW = '#f0c050',
  GONE = '#ff7a6a',
  SHINE = { [GREEN]: '#b8ffb0', [LOW]: '#fff0a0', [GONE]: '#ffc0b0' },
  life = (hp, max) => (hp <= 0 ? GONE : hp / max < 0.5 ? LOW : GREEN);
function gauge(x, y, w, k, c, shine) {
  const n = Math.round((w - 2) * Math.max(0, Math.min(1, k)));
  rect(x, y, w, 5, '#08060c');
  rect(x + 1, y + 1, w - 2, 3, '#3a2a44');
  rect(x + 1, y + 1, n, 3, c);
  rect(x + 1, y + 1, n, 1, shine);
}

export const placeOf = i => ({ x: 4 + i * 43, y: Y, w: 42, h: TALL });
/**
 * The portrait at place `i`. `S` is the picture of that person. `o.on` frames it, `o.dim` makes it paler, `o.points` are
 * still to be spent, `o.better` marks something good in the bag, and `o.left` = [can walk, can act] `o.key`, which chooses that person, and `o.tags`, what affects them, are for a fight.
 */
export function face(i, S, name, hp, max, o = {}) {
  const { x, w, h } = placeOf(i),
    c = life(hp, max),
    lamp = (a, on, col) => {
      rect(a, Y + 4, 4, 4, '#08060c');
      rect(a + 1, Y + 5, 3, 3, on ? col : '#3a3048');
    };
  plate(x, Y, w, h, o.on || (o.live && inBox(placeOf(i))) ? 'lit' : 'blue');
  g.globalAlpha = o.dim ? 0.45 : 1;
  head(S, x + 3, Y + 3, 1, 16);
  g.globalAlpha = 1;
  right(x + w - 4, Y + 12, Math.max(0, hp), c);
  gauge(x + 3, Y + 20, w - 6, hp / max, c, SHINE[c]);
  mid(x + w / 2, Y + 26, short(name, w - 3), o.on ? GOLD : CR);
  if (o.better) {
    rect(x + 3, Y + 3, 6, 6, '#08060c');
    rect(x + 4, Y + 4, 4, 4, GREEN);
  }
  if (o.points) {
    rect(x + w - 12, Y + 1, 11, 11, '#08060c');
    rect(x + w - 11, Y + 2, 9, 9, GOLD);
    mid(x + w - 6, Y + 3, o.points, '#3a1c10', false);
  }
  if (o.key) text(x + 18, Y + 4, o.key, o.on ? GOLD : DIM);
  if (o.left) {
    lamp(x + w - 12, o.left[0], BLUE);
    lamp(x + w - 7, o.left[1], GOLD);
  }
  // They stand on the upper edge, because the window itself is full.
  if (o.tags) badges(o.tags, x, Y - 6, w);
}
/** A place in the party that is still free. */
export function nobody(i, f) {
  const { x, w, h } = placeOf(i);
  plate(x, Y, w, h, 'dull');
  mid(x + w / 2, Y + 14, 'Nobody', '#a094ae');
  if (f) button(x, Y, w, h, f);
}
export const WIDE = 122;
/** Somebody of the party larger: class and level, hit points, experience and weapon. `note` takes the place of the experience, and so do `tags`, what affects them in a fight. */
export function person(x, y, S, m, cls, hp, max, weapon, note = '', tags = []) {
  const X = x + 40,
    R = x + WIDE - 5,
    c = life(hp, max),
    from = xpFor(m.cls, m.level) || 0,
    to = nextXp(m);
  plate(x, y, WIDE, TALL);
  rect(x + 4, y + 3, 32, 30, '#08060c');
  rect(x + 5, y + 4, 30, 28, '#5a4a80');
  g.save();
  g.beginPath();
  g.rect(x + 5, y + 4, 30, 28);
  g.clip();
  head(S, x + 2, y + 4, 2, 14);
  g.restore();
  text(X, y + 2, short(m.name, R - X - 15), GOLD);
  text(X, y + 10, `${cls} ${m.level}`, CR);
  icon(weapon, R - 13, y + 2);
  text(X, y + 18, 'HP', OR);
  right(R, y + 18, `${Math.max(0, hp)}/${max}`, c);
  if (note) {
    text(X, y + 26, note, note[0] === 'A' ? '#ff9a7a' : '#ffe9a0');
    return;
  }
  if (tags.length) return badges(tags, X, y + 25, R - X + 1);
  text(X, y + 26, 'XP', OR);
  gauge(X + 15, y + 27, R - X - 15, to ? (m.xp - from) / (to - from) : 1, '#5890e8', '#b0d8ff');
}
/** What the party has with it, where it cannot be used at once. */
export function purse(x, w, gold, potions) {
  plate(x, Y, w, TALL);
  [
    ['gold', gold, 3],
    ['potion', potions, 19],
  ].forEach(([k, n, y]) => {
    icon(k, x + 4, Y + y);
    text(x + 20, Y + y + 4, n);
  });
}
/** Something the party has with it, to be used with a click or a key. */
export function supply(x, w, k, n, key, f) {
  plate(x, Y, w, TALL, !f ? 'dull' : inBox({ x, y: Y, w, h: TALL }) ? 'lit' : 'blue');
  icon(k, x + (w >> 1) - 8, Y + (touch ? 8 : 4));
  if (!f) rect(x + 2, Y + 2, w - 4, touch ? TALL - 4 : 18, '#201c30', 0.5);
  right(x + w - 4, Y + (touch ? 22 : 14), n, f ? '#fff' : DIM);
  if (!touch) mid(x + w / 2, Y + 25, short(key, w - 4), f ? CR : DIM);
  button(x, Y, w, TALL, f, { supply: k });
}
/** How high a way to one of the pages is. Two of them stand one above the other. */
const HALF = TALL / 2;
/** A way to one of the pages, with its picture, its name and its key, in the upper half of the row or the `lower` one. Without `f` it is out of use. `down` is the
 *  one whose page is open: it looks pressed, and closes that page. */
export function way(x, w, lower, k, s, key, f, glows = false, down = false) {
  const y = Y + (lower ? HALF : 0),
    on = f && inBox({ x, y, w, h: HALF }),
    X = k ? x + 18 : x + (w >> 1) - (tw(s) >> 1),
    Z = y + 6 + down;
  plate(x, y, w, HALF, !f ? 'dull' : down ? 'down' : on ? 'lit' : 'red');
  if (glows)
    for (const [a, b, c, d] of [
      [x + 2, y + 1, w - 4, 2],
      [x + 2, y + HALF - 3, w - 4, 2],
      [x + 1, y + 2, 2, HALF - 4],
      [x + w - 3, y + 2, 2, HALF - 4],
    ])
      rect(a, b, c, d, GOLD);
  if (k) picture(k, x + 3 + down, y + 2 + down);
  if (k && !f) rect(x + 2, y + 2, 16, HALF - 4, '#201c30', 0.55);
  // The key is the first letter of the name in another colour, or stands behind the name. One with a long name has no room.
  const c = !f ? '#a094ae' : on || down ? GOLD : CR,
    shows = !touch && f && key;
  if (shows && key === s[0]) {
    // Painted in two parts, but still one word for whoever reads the screen.
    const L = ui.words;
    L?.push({ x: X, y: Z, w: tw(s), h: 9, s, c });
    ui.words = null;
    text(X, Z, key, OR);
    text(X + tw(key) + 1, Z, s.slice(1), c);
    ui.words = L;
  } else {
    text(X, Z, s, c);
    if (shows && X + tw(s) + 4 + tw(key) <= x + w - 3) right(x + w - 4, Z, key, OR);
  }
  if (!f) return;
  button(x, y, w, HALF, f);
  ui.hot.at(-1).s = key ? withKey(key, s) : s;
}
/** The gold in the halls, where the potions and the camp have its place in the row. */
export function coins(x, y, n) {
  plate(x, y, tw(n) + 25, 17);
  icon('gold', x + 4, y + 2);
  text(x + 20, y + 5, n);
}
