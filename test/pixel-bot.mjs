// Plays pixel fights without thinking ahead, for the tests and for balance.
import assert from 'node:assert/strict';
import { ABIL, GW, GH, reachOf, rangeOf } from '../pixel/rules.js';
/** Whether `ab` cannot get from `s` to `g` at all. The full forecast would say the same, but slowly. `sight` remembers what can be seen this turn. */
const outOfReach = (f, u, ab, A, g, s, sight) => {
  if (A.t === 'seal' || A.t === 'wick') return Math.max(Math.abs(g.x - s.x), Math.abs(g.y - s.y)) > 1;
  if (A.t === 'self') return ab === 'whirl' && !f.reachable(s).length;
  if (A.melee) return !f.within(s, g, reachOf(u, ab));
  if (Math.hypot(g.x - s.x, g.y - s.y) > rangeOf(u, ab) + 0.3) return true;
  const k = ((s.y * GW + s.x) * GH + g.y) * GW + g.x;
  if (!sight.has(k)) sight.set(k, f.sees(s, g));
  return !sight.get(k);
};
const odds = F => F.hits.reduce((n, h) => n + (h.p ?? 0) / 100, 0),
  close = (f, id, d = 3) => {
    const q = f.unit(id);
    return f.foes.filter(e => Math.hypot(e.x - q.x, e.y - q.y) <= d).length;
  };
/** What those spells and prayers are worth to it that do no harm at once. */
const WORTH = {
  charm: (f, u, F) => (f.foes.length > 1 ? odds(F) * 9 : 0),
  command: (f, u, F) => odds(F) * 5,
  slow: (f, u, F) => odds(F) * 4 - 1,
  hold: (f, u, F) => odds(F) * 7 - 1,
  acid: (f, u, F) => Math.min(f.unit(F.hits[0].id).hp, 22),
  shield: f => f.foes.filter(e => e.range).length * 2.5,
  protect: (f, u, F) => close(f, F.hits[0].id) * 3,
  stone: (f, u, F) => close(f, F.hits[0].id) * 3.5,
  aid: (f, u, F) => close(f, F.hits[0].id) * 2.5,
  unseen: (f, u, F) => {
    const q = f.unit(F.hits[0].id);
    return q.hp < q.max * 0.4 && close(f, q.id) ? 7 : 0;
  },
  spirit: (f, u, F, near) => (near < 8 ? 7 : 0),
  prayer: (f, u, F, near) => (near < 6 && f.foes.length > 2 ? 7 : 0),
};
const wicks = (f, k) =>
    Object.keys(f.props)
      .filter(p => f.props[p] === k)
      .map(p => {
        const [x, y] = p.split(',').map(Number);
        return { x, y };
      }),
  beside = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= 1;
/** What a square is worth for the goal of the room: a place beside the hourglass, or beside a burning candle, that nobody else has taken. */
const post = (f, u, s) => {
  const L = f.goal === 'glass' ? [f.bell] : f.goal === 'candles' ? wicks(f, 'lit') : [];
  return L.some(p => beside(s, p) && !f.up.some(h => h !== u && beside(h, p))) ? (f.goal === 'glass' ? 7 : 2) : 0;
};
/** A plain player: the best attack in reach, no thought for later. Good enough to find crashes and to compare changes. Hunter's Mark and Hide take no action, so they come before any attack. */
export function play(f, max = 40) {
  while (!f.over && f.round <= max) {
    for (const u of f.heroes)
      for (let turn = 0; turn < 4 && !f.over && !u.down && !u.acted; turn++) {
        const seen = f.up.filter(h => h !== u),
          sight = new Map();
        let best = null,
          bs = 0.5;
        const spots = [{ x: u.x, y: u.y }],
          R = u.stuck ? null : f.reach(u);
        if (R)
          for (const k in R.D) {
            const [x, y] = k.split(',').map(Number);
            if (R.ok(x, y) && !f.surf[k]) spots.push({ x, y });
          }
        const near = f.foes.length ? Math.min(...f.foes.map(e => Math.hypot(e.x - u.x, e.y - u.y))) : 99;
        if (near < 4 && u.bar.includes('surge') && !f.blocked(u, 'surge')) f.use(u, 'surge', u.x, u.y);
        for (const ab of [...u.bar, 'seal', 'wick']) {
          if (ab === 'ready' || ab === 'defend' || ab === 'surge' || ab === 'step' || f.blocked(u, ab)) continue;
          const A = ABIL[ab],
            goals =
              A.t === 'seal'
                ? [f.bell]
                : A.t === 'wick'
                  ? wicks(f, 'candle')
                  : A.t === 'self'
                    ? [u]
                    : A.t === 'ally' || A.t === 'other' || A.t === 'friend'
                      ? [...f.heroes]
                      : f.foes;
          for (const g of goals)
            for (const s of A.t === 'self' && ab !== 'whirl' ? [u] : spots) {
              if (outOfReach(f, u, ab, A, g, s, sight)) continue;
              const F = f.forecast(u, ab, g.x, g.y, s);
              if (!F.ok) continue;
              let v = 0;
              if (ab === 'seal' || ab === 'wick') v = 14;
              else if (ab === 'potion') {
                const q = f.unit(F.hits[0].id);
                v = q.down ? 18 : q.hp < q.max * 0.35 ? 9 : 0;
              } else if (ab === 'hide') v = !u.hidden && near < 7 ? 30 : 0;
              else if (ab === 'mark')
                v = near < 9 && !f.foes.some(e => e.marked) ? 40 - f.unit(F.hits[0].id).hp * 0.1 - Math.hypot(g.x - u.x, g.y - u.y) : 0;
              else if (ab === 'cure' || ab === 'lay' || ab === 'serious') {
                const q = f.unit(F.hits[0].id);
                v = q.down ? 20 : q.max - q.hp > (ab === 'serious' ? 18 : 12) ? 8 : 0;
              } else if (WORTH[ab]) v = WORTH[ab](f, u, F, near);
              else if (ab === 'miracle') {
                v = f.heroes.reduce((n, h) => n + (h.down ? 12 : Math.min(15, h.max - h.hp) * 0.4), 0) - 8;
              } else if (ab === 'haste') v = near < 6 ? 6 : 0;
              else if (ab === 'bless') v = near < 6 ? 5 : 0;
              else if (ab === 'mirror') v = near < 5 ? 5 : 0;
              else if (ab === 'turn' || ab === 'web' || ab === 'grease' || ab === 'sleep')
                v = F.hits.reduce((n, h) => n + (h.ally ? -5 : 3), 0) - 2;
              else if (ab === 'challenge') v = f.foes.filter(e => Math.hypot(e.x - u.x, e.y - u.y) < 5).length * 1.5;
              else
                for (const h of F.hits) {
                  const q = f.unit(h.id),
                    a = Math.min(q.hp, (h.avg ?? (h.lo + h.hi) / 2) * (h.times || 1)) * (h.p / 100);
                  v += h.ally ? -a * 2 : a + (a >= q.hp * 0.8 ? 3 : 0);
                }
              v += post(f, u, s) + f.shelter(s.x, s.y) * 0.3 - (s === spots[0] ? 0 : 0.1);
              if (v > bs) {
                bs = v;
                best = { ab, g, s };
              }
            }
        }
        if (best && f.doom && f.doom.tiles.some(p => p[0] === best.s.x && p[1] === best.s.y)) {
          const o = spots.find(
            s => !f.doom.tiles.some(p => p[0] === s.x && p[1] === s.y) && f.forecast(u, best.ab, best.g.x, best.g.y, s).ok,
          );
          if (o) best.s = o;
        }
        if (best) {
          if (best.s.x !== u.x || best.s.y !== u.y) f.move(u, best.s.x, best.s.y);
          if (!u.down && !f.over) f.use(u, best.ab, best.g.x, best.g.y) || f.use(u, 'ready');
          check(f);
          continue;
        }
        // Whoever wears the Boots of the Short Way and has nobody in reach steps closer.
        if (u.bar.includes('step') && !f.blocked(u, 'step') && f.foes.length && !u.arms?.far) {
          const e = f.foes[0],
            at = p => Math.hypot(p[0] - e.x, p[1] - e.y),
            L = [];
          for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (!f.surf[[x, y]] && f.forecast(u, 'step', x, y).ok) L.push([x, y]);
          const [p] = L.sort((a, b) => at(a) - at(b));
          if (p && at(p) + 1 < near) {
            f.use(u, 'step', ...p);
            check(f);
            turn--;
            continue;
          }
        }
        if (R) {
          const G = f.reach(u, 60, true);
          let b = null,
            bd = 1e9;
          const dark = wicks(f, 'candle').sort((p, q) => Math.hypot(p.x - u.x, p.y - u.y) - Math.hypot(q.x - u.x, q.y - u.y))[0],
            goal = f.goal === 'candles' && dark ? dark : ['seal', 'glass'].includes(f.goal) && f.seal ? f.bell : f.foes[0] || f.bell;
          for (const s of spots) {
            const d = Math.hypot(s.x - goal.x, s.y - goal.y) + (f.h[s.y][s.x] ? -1 : 0);
            if (d < bd) {
              bd = d;
              b = s;
            }
          }
          if (b && (b.x !== u.x || b.y !== u.y)) f.move(u, b.x, b.y);
        }
        if (!u.acted && !u.down) f.use(u, 'ready');
        void seen;
      }
    f.endTurn();
    check(f);
  }
  return f;
}
export function check(f) {
  const seen = new Set();
  for (const u of f.units) {
    if (u.dead) continue;
    const k = u.x + ',' + u.y;
    assert.ok(u.x >= 0 && u.y >= 0 && u.x < GW && u.y < GH, 'inside the room');
    assert.ok(!f.props[k], `${u.name} stands in a ${f.props[k]}`);
    assert.ok(!seen.has(k), 'two people on one square');
    seen.add(k);
    assert.ok(u.hp >= 0 && u.hp <= u.max);
    assert.equal(u.hp === 0, u.down, u.name);
  }
  for (const e of f.take()) assert.ok(e.e && e.snap);
}
