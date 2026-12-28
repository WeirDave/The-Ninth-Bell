// Playing without a mouse: marking somebody or something with a key, and acting on it. What is marked counts as being under the pointer until the pointer moves.
import { dist } from './util.js';
import { SPELLS } from './data.js';
import { S } from './audio.js';
import { displayName } from './items.js';
import { keysOf } from './keys.js';

const FAR = 14;
export const ByKey = {
  /** Which way the walking keys point that are held down: right and up, or 0. */
  way() {
    const on = id => keysOf(this.opt, id).some(k => this.keys[k]);
    return { dx: (on('right') ? 1 : 0) - (on('left') ? 1 : 0), dy: (on('up') ? 1 : 0) - (on('down') ? 1 : 0) };
  },
  /** What a mark can go to, the nearest first: enemies, or people, things and whoever else is in the party. A spell for the party goes to its members alone. */
  markable(kind) {
    const h = this.lead,
      W = this.world,
      near = L => L.sort((a, b) => dist(a, h) - dist(b, h)),
      seen = o => W.known[W.map.i(Math.floor(o.x), Math.floor(o.z))];
    if (kind === 'foe') return near(this.foes.filter(f => !f.dead && f.op > 0.3 && W.sees(f.x, f.z)));
    if (this.aim === 'use' && this.targetOf(this.ready) === 'ally') return near(this.party.filter(p => !p.dead));
    const all = [
      ...this.npcs.filter(n => n.op > 0.3),
      ...this.items.filter(i => W.sees(i.x, i.z)),
      ...this.uses.filter(u => u.label && !u.gone?.() && seen(u)),
    ].filter(o => dist(o, h) < FAR);
    return near([...all, ...this.party.filter(p => p !== h && !p.dead)]);
  },
  targetOf(s) {
    return s?.t === 'spell' ? SPELLS[s.id].target : null;
  },
  /** Whether what is marked is still there. */
  markStands(o) {
    return o.foe
      ? !o.dead && this.foes.includes(o)
      : this.party.includes(o)
        ? !o.dead
        : this.npcs.includes(o) || this.items.includes(o) || (this.uses.includes(o) && !o.gone?.());
  },
  setMark(o) {
    this.keyMark = o;
    this.hover = o;
    this.ui.over = null;
    if (o) this.ui.announce(this.markName(o));
    return o;
  },
  markName(o) {
    const D = Math.max(5, Math.round((dist(o, this.lead) * 6) / 5) * 5),
      n = o.foe ? o.shown : o.gold ? `${o.gold} gold` : o.item ? displayName(o.item) : o.label || o.name;
    return `${n}, ${o === this.lead ? 'who is acting' : `${D} feet away`}`;
  },
  /** Marks the next one of a kind, or the one before. */
  markNext(kind, back) {
    const L = this.markable(kind),
      i = L.indexOf(this.keyMark);
    if (!L.length) {
      this.warn(kind === 'foe' ? 'No enemy is in sight' : 'There is nobody and nothing near enough');
      return null;
    }
    S.click();
    return this.setMark(L[i < 0 ? 0 : (i + (back ? -1 : 1) + L.length) % L.length]);
  },
  /** Acts on what is marked as a click on it would, or casts what has been chosen for it. If nothing is marked yet, it marks the nearest. */
  actOnMark() {
    if (this.keyMark && !this.markStands(this.keyMark)) this.keyMark = null;
    if (!this.keyMark)
      return this.markNext(
        this.aim !== 'use' ? (this.markable('foe').length ? 'foe' : 'thing') : this.targetOf(this.ready) === 'ally' ? 'thing' : 'foe',
      );
    this.hover = this.keyMark;
    this.click(false);
    this.mouse.down = false;
    return this.keyMark;
  },
  /** Chooses the skill or spell with a number. One that needs a target is used at once on what is marked, and otherwise waits for a target. */
  slotByKey(i) {
    const s = this.bar[i],
      t = this.targetOf(s),
      m = this.keyMark && this.markStands(this.keyMark) ? this.keyMark : null;
    if (!m) {
      this.pick();
      return this.useSlot(i);
    }
    this.hover = m;
    const fits =
      t === 'ally' ? this.party.includes(m) : t === 'self' || !this.needsTarget(s || {}) || !!m.foe || (s?.t === 'skill' && !m.foe);
    if (!s) return;
    if (fits && this.turns) {
      this.ready = s;
      this.useReady();
      return;
    }
    this.useSlot(i);
    if (this.aim === 'use' && !fits) this.setMark(null);
  },
};
