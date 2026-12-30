// The box about whoever is pointed at in a fight: what everybody can see, and for an enemy also what it does, in the words of foes.js.
import { aboutOf } from './foes.js';
import { CLASSES } from './party.js';
import { CR, DIM, OR, RED, BLUE, GREEN, W, text, tw, right, wrap, panel, short } from './draw.js';
import { blowsOf } from './threat.js';

const SAD = '#ff9a8a';
/** Bless and Prayer end after some rounds, and it is said how many are left, with the one that is being played. */
const lasting = (F, u) => s => {
  const n = { Blessed: u.blessed, Prayer: F.prayed }[s];
  return n > 1 ? `${s} (${n} rounds)` : n ? `${s} (last round)` : s;
};
/** Its lines as [words, colour, words at the right, colour]. `tags` and `hp` are as shown on the screen, because the dice may still be in the air. */
export function linesOf(F, u, { hp, tags, hint = '', wide }) {
  const hero = u.side === 'hero',
    out = [[short(u.name, wide - tw(`${hp}/${u.max}`) - 4), CR, `${hp}/${u.max}`, hero ? GREEN : SAD]];
  if (tags.length) for (const l of wrap(tags.map(lasting(F, u)).join(', '), wide)) out.push([l, OR]);
  if (hero) {
    const fire = F.surf[[u.x, u.y]]?.k === 'fire',
      c = F.shelter(u.x, u.y);
    if (!tags.length) out.push([`Moves ${u.mv}`, DIM]);
    if (!hint) out.push([['In the open', 'Beside half cover', 'Beside full cover'][c], DIM]);
    if (fire) out.push(['Standing in fire!', OR]);
    else if (u.down) out.push(['Down', SAD]);
    else if (u.cls) out.push([short(CLASSES[u.cls].name, wide), DIM]);
    // What a click does stands last, so that it does not run on into the line below it.
    if (hint) out.push([hint, OR]);
    return out;
  }
  out.push(
    [u.undead ? 'Undead' : 'Living', DIM, `Moves ${u.mv}`, DIM],
    [u.range ? 'Shoots' : 'Strikes', DIM, blowsOf(u), CR],
    [`Saves ${u.sv}%`, DIM],
  );
  // An enemy that nobody has written about has at least its numbers.
  for (const l of wrap(aboutOf(u.kind, u.doom), wide)) out.push([l, '#e0c8b8']);
  return out;
}
/** The size of the box, and its place: at the lower left, or at the upper right if that would cover the enemy itself. `at` is where that one stands on the screen. */
export function placeOf(u, lines, at) {
  const w = u.side === 'hero' ? 114 : 134,
    h = lines.length * 10 + 7,
    x = 4,
    y = 187 - h;
  return at && at[0] < x + w + 10 && at[1] > y - 4 ? { x: W - 4 - w, y: 40, w, h } : { x, y, w, h };
}
export function drawWho(F, u, at, o) {
  const wide = (u.side === 'hero' ? 114 : 134) - 12,
    L = linesOf(F, u, { ...o, wide }),
    b = placeOf(u, L, at);
  panel(b.x, b.y, b.w, b.h, u.side === 'hero' ? BLUE : RED);
  L.forEach(([s, c, r, d], i) => {
    text(b.x + 6, b.y + 5 + i * 10, s, c);
    if (r) right(b.x + b.w - 6, b.y + 5 + i * 10, r, d);
  });
  return b;
}
