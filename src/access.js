// The keyboard and the screen reader in the panels: where the focus goes, what Tab, Enter and Escape do, and what everything is called.
import { actionOf } from './keys.js';
const $ = s => document.querySelector(s),
  CAN = 'button,input,select,textarea,[tabindex]';
/** The panel that each panel was opened from, while no game is being played. */
const UP = {
  folder: 'saves',
  newer: 'title',
  choose: 'create',
  create: 'title',
  again: 'title',
  help: 'title',
  settings: 'title',
  aid: 'title',
  saves: 'title',
  update: 'title',
};
/** Everything in `root` that Tab stops at, in order. */
export const stops = root => [...root.querySelectorAll(CAN)].filter(e => !e.disabled && e.tabIndex >= 0 && e.getClientRects().length > 0);
/** What a button or another control is called. */
export const named = e =>
  (e.getAttribute('aria-label') || e.textContent || e.getAttribute('placeholder') || e.closest('label')?.textContent || '').trim();
/** Remembers which control in `root` has the focus, so that it can be found again after everything in it has been built anew. */
export function spot(root) {
  const a = document.activeElement;
  if (!a || a === root || !root.contains(a)) return null;
  const i = stops(root).indexOf(a);
  return i < 0 ? null : { i, n: named(a) };
}
/** The control that a spot stands for now: the one with the same name, or else the one in the same place. */
export function found(root, s) {
  const L = stops(root),
    near = q => q.reduce((a, b) => (Math.abs(L.indexOf(b) - s.i) < Math.abs(L.indexOf(a) - s.i) ? b : a));
  if (!s || !L.length) return null;
  const same = L.filter(e => named(e) === s.n);
  return same.length ? near(same) : L[Math.min(s.i, L.length - 1)];
}
const focus = e => e?.focus({ preventScroll: true });
/** Marks a button that is either on or off. */
export const press = (b, on) => {
  b.classList.toggle('on', !!on);
  b.ariaPressed = !!on;
  return b;
};

export const Access = {
  /** Escape on the title and in everything that opens from it: one step back. Returns whether there was anywhere to go. */
  back() {
    if (this.fading || this.dlg) return false;
    if (this.sure) {
      this.sure = null;
      this.draw();
      return true;
    }
    if (this.panel === 'intro') {
      this.storyBack();
      return true;
    }
    const up = this.parent() || UP[this.panel];
    if (!up) return false;
    this.open(up);
    return true;
  },
  /** The page that the open one belongs to, during a game as well. "How to play" belongs to "Help" only if it was opened there. */
  parent() {
    return this.panel === 'help' && this.arg === 'aid' ? 'aid' : { keys: 'settings', about: 'aid' }[this.panel];
  },
  /** What has the keys while something is open: a panel or a conversation. */
  front() {
    return this.dlg ? $('#dialog') : this.panel ? $('#modal') : null;
  },
  /** Before a panel is built: remembers where the focus was in the one that is on the screen. */
  leaving(m) {
    const s = spot(m),
      P = (this.spots ||= {});
    if (this.drew && this.drew !== this.panel) {
      P[this.drew] = s;
      return null;
    }
    return s;
  },
  /**
   * After a panel is built: gives it a name and a role, and puts the focus into it. `was` is where the focus was before, and `first` says that the
   * button to go on with may have it at once. Otherwise the panel itself gets it, so that a key pressed for the game sets nothing off.
   */
  settle(m, was = null, first = false) {
    const p = m.id === 'dialog' ? m : m.firstElementChild;
    if (!p) return;
    const same = this.drew === this.panel;
    this.drew = this.panel;
    const h = p.querySelector('h1,h2');
    if (this.panel !== 'title') {
      p.role = 'dialog';
      p.ariaModal = 'true';
    } else p.role = 'main';
    if (!p.ariaLabel && h) {
      h.id ||= m.id + '-title';
      p.setAttribute('aria-labelledby', h.id);
    } else if (!p.ariaLabel) p.ariaLabel = 'The story';
    p.tabIndex = -1;
    const s = was || (!same && this.spots?.[this.panel]);
    focus((s && found(m, s)) || (first && (m.querySelector('.btn.pri') || stops(m)[0])) || p);
  },
  /** When nothing is open any more, the game gets the keys back, or the button around the picture that they were at. */
  handBack() {
    this.drew = null;
    this.spots = {};
    const H = $('#hud');
    focus((this.aboard && !H.hidden && this.hudSpot && found(H, this.hudSpot)) || $('#view'));
  },
  /** Builds a part of the screen anew without losing the focus in it. */
  keeping(root, f) {
    const s = this.aboard ? spot(root) : null;
    f();
    if (s) focus(found(root, s));
  },
  /** Keys that belong to the page and not to the game. It is asked before the game is. */
  onKey(e) {
    if (this.hear) return this.heard(e);
    const k = e.key,
      t = e.target,
      F = this.front(),
      go = k === 'Enter' || k === ' ';
    if (this.doorKey(e)) return;
    if (this.dlg && /^[1-9]$/.test(k)) {
      /* The answer may end the talk, and the same key must then not use a skill as well. A key that is held down answers once. */
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) $('#dialog .opts')?.children[+k - 1]?.click();
      return;
    }
    if (go && this.fading && F) {
      e.preventDefault();
      return;
    }
    if (go && this.panel === 'intro' && !t.matches?.('button')) {
      e.preventDefault();
      if (!e.repeat) F.querySelector('.btn.pri')?.click();
      return;
    }
    if (go && e.repeat && t.matches?.('button,[role=button]')) {
      e.preventDefault();
      return;
    }
    if (go && t.matches?.('[role=button]') && (F || this.aboard)) {
      e.preventDefault();
      t.click();
      return;
    }
    if (k === 'Tab' && F && !(this.panel === 'map' && this.g.playing && actionOf(this.g.opt, 'tab') === 'map'))
      this.around(e, [...stops(F), $('#speaker')]);
  },
  /** What was marked with a key, for a screen reader. */
  announce(s) {
    $('#say').textContent = s;
  },
  /** Tab goes round in what is open, and never out of it. */
  around(e, L) {
    const i = L.indexOf(document.activeElement),
      n = e.shiftKey ? i - 1 : i + 1;
    if (i >= 0 && n >= 0 && n < L.length) return;
    e.preventDefault();
    if (i < 0 && document.activeElement?.closest?.('[role=dialog],[role=main]')) {
      focus(L.at(e.shiftKey ? -1 : 0));
      return;
    }
    focus(L.at(n < 0 ? -1 : 0));
  },
  /** F6 steps to the buttons around the picture, and F6 or Escape goes back to the game. Returns whether the game should leave this key alone. */
  steers(e, act) {
    const k = e.key,
      H = $('#hud');
    if (act === 'hud') {
      e.preventDefault();
      if (e.repeat || this.modal() || H.hidden) return true;
      this.aboard = !this.aboard;
      focus(this.aboard ? stops(H)[0] : $('#view'));
      return true;
    }
    if (!this.aboard || this.modal()) return false;
    if (!H.contains(document.activeElement)) {
      this.aboard = false;
      return false;
    }
    if (k === 'Escape') {
      this.aboard = false;
      focus($('#view'));
      return true;
    }
    this.hudSpot = spot(H);
    if (k === 'Tab') {
      this.around(e, stops(H));
      return true;
    }
    return k === 'Enter' || k === ' ' || e.target.tagName === 'SELECT';
  },
  /** A control that is reached with the keyboard shows the same explanation as one that is pointed at. */
  onFocus(e) {
    const t = e.target;
    if (!t.matches?.(':focus-visible') || !(this.front() || this.aboard)) return;
    const r = t.getBoundingClientRect();
    this.tipFor(t, r.right - 8, r.bottom - 8);
    if (!$('#tip').hidden) t.setAttribute('aria-describedby', 'tip');
  },
};
