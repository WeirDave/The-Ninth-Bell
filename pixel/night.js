// A night at the inn or in a camp, as it is seen: the picture goes dark, and the next one comes out of the dark. The night itself has passed at once, so nothing
// waits for this, and a game that is closed in the dark has lost nothing.
import { W, H, g, atRest, canvas, rect, mid, ui } from './draw.js';
import { motion } from './motion.js';

/** Milliseconds until it is dark, that it stays dark, and until the picture is back. */
export const NIGHT = { dusk: 450, dark: 650, dawn: 800 };
/** How dark it is `t` milliseconds after the party lay down, from 0 to 1. */
export const darkAt = (t, { dusk, dark, dawn } = NIGHT) =>
  t < 0 || t >= dusk + dark + dawn ? 0 : t < dusk ? t / dusk : t < dusk + dark ? 1 : 1 - (t - dusk - dark) / dawn;
let from = -1e9,
  before = null;
/** It gets dark over what is on the screen `cv` now. Without motion the picture just changes, as nothing may darken it then. */
export function nightfall(cv) {
  if (!motion.on) return;
  before ||= canvas(cv.width, cv.height);
  const q = before.getContext('2d');
  q.clearRect(0, 0, cv.width, cv.height);
  q.drawImage(cv, 0, 0);
  from = ui.now;
}
/** Whether the next page is still hidden, so that nothing on it can be clicked. */
export const asleep = () => ui.now - from < NIGHT.dusk + NIGHT.dark;
/** Whoever does not want to wait goes straight to the morning. */
export const rise = () => {
  from = ui.now - NIGHT.dusk - NIGHT.dark;
};
/** Drawn over the finished page. */
export function drawNight() {
  const t = ui.now - from,
    k = darkAt(t);
  if (!k) return;
  g.save();
  if (t < NIGHT.dusk) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(before, 0, 0);
  }
  atRest();
  rect(0, 0, W, H, '#05060f', k);
  if (asleep()) {
    // What lies hidden is not read out yet either.
    ui.hot = [];
    if (ui.words) ui.words = [];
    if (k === 1) mid(W / 2, H / 2 - 4, 'The night passes', '#8a90c0');
  }
  g.restore();
}
