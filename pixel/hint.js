// The panel "Suggested move" in a fight: what whoever has the turn could do, why, and a button that does it. What it says comes from advise.js.
import { W, button, CR, GOLD, OR, panel, rect, text, wrap, wideButton, withKey } from './draw.js';
import { K, large, zoomed } from './large.js';

const WIDE = 164,
  TOP = 40;
/** The lines of the panel, as [words, colour, how far they are set in, whether a dot stands in front]. */
export function linesOf(s, wide = WIDE) {
  return [
    ['Suggested move', GOLD, 0],
    ...wrap(s.what, wide - 14).map(t => [t, CR, 0]),
    ...(s.why.length ? [['Why', OR, 0]] : []),
    ...s.why.flatMap(t => wrap(t, wide - 24).map((q, i) => [q, '#d8cce0', 10, !i])),
  ];
}
/** On which side it stands: the left one, unless what it speaks of would be behind it there. `spots` are the places on the screen that have to be seen. */
export function boxOf(L, spots = []) {
  const k = large.on ? K : 1,
    w = WIDE * k,
    h = (L.length * 10 + 30) * k,
    hidden = x => spots.filter(([a, b]) => a > x - 12 && a < x + w + 12 && b > TOP - 6 && b < TOP + h + 14).length,
    right = W - w - 4;
  return { x: hidden(4) > hidden(right) ? right : 4, y: Math.max(2, Math.min(TOP, 224 - h)), w, h };
}
export function drawHint(s, spots, act, close) {
  const L = linesOf(s),
    q = boxOf(L, spots),
    paint = ({ x, y, w, h }) => {
      panel(x, y, w, h);
      // The room behind it is not meant by a click on the panel.
      button(x, y, w, h, null);
      L.forEach(([t, c, dx, dot], i) => {
        text(x + 7 + dx, y + 5 + i * 10, t, c);
        if (dot) rect(x + 9, y + 8 + i * 10, 3, 3, GOLD);
      });
      const half = (w - 14) >> 1;
      wideButton(x + 5, y + h - 21, half, withKey('F', s.end ? 'End turn' : 'Do it'), act, true, 17);
      wideButton(x + 9 + half, y + h - 21, half, '(Esc) Close', close, true, 17);
    };
  if (large.on) zoomed(q.x, q.y, () => paint({ ...q, w: q.w / K, h: q.h / K }));
  else paint(q);
  return q;
}
