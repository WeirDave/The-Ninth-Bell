// The map: a sheet of parchment with the level drawn on it in ink, seen from the same side as the game itself.
// The small round map and the large one share the drawing. The signs for people, stairs and so on are laid over it.
import { LEVELS } from './data.js';
import { dist } from './util.js';
import { isA } from '../pixel/classes.js';

const INK = '#3a2616',
  PAPER = '#cdb488',
  FLOOR_ = '#e9dbb4',
  WATER_ = '#7fa0a6';
const C = Math.SQRT1_2,
  TILT = 0.7,
  UP = Math.sqrt(1 - TILT * TILT);
/** Where a spot in the level comes to lie on the sheet, for squares of one unit. The camera looks from the +x +z corner, so that corner is at the bottom. */
export const iso = (x, z, y = 0) => [(x - z) * C, (x + z) * C * TILT - y * UP];
const uniso = (X, Y) => {
  const a = X / C,
    b = Y / C / TILT;
  return [(a + b) / 2, (b - a) / 2];
};
/** Always the same number from 0 to 1 for the same three, so that a stroke never jumps when the sheet is drawn again. */
const rnd = (a, b, c = 0) => {
  let t = (Math.imul((a * 7 + 71) | 0, 374761393) + Math.imul((b * 7 + 13) | 0, 668265263) + Math.imul(c + 5, 1440662683)) | 0;
  t = Math.imul(t ^ (t >>> 13), 1274126177);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
};
const SIDES = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

/**
 * The outlines of an area of squares, as closed loops of edges with the area on the right-hand side. Each edge has its two ends
 * and the square on its other side. Areas that only touch at a corner get separate outlines.
 */
export function outlines(area, x0, z0, x1, z1) {
  const inside = (x, z) => x >= x0 && z >= z0 && x < x1 && z < z1 && area(x, z);
  const from = new Map(),
    id = (x, z) => (z - z0 + 2) * (x1 - x0 + 5) + x - x0 + 2;
  for (let z = z0; z < z1; z++)
    for (let x = x0; x < x1; x++)
      if (inside(x, z))
        SIDES.forEach(([a, b], k) => {
          if (inside(x + a, z + b)) return;
          const e = { x: x + (k === 1 || k === 2), z: z + (k > 1), dx: [1, 0, -1, 0][k], dz: [0, 1, 0, -1][k], ox: x + a, oz: z + b };
          const i = id(e.x, e.z);
          if (from.has(i)) from.get(i).push(e);
          else from.set(i, [e]);
        });
  const L = [];
  for (const E of from.values())
    while (E.length) {
      const loop = [E.pop()];
      for (let e = loop[0]; ;) {
        const N = from.get(id(e.x + e.dx, e.z + e.dz));
        if (!N?.length) break;
        const k =
          N.length > 1
            ? Math.max(
                0,
                N.findIndex(n => n.dx === -e.dz && n.dz === e.dx),
              )
            : 0;
        e = N.splice(k, 1)[0];
        loop.push(e);
      }
      L.push(loop);
    }
  return L;
}
/** The points of an outline: square corners for masonry, and a rounded line for rock, roads and water. `e` is the edge that the line from this point to the next runs along. */
function points(loop, round) {
  if (!round) return loop.map(e => ({ x: e.x, z: e.z, e }));
  let P = loop.map(e => ({ x: e.x + e.dx / 2, z: e.z + e.dz / 2, e }));
  const n = P.length;
  if (n > 6)
    for (let k = 0; k < 2; k++)
      P = P.map((p, i) => {
        const a = P[(i + n - 1) % n],
          b = P[(i + 1) % n];
        return { x: (a.x + p.x * 2 + b.x) / 4, z: (a.z + p.z * 2 + b.z) / 4, e: p.e };
      });
  return P;
}

/** A pen that takes places in the level. `s` is the size of a square in dots. */
class Pen {
  constructor(q, s) {
    this.q = q;
    this.s = s;
    q.lineJoin = q.lineCap = 'round';
  }
  at(x, z, y) {
    const [a, b] = iso(x, z, y);
    return [a * this.s, b * this.s];
  }
  path(P, close = true) {
    const q = this.q;
    q.beginPath();
    P.forEach(([x, z, y], i) => {
      const [a, b] = this.at(x, z, y);
      if (i) q.lineTo(a, b);
      else q.moveTo(a, b);
    });
    if (close) q.closePath();
  }
  fill(P, c) {
    this.path(P);
    this.q.fillStyle = c;
    this.q.fill();
  }
  line(P, w = 0.07, c = INK, close) {
    this.path(P, close || false);
    this.q.strokeStyle = c;
    this.q.lineWidth = Math.max(0.6, w * this.s);
    this.q.stroke();
  }
  /** A filled shape with a line round it. */
  shape(P, c, w = 0.07) {
    this.fill(P, c);
    this.line(P, w, INK, true);
  }
  /** An upright round thing or a flat one: a circle in dots, `r` in squares. */
  disc(x, z, y, r, c, flat = 1, w = 0.06) {
    const q = this.q,
      [a, b] = this.at(x, z, y);
    q.beginPath();
    q.ellipse(a, b, r * this.s, r * this.s * flat, 0, 0, 7);
    if (c) {
      q.fillStyle = c;
      q.fill();
    }
    if (w) {
      q.strokeStyle = INK;
      q.lineWidth = Math.max(0.6, w * this.s);
      q.stroke();
    }
  }
  /** A block, of which the top and the two sides towards the viewer can be seen. */
  box(x, z, w, d, h, c, y = 0) {
    const X = x + w,
      Z = z + d,
      H = y + h;
    this.shape(
      [
        [x, Z, y],
        [X, Z, y],
        [X, Z, H],
        [x, Z, H],
      ],
      shade(c, 0.86),
    );
    this.shape(
      [
        [X, z, y],
        [X, Z, y],
        [X, Z, H],
        [X, z, H],
      ],
      shade(c, 0.66),
    );
    this.shape(
      [
        [x, z, H],
        [X, z, H],
        [X, Z, H],
        [x, Z, H],
      ],
      c,
    );
  }
  /** A house with a pitched roof. `along` says whether the ridge runs along x. */
  house(x, z, w, d, h, rise, along, roof, wall = '#dcc79b') {
    const o = 0.3,
      X = x + w,
      Z = z + d,
      mx = x + w / 2,
      mz = z + d / 2,
      R = h + rise,
      e = h - (rise * o) / ((along ? d : w) / 2);
    this.shape(
      [
        [x, Z],
        [X, Z],
        ...(along
          ? [[X, Z, h]]
          : [
              [X, Z, h],
              [mx, Z, R],
            ]),
        [x, Z, h],
      ],
      wall,
    );
    this.shape(
      [
        [X, z],
        [X, Z],
        ...(along
          ? [
              [X, Z, h],
              [X, mz, R],
            ]
          : [[X, Z, h]]),
        [X, z, h],
      ],
      shade(wall, 0.74),
    );
    const back = along
      ? [
          [x - o, z - o, e],
          [X + o, z - o, e],
          [X + o, mz, R],
          [x - o, mz, R],
        ]
      : [
          [x - o, z - o, e],
          [x - o, Z + o, e],
          [mx, Z + o, R],
          [mx, z - o, R],
        ];
    const front = along
      ? [
          [x - o, Z + o, e],
          [X + o, Z + o, e],
          [X + o, mz, R],
          [x - o, mz, R],
        ]
      : [
          [X + o, z - o, e],
          [X + o, Z + o, e],
          [mx, Z + o, R],
          [mx, z - o, R],
        ];
    this.shape(back, shade(roof, along ? 0.8 : 1.12));
    this.shape(front, along ? roof : shade(roof, 0.82));
    // Rows of tiles.
    for (const [S, a] of [
      [back, 0.28],
      [front, 0.4],
    ])
      for (let k = 1; k < 4; k++) {
        const m = (p, q) => p.map((v, i) => v + ((q[i] - v) * k) / 4);
        this.line([m(S[0], S[3]), m(S[1], S[2])], 0.035, `rgba(40,22,10,${a})`);
      }
  }
  tree(x, z, k = 1, v = 0) {
    const g = ['#7d8653', '#6d7a4a', '#8a8a55'][Math.floor(v * 3)],
      r = 0.62 * k;
    this.line(
      [
        [x, z],
        [x, z, 0.7 * k],
      ],
      0.14,
    );
    if (v > 0.62) {
      const q = this.q;
      for (let i = 0; i < 2; i++) {
        const [a, b] = this.at(x, z, (0.35 + i * 0.8) * k),
          w = (0.62 - i * 0.16) * k * this.s;
        q.beginPath();
        q.moveTo(a - w, b);
        q.lineTo(a, b - w * 1.9);
        q.lineTo(a + w, b);
        q.closePath();
        q.fillStyle = '#66744c';
        q.fill();
        q.strokeStyle = INK;
        q.lineWidth = Math.max(0.6, 0.05 * this.s);
        q.stroke();
      }
      return;
    }
    this.disc(x, z, 1.15 * k, r, g, 0.95);
    const q = this.q,
      [a, b] = this.at(x, z, 1.15 * k);
    q.beginPath();
    q.arc(a, b, r * this.s * 0.62, 0.1, 1.7);
    q.strokeStyle = 'rgba(40,30,12,.5)';
    q.lineWidth = Math.max(0.5, 0.05 * this.s);
    q.stroke();
  }
}
const shades = new Map();
function shade(c, k) {
  const key = c + k;
  if (!shades.has(key)) {
    const n = parseInt(c.slice(1), 16);
    shades.set(
      key,
      '#' +
        [n >> 16, (n >> 8) & 255, n & 255]
          .map(v =>
            Math.min(255, (v * k) | 0)
              .toString(16)
              .padStart(2, '0'),
          )
          .join(''),
    );
  }
  return shades.get(key);
}

/** What can be seen of a dungeon so far: a hidden door looks like the rest of the wall. */
function ground(W) {
  const m = W.map,
    solid = (x, z) => {
      const t = m.g(x, z);
      return t === 0 || t === 3 || (!!W.doorAt.get(m.i(x, z))?.hidden && m.in(x, z));
    };
  return { solid, floor: (x, z) => m.in(x, z) && !!W.known[m.i(x, z)] && !solid(x, z) };
}
const ROUND = new Set(['cave', 'deep']);
const COLUMN =
  /pillar|statue|mourner|totem|candles|lamp|firepot|brazier|stoup|votive|barrel|urn|bucket|stalagmite|geode|glowcap|cauldron|patternbell/;
/** Bigger pieces of furniture stand higher than a table. */
const TALL = /shelf|rack|hoist|blast|throne|tent|furnace|pump|altar/;

function dungeon(pen, W) {
  const m = W.map,
    { solid, floor } = ground(W),
    round = ROUND.has(W.themeId),
    s = pen.s,
    q = pen.q,
    H = 0.95;
  const L = outlines(floor, 0, 0, m.w, m.h).map(l => points(l, round || W.themeId === 'bell')),
    wall = p => solid(p.e.ox, p.e.oz);
  // Short strokes round the outside of the walls stand for the rock.
  q.beginPath();
  for (const P of L)
    for (const p of P) {
      if (!wall(p)) continue;
      const { dx, dz } = p.e,
        nx = dz,
        nz = -dx,
        behind = nx + nz < 0;
      for (let i = 0; i < 4; i++) {
        const r = k => rnd(p.e.x * 3 + p.e.dx, p.e.z * 3 + p.e.dz, i * 7 + k),
          t = i / 4 + r(1) * 0.2,
          o = 0.1 + r(2) * 0.25,
          l = 0.3 + r(3) * 0.6,
          lean = (r(4) - 0.5) * 0.9,
          y = behind ? H : 0;
        const x = p.e.x + dx * t + nx * o,
          z = p.e.z + dz * t + nz * o,
          a = pen.at(x, z, y),
          b = pen.at(x + nx * l + dx * lean, z + nz * l + dz * lean, y);
        q.moveTo(...a);
        q.lineTo(...b);
      }
    }
  q.strokeStyle = 'rgba(58,38,22,.5)';
  q.lineWidth = Math.max(0.6, 0.06 * s);
  q.stroke();
  const areas = (A, c) => {
    q.beginPath();
    for (const P of A)
      P.forEach((p, i) => {
        const [a, b] = pen.at(p.x, p.z);
        if (i) q.lineTo(a, b);
        else q.moveTo(a, b);
      });
    q.fillStyle = c;
    q.fill('evenodd');
  };
  areas(L, FLOOR_);
  // The flags of a floor, or loose stones.
  q.beginPath();
  for (let z = 0; z < m.h; z++)
    for (let x = 0; x < m.w; x++)
      if (floor(x, z)) {
        if (round) {
          if (rnd(x, z, 1) < 0.25) {
            const [a, b] = pen.at(x + rnd(x, z, 2), z + rnd(x, z, 3));
            q.moveTo(a - 0.12 * s, b);
            q.lineTo(a, b - 0.1 * s);
            q.lineTo(a + 0.14 * s, b);
          }
          continue;
        }
        if (floor(x + 1, z)) {
          q.moveTo(...pen.at(x + 1, z));
          q.lineTo(...pen.at(x + 1, z + 1));
        }
        if (floor(x, z + 1)) {
          q.moveTo(...pen.at(x, z + 1));
          q.lineTo(...pen.at(x + 1, z + 1));
        }
      }
  q.strokeStyle = `rgba(90,62,34,${round ? 0.45 : 0.17})`;
  q.lineWidth = Math.max(0.5, 0.045 * s);
  q.stroke();
  const wet = (x, z) => m.g(x, z) === 2 && floor(x, z),
    pools = outlines(wet, 0, 0, m.w, m.h).map(l => points(l, true));
  if (pools.length) {
    areas(pools, WATER_);
    for (const P of pools)
      pen.line(
        P.map(p => [p.x, p.z]),
        0.05,
        '#40626a',
        true,
      );
    ripples(pen, wet, 0, 0, m.w, m.h, 0.3);
  }
  for (const P of L) {
    const n = P.length,
      back = [],
      edge = [],
      open = [];
    P.forEach((p, i) => {
      const b = P[(i + 1) % n];
      if (!wall(p)) {
        open.push([p, b]);
        return;
      }
      edge.push([p, b]);
      if (p.z - b.z + (b.x - p.x) > 0.001) back.push([p, b]);
    });
    // Where the floor goes on, but nobody has looked yet, it fades out.
    for (const [a, b] of open)
      for (const w of [0.9, 0.5])
        pen.line(
          [
            [a.x, a.z],
            [b.x, b.z],
          ],
          w,
          'rgba(205,180,136,.5)',
        );
    for (const [a, b] of back) {
      const c = Math.abs(b.x - a.x) > Math.abs(b.z - a.z) ? '#a98a5c' : '#8d7048';
      pen.fill(
        [
          [a.x, a.z],
          [b.x, b.z],
          [b.x, b.z, H],
          [a.x, a.z, H],
        ],
        c,
      );
      pen.line(
        [
          [a.x, a.z],
          [b.x, b.z],
          [b.x, b.z, H],
          [a.x, a.z, H],
        ],
        0.03,
        c,
        true,
      );
    }
    for (const [a, b] of back) {
      pen.line(
        [
          [a.x, a.z, H],
          [b.x, b.z, H],
        ],
        0.13,
      );
      pen.line(
        [
          [a.x, a.z],
          [b.x, b.z],
        ],
        0.04,
        'rgba(58,38,22,.6)',
      );
    }
    for (const [a, b] of edge)
      if (!back.some(k => k[0] === a))
        pen.line(
          [
            [a.x, a.z],
            [b.x, b.z],
          ],
          0.16,
        );
  }
  for (const p of near(m.props)) {
    const x = Math.floor(p.x),
      z = Math.floor(p.z),
      K = p.cells || [[x, z]];
    if (
      p.k === 'stairsDown' ||
      p.k === 'chest' ||
      p.k === 'lantern' ||
      !K.some(([a, b]) => floor(a, b)) ||
      !K.some(([a, b]) => m.block[m.i(a, b)])
    )
      continue;
    if (p.k === 'bell') {
      bell(pen, p);
      continue;
    }
    if (COLUMN.test(p.k) && K.length === 1) {
      const h = /pillar|statue/.test(p.k) ? 1 : 0.45,
        r = /pillar/.test(p.k) ? 0.36 : 0.24;
      pen.disc(p.x, p.z, 0, r, '#8d7048', TILT);
      const [a, b] = pen.at(p.x, p.z),
        w = r * s;
      q.fillStyle = '#a98a5c';
      q.fillRect(a - w, b - h * UP * s, w * 2, h * UP * s);
      pen.disc(p.x, p.z, h, r, '#c9b080', TILT);
      continue;
    }
    if (p.k === 'tree' || p.k === 'rubble') continue;
    const X = K.map(c => c[0]),
      Z = K.map(c => c[1]),
      x0 = Math.min(...X),
      z0 = Math.min(...Z),
      g = 0.16;
    pen.box(x0 + g, z0 + g, Math.max(...X) - x0 + 1 - g * 2, Math.max(...Z) - z0 + 1 - g * 2, TALL.test(p.k) ? 0.8 : 0.35, '#c2a672');
  }
  for (const p of m.props) if (p.k === 'bell' && !p.cells && !m.block[m.i(Math.floor(p.x), Math.floor(p.z))]) bell(pen, p);
}
/** Furthest away first, so that what stands in front is drawn over what stands behind. */
const near = L => [...L].sort((a, b) => a.x + a.z - b.x - b.z);
function bell(pen, p) {
  const q = pen.q,
    s = pen.s,
    [a, b] = pen.at(p.x, p.z, 0);
  q.beginPath();
  q.moveTo(a - 1.9 * s, b);
  q.bezierCurveTo(a - 1.1 * s, b - 0.8 * s, a - 1.4 * s, b - 3 * s, a, b - 3 * s);
  q.bezierCurveTo(a + 1.4 * s, b - 3 * s, a + 1.1 * s, b - 0.8 * s, a + 1.9 * s, b);
  q.quadraticCurveTo(a, b + 0.8 * s, a - 1.9 * s, b);
  q.fillStyle = '#b98b45';
  q.fill();
  q.strokeStyle = INK;
  q.lineWidth = Math.max(0.8, 0.12 * s);
  q.stroke();
}
function ripples(pen, wet, x0, z0, x1, z1, k) {
  const q = pen.q,
    s = pen.s;
  q.beginPath();
  for (let z = z0; z < z1; z++)
    for (let x = x0; x < x1; x++)
      if (wet(x, z) && rnd(x, z, 4) < k) {
        const [a, b] = pen.at(x + 0.5, z + 0.5);
        q.moveTo(a - 0.4 * s, b);
        q.quadraticCurveTo(a - 0.2 * s, b - 0.22 * s, a, b);
        q.quadraticCurveTo(a + 0.2 * s, b + 0.22 * s, a + 0.4 * s, b);
      }
  q.strokeStyle = 'rgba(38,66,74,.6)';
  q.lineWidth = Math.max(0.6, 0.06 * s);
  q.stroke();
}

const SHOP = '#a4553a',
  HOME = '#8f7a5a',
  SLATE = '#76828a',
  STONE = '#b9a988';
/** What the buildings of Vessen are called on the map. */
export const PLACES = {
  abbey: 'Abbey of Saint Orrin',
  school: 'School',
  forge: 'Forge',
  inn: 'Inn',
  infirmary: 'Infirmary',
  mill: 'Mill',
  mausoleum: 'Churchyard',
};
/** Where the name of a building hangs in the picture of the town: in front of the wall that has the door, above the heads of the people there. */
export const board = p => ({
  x: p.x + (p.face === 'e' ? p.w / 2 + 0.6 : 0),
  y: p.k === 'abbey' ? 5.6 : p.k === 'mausoleum' ? 3.4 : 3.9,
  z: p.z + (p.face === 'e' ? 0 : p.k === 'abbey' ? 1.2 : p.d / 2 + 0.6),
});
/** The buildings where somebody can help, or where the way goes on. Only these get a signpost while they are out of the picture. */
const WAYS = new Set(['inn', 'forge', 'school', 'infirmary', 'abbey']);
/**
 * Where each name board goes on a screen of w by h. `s` is where the picture shows the board, and `busy` holds the parts of the screen
 * that are taken by something else. A board out of sight comes to the edge, with the way to turn its arrow in degrees (0 is to the right).
 */
export function waymarks(boards, from, w, h, busy = [], text = 1) {
  const L = [],
    big = (w >= 2000 && h >= 1100 ? 1.32 : 1) * text,
    TALL = 40 * big,
    m = 16,
    half = p => (PLACES[p.k].length * 5.5 + 24) * big,
    hits = (x, y, q, H) => x + H > q.left && x - H < q.right && y > q.top && y - TALL < q.bottom,
    cx = w / 2,
    cy = h / 2;
  const free = (x, y, H) => x >= H + m && x <= w - H - m && y >= TALL + m && y <= h - m && !busy.some(q => hits(x, y, q, H)),
    clear = (x, y, H) => !L.some(o => Math.abs(o.x - x) < H + half(o.p) + 8 && Math.abs(o.y - y) < TALL + 8),
    out = [];
  const way = ({ b, s }) => {
    const [dx, dy] = iso(b.x - from.x, b.z - from.z),
      l = Math.hypot(dx, dy) || 1;
    return { dx: dx / l, dy: dy / l, ahead: (s.x - cx) * dx + (s.y - cy) * dy > 0 || l < 6, l };
  };
  // The boards in the picture come first, the nearest of them before the others. One that would lie on another moves up or down a little.
  for (const o of boards.map(o => ({ ...o, ...way(o) })).sort((a, b) => a.l - b.l)) {
    const H = half(o.p),
      { x, y } = o.s,
      up =
        o.ahead && free(x, y, H)
          ? [0, -0.5, 0.5, -1, 1, -1.5, 1.5].map(k => k * (TALL + 8)).find(k => free(x, y + k, H) && clear(x, y + k, H))
          : undefined;
    if (up !== undefined) L.push({ p: o.p, x, y: y + up });
    else if (WAYS.has(o.p.k)) out.push(o);
  }
  // A signpost goes out from the middle until something is in the way, and then back past every board that is already there. If that leaves no room, it tries a little to either side.
  for (const { p, dx, dy } of out) {
    const H = half(p);
    for (const a of [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6, 0.8, -0.8]) {
      const ex = dx * Math.cos(a) - dy * Math.sin(a),
        ey = dx * Math.sin(a) + dy * Math.cos(a),
        X = q => cx + ex * q,
        Y = q => cy + ey * q;
      let r = 0;
      while (r < w && free(X(r + 8), Y(r + 8), H)) r += 8;
      while (r > 0 && !clear(X(r), Y(r), H)) r -= 8;
      if (r < 48 || !free(X(r), Y(r), H)) continue;
      L.push({ p, x: X(r), y: Y(r), turn: Math.round((Math.atan2(dy, dx) * 180) / Math.PI / 5) * 5 });
      break;
    }
  }
  return L;
}
/** Moves names up or down until none of them lies on another. The first in the list stay where they are. Each has the middle of its lower edge at x and y, and is `w` by `h`. */
export function apart(L) {
  const done = [];
  for (const o of L) {
    const over = y => done.find(q => Math.abs(q.x - o.x) < (q.w + o.w) / 2 && y > q.y - q.h && y - o.h < q.y);
    let best = o.y;
    if (over(best) && !o.fixed) {
      let up = best,
        down = best,
        q;
      for (let i = 0; i < 40 && (q = over(up)); i++) up = q.y - q.h - 2;
      for (let i = 0; i < 40 && (q = over(down)); i++) down = q.y + o.h + 2;
      best = o.y - up <= down - o.y ? up : down;
    }
    o.y = best;
    done.push(o);
  }
  return L;
}
const PEAK = { abbey: 9, inn: 5, school: 4.6, forge: 4, infirmary: 4.4, mill: 4.6, mausoleum: 2.6 };

function town(pen, W, [x0, z0, x1, z1]) {
  const m = W.map,
    inside = (x, z) => x > 4 && x < 64 && z > 3 && z < 64;
  const road = (x, z) =>
    (m.in(x, z) && inside(x, z) && !!m.ft[m.i(x, z)]) ||
    (x < 6 && z > 40 && z < 45) ||
    (z > 61 && x > 33 && x < 38) ||
    (x > 63 && z > 35 && z < 40);
  const river = x => x > 64 && x < 70,
    loops = f => outlines(f, x0, z0, x1, z1).map(l => points(l, true).map(p => [p.x, p.z])),
    all = (L, c) => {
      for (const P of L) pen.fill(P, c);
    };
  pen.fill(
    [
      [4.6, 4],
      [64.6, 4],
      [64.6, 64.5],
      [4.6, 64.5],
    ],
    '#bcb27c',
  );
  const bank = f => {
      const P = [];
      for (let z = z0; z <= z1; z += 2) P.push([f + Math.sin(z * 0.35) * 0.25 + (rnd(z, f) - 0.5) * 0.3, z]);
      return P;
    },
    L = bank(64.8),
    R = bank(70);
  pen.fill([...L, ...[...R].reverse()], WATER_);
  pen.line(L, 0.1);
  pen.line(R, 0.1);
  ripples(pen, river, 0, z0, 70, z1, 0.16);
  const roads = loops(road);
  all(roads, '#dcc696');
  for (const P of roads) pen.line(P, 0.06, 'rgba(70,46,24,.75)', true);
  // Cobbles, and tufts of grass.
  const q = pen.q,
    s = pen.s;
  q.beginPath();
  for (let z = 0; z < m.h; z++)
    for (let x = 0; x < m.w; x++)
      if (inside(x, z) && !m.block[m.i(x, z)]) {
        const r = rnd(x, z, 6),
          [a, b] = pen.at(x + rnd(x, z, 7), z + rnd(x, z, 8));
        if (road(x, z)) {
          if (r < 0.5) {
            q.moveTo(a - 0.16 * s, b);
            q.quadraticCurveTo(a, b - 0.2 * s, a + 0.16 * s, b);
          }
        } else if (r < 0.13)
          for (const k of [-0.16, 0, 0.16]) {
            q.moveTo(a + k * s * 0.5, b);
            q.lineTo(a + k * s, b - (0.3 - Math.abs(k) * 0.5) * s);
          }
      }
  q.strokeStyle = 'rgba(70,50,24,.45)';
  q.lineWidth = Math.max(0.5, 0.045 * s);
  q.stroke();
  const D = [],
    add = (x, z, f) => D.push({ x, z, f });
  // The woods outside the walls go on to the edge of the sheet.
  for (let z = z0; z < z1; z += 2)
    for (let x = x0; x < x1; x += 2) {
      const X = x + rnd(x, z, 9) * 1.6,
        Z = z + rnd(x, z, 10) * 1.6;
      if (
        (X > 2.6 && X < 71.4 && Z > 2.6 && Z < 67) ||
        (X > 63 && X < 71.4) ||
        (Math.abs(Z - 43) < 2.4 && X < 36) ||
        (Math.abs(X - 36) < 3 && Z > 36) ||
        (Math.abs(Z - 38) < 2.6 && X > 36) ||
        rnd(x, z, 11) < 0.2
      )
        continue;
      add(X, Z, () => pen.tree(X, Z, 0.9 + rnd(x, z, 12) * 0.5, rnd(x, z, 13)));
    }
  for (const p of m.props) {
    const K = p.cells,
      x = K ? Math.min(...K.map(c => c[0])) : p.x - 0.5,
      z = K ? Math.min(...K.map(c => c[1])) : p.z - 0.5,
      w = K ? Math.max(...K.map(c => c[0])) - x + 1 : 1,
      d = K ? Math.max(...K.map(c => c[1])) - z + 1 : 1,
      put = f => add(x + w / 2, z + d / 2, f),
      along = (p.face === 'e' || p.face === 'w') === (p.gable === 'front');
    const home = (h, rise, c, wall) => put(() => pen.house(x + 0.35, z + 0.35, w - 0.7, d - 0.7, h, rise, along, c, wall));
    switch (p.k) {
      case 'house':
        home(p.st === 2 ? 2.7 : 1.7, 1.7, shade(HOME, [1, 0.9, 1.1][p.v % 3]));
        break;
      case 'inn':
        home(2.7, 2.1, SHOP);
        break;
      case 'school':
      case 'infirmary':
        home(2.4, 2, SHOP);
        break;
      case 'forge':
        home(1.8, 2, SHOP);
        break;
      case 'mill':
        put(() => {
          pen.house(x + 0.35, z + 0.35, w - 0.7, d - 0.7, 2.4, 2, along, SHOP);
          const [a, b] = pen.at(x + w, z + d / 2, 1),
            r = 1.35 * s;
          q.save();
          q.translate(a, b);
          q.transform(C, -C * TILT, 0, 1, 0, 0);
          q.beginPath();
          q.arc(0, 0, r, 0, 7);
          for (let i = 0; i < 4; i++) {
            const t = (i * Math.PI) / 4;
            q.moveTo(-Math.cos(t) * r, -Math.sin(t) * r);
            q.lineTo(Math.cos(t) * r, Math.sin(t) * r);
          }
          q.restore();
          q.strokeStyle = INK;
          q.lineWidth = Math.max(0.8, 0.13 * s);
          q.stroke();
        });
        break;
      case 'ruin':
        put(() => {
          pen.box(x + 0.3, z + 0.3, w - 0.6, 0.4, 1.5, STONE);
          pen.box(x + 0.3, z + 0.7, 0.4, d - 1, 0.9, STONE);
          pen.box(x + w - 0.7, z + 0.7, 0.4, 1.6, 1.2, STONE);
          pen.box(x + 1.6, z + d - 0.7, w - 3.2, 0.4, 0.5, STONE);
        });
        break;
      case 'abbey':
        put(() => {
          pen.house(21, 5, 30, 6.4, 3.6, 2.6, true, SLATE, '#cbbb98');
          for (let i = 0; i < 9; i++)
            if (i !== 4) {
              const a = 23.6 + i * 3.1;
              pen.shape(
                [
                  [a, 11.4, 0.7],
                  [a + 0.8, 11.4, 0.7],
                  [a + 0.8, 11.4, 2.3],
                  [a + 0.4, 11.4, 2.9],
                  [a, 11.4, 2.3],
                ],
                '#5a4a38',
                0.04,
              );
            }
          pen.house(33, 6, 6, 7.4, 4.6, 3, false, SLATE, '#cbbb98');
          pen.shape(
            [
              [35, 13.4],
              [37, 13.4],
              [37, 13.4, 1.8],
              [36, 13.4, 2.8],
              [35, 13.4, 1.8],
            ],
            '#4a3624',
          );
          pen.box(34, 5, 4, 4, 4.4, STONE, 4.2);
          spire(pen, 34, 5, 4, 8.6, 4.4);
        });
        break;
      case 'mausoleum':
        home(1.3, 0.8, '#a59a84', '#cbbb98');
        break;
      case 'shrine':
        put(() => pen.house(x + 0.1, z + 0.1, 0.8, 0.8, 0.9, 0.5, false, '#a59a84'));
        break;
      case 'lychgate':
        put(() => pen.house(x + 0.3, z + 0.6, w - 0.6, d - 1.2, 1.5, 1.1, true, HOME));
        break;
      case 'townwall':
        put(() => {
          const X = w === 1,
            n = X ? d : w;
          pen.box(x + (X ? 0.1 : 0), z + (X ? 0 : 0.1), X ? 0.8 : w, X ? d : 0.8, 1.9, STONE);
          for (let i = 0.15; i < n - 0.3; i += 1)
            pen.box(x + (X ? 0.1 : i), z + (X ? i : 0.1), X ? 0.8 : 0.5, X ? 0.5 : 0.8, 0.4, STONE, 1.9);
        });
        break;
      case 'gatehouse':
        put(() => {
          const X = w < d,
            t = 3,
            T = (a, b, h) => {
              pen.box(a, b, t, t, h, STONE);
              for (const [i, j] of [
                [0, 0],
                [2.3, 0],
                [0, 2.3],
                [2.3, 2.3],
              ])
                pen.box(a + i, b + j, 0.7, 0.7, 0.5, STONE, h);
            };
          T(x, z, 3.8);
          if (X) pen.box(x + 0.4, z + t, 2.2, d - t * 2, 2.9, STONE);
          else pen.box(x + t, z + 0.4, w - t * 2, 2.2, 2.9, STONE);
          const g = (k, y) => (X ? [x + 2.6, z + d / 2 + k, y] : [x + w / 2 + k, z + 2.6, y]);
          pen.shape([g(-1.2, 0), g(1.2, 0), g(1.2, 1.3), g(0.7, 2), g(0, 2.3), g(-0.7, 2), g(-1.2, 1.3)], '#4a3624');
          T(X ? x : x + w - t, X ? z + d - t : z, 3.8);
        });
        break;
      case 'yardwall':
        put(() => pen.box(x + (w === 1 ? 0.35 : 0), z + (d === 1 ? 0.35 : 0), w === 1 ? 0.3 : w, d === 1 ? 0.3 : d, 0.6, STONE));
        break;
      case 'gravestone':
        put(() => {
          pen.line(
            [
              [p.x, p.z],
              [p.x, p.z, 0.85],
            ],
            0.12,
          );
          const [a, b] = pen.at(p.x, p.z, 0.55);
          q.beginPath();
          q.moveTo(a - 0.24 * s, b);
          q.lineTo(a + 0.24 * s, b);
          q.stroke();
        });
        break;
      case 'well':
        put(() => {
          pen.disc(p.x, p.z, 0, 0.95, '#8d7048', TILT);
          pen.disc(p.x, p.z, 0.5, 0.95, STONE, TILT);
          pen.disc(p.x, p.z, 0.5, 0.62, '#4d6a70', TILT);
        });
        break;
      case 'stall':
        put(() => {
          pen.box(x + 0.1, z + 0.1, w - 0.2, d - 0.2, 0.6, '#b08a58');
          for (let i = 0; i < 4; i++) {
            const a = x - 0.1 + (i * (w + 0.2)) / 4,
              b = a + (w + 0.2) / 4;
            pen.shape(
              [
                [a, z - 0.2, 1.7],
                [b, z - 0.2, 1.7],
                [b, z + d + 0.3, 1.2],
                [a, z + d + 0.3, 1.2],
              ],
              i % 2 ? '#e9dbb4' : '#7c8a62',
              0.04,
            );
          }
        });
        break;
      case 'bridge':
        add(x + w / 2, 30, () => {
          pen.box(63.6, 35.7, 7, 4.6, 0.3, '#b8935e');
          for (let i = 0; i < 9; i++)
            pen.line(
              [
                [64.2 + i * 0.75, 35.7, 0.3],
                [64.2 + i * 0.75, 40.3, 0.3],
              ],
              0.04,
              'rgba(58,38,22,.6)',
            );
          for (const e of [35.7, 40.3])
            pen.line(
              [
                [63.6, e, 0.9],
                [70.6, e, 0.9],
              ],
              0.1,
            );
        });
        break;
      case 'barricade':
        put(() => {
          for (let i = 0; i < 4; i++) {
            const b = z + ((i + 0.5) * d) / 4;
            pen.line(
              [
                [p.x, b - 0.5, 0.3],
                [p.x, b + 0.5, 1.3],
              ],
              0.13,
            );
            pen.line(
              [
                [p.x, b + 0.5, 0.3],
                [p.x, b - 0.5, 1.3],
              ],
              0.13,
            );
          }
        });
        break;
      case 'pyre':
        put(() => {
          for (let i = 0; i < 3; i++) pen.box(x + 0.2, z + 0.3 + i * 0.5, 1.6, 0.3, 0.3 + (i % 2) * 0.3, '#7a5a38');
        });
        break;
      case 'cart':
      case 'woodpile':
        put(() => pen.box(x + 0.1, z + 0.2, 0.8, 0.6, 0.5, '#a07a4a'));
        break;
      case 'tree':
        if (m.in(x, z) && inside(x, z)) put(() => pen.tree(p.x, p.z, 1 + rnd(x, z, 12) * 0.3, rnd(x, z, 13)));
        break;
    }
  }
  for (const o of near(D)) o.f();
}
function spire(pen, x, z, w, y, h) {
  const X = x + w,
    Z = z + w,
    t = [x + w / 2, z + w / 2, y + h];
  pen.shape([[x, Z, y], [X, Z, y], t], SLATE);
  pen.shape([[X, z, y], [X, Z, y], t], shade(SLATE, 0.7));
}

/** Draws the level. The middle of the pen is at the corner of the first square. `see` is the part of the level that can come into view, in squares. */
export function draught(q, W, s, see) {
  const pen = new Pen(q, s);
  if (W.map.id === 'town') town(pen, W, see);
  else dungeon(pen, W);
}

/** The part of the sheet that has something on it, in squares: [left, top, right, bottom]. */
export function extent(W) {
  const m = W.map;
  if (m.id === 'town') return [iso(3, 67)[0], iso(4, 4)[1] - 1.5, iso(71, 3)[0], iso(71, 65)[1] + 0.5];
  const { floor } = ground(W);
  let b = null;
  for (let z = 0; z < m.h; z++)
    for (let x = 0; x < m.w; x++)
      if (floor(x, z)) {
        const [X, Y] = iso(x + 0.5, z + 0.5);
        b = b ? [Math.min(b[0], X), Math.min(b[1], Y), Math.max(b[2], X), Math.max(b[3], Y)] : [X, Y, X, Y];
      }
  b ||= [0, 0, 0, 0];
  return [b[0] - 2, b[1] - 2.6, b[2] + 2, b[3] + 2];
}

// ---- signs ----
/** Every sign has a name for the key. They are drawn round (0, 0), about twenty dots across. */
export const SIGNS = {
  lead: 'You',
  ally: 'Companion',
  quest: 'Has something to tell you',
  person: 'Someone to talk to',
  enemy: 'Enemy',
  boss: 'Boss',
  thrall: 'Under your control',
  up: 'Stairs up',
  down: 'Stairs down',
  door: 'Door',
  locked: 'Locked door',
  lit: 'Lit lantern',
  lantern: 'Dark lantern',
  chest: 'Chest',
  empty: 'Empty chest',
  trap: 'Trap',
  read: 'Something to read',
  altar: 'Altar',
};
export function sign(q, k, x, y, r = 1, rot = 0) {
  q.save();
  q.translate(x, y);
  q.scale(r, r);
  q.lineJoin = q.lineCap = 'round';
  q.lineWidth = 1.6;
  q.strokeStyle = '#1e120a';
  const P = (d, c) => {
      const p = new Path2D(d);
      if (c) {
        q.fillStyle = c;
        q.fill(p);
      }
      q.stroke(p);
    },
    disc = (R, c) => {
      q.beginPath();
      q.arc(0, 0, R, 0, 7);
      q.fillStyle = c;
      q.fill();
      q.stroke();
    };
  switch (k) {
    case 'lead':
    case 'ally': {
      const [a, b] = iso(Math.sin(rot), Math.cos(rot));
      q.rotate(Math.atan2(b, a) + Math.PI / 2);
      if (k === 'ally') q.scale(0.74, 0.74);
      q.strokeStyle = '#fff6dc';
      q.lineWidth = 5;
      P('M0-11 8 9 0 5-8 9Z');
      q.strokeStyle = '#1e120a';
      q.lineWidth = 1.6;
      P('M0-11 8 9 0 5-8 9Z', k === 'lead' ? '#c8281c' : '#2f62a8');
      break;
    }
    case 'quest':
    case 'person':
      P('M-7 9C-7 2-4 0 0 0S7 2 7 9Z', k === 'quest' ? '#f0b52c' : '#8fa274');
      q.beginPath();
      q.arc(0, -4, 4.4, 0, 7);
      q.fillStyle = k === 'quest' ? '#f0b52c' : '#8fa274';
      q.fill();
      q.stroke();
      break;
    case 'enemy':
      disc(5.5, '#c8281c');
      break;
    case 'thrall':
      disc(5.5, '#c85fa0');
      break;
    case 'boss':
      disc(9.5, '#c8281c');
      P('M-5 4-6-3-2.500 0 0-5 2.500 0 6-3 5 4Z', '#f6e3b0');
      break;
    case 'up':
    case 'down':
      P('M-10-10H10V10H-10Z', '#f2e4bd');
      q.save();
      if (k === 'down') q.scale(-1, 1);
      P('M-7 7V3H-3V-1H1V-5H7V7Z', k === 'up' ? '#b98b45' : '#6b4a2c');
      q.restore();
      break;
    case 'door':
    case 'locked':
      P('M-5 8V-3C-5-10 5-10 5-3V8Z', k === 'door' ? '#a8713a' : '#7a3a26');
      if (k === 'locked') {
        q.beginPath();
        q.arc(0, -1, 1.8, 0, 7);
        q.moveTo(0, 0);
        q.lineTo(0, 4);
        q.strokeStyle = '#f6e3b0';
        q.stroke();
      }
      break;
    case 'lit':
    case 'lantern':
      if (k === 'lit') {
        const g = q.createRadialGradient(0, 0, 3, 0, 0, 17);
        g.addColorStop(0, 'rgba(90,175,255,.85)');
        g.addColorStop(1, 'rgba(90,175,255,0)');
        q.fillStyle = g;
        q.fillRect(-17, -17, 34, 34);
      }
      P('M-3-7C-3-11 3-11 3-7M-6-7H6L5 8H-5Z', k === 'lit' ? '#a9d8ff' : '#6d747a');
      P('M0-3C3 1 3 5 0 5S-3 1 0-3Z', k === 'lit' ? '#fff' : '#4a4f54');
      break;
    case 'chest':
    case 'empty':
      if (k === 'empty') q.globalAlpha = 0.55;
      P('M-8 7V-2C-8-8 8-8 8-2V7Z', k === 'chest' ? '#b9782f' : '#a99a7c');
      P('M-8-1H8M-1.500-2.500H1.500V2H-1.500Z', null);
      break;
    case 'trap':
      P('M0-9 9 7H-9Z', '#e0702c');
      P('M0-3V2M0 4.500V4.600');
      break;
    case 'read':
      P('M0-5C-3-7-6-7-9-6V6C-6 5-3 5 0 7 3 5 6 5 9 6V-6C6-7 3-7 0-5ZM0-5V7', '#f6ecd0');
      break;
    case 'altar':
      P('M-1.800-9H1.800V-4H6V-.5H1.800V9H-1.800V-.5H-6V-4H-1.800Z', '#f6ecd0');
      break;
  }
  q.restore();
}
/** Everything that gets a sign now, with the least important first, so that the party always lies on top. */
export function signs(g) {
  const W = g.world,
    m = W.map,
    K = (x, z) => W.known[m.i(Math.floor(x), Math.floor(z))],
    L = [],
    add = (k, o, n) => L.push({ k, x: o.x, z: o.z, rot: o.rot || 0, n });
  for (const o of W.doors) if (!o.hidden && !o.isOpen && K(o.x, o.z)) add(o.locked ? 'locked' : 'door', o);
  for (const u of g.uses) {
    if (u.gone?.() || !K(u.x, u.z)) continue;
    const l = u.label || '',
      D = LEVELS[g.levelId],
      to = id => LEVELS[id]?.n;
    if (/^Stairs up/.test(l)) add('up', u, to(D.up));
    else if (/^(Stairs down|Bronze door)/.test(l)) add('down', u, /^Bronze/.test(l) ? l : to(D.down));
    else if (/^Abbey door/.test(l)) add('down', u, to('l1'));
    else if (/^Pilgrim lantern/.test(l)) add(/light\)$/.test(l) ? 'lantern' : 'lit', u);
    else if (/^(Chest|Ironbound coffer)/.test(l)) add('chest', u);
    else if (l === 'Empty chest') add('empty', u);
    else if (/^Trap/.test(l)) add('trap', u);
    else if (l === 'Read') add('read', u);
    else if (/^Altar/.test(l)) add('altar', u);
  }
  // The whole of the last level can be seen from its stairs, so there people are named only from close by, as they are in the picture.
  const met = n => !(n.npc === 'ysolde' && !g.flag('founderDead')) && (m.id === 'town' || !W.outdoor || dist(n, g.lead) < 13);
  for (const n of g.npcs) if (K(n.x, n.z)) add(n.mark ? 'quest' : 'person', n, met(n) ? n.name : undefined);
  const track = g.party.some(p => p.up && isA(p.ch, 'ranger'));
  for (const f of g.foes)
    if (!f.dead && ((W.sees(f.x, f.z) && !W.outdoor) || (track && dist(f, g.lead) < 20))) add(f.boss ? 'boss' : 'enemy', f);
  for (const f of g.thralls) if (!f.dead) add('thrall', f);
  for (const p of g.party) if (!p.dead && p !== g.lead) add('ally', p);
  add('lead', g.lead);
  return L;
}

// ---- the two maps ----
function paper(q, w, h, k) {
  q.fillStyle = PAPER;
  q.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    const x = rnd(i, 1) * w,
      y = rnd(i, 2) * h,
      r = (0.05 + rnd(i, 3) * 0.2) * w,
      g = q.createRadialGradient(x, y, 0, x, y, r),
      c = i % 2 ? '120,84,40' : '244,228,186';
    g.addColorStop(0, `rgba(${c},.13)`);
    g.addColorStop(1, `rgba(${c},0)`);
    q.fillStyle = g;
    q.fillRect(x - r, y - r, r * 2, r * 2);
  }
  q.lineWidth = k * 0.7;
  for (let i = 0; i < 700; i++) {
    const x = rnd(i, 4) * w,
      y = rnd(i, 5) * h,
      a = rnd(i, 6) * 6.3,
      l = (3 + rnd(i, 7) * 9) * k;
    q.strokeStyle = i % 3 ? 'rgba(96,66,32,.13)' : 'rgba(255,244,210,.2)';
    q.beginPath();
    q.moveTo(x, y);
    q.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    q.stroke();
  }
}
/** Browner towards the edges, with a ruled frame. */
function border(q, w, h, k) {
  const v = q.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.hypot(w, h) * 0.54);
  v.addColorStop(0, 'rgba(70,40,14,0)');
  v.addColorStop(1, 'rgba(70,40,14,.55)');
  q.fillStyle = v;
  q.fillRect(0, 0, w, h);
  q.strokeStyle = INK;
  q.lineWidth = 2.4 * k;
  q.strokeRect(9 * k, 9 * k, w - 18 * k, h - 18 * k);
  q.lineWidth = 0.9 * k;
  q.strokeRect(14 * k, 14 * k, w - 28 * k, h - 28 * k);
}
/** The abbey stands at the north end of the town, which is the upper right of the picture. */
function compass(q, x, y, r) {
  q.save();
  q.translate(x, y);
  q.strokeStyle = INK;
  q.lineWidth = r * 0.035;
  q.lineJoin = 'round';
  const g = q.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.6);
  g.addColorStop(0, PAPER);
  g.addColorStop(1, 'rgba(205,180,136,0)');
  q.fillStyle = g;
  q.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 3.2);
  q.beginPath();
  q.ellipse(0, 0, r * 0.74, r * 0.74 * TILT, 0, 0, 7);
  q.fillStyle = '#e9dbb4';
  q.fill();
  q.stroke();
  const D = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ],
    pt = (a, b, l) => {
      const [X, Y] = iso(a, b);
      return [X * l, Y * l];
    };
  D.forEach(([a, b], i) => {
    const t = pt(a, b, r),
      l = pt(a + b, b - a, r * 0.2),
      n = pt(a - b, b + a, r * 0.2);
    for (const [e, c] of [
      [l, i ? '#e9dbb4' : '#d2664a'],
      [n, i ? INK : '#8c2a1a'],
    ]) {
      q.beginPath();
      q.moveTo(0, 0);
      q.lineTo(...e);
      q.lineTo(...t);
      q.closePath();
      q.fillStyle = c;
      q.fill();
      q.stroke();
    }
  });
  q.fillStyle = INK;
  q.font = `${r * 0.56}px "IM Fell English SC","IM Fell English",serif`;
  q.textAlign = 'center';
  q.textBaseline = 'middle';
  const [X, Y] = pt(0, -1, r * 1.32);
  q.fillText('N', X, Y);
  q.restore();
}
/** Finds a free place for a name next to its sign, and writes it there. */
function name(q, taken, t, x, y, at, size, style = '') {
  q.font = `${style} ${size}px "IM Fell English",serif`;
  q.textAlign = 'center';
  q.textBaseline = 'middle';
  const w = q.measureText(t).width + size * 0.3,
    h = size * 1.05;
  let best = null,
    bn = 1e9;
  at.forEach(([dx, dy], i) => {
    const X = x + dx + (Math.sign(dx) * w) / 2,
      Y = y + dy,
      b = [X - w / 2, Y - h / 2, X + w / 2, Y + h / 2];
    let n = i * 0.01;
    for (const o of taken)
      n += (Math.max(0, Math.min(b[2], o[2]) - Math.max(b[0], o[0])) * Math.max(0, Math.min(b[3], o[3]) - Math.max(b[1], o[1]))) / (h * h);
    const lim = size * 1.5;
    if (b[0] < lim || b[1] < lim || b[2] > q.canvas.width - lim || b[3] > q.canvas.height - lim) n += 50;
    if (n < bn) {
      bn = n;
      best = [X, Y, b];
    }
  });
  const [X, Y, b] = best;
  taken.push(b);
  q.lineJoin = 'round';
  q.strokeStyle = 'rgba(240,226,188,.92)';
  q.lineWidth = size * 0.3;
  q.strokeText(t, X, Y);
  q.fillStyle = '#24150a';
  q.fillText(t, X, Y);
}

/** Draws the large map over the whole of a canvas. `k` is the number of dots in a pixel of the page. Returns the signs that are on it. */
export function sheet(c, g, k = 1) {
  const q = c.getContext('2d'),
    w = c.width,
    h = c.height,
    W = g.world,
    B = extent(W),
    pad = 26 * k,
    s = Math.min((w - pad * 2) / (B[2] - B[0]), (h - pad * 2) / (B[3] - B[1]), 30 * k),
    ox = w / 2 - ((B[0] + B[2]) / 2) * s,
    oy = h / 2 - ((B[1] + B[3]) / 2) * s;
  const cs = [
      [0, 0],
      [w, 0],
      [0, h],
      [w, h],
    ].map(([X, Y]) => uniso((X - ox) / s, (Y - oy) / s)),
    see = [
      Math.floor(Math.min(...cs.map(p => p[0]))) - 3,
      Math.floor(Math.min(...cs.map(p => p[1]))) - 3,
      Math.ceil(Math.max(...cs.map(p => p[0]))) + 4,
      Math.ceil(Math.max(...cs.map(p => p[1]))) + 4,
    ];
  paper(q, w, h, k);
  q.save();
  q.translate(ox, oy);
  draught(q, W, s, see);
  q.restore();
  border(q, w, h, k);
  compass(q, w - 74 * k, h - 66 * k, 38 * k);
  const L = signs(g),
    at = (x, z, y) => {
      const [a, b] = iso(x, z, y);
      return [ox + a * s, oy + b * s];
    },
    r = Math.min(1.15, Math.max(0.8, s / k / 13)) * k,
    size = 17 * k,
    taken = L.map(o => {
      const [x, y] = at(o.x, o.z);
      return [x - 9 * r, y - 10 * r, x + 9 * r, y + 10 * r];
    });
  taken.push([w - 130 * k, h - 118 * k, w, h]);
  for (const o of L) sign(q, o.k, ...at(o.x, o.z), r, o.rot);
  if (W.map.id === 'town')
    for (const p of W.map.props)
      if (PLACES[p.k]) {
        const X = p.cells.map(e => e[0]),
          Z = p.cells.map(e => e[1]),
          x = (Math.min(...X) + Math.max(...X) + 1) / 2,
          z = (Math.min(...Z) + Math.max(...Z) + 1) / 2;
        name(
          q,
          taken,
          PLACES[p.k],
          ...at(x, z, PEAK[p.k] * 0.5),
          p.k === 'abbey'
            ? [[0, -5.6 * s]]
            : [
                [0, 0],
                [0, -1.6 * s],
                [0, 1.8 * s],
                [-3 * s, 0],
                [3 * s, 0],
              ],
          p.k === 'abbey' ? size * 1.35 : size * 1.1,
        );
      }
  // A group whose members all go by the same name is named once.
  for (const o of L)
    if (o.n && !L.some((p, i) => p.n === o.n && i < L.indexOf(o) && dist(p, o) < 8)) {
      const [x, y] = at(o.x, o.z),
        a = 19 * r,
        b = 12 * r;
      name(
        q,
        taken,
        o.n,
        x,
        y,
        [
          [b, 0],
          [-b, 0],
          [0, a],
          [0, -a],
          [b, a],
          [-b, a],
          [b, -a],
          [-b, -a],
          [0, a * 1.8],
          [0, -a * 1.8],
          ...[1.9, 2.8, 3.7].flatMap(k => [
            [b, a * k],
            [-b, a * k],
            [b, -a * k],
            [-b, -a * k],
          ]),
        ],
        size,
        'italic',
      );
    }
  return new Set(L.map(o => o.k));
}

/** The small round map. The drawing of the level is kept, and made again only when there is more to show. */
export class Small {
  constructor() {
    this.cv = document.createElement('canvas');
    this.s = 15;
  }
  chart(W, dirty) {
    const m = W.map,
      s = this.s;
    let sig = 0;
    for (const b of m.block) sig += b;
    for (const o of W.doors) sig += o.hidden ? 1e4 : 0;
    this.stale ||= dirty || this.sig !== sig;
    const n = performance.now();
    // Exploring uncovers something new many times a second, and a drawing takes most of a frame.
    if (this.W === W && (!this.stale || n - this.at < 250)) return this.cv;
    this.W = W;
    this.sig = sig;
    this.stale = false;
    this.at = n;
    const e = m.id === 'town' ? 18 : 2,
      a = iso(-e, m.h + e)[0],
      b = iso(-e, -e)[1] - 3,
      r = iso(m.w + e, -e)[0],
      t = iso(m.w + e, m.h + e)[1],
      c = this.cv,
      w = Math.ceil((r - a) * s),
      h = Math.ceil((t - b) * s),
      q = c.getContext('2d');
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    this.ox = -a * s;
    this.oy = -b * s;
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.fillStyle = PAPER;
    q.fillRect(0, 0, w, h);
    q.translate(this.ox, this.oy);
    draught(q, W, s, [-e, -e, m.w + e, m.h + e]);
    return c;
  }
  draw(c, g, dirty) {
    const q = c.getContext('2d'),
      R = c.width / 2,
      s = this.s,
      b = this.chart(g.world, dirty),
      [hx, hy] = iso(g.lead.x, g.lead.z);
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.clearRect(0, 0, R * 2, R * 2);
    q.save();
    q.beginPath();
    q.arc(R, R, R - 2, 0, 7);
    q.clip();
    q.fillStyle = PAPER;
    q.fillRect(0, 0, R * 2, R * 2);
    q.drawImage(b, Math.round(R - hx * s - this.ox), Math.round(R - hy * s - this.oy));
    for (const o of signs(g)) {
      const [x, y] = iso(o.x, o.z),
        X = R + (x - hx) * s,
        Y = R + (y - hy) * s;
      if (Math.hypot(X - R, Y - R) < R + 20) sign(q, o.k, X, Y, 1.45, o.rot);
    }
    const v = q.createRadialGradient(R, R, R * 0.5, R, R, R);
    v.addColorStop(0, 'rgba(50,28,10,.1)');
    v.addColorStop(1, 'rgba(40,20,6,.62)');
    q.fillStyle = v;
    q.fillRect(0, 0, R * 2, R * 2);
    q.restore();
  }
}
