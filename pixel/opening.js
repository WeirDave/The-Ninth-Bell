// The story before the game: the letter that Odile Marrick sent, with four pictures of what she writes about, and the arrival of the one who answers it.
import { INTRO, SIGNED, ARRIVAL, say } from './story.js';
import {
  g,
  W,
  H,
  CR,
  DIM,
  GOLD,
  OR,
  rect,
  text,
  mid,
  wrap,
  panel,
  icon,
  sprite,
  ui,
  inBox,
  button,
  wideButton,
  uses,
  keyed,
  menuButton,
  signature,
} from './draw.js';
import { SFX } from './sound.js';
import { drawFar } from './town.js';
import { drawAwake, drawSilent } from './abbey.js';
import { drawGateway } from './arrival.js';
import { figure, folk, stand } from './talk.js';
import { leaderOf } from './classes.js';

/** Where the picture ends and the row of buttons begins. What is written lies over the foot of the picture. */
const LOW = 248;
let page = null,
  since = 0;
/** Starts the story. It is told once for each new game, before the dice. */
export function newOpening() {
  page = 0;
  since = ui.now;
}
export const telling = () => page !== null;
const go = n => {
  page = n;
  since = ui.now;
};
/** The second picture is where the ninth bell is heard for the first time: one stroke, from deep down. */
function next() {
  if (page + 1 < INTRO.length) {
    go(page + 1);
    page === 1 ? SFX.toll(0.5) : SFX.tick();
  } else finish();
}
function finish() {
  SFX.bell();
  page = null;
}

/** The town at twice its size, with (x, y) of the ordinary view in the middle and `low` down. `extra` draws in the same places. */
function close(x, y, low, extra) {
  g.save();
  g.beginPath();
  g.rect(0, 0, W, LOW);
  g.clip();
  // Steps of half a dot, which is one dot of the canvas. Whole dots of the town would be seen as jumps.
  g.translate(W / 2 - Math.round(x * 4) / 2, low - Math.round(y * 4) / 2);
  g.scale(2, 2);
  drawFar(ui.now);
  // The street ends where the row of buttons of the game begins. Here there is more of it.
  rect(0, 227, W, 30, '#8f86b8');
  extra?.();
  g.restore();
}
const ease = p => {
  const q = Math.min(1, Math.max(0, p));
  return q * q * (3 - 2 * q);
};
const walks = (k, x, y, n = 0) => stand(sprite(k), x, y - (Math.floor(ui.now / 420 + n) % 2));
const PICTURES = [
  // The eight bells ring once, with the stroke that began the new game.
  t => drawAwake(ui.now, t),
  // Then they are silent, and the ninth rings once under the snow.
  t => drawSilent(ui.now, t),
  () =>
    close(124, 164, 160, () => {
      // One is at the door of the inn. Nobody hides the bench and the table beside it.
      walks('skel', 167, 165);
      walks('sworn', 118, 166, 1);
      walks('ghoul', 206, 165, 2);
      walks('skel', 34, 167, 3);
    }),
  // Odile Marrick, who wrote the letters, where she stands in the town. Nobody has decided yet who came with the fifth, so that person is not shown.
  t =>
    close(306 - 24 * ease(t / 9000), 197, 158, () => {
      rect(263, 195, 14, 3, '#0f0b18', 0.4);
      stand(folk('odile'), 270, 197 - (Math.sin(t / 900) > 0.3 ? 1 : 0));
    }),
];
/** The row under the picture that holds the buttons. */
function foot() {
  rect(0, LOW, W, H - LOW, '#0d0a14');
  rect(0, LOW, W, 1, '#a88654');
}
/** A page of the letter: ink on paper, like the notes that are found in the abbey. It is only as high as what is written on it. */
function letter(s, signed) {
  const L = wrap(s, 450),
    h = L.length * 11 + 9 + (signed ? 9 : 0),
    y = LOW - 3 - h;
  panel(6, y, 468, h, '#a8895a', '#d8c69a');
  rect(8, y + 2, 464, 2, '#e8d8b0');
  rect(8, y + h - 4, 464, 2, '#b8a272');
  L.forEach((l, i) => text(15, y + 6 + i * 11, l, '#33241c', false));
  if (signed) signature(464, y + h - 5, SIGNED, '#4a2c20');
}

export function drawOpening(G) {
  PICTURES[page](ui.now - since);
  foot();
  letter(INTRO[page], page === INTRO.length - 1);
  for (let i = 0; i < INTRO.length; i++) rect(110 + i * 10, 257, 4, 4, i === page ? GOLD : '#4a4058');
  const last = page === INTRO.length - 1;
  wideButton(W / 2 - 70, 251, 140, keyed(last ? 'Create a character' : 'Continue'), next, true, 17);
  const h = inBox({ x: 400, y: 251, w: 60, h: 17 });
  if (!last) {
    text(418, 256, 'Skip', h ? CR : DIM);
    button(400, 251, 60, 17, finish);
  }
  menuButton(G.menu, 253, 8);
}
/** Keys while the story is told. Escape is left to the menu. */
export function openingKey(e) {
  if (!uses(e)) return false;
  if (!e.repeat) next();
  return true;
}

/** The new character comes in through the snow with the letter, and with what was sent along with it. */
export function drawArrival(G) {
  const S = G.S,
    m = leaderOf(S.party),
    F = figure(m);
  drawGateway(ui.now, () => {
    g.save();
    g.scale(2, 2);
    rect(89, 88, 14, 3, '#0f0b18', 0.4);
    stand(F, 96, 90 - (Math.floor(ui.now / 620) % 2));
    g.restore();
  });
  foot();
  const L = wrap(say(ARRIVAL, S), 350),
    h = Math.max(44, L.length * 12 + 9),
    y = LOW - 3 - h,
    x = 380;
  panel(6, y, 468, h, '#5c4a46', '#14101d');
  L.forEach((l, i) => text(15, y + 6 + i * 12, l));
  rect(x - 8, y + 6, 1, h - 12, '#5c4a46');
  mid(x + 43, y + 8, 'With the letter', DIM);
  icon('gold', x + 10, y + 21);
  text(x + 28, y + 24, `${S.gold} gold`, OR);
  wideButton(W / 2 - 55, 251, 110, keyed('Enter Vessen'), () => enter(G), true, 17);
}
const enter = G => {
  SFX.bell();
  G.act(q => {
    q.stage = 'town';
  });
};
export function arrivalKey(G, e) {
  if (!uses(e)) return false;
  if (!e.repeat) enter(G);
  return true;
}
