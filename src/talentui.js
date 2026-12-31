// The page with the talents of everybody in the party: the tree on the left, and everything about the chosen one on the right.
import { S } from './audio.js';
import { SPELLS } from './data.js';
import { SKILLS } from './combat.js';
import {
  TREE,
  MASTERY,
  MASTER_LEVEL,
  TALENTS,
  OLD,
  before,
  cost,
  isMastery,
  named,
  pointsOf,
  owed,
  whyNot,
  mayReturn,
  knows,
} from './talents.js';
import { dice, words } from './tips.js';
import { CLASSES } from './rules.js';
import { isPair, partsOf } from '../pixel/classes.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const el = (t, c = '', h = '') => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (h) e.innerHTML = h;
  return e;
};
/** Drawings for talents, on the same grid as the spell glyphs. */
export const TG = {
  follow: 'M4 18 14 8M11 5l6 6M8 21l3-3M17 14l4 4M21 13v5h-5',
  challenge: 'M5 9v6l9 5V4zM5 9H3v6h2M17 9c1.500 1.500 1.500 4.500 0 6M19.500 6.500c3 3 3 8 0 11',
  tough: 'M12 20C5 15 3 11 4.500 7.500 6 4.500 10 4.500 12 8c2-3.500 6-3.500 7.500-.5C21 11 19 15 12 20zM12 11v5M9.500 13.500h5',
  heavy: 'M5 5h9v6H5zM14 7h3v2h-3M9.500 11v10',
  riposte: 'M4 20 17 7M14 4l6 6M20 20l-6-6M4 4l5 5M7 15l3 3',
  shieldwall: 'M3 6l5-2 5 2v6c0 4-2 6-5 8-3-2-5-4-5-8zM13 5l3-1 5 2v6c0 4-2 6-5 8l-2-1.500',
  aim: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 1v5M12 18v5M1 12h5M18 12h5',
  laststand: 'M6 21V4M6 4c4-2 7 2 12 0v9c-5 2-8-2-12 0M3 21h7',
  smoke: 'M7 18a4 4 0 0 1-1-8 5 5 0 0 1 9-3 4.500 4.500 0 0 1 4 8M9 21c2-1 2-3 0-4M14 21c2-1 2-3 0-4',
  opportune: 'M8 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM3 20c0-5 2-7 5-7M21 5 12 16M12 16l-1 4 4-1zM18 5h3v3',
  venom: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM9.500 13h.1M14.500 13h.1M10 17h4',
  evasion: 'M4 7h9M2 12h8M5 17h6M16 5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM15 10l-2 5 4 2-1 5M15 10l5 3',
  lucky: 'M6 9c-3-5 1-6 2-3h8c1-3 5-2 2 3 1 6-2 11-6 11S5 15 6 9zM9.500 11.500h.1M14.500 11.500h.1M11 15h2',
  quick: 'M5 19 15 9M9 21 19 11M14 5l5 5M3 8h5M4 12h3',
  deft: 'M8 5a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM11 12l9 8M17 17l2-2M14.500 15l2-2',
  mercy: 'M12 4v8M8 8h8M4 14c3-1 5 1 7 1h3M4 20c5 1 9 1 12-1l5-5c-1-2-3-1-5 1',
  radiance: 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3',
  sanctuary: 'M4 21V11c0-5 4-8 8-9 4 1 8 4 8 9v10M9 21v-7c0-2 1-3 3-4 2 1 3 2 3 4v7M2 21h20',
  devotion: 'M4 5c3-1.500 6-1 8 1 2-2 5-2.500 8-1v14c-3-1.500-6-1-8 1-2-2-5-2.500-8-1zM12 9v7M9.500 11.500h5',
  warpriest: 'M12 21V9M8 3h8l1 3-1 3H8L7 6zM8 14l-4 3M16 14l4 3',
  aegis: 'M12 2l8 3v7c0 5-3 8-8 10-5-2-8-5-8-10V5zM12 7v9M8 11h8',
  memory: 'M12 4c-5-2-9 1-8 6-2 4 2 8 8 7M12 4c5-2 9 1 8 6 2 4-2 8-8 7M12 4v17M8 9c2 0 2 2 4 2M16 9c-2 0-2 2-4 2',
  fork: 'M12 22v-8M12 14 6 8l2-1-3-5M12 14l6-6-2-1 3-5',
  focus: 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM12 2v2M12 20v2',
  blink: 'M5 20v-8M3 14l2-2 2 2M9 5h.1M12 8h.1M15 11h.1M12 4h.1M18 8h.1M19 20c-3 0-4-2-4-4s2-3 4-3M19 13v7',
  pyre: 'M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-3 2-6 1-10z',
  ward: 'M12 2l9 6v8l-9 6-9-6V8zM12 7l4.500 3v4L12 17l-4.500-3v-4z',
  kindle: 'M12 22v-8M12 14 6 8l2-1-3-5M12 14l6-6-2-1 3-5',
  sculpt:
    'M12 3a9 9 0 1 0 .1 0M9 10a1.500 1.500 0 1 0 .1 0M15 10a1.500 1.500 0 1 0 .1 0M6.500 17c0-2 1-3 2.500-3s2.500 1 2.500 3M12.500 17c0-2 1-3 2.500-3s2.500 1 2.500 3',
  bolts: 'M4 7h12M13 4l4 3-4 3M4 17h7M17 13v8M13 17h8',
  extend: 'M12 3a9 9 0 1 0 9 9M12 7v5l3 2M16 4l5 1-1 5',
  inferno: 'M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-3 2-6 1-10z',
  twin: 'M11 3 5 12h5l-2 7 7-10h-5zM17 5l4 4M18 12h4M16 17l4 3',
  wall: 'M3 6l5-2 5 2v6c0 4-2 6-5 8-3-2-5-4-5-8zM13 5l3-1 5 2v6c0 4-2 6-5 8l-2-1.500',
  cleave: 'M4 18 14 8M11 5l6 6M8 21l3-3M17 14l4 4M21 13v5h-5',
  ram: 'M3 12h9M9 8l4 4-4 4M16 4v16M19 6l2-2M19 12h3M19 18l2 2',
  unbroken: 'M12 3l7 3c0 7-2 12-7 15-5-3-7-8-7-15zM12 3l-2 6 4 3-3 5',
  whirl: 'M12 12a2 2 0 1 1 2 2c-4 1-7-2-6-6 1-4 7-5 10-2 4 4 2 11-3 13-3 1-6 1-9-1M4 21l2-3 3 2',
  dusk: 'M17 14A7 7 0 1 1 10 5a6 6 0 0 0 7 9zM3 21h18M16 5h.1M20 9h.1',
  steady: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 1v5M12 18v5M1 12h5M18 12h5',
  triple: 'M4 20 10 8l2 1zM10 20l5-12 2 1zM16 20l4-11M9 6l5 2M14 6l5 2',
  fleet: 'M4 7h7M2 12h6M4 17h7M12 6l6 6-6 6M17 6l5 6-5 6',
  pin: 'M8 3v9l-2 8h5M15 3v9l1 8h4M2 15h15M14 12l3 3-3 3',
  deathblow: 'M7 11c0-9 10-9 10 0 0 2-1 3-2 4v3H9v-3c-1-1-2-2-2-4zM10 11h.1M14 11h.1M4 21 20 5M18 4l3 3',
  volley: 'M4 21 9 9M7 10l2-3 2 4M10 21l2-14M10 8l2-4 2 4M16 21l1-12M14.500 10l2.500-3 2 4M3 21h18',
  balm: 'M12 4v8M8 8h8M4 14c3-1 5 1 7 1h3M4 20c5 1 9 1 12-1l5-5c-1-2-3-1-5 1',
  scour: 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3',
  circle: 'M12 3a9 9 0 1 0 .1 0M12 8v8M8 12h8',
  smite: 'M12 1v6M8 3l2 3M16 3l-2 3M7 9h10v5H7zM12 14v8',
  miracle: 'M12 21C5 16 3 12 5 8.500c2-3 6-2 7 .5 1-2.500 5-3.500 7-.5 2 3.500 0 7.500-7 12.500zM12 1v4M5 3l2 2M19 3l-2 2',
  light: 'M9 2v15M15 2v15M12 2v13M4 20c4-3 12-3 16 0M7 22h10',
  grace: 'M12 3v7M8.500 6.500h7M5 21v-6l3-3v5M19 21v-6l-3-3v5M8 21v-3l4-3 4 3v3',
  blades: 'M4 20 17 7M14 4l6 6M20 20 7 7M4 10l6-6',
  ambush: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM12 11v5M12 19h.1',
  hunt: 'M12 20c-4 0-5-2-3.500-4.500S11 12 12 12s2 1 3.500 3.500S16 20 12 20zM5 10v2M9.500 5v3M14.500 5v3M19 10v2',
  sentry: 'M4 21V9l3-2V4h3v3h4V4h3v3l3 2v12M9 21v-6c0-2 6-2 6 0v6',
  surge: 'M3 8c4-4 7 3 11 0 2-2 0-5-2-4M3 13c6-3 10 3 16 0 3-2 1-6-2-5M3 18c4-3 6 2 10 0',
  shelter: 'M12 2l8 3v7c0 5-3 8-8 10-5-2-8-5-8-10V5zM10 10a2 2 0 1 0 .1-4M8 17c0-4 5-4 5 0M15 11h.1',
  triumph: 'M7 3h10v6a5 5 0 0 1-10 0zM7 5H3c0 4 2 5 4 5M17 5h4c0 4-2 5-4 5M12 14v4M8 21h8M9 18h6',
  split: 'M3 12h7M10 12l8-7M13 5h5v5M10 12l8 7M13 19h5v-5',
  dawn: 'M3 18h18M6 18a6 6 0 0 1 12 0M12 5v4M4 9l3 3M20 9l-3 3M7 22h10',
  notyet: 'M12 3c4 0 5 4 5 8 0 3 1 4 2 6H5c1-2 2-3 2-6 0-4 1-8 5-8zM9 21h6M4 4l16 16',
  swift: 'M12 3c-2 4-4 7-4 11l4 4 4-4c0-4-2-7-4-11zM2 8h3M1 13h4M19 8h3M19 13h4',
  ghost: 'M6 21V10c0-9 12-9 12 0v11l-3-2-3 2-3-2zM10 10h.1M14 10h.1',
  numb: 'M12 2v20M3.500 7l17 10M20.500 7l-17 10M9.500 4 12 6.500 14.500 4M9.500 20l2.500-2.500 2.500 2.500',
  after: 'M10 2 4 12h5l-2 8 7-11H9zM18 5h.1M20 11h.1M17 16h.1M21 18h.1M15 21h.1',
  rekindle:
    'M12 7c.500 3 4 4 4 7a4 4 0 0 1-8 0c0-2 1.500-2.500 2-4 1 .500 1.500 1 2-3zM4 8a9 9 0 0 1 15-2M20 3v4h-4M20 16a9 9 0 0 1-15 2M4 21v-4h4',
};

const icon = k =>
  `<svg class="gly" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${TG[k]}"/></svg>`;
const points = n => (n === 1 ? '1 point' : `${n} points`);
/** What a talent is, before its description is read. */
const kindOf = T => (T.ab ? 'A new skill' : T.base ? `Improves ${SKILLS[T.base].n}` : T.kind || 'Works by itself');
/** The rows from top to bottom. The last one holds the masteries. */
const rowsOf = cls => [...TREE[cls], MASTERY[cls]];
/** The middle of card `i` of a row of `n`, in hundredths of the width. */
const midOf = (i, n) => (n === 3 ? [16.67, 50, 83.33] : [33.33, 66.67])[i];

/** Mixed into UI. */
export const TalentUI = {
  /** `arg` is whoever the page opens with. */
  p_talent(m) {
    const g = this.g,
      p = this.frameP(m, 'Talents', 'talent');
    if (this.arg) {
      this.who = Math.max(0, g.party.indexOf(this.arg));
      this.arg = null;
    }
    const a = this.tabs(p),
      c = a.ch,
      halves = isPair(c.cls) ? partsOf(c.cls) : null,
      free = h => TREE[h].flat().some(k => !whyNot(c, k));
    // Somebody of two classes has a tree for each, and no masteries. One tree is shown at a time.
    if (halves && !halves.includes(this.half)) this.half = halves.find(free) || halves[0];
    const R = halves ? TREE[this.half] : rowsOf(c.cls),
      all = R.flat(),
      left = pointsOf(c),
      open = owed(c);
    if (!all.includes(this.tal)) this.tal = all.find(k => !whyNot(c, k)) || all[0];
    p.append(
      el(
        'p',
        'sub',
        open
          ? `${esc(c.name)} has ${points(left)} to spend.`
          : left
            ? `${esc(c.name)} has ${points(left)}, and needs one more for the third row.`
            : `${esc(c.name)} has no points left. Every level up to the eighth brings one.`,
      ),
    );
    if (halves) {
      const s = el('div', 'seg halves');
      for (const h of halves) {
        const b = el('button', h === this.half ? 'on' : '', CLASSES[h].name);
        b.ariaPressed = h === this.half;
        b.onclick = () => {
          this.half = h;
          S.click();
          this.draw();
        };
        s.append(b);
      }
      p.append(s);
    }
    const W = el('div', 'tree'),
      G = el('div', 'rows' + (halves ? ' three' : '')),
      deep = 100 / R.length;
    W.append(G);
    let wires = '';
    R.slice(0, 3).forEach((row, r) =>
      row.forEach((k, i) => {
        for (const q of before(k, c.cls)) {
          const o = R[r - 1],
            on = knows(c, q);
          wires += `<line class="${on && knows(c, k) ? 'full' : on ? 'half' : ''}" x1="${midOf(o.indexOf(q), o.length)}" y1="${r * deep - 6}" x2="${midOf(i, row.length)}" y2="${r * deep + 6}"/>`;
        }
      }),
    );
    G.innerHTML = `<svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${wires}</svg>`;
    R.forEach((row, r) => {
      const L = el('div', 'row' + (r === 3 ? ' last' : ''));
      for (const k of row) L.append(this.talentCard(a, k));
      G.append(L);
    });
    W.append(this.talentDetail(a, this.tal));
    p.append(W);
    if (c.tal?.length) {
      const e = el(
        'p',
        'note',
        `Kept from an earlier version of the game: ${c.tal.map(k => OLD[k].n).join(', ')}. ${c.tal.length > 1 ? 'Each of these has cost one point' : 'It has cost one point'}.`,
      );
      e._tip = () => c.tal.map(k => `<b>${OLD[k].n}</b><p>${OLD[k].d}</p>`).join('');
      p.append(e);
    }
  },
  talentCard(a, k) {
    const c = a.ch,
      T = TALENTS[k],
      got = knows(c, k),
      no = whyNot(c, k),
      state = got ? 'Learned' : /^Only one/.test(no) ? 'Closed' : /^Opens/.test(no) ? `Level ${MASTER_LEVEL}` : points(cost(k, c.cls)),
      b = el(
        'button',
        'tal' + (got ? ' had' : no ? ' shut' : ' can') + (k === this.tal ? ' on' : ''),
        `${icon(k)}<span><b>${T.n}</b><em>${state}</em></span>`,
      );
    b.ariaPressed = k === this.tal;
    b.onclick = () => {
      if (this.tal === k) return;
      this.tal = k;
      S.click();
      this.draw();
    };
    b.ondblclick = () => this.takeTalent(a, k);
    return b;
  },
  talentDetail(a, k) {
    const c = a.ch,
      T = TALENTS[k],
      got = knows(c, k),
      no = whyNot(c, k),
      n = cost(k, c.cls),
      text = named(T.d, esc(c.name)),
      e = el('div', 'about'),
      // Which of the spells that this person has it would work with.
      with_ = T.for?.filter(s => (SPELLS[s].lvl ? c.known?.includes(s) : this.g.cantrips(a).includes(s))).map(s => SPELLS[s].n);
    e.innerHTML = `<h3>${icon(k)}${T.n}</h3><p class="sub">${kindOf(T)}</p><p>${dice(text)}</p>${with_ ? `<p class="with">${with_.length ? `Works with: ${with_.join(', ')}.` : 'None of the spells known now is one of these.'}</p>` : ''}${words(text)}`;
    const foot = el('div', 'foot');
    if (got) {
      foot.append(el('p', 'ok', 'Learned'));
      if (mayReturn(c, k))
        foot.append(
          el('p', 'note', 'It can be taken back until the next fight is won.'),
          this.btn('Take it back', () => {
            if (this.g.returnTalent(a, k)) this.draw();
          }),
        );
    } else {
      foot.append(
        el(
          'p',
          'note',
          `Costs ${points(n)}.${n > 1 ? ' Only one of the two in the third row can be learned.' : isMastery(k) ? ' Only one of the two can be learned.' : ''}`,
        ),
      );
      if (no) foot.append(el('p', 'no', no + '.'));
      else foot.append(this.btn(`Learn ${T.n}`, () => this.takeTalent(a, k), 'pri'));
    }
    e.append(foot);
    return e;
  },
  takeTalent(a, k) {
    if (!this.g.learnTalent(a, k)) return;
    S.level();
    this.toast(TALENTS[k].n, TALENTS[k].ab ? 'It has been added to the bar' : '');
    this.tal = k;
    this.draw();
  },
  /** The list in the spellbook, and the way to the tree. */
  talentList(p, a) {
    const c = a.ch;
    p.append(el('h3', '', 'Talents'));
    const L = el('div', 'skl'),
      put = (k, T) => {
        const d = named(T.d, esc(c.name)),
          e = el('div', 'sp', `${icon(k)}<div><b>${T.n}</b><p>${d}</p></div>`);
        e._tip = () => `<b>${T.n}</b><p>${dice(d)}</p>${words(d)}`;
        L.append(e);
      };
    for (const k of c.talents || []) put(k, TALENTS[k]);
    for (const k of c.tal || []) put(k, OLD[k]);
    if (L.children.length) p.append(L);
    const n = owed(c);
    p.append(this.btn(n ? `Choose talents (${points(n)})` : 'See all talents', () => this.open('talent', a), n ? 'pri' : ''));
  },
};
