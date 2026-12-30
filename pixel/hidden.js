// The scene in front of a hidden door, across the whole screen: the stone, the floor and the door of the halls, lit by two torches and by what shines through the gap.
import { rect, dot, fine, flame, g, ui, clamp } from './draw.js';
import { texOf } from './masonry.js';
import { pulse, tick } from './motion.js';

/** The picture on the screen, the line where the wall meets the floor, and the middle of the door. */
const X = 8,
  Y = 34,
  WIDE = 464,
  HIGH = 102,
  FOOT = 80,
  DOOR = 324,
  /** How much larger than in the halls the stone and the door are, so that they fit people of twice their size. */
  K = 1.2,
  TORCHES = [128, 424];
/** The light of the torches in each area, as parts of red, green and blue. */
const LIGHT = { undercroft: [1.25, 0.92, 0.6], ossuary: [1.05, 1.08, 0.78], foundry: [1.35, 0.8, 0.5] };
/** The steps between two shades of light are mixed in this pattern, as on the old consoles. */
const MIX = [0.125, 0.625, 0.875, 0.375];

/** One point of a picture of the halls. `v` counts up from the floor. */
const point = (T, u, v) => {
  const { d, w, h } = T[0];
  return d[(((Math.floor(u * 2) % w) + w) % w) * h + (((Math.floor(v * 2) % h) + h) % h)];
};
/** Whether a point is in the doorway, which has a round top. `a` counts from its middle and `v` up from the floor. */
const inside = (a, v, more = 0) => Math.abs(a) < 27 + more && v < 42 + (20 + more) * Math.sqrt(1 - (a / (27 + more)) ** 2);

const kept = {};
/** The scene without anything that moves. It is painted once for each area and each state of the door, with `up` more dots of wall above and `down` more of floor below. */
function scene(area, how, up = 0, down = 0) {
  const high = HIGH + up + down;
  return (kept[[area, how, up, down]] ??= (() => {
    const T = texOf(area),
      S = fine(WIDE, high),
      D = new ImageData(WIDE * 2, high * 2),
      out = D.data,
      warm = LIGHT[area] || LIGHT.undercroft,
      lit = how === 'picked' ? 0.5 : how === 'broken' ? 0 : 0.22;
    for (let py = 0; py < high * 2; py++)
      for (let px = 0; px < WIDE * 2; px++) {
        const x = px / 2,
          y = py / 2 - up,
          a = (x - DOOR) / K,
          v = (FOOT - y) / K;
        let c,
          m = 1;
        if (y < FOOT) {
          const way = inside(a, v);
          if (way && how === 'broken') {
            // What is left of the door hangs on its hinges at the left.
            const leaf = a < -19 + ((v * 7) % 5) * 0.4;
            c = leaf ? point(T.door, (a + 27) * 5, v) : 0;
            m = leaf ? 0.6 : 0;
          } else if (way) {
            c = point(T.door, a + 32, v);
            // The door lies deeper than the wall, which throws a shadow on its top and its left side.
            m = inside(a - 3, v + 3) ? 1 : 0.5;
          } else {
            c = point(T.walls[0], a, v);
            if (inside(a, v, 1)) m = 0.2;
            else if (inside(a, v, 6)) m = 1.25;
          }
          m *= 1 - 0.45 * clamp(1 - v / 7, 0, 1);
        } else {
          // The floor runs away from whoever looks at it.
          const far = 34 / (y - FOOT + 17);
          c = point(T.floors[0], ((x - WIDE / 2) * far) / 1.4, far * 60);
          m = y < FOOT + 2 ? 0.45 : 0.9;
        }
        const near = Math.max(...TORCHES.map(t => 1 - Math.hypot(x - t, (y - 26) * 1.1) / 150), 0),
          gap = clamp(1 - Math.hypot(x - DOOR, (y - 50) * 0.8) / 74, 0, 1) * lit,
          edge = clamp(Math.min(x, WIDE - x) / 60, 0, 1),
          l = (0.3 + near * 0.95 + gap) * (0.55 + 0.45 * edge) * 7,
          step = Math.floor(l + MIX[(Math.floor(x) % 2) + (Math.floor(y) & 1) * 2]) / 7,
          i = (py * WIDE * 2 + px) * 4;
        for (let k = 0; k < 3; k++) out[i + k] = Math.min(255, ((c >> (k * 8)) & 255) * m * step * warm[k] * 1.25);
        out[i + 3] = 255;
      }
    S.hi.getContext('2d').putImageData(D, 0, 0);
    return S;
  })());
}
/** The light that comes through the gap round the door. */
function gap(strong) {
  for (let v = 0; v < 62; v += 0.5) {
    const half = v < 42 ? 27 : 27 * Math.sqrt(1 - ((v - 42) / 20) ** 2),
      next = v + 0.5 < 42 ? 27 : 27 * Math.sqrt(Math.max(0, 1 - ((v + 0.5 - 42) / 20) ** 2)),
      w = Math.max(1, (half - next) * K + 0.5);
    for (const s of [-1, 1]) dot(X + DOOR + s * half * K - (s > 0 ? w : 0), Y + FOOT - v * K, w, 1, '#ffd890', strong);
  }
}
/** The iron plate with the keyhole, and the bolt that goes from it into the wall. */
function plate(how) {
  const x = X + DOOR + 13,
    y = Y + FOOT - 42,
    bolt = how === 'locked' ? 13 : 4;
  rect(x + 11, y + 4, bolt + 2, 7, '#0a080e');
  rect(x + 11, y + 5, bolt, 5, '#8a8896');
  rect(x + 11, y + 5, bolt, 1, '#d8d6e0');
  rect(x - 1, y - 1, 14, 18, '#0a080e');
  rect(x, y, 12, 16, '#c89a48');
  rect(x, y, 12, 1, '#ffe090');
  rect(x, y, 1, 16, '#ffe090');
  rect(x + 1, y + 15, 11, 1, '#80582a');
  rect(x + 11, y + 1, 1, 15, '#80582a');
  const hole = how === 'picked' ? '#fff0b0' : '#16101a';
  rect(x + 4, y + 4, 4, 4, hole);
  rect(x + 5, y + 8, 2, 4, hole);
}
/** The part of the scene round the door, `w` by `h` dots, with the upper left corner at (x, y) and the middle of the door `at` dots from its left. */
export function drawDoorway(area, x, y, w, h, at) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  const up = Math.round((h - HIGH) * 0.75);
  g.translate(x + at - DOOR - X, y - Y + up);
  g.drawImage(scene(area, 'shut', up, h - HIGH - up), X, Y - up);
  gap(0.35 + 0.18 * pulse(ui.now / 420));
  g.restore();
}
/** Draws the scene. `how` is 'locked', 'shut' (it never had a lock), 'picked' or 'broken'. */
export function drawDoor(area, how) {
  rect(X - 2, Y - 2, WIDE + 4, HIGH + 4, '#0a080e');
  rect(X - 1, Y - 1, WIDE + 2, HIGH + 2, '#5c4a46');
  g.drawImage(scene(area, how), X, Y);
  if (how !== 'broken') gap((how === 'picked' ? 0.8 : 0.35) + 0.18 * pulse(ui.now / 420));
  if (how === 'locked' || how === 'picked') plate(how);
  if (how === 'broken')
    for (const [x, y, w] of [
      [-22, 5, 13],
      [-4, 9, 17],
      [12, 4, 9],
      [22, 12, 14],
      [-34, 13, 10],
    ]) {
      rect(X + DOOR + x, Y + FOOT + y + 2, w, 1, '#0a080e', 0.6);
      rect(X + DOOR + x, Y + FOOT + y, w, 2, '#6a4a30');
      rect(X + DOOR + x, Y + FOOT + y, w, 1, '#94683e');
    }
  for (const [i, t] of TORCHES.entries()) {
    rect(X + t - 1, Y + 30, 3, 14, '#0a080e');
    rect(X + t, Y + 30, 1, 13, '#7a5232');
    rect(X + t - 3, Y + 29, 7, 3, '#4a4654');
    flame(g, X + t, Y + 30, Math.floor(tick(ui.now) / 130 + i) % 2 === 1);
  }
}
