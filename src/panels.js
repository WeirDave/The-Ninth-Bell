// Panels for talents, saved games, the introduction of a boss, and the end of the story.
import { still } from './motion.js';
import { TALENTS, AT, talentsFor, owed } from './talents.js';
import { CLASSES, RACES } from './rules.js';
import { DIFF } from './data.js';
import { STRENGTH } from './measure.js';
import { SCENES } from './scenes.js';
import { portrait } from './icons.js';
import { Game, OWN, SLOTS } from './game.js';
import { download, fileName, pick } from '../pixel/keep.js';
import { S, bell } from './audio.js';
import { canFill, fill } from '../pixel/window.js';
import { dice, words } from './tips.js';
import { MODES } from './turns.js';
import { press } from './access.js';

const $ = s => document.querySelector(s),
  esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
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
};
const icon = k =>
  `<svg class="gly" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${TG[k]}"/></svg>`;
const spell = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || n;

export const Panels = {
  // ---- talents ----
  p_talent(m) {
    const g = this.g,
      h = g.hero,
      c = h.ch,
      n = owed(c),
      p = this.frameP(m, n > 1 ? `Choose ${spell(n)} talents` : 'Choose a talent', 'talent');
    p.append(
      el(
        'p',
        'sub',
        `${esc(c.name)} learns something new at levels ${AT.slice(0, -1).join(', ')} and ${AT.at(-1)}. A talent is for life, so take your time.`,
      ),
    );
    const G = el('div', 'tals');
    for (const k of talentsFor(CLASSES[c.cls].group)) {
      const T = TALENTS[k],
        had = c.tal?.includes(k),
        b = el(
          'button',
          'tal' + (had ? ' had' : ''),
          `${icon(k)}<b>${T.n}</b>${T.skill ? '<em>New skill</em>' : ''}${had ? '<em>Learned</em>' : ''}<p>${T.d}</p>`,
        );
      b._tip = () => `<b>${T.n}</b><p>${dice(T.d)}</p>${words(T.d) || '<p class="sub">You keep a talent for the rest of the game.</p>'}`;
      b.disabled = had || n < 1;
      b.onclick = () => {
        if (!g.learnTalent(h, k)) return;
        S.level();
        this.toast(T.n, T.skill ? 'It has been added to your bar' : '');
        if (owed(c) > 0) this.open('talent');
        else this.closeAll();
      };
      G.append(b);
    }
    p.append(G);
  },
  /** The list in the spellbook. */
  talentList(p, c) {
    if (!c.tal?.length) return;
    p.append(el('h3', '', 'Talents'));
    const L = el('div', 'skl');
    for (const k of c.tal) {
      const e = el('div', 'sp', `${icon(k)}<div><b>${TALENTS[k].n}</b><p>${TALENTS[k].d}</p></div>`);
      e._tip = () => `<b>${TALENTS[k].n}</b><p>${dice(TALENTS[k].d)}</p>${words(TALENTS[k].d)}`;
      L.append(e);
    }
    p.append(L);
  },

  // ---- a boss comes into view ----
  reveal(a) {
    const E = $('#intro');
    document.body.classList.toggle('cine', !!a);
    if (!a) {
      E.classList.remove('on');
      return;
    }
    E.innerHTML = `<i></i><i></i><div><h1>${esc(a.name)}</h1><p>${esc(a.M.title || '')}</p></div>`;
    E.classList.add('on');
  },

  // ---- saved games ----
  slots(p, mode) {
    const g = this.g;
    for (const [k, n] of SLOTS) {
      if (mode === 'save' && OWN.includes(k)) continue;
      const s = Game.peek(k),
        bad = !s && Game.broken(k);
      if (k === 'before' && !s && !bad) continue;
      if (this.sure === k) {
        p.append(this.replacing(k, n, s, mode));
        continue;
      }
      let b;
      try {
        b = this.slot(n, s, bad);
      } catch (e) {
        console.error(e);
        b = this.slot(n, null, true);
      }
      b.disabled = mode === 'load' && !s;
      b.onclick = () => {
        S.click();
        if (mode === 'save') {
          if (s || bad) {
            this.sure = k;
            this.draw();
          } else this.saveTo(k, n);
        } else {
          if (!g.playing) this.whole();
          this.closeAll(true);
          this.loading(k);
        }
      };
      p.append(b);
      if (bad && mode === 'load') {
        const r = el('div', 'files');
        r.append(
          this.btn(
            'Save the unreadable one to a file',
            () => {
              try {
                download(fileName(n), Game.toFile([k]));
              } catch {
                this.warn('The browser could not save the file');
              }
            },
            'sm',
          ),
        );
        p.append(r);
      }
    }
    this.files(p);
  },
  saveTo(k, n) {
    if (this.g.trySave(k)) {
      this.toast('Saved', n);
      this.closeAll();
    }
  },
  /** The question before a saved game is replaced, in the place of its slot. */
  replacing(k, n, s) {
    const e = el(
      'div',
      'save empty',
      `<span><b>Replace ${n}?</b><i>${s ? `${esc(s.name)}, level ${esc(s.level)}, is lost.` : 'The save that cannot be read is lost.'}</i></span>`,
    );
    e.append(
      this.btn(
        'Yes, replace it',
        () => {
          this.sure = null;
          this.saveTo(k, n);
        },
        'sm pri',
      ),
      this.btn(
        'No',
        () => {
          this.sure = null;
          this.draw();
        },
        'sm',
      ),
    );
    return e;
  },
  /** A slot in the list. */
  slot(n, s, bad) {
    const mn = s ? Math.floor((s.time || 0) / 60) : 0;
    return el(
      'button',
      'save' + (s ? '' : ' empty'),
      s
        ? `<span class="faces">${s.party
            .map(q => {
              let f = '';
              try {
                f = portrait(q.ch);
              } catch {
                /* the game can be loaded without its picture */
              }
              return f && `<img src="${f}" alt=""${q.dead ? ' class="dead"' : ''}>`;
            })
            .join(
              '',
            )}</span><span><b>${esc(s.name)}</b><i>${CLASSES[s.cls].name}, level ${esc(s.level)}. ${esc(s.place)}</i><small>${n}. ${new Date(s.when).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}. Played for ${mn < 60 ? `${mn} minute${mn === 1 ? '' : 's'}` : `${Math.floor(mn / 60)} h ${mn % 60} min`}${(STRENGTH[s.diffId] || DIFF[s.diffId])?.n ? `. ${(STRENGTH[s.diffId] || DIFF[s.diffId]).n}` : ''}</small></span>`
        : `<span><b>${n}</b><i>${bad ? 'This save cannot be read' : 'Empty'}</i></span>`,
    );
  },
  /** The saved games as a file. Loading one is for the title only: during a game the next autosave would take its place. */
  files(p) {
    const g = this.g,
      any = () => SLOTS.some(([k]) => Game.raw(k)),
      says = el(
        'p',
        'note',
        'The games are saved in this browser, on this device, and are sent nowhere. They are lost if the data of the browser is cleared. A file keeps a copy of them.',
      ),
      row = el('div', 'files');
    p.append(says, row);
    const save = this.btn(
      'Save to a file',
      () => {
        try {
          download(fileName((Game.peek('auto') || g.hero)?.name), Game.toFile());
          says.textContent = 'All saved games are in the file. It is with the downloads of the browser.';
        } catch {
          says.textContent = 'The browser could not save the file.';
        }
      },
      'sm',
    );
    save.disabled = !any();
    row.append(save);
    if (g.playing) return;
    row.append(
      this.btn(
        'Load from a file',
        () =>
          pick(t => {
            const { games: L, why } = Game.fromFile(t);
            if (why) {
              says.textContent = why;
              return;
            }
            const name = k => SLOTS.find(q => q[0] === k)[1],
              ks = SLOTS.map(q => q[0]).filter(k => L[k]),
              lost = ks.filter(k => Game.raw(k));
            says.textContent = `The file holds: ${ks.map(k => `${name(k)} (${L[k].name}, level ${L[k].level})`).join(', ')}. ${lost.length ? `What is saved here in ${lost.map(name).join(', ')} is lost.` : 'Nothing that is saved here is lost.'}`;
            this.sure = 'file';
            row.replaceChildren(
              this.btn(
                'Yes, load it',
                () => {
                  if (Game.restore(L)) this.open('saves', 'load');
                  else says.textContent = 'The browser could not save all of these games.';
                },
                'sm pri',
              ),
              this.btn('No', () => this.open('saves', 'load'), 'sm'),
            );
          }),
        'sm',
      ),
    );
  },

  // ---- the end ----
  ending(L, done) {
    let i = 0;
    const g = this.g;
    this.closeAll(true);
    $('#banner').classList.remove('on');
    this.panel = 'ending';
    this.hud(false);
    const m = $('#modal'),
      face = id => {
        const c = g.companions[id]?.ch || g.party.find(p => p.cid === id)?.ch;
        return c ? `<img src="${portrait(c)}" alt="">` : '';
      };
    const step = () => {
      m.className = 'on m-ending finale';
      m.innerHTML = '';
      const p = el('section', 'end story');
      m.append(p);
      if (i < L.length) {
        const q = L[i],
          t = q.t || q;
        if (q.who) p.append(el('div', 'whom', face(q.who)));
        p.append(el('p', 'st', esc(t)));
        i++;
        p.append(this.btn(i < L.length ? 'Go on' : 'The end', step));
        this.settle(m, null, i > 1);
        if (i > 1) bell(110, 0.12, 5);
        return;
      }
      const mn = Math.round(g.time / 60),
        sc = Object.keys(SCENES)
          .map(k => g.deed(k))
          .filter(Boolean),
        calm = sc.filter(v => v !== 'slain' && v !== 'fight').length,
        home = Object.keys(g.companions).filter(k => !g.companions[k].dead && !g.party.some(q => q.cid === k && q.dead)).length,
        T = [
          ['Enemies laid to rest', g.stats.kills],
          ['Nights beside a fire', g.flags.nights || 0],
          ['Encounters settled without a fight', `${calm} of ${Object.keys(SCENES).filter(k => SCENES[k].fig || SCENES[k].near).length}`],
          ['Companions who came home', home],
          ['Time', `${Math.floor(mn / 60)} h ${mn % 60} min`],
        ];
      p.classList.add('tally');
      p.innerHTML = `<h1>The Ninth Bell</h1><div class="whom">${[g.hero.ch, ...g.party.filter(q => q.cid).map(q => q.ch)].map(c => `<img src="${portrait(c)}" alt="">`).join('')}</div><p>${esc(g.hero.name)}, ${RACES[g.hero.ch.race].name} ${CLASSES[g.hero.ch.cls].name}, level ${g.hero.ch.level}</p><dl>${T.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
      p.append(
        this.btn(
          'Return to Vessen',
          () => {
            this.closeAll(true);
            this.hud(true);
            done();
          },
          'pri',
        ),
      );
      this.settle(m, null, true);
    };
    step();
  },

  // ---- settings ----
  applyOpt() {
    document.documentElement.style.setProperty('--tz', this.g.opt.text || 1);
    if (this.g.fx) this.g.fx.tz = this.g.opt.text || 1;
    document.body.classList.toggle('still', still(this.g.opt));
    this.layout();
  },
  /** A row of choices. */
  seg(p, name, L, now, set) {
    const r = el('div', 'set', `<span>${name}</span>`),
      z = el('div', 'seg');
    z.role = 'group';
    z.ariaLabel = name;
    for (const [n, x] of L) {
      const b = press(el('button', '', n), now() === x);
      b.ariaLabel = `${name}: ${n}`;
      b.onclick = () => {
        set(x);
        S.click();
        this.saveOpt();
        for (const c of z.children) press(c, c === b);
      };
      z.append(b);
    }
    r.append(z);
    p.append(r);
  },
  modeRow(p) {
    const g = this.g;
    if (g.inFight) {
      p.append(el('p', 'note', 'You can change how fights work when this one is over.'));
      return;
    }
    this.seg(
      p,
      'Fights',
      Object.entries(MODES).map(([k, m]) => [m.n, k]),
      () => g.mode,
      k => {
        g.setMode(k);
        setTimeout(() => this.draw());
      },
    );
    p.append(el('p', 'note', MODES[g.mode].d));
  },
  moreSettings(p) {
    const o = this.g.opt;
    if (canFill())
      this.seg(
        p,
        'Full screen',
        [
          ['On', true],
          ['Off', false],
        ],
        () => o.full !== false,
        x => {
          o.full = x;
          if (!x || this.g.playing) fill(x);
        },
      );
    this.seg(
      p,
      'Text size',
      [
        ['Normal', 1],
        ['Large', 1.12],
        ['Largest', 1.25],
      ],
      () => o.text || 1,
      x => {
        o.text = x;
        this.applyOpt();
      },
    );
    this.seg(
      p,
      'Dungeon mist',
      [
        ['Off', 'off'],
        ['Light', 'light'],
        ['Heavy', 'heavy'],
      ],
      () => o.mist || 'light',
      x => {
        o.mist = x;
      },
    );
    this.seg(
      p,
      'Motion',
      [
        ['Full', 1],
        ['Reduced', 0],
      ],
      () => (still(o) ? 0 : 1),
      x => {
        o.motion = x;
        this.applyOpt();
      },
    );
    p.append(
      el(
        'p',
        'note',
        'Reduced: nothing blinks, shakes or sways, and the camera moves only when you move it. Until you choose, this follows the setting of your system.',
      ),
    );
    this.seg(
      p,
      'Camera shake',
      [
        ['On', 1],
        ['Off', 0],
      ],
      () => o.shake ?? 1,
      x => {
        o.shake = x;
      },
    );
    this.seg(
      p,
      'Floor squares',
      [
        ['Clear', 1],
        ['Faint', 0.4],
        ['Off', 0],
      ],
      () => o.grid ?? 1,
      x => {
        o.grid = x;
      },
    );
    this.newsSetting(p);
  },
};
