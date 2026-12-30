// What came of listening at the door: whoever listens stands with an ear against it on the left, and everybody who was heard is in a list on the right.
import { roomOf } from './saga.js';
import { kindsIn } from './approach.js';
import { areaOf } from './dungeon.js';
import { drawDoorway } from './hidden.js';
import { figure, stand } from './talk.js';
import { themeOf } from './themes.js';
import { FOES } from './foes.js';
import { g, W, GOLD, CR, DIM, OR, text, right, big, mid, wrap, panel, sprite, palOf, shapeOf, headOf, short } from './draw.js';

/** The picture and the list have frames of the same size, as far from the edges as from each other. */
const TOP = 20,
  WIDE = 226,
  HIGH = 127,
  LEFT = 10,
  RIGHT = 244,
  /** Where the middle of the door is, and the line on which everybody stands. */
  DOOR = 158,
  FEET = TOP + 109;
/** How many lines the story below them can have, and how wide they are. */
export const STORY = { lines: 2, w: 320 };

/** Everybody behind the door, a line for each kind: { n, name, k, pal }. A mirror shows the party itself. */
function rows(S) {
  const r = roomOf(S);
  if (themeOf(r.name)?.mirror)
    return S.party.slice(0, r.pack.length).map(m => {
      const k = shapeOf({ like: m.id, kind: m.id });
      return { n: 1, name: `Undead ${m.name}`, k, pal: palOf(k) };
    });
  return kindsIn(r.pack).map(([k, n]) => ({ n, name: FOES[k].name, k, pal: '' }));
}
/** Draws somebody who leans to the right. Each row of dots is moved by whole dots, so that none of them is blurred. */
function leaning(m, x, y) {
  figure(m);
  const S = sprite(m.id, palOf(m.id), false, 'ear'),
    D = S.large ? S.large(2) : S;
  for (let j = 0; j < S.height; j++)
    g.drawImage(D, 0, j, S.width, 1, Math.round(x - S.width + (S.height - j) * 0.42), y - S.height * 2 + 2 + j * 2, S.width * 2, 2);
}
/** `m` is whoever has listened. Returns where the roll can stand. */
export function drawListening(S, m) {
  const T = S.talk,
    edge = T.ok ? '#6a9a58' : '#a04848';
  mid(W / 2, 5, 'At the door', GOLD);
  panel(LEFT, TOP, WIDE, HIGH, edge);
  drawDoorway(areaOf(S.depth), LEFT + 2, TOP + 2, WIDE - 4, HIGH - 4, DOOR);
  S.party
    .filter(q => q !== m && q.hp > 0)
    .slice(0, 3)
    .forEach((q, i) => stand(figure(q), LEFT + 82 - i * 30, FEET - 3 + (i % 2) * 5, 2, 0.35));
  leaning(m, LEFT + 129, FEET);
  // The bonus of a natural 20 needs two more lines below the story.
  const more = T.roll?.n === 20 && T.roll.bonus,
    y = more ? 149 : 152;
  wrap(T.said, STORY.w)
    .slice(0, STORY.lines)
    .forEach((l, i) => mid(W / 2, y + i * 9, l, DIM));
  drawList(S, m, edge);
  return more ? 167 : 175;
}
function drawList(S, m, edge) {
  const x = RIGHT;
  panel(x, TOP, WIDE, HIGH, edge, '#17121f');
  if (!S.talk.ok) {
    text(x + 8, TOP + 7, 'It failed.', '#ffc0b0');
    big(x + WIDE / 2, TOP + 38, '?', DIM, 3);
    mid(x + WIDE / 2, TOP + 78, `${short(m.name, 90)} cannot hear who is inside.`, CR);
    mid(x + WIDE / 2, TOP + 90, 'Nothing else changes.', DIM);
    return;
  }
  const L = rows(S),
    step = Math.min(18, Math.floor((HIGH - 21) / L.length)),
    faces = Math.min(16, step - 1);
  text(x + 8, TOP + 6, 'It worked. Behind the door:', '#d8f0c8');
  L.forEach((q, i) => {
    const y = TOP + 19 + i * step,
      at = y + ((step - 8) >> 1);
    if (faces > 8) headOf(q.k, x + 8, y, q.pal, faces);
    text(x + 34, at, short(q.name, 150), CR);
    right(x + WIDE - 10, at, `x${q.n}`, q.n > 1 ? OR : DIM);
  });
}
