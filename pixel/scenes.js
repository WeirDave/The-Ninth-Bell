// The pictures beside what the party comes across. Where nobody has a face to show, the picture shows the thing itself, as the words describe it.
// Each is painted dot by dot, once, at the size it is shown, and then lit from one place. The dots are kept in a list first, because light needs them all.
import { PAL } from './art.js';
import { g, canvas, panel, glyph, tw } from './draw.js';
import { blend, finer, lit } from './shade.js';
import { Model } from './model.js';
import { gambler, gamblerArm } from './monsters.js';

const W = 80,
  H = 96,
  INK = '#0c0912',
  { abs, min, max, floor, round, hypot, sin, sqrt } = Math,
  clamp = (v, a, b) => max(a, min(b, v));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5],
  dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47;
const hash = n => {
  const v = sin(n * 127.1 + 11.7) * 43758.5453;
  return v - floor(v);
};
const rows = s => s.split('\n').filter(Boolean);

// ---------- people and small things, in the letters of art.js

const MAN = rows(`
.....hhhhh......
....hhhhhhh.....
....hsssssh.....
....hxssxsS.....
....ssssssS.....
....hshhhhS.....
.....hhhhh......
...CCttttDDD....
..CCCAAAABDDD...
..CCCAAAABDDD...
..CC.AAAAB.DD...
..CC.AAAAB.DD...
..ss.llllL.ss...
..sS.AAAAB.sS...
.....AAAAB......
.....AAAABB.....
.....kk.kk......
.....kk.kk......
.....kk.kk......
.....LL.LL......
....LLL.LLL.....`);
const WOMAN = rows(`
.....WWWWW......
....WWWWWWt.....
....WhhhhWt.....
....WsssssWt....
....WxssxsWt....
....WsssssWt....
....WWsssWWt....
.....WWWWtt.....
...CCCWWtDDD....
..CCCCCWDDDDD...
..CC.CCCDD.DD...
..CC.AAAAB.DD...
..ss.AAAAB.ss...
..sS.AAAAB.sS...
....CAAAABD.....
....CAAAABD.....
...CCAAAABDD....
...CCAAAABDD....
...CCAAAABDD....
..CCCCCDDDDDD...`);
const DEAD = {
  s: 'a4b48c',
  S: '6a7c60',
  h: '4a3c34',
  W: 'a0604c',
  t: '6c3c38',
  A: '8c8070',
  B: '5e5450',
  C: '5c5870',
  D: '38344c',
  l: '5c3a28',
  k: '3c3448',
  L: '3c2c28',
};
const MONK = rows(`
.....CCCCC.....
....CCCCCCD....
...CCCCxxxDD...
...CCCxxxxxD...
...CCCxVxVxD...
...CCCxxxxxD...
...CCCCxxxDD...
....CCCCCDD....
...CCCCCDDDD...
..CCCCCCDDDDD..
..CCCCWWWWDDD..
..CCCWWWtWWDD..
...CCoWWtWoD...
...CCCCCDDDD...
....YYYYYYY....
....CCCDCDD....
....CCCDCDD....
...CCCCDCDDD...
...CCCCDCCDD...
...CCCCDCCDD...
..CCCCDDCCDDD..
..CCCCDDCCDDD..`);
const HABIT = { C: '7a5c48', D: '46332e', Y: 'c8a868', V: 'c8e0b0', W: 'e8dcc0', t: 'a08c78' };
const SOLDIER = rows(`
...rrrr...
..nmmmnM..
.nmmmmnnM.
.nmmmmnnM.
.nxxoxxoM.
.nxxoxxoM.
.nooxoooM.
..oxoxox..
..OoooOO..
nmmmnnnnMM
nmmmynnnMM
nm.mynn.MM
oo.yyyY.oo
o..rrrR..o
o..rrrR..o
oo.rrrR.oo
...rrrR...
...oo.oo..
...oo.oo..
...nn.nM..
...nn.nM..
..nnn.nMM.`);
const BONES = rows(`
...ooooo....
..ooooooo...
.oooooooooo.
.oooooxxoxx.
.oooooxxoxx.
..ooooooxoo.
...oooooooo.
...ooxoxox..
....oooooo..
.....oo.....
..OoooooO...
.oooOoOoOo..
.oo.ooooo.o.
.oo.OoOoO.oo
.oo..oooo..o
..oo.OoOo.oo
...oooooooo.
....ooooo...
...ooooooo..
...ooo.ooo..`);
const SKULL = rows(`
..ooooooo..
.ooooooooo.
ooooooooooo
ooooooooooo
oxxxoooxxxo
oxxxoooxxxo
ooxooxooxoo
.oooxxxooo.
..ooooooo..
..oxoxoxo..
..ooooooo..`);
const TURNED = rows(`
..ooooooo..
.ooooooooo.
ooooooooooo
oooooOooooo
oooooOooooo
oooooOooooo
oooooOooooo
.ooooooooo.
.ooooooooo.
..ooooooo..
...OOOOO...`);
const SHOE = rows(`
....kkkkk........
...kkkkkkk.......
...kkKKKkk.......
...kkkkkkkk......
...kkyyyykk......
...kkykkyyyk.....
...kkyyyykkkkkk..
...kkkkkkkkkkkkk.
...kkkkkkkkkkkkkk
...LLLLLLLLLLLLLL
...LLL...........`);
const CAT = rows(`
...g.......g........
..ggg.....ggg.......
..gvgg...ggvg.......
..gggggggggGg.......
.ggGggGgGggGgg......
.gggggggggggGg......
.ggyxgggggyxGg......
.ggyxgggggyxGg......
.ggggggpggggGg......
..wwwwgxgwwwG.......
...wwwwxwwwG........
....wwwwwwG.........
...gggwwwggGG.......
..gggwwwwwggGGG.....
..ggGwwwwwgGgGGG....
.gggwwwwwwggggGGG...
.ggGwwwwwwgGGggGGG..
.gggwwwwwwggggGGGG..
.ggggwwwwggGGgGGGGG.
.ggggwwwwgggggGGGGG.
.gggggwwgggggGGGGGgg
..ggggGgggggGGGGG.gg
..wwwgGwwwgGGGGggggg
..wwwwGwwwwGgggggg..`);
const HELM = rows(`
..nmmn..
.nmmmnM.
.nmxxnM.
.nxxxxM.
.nmxxnM.
..nmnM..
nmmmnnMM
nmmynnMM
nm.y.nMM
..nmnM..
..nmnM..
..yyyY..`);

// ---------- the tools

function easel() {
  const B = Array(W * H).fill(INK),
    on = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const set = (x, y, c) => {
    x = floor(x);
    y = floor(y);
    if (on(x, y)) B[y * W + x] = c;
  };
  const mix = (x, y, c, a) => {
    x = floor(x);
    y = floor(y);
    if (on(x, y)) B[y * W + x] = blend(B[y * W + x], c, clamp(a, 0, 1));
  };
  /** Everything for which `is` holds, in one colour or in what `c(x, y)` gives, with a dark line round it. */
  const fill = (is, c, line = INK) => {
    const own = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (is(x, y)) own.push([x, y]);
    if (line)
      for (const [x, y] of own)
        for (const [i, j] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          if (!is(x + i, y + j)) set(x + i, y + j, line);
    for (const [x, y] of own) set(x, y, typeof c === 'string' ? c : c(x, y));
  };
  const box = (x, y, w, h, c, line = INK) =>
    fill(
      (i, j) => i >= x && j >= y && i < x + w && j < y + h,
      (i, j) =>
        j === y
          ? blend(c, '#fff0c8', 0.3)
          : i === x
            ? blend(c, '#fff0c8', 0.15)
            : j === y + h - 1 || i === x + w - 1
              ? blend(c, '#1c1034', 0.4)
              : c,
      line,
    );
  /** Something round, lit from the upper left. */
  const oval = (cx, cy, rx, ry, c, line = INK) =>
    fill(
      (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1,
      (x, y) => {
        const u = (x + 0.5 - cx) / rx,
          v = (y + 0.5 - cy) / ry,
          l = 0.55 * sqrt(max(0, 1 - u * u - v * v)) - u * 0.45 - v * 0.6 - 0.15 + dither(x, y) * 0.14;
        return l > 0 ? blend(c, '#fff0c8', l * 0.5) : blend(c, '#1c1034', -l * 0.75);
      },
      line,
    );
  const line = (x0, y0, x1, y1, c, w = 1) => {
    const n = max(abs(x1 - x0), abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++)
      for (let k = 0; k < w; k++)
        set(
          x0 + ((x1 - x0) * i) / n + (abs(y1 - y0) > abs(x1 - x0) ? k : 0),
          y0 + ((y1 - y0) * i) / n + (abs(y1 - y0) > abs(x1 - x0) ? 0 : k),
          c,
        );
  };
  /** Somebody standing with the middle of their feet on (x, y). Whatever is drawn afterwards is in front of them. */
  const put = (R, x, y, { pal = {}, k = 2, flip = false } = {}) => {
    const L = lit(k === 2 ? finer(R, 2) : R, { ...PAL, ...pal }, '', k);
    for (const [i, j, c] of L.out) set(x + (flip ? L.w - 1 - i : i) - floor(L.w / 2), y - L.h + 1 + j, c);
  };
  /** Something that is built from parts, on a sheet as large as the picture. */
  const model = draw => {
    const f = new Model(W, H);
    draw(f);
    f.c.forEach((c, o) => {
      if (!c) return;
      const x = o % W,
        y = floor(o / W);
      for (const [i, j] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        if (on(x + i, y + j) && !f.c[(y + j) * W + x + i]) set(x + i, y + j, INK);
    });
    f.c.forEach((c, o) => c && set(o % W, floor(o / W), c));
  };
  const write = (x, y, s, c) => {
    let X = floor(x - tw(s) / 2);
    for (const ch of s) {
      for (const b of glyph(ch)) {
        for (let r = 0; r < 8; r++) if ((b >> r) & 1) set(X, y + r, c);
        X++;
      }
      X++;
    }
  };
  const shade = (x, y, rx, ry, a = 0.6) => {
    for (let j = -ry; j <= ry; j++)
      for (let i = -rx; i <= rx; i++) {
        const d = (i / rx) ** 2 + (j / ry) ** 2;
        if (d < 1) mix(x + i, y + j, '#06040c', a * (1 - d * 0.6));
      }
  };
  /** A wall of stone with a floor of flags that begins at `low`. */
  const room = (stone, flag, low = 58) => {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (y < low) {
          const r = floor(y / 10),
            X = x + (r % 2) * 9,
            n = hash(r * 9 + floor(X / 18)),
            edge = y % 10 === 0 || X % 18 === 0,
            top = y % 10 === 1 || X % 18 === 1;
          set(
            x,
            y,
            edge
              ? blend(stone, '#120e1c', 0.6)
              : blend(stone, top ? '#fff0c8' : '#120e1c', top ? 0.1 : n * 0.28 + (hash(x * 3 + y * 71) > 0.9 ? 0.12 : 0)),
          );
        } else {
          // The joints run away from whoever is looking, and the rows get narrower towards the wall.
          const q = (y - low) / (H - low),
            row = floor(sqrt(q) * 5),
            last = floor(sqrt(max(0, y - 1 - low) / (H - low)) * 5),
            X = (x - 40) / (0.55 + q * 0.75) + 200 + (row % 2) * 9;
          const joint = row !== last || floor(X / 18) !== floor((X - 1 / (0.55 + q * 0.75)) / 18);
          set(
            x,
            y,
            y === low
              ? blend(flag, '#06040c', 0.75)
              : joint
                ? blend(flag, '#120e1c', 0.5)
                : blend(flag, '#120e1c', hash(row * 13 + floor(X / 18)) * 0.24),
          );
        }
      }
  };
  /** Leaves everything dark that is far from (x, y), and gives the rest a little of the colour of the light. */
  const light = (x, y, r, c = '#ffb868', low = 0.16) => {
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const v = clamp(round((1 - (hypot(i - x, (j - y) * 0.9) / r) ** 1.7 + dither(i, j) * 0.1) * 9) / 9, 0, 1);
        B[j * W + i] = blend(blend('#080611', B[j * W + i], low + (1 - low) * v), c, 0.13 * v);
      }
  };
  const glow = (x, y, r, c, a = 0.6) => {
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        const d = hypot(i, j) / r;
        if (d < 1) mix(x + i, y + j, c, a * (1 - d) ** 1.6 + dither(x + i, y + j) * 0.05 * (1 - d));
      }
  };
  const candle = (x, y, h = 6) => {
    box(x - 1, y - h, 3, h, '#ece2c4');
    set(x, y - h - 1, '#ff8a28');
    set(x, y - h - 2, '#fff0a0');
    set(x, y - h - 3, '#ffb050');
  };
  return { B, set, mix, fill, box, oval, line, put, model, write, shade, room, light, glow, candle };
}
const VAULT = ['#7c6a80', '#66586a'],
  BONE = ['#8a7c68', '#6e6254'],
  FORGE = ['#6e5048', '#5c443e'];

// ---------- the pictures, under the ids that the events have in story.js

const PAINT = {
  shoe(e) {
    e.room(...VAULT, 96);
    for (const y of [4, 68])
      for (let i = 0; i < 4; i++) {
        const x = 3 + i * 20;
        e.box(x, y, 15, 23, '#1c1626', '#4a4050');
        e.oval(x + 7.5, y + 14, 5.5, 7.5, ['#8a5a44', '#6a6a80', '#7c6a48', '#5e6e5c'][(i + y) % 4]);
        e.box(x + 4, y + 5, 7, 3, '#8a7c70');
      }
    e.box(9, 32, 62, 31, '#1e1830', '#a090a0');
    e.fill((x, y) => x > 9 && x < 70 && y > 55 && y < 63, '#74626e', null);
    e.shade(38, 57, 22, 3);
    e.put(SHOE, 32, 57, { pal: { k: '4c4454', K: '14101c', L: '2c2430' } });
    e.box(53, 45, 14, 11, '#ece2c4');
    for (const y of [48, 50, 52]) e.line(55, y, 64 - (y % 3), y, '#8a7c70');
    e.light(36, 46, 58);
    e.glow(32, 47, 8, '#ffd860', 0.22);
  },
  poorbox(e) {
    e.room(...VAULT, 82);
    e.fill(
      (x, y) => abs(x - 39.5) < 28 && y < 88,
      (x, y) => blend(y % 22 === 0 ? '#5a4c5e' : '#a08ca0', '#1c1034', clamp((x - 24) / 62, 0, 0.7)),
    );
    e.fill((x, y) => abs(x - 39.5) < 32 && y >= 86 && y < 93, '#84728a');
    e.shade(43, 66, 26, 5);
    e.box(15, 25, 50, 38, '#5e6678');
    e.box(12, 19, 56, 11, '#7a8498');
    e.box(31, 22, 18, 3, '#0c0912', '#a4aec0');
    for (const [x, y] of [
      [16, 32],
      [61, 32],
      [16, 58],
      [61, 58],
    ])
      e.oval(x + 1.5, y + 1, 2, 2, '#c2ccd8');
    e.write(40, 34, 'For the', '#f0d890');
    e.write(40, 44, 'Poor', '#f0d890');
    e.box(36, 54, 8, 8, '#a87428');
    e.set(39, 57, INK);
    e.set(40, 57, INK);
    e.set(39, 58, INK);
    // What somebody has scratched under it
    for (let i = 0; i < 9; i++) {
      e.line(20 + i * 4.4, 72, 22 + i * 4.4 - hash(i) * 3, 75, '#d8c8d8');
      if (i % 4 !== 3) e.line(22 + i * 4.2, 79, 20 + i * 4.2 + hash(i + 5) * 4, 82, '#d8c8d8');
    }
    e.light(34, 40, 66);
  },
  choir(e) {
    e.room(...VAULT, 52);
    for (const x of [6, 74]) e.candle(x, 40, 12);
    for (const [x, f] of [
      [14, 0],
      [40, 0],
      [66, 1],
    ]) {
      e.shade(x, 66, 12, 3);
      e.put(MONK, x, 66, { pal: HABIT, flip: !!f });
    }
    // The empty place, with the light on it, between the two who are left in the front row
    e.fill(
      (x, y) => ((x - 40) / 15) ** 2 + ((y - 85) / 6) ** 2 < 1,
      (x, y) => blend('#b89a80', '#fff0c8', 0.25 + dither(x, y) * 0.3),
      null,
    );
    e.box(33, 83, 14, 4, '#e8dcc0');
    e.line(40, 83, 40, 86, '#8a7c70');
    for (const [x, f] of [
      [12, 0],
      [68, 1],
    ]) {
      e.shade(x, 92, 13, 3);
      e.put(MONK, x, 92, { pal: HABIT, flip: !!f });
    }
    e.light(40, 62, 66);
    for (const x of [6, 74]) e.glow(x, 26, 14, '#ffb050', 0.6);
  },
  beds(e) {
    e.room(...VAULT, 22);
    e.fill((x, y) => x > 28 && x < 51 && y < 22 && y > 3, '#2a1c28');
    e.glow(40, 21, 12, '#ff8a28', 0.7);
    [
      [27, 11, 6, 1],
      [43, 14, 5, 1],
      [63, 19, 4, 2],
      [92, 25, 3, 2],
    ].forEach(([y, w, n, k], r) => {
      for (let i = 0; i < n; i++) {
        const x = round(40 + (i - (n - 1) / 2) * (w + 2 + r)),
          l = x - (w >> 1),
          h = round(w * 0.85),
          pillow = round(h * 0.62),
          wool = ['#7a4650', '#4c5c7c', '#5c6c50', '#76603c'][(i * 3 + r) % 4];
        e.box(l, y - h - 2, w, h + 3, '#6a4630');
        e.box(l + 1, y - h, w - 2, pillow, '#d8d0c4', null);
        const q = round(w * 0.27),
          top = y - h + 1 + pillow * 0.5;
        e.oval(x + 0.5, top + 0.5, q, q * 0.95 + 0.4, '#b4c0a4', '#5c5048');
        e.fill((a, b) => hypot(a - x, b - top) <= q && b < top - q * 0.45, '#54403a', null);
        // Every eye is open
        for (const s of [-1, 1])
          for (let a = 0; a < k; a++)
            for (let b = 0; b < k; b++)
              e.set(
                x + s * max(1, round(q * 0.45)) + (s > 0 ? a : -a),
                top + b,
                b === k - 1 && a === k - 1 && k > 1 ? '#1a1420' : '#fbfae8',
              );
        e.box(l, y - h + pillow, w, h - pillow + 2, wool);
        e.line(l + 1, y - h + pillow + 1, l + w - 2, y - h + pillow + 1, '#e8e0d0');
      }
    });
    e.light(40, 52, 68, '#c8b8ff', 0.3);
    e.glow(40, 18, 12, '#ff8a28', 0.4);
  },
  coffin(e) {
    e.room(...VAULT, 52);
    e.box(3, 14, 3, 12, '#5c3a28');
    e.fill((x, y) => hypot((x - 4) * 1.7, y - 9) < 5, '#ffa62e', '#c8501c');
    e.set(4, 10, '#fff0a0');
    e.set(4, 9, '#fff0a0');
    e.shade(20, 74, 15, 3);
    e.shade(60, 74, 15, 3);
    e.put(MAN, 21, 70, { pal: DEAD });
    e.put(WOMAN, 61, 66, { pal: { ...DEAD, C: '6c4c5c', D: '40303e' }, flip: true });
    e.shade(41, 90, 40, 6, 0.8);
    // The coffin is on its back in front of them. Its lid stands open by a hand.
    e.fill((x, y) => y >= 65 && y < 88 && x >= 6 + max(0, 74 - y) * 0.3 && x < 74 - max(0, 74 - y) * 0.3, '#06040c');
    e.fill(
      (x, y) => y >= 73 && y < 89 && x >= 5 && x < 75,
      (x, y) =>
        y === 73 ? '#c08a5c' : y === 81 ? '#4c2e20' : blend('#8a5a38', '#3c2018', hash(floor(x / 7) + y * 31) * 0.3 + (y - 73) / 50),
    );
    e.fill(
      (x, y) => {
        const t = 65 - (x - 6) * 0.1;
        return x >= 4 && x < 76 && y >= t - 6 && y < t;
      },
      (x, y) => {
        const t = floor(65 - (x - 6) * 0.1) - y;
        return t >= 5 ? '#d09a68' : blend('#9a6640', '#3c2018', 0.1 + (5 - t) * 0.07 + hash(floor(x / 9)) * 0.1);
      },
    );
    for (const x of [14, 40, 66]) e.box(x - 2, 78, 5, 3, '#c89838');
    for (const x of [46, 54]) {
      e.box(x - 2, 67, 5, 4, '#fbfae8', null);
      for (const [i, j] of [
        [-2, 67],
        [2, 67],
        [-2, 70],
        [2, 70],
      ])
        e.set(x + i, j, '#06040c');
      e.box(x - 1, 67, 2, 2, '#1a1420', null);
    }
    for (const x of [26, 29, 32, 35, 64]) e.box(x, 70, 2, 5, '#e8b48c');
    e.light(36, 56, 62);
    e.glow(4, 10, 15, '#ffa62e', 0.55);
    for (const [x0, y0, x1, y1] of [
      [34, 52, 32, 47],
      [40, 51, 40, 45],
      [46, 51, 48, 46],
    ])
      e.line(x0, y0, x1, y1, '#fff0a0');
  },
  ropes(e) {
    e.room(...VAULT, 64);
    e.fill(
      (x, y) => y < 9,
      (x, y) => blend('#5a4436', '#120e1c', y % 4 === 0 ? 0.5 : 0.15),
    );
    e.box(4, 72, 72, 5, '#8a5a38');
    for (const x of [8, 69]) e.box(x, 77, 4, 11, '#6a4028');
    for (let i = 0; i < 8; i++) {
      const x = 5 + i * 10,
        low = 56 - (i % 2) * 5;
      e.oval(x + 0.5, 6, 3.6, 2.2, '#06040c', '#2a1c1c');
      for (let y = 6; y < low; y++) {
        const k = y > 26 && y < 46;
        for (let w = k ? -1 : 0; w < (k ? 3 : 2); w++)
          e.set(
            x + w,
            y,
            k
              ? blend(['#c83a3a', '#ece2c4', '#4a68b0'][floor((y - 26) / 3) % 3], '#120e1c', w > 0 ? 0.3 : 0)
              : (y + w) % 3
                ? '#c8a878'
                : '#7c6040',
          );
      }
      e.box(x - 1, low, 4, 3, '#a88858');
      e.fill(
        (a, b) =>
          (b > 63 && b < 68 && a >= x - 1 - (b < 65) && a <= x + 2 + (b < 65)) ||
          (a >= x && a <= x + 1 && b < 71 && b > 66) ||
          (b === 71 && a >= x - 1 && a <= x + 2),
        a => (a < x + 1 ? '#f0c878' : '#a87428'),
      );
    }
    e.box(31, 79, 18, 12, '#ece2c4');
    for (const y of [82, 84, 86, 88]) e.line(33, y, 45 - (y % 4), y, '#7c6c68');
    e.light(38, 46, 66);
  },
  cistern(e) {
    e.room(...VAULT, 50);
    e.write(54, 10, 'KEEP IT', '#e8d8c0');
    e.write(54, 21, 'FULL', '#e8d8c0');
    e.fill((x, y) => abs(hypot(x - 17, y - 21) - 11) < 1.7, '#a87848');
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.3;
      e.line(17, 21, 17 + 9 * Math.cos(a), 21 + 9 * sin(a), '#8a6038', 2);
    }
    e.oval(17.5, 21.5, 3, 3, '#c8a058');
    e.fill((x, y) => y >= 46 && y < 51, '#8c7a8c');
    e.fill(
      (x, y) => y > 51,
      (x, y) =>
        blend('#0c1424', '#3c6480', sin(x * 0.22 + y * 0.9 + sin(y * 0.4) * 2) > 0.82 - (y - 51) * 0.004 ? 0.55 : 0.1 + dither(x, y) * 0.1),
      null,
    );
    e.fill(
      (x, y) => {
        const t = 60 + ((x - 40) / 17) ** 2 * 5;
        return abs(x - 40) < 17 && y >= t && y < 72;
      },
      (x, y) => (abs(x - 40) > 13 || abs(x - 40) < 2 ? '#d8a440' : blend('#9a6238', '#3c2018', (y - 60) / 18 + (y % 4 === 0 ? 0.2 : 0))),
    );
    e.box(37, 67, 6, 5, '#f0c050');
    for (let i = 0; i < 3; i++)
      for (let a = -0.1; a < 3.3; a += 0.03) e.mix(40 + Math.cos(a) * (20 + i * 7), 72 + sin(a) * (3 + i * 3), '#8cc0d8', 0.7 - i * 0.2);
    for (const x of [14, 18]) e.set(x, 82, '#c8ff90');
    e.light(38, 38, 64, '#a8d0ff');
    for (const x of [14, 19]) {
      e.set(x, 83, '#c8ff90');
      e.set(x + 1, 83, '#c8ff90');
    }
  },
  bread(e) {
    e.room(...VAULT, 60);
    e.fill((x, y) => x > 3 && x < 41 && y > 6 && y < 58 && (y > 26 || hypot(x - 22, y - 26) < 20), '#6a4a44');
    e.fill(
      (x, y) => x > 9 && x < 35 && y < 46 && (y > 28 || hypot(x - 22, y - 28) < 13),
      (x, y) => ['#5c1c14', '#c8401c', '#ff8a28', '#ffd060'][clamp(floor((y - 16) / 9 + dither(x, y)), 0, 3)],
    );
    e.shade(58, 76, 14, 3);
    e.put(MONK, 58, 76, { pal: HABIT, flip: true });
    e.box(0, 70, 80, 26, '#8a5c3a');
    for (const y of [78, 87]) e.line(0, y, 79, y, '#4c2e20');
    e.oval(58, 71, 9, 4, '#b8b0a8');
    for (let i = 0; i < 4; i++) {
      const x = 9 + i * 11,
        y = 71 + (i % 2);
      e.oval(x, y, 5, 4.4, '#d8a060');
      e.set(x - 2, y - 1, INK);
      e.set(x + 1, y - 1, INK);
      e.line(x - 2, y + 1, x + 1, y + 1, INK);
    }
    e.light(34, 50, 60);
    e.glow(22, 40, 26, '#ff8a28', 0.4);
  },
  porter(e) {
    e.room(...VAULT, 96);
    for (const y of [20, 40]) {
      for (let i = 0; i < 6; i++) {
        const x = 3 + i * 13,
          c = ['#8a5a44', '#5c6a80', '#6c7a50', '#8c6a8c', '#a08050'][(i * 2 + y) % 5];
        if (i % 3 === 0) e.box(x, y - 9, 9, 9, c);
        else if (i % 3 === 1) {
          e.box(x, y - 13, 4, 13, c);
          e.box(x + 4, y - 4, 5, 4, c);
        } else {
          e.line(x + 4, y - 14, x + 4, y - 1, c, 3);
          e.line(x + 6, y - 15, x + 8, y - 13, '#c8a868');
        }
        e.box(x + 1, y + 2, 7, 4, '#ece2c4');
      }
      e.box(-1, y, 82, 3, '#7a5438');
    }
    e.put(BONES, 40, 76, {});
    e.fill((x, y) => x > 28 && x < 50 && y > 33 && y < 39, '#3c4c78');
    e.fill((x, y) => x > 40 && x < 55 && y > 38 && y < 41, '#1c2440');
    e.box(0, 70, 80, 26, '#8a5c3a');
    e.box(0, 70, 80, 4, '#b07c50');
    e.fill(
      (x, y) => x > 24 && x < 58 && y > 62 && y < 72,
      (x, y) => (abs(x - 41) < 1 ? '#a89a7c' : y % 2 && x % 11 ? '#8c8078' : '#f4ecd4'),
    );
    e.line(60, 68, 65, 54, '#f4f4f4', 2);
    e.box(6, 64, 8, 6, '#e0b050');
    e.candle(70, 70, 11);
    e.light(46, 52, 62);
    e.glow(70, 57, 13, '#ffb050', 0.6);
  },
  book(e) {
    e.room(...BONE, 62);
    e.shade(40, 90, 26, 5);
    e.box(34, 66, 12, 26, '#6a4630');
    e.box(24, 89, 32, 5, '#6a4630');
    e.fill((x, y) => y > 58 && y < 68 && x > 14 - (y - 58) * 0.4 && x < 65 + (y - 58) * 0.4, '#8a5c3a');
    for (const [x, y] of [
      [18, 63],
      [24, 65],
      [58, 62],
      [61, 65],
    ])
      e.line(x, y, x + 5, y - 3, '#3c2018');
    e.fill(
      (x, y) => x > 17 && x < 62 && y > 44 && y < 60,
      (x, y) => (y % 3 ? '#e8dcb8' : '#a8946c'),
    );
    e.fill((x, y) => x > 14 && x < 65 && y > 55 && y < 62, '#6c2838');
    e.fill(
      (x, y) => {
        const t = 40 - (x - 15) * 0.32;
        return x > 14 && x < 65 && y > t - 14 + abs(x - 40) * 0.06 && y < t + 5;
      },
      (x, y) => blend('#a03c4c', '#4c1826', clamp((y - 14) / 34, 0, 1)),
    );
    for (const x of [30, 44]) {
      e.oval(x, 31 - (x - 30) * 0.3, 5, 4, '#f0e070');
      e.box(x, 28 - (x - 30) * 0.3, 2, 6, '#1a1420', null);
    }
    for (let i = 0; i < 8; i++) {
      e.fill((x, y) => y > 44 && y < 50 - abs(x - 21 - i * 5) * 2 + 1 && abs(x - 21 - i * 5) < 3, '#fbf6e0');
    }
    for (let i = 0; i < 9; i++) e.oval(66 + sin(i) * 2, 58 + i * 4, i % 2 ? 1.6 : 2.4, 2.4, '#a0a8b8');
    e.light(40, 44, 58);
    e.glow(38, 30, 16, '#f0e070', 0.3);
  },
  barber(e) {
    e.room(...BONE, 60);
    e.box(4, 24, 28, 3, '#7a5438');
    for (const [x, c] of [
      [6, '#5c9a74'],
      [13, '#a84c4c'],
      [20, '#5a78b0'],
      [27, '#c8a050'],
    ]) {
      e.box(x, 15, 4, 9, c);
      e.box(x + 1, 12, 2, 3, '#ece2c4');
    }
    e.shade(56, 82, 15, 3);
    e.put(MONK, 56, 80, { pal: { ...HABIT, W: '#f4f0e4'.slice(1) }, flip: true });
    e.fill((x, y) => x > 47 && x < 66 && y > 58 && y < 78, '#f0ece0');
    e.line(40, 44, 45, 56, '#eef4fa', 2);
    e.line(45, 56, 47, 61, '#5c3a28', 2);
    e.shade(22, 91, 19, 4);
    e.box(8, 48, 6, 42, '#7c4a34');
    e.box(8, 70, 28, 7, '#a83c44');
    e.box(31, 77, 5, 14, '#7c4a34');
    e.box(8, 48, 6, 22, '#a83c44');
    e.box(12, 63, 22, 3, '#7c4a34');
    e.oval(70, 88, 8, 4, '#c8ccd8');
    e.oval(70, 87, 6, 2, '#6a9cc0');
    e.light(42, 52, 60, '#ffe0a8', 0.22);
  },
  canary(e) {
    e.room(...FORGE, 82);
    e.box(8, 0, 6, 96, '#6a4630');
    e.box(66, 0, 6, 96, '#6a4630');
    e.box(0, 2, 80, 7, '#7a5438');
    e.line(40, 9, 40, 16, '#a89868', 2);
    e.fill((x, y) => x > 21 && x < 60 && y < 63 && (y > 34 || hypot(x - 40.5, y - 34) < 19), '#1c1420', '#d8a440');
    e.oval(38, 50, 7, 6, '#ece2c4');
    e.oval(44, 41, 5, 4.6, '#f4ecd4');
    e.box(45, 39, 2, 2, INK, null);
    e.fill((x, y) => x > 48 && x < 54 && abs(y - 41) < (54 - x) * 0.45, '#e0a040');
    for (const d of [-4, -1, 2]) e.line(38 + d, 46, 37 + d, 54, '#5c4c50');
    e.line(31, 50, 24, 55, '#d8ccb0', 2);
    for (const x of [36, 40]) e.line(x, 55, x, 58, '#d8ccb0');
    e.box(23, 58, 35, 2, '#8a5c3a', null);
    for (const x of [25, 32, 49, 56]) e.line(x, 20 + abs(x - 40) * 0.5, x, 62, '#f0c050');
    e.box(20, 62, 41, 4, '#d8a440');
    for (const [x, y] of [
      [59, 30],
      [66, 22],
    ]) {
      e.oval(x, y + 5, 2, 1.6, '#ffe9a0', null);
      e.line(x + 2, y, x + 2, y + 5, '#ffe9a0');
    }
    e.box(18, 70, 45, 15, '#a87c50');
    for (const [y, w] of [
      [74, 34],
      [77, 28],
      [80, 32],
    ])
      for (let i = 0; i < w; i++) if (hash(i * 3 + y) > 0.3) e.set(23 + i, y, '#3c2018');
    e.light(40, 46, 56);
    e.glow(40, 44, 20, '#ffd070', 0.25);
  },
  journeyman(e) {
    e.room(...FORGE, 58);
    e.fill(
      (x, y) => x > 54 && y > 14 && y < 56 && (y > 28 || hypot(x - 68, y - 28) < 14),
      (x, y) => blend('#ffb040', '#7c2014', clamp((abs(x - 68) + abs(y - 44)) / 22, 0, 1)),
    );
    e.shade(34, 78, 15, 3);
    e.put(MAN, 34, 76, { pal: { ...DEAD, C: '8a7a6c', D: '5c5048', A: '7a4c30', B: '4c2e20', l: '3a2418' } });
    e.box(0, 72, 80, 24, '#7a4e34');
    e.box(0, 72, 80, 4, '#a87048');
    for (const x of [18, 50]) e.oval(x, 74, 5, 1.6, '#5c3826', null);
    e.box(8, 62, 11, 10, '#5c6070');
    e.box(4, 60, 19, 4, '#7c8294');
    e.fill(
      (x, y) => x > 10 && x < 64 && abs(y - 56) < min(3, (64 - x) * 0.5),
      (x, y) => (y < 56 ? '#f4f8fc' : y > 56 ? '#8490a8' : '#c0cad8'),
    );
    e.box(8, 52, 3, 10, '#e0b050');
    e.box(2, 55, 6, 4, '#6a4028');
    e.oval(20, 58, 3.4, 3, '#a4b48c');
    e.oval(48, 58, 3.4, 3, '#a4b48c');
    e.light(40, 52, 60);
    e.glow(68, 44, 20, '#ff8a28', 0.4);
    for (const x of [18, 38, 58]) e.glow(x, 55, 4, '#ffffff', 0.6);
  },
  clappers(e) {
    e.room(...BONE, 40);
    e.candle(6, 32, 12);
    e.candle(74, 32, 12);
    e.box(0, 32, 80, 64, '#e8e0d0');
    e.fill((x, y) => y > 33 && y < 37, '#b03c3c', null);
    e.fill((x, y) => y > 89 && y < 93, '#b03c3c', null);
    for (let i = 0; i < 8; i++) {
      const x = 5 + i * 10,
        l = 15 + i * 2.2,
        y = 41;
      for (let j = -3; j < 4; j++) for (let k = 0; k < 3; k++) e.mix(x + j + 2, y + l + k, '#4a3c50', 0.4);
      e.fill((a, b) => abs(hypot(a - x, b - y) - 2) < 1, '#6c7690');
      e.fill(
        (a, b) => a >= x - 1 && a <= x + 1 && b > y + 2 && b < y + l - 2,
        a => ['#a4aec4', '#7c86a0', '#464e64'][a - x + 1],
      );
      e.oval(x + 0.5, y + l - 1, 4, 4.4, '#7c86a0');
      e.box(x - 2, 77, 6, 9, '#f0c878');
      for (let k = 0; k <= i; k++) e.set(x - 1 + (k % 4), 79 + floor(k / 4) * 3, '#4a2c22');
    }
    e.light(38, 54, 64);
    for (const x of [6, 74]) e.glow(x, 18, 12, '#ffb050', 0.6);
  },
  guard(e) {
    e.room(...BONE, 56);
    e.fill(
      (x, y) => (y > 34 ? abs(x - 39.5) < 32 : hypot(x - 39.5, y - 34) < 32) && y < 57,
      (x, y) => blend('#0c0912', '#3a2c40', y / 90),
      '#a49680',
    );
    [8, 27, 46, 65].forEach((x, i) => {
      e.shade(x, 80, 10, 3);
      e.put(SOLDIER, x, 80, { pal: i ? {} : { r: 'f0c050', R: 'a87428' } });
    });
    // Each sword is held upright, with the point beside the helmet
    for (const x of [18, 37, 56, 75]) {
      e.fill(
        (a, b) => a >= x - 1 && a <= x && b > 28 && b < 60,
        a => (a === x ? '#8c98ac' : '#eef4fa'),
      );
      e.box(x - 3, 60, 6, 2, '#d8a440');
      e.box(x - 1, 62, 2, 5, '#6a4028');
    }
    e.light(34, 54, 60);
  },
  tomb(e) {
    e.room(...BONE, 10);
    const stone = '#a8a4b0';
    e.fill(
      (x, y) => x > 7 && x < 73 && y > 2,
      (x, y) => blend('#74707e', '#2a2438', hash(x * 5 + y * 41) * 0.15),
    );
    e.fill((x, y) => x > 11 && x < 69 && y > 6, '#55505f', '#c0bcc8');
    e.oval(40, 32, 26, 20, '#8a8694');
    e.fill(
      (x, y) => abs(x - 39.5) < 27 - max(0, 66 - y) ** 2 * 0.06 && y > 50,
      (x, y) => blend(stone, '#2a2438', abs((((x - 40) * 0.8 + 60) % 7) - 3) / 14 + (x - 20) / 130 + (y > 90 ? 0.2 : 0)),
    );
    e.fill(
      (x, y) => y > 7 && y < 27 && abs(x - 39.5) < 3 + (y - 6) * 0.62,
      (x, y) => (abs(x - 39.5) < 2 || y > 22 ? '#d0ccd8' : blend(stone, '#2a2438', (x - 26) / 60)),
    );
    e.oval(40, 37, 13.5, 17, stone);
    for (const s of [-1, 1]) {
      e.line(40 + s * 3, 30, 40 + s * 10, 29, '#5a5666', 2);
      e.oval(40 + s * 6, 35, 4, 3, '#1c1626', '#6a6676');
      e.line(40 + s * 4, 43, 40 + s * 7, 47, '#7a7686');
    }
    e.fill(
      (x, y) => x >= 38 && x < 42 && y > 32 && y < 43 && abs(x - 39.5) < (y - 28) * 0.2,
      x => (x < 40 ? '#d4d0dc' : '#7a7686'),
      null,
    );
    e.line(37, 43, 42, 43, '#5a5666');
    e.line(35, 47, 44, 47, '#3a3446', 2);
    e.line(37, 50, 42, 50, '#7a7686');
    for (const s of [-1, 1])
      e.fill(
        (x, y) => {
          const d = (x - 39.5) * s;
          return d > 5 && d < 24 && y > 70 + (d - 6) * 0.35 && y < 82 + (d - 6) * 0.3;
        },
        (x, y) => blend(stone, '#2a2438', (y - 70) / 40 + (s > 0 ? 0.12 : 0)),
      );
    e.fill(
      (x, y) => {
        const d = abs(x - 39.5);
        return y > 58 && y < 81 && d < min(7, (y - 57) * 0.55);
      },
      (x, y) =>
        abs(x - 39.5) < 1 ? '#5a5666' : y > 62 && abs(x - 39.5) > 3 && abs(x - 39.5) < 4 ? '#8a8694' : x < 40 ? '#d4d0dc' : '#aaa6b4',
    );
    e.fill((x, y) => (abs(x - 39.5) < 2 && y > 82 && y < 95) || (abs(x - 39.5) < 6 && y > 85 && y < 89), '#d8b868');
    e.line(16, 14, 22, 26, '#38324a');
    e.line(22, 26, 19, 33, '#38324a');
    e.light(36, 40, 64, '#b0c0ff');
    for (const x of [34, 46]) {
      e.glow(x, 35, 9, '#7ad0ff', 0.6);
      for (let i = -2; i < 2; i++) e.set(x + i, 35, '#e8fcff');
      e.set(x - 1, 34, '#e8fcff');
      e.set(x, 34, '#e8fcff');
      e.set(x - 1, 36, '#3a80c0');
      e.set(x, 36, '#3a80c0');
    }
  },
  soldiers(e) {
    e.room(...BONE, 44);
    e.fill(
      (x, y) => y > 6 && y < 46 && abs(x - 58) < (y - 5) * 0.52,
      (x, y) => blend('#b0a078', '#3c2c34', x > 58 ? 0.42 : (y % 9) / 60),
    );
    e.fill((x, y) => y > 18 && y < 46 && abs(x - 55) < (y - 17) * 0.24, '#1c1422');
    for (let i = 0; i < 4; i++) {
      const x = 3 + i * 10,
        y = 48;
      e.box(x, y - 2, 8, 17, ['#6a7a54', '#7a4a44'][i % 2]);
      e.box(x, y - 5, 8, 5, '#c8b890');
      e.line(x, y + 9, x + 7, y + 9, '#4a3028');
    }
    for (const [x, r] of [
      [52, 6],
      [66, 7],
    ]) {
      e.oval(x, 61, r, r - 1, '#6c7488');
      e.oval(x, 57, r - 1, 1.8, '#1c1826', '#a4aec0');
    }
    e.box(9, 71, 62, 22, '#7c5438');
    e.line(10, 82, 69, 82, '#4c2e20');
    // Four letters, opened, with their seals broken, and the stone that keeps them there
    for (let i = 0; i < 4; i++) {
      const x = 13 + i * 14,
        y = 73 + (i % 2) * 2;
      e.box(x, y, 12, 15, '#f0e6cc');
      e.line(x + 1, y + 5, x + 10, y + 5, '#c8b890');
      for (const k of [2, 7, 9, 11]) e.line(x + 2, y + k, x + 9 - (k % 3), y + k, '#7c6c78');
      e.oval(x + 9.5, y + 13, 2, 2, '#c83a3a');
    }
    e.oval(41, 82, 9, 5, '#8c8894');
    e.light(40, 62, 62);
  },
  skull(e) {
    e.room(...BONE, 96);
    for (let r = 0; r < 5; r++) {
      const y = 17 + r * 19;
      e.fill((a, b) => b > y - 15 && b <= y, '#1a1420', null);
      for (let i = -1; i < 6; i++) {
        const x = 8 + i * 16 + (r % 2 ? 8 : 0);
        if (r === 2 && i === 2) continue;
        e.put(SKULL, x, y, { k: 1, pal: { o: ['d8ccac', 'c8bc9c', 'e0d6b8'][(i + r * 2 + 3) % 3] } });
      }
      e.box(-1, y + 1, 82, 4, '#7a5438');
    }
    e.fill((x, y) => x > 25 && x < 55 && y > 33 && y < 56, '#1a1420', null);
    e.put(TURNED, 40, 56, { pal: { O: 'c4b490' } });
    e.box(24, 57, 32, 9, '#ece2c4');
    e.line(27, 60, 51, 60, '#6a5a58');
    e.line(27, 62, 45, 62, '#6a5a58');
    e.light(40, 46, 58, '#ffb868', 0.2);
  },
  moulds(e) {
    e.room(...FORGE, 40);
    // Eight of them wait in a row, each one bigger than the last, and the ninth has been broken open so far that the words inside it can be read.
    const mould = (x, y, w, h, n) => {
      const half = b => {
          const t = (y - b) / h;
          return w * (t > 0.8 ? 0.3 * sqrt(max(0, 1 - ((t - 0.8) / 0.2) ** 2)) : 0.3 + 0.2 * (1 - t / 0.8) ** 2.4);
        },
        bell = (a, b) => b <= y && b > y - h && abs(a - x) < half(b);
      const gap = (a, b) => {
        const u = (a - x) / w,
          t = (y - b) / h,
          z = abs(((t * 9 + n) % 2) - 1) * 0.07;
        return (
          u > (w > 30 ? -0.27 : -0.2) + z &&
          u < (w > 30 ? 0.29 : 0.24) - z * 0.7 &&
          t > 0.1 + abs(((u * 14 + 9 + n) % 2) - 1) * 0.06 &&
          t < 0.84
        );
      };
      e.shade(round(x), y, round(w * 0.62), 3);
      e.fill(bell, (a, b) => blend('#c08458', '#2c1820', clamp(((a - x) / w) * 0.8 + 0.3 + (y - b < h * 0.08 ? -0.15 : 0), 0, 0.75)));
      e.fill(
        (a, b) => bell(a, b) && gap(a, b),
        (a, b) => (gap(a - 1, b) && gap(a, b - 1) ? (w > 30 ? '#4c2c28' : '#1c1016') : '#f0c090'),
        null,
      );
    };
    for (let i = 7; i >= 0; i--) mould(4 + i * 9.6 + i * i * 0.06, 47 + i * 0.4, 9 + i * 1.3, 12 + i * 3.4, i);
    mould(39.5, 92, 66, 58, 1);
    e.write(42, 58, 'COME', '#f4c898');
    e.write(42, 70, 'HOME', '#f4c898');
    for (let i = 0; i < 12; i++) {
      const x = 3 + hash(i + 3) * 72;
      e.box(floor(x), 90 + floor(hash(i) * 4), 2 + floor(hash(i + 9) * 4), 2 + (i % 2), '#a87048');
    }
    e.light(36, 58, 64, '#ff9a50', 0.22);
  },
  paymaster(e) {
    e.room(...FORGE, 60);
    for (const x of [10, 26, 60]) {
      e.line(x, 0, x, 30, '#4a3430', 2);
    }
    e.put(BONES, 38, 70, { pal: {} });
    e.fill((x, y) => y > 25 && y < 32 && x > 24 && x < 50 && !(y < 28 && x > 45), '#3c7050');
    e.fill((x, y) => y > 31 && y < 34 && x > 40 && x < 58, '#58a070');
    e.box(24, 51, 26, 17, '#4a4258');
    e.line(37, 51, 37, 67, '#2c2438', 2);
    e.box(35, 51, 5, 3, '#ece2c4');
    e.shade(40, 92, 40, 4);
    e.box(3, 68, 74, 25, '#8a5c3a');
    for (const y of [76, 84]) e.line(4, y, 75, y, '#4c2e20');
    for (const x of [6, 70]) e.box(x, 69, 5, 23, '#a87248');
    e.fill(
      (x, y) => x > 24 && x < 57 && y > 60 && y < 70,
      (x, y) => (abs(x - 40) < 1 ? '#a89a7c' : y % 2 && x % 13 ? '#8c8078' : '#f4ecd4'),
    );
    e.line(54, 62, 60, 50, '#f4f4f4', 2);
    e.box(5, 57, 17, 12, '#5e6678');
    e.box(5, 53, 17, 4, '#7a8498');
    for (let i = 0; i < 5; i++) e.oval(8 + i * 3, 57, 2, 1.6, '#f0c050');
    for (const x of [60, 66]) {
      e.box(x, 63 + (x - 60) / 3, 11, 8, '#e8d8b0');
      e.line(x + 1, 64 + (x - 60) / 3, x + 5, 67 + (x - 60) / 3, '#8a7c60');
      e.line(x + 5, 67 + (x - 60) / 3, x + 9, 64 + (x - 60) / 3, '#8a7c60');
    }
    e.candle(72, 62, 9);
    e.light(48, 50, 58);
    e.glow(72, 51, 13, '#ffb050', 0.6);
  },
  slag(e) {
    e.room(...FORGE, 42);
    e.box(24, 10, 52, 3, '#6a4630');
    for (const x of [26, 71]) e.box(x, 10, 3, 38, '#6a4630');
    e.put(HELM, 38, 40, { k: 2 });
    for (const [x, l] of [
      [52, 24],
      [59, 21],
      [66, 25],
    ]) {
      e.fill(
        (a, b) => a >= x && a < x + 3 && b > 19 && b < 19 + l - abs(a - x - 1),
        a => (a === x ? '#f4f8fc' : a === x + 1 ? '#b8c4d4' : '#74809a'),
      );
      e.box(x - 2, 17, 7, 2, '#d8a440');
      e.box(x, 13, 3, 4, '#6a4028');
    }
    const top = x => 56 + sin(x * 0.16) * 2.4,
      low = x => 80 + sin(x * 0.13 + 2) * 3;
    e.fill((x, y) => y > top(x) - 2 && y < low(x) + 3, '#2c1418');
    const hot = (x, y) => {
      const k = min(y - top(x), low(x) - y) / 11,
        n = sin(x * 0.3 + sin(y * 0.5) * 2) * 0.13;
      return ['#a02818', '#e0481c', '#ff8a28', '#ffc050', '#fff0a0'][clamp(floor((k + n + dither(x, y) * 0.16) * 5), 0, 4)];
    };
    e.light(46, 42, 62, '#ff9a50', 0.22);
    e.fill((x, y) => y > top(x) && y < low(x), hot, null);
    e.fill(
      (x, y) => {
        const u = (x - 10) * 0.8 + (y - 48) * 0.6,
          v = (y - 48) * 0.8 - (x - 10) * 0.6;
        return abs(v) < 12 && u > -14 && u < 12;
      },
      (x, y) => blend('#6c6878', '#1c1420', clamp((x + y - 40) / 40, 0, 0.7)),
    );
    e.fill((x, y) => ((x - 19) / 6) ** 2 + ((y - 55) / 11) ** 2 < 1, hot, '#a09cac');
    for (let i = 0; i < 9; i++) e.set(26 + hash(i) * 50, 46 + hash(i + 20) * 14, i % 2 ? '#ffc050' : '#ff8a28');
    e.glow(40, 68, 30, '#ff8a28', 0.18);
  },
  scales(e) {
    e.room(...FORGE, 66);
    e.shade(40, 85, 26, 4);
    e.box(38, 12, 5, 70, '#a87848');
    e.box(26, 80, 29, 6, '#8a5c38');
    e.oval(40.5, 11, 4.5, 4.5, '#f0c050');
    // The gold has pulled its side down, and there is nothing at all on the other
    e.line(12, 24, 67, 12, '#d8a058', 3);
    e.oval(40.5, 19, 4, 4, '#f0c050');
    for (const [x, y, p] of [
      [13, 26, 56],
      [66, 14, 40],
    ]) {
      for (const s of [-1, 1]) e.line(x, y, x + s * 11, p, '#c8b080');
      e.fill(
        (a, b) => b >= p && b < p + 6 && abs(a - x) < 13 - (b - p) ** 2 * 0.3,
        (a, b) => (b === p ? '#f0c878' : blend('#b07c40', '#3c2018', (a - x + 12) / 40)),
      );
    }
    for (let i = 0; i < 26; i++) {
      const r = floor(i / 9),
        x = 5 + (i % 9) * 2.1 + r * 2;
      if (x < 22 - r * 2) {
        e.oval(x, 54 - r * 3 + hash(i), 2, 1.8, ['#f0c050', '#f8dc80', '#d8a030'][i % 3], '#7a4a1c');
      }
    }
    e.oval(13, 45, 2.6, 2.4, '#f8dc80', '#7a4a1c');
    e.set(13, 45, '#4c2e14');
    e.box(17, 64, 47, 24, '#343a48');
    e.box(17, 64, 47, 2, '#8a5c38', null);
    e.write(40, 67, 'NOT', '#e8ecf0');
    e.write(40, 77, 'ENOUGH', '#e8ecf0');
    e.light(34, 48, 64, '#ff9a50', 0.22);
  },
  prints(e) {
    e.room(...FORGE, 38);
    e.fill(
      (x, y) => x > 25 && x < 55 && y > 5 && y < 40 && (y > 16 || hypot(x - 40, y - 16) < 15),
      (x, y) => blend((x - 26) % 7 === 0 ? '#3c2018' : '#7c5030', '#120e1c', 0.1 + hash(floor((x - 26) / 7)) * 0.2),
      '#a08c88',
    );
    for (const y of [15, 31]) e.box(26, y, 22, 2, '#5e6678');
    e.oval(50, 25, 2, 2, '#d8a440');
    for (let y = 40; y < H; y++)
      for (let x = 0; x < W; x++) if (sin(x * 0.37 + sin(y * 0.3) * 3) * sin(y * 0.5 + x * 0.11) > 0.8) e.mix(x, y, '#ff5a1c', 0.5);
    e.light(40, 60, 62, '#ff8a40', 0.22);
    // The left foot has a shoe on, and the right one has toes
    [
      [90, 1.5],
      [78, 1.25],
      [67.5, 1.05],
      [58.5, 0.85],
      [51, 0.7],
      [45, 0.55],
    ].forEach(([y, k], i) => {
      const s = i % 2 ? 1 : -1,
        x = 40 + s * 9 * k + sin(i * 1.3) * 3,
        wet = '#a8e0f4',
        dark = '#24506c';
      const sole =
        s < 0
          ? (a, b) =>
              ((a - x) / (3.6 * k)) ** 2 + ((b - y + 2 * k) / (4.2 * k)) ** 2 < 1 ||
              (abs(a - x) < 2.7 * k && b > y + 2.6 * k && b < y + 5.4 * k)
          : (a, b) =>
              ((a - x) / (3.3 * k)) ** 2 + ((b - y + 1 * k) / (2.7 * k)) ** 2 < 1 ||
              ((a - x - 0.3) / (2.3 * k)) ** 2 + ((b - y - 3.2 * k) / (2.5 * k)) ** 2 < 1 ||
              (abs(a - x + k * 0.8) < 1.5 * k && abs(b - y - 1.4 * k) < 2 * k);
      e.fill(sole, (a, b) => blend(wet, dark, 0.2 + clamp((b - y) / 14, 0, 0.4) + dither(a, b) * 0.25), dark);
      if (s > 0)
        for (let t = 0; t < 5; t++) {
          const a = x + (t - 2) * 1.6 * k,
            b = y - 5 * k + abs(t - 1) * 0.5 * k;
          e.set(a, b, wet);
          if (k > 1) e.set(a, b + 1, wet);
          if (k > 1 && !t) e.set(a + 1, b, wet);
        }
    });
  },
  cat(e) {
    e.room(...VAULT, 54);
    e.fill(
      (x, y) => (y > 36 ? abs(x - 39.5) < 28 : hypot(x - 39.5, y - 36) < 28) && y < 55,
      (x, y) => blend('#0c0912', '#3a2c48', y / 70),
      '#a08ca0',
    );
    e.shade(40, 86, 27, 5);
    const L = CAT.map(r => r.replaceAll('g', '1').replaceAll('G', '2'));
    e.put(L, 43, 87, { pal: { 1: '9a98a8', 2: '62607a', v: 'd89098', y: 'c8f048', p: 'e08088' } });
    for (const [a, b, d] of [
      [25, 60, -1],
      [25, 62, -1],
      [48, 60, 1],
      [48, 62, 1],
    ])
      e.line(a, b, a + d * 9, b + (b > 60 ? 2 : -1), '#f4f0f4');
    e.light(36, 60, 56);
  },
  dice(e) {
    e.room(...BONE, 56);
    e.candle(40, 60, 12);
    e.model(f => {
      gambler(f, 19, 27, 1, { rags: ['6a7898', '3a4460'] });
      gambler(f, 61, 29, -1, { rags: ['a8483c', '5c2028'], crack: true });
    });
    // They sit on either side of a coffin lid. The dice have no spots.
    e.shade(40, 84, 38, 5);
    e.fill(
      (x, y) => y > 60 && y < 71 && x > 8 - (y - 60) * 0.5 && x < 71 + (y - 60) * 0.5,
      (x, y) => blend('#a06c44', '#3c2018', y % 4 === 0 ? 0.35 : hash(floor(x / 11) + y) * 0.15),
    );
    e.box(3, 71, 74, 6, '#7a4c30');
    for (const [x, y] of [
      [28, 62],
      [47, 64],
    ]) {
      e.box(x, y, 6, 6, '#fbfaf0');
      e.line(x + 1, y + 1, x + 4, y + 1, '#ffffff');
    }
    // One has just thrown. The other points at him: he does not believe it.
    e.model(f => {
      gamblerArm(
        f,
        [4, 47],
        [6, 63],
        [19, 65],
        [
          [4, -1],
          [4.4, 1],
          [3, 2.6],
        ],
        1,
      );
      gamblerArm(
        f,
        [76, 49],
        [73, 63],
        [58, 54],
        [
          [-8, -1.4],
          [-2.6, 2.4],
          [-0.6, 3],
        ],
        -1,
      );
    });
    for (const x of [7, 69]) e.box(x, 77, 4, 14, '#5c3826');
    for (const [x, d] of [
      [31, -0.12],
      [47, 0.12],
    ])
      e.line(x, 86, x + d * 60, 95, '#8a5c38', 3);
    e.oval(40, 84, 12, 3.6, '#b07c50');
    e.candle(40, 63, 11);
    e.light(40, 54, 56);
    e.glow(40, 50, 16, '#ffb050', 0.6);
  },
  search(e) {
    e.room(...VAULT, 46);
    const drab = [
        ['5c5870', '38344c'],
        ['6c4c5c', '40303e'],
        ['4c5c50', '2c3a34'],
        ['6c5c48', '40342c'],
      ],
      lamp = (x, y, k) => {
        e.fill((a, b) => abs(hypot(a - x, b - y + 2 * k) - 2 * k) < 0.7, '#8c8894', null);
        e.box(x - k - 1, y, 2 * k + 3, 3 * k + 2, '#2c2a3c', '#a89868');
      };
    [
      [9, 60, 0, 0],
      [24, 57, 1, 1],
      [56, 57, 0, 2],
      [71, 60, 1, 3],
    ].forEach(([x, y, w, c]) => {
      e.shade(x, y, 7, 2);
      e.put(w ? WOMAN : MAN, x, y, { k: 1, flip: x > 40, pal: { ...DEAD, C: drab[c][0], D: drab[c][1] } });
      lamp(x + (x > 40 ? 6 : -6), y - 7, 1);
    });
    for (const [x, w, c] of [
      [13, 1, 2],
      [67, 0, 1],
    ]) {
      e.shade(x, 78, 13, 3);
      e.put(w ? WOMAN : MAN, x, 78, { flip: x > 40, pal: { ...DEAD, C: drab[c][0], D: drab[c][1] } });
      lamp(x + (x > 40 ? 8 : -8), 64, 2);
    }
    // The one in front shows with a flat hand how tall she is
    e.shade(40, 92, 15, 3);
    e.put(MAN, 40, 92, { pal: { ...DEAD, C: '6a7088', D: '3c4058', h: 'b8b0a8' } });
    lamp(28, 77, 2);
    e.fill(
      (x, y) => x > 46 && x < 57 && y > 62 && y < 78 && y < 79,
      () => '#66586a',
      null,
    );
    e.fill((x, y) => x > 45 && x < 60 && abs(y - 66 - (x - 45) * 0.35) < 2.6, '#6a7088');
    e.box(58, 70, 9, 3, '#a4b48c');
    e.light(42, 62, 58, '#c8c0ff', 0.22);
  },
  bees(e) {
    e.room(...VAULT, 58);
    e.fill(
      (x, y) => x > 26 && x < 54 && y < 14,
      (x, y) => blend('#c8dcf0', '#5c7090', y / 16),
      '#a08ca0',
    );
    for (let y = 14; y < 60; y++) for (let x = 24 - y / 6; x < 56 + y / 6; x++) e.mix(x, y, '#a8c4e8', 0.16);
    e.shade(64, 80, 13, 3);
    e.put(MONK, 64, 80, { pal: { ...HABIT, x: '8c8a80', V: 'b8b4a4' }, flip: true });
    for (const [x, y] of [
      [13, 76],
      [38, 84],
    ]) {
      e.shade(x, y + 5, 15, 3);
      e.box(x - 12, y + 1, 25, 4, '#7a5438');
      for (let r = 0; r < 6; r++) e.oval(x + 0.5, y - 2 - r * 4, 11.5 - r * r * 0.36, 3.6, r % 2 ? '#c89a50' : '#e0b468');
      e.fill((a, b) => hypot(a - x, (b - y + 2) * 1.2) < 3.4 && b < y + 1, INK, null);
    }
    for (let i = 0; i < 13; i++) {
      const x = 6 + hash(i) * 50,
        y = 34 + hash(i + 30) * 38;
      e.set(x, y, '#f0c050');
      e.set(x + 1, y, '#2a1c14');
      e.set(x, y - 1, '#e8f0f8');
    }
    e.light(38, 54, 62, '#d8d8e8');
  },
  copyist(e) {
    e.room(...VAULT, 70);
    for (let i = 0; i < 9; i++) e.box(3 + i * 8, 8, 7, 14 + ((i * 5) % 4), ['#7a3c34', '#4c5c7c', '#6a7048', '#8a6438'][i % 4]);
    e.box(0, 26, 80, 3, '#7a5438');
    e.put(MONK, 33, 80, { pal: HABIT });
    e.fill(
      (x, y) => y > 58 - (x - 12) * 0.1 && y < 96 && x > 11 && x < 72,
      (x, y) => blend('#8a5c3a', '#3c2018', (x % 12 === 0 ? 0.4 : 0) + (y - 56) / 90),
    );
    e.fill(
      (x, y) => x > 20 && x < 60 && y > 50 - (x - 20) * 0.05 && y < 63,
      (x, y) => (y % 3 === 0 && x > 24 && x < 56 && x % 9 !== 0 ? '#8c8078' : '#f4ecd4'),
    );
    e.box(48, 53, 6, 4, '#f4ecd4', null);
    e.line(48, 57, 54, 57, '#c83a3a');
    e.box(63, 48, 7, 7, '#3c4c78');
    e.line(66, 47, 73, 30, '#f4f4f4', 2);
    e.candle(15, 57, 13);
    e.light(32, 50, 58);
    e.glow(15, 42, 14, '#ffb050', 0.6);
  },
  sandals(e) {
    e.room(...VAULT, 74);
    e.fill(
      (x, y) => x > 47 && x < 76 && y > 20 && y < 76 && (y > 34 || hypot(x - 61.5, y - 34) < 14),
      (x, y) => blend('#7c5030', '#120e1c', 0.1 + hash(floor((x - 47) / 6)) * 0.25),
      '#a08c98',
    );
    e.oval(53, 56, 2, 2, '#c8b080');
    for (const y of [34, 64]) e.box(48, y, 20, 2, '#4a4650', null);
    e.box(52, 40, 19, 12, '#ece2c4');
    e.write(61, 42, 'SHH', '#4a3028');
    for (let r = 0; r < 4; r++) {
      const y = 26 + r * 16;
      for (let i = 0; i < 4; i++) {
        const x = 3 + i * 10;
        for (const q of [0, 4]) {
          e.oval(x + q + 1.5, y - 3, 1.8, 3.6, ['#a87448', '#8a5c38', '#b88a58'][(i + r) % 3]);
          e.set(x + q + 1, y - 4, '#3c2018');
        }
      }
      e.box(0, y, 43, 3, '#6a4630');
    }
    e.box(41, 14, 3, 74, '#6a4630');
    e.candle(48, 88, 8);
    e.light(44, 52, 60);
    e.glow(48, 76, 13, '#ffb050', 0.55);
  },
  snow(e) {
    e.room(...VAULT, 50);
    e.fill(
      (x, y) => x > 27 && x < 53 && y < 16,
      (x, y) => blend('#dce8f8', '#6c84a8', y / 18),
      '#a08ca0',
    );
    for (let y = 16; y < 80; y++) for (let x = 26 - y / 8; x < 54 + y / 8; x++) e.mix(x, y, '#a8c8f0', 0.16);
    [
      [9, 66, 0, '6c4c5c', '40303e'],
      [70, 66, 0, '4c5c50', '2c3a34'],
    ].forEach(([x, y, w, C, D]) => {
      e.shade(x, y, 12, 3);
      e.put(w ? WOMAN : MAN, x, y, { flip: x > 40, pal: { ...DEAD, C, D } });
    });
    e.oval(40, 84, 34, 9, '#dce8f4', '#6c84a8');
    e.oval(40, 72, 13, 12, '#eef4fc', '#7c94b8');
    e.oval(40, 53, 9, 8.5, '#f6faff', '#7c94b8');
    e.shade(64, 92, 12, 3, 0.4);
    e.put(WOMAN, 65, 93, { flip: true, pal: { ...DEAD, C: '6a7088', D: '3c4058' } });
    for (let i = 0; i < 22; i++) e.set(14 + hash(i) * 52, hash(i + 40) * 60, '#f6faff');
    e.light(42, 56, 62, '#c8dcff', 0.2);
  },
  legs(e) {
    e.room(...BONE, 62);
    const o = '#ece2c4',
      O = '#a89a7c',
      bone = (x0, y0, x1, y1) => {
        e.line(x0, y0, x1, y1, INK, 5);
        e.line(x0 + 1, y0, x1 + 1, y1, o, 3);
        e.oval(x1 + 2, y1, 3, 2.4, o);
      };
    e.box(6, 58, 68, 6, '#8a5c3a');
    for (const x of [11, 65]) e.box(x, 64, 5, 24, '#6a4630');
    // One long leg and one short one for each of them, and what belongs together is not together
    for (const [x, top] of [
      [24, 12],
      [54, 30],
    ]) {
      e.box(x - 1, top + 14, 4, 58 - top - 14, O);
      for (let y = top + 17; y < 48; y += 4) e.fill((a, b) => abs(a - x - 0.5) < 7 && b >= y && b < y + 2, o);
      e.oval(x + 1, 55, 8, 4, o);
      e.put(SKULL, x + 1, top + 15, { k: 2, pal: {} });
    }
    for (const [x, l] of [
      [18, 88],
      [29, 72],
      [48, 72],
      [59, 88],
    ])
      bone(x, 57, x, l);
    e.line(17, 32, 11, 52, o, 2);
    e.line(62, 44, 68, 53, o, 2);
    e.light(40, 48, 58);
  },
  candles(e) {
    e.room(...BONE, 78);
    for (let r = 0; r < 4; r++) {
      const y = 15 + r * 17;
      for (let i = 0; i < 7; i++) {
        const x = 6 + i * 11.4 + (r % 2);
        e.oval(x, y - 6, 4.6, 4.8, (r + i) & 1 ? '#d8ccac' : '#ece2c4');
        e.box(x - 2, y - 3, 4, 3, '#c8bc9c', null);
        e.set(x - 2, y - 6, INK);
        e.set(x - 3, y - 6, INK);
        e.set(x + 1, y - 6, INK);
        e.set(x + 2, y - 6, INK);
        e.set(x, y - 4, INK);
      }
      e.box(-1, y, 82, 3, '#5c3e2c');
    }
    e.shade(42, 94, 15, 3);
    e.put(MONK, 42, 94, { pal: { ...HABIT, C: '6c6878', D: '3e3a4c' }, flip: true });
    e.box(50, 73, 17, 9, '#8a5c3a');
    for (let i = 0; i < 5; i++) e.box(52 + i * 3, 67, 2, 6, '#f4ecd4', null);
    e.candle(24, 82, 11);
    e.light(30, 64, 54);
    e.glow(24, 68, 16, '#ffb050', 0.65);
  },
  mason(e) {
    e.room(...BONE, 60);
    e.shade(28, 86, 24, 4);
    e.fill(
      (x, y) => x > 6 && x < 50 && y > 14 && y < 86 && (y > 36 || hypot(x - 28, y - 36) < 22),
      (x, y) => blend('#9c98a4', '#3a3644', clamp((x + y - 40) / 150, 0, 0.5) + hash(x * 7 + y * 31) * 0.1),
    );
    e.write(28, 28, 'BROTHER', '#322c3c');
    e.write(28, 39, 'ANSELM', '#322c3c');
    for (const y of [52, 56]) e.line(14, y, 42, y, '#5c5866');
    e.fill((x, y) => x > 13 && x < 44 && y > 64 && y < 76, '#b0acb8', '#6c6876');
    e.shade(66, 90, 13, 3);
    e.put(MAN, 65, 90, { flip: true, pal: { ...DEAD, A: 'b8a888', B: '7c6c58', C: '8a8078', D: '5a5450', l: '6a4630' } });
    e.line(50, 70, 58, 74, '#c2ccd8', 2);
    e.line(69, 62, 76, 70, '#8a5c38', 2);
    e.box(72, 67, 7, 6, '#8c90a0');
    for (let i = 0; i < 9; i++) e.set(44 + hash(i) * 20, 86 + hash(i + 9) * 7, '#c8c4d0');
    e.candle(5, 90, 9);
    e.light(34, 54, 60);
  },
  walter(e) {
    e.room(...BONE, 50);
    for (const y of [16, 34]) {
      for (let i = 0; i < 7; i++) {
        if (y === 16 && i === 4) continue;
        const x = 6 + i * 11.4;
        e.oval(x, y - 5, 4.4, 4.6, i % 2 ? '#c8bc9c' : '#d8ccac');
        e.set(x - 2, y - 5, INK);
        e.set(x + 1, y - 5, INK);
        e.box(x - 2, y + 1, 5, 2, '#ece2c4', null);
      }
      e.box(-1, y, 82, 2, '#5c3e2c');
    }
    for (const [y, x] of [
      [74, 8],
      [83, 2],
      [92, -2],
    ])
      e.box(x, y, 84 - x * 2, 9, '#7c705e');
    const drab = '#5c5870';
    // She sits, so she is wider below than above
    e.fill(
      (x, y) => y > 50 && y < 86 && abs(x - 40) < 10 + (y - 50) * 0.38,
      (x, y) => blend(drab, '#1c1830', clamp((x - 34) / 34, 0, 0.6) + (x % 7 === 0 ? 0.15 : 0)),
    );
    e.oval(40, 41, 10, 11, '#a0604c');
    e.oval(40, 43, 6.4, 7.6, '#a4b48c');
    for (const x of [36, 42]) e.box(x, 42, 2, 1, INK, null);
    e.line(38, 47, 42, 47, '#4a5a40');
    e.put(SKULL, 40, 77, { k: 2 });
    e.oval(27, 71, 3.4, 4, '#a4b48c');
    e.oval(53, 68, 4, 3.6, '#a4b48c');
    e.box(54, 72, 12, 7, '#f4ecd4');
    e.line(56, 75, 63, 75, '#8c8078');
    e.light(40, 58, 56);
  },
  stampers(e) {
    e.room(...FORGE, 40);
    e.fill(
      (x, y) => ((x - 40) / 39) ** 2 + ((y - 70) / 24) ** 2 < 1,
      (x, y) => blend('#5c6070', '#22202c', (hypot(x - 40, (y - 70) * 1.6) % 9 < 1 ? 0.5 : 0) + dither(x, y) * 0.1),
    );
    e.fill(
      (x, y) => x > 27 && x < 53 && y > 8 && y < 38,
      (x, y) => ['#5c1c14', '#c8401c', '#ff8a28', '#ffd060'][clamp(floor((y - 8) / 8 + dither(x, y)), 0, 3)],
      '#a87c50',
    );
    const suit = [
      ['6a4630', '3c2820'],
      ['5c5870', '38344c'],
      ['6c5c48', '40342c'],
    ];
    [
      [22, 62, 0],
      [58, 62, 1],
      [40, 58, 2],
    ].forEach(([x, y, c]) => {
      e.shade(x, y, 6, 2);
      e.put(MAN, x, y, { k: 1, pal: { ...DEAD, C: suit[c][0], D: suit[c][1] } });
    });
    [
      [12, 88, 1],
      [40, 94, 0],
      [68, 88, 2],
    ].forEach(([x, y, c]) => {
      e.shade(x, y, 13, 3);
      e.put(MAN, x, y - 2, { flip: x > 40, pal: { ...DEAD, C: suit[c][0], D: suit[c][1] } });
      for (const s of [-1, 1]) e.line(x + s * 9, y, x + s * 13, y - 3, '#ffe0a0');
    });
    e.light(40, 52, 62, '#ff9a50', 0.22);
  },
  coats(e) {
    e.room(...FORGE, 84);
    e.box(0, 14, 80, 5, '#7a5438');
    const coat = (x, h, c) => {
      e.box(x - 1, 16, 3, 5, '#c8a868');
      e.fill(
        (a, b) => b > 21 && b < 21 + h && abs(a - x) < h * (0.15 + ((b - 21) / h) * 0.1),
        (a, b) => blend(c, '#1c1030', a === x ? 0.5 : clamp((a - x) / h, 0, 0.4)),
      );
      for (const s of [-1, 1]) e.line(x + s * h * 0.16, 24, x + s * h * 0.27, 21 + h * 0.62, blend(c, '#1c1030', s > 0 ? 0.4 : 0.1), 3);
      e.oval(x + 0.5, 23, h * 0.15, 2.6, '#e8dcc4');
      for (let k = 0; k < 3; k++) e.set(x + 2, 21 + h * (0.3 + k * 0.17), '#f0c050');
    };
    [
      [70, 62],
      [54, 53],
      [39, 44],
      [25, 35],
      [11, 26],
    ].forEach(([x, h], i) => coat(x, h, blend('#b8403c', '#6c3040', i ? 0.15 : 0.3)));
    e.candle(12, 90, 10);
    e.light(20, 50, 66, '#ff9a50', 0.2);
    e.glow(12, 77, 14, '#ffb050', 0.5);
  },
  pails(e) {
    e.room(...FORGE, 88);
    const pail = (x, y, c, k = 1) => {
      e.fill((a, b) => abs(hypot(a - x, (b - y + 9 * k) * 1.1) - 5 * k) < 0.8 && b < y - 9 * k, '#8c90a0', null);
      e.box(x - 5 * k, y - 9 * k, 10 * k + 1, 9 * k, c);
      e.box(x - 6 * k, y - 10 * k, 12 * k + 1, 2 * k, blend(c, '#ffffff', 0.2));
    };
    for (const y of [22, 41]) {
      for (let i = 0; i < 6; i++) pail(7 + i * 13, y, i % 2 ? '#6c7488' : '#5c6478');
      e.box(-1, y, 82, 3, '#6a4630');
    }
    e.box(-1, 78, 82, 5, '#8a5c38');
    for (const x of [25, 55]) pail(x, 78, '#8c96a8', 2);
    e.fill(
      (x, y) => x > 9 && x < 71 && y > 54 && y < 64 + sin(x * 0.5) * 2,
      (x, y) => ((x + 3) % 10 < 2 || y % 6 === 0 ? '#c85a5a' : '#f4ecd4'),
    );
    e.box(32, 67, 17, 10, '#f4ecd4');
    for (const y of [70, 73]) e.line(35, y, 45, y, '#8c8078');
    for (const x of [25, 55]) for (let i = 0; i < 12; i++) e.mix(x + sin(i * 0.8) * 2, 52 - i, '#ffffff', 0.4 - i * 0.03);
    e.light(40, 60, 58, '#ff9a50', 0.2);
  },
  tube(e) {
    e.room(...FORGE, 78);
    for (let i = 0; i < 40; i++) {
      const x = hash(i) * 80,
        y = 76 + hash(i + 50) * 18;
      e.line(x, y, x + 5, y, '#5c90a8');
    }
    e.box(56, 0, 8, 46, '#b07c40');
    for (const y of [10, 32]) e.box(54, y, 12, 4, '#e0b050');
    e.fill(
      (x, y) => {
        const d = hypot(x - 45, y - 44);
        return d > 11 && d < 20 && y >= 44 && x >= 45;
      },
      (x, y) => blend('#d8a040', '#5c3418', clamp((x + y - 90) / 40, 0, 0.7)),
    );
    e.box(38, 55, 9, 9, '#c89040');
    e.fill(
      (x, y) => x > 14 && x < 39 && abs(y - 59.5) < 4 + (39 - x) * 0.55,
      (x, y) => blend('#f0c050', '#6c3c18', clamp((y - 48) / 30, 0, 0.8)),
    );
    e.oval(14, 59.5, 7, 17, '#c89040');
    e.oval(14, 59.5, 4.6, 13, '#1c1014');
    e.oval(14, 60, 3, 4, '#ece2c4');
    e.line(8, 58, 13, 58, INK);
    for (const [x, y] of [
      [4, 44],
      [2, 60],
      [4, 76],
    ])
      e.line(x, y, x - 3, y + (y - 60) * 0.15, '#ffe9a0');
    e.box(20, 14, 28, 14, '#4c5468');
    e.write(34, 17, 'LOWER', '#ece2c4');
    e.light(30, 50, 60, '#a8c8e0', 0.2);
  },
  tuner(e) {
    e.room(...FORGE, 66);
    e.put(MAN, 42, 74, { pal: { ...DEAD, C: '5c4c40', D: '382c28', h: 'b8b0a8' } });
    for (const x of [36, 42]) {
      e.box(x, 39, 5, 4, '#a8d0e0', '#e0b050');
    }
    e.box(0, 68, 80, 28, '#f0e8d4');
    for (let x = 5; x < 80; x += 12) e.line(x, 74, x - 1, 95, '#b8a890', 2);
    const bell = (x, y, k, c) => {
      e.box(x - 1, y - 14 * k, 3, 6 * k, '#6a4630');
      e.fill(
        (a, b) => b > y - 9 * k && b <= y && abs(a - x) < 2.4 * k + ((b - y + 9 * k) / (9 * k)) ** 2 * 2.8 * k,
        (a, b) => blend(c, '#5c3418', clamp((a - x + 3) / (9 * k), 0, 0.65)),
      );
      e.set(x, y + 1, INK);
    };
    for (let i = 0; i < 7; i++) bell(6 + i * 11.4, 78, 0.9, '#f0c050');
    for (let i = 0; i < 6; i++) bell(9 + i * 12.6, 92, 1.1, i === 3 ? '#a8b08c' : '#e0a840');
    e.line(52, 58, 61, 66, '#8a5c38', 2);
    e.oval(62, 67, 3, 2.4, '#c2ccd8');
    e.candle(73, 68, 12);
    e.light(44, 62, 58);
    e.glow(73, 53, 13, '#ffb050', 0.6);
  },
  door(e) {
    e.room(...VAULT, 52);
    e.fill(
      (x, y) => x > 8 && x < 72 && y < 53 && (y > 34 || hypot(x - 40, y - 34) < 32),
      (x, y) => blend('#0c0912', '#3a2c48', y / 80),
      '#a08ca0',
    );
    // The passage goes on at both sides of it
    e.shade(50, 85, 24, 5);
    e.box(29, 14, 44, 72, '#8a5c38');
    e.box(34, 20, 34, 66, '#5c3a28');
    for (let i = 0; i < 4; i++) e.box(35 + i * 8, 21, 8, 64, i % 2 ? '#a06c44' : '#94623c', null);
    for (const y of [30, 70]) e.box(35, y, 26, 3, '#4a4650');
    e.oval(63, 54, 2.4, 2.4, '#f0c050');
    e.box(27, 85, 48, 4, '#6a4630');
    e.shade(17, 92, 13, 3);
    e.put(MAN, 17, 92, { pal: { ...DEAD, C: '4c5c70', D: '2c3648' }, flip: true });
    e.oval(27, 74, 5, 2.4, '#3c2c28');
    e.box(24, 69, 6, 5, '#4c3a34');
    e.light(38, 54, 60);
  },
};

/**
 * The door of a cell over the picture of whoever is in it: stone at the sides, bars with a hatch at the height of the face, and the bones that hold it shut.
 * With `open` only the stone is left. It has holes, unlike the pictures above.
 */
export function cellDoor(open) {
  const e = easel(),
    IRON = '#6c6878',
    bar = (x, y0, y1) => {
      for (let y = y0; y < y1; y++) for (let i = 0; i < 5; i++) e.set(x + i, y, [INK, '#a8a4b4', IRON, '#3c3848', INK][i]);
    },
    band = y => {
      for (let x = 7; x < 73; x++) for (let j = 0; j < 6; j++) e.set(x, y + j, [INK, '#a8a4b4', IRON, IRON, '#3c3848', INK][j]);
      for (const x of [12, 27, 57, 72]) e.set(x - 1, y + 2, '#d8d4e0');
    },
    bone = (x0, y0, x1, y1) => {
      const n = hypot(x1 - x0, y1 - y0),
        p = (x1 - x0) / n,
        q = (y1 - y0) / n,
        across = (x, y) => (y - y0) * p - (x - x0) * q,
        end = (x, y) => min((x - x0) * p + (y - y0) * q, n - (x - x0) * p - (y - y0) * q);
      e.fill(
        (x, y) => {
          const s = abs(across(x, y)),
            l = end(x, y);
          return (l > 0 && s < 2.6) || hypot(l - 1.5, s - 2.8) < 3.4;
        },
        (x, y) => {
          const s = across(x, y);
          return s < -2 ? '#f6f2e6' : s < 1 ? '#ece2c4' : s < 2.6 ? '#c4b694' : '#a89a7c';
        },
      );
    };
  e.B.fill(null);
  if (!open) {
    for (const x of [10, 25, 55, 69]) bar(x, 0, H);
    bar(40, 0, 20);
    bar(40, 72, H);
    band(16);
    band(70);
  }
  for (const x0 of [0, 72])
    for (let y = 0; y < H; y++)
      for (let x = x0; x < x0 + 8; x++) {
        const k = (y + (x0 ? 7 : 0)) % 16;
        e.set(
          x,
          y,
          x === (x0 ? 72 : 7)
            ? INK
            : blend('#8a7c68', k === 0 ? '#120e1c' : '#fff0c8', k === 0 ? 0.7 : k === 1 ? 0.25 : hash(x * 3 + y * 71) * 0.1),
        );
      }
  if (!open) {
    bone(3, 79, 76, 90);
    bone(4, 12, 77, 5);
  }
  return e.B;
}
/**
 * The iron door of a strongroom, seen from the room before it, with space at the left for whoever stands there. The picture is painted in two parts, with
 * whoever is locked in between them: the wall and what lies behind the doorway, and with `leaf` the shut door, whose hatch is a hole.
 */
function strongDoor(leaf) {
  const e = easel(),
    IRON = '#5e5a6c',
    [x0, x1, top, low] = [31, 73, 12, 83],
    within = (x, y) => x >= x0 && x < x1 && y >= top && y < low;
  if (leaf) {
    e.B.fill(null);
    e.box(x0, top, x1 - x0, low - top, IRON);
    for (const y of [15, 52, 74]) {
      e.box(x0, y, x1 - x0, 6, '#777286');
      for (let x = x0 + 4; x < x1; x += 7) {
        e.set(x, y + 2, '#c8c4d4');
        e.set(x + 1, y + 3, '#2c2836');
      }
    }
    // Hinges at the left, and the lock at the right
    for (const y of [16, 75]) e.box(x0 - 3, y, 5, 4, '#8a8698');
    e.box(62, 58, 9, 12, '#d0a040');
    e.oval(66.5, 62.5, 1.6, 1.6, INK, null);
    e.line(66, 63, 66, 66, INK);
    e.box(38, 27, 28, 24, '#777286');
    for (let y = 30; y < 48; y++)
      for (let x = 41; x < 63; x++) {
        const k = (x - 41) % 7;
        e.B[y * W + x] = k === 5 ? '#a8a4b4' : k === 6 ? '#3c3848' : null;
      }
    return e.B;
  }
  e.room(...VAULT, 82);
  // The frame of cut stone
  e.fill(
    (x, y) => x >= x0 - 6 && x < x1 + 6 && y >= top - 7 && y < low,
    (x, y) => blend('#a08ca0', '#1c1034', (x > x1 ? 0.35 : 0) + ((y + 3) % 14 === 0 ? 0.4 : 0)),
  );
  // The strongroom behind it
  e.fill(within, (x, y) =>
    y > 70
      ? blend('#5c4c5c', '#120e1c', (y - 70) % 5 === 0 ? 0.5 : 0.15)
      : blend('#4c3e50', '#120e1c', y % 9 === 0 || (x + (floor(y / 9) % 2) * 7) % 14 === 0 ? 0.6 : 0.2),
  );
  const cask = (x, y) => {
    e.oval(x, y, 5.5, 5.5, '#8a5a34');
    e.oval(x, y, 3.4, 3.4, '#a87444', '#5c2c24');
  };
  cask(37, 67);
  cask(37, 55);
  e.box(62, 63, 11, 10, '#8e6238');
  e.line(62, 68, 72, 68, '#5c3a20');
  e.box(63, 54, 9, 8, '#a4764a');
  e.candle(67, 54, 5);
  e.box(54, 76, 17, 6, '#7a5034');
  for (let i = 0; i < 26; i++) e.set(55 + hash(i) * 15, 75 - hash(i + 40) * 3, i % 3 ? '#f0c050' : '#fff0a0');
  e.light(56, 54, 66);
  e.glow(67, 46, 12, '#ffb050', 0.5);
  return e.B;
}
/** Draws one part of it: see strongDoor. */
export function strongroom(x, y, leaf) {
  g.drawImage((painted[leaf ? 'strong leaf' : 'strong'] ||= onCanvas(strongDoor(leaf))), x, y, W, H);
}
export const hasScene = id => Object.hasOwn(PAINT, id);
const painted = {};
/** The colours of one picture, row by row. */
export function paint(id) {
  const e = easel();
  PAINT[id](e);
  return e.B;
}
const onCanvas = B => {
  const c = canvas(W, H),
    q = c.getContext('2d');
  B.forEach((col, i) => {
    if (!col) return;
    q.fillStyle = col;
    q.fillRect(i % W, floor(i / W), 1, 1);
  });
  return c;
};
/** Draws the door of a cell over a face that is already there. */
export function behindBars(x, y, open) {
  g.drawImage((painted[open ? 'cell open' : 'cell'] ||= onCanvas(cellDoor(open))), x, y, W, H);
}
/** The picture of an event, in the same frame as the faces of people. */
export function scenery(id, x, y) {
  const c = (painted[id] ||= onCanvas(paint(id)));
  panel(x - 2, y - 2, W + 4, H + 4, '#a88654', '#0a080e');
  g.drawImage(c, x, y, W, H);
}
