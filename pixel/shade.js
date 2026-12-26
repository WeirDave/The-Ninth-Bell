// Mixing colours, and turning rows of letters into pictures that are lit from the upper left.

// Whole scenes are painted dot by dot with this, so colours that have been read once are remembered.
const known = new Map(), pair = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));
function parts(h) {
  let n = known.get(h);
  if (n === undefined) { if (known.size > 9000) known.clear(); known.set(h, n = parseInt(h.replace('#', '').slice(0, 6), 16)); }
  return n;
}
export function blend(a, b, t) {
  const m = parts(a), n = parts(b), at = k => { const v = m >> k & 255; return pair[Math.max(0, Math.min(255, Math.round(v + ((n >> k & 255) - v) * t)))]; };
  return '#' + at(16) + at(8) + at(0);
}

/** Letters that are left as they are: eyes, and whatever shines by itself. */
const PLAIN = 'xefFEpaVv';
const { max } = Math, INK = '#0c0912', DUSK = '#1c1034', LIGHT = '#fff0c8';
/**
 * Rows of letters as a list of [column, row, colour], with an outline. `P` says which colour each letter is. Every patch of one colour gets a light edge
 * towards the upper left and a dark one towards the lower right, and the outline takes a little of the colour beside it.
 * `mode` is 'white' for the flash of a wound or 'dark' for a shadow, where only light and shade can be told apart.
 */
export function lit(R, P, mode = '') {
  const w = Math.max(...R.map(r => r.length)), out = [], h = R.length;
  const at = (i, j) => { const c = R[j]?.[i]; return c && c !== '.' && c !== ' ' ? c : ''; }, hue = c => '#' + (P[c] || 'ff00ff').replace('#', '');
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
    const c = at(i, j);
    if (!c) {
      const by = at(i, j + 1) || at(i + 1, j) || at(i - 1, j) || at(i, j - 1);
      if (by) out.push([i, j, mode ? INK : blend(INK, hue(by), PLAIN.includes(by) ? .1 : .17)]);
      continue;
    }
    if (mode === 'white') { out.push([i, j, '#ffffff']); continue; }
    let q = hue(c);
    if (!PLAIN.includes(c)) {
      const up = at(i, j - 1), left = at(i - 1, j), down = at(i, j + 1), right = at(i + 1, j);
      let l = (up !== c) * .5 + (left !== c) * .3 - (down !== c) * .5 - (right !== c) * .42;
      // What is one dot wide or high, such as a blade or the cross on a shield, keeps its own colour.
      if ((up !== c && down !== c) || (left !== c && right !== c)) l = max(l, 0) * .5;
      // Under a hat, a chin or a belt there is a shadow.
      else if (up && up !== c && !PLAIN.includes(up) && at(i, j - 2) === up) l -= .35;
      l += .24 - .34 * j / h;
      q = l > 0 ? blend(q, LIGHT, Math.min(.34, l * .36)) : blend(q, DUSK, Math.min(.42, -l * .34));
    }
    if (mode === 'dark') {
      const n = parts(q), v = ((n >> 16) * 3 + (n >> 8 & 255) * 6 + (n & 255)) / 2550;
      q = `rgb(${34 + 58 * v | 0},${28 + 50 * v | 0},${56 + 82 * v | 0})`;
    }
    out.push([i, j, q]);
  }
  return { w, h, out };
}
/** The same as a canvas, with one square more all round for the outline. */
export function picture(R, P, { flip = false, mode = '' } = {}) {
  const { w, h, out } = lit(R, P, mode), c = document.createElement('canvas'), q = c.getContext('2d');
  c.width = w + 2; c.height = h + 2;
  for (const [i, j, col] of out) { q.fillStyle = col; q.fillRect(flip ? w - i : i + 1, j + 1, 1, 1); }
  return c;
}
