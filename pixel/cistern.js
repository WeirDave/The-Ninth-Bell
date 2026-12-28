// The Old Cistern: a chamber full of black water, with a chest in the middle of it and the wheel that lets the water out. The words about it are in
// story.js, and walk.js draws it. Plain data and no drawing.
import { GW, GH } from './rules.js';

export const NAME = 'The Old Cistern';
/** The basin has two steps down on every side, so that nobody who walks into it is shut in. Heights are parts of a square, as in walk.js. */
export const STEPS = [0, -0.29, -0.58];
/** Where the water stands, and how high the block under the chest is: the lid shows just above the water. */
export const SURFACE = -0.07,
  BLOCK = 0.27;
/** What the water leaves behind, what lives in it, and what is in the chest. */
export const DWELLER = 'jelly',
  CHEST = { gold: 50, potions: 0 };
const MIDDLE = [5, 4];
/** Which step of the basin a square is: 0 beside it, 1 or 2 in it. */
export const stepAt = (x, y) => Math.max(0, Math.min(2, x - 1, y - 1, GW - 2 - x, GH - 2 - y));
export const isCistern = R => R?.floor?.plan === 'cistern';
export const cisternOf = level => level?.rooms.find(isCistern);

export const basin = () => ({
  h: Array.from({ length: GH }, () => Array(GW).fill(0)),
  props: { [MIDDLE]: 'chest' },
  bell: { x: MIDDLE[0], y: MIDDLE[1] },
  plan: 'cistern',
});
/** Where the wheel hangs: a square at a wall, between two torches and as far from every door as it can be. `doors` are the squares just inside them. */
export function wheelAt(doors) {
  const gap = p => Math.min(...doors.map(d => Math.hypot(d[0] - p[0], d[1] - p[1])));
  return [
    [6, 0],
    [0, 6],
    [4, GH - 1],
    [5, GH - 1],
    [GW - 1, 4],
    [GW - 1, 5],
  ].sort((a, b) => gap(b) - gap(a))[0];
}
/** The chest belongs to the room, so nobody can reach it from the edge of the water. */
export const chestIn = R => ({
  id: 'chest-' + R.id,
  k: 'chest',
  room: R.id,
  x: R.x + MIDDLE[0],
  y: R.y + MIDDLE[1],
  used: false,
  ...CHEST,
});

/** The chamber as it was before anybody came, for a test visit. */
export function refill(level) {
  const R = cisternOf(level);
  if (!R) return;
  Object.assign(R, { kind: 'quiet', floor: basin(), pack: [], goal: null, cleared: true, flooded: true });
  level.things = [...level.things.filter(t => t.id !== 'chest-' + R.id), chestIn(R)];
}
/** The water runs out. */
export function drain(level) {
  const R = cisternOf(level);
  if (R) R.flooded = false;
  return R;
}
/** Somebody has brought the whole chest ashore. */
export function takeChest(level) {
  const R = cisternOf(level);
  if (!R) return;
  delete R.floor.props[MIDDLE];
  level.things = level.things.filter(t => t.id !== 'chest-' + R.id);
}
/** What lived in the water comes out. From now on this is a room with an enemy in it like any other. */
export function rouse(level) {
  const R = drain(level);
  if (!R) return R;
  // The halls have to be laid out again: see enterWalk.
  level.rev = (level.rev || 0) + 1;
  return Object.assign(R, { kind: 'crypt', pack: [DWELLER], goal: 'slay', cleared: false });
}
