// Casting: aiming a spell, paying for it, and what every spell does. How the party decides to cast is in combat.js, and how a spell looks is in magic.js.
import { SILENT } from './oddrooms.js';
import * as THREE from 'three';
import { ROUND, the, The } from './combat.js';
import { attackRoll, SV } from './rules.js';
import { SPELLS } from './data.js';
import { roll, d, clamp, dist, rnd } from './util.js';
import { S } from './audio.js';
import { has, knows, further } from './talents.js';

const cantDice = (lv, dice) => {
  let n = 0;
  for (let i = lv >= 9 ? 3 : lv >= 5 ? 2 : 1; i > 0; i--) n += roll(dice);
  return n;
};
/** What a Shining Orb does at each level of its caster. The seventh is the strongest. */
const ORB = [
  { n: 'white', c: '#f4f0ff', d: '1d4', k: 'light', w: 'Dazzled', e: { hit: -4, ac: 4, save: -4 } },
  { n: 'red', c: '#ff4a38', d: '1d6', k: 'heat', w: 'Weakened', e: { hit: -1, ac: 1 } },
  { n: 'orange', c: '#ff8a2a', d: '1d8', k: 'fire' },
  { n: 'yellow', c: '#ffe03a', d: '1d10', k: 'blind', w: 'Blinded', e: { hit: -4, ac: 4 } },
  { n: 'green', c: '#6fe04a', d: '1d12', k: 'cloud' },
  { n: 'green', c: '#6fe04a', d: '1d12', k: 'cloud' },
  { n: 'blue', c: '#4a8aff', d: '2d8', k: 'hold' },
];
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export const Casting = {
  castFor(a, id, t) {
    return this.cast(a, id, t ? { target: t, x: t.x, z: t.z } : { x: a.x, z: a.z });
  },
  // ---- spells ----
  /** Settles who or what a spell is meant for: an enemy near the pointer, or for healing whoever needs it most. Null if there is nobody. */
  aimSpell(a, id, at) {
    const s = SPELLS[id],
      g = this;
    if (s.target === 'enemy' && !(at.target?.foe && !at.target.dead)) {
      const c = g.foes
        .filter(f => !f.dead && Math.hypot(f.x - at.x, f.z - at.z) < 2.2 && g.world.sees(f.x, f.z))
        .sort((p, q) => Math.hypot(p.x - at.x, p.z - at.z) - Math.hypot(q.x - at.x, q.z - at.z))[0];
      if (!c) {
        if (a === g.lead) g.warn('You must choose an enemy');
        return null;
      }
      at = { target: c, x: c.x, z: c.z };
    }
    if (id === 'charmPerson' && !g.charmable(at.target)) {
      if (a === g.lead)
        g.warn(
          at.target.M.rank
            ? 'The dead cannot be charmed'
            : at.target.boss || at.target.champ
              ? 'This creature is too strong-willed to be charmed'
              : 'Only people and humanlike creatures can be charmed',
        );
      return null;
    }
    if (s.target === 'ally' && !(at.target?.side === 'party')) {
      const c =
        g.party.filter(p => !p.dead && Math.hypot(p.x - at.x, p.z - at.z) < 1.4)[0] ||
        (id === 'mend'
          ? g.party.filter(p => p.up).sort((p, q) => p.hp / p.maxhp - q.hp / q.maxhp)[0]
          : id.startsWith('cure') && id !== 'cureDisease'
            ? g.party.filter(p => !p.dead).sort((p, q) => p.hp / p.maxhp - q.hp / q.maxhp)[0]
            : a);
      at = { target: c, x: c.x, z: c.z };
    }
    if (id === 'mend' && (at.target.down || at.target.hp >= at.target.maxhp / 2)) {
      if (a === g.lead)
        g.warn(
          at.target.down
            ? 'This orison cannot help somebody who has fallen'
            : `${at.target.name} already has half of their hit points, so this orison can do no more`,
        );
      return null;
    }
    return at;
  },
  /** at: {target?, x, z}. `scroll` skips memory. Returns false if it could not start. */
  cast(a, id, at, scroll = false) {
    const s = SPELLS[id],
      g = this,
      ch = a.ch;
    if (!s || a.act || a.immobile || !a.up || !g.mayAct(a, a === g.lead, id)) return false;
    if (g.hushed(a)) {
      if (a === g.lead) g.warn(g.noSpell(a, id));
      return false;
    }
    const free = !s.lvl;
    if (free ? a[id + 'Cd'] > 0 : !scroll && !g.casts(a, id)) {
      if (a === g.lead && !free) g.warn(g.noSpell(a, id));
      return false;
    }
    at = g.aimSpell(a, id, at);
    if (!at) return false;
    if (['enemy', 'ground', 'ally'].includes(s.target)) {
      const D = Math.hypot(at.x - a.x, at.z - a.z);
      if (D > s.range || !g.world.los(a, at)) {
        if (a === g.lead) {
          if (s.target === 'ground' && g.world.los(a, at)) {
            const k = s.range / D;
            at = { x: a.x + (at.x - a.x) * k, z: a.z + (at.z - a.z) * k };
          } else {
            g.warn(D > s.range ? 'That is out of range' : 'You cannot see the target from here');
            return false;
          }
        } else return false;
      }
    }
    if (Math.hypot(at.x - a.x, at.z - a.z) > 0.3) a.rotT = Math.atan2(at.x - a.x, at.z - a.z);
    a.path = null;
    if (free) a[id + 'Cd'] = ROUND * s.cool;
    else {
      if (!scroll) ch.ready[id]--;
      S.cast(s.cls);
      g.fx.gather(a, s.col, 0.45 + s.ct, s.lvl, s.cls === 'cleric' ? 1 : 0);
    }
    if (!s.again) g.log(`${a.name} casts ${s.n}`, 'spell');
    const lv = scroll ? Math.max(a.st.lv, s.lvl * 2) : a.st.lv,
      dir = a.rotT ?? a.rot;
    g.begin(a, 'cast', 0.45 + s.ct, 0.6, () => {
      if (!['invisibility'].includes(id)) a.unbuff('invis');
      a.unbuff('stealth');
      g.effect(a, id, at, lv, dir);
    });
    if (!free) a.cd = Math.max(a.cd, ROUND * 0.75);
    a.spelling = null;
    if (!scroll && !free) {
      g.afterCast(a, id);
      g.spent(a, id);
    }
    g.ui.dirty = true;
    return true;
  },
  noSpell(a, id) {
    if (this.hushed(a)) return SILENT;
    return `${a.name} has no ${SPELLS[id].n} left in memory. ${(k => (k ? `Cast a cantrip such as ${SPELLS[k].n}, or rest` : 'Rest'))(this.cantrips(a)[0])} to regain spells`;
  },
  /** Explains what a caster can still do when a memorised spell has just been used for the last time, and makes a cantrip that attacks the chosen spell. */
  spent(a, id) {
    const c = a.ch,
      left = Object.keys(c.ready).filter(k => c.ready[k] > 0);
    if (c.ready[id] > 0) return;
    const B = (c.bar ||= this.makeBar(a));
    const q = this.cantrips(a).find(k => SPELLS[k].again && B.some(b => b.id === k));
    if (q && (c.pick || B[0]?.id) === id) c.pick = q;
    if (a.cid && this.stance(a) === 'free') return;
    this.log(
      left.length
        ? `${a.name} has no ${SPELLS[id].n} left, but still has ${left
            .map(k => SPELLS[k].n)
            .join(', ')
            .replace(/, ([^,]*)$/, ' and $1')} in memory`
        : `${a.name} has no spells left in memory until the party rests.${(k => (k ? ` Cantrips such as ${SPELLS[k].n} never run out` : ''))(this.cantrips(a)[0])}`,
      'spell',
    );
  },
  /** Whether a point can be seen from (x, z), with no wall between. */
  openFrom(x, z) {
    const W = this.world;
    return (p, q) => W.ray(x, z, p, q, (u, v) => W.blocksSight(u, v));
  },
  areaFoes(x, z, r) {
    return this.foes.filter(
      f =>
        !f.dead && Math.hypot(f.x - x, f.z - z) < r + f.r * 0.6 && this.world.ray(x, z, f.x, f.z, (p, q) => this.world.blocksSight(p, q)),
    );
  },
  hammerHit(a, t) {
    this.fx.shoot({
      k: 'hammer',
      from: V3(t.x + rnd.f(-1.5, 1.5), 2.6, t.z + rnd.f(-1.5, 1.5)),
      target: t,
      speed: 9,
      trail: '#ffe3a0',
      li: 6,
      hit: () => {
        if (t.dead) return;
        const b = 1 + Math.floor((a.st.lv - 1) / 6),
          r = attackRoll(a.st.thac0, b, t.ac());
        if (r.hit) {
          S.hit('B');
          this.fx.strike(t.x, 1.1, t.z, '#ffd890', 1.4);
          this.fx.wave(t.x, t.z, 1.3, '#ffd890', 0.5, 0.35);
          this.damage(t, d(4) + (t.M?.size === 'L' ? 0 : 1) + b, { src: a });
        } else this.fx.text('miss', t.x, t.rig.height, t.z, 'miss');
      },
    });
  },
  /** A cantrip that must hit its target. `land` does the damage. */
  zap(a, T, lv, s, from, plus, dice, land) {
    const g = this,
      F = g.fx;
    if (s.n !== 'Holy Light') S.missile();
    F.shoot({
      k: 'orb',
      from: from.clone(),
      target: T,
      speed: 17,
      wob: 0.5,
      trail: s.col,
      li: 6,
      hit: () => {
        if (T.dead) return;
        const r = attackRoll(a.st.thac0, plus + Math.max(0, a.st.arc ?? a.st.hit), T.ac()),
          q = `|rolled ${r.n}, needed ${clamp(r.need, 2, 20)}`;
        if (!r.hit) {
          g.log(`${a.name}'s ${s.n} misses ${the(T)}${q}`, 'dim');
          F.text('miss', T.x, T.rig.height, T.z, 'miss');
          g.provoke(T, a);
          return;
        }
        const n = cantDice(lv, dice);
        g.log(`${a.name}'s ${s.n} hits ${the(T)} for ${n} damage${q}`, 'good');
        F.strike(T.x, 1, T.z, s.col, 0.8);
        land(n);
        g.fork(a, T, n, s.col);
      },
    });
  },
  /** The talent that lets a cantrip leap to a second enemy. */
  fork(a, T, n, col) {
    const g = this,
      full = g.leapFrom(a, T),
      q =
        full ||
        (has(a.ch, 'fork') &&
          g.foes
            .filter(f => f !== T && !f.dead && f.alert && dist(f, T) < 4.5 && g.world.los(T, f))
            .sort((x, y) => dist(x, T) - dist(y, T))[0]);
    if (q) {
      g.fx.bolt(T.aim(), q.aim(), col, 0.25, 0.04);
      g.damage(q, full ? n : Math.max(1, n >> 1), { src: a });
    }
  },
  effect(a, id, at, lv, dir, leapt) {
    const g = this,
      F = g.fx,
      T = at.target,
      wide = further(a.ch, id),
      s = wide > 1 ? { ...SPELLS[id], rad: SPELLS[id].rad * wide } : SPELLS[id],
      more = knows(a.ch, 'bolts') ? 1 : 0,
      long = knows(a.ch, 'extend') ? 2 : 1,
      ward = { ward: knows(a.ch, 'ward') ? 1 : 0 },
      hand = a.rig.hand(true),
      hv = V3(hand.x, Math.max(0.9, hand.y), hand.z),
      dull = -(a.st.pow || 0),
      will = (has(a.ch, 'focus') ? -2 : 0) + dull,
      pyre = has(a.ch, 'pyre') ? Math.min(10, lv) : 0,
      mercy = has(a.ch, 'mercy') ? lv : 0,
      half = (t, i = SV.SPELL, w = s.n) => (g.svt(t, i, will, w) ? 0.5 : 1);
    // A cantrip that does no harm, or more than harm, does the same to a second enemy.
    const next = !leapt && ['shove', 'dazzle', 'rime'].includes(id) && g.leapFrom(a, T);
    if (next) {
      F.bolt(T.aim(), next.aim(), s.col, 0.25, 0.04);
      g.effect(a, id, { target: next, x: next.x, z: next.z }, lv, dir, 1);
    }
    const all = f => g.party.filter(p => !p.dead && dist(p, a) < 14).forEach(f);
    switch (id) {
      case 'spark':
        g.zap(a, T, lv, s, hv, 4, '1d4', n => {
          F.bolt(V3(a.x, 1.2, a.z).lerp(T.aim(), 0.55), T.aim(), s.col, 0.16, 0.035);
          g.damage(T, n, { src: a });
        });
        break;
      case 'ember':
        S.fire();
        g.zap(a, T, lv, s, hv, 2, '1d6', n => {
          F.embers(T.x, T.z, 0.5, s.col, 1.6);
          g.damage(T, n, { src: a, type: 'fire' });
        });
        break;
      case 'holyLight':
        S.buff();
        F.beam(T.x, T.z, 0.3, 3, s.col, 0.5, 0, T);
        g.zap(a, T, lv, s, hv, 4, T.M.rank ? '1d6' : '1d4', n => {
          F.flare(T.x, 1.1, T.z, 1.1, s.col, 0.3);
          g.damage(T, n, { src: a });
        });
        break;
      case 'knell': {
        S.toll(0.18);
        F.wave(T.x, T.z, 1.2, s.col, 1.6, 0.6);
        F.wave(T.x, T.z, 0.8, s.col, 2.2, 0.8);
        if (g.svt(T, SV.SPELL, will, s.n)) {
          F.text('resists', T.x, T.rig.height, T.z, 'miss');
          g.provoke(T, a);
          break;
        }
        const n = cantDice(lv, T.hp < T.maxhp ? '1d8' : '1d4');
        g.log(`${a.name}'s Knell does ${n} damage to ${the(T)}`, 'good');
        g.damage(T, n, { src: a });
        g.fork(a, T, n, s.col);
        break;
      }
      case 'rime': {
        S.cold();
        F.strike(T.x, 1, T.z, s.col, 1);
        F.aura(T.x, T.z, s.col, 20, 0.5);
        const n = d(3);
        g.damage(T, n, { src: a, type: 'cold' });
        if (!leapt && !next) g.fork(a, T, n, s.col);
        if (!T.dead && !T.boss && !T.buffs.slow && !g.svt(T, SV.SPELL, will, s.n)) {
          T.buff('slow', ROUND * 2);
          F.text('slowed', T.x, T.rig.height + 0.2, T.z, 'warn');
        }
        break;
      }
      case 'shove': {
        S.magic();
        F.wave(T.x, T.z, 0.8, s.col, 0.5, 0.4);
        F.spell(T.x, T.rig.height + 0.1, T.z, s.col, 16);
        g.provoke(T, a);
        if (T.boss) {
          F.text('not fooled', T.x, T.rig.height, T.z, 'miss');
          break;
        }
        if (g.svt(T, SV.SPELL, will, s.n)) {
          F.text('resists', T.x, T.rig.height, T.z, 'miss');
          break;
        }
        if (T.act) {
          T.act = null;
          g.callOff(T);
        }
        T.path = null;
        T.rotT = T.rot + 2.2;
        T.buff('stun', ROUND * 0.7);
        F.text('looks away', T.x, T.rig.height + 0.2, T.z, 'warn');
        break;
      }
      case 'glimmer':
        a.buff('cover', ROUND * 3);
        S.buff();
        F.shell(a, 0.7, s.col, 0.8, 0, 0.9);
        F.aura(a.x, a.z, s.col, 18);
        break;
      case 'shelter':
        T.buff('cover', ROUND * 3);
        S.buff();
        F.shell(T, 0.75, s.col, 0.9, 0, 1);
        break;
      case 'guidance':
        T.buff('guided', ROUND * 3);
        S.buff();
        F.sigil(T.x, T.z, 0.8, s.col, 1.2, 1, T);
        F.aura(T.x, T.z, s.col, 20);
        break;
      case 'mend':
        S.heal();
        if (!T.dead && !T.down) g.heal(T, Math.min(d(4), Math.max(0, Math.ceil(T.maxhp / 2 - T.hp))));
        F.mend(T, s.col, 0.6);
        break;
      case 'dazzle':
        S.missile();
        F.spell(T.x, T.rig.height * 0.85, T.z, s.col, 26);
        F.flare(T.x, T.rig.height * 0.85, T.z, 1.5, s.col, 0.5);
        F.light(T.x, T.rig.height, T.z, s.col, 24, 7, 0.4);
        g.provoke(T, a);
        if (!g.svt(T, SV.SPELL, will, s.n)) {
          T.buff('dazzle', ROUND * 3);
          F.text('dazzled', T.x, T.rig.height + 0.2, T.z, 'warn');
        }
        break;
      case 'magicMissile': {
        const n = Math.min(5, 1 + Math.floor((lv - 1) / 2)) + 2 * more;
        S.missile();
        for (let i = 0; i < n; i++)
          F.shoot({
            k: 'orb',
            from: hv.clone(),
            target: T,
            speed: 10 + i * 1.2,
            wob: 1 + i * 1.7,
            trail: s.col,
            li: 8,
            hit: () => {
              if (!T.dead) {
                g.damage(T, d(4) + 1, { src: a });
                F.strike(T.x, 1, T.z, s.col, 1.1);
              }
            },
          });
        break;
      }
      case 'sleep': {
        S.buff();
        F.sigil(at.x, at.z, 3, s.col, 2);
        F.wave(at.x, at.z, 3, s.col, 0.7, 1.1);
        F.light(at.x, 1.4, at.z, s.col, 15, 8, 1.2);
        F.spray(40, { x: at.x, y: 0.6, z: at.z, sp: 1.6, v: 0.4, c: s.col, b: 1, s: 0.12, life: 1 });
        let hd = roll('2d4');
        let n = 0;
        for (const f of g
          .areaFoes(at.x, at.z, 3)
          .filter(f => f.sleepy)
          .sort((p, q) => p.hdn() - q.hdn())) {
          if (hd < f.hdn()) break;
          hd -= f.hdn();
          f.buff('sleep', 14 * long);
          f.path = null;
          f.act = null;
          F.text('asleep', f.x, f.rig.height, f.z, 'warn');
          n++;
        }
        g.log(n ? `${n === 1 ? 'One enemy falls' : n + ' enemies fall'} asleep` : 'Nothing here is affected by the spell', 'spell');
        break;
      }
      case 'burningHands':
        S.fire();
        g.cone(a, dir, 4 * wide, s.col);
        for (const f of g.foes)
          if (!f.dead && g.inCone(a, f, dir, 4.2 * wide, 0.6))
            g.damage(f, (roll(`${1 + more}d3`) + 2 * Math.min(10, lv) + pyre) * half(f), { src: a, type: 'fire' });
        g.kindled(g.oil(p => g.inCone(a, { ...p, r: 0.3 }, dir, 4.2 * wide, 0.6)));
        break;
      case 'shield':
        a.buff('shield', 300);
        S.buff();
        F.shell(a, 1.15, s.col, 0.8, 1, 2.6);
        F.wave(a.x, a.z, 1.5, s.col, 0.9, 0.5);
        break;
      case 'chromaticOrb': {
        const O = ORB[Math.min(lv, 7) - 1],
          D = dist(a, T),
          near = D <= 5 ? 3 : D <= 10 ? 2 : 1;
        S.missile();
        F.flare(hv.x, hv.y, hv.z, 1, O.c, 0.3);
        F.shoot({
          k: 'orb',
          from: hv,
          target: T,
          speed: 13,
          trail: O.c,
          li: 12,
          hit: () => {
            if (T.dead) return;
            const r = attackRoll(a.st.thac0, near + Math.max(0, a.st.arc ?? a.st.hit), T.ac()),
              q = `|rolled ${r.n}, needed ${clamp(r.need, 2, 20)}`;
            if (!r.hit) {
              g.log(`${a.name}'s ${O.n} orb misses ${the(T)}${q}`, 'dim');
              F.text('miss', T.x, T.rig.height, T.z, 'miss');
              g.provoke(T, a);
              return;
            }
            const n = roll(O.d) + (more ? d(+O.d.split('d')[1]) : 0),
              name = the(T);
            F.strike(T.x, 1.1, T.z, O.c, 1.7);
            F.wave(T.x, T.z, 1.7, O.c, 0.9, 0.5);
            F.light(T.x, 1.4, T.z, O.c, 26, 7, 0.5);
            if (O.k === 'fire') {
              S.fire();
              F.embers(T.x, T.z, 1, '#ff5a14', 2.2);
            }
            g.log(`${a.name}'s ${O.n} orb hits ${name} for ${n} damage${q}`, 'good');
            g.damage(T, n, { src: a, type: O.k === 'fire' ? 'fire' : undefined });
            if (O.k === 'cloud')
              F.spray(46, {
                smoke: 1,
                x: T.x,
                y: 0.7,
                z: T.z,
                sp: 1,
                v: 0.7,
                c: '#4f7a22',
                c1: '#20300c',
                b1: 1,
                s: 0.5,
                s1: 1.4,
                life: 1.8,
                a: 0.5,
                drag: 2,
              });
            if (O.k === 'cloud') {
              for (const f of g.areaFoes(T.x, T.z, 1.2))
                if (!f.boss && !f.M.rank && !f.M.mindless && !g.svt(f, SV.DEATH, will, 'the fumes')) {
                  f.buff('stun', ROUND * 2);
                  F.text('choking', f.x, f.rig.height + 0.2, f.z, 'warn');
                }
              return;
            }
            if (T.dead || O.k === 'fire' || g.svt(T, SV.SPELL, will, s.n)) return;
            if (O.k === 'hold') {
              if (T.boss) return;
              T.buff('held', 10);
              T.act = null;
              F.text('paralysed', T.x, T.rig.height + 0.2, T.z, 'warn');
              return;
            }
            T.buff('orb', ROUND * (O.k === 'blind' ? lv : 1), { ...O.e, n: O.w });
            F.text(O.w.toLowerCase(), T.x, T.rig.height + 0.2, T.z, 'warn');
          },
        });
        break;
      }
      case 'charmPerson': {
        S.magic();
        F.sigil(T.x, T.z, 1.3, s.col, 1.8, 0, T);
        F.beam(T.x, T.z, 0.6, 3, s.col, 1.1, 0, T);
        F.aura(T.x, T.z, s.col, 34, 1);
        if (!g.charmable(T) || T.dead) break;
        const hurt = T.harm && g.rt - T.harm.t < ROUND ? T.harm.n : 0;
        if (g.svt(T, SV.SPELL, will + hurt, s.n)) {
          F.text('resists', T.x, T.rig.height, T.z, 'miss');
          g.provoke(T, a);
          break;
        }
        const by = a.cid || 'hero',
          name = The(T),
          sc = T.unique,
          old = g.thralls.find(t => t.by === by);
        g.gainXP(T.M.xp * g.diff.xp);
        if (T.drop || T.loot2) {
          g.dropLoot(T);
          T.drop = T.loot2 = null;
        }
        g.befriend(T, by);
        T.unique = null;
        F.text('charmed', T.x, T.rig.height + 0.2, T.z, 'heal');
        g.log(`${name} is charmed, and will now fight for the party. You gain ${g.award(T.M.xp * g.diff.xp)} experience`, 'good');
        if (old) {
          g.log(`${The(old)} is no longer charmed`, 'warn');
          g.release(old, a);
        }
        if (sc) g.sceneKill({ unique: sc });
        g.hint(
          'charm',
          'A charmed creature stands in a circle of pink light. It follows you and fights for you, and your spells cannot harm it. It stays behind if you leave this level.',
        );
        break;
      }
      case 'grease': {
        const t = ROUND * (3 + lv) * long;
        S.web();
        F.wave(at.x, at.z, s.rad, s.col, 0.4, 0.5);
        F.flare(at.x, 0.5, at.z, 1.3, s.col, 0.3);
        const vis = F.grease(at.x, at.z, s.rad, t);
        g.zones.push({ vis, k: 'grease', x: at.x, z: at.z, r: s.rad, t });
        break;
      }
      case 'chillTouch':
        a.buff('chill', ROUND * (3 + lv) * long, { lv, acc: ROUND });
        S.cold();
        F.shell(a, 0.62, s.col, 0.7, 0, 0.9);
        F.wave(a.x, a.z, 1.3, s.col, 0.8, 0.5);
        break;
      case 'mirrorImage':
        a.buff('mirror', 90, { n: Math.min(8, d(4) + Math.floor(lv / 3)) });
        S.buff();
        F.sigil(a.x, a.z, 1.5, s.col, 1.3, 0, a);
        F.flare(a.x, 1.1, a.z, 1.6, s.col, 0.4);
        break;
      case 'web':
        S.web();
        F.flare(at.x, 0.8, at.z, 2.2, s.col, 0.4);
        F.wave(at.x, at.z, 3.1, '#c8d0e0', 0.8, 0.55);
        F.light(at.x, 1.5, at.z, '#cfdcf4', 14, 7, 0.7);
        const vis = F.webZone(at.x, at.z, 2.8, 14 * long, g.openFrom(at.x, at.z));
        g.zones.push({ vis, k: 'web', x: at.x, z: at.z, r: 2.8, t: 14 * long });
        break;
      case 'acidArrow':
        S.bow();
        F.shoot({
          k: 'orb',
          from: hv,
          target: T,
          speed: 15,
          trail: s.col,
          hit: () => {
            if (T.dead) return;
            const r = attackRoll(21 - lv, 0, T.ac());
            if (r.hit) {
              F.strike(T.x, 1, T.z, s.col, 1.3);
              F.embers(T.x, T.z, 0.9, '#8fe020', 2.4);
              g.damage(T, roll(`${2 + more}d4`), { src: a, type: 'acid' });
              if (!T.dead) T.buff('acid', ROUND * (0.2 + Math.floor(lv / 3)), { src: a, acc: 0 });
            } else {
              F.text('miss', T.x, T.rig.height, T.z, 'miss');
              g.provoke(T, a);
            }
          },
        });
        break;
      case 'invisibility':
        a.buff('invis', 60);
        S.buff();
        F.shell(a, 0.9, s.col, 0.8, 0, 2.4);
        F.wave(a.x, a.z, 1.4, s.col, 1.6, 0.6);
        break;
      case 'fireball': {
        const to = V3(at.x, 0.5, at.z);
        S.fire();
        F.shoot({
          k: 'fire',
          from: hv,
          to,
          speed: 15,
          trail: '#ff8a30',
          li: 30,
          block: p => g.world.blocksSight(Math.floor(p.x), Math.floor(p.z)),
          hit: p => {
            S.boom();
            F.explode(p.x, p.z, s.rad);
            const n = roll(`${Math.min(10, lv) + more}d6`) + pyre;
            g.log(`The fireball does ${n} damage, or half to anyone who makes a saving throw`, 'spell');
            for (const f of g.areaFoes(p.x, p.z, s.rad)) g.damage(f, n * half(f), { src: a, type: 'fire' });
            g.smashNear(p.x, p.z, s.rad * 0.8);
            g.kindle(p.x, p.z, s.rad);
          },
        });
        break;
      }
      case 'lightningBolt': {
        S.zap();
        let L = 0;
        while (L < 13 * wide && !g.world.blocksSight(Math.floor(a.x + Math.sin(dir) * L), Math.floor(a.z + Math.cos(dir) * L))) L += 0.3;
        const to = V3(a.x + Math.sin(dir) * L, 1.1, a.z + Math.cos(dir) * L);
        F.bolt(hv, to, s.col, 0.5, 0.1);
        F.bolt(hv, to, '#dfe8ff', 0.3, 0.05);
        F.flare(hv.x, hv.y, hv.z, 1.3, s.col, 0.3);
        F.flare(to.x, 1, to.z, 1.5, s.col, 0.35);
        F.sparks(to.x, 1, to.z, '#a9c8ff', 26);
        for (let i = 1; i < L; i += 1.6) F.embers(a.x + Math.sin(dir) * i, a.z + Math.cos(dir) * i, 0.75, '#6a9cff', 1.6);
        F.shake = 0.45;
        const n = roll(`${Math.min(10, lv) + more}d6`);
        for (const f of g.foes) {
          if (f.dead) continue;
          const dx = f.x - a.x,
            dz = f.z - a.z,
            al = dx * Math.sin(dir) + dz * Math.cos(dir),
            of = Math.abs(dx * Math.cos(dir) - dz * Math.sin(dir));
          if (al > 0 && al < L + 0.4 && of < 0.6 * wide + f.r) {
            F.sparks(f.x, 1, f.z, '#a9c8ff', 14);
            F.strike(f.x, 1, f.z, s.col, 1.3);
            g.damage(f, n * half(f), { src: a, type: 'shock' });
          }
        }
        break;
      }
      case 'haste':
        S.buff();
        F.wave(a.x, a.z, 5, s.col, 0.8, 0.7);
        all(p => {
          p.buff('haste', 30 * long);
          F.aura(p.x, p.z, s.col);
          F.beam(p.x, p.z, 0.5, 2.8, s.col, 0.7, 0, p);
        });
        break;
      case 'slow':
        S.cold();
        F.sigil(at.x, at.z, 4, '#7f8cff', 2.2);
        F.wave(at.x, at.z, 4, '#7f8cff', 0.7, 1.3);
        for (const f of g.areaFoes(at.x, at.z, 4)) if (!g.svt(f, SV.SPELL, -4 + will, 'slow')) f.buff('slow', 18 * long, { full: 1 });
        break;
      case 'iceStorm':
        S.ice();
        F.ice(at.x, at.z, s.rad);
        g.later(0.33, () => {
          const n = roll(`${3 + more}d10`);
          for (const f of g.areaFoes(at.x, at.z, s.rad)) g.damage(f, n, { src: a });
        });
        break;
      case 'stoneskin':
        a.buff('stone', 600, { n: d(4) + Math.floor(lv / 2) });
        S.stone();
        F.aura(a.x, a.z, s.col);
        F.sigil(a.x, a.z, 1.2, s.col, 1.4, 2, a);
        F.shell(a, 0.85, s.col, 0.9, 1, 2.2);
        F.dust(a.x, 0.3, a.z, 14);
        break;
      case 'coneOfCold':
        S.ice();
        g.cone(a, dir, 8 * wide, s.col, 1);
        F.crystals(
          Array.from({ length: 30 }, () => {
            const q = dir + rnd.f(-0.42, 0.42),
              L = rnd.f(1.6, 7.6 * wide);
            return [a.x + Math.sin(q) * L, a.z + Math.cos(q) * L, 0.3 + L * rnd.f(0.06, 0.15), L * 0.05];
          }).filter(p => g.world.walkable(p[0], p[1], 0.1)),
          2.6,
        );
        {
          let n = 0;
          for (let i = 0; i < Math.min(10, lv) + more; i++) n += d(4) + 1;
          for (const f of g.foes) if (!f.dead && g.inCone(a, f, dir, 8 * wide, 0.5)) g.damage(f, n * half(f), { src: a, type: 'cold' });
        }
        break;
      case 'cureLight':
        S.heal();
        g.cure(a, T, roll('1d8') + mercy);
        break;
      case 'cureSerious':
        S.heal();
        g.cure(a, T, roll('2d8+1') + mercy);
        break;
      case 'cureCritical':
        S.heal();
        g.cure(a, T, roll('3d8+3') + mercy);
        break;
      case 'bless':
        S.buff();
        all(p => {
          p.buff('bless', 60, { ac: has(a.ch, 'aegis') ? 1 : 0, ...ward });
          F.mend(p, s.col, 0.6);
        });
        F.wave(a.x, a.z, 5, s.col, 0.8, 0.8);
        break;
      case 'protectionEvil':
        S.buff();
        T.buff('protection', 60);
        F.shell(T, 0.95, s.col, 1, 0, 2.2);
        F.beam(T.x, T.z, 0.6, 3, s.col, 1, 0, T);
        break;
      case 'prayer':
        S.turn();
        all(p => p.buff('prayer', 45, ward));
        F.sigil(a.x, a.z, 5, s.col, 2.6, 1);
        F.wave(a.x, a.z, 8, s.col, 1.4, 1);
        F.light(a.x, 2.4, a.z, s.col, 34, 15, 1.4);
        all(p => F.beam(p.x, p.z, 0.5, 3.2, s.col, 1.4, 0, p));
        for (const f of g.areaFoes(a.x, a.z, 8)) f.buff('curse', 45);
        break;
      case 'aid':
        S.buff();
        T.buff('aid', 120, { n: d(8) });
        F.mend(T, s.col, 1);
        break;
      case 'command':
        S.buff();
        F.wave(a.x, a.z, Math.max(2, dist(a, T)), s.col, 0.5, 0.5);
        F.beam(T.x, T.z, 0.7, 3.4, s.col, 0.8, 0, T);
        if (T.M.rank || T.M.mindless) {
          g.log('The dead do not obey your command', 'spell');
          break;
        }
        if (T.hdn() >= 6 && g.svt(T, SV.SPELL, dull, 'command')) break;
        if (T.boss) break;
        T.buff('prone', ROUND);
        T.act = null;
        F.text('kneels', T.x, T.rig.height, T.z, 'warn');
        break;
      case 'holdPerson': {
        S.cold();
        F.sigil(at.x, at.z, 3, s.col, 2, 1);
        const L = g
            .areaFoes(at.x, at.z, 3)
            .filter(
              f =>
                !f.M.rank &&
                !f.boss &&
                (f.M.size !== 'L' || f.M.person) &&
                !['spider', 'quad', 'cube', 'jelly', 'mimic'].includes(f.M.model.kind),
            )
            .slice(0, d(4)),
          n = L.length;
        for (const f of L) {
          F.aura(f.x, f.z, s.col);
          F.flare(f.x, 1, f.z, 1, s.col, 0.35);
          if (!g.svt(f, SV.SPELL, (n === 1 ? -2 : n === 2 ? -1 : 0) + will, 'hold')) {
            f.buff('held', 10);
            f.act = null;
            F.text('held', f.x, f.rig.height, f.z, 'warn');
          }
          g.provoke(f, a);
        }
        if (!n) g.log('There is nobody here that the spell can hold', 'spell');
        break;
      }
      case 'spiritualHammer':
        T.buff('hammer', ROUND * (2.2 + lv), { src: a, acc: ROUND });
        S.buff();
        F.beam(T.x, T.z, 0.7, 4, s.col, 0.7, 0, T);
        break;
      case 'cureDisease':
        S.heal();
        for (const k of ['poison', 'held', 'weak', 'slow', 'web']) T.unbuff(k);
        T.ch.drained = 0;
        T.refresh();
        F.mend(T, s.col, 2);
        break;
      case 'freeAction':
        S.buff();
        T.buff('freeact', 300);
        T.unbuff('held');
        T.unbuff('web');
        F.mend(T, s.col, 1.5);
        break;
      case 'flameStrike': {
        S.boom();
        const r = s.rad;
        F.sigil(at.x, at.z, r * 1.3, s.col, 1.6, 1);
        F.beam(at.x, at.z, r * 0.8, 9, s.col, 1, 1);
        F.beam(at.x, at.z, r * 0.45, 9, s.col, 0.85, 1);
        F.beam(at.x, at.z, r * 1.15, 6, '#ff7a20', 1.1);
        F.light(at.x, 3, at.z, '#ff7a28', 34, 14, 0.9);
        for (let i = 0; i < 40; i++)
          F.A.add({
            x: at.x + rnd.f(-r, r) * 0.5,
            y: rnd.f(3, 7),
            z: at.z + rnd.f(-r, r) * 0.5,
            vx: 0,
            vy: -13,
            vz: 0,
            c0: new THREE.Color('#ffb050').multiplyScalar(0.7),
            c1: new THREE.Color('#c02804'),
            s0: 0.5,
            s1: 0.3,
            life: rnd.f(0.3, 0.55),
          });
        F.explode(at.x, at.z, r);
        const n = roll('6d8');
        for (const f of g.areaFoes(at.x, at.z, r)) g.damage(f, n * half(f), { src: a, type: 'fire' });
        g.kindle(at.x, at.z, r);
        break;
      }
    }
  },
  tickZones(dt) {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.t -= this.slowly(dt);
      if (this.turns && z.vis) z.vis.l = Math.max(z.t, 0.6);
      if (z.t <= 0) {
        this.zones.splice(i, 1);
        continue;
      }
      if (z.k === 'holy') {
        z.acc = this.turns ? (z.rd === this.turns.n ? 0 : ((z.rd = this.turns.n), 9)) : z.acc + dt;
        if ((z.fx = (z.fx || 0) - dt) <= 0) {
          z.fx = 2;
          this.fx.sigil(z.x, z.z, z.r, '#ffe9b0', 3, 1);
          this.fx.aura(z.x, z.z, '#ffe9b0', 30, z.r);
        }
        for (const p of this.party)
          if (p.up && dist(p, z) < z.r) {
            if (!p.buffs.holy) p.buff('holy', 0.6);
            else p.buffs.holy.t = 0.6;
          }
        if (z.acc > ROUND) {
          z.acc = 0;
          for (const p of this.party) if (p.up && dist(p, z) < z.r && p.hp < p.maxhp) this.heal(p, 2);
        }
      }
      if (z.k === 'grease')
        for (const f of this.foes) {
          if (
            f.dead ||
            f.boss ||
            f.rush?.leap ||
            ['cube', 'jelly', 'shadow', 'shroud'].includes(f.mk) ||
            this.rt < (f.slipT || 0) ||
            Math.hypot(f.x - z.x, f.z - z.z) > z.r
          )
            continue;
          f.slipT = this.rt + ROUND * 1.7;
          this.provoke(f, this.hero);
          if (!this.svt(f, SV.SPELL, 0, 'the grease')) {
            f.buff('prone', ROUND);
            f.path = f.act = f.rush = null;
            this.callOff(f);
            this.fx.text('slips', f.x, f.rig.height, f.z, 'warn');
          }
        }
      if (z.k === 'web')
        for (const f of this.foes)
          if (
            !f.dead &&
            !f.boss &&
            Math.hypot(f.x - z.x, f.z - z.z) < z.r &&
            !f.buffs.web &&
            !(f.webbed === z) &&
            !['spider', 'spiderling', 'cube', 'jelly', 'shadow', 'shroud'].includes(f.mk)
          ) {
            f.webbed = z;
            if (this.svt(f, SV.SPELL, f.M.size === 'L' ? 2 : -2, 'web')) {
              if (!(f.buffs.slow?.t > 4)) f.buff('slow', 4);
              this.fx.text('slowed', f.x, f.rig.height, f.z, 'warn');
            } else {
              f.buff('web', Math.min(z.t, 9));
              f.path = null;
              this.fx.text('stuck', f.x, f.rig.height, f.z, 'warn');
            }
            this.provoke(f, this.hero);
          }
    }
  },
};
