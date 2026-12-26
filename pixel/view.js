// The fight on the screen, the pointer and keys, and the clock. The rules are in rules.js; this file only plays back what they report.
import { drawThrow, drawFirst, READ, FIRST, STAY } from './die.js';
import { Fight, needOf, ABIL, about, basicOf, aboutBarrel, nameOf, rangeOf, shotsOf, rng, GW, GH } from './rules.js';
import * as Run from './run.js';
import * as Saga from './saga.js';
import { newCreate } from './create.js';
import { newOpening } from './opening.js';
import { drawSaga, sagaKey } from './campaign.js';
import { thiefOf } from './thief.js';
import { enterWalk, walkKey, walkPointer, walkPos, walkStop } from './walk.js';
import { cv, g, W, H, hex, css, canvas, clamp, CR, DIM, GOLD, RED, BLUE, GREEN, OR, rect, touch, text, tw, mid, right, wrap, panel, sprite, rowsOf, icon, flame, headOf, CX, dress, palOf, worn, ui, inBox, button, card, tray, short, barAt, MOVE_AT } from './draw.js';
import { SHOT } from './art.js';
import { CLASSES } from './party.js';
import { sheet, openSheet, sheetKey } from './character.js';
import { openGrowth, rising } from './growth.js';
import { SFX, sound, wake } from './sound.js';
import { drawScreen, drawTitle, settings, tree, opt, keepOpt } from './screens.js';
import { OX, OY, rise, spot, diamond, survey } from './ground.js';

// ---------- the room: drawn once, and again whenever the fires change
const hAt = (x, y) => { const X = clamp(Math.round(x), 0, GW - 1), Y = clamp(Math.round(y), 0, GH - 1); return F.h[Y][X]; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .47); let lamps = [];
function light(x, y) { let r = .4, b = .42, c = .6; for (const [lx, ly, R, p, q, s] of lamps) { const d = Math.hypot(x - lx, (y - ly) * 1.7) / R / 1.6; if (d < 1) { const k = (1 - d) ** 1.6; r += p * k; b += q * k; c += s * k; } } const m = Math.min(1, 1.5 / Math.max(r, b, c)), k = BAYER[(y & 3) * 4 + (x & 3)] * .7 + .5; return [Math.floor(r * m * 7 + k) / 7, Math.floor(b * m * 7 + k) / 7, Math.floor(c * m * 7 + k) / 7]; }
class Buf {
  constructor(x, y, w, h) { Object.assign(this, { x, y, w, h, d: new ImageData(w, h) }); }
  px(x, y, c) { x = Math.floor(x) - this.x; y = Math.floor(y) - this.y; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4, D = this.d.data; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255; }
  lit(x, y, c, m = 1) { x = Math.floor(x); y = Math.floor(y); if (x < this.x || y < this.y || x >= this.x + this.w || y >= this.y + this.h) return; const l = light(x, y); this.px(x, y, [c[0] * l[0] * m, c[1] * l[1] * m, c[2] * l[2] * m]); }
  done() { const c = canvas(this.w, this.h); c.getContext('2d').putImageData(this.d, 0, 0); return c; }
}
/** Each area has its own stone and its own light. */
const LOOK = { undercroft: { stone: ['6b6470', '655e6c', '716a74', '605a68'].map(hex), wall: '676070', torch: [.95, .58, .28] }, ossuary: { stone: ['7a7466', '726c60', '80796a', '6a6458'].map(hex), wall: '8a8270', torch: [.62, .74, .5] }, foundry: { stone: ['5c5458', '564e52', '64585a', '4e484e'].map(hex), wall: '6a4a42', torch: [1.1, .5, .18] } };
let STONE = LOOK.undercroft.stone;
let room = null; const WALL = 42;
function drawRoom(props, surf) {
  const seed = F.seed, B = new Buf(0, 0, W, H), R = rng(seed + 7), wp = (s, u, v) => [s === 'r' ? OX + u : OX - 1 - u, OY + (u >> 1) - v], L = LOOK[F.where] || LOOK.undercroft, ways = (F.ways || [F.door]).map(([x, y]) => x <= 0 ? ['l', y * 16 - 1] : y <= 0 ? ['r', x * 16 - 1] : null).filter(Boolean); STONE = L.stone;
  const busy = (s, u) => ways.some(q => q[0] === s && Math.abs(u - q[1] - 8) < 22), spots = []; for (const s of ['l', 'r']) for (let u = 18; u < (s === 'l' ? GH : GW) * 16 - 8; u += 27) if (!busy(s, u)) spots.push([s, u, R()]); const torches = spots.filter((p, i) => i % 2 === 0), decor = spots.filter((p, i) => i % 2);
  lamps = [[W / 2, 215, 95, .4, .32, .34]]; for (const [s, u] of torches) { const [x, y] = wp(s, u, 20); lamps.push([x + (s === 'r' ? -6 : 6), y + 26, 78, ...L.torch]); } for (const k in surf) if (surf[k].k === 'fire') { const [a, b] = k.split(',').map(Number), [x, y] = spot(a, b); lamps.push([x, y, 34, .55, .26, .08]); } { const [x, y] = spot(F.bell.x, F.bell.y, 16); lamps.push([x, y, 34, .4, .15, .7]); }
  for (const [s, n] of [['l', GH], ['r', GW]]) { const tone = {}, base = hex(L.wall); for (let u = 0; u < n * 16; u++) for (let v = 0; v < WALL; v++) { const row = Math.floor(v / 7), o = (u + (row % 2) * 8), k = row * 99 + (o >> 4); let m = (tone[k] ??= .8 + R() * .28) * (s === 'r' ? .92 : .74); if (v % 7 === 0 || o % 16 === 0) m *= .58; else if (v % 7 === 6) m *= 1.18; if (v >= WALL - 3) m = v === WALL - 1 ? 1.25 : .95; B.lit(...wp(s, u, v), base, m); } }
  const arch = (s, u0, w, h, sill, deep) => { for (let u = u0 - 3; u < u0 + w + 3; u++) for (let v = sill; v < h + 4; v++) { const q = Math.abs(u - u0 - w / 2 + .5), a = q / (w / 2), b = q / (w / 2 + 3), top = a > 1 ? h : h - 7 + 7 * Math.sqrt(1 - a * a); if (a <= 1 && v < top) B.px(...wp(s, u, v), deep && v < 6 ? [26, 22, 34] : [14, 12, 22]); else if (b <= 1 && v < h - 7 + 10.5 * Math.sqrt(1 - b * b)) B.lit(...wp(s, u, v), hex('8a8088'), Math.floor(v / 5) % 2 ? .8 : 1); } };
  for (const [s, u] of ways) arch(s, u, 18, 35, 0, 1);
  decor.forEach(([s, u, r]) => { if (r < .4) { arch(s, u - 5, 11, 27, 12); const [x, y] = wp(s, u, 13); for (const [i, j, c] of [[-3, -5, 0], [-2, -5, 0], [-1, -5, 0], [0, -5, 0], [1, -5, 0], [-3, -4, 0], [-2, -4, 1], [-1, -4, 0], [0, -4, 1], [1, -4, 0], [-3, -3, 0], [-2, -3, 0], [-1, -3, 1], [0, -3, 0], [1, -3, 0], [-2, -2, 0], [-1, -2, 0], [0, -2, 0]]) B.px(x + i, y + j, c ? [24, 18, 28] : hex('c8bc9c')); } else for (let i = 0; i < 12; i++) for (let v = 13 - Math.floor(5.5 - Math.abs(i - 5.5)); v < 36; v++) { const q = Math.abs(i - 5.5), bell = (q < 1 && v >= 28 && v < 31) || (q < 2 && v >= 24 && v < 28) || (q < 3 && v >= 21 && v < 24) || (q < 1 && v === 19); B.lit(...wp(s, u - 6 + i, v), hex(bell || i < 2 || i > 9 ? 'd0a040' : '8a2430'), i % 4 ? 1 : .8); } });
  for (let s = 0; s < GW + GH; s++) for (let x = 0; x < GW; x++) { const y = s - x; if (y >= 0 && y < GH) tile(B, x, y, F.h[y][x], surf[[x, y]]); }
  const P = []; for (const k in props) { const [x, y] = k.split(',').map(Number), p = prop(props[k], x, y); if (p) P.push({ ...p, x, y, k: props[k] }); }
  room = { floor: B.done(), props: P, torches: torches.map(([s, u]) => wp(s, u, 18)), surf, seen: survey(F.h, W, H), veils: {}, key: roomKey(props, surf) };
}
const roomKey = (p, s) => Object.keys(p).join('|') + '/' + Object.entries(s).map(([k, v]) => k + v.k).join('|');
/**
 * What makes a floor look as if it had heights. A platform is only six dots high on the screen (see ground.js), so most of it has to come from light:
 * a pale border along its edges, stairs with treads, and a shadow on the floor at its foot.
 */
function relief(B, x, y, h, a, b, base) {
  const at = (X, Y) => F.h[Y]?.[X], near = [[-1, 0], [1, 0], [0, -1], [0, 1]], up = h === 8 && near.find(([i, j]) => at(x + i, y + j) > 8);
  for (const [i, j] of diamond) {
    // How far along the square this dot is, from 0 to 1, on each of its two sides.
    const u = ((i + .5) / 16 + (j - 7.5) / 8) / 2 + .5, v = ((j - 7.5) / 8 - (i + .5) / 16) / 2 + .5; let m = 0;
    if (up) { const t = (up[0] ? up[0] > 0 ? u : 1 - u : up[1] > 0 ? v : 1 - v) * 3, k = t - Math.floor(t); m = k < .2 ? .4 : k < .42 ? 1.5 : .8 + Math.floor(t) * .14; }
    for (const [p, q] of near) {
      const n = at(x + p, y + q), d = p ? p > 0 ? 1 - u : u : q > 0 ? 1 - v : v; if (n === undefined) continue;
      if (n > h && !up) m = Math.min(m || 1, d < .1 ? .38 : d < .22 ? .56 : d < .34 ? .78 : 1);
      else if (n < h && h > 8 && d > .1 && d < .19) m = .62; else if (n < h && h > 8 && d <= .1) m = 1.35;
    }
    if (m && m !== 1) B.lit(a + i, b + j, base, m);
  }
}
function tile(B, x, y, h, s) {
  const [a, m] = spot(x, y, h), b = m - 8, r = rng(x * 3100 + y * 77 + F.seed); let base = STONE[Math.floor(r() * 4)]; if (h) base = base.map(v => v + (h > 8 ? 46 : 26)); const split = r() < .35;
  // The far side of a ledge faces away, so a bright rim is all that shows the drop there.
  const rim = (X, Y) => { const n = F.h[Y]?.[X] ?? h; return n < h ? h - n > 8 ? 2.1 : 1.65 : 1.16; }, far = [rim(x - 1, y), rim(x, y - 1)];
  for (const [i, j, w] of diamond) { const q = r(); B.lit(a + i, b + j, base, i < -w + 2 || i >= w - 2 ? (j < 8 ? far[i < 0 ? 0 : 1] : .62) : split && Math.abs(i - (j - 8) * 2) < 2 ? .72 : q < .05 ? .86 : q < .08 ? 1.12 : 1); }
  relief(B, x, y, h, a, b, base);
  if (r() < .3) { let X = a - 7 + Math.floor(r() * 12), Y = b + 4 + Math.floor(r() * 6); for (let k = 0; k < 6; k++) { B.lit(X, Y, base, .55); X += r() < .33 ? -1 : 1; Y += r() < .4 ? 1 : 0; } } if (r() < .2) for (let k = 0; k < 14; k++) B.lit(a - 9 + r() * 18, b + 5 + r() * 6, hex('4f6a4a'));
  if (s?.k === 'grease') for (const [i, j] of diamond) { const q = Math.sin(i * .5 + x * 2) + Math.cos(j * .9 + y); if (q > -.9) B.lit(a + i, b + j, q > 1.1 ? hex('d8e070') : hex('6f7a34'), 1.1); } if (s?.k === 'fire') for (const [i, j] of diamond) if ((i + j * 3) % 5) B.lit(a + i, b + j, hex('3a2018')); 
  for (const [f, nx, ny] of [['l', x, y + 1], ['r', x + 1, y]]) { const z = rise(h), n = nx < GW && ny < GH ? rise(F.h[ny][nx]) : -9; for (let d = 0; d < z - n; d++) for (let i = 0; i < 16; i++) { let q = f === 'l' ? .3 : .44; if (d === 0) q = f === 'l' ? 1.15 : 1.4; else if (d === 1) q *= .7; else if ((i + x * 5 + y * 3) % 8 === 0) q *= .55; if (n < 0 && d > z) q *= Math.max(.2, 1 - (d - z) / 10); B.lit(f === 'l' ? a - 16 + i : a + i, b + 9 + (f === 'l' ? i >> 1 : (15 - i) >> 1) + d, base, q); } }
}
function block(B, x0, y0, x1, y1, h, c, z, m = 1) {
  const s = (x, y) => [OX + (x - y) * 16, OY + (x + y) * 8 - z - h], A = s(x0, y0), R = s(x1, y0), C = s(x1, y1), L = s(x0, y1); c = hex(c);
  for (let X = Math.ceil(L[0]); X <= R[0]; X++) { const lo = Math.floor(X < C[0] ? L[1] + (X - L[0]) / 2 : C[1] - (X - C[0]) / 2), hi = Math.ceil(X < A[0] ? L[1] - (X - L[0]) / 2 : A[1] + (X - A[0]) / 2); for (let Y = hi; Y <= lo; Y++) B.lit(X, Y, c, (Y >= lo - 1 || Y <= hi ? 1.4 : 1.15) * m); for (let k = 1; k <= h; k++) B.lit(X, lo + k, c, (X < C[0] ? .6 : .82) * (k === 2 ? .75 : k >= h - 1 ? .7 : X % 9 === 0 && k > 2 ? .75 : 1) * m); }
}
function prop(k, x, y) {
  const h = rise(F.h[y][x]), [a, b] = spot(x, y, F.h[y][x]), B = new Buf(a - 36, b - 62, 72, 90);
  if (k === 'pillar') { block(B, x + .14, y + .14, x + .86, y + .86, 5, '7c7480', h); for (let i = -7; i <= 7; i++) { const s = .55 + .65 * Math.sin((i + 7) / 14 * 2.83 + .1); for (let v = 5; v < 44; v++) B.lit(a + i, b + Math.round(2.5 * Math.sqrt(1 - (i / 8) ** 2)) - v, hex('847c88'), s * (i === -4 || i === 0 || i === 4 ? .72 : 1) * (v === 24 ? .6 : 1)); } block(B, x + .1, y + .1, x + .9, y + .9, 6, '8c8490', h + 42); }
  else if (k === 'tombx' || k === 'tomby') { const w = k === 'tombx' ? 2 : 1, d = 3 - w; block(B, x + .12, y + .12, x + w - .12, y + d - .12, 9, '8a8078', h); block(B, x + .04, y + .04, x + w - .04, y + d - .04, 3, 'a89c8c', h + 9); const [p, q] = [a + (w - 1) * 8 - (d - 1) * 8, b + 4 - 12]; const n = w > 1 ? 1 : -1; for (let i = -7; i < 8; i++) B.lit(p + i, q + n * i / 2, hex('5c5450')); for (let i = -3; i < 4; i++) B.lit(p + i - n * 3, q - n * i / 2 - 1.5, hex('5c5450')); return { c: B.done(), px: B.x, py: B.y, sort: x + y + .6 }; }
  else if (k === 'tomb2') return null;
  else if (k === 'barrel') { for (let v = 0; v < 15; v++) { const w = v > 3 && v < 12 ? 6 : 5; for (let i = -w; i <= w; i++) { const hoop = v === 4 || v === 11; B.lit(a + i, b + 3 - v + Math.round(1.8 * Math.sqrt(1 - (i / (w + 1)) ** 2)), hex(hoop ? 'c83a2a' : '8a5a34'), (.6 + .6 * Math.sin((i + w) / (2 * w) * 3)) * (i % 4 === 0 && !hoop ? .75 : 1)); } } for (let i = -5; i < 6; i++) for (let j = -2; j < 3; j++) if ((i / 5.5) ** 2 + (j / 2.4) ** 2 <= 1) B.lit(a + i, b - 12 + j, hex(Math.abs(i) < 3 && Math.abs(j) < 2 ? '4a2e1c' : 'a87444')); }
  else return { bell: 1, sort: x + y };
  return { c: B.done(), px: B.x, py: B.y, sort: x + y };
}

// ---------- playback
let F = null, V = {}, now = 0, busy = false, parts = [], floats = [], shots = [], auras = [], shake = 0, banner = null, snap = null, zap = null, tweens = [], fast = 1;
/** The dice of attacks that can still be read, and the two that decided who moves first. */
let thrown = [], opened = null;
/** The game being played, and a run left over from version 2.0 or 2.1, or null. `old` says which of them is open. `title` is set while the title screen covers it. */
let S = null, R = null, old = false, making = false, title = true, sel = null, ab = null, hover = null, armed = '', preview = null; const now_ = () => old ? R : S, inFight = () => !title && !making && now_()?.stage === 'fight' && !sheet.id && F;
const tween = (ms, f) => new Promise(ok => tweens.push({ t: 0, ms: ms / fast / [1, 1.6, 2.5][opt.speed], f, ok })), wait = ms => tween(ms, () => {});
const heightOf = v => v.h ?? hAt(v.x, v.y), foot = v => { const [x, y] = spot(v.x, v.y, heightOf(v)); return [x + (v.dx || 0), y + (v.dy || 0)]; };
function sync(s) { snap = s; for (const u of s.units) { const v = V[u.id] ||= { x: u.x, y: u.y, flip: false, fade: u.dead ? 0 : 1, born: now }; v.u = u; if (!v.moving) { v.x = u.x; v.y = u.y; } } if (room?.key !== roomKey(s.props, s.surf)) drawRoom(s.props, s.surf); }
const face = (v, x, y) => { const d = (x - v.x) - (y - v.y); if (d) v.flip = v.u.side === 'hero' ? d < 0 : d > 0; };
const say = (v, s, c) => { const same = floats.filter(f => f.v === v && now - f.t < 300).length; floats.push({ v, s: String(s), c, t: now + same * 230 }); };
const spray = (x, y, n, cols, o = {}) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, p = Math.random() * (o.v || 40); parts.push({ x, y, vx: Math.cos(a) * p, vy: Math.sin(a) * p * .6 - (o.up || 0), g: o.g ?? 90, life: (o.life || .5) * (.5 + Math.random() * .6), t: 0, c: cols[Math.floor(Math.random() * cols.length)], s: Math.random() < .3 ? 2 : 1 }); } };
const HOT = ['#fff0a0', '#ffa62e', '#f0641e', '#8a2a1c'];
async function glide(v, path, ms, hop) { v.moving = 1; for (let i = 1; i < path.length; i++) { const [ax, ay] = path[i - 1], [bx, by] = path[i], ha = F.h[ay][ax], hb = F.h[by][bx]; face(v, bx, by); if (hop) SFX.step(); await tween(ms, k => { v.x = ax + (bx - ax) * k; v.y = ay + (by - ay) * k; v.h = ha + (hb - ha) * (hop ? k : k * k); v.dy = hop ? -Math.sin(k * 3.14) * 3 : 0; }); } v.dy = 0; v.h = undefined; v.moving = 0; }
/** The die of an attack, over whoever attacks. It begins to roll a moment before the blow and comes to rest as the blow lands, so that fights stay quick. */
async function cast(a, e) {
  if (!e.roll || !opt.rolls || !a) return; const q = { v: a, R: e.roll, left: 1, at: 0 }; thrown = thrown.filter(o => o.v !== a); thrown.push(q); SFX.knock(.35);
  tween(310, k => { q.left = k < 1 ? (1 - k) ** 2 : 0; if (k >= 1) { q.at = now; SFX.knock(.2); } }); await wait(150);
}
const aim = () => { banner = { s: F.goal === 'prior' ? `${bossName()} must fall` : AIM[F.goal], c: '#ffe9a0', t: now, ms: 1900 }; };
async function show(e) {
  const v = V[e.t], a = V[e.u], to = e.to && (() => { const [x, y] = spot(...e.to, F.h[e.to[1]][e.to[0]]); return [x, y - (V[e.t] ? 12 : 2)]; })();
  switch (e.e) {
    case 'move': await glide(a, e.path, a.u.side === 'foe' ? 95 : 105, true); sync(e.snap); return;
    case 'push': await glide(v, e.path, 80, false); sync(e.snap); return;
    case 'first':
      if (e.sure) banner = { s: 'Surprise! The party moves first', c: '#ffe9a0', t: now, ms: 1500 }; else if (!opt.rolls) banner = { s: e.first ? 'The party moves first' : 'The enemies move first', c: e.first ? '#ffe9a0' : '#ff9a7a', t: now, ms: 1500 };
      else { banner = null; const q = opened = { e, t: 0 }; SFX.knock(.6); let n = 0; await tween(FIRST + STAY, k => { q.t = k * (FIRST + STAY); while (n < 2 && q.t > [FIRST * .5, FIRST][n]) SFX.knock(.5 - n++ * .2); }); opened = null; aim(); return; }
      await wait(1100); aim(); return;
    case 'melee': { face(a, ...e.to); await cast(a, e); const [x, y] = foot(a), k = Math.hypot(to[0] - x, to[1] - y) || 1, X = (to[0] - x) / k, Y = (to[1] + 12 - y) / k; await tween(90, q => { a.dx = -X * 3 * q; a.dy = -Y * 2 * q; }); await tween(70, q => { a.dx = X * (13 * q - 3); a.dy = Y * (9 * q - 2); }); if (e.hit) SFX.hit(); else SFX.miss(); tween(130, q => { a.dx = X * 10 * (1 - q); a.dy = Y * 7 * (1 - q); }); sync(e.snap); return; }
    case 'shot': { face(a, ...e.to); await cast(a, e); const [x, y] = foot(a), s = { x, y: y - 14, kind: e.kind }, big = ['fireball', 'web', 'grease', 'dust'].includes(e.kind), d = Math.hypot(to[0] - s.x, to[1] - s.y), miss = e.hit ? 0 : 9; if (['arrow', 'dart', 'knife', 'stone'].includes(e.kind)) SFX.miss(); else if (e.kind === 'ember' || e.kind === 'fireball') SFX.fire(); else SFX.magic(); shots.push(s); const x0 = s.x, y0 = s.y, arc = e.kind === 'missile' ? [30, -26, 14, -14, 40][e.n] : big ? Math.min(60, d * .45) : 3; const T = tween(clamp(d * (big ? 4 : 2.6), 130, 560), k => { const px = s.x, py = s.y; s.x = x0 + (to[0] + miss - x0) * k; s.y = y0 + (to[1] - miss - y0) * k - Math.sin(k * 3.14) * arc; s.a = Math.atan2(s.y - py, s.x - px); if (e.kind === 'fireball' || e.kind === 'ember') spray(s.x, s.y, 2, HOT, { v: 14, life: .3, g: -20 }); if (e.kind === 'missile') spray(s.x, s.y, 1, ['#8fb4ff', '#dce8ff'], { v: 6, life: .25, g: 0 }); }).then(() => { shots.splice(shots.indexOf(s), 1); if (e.kind === 'missile') { SFX.hit(); spray(to[0], to[1], 8, ['#8fb4ff', '#fff'], { v: 50 }); } if (e.kind === 'dust') { SFX.magic(); spray(to[0], to[1], 60, ['#c8b8ff', '#fff', '#8878d0'], { v: 60, life: 1.2, g: 5 }); } }); if (e.quick) await wait(110); else await T; sync(e.snap); return; }
    case 'roll': {
      sync(e.snap); const L = e.path.map(([x, y]) => spot(x, y, F.h[y][x])); if (e.into) { const [x, y] = spot(...e.into, F.h[e.into[1]][e.into[0]]), [p, q] = L.at(-1); L.push([p + (x - p) * .6, q + (y - q) * .6]); }
      const at = [...e.path, ...(e.into ? [e.into] : [])], s = { kind: 'barrel', x: L[0][0], y: L[0][1], turn: 0, sort: 0 }; shots.push(s);
      for (let i = 1; i < L.length; i++) { SFX.roll(); await tween(85, k => { s.x = L[i - 1][0] + (L[i][0] - L[i - 1][0]) * k; s.y = L[i - 1][1] + (L[i][1] - L[i - 1][1]) * k; s.turn = i + k; s.sort = at[i - 1][0] + at[i - 1][1] + (at[i][0] + at[i][1] - at[i - 1][0] - at[i - 1][1]) * k; }); }
      shots.splice(shots.indexOf(s), 1); return;
    }
    case 'crash': { const [x, y] = spot(e.x, e.y, F.h[e.y][e.x]); SFX.crash(); shake = 5; spray(x, y - 5, 34, ['#8a5a34', '#a87444', '#5c3a28', '#c83a2a'], { v: 70, up: 35, life: .8 }); spray(x, y - 3, 26, ['#6f7a34', '#3a3f22', '#d8e070'], { v: 60, up: 12, life: .7 }); sync(e.snap); await wait(140); return; }
    case 'zap': { SFX.zap(); shake = 5; const L = e.tiles.map(([x, y]) => { const [i, j] = spot(x, y, F.h[y][x]); return [i, j - 10]; }), [x, y] = foot(a); face(a, ...e.tiles[0]); zap = { L: [[x, y - 14], ...L], t: now }; for (const [i, j] of L) spray(i, j, 5, ['#fff', '#a9c8ff', '#58c8f8'], { v: 50, life: .4 }); await wait(260); sync(e.snap); return; }
    case 'boom': { SFX.boom(); shake = 9; const [x, y] = spot(e.x, e.y, F.h[e.y][e.x]); const C = e.holy ? ['#ffffff', '#fff4c0', '#ffd860', '#a87428'] : e.cold ? ['#f0d8ff', '#c080ff', '#7a3ad0', '#3a1a70'] : HOT; auras.push({ x, y: y - 4, t: now, c: C, r: e.rad * 24, boom: 1 }); spray(x, y - 6, 90, C, { v: 110, up: 30, life: .9 }); await wait(150); sync(e.snap); await wait(140); return; }
    case 'flare': SFX.fire(); for (const [x, y] of e.tiles) { const [i, j] = spot(x, y, F.h[y][x]); spray(i, j, 9, HOT, { v: 30, up: 40, life: .7, g: 0 }); } sync(e.snap); await wait(230); return;
    case 'dmg': { sync(e.snap); v.flash = now; const [x, y] = foot(v); if (e.kind !== 'fire') SFX.hit(); spray(x, y - 12, e.kind === 'crit' ? 22 : 10, e.kind === 'fire' ? HOT : v.u.kind === 'sworn' || v.u.side === 'hero' ? ['#c83a3a', '#7a1f2c'] : ['#ece2c4', '#a89a7c'], { v: 55, up: 20 }); say(v, e.kind === 'crit' ? e.n + '!' : e.n, v.u.side === 'hero' ? '#ff7a6a' : e.kind === 'crit' ? GOLD : '#ffffff'); shake = Math.max(shake, e.n > 9 ? 4 : 2); await wait(170); return; }
    case 'die': SFX.die(); sync(e.snap); if (v.u.dead) { const [x, y] = foot(v); tween(330, k => { v.fade = 1 - k; }); spray(x, y - 6, 24, ['#ece2c4', '#a89a7c', '#6c6470'], { v: 40, up: 25, life: .8 }); } await wait(260); return;
    case 'heal': SFX.heal(); sync(e.snap); { const [x, y] = foot(v); spray(x, y - 6, 16, ['#8af08a', '#fff'], { v: 22, up: 30, g: -10, life: .8 }); } say(v, '+' + e.n, GREEN); await wait(300); return;
    case 'txt': sync(e.snap); say(v, e.s, e.c === 'good' ? '#ffe9a0' : e.c === 'bad' ? '#ff9a7a' : '#c8c0d0'); await wait(200); return;
    case 'aura': { SFX.magic(); sync(e.snap); const [x, y] = foot(v); auras.push({ x, y, t: now, c: ['#' + e.c], r: e.wide ? 90 : 26 }); await wait(330); return; }
    case 'rise': { SFX.die(); sync(e.snap); const q = V[e.t]; q.fade = 0; const [x, y] = foot(q); spray(x, y, 26, ['#a060f0', '#ece2c4'], { v: 30, up: 40, life: .8 }); await tween(420, k => { q.fade = k; }); return; }
    case 'toll': SFX.toll(); shake = 6; banner = { s: 'The bell tolls. Something rises.', c: '#d8b0ff', t: now, ms: 1500 }; { const [x, y] = spot(F.bell.x, F.bell.y, 16); auras.push({ x, y: y - 10, t: now, c: ['#a060f0'], r: 150 }); } await wait(700); return;
    case 'seal': { const [x, y] = spot(F.bell.x, F.bell.y, 16); face(a, F.bell.x, F.bell.y); SFX.hit(); SFX.bell(); shake = 7; spray(x, y - 10, 40, ['#f0d8ff', '#a060f0', '#f0c050'], { v: 80, up: 20, life: .8 }); sync(e.snap); banner = { s: e.snap.seal ? `The seal cracks: ${e.snap.seal} left` : 'The seal breaks!', c: '#f0d8ff', t: now, ms: 1200 }; await wait(550); return; }
    case 'doom': SFX.bell(); sync(e.snap); await wait(200); return;
    case 'won': sync(e.snap); for (const u of e.snap.units) if (u.side === 'foe' && !u.dead) { const q = V[u.id], [x, y] = foot(q); spray(x, y - 8, 20, ['#a060f0', '#ece2c4'], { v: 40, up: 30, life: .9 }); tween(600, k => { q.fade = 1 - k; }); } await wait(1100); return;
    case 'banner': sync(e.snap); banner = { s: e.s, c: e.c === 'bad' ? '#ff9a7a' : '#ffe9a0', t: now, ms: 1000 }; await wait(420); return;
    default: sync(e.snap);
  }
}
/** Saved before it is shown: closing the game while the enemies move must not undo the turn. */
const keepFight = () => { now_().fight = F.toJSON(); store(); };
function settle() { const G = old ? Run : Saga; if (F.over === 'won') G.won(now_(), F); else G.lose(now_()); outfit(); hover = null; store(); }
let turnOf = 1; const waiting = () => F.waiting, done = h => h.acted || h.passed;
/** The next of these in the order of the cards, going round. */
const after = (u, L, d = 1) => { const A = F.heroes, i = A.indexOf(u); for (let n = 1; n <= A.length; n++) { const h = A[(i + d * n + A.length * 2) % A.length]; if (L.includes(h)) return h; } return null; };
/** Picks somebody else by hand: whoever still has something to do first. */
const turnTo = d => { if (busy || !F.up.length) return; const L = waiting().filter(h => h !== sel), h = after(sel, L.length ? L : F.up, d); if (h) pickHero(h); };
async function play() {
  keepFight(); busy = true; preview = null; for (let L = F.take(); L.length; L = F.take()) for (const e of L) await show(e); busy = false; ab = null; armed = '';
  if (F.over) { settle(); return; }
  // Whoever has acted hands over to the next in line. Hit and Run is the exception, as its point is to move afterwards.
  if (F.round !== turnOf) { turnOf = F.round; sel = null; } const W = waiting(); if (!sel || sel.down || sel.passed || (sel.acted && !(F.knows(sel, 'fleet') && sel.left >= 1 && !sel.stuck))) sel = after(sel, W) || (sel && !sel.down ? sel : F.up[0]);
  if (!opt.hold && !W.length && F.up.every(h => h.passed || h.left < 1 || h.stuck || h.held)) endTurn();
}
const order = f => { if (busy || F.over) return; if (f() !== false) play(); else SFX.no(); };
// ---------- the run, and keeping it
const KEYS = { run: 'ninthbell.pixel.run', saga: 'ninthbell.pixel.saga' };
export function store() {
  try { for (const [k, q] of [['run', R], ['saga', S]]) if (q) localStorage.setItem(KEYS[k], JSON.stringify(q)); else localStorage.removeItem(KEYS[k]); } catch { /* private window, or full */ }
}
/** Everybody's looks follow from what they carry. */
function outfit() {
  if (old || !S) { worn.gear = R?.gear || []; worn.plus = R?.plus || {}; }
  for (const m of [...(S?.party || []), ...(S?.recruits || [])]) dress(m);
}
function open(f, words) { F = f; V = {}; room = null; parts = []; floats = []; auras = []; shots = []; thrown = []; opened = null; snap = null; sync(F.events[0]?.snap || F.snap()); for (const v of Object.values(V)) { const t = v.u.side === 'hero' ? F.bell : F.heroes[0]; face(v, t.x, t.y); } turnOf = F.round; sel = waiting()[0] || F.up[0]; ab = null; hover = null; busy = false; banner = { s: words, c: '#ffe9a0', t: now, ms: 1900 }; }
const AIM = { seal: 'Break the seal, and leave nobody standing', slay: 'Nobody may be left standing', prior: 'must fall' };
const act = f => { const ok = f(now_()); if (ok === false) { SFX.no(); return false; } outfit(); store(); return true; };
/** Everything the other screens can ask for. */
const game = {
  get R() { return R; }, get S() { return S; }, get old() { return old; }, get title() { return title; }, get making() { return making; }, act,
  /** From the title to the story, the making of a character, and from there into the game. */
  create() { newOpening(); newCreate(); making = true; title = false; old = false; tree(false); },
  start(hero, grim) { title = false; S = Saga.newGame((Math.random() * 1e9) | 0, hero, grim); opt.runs++; keepOpt(); making = false; old = false; outfit(); store(); },
  resume(run = false) {
    old = run; title = false; making = false; outfit(); const q = now_(); if (q.stage === 'fight') { open(Fight.from(q.fight), 'Your turn'); if (F.over) settle(); } else if (q.stage === 'walk') this.halls();
  },
  menu() { if (busy) return; walkStop(); if (!old && S?.stage === 'walk' && !making) { S.pos = walkPos(); store(); } title = true; making = false; SFX.tick(); },
  forget() { if (old) R = null; else S = null; F = null; title = true; store(); },
  /** Closes the window. Everything is saved by the time the title is shown. */
  quit() { store(); window.close(); },
  /** Deletes the saved game, or with `run` the older run, from the title. */
  erase(run = false) { if (run) R = null; else S = null; F = null; old = false; outfit(); store(); },
  fight() { const G = old ? Run : Saga, q = now_(); q.stage = 'fight'; open(G.battle(q), ''); aim(); if (F.events.length) play(); else keepFight(); },
  go(stage) { act(q => Saga.goOn(q, stage)); if (S.stage === 'walk') this.halls(); }, halls() { enterWalk(S.levels[S.depth], S.pos, { lairs: (r, door) => Saga.placesIn(S, r, door).lairs, thief: !!thiefOf(S), kindles: !!S.flags.lanterns }); },
  descend(d, from) { act(q => Saga.descend(q, d, from)); this.halls(); }, talk(id) { act(q => Saga.speak(q, id)); }, party(on = true, id = null) { walkStop(); if (on && !old && S) openGrowth(S, id); else tree(on); }, store,
  /** Opens the page about somebody, if this is a moment for it. */
  character(id) { if (old || making || title || !S || busy || ['intro', 'lost', 'done'].includes(S.stage)) return; walkStop(); openSheet(id); },
  /** Hit points now: during a fight the party's own are still those from before it. */
  hpOf: m => S?.stage === 'fight' && F?.heroes.find(h => h.kind === m.id)?.hp || (S?.stage === 'fight' && F ? 0 : m.hp),
};
const bossName = () => F.units.find(u => u.boss)?.name || 'The master of this place';
try { R = Run.load(localStorage.getItem(KEYS.run)); S = Saga.load(localStorage.getItem(KEYS.saga)); outfit(); } catch (e) { console.error(e); /* a private window has no saves */ }

// ---------- what is under the pointer
function under(px, py) {
  const L = Object.values(V).filter(v => !v.u.dead).sort((a, b) => b.x + b.y - a.x - a.y); for (const v of L) { const [x, y] = foot(v); if (Math.abs(px - x) <= 7 && py <= y + 3 && py >= y - (v.u.down ? 6 : 20)) return [v.u.x, v.u.y]; }
  // A barrel stands up over the square behind it, and whoever points at its lid means the barrel.
  for (const p of room.props) if (p.k === 'barrel') { const [x, y] = spot(p.x, p.y, F.h[p.y][p.x]); if (Math.abs(px - x) <= 6 && py <= y + 4 && py >= y - 14) return [p.x, p.y]; }
  const [bx, by] = spot(F.bell.x, F.bell.y, 16); if (Math.abs(px - bx) < 9 && py < by + 4 && py > by - 16) return [F.bell.x, F.bell.y]; return room.seen.at(px, py);
}
/** Works out what a click on a square would do, for the picture and for the click itself. */
function consider(x, y, what = ab) {
  if (!sel || busy || sel.down) return null; const t = F.at(x, y), bell = F.goal === 'seal' && F.seal > 0 && F.bell.x === x && F.bell.y === y; let k = what; const cask = F.props[[x, y]] === 'barrel';
  if (!k) { if (bell) k = 'seal'; else if (cask) k = 'kick'; else if (t && t.side === 'foe') k = basicOf(sel); else if (t && t.side === 'hero') return t === sel ? null : { pick: t }; else { if (sel.stuck || sel.held) return { why: sel.stuck ? 'Stuck fast' : 'Paralysed' }; const R = F.reach(sel); return R.ok(x, y) ? { walk: R.path(x, y), x, y } : { why: F.props[[x, y]] ? '' : 'Too far to walk' }; } }
  const A = ABIL[k], c = A.t === 'self' ? sel : { x, y }, D = F.forecast(sel, k, c.x, c.y); if (D.ok || !(A.melee || A.t === 'seal' || A.t === 'kick') || F.blocked(sel, k) || !(bell || cask || t?.side === 'foe')) return { ab: k, x: c.x, y: c.y, D };
  const w = F.approach(sel, { x, y }, k); return w ? { ab: k, x, y, D: w.F, walk: w.path } : { ab: k, x, y, D };
}
function commit(p) {
  if (!p) return; if (p.pick) { sel = p.pick; ab = null; SFX.tick(); return; } if (p.ab && !p.D.ok) { SFX.no(); return; } if (!p.ab && !p.walk) { SFX.no(); return; }
  const u = sel; order(() => { if (p.walk?.length) { const e = p.walk.at(-1); F.move(u, ...e); if (u.x !== e[0] || u.y !== e[1]) return; } if (p.ab) return F.use(u, p.ab, p.x, p.y); });
}
/** Why somebody cannot walk just now, or ''. */
const rooted = u => u.down ? 'Down' : u.held ? 'Paralysed' : u.stuck ? 'Stuck fast' : u.left < 1 ? 'No steps left' : '';
/** Back to walking, which is what a click on the floor does while no action is chosen. */
const walkMode = () => { if (busy || !sel) return; const why = rooted(sel); ab = null; armed = ''; if (why) { SFX.no(); say(V[sel.id], why, '#c8c0d0'); } else SFX.tick(); };
/** `atOnce` is for a click with the mouse: what needs no target is done at once, as pointing at it has shown what it does. A key or a finger shows it first. */
const choose = (k, atOnce = false) => { if (busy || !sel) return; const why = F.blocked(sel, k); if (why) { SFX.no(); say(V[sel.id], why, '#c8c0d0'); return; } if (ABIL[k].t === 'self' && (atOnce || ab === k)) { const p = consider(sel.x, sel.y, k); if (!p.D.ok) say(V[sel.id], p.D.why, '#c8c0d0'); commit(p); return; } SFX.tick(); ab = ab === k ? null : k; armed = ''; };
const pickHero = h => { if (!h.down) { sel = h; ab = null; armed = ''; SFX.tick(); } };

// ---------- drawing a fight
const edge = (x, y, h, side, c) => { const [a, m] = spot(x, y, h), b = m - 8; for (let i = 0; i < 8; i++) { const [X, Y] = side === 0 ? [a + i * 2, b + i] : side === 1 ? [a + 14 - i * 2, b + 8 + i] : side === 2 ? [a - 16 + i * 2, b + 8 + i] : [a - 2 - i * 2, b + i]; if (room.seen.shows(x, y, X, Y)) rect(X, Y, 2, 1, c); } };
/** The colour over one square, without the part of it that a ledge in front covers. */
function veil(c, x, y, a, b) {
  const k = [c, x, y].join(); if (room.veils[k]) return room.veils[k]; const q = room.veils[k] = canvas(32, 16), z = q.getContext('2d'); z.fillStyle = c;
  for (const [i, j] of diamond) if (room.seen.shows(x, y, a + i, b + j)) { z.globalAlpha = (i >> 1) + j & 1 ? .4 : .2; z.fillRect(i + 16, j, 1, 1); } return q;
}
function area(L, c, line) { const S = new Set(L.map(p => p.join())); for (const [x, y] of L) { const h = F.h[y][x], [a, m] = spot(x, y, h); g.drawImage(veil(c, x, y, a, m - 8), a - 16, m - 8); for (const [s, X, Y] of [[0, x, y - 1], [1, x + 1, y], [2, x, y + 1], [3, x - 1, y]]) if (!S.has([X, Y].join())) edge(x, y, h, s, line); } }
const FACES = { hero: BLUE, foe: RED };
function shieldAt(x, y, full, c = '#9fd0ff') { rect(x - 1, y - 1, 7, 7, '#0c0912'); ['11111', '11111', '11111', '01110', '00100'].forEach((r, j) => [...r].forEach((q, i) => { if (q === '1') rect(x + i, y + j, 1, 1, full || i < 3 ? c : '#34425c'); })); }
function drawUnit(v) {
  const u = v.u, [x, y] = foot(v), f = v.fade; if (u.dead && f <= 0) return; const sl = sel && u.id === sel.id && !busy, col = u.side === 'foe' ? RED : sl ? GOLD : BLUE, spent = u.side === 'hero' && done(F.unit(u.id) || u) && F.side === 'hero' && !sl;
  g.globalAlpha = f * .5; g.fillStyle = '#0a080e'; g.beginPath(); for (let j = -5; j <= 5; j++) { const w = Math.round(11 * Math.sqrt(1 - (j / 5.4) ** 2)); g.fillRect(x - w, y + j - (v.dy || 0), w * 2 + 1, 1); } g.globalAlpha = f * (spent ? .45 : 1); g.fillStyle = col; let pw = 0; for (let j = -5; j <= 5; j++) { const w = Math.round(11 * Math.sqrt(1 - (j / 5.4) ** 2)), n = Math.round(11 * Math.sqrt(Math.max(0, 1 - ((Math.abs(j) + 1) / 5.4) ** 2))), k = Math.max(1, w - n); g.fillRect(x - w, y + j - (v.dy || 0), k, 1); g.fillRect(x + w + 1 - k, y + j - (v.dy || 0), k, 1); pw = w; } g.globalAlpha = 1;
  const pal = u.side === 'hero' ? palOf(u.kind) : '', S = sprite(u.kind, pal, v.flip, now - (v.flash ?? -999) < 90 ? 'white' : ''), cx = v.flip ? S.width - 2 - (CX[u.kind] || 8) : CX[u.kind] || 8, bx = x - cx - 1, bot = y + 4;
  if (u.down) { g.save(); g.globalAlpha = .9; g.translate(x + 11, y - 6); g.rotate(Math.PI / 2); g.drawImage(S, 0, 0); g.restore(); return; }
  const T = u.tags, still = T.includes('Asleep') || T.includes('Paralysed') || T.includes('Fallen'), bob = !still && !v.moving && Math.floor(now / 520 + u.id * .37) % 2 ? 1 : 0, cut = 13; g.globalAlpha = f * (T.includes('Hidden') ? .45 : 1);
  if (u.images) for (let i = 0; i < u.images; i++) { g.globalAlpha = .4; g.drawImage(S, Math.round(bx + Math.sin(now / 500 + i * 2.1) * 11), Math.round(bot - S.height + Math.cos(now / 500 + i * 2.1) * 3)); g.globalAlpha = 1; }
  g.drawImage(S, 0, cut, S.width, S.height - cut, Math.round(bx), Math.round(bot - S.height + cut), S.width, S.height - cut); g.drawImage(S, 0, 0, S.width, cut, Math.round(bx), Math.round(bot - S.height + bob), S.width, cut); g.globalAlpha = 1;
  if (T.includes('Asleep')) text(x + 6, y - 28 - Math.floor(now / 400) % 4, 'z', '#c8b8ff');
}
function drawBars(v, F2) {
  const u = v.u; if (u.dead || u.down || v.fade < 1) return; const [x, y] = foot(v), t = y - rowsOf(u.kind).length - 2, w = 18; rect(x - w / 2 - 1, t - 1, w + 2, 4, '#0c0912'); rect(x - w / 2, t, w, 2, '#3a2a34'); const h = F2?.hits.find(q => q.id === u.id), hp = Math.max(1, Math.round(w * u.hp / u.max)); rect(x - w / 2, t, hp, 2, u.side === 'foe' ? '#e85050' : GREEN);
  if (h?.lo && Math.floor(now / 220) % 2) { const n = Math.min(u.hp, h.avg ?? (h.lo + h.hi) / 2), a = Math.round(w * (u.hp - n) / u.max); rect(x - w / 2 + a, t, hp - a, 2, '#fff'); } const s = F.shelter(u.x, u.y); if (s && u.side === 'hero') shieldAt(x - w / 2 - 9, t - 2, s === 2);
  const tag = u.tags.find(q => q !== 'Blessed'); if (tag && !h && !busy) mid(x, t - 10, tag, u.side === 'foe' ? '#ffb0a0' : '#dfe6f4');
}
/** A barrel on its side. The planks and the dark lines between them pass over it as it turns. */
function drawCask({ x, y, turn }) {
  for (let j = 0; j < 11; j++) for (let i = -8; i <= 8; i++) {
    if (Math.abs(j - 5) > (Math.abs(i) > 6 ? 4 : 5)) continue; const hoop = Math.abs(i) === 5, rim = j === 0 || j === 10 || Math.abs(i) === 8, gap = (j + Math.floor(turn * 9)) % 4 === 0;
    rect(x + i, y - 7 + j, 1, 1, rim ? '#2a1812' : hoop ? j < 4 ? '#c83a2a' : '#7a2420' : gap ? '#4a2e1c' : j < 4 ? '#a87444' : j < 7 ? '#8a5a34' : '#5c3a28');
  }
}
function chip(x, y, s, bg) { const w = tw(s) + 6; x = Math.round(x - w / 2); rect(x - 1, y - 1, w + 2, 11, '#0c0912'); rect(x, y, w, 9, bg); text(x + 3, y + 1, s, '#fff4d0', false); }
function drawFight(dt) {
  const s = snap, P = preview; g.save(); if (shake > .3) { g.translate(Math.round((Math.random() - .5) * shake), Math.round((Math.random() - .5) * shake * .6)); shake *= Math.exp(-dt * 9); }
  g.drawImage(room.floor, 0, 0); for (const [i, [x, y]] of room.torches.entries()) { const f = Math.floor(now / 110 + i * 3) % 4; g.globalAlpha = .07 + .02 * (f % 3); g.fillStyle = '#ffb050'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.globalAlpha = 1; rect(x - 1, y, 3, 6, '#5a3a22'); rect(x - 2, y - 1, 5, 2, '#8a8490'); flame(g, x, y - 1, f > 1, 1 + f % 2); }
  if (s.doom) area(s.doom, Math.floor(now / 260) % 2 ? '#a050ff' : '#7030d0', '#d8a0ff'); const ready = !busy && F.side === 'hero' && !F.over;
  if (ready && sel && !sel.down) {
    if (!ab && sel.left >= 1 && !sel.stuck && !sel.held) { const R = F.reach(sel), L = Object.keys(R.D).map(k => k.split(',').map(Number)).filter(([x, y]) => R.ok(x, y)); if (L.length > 1) area(L, '#3a7ad0', '#4f94e0'); }
    if (hover && !ab) { const t = F.at(...hover); if (t?.side === 'foe' && !P?.D?.ok) { const R = F.reach({ ...t, side: 'foe' }, t.mv); area(Object.keys(R.D).map(k => k.split(',').map(Number)), '#c03838', '#e05050'); } }
    if (P?.D?.tiles.length) area(P.D.tiles, '#ff7a28', '#ffd060'); else if (P?.D && !P.D.ok && ab && hover) area([hover], '#806070', '#a89cac');
    if (ab && ABIL[ab].range && !P?.D?.tiles.length) for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (Math.hypot(x - sel.x, y - sel.y) <= rangeOf(sel, ab) + .3 && F.sees(sel, { x, y }) && !F.props[[x, y]]) { const [a, m] = spot(x, y, F.h[y][x]); rect(a - 1, m, 2, 1, '#ffd060', .6); }
    if (P?.D?.ok && P.D.roll) for (const [i, [x, y]] of P.D.roll.entries()) if (i) { const [a, b] = spot(x, y, F.h[y][x]), k = (Math.floor(now / 120) - i) % 3 === 0; rect(a - 2, b - 2, 5, 5, '#0c0912'); rect(a - 1, b - 1, 3, 3, k ? '#ffffff' : '#ffb050'); }
    if (P?.walk?.length) { let q = [sel.x, sel.y]; for (const p of P.walk) { const [a, b] = spot(...q, F.h[q[1]][q[0]]), [c, d] = spot(...p, F.h[p[1]][p[0]]); for (let i = 0; i < 4; i++) { const k = (i + (now / 160) % 1) / 4; rect(a + (c - a) * k - 1, b + (d - b) * k - 1, 3, 3, '#0c0912'); rect(a + (c - a) * k, b + (d - b) * k, 1, 1, '#fff'); } q = p; } const e = P.walk.at(-1); area([e], '#9fd0ff', '#fff'); }
  }
  const things = []; for (const p of room.props) things.push([p.sort, () => {
    if (p.bell) { const [x, y] = spot(p.x, p.y, 16), S = sprite(p.k), k = s.seal; if (p.k === 'chest') { g.drawImage(S, x - 9, y - S.height + 6); return; } g.drawImage(S, x - 9, y - S.height + 7); const q = .5 + .5 * Math.sin(now / 300); g.globalAlpha = .1 + .12 * q; g.fillStyle = '#a060f0'; g.beginPath(); g.arc(x, y - 4, 13, 0, 7); g.fill(); g.globalAlpha = 1; if (F.goal === 'seal') for (let i = 0; i < 3; i++) { rect(x - 8 + i * 6, y - 18, 4, 4, '#0c0912'); rect(x - 7 + i * 6, y - 17, 2, 2, i < k ? '#d0a0ff' : '#3a3048'); } return; }
    const hid = Object.values(V).some(v => !v.u.dead && v.x + v.y < p.sort && v.x + v.y > p.sort - 5 && Math.abs((v.x - v.y) - (p.x - p.y)) < 1.2 && p.k === 'pillar'); g.globalAlpha = hid ? .42 : 1; g.drawImage(p.c, p.px, p.py); g.globalAlpha = 1;
  }]);
  for (const v of Object.values(V)) things.push([v.x + v.y + .1, () => drawUnit(v)]); for (const q of shots) if (q.kind === 'barrel') things.push([q.sort + .05, () => drawCask(q)]);
  for (const k in s.surf) { const [x, y] = k.split(',').map(Number), [a, b] = spot(x, y, F.h[y][x]), q = s.surf[k]; if (q.k === 'fire') things.push([x + y + .2, () => { const f = Math.floor(now / 120 + x * 3 + y * 5); flame(g, a - 7, b + 2, f & 1, f % 3); flame(g, a + 6, b + 1, f & 2, (f + 1) % 3 + 1); flame(g, a, b + 6, f & 1, (f + 2) % 3); if (Math.random() < dt * 2) parts.push({ x: a + Math.random() * 16 - 8, y: b - 6, vx: 0, vy: -22, g: -6, life: .9, t: 0, c: '#ffb040', s: 1 }); }]); else if (q.k === 'web') things.push([x + y + .15, () => { g.globalAlpha = .75; const n = 7; for (let i = 0; i < n; i++) { const A = i / n * 6.28 + x, X = Math.cos(A) * 15, Y = Math.sin(A) * 7.5; for (let j = 0; j < 15; j += 1) rect(a + X * j / 15, b + Y * j / 15, 1, 1, '#dfe4ee', .7); const A2 = (i + 1) / n * 6.28 + x; for (const r of [.4, .75]) for (let j = 0; j < 8; j++) rect(a + r * (X + (Math.cos(A2) * 15 - X) * j / 8), b + r * (Y + (Math.sin(A2) * 7.5 - Y) * j / 8), 1, 1, '#b8c0d0', .7); } g.globalAlpha = 1; }]); }
  things.sort((a, b) => a[0] - b[0]); for (const t of things) t[1]();
  for (const a of auras) { const k = (now - a.t) / (a.boom ? 420 : 700); if (k > 1) continue; if (a.boom) { for (let i = 3; i >= 0; i--) { const r = a.r * Math.min(1, k * 2.2) * (1 - i * .04 - (3 - i) * .22); if (r > 0 && k < .4 + i * .18) { g.globalAlpha = 1 - k * .7; g.fillStyle = a.c[i]; for (let j = -r / 2; j <= r / 2; j++) { const w = Math.sqrt(Math.max(0, 1 - (j * 2 / r) ** 2)) * r; g.fillRect(Math.round(a.x - w), Math.round(a.y + j - r * .12), Math.round(w * 2), 1); } } } g.globalAlpha = 1; } else for (let i = 0; i < 64; i++) { const q = i / 64 * 6.28; rect(a.x + Math.cos(q) * a.r * k, a.y + Math.sin(q) * a.r * k * .5, 2, 1, a.c[0], 1 - k); } } auras = auras.filter(a => now - a.t < 800);
  if (zap && now - zap.t < 260) { for (const [c, w] of [['#58a8ff', 3], ['#fff', 1]]) for (let i = 1; i < zap.L.length; i++) { const [a, b] = zap.L[i - 1], [e, f] = zap.L[i]; let px = a, py = b; for (let k = 1; k <= 4; k++) { const X = a + (e - a) * k / 4 + (k < 4 ? Math.sin(now / 20 + i * 9 + k * 5) * 5 : 0), Y = b + (f - b) * k / 4 + (k < 4 ? Math.cos(now / 23 + i * 7 + k * 3) * 4 : 0); for (let q = 0; q < 8; q++) rect(px + (X - px) * q / 8, py + (Y - py) * q / 8, w, w, c); px = X; py = Y; } } }
  for (const q of shots) { if (q.kind === 'barrel') continue; if (['dart', 'knife'].includes(q.kind)) for (let i = 0; i < 5; i++) rect(q.x - Math.cos(q.a || 0) * i, q.y - Math.sin(q.a || 0) * i, q.kind === 'knife' && i < 3 ? 2 : 1, 1, i < 3 ? '#f0f4f8' : q.kind === 'dart' ? '#e04848' : '#a8703c'); else if (q.kind === 'arrow') for (let i = 0; i < 9; i++) rect(q.x - Math.cos(q.a || 0) * i, q.y - Math.sin(q.a || 0) * i, 1, 1, i < 2 ? '#fff' : '#c8a070'); else { const [c, r] = SHOT[q.kind] || SHOT.missile; rect(q.x - r / 2 - 1, q.y - r / 2, r + 2, r, c); rect(q.x - r / 2, q.y - r / 2 - 1, r, r + 2, c); rect(q.x - r / 4, q.y - r / 4, Math.ceil(r / 2), Math.ceil(r / 2), '#fff'); } }
  for (const p of parts) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; rect(p.x, p.y, p.s, p.s, p.c, clamp(2 - p.t / p.life * 2, 0, 1)); } parts = parts.filter(p => p.t < p.life);
  if (ready && P?.D?.ok && P.D.tiles.length && ['tile'].includes(ABIL[P.ab].t)) { const [ax, ay] = foot(V[sel.id]), [bx, by] = spot(P.x, P.y, F.h[P.y][P.x]); for (let k = 0; k < 40; k++) if ((k + Math.floor(now / 70)) % 4 < 2) { const q = k / 40, X = ax + (bx - ax) * q, Y = ay - 14 + (by - ay + 14) * q - Math.sin(q * 3.14) * 40; rect(X - 1, Y - 1, 4, 4, '#280e0a'); rect(X, Y, 2, 2, '#fff0a0'); } }
  const D = ready && P?.D?.ok ? P.D : null, L = Object.values(V).sort((a, b) => a.x + a.y - b.x - b.y); for (const v of L) drawBars(v, D);
  if (D) for (const h of D.hits) { const v = V[h.id]; if (!v || h.p === undefined) continue; const [x, y] = foot(v); chip(x, y - rowsOf(v.u.kind).length - 14, h.ally ? 'ALLY!' : h.p + '%', h.ally ? '#c01838' : '#b8481c'); }
  if (ready && P?.walk?.length) { const [x, y] = P.walk.at(-1), c = F.shelter(x, y); if (c) { const [a, b] = spot(x, y, F.h[y][x]); shieldAt(a - 2, b - 14, c === 2); } }
  for (const f of floats) { const k = (now - f.t) / 1100; if (k < 0 || k > 1) continue; const [x, y] = foot(f.v); g.globalAlpha = 1; mid(x, y - 34 - k * 14, f.s, f.c); } floats = floats.filter(f => now - f.t < 1100);
  thrown = thrown.filter(q => q.left || now - q.at < READ); for (const q of thrown) { const [x, y] = foot(q.v); drawThrow(q.R, x, y - rowsOf(q.v.u.kind).length - 22, q.left, now - q.at, q.v.u.side === 'foe'); }
  g.restore(); drawHud(ready, P); if (opened) drawFirst(opened.e, opened.t);
}
function drawHud(ready, P) {
  const s = snap, tip = ui.tip; text(8, 6, `Round ${s.round}`); text(8, 17, old ? Run.STOPS[Run.here(R).k].n : Saga.roomOf(S).name, DIM); const m = inBox({ x: 4, y: 26, w: 40, h: 14 }); text(8, 29, 'Menu', m ? GOLD : '#7a6c80'); button(4, 26, 40, 14, game.menu);
  const left = s.units.filter(u => u.side === 'foe' && !u.dead).length; right(W - 8, 6, F.goal === 'seal' ? s.seal ? `Break the seal: ${s.seal} left` : `Still standing: ${left}` : F.goal === 'slay' ? `Still standing: ${left}` : `${bossName()} must fall`); right(W - 8, 17, F.goal === 'slay' ? 'Everybody here must fall' : !s.seal ? 'The seal is broken' : s.toll > 1 ? `Bell tolls in ${s.toll} rounds` : 'Bell tolls this round', OR); if (s.doom) right(W - 8, 28, 'The marked floor will burst', '#d8a0ff');
  const foes = s.units.filter(u => u.side === 'foe' && !u.dead), w0 = 20; let X = W / 2 - foes.length * 11; for (const u of foes) { const on = hover && F.at(...hover)?.id === u.id; panel(X, 2, w0, 18, on ? GOLD : RED, '#2c263a'); headOf(u.kind, X + 1, 4, '', 13); rect(X + 2, 21, 16, 2, '#3a2a34'); rect(X + 2, 21, Math.max(1, Math.round(16 * u.hp / u.max)), 2, '#e85050'); button(X, 0, 20, 22, null, { foe: u.id }); X += 22; }
  // Who or what is under the pointer, on the left; what the order would do, on the right.
  const at = tip?.foe ? F.unit(tip.foe) : tip?.hero !== undefined ? F.unit(tip.hero) : hover && F.at(...hover); if (at && !tip?.ab) { const hero = at.side === 'hero'; panel(4, 158, 114, 47, hero ? BLUE : RED); text(10, 163, short(at.name, 98 - tw(`${at.hp}/${at.max}`))); right(112, 163, `${at.hp}/${at.max}`, hero ? GREEN : '#ff9a8a'); const N = F.tags(at); text(10, 174, N[0] || (hero ? `Moves ${at.mv}` : at.undead ? 'Undead' : 'Living'), N[0] ? OR : DIM); if (!hero) { right(112, 174, `Moves ${at.mv}`, DIM); text(10, 184, at.range ? 'Shoots' : 'Strikes', DIM); right(112, 184, `${at.dmg[0] + at.dmg[2]} to ${at.dmg[0] * at.dmg[1] + at.dmg[2]}`); text(10, 194, at.para ? 'Its touch paralyses' : `Saves ${at.sv}%`, DIM); } else { if (tip?.hero !== undefined && !old) text(10, 184, `${touch ? 'Tap' : 'Click'} ${at.id === sel?.id || at.down ? 'to read more' : 'to choose'}`, OR); else text(10, 184, F.shelter(at.x, at.y) === 2 ? 'Beside full cover' : F.shelter(at.x, at.y) ? 'Beside half cover' : 'In the open', DIM); text(10, 194, F.surf[[at.x, at.y]]?.k === 'fire' ? 'Standing in fire!' : at.down ? 'Down' : '', OR); if (!at.down && F.surf[[at.x, at.y]]?.k !== 'fire' && at.cls) text(10, 194, short(CLASSES[at.cls].name, 102), DIM); } }
  if (sel && !F.over) { const L = waiting(), n = F.up.length - L.length; panel(4, 208, 114, 17, ready ? '#a88654' : '#5c4a46'); const c = x => ready ? inBox({ x, y: 208, w: 18, h: 17 }) ? GOLD : CR : DIM; for (let i = 0; i < 4; i++) { rect(9 + i, 216 - i, 1, 1 + i * 2, c(4)); rect(112 - i, 216 - i, 1, 1 + i * 2, c(100)); } mid(61, 213, ready ? [done(sel) ? `${sel.name}: done` : `${sel.name}: ${n + 1} of ${F.up.length}`, sel.name].find(q => tw(q) <= 76) || short(sel.name, 76) : 'Wait', ready ? done(sel) ? DIM : GOLD : DIM); if (ready) { button(4, 208, 18, 17, () => turnTo(-1)); button(100, 208, 18, 17, () => turnTo(1)); } }
  const cask = !tip && !ab && hover && F.props[hover] === 'barrel', high = !tip && !ab && hover && !at && !F.props[hover] ? F.h[hover[1]][hover[0]] : 0, k = tip?.ab || P?.ab || ab, px = 362, note = ready && sel && (tip?.move ? ['Move', `${touch ? 'Tap' : 'Click'} a blue square to walk there. ${rooted(sel) || `Steps left: ${Math.floor(sel.left)}`}.`] : tip?.end ? !waiting().length ? ['End round', 'Everybody is finished. The enemies move next.'] : ['End turn', (n => n ? `Ends only the turn of ${sel.name}. ${n.name} is next.` : opt.hold ? `${sel.name} is the last. The enemies wait for "End round".` : `${sel.name} is the last. The enemies move next.`)(after(sel, waiting().filter(h => h !== sel)))] : cask ? ['Oil barrel', aboutBarrel([sel, ...F.up])] : high ? [high > 8 ? 'High ground' : 'A step up', `+10% to hit anybody lower down, and they have -10% to hit back.${P?.why ? ` ${P.why}.` : ''}`] : null);
  if (note) {
    // What a kick would do comes first, and stands out from the description.
    const D = cask && P?.ab === 'kick' ? P.D : null, bad = D?.ok && D.hits.find(h => h.ally), hot = D && (!D.ok || bad), K = D ? wrap(!D.ok ? D.why : bad ? `${F.unit(bad.id).name} is in the way!` : D.fiery ? 'Kick it into the fire' : D.struck ? `Kick it into ${F.unit(D.struck).name}: ${D.hits[0].lo}-${D.hits[0].hi}` : `Kick it ${D.roll.length - 1} square${D.roll.length > 2 ? 's' : ''} away`, 103) : [];
    const L = [...K, ...wrap(note[1], 103)], far = (cask || high) && ui.ptr.x > W / 2, X = far ? 4 : px, up = Math.max(0, L.length - 3) * 10 + (far ? 20 : 0), tall = 47 + up - (far ? 20 : 0);
    // On the side of the room that is not pointed at, because it would cover the very square.
    panel(X, 178 - up, 114, tall); text(X + 6, 183 - up, note[0], OR); L.forEach((l, i) => text(X + 6, 194 - up + i * 10, l, i >= K.length ? DIM : hot ? '#ff9a7a' : CR)); if (touch && D?.ok && armed) right(W - 6, 167 - up, 'Tap again to do it', GOLD);
  }
  else if (ready && k) {
    const A = ABIL[k], D = !tip?.ab && P?.ab === k ? P.D : null, bad = D && D.ok && D.hits.find(h => h.ally), told = D && !D.ok && hover && A.t !== 'self' || D?.ok && D.hits.length && (D.hits.length === 1 && !bad && !D.hits[0].avg && D.hits[0].lo || k === 'fireball' || k === 'bolt' || D.hits[0].lo), L = told ? [] : wrap(about(sel, k), 103);
    // The panel grows upwards, so that a long description is never cut.
    const up = Math.max(0, L.length - 3) * 10; panel(px, 178 - up, 114, 47 + up); text(px + 6, 183 - up, nameOf(sel, k), OR); const many = k === 'potion' ? F.potions : sel.uses[k] ?? shotsOf(sel, k); if (many !== undefined) right(px + 108, 183 - up, `x${many}`);
    const one = D?.ok && D.hits.length === 1 && !bad && !D.hits[0].avg ? D.hits[0] : null; if (D && !D.ok && hover && A.t !== 'self') { text(px + 6, 195, D.why, '#ff9a7a'); }
    else if (D?.ok && one && one.lo) { text(px + 6, 194, `Hits ${one.p}%${opt.rolls && one.p < 100 ? ` (${needOf(one.p)}+)` : ''}`); right(px + 108, 194, one.lo === one.hi ? one.lo : `${one.lo}-${one.hi}`, '#ffffff'); (D.notes.length ? D.notes : [[one.k > 1 ? '' : touch ? '' : 'Click to attack', '']]).slice(0, one.k > 1 ? 1 : 2).forEach(([n, v], i) => { text(px + 6, 204 + i * 10, n, DIM); if (v) right(px + 108, 204 + i * 10, (v > 0 ? '+' : '') + v, v > 0 ? GREEN : '#ff9a7a'); }); if (one.k > 1) text(px + 6, 214, one.k > 2 ? 'Triple damage' : 'Double damage', GOLD); }
    else if (D?.ok && D.hits.length && (k === 'fireball' || k === 'bolt' || D.hits[0].lo)) { const n = D.hits.filter(h => !h.ally).length; text(px + 6, 194, n === 1 ? '1 enemy' : n ? `${n} enemies` : 'No enemies'); const h = D.hits[0]; right(px + 108, 194, `${h.lo}-${h.hi}`, '#ffffff'); text(px + 6, 204, ABIL[k].cd ? 'Each may be missed' : 'Half if they save', DIM); if (bad) { rect(px + 4, 213, 106, 9, '#6a1428'); mid(px + 57, 214, `${F.unit(bad.id).name} will burn!`, '#ffe8dc', false); } else if (D.tiles.some(p => F.props[p] === 'barrel')) text(px + 6, 214, 'Sets off the oil', OR); else text(px + 6, 214, ABIL[k].cd ? '% is the chance to hit' : '% is for full damage', DIM); }
    else L.forEach((l, i) => text(px + 6, 194 - up + i * 10, l, DIM)); if (A.t === 'self' && ab === k) right(W - 6, 167 - up, finger ? 'Tap again to do it' : 'Press the key again to do it', GOLD); else if (touch && D?.ok && armed) right(W - 6, 167 - up, 'Tap again to do it', GOLD);
  } else if (ready && P?.why) { right(W - 6, 216, P.why, DIM); }
  tray(); F.heroes.forEach((live, i) => { const kind = live.kind, u = s.units.find(q => q.id === live.id), x = card(i, kind, live.name, u.hp, u.max, { on: sel?.id === u.id, down: u.down, dim: done(live) && ready }); if (ready && !u.down) { rect(x + 43, 234, 3, 3, done(live) ? '#3a3048' : GOLD); rect(x + 43, 239, 3, 3, live.left >= 1 && !live.stuck ? BLUE : '#3a3048'); } button(x, 232, 49, 35, () => { if (!old && (live.down || sel === live)) { SFX.tick(); game.character(live.kind); } else pickHero(live); }, { hero: u.id }); });
  if (sel) { const { x, w, key } = MOVE_AT, no = rooted(sel), on = ready && !ab && !no; panel(x, 233, 23, 23, on ? GOLD : '#5c4a46', on ? '#4a281e' : '#221c2e'); icon('move', x + 3, 236); if (no || !ready) rect(x + 2, 235, 19, 19, '#14101d', .62); else { const n = Math.floor(sel.left); text(x + 21 - tw(n), 247, n, '#8ab0e0'); } mid(x + 12, 259, key.toUpperCase(), on ? GOLD : DIM); button(x, 231, w, 38, walkMode, { move: 1 }); }
  const B = sel && barAt(sel.bar.length, sel.top); if (B?.[0].h < 38) sel.bar.forEach((a, i) => { const { x, y, w, h, key } = B[i], why = F.blocked(sel, a), on = ab === a; panel(x, y, w - 1, h - 1, on ? GOLD : '#5c4a46', on ? '#4a281e' : '#221c2e'); icon(a, x + 2, y + 3); if (why || !ready) rect(x + 2, y + 2, w - 5, h - 5, '#14101d', .62); right(x + w - 3, y + 2, key, on ? GOLD : DIM); const n = a === 'potion' ? F.potions : sel.uses[a] ?? (sel.cd[a] || shotsOf(sel, a)); if (n !== null && n !== undefined) right(x + w - 3, y + 10, n, sel.cd[a] ? '#8ab0e0' : '#fff'); button(x, y, w, h, () => choose(a, !finger), { ab: a }); });
  else if (sel) sel.bar.forEach((a, i) => { const { x, w, key } = B[i], why = F.blocked(sel, a), on = ab === a; panel(x, 233, Math.min(23, w + 1), 23, on ? GOLD : '#5c4a46', on ? '#4a281e' : '#221c2e'); icon(a, x + 5, 238); if (why || !ready) rect(x + 2, 235, Math.min(19, w - 3), 19, '#14101d', .62); mid(x + 12, 259, key, on ? GOLD : DIM); const n = a === 'potion' ? F.potions : sel.uses[a] ?? (sel.cd[a] || shotsOf(sel, a)); if (n !== null && n !== undefined) text(x + 21 - tw(n), 247, n, sel.cd[a] ? '#8ab0e0' : '#fff'); button(x, 231, w, 38, () => choose(a, !finger), { ab: a }); });
  const all = ready && !waiting().length, p = all && Math.floor(now / 350) % 2; panel(416, 233, 60, 23, p ? GOLD : '#a88654', ready ? '#5a2430' : '#2a2030'); mid(446, 241, all ? 'End round' : 'End turn', ready ? CR : DIM); mid(446, 259, touch ? '' : 'Space', DIM); button(416, 231, 60, 38, endTurn, { end: 1 });
  if (banner && now - banner.t < banner.ms) { const k = clamp(Math.min((now - banner.t) / 120, (banner.t + banner.ms - now) / 200), 0, 1), w = tw(banner.s) + 40; g.globalAlpha = k; rect(W / 2 - w / 2, 34, w, 17, '#0a080e', .82 * k); g.globalAlpha = k; g.fillStyle = '#a88654'; g.fillRect(W / 2 - w / 2, 34, w, 1); g.fillRect(W / 2 - w / 2, 50, w, 1); g.globalAlpha = 1; mid(W / 2, 39, banner.s, banner.c); }
}
const endTurn = () => { if (!busy && inFight() && !F.over && sel) { ab = null; SFX.tick(); order(() => waiting().length ? F.pass(sel, opt.hold) : F.endTurn()); } };

// ---------- pointer, keys and the clock
const place = e => { const r = cv.getBoundingClientRect(); ui.ptr = { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
let finger = false;
function look() { const b = ui.hot.findLast(inBox), on = inFight(); ui.tip = b?.tipKey || null; hover = null; if (on && !b && ui.ptr.y > 24 && ui.ptr.y < 227) hover = under(ui.ptr.x, ui.ptr.y); preview = on && !busy && F.side === 'hero' && !F.over ? hover ? consider(...hover) : ab && ABIL[ab].t === 'self' ? consider(sel.x, sel.y) : ui.tip?.ab && ABIL[ui.tip.ab].t === 'self' && !F.blocked(sel, ui.tip.ab) ? consider(sel.x, sel.y, ui.tip.ab) : null : null; }
const walking = () => !title && !old && !making && S?.stage === 'walk' && !tree.open && !sheet.id && !rising(S);
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' || walking()) place(e); if (walking()) walkPointer('move', ui.ptr.x, ui.ptr.y); });
for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, e => { if (walking()) walkPointer('up', ui.ptr.x, ui.ptr.y); void e; });
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); wake(); finger = e.pointerType === 'touch'; place(e); if (e.button === 2) { ab = null; return; } look(); const b = ui.hot.findLast(inBox); if (b?.fn) { b.fn(); return; } if (walking() && ui.ptr.y < 227) { try { cv.setPointerCapture(e.pointerId); } catch { /* an artificial pointer */ } walkPointer('down', ui.ptr.x, ui.ptr.y); return; } if (b || !inFight() || busy || !preview) return;
  // A finger has no hover, so the first tap shows what would happen and the second one does it.
  if (e.pointerType === 'touch' && !preview.pick) { const k = [hover, ab, sel.id].join(); if (armed !== k) { armed = k; SFX.tick(); return; } armed = ''; } const p = preview; commit(p);
});
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keyup', e => { if (!old && !title && !making && S?.stage === 'walk') walkKey(e, false); });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; wake(); const k = e.key.toLowerCase(); if (sheet.id && k !== 'm') { if (sheetKey(game, k)) e.preventDefault(); return; } if (!inFight() && !title && sagaKey(game, e, true)) { e.preventDefault(); return; } if (k === 'm') { sound.mute = opt.mute = !opt.mute; keepOpt(); } if (k === 'c' && !title && !old && S) { game.character(inFight() && sel ? sel.kind : S.party[0].id); return; } if (!inFight()) { if (title) { if (k === 'escape') settings(false); return; } if (k === 'escape' && !tree(false)) game.menu(); if (k === 't' && !making && now_()) { if (!old && !tree.open) game.party(); else tree(); } return; } if (k === ' ' || k === 'enter') { e.preventDefault(); if (!e.repeat) endTurn(); } if (k === 'escape') { if (ab) ab = null; else game.menu(); } if (busy) return;
  if (k === 'tab' || k === 'arrowright' || k === 'arrowdown') { e.preventDefault(); turnTo(1); } if (k === 'arrowleft' || k === 'arrowup') { e.preventDefault(); turnTo(-1); } const at = sel ? barAt(sel.bar.length, sel.top).findIndex(b => b.key === k) : -1; if (at >= 0) { finger = false; choose(sel.bar[at]); } if (k === MOVE_AT.key) walkMode();
});
function fit() { const d = devicePixelRatio || 1, k = Math.min(innerWidth / W, innerHeight / H) * d, z = (k >= 2 ? Math.floor(k * 2) / 2 : k) / d; cv.style.width = W * z + 'px'; cv.style.height = H * z + 'px'; } addEventListener('resize', fit); fit();
let last = performance.now(); function frame(t) {
  // Asked for first: an error while drawing one frame must not stop the ones after it, or the fight would hang.
  requestAnimationFrame(frame);
  // The first frame can be older than the moment it was asked for. A frame that failed must not leave its shift or its scale to the next.
  const dt = Math.max(0, Math.min(.05, (t - last) / 1000)); last = t; g.setTransform(1, 0, 0, 1, 0, 0); now += dt * 1000; for (const w of [...tweens]) { w.t += dt * 1000; const k = Math.min(1, w.t / w.ms); w.f(k); if (k >= 1) { tweens.splice(tweens.indexOf(w), 1); w.ok(); } }
  ui.now = now; look(); ui.hot = []; g.clearRect(0, 0, W, H); rect(0, 0, W, H, '#09080e'); if (inFight()) drawFight(dt); else if (title) drawTitle(game); else if (old) drawScreen(game); else drawSaga(game, dt);
}
requestAnimationFrame(frame);
window.bell = { get F() { return F; }, get sel() { return sel; }, get R() { return R; }, get S() { return S; }, get busy() { return busy; }, game, spot, set speed(v) { fast = v; } };
