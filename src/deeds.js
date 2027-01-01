// What some enemies do besides striking, by the rules of the pixel version: they sing, close wounds, ring for more of the dead, or leave some behind.
import { dist } from './util.js';
import { S } from './audio.js';
import { ROUND, The } from './combat.js';
import { SV } from './rules.js';

/** How far a song or a mending hand reaches, in squares. */
const NEAR = 4.3;
/** Nobody rings for more after this round, so that a fight comes to an end. */
const LAST_TOLL = 12;
/** How far the burst of a Cinder reaches, in squares. */
const BURST = 1.5;
const able = f => !f.dead && f.alert && !f.immobile && !(f.fear > 0) && f.side === 'foe';

export const Deeds = {
  /** What the songs of others are worth to a blow of `a`. */
  sung(a) {
    if (!this.px || !a.foe) return 0;
    let n = 0;
    for (const f of this.foes)
      if (f !== a && f.M.sing > n && !this.hushed(f) && able(f) && dist(f, a) <= NEAR) {
        n = f.M.sing;
        this.discover(f, 'sing');
      }
    return n;
  },
  /** Everything that comes round once a round. `turn` is the time that has passed for `a`. */
  deeds(a, turn) {
    const M = a.M;
    if (turn > 0) this.marking(a, turn);
    if (!(turn > 0) || !this.px || !M || !(M.mend || M.knit || M.call) || !a.alert || a.side !== 'foe') return;
    a.beat = (a.beat || 0) + turn;
    if (a.beat < ROUND - 1e-6) return;
    a.beat = 0;
    a.beats = (a.beats || 0) + 1;
    if (M.mend) {
      if (!a.seared && a.hp < a.maxhp) {
        this.heal(a, M.mend < 1 ? Math.round(M.mend * a.maxhp) : M.mend);
        this.discover(a, 'mend');
      }
      a.seared = Math.max(0, (a.seared || 0) - 1);
    }
    if (!able(a)) return;
    if (M.knit && !this.hushed(a)) {
      const o = this.foes
        .filter(q => q !== a && !q.boss && !q.dead && q.side === 'foe' && q.hp < q.maxhp && dist(q, a) <= NEAR)
        .sort((p, q) => q.maxhp - q.hp - (p.maxhp - p.hp))[0];
      if (o) {
        this.heal(o, M.knit);
        this.discover(a, 'knit');
        this.log(`${The(a)} puts ${The(o).replace(/^The /, 'the ')} together again`, 'warn');
      }
    }
    if (M.call && a.beats % 3 === 0 && a.beats <= LAST_TOLL && this.foes.filter(f => !f.dead && f.alert).length < 11)
      if (this.rises(M.call, a.x, a.z, 2.2)) {
        S.toll(0.35);
        this.fx.ring(a.x, a.z, 4, '#ffd890', 0.7);
        this.discover(a, 'call');
        this.log(`${The(a)} rings a handbell, and one of the dead gets up`, 'warn');
      }
  },
  /** Another of the dead gets up near (x, z). Nobody learns anything from fighting it, or a party could wait there and grow strong. */
  rises(k, x, z, r) {
    const q = Math.random() * 6.28,
      p = this.freeNear(x + Math.cos(q) * r, z + Math.sin(q) * r);
    if (!p) return null;
    const f = this.spawnFoe({ m: k, ...p, alert: true, paid: 1 });
    f.op = 0;
    f.called = 1;
    this.fx.aura(p.x, p.z, '#9fd0ff', 30, 0.6);
    this.fx.dust(p.x, 0.2, p.z, 8);
    return f;
  },
  /** Something that was mostly fire. Everybody close by is burned, whoever they fight for. */
  bursts(t) {
    this.discover(t, 'burst');
    this.log(`${The(t)} bursts`, 'warn');
    S.boom();
    this.fx.explode(t.x, t.z, BURST);
    for (const q of [...this.party, ...this.thralls, ...this.foes])
      if (q !== t && !q.dead && !q.down && dist(q, t) < BURST + q.r) this.damage(q, t.M.burst, { type: 'fire' });
    this.kindle(t.x, t.z, BURST);
  },
  /** A blow of `a` sets `t` on fire for a round, unless they save, and the lamp oil beside them in any case. */
  setAlight(a, t) {
    this.discover(a, 'ignites');
    this.kindle(t.x, t.z, 0.8);
    if (t.buffs.ablaze || this.svt(t, SV.BREATH, 0, 'the fire')) return;
    t.buff('ablaze', ROUND, { dps: 3 / ROUND, acc: 0 });
    this.fx.text('on fire', t.x, 1.9, t.z, 'warn');
  },
  /** Pulls `t` up to `n` squares towards `a`, as far as the way is free. */
  hauled(a, t, n) {
    const all = [...this.party, ...this.foes, ...this.npcs],
      was = [t.x, t.z];
    for (let k = 0; k < n * 4; k++) {
      const D = dist(a, t);
      if (D < a.r + t.r + 0.5) break;
      const x = t.x + ((a.x - t.x) / D) * 0.25,
        z = t.z + ((a.z - t.z) / D) * 0.25;
      if (!this.world.walkable(x, z, 0.3) || all.some(q => q !== t && q !== a && !q.dead && Math.hypot(q.x - x, q.z - z) < q.r + t.r))
        break;
      t.x = x;
      t.z = z;
    }
    if (t.x === was[0] && t.z === was[1]) return;
    t.path = null;
    this.discover(a, 'haul');
    this.fx.text('pulled', t.x, 1.9, t.z, 'warn');
  },
  /** What is left of something that was made of several. */
  remains(t) {
    if (!this.px) return;
    if (t.M.burst) this.bursts(t);
    if (!t.M.split) return;
    this.discover(t, 'split');
    this.log(`${The(t)} falls to pieces, and some of them get up`, 'warn');
    for (let i = 0; i < 2; i++) this.rises(t.M.split, t.x, t.z, 0.9);
  },
};
