// News of a newer version, for copies that are opened from disk: the line on the title, and the screen that says how to update.
// The page cannot replace its own file, so the installing is done by "Update The Ninth Bell", which lies beside it.
import { W, H, CR, DIM, GOLD, OR, big, inBox, mid, panel, button, rect, short, text, touch, tw, wash, wideButton, wrap } from './draw.js';
import { SFX } from './sound.js';
import { check, compare, folder, LIST, newer, onDisk, PAGE, read, steps, VERSION_NOW, web } from './versions.js';

const ROWS = 5;
export { check, compare, folder, LIST, newer, onDisk, PAGE, read, steps, VERSION_NOW };

/** Whether the screen covers the title. Called without a value, it only says so. */
let open = false;
export const news = v => {
  const was = open;
  if (v !== undefined && v !== was) {
    open = v;
    SFX.tick();
  }
  return was;
};
/** The line under the buttons of the title. On the web page a click on it loads the page again. */
export function drawNews(y, reload) {
  const n = newer()[0];
  if (!n) return false;
  const s = `Version ${n.v} is out. ${touch ? 'Tap' : 'Click'} here to ${web() ? 'reload' : 'update'}.`,
    w = tw(s) + 16,
    x = (W - w) >> 1,
    h = inBox({ x, y: y - 4, w, h: 16 });
  if (h) rect(x, y - 4, w, 15, '#2a1e30');
  mid(W / 2, y, s, h ? CR : GOLD);
  button(x, y - 4, w, 16, () => (web() ? reload() : news(true)));
  return true;
}
/** A path has no spaces to break at where it is too long, so it is cut wherever the line ends. */
function lines(s, w) {
  return wrap(s, w).flatMap(l => {
    const L = [];
    while (tw(l) > w) {
      let n = l.length;
      while (tw(l.slice(0, n)) > w) n--;
      L.push(l.slice(0, n));
      l = l.slice(n);
    }
    return [...L, l];
  });
}
export function drawUpdate() {
  const N = newer();
  if (!N.length) {
    open = false;
    return;
  }
  wash();
  big(W / 2, 10, `Version ${N[0].v} is out`, '#ffd860', 2);
  mid(W / 2, 33, `This is version ${VERSION_NOW}. Saved games and settings stay as they are.`, DIM);
  const more = N.length > ROWS,
    L = N.slice(0, more ? ROWS - 1 : ROWS),
    h = 22 + (L.length + more) * 12;
  panel(16, 46, 448, h, '#5c4a46');
  text(24, 53, 'What is new', OR);
  L.forEach((r, i) => {
    text(24, 66 + i * 12, r.v, GOLD);
    text(66, 66 + i * 12, short(r.s || 'See the release page', 390), CR);
  });
  if (more) text(66, 66 + L.length * 12, `and ${N.length - L.length} more, on the release page`, DIM);
  let y = 46 + h + 9;
  text(24, y, 'How to update', OR);
  y += 13;
  steps().forEach((s, i) => {
    text(24, y, `${i + 1}.`, GOLD);
    lines(s, 420)
      .slice(0, 3)
      .forEach(l => {
        text(38, y, l);
        y += 11;
      });
    y += 2;
  });
  wideButton(W / 2 - 114, H - 30, 110, 'Release page', () => {
    SFX.tick();
    window.open(PAGE, '_blank', 'noopener,noreferrer');
  });
  wideButton(W / 2 + 4, H - 30, 110, 'Done', () => news(false));
}
