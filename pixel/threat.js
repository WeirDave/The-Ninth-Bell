// What an enemy could do in its next turn, for the colours on the floor and the box about it. Nothing here draws, and nothing changes the fight.
import { GW, GH } from './rules.js';

/** How far it will walk, with everything that slows or hastens it. One that is caught in a web may break free, so it counts as free. */
function paceOf(t) {
  let n = t.mv * (t.hasted ? 2 : 1);
  for (const k of ['chill', 'prone', 'slowed']) if (t[k]) n /= 2;
  return n;
}
/** Whether it will strike at the party at all: not while it sleeps, runs, or fights for them. */
export const strikes = t => !['held', 'asleep', 'kneel', 'charmed', 'turned', 'broken'].some(k => t[k]);

/**
 * The squares that `t` can walk to, and those that it can hit from there. Squares where another enemy stands count as well: that one may
 * have moved by then, and a square that looks safe and is not would be worse than one that is safe and does not look it.
 */
export function dangerOf(F, t) {
  if (['held', 'asleep', 'kneel'].some(k => t[k])) return { walk: [], hit: [] };
  const R = F.reach({ ...t, side: 'foe', left: paceOf(t) }, paceOf(t)),
    own = (x, y) => x === t.x && y === t.y;
  const walk = Object.keys(R.D)
    .map(k => k.split(',').map(Number))
    .filter(([x, y]) => own(x, y) || F.at(x, y)?.side !== 'hero');
  if (!strikes(t)) return { walk, hit: [] };
  const hit = [],
    from = walk.map(([x, y]) => ({ x, y }));
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      if (F.props[[x, y]]) continue;
      const q = { x, y };
      if (from.some(p => (t.range ? Math.hypot(p.x - x, p.y - y) <= t.range && F.sees(p, q) : F.within(p, q)))) hit.push([x, y]);
    }
  return { walk, hit };
}

/** What a blow does, as "4 to 11", and how many there are in a turn. */
export function blowsOf(t) {
  if (t.engulf) return `${t.dmg[0] + t.dmg[2]} to ${t.dmg[0] * t.dmg[1] + t.dmg[2]}, each`;
  const [n, s, p] = t.dmg,
    k = t.slowed ? 1 : (t.swings || 1) * (t.hasted ? 2 : 1);
  return `${n + p} to ${n * s + p}${k > 1 ? `, ${['', '', 'twice', 'three times'][k] || `${k} times`}` : ''}`;
}
