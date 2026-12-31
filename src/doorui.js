// Two screens of the 3D version: a lock that is worked by hand, and what the party can try in front of a closed door. What happens is in doorway.js.
import { S } from './audio.js';
import { portrait } from './icons.js';
import { press } from './access.js';
import { ABIL_NAME } from './rules.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const el = (t, c = '', h = '') => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (h) e.innerHTML = h;
  return e;
};

/** Mixed into UI. */
export const DoorUI = {
  // ---- a lock ----
  p_lock(m) {
    const g = this.g,
      Q = g.atLock,
      { lock, by, door } = Q,
      { set, felt, top } = g.dials(),
      jam = lock.left < 1,
      live = by && !jam,
      D =
        this.turned?.lock === lock && this.turned.n === lock.log.length
          ? this.turned
          : (this.turned = { lock, n: lock.log.length, set, at: 0 }),
      p = this.frameP(m, door ? 'A locked door' : 'A locked chest', 'lockp');
    if (felt[D.at].right)
      D.at = Math.max(
        0,
        felt.findIndex(f => !f.right),
      );
    p.append(
      el(
        'p',
        'sub',
        !by
          ? 'Nobody nearby knows how to pick a lock.'
          : jam
            ? 'The lock has jammed.'
            : `${esc(by.name)} works on the lock. ${lock.left > 1 ? `It jams after ${lock.left} more wrong tries.` : 'One more wrong try, and it jams.'}`,
      ),
    );
    const R = el('div', 'works'),
      W = el('div', 'dials');
    W.role = 'group';
    W.ariaLabel = 'The dials of the lock';
    felt.forEach((f, i) => {
      const c = el('div', 'dial' + (f.right ? ' right' : '') + (live && D.at === i ? ' at' : '')),
        turn = (n, say) => {
          const b = el('button', '', say);
          b.ariaLabel = `Dial ${i + 1}: ${n > 0 ? 'up' : 'down'}`;
          b.disabled = !live || !!f.right;
          b.onclick = () => this.turnDial(i, n);
          return b;
        },
        v = el('b', '', by ? String(f.right || D.set[i]) : '?'),
        L = el('div', 'nums');
      for (let n = 1; n <= top; n++) {
        const b = el('button', f.wrong.includes(n) ? 'no' : f.right === n ? 'yes' : '', String(n));
        b.ariaLabel = `Dial ${i + 1}: ${n}${f.wrong.includes(n) ? ', wrong' : f.right === n ? ', right' : ''}`;
        b.disabled = !live || !!f.right;
        press(b, live && !f.right && D.set[i] === n);
        b.onclick = () => this.setDial(i, n);
        L.append(b);
      }
      c.append(turn(1, '▲'), v, turn(-1, '▼'), el('small', '', f.right ? 'Right' : ''), L);
      W.append(c);
    });
    const N = el('div', 'tries');
    if (lock.log.length) {
      N.append(el('h3', '', 'Tries so far'));
      for (const q of lock.log)
        N.append(
          el(
            'p',
            '',
            q.guess.map((n, i) => `<b class="${n === lock.code[i] ? 'yes' : 'no'}">${n}</b>`).join('') +
              (q.light ? '<i>did not count</i>' : ''),
          ),
        );
    } else
      N.append(
        el('h3', '', 'How it works'),
        el(
          'p',
          '',
          by
            ? `Each dial hides one number from 1 to ${top}. Set them, and try. Then every number shows whether it is right (green) or wrong (red).`
            : 'Only a thief can pick a lock. Somebody without the skill can only break it.',
        ),
        ...(by ? [el('p', 'note', 'Left and right choose a dial. Up and down turn it, and 1 to 6 set it. Enter tries the numbers.')] : []),
      );
    R.append(W, N);
    p.append(R);
    if (live) p.append(el('p', 'note', `${esc(by.name)} has a light hand: ${g.lightness()} in 100 wrong tries do not count.`));
    const say = el('p', 'lnote', esc(Q.note));
    say.role = 'status';
    p.append(say);
    const F = el('footer', 'two'),
      go = this.btn('Try these numbers', () => this.tryDials(), 'pri'),
      all = D.set.every((n, i) => felt[i].right || felt[i].wrong.includes(n));
    go.disabled = !live || all;
    if (live && all) say.textContent = 'All of these are known to be wrong. Another number has to be set first.';
    const hit = this.btn(this.sure === 'break' ? 'Yes, break it' : 'Break it open', () => {
      if (live && this.sure !== 'break') {
        this.sure = 'break';
        this.draw();
      } else g.breakLock();
    });
    F.append(
      go,
      hit,
      this.btn('Leave it', () => this.closeAll()),
    );
    p.append(
      F,
      el(
        'p',
        'note',
        door
          ? 'Breaking it always works. Whoever does it is hurt a little, and everybody behind the door hears it.'
          : 'Breaking it always works. Half of the gold and every potion inside is lost.',
      ),
    );
  },
  setDial(i, n) {
    const D = this.turned;
    D.at = i;
    D.set[i] = n;
    S.click();
    this.draw();
  },
  turnDial(i, d) {
    const top = this.g.dials().top;
    this.setDial(i, ((this.turned.set[i] - 1 + d + top) % top) + 1);
  },
  tryDials() {
    const g = this.g;
    this.sure = null;
    if (g.tryNumbers([...this.turned.set]) && g.atLock) this.draw();
  },
  /** The keys of these two screens. Returns whether the key was one of them. */
  doorKey(e) {
    const k = e.key,
      g = this.g;
    // Enter goes on, unless it is about to press a button by itself.
    if (['door', 'lock'].includes(this.panel) && k === 'Enter' && !e.repeat && !e.target.matches?.('button')) {
      const b = document.querySelector('#modal .btn.pri');
      if (b && !b.disabled) {
        e.preventDefault();
        b.click();
        return true;
      }
    }
    if (this.panel === 'door') {
      if (!/^[1-9]$/.test(k)) return false;
      if (!e.repeat) document.querySelectorAll('#modal .way')[+k - 1]?.click();
      return true;
    }
    if (this.panel !== 'lock' || !g.atLock?.by || g.atLock.lock.left < 1) return false;
    const D = this.turned,
      F = g.dials().felt,
      n = F.length,
      go = d => {
        do D.at = (D.at + d + n) % n;
        while (F[D.at].right);
      };
    if (/^[1-6]$/.test(k)) {
      this.setDial(D.at, +k);
      go(1);
    } else if (k === 'ArrowLeft') go(-1);
    else if (k === 'ArrowRight') go(1);
    else if (k === 'ArrowUp') this.turnDial(D.at, 1);
    else if (k === 'ArrowDown') this.turnDial(D.at, -1);
    else return false;
    e.preventDefault();
    this.draw();
    return true;
  },

  // ---- a door ----
  p_door(m) {
    const g = this.g,
      Q = g.atDoor,
      T = Q.said,
      p = this.frameP(m, 'At the door', 'doorp');
    if (T) {
      p.append(
        el(
          'div',
          'came ' + (T.ok ? 'ok' : 'no'),
          `<img src="${portrait(T.who.ch)}" alt=""><div>${T.roll ? `<p class="rolled ${T.ok ? 'ok' : 'no'}">${esc(T.who.name)} rolled ${T.roll.n} on ${ABIL_NAME[T.roll.ab]}, needing ${T.roll.need} or less.</p>` : ''}<p><b>${esc(T.plain)}</b></p><p>${esc(T.tale)}</p>${T.xp ? `<p class="gain">The party gains ${T.xp} experience.</p>` : ''}</div>`,
        ),
        this.btn('Go on', () => g.goOnAtDoor(), 'pri'),
      );
      return;
    }
    const known = g.inside(),
      O = g.waysIn();
    let nr = 0;
    const way = (n, sub, d, why, who, f) => {
        const b = el(
          'button',
          'way',
          `<kbd>${++nr}</kbd>${who ? `<img src="${portrait(who.ch)}" alt="">` : '<i></i>'}<span><b>${esc(n)}</b><small>${esc(d)}</small></span><em class="${why === 'It worked' ? 'yes' : why ? 'no' : ''}">${esc(why || sub)}</em>`,
        );
        b.disabled = !!why;
        b.onclick = () => {
          S.click();
          f();
        };
        return b;
      },
      one = o =>
        way(o.n, `${ABIL_NAME[o.ab]}: ${o.need} or less on a d20`, o.d, o.why, o.who, () => {
          if (g.tryAt(o.k)) this.draw();
        });
    p.append(
      el('p', 'sub', known ? `Inside: ${esc(known)}.` : 'The door is closed. Nobody in the party knows who is behind it.'),
      ...(g.hero.ch.level < 2
        ? [el('p', 'sub', 'A check is a roll of a twenty-sided die, a d20. A high ability score makes it easier.')]
        : []),
      el('h3', '', 'Before the door opens: one attempt for each'),
      ...O.filter(o => !o.opens).map(one),
      el('h3', '', 'Open the door: the party goes in, and nothing more can be tried'),
      ...O.filter(o => o.opens).map(one),
      way('Simply open it', 'No check', 'The party goes in, and the dice say who moves first.', '', null, () => g.goIn()),
      this.btn('Step back', () => this.closeAll(), 'sm'),
    );
  },
  /** One of these screens is closed without a decision. */
  leaveDoor(was) {
    const g = this.g;
    if (was === 'lock') g.atLock = this.turned = null;
    // After a result there is no way back from an open door.
    if (was === 'door' && g.atDoor) {
      if (g.atDoor.said) g.goOnAtDoor();
      else g.stepBack();
    }
  },
};
