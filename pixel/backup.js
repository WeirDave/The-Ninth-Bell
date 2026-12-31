// The screen "Backup", which the settings lead to: the saved game as a file, and back again.
import { W, CR, DIM, GOLD, GREEN, OR, big, dress, enlarged, mid, palOf, short, sprite, wash, wideButton } from './draw.js';
import { SFX } from './sound.js';
import { canAsk, canShare, backupName, outcome, pick, save, share } from './keep.js';
import { leaderOf } from './classes.js';
import { crossing } from './crossing.js';

let open = false,
  shares = false,
  found = null,
  says = null;
const BAD = '#ff9a7a',
  say = (s, c = GREEN) => {
    says = { s, c };
  };
/** Whether the screen is shown. Called without a value, it only says so. Closing it during the question about a file only leaves the question. */
export const backup = v => {
  const was = open;
  if (v === undefined || v === was) return was;
  SFX.tick();
  says = null;
  if (!v && found) {
    found = null;
    return true;
  }
  open = v;
  if (v) shares = canShare();
  return was;
};

function people(L, y) {
  L.forEach((m, i) => {
    const id = `file:${i}`;
    dress({ ...m, id });
    const x = W / 2 + (i - (L.length - 1) / 2) * 76,
      q = sprite(id, palOf(id));
    enlarged(q, Math.round(x - q.width), y - q.height * 2, 2);
    mid(x, y + 6, short(m.name, 72), OR);
  });
}
const whereIs = S =>
  S.stage === 'done' ? 'This game is finished.' : `The party is in ${(S.depth && S.levels[S.depth]?.name) || 'Vessen'}.`;

/** What the buttons do in this browser. Firefox on a phone can neither share a file nor ask, and a button that is only missing looks like a fault. */
export const aboutFiles = (shares, asks) =>
  shares
    ? '"Share" gives the file to another app, such as Dropbox.'
    : asks
      ? 'This browser cannot share files with other apps.'
      : 'This browser cannot share files or ask where to save. The file goes to its downloads.';

/** `during` is given when it lies over a game, and leads from it to the title. */
export function drawBackup(G, during = false) {
  if (found) {
    drawQuestion(G, during);
    return;
  }
  const S = G.real ?? G.S,
    any = !!(S || G.book.length),
    side = shares ? 188 : 124;
  wash();
  big(W / 2, 12, 'Backup', '#ffd860', 2);
  [
    'The game is saved in this browser, on this device, and is sent nowhere.',
    'It is lost if the data of the browser is cleared. A file keeps a copy of it,',
    'and can take the game to another browser or another device.',
  ].forEach((l, i) => mid(W / 2, 42 + i * 12, l, i ? DIM : CR));
  if (S) {
    people(S.party, 142);
    mid(W / 2, 162, whereIs(S), DIM);
  } else mid(W / 2, 120, any ? 'There is no saved game now, only earlier ones.' : 'There is no saved game yet.', DIM);
  wideButton(
    W / 2 - side,
    182,
    120,
    'Save to a file',
    async () => {
      SFX.tick();
      says = null;
      try {
        const how = await save(backupName(leaderOf(S?.party)?.name), G.toFile());
        if (open) say(outcome(how), how === 'none' ? DIM : GREEN);
      } catch {
        say('The browser could not save the file.', BAD);
      }
    },
    any,
  );
  if (shares)
    wideButton(
      W / 2 - 60,
      182,
      120,
      'Share',
      async () => {
        SFX.tick();
        says = null;
        if (!(await share(backupName(leaderOf(S?.party)?.name), G.toFile())) && open)
          say('The browser could not share the file. "Save to a file" still works.', BAD);
      },
      any,
    );
  wideButton(W / 2 + side - 120, 182, 120, 'Load from a file', () => {
    SFX.tick();
    says = null;
    pick(t => {
      if (!open) return;
      const q = G.fromFile(t);
      if (q.why) {
        SFX.no();
        say(q.why, BAD);
      } else if (q.guest) {
        // They come in on the title, because the game that is being played has to be saved and left first.
        if (during) during();
        crossing('come', q.guest);
      } else found = q;
    });
  });
  if (says) mid(W / 2, 210, says.s, says.c);
  mid(W / 2, 222, aboutFiles(shares, canAsk()), DIM);
  wideButton(W / 2 - 55, 234, 110, 'Done', () => backup(false));
}
/** What is in the file, before anything here is replaced. */
function drawQuestion(G, during) {
  const { S, book } = found,
    here = G.real ?? G.S,
    n = book.length;
  wash();
  big(W / 2, 28, S ? 'Load this game?' : 'Load the earlier games?', '#ffd860', 2);
  if (S) {
    people(S.party, 112);
    mid(W / 2, 130, whereIs(S), DIM);
  }
  if (n) mid(W / 2, 142, `The file also lists ${n} earlier game${n > 1 ? 's' : ''}.`, DIM);
  // The same as when a new game begins: another game is kept, and one that is the same or over is not.
  const stays = S && here && S.seed !== here.seed && here.stage !== 'done' && !(here.grim && here.stage === 'lost');
  if (stays) mid(W / 2, 156, 'The saved game that is here now is kept. "Bring back the earlier game" leads back to it.');
  const lost = S && here && !stays ? 'The saved game that is here now is lost.' : '';
  if (!stays) mid(W / 2, 156, lost || 'Nothing that is saved here is lost.', lost ? BAD : CR);
  const yes = () => {
    const q = found;
    found = null;
    // The game underneath is left first. It saves itself then, which must not happen to the one from the file.
    if (during) during();
    SFX.bell();
    if (G.restore(q)) say(q.S && q.S.stage !== 'done' ? 'It is loaded. "Continue" on the title goes on with it.' : 'It is loaded.', GOLD);
    else say(G.trouble, BAD);
  };
  // In the middle of somebody's move a game cannot be left.
  wideButton(W / 2 - 114, 172, 110, 'Yes, load it', yes, !during || !G.busy);
  wideButton(W / 2 + 4, 172, 110, 'No', () => backup(false));
}
