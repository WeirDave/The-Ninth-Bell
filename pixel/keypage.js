// The page "Keys", which the settings lead to: a click on a row, and then the key that is to be used.
import { W, CR, DIM, GOLD, GREEN, OR, big, button, inBox, mid, rect, right, text, wash, wideButton } from './draw.js';
import { SFX } from './sound.js';
import { USES, asUsual, assign, changed, labelOf } from './keys.js';

let open = false,
  waits = null,
  says = null;
/** Whether the page is shown. Called without a value, it only says so. Closing it while it waits for a key only ends the waiting. */
export const keyPage = v => {
  const was = open;
  if (v === undefined || v === was) return was;
  SFX.tick();
  says = null;
  if (!v && waits) {
    waits = null;
    return true;
  }
  open = v;
  waits = null;
  return was;
};
/** Hears every key first while the page waits for one. True if it did. */
export function takeKey(e) {
  if (!open || !waits) return false;
  if (e.repeat) return true;
  if (e.key === 'Escape') {
    waits = null;
    SFX.tick();
    return true;
  }
  const c = waits,
    name = USES.find(q => q[0] === c)[1];
  if (!assign(c, e)) {
    SFX.no();
    says = ['This key always keeps its use. Choose a letter, a sign, Space, Tab, Shift or Del.', '#ff9a7a'];
    return true;
  }
  waits = null;
  SFX.bell();
  says = [`"${name}" is now ${labelOf(c)}.`, GREEN];
  return true;
}
export function drawKeys() {
  wash();
  big(W / 2, 8, 'Keys', '#ffd860', 2);
  mid(W / 2, 28, 'Click a row, and press the new key for it. A key that had another use changes places.', DIM);
  USES.forEach(([c, n], i) => {
    const x = i < 11 ? 8 : 244,
      y = 41 + (i % 11) * 15,
      b = { x, y, w: 228, h: 15 },
      on = waits === c;
    if (on || inBox(b)) rect(x, y, 228, 15, on ? '#4a281e' : '#2a1e30');
    text(x + 6, y + 4, n, CR);
    right(x + 222, y + 4, on ? 'Press a key' : labelOf(c), on ? GOLD : OR);
    button(x, y, 228, 15, () => {
      SFX.tick();
      says = null;
      waits = on ? null : c;
    });
  });
  if (says) mid(W / 2, 216, says[0], says[1]);
  else
    mid(
      W / 2,
      216,
      waits ? 'Esc leaves it as it was.' : 'The numbers, the arrows, Enter, Esc, Home and F1 to F4 always keep their use.',
      DIM,
    );
  wideButton(W / 2 - 55, 236, 110, 'Done', () => keyPage(false));
  wideButton(
    W - 114,
    236,
    106,
    'The usual keys',
    () => {
      asUsual();
      waits = null;
      SFX.tick();
      says = ['Every key does what it did at first.', GREEN];
    },
    changed(),
  );
}
