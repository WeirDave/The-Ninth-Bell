// The page about one person: who they are, what they wear and carry, and everything that the party has found. Opened with a click on a portrait.
import { GEAR, placeOf, PLACES } from './rules.js';
import { ABILITIES, ABILITY_NAME, ABILITY_USE, CLASSES } from './party.js';
import { full, handles, called, calledWhole, fits } from './saga.js';
import { WEAPONS, weaponOf } from './weapons.js';
import { W, CR, DIM, GOLD, GREEN, OR, rect, text, tw, mid, right, wrap, panel, icon, ui, inBox, button, wash, touch, short } from './draw.js';
import { figure, stand, drawParty, whoIs } from './talk.js';
import { SFX } from './sound.js';
import * as Shop from './market.js';

/** Whose page is open, by id. Everything else on the screen waits for as long as there is one. */
export const sheet = { id: null };
let page = 0, held = null;
export const openSheet = id => { sheet.id = id; page = 0; held = null; };
const close = () => { SFX.tick(); sheet.id = null; };

const PLACE_NAME = { weapon: 'Weapon', armour: 'Armour', hands: 'Hands', feet: 'Feet', neck: 'Neck', ring: 'Ring', carried: 'Carried' };
/** Where the places stand round the figure: the side, and how far down. */
const SPOT = { weapon: [0, 0], armour: [0, 1], hands: [0, 2], feet: [0, 3], neck: [1, 0], ring: [1, 1], carried: [1, 2] };
export const NUMBERS = {
  hp: 'How much harm somebody can take before falling.',
  ac: 'How hard somebody is to hit. Lower is better, and each point is worth 5%.',
  hit: 'What a twenty-sided die must show to hit armour class 0. Lower is better.',
  dmg: 'The harm of one blow. 1d8+4 means a roll of one eight-sided die, and 4 more.',
  sv: 'The chance to escape the worst of a spell, a blast or a curse.',
  mv: 'How many squares somebody can walk in one turn of a fight.',
};
export const forClasses = k => { const L = GEAR[k].cls.map(c => CLASSES[c].name.toLowerCase()); return L.length > 5 ? 'For anybody' : `For a ${L.length > 1 ? L.slice(0, -1).join(', ') + ' or ' + L.at(-1) : L[0]}`; };
/** Everything the party has that this person does not wear: what they can use comes first, and the bag comes before what others wear. */
export const others = (S, m) => Shop.ownedBy(S).filter(o => o.from !== m.id).sort((a, b) => fits(b.id, m) - fits(a.id, m) || !!a.from - !!b.from);
/** A finger cannot point, so its first tap shows what a thing is, and the second one does it. */
const twice = (k, f) => () => { if (touch && held !== k) { held = k; SFX.tick(); return; } held = null; f(); };

export function drawCharacter(G) {
  const S = G.S, m = Shop.member(S, sheet.id), F = full(m), A = handles(m), C = CLASSES[m.cls], fight = S.stage === 'fight', tip = ui.tip, hp = Math.max(0, G.hpOf?.(m) ?? m.hp);
  wash(); mid(W / 2, 10, 'Who they are, and what they wear', GOLD);
  const b = { x: W - 46, y: 4, w: 42, h: 16 }; right(W - 8, 10, 'Back', inBox(b) ? GOLD : OR); button(b.x, b.y, b.w, b.h, close, { back: 1 });

  panel(4, 24, 176, 168, '#5c4a46', '#17121f'); text(10, 30, m.name, GOLD); right(174, 30, short(C.role, 160 - tw(m.name)), OR); text(10, 41, whoIs(m));
  wrap(C.about, 164).slice(0, 7).forEach((l, i) => text(10, 54 + i * 10, l, '#e0c8a8'));
  // `at` is where the second column begins.
  const cell = (i, y, at, n, v, key) => { const x = i > 2 ? at : 10, w = (i > 2 ? 174 : at - 6) - x, Y = y + i % 3 * 10; text(x, Y, n, tip?.number === key ? GOLD : DIM); right(x + w, Y, v); button(x, Y - 1, w, 10, null, { number: key }); };
  ABILITIES.forEach((k, i) => cell(i, 128, 95, ABILITY_NAME[k], m.ab[k], k)); rect(10, 158, 164, 1, '#3c3448');
  [['Hit points', `${hp}/${F.max}`, 'hp'], ['Armour class', F.ac, 'ac'], ['To hit', `THAC0 ${A.thac0}`, 'hit'], ['Damage', A.dmg.split(',')[0] + (WEAPONS[weaponOf(m)].throws ? ' x2' : ''), 'dmg'], ['Saves', F.sv + '%', 'sv'], ['Moves', F.mv, 'mv']].forEach(([n, v, k], i) => cell(i, 162, 108, n, v, k));

  panel(183, 24, 136, 168, '#a88654', '#17121f'); for (let i = 0; i < 9; i++) rect(251 - 30 + i, 143 + (i >> 1), 60 - i * 2, 1, '#0a080e', .5);
  const P = figure(m), k = P.width * 3 > 78 ? 2 : 3; stand(P, 251, 146, k);
  for (const p of PLACES) {
    const [side, row] = SPOT[p], x = side ? 291 : 187, y = 30 + row * 40, id = m.finds.find(q => placeOf(q) === p), own = p === 'weapon' || p === 'armour', on = tip?.place === p;
    panel(x, y, 24, 24, on ? '#ffffff' : id ? GOLD : own ? '#a88654' : '#3c3448', id ? '#4a281e' : '#221c2e');
    if (id || own) icon(p === 'weapon' ? weaponOf(m) : 'worn_' + p, x + 6, y + 6); (side ? right : text)(side ? x + 24 : x, y + 26, PLACE_NAME[p], id ? GOLD : DIM);
    button(x, y, 24, 34, id ? twice(m.id + id, () => { if (fight) SFX.no(); else if (G.act(q => Shop.takeOff(q, id, m.id))) SFX.tick(); }) : () => { held = null; SFX.tick(); }, { place: p });
  }

  const L = others(S, m), pages = Math.max(1, Math.ceil(L.length / 6)), pg = page = Math.min(page, pages - 1); panel(322, 24, 154, 168, '#5c4a46', '#17121f'); text(328, 30, 'What the party has', GOLD);
  if (!L.length) wrap('No other finds yet. They come from won fights, from the shop and from people in the halls. Whoever gets one puts it on at once, and what is taken off is kept here.', 142).forEach((l, i) => text(328, 44 + i * 10, l, DIM));
  L.slice(pg * 6, pg * 6 + 6).forEach((o, i) => {
    const y = 42 + i * 21, no = Shop.whyGive(o.id, m), can = !no && !fight, on = tip?.thing === o.id && tip.from === o.from, p = placeOf(o.id);
    panel(326, y, 146, 20, on ? can ? '#ffffff' : '#7a6c80' : can ? '#a88654' : '#3c3448', on && can ? '#4a281e' : '#221c2e'); icon(p === 'weapon' ? 'worn_weapon' : 'worn_' + p, 329, y + 4);
    text(346, y + 2, short(GEAR[o.id].n, 122), no ? DIM : CR); text(346, y + 10, short(!fits(o.id, m) ? forClasses(o.id) : o.from ? `Worn by ${Shop.member(S, o.from).name}` : 'In the bag', 122), !no && !o.from ? GREEN : DIM);
    button(326, y, 146, 20, twice(m.id + o.id + o.from, () => { if (can && G.act(q => Shop.give(q, o.id, m.id, o.from))) SFX.heal(); else if (!can) SFX.no(); }), { thing: o.id, from: o.from });
  });
  if (pages > 1) { const q = { x: 390, y: 172, w: 82, h: 14 }; right(470, 176, `More (${pg + 1} of ${pages})`, inBox(q) ? GOLD : OR); button(q.x, q.y, q.w, q.h, () => { SFX.tick(); page = (pg + 1) % pages; }); }

  panel(4, 194, 472, 32, '#5c4a46'); const [n, d, c, act] = about(S, m, tip, fight), D = wrap(d, 458), y0 = D.length > 1 ? 197 : 200; text(11, y0, n, c || OR); if (act) right(469, y0, act, GREEN); D.slice(0, 2).forEach((l, i) => text(11, (D.length > 1 ? 207 : 212) + i * 9, l));
  drawParty(G, { on: m.id, quiet: 1, pick: q => openSheet(q.id), button: fight ? { n: 'Back', f: close } : { n: 'Talents', f: () => { sheet.id = null; G.party(true); } } });
}
/** What the line at the bottom says about the thing under the pointer: a name, what it does, a colour, and what a click would do. */
function about(S, m, tip, fight) {
  const click = touch ? 'Tap twice' : 'Click';
  if (tip?.number) return [ABILITY_NAME[tip.number] || { hp: 'Hit points', ac: 'Armour class', hit: 'To hit', dmg: 'Damage', sv: 'Saves', mv: 'Moves' }[tip.number], ABILITY_USE[tip.number] || NUMBERS[tip.number]];
  if (tip?.thing) {
    const G = GEAR[tip.thing], no = Shop.whyGive(tip.thing, m), old = m.finds.find(q => placeOf(q) === placeOf(tip.thing));
    return [`${G.n}${old && !no ? `, in place of ${GEAR[old].n}` : ''}`, G.d, no ? DIM : GOLD, no ? fits(tip.thing, m) ? no : `${m.name} cannot use it` : fight ? 'Not during a fight' : `${click} to put it on`];
  }
  if (tip?.place) {
    const id = m.finds.find(q => placeOf(q) === tip.place); if (id) return [tip.place === 'weapon' ? calledWhole(m) : GEAR[id].n, GEAR[id].d, GOLD, fight ? '' : `${click} to put it in the bag`];
    if (tip.place === 'weapon') return [called(m, 'w'), WEAPONS[weaponOf(m)].d]; if (tip.place === 'armour') return [called(m, 'a'), 'What this class always wears. Finds and the smith make it better.'];
    return [PLACE_NAME[tip.place], 'Nothing here yet.', DIM];
  }
  if (fight) return ['Nothing can be exchanged during a fight.', touch ? 'Tap anything to read what it is.' : 'Point at anything to read what it is.'];
  return [touch ? 'Tap anything to read what it is.' : 'Point at anything to read what it is.', `${touch ? 'Tap something on the right twice' : 'Click something on the right'} to put it on, or something that is worn to put it in the bag.`];
}
/** Escape and C close the page, and the arrows turn to the next person. True if the key was used. */
export function sheetKey(G, key) {
  const L = G.S.party, i = L.findIndex(m => m.id === sheet.id), d = { arrowleft: -1, arrowup: -1, arrowright: 1, arrowdown: 1, tab: 1 }[key];
  if (key === 'escape' || key === 'c') { close(); return true; } if (!d) return false;
  SFX.tick(); openSheet(L[(i + d + L.length) % L.length].id); return true;
}
