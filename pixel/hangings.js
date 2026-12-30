// What is on the walls of the rooms in themes.js. The halls and the fights show the same pictures. No drawing: a picture is a function of a point.

const { abs, cos, floor, hypot, max, min, sin, sqrt, atan2 } = Math;
const CLOTH = { red: '8a2430', blue: '2c4474', green: '35603c', black: '2c2836', white: 'b8b0a8', gold: 'a87a2c' };
/** What is sewn on the cloths, thirteen wide. `#` is thread and `o` is thread in the shade. */
const SIGN = {
  bell: '......#......|.....###.....|....####o....|...#####oo...|...#####oo...|...#####oo...|...#####oo...|..######ooo..|..######ooo..|.########ooo.|.............|.....##o.....|......#......',
  flame:
    '......#......|.....##......|.....###.....|....####.....|....#####.#..|..#.#####.##.|..##########.|.#####o#####.|.####ooo####.|.####ooo####.|..###ooo###..|...##ooo##...|.....ooo.....',
  tear: '......#......|......#......|.....###.....|.....###.....|....####o....|....####o....|...#####oo...|..######ooo..|..######ooo..|..######ooo..|..######ooo..|...#####oo...|....###oo....',
  key: '....#####....|...##...oo...|...#.....o...|...##...oo...|....#####....|......#......|......#......|......#......|......#......|......####...|......#......|......####...|......#......',
  urn: '....#####....|.....###.....|......#......|....#####....|..#######oo..|.########ooo.|.########ooo.|.########ooo.|..#######oo..|...#####oo...|....###oo....|.....###.....|....#####....',
  candle:
    '......#......|.....##......|.....###.....|......#......|.....ooo.....|....####o....|....####o....|....####o....|....####o....|....####o....|....####o....|..#########..|...#######...',
  tree: '.....###.....|...###o###...|..##o######..|.####o###o##.|.##o#####o##.|.######o####.|..###o#####..|...###o###...|......#......|......#......|......#......|.....###.....|...##.#.##...',
  note: '.....#######.|.....#######.|.....#.....#.|.....#.....#.|.....#.....#.|.....#.....#.|.....#.....#.|.....#.....#.|..####..####.|.#####.#####.|.####o.####o.|..##o...##o..|.............',
  quill:
    '..........##.|........####.|.......####o.|......####o..|.....####oo..|....####oo...|....###oo....|...###oo.....|...##oo......|...#o........|..#..........|.#...........|#.#.#.#.#.#..',
  cup: '..#########..|..#######oo..|..#######oo..|..#######oo..|...#####oo...|....###oo....|.....###.....|......#......|......#......|.....###.....|......#......|....#####....|...#######...',
  sun: '......#......|..#...#...#..|...#.....#...|.....###.....|....####o....|...######o...|##.######o.##|...######o...|....####o....|.....###.....|...#.....#...|..#...#...#..|......#......',
  scales:
    '......#......|.############|.#....#....#.|###...#...###|#.#...#...#.#|#.#...#...#.#|#####.#.#####|.###..#..ooo.|......#......|......#......|......#......|....#####....|...#######...',
  hand: '.....#.#.....|...#.#.#.....|...#.#.#.#...|...#.#.#.#...|...#.#.#.#...|...#######...|.#.######o...|.########o...|..#######o...|...#####oo...|....###oo....|....###oo....|....###oo....',
  skull:
    '...#######...|..#########..|.##########o.|.##########o.|.#..####..#o.|.#...##...#o.|.#...##...#o.|.#####.####o.|..####.###o..|...#######...|...#.#.#.#...|...#.#.#.#...|.............',
  crown:
    '......#......|......#......|.#...###...#.|.#...###...#.|.##.#####.##.|.##.#####.##.|.###########.|.###########.|.##########o.|.oooooooooooo|.###########.|.#o##o##o##o.|.###########.',
  hammer:
    '..#########..|.##########o.|.##########o.|.##########o.|..####o####..|.....##o.....|.....##o.....|.....##o.....|.....##o.....|.....##o.....|.....##o.....|.....##o.....|.....##o.....',
  shield:
    '.###########.|.#####o#####.|.#####o#####.|.#####o#####.|.#####o#####.|.ooooooooooo.|.#####o#####.|.#####o#####.|..####o####..|..####o####..|...###o###...|....##o##....|......o......',
};
for (const k in SIGN) SIGN[k] = SIGN[k].split('|');
/** A cloth on a rod. The end of it, its border and its pattern go by its colour. */
function cloth(sign, colour) {
  const kinds = Object.keys(CLOTH).indexOf(colour),
    c = CLOTH[colour],
    thread = colour === 'white' || colour === 'gold' ? '6e2430' : 'd0a040';
  return (u, v) => {
    const q = abs(u);
    if (v >= 82 && v < 85 && q < 20) return [q > 17 ? 'd0a040' : '7a5034', v >= 84 ? 1.25 : 0.8];
    const wide = [15, 17, 15, 13, 17, 15][kinds],
      end = [17 + q * 0.6, 20, 26 - q * 0.6, 18 + (floor((u + 40) / 5) % 2) * 3, 20 + 3 * cos(u * 0.55), 15 + (q > 7 ? 0 : (7 - q) * 1.4)][
        kinds
      ];
    if (q >= wide || v < end || v >= 82) return null;
    const fold = 0.82 + 0.2 * sin(u * 0.75) - (v > 78 ? 0.14 : 0),
      x = floor((u + 11.7) / 1.8),
      y = floor((62 - v) / 1.8),
      s = SIGN[sign][y]?.[x];
    if (s === '#' || s === 'o') return [thread, fold * (s === 'o' ? 0.82 : 1.15)];
    if (q > wide - 2.5 || v < end + 2.5 || (v > 71 && v < 73.5) || (v > 31 && v < 32.5)) return [thread, fold * 0.95];
    const spot = [0, (u + v) % 10 < 1.2 || (u - v + 200) % 10 < 1.2, v % 9 < 1.5, 0, q > wide - 6 && q < wide - 4.5, (u + 50) % 7 < 1][
      kinds
    ];
    return [c, fold * (spot ? 0.72 : 1)];
  };
}
const round = (x, y, r) => sqrt(max(0, 1 - (x * x + y * y) / (r * r)));
/** The width of a thing at each height of it, as [height, half of its width]. */
const outline = (P, y) => {
  if (y < P[0][0]) return 0;
  for (let i = 1; i < P.length; i++)
    if (y < P[i][0]) return P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * (y - P[i - 1][0])) / (P[i][0] - P[i - 1][0]);
  return 0;
};
const URN = [
    [0, 3],
    [1, 3],
    [2, 2],
    [6, 5.4],
    [10, 5],
    [12, 2.4],
    [13, 3.6],
    [14.5, 3.6],
  ],
  JAR = [
    [0, 3.6],
    [1, 4.2],
    [8, 4.2],
    [9.5, 2.8],
    [11, 2.8],
    [11.1, 3.4],
    [12.5, 3.4],
  ],
  BELL = [
    [0, 6],
    [1.5, 5.6],
    [3, 4.4],
    [8, 3.4],
    [10, 2.2],
    [11, 1],
    [14, 1],
  ];
const turned = (P, x, y, c) => {
  const w = outline(P, y);
  return abs(x) < w ? [c, 0.62 + 0.55 * sqrt(1 - (x / w) ** 2) - (x / w) * 0.18] : null;
};
/** A recess with shelves. `f` is given the row, a point on the row from the middle and up from its board, and says what is there. `high` is the height of a row. */
const recess = (rows, high, f, { w = 26, low = 12, trim = '8e8794', board = '8a5c38', back = '4a4450' } = {}) => {
  const top = low + rows * high;
  return (u, v) => {
    const q = abs(u);
    if (q >= w + 3 || v < low - 3 || v >= top + 3) return null;
    if (q >= w || v < low || v >= top)
      return [trim, (v < low - 2 || (v >= top && v < top + 1) ? 0.6 : v >= top + 2 ? 1.25 : 1) * (v % 13 < 0.6 && q >= w ? 0.6 : 1)];
    const row = floor((v - low) / high),
      y = v - low - row * high;
    if (y < 2 && (row || board !== trim)) return [board, y > 1.4 ? 1.25 : 0.75, 0.03];
    const hit = f(row, u, y - 2);
    return hit ? [hit[0], hit[1] ?? 1, hit[2] ?? 0.1, hit[3]] : [back, 0.55 - (0.25 * y) / high, 0.2];
  };
};
/** Splits a row into cells `w` wide, as [place in the cell from its middle, number of the cell]. */
const cells = (u, w) => {
  const n = floor((u + w * 20) / w);
  return [u + w * 20 - n * w - w / 2, n];
};
const some = (row, n, m) => (row * 7 + n * 5 + ((row * n) % 3)) % m;
/** Pegs on a board, and what hangs from them. `f` is given the place under a peg, across and down. */
const pegs = (w, f) => (u, v) => {
  if (abs(u) >= 29 || v >= 82) return null;
  const [x, n] = cells(u, w),
    hit = abs(u) < 27 && f(x, 76 - v, n);
  if (hit) return hit;
  if (v < 74) return null;
  return abs(x) < 1.2 && v < 79 ? ['c09058', 1.1] : ['7a5034', v > 81 ? 1.3 : v < 75 ? 0.5 : 0.95];
};
/** The letters of the notice, five wide or less and seven high. */
const LETTERS = {
  N: '#...#|##..#|#.#.#|#..##|#...#|#...#|#...#',
  O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.',
  T: '#####|..#..|..#..|..#..|..#..|..#..|..#..',
  A: '.###.|#...#|#...#|#####|#...#|#...#|#...#',
  L: '#....|#....|#....|#....|#....|#....|#####',
  K: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#',
  I: '###|.#.|.#.|.#.|.#.|.#.|###',
  G: '.####|#....|#....|#..##|#...#|#...#|.####',
};
const written = s => [0, 1, 2, 3, 4, 5, 6].map(y => [...s].map(c => LETTERS[c].split('|')[y]).join('.'));
const NOTICE = [written('NO'), written('TALKING')];
/** The height of the middle of the notice. */
export const NOTICE_AT = 52;
/** The tools for working on bones, each as large as the board allows: a saw in its bow and a mallet, and under them pincers, a chisel and a cleaver. */
const boneTool = (u, v) => {
  const steel = m => ['aeacbc', m],
    wood = m => ['c08a50', m],
    inBox = (a, b, c, d) => u >= a && u < b && v >= c && v < d;
  // The saw. Its teeth point down.
  if (inBox(-24, 0, 64 + (floor(u + 40) % 2) * 1.2, 68)) return steel(v > 67 ? 1.3 : 1);
  if (inBox(-24, 0, 76, 78.5) || inBox(-24, -21.8, 67, 78) || inBox(-2.2, 0, 67, 78)) return ['7a7688', v > 77.5 ? 1.35 : 1];
  if (inBox(0, 7.5, 65, 76) && !inBox(2.2, 5.2, 68, 73)) return wood(v > 75 ? 1.25 : u > 6.5 ? 0.75 : 1);
  // The mallet.
  if (inBox(11, 25, 67, 78)) return wood(v > 77 ? 1.3 : v < 68 ? 0.7 : u < 12.5 || u >= 23.5 ? 0.8 : 1);
  if (inBox(16.6, 19.6, 40, 67)) return wood(u < 17.4 ? 1.2 : 0.85);
  // The pincers: two jaws that meet over the rivet, and two long handles.
  const x = abs(u + 17.5),
    ring = hypot(x, (v - 54.5) * 1.05);
  if (ring < 5.4 && ring > 2.7 && !(x < 0.5 && v > 55)) return steel(u < -17.5 ? 1.2 : 0.85);
  if (hypot(x, v - 49) < 2.2) return ['7a7688', x < 0.8 ? 1.5 : 1];
  if (v >= 38 && v < 49 && abs(x - 1.2 - (49 - v) * 0.32) < 1.1) return steel(u < -17.5 ? 1.15 : 0.8);
  // The chisel.
  if (inBox(-8.2, -4.2, 51, 60)) return wood(v > 58.8 ? 1.3 : u < -7 ? 1.15 : 0.85);
  if (inBox(-7.4, -5, 43, 51) || (v >= 38 && v < 43 && abs(u + 6.2) < 2.6)) return steel(v < 39.2 ? 1.4 : u < -6.2 ? 1.1 : 0.85);
  // The cleaver, with a hole in the corner of its blade.
  if (inBox(3, 5.8, 52, 60)) return wood(u < 4 ? 1.2 : 0.85);
  if (inBox(2, 11, 38, 52) && hypot(u - 9, v - 40.4) > 0.9) return steel(u > 9.8 ? 1.4 : 0.95);
  return null;
};
const PAINT = {
  bonetools: (u, v) => {
    const q = abs(u);
    if (q >= 29 || v < 34 || v >= 82) return null;
    if (q >= 27.5 || v < 35.5 || v >= 80.5) return ['6a4430', v >= 81 || u < -28 ? 1.3 : 0.85];
    const t = boneTool(u, v);
    if (t) return t;
    // The shadow of each tool on the board makes its outline clear.
    if (boneTool(u - 1, v + 1) || boneTool(u - 0.5, v) || boneTool(u + 0.5, v) || boneTool(u, v - 0.5)) return ['20141a', 1];
    return ['6a4430', (v - 35) % 11 < 0.8 ? 0.4 : 0.62 + 0.06 * sin(u * 0.5 + floor((v - 35) / 11) * 2)];
  },
  // A large mirror in a frame of gilded wood, with a round top. Something pale stands in it that is not in the room.
  glass: (u, v) => {
    const q = abs(u),
      top = 74 - (q * q) / 34,
      d = min(24 - q, v - 14, top - v);
    if (d < 0) return null;
    if (d < 3.4) return ['b8893a', d < 1 ? 0.6 : d > 2.6 ? 0.55 : 1.05 + 0.25 * sin((u + v) * 0.9)];
    const y = v - 48,
      head = hypot(u / 5.4, y / 6.6) < 1,
      body = y < -5 && y > -31 && q < min(11, 4 + (-5 - y) * 1.1);
    if (head && ((abs(q - 2.3) < 1.3 && abs(y - 0.6) < 1.5) || (q < 2.6 && y < -3 && y > -4.6))) return ['1c2430', 0.7];
    if (head) return ['a8bcb0', 0.85];
    if (body) return ['6c8480', 0.72 + 0.12 * sin(u * 0.9)];
    const shine = (u * 0.9 + v + 200) % 38;
    return ['7c98a8', shine < 5 ? 1.35 : shine < 7 ? 0.8 : 0.62 + (v - 14) * 0.004];
  },
  notice: (u, v) => {
    const q = abs(u),
      y = v - NOTICE_AT,
      d = abs(y);
    if (q >= 30 || d >= 15) return null;
    if (q >= 28 || d >= 13) return ['7a5034', y > 13.8 || u < -28.8 ? 1.4 : 0.9];
    if (hypot(q - 26, d - 11) < 0.8) return ['4a4450', 0.8];
    const k = 1.36,
      L = NOTICE[y > 0 ? 0 : 1],
      row = floor(((y > 0 ? 11 : -1.4) - y) / k),
      wide = L[0].length,
      hit = L[row]?.[floor(u / k + wide / 2)] === '#';
    return hit ? ['7a1820', 0.8] : ['e2d6b0', 1.05 - q * 0.003];
  },
  candles: recess(3, 20, (row, u, y) => {
    const [x, n] = cells(u, 7),
      h = 5 + some(row, n, 4) * 2;
    if (abs(x) < 1.8 && y < h) return ['efe2ba', x > 0.8 ? 0.72 : 1];
    if (some(row, n, 5) && abs(x) < 1.3 - (y - h) * 0.25 && y >= h && y < h + 4.5) return [y < h + 2 ? 'fff0a0' : 'ffb03a', 1, 0.1, 1];
  }),
  urns: recess(3, 21, (row, u, y) => {
    const [x, n] = cells(u, 13);
    return turned(URN, x, y, ['a85a3c', '5c7a80', 'b07a38', '8c8494'][some(row, n, 4)]);
  }),
  jars: recess(3, 19, (row, u, y) => {
    const [x, n] = cells(u, 10.4),
      t = turned(JAR, x, y, ['6c8c7c', 'a85a3c', '8a7ca0', 'b8a878', '7a4a4a'][some(row, n, 5)]);
    return t && y > 3 && y < 6.5 && abs(x) < 3 ? ['e2d6b0', t[1]] : t;
  }),
  books: recess(3, 21, (row, u, y) => {
    const a = (u + 60) % 5,
      n = floor((u + 60) / 5),
      h = 12 + some(row, n, 4) * 1.4;
    if (some(row, n, 9) === 0 || y > h) return null;
    return [
      ['8a3c3c', '3c5a7a', '5a7a4a', '8a6a3a', '5c4a6c'][some(row, n + 2, 5)],
      a < 0.6 ? 0.45 : (y > 3 && y < 4) || (y > h - 4 && y < h - 3) ? 1.6 : a > 4 ? 0.75 : 1,
    ];
  }),
  scrolls: recess(1, 62, (row, u, y) => {
    const r = floor((y + 2) / 8.6),
      [x, n] = cells(u + (r % 2) * 4.4, 8.8),
      d = hypot(x, y + 2 - r * 8.6 - 4.3);
    if (d > 4.2) return ['7a5034', d > 5 ? 1.1 : 0.75, 0.02];
    if (some(r, n, 7) === 0 || d > 3.6) return null;
    return d < 0.8 ? ['4a3a2c', 1, 0.05] : ['dccfa4', d < 1.6 ? 1.05 : d < 2.1 ? 0.62 : d < 3 ? 1 : some(r, n, 4) ? 0.7 : 0.9, 0.05];
  }),
  skulls: recess(3, 20, (row, u, y) => {
    const [x] = cells(u, 13),
      a = abs(x);
    if (hypot(a - 2.4, y - 6.6) < 1.7 || (a < 0.9 && y > 3.6 && y < 5.4))
      return hypot(x / 5.6, (y - 8) / 5) < 1 ? ['1a1420', 1, 0.14] : null;
    if (hypot(x / 5.6, (y - 8) / 5.4) < 1) return ['d8ccaa', 0.45 + 0.65 * round(x + 1.5, y - 9.5, 8.5)];
    if (a < 3.4 && y < 5) return ['d8ccaa', y < 2 && floor(x + 10) % 2 ? 0.45 : 0.85];
  }),
  // The bones of hands on each shelf, with long bones laid between them.
  hands: recess(3, 21, (row, u, y) => {
    const [x, n] = cells(u, 17);
    if (some(row, n, 3) === 2) {
      const d = hypot(((x + 20) % 5) - 2.5, (y % 4.6) - 2.3);
      return y < 13.6 && d < 2.2 ? ['d8ccaa', d < 0.8 ? 0.45 : 0.95] : null;
    }
    if (y < 5 && abs(x) < 3.4 - y * 0.1) return ['d8ccaa', floor(x + 10) % 2 ? 0.6 : 0.95];
    const f = floor((x + 6) / 2.6),
      a = x + 6 - f * 2.6,
      h = [9.5, 14, 15.5, 14.5, 12][f];
    if (h && y >= 5 && y < h && a > 0.4 && a < 2) return ['d8ccaa', y % 3.4 < 0.7 ? 0.45 : 1.05];
  }),
  safes: recess(
    3,
    20,
    (row, u, y) => {
      const [x, n] = cells(u, 17.3),
        a = abs(x);
      if (a > 7.6 || y > 16.4 || y < 0.4) return null;
      if (a > 6.6 || y > 15.4 || y < 1.4) return ['8e8798', y > 15.4 ? 1.3 : 0.9, 0.02];
      if (hypot(x - 3, y - 8) < 1.8) return ['d0a040', hypot(x - 3, y - 7.4) < 0.7 ? 0.3 : 1.1, 0.02];
      return ['5c5468', (x + 6 < 1.4 && y % 9 < 3 ? 1.5 : 1) * (some(row, n, 4) ? 1 : 0.85), 0.03];
    },
    { board: '8e8794' },
  ),
  bells: recess(2, 30, (row, u, y) => {
    const [x, n] = cells(u, 17.3),
      s = 1 + some(row, n, 3) * 0.17,
      Y = (27 - y) / s;
    return abs(x) < 0.7 && y > 27 - 1 ? ['5c5468', 1] : y > 4 && turned(BELL.map(([h, w]) => [16 - h, w]).reverse(), x / s, Y, 'b07a38');
  }),
  bars: recess(3, 20, (row, u, y) => {
    const r = floor(y / 4.4),
      [x] = cells(u + (r % 2) * 5, 10),
      b = y - r * 4.4;
    if (r > 2 || abs(u) > 24 - r * 3) return null;
    return abs(x) < 4.4 && b < 3.8 ? ['c08a44', b > 2.8 ? 1.35 : abs(x) > 3.6 ? 0.65 : 0.9] : null;
  }),
  basin: (u, v) => {
    // Water runs out of a mouth of stone into a basin.
    const q = abs(u),
      top = 34 + 26 * sqrt(max(0, 1 - (q / 20) ** 2));
    if (v >= 12 && v < 30 && q < 24 - (30 - v) * 0.35) {
      if (v > 26.5) return ['8e8794', v > 29 ? 1.35 : 1];
      return ['8e8794', 0.62 + 0.4 * sqrt(1 - (u / 25) ** 2)];
    }
    if (q >= 23 || v < 30 || v >= 64) return null;
    if (q >= 20 || v >= top) return v < top + 4 ? ['8e8794', v > top + 3 ? 1.2 : 0.95] : null;
    if (v < 33) return ['4a7890', 0.8 + 0.4 * max(0, sin(u * 0.9 + v)), 0.05];
    if (hypot(u, v - 50) < 5) return ['8e8794', hypot(u, v - 48.5) < 1.6 ? 0.3 : 0.6 + 0.5 * round(u + 1, v - 52, 7), 0.06];
    if (q < 1.4 && v < 49) return ['7ab0c0', 0.9 + 0.3 * sin(v * 1.3 + u), 0.08];
    return ['4a4450', 0.6, 0.18];
  },
  oven: (u, v) => {
    // The mouth of a furnace for the dead: an iron door that is not quite shut, in an arch of brick.
    const q = abs(u),
      arch = r => 34 + r * sqrt(max(0, 1 - (q / r) ** 2));
    if (q >= 28 || v < 8 || v >= arch(28)) return null;
    if (q >= 20 || v < 14 || v >= arch(20)) {
      const t = v < 34 ? v : atan2(v - 34, u) * 24;
      return ['7e4c42', ((t % 8) + 8) % 8 < 0.8 ? 0.45 : 1.05];
    }
    if (q >= 18.4 || v < 16 || v >= arch(18.4)) return [v < 24 ? 'ffb03a' : 'e06024', 0.95, 0.06, 1];
    if (abs(v - 28) < 1.6 && q < 9) return ['ffb03a', floor(u + 20) % 3 ? 1 : 0.35, 0.05, 1];
    if (hypot(q - 14, v - 38) < 1.4 || hypot(q - 14, v - 20) < 1.4) return ['8e8798', 1.4, 0.02];
    if (abs(v - 38) < 1.6 || abs(v - 20) < 1.6) return ['5c5468', 0.7, 0.02];
    return ['5c5468', 0.95 + 0.1 * sin(v), 0.03];
  },
  furnace: (u, v) => {
    const q = abs(u),
      arch = r => 28 + r * sqrt(max(0, 1 - (q / r) ** 2));
    if (q >= 27 || v < 6 || v >= arch(27)) return null;
    if (q >= 21 || v < 10 || v >= arch(21)) return ['6a5c60', (v < 28 ? v : atan2(v - 28, u) * 24 + 90) % 9 < 1 ? 0.5 : 1];
    if ((u + 24) % 8 < 1.8 || abs(v - 26) < 1.4) return ['2c1a1c', 1, 0.05];
    const h = (v - 10) / 38 + q / 60 + sin(u * 0.9) * 0.07 + sin(v * 1.7 + u) * 0.05;
    return [h < 0.22 ? 'fff0a0' : h < 0.45 ? 'ffb03a' : h < 0.72 ? 'f0641e' : '8a2a1c', 1, 0.2, 1];
  },
  saint: (u, v) => {
    // Somebody holy with a book, painted on plaster that has begun to fall off.
    const q = abs(u),
      top = 62 + 20 * sqrt(max(0, 1 - (q / 20) ** 2));
    if (q >= 22 || v < 12 || v >= top + 3) return null;
    if (q >= 19 || v < 15 || v >= top) return ['c09a48', v < 13 || q >= 21 ? 0.7 : 1.05];
    if (sin(u * 0.7 + 3) + sin(v * 0.31 + u * 0.22) + sin(v * 0.83) > 2.05) return ['8a8290', 0.8];
    const face = hypot(u, (v - 61) * 0.85);
    if (face < 4) return ['d8a880', u > 1.5 ? 0.85 : 1.05];
    if (face < 5.4) return ['5a3a2c', 1];
    const halo = hypot(u, v - 62);
    if (halo < 10.5) return ['e0b04a', halo > 9 ? 0.75 : 1.1];
    if (abs(u - 3) < 5 && v > 36 && v < 45) return [abs(u - 3) < 0.6 ? '5a3a2c' : 'ece0c0', 1];
    if (hypot(q - 7.5, v - 40) < 2.4) return ['d8a880', 1];
    const robe = 6 + (57 - v) * 0.17 + (v > 38 && v < 52 ? 2.5 : 0);
    if (v < 57 && q < robe) return [q < 3 ? 'b0483c' : '3c5488', (0.85 + 0.2 * sin(u * 1.3 + v * 0.05)) * (q > robe - 1.2 ? 0.7 : 1)];
    return ['8c7a9c', 0.8 + 0.1 * sin(v * 0.4)];
  },
  slab: (u, v) => {
    const q = abs(u);
    if (q >= 17 || v < 14 || v >= 76) return null;
    if (q >= 14 || v < 17 || v >= 73) return ['8a8492', v >= 75 ? 1.35 : v < 15 ? 0.6 : 1.1];
    if ((q < 1.8 && v > 40 && v < 68) || (abs(v - 58) < 1.8 && q < 8)) return ['7e7884', 0.5];
    if (v < 36 && v > 20 && v % 4 < 1.3 && q < 10 && (floor(u + 30) * 7 + floor(v / 4) * 5) % 6) return ['7e7884', 0.55];
    return ['7e7884', 0.95];
  },
  names: (u, v) => {
    // Tablets with rows of names.
    if (abs(u) >= 28 || v < 14 || v >= 80) return null;
    const [x, n] = cells(u, 18.6),
      y = (v - 14) % 33,
      r = floor((v - 14) / 33);
    if (abs(x) > 8.2 || y > 31) return null;
    if (abs(x) > 7.2 || y < 1 || y > 30) return ['b8ae98', y > 30 ? 1.25 : 0.7];
    const k = floor((y - 2) / 3.4);
    return [
      'a89c84',
      y > 2 && y < 29 && (y - 2) % 3.4 < 1.4 && abs(x) < 4.5 + some(k, n + r, 3) && (floor(x + 20) * 5 + k * 3 + n) % 7 ? 0.5 : 1,
    ];
  },
  ribs: (u, v) => {
    const [x] = cells(u, 21),
      a = abs(x);
    if (v >= 84 && v < 90) return ['a89c84', v > 88.5 ? 1.25 : 0.85];
    if (v >= 84 || a >= 6) return null;
    return ['d8ccaa', (0.5 + 0.55 * sqrt(1 - (x / 6) ** 2)) * (v % 12 < 1.6 ? 0.6 : 1)];
  },
  bonecross: (u, v) => {
    if (!((abs(u) < 7 && v > 14 && v < 80) || (abs(v - 57) < 7 && abs(u) < 22))) return null;
    const up = abs(v - 57) >= 7,
      x = up ? u : cells(u, 13)[0],
      y = up ? (v - 11) % 13 : v - 51,
      a = abs(x);
    if (hypot(a - 2.4, y - 5.6) < 1.6 || (a < 0.8 && y > 2.6 && y < 4.4)) return ['1a1420', 1, 0.06];
    if (hypot(x / 5.6, (y - 7) / 5) < 1 || (a < 3.4 && y < 5 && y > 0.4))
      return ['d8ccaa', 0.45 + 0.62 * round(x + 1.5, y - 8.5, 8.5), 0.02];
    return ['3a3038', 1, 0.12];
  },
  robes: pegs(18, (x, d, n) => {
    const w = d < 3 ? 1.5 : d < 9 ? 1.5 + (d - 3) * 0.95 : 7 + (d - 9) * 0.02,
      long = 44 + some(1, n, 3) * 5;
    if (d < 0 || d > long || abs(x) > w) return null;
    const c = ['7a3040', '4a5c80', 'c8bca8', '5a6a48', '6a5070'][some(2, n, 5)];
    return [d > long - 3 || abs(x) < 1 ? 'd0a040' : c, (0.8 + 0.24 * sin(x * 1.5)) * (abs(x) > w - 1 ? 0.65 : 1)];
  }),
  linen: pegs(27, (x, d, n) => {
    const long = 36 + (n % 2) * 9;
    if (d < 0 || d > long || abs(x) > 11) return null;
    return ['d8d0c4', (0.84 + 0.14 * sin(x * 0.8 + d * 0.03)) * (d > long - 5 && d < long - 3.5 ? 0.7 : 1) * (abs(x) > 10 ? 0.7 : 1)];
  }),
  spades: pegs(13.5, (x, d, n) => {
    const a = abs(x),
      k = (n + 400) % 4;
    if (d < 0 || d > 58) return null;
    if (d < 38) return a < (d < 3 && k !== 1 ? 3.2 : 1.1) ? ['b0804c', x > 0.3 ? 0.7 : 1.05] : null;
    if (k === 0) return a < 5 - max(0, d - 50) * 0.6 ? ['8e8798', x < 0 ? 1.2 : 0.85] : null;
    if (k === 1) return d < 41 && a < 6 ? ['8e8798', 1] : d < 50 && a < 6 && (x + 20) % 3 < 1.3 ? ['8e8798', 0.85] : null;
    if (k === 2) return d < 42 && x > -1.5 && x < 6 ? ['8e8798', 1.1] : null;
    return hypot(x + 6, d - 38) > 9 && hypot(x + 6, d - 38) < 11.5 && d > 38 ? ['8e8798', 1.1] : null;
  }),
  tools: pegs(11, (x, d, n) => {
    const a = abs(x),
      k = (n + 400) % 5,
      steel = m => ['9a98a8', m * (x < 0 ? 1.15 : 0.85)];
    if (d < -1 || d > 40) return null;
    if (k === 0 || k === 3) return d < (k ? 9 : 7) && a < 4.6 ? steel(1) : d < 34 && a < 1.1 ? ['b0804c', 1] : null;
    if (k === 1) return abs(a - (d < 9 ? 2.6 : abs(d - 9) * 0.09)) < 0.9 && d < 36 ? steel(0.95) : null;
    if (k === 2)
      return d < 8
        ? a < 2.6 && !(a < 1 && d > 3 && d < 6)
          ? ['b0804c', 1]
          : null
        : x > -2.4 && x < 2.6 - (d - 8) * 0.09
          ? steel(d % 2 < 1 && x > 2 - (d - 8) * 0.09 ? 0.5 : 1)
          : null;
    return d < 10 ? (a < 1.8 ? ['b0804c', 1] : null) : a < 1.1 && d < 38 ? steel(1) : null;
  }),
  arms: pegs(18, (x, d, n) => {
    const a = abs(x);
    if (n % 2) {
      // A round shield.
      const r = hypot(x, d - 14);
      return r < 8.6 ? (r < 2.4 || r > 7.4 ? ['a8a4b4', x + d < 14 ? 1.25 : 0.85] : ['7a3040', a < 1 || abs(d - 14) < 1 ? 1.4 : 1]) : null;
    }
    if (d < 0 || d > 54) return null;
    if (d < 9) return a < 1.4 ? ['7a5034', d < 2 ? 1.5 : 1] : null;
    if (d < 11.5) return a < 5.4 ? ['d0a040', 1] : null;
    return a < min(2.4, (54 - d) * 0.35) ? ['a8a4b4', x < 0 ? 1.25 : 0.8] : null;
  }),
  clappers: pegs(13.5, (x, d, n) => {
    const long = 30 + some(3, n, 3) * 6,
      a = abs(x);
    if (d < 0) return null;
    if (hypot(x, (d - long) * 0.85) < 4.8) return ['7a7488', 0.5 + 0.8 * round(x + 1.5, d - long + 2, 8)];
    return a < 1.3 && d < long + 9 ? ['7a7488', x < 0 ? 1.2 : 0.75] : hypot(x, d - 1) < 2.6 ? ['7a7488', 1] : null;
  }),
  chute: (u, v) => {
    // A hole high up in the wall, and what has come down from it.
    const q = abs(u);
    if (v < 26 - q * 0.8 + 3 * sin(u * 0.8)) return ['34303c', 0.7 + ((floor(u / 2 + 40) * 7 + floor(v / 2) * 13) % 5) * 0.2];
    if (v > 44 && v < 74 && q < 17) return q > 14 || v < 47 || v > 71 ? ['5c5468', v > 73 || q > 16 ? 1.4 : 0.9] : ['120e18', 1, 0.2];
    if (v <= 44 && q < 14 && v >= 20) return ['5c5468', (q > 12 ? 1.3 : 0.75) * (v % 9 < 1 ? 0.6 : 1)];
    return null;
  },
};
/** The pictures of walls that the halls have had from the beginning, by their number there and the area they belong to. They are painted in more detail than these. */
export const OLD = {
  undercroft: { dead: 4, 'bell red': 5 },
  ossuary: { ribs: 5, bonecross: 4 },
  foundry: { pipes: 3, wheel: 4, chains: 5, furnace: 7, tools: 9 },
};
/** What a fight has its own pictures of. */
export const NATIVE = ['chains', 'wheel'];
PAINT.dead = PAINT.skulls;
PAINT.pipes = (u, v) => {
  for (const [a, w] of [
    [-19, 5.5],
    [-3, 3.5],
    [16, 6.5],
  ]) {
    const x = (u - a) / w;
    if (abs(x) < 1)
      return [v % 40 < 6 ? '5c5868' : '7a5444', (0.35 + 0.85 * sqrt(1 - x * x)) * (v % 40 < 1 || abs((v % 40) - 5.5) < 0.6 ? 0.6 : 1)];
  }
  return null;
};
/**
 * The picture of a name from themes.js, as a function of a point: `u` runs from -32 to 32 along the wall and `v` up from the floor. It returns null
 * where the bare wall is seen, or [colour, how bright, how far behind the face of the wall in squares, whether it shines].
 */
export function hanging(name) {
  const [k, colour] = name.split(' ');
  return colour ? cloth(k, colour) : PAINT[k] || null;
}
/** The pictures that give off light. */
export const GLOWS = ['oven', 'furnace'];
export { SIGN, CLOTH };
