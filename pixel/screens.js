// The title, the settings and the speaker, and what several screens share: the talent switch, the cards of spells and rewards, and the enemies in a row.
import { ABIL, opensAt, sortOf, placeOf } from './rules.js';
import { canUndo } from './saga.js';
import {
  g,
  W,
  H,
  CR,
  DIM,
  GOLD,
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
  palOf,
  ui,
  inBox,
  button,
  wideButton,
  big,
  wash,
  touch,
  short,
  cursorAt,
} from './draw.js';
import { SFX, sound, LOUD } from './sound.js';
import { motion, pulse } from './motion.js';
import { LEVELS, nextLevel } from './music.js';
import { AMOUNTS, amountOf, mist, nextAmount } from './mist.js';
import { drawBelfry } from './belfry.js';
import { FOOT } from './vista.js';
import { drawHowTo, howTo } from './help.js';
import { drawShelf, shelf } from './shelf.js';
import { backup, drawBackup } from './backup.js';
import { canFill, filled, filledAlready } from './window.js';
import { ORDINARY, GENTLE, STRONGER, strength, harder, readStrength } from './danger.js';
import { check, drawNews, drawUpdate, news, onDisk, VERSION_NOW } from './update.js';
import { otherAt } from './other.js';
import { crossing, drawCrossing } from './crossing.js';
import { about } from './about.js';
import { drawHelpPage, helpPage } from './helppage.js';
import { drawKeys, keyPage } from './keypage.js';
import { large } from './large.js';
import { PACES } from './pace.js';
import { drawSlots, slots } from './slots.js';
import { reconnect } from './folder.js';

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
  opt.speed = PACES[opt.speed] ? opt.speed : 0;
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
/** When the size of the text was last changed, by the clock that also runs while a game stands still under the settings. */
let sized = null;
let quitting = null;

/** Whether the talent trees cover the screen. Called without a value, it switches them. */
let growing = false;
export const tree = (v = !growing) => {
  const was = growing;
  tree.open = growing = v;
  if (was !== v) SFX.tick();
  return was;
};
/** Where the picture ends and the buttons begin. */
const MENU = FOOT;
/** Whether the settings cover the title. Called without a value, it switches them. The screens "Help", "Earlier games", "Backup" and the one about a new version are closed in the same way. */
let setting = false;
export const settings = (v = !setting) => {
  if (
    !v &&
    (about(false) ||
      howTo(false) ||
      helpPage(false) ||
      shelf(false) ||
      slots(false) ||
      backup(false) ||
      news(false) ||
      keyPage(false) ||
      crossing(''))
  )
    return true;
  const was = setting;
  setting = v;
  if (was !== v) SFX.tick();
  return was;
};
settings.open = () => setting || howTo() || helpPage() || shelf() || slots() || news() || !!crossing();
/** Where the 3D version is, or nothing. */
export const beside = () => otherAt('The Ninth Bell 3D.html');
/** Says on the title for a while that it is not there. */
let absent = null;
export const notThere = () => {
  absent = ui.now;
  SFX.no();
};
/** The browser wants to be asked again before the game may write into the save folder, and only a click can do that. */
function drawAsks(y) {
  const s = 'The save folder is not connected. Click here to reconnect it.',
    w = tw(s) + 16,
    x = (W - w) >> 1,
    h = inBox({ x, y: y - 4, w, h: 16 });
  if (h) rect(x, y - 4, w, 15, '#2a1e30');
  mid(W / 2, y, s, h ? CR : GOLD);
  button(x, y - 4, w, 16, () => {
    SFX.tick();
    reconnect();
  });
}
export function drawTitle(G) {
  if (crossing()) {
    drawCrossing(G);
    return;
  }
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
  if (helpPage()) {
    drawHelpPage(G);
    return;
  }
  if (howTo()) {
    drawHowTo(G, () => howTo(false));
    return;
  }
  if (setting) {
    if (backup()) drawBackup(G);
    else drawSettings(G);
    return;
  }
  // A game that is over can still be gone back to, as long as its last page leads anywhere.
  const S = G.S,
    live = S && S.stage !== 'done',
    over = !!S && canUndo(S);
  drawBelfry();
  const mark = 28 + tw('The Ninth Bell') * 2;
  for (const [d, c] of [
    [2, '#0a0814'],
    [0, '#ffd860'],
  ])
    big(mark + d, 34 + d, 'The Ninth Bell', c, 4);
  // On the line on which the large letters stand.
  if (VERSION_NOW) text(mark + tw('The Ninth Bell') * 2 + 7, 55, 'v' + VERSION_NOW, CR);
  wrap('Something is ringing under the abbey, and the dead are walking home.', 230).forEach((s, i) => text(27, 72 + i * 11, s, CR));
  rect(0, MENU, W, H - MENU, '#0d0a14');
  rect(0, MENU, W, 1, '#a88654');
  const other = beside();
  // Every button in one place, with the names and in the order of the 3D version: the games above, and everything else below.
  // On a phone the game fills the screen by itself when it is begun.
  const turn = canFill() && !touch && !filledAlready(),
    switchTo = () => {
      SFX.tick();
      setFilling(!filled(), G);
    };
  const games = [
      // The game looks best like this, so it comes first and in gold until it is done.
      turn && !filled() && ['Full screen (looks best)', switchTo, true],
      live ? ['Continue', () => G.goOn()] : over && ['The last page', () => G.goOn()],
      [
        'New game',
        () => {
          // It gets an empty place. Only if there is none does the player have to choose.
          const n = G.fresh();
          if (n === null) {
            slots('new', G);
            return;
          }
          SFX.bell();
          G.create(n);
        },
      ],
      ['Load game', () => slots('load', G)],
      G.book?.length && ['Earlier games', () => shelf(true)],
    ],
    rest = [
      ['How to play', () => howTo(true)],
      ['Settings', () => settings(true)],
      ['Help', () => helpPage(true)],
      turn && filled() && ['In a window', switchTo],
      other && [
        '3D version',
        () => {
          SFX.tick();
          if (live) crossing('go');
          else G.leave(other);
        },
      ],
      (!other || onDisk()) && [
        'Quit',
        () => {
          quitting = ui.now;
          SFX.tick();
          G.quit();
        },
      ],
    ];
  [games, rest].forEach((row, r) => {
    const L = row.filter(Boolean),
      first = L.some(q => q[2]),
      // Many in a row have to be narrower.
      w = L.length > 5 ? 70 : L.length > 4 ? 86 : first && L.length > 3 ? 98 : 108;
    // With five there is no room for why.
    if (first && L.length > 4) L[0][0] = 'Full screen';
    const wide = L.map(q => (q[2] && L.length < 5 ? 142 : w));
    let x = (W + 8 - wide.reduce((a, n) => a + n + 8, 0)) / 2;
    L.forEach(([s, f, gold], i) => {
      wideButton(x, MENU + 4 + r * 20, wide[i], s, f, true, 17, gold);
      x += wide[i] + 8;
    });
    if (!r) ui.hot.at(-L.length).start = true;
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
  else if (G.trouble) mid(W / 2, line, G.trouble, '#ff9a7a');
  else if (G.folder?.how === 'asks') drawAsks(line);
  else if (G.folder?.trouble) mid(W / 2, line, G.folder.trouble, '#ff9a7a');
  // Before a first game, what the story is about. It makes room for the line that a newer version is out.
  else {
    const told = drawNews(line, G.reload);
    if (!S && !G.book?.length)
      wrap('The story deals with the death of children, with grief, and with undead violence.', told ? 230 : W).forEach((s, i) =>
        told ? text(27, 98 + i * 11, s, '#b9adc4') : mid(W / 2, line, s, '#b9adc4'),
      );
    // Whom "Continue" is about.
    else if (live && !told)
      mid(W / 2, line, `${S.party[0].name}, level ${S.party[0].level}, in ${(S.depth && S.levels[S.depth]?.name) || 'Vessen'}`, DIM);
  }
}
/** The settings, opened from the title: two columns, each setting with its value and what that value does. A description is one line, so that an empty line stays between two settings. `during` is given when they lie over a game, and leads from it to the title. "Load from a file" does so before it replaces anything. */
export function drawSettings(G, during = false) {
  if (keyPage()) {
    drawKeys();
    return;
  }
  if (during && backup()) {
    drawBackup(G, during);
    return;
  }
  const S = G.S,
    live = S && S.stage !== 'done',
    wide = canFill(),
    disk = onDisk(),
    WIDE = 228,
    ROWS = 12 + wide + disk > 12 ? 7 : 6,
    STEP = ROWS > 6 ? 27 : 33,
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
  set('Fight speed', PACES[opt.speed].n, 'How quickly moves and attacks are shown.', () => {
    opt.speed = (opt.speed + 1) % PACES.length;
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
  if (!touch) wideButton(8, 236, 107, 'Keys', () => keyPage(true));
  wideButton(261, 236, 101, `Text size: ${opt.large ? 'Large' : 'Normal'}`, () => {
    SFX.tick();
    large.on = opt.large = !opt.large;
    sized = ui.wall;
    keepOpt();
  });
  if ((sized !== null && ui.wall - sized < 5000) || inBox({ x: 261, y: 236, w: 101, h: 23 }))
    text(8, 261, 'For conversations, notes, the journal, messages and the help in a fight.', DIM);
  wideButton(W - 114, 236, 84, 'Backup', () => backup(true));
  cursorAt('away');
  if (VERSION_NOW) right(W - 8, 260, 'Version ' + VERSION_NOW, DIM);
  wideButton(167, 236, 90, 'Done', () => settings(false));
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
  cursorAt('away');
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
/** Which of the rewards on the screen is chosen. Choosing only marks a card, and "Take it" takes it, so that a stray click cannot decide. A reward that stands alone is chosen from the start. */
let marked = { L: null, i: -1 };
export const chosen = L => (L.length === 1 ? 0 : marked.L === L ? marked.i : -1);
export function choose(L, i) {
  marked = { L, i };
  SFX.tick();
}
/** Numbers as [name, value, colour], in as many rows as a width needs. */
const NEXT = 5,
  numberW = ([n, v]) => tw(n + ' ') + tw(v),
  rowW = R => R.reduce((n, q) => n + numberW(q) + NEXT, -NEXT);
export const numberRows = (L, w) =>
  L.reduce((R, q) => {
    if (R.length && rowW([...R.at(-1), q]) <= w) R.at(-1).push(q);
    else R.push([q]);
    return R;
  }, []);
/**
 * Large cards side by side. Each is { t, sub, d, stats, icon, glow, f, no, on }. One without `f` cannot be clicked, and `on` marks the one that is
 * chosen. `stats` are numbers as `changes` in doll.js gives them.
 */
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
    // Three cards are too narrow for the longest names, and four lines need room below, so everything moves up a little. More lines than that need a smaller picture.
    const T = tw(o.t) > w - 8 ? wrap(o.t, w - 8) : [o.t],
      D = wrap(o.d, w - 10).slice(0, 4),
      N = numberRows(o.stats || [], w - 6),
      lines = D.length + N.length,
      up = lines > 4 ? 8 + 9 * (lines - 4) : T.length > 1 || lines > 3 ? 8 : 0,
      air = lines > 3 ? 9 : 10,
      first = y + (o.sub ? 97 : 87) - up,
      size = lines > 4 ? 3 : 4,
      top = lines > 4 ? 4 : 12 - (T.length > 1 ? 11 : up);
    g.globalAlpha = 0.14 + 0.05 * pulse(ui.now / 300 + i);
    g.fillStyle = o.glow || '#ffb050';
    g.beginPath();
    g.arc(m, y + (size < 4 ? 24 : 38), size < 4 ? 22 : 30, 0, 7);
    g.fill();
    g.globalAlpha = 1;
    icon(o.icon, Math.round(m - 6.5 * size), y + top, size);
    T.forEach((l, j) => mid(m, y + 72 - up - 9 * (T.length - 1 - j), l, OR));
    if (o.sub) mid(m, y + 84 - up, o.sub, DIM);
    D.forEach((l, j) => mid(m, first + j * air, l));
    N.forEach((R, j) => {
      let X = Math.round(m - rowW(R) / 2);
      for (const q of R) {
        const [n, v, c] = q;
        text(X, first + (D.length + j) * air, n, DIM);
        text(X + tw(n + ' '), first + (D.length + j) * air, v, c);
        X += numberW(q) + NEXT;
      }
    });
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
