// What can be searched in the rooms: coffins, tombs, urns, crates and the like, and the small things along the walls. Where they are is worked out from the
// room, so that levels made by an earlier version have them too. Only what has been searched is saved, as `had` in the room. Plain data and no drawing.
import { GW, GH } from './rules.js';
import { hash } from './noise.js';
import { numbered, pieceAt, themeOf } from './themes.js';
import { isCistern } from './cistern.js';
import { outfit } from './outfit.js';
import { BREWS, aBrew } from './brews.js';

/**
 * For each kind: what the button says, how often in a hundred there is gold and how often a potion instead, where that lies, what is said if there is nothing,
 * and what it sounds like. A room can only be searched once nobody defends it, so all of this is on top of what a level gives anyway, and is kept small.
 */
export const KINDS = {
  coffin: {
    do: 'Open the coffin',
    gold: 50,
    potion: 6,
    at: 'in the coffin',
    none: 'There is nothing in the coffin but bones and dust.',
    sfx: 'lid',
  },
  tomb: {
    do: 'Open the tomb',
    gold: 55,
    potion: 6,
    at: 'in the tomb',
    none: 'There is nothing in the tomb but bones and dust.',
    sfx: 'lid',
  },
  urns: {
    do: 'Look into the urns',
    gold: 45,
    potion: 3,
    at: 'in one of the urns',
    none: 'There is nothing in the urns but ashes.',
    sfx: 'clack',
  },
  urn: {
    do: 'Look into the urns',
    gold: 30,
    potion: 3,
    at: 'in one of the urns',
    none: 'There is nothing in the urns but ashes.',
    sfx: 'clack',
  },
  jars: {
    do: 'Look into the jars',
    gold: 25,
    potion: 8,
    at: 'in one of the jars',
    none: 'Whatever was in the jars dried up long ago.',
    sfx: 'clack',
  },
  crates: {
    do: 'Open the crates',
    gold: 40,
    potion: 5,
    at: 'in one of the crates',
    none: 'There is nothing in the crates but straw.',
    sfx: 'lid',
  },
  crate: { do: 'Open the crate', gold: 30, potion: 4, at: 'in the crate', none: 'There is nothing in the crate but straw.', sfx: 'lid' },
  sack: { do: 'Look into the sack', gold: 30, potion: 3, at: 'in the sack', none: 'There is nothing in the sack but rags.', sfx: 'page' },
  clothes: { do: 'Search the clothes', gold: 45, potion: 3, at: 'in a pocket', none: 'There is nothing in the pockets.', sfx: 'page' },
  desk: { do: 'Search the desk', gold: 40, potion: 3, at: 'in the desk', none: 'There is nothing in the desk but old paper.', sfx: 'page' },
};
// The same coffin, standing on its foot against a wall.
KINDS.casket = KINDS.coffin;
/** The furniture of fittings.js that can be searched, and which kind it is. */
const FURNITURE = { coffin: 'coffin', effigy: 'tomb', urns: 'urns', jars: 'jars', crates: 'crates', clothes: 'clothes', desk: 'desk' };
/** What stands along the walls of each area. There is nothing to be found in the bones and the coal: they are only there to be seen. */
const SMALL = { undercroft: ['urn', 'casket', 'bones', 'crate'], ossuary: ['urn', 'casket', 'bones'], foundry: ['crate', 'sack', 'coal'] };

const stepOf = (R, d) => d.at || [Math.max(0, Math.min(GW - 1, d.x - R.x)), Math.max(0, Math.min(GH - 1, d.y - R.y))];
/**
 * The two or three small things along the walls of a room, as [x, y, turned, kind]. They stand at the north and the west wall, which are the ones that a
 * fight shows, and `turned` is 1 at the west wall. They only change the picture: nobody has to walk round them in a fight, and they give no cover.
 */
export function smallIn(level, R) {
  if (!themeOf(R.name) || isCistern(R) || outfit(level, R)) return [];
  const F = R.floor,
    kinds = SMALL[level.area] || SMALL.undercroft,
    chance = (x, y, n) => hash(R.x + x, R.y + y, n),
    L = [];
  for (let i = 1; i < Math.max(GW, GH); i++)
    for (const [x, y, w] of [
      [i, 0, 0],
      [0, i, 1],
    ]) {
      if (x >= GW || y >= GH || F.props[[x, y]] || F.h[y][x]) continue;
      // Whatever is higher and in front of it would be painted over.
      if (F.h[y + 1]?.[x] || F.h[y]?.[x + 1]) continue;
      if (R.doors.some(d => Math.hypot(stepOf(R, d)[0] - x, stepOf(R, d)[1] - y) < 2)) continue;
      L.push([x, y, w]);
    }
  L.sort((a, b) => chance(a[0], a[1], 51) - chance(b[0], b[1], 51));
  const out = [];
  for (const [x, y, w] of L) {
    if (out.length === 2 + Math.floor(chance(0, 0, 52) * 2)) break;
    if (out.every(q => Math.hypot(q[0] - x, q[1] - y) > 1.5)) out.push([x, y, w, kinds[Math.floor(chance(x, y, 53) * kinds.length)]]);
  }
  return out;
}

/**
 * Everything that can be searched in one room, as { id, k: 'loot', what, x, y, cx, cy, wide, small, used }: its square, its middle, whether the party walks
 * round it, and for one of the small things what `smallIn` says about it. `used` follows the room, so nothing has to be kept in step.
 */
export function lootIn(level, R) {
  const L = [],
    F = R.floor,
    theme = themeOf(R.name);
  const add = (what, x, y, w, d, more) =>
    L.push({
      id: `loot:${R.id}:${x},${y}`,
      k: 'loot',
      what,
      x: R.x + x,
      y: R.y + y,
      cx: R.x + x + w / 2,
      cy: R.y + y + d / 2,
      wide: true,
      ...more,
      get used() {
        return !!R.had?.[[x, y]];
      },
    });
  // Storerooms and workshops have things of their own.
  if (outfit(level, R) || isCistern(R)) return L;
  const count = numbered(F.props);
  for (const k in F.props) {
    const p = F.props[k],
      [x, y] = k.split(',').map(Number);
    if (count[k]?.sort !== 'long') continue;
    const what = theme ? FURNITURE[pieceAt(theme, 'long', count[k].n)] : 'tomb';
    if (what) add(what, x, y, p === 'tombx' ? 2 : 1, p === 'tombx' ? 1 : 2);
  }
  for (const [x, y, w, what] of smallIn(level, R))
    if (KINDS[what])
      add(what, x, y, 1, 1, { cx: R.x + x + (w ? 0.24 : 0.5), cy: R.y + y + (w ? 0.5 : 0.24), wide: false, small: [w, what] });
  return L;
}

/** Searches one thing with the dice `r`. `kindOf()` says which potion it is, if there is one: see kindAt in brews.js. Returns { gold, potions, brew, says }, or null if there is no such thing or it has been searched already. */
export function search(level, id, r, kindOf = () => 'heal') {
  const [, room, at] = id.split(':'),
    R = level.rooms.find(q => q.id === room);
  if (!R || (R.pack?.length && !R.cleared)) return null;
  const t = lootIn(level, R).find(q => q.id === id);
  if (!t || t.used) return null;
  (R.had ||= {})[at] = 1;
  const K = KINDS[t.what],
    n = r() * 100,
    size = r(),
    gold = n < K.gold ? 2 + Math.floor(size * (4 + level.depth * 3)) : 0,
    kind = !gold && n < K.gold + K.potion ? kindOf() : '',
    potions = kind === 'heal' ? 1 : 0;
  if (kind && !potions) return { gold, potions, brew: kind, says: `There is ${aBrew(kind)} ${K.at}. ${BREWS[kind].says}` };
  return { gold, potions, says: gold ? `There are ${gold} gold pieces ${K.at}.` : potions ? `There is a healing potion ${K.at}.` : K.none };
}
