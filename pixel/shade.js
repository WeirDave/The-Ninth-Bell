// Mixing colours, and turning rows of letters into pictures that are lit from the upper left.

// Whole scenes are painted dot by dot with this, so colours that have been read once are remembered.
const known = new Map(),
  pair = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));
function parts(h) {
  let n = known.get(h);
  if (n === undefined) {
    if (known.size > 9000) known.clear();
    known.set(h, (n = parseInt(h.replace('#', '').slice(0, 6), 16)));
  }
  return n;
}
export function blend(a, b, t) {
  const m = parts(a),
    n = parts(b),
    at = k => {
      const v = (m >> k) & 255;
      return pair[Math.max(0, Math.min(255, Math.round(v + (((n >> k) & 255) - v) * t)))];
    };
  return '#' + at(16) + at(8) + at(0);
}

/** Letters that are left as they are: eyes, and whatever shines by itself. */
const PLAIN = 'xefFEpaVv';
const { max } = Math,
  INK = '#0c0912',
  DUSK = '#1c1034',
  LIGHT = '#fff0c8';
/**
 * The same rows two or three times as large, with the steps along slanting edges cut finer. A square gives up a corner to its neighbours
 * where both of them are the same and the ones across are not. Eyes stay square, because a rounded one is hardly there any more.
 */
export function finer(R, k, keep = false) {
  const w = max(...R.map(r => r.length)),
    at = (i, j) => {
      const c = R[j]?.[i];
      return !c || c === ' ' ? '.' : c;
    },
    out = [];
  R.forEach((_, j) => {
    const L = Array.from({ length: k }, () => '');
    for (let i = 0; i < w; i++) {
      const e = at(i, j),
        b = at(i, j - 1),
        d = at(i - 1, j),
        f = at(i + 1, j),
        h = at(i, j + 1),
        cut = e !== 'x' && !(keep && e === 'o') && b !== h && d !== f && ![b, d, f, h].includes('x');
      const nw = cut && d === b,
        ne = cut && b === f,
        sw = cut && d === h,
        se = cut && h === f,
        A = at(i - 1, j - 1),
        C = at(i + 1, j - 1),
        G = at(i - 1, j + 1),
        I = at(i + 1, j + 1);
      if (k === 2) {
        L[0] += (nw ? d : e) + (ne ? f : e);
        L[1] += (sw ? d : e) + (se ? f : e);
        continue;
      }
      L[0] += (nw ? d : e) + ((nw && e !== C) || (ne && e !== A) ? b : e) + (ne ? f : e);
      L[1] += ((nw && e !== G) || (sw && e !== A) ? d : e) + e + ((ne && e !== I) || (se && e !== C) ? f : e);
      L[2] += (sw ? d : e) + ((sw && e !== I) || (se && e !== G) ? h : e) + (se ? f : e);
    }
    out.push(...L);
  });
  return out;
}
/**
 * Rows of letters as a list of [column, row, colour], with an outline. `P` says which colour each letter is. Every patch of one colour gets a light edge
 * towards the upper left and a dark one towards the lower right, and the outline takes a little of the colour beside it.
 * `mode` is 'white' for the flash of a wound or 'dark' for a shadow, where only light and shade can be told apart.
 * `k` is how much larger than usual the rows are, so that light and shade reach as far in as they do on the small picture.
 */
export function lit(R, P, mode = '', k = 1) {
  const w = Math.max(...R.map(r => r.length)),
    out = [],
    h = R.length;
  const at = (i, j) => {
      const c = R[j]?.[i];
      return c && c !== '.' && c !== ' ' ? c : '';
    },
    hue = c => '#' + (P[c] || 'ff00ff').replace('#', '');
  for (let j = -1; j <= h; j++)
    for (let i = -1; i <= w; i++) {
      const c = at(i, j);
      if (!c) {
        const by = at(i, j + 1) || at(i + 1, j) || at(i - 1, j) || at(i, j - 1);
        if (by) out.push([i, j, mode ? INK : blend(INK, hue(by), PLAIN.includes(by) ? 0.1 : 0.17)]);
        continue;
      }
      if (mode === 'white') {
        out.push([i, j, '#ffffff']);
        continue;
      }
      let q = hue(c);
      if (!PLAIN.includes(c)) {
        // How many of the squares within reach on each side are something else, from 0 to 1.
        const side = (x, y) => {
            let d = 1;
            while (d <= k && at(i + x * d, j + y * d) === c) d++;
            return (k + 1 - d) / k;
          },
          up = side(0, -1),
          left = side(-1, 0),
          down = side(0, 1),
          right = side(1, 0);
        let l = up * 0.5 + left * 0.3 - down * 0.5 - right * 0.42;
        const above = at(i, j - k);
        // What is one dot wide or high, such as a blade or the cross on a shield, keeps its own colour.
        if (up + down > 1 || left + right > 1 || (k === 1 && ((up && down) || (left && right)))) l = max(l, 0) * 0.5;
        // Under a hat, a chin or a belt there is a shadow.
        else if (above && above !== c && !PLAIN.includes(above) && at(i, j - 2 * k) === above) l -= 0.35;
        l += 0.24 - (0.34 * j) / h;
        q = l > 0 ? blend(q, LIGHT, Math.min(0.34, l * 0.36)) : blend(q, DUSK, Math.min(0.42, -l * 0.34));
      }
      if (mode === 'dark') {
        const n = parts(q),
          v = ((n >> 16) * 3 + ((n >> 8) & 255) * 6 + (n & 255)) / 2550;
        q = `rgb(${(34 + 58 * v) | 0},${(28 + 50 * v) | 0},${(56 + 82 * v) | 0})`;
      }
      out.push([i, j, q]);
    }
  return { w, h, out };
}
/** The same as a canvas, with one square more all round for the outline. `large(k)` is the same picture for showing somebody `k` times as large. */
export function picture(R, P, { flip = false, mode = '', k = 1 } = {}) {
  const { w, h, out } = lit(k > 1 ? finer(R, k) : R, P, mode, k),
    c = document.createElement('canvas'),
    q = c.getContext('2d');
  c.width = w + 2;
  c.height = h + 2;
  for (const [i, j, col] of out) {
    q.fillStyle = col;
    q.fillRect(flip ? w - i : i + 1, j + 1, 1, 1);
  }
  const made = {};
  c.large = n => (n > 1 ? (made[n] ||= picture(R, P, { flip, mode, k: n })) : c);
  return c;
}
