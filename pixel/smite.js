// The hammer of light that Smite brings down on an enemy: its shape, its swing and how it is drawn. It is far larger than a person, so that nobody takes it for the weapon in the caster's hand.
import { clamp } from './draw.js';
/** When the hammer lands and when it is gone, in milliseconds after it appears. */
export const LANDS = 360,
  GONE = 760;
/** From the end of the handle to the middle of the head, and half the size of the head along the handle and along the blow. */
const LONG = 58,
  WIDE = 13,
  DEEP = 20;
/** The colour at a place on the hammer, or undefined beside it. `u` runs along the handle from its end, and `v` in the direction of the blow. */
export function hammer(u, v) {
  const a = Math.abs(u - LONG),
    b = Math.abs(v);
  if (a <= WIDE && b <= DEEP) {
    const plate = b > DEEP - 5;
    if (!plate && a > WIDE - 2) return undefined;
    if (a > (plate ? WIDE - 1 : WIDE - 3) || b > DEEP - 1) return '#8a5a1c';
    if (plate) return u > LONG + 4 ? '#fff4c0' : u < LONG - 5 ? '#c88a2c' : '#ffd860';
    // A star of eight points on the side of the head.
    if (a + b < 6 && (a < 1.5 || b < 1.5 || Math.abs(a - b) < 1)) return '#ffffff';
    return u > LONG + 3 ? '#ffffff' : u < LONG - 4 ? '#d8a848' : '#ffeca8';
  }
  if (u >= 0 && u < LONG && b <= (u < 5 ? 3.5 : 2)) {
    if (u < 5) return b > 2.5 ? '#8a5a1c' : '#ffd860';
    return b > 1.2 ? '#8a5a1c' : (u >> 2) % 3 ? '#f0c060' : '#fff4c0';
  }
  return undefined;
}
/** How far the hammer is raised at a moment, in radians: 0 lies flat, with its face on the enemy. It is drawn back a little before it falls. */
export function raised(ms) {
  if (ms >= LANDS) return 0;
  const back = clamp(ms / 210, 0, 1),
    fall = clamp((ms - 230) / (LANDS - 230), 0, 1);
  return (1.25 + 0.5 * back * (2 - back)) * (1 - fall * fall);
}
const frames = new Map(),
  SIZE = 156,
  MID = SIZE / 2;
/** The hammer raised by `a`, drawn once for every angle that is needed. The end of its handle is in the middle of the picture. */
function frame(a) {
  const key = Math.round(a * 24);
  if (frames.has(key)) return frames.get(key);
  const c = document.createElement('canvas'),
    p = c.getContext('2d'),
    cos = Math.cos(key / 24),
    sin = Math.sin(key / 24);
  c.width = c.height = SIZE;
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const X = x - MID,
        Y = y - MID,
        col = hammer(-X * cos - Y * sin, -X * sin + Y * cos);
      if (!col) continue;
      p.fillStyle = col;
      p.fillRect(x, y, 1, 1);
    }
  frames.set(key, c);
  return c;
}
/** Draws the hammer `ms` after it appeared, so that its face lands on (x, y). */
export function drawSmite(g, x, y, ms) {
  if (ms < 0 || ms > GONE) return;
  const px = Math.round(x + LONG - MID),
    py = Math.round(y - DEEP - MID),
    put = (at, a) => {
      g.globalAlpha = a;
      g.drawImage(frame(raised(at)), px, py);
    };
  if (ms < LANDS) {
    // While it falls, it leaves a trail of light.
    if (ms > 240)
      for (const [d, a] of [
        [54, 0.15],
        [36, 0.25],
        [18, 0.4],
      ])
        put(ms - d, a);
    put(ms, clamp(ms / 120, 0, 1));
  } else {
    const k = (ms - LANDS) / (GONE - LANDS);
    put(ms, clamp(2 - k * 2, 0, 1));
    // Rays leave the place where it struck.
    g.fillStyle = '#fff4c0';
    for (let i = 0; i < 12; i++) {
      const A = (i / 12) * Math.PI * 2 + 0.13,
        far = 12 + 34 * Math.sqrt(k) + (i % 2) * 8;
      g.globalAlpha = 1 - k;
      for (let r = far - 9 * (1 - k); r < far; r++)
        g.fillRect(Math.round(x + Math.cos(A) * r), Math.round(y + Math.sin(A) * r * 0.6), 2, 2);
    }
  }
  g.globalAlpha = 1;
}
