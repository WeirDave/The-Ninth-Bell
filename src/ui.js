// Everything drawn in HTML: HUD, panels, dialogue, shops, title and character creation.
import { LIMITS, QUALITY } from './graphics.js';
import { itemIcon, portrait } from './icons.js';
import {
  RACES,
  CLASSES,
  SINGLE,
  ALIGN,
  castersOf,
  slotsOf,
  inGroup,
  xpAt,
  ABIL,
  ABIL_NAME,
  SAVE_NAME,
  rollFor,
  qualifies,
  makeCharacter,
  putOn,
  derive,
  xpNext,
  canUse,
  canLevel,
  spellChoices,
  nextSpells,
} from './rules.js';
import { mk, BASES, HEALS, displayName, isMagic, VENDORS, buyerOf, gemText } from './items.js';
import { SPELLS, CANTRIPS, CANTS, START_SPELLS, LEVELS, ORDER } from './data.js';
import { NPCS, QUESTS } from './story.js';
import { OPENING, ARRIVAL, goalOf } from './saga.js';
import { FINDS } from './finds.js';
import { MOST, jobOf, nameFor, trade } from './inn.js';
import { ROUND, SKILLS, skillsOf } from './combat.js';
import { SCENES } from './scenes.js';
import { SILENT } from './oddrooms.js';
import {
  STYLES,
  SWORN,
  THIEVING,
  POINTS,
  LEVEL_POINTS,
  about,
  mains,
  alts,
  stylesFor,
  suggest,
  outfit,
  addPoints,
  pointsAt,
} from './classes.js';
import { SPELL, SKILL, EFFECT, STAT, statOf, dice, feet, now, how, words, inRounds } from './tips.js';
import { Game } from './game.js';
import { flushFolder, folder, reconnect } from '../pixel/folder.js';
import { LOSSES } from './losses.js';
import { VERSION_NOW } from '../pixel/versions.js';
import { WEAPONS } from '../pixel/weapons.js';
import { whyHits } from '../pixel/party.js';
import { SAME, STRENGTH, adopt } from './measure.js';
import { drawAbout } from './about.js';
import { drawHelpPage } from './helppage.js';
import { note } from '../pixel/playlog.js';
import { AUTO } from './orders.js';
import { METHODS, methodsOf, methodOf } from './methods.js';
import { lookOf } from './looks.js';
import { PAIRS, isA, isPair, partsOf } from '../pixel/classes.js';
import { MODES } from './turns.js';
import { Panels } from './panels.js';
import { TalentUI, TG } from './talentui.js';
import { News } from './news.js';
import { Access, press } from './access.js';
import { HELP } from './help.js';
import { ACTIONS, GROUPS, keyName, keysOf, mayUse, setKey } from './keys.js';
import { owed, laysOn, TALENTS } from './talents.js';
import { hunted } from './champions.js';
import { bountyNote } from './renown.js';
import { loreOf } from './learned.js';
import { DoorUI } from './doorui.js';
import { BattleUI, cond } from './battleui.js';
import { Small, sheet, sign, SIGNS, PLACES, board, apart, waymarks } from './map.js';
import { S, setVol, getVol, mute } from './audio.js';
import { canFill, fill, filled, filledAlready } from '../pixel/window.js';
import { clamp, curly, dist, rnd } from './util.js';
import { dieOf } from './die.js';
import { openOther, otherAt } from '../pixel/other.js';
import { IN_ORDER } from '../pixel/pace.js';
const $ = s => document.querySelector(s),
  esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** What a weapon does beside its damage. The fields are those of WEAPONS in pixel/weapons.js, and the weapons that came from there have them here too. */
const traits = w =>
  [
    w.plated && `Hits ${w.plated * 5}% more often against heavy armour`,
    w.bones && `${w.bones} more damage to skeletons`,
    w.crowded && `Hits ${-w.crowded * 5}% less often beside an enemy`,
    w.fells && `${w.fells}% of its hits knock the enemy down`,
    w.slows && 'Whoever is hit walks more slowly for a round',
    w.snares && `${w.snares}% of its hits hold the enemy where it stands for a round`,
    w.keen && `${w.keen}% of its hits do double damage`,
    w.holy && 'Its holy water burns the undead for three rounds',
  ].filter(Boolean);
/** What having two classes means, for whoever has not chosen which. */
const BOTH =
  'Somebody of two classes can do what both of them can, but needs half as much experience again for every level. The class with the lighter armour decides what they wear.';
/** Whether somebody of this class may have this alignment. */
const mayAlign = (cls, a) =>
  (!isA({ cls }, 'paladin') || a === 'Lawful Good') &&
  (!isA({ cls }, 'ranger') || a.endsWith('Good')) &&
  (!isA({ cls }, 'thief') || a !== 'Lawful Good');
const stop = s => (/[\w%)]$/.test(s) ? s + '.' : s);
const ck = ({ a, ab, need }) => `${ABIL_NAME[ab]} check by ${esc(a.name)}: ${need} or less on a d20`;
const el = (t, c, h) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (h !== undefined) e.innerHTML = h;
  return e;
};
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const rom = ['', 'I', 'II', 'III', 'IV', 'V'];
const I = {
  // small line icons, drawn to one weight
  m_head: 'M6 10a6 6 0 0 1 12 0c0 3-1 4-2 5v3H8v-3c-1-1-2-2-2-5zM9 10h1M14 10h1M11 18v3M13 18v3',
  m_swing: 'M19 4 9 14M7 12l5 5M9 15l-4 4M20 13c-1 4-4 7-8 7',
  m_stab: 'M3 12h13M16 8l5 4-5 4M7 8v8',
  m_lunge: 'M3 12h13M16 8l5 4-5 4M7 8v8',
  m_slice: 'M4 6c8 0 14 4 16 12M8 13c-2 2.500-2 5 0 5s2-2.500 0-5zM14 17c-1.500 2-1.500 4 0 4s1.500-2 0-4z',
  m_vitals: 'M12 20C5 15 4 11 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 2-1 6-8 11zM12 8v7M10 13l2 2 2-2',
  m_heavy: 'M12 3v10M7 9l5 5 5-5M4 20l4-3M20 20l-4-3M12 21v-3',
  m_trip: 'M8 3v8l5 3v5h5M3 18l7-3M3 18l1.500-3.500M3 18l3.500 1.500',
  m_shoot: 'M7 3c8 4 8 14 0 18M7 3v18M3 12h17M17 9l3 3-3 3',
  m_sling: 'M5 4c0 8 3 11 7 12M9 3c0 6 2 9 5 11M12.500 18a3.500 3.500 0 1 0 7 0 3.500 3.500 0 1 0-7 0z',
  m_throw: 'M4 20 17 7M13 5l7-1-1 7zM4 20l1-5M4 20l5-1',
  m_aim: 'M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0zM12 2v6M12 16v6M2 12h6M16 12h6',
  m_legs: 'M9 3v8l-2 9h4M15 3v8l1 9h4M3 15h18',
  m_spread: 'M12 21V4M9 7l3-3 3 3M10 21 4 8M3.500 12 4 8l3.500 2M14 21l6-13M16.500 10 20 8l.5 4',
  stealth: 'M4 13c3-6 13-6 16 0-3 5-13 5-16 0zM12 10.5v5M5 20 19 6',
  silent: 'M8 3c3 0 4 3 3.500 6L11 13H6.500C5 9 5 3 8 3zM6.500 16h4.500c0 5-4.500 5-4.500 0zM15 8c2 2 2 6 0 8M18 5c4 4 4 10 0 14',
  locks: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v3',
  traps: 'M3 17h18M4 17l2-7 3 5 3-8 3 8 3-5 2 7M12 20v1',
  track: 'M12 20c-4 0-5-2-3.500-4.500S11 12 12 12s2 1 3.500 3.500S16 20 12 20zM5 10v2M9.500 5v3M14.500 5v3M19 10v2',
  turn: 'M12 3v18M6 9h12M4 4l3 3M20 4l-3 3M3 14h2M19 14h2',
  layhands:
    'M7 12V6.5a1.5 1.5 0 0 1 3 0V11M10 11V4.5a1.5 1.5 0 0 1 3 0V11M13 11V6a1.5 1.5 0 0 1 3 0v7M7 12l-2-2c-1.500-.8-2.500.6-1.700 1.700L8 19c1 1.500 2.500 2 4.500 2 3 0 4.500-2 4.500-5v-6',
  knock: 'M4 20 13 11M11 5l8 8M14 3l7 7-3 3-7-7zM3 15h3M9 20v-2',
  sweep: 'M4 17C6 7 15 4 21 7M4 17l1-5M4 17l5-1M12 14l8 5',
  bag: 'M6 8h12l1.500 12h-15zM9 8V6a3 3 0 0 1 6 0v2',
  book: 'M4 5c3-1.500 6-1 8 1 2-2 5-2.500 8-1v14c-3-1.500-6-1-8 1-2-2-5-2.500-8-1zM12 6v14',
  tree: 'M12 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM5 17a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM19 17a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM12 7v5M12 12c-5 0-7 1-7 5M12 12c5 0 7 1 7 5',
  map: 'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14',
  quill: 'M5 19 16 8M19 3c-7 1-11 5-12 11l3 0c5-1 8-4 9-11zM5 21h9',
  camp: 'M12 4 3 20h18zM12 11l-3 9h6z',
  gear: 'M4 7h16M4 12h16M4 17h16',
};
const ico = k =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${I[k]}"/></svg>`;
const SP = {
  // spell glyphs
  ember: 'M12 21a6 6 0 0 1-6-6c0-4 4-5 4-10 4 2 3 5 5 7 1-1 1-2 1-3 2 2 3 4 3 6a6 6 0 0 1-7 6zM12 21c-2-2-1-4 1-6',
  rime: 'M12 2v20M3.500 7l17 10M20.500 7l-17 10M9.500 4 12 6.500 14.500 4M9.500 20l2.500-2.500 2.500 2.500',
  shove: 'M3 8v8M7 6v12M11 12h9M16 7l5 5-5 5',
  glimmer: 'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM5 21c0-5 3-7 7-7s7 2 7 7M3 6l1.500 1.500M21 6l-1.500 1.500M3 13h2M19 13h2',
  holyLight: 'M12 2v13M7 6l5 9 5-9M4 21h16M8 18h8',
  mend: 'M12 7v10M7 12h10M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z',
  knell: 'M12 3c4 0 5 4 5 8 0 3 1 4 2 6H5c1-2 2-3 2-6 0-4 1-8 5-8zM10 20a2 2 0 0 0 4 0M2 8c0-2 1-4 2-5M22 8c0-2-1-4-2-5',
  guidance: 'M12 2l3 6 6 1-4.500 4.500 1 6.500-5.500-3-5.500 3 1-6.500L3 9l6-1z',
  shelter: 'M12 3l7 3c0 7-2 12-7 15-5-3-7-8-7-15zM12 8v7M9 11h6',
  spark: 'M13 2 5 13h6l-2 9 9-12h-6z',
  dazzle: 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  magicMissile: 'M3 6l9 3M4 12h13M3 18l9-3M14 8l5 4-5 4',
  sleep: 'M17 14A7 7 0 1 1 10 5a6 6 0 0 0 7 9zM16 4h4l-4 4h4',
  burningHands: 'M4 20c2-6 3-9 9-16-1 5 4 6 4 11a5 5 0 0 1-9 2M12 20c-1-3 0-5 2-6',
  shield: 'M12 3l7 3c0 7-2 12-7 15-5-3-7-8-7-15z',
  chromaticOrb: 'M14 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM11.500 8a3.500 3.500 0 0 1 3-1.500M8 14l-5 6M10.500 16.500 8 20M6 11l-3 3',
  charmPerson:
    'M12 20C5 15 3 11 5 7.500 7 4.500 11 5.500 12 8c1-2.500 5-3.500 7-.5 2 3.500 0 7.500-7 12.500zM8.500 11l2.500 2.500 4.500-4.500',
  grease: 'M12 3c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8zM3 19c3-2 6-2 9 0s6 2 9 0',
  chillTouch:
    'M7 21v-6l-3-4 1.500-1L8 12V4.500a1.200 1.200 0 0 1 2.400 0V10M10.400 10V3.500a1.200 1.200 0 0 1 2.400 0V10M12.800 10V4.500a1.200 1.200 0 0 1 2.400 0V14c0 3-1 4-1 7M19 3v4M17 5h4M20 11v3M18.500 12.500h3',
  mirrorImage: 'M9 7a2 2 0 1 1 0-.1M5 20c0-6 1-9 4-9s4 3 4 9M15 7a2 2 0 1 0 1-3M16 11c3 0 4 4 4 9',
  web: 'M12 3v18M3 12h18M6 6l12 12M18 6 6 18M12 7l-4 1.500L7 12l1 4 4 1 4-1 1-4-1-3.500z',
  acidArrow: 'M4 20 17 7M13 5h6v6M7 12c-1 2-3 3-3 4M12 17c-1 2-1 3-1 4',
  invisibility: 'M3 12c4-6 14-6 18 0-4 6-14 6-18 0zM12 12h.01',
  fireball: 'M12 21a6 6 0 0 1-6-6c0-5 5-6 5-12 5 3 7 8 7 12a6 6 0 0 1-6 6zM12 21c-2-2-1-4 1-6',
  lightningBolt: 'M13 2 5 14h6l-2 8 9-13h-6z',
  haste: 'M5 5l7 7-7 7M12 5l7 7-7 7',
  slow: 'M7 3h10M7 21h10M8 3c0 5 8 7 8 9s-8 4-8 9M16 3c0 5-8 7-8 9s8 4 8 9',
  iceStorm: 'M12 2v20M4 7l16 10M20 7 4 17M9 4l3 2 3-2M9 20l3-2 3 2',
  stoneskin: 'M5 9l4-5h7l4 6-2 8-6 3-6-3zM9 4l2 7 9-1M11 11l1 10',
  coneOfCold: 'M4 12 20 4v16zM12 8.500v7M16 6.500v11',
  cureLight: 'M12 6v12M6 12h12',
  cureSerious: 'M12 5v14M5 12h14M4 4l2 2M20 4l-2 2',
  cureCritical: 'M12 4v16M4 12h16M5 5l2 2M19 5l-2 2M5 19l2-2M19 19l-2-2',
  bless: 'M12 21V9M12 9c-4 0-6-2-6-6 4 0 6 2 6 6zM12 9c4 0 6-2 6-6-4 0-6 2-6 6zM7 21h10',
  protectionEvil: 'M12 12m-8 0a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 7v10M8.500 10h7',
  command: 'M5 9v6h4l6 5V4L9 9zM18 9c1.500 2 1.500 4 0 6',
  holdPerson: 'M12 5m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M12 8v7l-3 6M12 15l3 6M4 11h16M4 15h16',
  spiritualHammer: 'M12 9v12M6 4h12v5H6z',
  aid: 'M12 20C5 15 3 11 5 7.500 7 4.500 11 5.500 12 8c1-2.500 5-3.500 7-.5 2 3.500 0 7.500-7 12.500z',
  prayer: 'M12 3c-2 4-5 8-5 13l5 5 5-5c0-5-3-9-5-13zM12 3v18',
  cureDisease: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8',
  freeAction: 'M8 8a4 4 0 1 0 0 8M16 8a4 4 0 1 1 0 8M10 12h1M13 12h1M12 4v3M12 17v3',
  flameStrike: 'M12 2v12M8 3v7M16 3v7M12 22c-4 0-6-2-6-4 2 0 3-1 3-3 2 1 3 2 3 3 0-1 1-2 3-3 0 2 1 3 3 3 0 2-2 4-6 4z',
};
const glyph = (k, c) =>
  `<svg class="gly" style="color:${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${SP[k] || I[k] || TG[k]}"/></svg>`;
const BUFF = Object.fromEntries(Object.entries(EFFECT).map(([k, v]) => [k, v[0]]));

export const NONE = {};
/** The mark on a choice that suits somebody who plays for the first time. */
const REC = '<i class="rec">Recommended</i>';
const HAIR = [
    ['#17120f', 'black'],
    ['#3a2618', 'dark brown'],
    ['#7a4a22', 'brown'],
    ['#b8863a', 'fair'],
    ['#a5a09a', 'grey'],
    ['#7a3a1c', 'red'],
  ],
  CLOTH = [
    ['#3e4a3a', 'green'],
    ['#24375f', 'blue'],
    ['#5a2a24', 'red'],
    ['#4a4238', 'brown'],
    ['#3a2f52', 'purple'],
    ['#26262a', 'black'],
    ['#b3aa98', 'pale'],
  ];
/** The average damage of one hit. */
/** The armour class of an ordinary enemy, for comparing weapons. */
const ORDINARY_AC = 6;
const avg = s => {
  const m = /(\d+)d(\d+)([+-]\d+)?/.exec(s.w.d) || [0, 0, 0, 0];
  return (m[1] * (+m[2] + 1)) / 2 + +(m[3] || 0) + s.dmg;
};
/** Attacks a round the way the rules write them, as 3/2 and not 1.5. */
const rate = n => (n % 1 ? `${n * 2}/2` : n);
export class UI {
  constructor() {
    this.root = $('#ui');
    this.panel = null;
    this.dirty = true;
    this.mapDirty = true;
    this.who = 0;
    this.lab = [];
    this.logs = [];
    this.k = 0;
    this.small = new Small();
    this.build();
    this.buildBattle();
    new ResizeObserver(() => this.layout()).observe($('#bottom'));
    addEventListener('resize', () => this.layout());
    document.addEventListener('mousemove', e => this.tipMove(e));
    document.addEventListener('keydown', e => this.onKey(e));
    document.addEventListener('focusin', e => this.onFocus(e));
    document.addEventListener('mousedown', () => {
      this.aboard = false;
    });
  }
  build() {
    this.root.innerHTML = `<canvas id="plan" aria-hidden="true"></canvas><div id="labels" aria-hidden="true"></div><div id="hud" hidden><div id="party" role="group" aria-label="The party"></div><div id="boss" hidden><b></b><i></i><div class="bar"><s></s></div><div class="tactic" hidden></div></div><div id="mini"><canvas width="420" height="420" role="button" tabindex="0" aria-label="Open the map"></canvas><span></span></div><div id="log" role="log" aria-label="Messages"></div>
      <div id="order" role="group" aria-label="Order of turns" hidden></div><div id="bottom"><button id="face"><img alt=""><b></b></button><div id="vital"><div class="whn"></div><div class="bar hp"><s></s><span class="hpn"></span></div><div id="xp"><s></s><span></span></div></div><div id="mid"><div id="cmd"></div><div id="bar"></div></div><nav id="nav" aria-label="Panels"></nav></div><div id="hold" role="status" hidden></div><div id="enemies"><div id="foes" hidden></div><div id="lore" hidden></div></div><div id="after" role="status"></div><div id="lesson" role="status" hidden></div></div><div id="cue" aria-hidden="true" hidden></div><div id="banner" role="status"></div><div id="toast" role="status"></div><div id="notice" role="status" hidden></div><div id="warn" role="alert"></div><div id="hint" role="status"></div><div id="say" role="status"></div><div id="modal"></div><div id="dialog" hidden></div><div id="intro" role="status"></div><div id="fade" role="status"></div><button id="speaker"></button><div id="tip" role="tooltip" hidden></div>`;
    $('#speaker').onclick = () => {
      this.g.opt.mute = !this.g.opt.mute;
      this.speaker();
      this.saveOpt();
      S.click();
    };
    const mc = $('#mini canvas');
    mc.onclick = () => {
      S.click();
      this.toggle('map');
    };
    mc._tip = () => `<b>Map</b> <kbd>${this.keyOf('map')}</kbd><p>Click to open the large map.</p>`;
    const nav = [
      ['bag', 'Inventory', 'inv', 'inv'],
      ['book', 'Spells and skills', 'spells', 'spells'],
      ['tree', 'Talents', 'talent', 'talent'],
      ['map', 'Map', 'map', 'map'],
      ['quill', 'Journal', 'journal', 'journal'],
      ['camp', 'Rest', 'rest', 'rest'],
      ['gear', 'Menu', 'Esc', 'menu'],
    ];
    for (const [i, n, k, p] of nav) {
      const b = el('button', '', ico(i));
      b.ariaLabel = n;
      b._tip = () =>
        `<b>${n}</b> <kbd>${k === 'Esc' ? k : this.keyOf(k)}</kbd>${p === 'rest' && this.g.unrested?.() ? `<p>Enemies are worth ${Math.round(this.g.unrested() * 100)}% more experience until the party rests.</p>` : ''}`;
      b.onclick = () => {
        S.click();
        p === 'rest' ? this.g.rest() : this.toggle(p);
      };
      $('#nav').append(b);
    }
  }
  // ---- panel plumbing ----
  /** The pointer while Space is held: 1 for an open hand, 2 for a closed one, 0 for the usual pointer. */
  grab(n) {
    document.body.classList.toggle('grab', n === 1);
    document.body.classList.toggle('grabbing', n === 2);
  }
  /** In place of the whole page: without this, a browser that has no 3D graphics shows nothing but black. */
  no3D() {
    document.body.replaceChildren(
      el(
        'div',
        'no3d',
        '<h1>The Ninth Bell</h1><p>The 3D version cannot be shown, because this browser has no 3D graphics (WebGL 2).</p><p>Turning on "graphics acceleration" or "hardware acceleration" in the settings of the browser often helps, and so does another browser. The pixel version of the game does not need it.</p>',
      ),
    );
  }
  modal() {
    return !!(this.panel || this.dlg || this.fading);
  }
  lock() {
    return !!(
      this.dlg ||
      this.fading ||
      ['death', 'level', 'ending', 'create', 'choose', 'title', 'intro', 'elsewhere', 'door', 'lock'].includes(this.panel)
    );
  }
  toggle(p) {
    if (this.panel === p) return this.closeAll();
    if (['inv', 'spells', 'talent'].includes(p)) this.who = Math.max(0, this.g.party.indexOf(this.g.lead));
    this.open(p);
  }
  open(p, arg) {
    if (this.panel === 'elsewhere') return;
    if (
      ![
        'title',
        'again',
        'create',
        'choose',
        'intro',
        'ending',
        'help',
        'settings',
        'keys',
        'saves',
        'folder',
        'newer',
        'aid',
        'about',
        'update',
        'guests',
      ].includes(p) &&
      !this.g.world
    )
      return;
    S.page();
    this.panel = p;
    this.arg = arg;
    if (p === 'shop') {
      this.who = Math.max(0, this.g.party.indexOf(this.g.lead));
      this.sh = {};
      this.g.sold = [];
    }
    this.sel = this.shown = this.sure = this.hear = this.tab = null;
    this.draw();
  }
  closeAll(force) {
    if (this.panel === 'elsewhere') return;
    if (!force && this.panel === 'intro' && this.g.playing) return this.storyOn();
    if (!force && ['death', 'level', 'ending', 'create', 'choose', 'title', 'intro'].includes(this.panel)) return;
    const back = !force && this.panel && (!this.g.world ? 'title' : this.g.over && this.panel === 'saves' ? 'death' : null);
    if (back) return this.open(back);
    const was = this.panel;
    this.panel = null;
    this.idf = null;
    this.dlg = null;
    this.hear = null;
    $('#dialog').hidden = true;
    $('#modal').innerHTML = '';
    $('#modal').className = '';
    $('#tip').hidden = true;
    this.dirty = true;
    this.handBack();
    this.leaveDoor(was);
  }
  draw() {
    const m = $('#modal'),
      was = this.leaving(m),
      sc = '.panel,.grid,.create,.goods',
      keep = this.shown === this.panel ? [...m.querySelectorAll(sc)].map(e => e.scrollTop) : [];
    this.shown = this.panel;
    m.className = 'on m-' + this.panel;
    m.innerHTML = '';
    this['p_' + this.panel]?.(m);
    this.gloss(m);
    m.querySelectorAll(sc).forEach((e, i) => {
      if (keep[i]) e.scrollTop = keep[i];
    });
    this.settle(m, was, this.panel === 'title');
    $('#tip').hidden = true;
  }
  frameP(m, title, cls = '') {
    const p = el('section', 'panel ' + cls),
      h = el('header', '', `<h2>${title}</h2>`),
      x = el('button', 'x', '×');
    x.ariaLabel = 'Close';
    x.onclick = () => this.closeAll();
    h.append(x);
    p.append(h);
    m.append(p);
    return p;
  }
  btn(t, f, c = '') {
    const b = el('button', 'btn ' + c, t);
    b.onclick = () => {
      S.click();
      f();
    };
    return b;
  }
  tipMove(e) {
    this.tipFor(e.target, e.clientX, e.clientY);
  }
  /** Explains what is at `n`, beside the place (x, y) of the screen. */
  tipFor(n, x, y) {
    const T = $('#tip');
    while (n && n !== document && !n._tip) n = n.parentNode;
    if (n && n._tip) {
      let h = n._tip();
      if (h && this.g.mode === 'turns' && this.g.playing) h = inRounds(h);
      if (!h) {
        T.hidden = true;
        return;
      }
      if (this.tipH !== h) {
        T.innerHTML = h;
        this.tipH = h;
      }
      T.hidden = false;
      const r = T.getBoundingClientRect(),
        z = this.g.opt?.text || 1;
      T.style.left = clamp(n._left ? n.getBoundingClientRect().left - r.width - 10 : x + 18, 6, innerWidth - r.width - 8) / z + 'px';
      T.style.top = clamp(y + 14, 6, innerHeight - r.height - 8) / z + 'px';
    } else T.hidden = true;
  }
  // ---- messages ----
  log(s, c) {
    note('says', { s: String(s) });
    const L = $('#log'),
      [m, d] = String(s).split('|'),
      e = el('p', c, esc(stop(m)) + (d ? ` <small>${esc(d)}</small>` : ''));
    L.append(e);
    while (L.children.length > 200) L.firstChild.remove();
    if (!(performance.now() - this.readT < 8000)) this.fitLog();
  }
  /** The mouse wheel over the log looks back through it. Returns false if the pointer is somewhere else. */
  scrollLog(e) {
    const L = $('#log'),
      b = L.getBoundingClientRect();
    if (
      (L.scrollHeight <= L.clientHeight && !L.classList.contains('open')) ||
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    )
      return false;
    if (!L.classList.contains('open')) {
      if (e.deltaY < 0) {
        L.classList.add('open');
        L.scrollTop = 1e6;
        this.readT = performance.now();
      }
      return true;
    }
    L.scrollTop += e.deltaY * 0.6;
    if (e.deltaY > 0 && L.scrollTop + L.clientHeight >= L.scrollHeight - 8) this.foldLog();
    else this.readT = performance.now();
    return true;
  }
  /** Back to the latest messages. */
  foldLog() {
    const L = $('#log');
    this.readT = 0;
    L.classList.remove('open');
    this.fitLog();
  }
  /** Makes the folded log exactly as tall as the latest messages that fit in it, so that none is cut in half. */
  fitLog() {
    const L = $('#log'),
      P = L.children,
      // In a small window, the party and what to do now reach down to where a long log would begin.
      room = (L.getBoundingClientRect().bottom - $('#party').getBoundingClientRect().bottom) / (+getComputedStyle(L).zoom || 1) - 22,
      max = Math.min(this.logMax || 150, room > 0 ? Math.max(40, room) : 150),
      end = L.lastChild;
    if (!end?.offsetHeight) return;
    let h = 0;
    for (let i = P.length - 1; i >= 0; i--) {
      const n = end.offsetTop + end.offsetHeight - P[i].offsetTop;
      if (h && n > max) break;
      h = n;
    }
    L.style.setProperty('--logh', h + 14 + 'px');
    L.scrollTop = 1e6;
  }
  /** Fits the panel at the bottom to the window, and puts the log beside it where there is room, or above it. */
  layout() {
    const B = $('#bottom'),
      L = $('#log'),
      D = document.documentElement.style;
    if (!B.offsetWidth) return;
    const was = this.fit || 1,
      z = e => +getComputedStyle(e).zoom || 1;
    const fit = Math.min(1, (innerWidth - 24) / (B.getBoundingClientRect().width / was));
    if (Math.abs(fit - was) > 0.004) {
      this.fit = fit;
      B.style.setProperty('--fit', fit);
    }
    const b = B.getBoundingClientRect(),
      deck = innerHeight - b.top,
      k = z(L),
      room = b.left - 28,
      beside = room >= 360 * k,
      set = (n, v) => L.style.setProperty(n, v / k + 'px');
    D.setProperty('--deck', deck + 'px');
    set('--logx', 14);
    set(
      '--logw',
      beside
        ? Math.min(room, 620 * k)
        : Math.max(340 * k, Math.min(480 * k, (innerWidth - Math.min(480, innerWidth * 0.6) * (this.g?.opt?.text || 1)) / 2 - 22)),
    );
    /* clear of the hints in the middle */ set('--logb', beside ? innerHeight - b.bottom : deck + 8);
    const E = $('#enemies'),
      e = E.getBoundingClientRect();
    E.style.maxHeight = b.right > e.left ? (b.top - 8 - e.top) / z(E) + 'px' : '';
    this.logMax = Math.min(170, (innerHeight * 0.2) / k);
    if (!L.classList.contains('open')) this.fitLog();
  }
  /** Shows a message for `least` seconds, or longer if there is more of it to read. Returns the seconds. */
  pop(t, least) {
    const s = Math.max(least, 3 + t.textContent.length * 0.07);
    t.style.setProperty('--d', s + 's');
    t.classList.remove('on');
    void t.offsetWidth;
    t.classList.add('on');
    return s;
  }
  /** Something a character has noticed, in the middle of the screen. They wait their turn, and time only passes while they can be read. */
  notice(a, text, quote = '') {
    (this.notes ||= []).push({ a, text, quote, t: Math.max(8, 4 + (text.length + quote.length) * 0.07) });
  }
  /** The line of the practice fight. */
  teach() {
    const e = $('#lesson'),
      s = this.g.lesson();
    if (e.textContent !== s) e.textContent = s;
    e.hidden = !s;
    document.body.classList.toggle('taught', !!this.g.drill);
  }
  noteTick(dt) {
    this.hintTick();
    const N = (this.notes ||= []),
      E = $('#notice'),
      g = this.g,
      n = N[0];
    if (n?.on && (n.t -= dt) <= 0) N.shift();
    const m = N[0];
    if (!m || g.inFight || this.modal() || $('#hud').hidden || (!m.on && performance.now() < (this.topT || 0))) {
      if (m?.on) m.on = false;
      E.hidden = true;
      return;
    }
    if (m.on) return;
    m.on = true;
    m.a.speech = { s: '!', mark: 1, t: m.t };
    E.innerHTML = `<img src="${portrait(m.a.ch)}" alt=""><div><small>${esc(m.a.name)} notices something</small><b>${esc(stop(m.text))}</b>${m.quote ? `<p>“${esc(m.quote)}”</p>` : ''}</div>`;
    E.hidden = false;
    E.onmousedown = e => {
      e.stopPropagation();
      N.shift();
      E.hidden = true;
      if (m.a.speech?.mark) m.a.speech = null;
    };
  }
  toast(a, b = '') {
    note('says', { s: b ? `${a}: ${b}` : String(a) });
    const t = $('#toast');
    t.innerHTML = `<b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ''}`;
    this.pop(t, 6);
    this.makeRoom();
  }
  /** A line in the middle of the screen stands below the account of a fight, if that is there as well. */
  makeRoom() {
    const on = performance.now() < (this.afterT || 0);
    $('#toast').style.top = on ? `${Math.round($('#after').getBoundingClientRect().bottom / (this.g.opt?.text || 1)) + 12}px` : '';
  }
  warn(s) {
    note('says', { s: String(s) });
    const t = $('#warn');
    t.textContent = stop(s);
    this.pop(t, 5);
  }
  /** One hint after another, because two often come within the same second. One that is needed `now` takes the place of the one on the screen. */
  hint(s, now = false) {
    const L = (this.hints ||= []);
    if (now) {
      // Nobody has read the last one yet if it has only just come.
      if (performance.now() - this.hintAt < 3000) L.unshift($('#hint').textContent);
      L.unshift(s);
      this.hintT = 0;
    } else L.push(s);
    this.hintTick();
  }
  hintTick() {
    if (!this.hints?.length || performance.now() < (this.hintT || 0) || this.modal() || this.g.vista > 0 || $('#hud').hidden) return;
    const t = $('#hint');
    t.textContent = this.hints.shift();
    this.hintAt = performance.now();
    this.hintT = this.hintAt + this.pop(t, 14) * 1000;
  }
  /** Clears the screen for the first view of the town. */
  vista(on) {
    document.body.classList.toggle('vista', on);
  }
  banner(a, b) {
    const t = $('#banner');
    t.innerHTML = `<h1>${esc(a)}</h1><p>${esc(b)}</p>`;
    this.notes = [];
    this.topT = performance.now() + this.pop(t, 7) * 1000;
  }
  hud(v) {
    $('#hud').hidden = !v;
    this.dirty = true;
  }
  hurt() {
    const h = $('#vital');
    h.classList.remove('hit');
    void h.offsetWidth;
    h.classList.add('hit');
  }
  boss(b) {
    this.bossA = b;
    $('#boss').hidden = !b;
    if (b) {
      $('#boss b').textContent = b.name;
      $('#boss i').textContent = b.M.title || '';
      $('#boss .tactic').hidden = true;
      this.turnEnd = 0;
      $('#boss .bar').innerHTML =
        '<s></s>' +
        this.g
          .stages(b)
          .map(p => `<em style="left:${p * 100}%"></em>`)
          .join('');
    }
  }
  /** Says that a boss has changed what it is doing, and what to do about it. `secs` are seconds of play, not counting pauses. */
  turn(what, hint, secs) {
    const e = $('#boss .tactic'),
      b = this.bossA;
    if (!b) return;
    const L = this.g.stages(b).length + 1;
    e.innerHTML = `<small>Stage ${Math.min(L, this.g.stageOf(b))} of ${L}</small><b>${esc(what)}</b><p>${esc(hint)}</p>`;
    e.hidden = false;
    e.style.animation = 'none';
    void e.offsetWidth;
    e.style.animation = '';
    this.turnEnd = this.g.turns ? Infinity : this.g.time + secs;
  }
  /** Covers the screen while `f` changes what is behind it, and until that can be drawn. A long wait shows the swinging bell, and `load` shows it at once. */
  fade(t, f, sub = '', load = false, fails = e => this.crash?.(e)) {
    const e = $('#fade');
    this.fading = true;
    e.innerHTML = `<div><h1>${esc(t)}</h1><p>${esc(sub)}</p>${$('#boot .wait').outerHTML}</div>`;
    e.classList.add('on');
    e.classList.toggle('load', load);
    this.progress(0, 0);
    setTimeout(async () => {
      try {
        f();
        await this.g.warm(undefined, undefined, this.firstSight());
      } catch (e) {
        console.error(e);
        fails(e);
      } finally {
        setTimeout(
          () => {
            e.classList.remove('on');
            this.fading = false;
          },
          sub && !load ? 1500 : 900,
        );
      }
    }, 600);
  }
  /** What the first picture of a level needs besides its shaders. The portraits and the pictures of items are drawn apart from it, with shaders of their own. One item makes theirs ready, or the first shop or pack to be opened would stand still for it. */
  firstSight() {
    const g = this.g;
    return g.world
      ? [...g.party.map(p => () => portrait(p.ch)), () => itemIcon({ base: 'dagger' }), () => g.tick(0), () => g.comp.render()]
      : [];
  }
  /** Moves the bar of the loading screen. Without `all` nothing can be counted yet. */
  progress(n, all) {
    for (const w of document.querySelectorAll('#boot .wait, #fade .wait')) {
      w.querySelector('.bar s').style.width = `${all ? (n / all) * 100 : 0}%`;
      w.querySelector('i').textContent = all ? `Preparing graphics: ${n} of ${all}` : 'Getting ready';
    }
  }
  /** Loads the game saved in `slot` behind the loading screen. */
  loading(slot) {
    const s = Game.peek(slot),
      fails = () => this.notLoaded(slot);
    this.fade(
      'Loading',
      () => {
        if (!this.g.playing) this.endTitle?.();
        if (!this.g.load(slot)) fails();
      },
      s ? `${s.name}, ${s.place}` : '',
      true,
      () => {
        this.g.playing = false;
        fails();
      },
    );
  }
  /** Says that a saved game cannot be loaded. Unless another one is being played, that is said on the title. */
  notLoaded(slot) {
    const why = `${Game.label(slot)} could not be loaded. It is still there, and "Load game" can save it to a file`;
    if (this.g.playing) {
      this.warn(why);
      return;
    }
    try {
      this.g.reset();
    } catch (e) {
      console.error(e);
    }
    this.closeAll(true);
    this.hud(false);
    this.startTitle?.();
    this.trouble = why;
    this.open('title');
  }
  // ---- per frame ----
  frame(dt) {
    const g = this.g;
    if ((this.k += dt) > 0.1 || this.dirty) {
      this.k = 0;
      if (this.dirty) {
        this.dirty = false;
        this.bars();
        if (['inv', 'spells', 'shop'].includes(this.panel)) this.draw();
      }
      this.refresh();
      this.mini();
      this.teach();
    }
    this.noteTick(dt);
    if ($('#log').classList.contains('open') && performance.now() - this.readT > 8000) this.foldLog();
    this.labels();
    this.plan();
    const h = g.hover,
      c = $('#view');
    c.style.cursor = this.modal() ? 'default' : h?.foe ? 'crosshair' : h ? 'pointer' : 'default';
  }
  bars() {
    this.keeping($('#hud'), () => this.buildBars());
  }
  buildBars() {
    const g = this.g,
      P = $('#party');
    this.cmd();
    this.faceIt();
    P.innerHTML = '';
    g.party.forEach((a, i) => {
      const b = el('div', 'pf' + (a.dead ? ' dead' : a.down ? ' down' : ''));
      b.innerHTML = `<span class="pic"><img src="${portrait(a.ch)}" alt="">${g.party.length > 1 ? `<kbd>${this.keyOf('hero' + (i + 1))}</kbd>` : ''}</span><div><b>${esc(a.name)}</b><small>${CLASSES[a.ch.cls].name} ${a.ch.level}</small><div class="bar hp"><s style="width:${clamp(a.hp / a.maxhp, 0, 1) * 100}%"></s></div><i class="ord"></i><em></em></div><button class="hit"></button>`;
      b.onclick = () => {
        const n = performance.now(),
          again = this.pfAt?.i === i && n - this.pfAt.n < 350;
        this.pfAt = { i, n };
        if (again) {
          this.who = i;
          return this.open('inv');
        }
        S.click();
        if (a.dead) return;
        g.select(a);
      };
      b._tip = () => {
        const l = Object.keys(a.buffs)
          .filter(k => BUFF[k])
          .map(
            k =>
              `<b>${BUFF[k]}</b>${a.buffs[k].t < 900 ? ` <i>${g.turns ? `${Math.ceil(a.buffs[k].t / ROUND)} rounds` : `${Math.ceil(a.buffs[k].t)} s`}</i>` : ''}<br>${EFFECT[k][1]}`,
          );
        if (a.ch.drained) l.push(`Drained ${a.ch.drained} level${a.ch.drained > 1 ? 's' : ''}`);
        return `<b>${esc(a.name)}</b><p>${Math.max(a.hp, -9) | 0} of ${a.maxhp} hit points. Armour class ${a.st.ac}, hit number ${a.st.thac0 - a.st.hit}.</p>${l.map(q => `<p class="ef">${q}</p>`).join('')}${words('armour class hit number')}<p class="sub">Click to command, or double-click to open the inventory. <kbd>${this.keyOf('hero' + (i + 1))}</kbd></p>`;
      };
      if (i === 0 && canLevel(a.ch)) {
        const c = el('button', 'crest lv', 'Level up');
        c._tip = () => '<b>Level up</b><p>You have enough experience to become stronger. Click here to do it now.</p>';
        c.onclick = e => {
          e.stopPropagation();
          this.open('level', g.levelHero());
        };
        b.append(c);
      } else if (i === 0 && a.ch.owe > 0 && spellChoices(SPELLS, a.ch.known, slotsOf(a.st, 'mage').length).length) {
        const c = el('button', 'crest', 'Choose a spell');
        c._tip = () => '<b>Choose a spell</b><p>You may add one new spell to your spellbook. Click here to see them.</p>';
        c.onclick = e => {
          e.stopPropagation();
          this.open('spell');
        };
        b.append(c);
      } else if (owed(a.ch) > 0) {
        const c = el('button', 'crest tl', 'Talent');
        c._tip = () =>
          `<b>Choose a talent</b><p>${esc(a.name)} has ${owed(a.ch) === 1 ? 'a talent point' : 'talent points'} to spend. Click here to see what there is.</p>`;
        c.onclick = e => {
          e.stopPropagation();
          this.open('talent', a);
        };
        b.append(c);
      }
      P.append(b);
    });
    const purse = el('div', 'purse');
    purse._tip = () => '<b>Gold</b><p>The whole party shares it. Spend it with the merchants in Vessen.</p>';
    P.append(purse);
    const goal = el('button', 'goal');
    goal.hidden = true;
    goal._tip = () => `<b>What to do now</b><p>Click to open the journal.</p><kbd>${this.keyOf('journal')}</kbd>`;
    goal.onclick = () => this.open('journal');
    P.append(goal);
    const B = $('#bar'),
      rmv = '<p class="ft2">Click the × or right-click to take this off the bar.</p>';
    B.innerHTML = '';
    this.arms(B);
    const G = el('div', 'grp', '<small>Skills and spells</small>');
    B.append(G);
    const slots = Math.min(9, Math.max(5, ...g.party.map(a => a.ch.bar?.length || 0), g.bar.length));
    /* as many for everyone, so that the panel keeps its size when somebody else is chosen */ for (let i = 0; i < slots; i++) {
      const s = g.bar[i],
        e = el('button', 'slot act');
      e.ariaLabel = s ? SPELLS[s.id]?.n || SKILLS[s.id]?.n || s.id : 'Empty slot';
      e.innerHTML = `<kbd>${this.keyOf(`slot${i + 1}`)}</kbd>`;
      if (s) {
        if (s.t === 'spell') {
          const n = g.casts(g.lead, s.id),
            can = n === Infinity;
          e.innerHTML +=
            glyph(s.id, SPELLS[s.id].col) + `<u${can ? ' class="inf"' : ''}>${can ? '∞' : n}</u>${can ? '<div class="cd"></div>' : ''}`;
          if (!n) e.classList.add('off');
          e._tip = () =>
            this.spellTip(
              s.id,
              can
                ? ''
                : g.hushed(g.lead)
                  ? SILENT
                  : n
                    ? `You can cast it ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`} before you rest`
                    : 'You have none left. Choose spells in the spellbook, and then rest',
              g.lead,
              this.keyOf(`slot${i + 1}`),
            ) + rmv;
        } else if (s.t === 'skill') {
          e.innerHTML += glyph(s.id, '#d8c08a') + '<div class="cd"></div>';
          e._tip = () => this.skillTip(s.id, '', this.keyOf(`slot${i + 1}`)) + rmv;
        }
      } else e._tip = () => '<b>Empty slot</b><p>Open "Spells and skills" to put a spell or a skill here.</p>';
      e.onclick = () => {
        if (s) {
          const was = g.ready;
          g.ready = s;
          this.dirty = true;
          S.click();
          if (g.turns) {
            const again = was === s && g.aim === 'use';
            g.aim = null;
            if (g.mover !== g.lead) return;
            if (!g.needsTarget(s)) g.useReady();
            else if (!again) g.aim = 'use';
            return;
          }
          if (s.t === 'skill' && !g.needsTarget(s)) g.orderSkill(g.lead, s.id, {});
        }
      };
      const off = () => {
        if (!s) return;
        g.setBar(g.lead, s, false);
        $('#tip').hidden = true;
        S.click();
      };
      e.oncontextmenu = off;
      if (s) {
        const x = el('i', 'rm', '×');
        x.ariaHidden = 'true';
        e.onkeydown = q => {
          if (q.key === 'Delete') off();
        };
        x.onclick = q => {
          q.stopPropagation();
          off();
        };
        e.append(x);
      }
      G.append(e);
    }
    const n = g.pack.filter(i => ['heal', 'xheal'].includes(i.sub)).reduce((s, i) => s + i.qty, 0),
      q = el(
        'button',
        'slot potion' + (n ? '' : ' off'),
        `<kbd>${this.keyOf('quaff')}</kbd><img src="${itemIcon({ base: 'potion', sub: 'heal' })}" alt=""><u>${n}</u>`,
      );
    q.ariaLabel = 'Healing potion';
    q.onclick = () => g.quaff();
    q._tip = () =>
      `<b>Healing potion</b><p>The chosen character drinks a potion and gets hit points back. The one that best suits the wound is used.</p><p><i>How:</i> Press ${this.keyOf('quaff')}, or click here. You have ${n}.</p><p><i>When:</i> Drink before you fall, because somebody who is down cannot drink. You can buy more from Brother Anselm in Vessen.</p>`;
    B.append(q);
  }
  /** The two sets of weapons at the left end of the bar: the one in hand, and the one in reserve. */
  arms(B) {
    const g = this.g,
      a = g.lead;
    if (!a) return;
    for (const [k, set] of [
      ['now', a.ch.equip],
      ['alt', a.ch.alt || {}],
    ]) {
      const w = set.main,
        o = set.off,
        now = k === 'now',
        e = el(
          'button',
          'slot arm ' + k,
          (w ? `<img src="${itemIcon(w)}" alt="">` : '<span>Bare hands</span>') +
            (o ? `<img class="two" src="${itemIcon(o)}" alt="">` : '') +
            (now ? '' : `<kbd>${this.keyOf('swap')}</kbd>`),
        );
      const nm = [w && displayName(w), o && displayName(o)].filter(Boolean).join(' and ') || 'Bare hands';
      e.ariaLabel = (now ? 'In hand: ' : 'In reserve: ') + nm;
      e._tip = () =>
        `<b>${esc(nm)}</b><p class="sub">${now ? 'In hand' : 'In reserve'}</p>` +
        (now
          ? `<p><i>How:</i> Click an enemy to ${w && BASES[w.base].range ? 'attack from a distance' : 'attack'}. Click here to open the inventory.</p>`
          : `<p><i>How:</i> Press ${this.keyOf('swap')}, or click here, to change to ${w ? 'this' : 'bare hands'}.</p><p>To put a different weapon here, open the inventory, hold Shift and click the weapon.</p>`);
      e.onclick = () => {
        if (now) {
          S.click();
          this.who = g.party.indexOf(a);
          this.toggle('inv');
        } else g.swap(a);
      };
      B.append(e);
    }
    const cur = methodOf(a.ch),
      L = methodsOf(a.ch),
      G = el('div', 'grp ways', `<small>Attack style <kbd>${this.keyOf('style')}</kbd></small>`);
    B.append(G);
    for (let i = 0; i < 3; i++) {
      const k = L[i],
        M = METHODS[k],
        e = el(
          'button',
          'slot how' + (k === cur ? ' on' : ''),
          k ? `${glyph('m_' + k, k === cur ? '#ffe3b0' : '#b9a98a')}<em>${M.n}</em>` : '',
        );
      if (!k) e.disabled = true;
      else {
        e.ariaLabel = `Attack style: ${M.n}`;
        e.setAttribute('aria-pressed', k === cur);
        e._tip = () =>
          `<b>${M.n}</b><p class="sub">Attack style${M.hit ? `. ${sg(M.hit)} to hit` : ''}${M.dmg ? `, ${sg(M.dmg)} damage` : ''}</p><p class="wh">${M.d}</p><p><i>When:</i> ${M.w}</p><p><i>How:</i> Click here to choose it, or press ${this.keyOf('style')} to change to the next one. This takes no action. It only decides how ${esc(a.name)} attacks, until you choose another.</p>`;
        e.onclick = () => g.setMethod(a, k);
      }
      G.append(e);
    }
  }
  /** The framed portrait in the middle of the bar: whoever is being commanded. */
  faceIt() {
    const a = this.g.lead,
      e = $('#face');
    if (!a) return;
    const u = portrait(a.ch),
      i = e.querySelector('img');
    if (i.src !== u) i.src = u;
    e.querySelector('b').textContent = a.ch.level;
    e.ariaLabel = `${a.name}: open the inventory`;
    $('#vital .whn').innerHTML = `<b>${esc(a.name)}</b> ${CLASSES[a.ch.cls].name}`;
    e._tip = () =>
      `<b>${esc(a.name)}</b><p>${CLASSES[a.ch.cls].name}, level ${a.ch.level}. You are commanding this character.</p><p>Click to open the inventory.</p>`;
    e.onclick = () => {
      S.click();
      this.who = this.g.party.indexOf(a);
      this.toggle('inv');
    };
  }
  refresh() {
    const g = this.g,
      h = g.lead;
    if (!h) return;
    const P = $('#party').children;
    g.party.forEach((a, i) => {
      const e = P[i];
      if (!e) {
        this.dirty = true;
        return;
      }
      const f = clamp(a.hp / a.maxhp, 0, 1);
      e.querySelector('s').style.width = f * 100 + '%';
      e.className = 'pf' + (a.dead ? ' dead' : a.down ? ' down' : f < 0.3 ? ' low' : '') + (a === h && g.party.length > 1 ? ' sel' : '');
      const od = e.querySelector('.ord'),
        ot = g.planText(a);
      if (od.textContent !== ot) od.textContent = ot;
      const q = e.querySelector('.hit'),
        say = `${a.name}, ${CLASSES[a.ch.cls].name}, level ${a.ch.level}, ${a.dead ? 'dead' : a.down ? 'down' : `${Math.max(0, a.hp) | 0} of ${a.maxhp} hit points`}`;
      if (q.ariaLabel !== say) q.ariaLabel = say;
      q.ariaPressed = a === h;
      od.classList.toggle('own', !a.order && !a.pend);
      const b = Object.keys(a.buffs)
        .filter(k => ['held', 'poison', 'ablaze', 'web', 'weak', 'slow', 'stealth', 'quiet', 'invis', 'haste'].includes(k))
        .map(k => BUFF[k]);
      if (a.ch.drained) b.push('Drained');
      e.querySelector('em').textContent = a.dead ? 'Dead' : a.down ? 'Down' : b.slice(0, 2).join(', ');
    });
    const pu = $('#party .purse'),
      gt = `${g.goldN.toLocaleString()} gold`;
    if (pu && pu.textContent !== gt) pu.textContent = gt;
    const go = $('#party .goal');
    if (go) {
      const s = g.inFight ? '' : goalOf(g);
      if (go.textContent !== s) {
        go.textContent = s;
        go.hidden = !s;
        if (!$('#log').classList.contains('open')) this.fitLog();
      }
    }
    this.foeList();
    this.cmd();
    this.strip();
    if (canLevel(g.hero.ch) !== !!$('.crest.lv')) this.dirty = true;
    $('#vital .hpn').innerHTML = `<b>${Math.max(0, h.hp) | 0}</b> / ${h.maxhp}`;
    $('#face').className = h.dead || h.down ? 'down' : h.hp < h.maxhp * 0.3 ? 'low' : '';
    $('#vital .hp s').style.width = clamp(h.hp / h.maxhp, 0, 1) * 100 + '%';
    const nx = xpNext(h.ch),
      pv = xpAt(h.ch);
    const up = h === g.hero && canLevel(h.ch),
      X = $('#xp'),
      xt = up
        ? `Ready for level ${h.ch.level + 1}`
        : nx === Infinity
          ? `Level ${h.ch.level}`
          : `Level ${h.ch.level}: ${h.ch.xp.toLocaleString()} of ${nx.toLocaleString()} experience`;
    X.firstChild.style.width = (nx === Infinity ? 1 : clamp((h.ch.xp - pv) / (nx - pv), 0, 1)) * 100 + '%';
    if (X.lastChild.textContent !== xt) X.lastChild.textContent = xt;
    X.classList.toggle('up', up);
    X.onclick = up ? () => this.open('level', g.levelHero()) : null;
    X._tip = () =>
      `<b>Experience</b><p>${up ? 'You have enough experience to become stronger. Click here to do it now.' : nx === Infinity ? 'There is nothing more to learn.' : `${esc(h.name)} needs ${(nx - h.ch.xp).toLocaleString()} more experience to reach level ${h.ch.level + 1}.`}</p>`;
    const tn = $('#boss .tactic');
    if (!tn.hidden && !(g.time < this.turnEnd)) tn.hidden = true;
    $('#vital')._tip = () => `<b>${h.hp | 0} of ${h.maxhp} hit points</b><p>${STAT['Hit points']}</p>`;
    const T = g.turns,
      spent = !!T && (g.mover !== h || !!T.acted);
    document.querySelectorAll('#bar .act').forEach((e, i) => {
      const s = g.bar[i];
      e.classList.toggle('ready', !!s && s === g.ready && (!T || g.aim === 'use'));
      e.classList.toggle('spent', !!s && spent);
    });
    g.bar.forEach((s, i) => {
      if (s?.t === 'spell' && !SPELLS[s.id].lvl) {
        const c = document.querySelectorAll('#bar .act')[i]?.querySelector('.cd');
        if (c) c.style.height = clamp((h[s.id + 'Cd'] || 0) / (ROUND * SPELLS[s.id].cool), 0, 1) * 100 + '%';
      }
      if (s?.t === 'skill') {
        const c = document.querySelectorAll('#bar .act')[i]?.querySelector('.cd');
        if (c) {
          const k =
            s.id === 'layhands'
              ? laysOn(h.ch)
                ? 0
                : 1
              : ['miracle', 'light'].includes(s.id)
                ? +!!h.ch.abilUsed[s.id]
                : clamp((h[s.id + 'Cd'] || 0) / (SKILLS[s.id].cd || 1), 0, 1);
          c.style.height = k * 100 + '%';
        }
        document
          .querySelectorAll('#bar .act')
          [i]?.classList.toggle('active', (s.id === 'stealth' && !!h.buffs.stealth) || (s.id === 'silent' && !!h.buffs.quiet));
      }
    });
    if (this.bossA) {
      if (this.bossA.dead) this.boss(null);
      else $('#boss s').style.width = (this.bossA.hp / this.bossA.maxhp) * 100 + '%';
    }
  }
  /** What there is to pick up nearby, for the row above the bar. */
  lootText() {
    const g = this.g,
      L = g.inFight || g.paused || this.modal() || g.lead?.order?.loot || !g.lead?.up ? [] : g.loot();
    if (!L.length) return '';
    const gold = L.reduce((s, i) => s + (i.gold || 0), 0),
      N = L.filter(i => i.item).map(i => displayName(i.item)),
      W = [...(gold ? [`${gold} gold`] : []), ...N.slice(0, 3), ...(N.length > 3 ? [`${N.length - 3} more`] : [])];
    return `<b>Pick up everything</b> <kbd>${this.keyOf('collect')}</kbd><span>${esc(W.join(', '))}</span>`;
  }
  labels() {
    const g = this.g,
      L = $('#labels'),
      W = g.world,
      out = [];
    if (!W || $('#hud').hidden) {
      L.innerHTML = '';
      this.lab = [];
      return;
    }
    const hv = g.hover,
      add = (o, x, y, z, t, c, sub) => {
        const p = g.proj(x, y, z);
        if (p.x > -50 && p.x < innerWidth + 50 && p.y > 0 && p.y < innerHeight) out.push({ o, x: p.x, y: p.y, t, c, sub });
      };
    for (const i of g.items)
      if (W.sees(i.x, i.z) && ((g.opt.labels && !g.fight) || g.keys.alt || hv === i))
        add(
          i,
          i.x,
          0.45,
          i.z,
          i.gold ? `${i.gold} gold` : displayName(i.item),
          'item ' + (i.gold ? 'coin' : this.ic(i.item)) + (hv === i ? ' hov' : ''),
        );
    if (!g.fight && !g.modal && W.map.id !== 'town')
      for (const [u] of g.uses
        .filter(u => u !== hv && u.label && !u.gone?.() && W.known[W.map.i(Math.floor(u.x), Math.floor(u.z))])
        .map(u => [u, dist(u, g.lead)])
        .filter(([, D]) => D < (g.keys.alt ? 14 : 3.6))
        .sort((a, b) => a[1] - b[1])
        .slice(0, g.keys.alt ? 20 : 3))
        add(u, u.x, (u.h || 0.8) + 0.3, u.z, u.label, 'near');
    // The names of the buildings hang over their doors. A building out of the picture has a signpost at the edge that points to it.
    const boards = [];
    if (W.map.id === 'town' && !g.fight && !this.dlg)
      for (const p of W.map.props)
        if (PLACES[p.k]) {
          const b = board(p);
          boards.push({ p, b, s: g.proj(b.x, b.y, b.z) });
        }
    if (boards.length) {
      const box = e => {
          const q = $(e)?.getBoundingClientRect();
          return q?.width ? q : null;
        },
        out_ = waymarks(
          boards,
          g.lead,
          innerWidth,
          innerHeight,
          ['#party', '#mini', '#bottom', '#log', '#speaker', ...(performance.now() < (this.topT || 0) ? ['#banner h1', '#banner p'] : [])]
            .map(box)
            .filter(Boolean),
          g.opt.text || 1,
        );
      for (const o of out_)
        out.push({
          o: o.p,
          x: o.x,
          y: o.y,
          t: PLACES[o.p.k],
          c: o.turn === undefined ? 'place' : 'place far',
          sub: o.turn === undefined ? '' : `<i style="transform:rotate(${o.turn}deg)"></i>`,
        });
    }
    for (const n of g.npcs)
      if (!(n.npc === 'ysolde' && !g.flag('founderDead') && hv !== n) && n.op > 0.4 && dist(n, g.lead) < 13)
        add(n, n.x, (n.sit === 2 ? 1.85 : n.sit ? 1.1 : n.rig.height) + 0.28, n.z, n.name, 'npc' + (n.mark ? ' mark' : ''));
    // Several people of one name often stand together. Where their names would lie on top of each other, one is enough: that of whoever is pointed at, or else the nearest.
    {
      const near = o => (o.o === hv ? -1 : dist(o.o, g.lead)),
        one = [];
      for (const o of out.filter(o => o.c.startsWith('npc')).sort((a, b) => near(a) - near(b)))
        if (
          one.some(
            q =>
              q.t === o.t &&
              Math.abs(q.x - o.x) < (o.t.length * 8.6 + 10) * (g.opt?.text || 1) &&
              Math.abs(q.y - o.y) < 42 * (g.opt?.text || 1),
          )
        )
          out.splice(out.indexOf(o), 1);
        else one.push(o);
    }
    if (hv && !hv.item && !hv.gold && !hv.npc) {
      if (hv.foe) {
        if (!g.fight?.foes.includes(hv))
          add(hv, hv.x, hv.rig.height + 0.3, hv.z, hv.shown, 'foe hov', `<small>${hv.alert ? cond(hv) : 'It has not noticed you'}</small>`);
      } else if (hv.label) add(hv, hv.x, (hv.h || 0.8) + 0.3, hv.z, hv.label, 'use');
      else if (hv.side === 'party') add(hv, hv.x, 2.1, hv.z, hv.down ? `${hv.name}: help up` : hv.name, 'npc');
    }
    for (const f of g.fight?.foes || [])
      if (!f.dead && W.sees(f.x, f.z))
        add(
          f,
          f.x,
          f.rig.height + 0.28,
          f.z,
          f.shown,
          'foe' + (f === hv ? ' hov' : ''),
          `<div class="bar"><s style="width:${clamp(f.hp / f.maxhp, 0, 1) * 100}%"></s></div>`,
        );
    {
      const fs = out.filter(o => o.c.startsWith('foe')).sort((a, b) => b.y - a.y);
      for (let i = 1; i < fs.length; i++)
        for (let j = 0; j < i; j++) if (Math.abs(fs[i].x - fs[j].x) < 96 && Math.abs(fs[i].y - fs[j].y) < 27) fs[i].y = fs[j].y - 27;
    }
    if (!g.fight)
      for (const a of g.party) if (a.speech) add(a, a.x, a.rig.height + 0.45, a.z, a.speech.s, 'speech' + (a.speech.mark ? ' mark' : ''));
    const its = out.filter(o => /^(item|near|use)/.test(o.c)).sort((a, b) => a.y - b.y);
    for (let i = 1; i < its.length; i++)
      for (let j = 0; j < i; j++) if (Math.abs(its[i].x - its[j].x) < 130 && Math.abs(its[i].y - its[j].y) < 31) its[i].y = its[j].y + 31;
    // In Vessen the people stand under the boards, so their names make room for those. In the halls they make room for each other.
    const tz = g.opt?.text || 1;
    if (boards.length || out.some(o => o.c.startsWith('npc')))
      apart(
        out
          .filter(o => (boards.length ? /^(place|npc|use|item|near|speech)/ : /^npc/).test(o.c))
          .sort((a, b) => /^place/.test(b.c) - /^place/.test(a.c))
          .map(o => {
            const c = o.c,
              far = c.includes('far'),
              wide = c.startsWith('place') ? (far ? 8.4 : 11) : c.startsWith('speech') ? 0 : 8.6,
              sp = c.startsWith('speech');
            return Object.assign(o, {
              fixed: c.startsWith('place'),
              w: (sp ? Math.min(310, String(o.t).length * 8.5 + 24) : String(o.t).length * wide + (c.startsWith('place') ? 50 : 10)) * tz,
              h: (sp ? Math.ceil(String(o.t).length / 34) * 25 + 24 : c.startsWith('place') ? 40 : c.includes('mark') ? 42 : 25) * tz,
            });
          }),
      );
    while (L.children.length < out.length) {
      const e = el('div');
      e.onmousedown = ev => {
        ev.stopPropagation();
        if (e._o && !this.modal()) {
          g.hover = e._o;
          g.click();
        }
      };
      L.append(e);
    }
    while (L.children.length > out.length) L.lastChild.remove();
    out.forEach((o, i) => {
      const e = L.children[i];
      e._o = o.o;
      if (e.className !== 'lb ' + o.c) e.className = 'lb ' + o.c;
      const h = esc(o.t) + (o.sub || '');
      if (e._h !== h) {
        e.innerHTML = h;
        e._h = h;
      }
      e.style.transform = `translate(${(o.x | 0) / tz}px,${(o.y | 0) / tz}px) translate(-50%,-100%)`;
    });
  }
  ic(i) {
    return i.quest ? 'quest' : !i.known ? 'unk' : i.uniq ? 'uniq' : isMagic(i) ? 'magic' : '';
  }
  // ---- map ----
  mini() {
    const g = this.g;
    if (!g.world || $('#hud').hidden) return;
    const d = this.mapDirty;
    this.mapDirty = false;
    this.small.draw($('#mini canvas'), g, d);
    $('#mini span').textContent = LEVELS[g.levelId].n;
  }
  p_map(m) {
    const g = this.g,
      p = this.frameP(m, LEVELS[g.levelId].n, 'mapp'),
      c = el('canvas'),
      tz = g.opt?.text || 1,
      k = Math.min(2, Math.max(1, devicePixelRatio || 1)) * tz,
      h = Math.max(320 / tz, innerHeight / tz - 230),
      w = Math.min(innerWidth / tz - 90, h * 1.5);
    c.role = 'img';
    c.ariaLabel = `Map: ${LEVELS[g.levelId].n}`;
    c.width = w * k;
    c.height = h * k;
    c.style.width = w + 'px';
    c.style.height = h + 'px';
    p.append(c);
    const on = sheet(c, g, k * Math.min(1.6, Math.max(1, (h * tz) / 620))),
      L = el('div', 'legend');
    L.style.maxWidth = w + 'px';
    for (const s in SIGNS)
      if (on.has(s)) {
        const e = el('span', '', SIGNS[s]),
          i = el('canvas');
        i.width = i.height = 48;
        sign(i.getContext('2d'), s, 24, 24, 1.9);
        e.prepend(i);
        L.append(e);
      }
    p.append(L);
  }
  // ---- inventory and character ----
  /** What would change for a character who put this on: the pieces it replaces, each number that moves, and a verdict. */
  change(a, it) {
    const { E, back } = putOn(a.ch, it),
      n = derive({ ...a.ch, equip: E }, a.buffs),
      c = a.st,
      rows = [],
      av = avg,
      th = s => s.thac0 - s.hit,
      add = (n_, from, to, low, f = x => x) => {
        if (from !== to) rows.push({ n: n_, from: f(from), to: f(to), good: low ? to < from : to > from });
      };
    add('Armour class', c.ac, n.ac, true);
    add('Hit number', th(c), th(n), true);
    add('Average hit', av(c), av(n), false, x => x.toFixed(1));
    add('Attacks a round', c.apr, n.apr, false, rate);
    if (av(c) !== av(n) && c.apr !== n.apr) add('Damage a round', av(c) * c.apr, av(n) * n.apr, false, x => x.toFixed(1));
    const hide = E => Object.values(E).reduce((t, i) => t + (i?.props?.stealth || 0), 0);
    let sk = 0,
      sl = 0;
    if (c.skills)
      for (const [k, q] of [
        ['ms', 'Move silently'],
        ['hs', 'Hide in shadows'],
        ['ol', 'Open locks'],
        ['ft', 'Find traps'],
      ]) {
        const x = c.skills[k] + (k === 'hs' ? hide(a.ch.equip) : 0),
          y = n.skills[k] + (k === 'hs' ? hide(E) : 0);
        if (y > x) sk = 1;
        if (y < x) sl = 1;
        add(q, x, y, false, v => v + '%');
      }
    // Against an ordinary enemy: most have an armour class of about 6. Against a better one, a light weapon would seem to be worth more than a heavy one.
    const pow = s => av(s) * s.apr * Math.min(0.95, Math.max(0.05, (21 - th(s) + ORDINARY_AC) / 20)),
      dA = c.ac - n.ac,
      dP = pow(n) - pow(c),
      // Hitting more often for less, or the other way round, is a matter of taste if it comes to nearly the same.
      even = Math.sign(th(n) - th(c)) * Math.sign(av(n) * n.apr - av(c) * c.apr) > 0 && Math.abs(dP) < pow(c) * 0.05,
      up = dA > 0 || even || dP > 0.01 || sk,
      dn = dA < 0 || even || dP < -0.01 || sl,
      // Whoever fights hand to hand does not want darts, however much damage they do, nor an archer a sword.
      far = !!E.main && !!a.ch.equip.main && !!BASES[E.main.base].range !== !!BASES[a.ch.equip.main.base].range;
    return { back, rows, v: far || (up && dn) ? 'mixed' : up ? 'better' : dn ? 'worse' : 'same' };
  }
  /** The damage of a weapon in a game with the numbers of the pixel version, and what else there is to know about it there. */
  pixArm(it) {
    const W = WEAPONS[SAME[it.base]],
      n = (W.dmg || 0) + ((it.known && it.plus) || 0),
      hit = (W.hit || 0) * 5;
    return [
      `${W.dice[0]}d${W.dice[1]}${n ? '+' + n : ''} damage${W.range ? ', shoots' : W.both ? ', two-handed' : ''}`,
      ...(hit ? [`Hits ${Math.abs(hit)}% ${hit > 0 ? 'more' : 'less'} often`] : []),
      ...(W.ac ? [`Enemies hit ${Math.abs(W.ac) * 5}% ${W.ac > 0 ? 'more' : 'less'} often`] : []),
      ...(W.cd ? ['Takes a round to load'] : []),
      ...traits(W),
    ];
  }
  itemTip(it, o = {}) {
    const B = BASES[it.base],
      a = this.g.party[this.who] || this.g.hero,
      L = [];
    const nm = displayName(it);
    if (B.t === 'weapon' && this.g.px) L.push(...this.pixArm(it));
    else if (B.t === 'weapon') {
      L.push(
        `${B.d}${it.known && it.plus ? '+' + it.plus : ''} damage${B.dl === B.d ? '' : `, ${B.dl} against large`}`,
        `Speed ${B.sf}. ${B.type === 'B' ? 'Blunt' : B.type === 'P' ? 'Piercing' : 'Slashing'}.${B.hands === 2 ? ' Two-handed.' : ''}${B.range ? ` ${B.rof === 1.5 ? 'Three shots every two rounds' : B.rof === 0.5 ? 'One shot every two rounds' : B.rof === 1 ? 'One shot a round' : B.rof + ' shots a round'}.` : ''}`,
        ...traits(B),
      );
    }
    if (B.t === 'armor' && this.g.px) it.known && it.plus && L.push(`Improves AC by ${it.plus}`);
    else if (B.t === 'armor') L.push(`Base AC ${B.ac}${it.known && it.plus ? `, improved by ${it.plus}` : ''}`);
    if (B.t === 'shield') L.push(`Improves AC by ${(this.g.px ? 0 : B.ac) + (it.known ? it.plus : 0)}`);
    if (B.t === 'helm' && B.metal && it.known && it.plus && this.g.px) L.push(`Improves AC by ${it.plus}`);
    if (B.t === 'helm' && !B.soft && !this.g.px) L.push('Turns critical hits against you into ordinary ones');
    if (it.known) {
      const p = it.props || {},
        T = {
          hit: v => `${sg(v)} to hit`,
          dmg: v => `${sg(v)} damage`,
          fire: v => `${v} fire damage`,
          cold: v => `${v} cold damage`,
          vsUndead: v => `${sg(v)} to hit and damage against undead`,
          silver: () => (this.g.px ? 'Silvered, which makes it worth more' : 'Silvered: harms wights, which iron cannot'),
          drain: v => `Returns ${v} hit point${v > 1 ? 's' : ''} with each hit`,
          save: v => `${sg(v)} on saving throws`,
          hp: v => `${sg(v)} hit points`,
          speed: v => `Move ${Math.round(v * 100)}% faster`,
          regen: () => 'Regenerates hit points',
          fireRes: () => 'Half damage from fire',
          slots: v => `${v} more spell of each level`,
          stealth: v => `${sg(v)}% to hide in shadows`,
          free: () => 'Immune to holds, webs and paralysis',
          turn: v => `Turns undead ${v} levels higher`,
          stun: () => 'A hit may stun the target',
          venom: () => 'Poisons the target',
          backstab: () => 'Backstab damage is multiplied one extra time',
          light: () => null,
          ac: v => `Improves AC by ${v}`,
          con: v => `${sg(v)} Constitution`,
          dex: v => `${sg(v)} Dexterity`,
          wis: v => `${sg(v)} Wisdom`,
          int: v => `${sg(v)} Intelligence`,
        };
      // The words of a find from the pixel version say all of this already.
      if (it.pix && it.desc) {
        /* nothing to add */
      } else if (!it.uniq || B.t === 'weapon' || B.t === 'armor' || B.t === 'shield' || B.t === 'helm')
        for (const k in p) {
          const s = T[k]?.(p[k]);
          if (s) L.push(`<span class="pr">${s}</span>`);
        }
    } else {
      const w = this.g.scholar();
      L.push(
        '<span class="bad">Unidentified</span>',
        `Nobody in the party recognises it.${w ? ` ${esc(w.name)} has the most lore, with ${loreOf(w)}.` : ''}`,
      );
    }
    let u = '';
    if (B.slot && !canUse(a.ch, it)) u = `<p class="bad">${esc(a.name)} cannot use this</p>`;
    let cmp = '';
    if (B.slot && !o.worn && !o.bare && canUse(a.ch, it) && it.known) {
      const D = this.change(a, it).rows;
      if (D.length)
        cmp = `<p class="cmp">${D.map(d => `${d.n} ${d.from} → <b class="${d.good ? 'up' : 'dn'}">${d.to}</b>`).join('<br>')}</p>`;
    }
    if (o.bare) u = '';
    const sp = B.t === 'scroll' && SPELL[it.sub],
      ds = B.t === 'gem' ? gemText(it) : it.desc && it.known ? dice(esc(this.worded(it))) : '';
    return `<b class="${this.ic(it)}">${esc(nm)}</b>${L.length ? `<p>${dice(L.join('<br>'))}</p>` : ''}${sp ? `<p class="wh">${sp[0]}</p>` : ''}${ds ? `<p class="fl">${ds}</p>` : ''}${u}${cmp}${o.bare ? '' : words(L.join(' ') + ' ' + ds, 2)}${o.bare ? '' : o.price !== undefined ? `<p class="gp">${o.price} gp</p>` : it.quest ? '' : `<p class="gp">${VENDORS[buyerOf(it)].n} pays the most: ${this.g.offer(it).toLocaleString()} gp</p>`}${o.foot ? `<p class="ft2">${o.foot}</p>` : ''}`;
  }
  cell(it, o = {}) {
    const e = el('button', 'cell ' + (it ? this.ic(it) : ''));
    e.ariaLabel = it ? displayName(it) : o.name || 'Empty';
    if (it) {
      e.innerHTML = `<img src="${itemIcon(it)}" alt="">${it.qty > 1 ? `<u>×${it.qty}</u>` : ''}`;
      const a = this.g.party[this.who];
      if (BASES[it.base].slot && a && !canUse(a.ch, it)) e.classList.add('no');
      e._tip = () => this.itemTip(it, o);
    } else {
      e.tabIndex = -1;
      if (o.name) {
        e.innerHTML = `<span>${o.name}</span>`;
        e.ariaLabel = `${o.name}: empty`;
      }
    }
    return e;
  }
  tabs(p) {
    const g = this.g;
    if (this.who >= g.party.length) this.who = 0;
    const t = el('div', 'tabs');
    g.party.forEach((a, i) => {
      const b = el('button', i === this.who ? 'on' : '', `<img src="${portrait(a.ch)}" alt="">${esc(a.name)}`);
      b.ariaPressed = i === this.who;
      b.onclick = () => {
        this.who = i;
        if (this.panel === 'spells' && a.up) g.select(a);
        S.click();
        this.draw();
      };
      t.append(b);
    });
    p.append(t);
    return g.party[this.who];
  }
  /** The figure with everything it wears around it. */
  doll(a, o) {
    const c = a.ch,
      E = c.equip,
      d = el('div', 'doll');
    d.style.backgroundImage = `url(${portrait(c, true)})`;
    for (const [k, n] of [
      ['helm', 'Head'],
      ['amulet', 'Neck'],
      ['cloak', 'Cloak'],
      ['armor', 'Armour'],
      ['gloves', 'Hands'],
      ['belt', 'Waist'],
      ['main', 'Weapon'],
      ['off', 'Off hand'],
      ['ring1', 'Ring'],
      ['ring2', 'Ring'],
      ['boots', 'Feet'],
      ['legs', 'Legs'],
    ]) {
      const e = this.cell(E[k], { name: n, worn: 1, foot: o.foot });
      e.classList.add('s-' + k);
      if (E[k]) e.onclick = () => o.on(k);
      d.append(e);
    }
    return d;
  }
  /** "Let go" beside the close button, and the question that it asks. It pays the fee back as the inn does. */
  letGo(p, a) {
    const g = this.g,
      ask = 'go:' + a.cid;
    // Another person, or a fight that has begun, takes the place of the question.
    const may = a.cid && !g.inFight && g.canPart(a);
    if (this.panel === 'inv' && (!may || this.sure !== ask)) this.sure = null;
    if (!may) return;
    const h = p.querySelector('header'),
      b = this.btn(
        'Let go',
        () => {
          this.sure = ask;
          this.draw();
        },
        'sm go',
      );
    b.disabled = this.sure === ask;
    h.append(b, h.querySelector('.x'));
    if (this.sure !== ask) return;
    const back = g.refundOf(a),
      n = esc(a.name),
      q = el(
        'div',
        'parting',
        `<p><b>Let ${n} go?</b> ${
          a.dead
            ? `${n} is carried back to Vessen, where Brother Anselm may be able to help.`
            : back
              ? `The whole fee of ${back} gold comes back.`
              : a.ch.hired
                ? `${n} will wait at the inn, and comes back for nothing.`
                : `${n} goes home to Vessen, and comes along again when asked.`
        } What ${n} wears goes along. The pack stays with the party.</p>`,
      );
    const no = () => {
      this.sure = null;
      this.draw();
    };
    q.append(
      this.btn(`Keep ${n}`, no, 'sm'),
      this.btn(
        'Yes, let go',
        () => {
          this.sure = null;
          this.who = 0;
          g.partWith(a);
          this.draw();
        },
        'sm',
      ),
    );
    p.append(q);
  }
  p_inv(m) {
    const g = this.g,
      p = this.frameP(m, 'Inventory', 'inv'),
      a = this.tabs(p),
      c = a.ch,
      s = a.st,
      E = c.equip;
    this.letGo(p, a);
    const body = el('div', 'cols');
    p.append(body);
    const doll = this.doll(a, { foot: 'Click to take off', on: k => (this.idf ? this.doId(E[k]) : g.unequip(a, k)) });
    const sw = this.btn(`Swap weapons <kbd>${this.keyOf('swap')}</kbd>`, () => g.swap(a), 'sm swap');
    sw._tip = () =>
      `<b>Second set</b><p>${c.alt.main ? esc(displayName(c.alt.main)) : 'Bare hands'}${c.alt.off ? ' and ' + esc(displayName(c.alt.off)) : ''}</p>`;
    doll.append(sw);
    body.append(doll);
    const st = el('div', 'stats');
    const ex = s.ab.str === 18 && s.ex && !c.measured ? `18/${s.ex === 100 ? '00' : String(s.ex).padStart(2, '0')}` : s.ab.str;
    const w = s.w;
    st.innerHTML = `<h3>${esc(c.name)}</h3><p class="sub">${RACES[c.race].name} ${CLASSES[c.cls].name}, level ${c.level}. ${c.align}</p><dl class="abil">${ABIL.map(k => `<dt>${ABIL_NAME[k]}</dt><dd class="${s.ab[k] > c.ab[k] ? 'up' : s.ab[k] < c.ab[k] ? 'dn' : ''}">${k === 'str' ? ex : s.ab[k]}</dd>`).join('')}</dl><div class="big"><div><b>${s.ac}</b>Armour class</div><div><b>${s.thac0 - s.hit}</b>Hit number</div><div><b>${a.hp | 0}<small>/${a.maxhp}</small></b>Hit points</div></div><dl><dt>${w.n}</dt><dd>${w.d}${s.dmg ? sg(s.dmg) : ''}</dd><dt>Attacks a round</dt><dd>${rate(s.apr)}${s.offhand ? ' +1' : ''}</dd>${SAVE_NAME.map((n, i) => `<dt>${n}</dt><dd>${s.saves[i]}</dd>`).join('')}${s.skills ? `<dt>Open locks</dt><dd>${s.skills.ol}%</dd><dt>Find and remove traps</dt><dd>${s.skills.ft}%</dd><dt>Move silently</dt><dd>${s.skills.ms}%</dd><dt>Hide in shadows</dt><dd>${s.skills.hs}%</dd>` : ''}<dt>Lore</dt><dd>${loreOf(a)}</dd><dt>Experience</dt><dd>${c.xp.toLocaleString()}</dd><dt>Next level</dt><dd>${xpNext(c) === Infinity ? 'None' : xpNext(c).toLocaleString()}</dd></dl>`;
    body.append(st);
    const bag = el('div', 'bag');
    bag.append(el('h3', '', `Pack <span class="gold">${g.goldN.toLocaleString()} gp</span>`));
    if (this.idf) bag.append(el('p', 'note', 'Choose an item to identify.'));
    const G = el('div', 'grid');
    for (let i = 0; i < Math.max(48, g.pack.length); i++) {
      const it = g.pack[i],
        B = it && BASES[it.base];
      const e = this.cell(it, {
        foot: it
          ? B.t === 'weapon'
            ? 'Click to equip this. Hold Shift and click to keep it in reserve. Right-click to drop it'
            : B.slot
              ? 'Click to equip this, or right-click to drop it'
              : B.t === 'scroll' && SPELLS[it.sub]?.cls === 'mage'
                ? 'Click to cast this, or right-click to copy it into a spellbook'
                : B.t === 'potion' || B.t === 'scroll'
                  ? 'Click to use this, or right-click to drop it'
                  : B.t === 'quest'
                    ? 'Click to look at it more closely'
                    : 'Right-click to drop'
          : '',
      });
      if (it) {
        e.onclick = q => {
          if (this.idf) return this.doId(it);
          if (B.t === 'weapon' && q.shiftKey) g.reserve(it, a);
          else if (B.slot && canUse(c, it) && g.twin(it, a)) g.warn(`${a.name} is already using one of these`);
          else if (B.slot) g.equip(it, a);
          else g.useItem(it, a);
        };
        e.oncontextmenu = () => {
          if (B.t === 'scroll' && SPELLS[it.sub]?.cls === 'mage' && isA(c, 'mage') && !c.known.includes(it.sub)) g.learn(it, a);
          else g.drop(it);
        };
      }
      G.append(e);
    }
    bag.append(G);
    body.append(bag);
  }
  doId(it) {
    if (it.known) {
      this.warn('You already know what that is');
      return;
    }
    const f = this.idf;
    this.idf = null;
    f(it);
    this.dirty = true;
    this.draw();
  }
  identify(f) {
    if (!this.g.unknowns()) {
      this.warn('Everything you carry is already identified');
      return;
    }
    this.idf = f;
    this.panel = 'inv';
    this.draw();
  }
  /** `a` is the caster, and `key` the spell's number on the bar. */
  spellTip(k, x = '', a = this.g.lead, key = 0) {
    const s = SPELLS[k],
      [what, best] = SPELL[k],
      lv = a?.st?.lv || 1,
      n = a?.ch?.cls && isA(a.ch, s.cls, s.cls === 'cleric' && 'paladin') ? now(k, lv, a.ch) : null,
      far =
        { enemy: 1, ground: 1, ally: 1 }[s.target] && s.range
          ? `Reaches ${feet(s.range)}${s.rad ? `, and covers a circle ${feet(s.rad * 2)} across` : ''}.`
          : s.target === 'dir'
            ? `Reaches ${feet(s.range)} from the caster.`
            : '',
      desc = dice(s.desc);
    return `<b style="color:${s.col}">${s.n}</b><p class="sub">${s.lvl ? `Level ${s.lvl} ${s.cls} spell` : `Cantrip${x === SILENT ? '' : '. You can cast it as often as you like'}`}${x ? '. ' + x : ''}${x === SILENT ? '.' : ''}</p><p class="wh">${what}</p>${n ? `<p class="nw">At level ${lv}: ${n}.</p>` : ''}<p><i>How:</i> ${how(s.target, key)} ${far}</p><p><i>When:</i> ${best}</p><p class="ru">${desc}</p>${
      n || !s.lvl
        ? (a?.ch?.talents || [])
            .filter(t => TALENTS[t].for?.includes(k))
            .map(t => `<p class="nw">${TALENTS[t].n}: ${TALENTS[t].d.replaceAll('{name}', esc(a.name))}</p>`)
            .join('')
        : ''
    }${words(s.desc)}`;
  }
  skillTip(k, x = '', key = 0) {
    const [what, best, aim] = SKILL[k],
      d = SKILLS[k];
    return `<b>${d.n}</b><p class="sub">Skill. ${d.lim ? d.lim : d.cd ? `You can use it again after ${d.cd} seconds` : 'You can use it once between rests'}${x ? '. ' + x : ''}</p><p class="wh">${what}</p><p><i>How:</i> ${how(aim, key)}</p><p><i>When:</i> ${best}</p><p class="ru">${dice(d.desc)}</p>${words(d.desc)}`;
  }
  /** Explains every number on a page that has an entry in STAT. */
  gloss(m) {
    for (const e of m.querySelectorAll('dt, .big > div')) {
      const big = e.tagName !== 'DT',
        n = (big ? e.lastChild.textContent : e.textContent).trim(),
        t = statOf(n, this.g.px);
      if (!t) continue;
      const f = () => `<b>${n}</b><p>${t}</p>`;
      e._tip = f;
      if (!big) {
        e.classList.add('q');
        if (e.nextElementSibling) e.nextElementSibling._tip = f;
      }
    }
  }
  /** The fighting style, the sworn enemy or the thief skills of a character, or a button to choose them. */
  training(p, a) {
    const c = a.ch,
      need = this.unset(c),
      L = [],
      tl = isA(c, 'thief') ? a.st.skills : null;
    if (c.style && !c.measured) L.push([STYLES[c.style].n, STYLES[c.style].d]);
    if (c.sworn) L.push([`Sworn enemy: ${SWORN[c.sworn].n}`, `You gain +4 to hit them. ${SWORN[c.sworn].d}`]);
    if (tl && c.pts) for (const [k, q] of Object.entries(THIEVING)) L.push([`${q.n}: ${tl[k]}%`, q.d]);
    if (!L.length && !need.length) return;
    p.append(el('h3', '', 'Training'));
    if (need.length) {
      const e = el(
        'div',
        'sp rb',
        `<div><b>${{ style: 'Fighting style', sworn: 'Sworn enemy', pts: 'Thief skills' }[need[0]]}${need.length > 1 ? ' and sworn enemy' : ''}</b><p>${esc(c.name)} has not chosen ${need.length > 1 ? 'these' : 'this'} yet. You can do it once, whenever you are not in a fight.</p></div>`,
      );
      e.append(this.btn('Choose', () => this.open('train', a), 'sm'));
      p.append(e);
    }
    if (L.length) {
      const G = el('div', 'skl cn');
      for (const [n, d_] of L) G.append(el('div', 'sp', `<div><b>${n}</b><p>${d_}</p></div>`));
      p.append(G);
    }
  }
  p_spells(m) {
    const g = this.g,
      p = this.frameP(m, 'Spells and skills', 'spells'),
      a = this.tabs(p),
      c = a.ch,
      slots = a.st.slots,
      bar = (c.bar ||= g.makeBar(a));
    const barBtn = o => {
      const on = bar.some(b => b.id === o.id),
        b = this.btn(
          on ? 'Remove from bar' : 'Add to bar',
          () => {
            if (!g.setBar(a, o, !on)) this.warn('All nine slots are full. Take something off the bar first');
          },
          'sm bb' + (on ? ' lit' : ''),
        );
      return b;
    };
    const sk = skillsOf(c);
    if (sk.length) {
      p.append(el('h3', '', 'Skills'));
      const L = el('div', 'skl');
      for (const k of sk) {
        const e = el('div', 'sp', `${glyph(k, '#d8c08a')}<div><b>${SKILLS[k].n}</b><p>${SKILL[k][0]} ${SKILLS[k].desc}</p></div>`);
        e._tip = () => this.skillTip(k);
        e.append(barBtn({ t: 'skill', id: k }));
        L.append(e);
      }
      p.append(L);
    }
    this.talentList(p, a);
    this.training(p, a);
    if (!slots.length) {
      if (!sk.length) p.append(el('p', 'note', 'This character has no spells.'));
      return;
    }
    p.append(
      el(
        'p',
        'note',
        'Use + and − to choose which spells to memorise, and how many of each. You must then rest before you can cast them. Casting a memorised spell uses it up, and resting brings it back. Point at any spell to read about it. The bar at the bottom of the screen has room for nine spells and skills.',
      ),
    );
    const casters = castersOf(c.cls);
    for (const kind of casters) {
      // Somebody who is half a cleric and half a mage has two of each, and exchanging one kind leaves the other as it is.
      const [have, others] = [g.cantrips(a).filter(k => SPELLS[k].cls === kind), g.cantrips(a).filter(k => SPELLS[k].cls !== kind)],
        ors = kind === 'cleric' ? 'orison' : 'cantrip';
      p.append(
        el(
          'h3',
          '',
          kind === 'cleric'
            ? `Orisons, which are a cleric's cantrips <span>${have.length} of 2</span>`
            : `Cantrips <span>${have.length} of 2</span>`,
        ),
        el('p', 'note', `You know two ${ors}s at a time, and they never run out. You can exchange them whenever you are not in a fight.`),
      );
      const L = el('div', 'skl cn');
      for (const k of CANTRIPS.filter(k => SPELLS[k].cls === kind).sort((x, y) => have.includes(y) - have.includes(x))) {
        const on = have.includes(k),
          e = el('div', 'sp' + (on ? ' got' : ' un'), `${glyph(k, SPELLS[k].col)}<div><b>${SPELLS[k].n}</b><p>${SPELL[k][0]}</p></div>`),
          q = el('div', 'two2');
        e._tip = () => this.spellTip(k, '', a);
        if (on) q.append(barBtn({ t: 'spell', id: k }));
        q.append(
          this.btn(
            on ? 'Forget' : 'Learn',
            () => {
              if (g.inFight) return this.warn(`You cannot change ${ors}s during a fight`);
              if (!on && have.length > 1) return this.warn(`You already know two. Click "Forget" on one of them first`);
              g.setCantrips(a, [...others, ...(on ? have.filter(q => q !== k) : [...have, k])]);
              this.draw();
            },
            'sm',
          ),
        );
        e.append(q);
        L.append(e);
      }
      p.append(L, el('h3', '', kind === 'cleric' && casters.length > 1 ? 'Memorised prayers' : 'Memorised spells'));
      if (kind === 'mage' && !c.chosen && START_SPELLS.mage.every(k => c.known.includes(k)))
        p.append(this.btn('Choose your first four spells again', () => this.open('rebook', a), 'sm rb'));
      const wrap = el('div', 'spw');
      p.append(wrap);
      slotsOf(a.st, kind).forEach((n, i) => {
        const ks = c.known.filter(k => SPELLS[k].lvl === i + 1 && SPELLS[k].cls === kind),
          used = ks.reduce((s, k) => s + (c.memo[k] || 0), 0);
        const col = el('div', 'spl', `<h3>Level ${rom[i + 1]} <span>${used} of ${n}</span></h3>`);
        if (!ks.length) col.append(el('p', 'note', 'No spells of this level are known yet.'));
        for (const k of ks) {
          const e = el(
            'div',
            'sp row',
            `${glyph(k, SPELLS[k].col)}<div><b>${SPELLS[k].n}</b><small>${SPELL[k][0]}</small><small class="rd">${c.ready[k] ? `Ready to cast ${c.ready[k] === 1 ? 'once' : c.ready[k] === 2 ? 'twice' : `${c.ready[k]} times`}` : 'None ready'}</small></div>`,
          );
          e._tip = () => this.spellTip(k, '', a);
          {
            const q = el('div', 'pm'),
              mn = this.btn(
                '−',
                () => {
                  if (c.memo[k] > 0) {
                    c.memo[k]--;
                    c.own = 1;
                    this.draw();
                  }
                },
                'sm',
              ),
              pl = this.btn(
                '+',
                () => {
                  if (used < n) {
                    c.memo[k] = (c.memo[k] || 0) + 1;
                    c.own = 1;
                    this.draw();
                  } else this.warn('No free slots at this level');
                },
                'sm',
              );
            mn.ariaLabel = `Memorise one fewer ${SPELLS[k].n}`;
            pl.ariaLabel = `Memorise one more ${SPELLS[k].n}`;
            q.append(mn, el('b', '', String(c.memo[k] || 0)), pl);
            e.append(q);
            e.append(barBtn({ t: 'spell', id: k }));
          }
          col.append(e);
        }
        wrap.append(col);
      });
    }
  }
  /** An open book. The writing runs in columns, one to a page, and turning a page slides along to the next pair. */
  p_journal(m) {
    const g = this.g,
      last = q => Math.max(...Object.keys(q.s).map(Number)),
      L = Object.entries(QUESTS)
        .filter(([k]) => g.q(k) > 0)
        .map(([k, q]) => ({ q, n: g.q(k), dn: g.q(k) >= last(q) })),
      D = [
        ...Object.entries(SCENES)
          .filter(([k, q]) => q.j[g.deed(k)])
          .map(([k, q]) => q.j[g.deed(k)]),
        ...Object.entries(FINDS)
          .filter(([k]) => g.settled(k))
          .map(([, q]) => q.j),
      ];
    const B = el(
        'section',
        'book',
        '<div class="paper"><i class="rib"></i><div class="clip"><div class="flow"></div></div><span class="no l"></span><span class="no r"></span></div>',
      ),
      P = B.firstChild,
      W = B.querySelector('.flow');
    B.ariaLabel = 'Journal';
    m.append(B);
    if (!L.length)
      W.append(
        el(
          'article',
          '',
          '<h3>The journal of ' +
            esc(g.hero.name) +
            '</h3><p>I have nothing to write about yet. I should speak to the reeve, who is standing by the well.</p>',
        ),
      );
    if (L.length) W.append(el('article', '', `<h3>What to do now</h3><p>${esc(goalOf(g))}</p>`));
    for (const { q, n, dn } of [...L.filter(x => !x.dn), ...L.filter(x => x.dn)])
      W.append(
        el(
          'article',
          dn ? 'done' : '',
          `<h3>${q.n}</h3>${Object.keys(q.s)
            .filter(i => i <= n)
            .map(i => `<p${i < n ? ' class="old"' : ''}>${q.s[i]}</p>`)
            .join('')}${dn ? '<p class="fin">Finished.</p>' : ''}`,
        ),
      );
    if (D.length) W.append(el('article', 'deeds', `<h3>What I have done</h3>${D.map(s => `<p>${s}</p>`).join('')}`));
    const R = g.repute();
    if (g.q('main') > 0)
      W.append(
        el(
          'article',
          'deeds',
          `<h3>My name in Vessen</h3><p>${g.px ? g.opinionOf() : `${g.regard()}: ${g.standing()} out of 20.`} ${g.favourText().replace('your', 'my').replace('of you', 'of us')}</p>${R.map(([n, s]) => `<p>${s} (${sg(n)})</p>`).join('') || '<p>Nobody here has a reason to think well or badly of me yet.</p>'}`,
        ),
      );
    const H = hunted(g.flags.champs),
      iron = g.flags.iron || 0;
    if (H.length)
      W.append(
        el(
          'article',
          'deeds',
          `<h3>Enemies with names</h3>${H.map((s, i) => `<p>${esc(s + (g.flags.ended && !g.flags.champs[i].dead ? '' : bountyNote(g.flags.champs[i])))}</p>`).join('')}${iron ? `<p>I am carrying ${iron === 1 ? 'one splinter' : `${iron} splinters`} of bell iron. Bastien Orr can use ${iron === 1 ? 'it' : 'them'} to improve what I am wearing.</p>` : ''}`,
        ),
      );
    const x = el('button', 'x', '×');
    x.ariaLabel = 'Close';
    x.onclick = () => this.closeAll();
    const back = el('button', 'turn l', '‹'),
      on = el('button', 'turn r', '›');
    back.ariaLabel = 'Previous page';
    on.ariaLabel = 'Next page';
    P.append(x, back, on);
    let at = 0;
    const pages = Math.max(1, Math.round((W.scrollWidth + parseFloat(getComputedStyle(W).columnGap)) / (P.clientWidth / 2))),
      spreads = Math.ceil(pages / 2);
    const show = () => {
      W.style.transform = `translateX(${-at * P.clientWidth}px)`;
      back.hidden = !at;
      on.hidden = at >= spreads - 1;
      P.querySelector('.no.l').textContent = at * 2 + 1;
      P.querySelector('.no.r').textContent = at * 2 + 2;
    };
    const turn = d => {
      if (at + d < 0 || at + d >= spreads) return;
      at += d;
      S.page();
      const leaf = el('i', 'leaf ' + (d > 0 ? 'on' : 'back'));
      leaf.onanimationend = () => leaf.remove();
      P.append(leaf);
      show();
    };
    back.onclick = () => turn(-1);
    on.onclick = () => turn(1);
    B.onwheel = e => {
      if (!P.querySelector('.leaf')) turn(e.deltaY > 0 ? 1 : -1);
    };
    show();
  }
  p_travel(m) {
    const g = this.g,
      p = this.frameP(m, 'Pilgrim lanterns', 'travel');
    p.append(el('p', 'note', 'The monks knew these paths so well that they could walk from one lantern to the next with their eyes shut.'));
    for (const id of ORDER)
      if (g.flag('lit')?.[id]) {
        const b = this.btn(`<b>${LEVELS[id].n}</b><span>${LEVELS[id].sub}</span>`, () => g.travel(id, 'lantern'), 'wide');
        if (id === g.levelId) {
          b.disabled = true;
          b.lastChild.textContent = 'You are here';
        }
        p.append(b);
      }
    const r = g.flags.recall;
    if (r && g.levelId === 'town')
      p.append(
        this.btn(
          `<b>Return by the scroll</b><span>Back to where you read it, in ${LEVELS[r.id].n}</span>`,
          () => {
            if (g.travel(r.id, { x: r.x, z: r.z })) g.flags.recall = null;
          },
          'wide',
        ),
      );
  }
  /** The inn: who can be hired, who is in the party, and a bed. */
  p_inn(m) {
    const g = this.g,
      p = this.frameP(m, 'The Eighth Bell', 'inn'),
      who = (ch, lv, line, tag = '') =>
        el(
          'div',
          'who',
          `<img src="${portrait(ch)}" alt=""><div><b>${esc(ch.name)}</b><small>${trade(ch, lv)}</small>${tag}<p>${esc(line)}</p></div>`,
        ),
      Q = g.balanced();
    p.querySelector('header .x').before(el('div', 'purse', `Your gold <b>${g.goldN.toLocaleString()} gp</b>`));
    const C = el('div', 'cols'),
      A = el('div'),
      B = el('div');
    p.append(C);
    C.append(A, B);
    A.append(el('h3', '', 'For hire'));
    if (g.feeText()) A.append(el('p', 'note', g.feeText()));
    for (const q of [...g.waiting(), ...g.atInn()]) {
      const e = who(q.ch, q.lv, q.line, Q.hire.includes(q) ? REC : ''),
        no = g.whyHire(q),
        b = this.btn(
          no === 'Not enough gold' ? `Needs ${g.asking(q)} gold` : no || (g.asking(q) ? `Hire: ${g.asking(q)} gold` : 'Hire: no fee'),
          () => {
            if (g.hire(q.id)) this.draw();
          },
          'sm',
        );
      b.disabled = !!no;
      e.append(b);
      A.append(e);
    }
    B.append(el('h3', '', `Your party <span>${g.party.length} of ${MOST}</span>`));
    for (const a of g.party) {
      const back = g.refundOf(a),
        e = who(
          a.ch,
          a.ch.level,
          a === g.hero
            ? 'You.'
            : a.dead
              ? 'Dead. Brother Anselm may be able to help.'
              : back
                ? `The fee of ${back} gold comes back if you change your mind before you leave the town.`
                : a.ch.hired
                  ? 'Waits here for nothing whenever you let them go.'
                  : 'Goes home whenever you let them go.',
        );
      if (a !== g.hero)
        e.append(
          this.btn(
            back ? `Let go: ${back} gold back` : 'Let go',
            () => {
              g.partWith(a);
              this.draw();
            },
            'sm',
          ),
        );
      B.append(e);
    }
    if (Q.hire.length) {
      const n = Q.hire.length,
        s = el(
          'section',
          'wanted',
          `<h3>A suggested party</h3><p>New to this? ${n === 1 ? 'This person does' : 'These people do'} what nobody in your party does yet.</p><ul>${Q.hire
            .map(q => `<li><b>${esc(q.ch.name)}</b>, ${CLASSES[q.ch.cls].name.toLowerCase()}. ${jobOf(q.ch.cls)}</li>`)
            .join('')}</ul>`,
        );
      s.append(
        this.btn(
          `Hire ${['', 'this one', 'these two', 'these three'][n]}: ${Q.cost ? `${Q.cost} gold` : 'no fee'}`,
          () => {
            if (g.hireBalanced()) this.draw();
          },
          'pri',
        ),
      );
      B.append(s);
    }
    // Only somebody who is hurt should take the night's rest for the way on.
    const hurt = g.tired() || g.party.some(a => !a.dead && a.hp < a.maxhp),
      f = el('footer');
    f.append(
      this.btn('Talk to Joss Tully', () => {
        this.closeAll();
        this.dialog('joss', 'start');
      }),
      this.btn(
        'Rest until morning',
        () => {
          this.closeAll();
          g.rest();
        },
        hurt ? 'pri' : '',
      ),
      this.btn('Back to the town', () => this.closeAll(), hurt || Q.hire.length ? '' : 'pri'),
    );
    p.append(f);
  }
  read(t, s) {
    this.panel = 'read';
    const m = $('#modal');
    m.className = 'on m-read';
    m.innerHTML = '';
    const p = el('section', 'page', `<h2>${esc(t)}</h2><p>${esc(s)}</p>`);
    p.append(this.btn('Put it down', () => this.closeAll(), 'ink'));
    m.append(p);
    this.settle(m, null, true);
  }
  // ---- dialogue and shops ----
  dialog(id, node) {
    if (this.panel === 'elsewhere') return;
    const g = this.g,
      D = NPCS[id];
    if (!node) {
      this.closeAll();
      g.markers();
      return;
    }
    const N = D.d[node],
      txt = g.words(id, node, D, this.dlg === id);
    if (N.do) N.do(g);
    this.panel = null;
    $('#modal').innerHTML = '';
    $('#modal').className = '';
    this.dlg = id;
    S.page();
    const E = $('#dialog');
    E.hidden = false;
    const nm = typeof D.n === 'function' ? D.n(g) : D.n;
    E.innerHTML = `<header><h2>${esc(nm)}</h2><span>${esc(typeof D.role === 'function' ? D.role(g) : D.role || '')}</span></header>${g.rolled ? `<p class="rolled ${g.rolled.ok ? 'ok' : 'no'}">${esc(g.rolled.text)}. ${g.rolled.ok ? 'Success' : 'Failure'}.</p>` : ''}${txt
      .split('\n\n')
      .map(p => `<p>${esc(p)}</p>`)
      .join('')}`;
    g.rolled = null;
    const O = el('div', 'opts');
    for (const { op, asked } of g.answers(id, N, D)) {
      const [t, , o = {}] = op,
        no = o.bar?.(g),
        b = el(
          'button',
          asked ? 'asked' : '',
          esc(typeof t === 'function' ? t(g) : t) +
            (asked ? ' <i>Asked before</i>' : '') +
            (no ? ` <i>${no}</i>` : o.chk ? ` <i>${ck(g.odds(o.chk))}</i>` : o.tag ? ` <i>${o.tag}</i>` : ''),
        );
      b.disabled = !!no;
      b.onclick = () => {
        S.click();
        if (o.shop) {
          this.closeAll();
          this.open('shop', o.shop);
          return;
        }
        const f = o.do,
          nx = g.follow(op);
        if (nx === null) {
          this.closeAll();
          f?.(g);
          g.markers();
        } else {
          f?.(g);
          this.dialog(id, nx);
        }
      };
      O.append(b);
    }
    E.append(O);
    this.settle(E);
    this.dirty = true;
  }
  /** What a thing says about itself, with the numbers of this game: how much it heals, and how long it lasts as the chosen kind of fight counts it. */
  worded(it) {
    const s = this.g.px && it.base === 'potion' && it.sub === 'heal' ? it.desc.replace('2d4+2', HEALS) : it.desc;
    return this.g.mode === 'turns' ? inRounds(s) : s;
  }
  /** One line about an item, for a list. */
  gist(it) {
    const B = BASES[it.base],
      p = it.known ? it.plus || 0 : 0;
    if (!it.known) return 'Unidentified';
    if (it.pix && it.uniq) return it.desc;
    if (this.g.px && B.t === 'weapon') return this.pixArm(it)[0];
    if (this.g.px && ['armor', 'shield', 'helm'].includes(B.t))
      return p ? `Improves armour class by ${p}` : 'It protects no better than what everybody wears';
    if (B.t === 'weapon') return `${B.d}${p ? '+' + p : ''} damage${B.hands === 2 ? ', two-handed' : ''}${B.range ? ', shoots' : ''}`;
    if (B.t === 'armor') return `Armour class ${B.ac - p}`;
    if (B.t === 'shield') return `Improves armour class by ${B.ac + p}`;
    if (B.t === 'helm') return 'Stops critical hits';
    const s = B.t === 'scroll' && SPELLS[it.sub];
    if (s) return `Level ${s.lvl} ${s.cls} spell`;
    return B.t === 'gem' ? gemText(it) : it.desc ? this.worded(it) : '';
  }
  /** What the party already has of the same thing. */
  owned(it) {
    const g = this.g,
      B = BASES[it.base],
      same = q => q && q.base === it.base && q.sub === it.sub && (B.slot ? q.name === it.name : true),
      n = g.pack.filter(q => q !== it && same(q)).reduce((s, q) => s + (q.qty || 1), 0),
      L = [];
    if (B.slot)
      for (const a of g.party)
        if (Object.values(a.ch.equip).some(same)) L.push(`${['weapon', 'shield'].includes(B.t) ? 'Used' : 'Worn'} by ${a.name}`);
    if (n) L.push(`${n} in your pack`);
    if (B.t === 'scroll') for (const a of g.party) if (a.ch.known?.includes(it.sub)) L.push(`${a.name} knows it`);
    return L;
  }
  /** The three parts of a shop on one screen: what the character wears, what the party carries, and what is for sale. */
  p_shop(m) {
    const g = this.g,
      k = this.arg,
      sh = (this.sh ||= {}),
      who = VENDORS[k].n,
      gp = n => n.toLocaleString() + ' gp',
      sold = g.sold || [],
      stock = g.shopStock(k).map(i => ({ i, p: g.price(i) })),
      mine = g.pack.filter(i => !i.quest);
    if (this.who >= g.party.length) this.who = 0;
    const a = g.party[this.who],
      E = a.ch.equip,
      ups = q => stock.filter(e => this.upgrade(q, e.i)),
      p = this.frameP(m, { smith: "Bastien Orr's smithy", temple: "Brother Anselm's infirmary", sage: "Miss CJ's study" }[k], 'shop'),
      tz = g.opt?.text || 1,
      z = Math.min(
        1.45 * tz,
        tz * Math.min((innerHeight - 36) / 862, (innerWidth * 0.97) / 1130),
        Math.max((innerWidth * 0.97) / 1000, Math.min((innerHeight - 36) / 862, (innerWidth * 0.97) / 1130)),
      );
    p.style.zoom = z;
    p.style.width = Math.min(1500, (innerWidth * 0.97) / z) + 'px';
    p.style.height = Math.min(960, (innerHeight - 36) / z) + 'px';
    p.style.maxWidth = p.style.maxHeight = 'none';
    const pk = el('div', 'forwho', '<span>Shopping for</span>');
    g.party.forEach((q, n) => {
      const u = ups(q).length,
        b = el(
          'button',
          n === this.who ? 'on' : '',
          `<img src="${portrait(q.ch)}" alt=""><span>${esc(q.name)}<small>${u ? `<em>▲ ${u} upgrade${u > 1 ? 's' : ''} here</em>` : CLASSES[q.ch.cls].name}</small></span>`,
        );
      b.setAttribute('aria-pressed', n === this.who);
      b.onclick = () => {
        this.who = n;
        if (sh.side === 'worn') sh.side = 'buy';
        S.click();
        this.draw();
      };
      pk.append(b);
    });
    p.querySelector('header .x').before(pk, el('div', 'purse', `Your gold <b>${gp(g.goldN)}</b>`));
    if (sh.tab === 'back' && !sold.length) sh.tab = 'buy';
    if ((sh.side === 'sell' && !mine.length) || (sh.side === 'worn' && !E[sh.slot])) sh.side = 'buy';
    const back = sh.tab === 'back';
    const kind = i => {
        const T = BASES[i.base].t;
        return T === 'weapon'
          ? 'Weapons'
          : ['armor', 'shield', 'helm'].includes(T)
            ? 'Armour'
            : T === 'potion'
              ? 'Potions'
              : T === 'scroll'
                ? 'Scrolls'
                : 'Other';
      },
      all = back ? sold : stock,
      kinds = [...new Set(all.map(e => kind(e.i)))],
      better = back ? [] : ups(a);
    if (sh.kind === 'up' ? !better.length : !kinds.includes(sh.kind)) sh.kind = null;
    const use = i => !BASES[i.base].slot || canUse(a.ch, i),
      L = (sh.kind === 'up' ? better : all.filter(e => !sh.kind || kind(e.i) === sh.kind)).filter(e => !sh.only || use(e.i)),
      pool = sh.side === 'sell' ? mine.map(i => ({ i, p: g.offer(i, k) })) : L;
    const fresh = sh.at === undefined;
    if (fresh) sh.sel = better[0]?.i;
    let at = pool.findIndex(e => e.i === sh.sel);
    if (at < 0) at = Math.min(sh.at || 0, pool.length - 1);
    sh.at = Math.max(0, at);
    const cur = sh.side === 'worn' ? { i: E[sh.slot] } : pool[at];
    sh.sel = cur?.i;
    const pick = (side, i, slot) => {
        S.click();
        sh.side = side;
        sh.sel = i;
        sh.slot = slot;
        sh.msg = '';
        sh.n = 1;
        this.draw();
      },
      body = el('div', 'counter');
    p.append(body);
    if (sh.side === 'sell') p.classList.add('sell');
    else if (back && sh.side !== 'worn') p.classList.add('back');
    // what the character wears, and the slots that the chosen item would fill
    const you = el('div', 'you', `<h3>${esc(a.name)} is wearing</h3>`),
      D = this.doll(a, { foot: 'Click to see what you could do with this', on: s => pick('worn', E[s], s) }),
      lit = (i, c) => {
        if (i && BASES[i.base].slot && canUse(a.ch, i)) {
          const n = putOn(a.ch, i).E;
          for (const s of Object.keys({ ...E, ...n })) if ((n[s] || null) !== (E[s] || null)) D.querySelector('.s-' + s)?.classList.add(c);
        }
      };
    you.append(D);
    body.append(you);
    if (sh.side === 'worn') D.querySelector('.s-' + sh.slot)?.classList.add('on');
    else if (cur) lit(cur.i, 'swapin');
    const hover = (e, i) => {
      e.onmouseenter = () => lit(i, 'hint');
      e.onmouseleave = () => D.querySelectorAll('.hint').forEach(q => q.classList.remove('hint'));
    };
    const C = cur && sh.side !== 'worn' && cur.i.known && BASES[cur.i.base].slot && canUse(a.ch, cur.i) ? this.change(a, cur.i) : null,
      s = a.st,
      N = el('div', 'nums');
    for (const [n, v] of [
      ['Armour class', s.ac],
      ['Hit number', s.thac0 - s.hit],
      ['Average hit', avg(s).toFixed(1)],
      ['Attacks a round', rate(s.apr)],
    ]) {
      const r = C?.rows.find(q => q.n === n),
        d = el('div', '', `<b>${v}${r ? ` <i class="${r.good ? 'up' : 'dn'}">→ ${r.to}</i>` : ''}</b>${n}`);
      d._tip = () => (STAT[n] ? `<b>${n}</b><p>${statOf(n, this.g.px)}</p>` : '');
      N.append(d);
    }
    you.append(N);
    // the pack, with what this merchant pays
    const bag = el('div', 'bag', `<h3>Your pack <span>${g.pack.length} of 48</span></h3>`),
      G = el('div', 'grid');
    for (let n = 0; n < Math.max(48, g.pack.length); n++) {
      const i = g.pack[n],
        e = this.cell(i, {
          foot: i
            ? i.quest
              ? 'You cannot sell this'
              : `${who} pays ${gp(g.offer(i, k))}. Click to sell it${BASES[i.base].slot ? ' or equip it' : ''}`
            : '',
        });
      if (i && !i.quest) {
        e.append(el('s', buyerOf(i) === k ? 'top' : '', `${g.offer(i, k)}<small> gp</small>`));
        e.onclick = () => pick('sell', i);
        press(e, sh.side === 'sell' && i === sh.sel);
        hover(e, i);
      }
      G.append(e);
    }
    bag.append(
      G,
      el(
        'p',
        'note',
        `${who} pays the most for ${VENDORS[k].deals}, and half as much for anything else.${k === 'smith' ? ' He can also improve a weapon, armour or a shield. Click something that is being worn.' : ''}${g.favour() && !(g.px && k === 'smith') ? ` ${g.favourText()}` : ''}`,
      ),
    );
    const J = g.pack.filter(i => !i.quest && buyerOf(i) === k && ((BASES[i.base].slot && i.known && !isMagic(i)) || i.base === 'gem')),
      sum = J.reduce((t, i) => t + g.offer(i, k) * (i.qty || 1), 0),
      what = k === 'smith' ? 'plain weapons and armour' : J.every(i => i.base === 'gem') ? 'gems' : 'gems and plain clothing';
    if (J.length)
      bag.append(
        this.btn(
          `Sell all ${what} for ${gp(sum)}`,
          () => {
            for (const i of J) while (g.pack.includes(i)) g.sell(i, k);
            sh.msg = `You sold all your ${what} for ${gp(sum)}.`;
            this.draw();
          },
          'sm',
        ),
      );
    body.append(bag);
    // the wares
    const W = el('div', 'wares'),
      hd = el('h3', '', `${back ? 'What you just sold' : `For sale by ${who}`}`);
    if (sold.length)
      hd.append(
        this.btn(
          back ? 'Back to the wares' : `Buy back what you sold (${sold.length})`,
          () => {
            sh.tab = back ? 'buy' : 'back';
            sh.side = 'buy';
            sh.kind = sh.sel = null;
            sh.at = 0;
            this.draw();
          },
          'sm',
        ),
      );
    W.append(hd);
    const bar = el('div', 'sift'),
      F = [
        ...(kinds.length > 1 || better.length ? [[null, 'Everything']] : []),
        ...(better.length ? [['up', `▲ Upgrades (${better.length})`]] : []),
        ...(kinds.length > 1 ? kinds.map(n => [n, n]) : []),
      ];
    for (const [id, n] of F) {
      const b = this.btn(
        n,
        () => {
          sh.kind = id;
          sh.at = 0;
          sh.sel = null;
          sh.side = 'buy';
          this.draw();
        },
        'sm' + (id === 'up' ? ' ups' : ''),
      );
      press(b, id === (sh.kind || null));
      bar.append(b);
    }
    if (all.some(e => BASES[e.i.base].slot)) {
      const c = el('label', 'only', `<input type="checkbox"${sh.only ? ' checked' : ''}> Only what ${esc(a.name)} can use`);
      c.firstChild.onchange = e => {
        sh.only = e.target.checked;
        this.draw();
      };
      bar.append(c);
    }
    if (bar.children.length) W.append(bar);
    const list = el('div', 'goods'),
      V = { better: 'Better', worse: 'Worse', mixed: 'A trade-off', same: 'No change' };
    W.append(list);
    body.append(W);
    if (!L.length) list.append(el('p', 'note', 'There is nothing of that kind here.'));
    for (const e of L) {
      const i = e.i,
        B = BASES[i.base],
        can = canUse(a.ch, i),
        b = el('button', 'good' + (sh.side !== 'sell' && e === cur ? ' on' : '') + (B.slot && !can ? ' no' : '')),
        own = this.owned(i);
      let tag = '';
      if (B.slot)
        tag = !can ? '<em class="cant">Cannot use</em>' : i.known ? (v => `<em class="${v}">${V[v]}</em>`)(this.change(a, i).v) : '';
      if (own.length) tag += `<em class="own">${esc(own[0])}</em>`;
      b.innerHTML = `<img src="${itemIcon(i)}" alt=""><span><b class="${this.ic(i)}">${esc(displayName(i))}${i.qty > 1 ? ` <small>× ${i.qty}</small>` : ''}</b><i>${esc(this.gist(i))}</i></span><span class="tags">${tag}</span><span class="cost${e.p > g.goldN ? ' poor' : ''}">${gp(e.p)}</span>`;
      b.ariaPressed = sh.side !== 'sell' && e === cur;
      b.onclick = () => pick('buy', i);
      hover(b, i);
      list.append(b);
    }
    const deal = el('div', 'deal');
    p.append(deal);
    if (fresh) list.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
    if (cur) this.deal(deal, cur, a, k, who, gp, C);
    else deal.append(el('p', 'note', 'Choose something from the wares or from your pack.'));
  }
  /** Whether this would be better in every way for a character than what they have on. */
  upgrade(a, i) {
    return !!BASES[i.base].slot && i.known && canUse(a.ch, i) && this.change(a, i).v === 'better';
  }
  /** Chooses how many of a stack to buy or sell. The button beneath it follows the slider as it moves. */
  howMany(pay, most, say, go) {
    const sh = this.sh,
      w = el('div', 'many'),
      out = el('b'),
      s = el('input'),
      b = this.btn(
        '',
        () => {
          const n = sh.n;
          sh.n = 1;
          go(n);
        },
        'pri',
      ),
      set = n => {
        sh.n = Math.max(1, Math.min(most, n));
        s.value = sh.n;
        out.textContent = `${sh.n} of ${most}`;
        b.textContent = say(sh.n);
        dn.disabled = sh.n <= 1;
        up.disabled = all.disabled = sh.n >= most;
      };
    const dn = this.btn('−', () => set(sh.n - 1), 'sm'),
      up = this.btn('+', () => set(sh.n + 1), 'sm'),
      all = this.btn('Max', () => set(most), 'sm');
    dn.ariaLabel = 'One fewer';
    up.ariaLabel = 'One more';
    s.type = 'range';
    s.min = 1;
    s.max = most;
    s.ariaLabel = 'How many';
    s.oninput = () => set(+s.value);
    s.onpointerup = () => s.blur();
    w.append(dn, s, up, all, out);
    pay.append(w, b);
    set(sh.n || 1);
  }
  /** The strip along the bottom of a shop: the chosen item, what it would replace, and the buttons that act on it. */
  deal(D, e, a, k, who, gp, C) {
    const g = this.g,
      sh = this.sh,
      i = e.i,
      B = BASES[i.base],
      worn = sh.side === 'worn',
      selling = sh.side === 'sell',
      back = sh.tab === 'back',
      nm = displayName(i),
      own = this.owned(i),
      can = canUse(a.ch, i),
      twin = B.slot && !worn && can && g.twin(i, a),
      it = el(
        'div',
        'item',
        `<img src="${itemIcon(i)}" alt=""><div>${this.itemTip(i, { bare: 1 })}${own.length && !worn && !selling ? `<p class="have">${own.map(esc).join('. ')}.</p>` : ''}</div>`,
      );
    D.append(it);
    const x = el('div', 'versus');
    D.append(x);
    if (B.slot && !worn) {
      if (!can) x.append(el('p', 'bad', `${esc(a.name)} cannot use this.`));
      else {
        const off = C ? C.back : putOn(a.ch, i).back;
        x.innerHTML = `<h4>${twin ? `${esc(a.name)} is already using one of these` : off.length ? 'This would replace' : `${esc(a.name)} has nothing there now`}</h4><div class="vs"><div>${off.map(q => `<div class="item"><img src="${itemIcon(q)}" alt=""><div>${this.itemTip(q, { bare: 1, worn: 1 })}</div></div>`).join('')}</div>${!C ? '<p>Nobody can tell what this would do until it has been identified.</p>' : C.rows.length ? `<dl>${C.rows.map(d => `<dt>${d.n}</dt><dd>${d.from} → <b class="${d.good ? 'up' : 'dn'}">${d.to}</b> <small>${d.good ? 'better' : 'worse'}</small></dd>`).join('')}</dl>` : `<p>${B.t === 'helm' ? 'A helm does not change armour class. It stops critical hits.' : 'Armour class and damage would stay the same.'}</p>`}</div>`;
      }
    }
    const swap = B.slot && i.known && can && !back && !worn && !selling ? g.swapCost(k, i, a) : null,
      pay = el('div', 'pay'),
      done = s => {
        sh.msg = s;
        this.draw();
      },
      short = e.p - g.goldN;
    D.append(pay);
    if (sh.msg) pay.append(el('p', 'did', esc(sh.msg)));
    if (worn) {
      // A message has just said who is using it, and the strip has no room for both.
      if (!sh.msg)
        pay.append(
          el('p', '', `${esc(a.name)} is using this. Take it off if you want to sell it. ${who} would pay <b>${gp(g.offer(i, k))}</b>.`),
        );
      pay.append(
        this.btn(
          'Take it off',
          () => {
            const s = sh.slot;
            g.unequip(a, s);
            if (a.ch.equip[s]) return;
            sh.side = 'sell';
            sh.sel = i;
            done(`${a.name} took off: ${nm}. It is in your pack.`);
          },
          'pri',
        ),
      );
      if (k === 'smith') this.temper(pay, i, gp, done);
      return;
    }
    if (selling) {
      const w = buyerOf(i),
        top = g.offer(i, w),
        each = i.qty > 1 ? ' for each' : '';
      pay.append(
        el(
          'p',
          '',
          `${who} will pay <b>${gp(e.p)}</b>${each}.${top > e.p ? ` ${VENDORS[w].n} would pay <b>${gp(top)}</b>${each}.` : ''}${i.known ? '' : ' Until it has been identified, nobody will pay more than the price of a plain one.'}`,
        ),
        ...(i.qty > 1
          ? []
          : [
              this.btn(
                `Sell for ${gp(e.p)}`,
                () => {
                  g.sell(i, k);
                  done(`You sold: ${nm}, for ${gp(e.p)}.`);
                },
                'pri',
              ),
            ]),
      );
      if (i.qty > 1)
        this.howMany(
          pay,
          i.qty,
          n => `Sell ${n} for ${gp(e.p * n)}`,
          n => {
            for (let c = 0; c < n; c++) g.sell(i, k);
            done(`You sold: ${nm} × ${n}, for ${gp(e.p * n)}.`);
          },
        );
      if (B.slot && can && !twin)
        pay.append(
          this.btn(`Equip ${esc(a.name)}`, () => {
            g.equip(i, a);
            // The strip goes on showing what was put on. Otherwise the message would stand beside something else from the pack.
            const s = Object.keys(a.ch.equip).find(q => a.ch.equip[q] === i);
            if (s) Object.assign(sh, { side: 'worn', slot: s, sel: i });
            done(`${a.name} is using it now: ${nm}.`);
          }),
        );
      return;
    }
    const swapBtn = () => {
      if (!swap?.old.length || swap.net > g.goldN) return;
      const olds = swap.old.map(displayName).join(' and '),
        b = this.btn(swap.net >= 0 ? `Swap for ${gp(swap.net)}` : `Swap and gain ${gp(-swap.net)}`, () => {
          if (g.swapBuy(k, i, a)) done(`${a.name} is using it now: ${nm}. You sold: ${olds}, for ${gp(swap.paid)}.`);
        });
      b._tip = () =>
        `<b>Swap</b><p>Buys this for ${gp(e.p)}, equips ${esc(a.name)} with it, and sells the old gear to ${who} for ${gp(swap.paid)}.</p>`;
      pay.append(b, el('p', 'note', `Swap also sells ${esc(a.name)}'s ${esc(olds)} for ${gp(swap.paid)}.`));
    };
    if (short > 0) {
      const b = this.btn(`Costs ${gp(e.p)}`, () => {}, 'pri');
      b.disabled = true;
      pay.append(el('p', 'bad', `You need ${gp(short)} more to afford this.`), b);
      swapBtn();
      return;
    }
    const most = back || !B.stack ? 1 : Math.min(i.qty || 1, Math.floor(g.goldN / e.p));
    if (most > 1) {
      const p = el('p');
      pay.append(p);
      this.howMany(
        pay,
        most,
        n => {
          p.innerHTML = `${gp(e.p)} each. You will have <b>${gp(g.goldN - e.p * n)}</b> left.`;
          return `Buy ${n} for ${gp(e.p * n)}`;
        },
        n => {
          const g0 = g.goldN;
          g.buy(k, i, n);
          done(g.goldN < g0 ? `You bought: ${nm} × ${n}, for ${gp(g0 - g.goldN)}. ${n > 1 ? 'They are' : 'It is'} in your pack.` : '');
        },
      );
      return;
    }
    pay.append(el('p', '', `You will have <b>${gp(g.goldN - e.p)}</b> left.`));
    const take = n => {
      const g0 = g.goldN;
      let c = 0;
      for (; c < n; c++) {
        const w = g.goldN;
        if (back) g.buyBack(e);
        else g.buy(k, i);
        if (g.goldN === w) break;
      }
      return c && { c, cost: g0 - g.goldN };
    };
    pay.append(
      this.btn(
        `${back ? 'Buy back' : 'Buy'} for ${gp(e.p)}`,
        () => {
          const t = take(1);
          done(t ? `You bought: ${nm}, for ${gp(t.cost)}. It is in your pack.` : '');
        },
        'pri',
      ),
    );
    if (B.slot && i.known && can)
      pay.append(
        this.btn('Buy and equip', () => {
          const old = new Set(g.pack),
            t = take(1),
            n = t && g.pack.find(q => !old.has(q));
          if (n) g.equip(n, a);
          done(t ? `You bought: ${nm}, for ${gp(t.cost)}. ${a.name} is using it now.` : '');
        }),
      );
    swapBtn();
  }
  /** The smith's offer to improve something that is being worn. */
  temper(pay, i, gp, done) {
    const g = this.g,
      T = g.temper(i);
    if (!T) return;
    const have = g.flags.iron || 0,
      sp = n => `${n} ${n === 1 ? 'splinter' : 'splinters'} of bell iron`,
      b = this.btn(
        `Improve to +${T.to} for ${gp(T.gold)}${T.iron ? ` and ${sp(T.iron)}` : ''}`,
        () => {
          if (g.improve(i)) done(`Bastien has finished his work: ${displayName(i)}.`);
        },
        'pri',
      );
    b.disabled = !g.mayTemper(i);
    b._tip = () =>
      `<b>Improve</b><p>Bastien works on this and gives it back at once. ${BASES[i.base].t === 'weapon' ? 'It gains +1 to hit and +1 damage.' : 'Your armour class improves by 1.'} Nothing can be improved beyond +4.</p><p>You have ${sp(have)}. Enemies with names of their own carry them.</p>`;
    pay.append(b);
    if (b.disabled)
      pay.append(
        el(
          'p',
          'bad',
          g.goldN < T.gold
            ? `You need ${gp(T.gold - g.goldN)} more for this.`
            : `You have ${have || 'no'} ${have === 1 ? 'splinter' : 'splinters'}. Enemies with names carry them.`,
        ),
      );
  }
  // ---- level up ----
  /** The list from which a mage chooses a new spell. */
  pickSpell(p, L, done) {
    const g = this.g,
      h = g.hero,
      c = h.ch;
    p.append(el('h3', '', 'Add one spell to your book'));
    const G = el('div', 'pickl');
    for (const k of L) {
      const b = el(
        'button',
        'sp',
        `${glyph(k, SPELLS[k].col)}<div><b>${SPELLS[k].n}</b><small>Level ${SPELLS[k].lvl}. ${SPELL[k][0]}</small></div>`,
      );
      b._tip = () => this.spellTip(k, '', h);
      b.onclick = () => {
        c.known.push(k);
        const B = (c.bar ||= g.makeBar(h));
        if (B.length < 9 && !B.some(o => o.id === k)) B.push({ t: 'spell', id: k });
        const lv = SPELLS[k].lvl,
          u = Object.keys(c.memo)
            .filter(q => SPELLS[q].lvl === lv && SPELLS[q].cls === 'mage')
            .reduce((s, q) => s + c.memo[q], 0);
        if (u < slotsOf(h.st, 'mage')[lv - 1]) {
          c.memo[k] = 1;
          c.ready[k] = 1;
        } else {
          const q = Object.keys(g.spare || {}).find(
            q => g.spare[q] > 0 && c.memo[q] > 0 && SPELLS[q].lvl === lv && SPELLS[q].cls === 'mage',
          );
          if (q) {
            if (!--c.memo[q]) delete c.memo[q];
            c.ready[q] = Math.max(0, (c.ready[q] || 0) - 1);
            c.memo[k] = c.ready[k] = 1;
          }
        }
        g.spare = null;
        S.magic();
        done();
      };
      G.append(b);
    }
    p.append(
      G,
      el(
        'p',
        'note pickn',
        'Point at a spell to read what it does. If there is a new place for it, it is memorised at once. Otherwise, choose it in "Spells and skills", and then rest.',
      ),
    );
  }
  p_spell(m) {
    const c = this.g.hero.ch,
      p = el('section', 'panel level');
    m.append(p);
    p.innerHTML = `<h2>A new spell</h2><p class="sub">${esc(c.name)} has gained a level, but has not yet chosen a spell for it.</p>`;
    this.pickSpell(p, spellChoices(SPELLS, c.known, slotsOf(this.g.hero.st, 'mage').length), () => {
      c.owe--;
      this.panel = null;
      this.closeAll(true);
      this.dirty = true;
    });
  }
  p_level(m) {
    const g = this.g,
      { r, o, n } = this.arg,
      h = g.hero,
      c = h.ch,
      // A die halfway between those of two classes, or the spells of both.
      hd = isPair(c.cls)
        ? partsOf(c.cls)
            .map(k => CLASSES[k].hd)
            .sort((x, y) => x - y)
        : null,
      spells = q => (q.split ? `${q.split.mage.join(' / ')} and ${q.split.cleric.join(' / ')} prayers` : q.slots.join(' / ')),
      p = el('section', 'panel level');
    m.append(p);
    p.innerHTML = `<h2>Level ${c.level}</h2><p class="sub">${esc(c.name)}, ${CLASSES[c.cls].name}</p><div class="die">${dieOf(r, CLASSES[c.cls].hd)}</div><p class="note">Hit die: d${CLASSES[c.cls].hd}${hd ? `, halfway between a d${hd[0]} and a d${hd[1]}` : ''}${c.measured ? `<br>${whyHits([r], CLASSES[c.cls].hd, c.ab.con)}` : ''}</p><dl><dt>Hit points</dt><dd>${o.hp} → <b>${h.maxhp}</b></dd>${o.thac0 !== n.thac0 ? `<dt>Base hit number</dt><dd>${o.thac0} → <b>${n.thac0}</b></dd>` : ''}${o.apr !== n.apr ? `<dt>Attacks a round</dt><dd>${o.apr} → <b>${n.apr}</b></dd>` : ''}${n.saves.map((v, i) => (v !== o.saves[i] ? `<dt>${SAVE_NAME[i]}</dt><dd>${o.saves[i]} → <b>${v}</b></dd>` : '')).join('')}${n.slots.length && String(n.slots) !== String(o.slots) ? `<dt>Spells by level</dt><dd>${spells(o)} → <b>${spells(n)}</b></dd>` : ''}${n.skills ? `<dt>Open locks</dt><dd>${o.skills.ol}% → <b>${n.skills.ol}%</b></dd><dt>Hide in shadows</dt><dd>${o.skills.hs}% → <b>${n.skills.hs}%</b></dd>` : ''}</dl>`;
    const done = () => {
      this.panel = null;
      this.closeAll(true);
      if (owed(c) > 0) this.open('talent', h);
    };
    if (isA(c, 'thief') && c.pts && !this.arg.shared) {
      const low = (this.arg.low ||= addPoints(c.pts, Object.fromEntries(Object.entries(LEVEL_POINTS).map(([k, v]) => [k, -v])))),
        tot = Object.values(low).reduce((x, y) => x + y, 0) + POINTS.each,
        lf = tot - Object.values(c.pts).reduce((x, y) => x + y, 0);
      p.append(
        el('h3', '', `Thief skills: ${lf} points left`),
        el('p', 'note', 'You have 30 more points, and no more than 15 can go into any one skill.'),
      );
      this.points(
        p,
        c,
        c.pts,
        tot,
        low,
        k => low[k] + POINTS.mostEach,
        () => {
          h.refresh();
          this.draw();
        },
      );
      p.append(
        this.btn(
          'Continue',
          () => {
            if (lf) return this.warn('You still have points to share out');
            if (!isA(c, 'mage')) return done();
            // Half a mage has a spell to choose as well.
            this.arg.shared = 1;
            this.draw();
          },
          'pri',
        ),
      );
      return;
    }
    if (isA(c, 'mage')) {
      const top = slotsOf(n, 'mage').length,
        L = spellChoices(SPELLS, c.known, top);
      if (L.length) {
        this.pickSpell(p, L, done);
        return;
      }
      const q = nextSpells(c.level);
      p.append(
        el(
          'p',
          'note',
          `${esc(c.name)} already knows every spell of ${top > 1 ? 'these levels' : 'this level'}.${q ? ` At level ${q.at}, you can add a level ${q.lvl} spell to your book.` : ''}`,
        ),
      );
    }
    p.append(this.btn('Continue', done, 'pri'));
  }
  // ---- menus ----
  // give the keyboard back to the game
  /** What the pixel version has too comes first, with the names and in the order it has there: see drawSettings in pixel/screens.js. The rest follows. */
  settings(p) {
    const g = this.g,
      v = getVol(),
      slider = (k, n) => {
        const l = el('label', 'set'),
          t = el('span'),
          i = el('input'),
          show = x => (t.textContent = `${n}: ${x > 0 ? Math.round(x * 100) + '%' : 'off'}`);
        l.append(t);
        show(v[k]);
        i.type = 'range';
        i.min = 0;
        i.max = 1;
        i.step = 0.05;
        i.value = v[k];
        i.oninput = () => {
          setVol({ [k]: +i.value });
          show(+i.value);
          this.saveOpt();
        };
        i.onpointerup = () => i.blur();
        l.append(i);
        p.append(l);
      };
    this.seg(
      p,
      'Fight speed',
      IN_ORDER.map(p => [p.n, p.x]),
      () => g.opt.speed,
      x => {
        g.opt.speed = x;
      },
    );
    slider('sfx', 'Sound');
    slider('music', 'Music');
    this.sharedSettings(p);
    p.append(
      this.btn('Keys', () => this.open('keys'), 'wide1'),
      el('h3', '', 'Only in the 3D version'),
    );
    slider('master', 'Volume of everything');
    if (g.playing) this.modeRow(p);
    if (!g.playing || g.mode === 'free')
      for (const k in AUTO)
        this.seg(
          p,
          AUTO[k],
          [
            ['On', true],
            ['Off', false],
          ],
          () => g.opt.auto[k],
          on => {
            g.opt.auto = { ...g.opt.auto, [k]: on };
          },
        );
    this.seg(
      p,
      'Graphics',
      Object.entries(QUALITY).map(([k, q]) => [q.n, k]),
      () => g.opt.gfx,
      q => g.setQuality(q),
    );
    this.seg(
      p,
      'Frame limit',
      LIMITS,
      () => g.opt.fps || 0,
      x => {
        g.opt.fps = x;
      },
    );
    p.append(
      el('p', 'note', 'If the picture stutters, try a lower setting for the graphics. A limit keeps a computer cooler and quieter.'),
    );
    this.moreSettings(p);
  }
  /** A game that is begun, continued or loaded from the title fills the screen, unless that is turned off or the window does so by itself. */
  whole() {
    if (this.g.opt.full !== false && canFill() && !filledAlready()) fill(true);
  }
  /** The speaker in the corner: everything silent, or as loud again as it was. */
  speaker() {
    const b = $('#speaker'),
      off = !!this.g.opt.mute;
    mute(off);
    b.className = off ? 'off' : '';
    b.ariaLabel = off ? 'Sound on' : 'Sound off';
    b._tip = () => `<b>${off ? 'Sound is off' : 'Sound is on'}</b><p>Click to turn it ${off ? 'on' : 'off'}.</p>`;
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path fill="currentColor" d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path d="${off ? 'M15.500 9.500l5 5M20.500 9.500l-5 5' : 'M15 9.500c1.500 1.500 1.500 3.500 0 5M17.500 7c3 3 3 7 0 10'}"/></svg>`;
  }
  saveOpt() {
    try {
      localStorage.setItem('ninthbell.opt', JSON.stringify({ ...this.g.opt, vol: getVol() }));
    } catch {
      /* private mode */
    }
  }
  p_menu(m) {
    const g = this.g,
      p = this.frameP(m, 'Paused', 'menu');
    p.append(
      this.btn('Resume', () => this.closeAll(), 'wide1'),
      this.btn('Save', () => this.open('saves', 'save'), 'wide1'),
      this.btn('Load game', () => this.open('saves', 'load'), 'wide1'),
      this.btn('How to play', () => this.open('help'), 'wide1'),
      this.btn('Settings', () => this.open('settings'), 'wide1'),
      this.btn('Help', () => this.open('aid'), 'wide1'),
      ...(canFill()
        ? [
            this.btn(
              filled() ? 'In a window' : 'Full screen',
              () => {
                this.g.opt.full = !filled();
                this.saveOpt();
                fill(!filled());
                this.closeAll();
              },
              'wide1',
            ),
          ]
        : []),
    );
    // The second click leaves without saving, if the game could not be saved at the first.
    const way = (say, unsaved, go) => {
      let sure = false;
      const q = this.btn(
        say,
        () => {
          if (sure || g.trySave()) return go(q);
          if (g.elsewhere) return;
          sure = true;
          q.textContent = unsaved;
        },
        'wide1',
      );
      p.append(q);
    };
    if (this.beside) p.append(this.btn('Pixel version', () => this.open('crossing'), 'wide1'));
    // Back to the title, where a downloaded copy has the "Quit" that closes the window.
    way('Quit', 'Quit without saving', async () => {
      if (folder.how === 'ready') await flushFolder();
      location.reload();
    });
  }
  p_aid(m) {
    drawHelpPage(this, m);
  }
  p_about(m) {
    drawAbout(this, m);
  }
  p_saves(m) {
    const p = this.frameP(m, this.arg === 'save' ? 'Save' : 'Load game', 'menu');
    this.slots(p, this.arg || 'load');
    if (!this.g.playing) p.append(this.btn('Back', () => this.open('title'), 'sm'));
  }
  /** Which key does what. A click on a key waits for the new one. */
  p_keys(m) {
    const g = this.g,
      o = g.opt,
      p = this.frameP(m, 'Keys', 'menu keys');
    p.append(
      el(
        'p',
        'note',
        'Choose a key to change it, and then press the new one. If something else has that key already, the two change places. Escape, Alt, Shift and Ctrl always stay as they are.',
      ),
    );
    for (const [t, L] of GROUPS) {
      p.append(el('h3', '', t));
      const G = el('div', 'keyl');
      for (const [id, n] of L) {
        const K = keysOf(o, id).map(keyName),
          b = el('button', this.hear === id ? 'on' : '', this.hear === id ? 'Press a key' : K.map(k => `<kbd>${esc(k)}</kbd>`).join(' '));
        b.ariaLabel = `${n}: ${this.hear === id ? 'press a key now' : K.join(' or ')}`;
        b.onclick = () => {
          S.click();
          this.hear = id;
          this.draw();
        };
        G.append(el('span', '', n), b);
      }
      p.append(G);
    }
    const f = el('footer'),
      all = this.btn(
        'Use the original keys',
        () => {
          delete o.keys;
          this.saveOpt();
          this.keyNote = 'All keys are as they were at first.';
          this.newKeys();
        },
        'sm',
      );
    all.disabled = !o.keys;
    const say = el('p', 'note', esc(this.keyNote || ''));
    say.role = 'status';
    this.keyNote = '';
    f.append(
      this.btn('Back', () => this.open('settings'), 'sm'),
      all,
      say,
    );
    p.append(f);
  }
  /** The key that was pressed for the action that is waiting for one. */
  heard(e) {
    e.preventDefault();
    e.stopPropagation();
    const k = e.key.toLowerCase(),
      id = this.hear,
      o = this.g.opt;
    if (e.repeat || ['shift', 'control', 'alt', 'meta', 'altgraph'].includes(k)) return;
    this.hear = null;
    if (k !== 'escape') {
      if (!mayUse(k) || e.ctrlKey || e.metaKey) this.keyNote = 'That key cannot be used. Choose another.';
      else {
        const other = setKey(o, id, k);
        this.keyNote = `${keyName(k)}: ${ACTIONS[id].n}.${other ? ` ${ACTIONS[other].n} is on ${keysOf(o, other).map(keyName).join(' and ')} now.` : ''}`;
        this.saveOpt();
      }
    }
    this.newKeys();
  }
  /** Shows the keys as they are now, in the panel and around the picture. */
  newKeys() {
    this.g.keys = {};
    this.dirty = true;
    this.draw();
  }
  p_help(m) {
    const p = this.frameP(m, 'How to play', 'help'),
      at = (this.page = Math.min(this.page || 0, HELP.length - 1)),
      row = el('div', 'hc'),
      n = el('nav', 'parts');
    n.ariaLabel = 'Sections';
    HELP.forEach(([t], i) => {
      const b = press(el('button', '', t), i === at);
      b.onclick = () => {
        S.page();
        this.page = i;
        this.draw();
      };
      n.append(b);
    });
    const T = el(
      'div',
      'part',
      HELP[at][1](this.g, id => this.keyOf(id)),
    );
    T.tabIndex = 0;
    T.role = 'region';
    T.ariaLabel = HELP[at][0];
    row.append(n, T);
    p.append(row);
    p.append(this.btn('Back', () => this.open(this.parent() || (this.g.playing ? 'menu' : 'title')), 'sm'));
  }
  /** What is printed on the key that does something now. */
  keyOf(id) {
    return esc(keyName(keysOf(this.g?.opt, id)[0]));
  }
  p_death(m) {
    const g = this.g,
      p = el('section', 'end');
    m.append(p);
    p.innerHTML = `<h1>${esc(g.hero.name)} has fallen</h1><p>The ninth bell has claimed another soul.</p>`;
    if (Game.peek(Game.name()))
      p.append(
        this.btn(
          'Load the last autosave',
          () => {
            this.closeAll(true);
            this.loading(Game.name());
          },
          'pri',
        ),
      );
    p.append(
      this.btn('Load another save', () => {
        this.panel = null;
        this.open('saves', 'load');
      }),
      this.btn('Be carried back to Vessen', () => {
        this.closeAll(true);
        this.fade('Vessen', () => g.carried(), 'Brother Anselm washes his hands and sets to work.');
      }),
    );
    p.append(
      el(
        'p',
        'note',
        `Being carried back to Vessen costs you half of your gold.${g.safe ? '' : ' The first two times it happens, you also lose a point of Constitution.'} Brother Anselm will make sure that you have at least four healing potions when you wake.`,
      ),
    );
  }
  // ---- title and creation ----
  /** The game has gone on in another window. This stays until the page is loaded again. */
  p_elsewhere(m) {
    const p = el(
      'section',
      'end',
      '<h1>Open in another window</h1><p>The game has gone on in another window or tab. This one has stopped, so that it does not save over it.</p>',
    );
    p.append(this.btn('Go on here', () => location.reload(), 'pri'));
    m.append(p);
  }
  p_title(m) {
    const w = el('div', 'title');
    m.append(w);
    w.innerHTML = `<h1>The Ninth Bell${VERSION_NOW ? ` <small>v${VERSION_NOW}</small>` : ''}</h1><p>Something is ringing under the abbey, and the dead are walking home.</p>`;
    // Everything that is not a button is the view, with the bell in it.
    w.onclick = e => !e.target.closest('button, .note') && this.ringBell?.(e.clientX, e.clientY);
    const n = el('nav'),
      // The game looks best like this, so it comes first and marked until it is done.
      wide = canFill() && !filledAlready(),
      first = wide && !filled(),
      turn = (t, c) =>
        this.btn(
          t,
          () => {
            this.g.opt.full = !filled();
            this.saveOpt();
            fill(!filled());
            setTimeout(() => this.panel === 'title' && this.draw(), 300);
          },
          c,
        );
    // The mouse may still lie where a click opened this page. The button that happens to be there does not light up until it moves.
    if (!this.moved) {
      w.classList.add('still');
      const go = e => {
        if (!e.movementX && !e.movementY) return;
        this.moved = true;
        $('.title')?.classList.remove('still');
        removeEventListener('pointermove', go);
      };
      addEventListener('pointermove', go);
    }
    if (first) n.append(turn('Full screen (looks best)', 'pri'));
    Game.pickAnother();
    const s = Game.peek(Game.name()),
      says = this.trouble || (Game.broken(Game.name()) ? 'The autosave cannot be read. "Load game" can save it to a file' : '');
    this.said = this.trouble;
    this.trouble = '';
    if (s)
      n.append(
        this.btn(
          `Continue <span>${esc(s.name)}, ${esc(s.place)}</span>`,
          () => {
            if (Game.newer()) {
              this.open('newer');
              return;
            }
            this.whole();
            this.closeAll(true);
            this.loading(Game.name());
          },
          first ? '' : 'pri',
        ),
      );
    n.append(
      this.btn(
        'New game',
        () => {
          // It gets an empty place. Only if there is none does the player have to choose.
          const n = Game.fresh();
          if (n) this.newGame(n);
          else this.open('again');
        },
        s || first ? '' : 'pri',
      ),
      this.btn('Load game', () => this.open('saves', 'load')),
      this.btn('How to play', () => this.open('help')),
      this.btn('Settings', () => this.open('settings')),
      this.btn('Help', () => this.open('aid')),
      // The names and the order are those of the pixel version: see screens.js there.
      ...(wide && !first ? [turn('In a window')] : []),
      ...(this.beside ? [this.btn('Pixel version', () => this.leave(this.beside))] : []),
      ...(this.quits ? [this.btn('Quit', () => this.quit())] : []),
    );
    w.append(n);
    const note = t => w.append(el('p', 'note', t));
    if (says) note(esc(says) + '.');
    if (folder.how === 'asks') {
      const p = el('p', 'note', 'The save folder is not connected. ');
      p.append(this.btn('Reconnect it', () => reconnect(), 'sm'));
      w.append(p);
    } else if (folder.trouble) note(esc(folder.trouble));
    // There is no way to play by touch alone. Somebody who came here straight from a link learns it before a game is begun.
    if (matchMedia('not all and (any-pointer: fine)').matches)
      note(`This version needs a mouse and a keyboard.${this.beside ? ' The pixel version plays by touch.' : ''}`);
    if (!Game.names().some(Game.raw))
      note('The story deals with the death of children, with grief, and with violence by and against the undead. A little blood is shown.');
    this.newsLine(w);
  }
  /** Where the pixel version is, or nothing. On the web it stands in place of "Quit", because a page there cannot close its own tab. */
  get beside() {
    return otherAt('The Ninth Bell.html');
  }
  get quits() {
    return !this.beside || location.protocol === 'file:';
  }
  leave(to) {
    openOther(to, () => this.warn('The pixel version was not found. "The Ninth Bell.html" has to be in the same folder'));
  }
  /** Closes the window. A game opened in an ordinary browser tab may not be allowed to, so then it says how. */
  quit(b = [...document.querySelectorAll('.title nav button')].pop()) {
    window.close();
    setTimeout(() => {
      if (b) b.textContent = 'Press Alt + F4 to close the window';
    }, 600);
  }
  p_settings(m) {
    const p = this.frameP(m, 'Settings', 'menu prefs');
    this.settings(p);
    p.append(
      this.btn('Back', () => this.open(this.g.playing ? 'menu' : 'title'), 'sm'),
      el('p', 'note', `Version ${VERSION_NOW}`),
    );
  }
  p_create(m) {
    const K = (this.cr ||= {
        race: 'human',
        cls: 'fighter',
        sex: 'f',
        align: 'Neutral Good',
        diff: 'ordinary',
        mode: 'turns',
        name: '',
        swap: null,
        look: {},
      }),
      LK = lookOf(K.cls, K.race, K.sex, K.look);
    if (!K.ab) K.ab = rollFor(K.cls, K.race);
    const p = el('section', 'create');
    m.append(p);
    const seg = (L, cur, f, rec) => {
      const s = el('div', 'seg');
      for (const [k, n, dis, t] of L) {
        const b = press(el('button', '', n + (k === rec ? REC : '')), k === cur);
        b.disabled = !!dis;
        if (t) b._tip = () => t;
        b.onclick = () => {
          S.click();
          f(k);
          this.draw();
        };
        s.append(b);
      }
      return s;
    };
    const row = (n, ...c) => {
      const r = el('div', 'row');
      r.role = 'group';
      r.ariaLabel = n;
      r.append(el('h3', '', n), ...c);
      p.append(r);
      return r;
    };
    const hd = el('div', 'ahead', '<h2>Who answered the fifth letter?</h2>'),
      any = this.btn(
        'Choose for me',
        () => {
          this.chooseForMe();
          this.draw();
        },
        'sm',
      );
    any._tip = () =>
      '<b>Choose for me</b><p>Chooses a race, a class, scores, a name and everything else at once. You can still change any of it, or go on with "Next".</p>';
    hd.append(any);
    p.append(hd, el('p', 'note recs', `${REC} suits a first game.`));
    const nm = el('input', 'name');
    nm.placeholder = 'Name';
    nm.maxLength = 18;
    nm.value = K.name;
    nm.ariaLabel = 'Name';
    nm.oninput = () => {
      K.name = nm.value;
      K.own = !!nm.value.trim();
    };
    row(
      'Name',
      nm,
      seg(
        [
          ['f', 'Female'],
          ['m', 'Male'],
        ],
        K.sex,
        v => (K.sex = v),
      ),
    );
    row(
      'Race',
      seg(
        Object.entries(RACES).map(([k, r]) => [k, r.name, 0, `<b>${r.name}</b><p>${r.blurb}</p>${words(r.blurb)}`]),
        K.race,
        v => {
          K.race = v;
          if (!RACES[v].classes.includes(K.cls)) K.cls = 'fighter';
          if (!RACES[v].classes.some(isPair)) K.pairs = 0;
          if (!qualifies(K.cls, v, K.ab)) K.ab = rollFor(K.cls, v);
        },
        'human',
      ),
      el('p', 'note', RACES[K.race].blurb),
    );
    const pairs = RACES[K.race].classes.some(isPair),
      two = this.btn(
        K.pairs ? 'One class' : 'Two classes',
        () => {
          K.pairs = K.pairs ? 0 : 1;
          this.draw();
        },
        'sm',
      );
    two.disabled = !pairs;
    two._tip = () =>
      !pairs
        ? `<p>Only the other races can have two classes at once.</p>`
        : K.pairs
          ? '<p>Shows the six classes that stand alone.</p>'
          : `<p>${BOTH}</p>`;
    row(
      'Class',
      seg(
        (K.pairs ? PAIRS : SINGLE)
          .map(k => [k, CLASSES[k]])
          .map(([k, r]) => [
            k,
            r.name,
            !RACES[K.race].classes.includes(k),
            !RACES[K.race].classes.includes(k)
              ? `<p>Not open to a ${RACES[K.race].name.toLowerCase()}</p>`
              : `<b>${r.name}</b><p>${r.blurb}</p>${words(r.blurb)}`,
          ]),
        K.cls,
        v => {
          // Nobody has asked for the dice that lie there, so they give way to some that suit the class.
          if ((v !== K.cls && !K.kept) || !qualifies(v, K.race, K.ab)) {
            K.ab = rollFor(v, K.race);
            K.swap = null;
          }
          K.cls = v;
          if (v === 'paladin') K.align = 'Lawful Good';
          else if (!mayAlign(v, K.align)) K.align = 'Neutral Good';
        },
        'fighter',
      ),
      two,
      el(
        'p',
        'note',
        !!K.pairs === isPair(K.cls)
          ? CLASSES[K.cls].blurb
          : `${K.pairs ? BOTH + ' ' : ''}You are still a ${CLASSES[K.cls].name.toLowerCase()} until you choose another class.`,
      ),
    );
    const A = el('div', 'ab');
    for (const a of ABIL) {
      const v = K.ab[a] + (RACES[K.race].adj[a] || 0),
        ok = CLASSES[K.cls].prime.includes(a);
      const b = el('button', (K.swap === a ? 'on' : '') + (ok ? ' prime' : ''), `<b>${v}</b>${ABIL_NAME[a]}`);
      b.ariaLabel = `${ABIL_NAME[a]} ${v}`;
      b.ariaPressed = K.swap === a;
      b.onclick = () => {
        S.click();
        if (!K.swap) K.swap = a;
        else {
          const o = { ...K.ab };
          [o[a], o[K.swap]] = [o[K.swap], o[a]];
          if (qualifies(K.cls, K.race, o)) {
            K.ab = o;
            if (K.swap !== a) K.kept = true;
          } else
            this.warn(
              `A ${CLASSES[K.cls].name.toLowerCase()} needs ${Object.entries(CLASSES[K.cls].min)
                .map(([k, v]) => `${ABIL_NAME[k]} ${v}`)
                .join(', ')}`,
            );
          K.swap = null;
        }
        this.draw();
      };
      b._tip = () =>
        `<b>${ABIL_NAME[a]}</b><p>${{ str: 'Strength helps you to hit harder and more often in melee, and to break open locks.', dex: 'Dexterity makes you harder to hit, and improves your aim with missiles and your skills as a thief.', con: 'Constitution gives you more hit points.', int: 'Intelligence makes the spells of a mage stronger and surer, and helps to learn new ones.', wis: 'Wisdom gives a cleric extra spells, and helps everybody with saving throws.', cha: 'Charisma gets you better prices from the merchants in town, both when you buy and when you sell.' }[a]}</p><p class="sub">Click on two scores to swap them.</p>`;
      A.append(b);
    }
    row('Abilities', A);
    const tot = ABIL.reduce((s, a) => s + K.ab[a], 0);
    p.lastChild.append(
      this.btn(
        'Roll again',
        () => {
          K.ab = rollFor(K.cls, K.race);
          K.swap = null;
          K.kept = true;
          S.dice();
          this.draw();
        },
        'sm',
      ),
      el('span', 'note', `Each score is the best three of four dice. The total is ${tot}. Click on two scores to swap them.`),
    );
    const al = ALIGN.map(a => [a, a, !mayAlign(K.cls, a)]);
    row(
      'Alignment',
      seg(al, K.align, v => (K.align = v)),
    );
    const sw = (k, L) => {
      const s = el('div', 'sw');
      for (const [c, n] of L) {
        const b = press(el('button'), LK[k] === c);
        b.style.background = c;
        b.ariaLabel = `${k === 'hair' ? 'Hair' : 'Cloth'}: ${n}`;
        b.onclick = () => {
          K.look[k] = c;
          this.draw();
        };
        s.append(b);
      }
      return s;
    };
    const lr = row('Hair and cloth', sw('hair', HAIR), sw('cloth', CLOTH));
    if (K.sex === 'm' && !['elf', 'halfling', 'dwarf'].includes(K.race)) {
      const b = this.btn(
        LK.beard ? 'Bearded' : 'Clean-shaven',
        () => {
          K.look.beard = LK.beard ? 0 : 1;
          this.draw();
        },
        'sm',
      );
      lr.append(b);
    }
    row(
      'Enemies',
      seg(
        Object.entries(STRENGTH).map(([k, v]) => [k, v.n]),
        K.diff,
        v => (K.diff = v),
        'ordinary',
      ),
      el('p', 'note', STRENGTH[K.diff].d),
    );
    row(
      'Fights',
      seg(
        Object.entries(MODES).map(([k, v]) => [k, v.n]),
        K.mode,
        v => (K.mode = v),
        'turns',
      ),
      el('p', 'note', MODES[K.mode].d),
    );
    const f = el('footer'),
      what =
        {
          fighter: 'weapons',
          paladin: 'weapons',
          ranger: 'weapons and enemy',
          cleric: 'prayers and weapons',
          thief: 'skills and weapons',
          mage: 'spells and weapons',
        }[K.cls] ||
        ['mage', 'cleric', 'thief', 'ranger', 'fighter']
          .filter(c => isA(K, c))
          .map(c => ({ mage: 'spells', cleric: 'prayers', thief: 'skills', ranger: 'enemy', fighter: 'weapons' })[c])
          .join(' and ');
    f.append(
      this.btn('Back', () => this.open('title')),
      this.btn(`Next: ${what}`, () => this.open('choose'), 'pri'),
    );
    p.append(f);
    this.preview?.(this.make(1));
  }
  /** A whole character at once, for somebody who would rather play. A name that was typed stays, and so do the difficulty and the way of fighting. */
  chooseForMe() {
    const K = this.cr,
      cls = rnd.pick(SINGLE),
      race = rnd.pick(Object.keys(RACES).filter(k => RACES[k].classes.includes(cls))),
      sex = rnd.pick(['f', 'm']),
      tint = L => rnd.pick(L)[0];
    Object.assign(K, {
      race,
      cls,
      sex,
      align: cls === 'paladin' ? 'Lawful Good' : 'Neutral Good',
      ab: rollFor(cls, race),
      swap: null,
      kept: false,
      pick: null,
      pairs: 0,
      look: { hair: tint(HAIR), cloth: tint(CLOTH) },
    });
    if (!K.own) K.name = nameFor(race, sex);
    S.dice();
  }
  begin() {
    const K = this.cr,
      ch = this.make();
    this.fade(
      'Vessen',
      () => {
        const g = this.g;
        this.closeAll(true);
        this.endTitle?.();
        g.hush = true;
        try {
          g.start(ch, K.diff, K.mode);
        } finally {
          g.hush = false;
        }
        this.tell([ARRIVAL.replaceAll('{hero}', ch.name)], 'Enter Vessen', () => {
          this.closeAll(true);
          this.banner(LEVELS.town.n, LEVELS.town.sub);
        });
      },
      'The town green, a little after dusk',
    );
  }
  /** Tiles to choose from. `sel` is the list of what has been chosen, and it is changed in place. */
  tiles(p, L, sel, max, what, done, rec = []) {
    const G = el('div', 'pickl');
    for (const k of L) {
      const on = sel.includes(k),
        b = el(
          'button',
          'sp' + (on ? ' got' : ''),
          `${glyph(k, SPELLS[k].col)}<div><b>${SPELLS[k].n}</b>${rec.includes(k) ? REC : ''}<small>${SPELL[k][0]}</small></div><i class="tk">${on ? '✓' : ''}</i>`,
        );
      b.ariaPressed = on;
      b._tip = () => this.spellTip(k, '', { st: { lv: 1 }, ch: { cls: SPELLS[k].cls } });
      b.onclick = () => {
        if (on) sel.splice(sel.indexOf(k), 1);
        else if (sel.length >= max) return this.warn(`You already have ${max} ${what}. Click one of them to give it up first`);
        else sel.push(k);
        S.click();
        done();
      };
      G.append(b);
    }
    p.append(G);
  }
  /** Tiles of which exactly one is chosen. Each entry is { k, i: picture, n: name, s: what it does, t: tooltip }. */
  oneOf(p, L, cur, f, rec) {
    const G = el('div', 'pickl');
    for (const o of L) {
      const on = o.k === cur,
        b = el(
          'button',
          'sp' + (on ? ' got' : ''),
          `${o.i || ''}<div><b>${o.n}</b>${o.k === rec ? REC : ''}<small>${o.s}</small></div><i class="tk">${on ? '✓' : ''}</i>`,
        );
      b.ariaPressed = on;
      if (o.t) b._tip = () => o.t;
      b.onclick = () => {
        S.click();
        f(o.k);
      };
      G.append(b);
    }
    p.append(G);
  }
  weaponTile(k) {
    const it = mk(k),
      b = BASES[k],
      [harm, ...more] = this.pixArm(it),
      why = about(k, true);
    return {
      k,
      i: `<img class="wi" src="${itemIcon(it)}" alt="">`,
      n: b.n,
      s: `${harm}. ${why}`,
      t: `<b>${b.n}</b><p class="wh">${why}</p>${[dice(harm), b.range && `Reaches ${feet(b.range)}`, ...more]
        .filter(Boolean)
        .map(q => `<p>${q}</p>`)
        .join('')}`,
    };
  }
  styleTiles(c) {
    return stylesFor(c)
      .map(k => [k, STYLES[k]])
      .map(([k, q]) => ({ k, n: q.n, s: q.d, t: `<b>${q.n}</b><p class="wh">${q.d}</p><p><i>When:</i> ${q.w}</p>${words(q.d)}` }));
  }
  swornTiles() {
    return Object.entries(SWORN).map(([k, q]) => ({
      k,
      n: q.n,
      s: q.d,
      t: `<b>${q.n}</b><p class="wh">You gain +4 to hit them.</p><p>${q.d}</p><p>${q.w}</p>${words('+4 to hit')}`,
    }));
  }
  /** Rows on which a thief spends points. `P` is changed in place, and may not go below `low` or above `most` in any skill. */
  points(p, ch, P, total, low, most, done) {
    const sum = () => Object.values(P).reduce((a, b) => a + b, 0),
      L = el('div', 'pts'),
      chance = derive({ ...ch, pts: P }, {}).skills;
    for (const [k, q] of Object.entries(THIEVING)) {
      const e = el('div', 'sp', `<div><b>${q.n}</b><small>${q.d}</small></div><b class="pc">${chance[k]}%</b>`),
        m = el('div', 'pm'),
        mn = this.btn(
          '−',
          () => {
            if (P[k] - 5 < (low[k] || 0)) return this.warn('You cannot take away any more');
            P[k] -= 5;
            done();
          },
          'sm',
        ),
        pl = this.btn(
          '+',
          () => {
            if (sum() + 5 > total) return this.warn('Take some points away from another skill first');
            if (P[k] + 5 > most(k))
              return this.warn(`That is the most you can put into one skill at ${low === NONE ? 'the beginning' : 'this level'}`);
            P[k] += 5;
            done();
          },
          'sm',
        );
      mn.ariaLabel = `Five fewer points in ${q.n}`;
      pl.ariaLabel = `Five more points in ${q.n}`;
      m.append(mn, el('b', '', String(P[k] - (low[k] || 0))), pl);
      e.append(m);
      e._tip = () =>
        `<b>${q.n}</b><p class="wh">${q.d}</p><p>${q.w}</p><p class="sub">The number on the right is the chance in 100 that you succeed. It includes your race, your Dexterity and your armour.</p>`;
      L.append(e);
    }
    p.append(L);
    return total - sum();
  }
  /** Everything a new character chooses that belongs to the class: spells, skills, a fighting style, a sworn enemy and weapons. */
  p_choose(m) {
    const K = this.cr,
      cls = K.cls,
      casters = castersOf(cls),
      ch = this.make(1),
      first1 = c => Object.keys(SPELLS).filter(k => SPELLS[k].cls === c && SPELLS[k].lvl === 1),
      Q =
        K.pick?.cls === cls
          ? K.pick
          : (K.pick = {
              cls,
              // Cantrips, a book and a first day for each half that casts spells.
              by: Object.fromEntries(
                casters.map(c => [
                  c,
                  {
                    cant: [...CANTS[c]],
                    book: c === 'mage' ? [...START_SPELLS.mage] : first1(c),
                    memo: c === 'mage' ? { magicMissile: 1, sleep: 1 } : { cureLight: 1, bless: 1 },
                  },
                ]),
              ),
            }),
      key = ch.race,
      W = suggest(ch);
    if (Q.key !== key) Object.assign(Q, suggest(ch), { key });
    const p = el('section', 'panel choose');
    m.append(p);
    const re = () => {
        const y = p.scrollTop;
        this.draw();
        const q = $('#modal .choose');
        if (q) q.scrollTop = y;
      },
      left = [],
      head = (t, n) => p.append(el('h3', '', t + (n ? ` <span>${n}</span>` : ''))),
      note = t => p.append(el('p', 'note', t));
    p.append(
      el(
        'h2',
        '',
        {
          fighter: 'How does your fighter fight?',
          paladin: 'How does your paladin fight?',
          ranger: 'What does your ranger hunt?',
          thief: 'What is your thief good at?',
          cleric: 'Choose your prayers',
          mage: 'Choose your spells',
        }[cls] || `What does your ${CLASSES[cls].name.toLowerCase()} begin with?`,
      ),
    );
    const W0 = el(
      'div',
      'lost',
      `<h3>Before you begin: what can be lost for good</h3><ul>${LOSSES.map(s => `<li>${s}</li>`).join('')}</ul>`,
    );
    W0.role = 'note';
    p.append(W0);
    for (const kind of casters) {
      const B = Q.by[kind],
        mage = kind === 'mage',
        n = slotsOf(derive(ch, {}), kind)[0] || 1,
        first = Object.keys(B.memo)[0];
      for (const k in B.memo) if (!B.book.includes(k)) delete B.memo[k];
      const sum = () => Object.values(B.memo).reduce((a, b) => a + b, 0);
      while (sum() > n) {
        const k = Object.keys(B.memo).at(-1);
        if (--B.memo[k] < 1) delete B.memo[k];
      }
      if (!B.seen) {
        B.seen = 1;
        B.memo[first] += n - sum();
      }
      head(mage ? 'Cantrips' : 'Orisons', `${B.cant.length} of 2`);
      note(
        `${mage ? 'A cantrip is' : "An orison is a cleric's cantrip,"} a small spell that never runs out. You can exchange these later.`,
      );
      this.tiles(
        p,
        CANTRIPS.filter(k => SPELLS[k].cls === kind),
        B.cant,
        2,
        mage ? 'cantrips' : 'orisons',
        re,
        CANTS[kind],
      );
      if (mage) {
        head('Your spellbook', `${B.book.length} of 4`);
        note('These are the spells you know. You add another at every level, and you can copy more from scrolls.');
        this.tiles(p, first1(kind), B.book, 4, 'spells', re, START_SPELLS.mage);
      }
      head(
        casters.length > 1 ? `${mage ? 'Spells' : 'Prayers'} memorised for the first day` : 'Memorised for the first day',
        `${sum()} of ${n}`,
      );
      note(
        `${mage ? '' : 'A cleric knows every cleric spell, and prays for whichever will be needed. '}Each of these can be cast once before you rest. You can memorise the same spell more than once, and choose again every time you rest.`,
      );
      const L = el('div', 'pickl');
      for (const k of B.book) {
        const e = el(
            'div',
            'sp',
            `${glyph(k, SPELLS[k].col)}<div><b>${SPELLS[k].n}</b>${mage ? '' : `<small>${SPELL[k][0]}</small>`}</div>`,
          ),
          q = el('div', 'pm'),
          mn = this.btn(
            '−',
            () => {
              if (!B.memo[k]) return;
              if (--B.memo[k] < 1) delete B.memo[k];
              re();
            },
            'sm',
          ),
          pl = this.btn(
            '+',
            () => {
              if (sum() >= n) return this.warn('Take one away first');
              B.memo[k] = (B.memo[k] || 0) + 1;
              re();
            },
            'sm',
          );
        mn.ariaLabel = `Memorise one fewer ${SPELLS[k].n}`;
        pl.ariaLabel = `Memorise one more ${SPELLS[k].n}`;
        q.append(mn, el('b', '', String(B.memo[k] || 0)), pl);
        e.append(q);
        e._tip = () => this.spellTip(k, '', { st: { lv: 1 }, ch: { cls: kind } });
        L.append(e);
      }
      p.append(L);
      if (B.cant.length < 2) left.push(mage ? 'two cantrips' : 'two orisons');
      if (mage && B.book.length < 4) left.push('four spells for your book');
      if (sum() < n) left.push(casters.length > 1 ? `which ${mage ? 'spells' : 'prayers'} to memorise` : 'what to memorise');
    }
    if (Q.pts) {
      const n = POINTS.first - Object.values(Q.pts).reduce((a, b) => a + b, 0);
      head('Thief skills', `${n} points left`);
      note(
        'You have 60 points to share between four skills, and no more than 30 can go into any one of them. You receive 30 more at every level.',
      );
      this.points(p, ch, Q.pts, POINTS.first, NONE, () => POINTS.most, re);
      if (n) left.push('where to put the rest of your points');
    }
    if (Q.sworn) {
      head('Sworn enemy');
      note('You have hunted one kind of creature for most of your life, and you gain +4 to hit it. You cannot change this later.');
      this.oneOf(
        p,
        this.swornTiles(),
        Q.sworn,
        k => {
          Q.sworn = k;
          re();
        },
        W.sworn,
      );
    }
    head('First weapon');
    note(
      isA(K, 'fighter')
        ? 'This is the weapon in your hand when the story begins. You can use nearly every other weapon that you find or buy.'
        : 'This is the weapon in your hand when the story begins. You can buy or find others.',
    );
    this.oneOf(
      p,
      mains(ch).map(k => this.weaponTile(k)),
      Q.main,
      k => {
        Q.main = k;
        if (Q.alt === k) Q.alt = alts(ch, k)[0];
        re();
      },
      W.main,
    );
    head('Weapon in reserve');
    note('You carry this as well, and you can change to it at any time by pressing ' + this.keyOf('swap') + '.');
    this.oneOf(
      p,
      alts(ch, Q.main).map(k => this.weaponTile(k)),
      Q.alt,
      k => {
        Q.alt = k;
        re();
      },
      W.alt,
    );
    const o = outfit(ch, Q),
      names = q =>
        [q.main, q.off]
          .filter(Boolean)
          .map(i => i.name)
          .join(' and ');
    p.append(el('p', 'sumup', `You will begin with: <b>${names(o.one)}</b>, and in reserve: <b>${names(o.two)}</b>.`));
    const f = el('footer'),
      go = this.btn(
        'Begin',
        () => {
          if (left.length) return this.warn(`You must still choose ${left.join(' and ')}`);
          this.begin();
        },
        'pri' + (left.length ? ' none' : ''),
      );
    f.append(
      this.btn('Back', () => this.open('create')),
      go,
    );
    p.append(f);
  }
  /** What a character from an older save, or a companion, has not chosen yet. */
  unset(c) {
    return [stylesFor(c).length && !c.style && 'style', isA(c, 'ranger') && !c.sworn && 'sworn', isA(c, 'thief') && !c.pts && 'pts'].filter(
      Boolean,
    );
  }
  p_train(m) {
    const g = this.g,
      a = this.arg,
      c = a.ch,
      need = this.unset(c),
      lim = pointsAt(c.level);
    if (this.tr?.a !== a) {
      const pts = {};
      if (need.includes('pts')) {
        Object.assign(pts, suggest(c).pts);
        for (let i = 1; i < c.level; i++) Object.assign(pts, addPoints(pts, LEVEL_POINTS));
      }
      this.tr = { a, pts };
    }
    const Q = this.tr,
      p = el('section', 'panel choose');
    m.append(p);
    const re = () => {
      const y = p.scrollTop;
      this.draw();
      const q = $('#modal .choose');
      if (q) q.scrollTop = y;
    };
    let ok = true;
    p.append(
      el('h2', '', `${esc(c.name)}'s training`),
      el('p', 'note', 'You can choose this once, and it lasts for the rest of the game.'),
    );
    if (need.includes('style')) {
      p.append(el('h3', '', 'Fighting style'));
      this.oneOf(p, this.styleTiles(c), Q.style, k => {
        Q.style = k;
        re();
      });
      ok &&= !!Q.style;
    }
    if (need.includes('sworn')) {
      p.append(el('h3', '', 'Sworn enemy'));
      this.oneOf(p, this.swornTiles(), Q.sworn, k => {
        Q.sworn = k;
        re();
      });
      ok &&= !!Q.sworn;
    }
    if (need.includes('pts')) {
      const n = lim.total - Object.values(Q.pts).reduce((x, y) => x + y, 0);
      p.append(
        el('h3', '', `Thief skills <span>${n} points left</span>`),
        el(
          'p',
          'note',
          `At level ${c.level}, there are ${lim.total} points to share, and no more than ${lim.most} can go into any one skill.`,
        ),
      );
      this.points(p, c, Q.pts, lim.total, NONE, () => lim.most, re);
      ok &&= !n;
    }
    const f = el('footer');
    f.append(
      this.btn('Back', () => this.open('spells')),
      this.btn(
        'Keep this',
        () => {
          if (!ok) return this.warn('There is still something to choose');
          if (g.inFight) return this.warn('You cannot do this during a fight');
          if (Q.style) c.style = Q.style;
          if (Q.sworn) c.sworn = Q.sworn;
          if (need.includes('pts')) c.pts = { ...Q.pts };
          this.tr = null;
          a.refresh();
          S.magic();
          this.dirty = true;
          this.open('spells');
        },
        'pri' + (ok ? '' : ' none'),
      ),
    );
    p.append(f);
  }
  /** A mage from an older save, who never chose the first four spells, may do it once. */
  p_rebook(m) {
    const g = this.g,
      a = this.arg,
      c = a.ch,
      Q = this.rb?.a === a ? this.rb : (this.rb = { a, L: [...START_SPELLS.mage] }),
      p = el('section', 'panel choose');
    m.append(p);
    const L = Object.keys(SPELLS).filter(
      k => SPELLS[k].cls === 'mage' && SPELLS[k].lvl === 1 && (START_SPELLS.mage.includes(k) || !c.known.includes(k)),
    );
    p.append(
      el('h2', '', 'Choose your first four spells'),
      el(
        'p',
        'note',
        `${esc(c.name)} began with four spells that you did not choose. You can choose them now, but only once. Anything new must be memorised, and you must rest before you can cast it.`,
      ),
      el('h3', '', `Spells <span>${Q.L.length} of 4</span>`),
    );
    this.tiles(p, L, Q.L, 4, 'spells', () => this.draw());
    const f = el('footer');
    f.append(
      this.btn('Back', () => this.open('spells')),
      this.btn(
        'Keep these four',
        () => {
          if (Q.L.length < 4) return this.warn('You must choose four spells');
          if (g.inFight) return this.warn('You cannot do this during a fight');
          g.rebook(a, Q.L);
          this.rb = null;
          S.magic();
          this.open('spells');
        },
        'pri',
      ),
    );
    p.append(f);
  }
  make(pv) {
    const K = this.cr,
      look = lookOf(K.cls, K.race, K.sex, K.look),
      ch = makeCharacter({
        name: K.name.trim() || { f: 'Marrin', m: 'Aldric' }[K.sex],
        race: K.race,
        cls: K.cls,
        sex: K.sex,
        align: K.align,
        ab: K.ab,
        look,
      }),
      Q = K.pick?.cls === K.cls ? K.pick : null;
    adopt(ch);
    if (Q?.main && !pv) {
      ch.kit = { main: Q.main, alt: Q.alt };
      if (Q.sworn) ch.sworn = Q.sworn;
      if (Q.pts) ch.pts = { ...Q.pts };
    }
    const B = Object.values(Q?.by || {});
    if (B.length && !pv) {
      ch.cant = B.flatMap(b => b.cant);
      if (Q.by.mage) {
        ch.known = [...Q.by.mage.book];
        ch.chosen = 1;
      }
      ch.memo = Object.assign({}, ...B.map(b => b.memo));
    }
    return ch;
  }
  /** Text with nothing else on the screen but the town behind it, one page at a time. `last` is what the button on the last page says, and `out` is what Escape does on the first. */
  tell(L, last, done, out = () => {}) {
    let i = 0;
    const m = $('#modal');
    this.panel = 'intro';
    this.storyOn = () => {
      if (i + 1 < L.length) {
        i++;
        show();
        if (i === 1) S.toll(0.5);
      } else done();
    };
    this.storyBack = () => {
      if (i) {
        i--;
        show();
      } else out();
    };
    const show = () => {
      this.drew = null;
      this.spots = {};
      m.className = 'on m-ending finale';
      m.innerHTML = '';
      const p = el('section', 'end story'),
        r = el('div', 'two');
      m.append(p);
      p.append(el('p', 'st', esc(curly(L[i]))));
      p.lastChild.id = 'modal-title';
      p.setAttribute('aria-labelledby', 'modal-title');
      r.append(this.btn(i + 1 < L.length ? 'Go on' : last, () => this.storyOn(), 'pri'));
      if (i + 1 < L.length) r.append(this.btn('Skip', done));
      p.append(r);
      this.settle(m, null, true);
    };
    show();
  }
  /** A new game begins with the story, and only then asks who it is about. */
  newGame(n = null) {
    this.g.into = n;
    this.whole();
    const clear = () => {
        this.g.reset();
        this.startTitle?.();
      },
      create = () => {
        clear();
        this.open('create');
      };
    this.fade(
      'The Ninth Bell',
      () => {
        this.endTitle?.();
        this.g.prologue();
        this.tell(OPENING, 'Create a character', create, () => {
          clear();
          this.open('title');
        });
      },
      '',
      true,
      e => {
        console.error(e);
        create();
      },
    );
  }
}
Object.assign(UI.prototype, DoorUI, TalentUI, BattleUI, Panels, News, Access);
