/** Whether the picture may move by itself. The setting "Shaking and flashing" decides, and everything that shakes, sways, flashes or blinks asks here. */
export const motion = { on: true };
/** Whether something that blinks is to be seen just now, `ms` on and `ms` off. Without motion it is always there. */
export const blink = (t, ms) => !motion.on || Math.floor(t / ms) % 2 === 1;
/** The wave of something that glows stronger and weaker, from -1 to 1. Without motion it stands still. */
export const pulse = x => (motion.on ? Math.sin(x) : 0);
/** The clock for what flickers and runs along a line. Without motion it stands still. */
export const tick = t => (motion.on ? t : 0);
