// The page "About", which "Settings" on the title leads to.
import { W, H, DIM, OR, big, mid, panel, text, wash, wideButton, wrap } from './draw.js';
import { SFX } from './sound.js';
import { credits, HELP, LICENSES } from './credits.js';
import { VERSION_NOW } from './versions.js';

/** Whether the page covers the settings. Called without a value, it only says so. */
let open = false;
export const about = v => {
  const was = open;
  if (v !== undefined && v !== was) {
    open = v;
    SFX.tick();
  }
  return was;
};

const go = to => {
  SFX.tick();
  window.open(to, '_blank', 'noopener,noreferrer');
};
export function drawAbout() {
  wash();
  big(W / 2, 8, 'About The Ninth Bell', '#ffd860', 2);
  if (VERSION_NOW) mid(W / 2, 30, `Pixel version, ${VERSION_NOW}`, DIM);
  panel(16, 42, W - 32, 190, '#5c4a46');
  let y = 50;
  for (const [name, says] of credits(false)) {
    text(24, y, name, OR);
    for (const l of wrap(says, W - 134)) {
      text(100, y, l);
      y += 11;
    }
    y += 6;
  }
  wideButton(W / 2 - 172, H - 32, 110, 'Get help', () => go(HELP));
  wideButton(W / 2 - 55, H - 32, 110, 'Licenses', () => go(LICENSES));
  wideButton(W / 2 + 62, H - 32, 110, 'Done', () => about(false));
}
