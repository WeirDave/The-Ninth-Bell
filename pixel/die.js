// The twenty-sided die that is rolled when a choice can go well or badly. It is a real solid: twenty faces that turn in space, with the
// number that was rolled on the one that ends up in front.
import { g, W, CR, DIM, GOLD, OR, rect, text, tw, mid, wrap, big } from './draw.js';
import { blend } from './shade.js';
import { ABILITY_NAME } from './party.js';

const { abs, min, max, floor, round, hypot, sin, cos, PI } = Math, PHI = (1 + 5 ** .5) / 2;
/** How long it tumbles, how long it lies there to be read, and when it strikes the table, in milliseconds. */
export const TUMBLE = 1100, ROLL = TUMBLE + 900, KNOCKS = [260, 560, 800, 960];
/** How long the whole roll is on the screen. A 20 and a 1 are looked at a little longer. */
export const lasts = R => ROLL + (R.n === 20 || R.n === 1 ? 900 : 0);

// ---------- the solid
const scale = (a, k) => a.map(v => v * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => scale(a, 1 / hypot(...a));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], minus = (a, b) => a.map((v, i) => v - b[i]);
const CORNERS = [-1, 1].flatMap(a => [-PHI, PHI].flatMap(b => [[0, a, b], [a, b, 0], [b, 0, a]])).map(unit);
/** Each face is three corners, and the direction it looks in. Faces that lie opposite each other add up to 21, as on any such die. */
export const FACES = (() => {
  const L = [], edge = min(...CORNERS.slice(1).map(c => hypot(...minus(c, CORNERS[0])))) + .01, near = (a, b) => hypot(...minus(CORNERS[a], CORNERS[b])) < edge;
  for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) if (near(a, b) && near(b, c) && near(a, c)) {
    const at = [CORNERS[a], CORNERS[b], CORNERS[c]]; L.push({ at, look: unit(at.reduce((s, v) => s.map((q, i) => q + v[i]))), n: 0 });
  }
  let n = 0; const ORDER = [1, 18, 7, 12, 5, 19, 8, 15, 4, 10];
  for (const f of L) if (!f.n) { f.n = ORDER[n++]; L.find(q => dot(q.look, f.look) < -.99).n = 21 - f.n; }
  return L;
})();
/** The three directions of a die that lies with face `n` in front and one of its corners pointing up. */
function resting(n) { const f = FACES.find(q => q.n === n), up = unit(minus(f.at[0], scale(f.look, dot(f.at[0], f.look)))); return [cross(up, f.look), up, f.look]; }
/** Turns a point round `axis`, which has a length of 1. */
const turned = (p, axis, a) => { const c = cos(a), s = sin(a), k = dot(axis, p) * (1 - c), q = cross(axis, p); return p.map((v, i) => v * c + q[i] * s + axis[i] * k); };

const LIGHT = unit([-.5, .75, .8]);
/** Fills a triangle row by row, in whole dots. */
function triangle(P, c) {
  const top = floor(min(...P.map(p => p[1]))), low = floor(max(...P.map(p => p[1])));
  g.fillStyle = c;
  for (let y = top; y <= low; y++) {
    let a = 1e9, b = -1e9; for (let i = 0; i < 3; i++) { const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % 3], Y = y + .5; if ((y0 <= Y) !== (y1 <= Y)) { const x = x0 + (x1 - x0) * (Y - y0) / (y1 - y0); a = min(a, x); b = max(b, x); } }
    if (b >= a) g.fillRect(round(a), y, max(1, round(b) - round(a)), 1);
  }
}
function edge([x0, y0], [x1, y1], c) { const n = max(abs(x1 - x0), abs(y1 - y0), 1); g.fillStyle = c; for (let i = 0; i <= n; i++) g.fillRect(floor(x0 + (x1 - x0) * i / n), floor(y0 + (y1 - y0) * i / n), 1, 1); }

/** The die with its middle on (x, y) and `n` coming to the front. `left` is how much of the tumbling is still to come, from 1 to 0. */
export function drawDie(x, y, r, n, left = 0, c = '#5c4aa4') {
  const M = resting(n), axis = unit([.55, 1, .25]), at = p => turned(M.map(m => dot(p, m)), axis, -left * 15);
  const L = FACES.map(f => ({ n: f.n, look: at(f.look), P: f.at.map(at).map(p => [x + p[0] * r, y - p[1] * r]) })).filter(f => f.look[2] > .02).sort((a, b) => a.look[2] - b.look[2]);
  for (const f of L) for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) triangle(f.P.map(p => [p[0] + i, p[1] + j]), '#0c0912');
  for (const f of L) { const l = dot(f.look, LIGHT); triangle(f.P, l > .55 ? blend(c, '#fff0c8', (l - .55) * .7) : blend(c, '#1c1034', (.55 - l) * .8)); }
  for (const f of L) for (let i = 0; i < 3; i++) edge(f.P[i], f.P[(i + 1) % 3], blend(c, '#fff0c8', .42));
  for (const f of L) {
    const mx = f.P.reduce((s, p) => s + p[0], 0) / 3, my = f.P.reduce((s, p) => s + p[1], 0) / 3;
    if (f.look[2] > .97 && !left) big(mx + 1, my - 7, String(n), '#fff4d8', 2); else if (f.look[2] > .6 && mx > 8 && mx < W - 8) text(mx - tw(f.n) / 2, my - 3, f.n, '#f0d8c0', false);
  }
}

/** One moment of a roll, `t` milliseconds after it began: `R` is { n, need }, and for a check also { check, score, mod }. `who` draws the one who rolls, with their feet on the point it is given. */
export function drawRoll(R, name, t, who) {
  const k = min(1, t / TUMBLE), left = (1 - k) ** 2, down = k >= 1, ok = R.n >= R.need, X = W / 2, Y = 116, r = 38;
  rect(0, 0, W, 227, '#07050c', .93 * min(1, t / 160)); who(X - 104, 162);
  mid(X, 34, `${name} rolls${R.check ? `: ${ABILITY_NAME[R.check]} check` : ''}`, OR);
  // It comes in from the right, and every bounce is lower than the one before.
  const from = [0, ...KNOCKS, TUMBLE], i = max(0, from.findLastIndex(q => q <= t)), p = down ? 0 : (t - from[i]) / (from[i + 1] - from[i]);
  const x = X + left * 250, h = down ? 0 : [70, 40, 20, 8, 2][i] * (i ? 4 * p * (1 - p) : 1 - p * p);
  for (let j = -4; j <= 4; j++) { const w = round(r * (.95 - h / 200) * (1 - (j / 5) ** 2) ** .5); rect(x - w, Y + r + 2 + j, w * 2, 1, '#000000', .5 - h / 200); }
  const since = t - TUMBLE, best = R.n === 20, worst = R.n === 1;
  if (down && (best || worst)) {
    const c = best ? '#ffd860' : '#e02838', far = min(1, since / 420);
    for (let a = 0; a < 28; a++) { const q = a / 28 * 2 * PI, d = r + 6 + far * (24 + a % 3 * 9); rect(X + cos(q) * d, Y + sin(q) * d, 2, 2, c, max(.15, 1 - far * .7)); }
    for (let a = 5; a > 0; a--) for (let y = -r - a * 3; y <= r + a * 3; y++) { const w = round(((r + a * 3) ** 2 - y * y) ** .5); rect(X - w, Y + y, w * 2, 1, c, .06); }
  }
  drawDie(x, Y - h, r, R.n, down ? 0 : left, down ? best ? '#b07c1c' : worst ? '#5c0c1c' : ok ? '#2c7048' : '#a83244' : '#5c4aa4');
  if (!down) return;
  if (best || worst) big(X, 170, best ? 'Natural 20!' : 'Natural 1', best ? GOLD : '#ff7a6a', 2); else mid(X, 172, ok ? 'It is enough' : 'It is not enough', ok ? '#8af08a' : '#ff9a7a');
  if (best && R.bonus) bonus(R, 192); else mid(X, best || worst ? 192 : 184, best || worst ? `Needed ${R.need} or more${because(R)}` : needed(R), CR);
}
/** What was rolled and what it took, in words. */
export const needed = R => `${R.n === 20 || R.n === 1 ? `Natural ${R.n}` : `Rolled ${R.n}`}, needed ${R.need} or more${because(R)}`;
/** What the score of whoever rolled did to the number needed. */
const because = R => R.check ? ` (${ABILITY_NAME[R.check]} ${R.score}${R.mod ? `: ${Math.abs(R.mod)} ${R.mod > 0 ? 'easier' : 'harder'}` : ''})` : '';
/** What a natural 20 brought on top of the rest. */
function bonus(R, y) { wrap('Bonus: ' + R.bonus.join(', ').replace(/\.,/g, ','), 400).slice(0, 3).forEach((l, i) => mid(W / 2, y + i * 11, l, '#ffe9a0')); }
/** The same under the result, where it can be read for as long as anybody likes. */
export function drawResult(R, y) { const best = R.n === 20; mid(W / 2, y, needed(R), best ? GOLD : DIM); if (best && R.bonus) bonus(R, y + 12); }
