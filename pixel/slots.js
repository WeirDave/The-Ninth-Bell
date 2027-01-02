// Three games side by side, each with an autosave and three saves that the player makes. Here are the places they have in the browser, and the screens "Load game", "Save" and the question which game a new one is to replace. The 3D version works the same way: see src/panels.js.
import {
  W,
  CR,
  DIM,
  GOLD,
  OR,
  big,
  button,
  cursorAt,
  dress,
  headOf,
  inBox,
  mid,
  palOf,
  panel,
  right,
  short,
  text,
  wash,
  wideButton,
} from './draw.js';
import { SFX } from './sound.js';
import { leaderOf } from './classes.js';
import { readFolder } from './folder.js';

export const SLOTS = [1, 2, 3],
  /** The saves that the player makes, in each of the three games. */
  SAVES = [1, 2, 3],
  CHOSEN = 'ninthbell.pixel.slot';
/** Where the autosave of a game lies. The first has the place that the only one had before, so that an older game is found there. */
export const keyOf = n => 'ninthbell.pixel.saga' + (n > 1 ? '.' + n : '');
/** Where the save `k` of a game lies: 'auto', 'before' for the earlier autosave, or 1 to 3. */
export const saveKey = (n, k) => keyOf(n) + (k === 'auto' ? '' : k === 'before' ? '.before' : '.save.' + k);
export const nameOf = k => (k === 'auto' ? 'Autosave' : k === 'before' ? 'Earlier autosave' : `Save ${k}`);
export const chosen = () => {
  try {
    const n = +localStorage.getItem(CHOSEN);
    return SLOTS.includes(n) ? n : 1;
  } catch {
    return 1;
  }
};
export const keepChosen = n => {
  try {
    localStorage.setItem(CHOSEN, String(n));
  } catch {
    /* private window */
  }
};

const BAD = '#ff9a7a';
/** '' while closed, 'load', 'save', 'folder' for what lies in the save folder, 'newer' if the game has gone on in it, or 'new' for the question which of three games makes room. */
let open = '',
  L = [],
  tab = 1,
  page = 0,
  /** The game that the screens were opened for. */
  from = null,
  sure = null,
  why = '';
const idOf = (n, k, i) => `slot:${n}:${k}:${i}`;
/** Looks again at what is saved. It is asked for when a screen opens and after each change, not on every frame. */
function look(G) {
  L = G.saves();
  for (const q of L) for (const s of q.L) s.S?.party.forEach((m, i) => dress({ ...m, id: idOf(q.n, s.k, i) }));
}
/** Opens one of the screens, or closes it with false. Called without a value, it says which one is open. Closing it during a question only leaves the question. */
export const slots = (v, G) => {
  const was = open;
  if (v === undefined || (v || '') === was) return was;
  SFX.tick();
  why = '';
  if (!v && sure) {
    sure = null;
    return was;
  }
  sure = null;
  // Back from the folder to where it was opened.
  if (!v && was === 'folder') v = 'load';
  open = v || '';
  page = 0;
  if (G) from = G;
  if (open) {
    tab = from.slot;
    look(from);
  }
  return was;
};
const whereIs = S =>
  S.stage === 'done'
    ? 'This game is finished'
    : S.grim && S.stage === 'lost'
      ? 'This game is over'
      : `In ${(S.depth && S.levels[S.depth]?.name) || 'Vessen'}`;
const when = t => {
  if (!t) return '';
  const d = new Date(t),
    two = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
};
const faces = (q, s, x, y, rows) =>
  s.S.party.forEach((m, j) => {
    const id = idOf(q.n, s.k, j);
    headOf(id, x + j * 25, y, palOf(id), rows);
  });
/** The save that stands for a game: the autosave, or else whatever there is. */
const faceOf = q => q.L.find(s => s.k === 'auto' && s.S) || q.L.find(s => s.S);
/** Whether there is no autosave that would be kept as the earlier one. */
const over = q => {
  const S = q.L.find(s => s.k === 'auto').S;
  return !S || S.stage === 'done' || (S.grim && S.stage === 'lost');
};
const empty = q => !q.L.some(s => s.S || s.bad);
const leads = s => leaderOf(s.S.party);
const fail = s => {
  SFX.no();
  why = s;
};
/** A question at the foot of the screen. `f` returns why it cannot be done, or ''. */
const ask = (s, yes, f) => {
  SFX.tick();
  why = '';
  sure = { s, yes, f };
};

/** One save as a row. */
function row(q, s, y, f) {
  const live = !!f && !sure,
    h = live && inBox({ x: 12, y, w: 456, h: 27 });
  panel(12, y, 456, 27, h ? '#ffffff' : '#5c4a46', h ? '#2a1e30' : '#1a1524');
  text(20, y + 5, nameOf(s.k), f ? OR : DIM);
  if (s.S) {
    text(20, y + 15, when(s.S.when), DIM);
    faces(q, s, 122, y + 4, 19);
    text(232, y + 5, short(leads(s).name, 110), CR);
    right(460, y + 5, `Level ${leads(s).level}`, DIM);
    text(232, y + 15, short(whereIs(s.S), 140), DIM);
    right(460, y + 15, `Fights won: ${s.S.tally?.fights || 0}`, DIM);
  } else text(122, y + 10, s.bad ? 'This save cannot be read. It is kept as it is.' : 'Empty', s.bad ? BAD : DIM);
  if (live) button(12, y, 456, 27, f);
}
function drawTabs(G) {
  L.forEach((q, i) => {
    const x = 12 + i * 153,
      on = q.n === tab,
      h = !sure && inBox({ x, y: 30, w: 150, h: 27 }),
      s = faceOf(q);
    panel(x, 30, 150, 27, h ? '#ffffff' : on ? GOLD : '#5c4a46', on ? '#5a2430' : h ? '#2a1e30' : '#1a1524');
    text(x + 7, 35, `Game ${q.n}`, OR);
    if (q.n === G.slot && s) right(x + 143, 35, 'Current', GOLD);
    text(x + 7, 45, s ? short(`${leads(s).name}, level ${leads(s).level}`, 136) : 'Empty', s ? CR : DIM);
    if (!sure)
      button(x, 30, 150, 27, () => {
        SFX.tick();
        why = '';
        tab = q.n;
      });
  });
}
function drawLoad(G, done) {
  const q = L.find(q => q.n === tab);
  drawTabs(G);
  q.L.filter(s => s.k !== 'before' || s.S).forEach((s, i) => {
    row(
      q,
      s,
      62 + i * 30,
      s.S &&
        (() => {
          // From the menu of a game: that one is saved and left first.
          if (done && !done()) {
            fail('Not while somebody moves.');
            return;
          }
          const no = G.loadFrom(q.n, s.k);
          if (no) {
            look(G);
            fail(no);
            return;
          }
          open = '';
          SFX.bell();
          G.resume();
        }),
    );
    if (s.k === 'auto' && s.S && !sure) cursorAt('start');
  });
  if (!sure && G.folder?.how === 'ready')
    wideButton(358, 234, 110, 'Save folder', () => {
      if (done && !done()) {
        fail('Not while somebody moves.');
        return;
      }
      readFolder();
      slots('folder', G);
    });
  foot(G, 'Each game saves itself. "Save" in the menu during a game makes the others.');
  if (!sure && !empty(q)) {
    const playing = done && q.n === G.slot;
    wideButton(12, 234, 110, 'Delete this game', () =>
      ask(
        playing
          ? `Delete Game ${q.n}, which you are playing now? It is lost with all of its saves.`
          : `Delete Game ${q.n} with all of its saves? It cannot be brought back.`,
        'Yes, delete it',
        () => {
          const no = G.mayErase(q.n);
          if (no) return no;
          // The one that is being played is left first, and the title is what remains.
          if (playing) {
            if (!done()) return 'Not while somebody moves.';
            open = '';
          }
          G.eraseGame(q.n);
          return '';
        },
      ),
    );
  }
}
/** A file from the save folder as a row. */
function fileRow(q, y, f) {
  const h = !!f && inBox({ x: 12, y, w: 456, h: 27 });
  panel(12, y, 456, 27, h ? '#ffffff' : '#5c4a46', h ? '#2a1e30' : '#1a1524');
  text(20, y + 5, q.part === 'auto' ? 'Autosave' : `Save ${q.part}`, OR);
  text(20, y + 15, when(q.when), DIM);
  text(142, y + 5, short(q.name, 200), CR);
  text(142, y + 15, short(q.place === 'Vessen' || q.place.startsWith('The ') ? `In ${q.place}` : q.place, 200), DIM);
  right(460, y + 5, `Level ${q.level}`, DIM);
  if (/\(other computer/.test(q.file)) right(460, y + 15, 'From another computer', DIM);
  if (f) button(12, y, 456, 27, f);
}
const goOnFrom = (G, q) => {
  const no = G.loadFile(q);
  if (no) {
    fail(no);
    return;
  }
  open = '';
  SFX.bell();
  G.resume();
};
const PAGE = 5;
function drawFolder(G) {
  const F = G.folderFiles,
    n = Math.max(1, Math.ceil(F.length / PAGE));
  page = Math.min(page, n - 1);
  mid(W / 2, 32, short(`Folder "${G.folder.name}". A game goes on in its own place, or gets an empty one.`, 456), DIM);
  F.slice(page * PAGE, (page + 1) * PAGE).forEach((q, i) => {
    fileRow(q, 62 + i * 30, () => goOnFrom(G, q));
    if (!i) cursorAt('start');
  });
  if (!F.length) mid(W / 2, 120, 'There is no save of the pixel version in it yet.', DIM);
  if (n > 1) {
    const turn = d => () => {
      SFX.tick();
      page += d;
    };
    wideButton(12, 234, 80, 'Newer', turn(-1), page > 0);
    wideButton(96, 234, 80, 'Older', turn(1), page < n - 1);
  }
  foot(G, n > 1 ? `Page ${page + 1} of ${n}` : '');
}
/** The game chosen now has gone on somewhere else that shares the folder. Neither is thrown away without being asked. */
function drawNewer(G) {
  const q = G.newer,
    S = G.S;
  if (!q) {
    open = '';
    return;
  }
  mid(W / 2, 44, 'It was played somewhere else after it was last saved here. Which one goes on?');
  text(12, 70, 'In the save folder', GOLD);
  fileRow(q, 82);
  text(12, 124, 'In this browser', GOLD);
  fileRow(
    {
      part: 'auto',
      when: S.when,
      name: leaderOf(S.party).name,
      level: leaderOf(S.party).level,
      place: (S.depth && S.levels[S.depth]?.name) || 'Vessen',
      file: '',
    },
    136,
  );
  mid(W / 2, 178, 'If you take that one, this one stays as "Earlier autosave" under "Load game".', DIM);
  wideButton(W / 2 - 184, 196, 180, 'Take the one from the folder', () => goOnFrom(G, q));
  cursorAt('start');
  wideButton(W / 2 + 4, 196, 180, 'Keep the one here', () => {
    G.keepMine(q);
    open = '';
    SFX.bell();
    G.resume();
  });
  if (why) mid(W / 2, 224, why, BAD);
  wideButton(W / 2 - 55, 234, 110, 'Back', () => slots(false));
}
function drawSave(G) {
  const q = L.find(q => q.n === G.slot),
    no = G.unsavable();
  mid(W / 2, 40, `Game ${G.slot}`, OR);
  q.L.filter(s => s.k !== 'auto' && s.k !== 'before').forEach((s, i) => {
    const put = () => {
      const bad = G.saveTo(s.k);
      if (!bad) why = `${nameOf(s.k)} is written.`;
      return bad;
    };
    row(
      q,
      s,
      62 + i * 34,
      !no &&
        (() => {
          if (s.S || s.bad) {
            ask(`Replace ${nameOf(s.k)}? What is saved there now is lost.`, 'Yes, replace it', put);
            return;
          }
          const bad = put();
          look(G);
          if (bad) fail(bad);
          else SFX.heal();
        }),
    );
  });
  foot(G, no || 'The game also saves itself after every action, as "Autosave".', !!no);
}
/** All three are taken. One is chosen, and asked about, before the new game begins. */
function drawNew(G) {
  L.forEach((q, i) => {
    const y = 46 + i * 56,
      s = faceOf(q),
      h = !sure && inBox({ x: 12, y, w: 456, h: 52 });
    panel(12, y, 456, 52, h ? '#ffffff' : '#5c4a46', h ? '#2a1e30' : '#1a1524');
    text(22, y + 8, `Game ${q.n}`, OR);
    if (s) {
      faces(q, s, 92, y + 8, 19);
      text(200, y + 8, short(s.S.party.map(m => m.name).join(', '), 258), CR);
      text(200, y + 20, whereIs(s.S), DIM);
      text(200, y + 32, `Level ${leads(s).level}`, DIM);
      right(458, y + 32, when(s.S.when), DIM);
    } else text(92, y + 14, empty(q) ? 'Empty' : 'This game cannot be read.', DIM);
    if (!sure)
      button(12, y, 456, 52, () => {
        const begin = () => {
          const no = G.mayLeave(q.n);
          if (!no) {
            open = '';
            SFX.bell();
            G.create(q.n);
          }
          return no;
        };
        if (empty(q)) {
          const no = begin();
          if (no) fail(no);
        } else
          ask(
            over(q)
              ? `Replace Game ${q.n}? It is lost with all of its saves.`
              : `Replace Game ${q.n}? Saves 1 to 3 are lost. The autosave stays as "Earlier autosave".`,
            'Yes, replace it',
            begin,
          );
      });
  });
  foot(G, 'Nothing is replaced before the new game begins.');
}
/** The line below, and either "Done" or the answers to a question. The answers lie apart from what led here, so that a double click does nothing. */
function foot(G, note, bad = false) {
  if (sure) {
    const q = sure;
    mid(W / 2, 219, q.s, '#ffe9a0');
    wideButton(W / 2 - 114, 234, 110, q.yes, () => {
      sure = null;
      const no = q.f();
      if (open) look(G);
      if (no) fail(no);
      else SFX.tick();
    });
    wideButton(W / 2 + 4, 234, 110, 'No', () => slots(false));
    cursorAt('start');
    return;
  }
  mid(W / 2, 219, why || note, bad || (why && !/is written/.test(why)) ? BAD : DIM);
  wideButton(W / 2 - 55, 234, 110, open === 'new' || open === 'folder' ? 'Back' : 'Done', () => slots(false));
  if (open !== 'load' && open !== 'folder') cursorAt('start');
}
/** `leave` is given when it lies over a game. It saves that one and leads to the title, and returns false if that cannot be done now. */
export function drawSlots(G, leave = null) {
  const full = !L.some(empty);
  const head = { save: 'Save', load: 'Load game', folder: 'Save folder', newer: 'This game is newer in the save folder' };
  wash();
  big(W / 2, 8, head[open] || (full ? 'All three games are taken' : 'New game'), '#ffd860', 2);
  if (open === 'new')
    mid(W / 2, 32, full ? 'Which one makes room for the new game?' : 'The game chosen now cannot be saved, and would be lost.', DIM);
  if (open === 'folder') drawFolder(G);
  else if (open === 'newer') drawNewer(G);
  else if (open === 'save') drawSave(G);
  else if (open === 'new') drawNew(G);
  else drawLoad(G, leave);
}
