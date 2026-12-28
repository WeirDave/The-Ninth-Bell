// The four graphics settings, which of them a computer gets at first, and how many pictures a second are drawn.

/**
 * What each setting costs. `map` and `moon` are the sizes of the two shadow maps, and 0 means that the light in the hand throws no shadow. `edges` is how
 * often an edge is sampled to make it smooth, `lamps` is how many lamps shine at the same time, and `glow` is the light around bright things.
 */
export const QUALITY = {
  low: { n: 'Low', map: 0, moon: 1024, edges: 0, lamps: 5, glow: false },
  medium: { n: 'Medium', map: 512, moon: 2048, edges: 2, lamps: 8, glow: true },
  high: { n: 'High', map: 1024, moon: 2048, edges: 4, lamps: 12, glow: true },
  ultra: { n: 'Ultra', map: 1024, moon: 4096, edges: 4, lamps: 12, glow: true },
};
export const quality = q => Object.hasOwn(QUALITY, q) ? q : 'ultra';
/**
 * The setting for a computer that needs `ms` milliseconds for one picture of the title at High. A picture of the town costs a few times as much as one of
 * the title, and it has to be ready 60 times a second.
 */
export const suits = ms => ms < 3 ? 'ultra' : ms < 6 ? 'high' : ms < 14 ? 'medium' : 'low';
/** The middle one of a few timings, so that a single hiccup does not count. `draw` must return only when the picture is finished. */
export function timing(draw, now = () => performance.now(), most = 700) {
  const L = [], t0 = now(); draw(); draw(); /* the first ones prepare things */ while (L.length < 9 && now() - t0 < most) { const t = now(); draw(); L.push(now() - t); }
  if (!L.length) return now() - t0; return L.sort((a, b) => a - b)[L.length >> 1];
}
export const LIMITS = [['None', 0], ['60 a second', 60], ['30 a second', 30]];
/** Says for each picture that the screen could show whether it is to be drawn, so that there are `fps` a second on average on any screen. */
export class Pace {
  next = 0;
  due(n, fps) { if (!fps) { this.next = n; return true; } if (n < this.next - 1) return false; this.next = Math.max(this.next + 1000 / fps, n); return true; }
}
