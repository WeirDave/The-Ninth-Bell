// The page "3D version": the party can go along to the other version of the game, and is met here when it comes from there.
import { W, CR, DIM, GOLD, GREEN, OR, big, cursorAt, dress, enlarged, mid, palOf, short, sprite, wash, wideButton, wrap } from './draw.js';
import { SFX } from './sound.js';
import { CLASSES } from './party.js';
import { leaderOf } from './classes.js';
import { fileName, outcome, save } from './keep.js';

const BAD = '#ff9a7a';
/** '' while it is closed, 'go' before the party leaves, and 'come' when it is waiting to come in. */
let open = '',
  /** Who is waiting, as pixel/journey.js writes them down. */
  guest = null,
  says = null;
const say = (s, c = GREEN) => {
  says = { s, c };
};
/** Opens the page, closes it, or says without a value which one is open. */
export const crossing = (v, r = null) => {
  const was = open;
  if (v === undefined || (v || '') === was) return was;
  open = v || '';
  guest = open === 'come' ? r : null;
  says = null;
  if (guest) guest.party.forEach((m, i) => dress({ ...m, id: `guest:${i}` }));
  SFX.tick();
  return was;
};

function people(L, idOf, y) {
  L.forEach((m, i) => {
    const id = idOf(m, i),
      x = W / 2 + (i - (L.length - 1) / 2) * 96,
      q = sprite(id, palOf(id));
    enlarged(q, Math.round(x - q.width), y - q.height * 2, 2);
    mid(x, y + 6, short(m.name, 90), OR);
    mid(x, y + 17, `${CLASSES[m.cls].name} ${m.level}`, DIM);
  });
}
const lines = (t, y, c = CR) => {
  const L = wrap(t, 400);
  L.forEach((l, i) => mid(W / 2, y + i * 11, l, c));
  return y + L.length * 11;
};

export function drawCrossing(G) {
  wash();
  if (open === 'come') drawGuests(G);
  else drawGoing(G);
  if (says) mid(W / 2, 216, says.s, says.c);
}
/** Before the party leaves. The game here stays as it is, and waits. */
function drawGoing(G) {
  const S = G.S,
    why = G.stuck();
  big(W / 2, 10, 'To the 3D version', '#ffd860', 2);
  people(S.party, m => m.id, 104);
  const y = lines(
    'Your party can carry on in the 3D version, with its levels, talents, gear and gold. The halls under the abbey are laid out differently there.',
    134,
  );
  // Between here and the buttons there is room for two lines, so a reason why they cannot go stands in place of the rest.
  lines(why || 'This game waits for you here. When your party comes back, it brings everything it has gained.', y + 6, why ? BAD : DIM);
  wideButton(
    W / 2 - 184,
    192,
    180,
    'Take the party along',
    () => {
      const no = G.cross();
      if (no) {
        SFX.no();
        say(no, BAD);
      } else SFX.bell();
    },
    !why,
  );
  wideButton(W / 2 + 4, 192, 180, 'Go without the party', () => {
    crossing('');
    G.leave(G.across);
  });
  wideButton(
    W / 2 - 184,
    234,
    180,
    'Save the party to a file',
    async () => {
      SFX.tick();
      says = null;
      try {
        const how = await save(fileName(`Party - ${leaderOf(S.party).name}`), G.partyFile());
        if (open) say(outcome(how), how === 'none' ? DIM : GREEN);
      } catch {
        say('The browser could not save the file.', BAD);
      }
    },
    !why,
  );
  wideButton(W / 2 + 4, 234, 180, 'Stay here', () => crossing(''));
  cursorAt(why ? 'away' : 'start');
}
/** A party has come from the 3D version. */
function drawGuests(G) {
  const home = G.homeOf(guest);
  big(W / 2, 10, 'A party from the 3D version', '#ffd860', 2);
  people(guest.party, (m, i) => `guest:${i}`, 104);
  let y = lines(
    home.same
      ? `They come back to the game that they left. In "Game ${home.n}" they take the place of the party that is there now.`
      : `They begin in Vessen with their levels, talents, things and gold, and with what they have done so far. It becomes "Game ${home.n}".`,
    138,
  );
  if (home.takes)
    lines(
      home.lost
        ? 'The game that is there is kept as "Earlier autosave" under "Load game", but the one kept there now is lost.'
        : 'The game that is there now is kept. "Earlier autosave" under "Load game" leads back to it.',
      y + 3,
      home.lost ? BAD : DIM,
    );
  wideButton(W / 2 - 184, 192, 180, 'Continue with them', () => {
    const no = G.welcome(guest);
    if (no) {
      SFX.no();
      say(no, BAD);
      return;
    }
    crossing('');
    SFX.bell();
    G.resume();
  });
  wideButton(W / 2 + 4, 192, 180, 'Not now', () => crossing(''));
  wideButton(W / 2 - 90, 234, 180, 'Leave them there', () => {
    G.stay(guest);
    crossing('');
  });
  mid(W / 2, 258, 'After "Not now" the title asks again the next time. Their game in the 3D version waits in any case.', DIM);
  cursorAt('start');
}
/** Whether anything is said on the page now, for the tests. */
export const told = () => says?.s || '';
