/**
 * How quickly fights are shown, the same in both versions. The pixel version saves the place in this list, and a click on the setting goes on to the next one, so new ones belong at the end.
 */
export const PACES = [
  { n: 'Normal', x: 1 },
  { n: 'Fast', x: 1.6 },
  { n: 'Very fast', x: 2.5 },
  { n: 'Slow', x: 0.5 },
];
/** The same from slow to fast, for a row of buttons. */
export const IN_ORDER = [...PACES].sort((a, b) => a.x - b.x);
/** A saved speed of the 3D version as one that can be chosen. The former "Steady" lay between "Slow" and "Normal", and becomes "Slow". */
export const readPace = x => (PACES.some(p => p.x === x) ? x : x > 0 && x < 1 ? 0.5 : 1);
