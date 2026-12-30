// What the masteries, the finds of the last levels and the bronze of the forge do in a fight. Each function is asked at one place in rules.js, with the
// fight as `F`. The words for all of them are in mastery.js and late.js.
import { MASTERIES } from './mastery.js';
import { LATE_GEAR, coresOf } from './late.js';

const { abs, ceil, hypot, max } = Math;
/** The actions that they add, in the form of ABIL. A `spot` is a free square in sight, and `free` takes no action. */
export const FEATS = {
  surge: { n: 'Second Breath', t: 'self', free: 1, cd: 3, d: 'Takes no action. {name} can move and act twice in this turn.' },
  step: {
    n: 'The Short Way',
    t: 'spot',
    free: 1,
    range: 5,
    cd: 2,
    d: 'Takes no action. Step to a free square in sight, past everything in between.',
  },
};
const knows = (u, t) => !!MASTERIES[t] && !!u.tal?.includes(t),
  wears = (u, k) => !!LATE_GEAR[k] && !!u.finds?.includes(k);
const apart = (a, b) => max(abs(a.x - b.x), abs(a.y - b.y)),
  far = (a, b) => hypot(a.x - b.x, a.y - b.y);
const say = (F, u, s, c = 'good', hear = '') => F.emit('txt', { t: u.id, s, c, ...(hear && { hear }) });

/** The actions that somebody's finds add to the bar. */
export const actsOf = finds => finds.map(k => LATE_GEAR[k]?.ab).filter(Boolean);
/** Whether shots and throws are counted at all, and a crossbow has to be loaded. */
export const endless = u => wears(u, 'quiver');
/** Before the first turn: whoever is hidden already, and whoever has a second turn. */
export function ready(u) {
  if (wears(u, 'soot')) u.hidden = 1;
  if (knows(u, 'dawn')) u.extra = 1;
}
/** Why something cannot be done now, or ''. `u.only` says what a mastery has left room for, as the second thing in a turn. */
export const narrowed = (u, ab, A) =>
  ab === 'surge' && u.extra
    ? 'Has a second turn already'
    : !u.only || A.free
      ? ''
      : u.only === 'can'
        ? A.can
          ? ''
          : 'Only a cantrip now'
        : A.pr
          ? 'No second prayer'
          : '';
/** What a blow does to somebody of the party, after everything else has been counted. */
export function softened(F, t, n, kind) {
  if (t.side !== 'hero' || (kind !== 'hit' && kind !== 'crit')) return n;
  return F.up.some(h => h !== t && knows(h, 'shelter') && !h.held && apart(h, t) <= 1) ? max(1, n - 4) : n;
}
/** Somebody of the party has fallen. True if they are up again at once. */
export function fallen(F, t) {
  const by = F.up.find(h => h !== t && knows(h, 'notyet') && !h.gave);
  let up = false;
  if (by) {
    by.gave = 1;
    say(F, by, 'Not yet!');
    F.mend(t, ceil(t.max / 3));
    up = true;
  }
  for (const h of F.up)
    if (h !== t && wears(h, 'warden')) {
      // What is given during the party's own turn has to last beyond the end of it.
      h[F.side === 'hero' ? 'quick' : 'extra'] = 1;
      say(F, h, 'Stands alone!');
    }
  return up;
}
/** An enemy that walks within reach of a Gatekeeper, who has to wait a round after each blow, or nothing else that a fighter can learn would be worth as much. `halt` shows the walk as far as it has come, `strike` does the blow, and the walk ends if it falls. */
export function guarded(F, f, reach, halt, strike) {
  for (const h of F.up) {
    if (f.dead || F.over) return;
    if (!knows(h, 'sentry') || F.round - (h.barred ?? -9) < 2 || h.held || h.ready) continue;
    const ab = h.arms?.near;
    if (!ab || !reach(h, ab)) continue;
    h.barred = F.round;
    halt();
    say(F, h, 'Halt!', 'good', 'halt');
    strike(h, ab);
  }
}
/**
 * After an attack of somebody in the party. `o` holds what the rules know about it: `hit`, `melee`, whether a weapon did it (`arm`), `hidden` before the
 * blow, whether it was a reaction (`react`), the second dart (`light`) or one of `many` blows at once, and `spark`, true for a cantrip.
 */
export function struck(F, a, t, n, o) {
  const first = o.hit && a.rang !== F.round,
    live = () => !t.dead && !F.over;
  if (o.hidden && wears(a, 'longshadow') && F.pct(50)) {
    a.hidden = o.hidden;
    say(F, a, 'Still unseen');
  }
  if (!o.hit) return;
  if (o.hidden && knows(a, 'numb') && live()) {
    if (t.boss) t.chill = 1;
    else t.held = 2;
    say(F, t, t.boss ? 'Slowed' : 'Numb!');
  }
  if (o.arm || o.spark) bronze(F, a, t, first, live);
  // A Whirlwind and a Volley strike many at once, and only the first of those blows goes on to somebody else.
  const once = first || !o.many;
  if (once && o.melee && o.arm && wears(a, 'tenth') && !F.over) {
    const L = F.foes.filter(f => f !== t && !f.charmed && apart(f, t) <= 1);
    if (L.length) {
      F.emit('aura', { t: t.id, c: 'ffb45a', s: 'ward' });
      for (const f of L) if (!F.over) F.hurt(f, F.roll(1, 6));
    }
  }
  if (once && !o.melee && o.arm && !o.light && knows(a, 'split') && !F.over) {
    const f = F.foes.filter(q => q !== t && !q.charmed && far(q, t) <= 2.3).sort((p, q) => far(p, t) - far(q, t))[0];
    if (f) {
      F.emit('shot', { u: t.id, t: f.id, to: [f.x, f.y], hit: 1, kind: 'arrow' });
      F.hurt(f, n);
    }
  }
  // Nobody is thrown about in the middle of a walk, or they would go on from where they are no longer standing.
  if (o.melee && o.arm && !o.react && wears(a, 'founder') && first && live()) F.push(a, t, 2);
  if (o.arm || o.spark) a.rang = F.round;
  if (t.dead && !F.over) {
    if (knows(a, 'ghost') && !a.down) {
      a.hidden = 1;
      if (!o.react) a.left = a.stuck ? 0 : a.mv;
      say(F, a, 'Gone!');
    }
    thanks(F, a);
  }
}
/** Give Thanks, for one enemy that has fallen. `thanked` counts them during an action. */
function thanks(F, a) {
  if (!knows(a, 'triumph')) return;
  a.thanked = (a.thanked || 0) + 1;
  // It is heard once, however many it heals.
  const L = F.up.filter(h => far(h, a) <= 3.3 && h.hp < h.max);
  L.forEach((h, i) => F.mend(h, 5, '', null, i ? 'none' : 'thanks'));
}
/** What bell bronze in a weapon does. `core` came into a fight with the party: see saga.js. */
function bronze(F, a, t, first, live) {
  const has = k => coresOf(a).includes(k);
  if (has('weight') && live() && !t.prone && F.pct(50)) {
    t.prone = 1;
    say(F, t, 'Knocked down!');
  }
  if (!first || !live()) return;
  if (has('ember')) {
    F.hurt(t, F.roll(2, 6), 'fire');
    F.ignite([[t.x, t.y]]);
  }
  if (has('toll') && live()) {
    t.dazed = 2;
    say(F, t, 'Deafened!');
  }
}
/** An enemy has hit somebody up close. */
export function burned(F, a, t) {
  if (wears(t, 'casting') && !a.dead && !F.over) {
    say(F, t, 'Burns back!');
    F.hurt(a, F.roll(2, 6), 'fire');
  }
}
/** Before a spell is taken off the list of what is left: whether it stays there. */
export function kept(F, u, A) {
  if (!A.sp || !wears(u, 'voices') || u.echoed) return false;
  u.echoed = 1;
  say(F, u, 'Two voices');
  return true;
}
/** After a spell: bronze does its work on the enemy whom the spell hurt most, unless a cantrip or a blow has done it in this round. `was` holds the hit points from before. */
export function rung(F, u, A, was) {
  if (!A.sp || !u.core || F.over || u.rang === F.round) return;
  const lost = f => (was[f.id] ?? f.hp) - f.hp,
    t = F.foes.filter(f => lost(f) > 0).sort((a, b) => lost(b) - lost(a))[0];
  if (!t) return;
  bronze(F, u, t, true, () => !t.dead && !F.over);
  u.rang = F.round;
}
/**
 * After an action. `dead` is how many enemies had fallen before it, `free` is true if Quicken Spell gives the turn back, `kept` if the Ring of Two Voices
 * has kept the spell already, and `healed` are those of the party who have more hit points than before.
 */
export function done(F, u, ab, A, t, { dead, free, kept, healed }) {
  const fell = F.units.filter(q => q.side === 'foe' && q.dead).length - dead;
  if (['cure', 'serious', 'lay', 'miracle'].includes(ab) && wears(u, 'beads'))
    for (const h of new Set(ab === 'miracle' ? healed : [t, ...healed]))
      if (h && !h.safe) {
        h.safe = 1;
        F.emit('aura', { t: h.id, c: 'fff0b0', fx: 'protect', s: 'ward' });
      }
  // Those who fell to something other than a blow, such as a Pillar of Light.
  if (!F.over && !u.down) for (let n = u.thanked || 0; n < fell; n++) thanks(F, u);
  if (A.sp && knows(u, 'rekindle') && (u.lit || 0) < 2 && u.uses[ab] !== undefined && !kept && fell > 0) {
    u.lit = (u.lit || 0) + 1;
    u.uses[ab]++;
    say(F, u, 'Rekindled');
  }
  // What takes no action leaves the rest of the turn as it was.
  if (u.only) {
    if (u.acted) u.only = '';
    return;
  }
  if (F.over || u.down || !u.acted || free || u.spare === F.round) return;
  // With a second turn waiting there is nothing to add, and `only` would stand in its way.
  if (A.sp && knows(u, 'after') && !u.extra) {
    u.spare = F.round;
    u.only = 'can';
    u.acted = false;
  }
  if (A.pr && knows(u, 'swift')) {
    u.spare = F.round;
    u.only = 'deed';
    u.acted = false;
  }
}
/** Does one of the actions above. */
export function deed(F, u, ab, x, y) {
  if (ab === 'surge') {
    u.extra = 1;
    F.emit('aura', { t: u.id, c: '8af08a', fx: 'haste', s: 'breath' });
    say(F, u, 'Second Breath');
    return;
  }
  F.emit('aura', { t: u.id, c: 'c8a0ff', fx: 'blink', s: 'blink' });
  u.x = x;
  u.y = y;
  u.stuck = 0;
  F.emit('aura', { t: u.id, c: 'c8a0ff', fx: 'blink' });
  F.touch(u);
}
