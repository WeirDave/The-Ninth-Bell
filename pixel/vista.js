// The view from the bell tower on the title: where the moon, the hill with the abbey and the roofs of Vessen are, on a screen of 480 by 270. It is painted in
// belfry.js.

/** Where the picture ends and the buttons begin. */
export const FOOT = 216;
/** The brightness of the sky at a height, from 0 to 1 along the colours of the night. */
export const glow = y => Math.min(1, (y / 196) ** 1.7);
export const MOON = { x: 294, y: 98, r: 13, haze: 34 };
/** Its dark spots, as [x, y, width], measured from its middle. */
export const SEAS = [
  [-5, -4, 4],
  [4, 4, 3],
  [-3, 6, 2],
];
export const STARS = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 173 + 31) % 480,
  y: 30 + ((i * 67 + i * i * 3) % 110),
  bright: !(i % 5),
}));
/** The top of the hill at `x`. It is broad enough for the abbey. */
export const hillAt = x => 184 - 20 * Math.exp(-(((x - 204) / 95) ** 6)) - 4 * Math.sin(x / 47) * Math.min(1, Math.abs(x - 205) / 120);
/** The abbey of abbey.js: the foot of its door, and how large it is from so far away. */
export const ABBEY = { x: 200, y: 165, size: 0.33 };
/** The houses, from left to right: `top` is where the walls begin below the roof, and `lit` the colours of the two windows, if anybody is awake. One of them is the chapel. */
export const HOUSES = (() => {
  const L = [];
  for (let i = 0, x = 4; x < 480; i++) {
    const chapel = i === 4,
      w = chapel ? 28 : 34 + ((i * 11) % 17);
    L.push({ x, w, chapel, top: 196 - ((i * 7) % 12), lit: i % 3 !== 1 ? ['#ffb84a', i % 2 ? '#ffb84a' : '#c8702c'] : null });
    x += w - 2;
  }
  return L;
})();
