// Panels for talents, saved games, the introduction of a boss, and the end of the story.
import { still } from './motion.js';
import { CLASSES, RACES } from './rules.js';
import { DIFF } from './data.js';
import { STRENGTH } from './measure.js';
import { SCENES } from './scenes.js';
import { portrait } from './icons.js';
import { Game, OWN, SLOTS } from './game.js';
import { canShare, backupName, outcome, pick, save, share } from '../pixel/keep.js';
import { S, bell } from './audio.js';
import { canFill, fill } from '../pixel/window.js';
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
export const Panels = {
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
            async () => {
              try {
                await save(backupName(n), Game.toFile([k]));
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
    const name = () => backupName((Game.peek('auto') || g.hero)?.name),
      keep = this.btn(
        'Save to a file',
        async () => {
          try {
            const how = await save(name(), Game.toFile());
            says.textContent = how === 'none' ? outcome(how) : `${outcome(how)} It holds all saved games.`;
          } catch {
            says.textContent = 'The browser could not save the file.';
          }
        },
        'sm',
      );
    keep.disabled = !any();
    row.append(keep);
    if (canShare()) {
      const send = this.btn(
        'Share',
        async () => {
          if (!(await share(name(), Game.toFile())))
            says.textContent = 'The browser could not share the file. "Save to a file" still works.';
        },
        'sm',
      );
      send.disabled = !any();
      row.append(send);
      says.textContent += ' "Share" gives the file to another app, such as Dropbox.';
    }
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
  /** The settings that the pixel version has as well, in its order. */
  sharedSettings(p) {
    const o = this.g.opt;
    this.seg(
      p,
      'Mist in the halls',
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
      'Shaking and flashing',
      [
        ['On', 1],
        ['Off', 0],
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
        'With "Off", nothing blinks, shakes or sways, and the camera moves only when you move it. Until you choose, this follows the setting of your system.',
      ),
    );
    this.newsSetting(p);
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
  },
  moreSettings(p) {
    const o = this.g.opt;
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
  },
};
