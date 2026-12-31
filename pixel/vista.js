// The view from the bell tower that both versions open with: where the moon, the hill with the abbey and the roofs of Vessen are. Only the places
// are here, on a screen of 480 by 270, so that the two titles show the same picture. Each version paints it in its own way.

/** Where the picture ends and the buttons begin. */
export const FOOT = 216;
export const SKY = ['#070614', '#0d0a22', '#171034', '#271a4a', '#43265e', '#6a3468', '#984a68'];
/** The brightness of the sky at a height, from 0 to 1 along `SKY`. */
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
/** The top of the hill at `x`. */
export const hillAt = x => 176 - 26 * Math.exp(-(((x - 190) / 62) ** 2)) - 7 * Math.sin(x / 47) - 3 * Math.sin(x / 13);
/** The abbey: its tower and its nave as [x, y, width, height], each with a roof as high as `up`, and its windows. */
export const ABBEY = {
  tower: [176, 126, 11, 40],
  nave: [187, 136, 26, 30],
  up: { tower: 12, nave: 6 },
  windows: [
    [180, 131, 3, 5],
    [192, 141, 2, 6],
    [199, 141, 2, 6],
    [206, 141, 2, 6],
  ],
};
/** The houses, from left to right: `top` is where the walls begin below the roof, and `lit` the colours of the two windows, if anybody is awake. */
export const HOUSES = (() => {
  const L = [];
  for (let i = 0, x = 4; x < 480; i++) {
    const w = 26 + ((i * 11) % 17);
    L.push({ x, w, top: 196 - ((i * 7) % 12), lit: i % 3 !== 1 ? ['#ffb84a', i % 2 ? '#ffb84a' : '#c8702c'] : null });
    x += w - 2;
  }
  return L;
})();
