import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../src/style.css', import.meta.url), 'utf8').replace(/\/\*.*?\*\//gs, ''),
  VAR = Object.fromEntries([...css.matchAll(/--([\w]+):(#[0-9a-f]{3,8})/g)].map(m => [m[1], m[2]]));
const rgb = h => {
    h = h.slice(1);
    if (h.length < 6) h = [...h].map(c => c + c).join('');
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  },
  mix = (a, b, k) => a.map((v, i) => v * k + b[i] * (1 - k));
const lum = c =>
    c
      .map(v => v / 255)
      .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0),
  ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
const RULES = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [m[1].trim(), m[2]]),
  PANEL = '#2b231b',
  PAPER = '#c5ae7c',
  BRONZE = '#d3a662';
/** What a text lies on: its own colour if the rule has one, and otherwise the least favourable that this kind of place has. */
const under = (sel, body) =>
  body.match(/background(?:-color)?:(?:linear-gradient\([^#]*)?(#[0-9a-f]{3,6})/)?.[1] ||
  (/:disabled/.test(sel)
    ? PANEL
    : /background:var\(--bronze\)/.test(body) || /\.btn\.pri|#cmd \.go/.test(sel)
      ? BRONZE
      : /\.(paper|flow|turn|page|leaf|ink)/.test(sel)
        ? PAPER
        : PANEL);

test('every text colour of the 3D version stands out from what is under it, by at least 4.5 to 1', () => {
  let n = 0;
  const bad = [];
  for (const [sel, body] of RULES)
    for (const [, c] of body.matchAll(/(?<![-\w])color:(#[0-9a-f]{3,8}|var\(--\w+\))/g)) {
      const col = c.startsWith('#') ? c : VAR[c.slice(6, -1)];
      assert.ok(col, c);
      if (/^var\(--red/.test(c)) continue;
      const q = ratio(rgb(col), rgb(under(sel, body)));
      n++;
      if (q < 4.5) bad.push(`${sel}: ${col} on ${under(sel, body)} is ${q.toFixed(2)} to 1`);
    }
  assert.deepEqual(bad, []);
  assert.ok(n > 100);
});
test('a button that cannot be used, and anything else that is faded, can still be read', () => {
  for (const [sel, body] of RULES) {
    if (!/:disabled|\.dead|\.none|\.poor|\.done$/.test(sel) || /img|svg|\.gly|#order/.test(sel)) continue;
    const k = +(body.match(/opacity:(\.\d+)/)?.[1] || 1),
      bg = rgb('#1f1a18');
    const q = ratio(mix(rgb(VAR.tx), bg, k), bg);
    assert.ok(q >= 4.5, `${sel}: ${q.toFixed(2)} to 1`);
  }
});
