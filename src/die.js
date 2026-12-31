// The dice of this version as pictures for a page. They are the same solids as in the pixel version, and lie in the same way.
import { lying, inset, lined } from '../pixel/solids.js';
import { blend } from '../pixel/shade.js';

const RED = '#8f241d',
  /** How large the letters of each die are, for one with a radius of 46. */
  LETTER = { 4: 34, 8: 31, 10: 26, 20: 19 };
const at = v => Math.round(v * 4600) / 100,
  put = p => [at(p[0]), at(-p[1])],
  face = (P, c) => `<polygon points="${P.map(p => p.join()).join(' ')}" fill="${c}"/>`;
/** A die with `sides` sides at rest, with `n` in front, or on top of one with six sides. */
export function dieOf(n, all) {
  // Two classes can have a die that does not exist, such as one with seven sides. The next larger one stands for it.
  const sides = [4, 6, 8, 10, 20].find(q => q >= all);
  const { faces, body } = lying(n, sides),
    shade = l => (l > 0.6 ? blend(RED, '#fff0c8', (l - 0.6) * 0.45) : blend(RED, '#14060a', (0.6 - l) * 0.9));
  let s = face(body.map(put), blend(RED, '#fff0c8', 0.36));
  for (const f of faces) {
    const front = f.n === n,
      tone = shade(sides === 6 ? f.lit : front ? 0.9 : f.lit * 0.85);
    if (sides === 6) {
      s += face(f.plate.map(put), tone);
      for (const spot of f.spots)
        s +=
          face(spot(0.23).map(put), blend(tone, '#000000', 0.5)) + face(spot(0.19).map(put), blend(tone, '#fffaf0', 0.72 + f.lit * 0.28));
      continue;
    }
    s += face(inset(f.P.map(put), 0.7), tone);
    if (!front && f.look[2] < 0.3) continue;
    const [x, y] = put(f.m),
      k = LETTER[sides] * (front ? 1 : 0.68),
      m = [f.u[0], -f.u[1], -f.v[0], f.v[1]].map(v => v.toFixed(3));
    s += `<g transform="matrix(${m.join()},${x},${y})" fill="${front ? '#fffaf0' : blend(tone, '#fff4d8', 0.6)}"><text text-anchor="middle" y="${(k * 0.34).toFixed(1)}" font-size="${k.toFixed(1)}">${f.n}</text>${!front && lined(f.n, sides) ? `<rect x="${(-k * 0.22).toFixed(1)}" y="${(k * 0.42).toFixed(1)}" width="${(k * 0.44).toFixed(1)}" height="${(k * 0.07).toFixed(1)}"/>` : ''}</g>`;
  }
  return `<svg viewBox="-50 -50 100 100" role="img" aria-label="${n}">${s}</svg>`;
}
