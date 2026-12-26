// Conversations and events, the faces of the people in them, and the row at the bottom that shows the party.
import { SPR, PAL } from './art.js';
import { RACES, CLASSES } from './party.js';
import { optionsOf, textOf } from './story.js';
import { g, W, CR, DIM, GOLD, GREEN, OR, rect, text, tw, mid, right, wrap, panel, icon, ui, inBox, button, wideButton, tray, wash, canvas, touch, dress, palOf, sprite, short } from './draw.js';
import { SFX } from './sound.js';
import { opt } from './screens.js';
import { openTalk, answer, goOn, maxOf, isDead } from './market.js';

// ---------- small people

/** Pictures from rows of letters, with a dark outline. `P` says which colour each letter is. */
function paintRows(R, P, flip) {
  const w = Math.max(...R.map(r => r.length)), c = canvas(w + 2, R.length + 2), q = c.getContext('2d');
  const on = (i, j) => R[j]?.[i] && R[j][i] !== '.' && R[j][i] !== ' ';
  for (let j = -1; j <= R.length; j++) for (let i = -1; i <= w; i++) {
    const edge = on(i + 1, j) || on(i - 1, j) || on(i, j + 1) || on(i, j - 1);
    if (!on(i, j) && !edge) continue;
    q.fillStyle = on(i, j) ? '#' + (P[R[j][i]] || 'ff00ff').replace('#', '') : '#0c0912';
    q.fillRect(flip ? w - i : i + 1, j + 1, 1, 1);
  }
  return c;
}
const made = {};
/** The picture of a member of the party, or of somebody for hire, with what they carry. */
export function figure(m, flip = false) {
  if (!SPR[m.id]) dress(m);
  return sprite(m.id, palOf(m.id), flip);
}
/** Draws a picture standing on (x, y), `k` times its size. */
export function stand(S, x, y, k = 1, dark = 0) {
  g.globalAlpha = 1 - dark;
  g.drawImage(S, Math.round(x - S.width * k / 2), Math.round(y - S.height * k + k), S.width * k, S.height * k);
  g.globalAlpha = 1;
}
/** Head and shoulders, cut from the picture. */
export function bust(m, x, y, rows = 16) {
  const S = figure(m);
  g.drawImage(S, 0, 0, Math.min(20, S.width), rows, x, y, Math.min(20, S.width), rows);
}

const ROBED = `
......HHhh......
.....HHHhhh.....
.....HssssS.....
.....sxsxsS.....
.....ssssSS.....
......sssS......
....CCWWWDDD....
...CCEEWEEDDD...
..CCEEEYEEEDDD..
..CCEEEYEEFDDD..
..CC.EEEEEFSDD..
..CssEEEEFFsDD..
..CC.YYYYYY.DD..
..CCEEEEEEFFDD..
..CCEEEEFEFFDD..
..CCEEFEFEFFDD..
..CCEEFEFEFFDD..
.CCCEEFEFEFFDDD.
.CCEEEFEFEFFFDD.
.CCEEEEEEEFFFDD.
....LL...LL.....`;
const swap = (s, rows) => { const L = s.split('\n'); for (const k in rows) L[+k + 1] = rows[k]; return L.join('\n'); };
const FOLK = {
  odile: {
    s: '\n......hHHh......\n......hhhh......' + swap(ROBED, { 0: '.....HHHhhh.....', 1: '....HHHHhhhh....' }),
    p: { H: 'b4b0b4', h: '7c7884', C: '4a6058', D: '26383a', E: '6a7a5a', F: '46543f', W: 'e8e0cc', Y: 'f0c050' },
  },
  bastien: {
    s: `
......HHhhh.......
.....HHHhhhh......
.....HssssSh......
.....sxsxsSh......
.....ssssSSS......
.....HHHHhh.......
......HHhh........
...sSCAAAADSS..nnm
..ssSCAAAADDSS.nmm
..ssSAAAAAADSS.MMM
..sS.AAAAAA.sS..l.
..sS.AAAAAB.sSSsl.
..sS.YAAAAB..SSsl.
..ss.AAAAAB.....l.
..sS.AAAABB.....l.
.....AAAABB.......
.....AAAABB.......
.....CC..DD.......
.....CC..DD.......
.....LL..LL.......
....LLL..LLL......`,
    p: { H: '3a2e34', h: '1f1820', A: '9a6238', B: '6a3e28', C: '7a4038', D: '4a2830' },
  },
  anselm: {
    s: swap(ROBED, { 0: '......ssssS.....', 1: '.....hsssshh....', 2: '.....HssssSh....' }),
    p: { H: 'c8beb0', h: '8a8078', C: '8a6644', D: '563c30', E: '7a5a3e', F: '5a4030', W: 'a07850', Y: 'e8dcc0' },
  },
  perpetua: {
    s: swap(ROBED, { 0: '.....HHHHhh.....', 1: '....HHHHHhhh....', 2: '....HssssShh....', 3: '.....yxyxyS.....', 11: '..CssrrrrFFsDD..',
      10: '..CC.rwwrEFSDD..' }),
    p: { H: 'f0ece6', h: 'b8b0bc', C: '4a5c8c', D: '28345c', E: '5a70a4', F: '3a4a7a', W: 'f0e8d8', Y: 'c0a060' },
  },
  edda: {
    s: `
......HHhh......
.....HHHhhh.....
.....HssssS..l..
.....sxsxsS..l..
.....ssssSh..l..
......sssSh..l..
....CCWWWDh..l..
...CCAAAADDD.l..
...CCAAAADDDDs..
...CCAAAABDD.s..
...sSAAAABDD.l..
....sAAAABD..l..
....CYYYYYD..l..
....CAAAABD..l..
....CAAAABD..l..
....CAAABBD..l..
....CAAABBD..l..
...CCAAABBDD.n..
...CCAAABBDDnnm.
...CCCCDDDDDnnm.
....LL...LL.nmm.`,
    p: { H: 'c07848', h: '824a30', A: 'a89878', B: '7a6a58', C: '6a5040', D: '443240', W: 'd8ccb0', Y: '4a3830' },
  },
  keeper: {
    s: `
......HHhh......
.....sssssS.....
.....sssssSh....
.....sxsxsSh....
.....ssssSSh....
.....HHHHhh.....
....WWHHhWWW....
...WWrRWrRWWW...
..WWWrAAAARWWW..
..WWrAAAAAARWW..
..ss.AAAAAB.ss..
..sS.AAAAABsSS..
..sSnAAAAABsS...
..ySSyAAAAB.....
..yyyyAAAAB.....
..YyyYAAABB.....
.....AAAABB.....
.....RR..RR.....
.....kk..kk.....
.....LL..LL.....
....LLL..LLL....`,
    p: { H: 'c87838', h: '8a4a28', A: 'e8e0cc', B: 'b0a494', W: 'd8c8a8', r: '9a3a34', R: '6a2430' },
  },
  pell: {
    s: `
......YYYY......
.....yyyyyY.....
...yyyyyyyYYY...
.....HssssS.....
.....sxsxsS.....
.....ssssSS.....
......HHhh......
....WWWWWWWW....
...WWAAAAAAWW...
..WWWAAAAAAWWW..
..WW.AAAAAB.WW..
..ss.AAAAAB.ss..
..sS.AAAAABrrS..
.....YYYYYYrR...
.....AAAAAB.....
.....AAAABB.....
.....AAAABB.....
.....kk..kk.....
.....kk..kk.....
.....LL..LL.....
....LLL..LLL....`,
    p: { H: 'a08050', h: '6a5238', A: '5a8a4a', B: '3a6040', W: 'c0b090', Y: 'b08840', y: 'e8c070' },
  },
  villager: {
    s: `
......RRR.......
.....rrrRR......
.....rsssS......
.....rxsxS......
.....rsssR......
....rrrrRRR.....
...CCrrrRDDD....
...CCEEEFDDD....
...CCEEEFDD.....
...sSEEEFDs.....
....CEEEFD......
....CEEEFD......
....EEEEFF......
....EEEFEF......
....EEEFEF......
...EEEEFEFF.....
...EEEEEEFF.....
.....L..L.......`,
    p: { C: '7a6a8a', D: '4a3e5c', E: '6a5a6a', F: '463a50', r: '9a6a58', R: '6a4448' },
  },
  watchman: {
    s: `
......nmmM......
.....nnmmMM.....
.....sssssS.....
.....sxsxsS.....
.....hhhhhS.....
....CCCCDDDD....
...CCCyCCDDD....
...CCCyCCDDDD...
...sSCCCCDDDss..
....CCCCDDD..l..
....CYYYYYD..l..
....CCCCDDD.yyy.
....CCCCDDD.yFy.
.....kk.kk..yFy.
.....kk.kk..yyy.
.....kk.kk......
.....LL.LL......
....LLL.LLL.....`,
    p: { C: '5a6a8a', D: '34405e', Y: '6a4a34' },
  },
};
/** A small picture of somebody who lives in Vessen. */
export const folk = (id, flip = false) => made['folk' + id + flip] ||= paintRows(FOLK[id].s.split('\n').filter(Boolean), { ...PAL, ...FOLK[id].p }, flip);

// ---------- large faces. Each is built from rounded shapes lit from the upper left, and then the features are drawn on top.

const PW = 40, PH = 48, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// Whole scenes are painted dot by dot with this, so colours that have been read once are remembered.
const known = new Map(), pair = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));
function parts(h) {
  let n = known.get(h);
  if (n === undefined) { if (known.size > 9000) known.clear(); known.set(h, n = parseInt(h.replace('#', '').slice(0, 6), 16)); }
  return n;
}
export function blend(a, b, t) {
  const m = parts(a), n = parts(b), at = k => { const v = m >> k & 255; return pair[Math.max(0, Math.min(255, Math.round(v + ((n >> k & 255) - v) * t)))]; };
  return '#' + at(16) + at(8) + at(0);
}
/** Five tones of one colour: shade turns to violet, and light to candle yellow. */
const ramp = c => [blend(c, '#140c22', .72), blend(c, '#1c1230', .48), blend(c, '#241838', .22), c, blend(c, '#ffe8b8', .32)];

const FACES = {
  odile: { bg: '#3a3a5c', skin: '#d8a884', hair: '#a8a4ac', robe: '#50645a', trim: '#f0c050', style: 'bun', age: 2, brow: -1, eye: '#5a7a6a', thin: 1,
    chain: 1 },
  bastien: { bg: '#6a2c20', skin: '#c88a64', hair: '#3a2c30', robe: '#8a5634', trim: '#5a3424', style: 'short', beard: 1, wide: 2, age: 1, brow: 1,
    eye: '#4a3020', apron: 1 },
  anselm: { bg: '#4a3c5c', skin: '#dcb08c', hair: '#c0b6aa', robe: '#7e5c40', trim: '#a88058', style: 'tonsure', age: 3, brow: -1, eye: '#6a7a9a', hood: 1,
    cross: 1 },
  perpetua: { bg: '#5c4430', skin: '#e4bc9c', hair: '#ece8e4', robe: '#4c6094', trim: '#f0e8d8', style: 'bun', age: 3, brow: 0, eye: '#4a6a9a', thin: 1,
    glasses: 1, collar: 1 },
  edda: { bg: '#2e4450', skin: '#dca07c', hair: '#b06c40', robe: '#6c5444', trim: '#c8b898', style: 'braid', age: 1, brow: -1, eye: '#5a7a4a', collar: 1,
    freckles: 1 },
  keeper: { bg: '#74401c', skin: '#e0a47c', hair: '#c07434', robe: '#d8c8a8', trim: '#9a3a34', style: 'bald', beard: 2, wide: 2, age: 1, brow: 0,
    eye: '#5a4a2a', smile: 1, apron: 1 },
  pell: { bg: '#3c5030', skin: '#dca880', hair: '#a08050', robe: '#c0b090', trim: '#5a8a4a', style: 'hat', wide: 1, age: 1, brow: 0, eye: '#4a5a3a', smile: 1,
    apron: 1 },
  tam: { bg: '#1c3440', skin: '#8aa088', hair: '#5c5850', robe: '#4c4844', trim: '#6a6258', style: 'short', beard: 1, age: 2, brow: -1, eye: '#b8f0d8',
    dead: 1 },
  isaude: { bg: '#54487c', skin: '#dca884', hair: '#f0ece0', robe: '#e0d8c8', trim: '#f0c050', style: 'veil', age: 1, brow: 1, eye: '#4a6a8a', cross: 1,
    thin: 1 },
  aldous: { bg: '#4a1c30', skin: '#8c9c70', hair: '#5c6450', robe: '#a83434', trim: '#f0c050', style: 'crown', age: 3, brow: 2, eye: '#ff5030', dead: 1,
    thin: 1 },
  corvane: { bg: '#2c2450', skin: '#a8a490', hair: '#d8d4c8', robe: '#5c4a80', trim: '#e0c880', style: 'mitre', beard: 2, age: 3, brow: -1, eye: '#c0a0ff',
    dead: 1, thin: 1 },
  halvard: { bg: '#702c10', skin: '#a07058', hair: '#6c6468', robe: '#4a3c40', trim: '#ff8a28', style: 'short', beard: 2, wide: 2, age: 3, brow: 2,
    eye: '#ffa62e', apron: 1 },
  odo: { bg: '#24382c', skin: '#94a888', hair: '#6c7060', robe: '#6c5a48', trim: '#8a7458', style: 'tonsure', age: 3, brow: -1, eye: '#e8e0a0', dead: 1,
    hood: 1, thin: 1 },
  tobin: { bg: '#6a3018', skin: '#c08868', hair: '#2c2428', robe: '#6c4838', trim: '#4a3430', style: 'short', age: 0, brow: -1, eye: '#6a9ac0', child: 1,
    apron: 1, soot: 1 },
  ysolde: { bg: '#1c4058', skin: '#a8c4c8', hair: '#40505c', robe: '#7898a8', trim: '#c8e0e4', style: 'long', age: 0, brow: -1, eye: '#d8f8ff', dead: 1,
    child: 1, thin: 1 },
};
const ALSO = {
  innkeeper: 'keeper', inn: 'keeper', landlord: 'keeper', landlady: 'keeper', smith: 'bastien', shop: 'pell', grocer: 'pell', prior: 'aldous',
    abbot: 'corvane',
  bellfounder: 'halvard', morrow: 'halvard', girl: 'ysolde',
};
const faceOf = id => FACES[id] ? id : ALSO[id];
export const hasFace = id => !!faceOf(id);

function paintFace(o) {
  const c = canvas(PW, PH), q = c.getContext('2d'), dot = (x, y, col, w = 1, h = 1) => { q.fillStyle = col; q.fillRect(x, y, w, h); };
  /** A rounded shape. `keep` can cut parts of it away. */
  const blob = (cx, cy, rx, ry, col, keep = null, soft = 2) => {
    const R = ramp(col);
    for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(PH - 1, cy + ry); y++) for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(PW - 1,
      cx + rx); x++) {
      const nx = (x + .5 - cx) / rx, ny = (y + .5 - cy) / ry, d = Math.abs(nx) ** soft + Math.abs(ny) ** soft;
      if (d > 1 || (keep && !keep(x, y))) continue;
      const l = .5 - .42 * nx - .3 * ny + .3 * Math.sqrt(1 - Math.min(1, nx * nx + ny * ny));
      dot(x, y, R[Math.max(0, Math.min(4, Math.floor(l * 4.4 + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - .5) * .7)))]);
    }
  };
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const l = 1.15 - Math.hypot(x - 11, y - 12) / 36 + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - .5) * .22;
    dot(x, y, blend('#0e0a18', o.bg, Math.max(.12, Math.min(1, Math.round(l * 5) / 5))));
  }
  const cx = 20, cy = o.child ? 22 : 20, rx = 8.6 + (o.wide || 0) * .8 - (o.thin ? .6 : 0), ry = o.child ? 9.4 : 11.4, S = ramp(o.skin), H = ramp(o.hair),
    dark = '#1a1018';
  // behind the head
  if (o.style === 'braid' || o.style === 'long') blob(cx, cy + 6, rx + 3, 18, o.hair, (x, y) => y > cy - 8);
  if (o.style === 'bun') blob(cx + 1, cy - 15, 5, 4, o.hair);
  if (o.style === 'veil') blob(cx, cy + 5, rx + 5, 19, o.hair, null, 2.6);
  // shoulders and neck
  blob(cx, 49, o.wide ? 20 : 18, 16, o.robe, null, 2.8);
  if (o.hood) { blob(cx, 38, 13, 7, blend(o.robe, '#000000', .12)); blob(cx, 36, 9, 4.6, '#2a1c20'); }
  blob(cx, 32, 5 + (o.wide ? 1.4 : 0), 5.2, blend(o.skin, '#3a1c30', .42));
  if (o.apron) {
    for (const s of [-1, 1]) for (let y = 37; y < PH; y++) dot(cx + s * 9 - 1, y, blend(o.trim, '#140c22', s > 0 ? .4 : .1), 3, 1);
    blob(cx, 52, 11, 10, o.trim, null, 4);
  }
  if (o.collar) for (let i = 0; i < 6; i++) { dot(cx - 7 + i, 36 + i, ramp(o.trim)[4], 3, 2); dot(cx + 5 - i, 36 + i, ramp(o.trim)[2], 3, 2); }
  if (o.chain) for (let i = 0; i < 9; i++) {
    const y = 38 + Math.round(Math.sin(i / 8 * Math.PI) * 6); dot(cx - 8 + i * 2, y, i % 2 ? '#a87428' : '#ffe08a');
    if (i === 4) dot(cx - 2, y, '#f0c050', 4, 3);
  }
  if (o.cross) { dot(cx - 1, 40, '#f0c050', 2, 7); dot(cx - 3, 42, '#f0c050', 6, 2); dot(cx, 41, '#a87428', 1, 6); }
  // the head, narrower towards the chin
  for (const s of [-1, 1]) if (!['veil', 'long'].includes(o.style)) blob(cx + s * rx, cy + 1, 2, 3, s < 0 ? o.skin : blend(o.skin, '#3a1c30', .35));
  const jaw = o.wide ? .8 : o.thin ? 1.5 : 1.15;
  blob(cx, cy, rx, ry, o.skin, (x, y) => y < cy + 2 || Math.abs(x + .5 - cx) < rx - (y - cy - 2) * .09 * jaw * (y - cy - 2) * .55, 2.3);
  // cheeks, eyes, nose, mouth
  const ey = cy, L = cx - 6, R = cx + 2;
  for (const x of [L, R]) {
    dot(x - (x === R ? 0 : 1), ey - 1, S[1], 5, 4); dot(x, ey, o.dead ? '#141018' : '#f4ece0', 4, 2);
    dot(x + 1, ey, o.eye, 2, 2);
    if (!o.dead) dot(x + 2, ey, dark, 1, 2);
    dot(x, ey - 1, dark, 4, 1); if (o.age > 1) { dot(x, ey + 3, S[2], 4, 1); dot(x + 1, ey + 2, S[2], 2, 1); }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) dot(s < 0 ? cx - 2 - i : cx + 1 + i,
    ey - 4 + Math.round((o.brow || 0) * (i < 2 ? .8 : i > 4 ? -.4 : 0)), H[o.style === 'bald' ? 2 : 1], 1, o.beard ? 2 : 1);
  dot(cx - 1, ey + 1, S[4], 1, 4); dot(cx + 1, ey, S[2], 1, 5); dot(cx - 2, ey + 5, S[1], 1, 1);
  dot(cx - 1, ey + 5, S[2], 3, 1); dot(cx + 1, ey + 5, S[1], 1, 1);
  if (o.dead) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) dot(cx + s * (6 - (i >> 1)) - (s > 0 ? 1 : 0), ey + 4 + i, S[1]);
  const my = ey + 8, lip = o.dead ? S[0] : blend(o.skin, '#7a2c34', o.beard || o.hood || o.style === 'hat' ? .36 : .5);
  dot(cx - 3, my, lip, 6, 1); dot(cx - 2, my + 1, S[2], 4, 1); if (o.smile) { dot(cx - 4, my - 1, lip); dot(cx + 3, my - 1, lip); }
  if (o.age > 1) { dot(cx - 5, ey + 5, S[2]); dot(cx - 5, ey + 6, S[2]); dot(cx + 5, ey + 5, S[1]); dot(cx + 5, ey + 6, S[1]); }
  if (o.age > 2) { dot(cx - 4, ey - 7, S[2], 7, 1); dot(cx - 3, ey - 9, S[2], 6, 1); }
  if (o.freckles) for (const [x, y] of [[-6, 4], [-4, 5], [-5, 3], [4, 4], [5, 3], [3, 5]]) dot(cx + x, ey + y, S[2]);
  if (o.soot) for (const [x, y, w] of [[-7, 4, 3], [-6, 5, 3], [3, 5, 4], [4, -7, 3], [-2, 9, 2]]) dot(cx + x, ey + y, S[1], w, 1);
  if (o.beard) {
    const low = o.beard > 1 ? 13 : 5;
    blob(cx, my + 1 + low / 3, rx - .2, 5 + low / 2, o.hair, (x, y) => y > ey + 5 && !(Math.abs(x + .5 - cx) < 3 && y >= my - 1 && y <= my) &&
      (y > my - 2 || Math.abs(x + .5 - cx) > 4.2 || y === my - 2), 2.3);
    dot(cx - 2, my, blend(lip, '#000000', .2), 4, 1);
  }
  // hair on top, and hats
  const line = { short: 6, bun: 6, braid: 6, long: 5, tonsure: 0, bald: 0, veil: 7, hat: 6, crown: 7, mitre: 7 }[o.style], top = cy - line;
  const cap = (x, y) => y < top + Math.round(((x - cx) / rx) ** 2 * (o.style === 'short' ? 6 : 8)) - 1;
  if (line) blob(cx, cy - 1, rx + 1.2, ry + (o.style === 'veil' ? 2.6 : 1.4), o.hair, cap, 2.2);
  if (o.style === 'tonsure' || o.style === 'bald') for (const s of [-1, 1]) blob(cx + s * (rx - .2), cy - 2, 2.6, 5, o.hair, (x, y) => y < cy + 2);
  if (o.style === 'tonsure') blob(cx, cy - 7, rx + .4, 4, o.hair, (x, y) => y > cy - 8 - ((x - cx) / rx) ** 2 * 3 && y < cy - 5 && (x + y) % 5);
  if (o.style === 'bun' || o.style === 'braid') for (let i = -3; i < 4; i++) dot(cx + i * 2, cy - 10 + Math.abs(i), H[i < 0 ? 4 : 2], 1, 2);
  if (o.style === 'bun') { dot(cx - 4, cy - 12, H[0], 9, 1); dot(cx - 5, cy - 11, H[1], 11, 1); }
  if (o.style === 'braid') for (let i = 0; i < 7; i++) blob(cx + 9, cy + 8 + i * 3, 2.6, 2.2, o.hair);
  if (o.style === 'long') for (const s of [-1, 1]) for (let y = cy - 4; y < cy + 18; y++) dot(cx + s * 10 + (s > 0 ? -1 : -1) + (y % 7 > 3 ? s : 0), y,
    H[s < 0 ? 3 : 1], 2, 1);
  if (o.style === 'hat') {
    blob(cx, cy - 11, 8.5, 6, '#e8c070', (x, y) => y < cy - 8); blob(cx, cy - 7, 14.5, 2.6, '#e0b060'); dot(cx - 8, cy - 10, '#8a4a34', 16, 1);
  }
  if (o.style === 'crown' || o.style === 'mitre') {
    const t = ramp(o.trim), y0 = cy - 11;
    if (o.style === 'crown') for (let i = 0; i < 18; i++) dot(cx - 9 + i, y0 - (i % 6 === 3 ? 4 : i % 6 === 2 || i % 6 === 4 ? 2 : 0),
      t[i < 7 ? 4 : i < 13 ? 3 : 2], 1, 8 - (i % 6 === 3 ? 0 : 1));
    else for (let y = 0; y < 16; y++) {
      const w = Math.min(9, 1 + y); dot(cx - w, y - 1, ramp('#e0d8c8')[y % 5 ? 3 : 4], w, 1);
      dot(cx, y - 1, ramp('#e0d8c8')[2], w, 1); dot(cx - 1, y, t[3], 2, 1);
      if (y > 12) dot(cx - w, y - 1, t[3], w * 2, 1);
    }
  }
  if (o.glasses) {
    const m = '#f0d080';
    for (const x of [L - 1, R - 1]) {
      dot(x, ey - 2, m, 6, 1); dot(x, ey + 3, m, 6, 1); dot(x - 1, ey - 1, m, 1, 4); dot(x + 6, ey - 1, m, 1, 4); dot(x + 1, ey - 1, '#ffffff', 1, 1);
    }
    dot(cx - 1, ey, m, 2, 1);
  }
  return c;
}
/** For what is met in the dark and has no face: an arch, and two eyes behind it. */
function paintDark() {
  const c = canvas(PW, PH), q = c.getContext('2d');
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const d = Math.abs(x + .5 - 20), arch = d < 11 && y > 10 && (y > 20 || Math.hypot(d, y - 21) < 11), rim = !arch && d < 14 && y > 6 &&
      (y > 20 || Math.hypot(d, y - 21) < 14);
    const row = Math.floor(y / 6), joint = y % 6 === 0 || (x + (row % 2) * 5) % 10 === 0, lit = 1 - Math.hypot(x - 5, y - 14) / 44,
      b = BAYER[(y & 3) * 4 + (x & 3)] / 16 * .16;
    const col = arch ? blend('#06040c', '#38204c', Math.max(0, (y - 30) / 40 + b - .05)) : blend('#120e1c', rim ? '#a08890' : joint ? '#3a3044' : '#6c5a68',
      Math.max(.1, Math.round((lit + b) * 6) / 6));
    q.fillStyle = col; q.fillRect(x, y, 1, 1);
  }
  return c;
}
const faces = {};
/** The face of one of the people of the story, 40 x 48 and `k` times that. An unknown id shows a dark doorway. */
export function portrait(id, x, y, k = 1) {
  const f = faceOf(id) || 'dark', c = faces[f] ||= f === 'dark' ? paintDark() : paintFace(FACES[f]);
  panel(x - 2, y - 2, PW * k + 4, PH * k + 4, '#a88654', '#0a080e');
  g.drawImage(c, x, y, PW * k, PH * k);
  if (f !== 'dark') return;
  const near = Math.sin(ui.now / 1700) > -.8 && ui.now % 3900 > 160;
  if (near) for (const i of [0, 7]) { rect(x + (16 + i) * k, y + 25 * k, 2 * k, k, '#ffb050'); rect(x + (16 + i) * k, y + 25 * k, k, k, '#fff0a0'); }
  const f1 = Math.floor(ui.now / 120) % 3;
  rect(x + 4 * k, y + (13 - f1 % 2) * k, 2 * k, (4 + f1 % 2) * k, '#ff8a28');
  rect(x + 4 * k, y + 14 * k, k, 2 * k, '#ffe98a'); rect(x + 4 * k, y + 17 * k, 2 * k, 4 * k, '#5c3a28');
}

// ---------- the party in the row at the bottom

const nameOf = (T, k) => T[k]?.name || T[k]?.n || (typeof T[k] === 'string' ? T[k] : k[0].toUpperCase() + k.slice(1));
export const raceName = m => nameOf(RACES, m.race), className = m => nameOf(CLASSES, m.cls);
export const whoIs = m => `Level ${m.level} ${raceName(m)} ${className(m)}`;

/** Everybody in the party, the gold, the potions and the talents. `o.pick` is called with a member that is clicked,
 *  `o.empty` with a free place, and `o.button` = { n, f } takes the place of "Talents". */
export function drawParty(G, o = {}) {
  const S = G.S; tray();
  for (let i = 0; i < 4; i++) {
    const x = 5 + i * 63, m = S.party[i], w = 61;
    if (!m) { panel(x, 232, w, 35, '#322a3c', '#14101d'); mid(x + w / 2, 246, 'Nobody', '#5a5066'); if (o.empty) button(x, 232, w, 35, o.empty); continue; }
    const max = maxOf(m), out = isDead(m), c = out ? '#ff7a6a' : m.hp / max < .5 ? '#f0c050' : GREEN, h = inBox({ x, y: 232, w, h: 35 });
    panel(x, 232, w, 35, o.on === m.id ? GOLD : h ? '#a88654' : '#5c4a46', o.on === m.id ? '#262034' : '#1a1524');
    g.globalAlpha = out ? .35 : 1; bust(m, x + 3, 234, 17); g.globalAlpha = 1;
    text(x + 27, 236, out ? 'Dead' : m.hp, c); text(x + 27, 244, 'of ' + max, DIM);
    rect(x + 4, 253, w - 8, 2, '#3a2a34'); rect(x + 4, 253, Math.round((w - 8) * Math.max(0, m.hp) / max), 2, c);
    mid(x + w / 2, 257, short(m.name, w - 6), o.on === m.id || h ? CR : DIM);
    if (m.points > 0) { rect(x + w - 9, 235, 5, 5, '#14101d'); rect(x + w - 7, 235, 1, 5, GOLD); rect(x + w - 9, 237, 5, 1, GOLD); }
    button(x, 232, w, 35, () => { SFX.tick(); (o.pick || (() => G.party(true)))(m); }, { member: m.id });
  }
  icon('gold', 262, 235); text(279, 238, S.gold); icon('potion', 262, 251); text(279, 254, S.potions);
  const p = S.party.reduce((n, m) => n + (m.points || 0), 0);
  if (p && !o.button && Math.floor(ui.now / 350) % 2) rect(315, 231, 72, 25, GOLD);
  const B = o.button || { n: 'Talents', f: () => { SFX.tick(); G.party(true); } };
  wideButton(316, 232, 70, B.n, B.f);
  mid(351, 258, p ? `${p} point${p > 1 ? 's' : ''}` : 'No points', p ? GOLD : DIM);
  const N = [S.next?.blessed && 'Bless next fight', S.next?.casts && 'Spells +1 next', S.next?.dread && 'A harder fight'].filter(Boolean);
  N.forEach((n, i) => text(393, 234 + i * 11, n, n[0] === 'A' ? '#ff9a7a' : '#ffe9a0'));
}

// ---------- the conversation itself

let shown = '', since = 0, full = 0;
/** When each word of these lines is heard, in milliseconds, at the pace of somebody speaking. `end` is when the last one is over. */
export function speech(lines) {
  let t = 0;
  const L = lines.map(l => l.split(/(?<= )/).map(w => {
    const at = t; t += (w.trim().length + 1) * 60 + (/[.?!]["')]*\s*$/.test(w) ? 350 : /[,;:]["')]*\s*$/.test(w) ? 150 : 0); return [w, at];
  }));
  return { L, end: t };
}
/** Milliseconds between one answer and the next, when they follow spoken words. */
const NEXT = 400;
const BOX = { x: 118, y: 24, w: 346, h: 108 };
/** One conversation or event. `talk` is its data from story.js; where the party has got to is in the saved game. */
export function drawTalk(G, talk) {
  const S = G.S; wash();
  if (S.talk?.id !== talk.id || !S.talk.node) openTalk(S, talk);
  const T = S.talk, node = talk.nodes[T.node], said = T.said !== null, words = said ? T.said || 'So it is settled.' : textOf(node, S),
    key = [talk.id, T.node, said].join();
  if (shown !== key) { shown = key; since = ui.now; }
  mid(W / 2, 8, talk.n, GOLD);
  portrait(talk.who, 24, 26, 2);
  const face = faceOf(talk.who), who = said && S.party.find(m => m.id === T.who);
  if (face && talk.role) mid(64, 128, talk.role, DIM);
  panel(BOX.x, BOX.y, BOX.w, BOX.h, said ? T.ok ? '#6a9a58' : '#a04848' : '#5c4a6a', '#17121f');
  const L = wrap(words, BOX.w - 24).slice(0, 8), heard = speech(L), age = opt.spoken ? ui.now - since : Infinity, done = age >= heard.end,
    O = said ? [] : optionsOf(node, S), col = said ? T.ok ? '#d8f0c8' : '#ffc0b0' : CR;
  full = opt.spoken ? heard.end + Math.max(0, O.length - 1) * NEXT : 0;
  heard.L.forEach((l, i) => { const s = l.filter(q => q[1] <= age).map(q => q[0]).join(''); if (s) text(BOX.x + 12, BOX.y + 10 + i * 11, s, col); });
  // A click anywhere shows the rest. The answers that are there already lie over it.
  if (age < full) button(0, 0, W, 227, () => { since = -1e9; });
  if (!done) { drawParty(G); return; }
  if (said) {
    T.gains.slice(0, 3).forEach((s, i) => text(BOX.x + 12, BOX.y + 94 - (Math.min(3, T.gains.length) - 1 - i) * 11, s, s.includes('-') ||
      /harder/.test(s) ? '#ff9a7a' : '#ffe9a0'));
    if (who && T.ok !== undefined) stand(figure(who), W / 2 - 86, 176, 1);
    wideButton(W / 2 - 60, 152, 120, 'Go on', () => { SFX.tick(); leave(G, goOn); });
  } else {
    if (T.gains.length) mid(BOX.x + BOX.w / 2, BOX.y + 95, T.gains.join(', '), '#ffe9a0');
    O.forEach((o, i) => {
      if (age < heard.end + i * NEXT) return;
      const y = 138 + i * 22, no = o.why, on = o.live && inBox({ x: 24, y, w: 440, h: 20 }), N = o.o.need || {}, act = N.cls && o.live;
      panel(24, y, 440, 20, on ? GOLD : no ? '#4a4050' : '#a88654', no ? '#1c1826' : on ? '#4a281e' : '#2a2030');
      text(34, y + 7, touch ? '' : i + 1, no ? '#5a5066' : OR); if (act) bust(o.who, 44, y + 2, 16);
      text(act ? 68 : 48, y + 7, o.n, no || o.asked ? DIM : CR);
      const note = no || [N.gold && `Costs ${N.gold} gold`, N.potion && `Takes ${N.potion > 1 ? N.potion + ' potions' : 'a potion'}`, o.p !== undefined &&
        `${o.p}% chance`, o.asked && 'Asked before'].filter(Boolean).join(', ');
      right(456, y + 7, note, no ? '#c07868' : o.p === undefined ? DIM : OR);
      button(24, y, 440, 20, () => { if (no) { SFX.no(); return; } pickAnswer(G, o); });
    });
    if (!O.length) wideButton(W / 2 - 60, 152, 120, 'Go on', () => leave(G, goOn));
  }
  drawParty(G);
}
function pickAnswer(G, o) {
  leave(G, S => answer(S, o));
  const T = G.S?.talk; if (T && T.said !== null) (T.ok ? SFX.heal : SFX.die)(); else SFX.tick();
}
/** Does something that may end the conversation, and then goes back to where the party was. */
function leave(G, fn) {
  G.act(S => fn(S));
  if (!G.S.talk) G.go(G.S.depth ? 'walk' : 'town');
}
/** The number keys choose an answer, and Enter or Space goes on. Returns true if the key was used. */
export function talkKey(G, talk, e) {
  const S = G.S, T = S.talk; if (!T) return false;
  const go = ['Enter', ' '].includes(e.key);
  if (go && ui.now - since < full) { since = -1e9; return true; }
  if (T.said !== null) { if (go) leave(G, goOn); return go; }
  const O = optionsOf(talk.nodes[T.node], S), o = O[+e.key - 1] || (go && O.length === 1 ? O[0] : null);
  if (!o) return false;
  if (!o.live) SFX.no(); else pickAnswer(G, o);
  return true;
}
