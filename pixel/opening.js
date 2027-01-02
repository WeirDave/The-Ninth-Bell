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
import { drawAlone, drawFar } from './town.js';
import { figure, folk, stand } from './talk.js';
import { leaderOf } from './classes.js';

const LOW = 158;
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

/** The town at twice its size, with (x, y) of the ordinary view in the middle. `extra` draws in the same places, and `struck` is how long ago the bells in the tower rang. */
function close(x, y, extra, struck = null) {
  g.save();
  g.beginPath();
  g.rect(0, 0, W, LOW);
  g.clip();
  // Steps of half a dot, which is one dot of the canvas. Whole dots of the town would be seen as jumps.
  g.translate(W / 2 - Math.round(x * 4) / 2, LOW / 2 - Math.round(y * 4) / 2);
  g.scale(2, 2);
  drawFar(ui.now, null, struck);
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
  t => close(302, 56, null, t),
  // Then they are silent, and the ninth rings once under the snow.
  t => {
    g.save();
    g.beginPath();
    g.rect(0, 0, W, LOW);
    g.clip();
    drawAlone(ui.now, t, LOW);
    g.restore();
  },
  () =>
    close(124, 128, () => {
      walks('skel', 104, 164);
      walks('sworn', 126, 166, 1);
      walks('ghoul', 206, 165, 2);
      walks('skel', 34, 167, 3);
    }),
  // Odile Marrick, who wrote the letters, where she stands in the town. Nobody has decided yet who came with the fifth, so that person is not shown.
  t =>
    close(306 - 24 * ease(t / 9000), 161, () => {
      rect(263, 195, 14, 3, '#0f0b18', 0.4);
      stand(folk('odile'), 270, 197 - (Math.sin(t / 900) > 0.3 ? 1 : 0));
    }),
];
/** The words under a picture. Returns the lines, so that something can be put beside them. */
function words(s, w = 430) {
  rect(0, LOW, W, H - LOW, '#0d0a14');
  rect(0, LOW, W, 1, '#a88654');
  wrap(s, w).forEach((l, i) => text((W - 430) / 2, LOW + 9 + i * 12, l));
}

/** A page of the letter: ink on paper, like the notes that are found in the abbey. */
function letter(s, signed) {
  rect(0, LOW, W, H - LOW, '#0d0a14');
  panel(15, LOW - 2, 450, 76, '#a8895a', '#d8c69a');
  rect(17, LOW, 446, 2, '#e8d8b0');
  rect(17, LOW + 70, 446, 2, '#b8a272');
  wrap(s, 430).forEach((l, i) => text(25, LOW + 4 + i * 11, l, '#33241c', false));
  if (signed) signature(457, LOW + 69, SIGNED, '#4a2c20');
}

export function drawOpening(G) {
  PICTURES[page](ui.now - since);
  letter(INTRO[page], page === INTRO.length - 1);
  for (let i = 0; i < INTRO.length; i++) rect(W / 2 - INTRO.length * 5 + i * 10, 235, 4, 4, i === page ? GOLD : '#4a4058');
  const last = page === INTRO.length - 1;
  wideButton(W / 2 - 70, 242, 140, keyed(last ? 'Create a character' : 'Go on'), next);
  const h = inBox({ x: 400, y: 244, w: 60, h: 18 });
  if (!last) {
    text(418, 250, 'Skip', h ? CR : DIM);
    button(400, 244, 60, 18, finish);
  }
  menuButton(G.menu, 246, 14);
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
  close(172, 168, () => {
    rect(183, 205, 14, 3, '#0f0b18', 0.4);
    stand(F, 190, 207 - (Math.floor(ui.now / 620) % 2));
  });
  words(say(ARRIVAL, S), 340);
  const x = 376;
  panel(x, LOW + 8, 90, 38, '#5c4a46', '#14101d');
  mid(x + 45, LOW + 13, 'With the letter', DIM);
  icon('gold', x + 10, LOW + 26);
  text(x + 28, LOW + 29, `${S.gold} gold`, OR);
  wideButton(W / 2 - 55, 242, 110, keyed('Enter Vessen'), () => enter(G));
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
