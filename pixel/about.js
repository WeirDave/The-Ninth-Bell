// The page "About", which "Help" leads to.
import { W, H, DIM, OR, big, mid, panel, text, wash, wideButton, wrap } from './draw.js';
import { SFX } from './sound.js';
import { credits, LICENSES } from './credits.js';
import { VERSION_NOW } from './versions.js';
import { devOn, devTools } from './dev.js';

/** Whether the page covers "Help". Called without a value, it only says so. */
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
  let y = 47;
  for (const [name, says] of credits(false)) {
    text(24, y, name, OR);
    for (const l of wrap(says, W - 134)) {
      text(100, y, l);
      y += 10;
    }
    y += 4;
  }
  [
    ['Licenses', () => go(LICENSES)],
    [devOn() ? 'Exit dev tools' : 'Dev tools', devTools],
    ['Done', () => about(false)],
  ].forEach(([s, f], i) => wideButton(16 + i * 151, H - 32, 146, s, f));
}
