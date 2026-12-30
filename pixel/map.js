// The large map: a sheet of parchment with the part of the level that has been seen drawn on it in ink.
import { CR, DIM, GOLD, g, W, canvas, clamp, fine, inBox, panel, mid, rect, right, text, touch, tw, wrap } from './draw.js';
import { GW, GH } from './rules.js';
import { emblem } from './icons.js';
import { outfit } from './outfit.js';
import { noise } from './noise.js';
import { K as LARGE, zoomed } from './large.js';
import { inside, keep, pinch, upon, whole } from './touch.js';

/** Where the sheet lies, below the name of the level. The key takes the left of it, and the level is drawn in what remains. */
export const SHEET = { x: 14, y: 27, w: W - 28, h: 195 },
  ASIDE = 114;
/** The cross on the upper right corner of the sheet, outside of where a level can be drawn. */
export const CROSS = { x: SHEET.x + SHEET.w - 10, y: 19, w: 19, h: 19 };
/** The part of the sheet with the level on it. It can be made larger, while the key beside it stays as it is. */
export const PANE = { x: SHEET.x + ASIDE + 2, y: SHEET.y, w: SHEET.w - ASIDE - 2, h: SHEET.h };
/** How much larger the level can be made. */
export const LARGEST = 5;
let view = whole(PANE.w, PANE.h);
const local = p => ({ x: p.x - PANE.x, y: p.y - PANE.y });
export const enlarged = () => view.k;
/** The whole level again. */
export const wholeMap = () => {
  view = whole(PANE.w, PANE.h);
};
/** The point of the map as `plot` lays it out that is seen at a point of the screen, or null beside a level that has been made larger. */
export function onMap(x, y) {
  if (view.k === 1) return [x, y];
  const p = local({ x, y });
  if (p.x < 0 || p.y < 0 || p.x >= PANE.w || p.y >= PANE.h) return null;
  const q = inside(view, p);
  return [q.x + PANE.x, q.y + PANE.y];
}
/** The map as it lies now, to go on from while two fingers are on it. */
export const mapView = () => view;
/** Two fingers have moved from `from` to `to` since the map lay as in `z`. */
export const spreadMap = (z, from, to) => {
  view = pinch(z, from.map(local), to.map(local), LARGEST);
};
export const pullMap = (dx, dy) => {
  view = keep({ ...view, x: view.x + dx, y: view.y + dy });
};
/** Makes the level `by` times as large, round a point of the screen. */
export const zoomMap = (by, x, y) => {
  const at = [
    { x: x - 50, y },
    { x: x + 50, y },
  ];
  spreadMap(view, at, [
    { x: x - 50 * by, y },
    { x: x + 50 * by, y },
  ]);
};
/** Puts a place of the level into the middle. */
export const centreMap = ({ k, ox, oy }, me) => {
  view = upon(view, view.k, local({ x: ox + me.x * k, y: oy + me.y * k }));
};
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
export const markOf = t => (t.lit ? 'map_lit' : MARK[t.k]);
/** What is used up has only a small cross where it stood. Stairs and a hidden door still lead somewhere after they have been used, and a lantern can be lit again. */
const spent = t => !!t.used && !['up', 'down', 'secret', 'lantern'].includes(t.k);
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
  ['map_note', 'To read'],
  ['event', 'Something odd'],
  ['map_trap', 'Trap'],
  ['map_secret', 'Hidden door'],
  ['ways', 'Unexplored'],
  ['spent', 'Already used'],
  ['fight', 'Enemies'],
  ['map_vault', 'Guarded vault'],
  ['boss', 'Boss'],
  ['map_won', 'Cleared room'],
];
/** What the key says, line by line: only what is on the map. */
export function keyOf({ things, rooms, ways = [] }) {
  const has = new Set([...things.map(t => (spent(t) ? 'spent' : markOf(t))), ...rooms.map(roomMark), ...(ways.length ? ['ways'] : [])]),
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
/** The small cross where something was used up. It is no wider than a hall, so that several close together can still be told apart. */
function spot(x, y) {
  const a = Math.round(x * 2) / 2 - 1.5,
    b = Math.round(y * 2) / 2 - 1.5;
  for (let i = 0; i < 3; i++) {
    rect(a + i, b + i, 1, 1, '#7a4a2c');
    rect(a + 2 - i, b + i, 1, 1, '#7a4a2c');
  }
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
  // In steps of half a dot, the finest the screen can show: with whole dots a tall level left a quarter of the sheet empty.
  const k = clamp(Math.floor(Math.min((SHEET.w - ASIDE - 24) / cw, (SHEET.h - 22) / ch) * 2) / 2, 2, 9);
  return {
    k,
    ox: Math.round(SHEET.x + ASIDE + (SHEET.w - ASIDE - cw * k) / 2 - x0 * k),
    oy: Math.round(SHEET.y + (SHEET.h - ch * k) / 2 - y0 * k),
  };
}
/** Half the width of a sign, with its outline. */
export const HALF = 7.5;
const REACH = 40;
let laid = null;
/**
 * Where everything on the map comes to lie: the measures of `fit`, and the signs as { t, x, y, ax, ay }, with x and y for the middle of the sign and
 * ax and ay for the place it stands for. A sign is much wider than a hall, so it lies beside the hall and never on another sign.
 */
export function plot(L, M) {
  const key = [
    M.cells.length,
    M.rooms.map(r => r.id + +!!r.cleared).join(),
    M.things.map(t => [t.x, t.y, +spent(t)].join('.')).join(),
  ].join('/');
  if (laid?.level === L && laid.key === key) return laid;
  const at = fit(M.cells),
    { k, ox, oy } = at,
    ways = waysOn(L, M.cells),
    { x: sx, y: sy, w, h } = SHEET;
  // What a sign would cover, summed up from the upper left corner, so that any box is four look-ups. Halls and rooms are kept apart.
  const cover = () => new Float64Array((w + 1) * (h + 1)),
    halls = cover(),
    rooms = cover(),
    put = (A, x, y, a, b, n) => {
      for (let j = Math.max(0, Math.floor(y - sy)); j < Math.min(h, Math.ceil(y - sy + b)); j++)
        for (let i = Math.max(0, Math.floor(x - sx)); i < Math.min(w, Math.ceil(x - sx + a)); i++) {
          const c = (j + 1) * (w + 1) + i + 1;
          A[c] = Math.max(A[c], n);
        }
    };
  for (const c of M.cells) put(L.cells[c.y][c.x] === 'r' ? rooms : halls, ox + c.x * k, oy + c.y * k, k, k, 1);
  for (const o of ways) {
    const a = ox + o.x * k,
      b = oy + o.y * k;
    put(halls, Math.min(a, a + o.dx * 13) - 1, Math.min(b, b + o.dy * 13) - 1, 2 + Math.abs(o.dx) * 13, 2 + Math.abs(o.dy) * 13, 3);
  }
  for (const A of [halls, rooms])
    for (let j = 1; j <= h; j++)
      for (let i = 1; i <= w; i++) A[j * (w + 1) + i] += A[(j - 1) * (w + 1) + i] + A[j * (w + 1) + i - 1] - A[(j - 1) * (w + 1) + i - 1];
  const sum = (A, x, y, r) => {
    const a = clamp(Math.round(x - r - sx), 0, w),
      b = clamp(Math.round(y - r - sy), 0, h),
      c = clamp(Math.round(x + r - sx), 0, w),
      d = clamp(Math.round(y + r - sy), 0, h),
      n = (i, j) => A[j * (w + 1) + i];
    return n(c, d) - n(a, d) - n(c, b) + n(a, b);
  };
  const signs = [],
    apartFrom = (x, y, a, b, n) => Math.abs(a - x) >= n || Math.abs(b - y) >= n;
  /** The middle of the mark of a room: near the middle of its floor, which can have any shape, and clear of the party and of the signs in it. */
  const roomSpot = (r, me) => {
    const F = M.cells
        .filter(c => c.x >= r.x && c.y >= r.y && c.x < r.x + GW && c.y < r.y + GH && L.cells[c.y][c.x] === 'r')
        .map(c => [ox + (c.x + 0.5) * k, oy + (c.y + 0.5) * k]),
      mx = F.reduce((n, c) => n + c[0], 0) / F.length,
      my = F.reduce((n, c) => n + c[1], 0) / F.length,
      full = (HALF * 2) ** 2;
    let best = [mx, my],
      least = Infinity;
    for (const [x, y] of [[mx, my], ...F]) {
      const cost =
        Math.hypot(x - mx, y - my) +
        (full - sum(rooms, x, y, HALF)) * (me ? 0.1 : 0.3) +
        (me ? Math.max(0, 13 - Math.hypot(ox + me.x * k - x, oy + me.y * k - y)) * 20 : 0) +
        signs.filter(s => !apartFrom(x, y, s.x, s.y, HALF * 2)).length * 1000;
      if (cost < least) {
        least = cost;
        best = [x, y];
      }
    }
    return best;
  };
  const marks = M.rooms.filter(roomMark).map(r => roomSpot(r)),
    free = (x, y) =>
      x - HALF > sx + ASIDE + 2 &&
      x + HALF < sx + w - 5 &&
      y - HALF > sy + 4 &&
      y + HALF < sy + h - 4 &&
      !(x + HALF > CROSS.x - 1 && y - HALF < CROSS.y + CROSS.h + 1) &&
      signs.every(s => apartFrom(x, y, s.x, s.y, HALF * 2 + 1)) &&
      marks.every(([a, b]) => apartFrom(x, y, a, b, HALF * 2));
  // The stairs are looked for most often, so they get the first choice.
  const first = t => (t.k === 'up' || t.k === 'down' ? 0 : 1);
  for (const t of M.things.filter(t => !spent(t)).sort((a, b) => first(a) - first(b))) {
    const ax = ox + (t.x + 0.5) * k,
      ay = oy + (t.y + 0.5) * k,
      within = L.cells[t.y]?.[t.x] === 'r';
    let best = null,
      least = Infinity;
    for (let dy = -REACH; dy <= REACH; dy++)
      for (let dx = -REACH; dx <= REACH; dx++) {
        const far = Math.hypot(dx, dy);
        if (far >= least) continue;
        const x = Math.round(ax) + dx,
          y = Math.round(ay) + dy;
        if (!free(x, y)) continue;
        // Lying partly on a hall or a room is better than a long line across half of the level.
        let cost = far + Math.max(0, far - 13) * 3 + sum(halls, x, y, HALF + 1) * 0.6 + sum(rooms, x, y, HALF + 1) * (within ? 0.05 : 0.35);
        for (let d = k + 2; d < far - HALF; d += 2) {
          const a = ax + (dx * d) / far,
            b = ay + (dy * d) / far;
          cost += (sum(halls, a, b, 1) + sum(rooms, a, b, 1)) * 2;
        }
        if (cost < least) {
          least = cost;
          best = { t, x, y, ax, ay };
        }
      }
    signs.push(best || { t, x: Math.round(ax), y: Math.round(ay), ax, ay });
  }
  return (laid = { ...at, level: L, key, ways, signs, roomSpot });
}
/** The sign under a point of the map, or undefined. */
export const signAt = ({ signs }, x, y) => signs.find(s => Math.abs(s.x - x) <= HALF && Math.abs(s.y - y) <= HALF);
/** Whether the party has been in a room. All of its floor is known from the first step into it, and a look through the door never shows all of it. */
export const been = (L, r, known) => {
  for (let y = r.y; y < r.y + GH; y++)
    for (let x = r.x; x < r.x + GW; x++) if (L.cells[y]?.[x] === 'r' && !known.has(x + ',' + y)) return false;
  return true;
};
const LINE = 9;
let written = null;
/**
 * The names of the rooms that the party has been in, as { r, L, x, y, w, h }: the lines, the middle and the size, all measured on the whole map. The
 * letters keep their size on the screen while the level is made larger, so there is more and more room for them. `marks` are the middles of the
 * signs of the rooms.
 */
export function namesOn(L, M, at, marks, k = view.k) {
  const key = [k, at.key, M.cells.length, marks.join()].join('/');
  if (written?.at === at && written.key === key) return written.names;
  const known = new Set(M.cells.map(c => c.x + ',' + c.y)),
    z = (k >= 2 ? LARGE : 1) / k,
    names = [],
    signs = [...at.signs.map(q => [q.x, q.y]), ...marks].map(([x, y]) => ({ x, y, w: HALF * 2, h: HALF * 2 })),
    over = (a, b) =>
      Math.max(0, Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2)) *
      Math.max(0, Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2));
  const floor = r => ({ x: at.ox + (r.x + GW / 2) * at.k, y: at.oy + (r.y + GH / 2) * at.k, w: GW * at.k, h: GH * at.k });
  for (const r of M.rooms.filter(q => q.name && been(L, q, known))) {
    // Without "The", which nearly all of them begin with.
    const s = r.name.replace(/^The /, ''),
      room = floor(r),
      others = M.rooms.filter(q => q !== r).map(floor),
      ways = new Map(s.split(' ').map((_, i, A) => wrap(s, Math.max(tw(A[i]), tw(A.slice(0, i + 1).join(' '))))).map(q => [q.join('/'), q])); // prettier-ignore
    let best = null,
      least = Infinity;
    for (const lines of ways.values()) {
      const w = (Math.max(...lines.map(tw)) + 4) * z,
        h = (lines.length * LINE + 1) * z;
      for (let dy = -room.h; dy <= room.h; dy += 2)
        for (let dx = -room.w; dx <= room.w; dx += 2) {
          const q = { r, L: lines, x: room.x + dx, y: room.y + dy, w, h };
          if (
            q.x - w / 2 < PANE.x + 1 ||
            q.x + w / 2 > PANE.x + PANE.w - 4 ||
            q.y - h / 2 < PANE.y + 3 ||
            q.y + h / 2 > PANE.y + PANE.h - 3
          )
            continue;
          // A name that reaches far beyond its room, or into the next one, could belong to either.
          let cost = Math.hypot(dx, dy) + (w * h - over(q, room)) * 0.25 + Math.max(0, w - room.w) * 2;
          for (const o of others) if (cost < least) cost += over(q, o) * 2;
          for (const o of signs) if (cost < least) cost += over(q, o) * 3 * k * k;
          for (const o of names) if (cost < least) cost += over(q, o) * 6 * k * k;
          if (cost < least) {
            least = cost;
            best = q;
          }
        }
    }
    if (best) names.push(best);
  }
  written = { at, key, names };
  return names;
}
/** Writes them, each on a strip of parchment so that furniture and halls below do not run into the letters. */
function write(names) {
  const { k } = view;
  g.save();
  g.beginPath();
  g.rect(PANE.x, PANE.y, PANE.w, PANE.h);
  g.clip();
  for (const n of names) {
    const x = PANE.x + view.x + (n.x - PANE.x) * k,
      y = PANE.y + view.y + (n.y - PANE.y) * k;
    if (
      x + (n.w * k) / 2 < PANE.x ||
      x - (n.w * k) / 2 > PANE.x + PANE.w ||
      y + (n.h * k) / 2 < PANE.y ||
      y - (n.h * k) / 2 > PANE.y + PANE.h
    )
      continue;
    const lines = () =>
      n.L.forEach((l, i) => {
        const Y = y - (n.L.length * LINE) / 2 + i * LINE;
        rect(x - tw(l) / 2 - 2, Y, tw(l) + 4, LINE, '#ecdfb8', 0.85);
        mid(x, Y + 1, l, '#2a1810', false);
      });
    if (k >= 2) zoomed(x, y, lines);
    else lines();
  }
  g.restore();
}
/** A thin line from a sign to the place it stands for, with a dot at that end. */
function lead({ x, y, ax, ay }) {
  const n = Math.ceil(Math.hypot(x - ax, y - ay) * 2);
  for (let i = 0; i <= n; i++)
    rect(Math.round((ax + ((x - ax) * i) / n) * 2) / 2 - 0.5, Math.round((ay + ((y - ay) * i) / n) * 2) / 2 - 0.5, 1, 1, INK);
  rect(Math.round(ax * 2) / 2 - 1, Math.round(ay * 2) / 2 - 1, 2, 2, INK);
}
function draught(L, M, { k, ox, oy }) {
  const c = fine(SHEET.w, SHEET.h),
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
          const n = Math.max(1, Math.floor(k) - 2),
            e = Math.floor(k - n) / 2;
          fill(a + e, b + e, n, n, '#7a5a38');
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
  right(W - 24, 4, touch ? 'Tap to walk, pinch to zoom' : 'Click to walk, wheel to zoom', DIM);
}
/** Draws the map over the picture. `M` is what has been seen, `arrow` draws the party, and `to` is where a click would send it (see mapWay). */
export function drawMap(L, M, me, arrow, to) {
  rect(0, 0, W, 227, '#0d0a14', 0.88);
  if (!M.cells.length) {
    cross();
    return;
  }
  const at = plot(L, M),
    { k, ox, oy } = at;
  const key = [M.cells.length, L.rooms.map(r => +!!r.cleared).join(''), k, ox, oy].join('/');
  if (!plan || planKey !== key || plan.level !== L) {
    plan = draught(L, M, at);
    plan.level = L;
    plan.known = new Set(M.cells.map(s => s.x + ',' + s.y));
    planKey = key;
  }
  const larger = view.k > 1,
    only = (x, y, w, h) => {
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
    };
  if (larger) {
    only(SHEET.x, SHEET.y, PANE.x - SHEET.x, SHEET.h);
    g.drawImage(plan, SHEET.x, SHEET.y);
    g.restore();
    only(PANE.x, PANE.y, PANE.w, PANE.h);
    g.translate(PANE.x + view.x, PANE.y + view.y);
    g.scale(view.k, view.k);
    g.translate(-PANE.x, -PANE.y);
  }
  g.drawImage(plan, SHEET.x, SHEET.y);
  const marked = M.rooms.filter(roomMark).map(r => [roomMark(r), at.roomSpot(r, me)]);
  for (const [m, p] of marked) mark(m, ...p);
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
  for (const { x, y, dx, dy } of at.ways) dots(ox + x * k, oy + y * k, dx, dy, drawn);
  for (const t of M.things) if (spent(t)) spot(ox + (t.x + 0.5) * k, oy + (t.y + 0.5) * k);
  at.signs.forEach(lead);
  for (const s of at.signs) mark(markOf(s.t), s.x, s.y);
  const x = ox + me.x * k,
    y = oy + me.y * k;
  arrow(x, y, 6, '#2a1410');
  arrow(x, y, 3.8, '#e02c2c');
  if (larger) g.restore();
  write(namesOn(L, M, at, marked.map(q => q[1]))); // prettier-ignore
  for (const { mark: m, s, y } of keyOf({ ...M, ways: at.ways })) {
    if (m === 'ways') dots(SHEET.x + 12, y, 1, 0);
    else if (m === 'spent') spot(SHEET.x + 19, y);
    else mark(m, SHEET.x + 19, y);
    text(SHEET.x + 32, y - 3, s, '#2a1810', false);
  }
  cross();
}
