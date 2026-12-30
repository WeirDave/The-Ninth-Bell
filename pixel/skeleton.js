// The skeleton in an opened coffin, worked out as a relief: how far each point of it stands out, and how much light falls on it. fittings.js cuts
// it into thin plates that stand one before the other, so that it is round from every side. walk.js draws one that lies on its back straight from the relief. No drawing.
import { noise } from './noise.js';

/** Its size in points, of which there are 128 to a square, and how many plates it is cut into. The outer columns and the lowest row stay empty. */
export const WIDE = 40,
  HIGH = 122,
  PLATES = 10;
/** How far one plate stands before the next, in points. */
const APART = 1,
  MID = WIDE / 2;

function carve() {
  const z = new Float32Array(WIDE * HIGH).fill(-1),
    tint = new Float32Array(WIDE * HIGH).fill(1);
  const put = (x, y, h, m = 1) => {
    if (x < 1 || y < 1 || x >= WIDE - 1 || y >= HIGH || h <= z[y * WIDE + x]) return;
    z[y * WIDE + x] = h;
    tint[y * WIDE + x] = m;
  };
  const each = f => {
    for (let y = 0; y < HIGH; y++) for (let x = 0; x < WIDE; x++) f(x, y, x + 0.5 - MID, y + 0.5);
  };
  /** A bone from one point to another, as thick as `r` and `s` at its ends, lying `at` over the ground. `x` counts from the middle. */
  const bone = (x0, y0, x1, y1, r, s = r, at = 0, to = at) => {
    const a = x1 - x0,
      b = y1 - y0,
      n = a * a + b * b || 1;
    each((X, Y, x, y) => {
      const t = Math.max(0, Math.min(1, ((x - x0) * a + (y - y0) * b) / n)),
        q = 1 - (Math.hypot(x - x0 - a * t, y - y0 - b * t) / (r + (s - r) * t)) ** 2;
      if (q > 0) put(X, Y, at + (to - at) * t + (r + (s - r) * t) * Math.sqrt(q));
    });
  };
  const ball = (cx, cy, rx, ry, rz, at = 0) =>
    each((X, Y, x, y) => {
      const q = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2;
      if (q > 0) put(X, Y, at + rz * Math.sqrt(q));
    });
  /** A long bone with a knob at either end. */
  const long = (x0, y0, x1, y1, r, at, knob = r + 0.9) => {
    bone(x0, y0, x1, y1, r, r, at);
    ball(x0, y0, knob, knob, knob, at);
    ball(x1, y1, knob, knob, knob, at);
  };

  // The spine, one bone after the other, up into the neck.
  for (let y = 48; y < 97; y += 4) {
    ball(0, y, 2.5, 1.7, 2, 0.4);
    bone(-3.2, y + 0.2, 3.2, y + 0.2, 0.7, 0.7, 0.2);
  }
  // Six ribs to a side. They come round from the back, and hang a little.
  for (const e of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const w = [7.4, 9.2, 10.2, 10.6, 10.2, 9][k],
        y = 85 - k * 4.1,
        from = k < 5 ? 0.12 : 0.42;
      let last = null;
      for (let i = 0; i <= 8; i++) {
        const a = from * 1.6 + ((1.62 - from * 1.6) * i) / 8,
          p = [e * w * Math.sin(a), y - 3.4 * Math.sin(a * 1.25) + (k > 3 ? (1 - Math.sin(a)) * 2 : 0), 1 + 5 * Math.cos(a)];
        if (last) bone(last[0], last[1], p[0], p[1], 1.15, 1.15, last[2], p[2]);
        last = p;
      }
    }
    bone(e * 1.5, 88, e * 12.5, 89.5, 1.2, 1.4, 4.6, 3);
    // The arms hang down. Below the elbow there are two bones.
    long(e * 13.6, 87.5, e * 13.4, 66, 1.6, 2, 2.5);
    bone(e * 12.6, 64, e * 12, 48, 1.05, 1, 2.4);
    bone(e * 14.6, 64, e * 14.2, 48, 0.95, 0.9, 2);
    ball(e * 13, 46.5, 2.5, 1.8, 2, 2);
    for (let i = 0; i < 4; i++) {
      const x = e * (10.6 + i * 1.7);
      bone(x, 44.6, x - e * 0.4, 38.5 + Math.abs(i - 1.4) * 1.1, 0.75, 0.6, 2.4);
    }
    bone(e * 10.8, 45, e * 9.4, 41.5, 0.8, 0.6, 3);
    // The hip: a wing, and below it the ring that the leg hangs from.
    bone(e * 2, 46.5, e * 8.4, 52, 2.2, 1.7, 1.4);
    bone(e * 8.4, 52, e * 8.6, 46, 1.7, 2, 1.6);
    bone(e * 2.4, 47.5, e * 8, 47, 2, 2, 1);
    bone(e * 7, 44.5, e * 1.2, 40.5, 1.4, 1.3, 1.8);
    bone(e * 7.6, 44.5, e * 4.8, 38.4, 1.3, 1, 0.8);
    bone(e * 4.8, 38.4, e * 1.2, 40.5, 1, 1.2, 0.8);
    long(e * 8, 43, e * 6.6, 24.5, 1.75, 1.4, 2.6);
    ball(e * 6.5, 23, 2.2, 2.2, 2, 3);
    long(e * 6.3, 20.5, e * 6, 6, 1.5, 1.4, 2.2);
    bone(e * 9, 19.5, e * 8.4, 6, 0.75, 0.75, 0.8);
    ball(e * 6.6, 4.2, 2.6, 2.2, 3, 2);
    for (let i = 0; i < 4; i++) bone(e * (5.6 + i * 0.8), 4, e * (4.9 + i * 2), 2.2, 0.9, 0.8, 4);
  }
  bone(0, 87, 0, 73, 1.9, 1.3, 5);

  // The skull hangs to one side, and its jaw has dropped.
  const c = Math.cos(0.13),
    s = Math.sin(0.13),
    turned = (x, y) => [x * c - (y - 97) * s, x * s + (y - 97) * c];
  each((X, Y, a, b) => {
    const [x, y] = turned(a - 0.4, b),
      round = (cx, cy, rx, ry, rz, at) => {
        const q = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2;
        return q > 0 ? at + rz * Math.sqrt(q) : -1;
      },
      dome = round(0, 13.4, 8.7, 8.4, 6, 3.4),
      cheeks = round(0, 8.2, 7.4, 3.6, 5, 3.4),
      upper = round(0, 5, 4.7, 3.4, 5, 3.4),
      jaw = Math.max(round(0, -0.6, 4.7, 2.5, 5, 3), Math.abs(x) > 3.6 ? round(Math.sign(x) * 4.6, 2.8, 1.5, 4.4, 2.6, 3) : -1),
      h = Math.max(dome, cheeks, upper, jaw);
    if (h < 0) return;
    const eye = Math.hypot((Math.abs(x) - 3.5) / 2.6, (y - 10.6 + Math.abs(x) * 0.12) / 2.7) < 1,
      nose = y > 5.8 && y < 8.8 && Math.abs(x) < (9.2 - y) * 0.52,
      mouth = y > 1.3 && y < 2.8 && Math.abs(x) < 3.9;
    if (eye || nose || mouth) return put(X, Y, Math.max(3, h - 4), 0.13);
    // Teeth, above and below the open mouth.
    const teeth = (y >= 2.8 && y < 4.6) || (y > -0.4 && y <= 1.3),
      gap = teeth && Math.abs(x) < 4 && (((x + 20) % 2) + 2) % 2 < 0.7;
    put(X, Y, h, gap ? 0.45 : teeth && Math.abs(x) < 4 ? 1.12 : 1);
  });

  const light = new Float32Array(WIDE * HIGH),
    at = (x, y) => (x < 0 || y < 0 || x >= WIDE || y >= HIGH ? -1 : z[y * WIDE + x]),
    slope = q => Math.max(-2.2, Math.min(2.2, q));
  for (let y = 0; y < HIGH; y++)
    for (let x = 0; x < WIDE; x++) {
      const i = y * WIDE + x;
      if (z[i] < 0) continue;
      const nx = slope(Math.max(0, at(x - 1, y)) - Math.max(0, at(x + 1, y))) / 1.6,
        ny = slope(Math.max(0, at(x, y - 1)) - Math.max(0, at(x, y + 1))) / 1.6,
        l = Math.max(0, (-0.45 * nx + 0.6 * ny + 0.66) / Math.hypot(nx, ny, 1)),
        // What lies far back gets less light, and old bone has stains.
        far = 0.62 + Math.min(1, z[i] / 6) * 0.38,
        stain = 0.93 + noise(x >> 1, y >> 1) * 0.12;
      light[i] = tint[i] < 0.2 ? tint[i] : Math.max(0.14, (0.26 + 0.92 * l) * far * stain * tint[i]);
    }
  return { z, light };
}
let made = null;
/** The light on plate `k` at a point, or 0 where the plate has a hole. `u` and `v` are in 64ths of a square, from the lower left corner. */
export function skeletonAt(k, u, v) {
  made ||= carve();
  const x = Math.floor(u * 2),
    y = Math.floor(v * 2);
  if (x < 0 || y < 0 || x >= WIDE || y >= HIGH) return 0;
  const i = y * WIDE + x;
  return made.z[i] >= 0 && made.z[i] >= k * APART ? made.light[i] : 0;
}
/** How far a point stands out, in points, or -1 where there is no bone. `x` and `y` are in points from the lower left corner. */
export function heightAt(x, y) {
  made ||= carve();
  return x < 0 || y < 0 || x >= WIDE || y >= HIGH ? -1 : Math.min(PLATES, made.z[y * WIDE + x]);
}
/** Where plate `k` lies, from and to, counted from the back of the skeleton in squares. */
export const plateAt = k => [(k * APART) / 128, ((k + 1) * APART) / 128];
