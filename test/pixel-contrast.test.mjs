// Whether words can be read: every line on every screen against what was painted under it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, spy, tour } from './pixel-screen.mjs';
await begin();
const { ui, W, H, css } = await import('../pixel/draw.js');
/** The screen as colours, or null where a picture lies. The pen can be moved and enlarged, but nothing here is turned. */
const dots = new Array(W * H).fill(null);
let M = [1, 0, 0],
  kept = [],
  lines = new Map();
const num = c => {
  const s = css(c);
  if (s[0] !== '#') {
    const m = s.match(/[\d.]+/g).map(Number);
    return m.slice(0, 3);
  }
  const h = s.length < 6 ? [...s.slice(1)].map(q => q + q).join('') : s.slice(1);
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
};
const light = c => {
    const [r, g, b] = c.map(v => {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  },
  against = (a, b) => {
    const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
function fill(x, y, w, h, f) {
  const [k, a, b] = M;
  for (let j = Math.max(0, Math.round(y * k + b)); j < Math.min(H, Math.round((y + h) * k + b)); j++)
    for (let i = Math.max(0, Math.round(x * k + a)); i < Math.min(W, Math.round((x + w) * k + a)); i++)
      dots[j * W + i] = f(dots[j * W + i]);
}
/** The last stop of the tour. What is painted on the way to the next one counts too. */
let where = '';
spy.paint = (k, a, pen) => {
  if (k === 'setTransform') {
    M = [1, 0, 0];
    kept = [];
  } else if (k === 'save') kept.push(M);
  else if (k === 'restore') M = kept.pop() || [1, 0, 0];
  else if (k === 'translate') M = [M[0], M[1] + a[0] * M[0], M[2] + a[1] * M[0]];
  else if (k === 'scale') M = [M[0] * a[0], M[1], M[2]];
  else if (k === 'fillRect') {
    const c = num(pen.fillStyle || '#000'),
      o = pen.globalAlpha ?? 1;
    fill(...a, was => (o >= 1 ? c : was ? was.map((v, i) => v + (c[i] - v) * o) : o > 0.75 ? c.map(v => v * o) : null));
  } else if (k === 'drawImage') {
    const [S, x, y] = a,
      q = ui.words?.at(-1),
      word = S?.height === 18 && a.length === 5 && q && Math.round(q.x) === x && Math.round(q.y) === y && a[3] >= q.w;
    if (!word) {
      if (a.length < 6) fill(x, y, a[3] ?? S.width ?? 0, a[4] ?? S.height ?? 0, () => null);
      else fill(a[5], a[6], a[7], a[8], () => null);
      return;
    }
    if ((pen.globalAlpha ?? 1) < 1 || !q.s.trim()) return;
    const [k2, dx, dy] = M;
    const L = [];
    for (let i = 0; i < q.w; i += 2) {
      const b = dots[Math.round((y + 3) * k2 + dy) * W + Math.round((x + i) * k2 + dx)];
      if (b) L.push(against(num(q.c), b));
    }
    // Over a picture, the only colours known are those of the flakes and sparks that drift by.
    if (L.length <= q.w / 20) return;
    /* A spark that drifts by does not count. */ const worst = L.sort((p, r) => p - r)[L.length >> 1];
    if (worst < 4.5) lines.set(`${q.s} ${q.c}`, `after "${where}": "${q.s}" in ${q.c}, ${worst.toFixed(2)}:1`);
  }
};
test('every line stands out from its background by 4.5 to 1', async () => {
  let seen = 0;
  await tour(s => {
    where = s;
    seen++;
  });
  assert.ok(seen > 60, seen + '');
  assert.deepEqual([...lines.values()], []);
});
test('the two faint colours can be read on every plain button and panel', () => {
  for (const c of ['#948aa2', '#c07868'])
    for (const b of ['#0d0a14', '#14101d', '#1a1524', '#1c1826', '#221c2e', '#2a2030'])
      assert.ok(against(num(c), num(b)) >= 4.5, `${c} on ${b}`);
  assert.ok(against(num('#644a32'), num('#d8c69a')) >= 4.5, 'and the last line on a note');
});
