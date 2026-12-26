// The story before the game: four pictures of Vessen in the snow that lead up to the new character, and the arrival that follows it.
import { INTRO, ARRIVAL, say } from './story.js';
import { g, W, H, CR, DIM, GOLD, OR, rect, text, mid, wrap, panel, icon, sprite, ui, inBox, button, wideButton } from './draw.js';
import { person } from './art-people.js';
import { SFX } from './sound.js';
import { drawView } from './town.js';
import { figure, stand } from './talk.js';

const LOW = 158;
let page = null, since = 0;
/** Starts the story. It is told once for each new game, before the dice. */
export function newOpening() { page = 0; since = ui.now; }
export const telling = () => page !== null;
const go = n => { page = n; since = ui.now; };
function next() { if (page + 1 < INTRO.length) { SFX.tick(); go(page + 1); } else finish(); }
function finish() { SFX.bell(); page = null; }

/** The town at twice its size, with (x, y) of the ordinary view in the middle. `extra` draws in the same places. */
function close(x, y, extra) {
  g.save(); g.beginPath(); g.rect(0, 0, W, LOW); g.clip(); g.translate(W / 2 - Math.round(x) * 2, LOW / 2 - Math.round(y) * 2); g.scale(2, 2);
  drawView(); extra?.(); g.restore();
}
const ease = p => { const q = Math.min(1, Math.max(0, p)); return q * q * (3 - 2 * q); };
const walks = (k, x, y, n = 0) => stand(sprite(k), x, y - (Math.floor(ui.now / 420 + n) % 2));
const PICTURES = [
  t => close(302, 62 - 6 * ease(t / 9000)),
  t => close(320, 66 + 34 * ease(t / 9000)),
  () => close(124, 128, () => { walks('skel', 104, 164); walks('sworn', 126, 166, 1); walks('ghoul', 206, 165, 2); walks('skel', 34, 167, 3); }),
  // Nobody has decided yet who this is, so there is only a shape in the snow.
  t => close(358, 146, () => stand(person({ cls: 'mage' }, { mode: 'dark', flip: true }), 432 - 44 * ease(t / 6000), 178 + 8 * ease(t / 6000) - (t < 6000 ? Math.floor(t / 260) % 2 : 0))),
];
/** The words under a picture. Returns the lines, so that something can be put beside them. */
function words(s, w = 430) { rect(0, LOW, W, H - LOW, '#0d0a14'); rect(0, LOW, W, 1, '#a88654'); wrap(s, w).forEach((l, i) => text((W - 430) / 2, LOW + 9 + i * 12, l)); }

export function drawOpening(G) {
  PICTURES[page](ui.now - since); words(INTRO[page]);
  for (let i = 0; i < INTRO.length; i++) rect(W / 2 - INTRO.length * 5 + i * 10, 234, 4, 4, i === page ? GOLD : '#4a4058');
  const last = page === INTRO.length - 1; wideButton(W / 2 - 70, 242, 140, last ? 'Create a character' : 'Go on', next);
  const h = inBox({ x: 400, y: 244, w: 60, h: 18 }); if (!last) { text(418, 250, 'Skip', h ? CR : DIM); button(400, 244, 60, 18, finish); }
  text(20, 250, 'Menu', inBox({ x: 10, y: 244, w: 50, h: 18 }) ? GOLD : DIM); button(10, 244, 50, 18, G.menu);
}
/** Keys while the story is told. Escape is left to the menu. */
export function openingKey(e) { if (e.key !== 'Enter' && e.key !== ' ') return false; if (!e.repeat) next(); return true; }

/** The new character comes in through the snow with the letter, and with what was sent along with it. */
export function drawArrival(G) {
  const S = G.S, m = S.party[0], F = figure(m); close(172, 168, () => { rect(183, 205, 14, 3, '#0f0b18', .4); stand(F, 190, 207 - Math.floor(ui.now / 620) % 2); });
  words(say(ARRIVAL, S), 340); const x = 376; panel(x, LOW + 8, 90, 58, '#5c4a46', '#14101d'); mid(x + 45, LOW + 13, 'In the parcel', DIM);
  icon('gold', x + 10, LOW + 26); text(x + 28, LOW + 29, `${S.gold} gold`, OR); icon('potion', x + 10, LOW + 45); text(x + 28, LOW + 48, `${S.potions} potions`, OR);
  wideButton(W / 2 - 55, 242, 110, 'Enter Vessen', () => enter(G));
}
const enter = G => { SFX.bell(); G.act(q => { q.stage = 'town'; }); };
export function arrivalKey(G, e) { if (e.key !== 'Enter' && e.key !== ' ') return false; if (!e.repeat) enter(G); return true; }
