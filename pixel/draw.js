// The screen, letters, pictures and buttons that every other drawing file shares.
import { GEAR, placeOf } from './rules.js';
import { PAL, PAL_FOES, FLAME, FIRE } from './art.js';
import { shape } from './letters.js';
import { PAL_PEOPLE, LOOKS } from './art-people.js';
import { edgeOf } from './arms.js';
import { emblem } from './icons.js';
import { finer } from './shade.js';
import { FINE } from './model.js';
import { usual } from './weapons.js';
import { build, isBody } from './figures.js';
import { toneOf } from './worn.js';
import { CORES } from './late.js';
import { monster, isMonster } from './monsters.js';
import { stand, isStand } from './stands.js';
import { cap } from './keys.js';
export const W = 480,
  H = 270,
  cv = document.getElementById('game'),
  g = cv.getContext('2d');
cv.width = W * FINE;
cv.height = H * FINE;
g.imageSmoothingEnabled = false;
export const hex = s => [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)],
  css = c => (typeof c === 'string' ? (c[0] === '#' || c.startsWith('rgb') ? c : '#' + c) : `rgb(${c.map(Math.round)})`);
export const canvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  },
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/**
 * Everything is measured in the 480 by 270 dots of the screen, and the canvas has `FINE` dots for each of them. Pictures with finer detail are objects
 * with a `width` and a `height` in the screen's measure and their dots in `hi`. This teaches a context to draw them like any other picture.
 */
function teach(q) {
  const plain = q.drawImage.bind(q);
  q.drawImage = (S, ...a) => {
    if (!S.hi) return plain(S, ...a);
    if (a.length === 8) {
      const k = S.fine;
      return plain(S.hi, a[0] * k, a[1] * k, a[2] * k, a[3] * k, a[4], a[5], a[6], a[7]);
    }
    return plain(S.hi, a[0], a[1], a[2] ?? S.width, a[3] ?? S.height);
  };
  return q;
}
teach(g);
/** Puts the pen back to where a frame begins. */
export const atRest = () => g.setTransform(FINE, 0, 0, FINE, 0, 0);
/** A canvas to paint on in the screen's own measure, where half a dot can be painted too. */
export function fine(w, h) {
  const hi = canvas(w * FINE, h * FINE),
    q = teach(hi.getContext('2d')),
    S = { width: w, height: h, hi, fine: FINE, getContext: () => q, large: () => S };
  q.imageSmoothingEnabled = false;
  q.scale?.(FINE, FINE);
  return S;
}
export const CR = '#f0e6d0',
  DIM = '#a89cac',
  GOLD = '#ffd860',
  RED = '#e04848',
  BLUE = '#58b8ff',
  GREEN = '#6ad46a',
  OR = '#ffb050';
export const rect = (x, y, w, h, c, a = 1) => {
  g.globalAlpha = a;
  g.fillStyle = css(c);
  g.fillRect(Math.round(x), Math.round(y), w, h);
  g.globalAlpha = 1;
};
/** Like `rect`, but in steps of half a dot. */
export const dot = (x, y, w, h, c, a = 1) => {
  g.globalAlpha = a;
  g.fillStyle = css(c);
  g.fillRect(Math.round(x * FINE) / FINE, Math.round(y * FINE) / FINE, w, h);
  g.globalAlpha = 1;
};
export const touch = matchMedia('(pointer: coarse)').matches;

// ---------- letters
export const glyph = c => (c === ' ' ? [0, 0] : shape(c) || [0, 0]),
  wide = {};
export const tw = s => {
    let n = -1;
    for (const c of String(s)) n += (wide[c] ??= glyph(c).length) + 1;
    return n;
  },
  texts = new Map();
/** The dots of a line of letters, `k` doublings finer than the letters are, so that slanting strokes have smaller steps. No corner of a letter is cut, or a D would look like an O. As runs of [x, y, length]. */
function strokes(s, k) {
  let R = Array.from({ length: 8 }, () => '');
  for (const ch of s) {
    for (const b of glyph(ch)) R = R.map((r, j) => r + ((b >> j) & 1 ? 'o' : '.'));
    R = R.map(r => r + '.');
  }
  while (k--) R = finer(R, 2, true);
  return R.flatMap((r, y) => [...r.matchAll(/o+/g)].map(m => [m.index, y, m[0].length]));
}
const cuts = {};
/** The dots of a number that is cut into something slanted: `rows` of them, `k` for each dot of a letter. */
export const engraving = s =>
  (cuts[s] ??= (() => {
    let R = Array.from({ length: 7 }, (_, j) =>
      [...String(s)]
        .map(ch =>
          glyph(ch)
            .map(b => ((b >> j) & 1 ? 'o' : '.'))
            .join(''),
        )
        .join('.'),
    );
    for (let i = 0; i < 2; i++) R = finer(R, 2, true);
    return { rows: R, k: 4 };
  })());
export function text(x, y, s, c = CR, sh = true) {
  s = String(s);
  ui.words?.push({ x, y, w: tw(s), h: 9, s, c });
  const Z = ui.zoom ? 2 : 1,
    k = s + c + sh + (Z > 1 ? 'large' : '');
  let t = texts.get(k);
  if (!t) {
    if (texts.size > 600) texts.clear();
    t = fine(Math.max(1, tw(s) + 1) * Z, 9 * Z);
    const q = t.getContext('2d'),
      L = tw(s) > 0 ? strokes(s, Z) : [];
    for (const [d, col] of sh
      ? [
          [1, '#08060c'],
          [0, css(c)],
        ]
      : [[0, css(c)]]) {
      q.fillStyle = col;
      for (const [X, Y, n] of L) q.fillRect(X / 2 + d * Z, Y / 2 + d * Z, n / 2, 0.5);
    }
    texts.set(k, t);
  }
  if (Z > 1) g.drawImage(t, Math.round(x), Math.round(y), t.width / Z, t.height / Z);
  else g.drawImage(t, Math.round(x), Math.round(y));
}
/** Cuts a name that is too wide for its place, and ends it with a point to show it. */
export const short = (s, w) => {
  if (tw(s) <= w) return s;
  while (s && tw(s + '.') > w) s = s.slice(0, -1);
  return s.trimEnd() + '.';
};
export const mid = (x, y, s, c, sh) => text(x - (tw(s) >> 1), y, s, c, sh),
  right = (x, y, s, c) => text(x - tw(s), y, s, c);
const HAND = '16px "La Belle Aurore", cursive';
// A canvas does not wait for a font of the page, so it is asked for before it is needed.
document.fonts?.load(HAND).catch(() => {});
/** A name signed by hand. It ends at x, and y is the line it stands on. */
export function signature(x, y, s, c) {
  const w = tw(s);
  ui.words?.push({ x: x - w, y: y - 8, w, h: 9, s, c });
  g.font = HAND;
  g.textAlign = 'right';
  g.fillStyle = css(c);
  g.fillText(s, x, y);
}
export const wrap = (s, w) => {
  const L = [];
  let l = '';
  for (const q of s.split(' ')) {
    if (l && tw(l + ' ' + q) > w) {
      L.push(l);
      l = q;
    } else l = l ? l + ' ' + q : q;
  }
  if (l) L.push(l);
  return L;
};
export function panel(x, y, w, h, ed = '#a88654', bg = '#1a1524') {
  rect(x + 1, y, w - 2, h, '#0a080e');
  rect(x, y + 1, w, h - 2, '#0a080e');
  rect(x + 1, y + 1, w - 2, h - 2, ed);
  rect(x + 2, y + 2, w - 4, h - 4, bg);
  for (const [a, b] of [
    [1, 1],
    [w - 2, 1],
    [1, h - 2],
    [w - 2, h - 2],
  ])
    rect(x + a, y + b, 1, 1, '#0a080e');
}

/** Where the buttons for what somebody can do in a fight stand, and the key for each. With `top` there are two rows, and that many are in the first. "Move" stands in front of them, at MOVE_AT. `big` is for fingers: two rows are then higher, and the first stands above the tray. */
export function barAt(n, top = 0, big = touch) {
  // More than eight in one row would overlap.
  if (!top && n > 8) top = Math.ceil(n / 2);
  const gap = Math.min(25, Math.floor(180 / n));
  if (top && big) {
    const w = Math.min(25, Math.floor(179 / Math.max(top, n - top)));
    return Array.from({ length: n }, (_, i) => ({
      x: 237 + (i < top ? i : i - top) * w,
      y: i < top ? 212 : 241,
      w,
      h: 28,
      key: KEYS_FOR[i] || '',
    }));
  }
  return Array.from({ length: n }, (_, i) => ({
    ...(top
      ? { x: 237 + (i < top ? i : i - top) * 22, y: i < top ? 231 : 250, w: 22, h: 19 }
      : { x: 237 + i * gap, y: 231, w: gap - 1, h: 38 }),
    key: KEYS_FOR[i] || '',
  }));
}
const KEYS_FOR = '1234567890-=qer';
export const MOVE_AT = { x: 212, y: 231, w: 24, h: 38, key: 'w' };

// ---------- people
Object.assign(PAL, PAL_PEOPLE, PAL_FOES);
export const looks = {};
/** What the four of the first edition of the game carry. */
const OLD_ARMS = { brannoc: 'sword', wren: 'longbow', isaude: 'mace', corvin: 'staff' };
/** A picture with its outline. `mode` is 'white' for the flash of a wound. */
export function sprite(kind, pal = '', flip = false, mode = '') {
  const key = kind + pal + flip + mode;
  if (looks[key]) return looks[key];
  const P = { ...PAL };
  let worn;
  if (isStand(kind)) return (looks[key] = stand(kind, { flip, mode }));
  if (isMonster(kind)) return (looks[key] = monster(kind, P, { flip, mode }));
  const { spr, race, wep } = cast[kind] || { spr: kind, race: 'human', wep: OLD_ARMS[kind] };
  if (!isBody(spr)) throw new Error(`There is no picture of ${kind}`);
  for (const k of pal ? pal.split(',') : [])
    if (bodyPal[k]) {
      Object.assign(P, bodyPal[k].pal);
      worn = bodyPal[k].worn;
    } else if (TINT[k] || GEAR[k].slot) Object.assign(P, edged(wep, Object.values(TINT[k] || GEAR[k].pal)));
    else Object.assign(P, GEAR[k].pal);
  return (looks[key] = build(spr, race, wep, P, { flip, mode, worn }));
}
/** How tall somebody is on the screen, for what floats over their head. */
export const tall = k => sprite(k, palOf(k)).height;
/** Draws a picture `k` times its size with its upper left corner at (x, y), from the version of it with finer detail. */
export function enlarged(S, x, y, k) {
  g.drawImage(S.large ? S.large(k) : S, x, y, S.width * k, S.height * k);
}
/** A picture from `icons.js` with its upper left corner at (x, y). */
export function icon(k, x, y, size = 1) {
  const S = emblem(k, false, size);
  g.drawImage(S, x, y, S.width * size, S.height * size);
}
/** What the party wears, which decides how they look. Set from the run whenever it changes. */
export const worn = { gear: [], plus: {} };
/** The glow of a weapon after each visit to the forge. */
const SHINE = [, ['b8d8f0', 'ffffff'], ['58c8f8', 'e8fcff'], ['ffc840', 'fff8c0'], ['ff8a5a', 'ffe8d0'], ['c88aff', 'f8ecff']],
  TINT = {};
for (const k in OLD_ARMS) for (let i = 1; i < 4; i++) TINT[k + i] = SHINE[i];
/** Colours for the letters that a weapon is painted with. */
const edged = (wep, [a, b = a]) => {
  const [p, q] = edgeOf(wep);
  return a ? { [p]: b, [q]: a } : {};
};
/** Members of a party are drawn from their class, their build and what they wear and carry. `dress` keeps that under their id. */
const cast = {},
  bodyPal = {};
/** Everything about somebody that can be seen. */
const signOf = m => [m.cls, m.look || 0, m.race, m.wep, m.plus.w, m.plus.a, m.core || '', ...m.finds].join('/');
/** Whether the picture that is kept of somebody still shows what they wear. */
export const dressed = m => cast[m.id]?.sign === signOf(m);
/** The name under which the colours and the finds of somebody are kept. Every change in what they wear gives another one, so that no old picture is shown. */
export function lookOf(m) {
  const key = '@' + signOf(m);
  if (bodyPal[key]) return key;
  const wep = m.wep || usual(m.cls),
    pal = { ...LOOKS[m.cls][(m.look || 0) % LOOKS[m.cls].length].pal },
    arm = m.finds.find(k => GEAR[k].slot),
    { w = 0, a = 0 } = m.plus,
    worn = { w, a, tone: {} };
  if (arm) Object.assign(pal, edged(wep, Object.values(GEAR[arm].pal)));
  else if (w) Object.assign(pal, edged(wep, SHINE[Math.min(5, w)]));
  for (const k of m.finds) {
    const p = placeOf(k),
      n = +(GEAR[k].n.match(/\+(\d)$/)?.[1] || 0);
    worn[p] = k;
    worn.tone[p] = toneOf(n + (n && p === 'weapon' ? w : 0));
  }
  if (!arm && w > 1) worn.tone.weapon = toneOf(w);
  if (m.core) worn.tone.weapon = CORES[m.core].c;
  bodyPal[key] = { pal, worn };
  return key;
}
/** How somebody would look with something that is offered: a find, which goes in the place of what is there, or one more step of the smith's work. */
export const lookWith = (m, { id, slot }) =>
  lookOf(
    id
      ? { ...m, finds: [...m.finds.filter(k => placeOf(k) !== placeOf(id)), id] }
      : { ...m, plus: { ...m.plus, [slot]: m.plus[slot] + 1 } },
  );
export function dress(m) {
  cast[m.id] = {
    key: lookOf(m),
    sign: signOf(m),
    spr: LOOKS[m.cls][(m.look || 0) % LOOKS[m.cls].length].spr,
    race: m.race,
    wep: m.wep || usual(m.cls),
  };
}
export const palOf = (k, w = worn) => {
  if (cast[k]) return cast[k].key;
  const L = w.gear.filter(q => GEAR[q].who === k),
    n = w.plus[k]?.w;
  if (n && !L.some(q => GEAR[q].slot)) L.push(k + n);
  return L.join();
};
const fires = {};
export function flame(q, x, y, flip, cut = 0) {
  const S = (fires[!!flip + '' + cut] ||= (() => {
    const L = FLAME.slice(cut),
      S = fine(9, L.length),
      z = S.getContext('2d');
    finer(flip ? L.map(r => [...r].reverse().join('')) : L, 2).forEach((r, j) =>
      [...r].forEach((c, i) => {
        if (FIRE[c]) {
          z.fillStyle = '#' + FIRE[c];
          z.fillRect(i / 2, j / 2, 0.5, 0.5);
        }
      }),
    );
    return S;
  })());
  q.drawImage(S, x - 4, y - S.height);
}

// ---------- buttons. `ui.hot` is rebuilt on every frame, and the last one drawn is on top. While `ui.words` is a list, everything that is written goes into it, with its place. `ui.zoom` is set while everything comes out larger: see large.js.
export const ui = { zoom: false, hot: [], ptr: { x: -1, y: -1 }, tip: null, now: 0, words: null };
export const inBox = b => ui.ptr.x >= b.x && ui.ptr.y >= b.y && ui.ptr.x < b.x + b.w && ui.ptr.y < b.y + b.h,
  button = (x, y, w, h, fn, tipKey) => ui.hot.push({ x, y, w, h, fn, tipKey });
/** Head and shoulders, 20 dots wide, cut from a picture. */
export function headFrom(S, x, y, rows) {
  const [a, b] = S.face,
    n = Math.min(rows, S.height - b);
  g.drawImage(S, a + 1, b, 18, n, x + 1, y, 18, n);
}
export const headOf = (k, x, y, pal, rows = 14) => headFrom(sprite(k, pal), x, y, rows);
/** F uses things everywhere outside a fight, and Enter does the same. A key that is only being held must not go on by itself, so callers look at `e.repeat`. */
export const uses = e => e.key === 'Enter' || e.key === 'f' || e.key === 'F';
/** The number that a key stands for, or NaN. The row above the letters counts by its place, because on some keyboards it writes other signs without Shift. */
export const digit = e => {
  const m = /^Digit(\d)$/.exec(e.code || '');
  return m ? +m[1] : /^\d$/.test(e.key) ? +e.key : NaN;
};
/** The same for the keys of a fight, which go on with - and = after the 0. Everything else is what the key writes. */
export const written = e => {
  const n = digit(e);
  return n >= 0 ? String(n) : { Minus: '-', Equal: '=' }[e.code] || e.key.toLowerCase();
};
/** The words on a button with the key for it, given as the letter that the game knows it by: "(J)ournal" where they begin with it, and "(F) Go on" elsewhere. */
export const withKey = (k, s) => {
  if (touch) return s;
  const c = cap(k);
  return s[0].toUpperCase() === c ? `(${c})${s.slice(1)}` : `(${c}) ${s}`;
};
/** The same words without the key. */
const keyless = s => s.replace(/^\((\S+)\)( ?)/, (_, c, gap) => (gap ? '' : c));
/** The way to the menu, at the upper left of every page of a game. It names its key, because Esc often only goes one step back. */
export function menuButton(fn, y = 3, x = 2) {
  const b = { x, y, w: 54, h: 14 },
    on = inBox(b);
  panel(b.x, b.y, b.w, b.h, on ? GOLD : '#a88654', on ? '#7a3040' : '#2a1e30');
  mid(b.x + b.w / 2, b.y + 4, withKey('F1', 'Menu'), on ? GOLD : CR);
  button(b.x, b.y, b.w, b.h, fn);
}
/** The words on a button that F presses. */
export const keyed = s => withKey('F', s);
/** A key with a long name is left out where it has no room. */
export function wideButton(x, y, w, s, fn, live = true, h = 23) {
  if (tw(s) > w - 4) s = keyless(s);
  const on = live && inBox({ x, y, w, h });
  panel(x, y, w, h, on ? GOLD : '#a88654', live ? (on ? '#7a3040' : '#5a2430') : '#2a2030');
  mid(x + w / 2, y + (h >> 1) - 3, s, live ? CR : DIM);
  if (live) {
    button(x, y, w, h, fn);
    ui.hot.at(-1).s = s;
  }
}
const bigs = {};
export function big(x, y, s, c, k = 2) {
  ui.words?.push({ x: x - (tw(s) * k) / 2, y, w: tw(s) * k, h: 9 * k, s, c });
  const S = (bigs[s + c] ||= (() => {
      const S = fine((tw(s) + 2) * 2, 18),
        q = S.getContext('2d');
      q.fillStyle = css(c);
      for (const [X, Y, n] of strokes(s, 2)) q.fillRect(X / 2, Y / 2, n / 2, 0.5);
      return S;
    })()),
    w = (S.width * k) / 2;
  g.drawImage(S, Math.round(x - w / 2), y, w, (S.height * k) / 2);
}
/** One person's place in the row at the bottom. */
export function card(i, kind, name, hp, max, o = {}) {
  const x = 5 + i * 51,
    low = hp / max < 0.5,
    c = o.down ? '#ff7a6a' : low ? '#f0c050' : GREEN;
  panel(x, 232, 49, 35, o.on ? GOLD : '#5c4a46', o.on ? '#262034' : '#1a1524');
  g.globalAlpha = o.down ? 0.35 : o.dim ? 0.6 : 1;
  headOf(kind, x + 2, 233, palOf(kind), 16);
  g.globalAlpha = 1;
  text(x + 23, 236, hp, c);
  text(x + 23, 244, '/' + max, DIM);
  rect(x + 4, 252, 41, 2, '#3a2a34');
  rect(x + 4, 252, Math.round((41 * hp) / max), 2, c);
  mid(x + 25, 257, short(name, 43), o.on ? CR : DIM);
  return x;
}
export function tray() {
  rect(0, 227, W, 43, '#0a080e');
  rect(0, 228, W, 1, '#a88654');
  rect(0, 229, W, 41, '#14101d');
}
export function wash() {
  rect(0, 0, W, H, '#0d0a14');
  for (let i = 0; i < 40; i++) {
    const x = (i * 97 + Math.sin(ui.now / 2600 + i) * 12) % W,
      y = H - (((ui.now / 45) * (1 + (i % 3) * 0.5) + i * 53) % (H + 20));
    rect(x, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2, i % 3 ? '#8a4a24' : '#ffa62e', 0.5);
  }
}
