// What hangs in the air of the halls and lies on their floors: mist, dust, soot, steam, the shimmer of heat, and water. It is only for the eye, and no rule reads it.
// It is painted over the finished picture of walk.js, from how far away each point of it is, and touches no document.

/** The setting "Mist in the halls": 0 is Off, 1 is Light, 2 is Heavy. `tired` is set where the computer is too slow for it (see `pace` in walk.js), until the party comes to another level or the setting is touched again. */
export const mist = { amount: 1, tired: false };
export const AMOUNTS = ['Off', 'Light', 'Heavy'];
/** The amount in saved settings. Version 4.15.0 kept true or false. */
export const amountOf = n => (n === false ? 0 : AMOUNTS[n] ? n : 1);
/** The names on the screen in the order in which clicks go through them. */
export const nextAmount = n => (n === 1 ? 2 : n === 2 ? 0 : 1);
const FORCE = [0, 1, 1.9],
  MOST = [0, 0.5, 0.66];
export const airOn = () => mist.amount > 0 && !mist.tired;

/**
 * c: the colour in white light. a: how much the banks hide near the floor, where they are thickest. gap: how much clear floor lies between them. flow: squares in a second.
 * hang: the banks are smoke, which gathers under the ceiling.
 * haze: what hangs between the eye and the far end of a hall, and `up` how high it stands, as a part of the picture. wet: how much of the floor is under water, `film` how much of the rest shines.
 */
const AIRS = {
  undercroft: { c: [138, 180, 206], a: 0.8, gap: 0.42, flow: 0.1, haze: 0.04, up: 0.5, wet: 0.3, film: 0.22, own: 0.17 },
  ossuary: {
    c: [206, 190, 156],
    a: 0.34,
    gap: 0.3,
    flow: 0.035,
    haze: 0.15,
    up: 0.5,
    wet: 0,
    film: 0,
    own: 0.12,
    motes: 90,
    mote: [235, 220, 180],
  },
  foundry: {
    c: [74, 70, 80],
    a: 0.8,
    gap: 0.36,
    flow: 0.16,
    haze: 0.05,
    up: 0.5,
    hang: true,
    wet: 0.12,
    film: 0.1,
    own: 0.1,
    motes: 34,
    mote: [16, 12, 14],
    heat: true,
  },
  bell: { c: [132, 108, 246], a: 0.74, gap: 0.34, flow: 0.07, haze: 0.045, up: 0.5, wet: 0.12, film: 0.14, own: 0.17, heat: true },
};
/** Two sheets lie close to the floor and two drift overhead, each with its height and its share. The highest is above the ceiling of a corridor, so only rooms show it. */
const SHEETS = [
  [0.05, 0.8],
  [0.16, 0.6],
  [1.05, 0.5],
  [1.6, 0.5],
];
/** Banks that stand across the view, one behind the other: how many, how far apart, and how high they reach, which is the ceiling of a room. They are what makes it mist and not a grey floor, and far cheaper than following every ray through a cloud. */
const ROWS = 5,
  APART = 1.7,
  FIRST = 1.1,
  HIGH = 2.1,
  CEILING = 1.25;
const N = 512,
  TILE = 10,
  FARTHEST = 11,
  SOFT = 0.5,
  SPAN = 16,
  LEVELS = 22,
  TAU = Math.PI * 2;

let banks = null;
/** Two smooth patterns that repeat without a seam. Stretched, they make banks with clear floor between them, where plain noise looks like dirty glass. */
function patterns() {
  if (banks) return banks;
  let s = 9176;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const make = octaves => {
    const f = new Float32Array(N * N);
    let sum = 0;
    for (const [n, w] of octaves) {
      const L = Float32Array.from({ length: n * n }, r);
      sum += w;
      const at = Array.from({ length: N }, (_, i) => {
        const p = (i / N) * n,
          a = p | 0,
          t = p - a;
        return [a, (a + 1) % n, t * t * (3 - 2 * t)];
      });
      for (let y = 0; y < N; y++) {
        const [c, d, q] = at[y];
        for (let x = 0; x < N; x++) {
          const [a, b, p] = at[x];
          f[y * N + x] += w * ((L[c * n + a] * (1 - p) + L[c * n + b] * p) * (1 - q) + (L[d * n + a] * (1 - p) + L[d * n + b] * p) * q);
        }
      }
    }
    return f.map(v => Math.max(0, Math.min(1, (v / sum - 0.5) * 2.1 + 0.5)));
  };
  return (banks = {
    a: make([
      [8, 1],
      [17, 0.6],
      [37, 0.3],
    ]),
    b: make([
      [13, 1],
      [29, 0.6],
      [61, 0.25],
    ]),
    pools: make([
      [11, 1],
      [23, 0.45],
      [53, 0.16],
    ]),
  });
}

/**
 * Where the picture has to stay clear, as [column, row, half the width, half the height, how much mist may stay]: everything that somebody has to find, use or step over.
 * A thing that nobody has found is left out, or the clear patch would give it away. A wire that can only just be made out is as clear as it can be seen.
 */
function clearings(V) {
  const { D, PF, hor, ez } = V,
    L = [],
    open = (x, y, z, w, h, least) => {
      const [t, m] = place(V, x, y);
      if (t > 0.35 && t < 12) L.push([m, hor + ((ez - z) * PF) / t, (w * PF) / t, (h * PF) / t, least]);
    };
  for (const S of D.spots)
    if (!S.t.hidden || S.t.found) {
      if (S.wire) {
        if (!S.t.used) open(S.x, S.y, 0.13, 0.85, 0.32, 0.12);
      } else if (S.deep !== undefined) open(S.x + S.dx * 0.7, S.y + S.dy * 0.7, S.t.k === 'up' ? 0.4 : -0.05, 0.8, 0.75, 0.25);
      else open(S.x, S.y, S.t.k === 'note' ? 0.45 : 0.35, 0.5, 0.6, 0.2);
    }
  // The water of the cistern, and the words on its wall, are what the room is there for.
  for (const P of D.pools || []) open((P.x0 + P.x1) / 2, (P.y0 + P.y1) / 2, 0.35, 4.4, 1.3, 0.3);
  for (const C of D.chests) open(C.x, C.y, C.z + 0.15, 0.55, 0.5, 0.2);
  for (const d of D.doors) if (!d.thing || d.thing.found || d.thing.strong) open(d.x + 0.5, d.y + 0.5, 0.5, 0.7, 0.75, 0.4);
  for (const [x, y, how] of V.faint) open(x, y, 0.13, 0.85, 0.32, 1 - 0.88 * how);
  return L;
}

let pull = [0, 0],
  drift = [0, 0],
  was = 0,
  acc = null,
  line = null,
  stood = null,
  gone = 0;
const lights = Array.from({ length: ROWS }, () => []);
const hash = n => {
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
};
/** The light at a place, smoothed between the points of the map. */
let sr = 0,
  sg = 0,
  sb = 0;
function sample(V, x, y) {
  const { LR, LG, LB, LW, LH, LT } = V;
  let a = x * LT - 0.5,
    b = y * LT - 0.5;
  a = a < 0 ? 0 : a > LW - 2.01 ? LW - 2.01 : a;
  b = b < 0 ? 0 : b > LH - 2.01 ? LH - 2.01 : b;
  const i = a | 0,
    j = b | 0,
    p = a - i,
    q = b - j,
    k = j * LW + i,
    l = k + LW,
    A = (1 - p) * (1 - q),
    B = p * (1 - q),
    C = (1 - p) * q,
    E = p * q;
  sr = LR[k] * A + LR[k + 1] * B + LR[l] * C + LR[l + 1] * E;
  sg = LG[k] * A + LG[k + 1] * B + LG[l] * C + LG[l + 1] * E;
  sb = LB[k] * A + LB[k + 1] * B + LB[l] * C + LB[l + 1] * E;
}
const blend = (c, r, g, b, A) => {
  const I = 256 - A;
  return (
    (0xff000000 |
      (((Math.imul(c & 0xff00ff, I) + Math.imul((b << 16) | r, A)) >>> 8) & 0xff00ff) |
      ((((c >>> 8) & 255) * I + g * A) & 0xff00)) >>>
    0
  );
};

/**
 * Paints the air over the picture. `V` is the picture of walk.js: its points, how far away they are, the eye, and the map of light.
 * V.bell is the way to the last bell as [x, y, nearness], or null where there is none; the mist creeps along it. V.faint lists wires that can only just be made out, as [x, y, how clearly].
 */
export function drawMist(V) {
  if (!airOn()) return;
  const { D } = V,
    T = AIRS[V.bell ? 'bell' : D.level.area] || AIRS.undercroft,
    P = patterns(),
    force = FORCE[mist.amount];
  const s = Math.min(0.1, Math.max(0, (V.clock - was) / 1000));
  was = V.clock;
  // Towards the bell the mist turns slowly, so that it does not jump at a corner.
  const to = V.bell || [0.8, 0.6],
    k = Math.min(1, s * 0.8);
  pull[0] += (to[0] - pull[0]) * k;
  pull[1] += (to[1] - pull[1]) * k;
  drift[0] += pull[0] * T.flow * s;
  drift[1] += pull[1] * T.flow * s;
  // The banks keep their places while the party walks towards them. Only steps forward count, since a turn would make all of them rush past.
  if (stood) {
    const a = V.ex - stood[0],
      b = V.ey - stood[1];
    if (Math.hypot(a, b) < 1) gone += a * V.ca + b * V.sa;
  }
  stood = [V.ex, V.ey];
  if (T.heat) shimmer(V);
  if (T.wet) water(V, T, P);
  const clear = clearings(V);
  veil(V, T, P, force * (V.bell ? 0.8 + 0.5 * V.bell[2] : 1), clear);
  if (T.heat) steam(V, force, clear);
  if (T.motes) motes(V, T, force);
}
function veil(V, T, P, force, clear) {
  const { out, zb, PW, PH, PF, detail: B, hor, ex, ey, ez, ca, sa, fogL, fogR, fogG, fogB, FT, pay, clock } = V,
    W = (PW / B) | 0,
    most = MOST[mist.amount],
    [cr, cg, cb] = T.c,
    own = T.own;
  if (acc?.[0].length !== W) acc = Array.from({ length: 7 }, () => new Float32Array(W));
  const [aA, aR, aG, aB, keep, deep, far] = acc,
    Q = N / TILE,
    a1 = P.a,
    a2 = P.b,
    angle = Math.atan2(sa, ca) + TAU;
  // The haze is worked out once for each step of distance. It takes the light that is everywhere.
  const F = (FARTHEST * 2 * FT) | 0,
    hz = new Float32Array(F + 1);
  for (let i = 0; i <= F; i++) hz[i] = 1 - Math.exp(-Math.max(0, i / FT - 1.2) * T.haze * force);
  const rise = Math.max(1, T.up * PH),
    gain = 1.5 / (1 - T.gap),
    hr = cr * (V.D.mood.amb[0] * 0.75 + own),
    hg = cg * (V.D.mood.amb[1] * 0.75 + own),
    hb = cb * (V.D.mood.amb[2] * 0.75 + own);
  // The light on the banks, at every SPAN points across each of them.
  const Z = [],
    first = Math.floor(gone / APART),
    edge = gone / APART - first;
  for (let n = 0; n < ROWS; n++) {
    const t = FIRST + (n + 1 - edge) * APART - 0.9,
      f = (t * FT) | 0,
      g = lights[n],
      id = first + n + 1;
    let o = 0;
    for (let i = 0; i <= W + SPAN; i += SPAN) {
      const s = (Math.min(i, W) * B - PW / 2) / PF;
      sample(V, ex + (ca - sa * s) * t, ey + (sa + ca * s) * t);
      g[o++] = (sr * fogL[f] + fogR[f] + own) * cr;
      g[o++] = (sg * fogL[f] + fogG[f] + own) * cg;
      g[o++] = (sb * fogL[f] + fogB[f] + own) * cb;
    }
    // Whole turns of the pattern go into a whole turn of the party, so there is no seam to the east.
    const turns = Math.max(1, Math.round(((t * TAU) / TILE) * 1.1)),
      k = (turns * N) / TAU;
    Z.push({
      t,
      g,
      a: T.a * 1.15 * force * Math.min(1, (t - 0.35) / 1.1) * Math.min(1, (FIRST + ROWS * APART - 0.9 - t) / APART + 0.25),
      u: (angle + hash(id) * TAU + ((clock / 1000) * T.flow * (id & 1 ? 0.5 : -0.35)) / t) * k,
      du: (B / PF) * k,
      half: (PW / 2 / PF) * k,
      v: hash(id + 77) * N,
    });
  }
  // The mist is soft, so it is worked out for every other row of dots, and each result serves two of them.
  for (let y = 0; y + B <= PH; y += B * 2) {
    const dy = y + B - hor,
      row = y * PW,
      high = dy >= 0 ? 1 : dy > -rise ? (1 + dy / rise) ** 1.5 : 0;
    // The farthest point of every stretch, so that whatever stands wholly behind a wall is left out at once.
    let top = 0;
    for (let i = 0, o = row; i < W; i++, o += B) {
      const d = (deep[i] = zb[o]),
        z = (d * FT) | 0,
        h = hz[z < F ? z : F] * high;
      aA[i] = h;
      aR[i] = h * hr;
      aG[i] = h * hg;
      aB[i] = h * hb;
      if (d > top) top = d;
      if ((i & (SPAN - 1)) === SPAN - 1 || i === W - 1) {
        far[(i / SPAN) | 0] = top;
        top = 0;
      }
    }
    for (let n = 0; n < ROWS; n++) {
      const { t, g, a, u: U, du, half, v: V0 } = Z[n];
      let z = ez - (dy * t) / PF;
      if (T.hang) z = Math.max(0, CEILING - z);
      if (z < 0 || z > HIGH || a <= 0) continue;
      // Up to the eyes more and more of the pattern falls away. From there to the ceiling it stays in torn wisps, or the party would look over the mist instead of standing in it.
      const cut = T.gap - 0.06 + Math.min(0.2, z * z * 0.8),
        thick = a * Math.max(0.6, 1 - z * 0.5) * Math.min(1, (HIGH - z) * 4),
        v = ((V0 + z * Q * 1.9) & 511) << 9,
        w2 = ((V0 * 3 + z * Q * 2.6 - (clock / 1000) * T.flow * Q * 0.5) & 511) << 9;
      let u = U - half + 1048576,
        p = u * 1.31 + V0;
      const dp = du * 1.31;
      for (let i = 0, k = 0; i < W; k += 3) {
        const e = Math.min(W, i + SPAN),
          m = 1 / SPAN;
        if (far[(i / SPAN) | 0] <= t) {
          u += du * (e - i);
          p += dp * (e - i);
          i = e;
          continue;
        }
        let r = g[k],
          gg = g[k + 1],
          b = g[k + 2];
        const dr = (g[k + 3] - r) * m,
          dg = (g[k + 4] - gg) * m,
          db = (g[k + 5] - b) * m;
        for (; i < e; i++, u += du, p += dp, r += dr, gg += dg, b += db) {
          const gap = deep[i] - t;
          if (gap <= 0) continue;
          let w = (a1[v | (u & 511)] * 0.6 + a2[w2 | (p & 511)] * 0.4 - cut) * gain;
          if (w <= 0) continue;
          if (w > 1) w = 1;
          w *= thick;
          if (gap < SOFT) w *= gap / SOFT;
          aA[i] += w;
          aR[i] += w * r;
          aG[i] += w * gg;
          aB[i] += w * b;
        }
      }
    }
    if (dy > 1 || dy < -1)
      for (let n = 0; n < SHEETS.length; n++) {
        const t = ((ez - SHEETS[n][0]) * PF) / dy;
        if (t > FARTHEST || t < 0.1) continue;
        // A ray that comes in flat goes a long way through the mist, and one straight down hardly any.
        const f = (t * FT) | 0,
          L = fogL[f],
          hR = fogR[f] + own,
          hG = fogG[f] + own,
          hB = fogB[f] + own,
          thick = T.a * force * SHEETS[n][1] * Math.min(1, 0.3 + t * 0.17) * Math.min(1, (FARTHEST - t) / 5);
        const st = t / PF,
          left = (B / 2 - PW / 2) * st,
          x0 = ex + ca * t - sa * left,
          z0 = ey + sa * t + ca * left,
          sx = -sa * st * B,
          sz = ca * st * B;
        let u = (x0 - drift[0] + n * 3.7) * Q + 1048576,
          v = (z0 - drift[1] + n * 1.9) * Q + 1048576,
          p = (x0 - drift[0] * 0.45 + drift[1] * 0.5) * Q + 1048576,
          q = (z0 - drift[1] * 0.45 - drift[0] * 0.5 + n * 2.3) * Q + 1048576;
        const du = sx * Q,
          dv = sz * Q;
        sample(V, x0, z0);
        let r0 = sr * L + hR,
          g0 = sg * L + hG,
          b0 = sb * L + hB;
        for (let i = 0; i < W;) {
          const e = Math.min(W, i + SPAN),
            m = 1 / (e - i);
          sample(V, x0 + sx * e, z0 + sz * e);
          const r1 = sr * L + hR,
            g1 = sg * L + hG,
            b1 = sb * L + hB,
            dr = (r1 - r0) * m,
            dg = (g1 - g0) * m,
            db = (b1 - b0) * m;
          if (far[(i / SPAN) | 0] <= t) {
            const n = e - i;
            u += du * n;
            v += dv * n;
            p += du * n;
            q += dv * n;
            i = e;
            r0 = r1;
            g0 = g1;
            b0 = b1;
            continue;
          }
          for (; i < e; i++, u += du, v += dv, p += du, q += dv, r0 += dr, g0 += dg, b0 += db) {
            const gap = deep[i] - t;
            if (gap <= 0) continue;
            let w = (a1[((v & 511) << 9) | (u & 511)] * 0.6 + a2[((q & 511) << 9) | (p & 511)] * 0.4 - T.gap) * gain;
            if (w <= 0) continue;
            if (w > 1) w = 1;
            w *= thick;
            if (gap < SOFT) w *= gap / SOFT;
            aA[i] += w;
            aR[i] += w * r0 * cr;
            aG[i] += w * g0 * cg;
            aB[i] += w * b0 * cb;
          }
          r0 = r1;
          g0 = g1;
          b0 = b1;
        }
      }
    keep.fill(1);
    for (const [m, h, w, k, least] of clear) {
      const e = ((y + B - h) / k) ** 2;
      if (e >= 1) continue;
      for (let i = Math.max(0, ((m - w) / B) | 0), j = Math.min(W, (m + w) / B); i < j; i++) {
        const d = e + ((i * B - m) / w) ** 2;
        if (d < 1) {
          const c = least + (1 - least) * d * d;
          if (c < keep[i]) keep[i] = c;
        }
      }
    }
    for (let i = 0; i < W; i++) {
      const w = aA[i];
      if (w < 0.008) {
        aA[i] = 0;
        continue;
      }
      const a = w / (1 + w * 0.55),
        r = aR[i] / w,
        g = aG[i] / w,
        b = aB[i] / w;
      aA[i] = (a > most ? most : a) * keep[i] * LEVELS;
      aR[i] = r > 255 ? 255 : r;
      aG[i] = g > 255 ? 255 : g;
      aB[i] = b > 255 ? 255 : b;
    }
    for (let two = 0; two < 2 && y + (two + 1) * B <= PH; two++) {
      const bay = ((y / B + two) & 3) << 2;
      for (let i = 0, o = row + two * B * PW; i < W; i++, o += B) {
        const n = (aA[i] + pay[bay | (i & 3)]) | 0;
        if (!n) continue;
        const A = ((n * 256) / LEVELS) | 0,
          I = 256 - A,
          rb = Math.imul((aB[i] << 16) | aR[i], A),
          gg = (aG[i] | 0) * A;
        for (let j = 0, k = o; j < B; j++, k += PW) {
          let c = out[k];
          out[k] = 0xff000000 | (((Math.imul(c & 0xff00ff, I) + rb) >>> 8) & 0xff00ff) | ((((c >>> 8) & 255) * I + gg) & 0xff00);
          if (B > 1) {
            c = out[k + 1];
            out[k + 1] = 0xff000000 | (((Math.imul(c & 0xff00ff, I) + rb) >>> 8) & 0xff00ff) | ((((c >>> 8) & 255) * I + gg) & 0xff00);
          }
        }
      }
    }
  }
}

/** Water on the floor shows what stands behind it upside down. The rest of a wet floor only shines a little. */
function water(V, T, P) {
  const { out, zb, PW, PH, PF, detail: B, hor, ex, ey, ez, ca, sa, D, clock } = V,
    H = Math.round(hor),
    Q = N / TILE,
    pools = P.pools,
    ripple = P.b,
    W = (PW / B) | 0,
    low = 1 - T.wet - T.film;
  if (H < 0 || H >= PH || ez < 0.2) return;
  const far = ez * PF,
    wave = (clock / 1000) * 9;
  for (let y = Math.max(0, Math.ceil((hor + far / 9) / B) * B); y + B <= PH; y += B) {
    const dy = y + B / 2 - hor,
      t = far / dy,
      st = t / PF,
      left = (B / 2 - PW / 2) * st,
      sx = -sa * st * B,
      sz = ca * st * B,
      x0 = ex + ca * t - sa * left,
      z0 = ey + sa * t + ca * left,
      near = Math.min(1, (9 - t) / 3),
      row = y * PW;
    let u = x0 * Q + 1048576,
      v = z0 * Q + 1048576;
    const du = sx * Q,
      dv = sz * Q;
    for (let i = 0, o = row; i < W; i++, o += B, u += du, v += dv) {
      const m = pools[((v & 511) << 9) | (u & 511)] - low;
      if (m <= 0) continue;
      const z = zb[o];
      if (z - t > 0.06 || t - z > 0.06) continue;
      const wet = m - T.film,
        X = x0 + sx * i,
        Y = z0 + sz * i;
      if (D.ground[Math.floor(Y) * D.w + Math.floor(X)] > 3) continue;
      const tw = zb[H * PW + o - row],
        n = ripple[(((v * 1.7 + wave) & 511) << 9) | ((u * 1.7) & 511)] - 0.5,
        up = (2 * hor - y + (2 * far) / tw + n * (wet > 0 ? 9 : 26) * B * 0.5) | 0;
      if (up < 0 || up >= y) continue;
      // At its edge the water is thin and its rim catches the light.
      const c = out[up * PW + o - row],
        flat = Math.min(1, 0.45 + t * 0.12) * near,
        A = ((wet > 0 ? 0.34 + Math.min(0.38, wet * 5) : (0.2 * m) / T.film) * flat * 256) | 0,
        rim = wet > 0 && wet < 0.014 ? 1.5 : 1,
        I = ((wet > 0 ? 150 : 236) * rim) | 0;
      for (let j = 0, k = o; j < B; j++, k += PW)
        for (let h = 0; h < B; h++) {
          const q = out[k + h],
            r = ((q & 255) * I + (c & 255) * A) >> 8,
            g = (((q >>> 8) & 255) * I + ((c >>> 8) & 255) * A) >> 8,
            b = ((((q >>> 16) & 255) * I + ((c >>> 16) & 255) * A) >> 8) + (wet > 0 ? 5 : 0);
          out[k + h] = (0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r)) >>> 0;
        }
    }
  }
}

const place = (V, x, y) => {
  const a = x - V.ex,
    b = y - V.ey,
    t = a * V.ca + b * V.sa;
  return [t, V.PW / 2 + ((b * V.ca - a * V.sa) * V.PF) / t];
};
const hot = (V, kinds, far, most) =>
  V.D.lamps
    .filter(L => kinds.includes(L.kind) && V.seen(L))
    .map(L => [L, ...place(V, L.x, L.y)])
    .filter(q => q[1] > 0.5 && q[1] < far)
    .sort((a, b) => a[1] - b[1])
    .slice(0, most);
/** Over a furnace or a grate the picture behind the heat sways a little. What stands in front of it does not. */
function shimmer(V) {
  const { out, zb, PW, PH, PF, detail: B, hor, ez, clock } = V;
  line ||= new Uint32Array(4096);
  for (const [L, t, m] of hot(V, ['furnace', 'grate'], 6, 3)) {
    const k = PF / t,
      half = 0.38 * k,
      a = Math.max(0, (m - half) | 0),
      b = Math.min(PW, (m + half) | 0),
      n = b - a,
      y1 = Math.min(PH, (hor + (ez - (L.kind === 'grate' ? 0.05 : 0.3)) * k) | 0),
      y0 = Math.max(0, (hor + (ez - 0.8) * k) | 0);
    if (n < 8) continue;
    for (let y = y0; y < y1; y++) {
      const o = y * PW + a,
        lift = (y1 - y) / (y1 - y0 + 1),
        s = Math.sin(y / B / 3.1 + clock / 130) + Math.sin(y / B / 5.3 + clock / 210 + L.ph);
      const most = s * B * 0.55 * Math.min(1, lift * 5, (1 - lift) * 2.5) * mist.amount ** 0.5;
      if (most > -0.5 && most < 0.5) continue;
      line.set(out.subarray(o, o + n));
      for (let i = 0; i < n; i++) {
        const e = (Math.min(i, n - i) / n) * 5,
          q = i + Math.round(most * (e < 1 ? e : 1));
        if (q >= 0 && q < n && zb[o + i] > t - 0.3 && zb[o + q] > t - 0.3) out[o + i] = line[q];
      }
    }
  }
}
/** Steam rises out of the gratings and thins out under the ceiling. */
function steam(V, force, clear) {
  const { out, zb, PW, PH, PF, detail: B, hor, ez, pay, clock } = V,
    P = patterns().a;
  for (const [L, t, m] of hot(V, ['grate'], 9, 3))
    for (let i = 0; i < 5; i++) {
      const p = (clock / 3400 + i / 5 + L.ph * 0.13) % 1,
        k = PF / t,
        R = Math.min(52 * B, (0.13 + 0.24 * p) * k),
        n = m + Math.sin(i * 2.4 + clock / 1500) * 0.09 * k,
        h = hor + (ez - 0.06 - p * 0.95) * k;
      sample(V, L.x, L.y);
      const power = Math.sin(Math.PI * Math.min(1, p * 1.15)) * 0.42 * Math.min(1.4, force) * Math.min(1, t - 0.5),
        f = Math.min(1, 0.3 + sr * 0.5),
        r = (214 * f) | 0,
        g = (190 * f) | 0,
        b = (184 * f) | 0;
      if (power <= 0.02) continue;
      const by = clear.filter(q => Math.abs(q[0] - n) < q[2] + R && Math.abs(q[1] - h) < q[3] + R);
      for (let y = Math.max(0, Math.ceil((h - R) / B) * B); y < Math.min(PH - B + 1, h + R); y += B)
        for (let x = Math.max(0, Math.ceil((n - R) / B) * B); x < Math.min(PW - B + 1, n + R); x += B) {
          const a = (x - n) / R,
            c = (y - h) / R,
            d = a * a + c * c,
            o = y * PW + x;
          if (d >= 1 || zb[o] < t - 0.15) continue;
          let free = 1;
          for (const [X, Y, W, H, least] of by) {
            const q = ((x - X) / W) ** 2 + ((y - Y) / H) ** 2;
            if (q < 1) free = Math.min(free, least + (1 - least) * q * q);
          }
          const w =
              power * free * (1 - d) * (0.35 + P[((((c * 70 + i * 90 + p * 160) | 0) & 511) << 9) | (((a * 70 + i * 50) | 0) & 511)] * 1.1),
            A = ((((w * LEVELS + pay[(((y / B) & 3) << 2) | ((x / B) & 3)]) | 0) * 256) / LEVELS) | 0;
          if (A) for (let j = 0; j < B; j++) for (let e = 0; e < B; e++) out[o + j * PW + e] = blend(out[o + j * PW + e], r, g, b, A);
        }
    }
}
/** Flakes that hang in the air: pale dust, or soot that comes down. They keep their place in the hall as the party walks through them. */
function motes(V, T, force) {
  const { out, zb, PW, PH, PF, detail: B, hor, ex, ey, ez, clock } = V,
    n = (T.motes * force) | 0,
    S = 7,
    fall = T.mote[0] < 60 ? 0.05 : 0.012,
    wrap = (v, c) => c + ((((v - c) % S) + S * 1.5) % S) - S / 2;
  for (let i = 0; i < n; i++) {
    const x = wrap(hash(i * 3 + 1) * S + Math.sin(clock / 2900 + i) * 0.16, ex),
      y = wrap(hash(i * 3 + 2) * S + Math.cos(clock / 3700 + i * 2) * 0.16, ey),
      z = 0.05 + ((hash(i * 3 + 3) + 10 - (((clock / 1000) * fall) % 1)) % 1) * 1.1,
      [t, m] = place(V, x, y);
    if (t < 0.5) continue;
    const X = (m | 0) - ((m | 0) % B),
      h = (hor + ((ez - z) * PF) / t) | 0,
      Y = h - (h % B);
    if (X < 0 || Y < 0 || X + B > PW || Y + B > PH || zb[Y * PW + X] < t) continue;
    sample(V, x, y);
    const f = Math.min(1, 0.25 + sr * 1.1),
      A = T.mote[0] < 60 ? 190 : (60 + 170 * f) | 0;
    for (let j = 0; j < B; j++)
      for (let e = 0; e < B; e++) {
        const o = (Y + j) * PW + X + e;
        out[o] = blend(out[o], (T.mote[0] * f) | 0, (T.mote[1] * f) | 0, (T.mote[2] * f) | 0, A);
      }
  }
}
