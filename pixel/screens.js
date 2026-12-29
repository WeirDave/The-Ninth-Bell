// Every screen but the fight: the title, the map and its stops, rewards, and the end of a run.
import { ABIL, explain, castsOf, opensAt, FIRST_BOOK, GEAR, FOES, foeHp, sortOf, picOf, suitOf, placeOf } from './rules.js';
import { usual } from './weapons.js';
import * as Run from './run.js';
import { canUndo } from './saga.js';
import { TREE, TALENTS, CLASS, named, whose, cost, before } from './talents.js';
import {
  g,
  W,
  H,
  CR,
  DIM,
  GOLD,
  RED,
  GREEN,
  OR,
  rect,
  text,
  tw,
  mid,
  right,
  wrap,
  panel,
  dot,
  sprite,
  icon,
  enlarged,
  headOf,
  palOf,
  worn,
  ui,
  inBox,
  button,
  wideButton,
  withKey,
  big,
  card,
  tray,
  wash,
  touch,
  short,
  menuButton,
} from './draw.js';
import { SFX, sound, LOUD } from './sound.js';
import { blink, motion, pulse } from './motion.js';
import { LEVELS, nextLevel } from './music.js';
import { AMOUNTS, amountOf, mist, nextAmount } from './mist.js';
import { drawFar } from './town.js';
import { drawShelf, shelf } from './shelf.js';
import { backup, drawBackup } from './backup.js';
import { canFill, filled, filledAlready } from './window.js';
import { ORDINARY, GENTLE, STRONGER, strength, harder, readStrength } from './danger.js';
import { check, drawNews, drawUpdate, news, onDisk, VERSION_NOW } from './update.js';
import { otherAt } from './other.js';
import { about, drawAbout } from './about.js';
import { devOn, devTools } from './dev.js';
import { drawKeys, keyPage } from './keypage.js';
import { large } from './large.js';
import { drawSlots, slots } from './slots.js';

const KEY = 'ninthbell.pixel.opt';
export const opt = {
  mute: false,
  music: 1,
  speed: 0,
  spoken: false,
  large: false,
  dice: true,
  rolls: true,
  hold: true,
  mist: 1,
  full: true,
  whole: true,
  grim: false,
  tough: ORDINARY,
  past: true,
  updates: true,
  runs: 0,
  done: 0,
  loud: 3,
  help: true,
  helped: false,
  shake: !matchMedia('(prefers-reduced-motion: reduce)').matches,
};
try {
  Object.assign(opt, JSON.parse(localStorage.getItem(KEY)) || {});
  opt.speed = [0, 1, 2].includes(opt.speed) ? opt.speed : 0;
  opt.music = LEVELS[opt.music] ? opt.music : 1;
  opt.spoken = opt.spoken === true;
  opt.dice = opt.dice !== false;
  opt.rolls = opt.rolls !== false;
  opt.hold = opt.hold !== false;
  opt.mist = amountOf(opt.mist);
  opt.past = opt.past !== false;
  opt.updates = opt.updates !== false;
  opt.tough = readStrength(opt.tough);
  opt.whole = opt.whole !== false;
  delete opt.wide; /* what it was called while it was off by default: a value from then was seldom chosen */
} catch {
  /* defaults */
}
sound.mute = opt.mute;
mist.amount = opt.mist;
check(opt.updates);
opt.loud = [1, 2, 3, 4].includes(opt.loud) ? opt.loud : 3;
opt.shake = opt.shake !== false;
opt.help = opt.help !== false;
sound.loud = LOUD[opt.loud];
motion.on = opt.shake;
large.on = opt.large = opt.large === true;
export const keepOpt = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(opt));
  } catch {
    /* private window */
  }
};
/** How strong the enemies of a saved game are. One from before version 4.32.0 may not say so: then it was the weaker of the two there were, unless the option says otherwise. */
export const toughOf = S => S.tough ?? (opt.tough === STRONGER ? STRONGER : GENTLE);
/** Whether the game is to fill the screen. It does unless that is turned off, for a phone and for a mouse apart. */
export const filling = () => (touch ? opt.full : opt.whole);
function setFilling(v, G) {
  opt[touch ? 'full' : 'whole'] = v;
  keepOpt();
  G.widen();
}
const mac = () => /^Mac/.test(globalThis.navigator?.platform || '');
/** When the size of the text was last changed. */
let sized = null;
let sure = 0,
  asking = null,
  gone = null,
  counted = null,
  quitting = null;

/** Whether the talent trees cover the screen. Called without a value, it switches them. */
let growing = false;
export const tree = (v = !growing) => {
  const was = growing;
  tree.open = growing = v;
  if (was !== v) SFX.tick();
  return was;
};
function party(R) {
  tray();
  const can = !growing && Run.canLearn(R);
  if (can && blink(ui.now, 350)) rect(261, 231, 72, 25, GOLD);
  wideButton(262, 232, 70, growing ? 'Done' : withKey('T', 'Talents'), () => tree());
  mid(297, 258, R.points ? `${R.points} point${R.points > 1 ? 's' : ''}` : 'No points', R.points ? GOLD : DIM);
  Run.WHO.forEach((k, i) => {
    const x = card(i, k, Run.NAME[k], R.hp[k], Run.maxOf(R, k), { on: ui.tip?.who === k });
    button(x, 232, 49, 35, null, { who: k });
  });
  icon('gold', 216, 235);
  text(233, 238, R.gold);
  icon('potion', 216, 251);
  text(233, 254, R.potions);
  const N = [R.next.blessed && 'Bless next fight', R.next.casts && 'Spells +1 next fight', R.next.dread && 'Harder next fight'].filter(
    Boolean,
  );
  N.forEach((n, i) => text(344, 233 + i * 12, n, R.next.dread && i === N.length - 1 ? '#ff9a7a' : '#ffe9a0'));
}
/** What somebody carries, in the wide panel. */
function gearOf(R, k, y) {
  panel(8, y, 464, 50, '#5c4a46');
  text(16, y + 7, Run.NAME[k], OR);
  text(16, y + 19, Run.called(R, k, 'w'));
  text(16, y + 31, Run.called(R, k, 'a'));
  const L = R.gear.filter(q => GEAR[q].who === k);
  if (!L.length) text(170, y + 19, 'No finds yet', DIM);
  L.slice(0, 3).forEach((q, i) => {
    text(170, y + 7 + i * 12, GEAR[q].n, GOLD);
    text(312, y + 7 + i * 12, wrap(GEAR[q].d, 156)[0], DIM);
  });
}
const top = (R, s, sub) => {
  mid(W / 2, 12, s, GOLD);
  if (sub) mid(W / 2, 25, sub, DIM);
};

/** Where the picture ends and the buttons begin. The town is drawn a little lower than it lies in the game, so that the abbey has room under the name, and the people stand in the street, below the boards of the shops. */
const MENU = 216;
/** Whether the settings cover the title. Called without a value, it switches them. The screens "Earlier games", "Backup" and the one about a new version are closed in the same way. Closing them during the question about deleting only leaves the question. */
let setting = false;
export const settings = (v = !setting) => {
  if (!v && (about(false) || shelf(false) || slots(false) || backup(false) || news(false) || keyPage(false))) return true;
  if (asking && !v) {
    asking = null;
    SFX.tick();
    return true;
  }
  const was = setting;
  setting = v;
  gone = null;
  if (was !== v) SFX.tick();
  return was;
};
settings.open = () => asking || setting || shelf() || slots() || news();
/** Where the 3D version is, or nothing. */
export const beside = () => otherAt('The Ninth Bell 3D.html');
/** Says on the title for a while that it is not there. */
let absent = null;
export const notThere = () => {
  absent = ui.now;
  SFX.no();
};
export function drawTitle(G) {
  if (shelf()) {
    drawShelf(G);
    return;
  }
  if (news()) {
    drawUpdate();
    return;
  }
  if (slots()) {
    drawSlots(G);
    return;
  }
  if (setting) {
    if (asking && !(asking === 'run' ? G.R : G.S)) asking = null;
    /* another window has deleted it */ if (about()) drawAbout();
    else if (backup()) drawBackup(G);
    else if (asking) drawDelete(G);
    else drawSettings(G);
    return;
  }
  // A game that is over can still be gone back to, as long as its last page leads anywhere.
  const S = G.S,
    live = S && S.stage !== 'done',
    over = !!S && canUndo(S);
  rect(0, 0, W, 16, '#0e0c26');
  g.save();
  g.translate(0, 14);
  drawFar();
  g.restore();
  rect(0, 0, W, 60, '#0a0818', 0.3);
  for (const [d, c] of [
    [2, '#0a0814'],
    [0, '#ffd860'],
  ])
    big(W / 2 + d, 6 + d, 'The Ninth Bell', c, 4);
  // On the line on which the large letters stand.
  if (VERSION_NOW) text(W / 2 + tw('The Ninth Bell') * 2 + 7, 27, 'v' + VERSION_NOW, DIM);
  mid(W / 2, 46, 'Something is ringing under the abbey, and the dead are walking home.', CR);
  const L = live ? S.party.map(m => m.id) : ['brannoc', 'corvin', 'isaude', 'wren'];
  L.forEach((k, i) => {
    const q = sprite(k, live ? palOf(k) : '', i > 1),
      m = W / 2 + [-30, 30, -90, 90][live ? i : [2, 0, 1, 3][i]];
    rect(m - 13, MENU - 7, 26, 4, '#0a0814', 0.4);
    enlarged(q, m - q.width, MENU - 3 - q.height * 2 + (Math.floor(ui.now / 520 + i * 2) % 2 ? 1 : 0), 2);
  });
  rect(0, MENU, W, H - MENU, '#0d0a14');
  rect(0, MENU, W, 1, '#a88654');
  const other = beside(),
    on = live && sure && ui.now - sure < 4000,
    then = f => () => {
      sure = 0;
      f();
    };
  // Every button in one place: the games above, and everything else below.
  const games = [
      live
        ? [
            'Continue',
            then(() => {
              SFX.bell();
              G.resume();
            }),
          ]
        : over && [
            'The last page',
            () => {
              SFX.bell();
              G.resume();
            },
          ],
      [
        on ? 'Yes, start again' : 'New game',
        () => {
          if (live && !on) {
            sure = ui.now;
            SFX.no();
            return;
          }
          sure = 0;
          SFX.bell();
          G.create();
        },
      ],
      G.slots && ['Saved games', then(() => slots(true, G.slots))],
      G.book?.length && ['Earlier games', then(() => shelf(true))],
    ],
    rest = [
      ['Settings', then(() => settings(true))],
      // On a phone the game fills the screen by itself when it is begun.
      canFill() &&
        !touch &&
        !filledAlready() && [
          filled() ? 'In a window' : 'Full screen',
          then(() => {
            SFX.tick();
            setFilling(!filled(), G);
          }),
        ],
      other && [
        '3D version',
        then(() => {
          SFX.tick();
          G.leave(other);
        }),
      ],
      (!other || onDisk()) && [
        'Quit',
        then(() => {
          quitting = ui.now;
          SFX.tick();
          G.quit();
        }),
      ],
    ];
  [games, rest].forEach((row, r) => {
    const L = row.filter(Boolean),
      w = 108;
    L.forEach(([s, f], i) => wideButton((W + 8 - L.length * (w + 8)) / 2 + i * (w + 8), MENU + 4 + r * 20, w, s, f, true, 17));
  });
  // Still here a moment after "Quit": a browser does not let every tab close itself, so the way out is named.
  const stuck = quitting !== null && ui.now - quitting > 600 && ui.now - quitting < 9000,
    line = MENU + 44;
  if (stuck)
    mid(
      W / 2,
      line,
      touch
        ? 'The browser keeps the game open. Close the tab to quit.'
        : mac()
          ? 'The browser keeps the game open. Cmd+W closes the tab, and Cmd+Q the browser.'
          : 'The browser keeps the game open. Ctrl+W closes the tab, and Alt+F4 the window.',
      '#ff9a7a',
    );
  else if (absent !== null && ui.now - absent < 9000)
    mid(W / 2, line, 'The 3D version was not found. "The Ninth Bell 3D.html" has to be in the same folder.', '#ff9a7a');
  else if (on) {
    const [s, bad] = replaced(G);
    mid(W / 2, line, s, bad ? '#ff9a7a' : '#ffe9a0');
  } else if (G.trouble) mid(W / 2, line, G.trouble, '#ff9a7a');
  // Before a first game, what the story is about. It makes room for the line that a newer version is out.
  else {
    const told = drawNews(line);
    if (!S && !G.book?.length)
      mid(W / 2, told ? 57 : line, 'The story deals with the death of children, with grief, and with undead violence.', '#b9adc4');
  }
}
/** What becomes of the saved game when a new one begins, and whether anything is lost: one earlier game is kept, unless it was over. */
const replaced = G =>
  G.S.grim && G.S.stage === 'lost'
    ? ['The saved game is lost', true]
    : G.before
      ? ['The saved game is kept under "Settings", but the one kept there now is lost', true]
      : ['The saved game is kept, and can be brought back under "Settings"', false];
/** The question before a saved game is deleted, with who is in it. Its buttons lie away from the one that led here, so that a double click deletes nothing. */
function drawDelete(G) {
  const run = asking === 'run',
    S = G.S,
    what = run ? 'The run from an earlier version' : 'The saved game',
    L = run ? [] : S.party;
  wash();
  big(W / 2, 28, run ? 'Delete the old run?' : 'Delete the saved game?', '#ffd860', 2);
  L.forEach((m, i) => {
    const x = W / 2 + (i - (L.length - 1) / 2) * 76,
      q = sprite(m.id, palOf(m.id));
    enlarged(q, Math.round(x - q.width), 112 - q.height * 2, 2);
    mid(x, 118, short(m.name, 72), OR);
  });
  mid(
    W / 2,
    130,
    run
      ? 'It was begun in version 2.0.0 or 2.1.0.'
      : S.stage === 'done'
        ? 'This game is finished.'
        : `The party is in ${(S.depth && S.levels[S.depth]?.name) || 'Vessen'}.`,
    DIM,
  );
  mid(W / 2, 143, `${what} cannot be brought back. The settings stay as they are.`);
  wideButton(W / 2 - 114, 160, 110, 'Yes, delete it', () => {
    asking = null;
    sure = 0;
    SFX.tick();
    G.erase(run);
    gone = { s: `${what} is deleted.`, t: ui.now };
  });
  wideButton(W / 2 + 4, 160, 110, 'No, keep it', () => settings(false));
}
/** The settings, opened from the title: two columns, each setting with its value and what that value does. A description is one line, so that an empty line stays between two settings. With `during` they lie over a game, where nothing can be done to the saved one. */
export function drawSettings(G, during = false) {
  if (keyPage()) {
    drawKeys();
    return;
  }
  const S = G.S,
    live = S && S.stage !== 'done',
    run = !during && G.R && G.R.stage !== 'done',
    prior = !during && G.before,
    low = run || prior,
    wide = canFill(),
    disk = onDisk(),
    WIDE = 228,
    ROWS = 12 + wide + disk > 12 ? 7 : 6,
    STEP = ROWS > 6 ? 27 : low ? 30 : 33,
    TOP = ROWS > 6 ? 26 : 30;
  let n = 0;
  wash();
  big(W / 2, 8, 'Settings', '#ffd860', 2);
  const set = (name, v, about, f) => {
    const x = n < ROWS ? 8 : 244,
      y = TOP + (n++ % ROWS) * STEP,
      h = inBox({ x, y, w: WIDE, h: STEP });
    if (h) rect(x, y, WIDE, STEP, '#2a1e30');
    const t = y + ((STEP - 18) >> 1);
    text(x + 6, t, name, CR);
    right(x + WIDE - 6, t, v, h ? GOLD : OR);
    text(x + 6, t + 9, about, DIM);
    button(x, y, WIDE, STEP, () => {
      SFX.tick();
      f();
      keepOpt();
    });
  };
  set(
    'When everybody falls',
    opt.grim ? 'The game is over' : 'Retry, or go home',
    live && !!S.grim !== opt.grim
      ? 'Starts with the next new game.'
      : opt.grim
        ? 'A lost fight ends the game for good.'
        : 'Going home costs half of the gold.',
    () => {
      opt.grim = !opt.grim;
    },
  );
  // The current game has its own strength, because one from an older version goes on as it was. A click changes it, and new games as well.
  const foes = strength(live ? toughOf(S) : opt.tough);
  set('Enemies', foes.n, foes.d, () => {
    opt.tough = harder(foes.k);
    if (live) {
      S.tough = opt.tough;
      G.store?.();
    }
  });
  set('Fight speed', ['Normal', 'Fast', 'Very fast'][opt.speed], 'How quickly moves and attacks are shown.', () => {
    opt.speed = (opt.speed + 1) % 3;
  });
  set(
    'End of the round',
    opt.hold ? 'With the button' : 'Automatic',
    opt.hold ? 'The enemies wait for "End round".' : 'It ends when nobody can do more.',
    () => {
      opt.hold = !opt.hold;
    },
  );
  set(
    'Dice in fights',
    opt.rolls ? 'Visible dice roll' : 'Only the result',
    opt.rolls ? 'For attacks and saving throws.' : 'Attacks and saving throws show no die.',
    () => {
      opt.rolls = !opt.rolls;
    },
  );
  set(
    'Dice in conversations',
    opt.dice ? 'Visible dice roll' : 'Only the result',
    opt.dice ? 'For answers that need luck or skill.' : 'Answers that need luck show no die.',
    () => {
      opt.dice = !opt.dice;
    },
  );
  set(
    'Text in conversations',
    opt.spoken ? 'Word by word' : 'All at once',
    opt.spoken ? 'A click shows the rest.' : 'Everything said is there immediately.',
    () => {
      opt.spoken = !opt.spoken;
    },
  );
  set(
    'Items from earlier games',
    opt.past ? 'On' : 'Off',
    opt.past ? 'You can find what earlier parties left.' : 'New games hold nothing from before.',
    () => {
      opt.past = !opt.past;
    },
  );
  set(
    'Sound',
    LEVELS[opt.mute ? 0 : opt.loud],
    opt.mute ? 'Everything is silent, the music too.' : '"Off" silences the music too.',
    louder,
  );
  set('Music', LEVELS[opt.music], opt.mute && opt.music ? 'Not heard while "Sound" is off.' : 'How loud the music is.', () => {
    opt.music = nextLevel(opt.music);
  });
  set(
    'Mist in the halls',
    AMOUNTS[opt.mist],
    opt.mist ? 'Mist, smoke and water, only for looks.' : 'This can help a slow computer.',
    () => {
      mist.amount = opt.mist = nextAmount(opt.mist);
      mist.tired = false;
    },
  );
  set(
    'Shaking and flashing',
    opt.shake ? 'On' : 'Off',
    opt.shake ? 'With blows, steps and what is ready.' : 'The picture stays still. Nothing blinks.',
    () => {
      motion.on = opt.shake = !opt.shake;
    },
  );
  if (disk)
    set(
      'Look for new versions',
      opt.updates ? 'On' : 'Off',
      opt.updates ? 'Checked when the game starts.' : 'The game never looks for a new version.',
      () => {
        opt.updates = !opt.updates;
        check(opt.updates);
      },
    );
  if (wide)
    set('Full screen', filling() ? 'On' : 'Off', filling() ? 'The game fills the screen.' : 'The game stays in the browser window.', () =>
      setFilling(!filling(), G),
    );
  // What can be done to a saved game stands apart from the options and looks like a button, as a click on it does more than choose.
  if (run) {
    text(14, 218, 'A run from an earlier version', DIM);
    wideButton(
      172,
      215,
      60,
      'Finish it',
      () => {
        settings(false);
        G.resume(true);
      },
      true,
      14,
    );
    wideButton(
      244,
      215,
      60,
      'Delete',
      () => {
        asking = 'run';
        SFX.tick();
      },
      true,
      14,
    );
  }
  const fresh = gone && ui.now - gone.t < 4000;
  if (prior && !fresh)
    wideButton(
      312,
      215,
      158,
      'Bring back the earlier game',
      () => {
        const both = S && S.stage !== 'done',
          ok = G.bringBack();
        (ok ? SFX.heal : SFX.no)();
        gone = {
          s: !ok ? 'It could not be brought back.' : both ? 'It is back. The other one is kept.' : 'The earlier game is back.',
          t: ui.now,
        };
      },
      true,
      14,
    );
  if (S && !during)
    wideButton(8, 236, 107, 'Delete saved game', () => {
      asking = 'saga';
      SFX.tick();
    });
  if (!touch) wideButton(119, 236, 44, 'Keys', () => keyPage(true));
  wideButton(281, 236, 81, `Text: ${opt.large ? 'Large' : 'Normal'}`, () => {
    SFX.tick();
    large.on = opt.large = !opt.large;
    sized = ui.now;
    keepOpt();
  });
  if ((sized !== null && ui.now - sized < 5000) || inBox({ x: 281, y: 236, w: 81, h: 23 }))
    text(8, 261, 'For conversations, notes, the journal, messages and the help in a fight.', DIM);
  if (!during) {
    wideButton(W - 114, 236, 84, 'Backup', () => backup(true));
    wideButton(W - 82, 6, 55, 'About', () => about(true), true, 14);
  } else wideButton(W - 127, 6, 100, devOn() ? 'Exit dev tools' : 'Dev tools', devTools, true, 14);
  if (fresh) mid(run ? 391 : W / 2, 218, gone.s, GREEN);
  if (VERSION_NOW) right(W - 8, 260, 'Version ' + VERSION_NOW, DIM);
  wideButton(167, 236, 110, 'Done', () => settings(false));
}
/** Everything silent, or as loud again as it was: the key Del and the speaker. */
export function silence() {
  sound.mute = opt.mute = !opt.mute;
  keepOpt();
  SFX.tick();
}
/** Where the speaker lies on every screen: in the corner at the upper right, which nothing else may use. */
export const SPEAKER = [W - 18, 2];
/** The speaker, 14 by 14, which every screen has. It is crossed out in red while everything is silent. */
export function drawSpeaker(x, y, f) {
  const on = inBox({ x, y, w: 14, h: 14 }),
    c = on ? GOLD : opt.mute ? DIM : '#e0d4e4';
  panel(x, y, 14, 14, on ? GOLD : '#5c4a46', '#1a1524');
  // The box of the speaker, and its horn opening to the right.
  dot(x + 2.5, y + 5.5, 1.5, 3, c);
  for (let i = 0; i < 6; i++) dot(x + 4 + i / 2, y + 5.5 - i / 2, 0.5, 3 + i, c);
  if (opt.mute)
    for (let i = 0; i < 8; i++) {
      dot(x + 8 + i / 2, y + 5 + i / 2, 1, 0.5, '#ff7a6a');
      dot(x + 11.5 - i / 2, y + 5 + i / 2, 1, 0.5, '#ff7a6a');
    }
  else
    for (const [r, a] of [
      [2.2, 0.75],
      [4.4, 0.7],
    ])
      for (let i = -8; i <= 8; i++) dot(x + 7 + r * Math.cos((i / 8) * a), y + 6.75 + r * Math.sin((i / 8) * a), 0.5, 0.5, c);
  button(x, y, 14, 14, f);
}
/** "Sound" goes from loud to off, and then up again. What it is now can be heard at once. */
function louder() {
  const n = nextLevel(opt.mute ? 0 : opt.loud);
  opt.mute = !n;
  // What was chosen last is kept, for the key that switches the sound on again.
  if (n) opt.loud = n;
  sound.mute = opt.mute;
  sound.loud = LOUD[opt.loud];
  SFX.bell();
}
const X = n => 34 + n.l * 51.5,
  Y = n => 50 + n.lane * 34;
const BRIEF = { fight: 'Crypt', vault: 'Vault', camp: 'Camp', smith: 'Smith', event: 'Unknown', boss: 'Prior Aldous' },
  GAIN = {
    fight: 'Win: choose 1 of 3 rewards',
    vault: '',
    camp: 'Heal, pray or study',
    smith: 'Buy better gear and potions',
    event: 'Decide what to do, and take a chance',
    boss: 'Defeat him to end the ringing',
  };
/** Why anybody is down here, shown once before the first choice. */
function drawIntro(G) {
  wash();
  mid(W / 2, 16, 'The Bell Under the Abbey', GOLD);
  const S = sprite('bell');
  enlarged(S, W / 2 - S.width, 28, 2);
  [
    'For eight nights a bell has rung under the old abbey, and each night more of the dead have',
    'got up to answer it. Prior Aldous is ringing it. He was buried eleven years ago.',
    'Tonight is the ninth night, and nobody else would come.',
  ].forEach((l, i) => mid(W / 2, 84 + i * 11, l));
  panel(60, 124, 360, 92, '#a88654');
  [
    ['fight', 'Go down one step at a time, from left to right on the map.', 'At every step, click where to go next.'],
    ['vault', 'Win fights to earn gear, gold and talents.', 'Camps and smiths on the way help as well.'],
    ['boss', 'Reach Prior Aldous on the ninth step, and defeat him.', 'That is the end of the run.'],
  ].forEach(([k, a, b], i) => {
    icon(k, 72, 133 + i * 28, 1);
    text(96, 132 + i * 28, a);
    text(96, 143 + i * 28, b, DIM);
  });
  wideButton(W / 2 - 55, 230, 110, 'Set out', () => {
    SFX.bell();
    G.act(q => {
      q.told = 1;
    });
  });
}
/** One card for each place that can be walked to now. */
function drawChoices(G, L) {
  const R = G.R,
    w = Math.min(190, ((464 - (L.length - 1) * 4) / L.length) | 0),
    x0 = (W - L.length * w - (L.length - 1) * 4) >> 1;
  L.forEach((id, i) => {
    const n = R.map[id],
      x = x0 + i * (w + 4),
      on = ui.tip?.stop === id;
    panel(x, 172, w, 53, on ? '#ffffff' : GOLD, on ? '#4a2c3c' : '#2a1e30');
    icon(n.k, x + 5, 176);
    text(x + 22, 179, Run.STOPS[n.k].n, on ? CR : OR);
    if (n.pack) {
      const c = {};
      for (const k of n.pack) c[k] = (c[k] || 0) + 1;
      let X = x + 6;
      for (const k in c) {
        headOf(k, X, 191, '', 15);
        if (c[k] > 1) text(X + 17, 196, c[k], CR);
        X += Math.min(29, (w - 10) / Object.keys(c).length);
      }
    }
    wrap(n.k === 'vault' ? 'Win: choose 1 of 2 finds' : GAIN[n.k], w - 12)
      .slice(0, 2)
      .forEach((l, j, A) => text(x + 6, (n.pack ? 212 : 196) + j * 10 - (n.pack ? (A.length - 1) * 0 : 0), l, DIM));
    button(
      x,
      172,
      w,
      53,
      () => {
        SFX.bell();
        G.act(q => Run.go(q, id));
      },
      { stop: id, card: 1 },
    );
  });
}
function drawMap(G) {
  if (!G.R.at && !G.R.told) {
    drawIntro(G);
    return;
  }
  const R = G.R,
    M = R.map,
    W1 = Run.ways(R),
    tip = ui.tip?.stop && M[ui.tip.stop];
  rect(0, 0, W, H, '#110e19');
  for (let y = 0; y < 28; y++)
    for (let x = 0; x < 30; x++) if ((x * 7 + y * 13) % 11 === 0) rect(x * 16 + (y % 2) * 8, y * 8, 15, 7, '#17131f');
  for (let l = 0; l < 9; l += 2) rect(X({ l }) - 25, 34, 51, 136, '#1a1626', 0.6);
  const st = Run.step(R);
  mid(W / 2, 4, `Step ${st + 1} of 9: ${Run.STEPS[st][0]}`, GOLD);
  mid(W / 2, 15, Run.STEPS[st][1], DIM);
  mid(
    W / 2,
    26,
    W1.length > 1
      ? `Where next? ${touch ? 'Tap' : 'Click'} one of the ${['', '', 'two', 'three', 'four'][W1.length] || W1.length} cards below, or its place on the map.`
      : `Only one way leads on. ${touch ? 'Tap' : 'Click'} the card below.`,
    CR,
  );
  menuButton(G.menu);
  const near = new Set();
  if (tip) {
    const q = [tip.id];
    while (q.length) {
      const i = q.pop();
      if (near.has(i)) continue;
      near.add(i);
      q.push(...M[i].to);
    }
  }
  for (const n of Object.values(M))
    for (const t of n.to) {
      const m = M[t],
        i = R.been.indexOf(n.id),
        walked = i >= 0 && R.been[i + 1] === t,
        open = R.at === n.id,
        lit = near.has(n.id),
        c = walked ? '#ffd860' : open ? '#d8c8e8' : lit ? '#a888c8' : '#4a4058',
        a = X(n) + 12,
        b = Y(n),
        e = X(m) - 12,
        f = Y(m),
        k = Math.round(Math.hypot(e - a, f - b) / 5);
      for (let j = 0; j <= k; j++)
        rect(a + ((e - a) * j) / k, b + ((f - b) * j) / k, 2, 2, c, open && !walked ? 0.6 + 0.4 * pulse(ui.now / 200 - j) : 1);
    }
  for (const n of Object.values(M)) {
    const x = Math.round(X(n)),
      y = Math.round(Y(n)),
      can = W1.includes(n.id),
      been = R.been.includes(n.id),
      h = tip === n,
      r = n.k === 'boss' ? 14 : 11,
      up = can ? Math.round(pulse(ui.now / 260 + n.lane) * 1.4) : 0;
    panel(
      x - r,
      y - r + up,
      r * 2 + 1,
      r * 2 + 1,
      h ? '#ffffff' : can ? GOLD : been ? '#a88654' : n.k === 'boss' ? RED : '#5c4a6a',
      can ? '#3a2430' : been ? '#2a2420' : '#1c1728',
    );
    icon(n.k, x - 6, y - 6 + up);
    if (!can && !been && !near.has(n.id)) rect(x - r + 2, y - r + 2, r * 2 - 3, r * 2 - 3, '#1c1728', n.k === 'boss' ? 0.2 : 0.6);
    if (been && n.id !== R.at) rect(x - r + 2, y - r + 2, r * 2 - 3, r * 2 - 3, '#1a1420', 0.6);
    if (n.id === R.at) {
      const q = 14 + blink(ui.now, 300);
      for (const [i, j] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        rect(x + i * q, y + j * q, 2, 1, GOLD);
        rect(x + i * q, y + j * q, 1, 2, GOLD);
      }
    }
    button(
      x - r - 3,
      y - r - 3,
      r * 2 + 7,
      r * 2 + 7,
      () => {
        if (touch && picked !== n.id) {
          picked = n.id;
          SFX.tick();
          return;
        }
        picked = null;
        if (!can) {
          SFX.no();
          return;
        }
        SFX.bell();
        G.act(q => Run.go(q, n.id));
      },
      { stop: n.id },
    );
  }
  // The names come last, so that no path or box is drawn over them.
  const tag = (x, y, s, c) => {
    const w = tw(s) + 6;
    x = Math.max(2, Math.min(W - w - 2, x - (w >> 1)));
    rect(x, y, w, 10, '#0a080e', 0.9);
    text(x + 3, y + 1, s, c);
  };
  for (const id of W1) {
    const n = M[id],
      x = Math.round(X(n)),
      y = Math.round(Y(n)),
      a = Math.round(pulse(ui.now / 180) * 1.5);
    tag(x, y + 12, BRIEF[n.k], tip === n ? '#ffffff' : GOLD);
    for (let i = 0; i < 4; i++) rect(x - 18 + i - 1 + a, y - 3 + i, 1, 7 - i * 2, GOLD);
  }
  if (R.at) {
    const n = M[R.at];
    tag(Math.round(X(n)), Math.round(Y(n)) + 13, 'You are here', '#ffffff');
    headOf('brannoc', Math.round(X(n)) - 8, Math.round(Y(n)) - 10, palOf('brannoc'), 18);
  }
  if (ui.tip?.who) gearOf(R, ui.tip.who, 173);
  else if (!tip || ui.tip.card)
    drawChoices(
      G,
      [...W1].sort((a, b) => M[a].lane - M[b].lane),
    );
  else {
    panel(8, 173, 464, 50, '#5c4a46');
    {
      const S = Run.STOPS[tip.k];
      text(16, 180, S.n, OR);
      text(16, 197, S.d);
      if (tip.pack) foes(tip.pack, 468 - new Set(tip.pack).size * 35, 175, 1);
      if (W1.includes(tip.id)) text(16, 209, touch ? 'Tap it again to go there.' : 'Click to go there.', DIM);
    }
  }
  party(R);
}
let picked = null;
export function foes(pack, x, y, small, depth) {
  const n = {};
  for (const k of pack) n[k] = (n[k] || 0) + 1;
  for (const k in n) {
    const w = small ? 32 : 39;
    panel(x, y, w, small ? 20 : 27, RED, '#2c263a');
    headOf(k, x + 1, y + (small ? 2 : 3), '', small ? 16 : 20);
    if (n[k] > 1) text(x + w - 14, y + (small ? 7 : 9), 'x' + n[k]);
    if (!small) button(x, y, w, 27, null, { kind: k, depth });
    x += w + 3;
  }
}
const ABOUT = {
  ghoul: 'Fast, and its touch paralyses.',
  archer: 'Shoots from a distance, and dies easily up close.',
  guard: 'Well armoured. Push it, burn it, or use spells it must save against.',
  sworn: 'The only ones that Sleep works on.',
  skel: 'Weak alone. Dangerous in numbers.',
  prior: 'Strikes twice a turn, and marks a piece of floor that bursts a turn later. Do not stand there.',
};
let warned = '';
/**
 * What can be chosen: `book` in rows of four from `top` down. A click takes one, as often as there is room, and "-" puts one back. `own` gives whoever is choosing,
 * `key` is the list of theirs that it goes into, `casts` tells how often one can be used, and `level` is the level of its owner. What opens later is grey and says when.
 */
export function spellCards(G, { own, key = 'spells', max, book, casts, top, level = 1, what = 'cast' }) {
  const L = own()[key],
    small = k => (tw(ABIL[k].n) > 79 && ABIL[k].brief) || ABIL[k].n;
  book.forEach((k, i) => {
    if (opensAt(k) > level) {
      const x = 24 + (i % 4) * 109,
        y = top + (i >> 2) * 30;
      panel(x, y, 105, 27, inBox({ x, y, w: 105, h: 27 }) ? '#a88654' : '#3c3448', '#120f1a');
      icon(k, x + 6, y + 7);
      rect(x + 2, y + 2, 101, 23, '#120f1a', 0.55);
      text(x + 24, y + 6, small(k), '#948aa2');
      text(x + 24, y + 16, `From level ${opensAt(k)}`, '#948aa2');
      button(x, y, 105, 27, () => SFX.no(), { spell: k, shut: 1 });
      return;
    }
    const x = 24 + (i % 4) * 109,
      y = top + (i >> 2) * 30,
      n = L.filter(q => q === k).length,
      less = { x: x + 83, y: y + 12, w: 22, h: 15 },
      out = n && inBox(less),
      h = !out && inBox({ x, y, w: 105, h: 27 }),
      c = casts(k),
      some = n && c;
    panel(x, y, 105, 27, some ? GOLD : h ? '#a88654' : '#5c4a46', some ? '#3a2430' : '#1a1524');
    icon(k, x + 6, y + 7);
    text(x + 24, y + 6, small(k), some ? CR : DIM);
    text(x + 24, y + 16, `${c} ${what}${c > 1 ? 's' : ''}`, some ? OR : '#948aa2');
    button(
      x,
      y,
      105,
      27,
      () => {
        if (G.act(() => own()[key].length < max && !!own()[key].push(k))) SFX.tick();
      },
      { spell: k },
    );
    if (!n) return;
    panel(x + 89, y + 14, 13, 11, out ? GOLD : '#a88654', out ? '#7a3040' : '#5a2430');
    rect(x + 93, y + 19, 5, 1, CR);
    button(
      less.x,
      less.y,
      less.w,
      less.h,
      () => {
        if (
          G.act(() => {
            const S = own()[key],
              at = S.lastIndexOf(k);
            if (at < 0) return false;
            S.splice(at, 1);
          })
        )
          SFX.tick();
      },
      { less: k },
    );
  });
}
/** What a click does to the spell that is pointed at. */
export const spellHint = (tip, L, max) =>
  tip.shut
    ? `Opens at level ${opensAt(tip.spell)}`
    : tip.less
      ? `${touch ? 'Tap' : 'Click'} to put one back`
      : L.length >= max
        ? L.includes(tip.spell)
          ? 'No room for more'
          : 'Put another spell back first'
        : `${touch ? 'Tap' : 'Click'} to take it${L.includes(tip.spell) ? ' again' : ''}`;
function drawPrep(G) {
  const R = G.R,
    n = Run.here(R),
    max = Run.slots(R),
    n5 = max === 5 ? 'five' : 'four',
    depth = n.depth + (R.next.dread ? 1 : 0),
    tip = ui.tip,
    few = R.spells.length < max,
    state = [n.seed, R.spells.length].join(),
    told = few && warned === state;
  wash();
  top(R, Run.STOPS[n.k].n, Run.STOPS[n.k].d);
  menuButton(G.menu);
  text(24, 34, 'Waiting inside');
  foes(n.pack, 24, 45, 0, depth);
  text(24, 78, `Choose ${n5} spells for Corvin`);
  right(W - 24, 78, `${R.spells.length} of ${max} chosen`, R.spells.length === max ? GREEN : OR);
  const more = (R.next.casts || 0) + (R.gear.includes('reader') ? 1 : 0);
  spellCards(G, { own: () => R, max, book: FIRST_BOOK, casts: k => castsOf(R.spells, k, more), top: 88 });
  panel(24, 149, 432, 50, '#5c4a46');
  const pick = tip?.spell || tip?.less,
    t = pick
      ? [ABIL[pick].n, explain({ tal: R.talents, name: 'Corvin' }, pick)]
      : tip?.kind
        ? [`${FOES[tip.kind].name}: ${FOES[tip.kind].undead ? 'undead' : 'living'}, ${foeHp(tip.kind, depth)} hit points`, ABOUT[tip.kind]]
        : told
          ? [
              `Corvin has to take ${max - R.spells.length > 1 ? 'more spells' : 'one more spell'}.`,
              'Choose above. The party goes in once all of them are chosen.',
            ]
          : R.tally.fights
            ? ['Ready?', 'Point at an enemy or a spell to read about it.']
            : [
                'Everybody can move and take one action each turn, in any order.',
                'Stand beside pillars, tombs and barrels for cover. Barrels explode.',
              ];
  text(32, 155, t[0], pick || tip?.kind || told ? OR : CR);
  if (pick) right(448, 155, spellHint(tip, R.spells, max), DIM);
  wrap(t[1], 416)
    .slice(0, 3)
    .forEach((l, i) => text(32, 167 + i * 10, l));
  wideButton(
    W / 2 - 55,
    202,
    110,
    'Go in',
    () => {
      if (few) {
        warned = state;
        SFX.no();
        return;
      }
      SFX.bell();
      G.fight();
    },
    true,
    22,
  );
  if (tip?.who) gearOf(R, tip.who, 173);
  party(R);
}
/** Which of the rewards on the screen is chosen. Choosing only marks a card, and "Take it" takes it, so that a stray click cannot decide. A reward that stands alone is chosen from the start. */
let marked = { L: null, i: -1 };
export const chosen = L => (L.length === 1 ? 0 : marked.L === L ? marked.i : -1);
export function choose(L, i) {
  marked = { L, i };
  SFX.tick();
}
/** Large cards side by side. Each is { t, sub, d, icon, glow, f, no, on }. One without `f` cannot be clicked, and `on` marks the one that is chosen. */
export function cards(L, y, h) {
  const w = L.length > 2 ? 146 : 194,
    gap = 10,
    x0 = (W - L.length * w - (L.length - 1) * gap) / 2;
  L.forEach((o, i) => {
    const x = x0 + i * (w + gap),
      on = o.f && !o.no && inBox({ x, y, w, h }),
      m = x + w / 2;
    if (o.on) rect(x - 1, y - 1, w + 2, h + 2, GOLD);
    panel(x, y, w, h, o.on || on ? GOLD : '#5c4a46', o.on ? '#4a2436' : on ? '#2c2238' : '#1a1524');
    g.globalAlpha = 0.14 + 0.05 * pulse(ui.now / 300 + i);
    g.fillStyle = o.glow || '#ffb050';
    g.beginPath();
    g.arc(m, y + 38, 30, 0, 7);
    g.fill();
    g.globalAlpha = 1;
    // Three cards are too narrow for the longest names, and four lines of words need room below, so everything moves up a little.
    const T = tw(o.t) > w - 8 ? wrap(o.t, w - 8) : [o.t],
      D = wrap(o.d, w - 10).slice(0, 4),
      up = T.length > 1 || D.length > 3 ? 8 : 0,
      air = D.length > 3 ? 9 : 10;
    icon(o.icon, Math.round(m - 26), y + 12 - (T.length > 1 ? 11 : up), 4);
    T.forEach((l, j) => mid(m, y + 72 - up - 9 * (T.length - 1 - j), l, OR));
    if (o.sub) mid(m, y + 84 - up, o.sub, DIM);
    D.forEach((l, j) => mid(m, y + (o.sub ? 97 : 87) - up + j * air, l));
    if (o.f) button(x, y, w, h, o.f);
  });
}
/** The line under the name of a reward: what it is, and whose. Three cards leave less room than two, so beside a long name it says only "Weapon", and a name that is still too long is cut. */
export const forWhom = (o, name, n) => {
  const what = o.k === 'find' ? sortOf(o.id) : o.slot === 'a' ? 'Better armour' : 'Better weapon',
    w = n > 2 ? 138 : 186,
    s = `${what} for `,
    t = what.slice(what.indexOf(' ') + 1),
    less = `${t[0].toUpperCase() + t.slice(1)} for `;
  if (tw(s + name) <= w) return s + name;
  // The name of a long weapon leaves no room for whose it is.
  const last = tw(less + name) <= w || o.k !== 'find' || placeOf(o.id) !== 'weapon' ? less : 'Weapon for ';
  return last + short(name, w - tw(last) - 1);
};
function drawReward(G) {
  const R = G.R;
  wash();
  top(
    R,
    'This room is clear',
    `You received ${R.paid} gold pieces and ${Run.points(Run.here(R).k)} talent points. Everybody heals a little.`,
  );
  menuButton(G.menu);
  mid(W / 2, 44, 'Choose one, and leave the rest');
  const at = chosen(R.offers);
  cards(
    R.offers.map((o, i) => {
      const f = () => choose(R.offers, i),
        on = at === i;
      if (o.k === 'find') {
        const F = GEAR[o.id];
        return {
          t: F.n,
          sub: forWhom(o, Run.NAME[F.who], R.offers.length),
          d: F.d,
          icon: picOf(o.id),
          glow: '#' + Object.values(F.pal)[0],
          f,
          on,
        };
      }
      if (o.k === 'plus') {
        const up = { ...R.plus, [o.who]: { ...R.plus[o.who], [o.slot]: (R.plus[o.who]?.[o.slot] || 0) + 1 } };
        return {
          t: Run.called({ ...R, plus: up }, o.who, o.slot),
          sub: forWhom(o, Run.NAME[o.who], R.offers.length),
          d: BETTER(o.who, o.slot),
          icon: o.slot === 'w' ? usual(CLASS[o.who]) : suitOf(Run.called(R, o.who, 'a')),
          glow: '#58c8f8',
          f,
          on,
        };
      }
      return o.k === 'potion'
        ? {
            t: `${o.n} Healing Potions`,
            d: 'Anybody can drink one, or give it to somebody beside them.',
            icon: 'potion',
            glow: '#c83a3a',
            f,
            on,
          }
        : o.k === 'gold'
          ? { t: `${o.n} more gold`, d: 'For the smith, or for whatever else can be bought down here.', icon: 'gold', f, on }
          : { t: "The Monks' Salve", d: 'Everybody heals about a third of their hit points now.', icon: 'salve', glow: '#6ad46a', f, on };
    }),
    60,
    128,
  );
  wideButton(
    W / 2 - 55,
    196,
    110,
    'Take it',
    () => {
      SFX.heal();
      G.act(q => Run.take(q, at));
      growing = Run.canLearn(R);
    },
    at >= 0,
    20,
  );
  if (ui.tip?.who) gearOf(R, ui.tip.who, 173);
  party(R);
}
const BETTER = (who, s) =>
  s === 'a'
    ? 'Enemies hit 5% less often.'
    : who === 'corvin'
      ? '+1 with Firefinger, and spells are 5% harder to resist.'
      : who === 'isaude'
        ? '+5% to hit, +1 damage and +1 healing.'
        : '+5% to hit and +1 damage.';
function drawCamp(G) {
  const R = G.R;
  wash();
  top(R, 'Camp', 'A dry corner, and enough wood for one night. Choose one.');
  menuButton(G.menu);
  const L = { rest: ['camp', '#ff8a28'], pray: ['bless', '#ffe9a0'], study: ['ember', '#8fb4ff'] };
  cards(
    Object.entries(Run.CAMP).map(([k, o]) => ({
      t: o.n,
      d: o.d,
      icon: L[k][0],
      glow: L[k][1],
      f: () => {
        SFX.heal();
        G.act(q => Run.camp(q, k));
      },
    })),
    52,
    124,
  );
  if (ui.tip?.who) gearOf(R, ui.tip.who, 173);
  party(R);
}
function drawSmith(G) {
  const R = G.R;
  wash();
  top(R, 'Smith', 'A man with one good eye and a small forge. He does not ask what it is for.');
  menuButton(G.menu);
  Run.WHO.forEach((k, i) => {
    const x = 14 + i * 114;
    panel(x, 38, 110, 122, '#5c4a46');
    const S = sprite(k, palOf(k));
    g.drawImage(S, x + 8, 46);
    text(x + 32, 48, Run.NAME[k], OR);
    text(x + 32, 59, `${R.hp[k]}/${Run.maxOf(R, k)}`, DIM);
    ['w', 'a'].forEach((s, j) => {
      const n = R.plus[k]?.[s] || 0,
        max = n >= Run.TOP,
        c = Run.price(R, k, s),
        ok = !max && R.gold >= c,
        y = 76 + j * 42,
        on = ok && inBox({ x: x + 4, y, w: 102, h: 39 });
      panel(x + 4, y, 102, 39, on ? GOLD : ok ? '#a88654' : '#3c3448', on ? '#4a281e' : '#221c2e');
      const N = wrap(Run.called(R, k, s), 92);
      N.slice(0, 2).forEach((l, q) => text(x + 10, y + 5 + q * 9, l, ok ? CR : DIM));
      text(x + 10, y + 27, max ? 'As good as it gets' : `Improve: ${c} gold`, max ? DIM : ok ? OR : '#c07868');
      button(
        x + 4,
        y,
        102,
        39,
        () => {
          if (G.act(q => Run.forge(q, k, s))) SFX.hit();
        },
        { smith: [k, s] },
      );
    });
  });
  const t = ui.tip?.smith;
  mid(W / 2, 168, t ? BETTER(...t) : 'Point at something to see what improving it does.', t ? '#ffe9a0' : DIM);
  wideButton(
    W / 2 - 130,
    184,
    130,
    `Buy a potion: ${Run.POTION} gold`,
    () => {
      if (G.act(Run.buy)) SFX.heal();
    },
    R.gold >= Run.POTION,
  );
  wideButton(W / 2 + 10, 184, 120, 'Leave', () => {
    SFX.tick();
    G.act(Run.leave);
  });
  party(R);
}
function drawEvent(G) {
  const R = G.R,
    T = Run.TALES[R.tale.id];
  wash();
  top(R, T.n);
  menuButton(G.menu);
  panel(50, 34, 380, 58, '#5c4a6a', '#17121f');
  icon('event', 60, 44, 2);
  wrap(T.d, 322)
    .slice(0, 4)
    .forEach((l, i) => text(98, 42 + i * 12, l));
  if (R.tale.said) {
    panel(50, 104, 380, 52, R.tale.ok ? '#6a9a58' : '#a04848', '#17121f');
    wrap(R.tale.said, 356)
      .slice(0, 3)
      .forEach((l, i) => text(62, 113 + i * 12, l, R.tale.ok ? '#d8f0c8' : '#ffc0b0'));
    wideButton(W / 2 - 55, 172, 110, 'Go on', () => {
      SFX.tick();
      G.act(Run.leave);
    });
  } else
    T.o.forEach((o, i) => {
      const y = 102 + i * 30,
        no = o.no?.(R),
        on = !no && inBox({ x: 50, y, w: 380, h: 26 }),
        who = Run.WHO.find(k => o.n.includes(Run.NAME[k]));
      panel(50, y, 380, 26, on ? GOLD : '#a88654', no ? '#1c1826' : on ? '#4a281e' : '#2a2030');
      if (who) headOf(who, 56, y + 3, palOf(who), 20, who === 'corvin' ? 3 : 0);
      text(82, y + 10, o.n, no ? DIM : CR);
      if (no) right(420, y + 10, no, '#c07868');
      button(50, y, 380, 26, () => {
        if (G.act(q => Run.choose(q, i))) (R.tale.ok ? SFX.heal : SFX.die)();
      });
    });
  if (ui.tip?.who) gearOf(R, ui.tip.who, 173);
  party(R);
}
const tally = (R, y) => {
  const T = R.tally;
  mid(W / 2, y, `Fights won: ${T.fights}   Enemies destroyed: ${T.foes}   Times somebody fell: ${T.fell}`, DIM);
};
function drawLost(G) {
  const R = G.R,
    n = Run.here(R);
  wash();
  big(W / 2, 50, 'Everybody is down', '#ff7a6a', 3);
  mid(W / 2, 86, `Step ${n.l + 1} of 9: ${Run.STOPS[n.k].n}`, DIM);
  tally(R, 102);
  if (R.grim) {
    mid(W / 2, 124, 'The bell goes on ringing. This run is over.');
    wideButton(W / 2 - 55, 148, 110, 'Back to the title', () => G.forget());
  } else {
    mid(W / 2, 124, 'The bell goes on ringing. But it does not have to end like this.');
    wideButton(W / 2 - 122, 148, 118, 'Try the fight again', () => {
      SFX.bell();
      G.act(Run.again);
    });
    wideButton(W / 2 + 4, 148, 118, 'Give up the run', () => G.forget());
    mid(W / 2, 182, 'The same crypt, with everything as it was. The spells can be changed.', DIM);
  }
}
function drawDone(G) {
  const R = G.R;
  if (counted !== R) {
    counted = R;
    if (!R.counted) {
      G.act(q => {
        q.counted = 1;
      });
      opt.done++;
      keepOpt();
    }
  }
  wash();
  big(W / 2, 34, 'The Prior is at rest', '#ffd860', 3);
  mid(W / 2, 68, 'Under the abbey, for the first time in years, nothing is ringing.');
  tally(R, 84);
  Run.WHO.forEach((k, i) => {
    const x = 96 + i * 96,
      S = sprite(k, palOf(k));
    enlarged(S, x - S.width, 150 - S.height * 2, 2);
    mid(x, 156, Run.NAME[k], OR);
    [Run.called(R, k, 'w'), Run.called(R, k, 'a')].forEach((t, j) =>
      wrap(t, 94)
        .slice(0, 1)
        .forEach(l => mid(x, 168 + j * 11, l, DIM)),
    );
  });
  wideButton(W / 2 - 55, 206, 110, 'Back to the title', () => G.forget());
  mid(W / 2, 240, 'Far below, very faintly, something answers.', '#948aa2');
}
/** All four trees side by side. Gold is learned, bright can be learned now, and dark cannot yet. */
export const COLS = [
    [34, 80],
    [17, 57, 97],
    [34, 80],
  ],
  ROWS = [70, 108, 146];
let held = null;
function drawTree(G) {
  const R = G.R;
  wash();
  top(
    R,
    'Talents',
    R.points
      ? `${R.points} point${R.points > 1 ? 's' : ''} to spend. Then ${touch ? 'tap' : 'click'} "Done" to go on.`
      : 'Win a fight to earn more points.',
  );
  menuButton(G.menu);
  const tip = ui.tip?.talent;
  Run.WHO.forEach((k, c) => {
    const x0 = 5 + c * 118,
      T = TREE[CLASS[k]],
      on = id => R.talents.includes(id),
      P = {};
    panel(x0, 36, 115, 128, '#5c4a46', '#15111d');
    headOf(k, x0 + 5, 39, palOf(k), 16, k === 'corvin' ? 3 : 0);
    text(x0 + 30, 44, Run.NAME[k], OR);
    T.forEach((r, j) =>
      r.forEach((id, i) => {
        P[id] = [x0 + COLS[j][i], ROWS[j]];
      }),
    );
    for (const r of T)
      for (const id of r)
        for (const q of before(id)) {
          const [a, b] = P[q],
            [e, f] = P[id],
            s = Math.abs(e - a) + 14;
          for (let i = 0; i <= s; i++)
            rect(a + ((e - a) * i) / s, b + 12 + ((f - b - 24) * i) / s, 1, 1, on(q) && on(id) ? GOLD : on(q) ? '#b8a0d0' : '#4a4058');
        }
    mid(x0 + 57, ROWS[2] - 3, 'or', DIM);
    for (const r of T)
      for (const id of r) {
        const [x, y] = P[id],
          got = on(id),
          no = Run.why(R, id),
          fresh = R.fresh.includes(id),
          h = tip === id,
          can = !no;
        if (can && !h) rect(x - 13, y - 13, 27, 27, GOLD, 0.25 + 0.2 * pulse(ui.now / 260));
        panel(
          x - 12,
          y - 12,
          25,
          25,
          h ? '#ffffff' : got ? GOLD : can ? '#d8b0ff' : '#4a4058',
          got ? '#5a3418' : can ? '#2e2440' : '#181420',
        );
        icon(TALENTS[id].icon || id, x - 6, y - 6);
        if (TALENTS[id].icon) {
          rect(x + 5, y - 9, 5, 5, '#14101d');
          rect(x + 7, y - 9, 1, 5, GREEN);
          rect(x + 5, y - 7, 5, 1, GREEN);
        }
        if (!got && !can) rect(x - 10, y - 10, 21, 21, '#181420', 0.55);
        if (fresh) rect(x + 7, y + 7, 3, 3, GREEN);
        button(
          x - 13,
          y - 13,
          27,
          27,
          () => {
            if (touch && held !== id) {
              held = id;
              SFX.tick();
              return;
            }
            if (G.act(q => (got ? Run.unlearn(q, id) : Run.learn(q, id)))) (got ? SFX.tick : SFX.heal)();
            held = id;
          },
          { talent: id },
        );
      }
  });
  panel(5, 169, 469, 54, '#5c4a46');
  if (!tip) {
    text(
      14,
      176,
      touch ? 'Tap a talent to read about it, and tap again to learn it.' : 'Point at a talent to read about it, and click to learn it.',
      DIM,
    );
    text(14, 189, 'Each costs 1 point. The bottom row costs 2, and each person can learn only one of those.', DIM);
    text(14, 202, 'A crypt gives 2 points, and a guarded vault gives 3.', DIM);
  } else {
    const T = TALENTS[tip],
      got = R.talents.includes(tip),
      no = Run.why(R, tip),
      c = cost(tip);
    text(14, 176, T.n, OR);
    right(466, 176, `${c} point${c > 1 ? 's' : ''}, ${Run.NAME[whose(tip)]}`, DIM);
    wrap(named(T.d, Run.NAME[whose(tip)]), 446)
      .slice(0, 2)
      .forEach((l, i) => text(14, 188 + i * 10, l));
    text(
      14,
      210,
      got
        ? R.fresh.includes(tip)
          ? `Learned. ${touch ? 'Tap' : 'Click'} to take it back. This is possible until the next fight is won.`
          : 'Learned'
        : no || `${touch ? 'Tap again' : 'Click'} to learn it`,
      got ? GOLD : no ? '#ff9a7a' : GREEN,
    );
  }
  party(R);
}
const ALL = {
  map: drawMap,
  prep: drawPrep,
  reward: drawReward,
  camp: drawCamp,
  smith: drawSmith,
  event: drawEvent,
  lost: drawLost,
  done: drawDone,
};
export function drawScreen(G) {
  if (growing && !['lost', 'done'].includes(G.R.stage)) drawTree(G);
  else ALL[G.R.stage](G);
}
