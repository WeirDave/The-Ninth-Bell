// Every die of the game. Each is a real solid that turns in space and comes to rest a little askew, with its numbers cut into the faces they
// belong to. The number that was rolled is on the brightest face.
import { g as screen, fine, engraving, W, CR, DIM, GOLD, OR, rect, text, tw, mid, wrap, big, wideButton, keyed } from './draw.js';
import { blend } from './shade.js';
import { FINE } from './model.js';
import { lying, inset, lined } from './solids.js';
import { ABILITY_NAME } from './party.js';

/** What is painted on: the screen, or a picture of a die that is kept. */
let g = screen;
const { abs, min, max, floor, round, hypot, sin, cos, PI } = Math;
/** How long it tumbles, and when it strikes the table, in milliseconds: like a real one, ever faster. After that it lies there until somebody goes on. */
export const TUMBLE = 1100,
  KNOCKS = [240, 410, 555, 680, 785, 870, 935, 985, 1025, 1060];
/** How high it still jumps before each of them, and before it lies. */
const JUMPS = [70, 34, 25, 18, 12, 8, 5, 3, 2, 1, 1];

/** Fills a face row by row, in whole dots, or in steps of 1 / `k` of a dot. No face of a die is hollow anywhere. */
function fill(P, c, k = 1) {
  const top = floor(min(...P.map(p => p[1])) * k),
    low = floor(max(...P.map(p => p[1])) * k);
  g.fillStyle = c;
  for (let y = top; y <= low; y++) {
    let a = 1e9,
      b = -1e9;
    for (let i = 0; i < P.length; i++) {
      const [x0, y0] = P[i],
        [x1, y1] = P[(i + 1) % P.length],
        Y = (y + 0.5) / k;
      if (y0 <= Y !== y1 <= Y) {
        const x = (x0 + ((x1 - x0) * (Y - y0)) / (y1 - y0)) * k;
        a = min(a, x);
        b = max(b, x);
      }
    }
    if (b >= a) g.fillRect(round(a) / k, y / k, max(1, round(b) - round(a)) / k, 1 / k);
  }
}
/**
 * Cuts a number into a face, so that it lies in the same plane. `o` is its middle on the screen, and `u` and `v` are how far one dot of a letter goes there, to the
 * right and down.
 */
function engrave(s, o, u, v, c) {
  const { rows, k } = engraving(s),
    w = rows[0].length / k,
    h = 7,
    D = u[0] * v[1] - u[1] * v[0];
  if (abs(D) < 0.05) return;
  const far = i => (abs(u[i]) * w + abs(v[i]) * h) / 2 + 1,
    [X, Y] = [far(0), far(1)];
  g.fillStyle = c;
  for (let y = floor((o[1] - Y) * FINE); y <= (o[1] + Y) * FINE; y++) {
    let from = null;
    const last = floor((o[0] + X) * FINE) + 1;
    for (let x = floor((o[0] - X) * FINE); x <= last; x++) {
      const p = (x + 0.5) / FINE - o[0],
        q = (y + 0.5) / FINE - o[1],
        a = floor(((p * v[1] - q * v[0]) / D + w / 2) * k),
        b = floor(((q * u[0] - p * u[1]) / D + h / 2) * k),
        on = x < last && rows[b]?.[a] === 'o';
      if (on) from ??= x;
      else if (from !== null) {
        g.fillRect(from / FINE, y / FINE, (x - from) / FINE, 1 / FINE);
        from = null;
      }
    }
  }
}

/** The dark line round a die, and its edges, which are what is left of the body between the faces. */
function shell(body, c) {
  for (const [i, j] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ])
    fill(
      body.map(p => [p[0] + i, p[1] + j]),
      '#0c0912',
      FINE,
    );
  fill(body, c, FINE);
}
/** A six-sided die, with spots: the number that was rolled is on top, and two sides with their own spots are below it. */
function drawCube(x, y, r, n, left, c, ink) {
  const put = p => [x + p[0] * r, y - p[1] * r],
    { faces, body } = lying(n, 6, left);
  shell(body.map(put), blend(c, '#fff0c8', 0.38));
  for (const f of faces) {
    // Each of the three sides has its own shade.
    const l = f.lit,
      tone = l > 0.6 ? blend(c, '#fff0c8', (l - 0.6) * 0.45) : blend(c, '#1c1034', (0.6 - l) * 0.9);
    fill(f.plate.map(put), tone, FINE);
    for (const spot of f.spots) {
      fill(spot(0.25).map(put), blend(tone, ink ? '#fff8e0' : '#0c0912', ink ? 0.5 : 0.45), FINE);
      fill(spot(ink ? 0.22 : 0.19).map(put), ink ? (f.n === 6 ? '#9a2430' : ink) : blend(tone, '#fffaf0', min(1, 0.72 + l * 0.33)), FINE);
    }
  }
}
/** The rim of a glass die that has nothing to tell yet, and those for a roll that was enough, one that was not, and the two that count as more. */
const CLEAR = '#2c7a60',
  ENOUGH = '#8af08a',
  FAILED = '#ff5a4a',
  BEST = '#ffd040',
  WORST = '#d01830';
/** How large the number of each die is, for one with a radius of 1: a face of a die with few sides has more room. */
const LETTER = { 4: 0.085, 8: 0.085, 10: 0.07, 12: 0.075, 20: 0.052 };
/** Cuts the number of a face into it. `tone` is the colour of the face, and `front` is the one that counts. */
function number(f, sides, r, [mx, my], front, tone) {
  // A number that is only a few dots high cannot be read, so the sides of a small die stay bare.
  const size = LETTER[sides] * r * (front ? 1 : 0.72);
  if (!front && (size < 0.72 || f.look[2] < 0.35)) return;
  const k = front ? max(1, size) : size,
    u = [f.u[0] * k, -f.u[1] * k],
    v = [-f.v[0] * k, f.v[1] * k];
  // On a small die the number stands upright, because slanted letters of this size are crooked.
  const flat = front && k < 1.3,
    U = flat ? [1, 0] : u,
    V = flat ? [0, 1] : v,
    O = flat ? [round(mx * FINE) / FINE, round(my * FINE) / FINE] : [mx, my],
    bright = front ? '#fffaf0' : blend(tone, '#fff4d8', 0.55);
  engrave(f.n, [O[0] + 0.5, O[1] + 0.5], U, V, blend(tone, '#0c0912', 0.7));
  engrave(f.n, O, U, V, bright);
  if (!front && lined(f.n, sides))
    fill(
      [
        [-2, 4.3],
        [2, 4.3],
        [2, 5.3],
        [-2, 5.3],
      ].map(([a, b]) => [O[0] + U[0] * a + V[0] * b, O[1] + U[1] * a + V[1] * b]),
      bright,
      FINE,
    );
}
/** The green of old bottles: where the glass is thin, where it is thick, and where light comes through it. */
const THIN = '#72c09e',
  THICK = '#0d3a2d',
  SHINE = '#dcfff0';
const SPOTLIGHT = Array.from({ length: 24 }, (_, i) => [cos((i * PI) / 12), sin((i * PI) / 12)]);
/** A straight line of `w` dots. */
function line([x0, y0], [x1, y1], w, c) {
  const d = hypot(x1 - x0, y1 - y0) || 1,
    a = ((y1 - y0) / d) * (w / 2),
    b = ((x1 - x0) / d) * (w / 2);
  fill(
    [
      [x0 + a, y0 - b],
      [x1 + a, y1 - b],
      [x1 - a, y1 + b],
      [x0 - a, y0 + b],
    ],
    c,
    FINE,
  );
}
/**
 * The die with twenty sides, of thick bottle glass. The edges of its far side can be seen through it. The glass is always green, so `sign`, the
 * colour of a thin rim, tells how the roll went.
 */
function drawGlass(x, y, r, n, left, sign) {
  const put = p => [x + p[0] * r, y - p[1] * r],
    { faces, back, body } = lying(n, 20, left),
    B = body.map(put),
    large = r >= 24,
    thin = large ? 0.75 : 0.5,
    edges = (L, w, c) => {
      for (const f of L) {
        const P = f.P.map(put);
        P.forEach((q, i) => line(q, P[(i + 1) % 3], w, c));
      }
    };
  for (const [d, c] of [
    [2, '#06120e'],
    [1, sign],
  ])
    for (const [i, j] of [
      [-d, 0],
      [d, 0],
      [0, -d],
      [0, d],
    ])
      fill(
        B.map(p => [p[0] + i, p[1] + j]),
        c,
        FINE,
      );
  // Glass is darkest at its rim, where one looks through most of it.
  fill(B, THICK, FINE);
  g.globalAlpha = 0.55;
  for (const f of back)
    fill(
      f.P.map(p => put(p.map(v => v * 0.93))),
      blend(THICK, THIN, max(0.15, 0.5 - f.lit * 0.5)),
      FINE,
    );
  // The light that went in above gathers near the bottom.
  g.globalAlpha = 0.13;
  for (const k of [0.48, 0.4, 0.32, 0.24, 0.16])
    fill(
      SPOTLIGHT.map(([a, b]) => [x + (0.1 + a * k) * r, y + (0.36 + b * k * 0.8) * r]),
      SHINE,
      FINE,
    );
  if (large) {
    g.globalAlpha = 0.5;
    edges(back, 0.5, SHINE);
  }
  for (const f of faces) {
    const front = !left && f.n === n,
      // Light is thrown back where it falls, and comes out again on the side away from it.
      through = max(0, -f.look[1] * 0.7 + f.look[0] * 0.35),
      tone = blend(blend(THICK, THIN, f.look[2] ** 2), SHINE, max(0, f.lit - 0.6) * 0.8 + through * 0.45);
    g.globalAlpha = front ? 0.6 : 0.55;
    fill(f.P.map(put), front ? blend(THIN, THICK, 0.5) : tone, FINE);
  }
  g.globalAlpha = large ? 0.75 : 0.4;
  edges(faces, thin, '#b9ecd4');
  // The lamp is mirrored in the face that is turned to it most, away from the number.
  const lit = faces.filter(f => left || f.n !== n).sort((a, b) => b.lit - a.lit)[0],
    on = (f, a, b, c) => put([0, 1].map(i => f.P[0][i] * a + f.P[1][i] * b + f.P[2][i] * c)),
    high = [0, 1, 2].sort((a, b) => toLamp(lit.P[b]) - toLamp(lit.P[a])),
    at = (a, b, c) => {
      const q = [];
      [a, b, c].forEach((v, i) => (q[high[i]] = v));
      return on(lit, ...q);
    };
  g.globalAlpha = 0.85;
  fill([at(0.88, 0.06, 0.06), at(0.4, 0.54, 0.06), at(0.42, 0.45, 0.13), at(0.8, 0.07, 0.13)], '#ffffff', FINE);
  g.globalAlpha = 1;
  for (const f of faces) {
    const front = !left && f.n === n;
    number(f, 20, r, put(f.m), front, front ? '#2f7059' : '#4f9478');
  }
}
/** How far up and to the left a corner lies, where the light comes from. */
const toLamp = p => p[1] - p[0] * 0.6;
/**
 * The die with its middle on (x, y) and `n` coming to the front, or to the top of one with six sides. `left` is how much of the tumbling is still to come, from 1 to 0.
 * `ink` is the colour of the spots, for a six-sided die that is too pale for bright ones. Its 6 is red. One with twenty sides is of glass, and `c` is only its rim.
 */
export function drawDie(x, y, r, n, left = 0, c = CLEAR, sides = 20, ink = null) {
  if (sides === 6) return drawCube(x, y, r, n, left, c, ink);
  if (sides === 20) return drawGlass(x, y, r, n, left, c);
  const put = p => [x + p[0] * r, y - p[1] * r],
    { faces, body } = lying(n, sides, left);
  shell(body.map(put), blend(c, '#fff0c8', 0.42));
  for (const f of faces) {
    const l = f.lit,
      front = !left && f.n === n,
      P = inset(f.P.map(put), min(0.5, r / 40)),
      base = l > 0.55 ? blend(c, '#fff0c8', (l - 0.55) * 0.5) : blend(c, '#1c1034', (0.55 - l) * 0.8),
      tone = front ? blend(c, '#fff0c8', 0.16) : left ? base : blend(base, '#1c1034', 0.22);
    fill(P, tone, FINE);
    number(f, sides, r, put(f.m), front, tone);
  }
}
const kept = new Map();
/** A die at rest as a picture of `size` by `size` dots, for places where many of them lie at once. */
export function pictureOf(n, sides, size, r, c, ink) {
  const key = [n, sides, size, r, c, ink].join();
  if (!kept.has(key)) {
    const S = fine(size, size);
    g = S.getContext('2d');
    try {
      drawDie(size / 2, size / 2, r, n, 0, c, sides, ink);
    } finally {
      g = screen;
    }
    kept.set(key, S);
  }
  return kept.get(key);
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
    h = down ? 0 : JUMPS[i] * (i ? 4 * p * (1 - p) : 1 - p * p);
  for (let j = -4; j <= 4; j++) {
    const w = round(r * (0.95 - h / 200) * (1 - (j / 5) ** 2) ** 0.5);
    rect(x - w, Y + r + 2 + j, w * 2, 1, '#000000', 0.5 - h / 200);
  }
  // Glass lets some light through onto the table.
  for (let j = -2; j <= 2; j++) {
    const w = round(r * 0.5 * (1 - (j / 3) ** 2) ** 0.5);
    rect(x - w + 6, Y + r + 3 + j, w * 2, 1, '#6fd8a8', max(0, 0.3 - h / 200));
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
  drawDie(x, Y - h, r, R.n, down ? 0 : left, down ? (best ? BEST : worst ? WORST : ok ? ENOUGH : FAILED) : CLEAR);
  if (!down) return;
  if (best || worst) big(X, 156, best ? 'Natural 20!' : 'Natural 1', best ? GOLD : '#ff7a6a', 2);
  else mid(X, 160, ok ? 'It is enough' : 'It is not enough', ok ? '#8af08a' : '#ff9a7a');
  if (best && R.bonus) bonus(R, 178, 2);
  else mid(X, best || worst ? 180 : 174, sum(R, 'Rolled'), CR);
  wideButton(X - 55, 202, 110, keyed('Continue'), go, true, 22);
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
/** What a natural 20 brought on top of the rest. Returns how many lines it took. */
function bonus(R, y, most = 3, gap = 11) {
  const L = wrap('Bonus: ' + R.bonus.join(', ').replace(/\.,/g, ','), 400).slice(0, most);
  L.forEach((l, i) => mid(W / 2, y + i * gap, l, '#ffe9a0'));
  return L.length;
}
/** The rolls whose die lay on the screen until somebody went on. What came of them does not repeat the numbers. */
const seen = new WeakSet();
export const haveSeen = R => seen.add(R);
/** The same under the result, for whoever plays without the die. A bonus is part of what came of it, and is always there. */
export const resultOf = R =>
  [!seen.has(R) && needed(R), R.n === 20 && R.bonus && 'Bonus: ' + R.bonus.join(', ').replace(/\.,/g, ',')].filter(Boolean);
/** Returns where the next line can stand. */
export function drawResult(R, y) {
  const best = R.n === 20;
  if (!seen.has(R)) mid(W / 2, y, needed(R), best ? GOLD : DIM);
  return best && R.bonus ? y + 9 + 9 * bonus(R, y + 9, 2, 9) : y + 13;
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
  drawDie(X, Y, r, R.n, left, left ? (foe ? THEIRS : OURS) : best ? BEST : worst ? WORST : ok ? ENOUGH : '#a89cac');
  // In a crowd the rim of the die has to be enough, or the words would cover the next one.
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
    if (e.quick) text(W / 2 - 28, Y - 3, `${e.quick > 0 ? '+' : ''}${e.quick} Dexterity`, e.quick > 0 ? '#8af08a' : '#ff9a7a');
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
  wideButton(W / 2 - 55, 168, 110, keyed('Continue'), go, true, 20);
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
  wideButton(W / 2 - 55, 181, 110, keyed('Continue'), go, true, 20);
}
