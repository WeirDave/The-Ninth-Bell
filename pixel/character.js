// The page about one person: who they are, and what they wear and carry. Opened with a click on a portrait.
import { ABIL } from './rules.js';
import { ABILITIES, ABILITY_NAME, CLASSES } from './party.js';
import { full, handles, castsLeft, stockOf } from './saga.js';
import { WEAPONS, weaponOf } from './weapons.js';
import { leaderOf } from './classes.js';
import { W, DIM, GOLD, rect, text, tw, mid, right, wrap, panel, ui, button, wash, short, wideButton, withKey, cursorAt } from './draw.js';
import { TALENTS } from './talents.js';
import { drawParty, whoIs } from './talk.js';
import { bigger } from './bar.js';
import { SFX } from './sound.js';
import * as Shop from './market.js';
import { knownOf, aboutKnown, drawKnown } from './known.js';
import { drawSpellbook, pickSpell } from './spellbook.js';
import { LEFT, held, lookAt, mark, turn, drawDoll, drawBox } from './doll.js';

/** Whose page is open, by id. Everything else on the screen waits for as long as there is one. */
export const sheet = {
  id: null,
  /** Whether the book with the spells of this person is shown instead. */
  book: false,
};
let main = null,
  /** Who may be let go, by id, while the page asks whether that is meant. */
  leaving = null;
export const openSheet = id => {
  sheet.id = id;
  sheet.book = false;
  leaving = null;
  lookAt(id);
  mark(null);
};
export const openSpells = id => {
  openSheet(id);
  sheet.book = true;
};
const close = () => {
  SFX.tick();
  mark(null);
  leaving = null;
  sheet.id = null;
};
const stay = () => {
  SFX.tick();
  leaving = null;
};
/** Somebody can be let go here as at the inn, but only in Vessen, and never the leader. */
const mayGo = (S, m) => S.stage === 'town' && m !== leaderOf(S.party);
/** The question in the box, with what happens to the fee and to the person. */
function farewell(S, m) {
  const b = Shop.refundOf(S, m),
    after = b
      ? `The whole fee of ${b} gold comes back.`
      : m.trod || m.since !== S.visit
        ? `${m.name} will wait at the inn, and comes back for nothing.`
        : `${m.name} goes back to the inn.`;
  return { n: `Let ${m.name} go?`, d: `${after} Finds and everything in the bag stay with the party.` };
}
function letGo(G, m) {
  const b = Shop.refundOf(G.S, m);
  if (!G.act(q => Shop.dismiss(q, m.id))) return;
  close();
  if (b) SFX.coins();
}
export function drawCharacter(G) {
  if (sheet.book) {
    drawBook(G);
    return;
  }
  const S = G.S;
  // The arrows beside the name turn the doll, and the rest of the page goes with it.
  if (held.who !== sheet.id && Shop.member(S, held.who)) sheet.id = held.who;
  held.who = sheet.id;
  const m = Shop.member(S, sheet.id),
    F = full(m),
    A = handles(m),
    C = CLASSES[m.cls],
    fight = S.stage === 'fight',
    tip = ui.tip,
    hp = Math.max(0, G.hpOf?.(m) ?? m.hp),
    { x, w } = LEFT;
  wash();
  mid(W / 2 - 12, 12, 'Who they are, and what they wear', GOLD);
  wideButton(W - 92, 5, 66, withKey('Esc', 'Back'), close, true, 19);
  // Something that is marked, or another person, takes the place of the question.
  if (leaving !== m.id || held.sel || !mayGo(S, m)) leaving = null;
  if (mayGo(S, m)) {
    wideButton(
      W - 154,
      5,
      58,
      'Let go',
      () => {
        SFX.tick();
        mark(null);
        leaving = m.id;
      },
      !leaving,
      19,
    );
    // The cursor of the keys does not begin on it.
    if (!leaving) cursorAt('away');
  }

  panel(x, 32, w, 110, '#5c4a46', '#17121f');
  text(x + 6, 35, m.name, GOLD);
  right(x + w - 6, 35, short(C.role, w - 20 - tw(m.name)), DIM);
  text(x + 6, 44, whoIs(m));
  // Whoever has nothing to cast has two lines for the talents instead of one.
  const uses = G.usesOf?.(m),
    K = knownOf(m, { casts: S.next.casts || 0, uses }),
    over = drawKnown(K, x + 6, 54, w - 12),
    names = m.talents.map(t => TALENTS[t].n),
    rows = K.length ? 1 : 2,
    say = k => wrap(`Talents: ${names.slice(0, k).join(', ')}${k < names.length ? ` and ${names.length - k} more` : ''}`, w - 12);
  let k = names.length;
  while (k > 1 && say(k).length > rows) k--;
  const y0 = K.length ? 74 : 58;
  if (k) {
    say(k).forEach((l, i) => text(x + 6, y0 + i * 9, l, '#d8b0ff'));
    button(x + 6, y0 - 1, w - 12, rows * 9, null, { talents: 1 });
  } else text(x + 6, y0, 'No talents yet', DIM);
  rect(x + 6, 84, w - 12, 1, '#3c3448');
  const row = (i, col, n, v, key) => {
    const X = x + 6 + col * 113,
      y = 87 + i * 9;
    text(X, y, n, tip?.number === key ? GOLD : DIM);
    right(X + 105, y, v);
    button(X, y - 1, 105, 9, null, { number: key });
  };
  ABILITIES.forEach((q, i) => row(i, 0, ABILITY_NAME[q], m.ab[q], q));
  [
    ['Hit points', `${hp}/${F.max}`, 'hp'],
    ['Armour class', F.ac, 'ac'],
    ['Hit number', A.thac0, 'hit'],
    ['Damage', A.dmg.split(',')[0] + (WEAPONS[weaponOf(m)].throws ? ' x2' : ''), 'dmg'],
    ['Saves', F.sv + '%', 'sv'],
    ['Moves', F.mv, 'mv'],
  ].forEach(([n, v, key], i) => row(i, 1, n, v, key));

  drawDoll(G, m);
  const i = S.party.indexOf(m);
  main = drawBox(G, m, {
    // The first is what the key does, so it is the one that changes nothing.
    ask: leaving && [
      [`Keep ${short(m.name, 60)}`, stay, true],
      ['Yes, let go', () => letGo(G, m), true],
    ],
    over: leaving
      ? farewell(S, m)
      : over
        ? aboutKnown(m, over)
        : tip?.talents && names.length
          ? { n: `Talents of ${m.name}`, d: `${names.join(', ')}.` }
          : tip?.line && {
              n: `${m.name} is ${['first', 'second', 'third', 'last'][S.party.length - 1 === i ? 3 : i]} in line.`,
              d: 'In a fight, the first in line stands in front and has the first turn.',
            },
    idle: { n: `About ${m.name}`, d: C.about + left(m, uses) },
  });
  drawParty(G, {
    on: m.id,
    order: 1,
    quiet: 1,
    pick: q => {
      bigger.id = q.id;
      openSheet(q.id);
    },
    page: 'bag',
    close,
    button: fight ? { n: 'Back', f: close } : undefined,
  });
}
/** The spells of one person, on the same terms as the page about them. */
function drawBook(G) {
  drawSpellbook(G, Shop.member(G.S, sheet.id), close, d => leaf(G, d));
  drawParty(G, {
    on: sheet.id,
    quiet: 1,
    pick: q => {
      bigger.id = q.id;
      SFX.tick();
      openSpells(q.id);
    },
    page: 'spells',
    close,
  });
}
/** What is left of spells, prayers and arrows until the next rest, once some of it is used up. `uses` is what a fight that is going on has left. */
function left(m, uses) {
  const Q = stockOf(m),
    L = [
      ...castsLeft(m).map(q => ({ ...q, left: Math.min(q.n, uses?.[q.k] ?? q.left), s: ABIL[q.k].brief || ABIL[q.k].n })),
      ...(Q ? [{ ...Q, s: Q.ammo[0].toUpperCase() + Q.ammo.slice(1) }] : []),
    ];
  return L.some(q => q.left < q.n) ? ` Until the next rest: ${L.map(q => `${q.s} ${q.left} of ${q.n}`).join(', ')}.` : '';
}
/** Escape takes back a choice first, and then it closes the page, as C does. The arrows turn to the next person, and with Shift they move this one in line. True if the key was used. */
const toTalents = G => {
  G.party(true, sheet.id);
};
/** To the book of the next person in line, or of the one before. */
function leaf(G, d) {
  const P = G.S.party;
  SFX.tick();
  openSpells(P[(P.findIndex(m => m.id === sheet.id) + d + P.length) % P.length].id);
  bigger.id = sheet.id;
}
export function sheetKey(G, key, shift = false) {
  const d = { arrowleft: -1, arrowup: -1, arrowright: 1, arrowdown: 1 }[key];
  if (key === 'escape' && leaving) {
    stay();
    return true;
  }
  if (key === 'escape' && held.sel) {
    SFX.tick();
    if (held.giving) held.giving = false;
    else mark(null);
    return true;
  }
  if (key === (sheet.book ? 'c' : 'b') && G.S.stage !== 'fight') {
    SFX.tick();
    (sheet.book ? openSheet : openSpells)(sheet.id);
    return true;
  }
  if (key === 'escape' || key === (sheet.book ? 'b' : 'c')) {
    close();
    return true;
  }
  if (key === 't' && G.S.stage !== 'fight') {
    toTalents(G);
    return true;
  }
  if (key === 'j' && G.S.stage !== 'fight') {
    G.journal();
    return true;
  }
  if (sheet.book && (key === 'f' || key === 'enter')) {
    close();
    return true;
  }
  if ((key === 'f' || key === 'enter') && main) {
    main();
    return true;
  }
  if (!d) return false;
  if (sheet.book) {
    if (key === 'arrowup' || key === 'arrowdown') pickSpell(Shop.member(G.S, sheet.id), d);
    else leaf(G, d);
    return true;
  }
  if (shift) {
    if (G.act(q => Shop.move(q, sheet.id, d))) SFX.tick();
    return true;
  }
  SFX.tick();
  held.who = sheet.id;
  turn(G.S, d);
  openSheet(held.who);
  return true;
}
