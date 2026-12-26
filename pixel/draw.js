// The screen, letters, pictures and buttons that every other drawing file shares.
import { GEAR } from './rules.js';
import { SPR, PAL, FONT, FLAME, FIRE, ICON } from './art.js';
import { PEOPLE, PAL_PEOPLE, LOOKS, rowsFor } from './art-people.js';
import { WEAPON_ICON, redrawn, edgeOf } from './art-weapons.js';
import { usual } from './weapons.js';
import { isPair } from './classes.js';
import { picture } from './shade.js';
import { FOE_SPR, PAL_FOES, CX_FOES, FACE } from './art-foes.js';
export const W = 480, H = 270, cv = document.getElementById('game'), g = cv.getContext('2d'); cv.width = W; cv.height = H; g.imageSmoothingEnabled = false;
export const hex = s => [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)], css = c => typeof c === 'string' ? (c[0] === '#' || c.startsWith('rgb') ? c : '#' + c) : `rgb(${c.map(Math.round)})`;
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const CR = '#f0e6d0', DIM = '#a89cac', GOLD = '#ffd860', RED = '#e04848', BLUE = '#58b8ff', GREEN = '#6ad46a', OR = '#ffb050';
export const rect = (x, y, w, h, c, a = 1) => { g.globalAlpha = a; g.fillStyle = css(c); g.fillRect(Math.round(x), Math.round(y), w, h); g.globalAlpha = 1; };
export const touch = matchMedia('(pointer: coarse)').matches;

// ---------- letters
export const glyph = c => { const b = FONT[c.charCodeAt(0) - 32]; if (!b || c === ' ') return [0, 0]; const L = b.match(/../g).map(q => parseInt(q, 16)); while (L.length && !L[0]) L.shift(); while (L.length && !L.at(-1)) L.pop(); return L; }, wide = {};
export const tw = s => { let n = -1; for (const c of String(s)) n += (wide[c] ??= glyph(c).length) + 1; return n; }, texts = new Map();
export function text(x, y, s, c = CR, sh = true) {
  s = String(s); const k = s + c + sh; let t = texts.get(k); if (!t) { if (texts.size > 600) texts.clear(); t = canvas(Math.max(1, tw(s) + 1), 9); const q = t.getContext('2d'); for (const [dx, col] of sh ? [[1, '#08060c'], [0, css(c)]] : [[0, css(c)]]) { q.fillStyle = col; let X = 0; for (const ch of s) { for (const b of glyph(ch)) { for (let r = 0; r < 8; r++) if (b >> r & 1) q.fillRect(X + dx, r + dx, 1, 1); X++; } X++; } } texts.set(k, t); }
  g.drawImage(t, Math.round(x), Math.round(y));
}
/** Cuts a name that is too wide for its place, and ends it with a point to show it. */
export const short = (s, w) => { if (tw(s) <= w) return s; while (s && tw(s + '.') > w) s = s.slice(0, -1); return s.trimEnd() + '.'; };
export const mid = (x, y, s, c, sh) => text(x - (tw(s) >> 1), y, s, c, sh), right = (x, y, s, c) => text(x - tw(s), y, s, c);
export const wrap = (s, w) => { const L = []; let l = ''; for (const q of s.split(' ')) { if (l && tw(l + ' ' + q) > w) { L.push(l); l = q; } else l = l ? l + ' ' + q : q; } if (l) L.push(l); return L; };
export function panel(x, y, w, h, ed = '#a88654', bg = '#1a1524') { rect(x + 1, y, w - 2, h, '#0a080e'); rect(x, y + 1, w, h - 2, '#0a080e'); rect(x + 1, y + 1, w - 2, h - 2, ed); rect(x + 2, y + 2, w - 4, h - 4, bg); for (const [a, b] of [[1, 1], [w - 2, 1], [1, h - 2], [w - 2, h - 2]]) rect(x + a, y + b, 1, 1, '#0a080e'); }

/** Where the buttons for what somebody can do in a fight stand, and the key for each. With `top` there are two rows, and that many are in the first. "Move" stands in front of them, at MOVE_AT. */
export function barAt(n, top = 0) {
  // More than eight in one row would overlap.
  if (!top && n > 8) top = Math.ceil(n / 2); const gap = Math.min(25, Math.floor(180 / n));
  return Array.from({ length: n }, (_, i) => ({ ...(top ? { x: 237 + (i < top ? i : i - top) * 22, y: i < top ? 231 : 250, w: 22, h: 19 } : { x: 237 + i * gap, y: 231, w: gap - 1, h: 38 }), key: KEYS_FOR[i] || '' }));
}
const KEYS_FOR = '1234567890-=';
export const MOVE_AT = { x: 212, y: 231, w: 24, h: 38, key: 'w' };

// ---------- people
Object.assign(ICON, WEAPON_ICON); Object.assign(SPR, PEOPLE, FOE_SPR); Object.assign(PAL, PAL_PEOPLE, PAL_FOES);
export const rowsOf = k => SPR[k].split('\n').slice(1), looks = {};
/** A picture with its outline. `mode` is 'white' for the flash of a wound. */
export function sprite(kind, pal = '', flip = false, mode = '') {
  const key = kind + pal + flip + mode; if (looks[key]) return looks[key]; const P = { ...PAL }; for (const k of pal ? pal.split(',') : []) Object.assign(P, bodyPal[k] || TINT[k] || GEAR[k].pal);
  return looks[key] = picture(rowsOf(kind), P, { flip, mode });
}
/** Draws a picture `k` times its size with its upper left corner at (x, y), from the version of it with finer detail. Its outline is one dot wide instead of `k`. */
export function enlarged(S, x, y, k) { if (S.large) g.drawImage(S.large(k), x + k - 1, y + k - 1); else g.drawImage(S, x, y, S.width * k, S.height * k); }
export const CX = { brannoc: 9, prior: 10, ...CX_FOES }, icons = {};
export function icon(k, x, y, size = 1) { if (!icons[k]) { const L = ICON[k].split('/'), c = icons[k] = canvas(L[0].length, L.length), q = c.getContext('2d'); L.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') { q.fillStyle = '#' + PAL[ch]; q.fillRect(i, j, 1, 1); } })); } g.drawImage(icons[k], x, y, icons[k].width * size, icons[k].height * size); }
/** What the party wears, which decides how they look. Set from the run whenever it changes. */
export const worn = { gear: [], plus: {} }; const ARM = { brannoc: ['c', 'w'], wren: ['m', 'm'], isaude: ['n', 'm'], corvin: ['l', 'l'] }, SHINE = [, ['b8d8f0', 'ffffff'], ['58c8f8', 'e8fcff'], ['ffc840', 'fff8c0']], TINT = {}; for (const k in ARM) for (let i = 1; i < 4; i++) TINT[k + i] = { [ARM[k][0]]: SHINE[i][0], [ARM[k][1]]: SHINE[i][k === 'wren' || k === 'corvin' ? 0 : 1] };
/** The two letters of each picture that the weapon is drawn with. */
const EDGE = { brannoc: ['c', 'w'], axe: ['m', 'n'], vigil: ['c', 'c'], shield: ['w', 'm'], longbow: ['y', 'T'], blades: ['c', 'w'], isaude: ['n', 'm'], sunstaff: ['y', 'F'], corvin: ['l', 'l'], orb: ['v', 'V'], wren: ['m', 'm'], knives: ['w', 'm'], rapier: ['w', 'm'] };
/** Members of a party have no picture of their own in art.js. `dress` puts their looks, their build and what they carry together under their id. */
const bodies = {}, bodyPal = {}; export function dress(m) {
  const look = LOOKS[m.cls][(m.look || 0) % LOOKS[m.cls].length], wep = m.wep || usual(m.cls), [a, b] = redrawn(look.spr, wep) ? edgeOf(wep) : EDGE[look.spr], pal = { ...look.pal }, G = m.finds.map(k => GEAR[k]), arm = G.find(q => q.slot), n = Math.min(3, m.plus.w);
  if (arm) { const V = Object.values(arm.pal); if (V.length) Object.assign(pal, { [a]: V[0], [b]: V[1] || V[0] }); } else if (n) Object.assign(pal, { [a]: SHINE[n][0], [b]: SHINE[n][a === b ? 0 : 1] });
  for (const q of G) if (!q.slot) Object.assign(pal, q.pal); const rows = rowsFor(m.cls, m.look || 0, m.race, m.wep), key = '@' + [m.cls, look.spr, m.race, m.wep, JSON.stringify(pal).replaceAll(',', ';')].join('/');
  SPR[m.id] = '\n' + rows.join('\n'); CX[m.id] = (CX[look.spr] || 8) + (m.race === 'dwarf' ? 1 : 0); bodies[m.id] = key; bodyPal[key] = pal;
}
export const palOf = (k, w = worn) => { if (bodies[k]) return bodies[k]; const L = w.gear.filter(q => GEAR[q].who === k), n = w.plus[k]?.w; if (n && !L.some(q => GEAR[q].slot)) L.push(k + n); return L.join(); };
export function flame(q, x, y, flip, cut = 0) { const L = FLAME.slice(cut); L.forEach((r, j) => { for (let i = 0; i < 9; i++) { const c = FIRE[flip ? r[8 - i] : r[i]]; if (c) { q.fillStyle = '#' + c; q.fillRect(x - 4 + i, y - L.length + j, 1, 1); } } }); }

// ---------- buttons. `ui.hot` is rebuilt on every frame, and the last one drawn is on top.
export const ui = { hot: [], ptr: { x: -1, y: -1 }, tip: null, now: 0 };
export const inBox = b => ui.ptr.x >= b.x && ui.ptr.y >= b.y && ui.ptr.x < b.x + b.w && ui.ptr.y < b.y + b.h, button = (x, y, w, h, fn, tipKey) => ui.hot.push({ x, y, w, h, fn, tipKey });
export function headOf(k, x, y, pal, rows = 14, from = 0) { const S = sprite(k, pal), [a, b] = FACE[k] || [0, 0], w = Math.min(S.width - a, 20); g.drawImage(S, a, from + b, w, rows, x, y, w, rows); }
/** F uses things everywhere outside a fight, and Enter does the same. A key that is only being held must not go on by itself, so callers look at `e.repeat`. */
export const uses = e => e.key === 'Enter' || e.key === 'f' || e.key === 'F';
/** The words on a button that F presses. */
export const keyed = s => touch ? s : 'F   ' + s;
export function wideButton(x, y, w, s, fn, live = true, h = 23) { const on = live && inBox({ x, y, w, h }); panel(x, y, w, h, on ? GOLD : '#a88654', live ? on ? '#7a3040' : '#5a2430' : '#2a2030'); mid(x + w / 2, y + (h >> 1) - 3, s, live ? CR : DIM); if (live) button(x, y, w, h, fn); }
export function big(x, y, s, c, k = 2) { const t = canvas(tw(s) + 2, 9), keep = g.globalAlpha; const old = bigs[s + c] ||= (() => { const z = t.getContext('2d'); z.fillStyle = c; let X = 0; for (const ch of s) { for (const b of glyph(ch)) { for (let r = 0; r < 8; r++) if (b >> r & 1) z.fillRect(X, r, 1, 1); X++; } X++; } return t; })(); g.globalAlpha = keep; g.drawImage(old, Math.round(x - old.width * k / 2), y, old.width * k, old.height * k); } const bigs = {};
/** One person's place in the row at the bottom. */
export function card(i, kind, name, hp, max, o = {}) { const x = 5 + i * 51, low = hp / max < .5, c = o.down ? '#ff7a6a' : low ? '#f0c050' : GREEN; panel(x, 232, 49, 35, o.on ? GOLD : '#5c4a46', o.on ? '#262034' : '#1a1524'); g.globalAlpha = o.down ? .35 : o.dim ? .6 : 1; headOf(kind, x + 2, 233, palOf(kind), 16, kind === 'corvin' ? 3 : 0); g.globalAlpha = 1; text(x + 23, 236, hp, c); text(x + 23, 244, '/' + max, DIM); rect(x + 4, 252, 41, 2, '#3a2a34'); rect(x + 4, 252, Math.round(41 * hp / max), 2, c); mid(x + 25, 257, short(name, 43), o.on ? CR : DIM); return x; }
export function tray() { rect(0, 227, W, 43, '#0a080e'); rect(0, 228, W, 1, '#a88654'); rect(0, 229, W, 41, '#14101d'); }
export function wash() { rect(0, 0, W, H, '#0d0a14'); for (let i = 0; i < 40; i++) { const x = (i * 97 + Math.sin(ui.now / 2600 + i) * 12) % W, y = H - (ui.now / 45 * (1 + i % 3 * .5) + i * 53) % (H + 20); rect(x, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2, i % 3 ? '#8a4a24' : '#ffa62e', .5); } }
