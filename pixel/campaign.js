// The screens of a game outside the fight, and what passes between them: the opening, the halls, getting ready, rewards, camp, talents and the end.
import { ABIL, about, GEAR, FOES, foeHp } from './rules.js';
import * as Saga from './saga.js';
import { TREE, TALENTS, named, cost, before } from './talents.js';
import { CLASSES, RACES, xpFor, ABILITY_NAME } from './party.js';
import { isA, isPair, partsOf } from './classes.js';
import { NOTES, ENDINGS, GOALS, talkOf, endingOf, endingPages, remark } from './story.js';
import { ABOUT } from './foes.js';
import { drawWalk, lanternOn, mapShown, updateWalk, walkKey, walkPos, walkStop, outside } from './walk.js';
import { drawTown, townKey, drawBehind, glow } from './town.js';
import { betterBy } from './market.js';
import * as Thief from './thief.js';
import * as Skills from './skills.js';
import { outlook } from './approach.js';
import { drawResult } from './die.js';
import { drawFound, drawLock, foundKey } from './found.js';
import { drawTalk, talkKey, drawParty as people, bust, isRolling, beforeRoll, showRoll, endRoll, drawRolling } from './talk.js';
import { drawCreate, createKey } from './create.js';
import { drawOpening, openingKey, telling, drawArrival, arrivalKey } from './opening.js';
import { g, W, H, CR, DIM, GOLD, RED, GREEN, OR, rect, text, tw, mid, right, wrap, panel, sprite, icon, enlarged, headOf, palOf, ui, inBox, button, wideButton, big, wash, touch, short, uses, keyed } from './draw.js';
import { SFX } from './sound.js';
import { tree, cards, forWhom, spellCards, spellHint, opt, keepOpt } from './screens.js';
import { sheet, drawCharacter } from './character.js';

let page = 0, toast = null, held = null, whose = null, counted = null, quiet = 0;
const menu = (G, y = 4) => { text(8, y + 2, 'Menu', inBox({ x: 4, y, w: 40, h: 14 }) ? GOLD : '#7a6c80'); button(4, y - 2, 40, 16, () => G.menu()); };
const head = (G, s, sub) => { mid(W / 2, 10, s, GOLD); if (sub) mid(W / 2, 22, sub, DIM); menu(G); };

/** The row at the bottom: everybody, what the party has, and the way to the talents. */
function party(G) {
  people(G, { pick: m => { whose = m.id; G.character(m.id); }, opens: 1, quiet: tree.open, button: tree.open ? { n: 'Done', f: () => tree(false) } : undefined });
}

// ---------- the halls
const say = s => { if (s) toast = { L: wrap(s, 330).slice(0, 3), t: ui.now }; };
function walkOn(G, dt) {
  const S = G.S; if (tree.open || sheet.id) return;
  updateWalk(dt * 1000, {
    room: (r, door) => { const i = Math.max(0, r.doors.findIndex(d => d === door || (d.x === door?.x && d.y === door?.y))); SFX.meet(); G.act(q => { q.pos = walkPos(); Saga.meetRoom(q, r.id, i); }); },
    thing: (t, byHand) => {
      const was = S.depth, dark = !t.lit; if (t.used && !['up', 'down'].includes(t.k)) return; if (t.k === 'down' && S.depth === Saga.DEEPEST) return;
      if (G.act(q => { q.pos = walkPos(); return Saga.meet(q, t.id, byHand); }) === false) return; (t.lit && dark ? SFX.kindle : S.stage !== 'walk' ? SFX.tick : t.k === 'trap' ? SFX.die : t.k === 'chest' ? SFX.heal : SFX.tick)(); if (S.stage === 'walk' && S.depth !== was) G.halls();
    },
    search: L => {
      const ids = Thief.seeks(S, L).map(t => t.id); if (!ids.length) return false;
      G.act(q => { q.pos = walkPos(); return Thief.search(q, ids); }); if (S.stage === 'walk') return false; SFX.knock(); return true;
    },
    step: () => SFX.step(), door: d => SFX.door(d.boss), toll: (near, side) => SFX.toll(near, side),
  });
}
function drawHalls(G) {
  const S = G.S; drawWalk(G); if (S.says) { say(S.says); S.says = ''; quiet = ui.now; } else if (ui.now - quiet > 55000) { quiet = ui.now; const m = S.party[Math.floor(Math.random() * S.party.length)]; say(`${m.name}: ${remark(Math.random, m, m.hp < Saga.maxOf(m) * .35 ? 'low' : 'hall', S.levels[S.depth].area)}`); } menu(G); const T = `${S.levels[S.depth].name}`; rect(W / 2 - tw(T) / 2 - 5, 2, tw(T) + 10, 11, '#0a080e', .6); mid(W / 2, 4, T, GOLD);
  if (toast && !mapShown()) { const k = (ui.now - toast.t) / (2600 + toast.L.join('').length * 45); if (k < 1) { const h = toast.L.length * 11 + 9, w = Math.max(...toast.L.map(tw)) + 24; g.globalAlpha = k > .9 ? (1 - k) * 10 : 1; const a = g.globalAlpha; rect(W / 2 - w / 2, 176 - h / 2, w, h, '#0a080e', .82 * a); g.globalAlpha = a; toast.L.forEach((l, i) => mid(W / 2, 181 - h / 2 + i * 11, l, '#ffe9a0')); g.globalAlpha = 1; } else toast = null; }
  if (S.camps > 0 && !mapShown()) wideButton(4, 19, 92, `${touch ? '' : 'R   '}Set up camp: ${S.camps}`, () => pitch(G), true, 17);
  party(G);
}
/** The place where the party stands is kept, or it would stand by the stairs after the rest. */
function pitch(G) { SFX.tick(); walkStop(); G.act(q => { q.pos = walkPos(); return Saga.pitch(q); }); }

// ---------- getting ready, and the spells after a rest
/** Everybody who knows spells, and the one whose spells are shown. */
function mages(G) { const S = G.S, M = Saga.magesOf(S), m = M.find(q => q.id === whose) || M[0]; return { S, m, M }; }
const told = (m, k) => [ABIL[k].n, about({ tal: m.talents, name: m.name }, k)];
/** The spells of one mage below a line that says whose they are. With `fixed` they can only be read. */
function choosing(G, S, M, m, title, fixed) {
  const max = Saga.slots(m); text(24, 88, title); right(W - 24, 88, `${m.spells.length} of ${max}`, m.spells.length === max ? GREEN : OR);
  if (M.length > 1) { const h = inBox({ x: 230, y: 84, w: 130, h: 14 }); mid(295, 88, `Next mage (${M.indexOf(m) + 1} of ${M.length})`, h ? CR : '#8fb4ff'); button(230, 84, 130, 14, () => { whose = M[(M.indexOf(m) + 1) % M.length].id; SFX.tick(); }); }
  const more = S.next.casts || 0; spellCards(G, () => m, max, more + m.finds.reduce((a, f) => a + (GEAR[f].all || 0), 0), fixed && (k => (Saga.castsLeft(m).find(q => q.k === k)?.left || 0) + more));
}
/** Who could take more spells. Nobody is held up because of them for more than one click. */
const lacking = M => M.filter(m => m.spells.length < Saga.slots(m)), stateOf = L => L.map(m => m.id + m.spells.length).join();
let warned = '';
/** The first click names whoever is short and shows their spells. The next one goes on without. */
function rise(G) {
  const L = lacking(Saga.magesOf(G.S)), k = stateOf(L); if (L.length && warned !== k) { warned = k; whose = L[0].id; SFX.no(); return; }
  warned = ''; SFX.tick(); G.act(Saga.wake); if (G.S.stage === 'walk') G.halls();
}
function drawSpells(G) {
  const { S, m, M } = mages(G), max = Saga.slots(m), L = lacking(M), few = L.length && warned === stateOf(L), tip = ui.tip, pick = tip?.spell || tip?.less; wash();
  head(G, S.depth ? 'In camp' : 'A night at the inn', 'The party has rested, and spells can be chosen again.'); mid(W / 2, 48, 'All spells and prayers are ready again. Each cast is then gone until the next rest.', DIM);
  choosing(G, S, M, m, `Choose ${['', 'one', 'two', 'three', 'four', 'five'][max]} spells for ${m.name}`); panel(24, 163, 432, 36, '#5c4a46');
  const t = pick ? told(m, pick) : few ? [L.length > 1 ? `${L.slice(0, -1).map(q => q.name).join(', ')} and ${L.at(-1).name} can take more spells.` : `${L[0].name} can take ${Saga.slots(L[0]) - L[0].spells.length > 1 ? 'more spells' : 'one more spell'}.`, `Choose above, or ${touch ? 'tap' : 'click'} "Done" again to go on without.`] : ['Which spells?', 'Point at a spell to read about it. The same spell can be taken more than once.'];
  text(32, 168, t[0], pick || few ? OR : CR); if (pick) right(448, 168, spellHint(tip, m.spells, max), DIM); wrap(t[1], 416).slice(0, 2).forEach((l, i) => text(32, 179 + i * 9, l, DIM));
  wideButton(W / 2 - 55, 202, 110, keyed('Done'), () => rise(G), true, 22); party(G);
}
/** What everybody has used up or is short of, or only who, if the whole list does not fit in two lines. */
function spentBy(L, low) {
  const all = L.map(m => `${m.name}: ${[...Saga.castsLeft(m).filter(q => q.left < q.n).map(q => ABIL[q.k].n + (q.left ? ` (${q.left} left)` : '')), ...(low.includes(m) ? [Saga.stockOf(m)].map(q => `${q.ammo} (${q.left || 'none'} left)`) : [])].join(', ')}.`).join(' ');
  return wrap(all, 416).length < 3 ? all : `${low.length ? 'Spells, prayers or shots' : 'Spells or prayers'} of ${L.slice(0, -1).map(m => m.name).join(', ')}${L.length > 1 ? ' and ' : ''}${L.at(-1).name}. The page about each of them says how much is left.`;
}
function drawPrep(G) {
  const { S, m, M } = mages(G), r = Saga.roomOf(S), depth = Saga.hardness(S), tip = ui.tip; wash();
  head(G, r.name, { seal: 'Strike the bell three times, then finish whoever is left. The dead rise beside it.', slay: 'Everybody guarding this room must fall.', prior: `${FOES[r.pack.find(k => FOES[k].boss)]?.name} must fall. More enemies come while the bell rings.` }[r.goal]);
  const n = {}; for (const k of r.pack) n[k] = (n[k] || 0) + 1; const K = Object.keys(n), sw = Math.min(41, Math.floor((r.find ? 280 : 420) / K.length)); text(24, 42, 'Waiting inside');
  K.forEach((k, i) => { const x = 24 + i * sw; panel(x, 52, sw - 3, 28, tip?.kind === k ? '#ffffff' : RED, '#2c263a'); headOf(k, x + 1, 55, '', 21); if (n[k] > 1) { rect(x + sw - 17, 68, 12, 10, '#0a080e', .7); text(x + sw - 15, 70, 'x' + n[k]); } button(x, 52, sw - 3, 28, null, { kind: k }); });
  if (r.find) { right(W - 24, 42, 'They guard', DIM); right(W - 24, 54, GEAR[r.find].n, GOLD); right(W - 24, 66, 'for a ' + GEAR[r.find].cls.map(c => CLASSES[c].name.toLowerCase()).slice(0, 2).join(' or '), DIM); }
  const max = m ? Saga.slots(m) : 0;
  if (m) {
    choosing(G, S, M, m, `Spells of ${m.name}`, true);
    const n = max - m.spells.length; if (n > 0) right(W - 24, 134, `There is room for ${n > 1 ? 'more spells' : 'one more spell'}.`, OR); right(W - 24, 145, 'Spells are chosen after a rest, in a camp or at the inn.', DIM);
  } else S.party.forEach((q, i) => { const x = 24 + i * 109; panel(x, 90, 105, 66, '#5c4a46'); const s = sprite(q.id, palOf(q.id)); g.drawImage(s, x + 6, 96); text(x + 34, 96, short(q.name, 68), OR); text(x + 34, 107, short(CLASSES[q.cls].name, 68), DIM); text(x + 34, 118, `Level ${q.level}`, DIM); wrap(Saga.called(q, 'w'), 94).slice(0, 2).forEach((l, j) => text(x + 7, 132 + j * 10, l)); });
  panel(24, 163, 432, 36, '#5c4a46'); const F = tip?.kind && FOES[tip.kind], pick = tip?.known, low = Saga.shortOf(S), tired = S.party.filter(q => low.includes(q) || Saga.wearyOf(S).includes(q)), t = pick ? told(m, pick) : F ? [`${F.name}: ${F.undead ? 'undead' : 'living'}, ${foeHp(tip.kind, depth, Saga.growOf(S))} hit points`, ABOUT[tip.kind] || ''] : r.tried ? [outlook(r), tired.length ? spentBy(tired, low) : 'Point at an enemy or a spell to read about it.'] : tired.length ? ['Used up until the next rest, at a fire or at the inn:', spentBy(tired, low)] : S.tally.fights ? ['Ready?', 'Point at an enemy or a spell to read about it.'] : ['Everybody can move and take one action each turn, one after another.', 'Stand beside pillars, tombs and barrels for cover. Barrels explode.'];
  text(32, 168, t[0], pick || F ? OR : CR); wrap(t[1], 416).slice(0, 2).forEach((l, i) => text(32, 179 + i * 9, l, DIM));
  wideButton(W / 2 - 55, 202, 110, 'Use a skill', () => { SFX.tick(); G.act(Skills.ponder); }, !r.tried, 22);
  wideButton(W / 2 - 173, 202, 110, 'Step back', () => { SFX.tick(); G.act(q => Saga.stepBack(q, outside(S.levels[S.depth], r.doors[S.enc.door]))); G.halls(); }, true, 22); wideButton(W / 2 + 63, 202, 110, 'Begin the fight', () => { SFX.meet(); G.fight(); }, true, 22); party(G);
}

// ---------- what can be tried at the door
/** From the list back to the door, or into the room if nobody in there wants to fight any more. */
function leaveSkills(G) { const S = G.S, r = Saga.roomOf(S), free = S.talk?.free; SFX.tick(); G.act(q => { if (free) q.pos = inside(q, r); return Skills.leaveSkills(q); }); if (S.stage === 'walk') { G.halls(); if (Saga.canLearn(S)) tree(true); } }
function trySkill(G, o) { if (!o || o.why) { SFX.no(); return; } const was = beforeRoll(G); if (G.act(q => Skills.attempt(q, o.k)) !== false) showRoll(G, was); }
function drawSkills(G) {
  if (isRolling(G)) { drawRolling(G, drawSkills); return; }
  const S = G.S, T = S.talk, who = T.said && Saga.member(S, T.who); wash(); head(G, 'At the door', T.said ? '' : 'One attempt for each room. Each skill can be used again after the next rest.');
  if (T.said) {
    const s = sprite(who.id, palOf(who.id)); enlarged(s, W / 2 - s.width, 88 - s.height * 2, 2); panel(70, 96, 340, 64, T.ok ? '#6a9a58' : '#a04848', '#17121f');
    const L = wrap(T.said, 316).slice(0, 5); L.forEach((l, i) => text(82, 96 + (64 - L.length * 11) / 2 + 2 + i * 11, l, T.ok ? '#d8f0c8' : '#ffc0b0')); drawResult(T.roll, 165);
    if (T.gains.length) mid(W / 2, T.roll.bonus ? 189 : 178, wrap(T.gains.join('. ').replaceAll('..', '.'), 460)[0], GOLD);
    wideButton(W / 2 - 55, 202, 110, keyed('Go on'), () => leaveSkills(G), true, 22); party(G); return;
  }
  Skills.optionsAt(S).forEach((o, i) => {
    const y = 34 + i * 23, on = !o.why && inBox({ x: 24, y, w: 432, h: 22 }); panel(24, y, 432, 22, on ? GOLD : o.why ? '#4a4050' : '#a88654', o.why ? '#1c1826' : on ? '#4a281e' : '#2a2030');
    text(31, y + 8, touch ? '' : i + 1, o.why ? '#5a5066' : OR); bust(o.who, 41, y + 3, 16); text(66, y + 3, o.n, o.why ? DIM : CR); right(448, y + 3, o.why || `${ABILITY_NAME[o.check]} check`, o.why ? '#c07868' : OR); text(66, y + 12, o.d, DIM);
    button(24, y, 432, 22, () => trySkill(G, o), { skill: o.k });
  });
  wideButton(W / 2 - 55, 202, 110, touch ? 'Back' : 'Esc   Back', () => leaveSkills(G), true, 22); party(G);
}
/** The number keys choose, Escape leaves, and F goes on after the result. */
function skillKey(G, e) {
  const go = uses(e); if (isRolling(G)) { if (!go && !(+e.key > 0) && e.key !== ' ') return false; if (!e.repeat) endRoll(G); return true; }
  if (G.S.talk.said ? go || e.key === 'Escape' : e.key === 'Escape') { if (!e.repeat) leaveSkills(G); return true; }
  const o = !G.S.talk.said && Skills.optionsAt(G.S)[+e.key - 1]; if (!o) return false; if (!e.repeat) trySkill(G, o); return true;
}

// ---------- after a fight
const BETTER = (m, s) => s === 'w' && m.cls === 'mage' ? '+1 with Firefinger, and spells are 5% harder to resist.' : betterBy(m, s);
function drawReward(G) {
  const S = G.S, r = Saga.roomOf(S), Q = S.haul || {}, n = Q.slain || r.pack.length, foes = `You vanquished ${n} ${n > 1 ? 'enemies' : 'enemy'}`;
  wash(); head(G, 'This room is clear', S.paid ? `${foes} and received ${S.paid} gold pieces.` : `${foes}, but found no gold on ${n > 1 ? 'them' : 'it'}.`);
  if (Q.healed > 0) mid(W / 2, 33, `The party rests for a moment and recovers ${Q.healed} hit point${Q.healed > 1 ? 's' : ''}.`, DIM);
  // The room for new levels is always kept free, so that the cards stand in the same place after every fight.
  const L = wrap((S.rose || []).join(' '), 460).slice(0, 2); L.forEach((l, i) => mid(W / 2, (L.length > 1 ? 44 : 48) + i * 10, l, GOLD));
  mid(W / 2, 65, `${Q.where ? Q.where + ' ' : ''}${Q.all ? 'The party can keep all of it.' : S.offers.length > 1 ? 'Take one, and leave the rest.' : ''}`);
  const get = i => { SFX.heal(); G.act(q => { q.pos = inside(q, r); return Saga.take(q, i); }); if (S.stage === 'walk') { G.halls(); if (Saga.canLearn(S)) tree(true); } };
  cards(S.offers.map((o, i) => {
    const m = o.who && Saga.member(S, o.who), f = () => get(i);
    if (o.k === 'find') { const F = GEAR[o.id]; return { t: F.n, sub: forWhom(o, m.name, S.offers.length), d: F.d, who: m.id, look: palOf(m.id), glow: '#' + (Object.values(F.pal)[0] || 'ffd860'), f }; }
    if (o.k === 'plus') return { t: Saga.called({ ...m, plus: { ...m.plus, [o.slot]: m.plus[o.slot] + 1 } }, o.slot), sub: forWhom(o, m.name, S.offers.length), d: BETTER(m, o.slot), who: m.id, look: palOf(m.id), glow: '#58c8f8', f };
    return o.k === 'potion' ? { t: o.n > 1 ? `${o.n} Healing Potions` : 'Healing Potion', d: o.n > 1 ? 'Anybody can drink one, or give it to somebody beside them.' : 'Anybody can drink it, or give it to somebody beside them.', icon: 'potion', glow: '#c83a3a', f } : o.k === 'gold' ? { t: `${o.n} more gold`, d: 'For the smith, the inn, or whatever else Vessen sells.', icon: 'gold', f } : { t: "The Monks' Salve", d: 'Everybody heals about a third of their hit points now.', icon: 'salve', glow: '#6ad46a', f };
  }), 75, 128); if (Q.all) wideButton(W / 2 - 55, 205, 110, 'Take it all', () => get(0), true, 20); party(G);
}
/** Back in the halls the party stands in the room that it has just won. */
function inside(S, r) { const D = { n: [0, 1], s: [0, -1], e: [-1, 0], w: [1, 0] }, d = r.doors[S.enc?.door ?? 0] || r.doors[0], [a, b] = D[d.side]; return { x: d.x + a + .5, y: d.y + b + .5, a: Math.atan2(b, a) }; }
function drawLost(G) {
  const S = G.S, r = Saga.roomOf(S); wash(); big(W / 2, 50, 'Everybody is down', '#ff7a6a', 3); mid(W / 2, 86, `${S.levels[S.depth].name}${r?.name ? ': ' + r.name : ''}`, DIM);
  if (S.grim) { mid(W / 2, 118, 'The bell goes on ringing. This is where it ends.'); wideButton(W / 2 - 55, 148, 110, 'Back to the title', () => G.forget()); return; }
  mid(W / 2, 112, 'The bell goes on ringing. But it does not have to end like this.'); wideButton(W / 2 - 132, 138, 128, 'Try the fight again', () => { SFX.bell(); G.act(Saga.again); }); wideButton(W / 2 + 4, 138, 128, 'Be carried to Vessen', () => { SFX.tick(); G.act(Saga.carried); });
  mid(W / 2, 174, 'Trying again starts the same fight, with everything as it was before.', DIM); mid(W / 2, 186, `Being carried home costs ${S.gold - (S.gold >> 1)} gold, and Brother Anselm heals everybody. The enemies here stay wounded.`, DIM);
}
function drawDone(G) {
  const S = G.S, L = endingPages(S), last = page >= L.length; if (counted !== S) { counted = S; page = 0; if (!S.counted) { G.act(q => { q.counted = 1; }); opt.done++; keepOpt(); } } wash(); big(W / 2, 20, ENDINGS[endingOf(S)].n, '#ffd860', 3);
  if (!last) { wrap(L[page], 380).forEach((l, i) => mid(W / 2, 76 + i * 13, l)); for (let i = 0; i <= L.length; i++) rect(W / 2 - L.length * 5 + i * 10, 208, 4, 4, i === page ? GOLD : '#4a4058'); wideButton(W / 2 - 55, 222, 110, keyed('Go on'), () => { SFX.tick(); page++; }); return; }
  S.party.forEach((m, i) => { const x = W / 2 + (i - (S.party.length - 1) / 2) * 104, q = sprite(m.id, palOf(m.id)); enlarged(q, Math.round(x - q.width * 1.5), 150 - q.height * 3, 3); mid(x, 156, m.name, OR); mid(x, 167, `${CLASSES[m.cls].name}${isPair(m.cls) ? '' : ', level'} ${m.level}`, DIM); });
  mid(W / 2, 190, `Fights won: ${S.tally.fights}   Enemies destroyed: ${S.tally.foes}   Times somebody fell: ${S.tally.fell}`, DIM); mid(W / 2, 204, 'Every new game has a different abbey under it, and there is more than one way to end it.', DIM); wideButton(W / 2 - 55, 222, 110, 'Back to the title', () => { page = 0; G.forget(); });
}
const onward = G => { SFX.tick(); G.act(q => q.stage === 'camp' ? Saga.strike(q) : Saga.byLantern(q, false)); G.halls(); };
const rest = G => { SFX.heal(); G.act(Saga.camp); if (G.S.stage === 'walk') G.halls(); };
const homeward = G => { SFX.kindle(); G.act(q => Saga.byLantern(q, true)); };
function drawCamp(G) {
  const S = G.S, y = 92; wash(); head(G, 'Set up camp here?', S.camps > 1 ? `The party has ${S.camps} sets of camping gear. One of them is used up.` : 'The party has one set of camping gear, and this uses it up.');
  glow(W / 2, y, 60 + 3 * Math.sin(ui.now / 90), '#ff8a28', .5); icon('camp', W / 2 - 26, y - 30, 4);
  mid(W / 2, 132, 'Everybody is healed, and mages choose their spells.'); mid(W / 2, 144, 'Every spell, prayer, arrow and skill is ready again.'); mid(W / 2, 158, 'A lantern or the stairs lead to the inn, where a night costs far less.', DIM);
  wideButton(W / 2 - 124, 176, 120, keyed('Set up camp'), () => rest(G)); wideButton(W / 2 + 4, 176, 120, 'Walk on', () => onward(G)); party(G);
}
function drawLantern(G) {
  wash(); head(G, 'The lantern is lit', G.S.levels[G.S.depth].name); const y = 92, f = Math.sin(ui.now / 160); glow(W / 2, y + 4, 96 + 3 * f, '#ff9a30', .5); glow(W / 2, y + 6, 44, '#ffe9a0', .45); lanternOn(W / 2, y, 4);
  mid(W / 2, 146, 'Its light leads to Vessen, to the door of the inn.'); mid(W / 2, 159, 'The abbey gate leads back to this lantern, as often as the party likes.', DIM);
  wideButton(W / 2 - 124, 178, 120, keyed('Go to Vessen'), () => homeward(G)); wideButton(W / 2 + 4, 178, 120, 'Stay here', () => onward(G)); party(G);
}
function putAway(G) { SFX.tick(); G.act(q => { q.talk = null; q.stage = 'walk'; }); G.halls(); }
function drawNote(G) {
  const S = G.S, N = NOTES[S.talk.note]; wash(); panel(90, 24, 300, 176, '#a8895a', '#2a2218'); rect(94, 28, 292, 168, '#d8c69a'); rect(94, 28, 292, 3, '#e8d8b0'); rect(94, 192, 292, 4, '#b8a272'); g.globalAlpha = 1; const w = tw(N.n); text(240 - (w >> 1), 40, N.n, '#5c2430', false); rect(240 - (w >> 1), 51, w, 1, '#8a5a50');
  wrap(N.t, 262).slice(0, 11).forEach((l, i) => text(109, 62 + i * 11, l, '#33241c', false)); wideButton(W / 2 - 50, 203, 100, keyed('Put it away'), () => putAway(G), true, 21); party(G);
}

// ---------- the party and its talents
/** Where in a tree each talent stands. */
const COLS = [[34, 80], [17, 57, 97], [34, 80]], ROWS = [74, 110, 146];
/** Somebody who has not learned anything yet has only the first choices to look at. The rest of the tree has no use before that. */
export const beginner = m => !m.talents.length;
/** Which of the two trees of somebody with two classes is shown. A click on the name of the other class shows that one. */
const shows = {}, treeFor = m => { const P = partsOf(m.cls); return P.includes(shows[m.id]) ? shows[m.id] : P[0]; };
/** Name, class and progress at the top of somebody's column. */
function topOf(m, x, w, h) {
  const prev = xpFor(m.cls, m.level), next = xpFor(m.cls, m.level + 1) ?? prev, k = next > prev ? Math.min(1, (m.xp - prev) / (next - prev)) : 1;
  panel(x, 34, w, h, m.points ? '#a88654' : '#5c4a46', '#15111d'); headOf(m.id, x + 4, 38, palOf(m.id), 17, 0); text(x + 30, 39, short(m.name, w - 33), OR); button(x, 34, w, 26, null, { who: m.id });
  if (!isPair(m.cls)) text(x + 30, 49, `${CLASSES[m.cls].name} ${m.level}`, DIM);
  else {
    let at = x + 27; right(x + w - 5, 49, m.level, DIM);
    for (const c of partsOf(m.cls)) { const n = CLASSES[c].name, v = tw(n), b = { x: at - 2, y: 47, w: v + 4, h: 11 }; text(at, 49, n, treeFor(m) === c ? GOLD : inBox(b) ? CR : '#8fb4ff'); button(b.x, b.y, b.w, b.h, () => { shows[m.id] = c; SFX.tick(); }, { who: m.id, tree: c }); at += v + 5; }
  }
  rect(x + 5, 58, w - 10, 2, '#2c263a'); rect(x + 5, 58, Math.round((w - 10) * k), 2, '#7a6ad0');
}
/** The first talents of one person as large cards with their descriptions. Everybody's fill the screen when nobody has learned anything yet. */
function firstTalents(G, m, x, w, tall) {
  const S = G.S, h = tall ? 78 : 52; topOf(m, x, w, tall ? 190 : 133);
  TREE[treeFor(m)][0].forEach((t, i) => {
    const T = TALENTS[t], y = (tall ? 63 : 61) + i * (h + (tall ? 2 : 0)), no = Saga.why(m, t), on = !no && inBox({ x: x + 3, y, w: w - 6, h }), L = wrap(named(T.d, m.name), w - 14).slice(0, 4), c = no ? DIM : OR;
    panel(x + 3, y, w - 6, h, on ? '#ffffff' : no ? '#4a4058' : GOLD, on ? '#4a281e' : '#221c2e');
    if (tall) { const N = wrap(T.n, w - 48); icon(T.icon || t, x + 7, y + 5, 2); N.forEach((l, j) => text(x + 40, y + (N.length > 1 ? 9 : 14) + j * 10, l, c)); }
    else { icon(T.icon || t, x + 4, y + 1); text(x + Math.min(20, w - 7 - tw(T.n)), y + 4, T.n, c); }
    L.forEach((l, j) => text(x + 7, y + (tall ? 35 + j * 10 : 15 + j * 9), l, no ? DIM : CR));
    if (!no) button(x + 3, y, w - 6, h, () => { if (G.act(q => Saga.learn(q, m.id, t))) SFX.heal(); held = m.id + t; }, { talent: { id: m.id, t } });
  });
}
function drawParty(G) {
  const S = G.S, tip = ui.tip?.talent, who = ui.tip?.who || ui.tip?.member, P = S.party.reduce((n, m) => n + m.points, 0); wash(); head(G, 'The party', P && S.party.some(m => isPair(m.cls)) ? `${P} talent point${P > 1 ? 's' : ''} to spend. ${touch ? 'Tap' : 'Click'} a class name in blue to see its talents as well.` : P ? `${P} talent point${P > 1 ? 's' : ''} to spend. Then ${touch ? 'tap' : 'click'} "Done" to go on.` : 'Every new level gives a talent point. Levels come from winning fights.');
  if (S.party.every(beginner)) {
    const n = S.party.length, w = Math.min(230, Math.floor((W - 10 + 3) / n) - 3), x0 = (W - n * (w + 3) + 3) >> 1;
    S.party.forEach((m, i) => firstTalents(G, m, x0 + i * (w + 3), w, true)); party(G); return;
  }
  const x1 = (W - S.party.length * 118 + 3) >> 1; S.party.forEach((m, c) => {
    const x0 = x1 + c * 118; if (beginner(m)) { firstTalents(G, m, x0, 115, false); return; } const T = TREE[treeFor(m)], on = t => m.talents.includes(t), at = {}; topOf(m, x0, 115, 133);
    T.forEach((r, j) => r.forEach((t, i) => { at[t] = [x0 + COLS[j][i], ROWS[j]]; }));
    for (const t of T.flat()) for (const q of before(t, m.cls)) { const [a, b] = at[q], [e, f] = at[t], s = Math.abs(e - a) + 12; for (let i = 0; i <= s; i++) rect(a + (e - a) * i / s, b + 12 + (f - b - 24) * i / s, 1, 1, on(q) && on(t) ? GOLD : on(q) ? '#b8a0d0' : '#4a4058'); } mid(x0 + 57, ROWS[2] - 3, 'or', DIM);
    for (const t of T.flat()) {
      const [x, y] = at[t], got = on(t), no = Saga.why(m, t), can = !no, h = tip?.t === t && tip.id === m.id; if (can && !h) rect(x - 13, y - 13, 27, 27, GOLD, .25 + .2 * Math.sin(ui.now / 260)); panel(x - 12, y - 12, 25, 25, h ? '#ffffff' : got ? GOLD : can ? '#d8b0ff' : '#4a4058', got ? '#5a3418' : can ? '#2e2440' : '#181420'); icon(TALENTS[t].icon || t, x - 6, y - 6);
      if (TALENTS[t].icon) { rect(x + 5, y - 9, 5, 5, '#14101d'); rect(x + 7, y - 9, 1, 5, GREEN); rect(x + 5, y - 7, 5, 1, GREEN); } if (!got && !can) rect(x - 10, y - 10, 21, 21, '#181420', .55); if (m.fresh.includes(t)) rect(x + 7, y + 7, 3, 3, GREEN);
      button(x - 13, y - 13, 27, 27, () => { const key = m.id + t; if (touch && held !== key) { held = key; SFX.tick(); return; } if (G.act(q => got ? Saga.unlearn(q, m.id, t) : Saga.learn(q, m.id, t))) (got ? SFX.tick : SFX.heal)(); held = key; }, { talent: { id: m.id, t } });
    }
  });
  panel(5, 169, 469, 55, '#5c4a46'); const m = who && Saga.member(S, who);
  if (tip) { const q = Saga.member(S, tip.id), T = TALENTS[tip.t], got = q.talents.includes(tip.t), no = Saga.why(q, tip.t), c = cost(tip.t, q.cls); text(14, 175, T.n, OR); right(466, 175, `${c} point${c > 1 ? 's' : ''}, ${q.name}`, DIM); wrap(named(T.d, q.name), 446).slice(0, 2).forEach((l, i) => text(14, 187 + i * 10, l)); text(14, 210, got ? q.fresh.includes(tip.t) ? `Learned. ${touch ? 'Tap' : 'Click'} to take it back. This is possible until the next fight is won.` : 'Learned' : no || `${touch ? 'Tap again' : 'Click'} to learn it`, got ? GOLD : no ? '#ff9a7a' : GREEN); }
  else if (m) { const F = Saga.full(m); text(14, 175, `${m.name}, ${RACES[m.race].name.toLowerCase()} ${CLASSES[m.cls].name.toLowerCase()}`, OR); right(466, 175, `Armour class ${F.ac}   Saves ${F.sv}%   Moves ${F.mv}`, DIM); text(14, 187, `${Saga.called(m, 'w')}, ${Saga.called(m, 'a')}`); right(466, 187, Object.entries(m.ab).map(([k, v]) => `${k[0].toUpperCase() + k.slice(1)} ${v}`).join('  '), DIM); m.finds.slice(0, 2).forEach((k, i) => text(14, 199 + i * 11, `${GEAR[k].slot ? `${GEAR[k].n} (${Saga.kindOf(m)})` : GEAR[k].n}: ${GEAR[k].d}`, GOLD)); if (!m.finds.length) text(14, 199, 'No finds yet', DIM); }
  else { text(14, 174, touch ? 'Tap a talent to read about it, and tap again to learn it.' : 'Point at a talent to read about it, and click to learn it.', DIM); text(14, 187, `Each costs 1 point. The bottom row costs 2, and only one ${S.party.some(m => isPair(m.cls)) ? 'in each class' : 'of those'} can be learned.`, DIM); text(14, 200, touch ? 'Tap a portrait below to see who somebody is and what they wear.' : 'Click a portrait below to see who somebody is and what they wear.', DIM); text(14, 213, GOALS(S), OR); }
  party(G);
}

const ALL = { intro: drawArrival, town: drawTown, walk: drawHalls, prep: drawPrep, skills: drawSkills, spells: drawSpells, reward: drawReward, lost: drawLost, done: drawDone, camp: drawCamp, lantern: drawLantern, note: drawNote, found: drawFound, lock: drawLock, talk: G => G.S.talk ? drawTalk(G, { ...talkOf(G.S.talk.id), id: G.S.talk.id }, () => !G.S.depth && drawBehind(G.S, G.S.talk.id)) : G.go(G.S.depth ? 'walk' : 'town') };
export function drawSaga(G, dt) {
  if (G.making) { (telling() ? drawOpening : drawCreate)(G); return; } const S = G.S; if (sheet.id) { if (Saga.member(S, sheet.id)) { drawCharacter(G); return; } sheet.id = null; } if (tree.open && !['lost', 'done', 'intro'].includes(S.stage)) { drawParty(G); return; }
  if (S.stage === 'walk') { walkOn(G, dt); if (G.S?.stage !== 'walk') return drawSaga(G, 0); } ALL[S.stage](G);
}
/** Keys outside a fight. Returns true if one was used. */
export function sagaKey(G, e, down) {
  if (G.making) return !!down && (telling() ? openingKey : createKey)(e); if (G.old || !G.S) return false; const S = G.S;
  if (S.stage === 'intro') return !!down && arrivalKey(G, e); if (tree.open || sheet.id) return false;
  if (S.stage === 'town') return !!down && !!townKey(G, e);
  if (S.stage === 'note' && down && uses(e)) { if (!e.repeat) putAway(G); return true; }
  if (S.stage === 'spells' && down && uses(e)) { if (!e.repeat) rise(G); return true; }
  if (S.stage === 'skills') return !!down && skillKey(G, e);
  if (S.stage === 'found' || S.stage === 'lock') return !!down && foundKey(G, e);
  // The last page is left out, because its button ends the game.
  if (S.stage === 'done' && down && uses(e) && page < endingPages(S).length) { if (!e.repeat) { SFX.tick(); page++; } return true; }
  if (S.stage === 'camp' && down) { if (uses(e)) { if (!e.repeat) rest(G); return true; } if (e.key === 'Escape') { onward(G); return true; } }
  if (S.stage === 'lantern' && down) { if (uses(e)) { if (!e.repeat) homeward(G); return true; } if (e.key === 'Escape') { onward(G); return true; } }
  if (S.stage === 'walk' && down && e.code === 'KeyR' && S.camps > 0) { if (!e.repeat) pitch(G); return true; }
  return S.stage === 'walk' ? walkKey(e, down) : S.stage === 'talk' && !!S.talk && talkKey(G, { ...talkOf(S.talk.id), id: S.talk.id }, e);
}
