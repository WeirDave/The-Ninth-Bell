// Panels for talents, saved games, the introduction of a boss, and the end of the story.
import { still } from './motion.js';
import { CLASSES, RACES } from './rules.js';
import { DIFF } from './data.js';
import { STRENGTH } from './measure.js';
import { SCENES } from './scenes.js';
import { portrait } from './icons.js';
import { GAMES, Game, OWN, SLOTS } from './game.js';
import { canShare, backupName, fileName, outcome, pack, pick, save, share } from '../pixel/keep.js';
import { canFolder, chooseFolder, folder, leaveFolder, readFolder, reconnect, settled } from '../pixel/folder.js';
import { PARTY, gone, leave } from '../pixel/journey.js';
import { depart, mayLeave, settle } from './journey.js';
import { S, bell } from './audio.js';
import { canFill, fill } from '../pixel/window.js';
import { MODES } from './turns.js';
import { press } from './access.js';
import { curly } from './util.js';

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
    const g = this.g,
      at = mode === 'save' ? Game.at : (this.tab ||= Game.at);
    if (mode === 'save') p.append(el('p', 'note', `Game ${at}. It also saves itself, as "Autosave".`));
    else this.gameTabs(p, at);
    for (const [part, n] of SLOTS) {
      if (mode === 'save' && OWN.includes(part)) continue;
      const k = Game.name(part, at);
      const s = Game.peek(k),
        bad = !s && Game.broken(k);
      if (part === 'before' && !s && !bad) continue;
      if (this.sure === k) {
        p.append(this.replacing(part, n, s));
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
          } else this.saveTo(part, n);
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
    if (mode === 'load' && !Game.vacant(at)) p.append(this.deletingGame(at));
    this.files(p);
  },
  /** The save that stands for a game: the autosave, or else whatever there is. */
  faceOfGame: n => Game.names(n).map(Game.peek).find(Boolean),
  /** The three games, one of which is shown below. */
  gameTabs(p, at) {
    const row = el('div', 'games');
    for (const n of GAMES) {
      const s = this.faceOfGame(n),
        b = press(
          el(
            'button',
            '',
            `<b>Game ${n}</b><i>${s ? `${esc(s.name)}, level ${esc(s.level)}` : Game.vacant(n) ? 'Empty' : 'Cannot be read'}</i>`,
          ),
          n === at,
        );
      b.onclick = () => {
        S.click();
        this.sure = null;
        this.tab = n;
        this.draw();
      };
      row.append(b);
    }
    p.append(row);
  },
  /** A question with two answers. */
  askFirst(title, words, yes, f) {
    const e = el('div', 'save empty', `<span><b>${title}</b><i>${words}</i></span>`);
    e.append(
      this.btn(
        yes,
        () => {
          this.sure = null;
          f();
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
  /** Deletes the game that is shown, after a question. If it is the one being played, the title is what remains. */
  deletingGame(n) {
    const g = this.g,
      playing = g.playing && n === Game.at;
    if (this.sure === 'delete')
      return this.askFirst(
        `Delete Game ${n}?`,
        `${playing ? 'You are playing it now. ' : ''}It is lost with all of its saves.`,
        'Yes, delete it',
        () => {
          // If it went on in another window, that is said instead.
          if (g.playing && !g.mine()) return;
          if (playing) g.playing = false; // or it would be saved again on the way out
          Game.erase(n);
          if (playing) location.reload();
          else this.draw();
        },
      );
    const row = el('div', 'files');
    row.append(
      this.btn(
        'Delete this game',
        () => {
          this.sure = 'delete';
          this.draw();
        },
        'sm',
      ),
    );
    return row;
  },
  /** All three are taken. One is chosen, and asked about, before the new game begins. */
  p_again(m) {
    const p = this.frameP(m, 'All three games are taken', 'menu');
    p.append(el('p', '', 'Which one makes room for the new game? Nothing is replaced before that one begins.'));
    for (const n of GAMES) {
      const s = this.faceOfGame(n);
      if (this.sure === n) {
        p.append(
          this.askFirst(
            `Replace Game ${n}?`,
            `Saves 1 to 3 are lost.${Game.raw(Game.name('auto', n)) ? ' The autosave is kept as "Earlier autosave".' : ''}`,
            'Yes, replace it',
            () => this.newGame(n),
          ),
        );
        continue;
      }
      const b = this.slot(`Game ${n}`, s, !s);
      b.onclick = () => {
        S.click();
        this.sure = n;
        this.draw();
      };
      p.append(b);
    }
    p.append(this.btn('Back', () => this.open('title'), 'sm'));
  },
  saveTo(k, n) {
    if (this.g.trySave(k)) {
      this.toast('Saved', n);
      this.closeAll();
    }
  },
  /** The question before a saved game is replaced, in the place of its slot. */
  replacing(k, n, s) {
    return this.askFirst(
      `Replace ${n}?`,
      s ? `${esc(s.name)}, level ${esc(s.level)}, is lost.` : 'The save that cannot be read is lost.',
      'Yes, replace it',
      () => this.saveTo(k, n),
    );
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
      any = () => Game.names().some(Game.raw),
      says = el(
        'p',
        'note',
        'The games are saved in this browser, on this device, and are sent nowhere. They are lost if the data of the browser is cleared. A file keeps a copy of them.',
      ),
      row = el('div', 'files');
    p.append(says, row);
    const name = () => backupName((Game.peek(Game.name()) || g.hero)?.name),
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
    this.folderRow(p);
    if (g.playing) return;
    row.append(
      this.btn(
        'Load from a file',
        () =>
          pick(t => {
            const { games: L, guest, why } = Game.fromFile(t);
            if (guest) {
              this.guest = guest;
              this.open('guests');
              return;
            }
            if (why) {
              says.textContent = why;
              return;
            }
            // A single game goes where it belongs, or to an empty place.
            const one = Object.keys(L).length === 1 && Game.partOf(Object.keys(L)[0])[1] === 'auto' && Object.values(L)[0];
            if (one) {
              const n = Game.placeFor(one),
                there = Game.raw(Game.name('auto', n));
              says.textContent = `The file holds the game of ${one.name}, level ${one.level}. ${there ? `It goes on in Game ${n}, and the autosave there is kept as "Earlier autosave".` : `It becomes Game ${n}. Nothing that is saved here is lost.`}`;
            }
            const name = Game.label,
              ks = Game.names().filter(k => L[k]),
              lost = ks.filter(k => Game.raw(k));
            if (!one)
              says.textContent = `The file holds: ${ks.map(k => `${name(k)} (${L[k].name}, level ${L[k].level})`).join(', ')}. ${lost.length ? `What is saved here in ${lost.map(name).join(', ')} is lost.` : 'Nothing that is saved here is lost.'}`;
            this.sure = 'file';
            row.replaceChildren(
              this.btn(
                'Yes, load it',
                () => {
                  if (one ? Game.settleIn(one) : Game.restore(L)) this.open('saves', 'load');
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

  // ---- the save folder: see pixel/folder.js ----
  folderRow(p) {
    if (!canFolder()) return;
    const g = this.g,
      { how, name, trouble } = folder,
      linked = how !== 'off',
      row = el('div', 'files');
    p.append(
      el(
        'p',
        'note',
        esc(
          trouble ||
            (how === 'asks'
              ? `The browser has to allow the save folder "${name}" again.`
              : linked
                ? `Every save is also written to the folder "${name}".`
                : 'A save folder gets a file of every save by itself. It can lie in Dropbox, for example.'),
        ),
      ),
      row,
    );
    const link = async f => {
      if ((await f()) && g.playing && !g.inFight) g.save();
      this.dirty = true;
      if (this.panel === 'saves') this.draw();
    };
    if (how === 'ready' && !g.playing)
      row.append(
        this.btn(
          'Load from the folder',
          () => {
            readFolder();
            this.open('folder');
          },
          'sm',
        ),
      );
    row.append(
      this.btn(
        how === 'asks' ? 'Reconnect the save folder' : linked ? 'Change the save folder' : 'Choose a save folder',
        () => link(how === 'asks' ? reconnect : chooseFolder),
        'sm',
      ),
    );
    if (linked) row.append(this.btn('Stop using the folder', () => link(leaveFolder), 'sm'));
  },
  /** One file as a row. */
  fileOf(q) {
    return el(
      'button',
      'save empty',
      `<span><b>${esc(q.name)}</b><i>Level ${esc(q.level)}. ${esc(q.place)}</i><small>${q.part === 'auto' ? 'Autosave' : `Save ${esc(q.part)}`}. ${new Date(q.when).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}${/\(other computer/.test(q.file) ? '. From another computer' : ''}</small></span>`,
    );
  },
  fromFolder(q, says) {
    if (!Game.loadFile(q)) {
      says.textContent = 'This save cannot be read, or the browser has no room for it.';
      return;
    }
    this.whole();
    this.closeAll(true);
    this.loading(Game.name());
  },
  p_folder(m) {
    const p = this.frameP(m, 'Save folder', 'menu'),
      L = Game.folderFiles(),
      says = el('p', 'note');
    says.role = 'status';
    p.append(el('p', 'note', `The folder "${esc(folder.name)}". A game goes on in its own place, or gets an empty one.`));
    for (const q of L) {
      const b = this.fileOf(q);
      b.onclick = () => {
        S.click();
        this.fromFolder(q, says);
      };
      p.append(b);
    }
    if (!L.length) p.append(el('p', '', 'There is no save of the 3D version in it yet.'));
    p.append(
      says,
      this.btn('Back', () => this.open('saves', 'load'), 'sm'),
    );
  },
  /** The game chosen now has gone on somewhere else that shares the folder. Neither is thrown away without being asked. */
  p_newer(m) {
    const p = this.frameP(m, 'This game is newer in the save folder', 'menu'),
      q = Game.newer(),
      s = Game.peek(Game.name()),
      says = el('p', 'note');
    if (!q || !s) {
      p.append(this.btn('Back', () => this.open('title'), 'sm'));
      return;
    }
    says.role = 'status';
    const there = this.fileOf(q),
      here = this.fileOf({ ...s, part: 'auto', file: '' });
    there.onclick = () => this.fromFolder(q, says);
    here.onclick = () => {
      settled(q);
      this.whole();
      this.closeAll(true);
      this.loading(Game.name());
    };
    p.append(
      el('p', '', 'It was played somewhere else after it was last saved here. Which one goes on?'),
      el('h3', '', 'In the save folder'),
      there,
      el('h3', '', 'In this browser'),
      here,
      el('p', 'note', 'If you take the one from the folder, the one here is kept as "Earlier autosave" under "Load game".'),
      says,
      this.btn('Back', () => this.open('title'), 'sm'),
    );
  },

  // ---- the way to the pixel version and back: see journey.js ----
  /** The faces of a party with names, classes and levels. `L` holds { ch, name, cls, level }. */
  faces(p, L) {
    const row = el('div', 'travellers');
    for (const q of L) {
      let f = '';
      try {
        f = q.ch ? portrait(q.ch) : '';
      } catch {
        /* the party can travel without a picture */
      }
      row.append(
        el('div', '', `${f && `<img src="${f}" alt="">`}<b>${esc(q.name)}</b><small>${CLASSES[q.cls].name}, level ${esc(q.level)}</small>`),
      );
    }
    p.append(row);
  },
  /** Before the party leaves. The game here stays as it is, and waits. */
  p_crossing(m) {
    const g = this.g,
      p = this.frameP(m, 'To the pixel version', 'menu crossing'),
      why = mayLeave(g),
      says = el('p', 'note', esc(why));
    says.role = 'status';
    this.faces(
      p,
      g.party.map(a => ({ ch: a.ch, name: a.name, cls: a.ch.cls, level: a.ch.level })),
    );
    p.append(
      el(
        'p',
        '',
        'The party can go on in the pixel version, with its levels, talents, things and gold, and with what it has done so far. The levels under the abbey are built differently there.',
      ),
      el('p', 'note', 'This game waits here. When the party comes back, it goes on with whatever it has gained.'),
    );
    const along = this.btn(
        'Take the party along',
        () => {
          const r = depart(g);
          if (!g.trySave()) return;
          if (leave(r)) this.leave(this.beside + '#party');
          else says.textContent = 'The browser has no room left. "Save the party to a file" still works.';
        },
        'wide1 pri',
      ),
      file = this.btn(
        'Save the party to a file',
        async () => {
          try {
            const r = depart(g);
            g.trySave();
            says.textContent = outcome(await save(fileName(`Party - ${g.hero.name}`), pack(PARTY, { party: JSON.stringify(r) })));
          } catch (e) {
            console.error(e);
            says.textContent = 'The browser could not save the file.';
          }
        },
        'wide1',
      );
    along.disabled = file.disabled = !!why;
    p.append(along);
    // The second click leaves without saving, if the game could not be saved at the first.
    let sure = false;
    const alone = this.btn(
      'Go without the party',
      () => {
        if (sure || g.trySave()) return this.leave(this.beside);
        if (g.elsewhere) return;
        sure = true;
        alone.textContent = 'Go without saving';
      },
      'wide1',
    );
    p.append(
      alone,
      file,
      says,
      this.btn('Back', () => this.open('menu'), 'sm'),
    );
  },
  /** A party has come from the pixel version. It is met on the title. */
  p_guests(m) {
    const r = this.guest,
      p = this.frameP(m, 'A party from the pixel version', 'menu crossing'),
      [slot, s] = Game.homeOf(r),
      [n] = Game.partOf(slot),
      auto = Game.peek(Game.name('auto', n)),
      old = Game.peek(Game.name('before', n)),
      says = el('p', 'note');
    says.role = 'status';
    let next = null;
    try {
      next = settle(r, s);
    } catch (e) {
      console.error(e);
    }
    this.faces(p, next ? next.party.map(q => ({ ch: q.ch, name: q.ch.name, cls: q.ch.cls, level: q.ch.level })) : r.party);
    p.append(
      el(
        'p',
        '',
        s
          ? `They come back to the game that they left (${Game.label(slot)}), and take the place of the party there. They go on in Vessen.`
          : `They begin in Vessen with their levels, talents, things and gold, and with what they have done so far. It becomes Game ${n}.`,
      ),
    );
    if (auto)
      p.append(
        el(
          'p',
          'note',
          `The autosave of ${esc(auto.name)}, level ${esc(auto.level)}, is kept as "Earlier autosave" under "Load game".${old ? ` The game that is kept there now, ${esc(old.name)}, level ${esc(old.level)}, is lost.` : ''}`,
        ),
      );
    if (!next) says.textContent = 'This party cannot be read.';
    const go = this.btn(
      'Go on with them',
      () => {
        if (!Game.settleIn(next, n)) {
          says.textContent = 'This browser could not save the game. They are still waiting.';
          return;
        }
        gone(r);
        this.guest = null;
        this.whole();
        this.closeAll(true);
        this.loading(Game.name());
      },
      'wide1 pri',
    );
    go.disabled = !next;
    p.append(
      go,
      this.btn('Not now', () => this.open('title'), 'wide1'),
      this.btn(
        'Leave them there',
        () => {
          gone(r);
          this.guest = null;
          this.open('title');
        },
        'wide1',
      ),
      says,
      el('p', 'note', 'After "Not now" the title asks again the next time. Their game in the pixel version waits in any case.'),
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
        p.append(el('p', 'st', esc(curly(t))));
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
