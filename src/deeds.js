// What some enemies do besides striking, by the rules of the pixel version: they sing, close wounds, ring for more of the dead, or leave some behind.
import { dist } from './util.js';
import { S } from './audio.js';
import { ROUND, The } from './combat.js';

/** How far a song or a mending hand reaches, in squares. */
const NEAR = 4.3;
/** Nobody rings for more after this round, so that a fight comes to an end. */
const LAST_TOLL = 12;
const able = f => !f.dead && f.alert && !f.immobile && !(f.fear > 0) && f.side === 'foe';

export const Deeds = {
  /** What the songs of others are worth to a blow of `a`. */
  sung(a) {
    if (!this.px || !a.foe) return 0;
    let n = 0;
    for (const f of this.foes)
      if (f !== a && f.M.sing > n && able(f) && dist(f, a) <= NEAR) {
        n = f.M.sing;
        this.discover(f, 'sing');
      }
    return n;
  },
  /** Everything that comes round once a round. `turn` is the time that has passed for `a`. */
  deeds(a, turn) {
    const M = a.M;
    if (!(turn > 0) || !this.px || !M || !(M.mend || M.knit || M.call) || !a.alert || a.side !== 'foe') return;
    a.beat = (a.beat || 0) + turn;
    if (a.beat < ROUND - 1e-6) return;
    a.beat = 0;
    a.beats = (a.beats || 0) + 1;
    if (M.mend) {
      if (!a.seared && a.hp < a.maxhp) {
        this.heal(a, M.mend);
        this.discover(a, 'mend');
      }
      a.seared = 0;
    }
    if (!able(a)) return;
    if (M.knit) {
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
  /** What is left of something that was made of several. */
  remains(t) {
    if (!this.px || !t.M.split) return;
    this.discover(t, 'split');
    this.log(`${The(t)} falls to pieces, and some of them get up`, 'warn');
    for (let i = 0; i < 2; i++) this.rises(t.M.split, t.x, t.z, 0.9);
  },
};
