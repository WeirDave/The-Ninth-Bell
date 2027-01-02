// The large faces in conversations. Each is modelled as a surface with a height at every dot, lit from the upper left,
// and then eyes, brows and mouths are drawn on top. They are painted at the size they are shown, 80 x 96.
import { g, canvas, panel, rect, ui } from './draw.js';
import { blend } from './shade.js';

const W = 80,
  H = 96,
  BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5],
  dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47;

/** `turn` is how far somebody looks to the side, `brow` is worried below nought and stern above it, and `scene` is what lights the wall behind. */
const FACES = {
  odile: {
    bg: '#4a4a78',
    soft: 1,
    skin: '#dcaa86',
    hair: '#aeaab4',
    robe: '#56705e',
    trim: '#f0c050',
    style: 'bun',
    age: 2,
    brow: -0.3,
    eye: '#5a8a70',
    thin: 1,
    smile: 0.3,
    chain: 1,
    shawl: '#3c5048',
    scene: 'arch',
  },
  bastien: {
    bg: '#94401e',
    skin: '#c4845c',
    hair: '#3c2c2c',
    robe: '#6a4434',
    trim: '#94562e',
    style: 'short',
    beard: 1,
    wide: 2,
    nose: 1.25,
    age: 1,
    brow: 0.8,
    eye: '#6a4426',
    apron: 1,
    scene: 'sparks',
  },
  anselm: {
    bg: '#5c4c78',
    skin: '#deb08a',
    hair: '#ccc2b4',
    robe: '#84603e',
    trim: '#a88058',
    style: 'tonsure',
    age: 3,
    brow: -1,
    eye: '#6480a8',
    hood: 1,
    cross: 1,
    scene: 'arch',
  },
  perpetua: {
    bg: '#7c5a34',
    soft: 1,
    skin: '#e6bc9a',
    hair: '#efeae4',
    robe: '#4a62a0',
    trim: '#f0e8d8',
    style: 'bun',
    age: 3,
    brow: -0.2,
    eye: '#4a70a8',
    thin: 1,
    glasses: 1,
    collar: 1,
    smile: 0.5,
    scene: 'books',
  },
  edda: {
    bg: '#3a5c70',
    soft: 1,
    skin: '#dc9c76',
    hair: '#b4683a',
    robe: '#74584a',
    trim: '#d0c0a0',
    style: 'braid',
    age: 0,
    brow: -0.2,
    eye: '#5c8a4c',
    collar: 1,
    freckles: 1,
    scene: 'arch',
  },
  keeper: {
    bg: '#a05a20',
    skin: '#e2a076',
    hair: '#c4702c',
    robe: '#dccca8',
    trim: '#a03c34',
    style: 'bald',
    nose: 1.35,
    beard: 2,
    wide: 2,
    age: 1,
    brow: -0.5,
    eye: '#6a5426',
    smile: 1,
    apron: 1,
    scene: 'sparks',
  },
  pell: {
    bg: '#54783e',
    skin: '#dca67c',
    hair: '#9a7440',
    robe: '#c8b894',
    trim: '#5a9048',
    style: 'hat',
    nose: 0.9,
    age: 1,
    brow: -0.4,
    eye: '#5a6a34',
    smile: 1,
    apron: 1,
    scene: 'sun',
  },
  tam: {
    bg: '#24505c',
    skin: '#8ca68c',
    hair: '#5c5850',
    robe: '#6a6258',
    trim: '#7a5434',
    style: 'short',
    beard: 1,
    apron: 1,
    age: 2,
    brow: -1,
    eye: '#a8ffdc',
    dead: 1,
    thin: 1,
    scene: 'mist',
  },
  isaude: {
    bg: '#6a5a9c',
    soft: 1,
    skin: '#dca680',
    hair: '#f4f0e6',
    robe: '#e4dccc',
    trim: '#f0c050',
    style: 'veil',
    age: 0,
    brow: 0.1,
    eye: '#4a74a0',
    cross: 1,
    thin: 1,
    scene: 'arch',
  },
  aldous: {
    bg: '#701c34',
    skin: '#8ea070',
    hair: '#5c6450',
    robe: '#a82c30',
    trim: '#f0c050',
    style: 'crown',
    age: 3,
    brow: 1.4,
    eye: '#ff4a24',
    dead: 1,
    thin: 2,
    teeth: 1,
    fur: 1,
    cross: 1,
    scene: 'arch',
  },
  corvane: {
    bg: '#40307c',
    skin: '#b0a894',
    hair: '#dcd8cc',
    robe: '#6a4c9c',
    trim: '#e8cc78',
    style: 'mitre',
    beard: 2,
    age: 3,
    brow: 0.4,
    eye: '#b890ff',
    dead: 1,
    thin: 2,
    scene: 'mist',
  },
  halvard: {
    bg: '#a03c10',
    skin: '#a46c50',
    hair: '#7a7074',
    robe: '#54423e',
    trim: '#b87430',
    style: 'short',
    beard: 2,
    wide: 2,
    age: 3,
    brow: 1.2,
    eye: '#ffa62e',
    apron: 1,
    cracks: 1,
    scene: 'sparks',
  },
  odo: {
    bg: '#345440',
    skin: '#98ac88',
    hair: '#74786a',
    robe: '#745e48',
    trim: '#8a7458',
    style: 'tonsure',
    age: 3,
    brow: -1,
    eye: '#f0e890',
    dead: 1,
    ghoul: 1,
    hood: 1,
    thin: 2,
    scene: 'mist',
  },
  tobin: {
    bg: '#94441e',
    skin: '#c48a66',
    hair: '#33272a',
    robe: '#74503c',
    trim: '#4e3630',
    style: 'short',
    nose: 0.8,
    age: 0,
    brow: -0.8,
    eye: '#6a9cc8',
    child: 1,
    apron: 1,
    soot: 1,
    scene: 'sparks',
  },
  ysolde: {
    bg: '#246484',
    soft: 1,
    skin: '#a8c8cc',
    hair: '#48606c',
    robe: '#7ca0b0',
    trim: '#c8e0e4',
    style: 'long',
    age: 0,
    brow: -0.9,
    eye: '#d8f8ff',
    dead: 1,
    child: 1,
    thin: 1,
    scene: 'mist',
  },
};
const ALSO = {
  innkeeper: 'keeper',
  inn: 'keeper',
  landlord: 'keeper',
  landlady: 'keeper',
  smith: 'bastien',
  shop: 'pell',
  grocer: 'pell',
  prior: 'aldous',
  abbot: 'corvane',
  bellfounder: 'halvard',
  morrow: 'halvard',
  girl: 'ysolde',
};
export const faceOf = id => (FACES[id] ? id : ALSO[id]);
export const hasFace = id => !!faceOf(id);

const { ceil, sqrt, abs, max, min, sin, cos, exp, hypot, atan2, floor, round, PI } = Math,
  clamp = (v, a, b) => max(a, min(b, v));
const hash = n => {
  const v = sin(n * 127.1 + 11.7) * 43758.5453;
  return v - floor(v);
};
/** Smooth noise between 0 and 1 along a line. */
const wave = t => {
  const i = floor(t),
    f = t - i,
    s = f * f * (3 - 2 * f);
  return hash(i) * (1 - s) + hash(i + 1) * s;
};
/** A line through points [x, y], rounded between them. */
const curve = (P, v) => {
  let i = 0;
  while (i < P.length - 2 && v > P[i + 1][0]) i++;
  const f = clamp((v - P[i][0]) / (P[i + 1][0] - P[i][0]), 0, 1),
    at = n => P[clamp(n, 0, P.length - 1)][1],
    [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
};
/** How light a colour is, so that black hair is not grey where the light falls on it. */
const bright = c => [1, 3, 5].reduce((n, i) => n + parseInt(c.slice(i, i + 2), 16) / 765, 0);
/** A colour from its deepest shade (0) over itself (.56) to its brightest light (1). Shade turns to violet, and light to candle yellow. */
const tone = (c, t) =>
  t < 0.56 ? blend(c, '#160c26', ((0.56 - t) / 0.56) ** 1.15 * 0.86) : blend(c, '#fff0cc', ((t - 0.56) / 0.44) * (0.2 + 0.4 * bright(c)));

function paintFace(o) {
  const B = Array(W * H),
    set = (x, y, c) => {
      x = round(x);
      y = round(y);
      if (x >= 0 && y >= 0 && x < W && y < H) B[y * W + x] = c;
    };
  const mix = (x, y, c, t) => {
    x = round(x);
    y = round(y);
    if (x >= 0 && y >= 0 && x < W && y < H) B[y * W + x] = blend(B[y * W + x], c, clamp(t, 0, 1));
  };
  /**
   * One shape. `on` says where it is, `z` how high it stands, `c` is its colour and `tex` makes single dots lighter or darker.
   * `drop` is the shadow that it casts on whatever is behind it: how far to the right, how far down, and how dark.
   */
  const layer = (on, z, c, { tex = null, drop = [2, 3, 0.4], base = 0.1, gain = 0.82, grain = 0.06 } = {}) => {
    const M = Array.from({ length: W * H }, (_, i) => on(i % W, floor(i / W)));
    if (drop)
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          if (M[y * W + x]) continue;
          let s = 0;
          for (let k = 1; k <= 4; k++) {
            const X = x - round((drop[0] * k) / 4),
              Y = y - round((drop[1] * k) / 4);
            if (X >= 0 && Y >= 0 && M[Y * W + X]) s = max(s, 1 - (k - 1) * 0.2);
          }
          if (s) mix(x, y, '#120a20', s * drop[2]);
        }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (M[y * W + x]) {
          const a = (z(x + 1, y) - z(x - 1, y)) / 2,
            b = (z(x, y + 1) - z(x, y - 1)) / 2,
            l = (a * 0.5 + b * 0.58 + 0.64) / hypot(a, b, 1);
          let t = base + gain * max(0, l) + (tex ? tex(x, y) : 0);
          t = clamp(round((t + dither(x, y) * grain) * 13) / 13, 0, 1);
          B[y * W + x] = tone(typeof c === 'function' ? c(x, y) : c, t);
        }
  };
  const ball = (cx, cy, rx, ry, c, more = {}) => {
    const d = (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    layer(
      (x, y) => d(x, y) <= 1 && (!more.keep || more.keep(x, y)),
      (x, y) => min(rx, ry) * sqrt(max(0, 1.02 - d(x, y))),
      c,
      more,
    );
  };

  // ---------- the wall behind
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let l = 1.02 - hypot(x - 20, y - 26) / 74;
      if (o.scene === 'arch') {
        const d = abs(x - 40),
          e = y > 34 ? d : hypot(x - 40, y - 34);
        if (e > 31 && e < 35) l += 0.16;
        else if (e >= 35) l *= 0.62;
        else l += 0.04;
      }
      if (o.scene === 'books') {
        const r = y % 22,
          b = floor(x / 5 + floor(y / 22) * 3);
        l *= r < 3 ? 0.5 : r < 5 + hash(b) * 6 ? 0.4 : 0.6 + hash(b + 9) * 0.5 - (x % 5 ? 0 : 0.3);
      }
      if (o.scene === 'mist') l += (wave(x / 13 + y / 9) + wave(y / 7 - x / 21 + 40) - 1) * 0.34;
      if (o.scene === 'sun') l += 0.25 * max(0, sin((x + y * 1.6) / 9)) * (1 - y / H);
      if (o.scene === 'sparks') l += 0.3 * max(0, (y - 40) / 56);
      set(x, y, blend('#0d0916', o.bg, clamp(round((l * 0.9 + dither(x, y) * 0.1) * 9) / 9, 0.08, 1)));
    }
  if (o.scene === 'sparks')
    for (let i = 0; i < 26; i++) {
      const x = hash(i) * W,
        y = hash(i + 50) * H;
      set(x, y, i % 3 ? '#ff8a28' : '#ffe08a');
      mix(x, y + 1, '#ff6a18', 0.5);
    }

  // ---------- measures
  const child = o.child || 0,
    wide = o.wide || 0,
    thin = o.thin || 0,
    age = o.age,
    soft = o.soft || 0,
    nose = o.nose ?? (soft ? 0.72 : 1),
    cx = 39,
    turn = 2,
    fx = cx + turn;
  const top = (child ? 27 : 19) + (o.style === 'mitre' || o.style === 'crown' ? 5 : 0),
    chin = (child ? 69 : 67) + (o.style === 'mitre' ? 3 : 0),
    len = chin - top;
  const R = (child ? 15.5 : 16.5) + wide * 1.1 - thin * 0.5,
    jaw = child ? 0.92 : 1 - soft * 0.09 + wide * 0.06 - thin * 0.05,
    ey = round(top + len * (child ? 0.56 : 0.51)),
    my = round(ey + len * (child ? 0.27 : 0.315));
  const SIDE = [
    [0, 0],
    [0.03, 0.38],
    [0.09, 0.62],
    [0.18, 0.83],
    [0.32, 0.97],
    [0.45, 1],
    [0.58, 0.97],
    [0.7, 0.91 * jaw],
    [0.8, 0.82 * jaw],
    [0.88, 0.7 * jaw],
    [0.94, 0.56 * jaw],
    [0.98, 0.4 * jaw],
    [1, 0.3 * jaw],
  ];
  /** Half the width of the head at a height, `e` wider all round. */
  const half = (y, e = 0) => {
    const v = (y - top + e) / (len + e);
    return v < 0 || v > 1.001 ? 0 : max(0, curve(SIDE, v)) * (R + e);
  };
  const bump = (x, y, a, b, sx, sy) => exp(-(((x - a) / sx) ** 2) - ((y - b) / sy) ** 2);
  const skull = (x, y, e = 0) => {
    const w = half(y, e) || 0.5,
      u = min(1, abs(x - cx) / w),
      v = clamp((y - top + e) / (len + e), 0, 1);
    return 15 * sqrt(max(0, 1 - u ** 2.5)) * (0.35 + 0.65 * sin(PI * clamp(0.12 + v * 0.8, 0, 1)) ** 0.6);
  };

  // ---------- hair that falls behind, and the body
  const strands =
    (a, k = 1) =>
    (x, y) =>
      ((wave(a(x, y)) - 0.5) * 0.36 + (wave(a(x, y) * 2.7 + 9) - 0.5) * 0.2) * k;
  const down = strands((x, y) => x * 0.8 + sin(y / 11) * 1.4);
  if (o.style === 'veil')
    layer(
      (x, y) => y > top - 6 && abs(x - cx) < 21 * sqrt(max(0, 1 - max(0, (30 - y) / 18) ** 2)) + max(0, y - 40) * 0.13,
      (x, y) => 12 * sqrt(max(0, 1 - ((x - cx) / 27) ** 2)),
      blend(o.hair, '#8a80a0', 0.35),
      { tex: (x, y) => sin(x * 0.8 + y * 0.05) * 0.06 },
    );
  if (o.style === 'long')
    layer(
      (x, y) => y > top + 6 && y < 90 + 6 * wave(x) && abs(x - cx) < 19 + 2 * wave(y / 6),
      (x, y) => 10 * sqrt(max(0, 1 - ((x - cx) / 23) ** 2)),
      o.hair,
      { tex: down },
    );
  if (o.style === 'braid')
    layer(
      (x, y) => y > top + 8 && y < 74 && abs(x - cx) < 19 - max(0, y - 58) * 0.4,
      (x, y) => 10 * sqrt(max(0, 1 - ((x - cx) / 22) ** 2)),
      blend(o.hair, '#2a1420', 0.25),
      { tex: down },
    );
  if (o.style === 'bun') ball(cx + 1, top - 8, 8.5, 7.5, o.hair, { tex: strands((x, y) => hypot(x - cx + 2, (y - top + 12) * 1.4) * 0.9) });

  const nw = 9.2 + wide * 1.8 - thin * 0.7 - child * 2,
    sh = 33 + wide * 3.2 - thin * 1.4 - child * 5;
  layer(
    (x, y) => y > ey + 8 && y < 90 && abs(x - cx) < nw + max(0, y - 74) * 0.5,
    (x, y) => 8 * sqrt(max(0, 1 - ((x - cx) / (nw + 4)) ** 2)) + 1.6 * bump(x, y, cx - 4 + (y - 70) * 0.2, y, 1.6, 9),
    blend(o.skin, '#6a3038', 0.14),
    { base: 0.02 },
  );
  const slope = x => {
    const d = abs(x - cx);
    return 72.5 + child * 4 + max(0, d - nw) * 0.24 + (d / sh) ** 5 * 13;
  };
  const neckline = x => 79 + child * 2 - (o.hood || o.fur ? 1 : 0) - ((x - cx) / nw) ** 2 * 6;
  const cloth = (x, y) => (wave(x / 5 + sin(y / 9) * 0.8) - 0.5) * 0.15 + sin((x - cx) * 0.22 + (y - 76) * 0.1 * Math.sign(x - cx)) * 0.05;
  layer(
    (x, y) => y >= slope(x) && (abs(x - cx) > nw || y >= neckline(x)),
    (x, y) => 13 * sqrt(max(0, 1 - ((x - cx) / (sh + 7)) ** 2)) + min(6, sqrt(max(0, y - slope(x))) * 2.2),
    o.robe,
    { tex: cloth, drop: [0, 2, 0.3] },
  );
  // Seams, straps and collars
  if (!o.hood && !o.collar && !o.fur)
    for (let x = cx - nw; x <= cx + nw; x++) {
      mix(x, neckline(x) + 1, tone(o.robe, 0.9), 0.5);
      mix(x, neckline(x) + 2, '#160c26', 0.4);
    }
  if (o.apron) {
    const strap = (x, y) => abs(abs(x - cx) - 15 - child * -2 + (y - 84) * 0.12) < 2.6 && y > slope(x) - 1,
      bib = (x, y) => y > 88 && abs(x - cx) < 17 - child * 2;
    layer(
      (x, y) => strap(x, y) || bib(x, y),
      (x, y) => 3 + (abs(x - cx) < 14 ? 1 : 0),
      o.trim,
      { tex: (x, y) => (hash(x * 7 + y * 31) - 0.5) * 0.1, drop: [1, 2, 0.5] },
    );
    for (const s of [-1, 1]) {
      ball(cx + s * (14.5 - child * 2), 90, 1.8, 1.8, '#f0c050', { drop: [1, 1, 0.5] });
    }
  }
  if (o.collar)
    for (const s of [-1, 1])
      layer(
        (x, y) => {
          const d = (x - cx) * s;
          return d >= -0.5 && d < nw + 4 && y > 74 + (nw + 3 - d) * 0.95 - 2 && y < 81 + (nw + 3 - d) * 1.05 && y >= 72;
        },
        (x, y) => (x - cx) * s * -0.25,
        o.trim,
        { drop: [1, 2, 0.4] },
      );
  if (o.shawl)
    layer(
      (x, y) => {
        const d = abs(x - cx),
          a = slope(x) - 2;
        return y > a && y > 78 - d * 0.25 && y < a + 9 + 5 * wave(x / 7) - d * 0.08 && (d > nw - 1 || y > neckline(x) + 1);
      },
      (x, y) => 4 * sin(((y - slope(x)) / 11) * PI),
      o.shawl,
      { tex: (x, y) => sin(y * 0.9 + abs(x - cx) * 0.3) * 0.08 },
    );
  if (o.hood)
    for (const [r, h, k] of [
      [21, 9, 0],
      [15, 6.5, 0.16],
    ])
      layer(
        (x, y) => {
          const d = ((x - cx) / r) ** 2 + ((y - 80) / h) ** 2;
          return d <= 1 && ((x - cx) / (nw + 1)) ** 2 + ((y - 76) / 5) ** 2 > 1;
        },
        (x, y) => 6 * sqrt(max(0, 1 - ((x - cx) / r) ** 2)) + 3 * sin(hypot((x - cx) / r, (y - 80) / h) * PI),
        blend(o.robe, '#1c1020', k),
        { tex: (x, y) => sin(atan2(y - 78, x - cx) * 9) * 0.06 },
      );
  if (o.fur)
    layer(
      (x, y) => {
        const d = abs(x - cx),
          n = 2.5 * hash(x * 3);
        return y > slope(x) - 4 + n && y < slope(x) + 9 - n && (d > nw || y > neckline(x));
      },
      (x, y) => 5 * sin(clamp((y - slope(x) + 4) / 13, 0, 1) * PI),
      '#5a3c34',
      { tex: (x, y) => (hash(x * 5 + floor((y + x) / 3) * 17) - 0.5) * 0.34 },
    );
  if (o.style === 'mitre')
    for (const s of [-1, 1])
      layer(
        (x, y) => y > slope(x) && abs((x - cx) * s - 15 + (y - 84) * 0.1) < 3,
        () => 2,
        o.trim,
        { tex: (x, y) => (y % 6 < 2 ? -0.18 : 0) },
      );
  if (o.chain) {
    for (let i = 0; i <= 26; i++) {
      const a = (i / 26) * PI,
        x = cx - 15 * cos(a),
        y = 79 + sin(a) * 10;
      set(x, y, i % 2 ? '#a87428' : '#ffe08a');
      mix(x + 1, y + 1, '#120a20', 0.5);
    }
    ball(cx, 91, 4, 4, o.trim);
    set(cx, 90, '#fff4c8');
    set(cx, 91, '#a02c34');
    set(cx + 1, 91, '#a02c34');
  }

  // ---------- the head
  const pale = o.dead ? 1 : 0,
    near = fx - 8.4,
    far = fx + 7.4,
    SK = o.skin,
    line = tone(SK, 0.1);
  if (!['veil', 'long', 'braid'].includes(o.style))
    for (const s of [-1, 1]) {
      const ax = cx + s * (R + (s < 0 ? 0.8 : -0.4));
      ball(ax, ey + 3, 3.4, 6.2, blend(SK, '#b04838', pale ? 0.05 : 0.14));
      ball(ax + s * 0.3, ey + 3, 1.5, 3.4, blend(SK, '#3c1424', 0.5), { drop: null });
    }
  const form = (x, y) => {
    let z = skull(x, y);
    z += 1.7 * bump(x, y, fx, ey - 7, 13, 3) * (1 + wide * 0.15 - soft * 0.6);
    for (const e of [near, far]) {
      z -= (2.7 + pale * 1.6 + age * 0.15) * bump(x, y, e, ey - 0.5, 5.6, 3.8);
      z += 0.9 * bump(x, y, e, ey, 3.8, 2.3);
    }
    const n = clamp((y - ey + 4) / 13, 0, 1);
    if (y < ey + 13)
      z +=
        (0.8 + 4 * n) *
        exp(-(((x - fx - n) / (1.4 + (0.6 + n * 1.5) * nose)) ** 2)) *
        (child ? 0.7 : 0.25 + nose * 0.75) *
        (y > ey + 9 ? sqrt(max(0, 1 - ((y - ey - 9) / 4) ** 2)) : 1);
    for (const s of [-1, 1]) {
      z += 1.3 * nose * bump(x, y, fx + s * 4 * nose, ey + 9.5, 1.7, 1.8) + (1.7 + thin * 0.5) * bump(x, y, fx + s * 11, ey + 7, 5, 3.6);
      z -=
        (0.5 + thin * (1 - soft * 0.6) + pale * 0.8) * bump(x, y, fx + s * 11, ey + 15, 4, 5) -
        (child ? 1.2 : 0) * bump(x, y, fx + s * 10, ey + 11, 5, 4);
      z -= (0.12 + age * 0.22) * exp(-(((x - fx - s * (5.4 + (y - ey - 9) * 0.34)) / 1.2) ** 2)) * (y > ey + 8 && y < my + 2 ? 1 : 0);
    }
    z +=
      (1.5 - soft * 0.6) * bump(x, y, fx, my, 7.5, 4) -
      (1.3 - soft * 0.8) * bump(x, y, fx, my + 5, 5, 1.6) +
      (2 - soft * 0.9) * bump(x, y, fx, chin - 5, 5.5, 3.4);
    return z;
  };
  layer(
    (x, y) => abs(x - cx) < half(y) - 0.2,
    form,
    (x, y) => {
      if (pale) return blend(SK, '#3a4450', 0.3 * (bump(x, y, near, ey, 7, 6) + bump(x, y, far, ey, 7, 6)));
      // Blood shows in the cheeks and on the nose.
      return blend(
        SK,
        '#c04434',
        0.2 * (bump(x, y, near - 2, ey + 9, 6, 4.5) + bump(x, y, far + 2, ey + 9, 6, 4.5)) +
          (0.16 + (o.style === 'bald' ? 0.14 : 0)) * bump(x, y, fx + 1, ey + 9, 4, 3),
      );
    },
    {
      drop: [3, 9, 0.55],
      base: 0.1 + soft * 0.07,
      gain: 0.82 - soft * 0.06,
      grain: soft ? 0.02 : 0.06,
      tex: age > 1 ? (x, y) => (hash(x * 13 + y * 57) - 0.5) * (soft ? 0.02 : 0.05) : null,
    },
  );

  // Lines of age, then freckles, soot and the glow inside the Bellfounder
  if (age > 0)
    for (const s of [-1, 1]) {
      const e = s < 0 ? near : far;
      for (let i = -3; i < 4; i++) mix(e + i, ey + 5 + (abs(i) < 2 ? 1 : 0), line, 0.1 + age * 0.07);
      if (age > 1)
        for (let i = 0; i < 3; i++) {
          mix(e + s * (6 + i), ey - 1 - i, line, 0.3);
          mix(e + s * (6 + i), ey + 2 + i, line, 0.3);
        }
    }
  if (age > 1 && o.style !== 'crown' && o.style !== 'mitre')
    for (let k = 0; k < age; k++)
      for (let i = -8 + k; i < 9 - k; i++)
        if (hash(i + k * 20) > 0.16) mix(fx + i, ey - 13 - k * 3 + round((i / 8) ** 2 * 1.6), line, 0.26);
  if (o.freckles) for (let i = 0; i < 24; i++) mix(fx - 13 + hash(i) * 26, ey + 5 + hash(i + 40) * 7, '#8a3c20', 0.4);
  if (o.soot)
    for (const [a, b, r] of [
      [-11, 10, 4],
      [9, 13, 3],
      [5, -12, 4],
      [-2, 21, 3],
    ])
      for (let y = -r; y <= r; y++)
        for (let x = -r - 1; x <= r + 1; x++)
          if (hypot(x / 1.3, y) < r - hash(x * 3 + y * 7) * 1.6) mix(fx + a + x, ey + b + y, '#241820', 0.42);
  if (o.cracks)
    for (const [a, b, n, dx] of [
      [-13, 3, 9, 0.35],
      [12, 5, 8, -0.3],
      [6, -17, 11, 0.5],
    ]) {
      let x = fx + a;
      for (let i = 0; i < n; i++) {
        x += dx + (hash(i * 3 + a) - 0.5) * 2.2;
        for (const [u, v] of [
          [-1, 0],
          [1, 0],
          [0, 1],
        ])
          mix(x + u, ey + b + i + v, '#ff5a10', 0.45);
        set(x, ey + b + i, i % 3 ? '#ffb040' : '#fff0a0');
      }
    }

  // ---------- eyes
  for (const [e, w, s] of [
    [near, 4.7, -1],
    [far, 4.1, 1],
  ]) {
    const open = child ? 3.3 : age > 2 ? 2 : soft ? 2.7 : 2.3,
      r = child ? 2.6 : 2.2,
      ix = e + 0.7,
      iy = ey + 0.1;
    for (let x = -ceil(w); x <= ceil(w); x++) {
      const k = sqrt(max(0, 1 - (x / (w + 0.3)) ** 2)),
        a = round(ey - open * k + (x * s > 2 ? 0.3 : 0)),
        b = round(ey + open * 0.68 * k);
      if (!k) continue;
      for (let y = a; y <= b; y++) {
        const q = hypot(e + x - ix, y - iy);
        if (o.dead) {
          set(e + x, y, q < 1.2 ? '#ffffff' : q < r ? o.eye : blend('#0c0814', o.eye, max(0, 0.5 - q * 0.08)));
          continue;
        }
        set(
          e + x,
          y,
          q < 1.05
            ? '#120c18'
            : q < r + 0.1
              ? blend(o.eye, y < iy ? '#140c20' : '#fff0c0', y < iy ? 0.4 : 0.16)
              : blend(y === a + 1 ? '#a89498' : '#f2ebe2', SK, abs(x) > w - 1.5 ? 0.4 : 0.08),
        );
      }
      set(e + x, a, blend(line, '#120a14', 0.7));
      if (abs(x) < w - 1) mix(e + x, a - 1, line, o.dead ? 0.55 : 0.3);
      mix(e + x, b + 1, line, 0.34);
      if (abs(x) < w && !child) mix(e + x, a - 3, line, 0.3);
    }
    if (o.dead)
      for (let y = -8; y < 9; y++)
        for (let x = -9; x < 10; x++) {
          const d = hypot(x, y);
          if (d < 9 && d > 1.5) mix(ix + x, iy + y, o.eye, 0.26 * (1 - d / 9));
        }
    else set(ix - 1, iy - 1, '#ffffff');
    if (soft && !o.dead) {
      mix(e + s * (w + 1), ey - 1, '#120a14', 0.75);
      mix(e + s * (w + 1.6), ey - 2, '#120a14', 0.4);
    }
    // Brows: thick at the inner end, thin at the outer one.
    const hair =
        o.dead && o.style === 'crown' ? '#3c4430' : blend(o.hair, '#20101c', ['veil'].includes(o.style) ? 0.75 : age > 1 ? 0.12 : 0.42),
      thick = 1.4 + (o.beard ? 1 : 0) + (wide ? 0.5 : 0) - soft * 0.6;
    for (let i = 0; i <= 10; i++) {
      const x = e - s * 4.6 + s * i,
        y = ey - 7 - (child ? 1 : 0) - sin((i / 10) * PI) * 1.6 + (o.brow || 0) * (1.9 - i * 0.34),
        h = thick * (1 - (i / 13) ** 2);
      for (let j = 0; j < h; j++) mix(x, y + j, tone(hair, s < 0 ? 0.6 - j * 0.12 : 0.45 - j * 0.1), i > 9 ? 0.5 : 0.88);
    }
  }
  // ---------- nose and mouth
  for (const s of [-1, 1]) {
    mix(fx + 1 + s * 2, ey + 12, '#2a1018', 0.62 - soft * 0.12);
    if (!soft) mix(fx + 1 + s * 3, ey + 12, '#2a1018', 0.3);
    mix(fx + 1 + s * (1 + 4 * nose), ey + 10, line, 0.3);
  }
  mix(fx + 1, ey + 12, line, 0.4);
  mix(fx, ey + 8, '#fff4dc', pale ? 0.16 : 0.34);
  mix(fx, ey + 7, '#fff4dc', pale ? 0.1 : 0.22);
  const mw = (child ? 5 : soft ? 5.6 : 6.6) + wide * 0.4,
    bend = d =>
      (o.smile ?? (o.dead || o.brow > 0.5 ? 0 : 0.35)) * -2.2 * (d / mw) ** 2 +
      ((o.dead && !o.teeth) || (o.brow || 0) > 0.7 ? 1.4 * (d / mw) ** 2 : 0),
    lip = pale ? blend(SK, '#3a2c40', 0.35) : blend(SK, '#a8343c', soft ? 0.62 : o.beard || age > 2 ? 0.3 : 0.42);
  for (let d = -ceil(mw); d <= ceil(mw); d++) {
    if (abs(d) > mw + 0.2) continue;
    const x = fx + d,
      y = my + bend(d),
      k = 1 - (d / mw) ** 2;
    if (o.teeth) {
      // Lips long gone
      for (let j = -2; j <= 3; j++)
        set(
          x,
          y + j,
          j === -2 || j === 3 ? '#1c1018' : j === 0 ? '#2a1820' : (d + 20) % 3 === 0 ? '#6a6044' : tone('#d8cca0', j < 0 ? 0.7 : 0.5),
        );
      continue;
    }
    if (k > 0.25) mix(x, y - 1, tone(lip, 0.42), 0.8);
    if (k > 0.55 && abs(d) > 0.5) mix(x, y - 2, tone(lip, 0.5), 0.55);
    if (k > 0.15) mix(x, y + 1, tone(lip, d < 1 ? 0.68 : 0.56), 0.85);
    if (k > 0.5) mix(x, y + 2, tone(lip, d < 1 ? 0.6 : 0.48), 0.7);
    if (k > 0.5) mix(x, y + 3, line, 0.28);
    mix(x, y, '#30101a', abs(d) > mw - 1 ? 0.5 : 0.8);
  }
  if (o.smile) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) mix(fx + s * (mw + 1.4), my - 3 + i, line, 0.3);

  // ---------- beards
  if (o.beard) {
    const long = o.beard > 1 ? 22 : 6,
      low = x => chin + long * (1 - (abs(x - fx) / (R * 0.92)) ** 2.2) + (wave(x * 0.9) - 0.5) * 5,
      w = y => (y < chin - 8 ? half(y, 2.5) : half(chin - 8, 2.5) * (o.beard > 1 ? 1 - ((y - chin + 8) / 44) ** 2 : 1));
    const edge = x => {
      const d = abs(x - fx),
        q = clamp((d - 7) / (R - 8), 0, 1);
      return d < 7 ? my + 3.4 : my + 3 - q ** 0.8 * (my - ey - 1);
    };
    const flow = strands((x, y) => (x - fx) * (1.05 - max(0, y - my) * 0.011) + sin(y / 6 + x / 9) * 0.9);
    layer(
      (x, y) => y > edge(x) + (hash(x * 3) - 0.5) * 1.6 && y < low(x) && abs(x - cx - (y - ey) * 0.05) < w(y),
      (x, y) => 14 * sqrt(max(0, 1 - ((x - fx) / (R + 5)) ** 2)) - max(0, y - chin) * 0.12,
      o.hair,
      { tex: flow, drop: [2, 5, 0.5] },
    );
    const droop = d => my - 4.6 + (abs(d) / 9) ** 2 * 5;
    layer(
      (x, y) => {
        const d = x - fx - 0.6;
        return abs(d) < 10.5 - thin * 1.2 && y >= droop(d) + (abs(d) < 1 ? 1 : 0) && y < droop(d) + 4.4 - abs(d) * 0.16;
      },
      (x, y) => {
        const d = abs(x - fx - 0.6);
        return 3 * sin(clamp((y - droop(d)) / 4.4, 0, 1) * PI) + min(2, d) * 0.5;
      },
      blend(o.hair, '#fff0d0', 0.07),
      { tex: strands((x, y) => y * 1.4 - abs(x - fx) * 0.5), drop: [0, 2, 0.4] },
    );
  }

  // ---------- hair on top
  const cap = (e, start, side, { mid = 0, tex, col = o.hair } = {}) =>
    layer(
      (x, y) => {
        const u = abs(x - fx + mid) / R;
        return y <= ey + side && abs(x - cx) < half(y, e) && y < top + start + max(0, u - 0.62) ** 1.3 * 62 + (wave(x * 0.75) - 0.5) * 3;
      },
      (x, y) => skull(x, y, e) + 2,
      col,
      { tex, drop: [1, 3, 0.42] },
    );
  const comb = (x0, y0, k) => strands((x, y) => atan2(y - y0, x - x0) * k);
  if (o.style === 'short') cap(4, 11 + (child ? 1 : 0), 4, { tex: comb(cx - 9, top + 16, 9) });
  if (o.style === 'bun') {
    cap(2.6, 10, 3, { tex: comb(cx + 1, top - 6, 15) });
    for (let i = -6; i < 7; i++) set(cx + 1 + i, top - 2.6 + (i / 6) ** 2, i % 4 ? '#6a4a34' : '#b08050');
  }
  if (o.style === 'braid') {
    for (const s of [-1, 1])
      layer(
        (x, y) =>
          (x - fx) * s >= -1 &&
          abs(x - cx) < half(min(y, ey + 6), 4) &&
          y > top - 5 &&
          y < top + 6 + (((x - fx) * s) / R) ** 1.7 * 26 &&
          y < ey + 10,
        (x, y) => skull(x, min(y, ey), 4) + 2,
        o.hair,
        { tex: strands((x, y) => hypot(x - fx + s * 3, (y - top - 26) * 0.8) * 1.1), drop: [1, 3, 0.42] },
      );
    for (let i = 0; i < 9; i++) {
      const x = cx - 15 + sin(i * 0.5) * 1.2 - (i > 5 ? (i - 5) * 0.4 : 0) + (i % 2 ? 1.6 : -1.6),
        y = ey + 11 + i * 4.4;
      ball(x, y, 4.2, 3.8, o.hair, { tex: strands((a, b) => (a - x) * (i % 2 ? 0.8 : -0.8) + b), drop: [2, 2, 0.5] });
    }
  }
  if (o.style === 'long') {
    for (const s of [-1, 1])
      layer(
        (x, y) => {
          const d = (x - fx) * s;
          return (
            d >= -0.5 &&
            y > top - 4 &&
            y < 88 + 7 * hash(floor(x / 2)) &&
            abs(x - cx) < (y < ey ? half(y, 3.4) : R + 3.4 + sin(y / 6) * 0.8) &&
            y < top + 4 + max(0, d) ** 1.75 * 0.55 + (y > ey + 4 && d > R - 4 - 2 * wave(y / 5) ? 99 : 0)
          );
        },
        (x, y) => 11 * sqrt(max(0, 1 - ((x - cx) / (R + 9)) ** 2)) + min(0, y - top - 6) * 0.5,
        o.hair,
        { tex: down, drop: [1, 3, 0.42] },
      );
    for (let i = 0; i < 9; i++) mix(cx - 18 + hash(i) * 38, 46 + hash(i + 7) * 44, '#e8ffff', 0.7);
  }
  // Long pointed ears, before the hair, so that they come out from behind it
  if (o.ghoul)
    for (const s of [-1, 1])
      layer(
        (x, y) => {
          const d = (x - cx) * s - R + 2,
            mid = ey + 2 - d * 0.75;
          return d > 0 && d < 17 && abs(y - mid) < 5.6 * (1 - d / 17) + 0.4;
        },
        (x, y) => 4 - abs(y - ey - 2 + ((x - cx) * s - R + 2) * 0.75) * 0.8,
        o.skin,
        { drop: [1, 2, 0.3] },
      );
  if (o.style === 'bald')
    for (const s of [-1, 1])
      layer(
        (x, y) => {
          const d = (x - cx) * s;
          return y > top + 11 + hash(x) * 2 && y < ey + 5 + hash(x + 4) * 3 && d > half(y) - 3.6 && d < half(y, 3) + 1.4 * wave(y * 0.8);
        },
        (x, y) => 6 * sqrt(max(0, 1 - ((x - cx - s * R) / 6) ** 2)),
        o.hair,
        { tex: strands((x, y) => y * 0.9 + x * 0.5) },
      );
  // A monk's wreath: one band of short hair all round the shaved crown, which goes down in front of the ears and covers neither them nor an eye.
  if (o.style === 'tonsure')
    layer(
      (x, y) => {
        const u = min(1, abs(x - cx) / R),
          arch = sqrt(1 - u * u),
          side = abs(x - cx) > half(y) - 2.4 && y < ey + 1 + hash(x) * 2;
        return (
          abs(x - cx) < half(y, 1.2) &&
          y > top + 5.5 + 5 * arch + hash(x * 3) * 1.2 &&
          (y < top + 11 + 5 * arch + hash(x * 5 + 2) * 2.4 || side)
        );
      },
      (x, y) => skull(x, y, 1.5) + 2,
      o.hair,
      { tex: strands((x, y) => (x - cx) * (1 + (y - top) * 0.01) * 1.1), drop: [0, 2, 0.35] },
    );
  if (o.style === 'veil') {
    // A band of linen round the face, and the veil over it
    layer(
      (x, y) => {
        const h = half(y);
        return (
          y > top - 3 &&
          y < chin + 11 &&
          abs(x - cx) < (y < chin - 9 ? half(y, 3.6) : max(nw + 3, half(chin - 9, 3.6) - (y - chin + 9) * 0.35)) + 1 &&
          !(abs(x - fx + 0.6) < h - 1.8 && y > top + 11 && y < chin - 3)
        );
      },
      (x, y) => 10 * sqrt(max(0, 1 - ((x - cx) / (R + 5)) ** 2)),
      '#fbf6ea',
      { drop: [1, 3, 0.4], tex: (x, y) => (y > chin - 4 ? sin(y * 1.3 + abs(x - cx) * 0.3) * 0.08 : 0) },
    );
    layer(
      (x, y) => {
        const d = abs(x - cx),
          r = 20.5 * sqrt(max(0, 1 - max(0, (34 - y) / 23) ** 2));
        return (
          y > top - 8 &&
          d < r + max(0, y - 44) * 0.16 &&
          (y < top + 5 + (d / 9) ** 2 * 0.9 || d > half(clamp(y, top, ey), 2) + 1.4 + max(0, y - ey) * 0.05)
        );
      },
      (x, y) => 13 * sqrt(max(0, 1 - ((x - cx) / 28) ** 2)) + min(8, y * 0.12),
      o.hair,
      { tex: (x, y) => sin(abs(x - cx) * 1.05 - y * 0.06) * 0.07 * (abs(x - cx) > 13 ? 1 : 0.3), drop: [2, 3, 0.4] },
    );
    for (let i = -11; i < 12; i++) {
      const y = top + 5 + (i / 9) ** 2 * 0.9;
      mix(cx + i, y, '#f0c050', 0.8);
    }
  }

  // ---------- hats and crowns
  if (o.style === 'hat') {
    cap(2.4, 13, 5, { tex: comb(cx, top, 9) });
    const straw = (x, y) => ((x + y) % 3 === 0 ? -0.1 : 0) + ((x - y + 99) % 4 === 0 ? 0.06 : 0);
    layer(
      (x, y) => abs(x - cx) < 15.5 - max(0, top - 4 - y) * 0.15 && y > top - 13 + (abs(x - cx) / 15) ** 4 * 5 && y < top + 7,
      (x, y) => 12 * sqrt(max(0, 1 - ((x - cx) / 17) ** 2)),
      '#e4bc64',
      { tex: straw },
    );
    layer(
      (x, y) => abs(x - cx) < 15.6 && y > top + 1 + (x - cx) ** 2 * 0.006 && y < top + 7,
      (x, y) => 12 * sqrt(max(0, 1 - ((x - cx) / 17) ** 2)),
      '#a84434',
      { drop: null },
    );
    layer(
      (x, y) => ((x - cx) / 31) ** 2 + ((y - top - 7 - ((x - cx) / 31) ** 2 * 2.5) / 4.6) ** 2 <= 1,
      (x, y) => -abs(y - top - 5) * 0.5 + (y < top + 7 ? 0 : -(y - top - 7) * 0.4),
      '#e8c46c',
      { tex: straw, drop: [2, 7, 0.6] },
    );
  }
  const metal = { base: 0.02, gain: 1.02 },
    gem = (x, y, c, r = 2) => {
      ball(x, y, r, r, c, { drop: [1, 1, 0.5] });
      set(x - 1, y - 1, '#ffffff');
    };
  if (o.style === 'crown') {
    const u = x => (x - cx) / (R + 2),
      low = x => top + 13 - u(x) ** 2 * 3.5,
      peak = x => {
        const k = abs(((x - cx + 50) % 10) - 5) / 5;
        return low(x) - 7 - k ** 1.6 * 9;
      };
    layer(
      (x, y) => abs(u(x)) < 1 && y < low(x) && y > peak(x),
      (x, y) => 14 * sqrt(max(0, 1 - (u(x) * 0.96) ** 2)) + (y > low(x) - 2 || (y < low(x) - 5 && y > low(x) - 7) ? 1.4 : 0),
      o.trim,
      { ...metal, drop: [1, 4, 0.5], tex: (x, y) => (hash(x * 7 + y * 3) > 0.93 ? -0.25 : 0) },
    );
    for (const [d, c] of [
      [-10, '#4a90e0'],
      [0, '#e03844'],
      [10, '#4a90e0'],
    ])
      gem(cx + d, low(cx + d) - 4, c);
  }
  if (o.style === 'mitre') {
    const side = y => clamp((y + 6) / 24, 0, 1) ** 0.62 * (R + 2.4),
      low = x => top + 11 - ((x - cx) / R) ** 2 * 3;
    layer(
      (x, y) => y > -4 && y < low(x) && abs(x - cx) < side(y),
      (x, y) => 12 * sqrt(max(0, 1 - ((x - cx) / (R + 6)) ** 2)),
      '#ece4d4',
      { tex: (x, y) => (wave(x / 3) - 0.5) * 0.08, drop: [1, 4, 0.5] },
    );
    layer(
      (x, y) => y > -4 && y < low(x) && abs(x - cx) < side(y) && (y > low(x) - 6 || abs(x - cx) < 2.6 || abs(x - cx) > side(y) - 2),
      () => 2,
      o.trim,
      { ...metal, base: 0.1, drop: [1, 1, 0.4], tex: (x, y) => ((x + y) % 4 === 0 ? -0.14 : (1 - x / W) * 0.14) },
    );
    gem(cx, 9, '#a060f0', 2.6);
    for (const d of [-11, 0, 11]) gem(cx + d, low(cx + d) - 3, d ? '#e03844' : '#58b8f0', 1.7);
  }
  if (o.glasses)
    for (const [e, r] of [
      [near, 7],
      [far, 6.4],
    ]) {
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * 2 * PI,
          x = e + cos(a) * r,
          y = ey + sin(a) * 5.8;
        mix(x + 0.6, y + 1, '#2a1410', 0.22);
      }
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * 2 * PI;
        set(e + cos(a) * r, ey + sin(a) * 5.8, tone('#d8a440', 0.62 - 0.3 * cos(a) - 0.2 * sin(a) + (a > 3.6 && a < 4.4 ? 0.3 : 0)));
      }
      for (let i = 0; i < 4; i++) mix(e - 4 + i, ey - 1 - i, '#ffffff', 0.45);
    }
  if (o.glasses) for (let x = near + 7; x <= far - 6; x++) set(x, ey - 1, '#d8a440');
  if (o.cross) {
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20) * PI,
        x = cx - 9 * cos(a),
        y = 80 + sin(a) * 4;
      mix(x, y, o.fur ? '#f0c050' : '#6a4a34', 0.85);
    }
    layer(
      (x, y) => (abs(x - cx) < 1.6 && y > 83) || (abs(x - cx) < 4.6 && y > 85.4 && y < 88.6),
      (x, y) => -abs(x - cx) * 0.4,
      '#f0c050',
      { ...metal, base: 0.1, drop: [1, 2, 0.6] },
    );
  }

  const c = canvas(W, H),
    q = c.getContext('2d');
  B.forEach((col, i) => {
    q.fillStyle = col;
    q.fillRect(i % W, floor(i / W), 1, 1);
  });
  return c;
}

/** For what is met in the dark and has no face: an arch, and two eyes behind it. */
function paintDark() {
  const c = canvas(W, H),
    q = c.getContext('2d');
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const d = y > 42 ? abs(x + 0.5 - 40) : hypot(x + 0.5 - 40, y - 42),
        arch = d < 22,
        rim = !arch && d < 28,
        row = floor(y / 11),
        joint = y % 11 === 0 || (x + (row % 2) * 9) % 18 === 0;
      const key = rim && (y > 42 ? y % 9 === 0 : floor(atan2(y - 42, x - 40) * 9) !== floor(atan2(y - 42, x - 39) * 9)),
        lit = 1.05 - hypot(x - 10, y - 28) / 80 + dither(x, y) * 0.12 + (hash(row * 9 + floor((x + (row % 2) * 9) / 18)) - 0.5) * 0.16;
      q.fillStyle = arch
        ? blend('#06040c', '#38204c', clamp((y - 60) / 80 + dither(x, y) * 0.12 - 0.02 + (d > 19 ? 0.12 : 0), 0, 1))
        : blend('#120e1c', rim ? (key ? '#5a4858' : '#a88e94') : joint ? '#3a3044' : '#75626f', clamp(round(lit * 9) / 9, 0.1, 1));
      q.fillRect(x, y, 1, 1);
    }
  return c;
}

const painted = {};
/** The face of one of the people of the story, 40 x 48 and `k` times that, for which 2 is its own size. An unknown id shows a dark doorway. */
export function portrait(id, x, y, k = 2) {
  const f = faceOf(id) || 'dark',
    c = (painted[f] ||= f === 'dark' ? paintDark() : paintFace(FACES[f])),
    w = (W / 2) * k,
    h = (H / 2) * k;
  panel(x - 2, y - 2, w + 4, h + 4, '#a88654', '#0a080e');
  g.drawImage(c, x, y, w, h);
  if (f !== 'dark') return;
  const near = sin(ui.now / 1700) > -0.8 && ui.now % 3900 > 160;
  if (near)
    for (const i of [0, 7]) {
      rect(x + (16 + i) * k, y + 25 * k, 2 * k, k, '#ffb050');
      rect(x + (16 + i) * k, y + 25 * k, k, k, '#fff0a0');
    }
  const f1 = floor(ui.now / 120) % 3;
  rect(x + 4 * k, y + (13 - (f1 % 2)) * k, 2 * k, (4 + (f1 % 2)) * k, '#ff8a28');
  rect(x + 4 * k, y + 14 * k, k, 2 * k, '#ffe98a');
  rect(x + 4 * k, y + 17 * k, 2 * k, 4 * k, '#5c3a28');
}
