// What the talents do in a fight. The words are in talents.js, and so is the question who has which. The numbers of the character sheet that a talent
// changes are in rules.js. Everything here is asked at one place each in combat.js, casting.js, turns.js and tactics.js.
import { ROUND, the, The, shoots } from './combat.js';
import { SPELLS } from './data.js';
import { attackRoll, propSum } from './rules.js';
import { knows } from './talents.js';
import { roll, d, dist } from './util.js';
import { S } from './audio.js';

const BESIDE = 2.2, // how close somebody is who stands beside somebody
  NEAR = 3.8,
  CURES = ['cureLight', 'cureSerious', 'cureCritical'];
/** How far somebody throws who has no weapon for it in their hand, and how wide a Volley and a Pillar of Light are. */
export const THROW = 7,
  VOLLEY = 2.6,
  LIGHT = 3;
/** Whether somebody takes a hand in the fight at the moment. */
const able = a => a.up && !a.immobile;

/** Mixed into Game. What a talent has done in this fight or this round is kept in `deeds` of whoever has it. */
export const Feats = {
  /** True once in every round. */
  oncePerRound(a, k) {
    const D = (a.deeds ||= {}),
      T = this.turns,
      last = D[k];
    if (T ? last === 'r' + T.n : typeof last === 'number' && this.time - last < ROUND) return false;
    D[k] = T ? 'r' + T.n : this.time;
    return true;
  },
  /** True once in every fight. */
  oncePerFight(a, k) {
    const D = (a.deeds ||= {});
    return D[k] ? false : (D[k] = true);
  },
  shout(a, s, c = 'heal') {
    this.fx.text(s, a.x, a.rig.height + 0.25, a.z, c);
  },
  /** Somebody else beside `t` who has a talent that protects them. */
  guardian(t, id) {
    return this.party.find(p => p !== t && able(p) && knows(p.ch, id) && dist(p, t) < BESIDE);
  },

  // ---- turns ----
  /** Gives somebody another action. `walk` lets them walk as far again as well. */
  actAgain(a, walk) {
    const T = this.turns;
    if (!T) {
      a.cd = 0;
      return;
    }
    if (T.cur !== a || T.phase !== 'act') return;
    T.again = 1;
    if (walk) T.left += ROUND;
    this.ui.dirty = true;
  },
  /** Begins the second action, if there is one. */
  renewTurn(a) {
    const T = this.turns;
    if (!T?.again || T.cur !== a || a.act) return false;
    Object.assign(T, { again: 0, acted: 0, swings: 0, only: null, still: 0 });
    this.ui.dirty = true;
    return true;
  },
  /** Skills that take no action. */
  costless(a, id) {
    return id === 'surge' || (id === 'stealth' && knows(a.ch, 'dusk'));
  },
  /** What a mastery has left room for, as the second thing in a turn. Says why something cannot be done, or ''. */
  narrowed(id) {
    const only = this.turns?.only,
      s = SPELLS[id];
    return only === 'can' && !(s && !s.lvl)
      ? 'Only a cantrip can still be used this turn'
      : only === 'deed' && s?.lvl
        ? 'No second spell this turn'
        : '';
  },
  /** Two turns in the first round. */
  firstLight(a) {
    if (!a.ch || !knows(a.ch, 'dawn') || !this.oncePerFight(a, 'dawn')) return;
    this.shout(a, 'first light');
    if (this.turns) this.actAgain(a, 1);
    else a.buff('haste', ROUND * 2);
  },

  // ---- spells ----
  /** A spell that uses up memory has been begun. */
  afterCast(a, id) {
    const T = this.turns,
      ch = a.ch,
      s = SPELLS[id];
    // Whoever has cast a spell cannot give back the talent that gave it to them.
    if (ch.fresh) ch.fresh = ch.fresh.filter(t => t !== 'memory');
    a.spelling = { id, until: this.time + 2.6 };
    if (CURES.includes(id) && knows(ch, 'balm') && !ch.abilUsed.balm) {
      ch.abilUsed.balm = 1;
      ch.ready[id]++;
      this.log(`${a.name} keeps ${s.n} in memory, because it was the first since resting`, 'spell');
    }
    if ((this.inFight || T) && propSum(ch, 'voices') && this.oncePerFight(a, 'voices')) {
      ch.ready[id]++;
      this.shout(a, 'two voices');
      this.log(`${a.name} keeps ${s.n} in memory, because a second voice has spoken it`, 'spell');
    }
    if ((this.inFight || T) && knows(ch, 'twin') && this.oncePerFight(a, 'twin')) {
      this.shout(a, 'quickened');
      a.act.dur *= 0.45;
      a.cd = 0;
      if (T) T.acted = 0;
      return;
    }
    for (const [t, only] of [
      ['after', 'can'],
      ['swift', 'deed'],
    ])
      if (knows(ch, t) && this.oncePerRound(a, t)) {
        a.cd = 0;
        if (T) Object.assign(T, { acted: 0, swings: 0, only });
        return;
      }
  },
  /** The enemy that a cantrip leaps to. */
  leapFrom(a, t) {
    return knows(a.ch, 'kindle')
      ? this.foes
          .filter(f => f !== t && !f.dead && f.alert && dist(f, t) < 4.5 && this.world.los(t, f))
          .sort((p, q) => dist(p, t) - dist(q, t))[0]
      : null;
  },
  /** A spell that heals wounds. */
  cure(a, t, n) {
    const m = n + (knows(a.ch, 'balm') ? 4 : 0),
      also = knows(a.ch, 'circle') ? this.party.filter(p => p !== t && !p.dead && dist(p, t) < BESIDE && (p.down || p.hp < p.maxhp)) : [];
    this.heal(t, m);
    for (const p of also) this.heal(p, Math.ceil(m / 2));
    for (const p of [t, ...also]) this.beaded(a, p);
  },

  // ---- the finds of the last levels, which come from the pixel version ----
  /** Whoever is healed by somebody with the Thirty-One Beads is harder to hit until the fight is over. */
  beaded(a, t) {
    if (!this.inFight || t.dead || t.buffs.beads || !propSum(a.ch, 'beads')) return;
    t.buff('beads', 9999);
    this.fx.aura(t.x, t.z, '#fff0b0');
  },
  /** At the start of a fight: whoever wears the Mantle of Soot is hidden. */
  sooty() {
    for (const p of this.party) if (p.up && propSum(p.ch, 'soot')) this.vanish(p, 45);
  },
  /** A companion has fallen. Whoever wears the Crown of the Last Warden fights twice as fast for a while. */
  alone_(t) {
    if (!this.inFight) return;
    for (const p of this.party)
      if (p !== t && p.up && propSum(p.ch, 'warden')) {
        p.buff('haste', ROUND * 2);
        this.shout(p, 'stands alone');
      }
  },
  /** After a blow or a shot that hit: what the hands and the hammer of the last levels do. */
  pixBlow(a, t, ranged) {
    if (ranged) return;
    if (propSum(a.ch, 'rings')) {
      const L = this.foes.filter(f => f !== t && !f.dead && dist(f, t) < BESIDE);
      if (L.length) this.fx.ring(t.x, t.z, 1.6, '#ffb45a', 0.4);
      for (const f of L) this.damage(f, d(6), { src: a });
    }
    if (propSum(a.ch, 'shoves') && !t.dead && !t.boss && !t.M.boss && this.oncePerRound(a, 'shoves')) this.press(a, t, 2);
  },
  /** Pushes an enemy back as far as there is room. */
  press(a, t, far) {
    const L = dist(a, t) || 1;
    t.path = t.rush = null;
    for (let k = 0; k < far; k += 0.25) {
      const p = { x: t.x + ((t.x - a.x) / L) * 0.25, z: t.z + ((t.z - a.z) / L) * 0.25 };
      // Whoever stands behind it stops it. Whoever it was already touching does not, as long as it moves away from them.
      if (
        !this.world.walkable(p.x, p.z, 0.3) ||
        this.live.some(f => f !== t && f !== a && !f.dead && dist(f, p) < Math.min(f.r + t.r, dist(f, t)))
      )
        break;
      t.x = p.x;
      t.z = p.z;
    }
    this.fx.dust(t.x, 0.2, t.z, 8);
  },

  // ---- blows ----
  /** What is taken off an enemy's roll to hit somebody. */
  shielded(t) {
    return (this.guardian(t, 'wall') ? 2 : 0) + (t.buffs.bless?.ward || t.buffs.prayer?.ward ? 2 : 0);
  },
  /** The first attack in a fight of somebody with First Blood. */
  firstBlood(a) {
    return !!a.ch && knows(a.ch, 'ambush') && this.oncePerFight(a, 'ambush');
  },
  /** After any attack of somebody in the party, whether it hit or not. */
  runOn(a) {
    if (!knows(a.ch, 'fleet')) return;
    const T = this.turns;
    if (!T) a.buff('fleet', ROUND);
    else if (T.cur === a && this.oncePerRound(a, 'fleet')) T.left = Math.min(Math.max(T.left, ROUND), T.left + 3 / this.speed(a));
  },
  /** An enemy has missed somebody up close. */
  answer(t, a) {
    if (t.st.w.range || !able(t) || !(knows(t.ch, 'riposte') && this.oncePerRound(t, 'riposte'))) return;
    this.shout(t, 'riposte');
    this.strike(t, a, { back: 1 });
  },
  /** After an attack that hit. `o.hid` says that it came from hiding, and `o.stab` that it was a backstab. */
  afterBlow(a, t, n, o) {
    const c = a.ch;
    if (o.hid && !t.dead && knows(c, 'numb')) {
      if (t.boss) t.buff('slow', ROUND * 2);
      else {
        t.buff('stun', ROUND * 2);
        t.act = null;
        this.callOff(t);
      }
      this.shout(t, t.boss ? 'slowed' : 'numb', 'warn');
    }
    if (o.ranged && !o.many && knows(c, 'split')) {
      const f = this.foes
        .filter(q => q !== t && !q.dead && dist(q, t) < 2.8 && this.world.los(t, q))
        .sort((p, q) => dist(p, t) - dist(q, t))[0];
      if (f)
        this.fx.shoot({
          k: c.equip.main && a.st.w.proj ? a.st.w.proj : 'arrow',
          from: t.aim(),
          target: f,
          speed: 18,
          hit: (p, miss) => {
            if (!miss && !f.dead) this.damage(f, n, { src: a });
          },
        });
    }
    if (o.stab && t.dead && knows(c, 'deathblow') && this.oncePerRound(a, 'deathblow')) {
      this.shout(a, 'deathblow');
      this.actAgain(a);
    }
  },
  /** An enemy has fallen to somebody in the party, in whatever way. */
  felled(a, t) {
    const c = a?.side === 'party' && a.ch,
      q = a?.spelling;
    if (!c || !a.up) return;
    if (q && this.time < q.until && knows(c, 'rekindle') && ((a.deeds ||= {}).lit || 0) < 2) {
      a.deeds.lit = (a.deeds.lit || 0) + 1;
      a.spelling = null;
      c.ready[q.id] = (c.ready[q.id] || 0) + 1;
      this.shout(a, 'rekindled');
      this.log(`${a.name} keeps ${SPELLS[q.id].n} in memory`, 'spell');
    }
    if (knows(c, 'triumph')) for (const p of this.party) if (p.up && dist(p, a) < NEAR && p.hp < p.maxhp) this.heal(p, 5);
    if (knows(c, 'hunt') && this.oncePerRound(a, 'hunt')) {
      this.shout(a, 'the hunt goes on');
      this.actAgain(a);
    }
    if (knows(c, 'ghost') && this.foes.some(f => f !== t && !f.dead && f.alert)) {
      this.vanish(a, 45);
      if (this.turns?.cur === a) this.turns.left = Math.max(this.turns.left, ROUND);
      this.shout(a, 'gone');
    }
  },
  /** Hides somebody at once, whoever is watching. */
  vanish(a, t) {
    a.buff('stealth', t);
    for (const f of this.foes)
      if (f.target === a) {
        f.target = null;
        f.think = 0;
      }
  },
  /** Damage that never happens. */
  unharmed(t, n, o) {
    if (!t.ch) return false;
    if (o.type === 'fire' && !o.src && this.party.some(p => p.up && knows(p.ch, 'inferno'))) {
      this.shout(t, 'unburnt');
      return true;
    }
    if (n < t.hp || t.down || !this.inFight || !knows(t.ch, 'unbroken') || !this.oncePerFight(t, 'unbroken')) return false;
    this.shout(t, 'unbroken');
    this.log(`${t.name} ought to have fallen, but does not even flinch`, 'good');
    return true;
  },
  /** Somebody is about to fall. True if a cleric does not allow it. */
  spared(t) {
    const by = this.inFight && this.party.find(p => p !== t && able(p) && knows(p.ch, 'notyet') && !p.deeds?.notyet);
    if (!by || !this.oncePerFight(by, 'notyet')) return false;
    this.shout(by, 'not yet!');
    this.log(`${by.name} does not let ${t.name} fall`, 'good');
    t.hp = Math.ceil(t.maxhp / 3);
    this.fx.mend(t, '#ffe2a0', 2);
    S.heal();
    return true;
  },
  /** An enemy has walked from (x, z) to where it is now. Whoever is a Gatekeeper strikes it as it comes within reach. */
  walkedIn(f, x, z) {
    if (!f.alert || f.dead) return;
    for (const h of this.party) {
      if (!knows(h.ch, 'sentry') || !able(h) || h.st.w.range || h.unseen) continue;
      const R = this.reach(h, f) + 0.35;
      if (dist(h, f) >= R || Math.hypot(x - h.x, z - h.z) < R || !this.world.los(h, f)) continue;
      const D = (h.deeds ||= {});
      if (this.rt - (D.sentry ?? -99) < ROUND * 1.9) continue;
      D.sentry = this.rt;
      this.shout(h, 'halt!');
      h.rotT = Math.atan2(f.x - h.x, f.z - h.z);
      S.swing();
      this.strike(h, f, { back: 1 });
      if (f.dead) return;
    }
  },
  /** Throws an enemy back, away from `a`. */
  hurl(a, t) {
    const L = dist(a, t) || 1,
      dx = (t.x - a.x) / L,
      dz = (t.z - a.z) / L,
      hurt = (f, s) => {
        this.shout(f, s, 'warn');
        S.hit('B');
        this.damage(f, d(6), { src: a });
      };
    t.path = t.rush = null;
    for (let k = 0; k < 4 && !t.dead; k += 0.25) {
      const x = t.x + dx * 0.25,
        z = t.z + dz * 0.25,
        other = this.foes.find(f => f !== t && !f.dead && Math.hypot(f.x - x, f.z - z) < f.r + t.r);
      if (other) {
        hurt(other, 'struck');
        return hurt(t, 'struck');
      }
      if (!this.world.walkable(x, z, 0.3)) return hurt(t, 'into the wall');
      t.x = x;
      t.z = z;
    }
    this.fx.dust(t.x, 0.2, t.z, 8);
  },

  // ---- skills ----
  /** How far away an enemy can be for a skill that is aimed at one. */
  skillReach(a, id, t) {
    return id === 'knock' || id === 'smite' ? this.reach(a, t) + 0.6 : id === 'pin' ? a.st.w.range || THROW : 3.6;
  },
  /** The enemy that a skill is meant for: the one pointed at, or else the nearest that it could reach. */
  skillTarget(a, id, at) {
    if (at?.target?.foe && !at.target.dead) return at.target;
    const far = id === 'pin' ? a.st.w.range || THROW : 2.6;
    return this.foes
      .filter(f => !f.dead && dist(f, a) < far && this.world.sees(f.x, f.z) && this.world.los(a, f))
      .sort((p, q) => dist(p, a) - dist(q, a))[0];
  },
  /** The skills that come with these talents. `cd` begins the wait until the next time, or returns false. */
  featSkill(a, id, at, cd) {
    const g = this,
      F = g.fx,
      no = s => {
        if (a === g.lead) g.warn(s);
        return false;
      },
      turn = p => (a.rotT = Math.atan2(p.x - a.x, p.z - a.z)),
      shot = (t, o) => {
        const w = a.st.w,
          from = a.rig.hand(shoots(w));
        from.y = Math.max(from.y, 0.8);
        F.shoot({
          k: w.proj || 'dart',
          from,
          target: t,
          speed: 18,
          arc: dist(a, t) * 0.05,
          block: p => g.world.blocksSight(Math.floor(p.x), Math.floor(p.z)),
          hit: (p, miss) => {
            if (miss || t.dead) return;
            S.arrow();
            const hp = t.hp;
            g.strike(a, t, { ranged: true, hit: !w.range && knows(a.ch, 'steady') ? 2 : 0, ...o });
            if (o.pin && !t.dead && t.hp < hp) {
              t.buff(t.boss ? 'lame' : 'pinned', ROUND * 3);
              t.path = t.rush = null;
              g.shout(t, t.boss ? 'slowed' : 'cannot walk', 'warn');
            }
          },
        });
      };
    if (id === 'surge') {
      if (!cd('surge', ROUND * 3)) return false;
      S.buff();
      F.aura(a.x, a.z, '#a8f0a0', 34, 0.7);
      g.shout(a, 'second breath');
      g.log(`${a.name} finds a second breath`, 'spell');
      if (g.turns) g.actAgain(a, 1);
      else a.buff('haste', ROUND * 2);
      return true;
    }
    if (id === 'pin') {
      const t = g.skillTarget(a, id, at);
      if (!t) return no('There is no enemy in range');
      if (dist(a, t) > g.skillReach(a, id, t) || !g.world.los(a, t)) return no('That is out of range');
      if (!cd('pin', ROUND * 3)) return false;
      turn(t);
      g.log(`${a.name} aims at the legs of ${the(t)}`, 'spell');
      g.begin(a, shoots(a.st.w) ? 'shoot' : 'throw', 0.7, 0.5, () => shot(t, { pin: 1 }));
      a.cd = ROUND * 0.8;
      return true;
    }
    if (id === 'volley') {
      const p = at || a,
        far = a.st.w.range || THROW;
      if (dist(a, p) > far + 0.5 || !g.world.los(a, p)) return no('That is out of range');
      const L = g.areaFoes(p.x, p.z, VOLLEY);
      if (!L.length) return no('There is no enemy there');
      if (!cd('volley', ROUND * 4)) return false;
      turn(p);
      g.log(`${a.name} ${a.st.w.range ? 'shoots' : 'throws'} at everything there`, 'spell');
      F.ring(p.x, p.z, VOLLEY, '#c8b890', 0.4, 0.8);
      g.begin(a, shoots(a.st.w) ? 'shoot' : 'throw', 0.8, 0.5, () => {
        S.bow();
        for (const f of L) if (!f.dead) shot(f, { many: 1 });
      });
      a.cd = ROUND * 0.8;
      return true;
    }
    if (id === 'smite') {
      const t = g.skillTarget(a, id, at);
      if (!t || dist(a, t) > g.skillReach(a, id, t) + 0.2) return no('There is no enemy within reach');
      if (!cd('smite', ROUND * 3)) return false;
      turn(t);
      g.begin(a, 'slash', 0.8, 0.46, () => {
        if (t.dead) return;
        const r = attackRoll(a.st.thac0, a.st.hit + (t.up && t.target && t.target !== a ? 1 : 0), t.ac());
        a.unbuff('stealth');
        a.unbuff('invis');
        F.beam(t.x, t.z, 0.4, 4, '#ffe9b0', 0.6);
        if (!r.hit) {
          S.swing();
          F.text('miss', t.x, t.rig.height, t.z, 'miss');
          g.log(`${The(a)} misses ${the(t)}`, 'dim');
          return g.provoke(t, a);
        }
        const n = roll('3d6+4');
        S.crit();
        F.strike(t.x, 1.1, t.z, '#ffe9b0', 1.8);
        F.shake = Math.max(F.shake, 0.2);
        g.log(`${a.name} smites ${the(t)} for ${n} damage`, 'good');
        g.damage(t, n, { src: a, crit: 1, melee: 1 });
      });
      a.cd = ROUND * 0.8;
      return true;
    }
    if (id === 'miracle' || id === 'light') {
      const p = at || a;
      if (a.ch.abilUsed[id]) return no('This works once, and comes back when you rest');
      if (id === 'light' && (dist(a, p) > 11 || !g.world.los(a, p))) return no('That is out of range');
      if (!cd(id, ROUND)) return false;
      a.ch.abilUsed[id] = 1;
      if (id === 'light') turn(p);
      g.begin(a, 'raise', 1.1, 0.45, () => {
        S.turn();
        if (id === 'miracle') {
          F.sigil(a.x, a.z, 5, '#ffe9b0', 2.6, 1);
          F.light(a.x, 2.4, a.z, '#ffe2a0', 34, 15, 1.4);
          g.log(`${a.name} prays for a miracle`, 'spell');
          for (const q of g.party)
            if (!q.dead) {
              F.beam(q.x, q.z, 0.5, 3.4, '#ffe9b0', 1.4, 0, q);
              g.heal(q, 15);
              g.beaded(a, q);
            }
          return;
        }
        F.sigil(p.x, p.z, LIGHT * 1.2, '#ffe9b0', 1.8, 1);
        F.beam(p.x, p.z, LIGHT * 0.8, 9, '#ffe9b0', 1.1, 1);
        F.light(p.x, 3, p.z, '#ffe2a0', 34, 14, 0.9);
        const n = roll('5d6');
        g.log(`A pillar of light does ${n} damage`, 'spell');
        for (const f of g.areaFoes(p.x, p.z, LIGHT)) g.damage(f, n, { src: a });
      });
      return true;
    }
    return false;
  },
  /** The skills from these talents that a companion uses without being told. True if they have begun one. */
  allyFeat(a, foes) {
    const g = this,
      ok = k => !g.unsaid(a, k) && knows(a.ch, k) && !(a[k + 'Cd'] > 0) && !a.ch.abilUsed?.[k],
      seen = foes.filter(f => !f.dead && g.world.los(a, f)),
      thick = (r, far) =>
        seen
          .filter(f => dist(f, a) < far)
          .map(f => [f, seen.filter(q => dist(q, f) < r).length])
          .sort((p, q) => q[1] - p[1])[0],
      use = (id, t) => g.skill(a, id, t && { target: t, x: t.x, z: t.z }),
      far = a.st.w.range || THROW;
    if (!a.ch.talents?.length) return false;
    if (ok('miracle') && g.party.filter(p => !p.dead && (p.down || p.hp < p.maxhp * 0.4)).length > 1) return use('miracle');
    const by = seen.filter(f => dist(f, a) < g.reach(a, f) + 0.6);
    if (ok('surge') && by.length && !g.turns) use('surge');
    if (ok('light')) {
      const q = thick(LIGHT, 11);
      if (q && (q[1] > 2 || q[0].boss)) return use('light', q[0]);
    }
    if (ok('smite') && by.length) return use('smite', by.sort((p, q) => q.hp - p.hp)[0]);
    if (ok('volley')) {
      const q = thick(VOLLEY, far);
      if (q?.[1] > 2) return use('volley', q[0]);
    }
    if (ok('pin') && !a.unseen) {
      const f = seen.find(f => !f.boss && !f.buffs.pinned && !f.M.range && f.target?.up && dist(f, f.target) > 2.5 && dist(f, a) < far);
      if (f) return use('pin', f);
    }
    return false;
  },
};
