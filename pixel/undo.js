// Taking back a step. A step can be taken back only if nothing came of it, which is not decided by a list of dangers but by looking: apart from
// where the person stands and how far they can still go, the whole fight has to be exactly as it was, the dice included.
const MOVED = ['x', 'y', 'left', 'passed'];
/** The fight before a step, to be handed to `stepOf` after it. */
export const before = F => JSON.stringify(F);
/** What it takes to undo the step that `id` has just made, or null if it had any consequence. */
export function stepOf(was, F, id) {
  if (!F.events.length || !F.events.every(e => e.e === 'move' && e.u === id)) return null;
  const old = JSON.parse(was),
    now = JSON.parse(before(F)),
    a = old.units.find(u => u.id === id),
    b = now.units.find(u => u.id === id);
  const back = Object.fromEntries(MOVED.map(k => [k, a[k]]));
  for (const k of MOVED) b[k] = a[k];
  if (JSON.stringify(old) !== JSON.stringify(now)) return null;
  return { id, back, path: F.events.flatMap((e, i) => e.path.slice(i ? 1 : 0)).reverse() };
}
/** Puts them back where they stood. */
export function undo(F, { id, back, path }) {
  Object.assign(F.unit(id), back);
  F.emit('move', { u: id, path });
}
