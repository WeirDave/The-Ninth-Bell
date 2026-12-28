// The twenty-sided die that is rolled when a choice can go well or badly. It is a real solid: twenty faces that turn in space, with the
// number that was rolled on the one that ends up in front.
import { g, W, CR, DIM, GOLD, OR, rect, text, tw, mid, wrap, big, wideButton, keyed } from './draw.js';
import { blend } from './shade.js';
import { ABILITY_NAME } from './party.js';

const { abs, min, max, floor, round, hypot, sin, cos, PI } = Math,
  PHI = (1 + 5 ** 0.5) / 2;
/** How long it tumbles, and when it strikes the table, in milliseconds. After that it lies there until somebody goes on. */
export const TUMBLE = 1100,
  KNOCKS = [260, 560, 800, 960];

// ---------- the solid
const scale = (a, k) => a.map(v => v * k),
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  unit = a => scale(a, 1 / hypot(...a));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  minus = (a, b) => a.map((v, i) => v - b[i]);
const CORNERS = [-1, 1]
  .flatMap(a =>
    [-PHI, PHI].flatMap(b => [
      [0, a, b],
      [a, b, 0],
      [b, 0, a],
    ]),
  )
  .map(unit);
/** Each face is three corners, and the direction it looks in. Faces that lie opposite each other add up to 21, as on any such die. */
export const FACES = (() => {
  const L = [],
    edge = min(...CORNERS.slice(1).map(c => hypot(...minus(c, CORNERS[0])))) + 0.01,
    near = (a, b) => hypot(...minus(CORNERS[a], CORNERS[b])) < edge;
  for (let a = 0; a < 12; a++)
    for (let b = a + 1; b < 12; b++)
      for (let c = b + 1; c < 12; c++)
        if (near(a, b) && near(b, c) && near(a, c)) {
          const at = [CORNERS[a], CORNERS[b], CORNERS[c]];
          L.push({ at, look: unit(at.reduce((s, v) => s.map((q, i) => q + v[i]))), n: 0 });
        }
  let n = 0;
  const ORDER = [1, 18, 7, 12, 5, 19, 8, 15, 4, 10];
  for (const f of L)
    if (!f.n) {
      f.n = ORDER[n++];
      L.find(q => dot(q.look, f.look) < -0.99).n = 21 - f.n;
    }
  return L;
})();
/** A solid from its faces, each a ring of corners. `order` numbers them, and `up` names the corner, or the edge, that points up when a face lies in front. */
const solid = (rings, order, edgeUp = false) =>
  rings.map((P, i) => {
    const at = P.map(c => c.slice()),
      mean = at.reduce((s, v) => s.map((q, j) => q + v[j] / at.length), [0, 0, 0]);
    return { at, look: unit(mean), n: order[i], top: minus(edgeUp ? at[0].map((v, j) => (v + at[1][j]) / 2) : at[0], mean) };
  });
/** The other dice of the classic rules, by how many sides they have. A pair of classes can have a hit die that is no solid, and has none here. */
export const SOLIDS = (() => {
  const T = [
      [1, 1, 1],
      [1, -1, -1],
      [-1, 1, -1],
      [-1, -1, 1],
    ].map(unit),
    X = [
      [1, 0, 0],
      [0, 1, 0],
      [-1, 0, 0],
      [0, -1, 0],
    ],
    Z = [
      [0, 0, 1],
      [0, 0, -1],
    ];
  const C = (a, b, c) => unit([a, b, c]),
    side = f =>
      [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ].map(([a, b]) => f(a, b));
  // The ten-sided die: a zigzag round the middle and a point at either end. This height of the zigzag makes its faces flat.
  const z = (1 - cos(PI / 5)) / (1 + cos(PI / 5)),
    R = i => [cos((i * PI) / 5) * 0.95, sin((i * PI) / 5) * 0.95, i % 2 ? z : -z],
    ten = [0, 1, 2, 3, 4];
  return {
    4: solid(
      [
        [T[0], T[1], T[2]],
        [T[0], T[3], T[1]],
        [T[0], T[2], T[3]],
        [T[1], T[3], T[2]],
      ],
      [4, 3, 2, 1],
    ),
    6: solid(
      [
        side((a, b) => C(a, b, 1)),
        side((a, b) => C(-a, b, -1)),
        side((a, b) => C(1, b, -a)),
        side((a, b) => C(-1, b, a)),
        side((a, b) => C(a, 1, -b)),
        side((a, b) => C(a, -1, b)),
      ],
      [6, 1, 5, 2, 4, 3],
      true,
    ),
    8: solid(
      Z.flatMap(e => X.map((p, i) => [e, p, X[(i + 1) % 4]])),
      [8, 2, 5, 3, 4, 6, 1, 7],
    ),
    10: solid(
      [
        ...ten.map(i => [[0, 0, 1], R(2 * i - 1), R(2 * i), R(2 * i + 1)]),
        ...ten.map(i => [[0, 0, -1], R(2 * i), R(2 * i + 1), R(2 * i + 2)]),
      ],
      [10, 7, 2, 5, 8, 6, 3, 1, 4, 9],
    ),
    20: FACES,
  };
})();
/** The three directions of a die that lies with face `n` in front and one of its corners pointing up. */
function resting(n, sides) {
  const f = SOLIDS[sides].find(q => q.n === n),
    t = f.top || f.at[0],
    up = unit(minus(t, scale(f.look, dot(t, f.look))));
  return [cross(up, f.look), up, f.look];
}
/** Turns a point round `axis`, which has a length of 1. */
const turned = (p, axis, a) => {
  const c = cos(a),
    s = sin(a),
    k = dot(axis, p) * (1 - c),
    q = cross(axis, p);
  return p.map((v, i) => v * c + q[i] * s + axis[i] * k);
};

const LIGHT = unit([-0.5, 0.75, 0.8]);
/** Fills a face row by row, in whole dots. No face of a die is hollow anywhere. */
function fill(P, c) {
  const top = floor(min(...P.map(p => p[1]))),
    low = floor(max(...P.map(p => p[1])));
  g.fillStyle = c;
  for (let y = top; y <= low; y++) {
    let a = 1e9,
      b = -1e9;
    for (let i = 0; i < P.length; i++) {
      const [x0, y0] = P[i],
        [x1, y1] = P[(i + 1) % P.length],
        Y = y + 0.5;
      if (y0 <= Y !== y1 <= Y) {
        const x = x0 + ((x1 - x0) * (Y - y0)) / (y1 - y0);
        a = min(a, x);
        b = max(b, x);
      }
    }
    if (b >= a) g.fillRect(round(a), y, max(1, round(b) - round(a)), 1);
  }
}
function edge([x0, y0], [x1, y1], c) {
  const n = max(abs(x1 - x0), abs(y1 - y0), 1);
  g.fillStyle = c;
  for (let i = 0; i <= n; i++) g.fillRect(floor(x0 + ((x1 - x0) * i) / n), floor(y0 + ((y1 - y0) * i) / n), 1, 1);
}

/** Where the spots of each number lie on a face, in thirds of it from the middle. */
export const SPOTS = {
  1: [[0, 0]],
  2: [
    [-1, 1],
    [1, -1],
  ],
  3: [
    [-1, 1],
    [0, 0],
    [1, -1],
  ],
  4: [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ],
  5: [
    [-1, 1],
    [1, 1],
    [0, 0],
    [-1, -1],
    [1, -1],
  ],
  6: [
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [1, 1],
    [1, 0],
    [1, -1],
  ],
};
/** How steeply a six-sided die is looked down on, in radians. */
const STEEP = 1.06;
/**
 * A six-sided die, with spots. It is read as on a table: the number that was rolled lies on top, and the die is looked down on, so that the top is by far the largest
 * face. It comes to rest square to the picture, because the edges of a slanted one this small are crooked, and its spots cannot be told apart.
 */
function drawCube(x, y, r, n, left, c) {
  const [side, up, look] = resting(n, 6),
    M = [side, look, scale(up, -1)],
    axis = unit([0.55, 1, 0.25]),
    S = sin(STEEP),
    C = cos(STEEP),
    EYE = [0, S, C],
    at = p =>
      turned(
        M.map(m => dot(p, m)),
        axis,
        -left * 15,
      ),
    put = p => [round(x + p[0] * r), round(y - (p[1] * C - p[2] * S) * r)];
  const L = SOLIDS[6]
    .map(f => {
      const A = f.at.map(at),
        half = (a, b) => minus(A[a], A[b]).map(v => v / 2);
      return { n: f.n, look: at(f.look), m: at(f.look).map(v => v * 0.577), u: half(1, 0), v: half(1, 2), P: A.map(put) };
    })
    .filter(f => dot(f.look, EYE) > 0.02)
    .sort((a, b) => dot(a.look, EYE) - dot(b.look, EYE));
  for (const f of L)
    for (const [i, j] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const P = f.P.map(p => [p[0] + i, p[1] + j]);
      fill(P, '#0c0912');
      P.forEach((p, k) => edge(p, P[(k + 1) % 4], '#0c0912'));
    }
  for (const f of L) {
    // The light falls from above: the top is bright, and the side below it stays in the shade.
    const l = f.look[1];
    fill(f.P, l > 0.4 ? blend(c, '#fff0c8', (l - 0.4) * 0.3) : blend(c, '#1c1034', (0.4 - l) * 0.9));
  }
  for (const f of L) f.P.forEach((p, k) => edge(p, f.P[(k + 1) % 4], blend(c, '#fff0c8', f.look[1] > 0.4 ? 0.5 : 0.15)));
  for (const f of L) {
    const top = !left && f.n === n;
    for (const [a, b] of SPOTS[f.n]) {
      const o = f.m.map((v, i) => v + (f.u[i] * a + f.v[i] * b) * 0.54);
      if (top) {
        const [X, Y] = put(o);
        g.fillStyle = '#fffaf0';
        g.fillRect(X - 1, Y - 2, 3, 4);
        g.fillRect(X - 2, Y - 1, 5, 2);
        continue;
      }
      // The front is seen at a slant, so its dots are flat, and too small for a drawn shape.
      if (!left) {
        const [X, Y] = put(o);
        g.fillStyle = blend(c, '#fff4d8', 0.3);
        g.fillRect(X - 1, Y, 3, 1);
        continue;
      }
      const k = 0.17;
      fill(
        [
          [-1, 0],
          [0, 1],
          [1, 0],
          [0, -1],
        ].map(([p, q]) => {
          const z = o.map((v, i) => v + (f.u[i] * p + f.v[i] * q) * k);
          return [x + z[0] * r, y - (z[1] * C - z[2] * S) * r];
        }),
        blend(c, '#fff4d8', 0.75),
      );
    }
  }
}
/** The die with its middle on (x, y) and `n` coming to the front, or to the top of one with six sides. `left` is how much of the tumbling is still to come, from 1 to 0. A small one has only the number in front, in small letters. */
export function drawDie(x, y, r, n, left = 0, c = '#5c4aa4', sides = 20) {
  if (sides === 6) return drawCube(x, y, r, n, left, c);
  const M = resting(n, sides),
    axis = unit([0.55, 1, 0.25]),
    at = p =>
      turned(
        M.map(m => dot(p, m)),
        axis,
        -left * 15,
      ),
    small = r < 24;
  const L = SOLIDS[sides]
    .map(f => ({ n: f.n, look: at(f.look), P: f.at.map(at).map(p => [x + p[0] * r, y - p[1] * r]) }))
    .filter(f => f.look[2] > 0.02)
    .sort((a, b) => a.look[2] - b.look[2]);
  for (const f of L)
    for (const [i, j] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ])
      fill(
        f.P.map(p => [p[0] + i, p[1] + j]),
        '#0c0912',
      );
  for (const f of L) {
    const l = dot(f.look, LIGHT);
    fill(f.P, l > 0.55 ? blend(c, '#fff0c8', (l - 0.55) * 0.7) : blend(c, '#1c1034', (0.55 - l) * 0.8));
  }
  for (const f of L) for (let i = 0; i < f.P.length; i++) edge(f.P[i], f.P[(i + 1) % f.P.length], blend(c, '#fff0c8', small ? 0.28 : 0.42));
  for (const f of L) {
    const mx = f.P.reduce((s, p) => s + p[0], 0) / f.P.length,
      my = f.P.reduce((s, p) => s + p[1], 0) / f.P.length;
    if (f.n === n && !left) {
      if (small) text(round(mx - (tw(n) - 1) / 2), round(my) - 3, n, '#fff4d8');
      else big(mx + 1, my - 7, String(n), '#fff4d8', 2);
    } else if (!small && f.look[2] > 0.6 && mx > 8 && mx < W - 8) text(mx - tw(f.n) / 2, my - 3, f.n, '#f0d8c0', false);
  }
}

/** One moment of a roll, `t` milliseconds after it began: `R` is { n, need }, and for a check also { check, score, mod }. `who` draws the one who rolls, with their feet on the point it is given, and `go` goes on once it has been read. */
export function drawRoll(R, name, t, who, go) {
  const k = min(1, t / TUMBLE),
    left = (1 - k) ** 2,
    down = k >= 1,
    ok = R.n >= R.need,
    X = W / 2,
    Y = 104,
    r = 38;
  rect(0, 0, W, 227, '#07050c', 0.93 * min(1, t / 160));
  who(X - 104, 150);
  mid(X, 36, `${name} rolls${R.check ? `: ${ABILITY_NAME[R.check]} check` : ''}`, OR);
  // It comes in from the right, and every bounce is lower than the one before.
  const from = [0, ...KNOCKS, TUMBLE],
    i = max(
      0,
      from.findLastIndex(q => q <= t),
    ),
    p = down ? 0 : (t - from[i]) / (from[i + 1] - from[i]);
  const x = X + left * 250,
    h = down ? 0 : [70, 40, 20, 8, 2][i] * (i ? 4 * p * (1 - p) : 1 - p * p);
  for (let j = -4; j <= 4; j++) {
    const w = round(r * (0.95 - h / 200) * (1 - (j / 5) ** 2) ** 0.5);
    rect(x - w, Y + r + 2 + j, w * 2, 1, '#000000', 0.5 - h / 200);
  }
  const since = t - TUMBLE,
    best = R.n === 20,
    worst = R.n === 1;
  if (down && (best || worst)) {
    const c = best ? '#ffd860' : '#e02838',
      far = min(1, since / 420);
    for (let a = 0; a < 28; a++) {
      const q = (a / 28) * 2 * PI,
        d = r + 6 + far * (24 + (a % 3) * 9);
      rect(X + cos(q) * d, Y + sin(q) * d, 2, 2, c, max(0.15, 1 - far * 0.7));
    }
    for (let a = 5; a > 0; a--)
      for (let y = -r - a * 3; y <= r + a * 3; y++) {
        const w = round(((r + a * 3) ** 2 - y * y) ** 0.5);
        rect(X - w, Y + y, w * 2, 1, c, 0.06);
      }
  }
  drawDie(x, Y - h, r, R.n, down ? 0 : left, down ? (best ? '#b07c1c' : worst ? '#5c0c1c' : ok ? '#2c7048' : '#a83244') : '#5c4aa4');
  if (!down) return;
  if (best || worst) big(X, 156, best ? 'Natural 20!' : 'Natural 1', best ? GOLD : '#ff7a6a', 2);
  else mid(X, 160, ok ? 'It is enough' : 'It is not enough', ok ? '#8af08a' : '#ff9a7a');
  if (best && R.bonus) bonus(R, 178, 2);
  else mid(X, best || worst ? 180 : 174, sum(R, 'Rolled'), CR);
  wideButton(X - 55, 202, 110, keyed('Go on'), go, true, 22);
}
/** The sum of a roll, in words: the die, what the score of whoever rolled adds or takes away, and what it took. */
function sum(R, word) {
  const { n, need, mod = 0, base = need + mod } = R,
    all = n + mod,
    add = mod ? ` ${mod > 0 ? '+' : '-'} ${Math.abs(mod)} ${ABILITY_NAME[R.check]} = ${all}` : '',
    // The first and the last number of the die do not care about the sum. It is said only where the sum would say otherwise.
    but = n === 1 && all >= base ? ' A 1 always fails.' : n === 20 && all < base ? ' A 20 always works.' : '';
  return `${word} ${n}${add}. Needed ${base}.${but}`;
}
export const needed = R => sum(R, R.n === 20 || R.n === 1 ? 'Natural' : 'Rolled');
/** What a natural 20 brought on top of the rest. */
function bonus(R, y, most = 3) {
  wrap('Bonus: ' + R.bonus.join(', ').replace(/\.,/g, ','), 400)
    .slice(0, most)
    .forEach((l, i) => mid(W / 2, y + i * 11, l, '#ffe9a0'));
}
/** The same under the result, where it can be read for as long as anybody likes. */
export const resultOf = R => [needed(R), R.n === 20 && R.bonus && 'Bonus: ' + R.bonus.join(', ').replace(/\.,/g, ',')].filter(Boolean);
export function drawResult(R, y) {
  const best = R.n === 20;
  mid(W / 2, y, needed(R), best ? GOLD : DIM);
  if (best && R.bonus) bonus(R, y + 12);
}

// ---------- the dice of a fight
/** How long a small die stays to be read after it has come to rest, and how long the two dice at the start of a fight roll. */
export const READ = 900,
  FIRST = 750;
const OURS = '#3c62a8',
  THEIRS = '#8a2c3c';
/** The die of one attack, over whoever attacks: `R` is { n, need }, `left` how much of the tumbling is still to come, and `age` how long it has been at rest. */
export function drawThrow(R, x, y, left, age, foe) {
  const r = 13,
    ok = R.n >= R.need,
    X = max(r + 2, min(W - r - 42, x)),
    Y = max(38, y) - left * 12,
    best = R.n === 20,
    worst = R.n === 1;
  if (age > READ) return;
  if (!left && best && age < 400)
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 2 * PI,
        d = r + 3 + age / 40;
      rect(X + cos(a) * d, Y + sin(a) * d, 2, 2, '#ffd860', 1 - age / 400);
    }
  drawDie(X, Y, r, R.n, left, left ? (foe ? THEIRS : OURS) : best ? '#b07c1c' : worst ? '#5c0c1c' : ok ? '#2c7048' : '#5c5468');
  // In a crowd the colour of the die has to be enough, or the words would cover the next one.
  if (!left && !R.many)
    text(
      X + r + 2,
      Y - 3,
      R.save ? (ok ? 'Saved!' : `needs ${R.need}`) : best ? 'Double!' : `needs ${R.need}`,
      best ? GOLD : ok ? '#8af08a' : '#c8c0d0',
    );
}
/**
 * Who moves first, `t` milliseconds after the dice were thrown, and what that means. It stays until `go` is called, because nobody can know beforehand that there will be
 * something to read here. After a surprise there are no dice.
 */
export function drawFirst(e, t, go) {
  const left = (1 - min(1, t / FIRST)) ** 2,
    a = min(1, t / 120),
    Y = 104,
    w = 330,
    x0 = (W - w) / 2;
  rect(x0, 48, w, 146, '#0a080e', 0.92 * a);
  if (a < 1) return;
  rect(x0, 48, w, 1, '#a88654');
  rect(x0, 193, w, 1, '#a88654');
  mid(W / 2, 55, 'Who moves first?', OR);
  {
    mid(W / 2, 67, 'Each side rolls a die. The higher number moves first.', DIM);
    for (const [n, X, c, s] of [
      [e.we, W / 2 - 56, OURS, 'The party'],
      [e.they, W / 2 + 62, THEIRS, 'The enemies'],
    ]) {
      drawDie(X + left * (X < W / 2 ? -60 : 60), Y - left * 14, 24, n, left, c, 6);
      mid(X, 129, s, DIM);
    }
    if (left) return;
    if (e.quick) text(W / 2 - 24, Y - 3, `${e.quick > 0 ? '+' : ''}${e.quick} Dexterity`, e.quick > 0 ? '#8af08a' : '#ff9a7a');
  }
  mid(
    W / 2,
    144,
    `${e.first ? 'The party moves first' : 'The enemies move first'}${e.first && e.we + e.quick === e.they ? ', as in every tie' : ''}`,
    e.first ? '#8af08a' : '#ff9a7a',
  );
  mid(
    W / 2,
    156,
    e.first ? 'Everybody in the party has a turn before the enemies do.' : "Each enemy has a turn now, and then it is the party's turn.",
    CR,
  );
  wideButton(W / 2 - 55, 168, 110, keyed('Go on'), go, true, 20);
}
/** The two dice for the nerve of the enemies, closed in the same way. What the dice have to beat is there before they come to rest. */
export function drawNerve(e, t, go) {
  const left = (1 - min(1, t / FIRST)) ** 2,
    a = min(1, t / 120),
    w = 400,
    x0 = (W - w) / 2;
  rect(x0, 36, w, 170, '#0a080e', 0.92 * a);
  if (a < 1) return;
  rect(x0, 36, w, 1, '#a88654');
  rect(x0, 205, w, 1, '#a88654');
  mid(W / 2, 42, 'Will the enemies run away?', OR);
  mid(W / 2, 54, 'Half of them are dead. Two dice are rolled to see whether the rest lose their nerve.', DIM);
  for (const [n, X] of [
    [e.a, W / 2 - 28],
    [e.b, W / 2 + 28],
  ])
    drawDie(X + left * (X < W / 2 ? -60 : 60), 86 - left * 14, 24, n, left, THEIRS, 6);
  if (!left) mid(W / 2, 112, `Rolled ${e.a + e.b}`, GOLD);
  const rows = [[]],
    gap = 16,
    wide = R => R.reduce((n, q) => n + tw(q.s + q.end) + gap, -gap);
  for (const q of e.who) {
    const o = {
      s: `${q.name}${q.of > 1 ? ` x${q.of}` : ''}: ${q.nerve ? `${q.of > 1 ? 'run' : 'runs'} on ${q.nerve + 1} or more` : 'never runs'}`,
      end: '',
      c: left || !q.nerve ? DIM : q.run ? '#8af08a' : '#ff9a7a',
    };
    if (rows.at(-1).length && wide([...rows.at(-1), o]) > w - 16) rows.push([]);
    rows.at(-1).push(o);
  }
  rows.forEach((R, i) => {
    let x = round(W / 2 - wide(R) / 2);
    for (const q of R) {
      text(x, 126 + i * 10, left ? q.s : q.s + q.end, q.c);
      x += tw(q.s + q.end) + gap;
    }
  });
  if (left) return;
  const all = !e.stay;
  mid(
    W / 2,
    158,
    !e.run
      ? 'Nobody runs away'
      : all
        ? e.run > 1
          ? 'All of them run away!'
          : 'The last enemy runs away!'
        : `${e.run} run${e.run > 1 ? '' : 's'} away, and ${e.stay} stay${e.stay > 1 ? '' : 's'}`,
    e.run ? '#8af08a' : '#ff9a7a',
  );
  mid(
    W / 2,
    169,
    e.run ? 'Those who run head for the nearest door, and fight no more.' : 'They fight on. This is rolled only once in a fight.',
    CR,
  );
  wideButton(W / 2 - 55, 181, 110, keyed('Go on'), go, true, 20);
}
