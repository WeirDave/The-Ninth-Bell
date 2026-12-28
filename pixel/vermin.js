// Something small that lives in the halls. Now and then it sits at the foot of a wall ahead, looks up at the torch, and runs from it along the wall
// into the dark. It is a rat in the Undercroft, a mouse of bones in the Ossuary and a mouse of cinders in the Foundry. It can do nothing and be
// given nothing: it is only there. No drawing here: walk.js shows what `seen` says.

/** Its colours in each area. `r` are its ribs, or the cracks with the fire behind them, and what stands in `glow` shines by itself. */
export const COATS = {
  undercroft: { map: { b: '8a7466', B: '5c4a46', r: '74605a', e: 'c08a80', x: 'ffd080', n: 'c89088', t: 'a8706a' }, glow: 'x' },
  ossuary: { map: { b: 'e8dcb8', B: 'a89c7c', r: '4a4238', e: 'c8bc98', x: '88f0d0', n: 'd8cca8', t: 'c8bc98' }, glow: 'x' },
  foundry: { map: { b: '6a5450', B: '3a2c2e', r: 'ff8a30', e: '8a6458', x: 'ffe07a', n: '8a6458', t: 'c84a1c' }, glow: 'xr' },
};
/** What it looks like: two pictures of each, sitting, running across, and running away. Facing right. */
export const SHAPES = {
  sit: [
    [
      '..e....e..',
      '..ebbbbe..',
      '..bbbbbb..',
      '..bxbbxb..',
      '...bbbb...',
      '...bnnb...',
      '..bbbbbb..',
      '..bnbbnb..',
      '.bbbrrbbb.',
      '.bbbrrbbb.',
      '.bBbbbbBb.',
      '..nn..nn.t',
      '.......tt.',
    ],
    [
      '....e...e.',
      '....ebbbe.',
      '...bbbbbb.',
      '...bbxbbx.',
      '...bbbbbnn',
      '...bbbbb..',
      '..bbbbbb..',
      '..bbbnn...',
      '.bbrrrbbb.',
      '.bbrrrbbb.',
      '.bBbbbbBb.',
      '..nn..nn.t',
      '.......tt.',
    ],
  ],
  side: [
    [
      '.............ee...',
      '....bbbbbb..eebb..',
      '..bbrbbrbbbbbbbxb.',
      't.bbrbbrbbbbbbbbbn',
      '.tBBrBBrBBBBBBb...',
      '..BBBBBBBBBBB.....',
      '.nn..nn..nn..nn...',
    ],
    [
      '.............ee...',
      '....bbbbbb..eebb..',
      'tt.brbbrbbbbbbbxb.',
      '..tbrbbrbbbbbbbbbn',
      '..BBrBBrBBBBBBb...',
      '..BBBBBBBBBBB.....',
      '...nnn......nnn...',
    ],
  ],
  back: [
    [
      '...e..e...',
      '...ebbe...',
      '..bbbbbb..',
      '.bbbbbbbb.',
      '.bbbrrbbb.',
      'bbbbrrbbbb',
      'bBbbrrbbBb',
      '.BBBttBBB.',
      '..nn.t.n..',
      '......t...',
      '.....tt...',
    ],
    [
      '...e..e...',
      '...ebbe...',
      '..bbbbbb..',
      '.bbbbbbbb.',
      '.bbbrrbbb.',
      'bbbbrrbbbb',
      'bBbbrrbbBb',
      '.BBBttBBB.',
      '..n.t.nn..',
      '...t......',
      '...tt.....',
    ],
  ],
};

/** How close the torch may come, how fast it runs in squares a second, how far away it cannot be seen any more, and how long it takes to be gone in a crack. */
const NEAR = 2.7,
  FAST = 3.3,
  GONE = 9,
  CRACK = 0.3,
  WAYS = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
let own = null,
  next = 5;
const open = (level, x, y) => level.cells[y]?.[x] === '.';
const from = (me, x, y) => Math.hypot(x + 0.5 - me.x, y + 0.5 - me.y);

/** Nobody is there when the party comes to a level or back from a fight. The first one is soon seen. */
export function nobody() {
  own = null;
  next = 4 + Math.random() * 4;
}

/** Looks for a free square straight ahead with a wall beside it, not too close and not too far away. */
function settle(level, me) {
  const [a, b] = WAYS.map(d => [d, d[0] * Math.cos(me.a) + d[1] * Math.sin(me.a)]).sort((p, q) => q[1] - p[1])[0][0];
  if (a * Math.cos(me.a) + b * Math.sin(me.a) < 0.9) return null;
  const x = Math.floor(me.x),
    y = Math.floor(me.y),
    L = [];
  for (let n = 1; n < 8 && open(level, x + a * n, y + b * n); n++) {
    const X = x + a * n,
      Y = y + b * n;
    if (n < 4 || level.things.some(t => t.x === X && t.y === Y)) continue;
    for (const s of [1, -1]) if (level.cells[Y + a * s]?.[X - b * s] === '#') L.push({ cx: X, cy: Y, ox: -b * s * 0.3, oy: a * s * 0.3 });
  }
  return L[Math.floor(Math.random() * L.length)] || null;
}
/** The next square on its way: whichever is farthest from the party, never back, and never closer. */
function onward(level, me) {
  const far = from(me, own.cx, own.cy);
  return WAYS.map(([a, b]) => [own.cx + a, own.cy + b])
    .filter(([x, y]) => open(level, x, y) && !(x === own.px && y === own.py) && from(me, x, y) > far)
    .sort((p, q) => from(me, ...q) - from(me, ...p))[0];
}

/** `s` seconds pass. `me` is where the party stands and looks. */
export function stir(s, level, me) {
  if (!own) {
    if ((next -= s) > 0) return;
    next = 1;
    const p = settle(level, me);
    if (!p) return;
    own = { ...p, x: p.cx + 0.5 + p.ox, y: p.cy + 0.5 + p.oy, t: 0, stay: 5 + Math.random() * 5, run: false, out: 0 };
    next = 14 + Math.random() * 20;
    return;
  }
  own.t += s;
  const d = Math.hypot(own.x - me.x, own.y - me.y);
  if (own.out) {
    own.out += s / CRACK;
    if (own.out >= 1) own = null;
    return;
  }
  if (d > GONE) {
    own = null;
    return;
  }
  if (!own.run) {
    if (d > NEAR && own.t < own.stay) return;
    own.run = true;
    own.to = null;
  }
  for (let left = FAST * s; left > 0;) {
    if (!own.to) {
      const to = onward(level, me);
      if (!to) {
        own.out = 0.01;
        return;
      }
      own.px = own.cx;
      own.py = own.cy;
      [own.cx, own.cy] = to;
      own.to = [to[0] + 0.5 + own.ox, to[1] + 0.5 + own.oy];
    }
    const a = own.to[0] - own.x,
      b = own.to[1] - own.y,
      q = Math.hypot(a, b),
      k = Math.min(1, left / (q || 1));
    own.x += a * k;
    own.y += b * k;
    if (q) own.way = [a / q, b / q];
    left -= q || 0.01;
    if (k === 1) own.to = null;
  }
}
/** What there is to see: where it is, which picture, turned round or not, and how much of it is left, or null. `a` is where the party looks. */
export function seen(a) {
  if (!own) return null;
  const { x, y, t, run, way } = own,
    fade = 1 - own.out;
  if (!run || !way) return { x, y, fade, k: 'sit', n: t % 2.6 < 1.5 ? 0 : 1, flip: false };
  const over = -Math.sin(a) * way[0] + Math.cos(a) * way[1];
  return { x, y, fade, k: Math.abs(over) > 0.3 ? 'side' : 'back', n: Math.floor(t * 11) % 2, flip: over < 0 };
}
