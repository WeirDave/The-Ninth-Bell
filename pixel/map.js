// The large map: a sheet of parchment with the part of the level that has been seen drawn on it in ink.
import { CR, DIM, GOLD, g, W, canvas, clamp, inBox, panel, rect, right, text, touch } from './draw.js';
import { GW, GH } from './rules.js';
import { emblem } from './icons.js';
import { outfit } from './outfit.js';
import { noise } from './noise.js';

/** Where the sheet lies, below the name of the level. The key takes the left of it, and the level is drawn in what remains. */
export const SHEET = { x: 14, y: 27, w: W - 28, h: 195 },
  ASIDE = 114;
/** The cross on the upper right corner of the sheet, outside of where a level can be drawn. */
export const CROSS = { x: SHEET.x + SHEET.w - 10, y: 19, w: 19, h: 19 };
const INK = '#3e2818',
  PAPER = '#c4a878',
  TONE = { hall: ['#ecdfb8', '#e4d5aa'], safe: ['#dccfa4', '#d3c497'], risk: ['#d89c80', '#cd8f74'] };
const DOOR = '#8a4a24',
  RAISED = '#b99a68',
  STEPS = '#cbb07c',
  SHADOW = '#a48658';

const MARK = {
  up: 'map_up',
  down: 'map_down',
  lantern: 'map_lantern',
  note: 'map_note',
  chest: 'map_chest',
  event: 'event',
  trap: 'map_trap',
  secret: 'map_secret',
};
/** Things whose picture changes once they are used. The others only fade, except for a lantern, which is never used up. */
const SPENT = { chest: 'map_opened' };
export const markOf = t => (t.lit ? 'map_lit' : (t.used && SPENT[t.k]) || MARK[t.k]);
/** Stairs and a hidden door still lead somewhere after they have been used. */
const faded = t => !!t.used && !SPENT[t.k] && !['up', 'down', 'secret'].includes(t.k);
const ROOM = { crypt: 'fight', vault: 'map_vault', boss: 'boss' };
/** What a room is marked with: who holds it, or that it has been won. A quiet room never had anybody in it. */
export const roomMark = r => (!r.pack?.length ? null : r.cleared ? 'map_won' : ROOM[r.kind] || null);
/** The key, in the order it is written in. */
const KEY = [
  ['map_up', 'Stairs up'],
  ['map_down', 'Stairs down'],
  ['map_lit', 'Lit lantern'],
  ['map_lantern', 'Dark lantern'],
  ['map_chest', 'Chest'],
  ['map_opened', 'Opened chest'],
  ['map_note', 'To read'],
  ['event', 'Something odd'],
  ['map_trap', 'Trap'],
  ['map_secret', 'Hidden door'],
  ['ways', 'Unexplored'],
  ['faded', 'Already used'],
  ['fight', 'Enemies'],
  ['map_vault', 'Guarded vault'],
  ['boss', 'Boss'],
  ['map_won', 'Cleared room'],
];
/** What the key says, line by line: only what is on the map. */
export function keyOf({ things, rooms, ways = [] }) {
  const has = new Set([...things.map(t => (faded(t) ? 'faded' : markOf(t))), ...rooms.map(roomMark), ...(ways.length ? ['ways'] : [])]),
    L = KEY.filter(q => has.has(q[0]));
  const step = Math.min(17, Math.floor((SHEET.h - 14) / Math.max(1, L.length)));
  return L.map(([mark, s], i) => ({ mark, s, y: Math.round(SHEET.y + SHEET.h / 2 + (i - (L.length - 1) / 2) * step) }));
}

const SIDES = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
/**
 * Where a hall that has been seen goes on into squares that nobody has seen: the middle of each such opening, on the edge of the last square, and the
 * way it leads. A hidden door that has not been found is rock in `cells`, so it cannot be given away here.
 */
export function waysOn(L, seen) {
  const known = new Set(seen.map(s => s.x + ',' + s.y)),
    at = (x, y) => L.cells[y]?.[x] ?? '#',
    fresh = (x, y) => at(x, y) !== '#' && !known.has(x + ',' + y),
    halls = new Set(seen.filter(s => s.k === 'hall').map(s => s.x + ',' + s.y));
  // One or two empty squares in the corner of a wide hall lead nowhere, and dots there would send the party back for nothing.
  const leads = (x, y) => {
    const todo = [[x, y]],
      met = new Set([x + ',' + y]);
    for (const [a, b] of todo) {
      if (todo.length > 2 || at(a, b) !== '.' || (L.things || []).some(t => t.x === a && t.y === b && !t.hidden)) return true;
      for (const [i, j] of SIDES) {
        const k = a + i + ',' + (b + j);
        if (met.has(k) || !fresh(a + i, b + j)) continue;
        met.add(k);
        todo.push([a + i, b + j]);
      }
    }
    return todo.length > 2;
  };
  const W = [];
  for (const [dx, dy] of SIDES) {
    const open = (x, y) => halls.has(x + ',' + y) && fresh(x + dx, y + dy) && leads(x + dx, y + dy);
    for (const { x, y, k } of seen) {
      // Squares side by side are one wide opening, which is counted from its first square.
      const sx = Math.abs(dy),
        sy = Math.abs(dx);
      if (k !== 'hall' || !open(x, y) || open(x - sx, y - sy)) continue;
      let n = 1;
      while (open(x + sx * n, y + sy * n)) n++;
      W.push({ x: x + 0.5 + (sx * (n - 1)) / 2 + dx / 2, y: y + 0.5 + (sy * (n - 1)) / 2 + dy / 2, dx, dy });
    }
  }
  return W;
}

/** A picture with a dark outline round it, so that it stands out from the parchment. (x, y) is its middle. */
function mark(k, x, y) {
  g.drawImage(emblem(k, true), Math.round(x) - 7, Math.round(y) - 7);
}
function faint(k, x, y) {
  g.globalAlpha = 0.4;
  mark(k, x, y);
  g.globalAlpha = 1;
}

/** Three small dots in a row from (x, y), which is on the outline of a hall or in the key. They stop before anything that is drawn there. */
function dots(x, y, dx, dy, busy = () => false) {
  for (let i = 0; i < 3; i++) {
    const X = x + dx * (3 + i * 4),
      Y = y + dy * (3 + i * 4);
    if (busy(X, Y)) return;
    rect(Math.round(X) - 1, Math.round(Y) - 1, 2, 2, INK);
  }
}

let paper = null,
  plan = null,
  planKey = '';
/** An empty sheet: worn along its edges, with stains and fibres. */
function blank() {
  const { w, h } = SHEET,
    c = canvas(w, h),
    q = c.getContext('2d'),
    dot = (x, y, a, b, col) => {
      q.fillStyle = col;
      q.fillRect(x, y, a, b);
    };
  const bite = (n, s) => Math.floor(noise(n >> 2, s) * 2.2 + noise(n >> 4, s + 9) * 2);
  for (let y = 0; y < h; y++) {
    const a = bite(y, 1),
      b = bite(y, 2);
    dot(a, y, w - a - b, 1, PAPER);
    dot(a, y, 1, 1, '#6e4e2c');
    dot(w - b - 1, y, 1, 1, '#6e4e2c');
  }
  for (let x = 0; x < w; x++) {
    const a = bite(x, 3),
      b = bite(x, 4);
    q.clearRect(x, 0, 1, a);
    q.clearRect(x, h - b, 1, b);
    dot(x, a, 1, 1, '#6e4e2c');
    dot(x, h - b - 1, 1, 1, '#6e4e2c');
  }
  // The sheet is darker towards its edges, in dots that thin out.
  for (let y = 5; y < h - 5; y++)
    for (let x = 5; x < w - 5; x++) {
      const d = Math.min(x, y, w - 1 - x, h - 1 - y),
        n = noise(x, y);
      if (d < 22 && n < 0.5 * (1 - (d - 5) / 17)) dot(x, y, 1, 1, '#ae9060');
      else if (n > 0.992) dot(x, y, 1 + (n > 0.996), 1, '#b59866');
      else if (n > 0.986) dot(x, y, 2, 1, '#cfb486');
    }
  for (let y = 14; y < h - 14; y += 4) dot(ASIDE, y, 1, 2, '#7a5a38');
  return c;
}
/** The size of a square, and where the upper left corner of the level comes to lie. */
export function fit(cells) {
  const X = cells.map(c => c.x),
    Y = cells.map(c => c.y),
    x0 = Math.min(...X),
    y0 = Math.min(...Y),
    cw = Math.max(...X) + 1 - x0,
    ch = Math.max(...Y) + 1 - y0;
  const k = clamp(Math.floor(Math.min((SHEET.w - ASIDE - 24) / cw, (SHEET.h - 22) / ch)), 2, 9);
  return {
    k,
    ox: Math.round(SHEET.x + ASIDE + (SHEET.w - ASIDE - cw * k) / 2 - x0 * k),
    oy: Math.round(SHEET.y + (SHEET.h - ch * k) / 2 - y0 * k),
  };
}
function draught(L, M, { k, ox, oy }) {
  const c = canvas(SHEET.w, SHEET.h),
    q = c.getContext('2d'),
    X = x => ox - SHEET.x + x * k,
    Y = y => oy - SHEET.y + y * k;
  const fill = (x, y, w, h, col) => {
    q.fillStyle = col;
    q.fillRect(x, y, w, h);
  };
  q.drawImage((paper ||= blank()), 0, 0);
  // Each layer is finished before the next, or the ink round one square would run over its neighbour.
  for (const s of M.cells) fill(X(s.x) + 1, Y(s.y) + 1, k + 2, k + 2, SHADOW);
  for (const s of M.cells) fill(X(s.x) - 1, Y(s.y) - 1, k + 2, k + 2, INK);
  for (const s of M.cells) fill(X(s.x), Y(s.y), k, k, s.k === 'door' ? DOOR : TONE[s.k][(s.x + s.y) & 1]);
  const seen = new Set(M.cells.map(s => s.x + ',' + s.y));
  for (const R of L.rooms) {
    const F = outfit(L, R) || R.floor,
      high = (x, y) => F.h[y]?.[x] || 0;
    for (let y = 0; y < GH; y++)
      for (let x = 0; x < GW; x++) {
        if (!seen.has(R.x + x + ',' + (R.y + y))) continue;
        const h = high(x, y),
          a = X(R.x + x),
          b = Y(R.y + y);
        if (h) {
          fill(a, b, k, k, h > 8 ? RAISED : STEPS);
          if (h > 8)
            for (const [i, j] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ]) {
              if (x + i >= 0 && y + j >= 0 && x + i < GW && y + j < GH && high(x + i, y + j) < h)
                fill(i > 0 ? a + k - 1 : a, j > 0 ? b + k - 1 : b, i ? 1 : k, j ? 1 : k, '#7a5a38');
            }
        }
        if (F.props[x + ',' + y]) {
          const n = Math.max(1, k - 2);
          fill(a + ((k - n) >> 1), b + ((k - n) >> 1), n, n, '#7a5a38');
        }
      }
  }
  return c;
}
function cross() {
  const { x, y, w, h } = CROSS,
    on = inBox(CROSS);
  panel(x, y, w, h, on ? GOLD : '#a88654', on ? '#7a3040' : '#5a2430');
  for (let i = 0; i < 9; i++) {
    rect(x + 5 + i, y + 5 + i, i < 8 ? 2 : 1, 1, on ? GOLD : CR);
    rect(x + 13 - i, y + 5 + i, i ? 2 : 1, 1, on ? GOLD : CR);
  }
  right(W - 24, 4, touch ? 'Tap a place to walk there' : 'Click a place to walk there', DIM);
}
/** Draws the map over the picture. `M` is what has been seen, `arrow` draws the party, and `to` is where a click would send it (see mapWay). */
export function drawMap(L, M, me, arrow, to) {
  rect(0, 0, W, 227, '#0d0a14', 0.88);
  if (!M.cells.length) {
    cross();
    return;
  }
  const at = fit(M.cells),
    { k, ox, oy } = at;
  const key = [M.cells.length, L.rooms.map(r => +!!r.cleared).join(''), k, ox, oy].join('/');
  if (!plan || planKey !== key || plan.level !== L) {
    plan = draught(L, M, at);
    plan.level = L;
    plan.ways = waysOn(L, M.cells);
    plan.known = new Set(M.cells.map(s => s.x + ',' + s.y));
    planKey = key;
  }
  g.drawImage(plan, SHEET.x, SHEET.y);
  for (const r of M.rooms) {
    const m = roomMark(r);
    if (m) mark(m, ox + (r.x + GW / 2) * k, oy + (r.y + GH / 2) * k);
  }
  if (to?.way.length) {
    for (const [x, y] of to.way) rect(Math.round(ox + x * k) - 1, Math.round(oy + y * k) - 1, 2, 2, '#c02828');
    const n = Math.max(k, 5),
      x = Math.round(ox + (to.x + 0.5) * k - n / 2) - 1,
      y = Math.round(oy + (to.y + 0.5) * k - n / 2) - 1;
    for (const [a, b, w, h] of [
      [0, 0, n + 2, 1],
      [0, n + 1, n + 2, 1],
      [0, 0, 1, n + 2],
      [n + 1, 0, 1, n + 2],
    ])
      rect(x + a, y + b, w, h, '#c02828');
  }
  const drawn = (x, y) => plan.known.has(Math.floor((x - ox) / k) + ',' + Math.floor((y - oy) / k));
  for (const { x, y, dx, dy } of plan.ways) dots(ox + x * k, oy + y * k, dx, dy, drawn);
  // What is still of use lies on top of what is not.
  for (const old of [true, false])
    for (const t of M.things) if (faded(t) === old) (old ? faint : mark)(markOf(t), ox + (t.x + 0.5) * k, oy + (t.y + 0.5) * k);
  const x = ox + me.x * k,
    y = oy + me.y * k;
  arrow(x, y, 7, '#2a1410');
  arrow(x, y, 4.6, '#e02c2c');
  for (const { mark: m, s, y } of keyOf({ ...M, ways: plan.ways })) {
    if (m === 'ways') dots(SHEET.x + 12, y, 1, 0);
    else if (m === 'faded') faint('map_note', SHEET.x + 19, y);
    else mark(m, SHEET.x + 19, y);
    text(SHEET.x + 32, y - 3, s, '#2a1810', false);
  }
  cross();
}
