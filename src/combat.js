// Actors, the attack sequence, conditions and AI. What a spell does is in casting.js.
import { SILENT } from './oddrooms.js';
import * as THREE from 'three';
import { Rig, charSpec } from './models.js';
import { canUse, derive, attackRoll, save, SV, turnTarget, backstabMult, inGroup, propSum } from './rules.js';
import { isA, partsOf } from '../pixel/classes.js';
import { MONSTERS, SPELLS, LEVELS } from './data.js';
import { BASES } from './items.js';
import { crowned, tougher, MARKS } from './champions.js';
import { BANTER } from './story.js';
import { roll, d, d20, clamp, dist, damp, angDamp, rnd, uid } from './util.js';
import { S } from './audio.js';
import { has, knows, laysOn, TALENTS } from './talents.js';
import { swornTo } from './classes.js';
import { METHODS, methodOf } from './methods.js';
import { adopt, countAs, foeSave } from './measure.js';
// How a creature is named mid-sentence: "the Skeleton", but "Prior Aldous" and "Wren".
export const the = a => (a.foe ? (!a.boss && a.name === a.M.n && !a.many ? 'the ' + a.shown : a.shown) : a.name),
  The = a => {
    const n = the(a);
    return n[0].toUpperCase() + n.slice(1);
  };

export const ROUND = 1.7; // seconds of real time per combat round
const OFF = 0.5; // how long a blow with the second hand takes
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** Whether a weapon is held out in the left hand to shoot with it. */
export const shoots = w => w.grp === 'bow' || w.grp === 'crossbow';

const MIND = new Set(['hold', 'command', 'sleep']),
  POISON = new Set(['poison', 'gas']);
/** Creatures that dwarves and gnomes are trained to fight. */
const GIANTS = ['ogre', 'troll', 'grummoch'],
  SMALL = { dwarf: GIANTS, gnome: [...GIANTS, 'gnoll', 'gnollbow', 'gnollchief'] };

export class Actor {
  constructor(g, side, o) {
    this.g = g;
    this.side = side;
    this.x = o.x;
    this.z = o.z;
    this.rot = o.rot || 0;
    this.r = 0.32;
    this.buffs = {};
    this.cd = 0;
    this.act = null;
    this.path = null;
    this.hurt = 0;
    this.vel = 0;
    this.deadT = 0;
    this.think = Math.random() * 0.4;
    this.id = uid();
    this.op = 1;
    this.swing = 0;
    if (o.ch) {
      this.ch = g.px ? adopt(o.ch) : o.ch;
      this.cid = o.cid;
      this.name = o.ch.name;
      this.rig = new Rig(charSpec(o.ch));
      this.refresh();
      this.hp = Math.min(o.hp ?? this.maxhp, this.maxhp);
      this.snd = null;
    } else if (o.m) {
      const K = g.px ? countAs(o.m, MONSTERS[o.m]) : MONSTERS[o.m],
        M = (this.M = o.champ ? crowned(K, o.champ) : K);
      this.mk = o.m;
      this.champ = o.champ;
      this.name = o.name || M.n;
      const D = g.diff;
      this.maxhp = Math.max(
        1,
        Math.round(
          (typeof M.hd === 'number' ? M.hd : roll(M.hd)) *
            (M.boss ? D.hp : 1) *
            (M.boss && M.summon !== 'ghoul' && g.party?.length > 3 ? 1.1 : 1) *
            (o.grit || 1),
        ),
      );
      this.boss = M.boss;
      if (g.px) this.maxhp = g.heartiness(this);
      if (o.champ) this.maxhp = tougher(this.maxhp);
      if (o.maxhp) this.maxhp = o.maxhp;
      this.hp = o.hp ?? this.maxhp;
      this.r = M.r || 0.34;
      this.drop = o.drop;
      this.unique = o.unique;
      this.pack = o.pack;
      this.copy = o.copy;
      this.hold = o.hold;
      this.ward = o.ward; // the mark that protected them was rubbed out at the door
      this.idle = o.idle;
      this.rig = new Rig(M.model.kind === 'zombie' ? { ...M.model, v: rnd.i(0, 5) } : M.model);
      this.alert = !!o.alert;
      this.boss = M.boss;
      this.phase = o.phase || 0;
      this.called = o.called;
      this.spec = 0;
      this.hx = o.hx ?? this.x;
      this.hz = o.hz ?? this.z;
      this.home = { x: this.hx, z: this.hz };
      this.rot = o.rot ?? rnd.f(0, 6.28);
    } else {
      this.name = o.name;
      this.npc = o.npc;
      this.rig = new Rig(o.spec);
      this.hp = this.maxhp = 1;
    }
    this.rig.group.position.set(this.x, 0, this.z);
    this.rig.group.rotation.y = this.rot;
    g.scene.add(this.rig.group);
  }
  aim() {
    return V3(this.x, this.rig.height * 0.58, this.z);
  }
  get foe() {
    return this.side === 'foe';
  }
  /** True when there is more than one of these in the fight, so that each needs a number. */
  get many() {
    return this.grp?.c > 1;
  }
  get shown() {
    return this.foe ? this.g.nameOf(this) + (this.many ? ' ' + this.num : '') : this.name;
  }
  get up() {
    return !this.dead && !this.down;
  }
  get immobile() {
    const b = this.buffs;
    return !!(b.held || b.sleep || b.prone || b.stun || (b.web && !this.st?.free));
  }
  get unseen() {
    return !!(this.buffs.stealth || this.buffs.invis);
  }
  refresh() {
    if (!this.ch) return;
    const old = this.maxhp;
    this.st = derive(this.ch, this.buffs);
    this.maxhp = this.st.maxhp;
    if (old && this.maxhp > old && this.hp > 0) this.hp += this.maxhp - old;
    this.hp = Math.min(this.hp ?? this.maxhp, this.maxhp);
  }
  /** After a change of equipment. Hit points move with the maximum in both directions, so that taking something off and putting it on again heals nobody. */
  rebuild() {
    this.images(0);
    this.rig.build(charSpec(this.ch));
    const hp = this.hp,
      m = this.maxhp;
    this.refresh();
    if (hp > 0) this.hp = clamp(hp + this.maxhp - m, 1, this.maxhp);
  }
  ac() {
    if (this.ch) return this.st.ac;
    const b = this.buffs;
    return (
      this.M.ac +
      (this.ward ? 2 : 0) +
      (b.slow?.full ? 4 : 0) +
      (b.orb?.ac || 0) +
      (b.held || b.prone || b.sleep || b.web || b.stun ? 4 : 0)
    );
  }
  saveT(i) {
    if (this.ch) return this.st.saves[i];
    if (this.M.sv) return foeSave(this.M);
    const hd = this.hdn(),
      L =
        hd <= 2
          ? [14, 16, 15, 17, 17]
          : hd <= 4
            ? [13, 15, 14, 16, 16]
            : hd <= 6
              ? [11, 13, 12, 13, 14]
              : hd <= 8
                ? [10, 12, 11, 12, 13]
                : [8, 10, 9, 9, 11];
    return L[i];
  }
  /** Sleep has no effect on a creature of 4+3 hit dice or more. */
  get sleepy() {
    return (
      !this.M.rank &&
      !this.boss &&
      !this.M.mindless &&
      (this.hdn() < 4 || (this.hdn() === 4 && (+String(this.M.hd).split('+')[1] || 0) < 3))
    );
  }
  hdn() {
    return this.ch ? this.ch.level : typeof this.M.hd === 'number' ? 21 - this.M.thac0 : +this.M.hd.split('d')[0] || 1;
  }
  buff(k, t, o = {}) {
    const T = this.g.turns;
    this.buffs[k] = { t, max: t, ...o };
    if (T?.cur === this) this.buffs[k].st = T.stamp;
    this.refresh();
  }
  unbuff(k) {
    if (this.buffs[k]) {
      delete this.buffs[k];
      this.refresh();
    }
  }
  /** Takes away mirror images until `n` are left. They share the shape and the skeleton of the figure, but each has a material of its own. */
  images(n) {
    while (this.img?.length > n) {
      const m = this.img.pop();
      this.g.scene.remove(m);
      m.children[0].material.dispose();
    }
    if (!n) this.img = null;
  }
  dispose() {
    this.images(0);
    this.g.scene.remove(this.rig.group);
    this.rig.dispose();
  }
}

export const Combat = {
  /** The deeper dead are veterans: +1 to hit and 12% damage per level below the Ossuary. */
  vet() {
    return Math.max(0, LEVELS[this.levelId].depth - 2);
  },
  /** The bonuses that depend on the moment and not on the character sheet. */
  edge(a, t) {
    const c = a.ch,
      o = { hit: 0, dmg: 0 };
    if (a.crept) {
      if (a.buffs.stealth) o.hit += 4;
      a.crept = 0;
    }
    if (has(c, 'laststand') && a.hp < a.maxhp / 3) {
      o.hit += 3;
      o.dmg += 3;
    }
    if (has(c, 'opportune') && t.target && t.target !== a) o.dmg += 3;
    return o;
  },
  tag(a) {
    return a.side === 'party' ? 'p' : 'f';
  },
  svt(a, i, bonus = 0, what = '') {
    if (a.ch) bonus += (MIND.has(what) ? a.st.mind : POISON.has(what) ? a.st.poison : 0) + (a.ch.bond ? 1 : 0);
    else {
      if (a.buffs.curse) bonus--;
      if (a.ward) bonus -= 2;
      bonus += a.buffs.orb?.save || 0;
    }
    const s = save(a.saveT(i), bonus);
    this.log(
      `${The(a)} ${s.ok ? 'makes' : 'fails'} a saving throw${what ? ' against ' + what : ''}|rolled ${s.n}, needed ${Math.max(2, s.target)}`,
      'dim',
    );
    return s.ok;
  },
  /** The whole attack sequence: roll, log, damage and riders. */
  strike(a, t, o = {}) {
    if (!t || t.dead || (t.down && a.foe)) return;
    const g = this,
      st = a.st,
      M = a.M;
    let th,
      bonus,
      dmgS,
      dmgB,
      ranged = o.ranged,
      mult = 1,
      w = null,
      it = null;
    if (a.ch) {
      w = o.off ? st.offhand.base : st.w;
      it = o.off ? st.offhand.item : st.weaponItem;
      th = st.thac0;
      bonus = o.off ? st.offhand.hit : st.hit;
      dmgB = o.off ? st.offhand.dmg : st.dmg;
      const E = g.edge(a, t);
      bonus += E.hit;
      dmgB += E.dmg;
      const L = t.M?.size === 'L';
      dmgS = L ? w.dl : w.d;
      if (t.M?.rank) {
        let v = 0;
        for (const e of Object.values(a.ch.equip)) v += e?.props?.vsUndead || 0;
        bonus += v;
        dmgB += v;
      }
      if (swornTo(a.ch, t.M ? t : { M: {} })) bonus += 4;
    } else {
      th = M.thac0;
      bonus = g.vet() + g.led(a) + g.keen(a, t) - (t.ch ? g.shielded(t) : 0);
      dmgS = M.at[a.swing % M.at.length];
      dmgB = 0;
      if (a.buffs.curse) {
        bonus--;
        dmgB--;
      }
      if (a.buffs.dazzle) bonus -= 4;
      bonus += (a.buffs.orb?.hit || 0) - Math.ceil((a.buffs.chilled?.n || 0) / 2);
      if (t.buffs.protection) bonus -= 2;
      if (t.buffs.beads) bonus -= 4;
      if (g.party.some(p => p.up && p.ch.cls === 'paladin' && dist(p, t) < 5)) bonus--;
      if (!g.px && SMALL[t.ch?.race]?.includes(a.mk)) bonus -= 4;
      if (g.px) {
        const T = g.toughness(a);
        bonus += T.hit - g.vet();
        bonus += g.sung(a);
        if (M.swarm) bonus += M.swarm * Math.min(2, g.beside(a, t).length);
        dmgB += T.dmg;
      }
    }
    if (t.foe) bonus -= Math.max(0, ...g.beside(t, t).map(f => f.M.pall || 0));
    // By the older rules only the weapons that came from the pixel version have any of these.
    if (a.ch) {
      if (t.M?.bony) dmgB += w.bones || 0;
      if (w.plated && t.ac() <= 4) bonus += w.plated;
      if (g.px && a.swing % 2) dmgB += st.again;
      if (w.crowded && g.foes.some(f => !f.dead && !f.immobile && dist(f, a) < 1.6)) bonus += w.crowded;
    }
    if (a.buffs.slow?.full) bonus -= 4;
    if (a.ch && st.spec && w.grp === 'bow' && dist(a, t) <= 5) bonus += 2; // point-blank range is thirty feet
    const H = (o.how && METHODS[o.how]) || {},
      plain = a.unseen && a.ch && isA(a.ch, 'thief') && (!ranged || w.sly);
    if (!plain) {
      bonus += H.hit || 0;
      dmgB += H.dmg || 0;
    } // a backstab is its own kind of blow
    a.swing++;
    bonus += o.hit || 0;
    const helpless = t.buffs.held || t.buffs.sleep,
      hid = a.unseen,
      sure = g.firstBlood(a);
    let back = false,
      still = 0;
    if (a.ch && !o.back) g.runOn(a);
    a.unbuff('quiet');
    if (a.unseen) {
      bonus += 4;
      if (a.ch && isA(a.ch, 'thief') && (!ranged || w.sly)) {
        back = true;
        mult = (g.px ? 2 : backstabMult(a.st.lv)) + (it?.props?.backstab ? 1 : 0) + (knows(a.ch, 'triple') ? 1 : 0);
      }
      // Longshadow does not always give its owner away.
      if (a.ch && propSum(a.ch, 'shade') && rnd.chance(0.5)) still = a.buffs.stealth?.t || a.buffs.invis?.t;
      a.unbuff('stealth');
      a.unbuff('invis');
    }
    const unseen = () => {
      if (!still || a.dead) return;
      g.vanish(a, still);
      g.shout(a, 'still unseen');
    };
    if (!ranged && !a.foe && t.target && t.target !== a && t.up) bonus += 1; // flanking a distracted foe
    const r = attackRoll(th, bonus, ranged && t.ch ? t.st.acShot : t.ac());
    if (helpless || sure) r.hit = true;
    const need = clamp(r.need, 2, 20);
    const P = t.aim(),
      dx = t.x - a.x,
      dz = t.z - a.z,
      dl = Math.hypot(dx, dz) || 1;
    if (r.hit && t.buffs.mirror) {
      t.buffs.mirror.n--;
      g.fx.spell(t.x, 1, t.z, '#cfd8ff', 14);
      g.fx.text('image', P.x, P.y + 0.7, P.z, 'miss');
      if (t.buffs.mirror.n <= 0) t.unbuff('mirror');
      return;
    }
    const stone = t.buffs.stone;
    if (stone && --stone.n <= 0) t.unbuff('stone'); // every attack uses one up, even a miss
    if (!r.hit) {
      g.log(`${The(a)} misses ${the(t)}|rolled ${r.n}, needed ${need}`, 'dim');
      S.swing();
      if (t.ch && !ranged && !o.back) g.answer(t, a);
      if (
        !t.dead &&
        !a.dead &&
        t.ch &&
        !ranged &&
        t.up &&
        !t.immobile &&
        !o.back &&
        has(t.ch, 'riposte') &&
        !t.st.w.range &&
        rnd.chance(0.34)
      ) {
        g.fx.text('riposte', t.x, 1.9, t.z, 'heal');
        g.strike(t, a, { back: 1 });
      }
      const near = r.n >= need - 3;
      if (near && (t.ch ? t.st.armorAC <= 6 || t.ch.equip.off : ['skelguard', 'revenant', 'founder', 'wight'].includes(t.mk))) {
        S.clang();
        g.fx.sparks(P.x - (dx / dl) * 0.3, P.y + 0.15, P.z - (dz / dl) * 0.3);
      }
      g.fx.text('miss', P.x, P.y + 0.6, P.z, 'miss');
      g.provoke(t, a);
      unseen();
      return;
    }
    if (stone) {
      S.clang();
      g.fx.text('stoneskin', P.x, P.y + 0.6, P.z, 'miss');
      return;
    }
    const magic =
      !a.ch ||
      !!(it && (it.plus > 0 || (it.props?.silver && t.M?.silver) || it.uniq || it.props?.fire || it.props?.cold || it.props?.vsUndead));
    if (t.M?.magicOnly && !magic) {
      g.log(`${The(a)} strikes ${the(t)}, but the weapon passes straight through`, 'warn');
      g.discover(t, 'magicOnly');
      g.fx.text('no effect', P.x, P.y + 0.6, P.z, 'miss');
      g.hint(
        'silver',
        'Ordinary iron cannot harm shadows or wights. Use a magic weapon or spells, or have a cleric turn them. Silver also harms wights, but not shadows. If you have nothing that works, leave by the stairs.',
      );
      {
        const w = g.party.includes(a) && g.pack.find(i => BASES[i.base].t === 'weapon' && i.known && g.canHurt(a, t, i) && canUse(a.ch, i));
        if (w)
          g.hint(
            'packed',
            `The party is already carrying a weapon that can harm it: ${w.name || BASES[w.base].n}. Open the inventory to put it in ${a.name}'s hand.`,
          );
      }
      g.provoke(t, a);
      return;
    }
    const crit = (r.crit && !(t.ch && t.st.helm)) || (!!w?.keen && !back && rnd.chance(w.keen / 100));
    let n = Math.max(
      1,
      g.px
        ? (roll(dmgS) + dmgB) * (back ? mult : crit ? 2 : 1) + (H.dice && !back ? roll(dmgS) : 0)
        : roll(dmgS) * mult + dmgB + (crit ? roll(dmgS) : 0) + (H.dice && !back ? roll(dmgS) : 0),
    );
    if (H.half && !back) n = Math.max(1, Math.floor(n / 2));
    if (g.px && a.ch && ranged && t.M?.thin) {
      n = Math.ceil(n / 2);
      g.discover(t, 'thin');
    }
    if (!g.px && t.M?.bony && w && w.type !== 'B') {
      n = Math.max(1, Math.floor(n / 2));
      g.discover(t, 'bony');
    }
    if (a.foe && !g.px) n = Math.max(1, Math.round(n * g.diff.dmg * (1 + g.vet() * 0.12)));
    if (o.mult) n = Math.round(n * o.mult);
    if (sure) {
      n *= 2;
      g.shout(a, 'first blood');
    }
    if (a.foe && t.ch && g.guardian(t, 'shelter')) n = Math.max(1, n - 4);
    g.log(
      `${The(a)} ${back ? 'backstabs' : crit ? 'critically hits' : a.ch ? H.v || 'hits' : M.verb} ${the(t)} for ${n} damage|rolled ${r.n}, needed ${need}`,
      a.foe ? 'bad' : 'good',
    );
    if (crit || back) {
      S.crit();
      g.fx.shake = Math.max(g.fx.shake, 0.16);
    }
    t.M?.bony ? S.boneHit() : S.hit(w?.type || 'S');
    const ty = t.M?.bony ? 'bone' : null;
    ty
      ? g.fx.bone(P.x, P.y, P.z)
      : ['shadow', 'shroud', 'wight'].includes(t.mk)
        ? g.fx.spell(P.x, P.y, P.z, '#7fb0d8', 12)
        : t.mk === 'cube'
          ? g.fx.spell(P.x, P.y, P.z, '#7fd0a0', 8)
          : g.fx.blood(
              P.x,
              P.y,
              P.z,
              dx / dl,
              dz / dl,
              { spider: '#2f3a16', spiderling: '#2f3a16', troll: '#23380f', grummoch: '#23380f' }[t.mk],
            );
    g.damage(t, n, { src: a, crit: crit || back, melee: !ranged });
    // On a weapon that burns already, the oil does nothing.
    if (a.ch && a.buffs.oiled && !it?.props?.fire && !t.dead) g.damage(t, roll('1d4'), { src: a, type: 'fire' });
    if (a.ch && it?.props && !t.dead) {
      const pr = it.props;
      if (pr.fire) g.damage(t, roll(pr.fire), { src: a, type: 'fire' });
      if (pr.cold) g.damage(t, roll(pr.cold), { src: a, type: 'cold' });
      if (pr.venom && !t.M?.rank && !g.svt(t, SV.DEATH, 0, 'venom')) g.damage(t, d(8) + 2, { src: a, type: 'poison' });
      if (pr.stun && rnd.chance(0.25) && !g.svt(t, SV.DEATH, 0, 'the blow')) t.buff('stun', ROUND);
    }
    if (it?.props?.drain && a.hp > 0) g.heal(a, it.props.drain, true);
    if (a.ch && t.M) g.pixBlow(a, t, ranged);
    if (a.ch && t.M && !t.dead && !back) g.afterHit(a, t, H);
    if (a.ch && t.M && !t.dead && !t.boss) {
      if (w.fells && rnd.chance(w.fells / 100)) {
        t.buff('prone', ROUND);
        t.act = null;
        g.fx.text('knocked down', t.x, t.rig.height + 0.2, t.z, 'warn');
      }
      if (w.slows && !t.buffs.lame) t.buff('lame', ROUND);
      if (w.snares && !t.buffs.pinned && rnd.chance(w.snares / 100)) {
        t.buff('pinned', ROUND);
        t.path = t.rush = null;
        g.fx.text('cannot walk', t.x, t.rig.height + 0.2, t.z, 'warn');
      }
    }
    if (a.ch && w.holy && t.M?.rank && !t.dead && !t.buffs.scald) {
      t.buff('scald', ROUND * 3, { dps: 4 / ROUND, acc: 0 });
      g.fx.text('holy water', t.x, t.rig.height + 0.2, t.z, 'warn');
    }
    if (back && !t.dead && !t.M?.rank && has(a.ch, 'venom')) t.buff('poison', ROUND * 4, { dps: 3 / ROUND, acc: 0 });
    if (a.ch && t.M) g.afterBlow(a, t, n, { hid, stab: back, ranged, many: o.many });
    unseen();
    if (a.ch && t.dead && !ranged && !o.chain && (has(a.ch, 'follow') || knows(a.ch, 'cleave'))) {
      const q = g.foes.find(f => !f.dead && f.alert && dist(a, f) < g.reach(a, f) + 0.5 && g.world.los(a, f));
      if (q) {
        g.fx.text(knows(a.ch, 'cleave') ? 'cleave' : 'follow through', a.x, 1.9, a.z, 'heal');
        a.rotT = Math.atan2(q.x - a.x, q.z - a.z);
        g.strike(a, q, { chain: 1 });
      }
    }
    if (!a.ch && !t.dead && t.ch) g.riders(a, t, n);
    if (a.foe && t.ch && !ranged && !a.dead && propSum(t.ch, 'burns')) {
      g.shout(a, 'burnt', 'warn');
      g.damage(a, roll('2d6'), { src: t, type: 'fire' });
    }
    // warriors carve through creatures of one hit die
    if (a.ch && t.dead && !ranged && t.hdn() <= 1 && inGroup(a.ch, 'warrior')) {
      a.cd = Math.min(a.cd, 0.25);
      const T = g.turns;
      if (T?.cur === a && T.phase === 'act' && T.cleave < a.ch.level - 1) {
        T.cleave++;
        T.swings++;
      }
    }
  },
  /** Whoever stands on the side of `f` beside `t`, can act, and is not `f`. */
  beside(f, t) {
    return this.foes.filter(q => q !== f && !q.dead && q.alert && !q.immobile && dist(q, t) < 1.9 + q.r);
  },
  /** A blow that pushes somebody one square back, as far as there is room. */
  shoved(a, t) {
    const L = dist(a, t) || 1,
      dx = ((t.x - a.x) / L) * 0.25,
      dz = ((t.z - a.z) / L) * 0.25,
      all = [...this.party, ...this.foes, ...this.npcs];
    for (let k = 0; k < 6; k++) {
      const x = t.x + dx,
        z = t.z + dz;
      if (!this.world.walkable(x, z, 0.3) || all.some(q => q !== t && q !== a && !q.dead && Math.hypot(q.x - x, q.z - z) < q.r + t.r))
        return;
      t.x = x;
      t.z = z;
      t.path = null;
    }
  },
  /** What a wound does besides the damage, for the ways of attacking that do more. */
  afterHit(a, t, H) {
    const g = this,
      say = s => g.fx.text(s, t.x, t.rig.height + 0.2, t.z, 'warn'),
      solid = !['shadow', 'shroud', 'cube', 'jelly'].includes(t.mk);
    if (H.bleed && solid && !t.M.rank && !t.M.bony) {
      if (!t.buffs.wound) say('bleeding');
      t.buff('wound', ROUND * H.bleed, { dps: 1 / ROUND, acc: 0 });
    }
    if (H.slow && solid && !t.boss && !t.M.boss) {
      if (!t.buffs.slow) say('slowed');
      if (!(t.buffs.slow?.t > ROUND * H.slow)) t.buff('slow', ROUND * H.slow);
    }
    if (H.trip && solid && !t.boss && !t.M.boss && t.M.size !== 'L' && !t.buffs.steady && !t.buffs.prone) {
      t.buff('steady', ROUND * 3);
      if (!g.svt(t, SV.DEATH, 0, 'being tripped')) {
        t.buff('prone', ROUND);
        t.act = null;
        say('knocked down');
      }
    }
  },
  /** The next enemy for somebody who throws at several. */
  fan(a, t) {
    const L = this.foes
      .filter(f => !f.dead && f.alert && f !== t && dist(a, f) < a.st.w.range && this.world.los(a, f))
      .sort((p, q) => dist(a, p) - dist(a, q));
    L.unshift(t);
    return L[(a.fanN = (a.fanN ?? -1) + 1) % L.length];
  },
  riders(a, t, n) {
    const M = a.M,
      g = this;
    if (a.champ) {
      g.scar(a, t, n);
      if (!t.up) return;
    }
    if (M.paralyse && !t.buffs.held && !t.st.free && !t.buffs.freeact && !(t.ch.race === 'elf' && a.mk !== 'cube') && !t.buffs.palsyImm) {
      if (!g.svt(t, SV.DEATH, 2, 'paralysis')) {
        t.buff('held', 2.6);
        t.buff('palsyImm', 14);
        g.discover(a, 'paralyse');
        g.log(`${t.name} is paralysed`, 'warn');
        g.fx.text('paralysed', t.x, 1.9, t.z, 'warn');
      }
    }
    if (M.slow && !t.buffs.lame && !t.st.free && !g.svt(t, M.range ? SV.ROD : SV.PETRI, 0, M.range ? 'the cold' : 'its grip')) {
      t.buff('lame', ROUND);
      g.discover(a, 'slow');
      g.fx.text('slowed', t.x, 1.9, t.z, 'warn');
    }
    if (M.shove) {
      g.shoved(a, t);
      g.discover(a, 'shove');
    }
    if (g.px && M.haul) g.hauled(a, t, M.haul);
    if (g.px && M.ignites) g.setAlight(a, t);
    if (g.px && M.fells && !t.buffs.prone && !g.svt(t, SV.PETRI, 0, 'being knocked down')) {
      t.buff('prone', ROUND * 0.9);
      t.act = null;
      g.discover(a, 'fells');
      g.fx.text('knocked down', t.x, 1.9, t.z, 'warn');
    }
    if (M.poison && !t.buffs.poison) {
      if (!g.svt(t, SV.DEATH, M.poison.bonus, 'poison')) {
        t.buff('poison', 8, { dps: M.poison.dmg / 8, acc: 0 });
        g.discover(a, 'poison');
        g.log(`${t.name} is poisoned`, 'warn');
        g.fx.text('poisoned', t.x, 1.9, t.z, 'warn');
      }
    }
    if (M.strdrain) {
      const c = t.buffs.weak?.n || 0;
      if (c < 6) {
        t.buff('weak', 90, { n: c + 1 });
        g.discover(a, 'strdrain');
        g.log(`${t.name} loses a point of Strength`, 'warn');
        S.cold();
      }
    }
    if (M.drain && g.px) {
      g.heal(a, n);
      g.discover(a, 'drain');
    }
    if (M.drain && !g.px && !t.buffs.drainImm && t.ch.level - t.ch.drained > 1) {
      if (!g.svt(t, SV.DEATH, 3, 'the cold')) {
        t.ch.drained++;
        t.refresh();
        g.discover(a, 'drain');
        S.cold();
        g.log(`${t.name} has been drained of a level. Rest may restore it, and so can Brother Anselm`, 'warn');
        g.fx.text('level drained', t.x, 1.9, t.z, 'warn');
        g.fx.aura(t.x, t.z, '#7fb8ff');
      }
      t.buff('drainImm', 12);
    }
  },
  damage(t, n, o = {}) {
    if (t.dead || (t.boss && !t.alert && this.tooFew())) return 0;
    const g = this;
    const ty = o.type;
    if (t.champ && !(n = g.marked(t, n, o))) return 0;
    if (ty === 'fire') {
      if (t.M?.fireImm) {
        g.discover(t, 'fireImm');
        g.fx.text('immune', t.x, t.rig.height, t.z, 'miss');
        return 0;
      }
      if (t.ch && (t.st.fire || t.buffs.fireres)) n = Math.ceil(n / 2);
      if (t.foe && o.src?.ch && knows(o.src.ch, 'inferno')) n *= 1.5;
    }
    if (ty === 'cold') {
      if ((t.M?.rank && !t.M.warm) || t.M?.coldImm) {
        g.discover(t, 'coldImm');
        if (!o.quiet) g.fx.text('immune', t.x, t.rig.height, t.z, 'miss');
        return 0;
      }
    }
    if (ty === 'shock' && t.M?.shockImm) {
      g.discover(t, 'shockImm');
      g.fx.text('immune', t.x, t.rig.height, t.z, 'miss');
      return 0;
    }
    if (g.warded(t)) {
      n *= 0.5;
      if (!t.wardSaid) {
        t.wardSaid = 1;
        g.log('The dead that Corvane has called are shielding him. Destroy them first', 'warn');
      }
      g.fx.text('warded', t.x, t.rig.height + 0.45, t.z, 'miss');
    }
    if (ty === 'cold' && t.M?.coldSlow && !t.buffs.slow && !g.svt(t, SV.SPELL, 0, 'the cold')) {
      t.buff('slow', 18);
      g.discover(t, 'coldSlow');
    }
    if (t.M?.regen) t.blood ??= g.rt;
    if ((ty === 'fire' || ty === 'acid') && t.M?.regen) t.burnt = 9;
    if (ty === 'fire' || ty === 'acid') t.seared = t.M?.sear || 1;
    if (g.drill && t.ch) n = g.drillBlow(n);
    n = Math.max(1, Math.round(n));
    if (g.unharmed(t, n, o)) return 0;
    g.note(t, Math.min(n, Math.max(0, Math.ceil(t.hp))), o.src);
    t.hp -= n;
    if (t.foe && o.src?.side === 'party') t.harm = { n: n + (g.rt - (t.harm?.t ?? -9) < ROUND ? t.harm.n : 0), t: g.rt };
    if (t.foe && t.hp > 0) {
      g.jolt(t, n);
      if (
        t.hp < t.maxhp * 0.25 &&
        g.cowed(t) &&
        !t.broke &&
        !t.shaken &&
        !g.foes.some(f => f !== t && !f.dead && f.alert && dist(f, t) < 10)
      ) {
        t.shaken = 1;
        if (d(10) + d(10) > t.M.morale) g.rout([t]);
      }
    }
    if (t.ch && t.hp <= 0 && !t.down && has(t.ch, 'lucky') && !t.ch.abilUsed.lucky) {
      t.ch.abilUsed.lucky = 1;
      t.hp = 1;
      g.fx.text('nine lives', t.x, 2, t.z, 'heal');
      g.log(`${t.name} ought to have fallen, but did not`, 'good');
    }
    t.hurt = 1;
    t.unbuff('sleep');
    if (t.buffs.stealth) t.unbuff('stealth');
    g.fx.text(
      String(n),
      t.x,
      t.rig.height * 0.95 + 0.15,
      t.z,
      (t.side === 'party' ? 'pdmg' : 'dmg') +
        (o.crit ? ' crit' : '') +
        (ty === 'fire' ? ' fire' : ty === 'cold' ? ' cold' : ty === 'acid' ? ' acid' : ''),
    );
    if (o.src) g.provoke(t, o.src);
    if (t.side === 'party' && o.src?.foe && !o.src.dead && !t.hunt) t.hunt = { t: o.src, until: g.time + 7 };
    if (t.side === 'party') {
      if (t === g.hero) {
        S.hurt(t.ch.sex === 'f');
        g.ui.hurt();
      }
      if (t === g.hero && t.hp > 0 && t.hp < t.maxhp * 0.3) g.banter('low');
    } else if (rnd.chance(0.25)) S.voice(t.M.snd);
    if (t.hp <= 0) {
      const ours = t.side === 'ally';
      if (ours) g.release(t, null);
      t.foe ? g.kill(t, o.src, ours) : g.fall(t);
    }
    return n;
  },
  heal(t, n, quiet) {
    if (t.dead) return;
    n = Math.round(n);
    const was = t.down;
    t.hp = Math.min(t.maxhp, (t.down ? Math.max(0, t.hp) : t.hp) + n);
    if (!quiet) {
      this.fx.text('+' + n, t.x, t.rig.height, t.z, 'heal');
      this.fx.mend(t, '#ffe2a0', n > 14 ? 2 : n > 6 ? 1.3 : 0.8);
    }
    if (was && t.hp > 0) {
      t.down = false;
      t.deadT = 0;
      t.unbuff('bleed');
      this.log(`${t.name} is back up`, 'good');
    }
  },
  /** Whoever fought for the party until now is mourned and not counted. A creature that was charmed once has been paid for, but is an enemy like any other afterwards. */
  kill(t, src, ours) {
    const g = this;
    t.dead = true;
    t.hp = 0;
    t.act = null;
    t.path = null;
    t.deadDir = rnd.chance(0.6) ? 1 : -1;
    S.voice(t.M.snd, 1);
    const T = t.rig;
    T.rim('#000');
    if (t.M.bony) {
      S.boneHit();
      g.fx.bone(t.x, 0.8, t.z);
      g.fx.bone(t.x, 0.4, t.z);
    } else if (t.mk === 'shadow' || t.mk === 'shroud')
      g.fx.spray(40, {
        smoke: 1,
        x: t.x,
        y: 0.9,
        z: t.z,
        sp: 0.3,
        v: 0.8,
        c: '#0a0c14',
        c1: '#04050a',
        b1: 1,
        s: 0.5,
        s1: 1.2,
        life: 1.2,
        a: 0.6,
      });
    else if (!['cube', 'jelly'].includes(t.mk))
      g.fx.decal(t.x, t.z, rnd.f(1, 1.7), { spider: '#1d2410', spiderling: '#1d2410', troll: '#1a2a0c' }[t.mk] || '#3d0806');
    const raw = t.paid ? 0 : Math.round(t.M.xp * (LEVELS[g.levelId].depth === 1 ? 1.7 : 1) * g.diff.xp * (1 + g.unrested())),
      xp = g.award(raw);
    if (t.M.boss) {
      S.roar();
      g.fx.shake = 0.6;
      g.ui.boss(null);
      g.slow = 0.9;
    }
    g.fx.text('dead', t.x, t.rig.height + 0.55, t.z, 'slain');
    if (ours) {
      g.log(`${The(t)}, who was charmed, has died fighting for the party`, 'bad');
      g.dropLoot(t);
      return;
    }
    g.log(`${The(t)} is ${t.M.rank ? 'destroyed' : 'dead'}${xp ? `, and the party gains ${xp} experience` : ''}`, 'xp');
    g.gainXP(raw);
    g.fell(t, xp);
    // Those whom a boss has called fall with him. The last of them can end the fight, so he has to be counted first.
    if (t.M.boss) g.silenced(t);
    g.stats.kills++;
    g.dropLoot(t);
    g.remains(t);
    if (t.champ) g.uncrown(t);
    g.onKill(t);
    g.felled(src, t);
    g.callOff(t);
    g.nerve(t);
    if (!g.foes.some(f => !f.dead && f.alert && !f.boss) && !g.bossFight()) g.endFight();
  },
  fall(t) {
    const g = this;
    if (t.down) {
      if (t.hp <= -10 && !g.safe) g.die(t);
      return;
    }
    if (g.spared(t)) return;
    t.down = true;
    t.act = null;
    t.path = null;
    t.order = null;
    t.deadT = 0;
    t.deadDir = rnd.chance(0.5) ? 1 : -1;
    for (const k of ['stealth', 'quiet', 'invis', 'held', 'mirror', 'poison', 'haste', 'chill']) t.unbuff(k);
    S.down(t.ch.sex === 'f');
    g.log(`${t.name} falls`, 'bad');
    g.fx.decal(t.x, t.z, 1.2, '#3d0806');
    t.pend = null;
    t.kb = 0;
    g.ui.dirty = true;
    g.alone_(t);
    if (t !== g.hero) g.say(t, BANTER[t.cid]?.down);
    else g.toast('You have fallen', 'Your companions can still win this fight');
    if (!g.party.some(p => p.up)) g.gameOver();
  },
  die(t) {
    const g = this;
    if (t.dead) return;
    t.dead = true;
    g.log(`${t.name} is dead`, 'bad');
    g.toast(`${t.name} is dead`, t === g.hero ? '' : 'Brother Anselm may be able to help');
    if (t === g.hero || !g.party.some(p => p.up)) g.gameOver();
  },
  provoke(t, src) {
    if (t.foe && !t.dead) {
      if (!t.alert) {
        if (src?.side === 'party') this.struck = { a: src, t: this.time };
        this.alertPack(t);
      }
      if (!t.target || t.target.dead || t.target.down || rnd.chance(0.2))
        t.target = src?.side === 'party' && src.up && !(t.target?.up && t.target.buffs.challenge) ? src : t.target;
    }
  },
  alertPack(t) {
    if (t.alert || (t.boss && this.tooFew())) return;
    t.alert = true;
    // Somebody may have joined or left since this one was made.
    if (this.px && !t.champ && t.hp === t.maxhp) t.hp = t.maxhp = this.heartiness(t);
    if (t.mk === 'copy') this.reflect();
    t.buffs.sleep || S.voice(t.M.snd);
    if (t.boss) {
      this.ui.boss(t);
      S.roar();
      this.introduce(t);
      this.rally(t);
      if (t.mk === 'prior') {
        this.omens(t);
        if (!this.flag('priorMet')) {
          this.set('priorMet', 1);
          this.soon('prior_before');
        }
      }
    }
    // The alarm stays within a group, as a fight in the pixel version is with one group. If it went on from one to the next, half a level could come at once. Other groups join when they see the party.
    for (const f of this.foes)
      if (!f.dead && !f.alert && !f.boss && !f.hold && (f.pack ? f.pack === t.pack : dist(f, t) < 5.5 && this.world.los(f, t)))
        this.alertPack(f);
  },
  // ---- acting ----
  begin(a, k, dur, at, fn, v) {
    if (k !== 'off' && this.turns?.cur === a && this.turns.phase === 'act') Object.assign(this.turns, { acted: 1, only: null });
    a.act = { k, dur, at, fn, t: 0, v: v ?? rnd.i(0, 3), done: false };
  },
  reach(a, t) {
    return a.r + t.r + (a.ch ? (a.st.w.reach || 0) + 0.55 : a.M.size === 'L' ? 0.95 : 0.62);
  },
  tryAttack(a, t) {
    const T = this.turns;
    if (a.ch && !(T && T.acted)) a.how = methodOf(a.ch);
    const H = a.ch ? METHODS[a.how] : {};
    if (a.act || (!T && a.cd > 0) || !this.mayStrike(a)) return false;
    // A crossbow has to be loaded after each shot. That takes an action, or happens by itself if somebody leaves out a turn.
    if (T && !T.acted && a.st?.w.load && a.st.apr < 1) {
      const F = (T.shot ||= new Map());
      if (T.n - (F.get(a) ?? -9) < 2) {
        F.delete(a);
        T.acted = 1;
        T.swings = 0;
        this.begin(a, 'use', 0.7, 0.5);
        this.shout(a, 'loads', 'miss');
        this.log(`${a.name} loads the ${a.st.w.n.toLowerCase()} again`, 'dim');
        return false;
      }
      F.set(a, T.n);
    }
    if (T && !T.acted) {
      T.swings = this.swingsNow(a);
      a.first = 1;
      a.fanN = -1;
    }
    if (T && T.swings < 1) {
      T.acted = 1;
      return false;
    }
    if (T) {
      if (a.offT > 0) return false;
      T.swings--;
    }
    const g = this,
      how = a.how;
    if (H.fan) t = g.fan(a, t);
    a.rotT = Math.atan2(t.x - a.x, t.z - a.z);
    let apr,
      k,
      sf,
      w = null;
    if (a.ch) {
      w = a.st.w;
      apr = a.st.apr * (H.rate || 1);
      sf = w.sf;
      k = w.range
        ? shoots(w)
          ? 'shoot'
          : w.grp === 'blowgun'
            ? 'use'
            : w.proj === 'stone' && w.hands === 2
              ? 'slash'
              : 'throw'
        : H.act !== 'slash'
          ? H.act || 'slash'
          : w.hands === 2
            ? rnd.pick(['slash', 'swipe'])
            : rnd.pick(['slash', 'slash', 'swipe']);
    } else {
      const M = a.M,
        m = M.model;
      apr = (M.apr || 1) * (a.buffs.haste ? 2 : 1) * (a.buffs.slow ? 0.5 : 1);
      sf = 5;
      k =
        M.ai === 'archer'
          ? ['frost', 'coal', 'hook'].includes(M.proj)
            ? 'cast'
            : 'shoot'
          : [
                'ghoul',
                'troll',
                'zombie',
                'shadow',
                'pall',
                'chorister',
                'frost',
                'tallow',
                'heap',
                'mender',
                'shroud',
                'slag',
                'cinder',
                'iron',
              ].includes(m.kind)
            ? 'claw'
            : m.kind === 'founder'
              ? 'slam'
              : ['skeleton', 'cultist', 'gnoll', 'ogre', 'wight', 'doorward', 'sexton', 'miner', 'hammerman', 'friar', 'bard'].includes(
                    m.kind,
                  )
                ? rnd.pick(['slash', 'swipe'])
                : 'bite';
    }
    // With a weapon in each hand, the first hand is quicker, so that the second blow of the round costs it nothing.
    const two = !T && a.ch && a.st.offhand,
      iv = ROUND / apr,
      dur = Math.min((two ? (ROUND - OFF) / apr : iv) * 0.92, a.rig.spec?.sculpt && !w?.range ? 0.68 + sf * 0.032 : 0.52 + sf * 0.028);
    a.cd = iv + (two ? clamp(a.cd, -OFF, 0) : 0);
    const rng = a.ch ? w.range : a.M.range;
    g.begin(
      a,
      k,
      dur,
      k === 'shoot' ? 0.56 : 0.46,
      () => {
        if (t.dead || a.dead) return;
        if (rng) {
          const from = a.rig.hand(k === 'shoot');
          from.y = Math.max(from.y, 0.8);
          k === 'shoot'
            ? S.bow()
            : k === 'cast'
              ? a.M?.proj === 'coal'
                ? S.fire()
                : a.M?.proj === 'hook'
                  ? S.swing()
                  : S.cold()
              : S.swing();
          if (a.ch && a.unseen) a._bs = 1;
          const bl = p => this.world.blocksSight(Math.floor(p.x), Math.floor(p.z));
          g.fx.shoot({
            k: a.ch ? w.proj : a.M.proj || 'arrow',
            ...(a.M?.trail && { trail: a.M.trail, li: 5 }),
            from,
            target: t,
            speed: a.ch && w.thrown ? 15 : 21,
            arc: dist(a, t) * 0.035,
            block: bl,
            hit: (p, miss) => {
              if (miss) return;
              S.arrow();
              g.strike(a, t, { ranged: true, how });
            },
          });
        } else {
          S.swing();
          if (dist(a, t) < g.reach(a, t) + 0.7) {
            const hp = t.hp;
            g.strike(a, t, { how });
            // A block of jelly is on all sides at once.
            if (g.px && a.M?.engulf)
              for (const p of [...g.party]) if (p !== t && p.up && dist(a, p) < g.reach(a, p) + 0.3) g.strike(a, p, { how });
            if (a.act && a.rig.spec?.sculpt && (t.dead || t.hp < hp)) {
              a.act.stop = 0.07;
              g.fx.shake = Math.max(g.fx.shake, t.dead ? 0.22 : 0.13);
            }
          }
        }
      },
      a.swing,
    );
    if (a.ch && a.st.offhand && (T ? a.first : !(g.time < a.offAt - 0.05))) {
      a.first = 0;
      // Once a round, however often the first hand strikes. Where that is not a whole number, a late blow does not delay the next.
      a.offAt = (g.time - a.offAt < ROUND ? a.offAt : g.time) + ROUND;
      a.offT = ROUND * 0.5;
      a.offTarget = t;
    }
    return true;
  },
  // ---- movement ----
  goto(a, p, near = 0) {
    a.path = this.world.path(a, p, a.side === 'party' || a.M?.model.kind !== 'quad');
    a.near = near;
    return !!a.path?.length;
  },
  speed(a) {
    const b = a.buffs;
    let s = a.ch
      ? 4.7 *
        (this.px && this.inFight ? a.st.pace : a.st.speed) *
        (b.stealth ? 0.62 : b.quiet ? 0.8 : 1) *
        (b.fleet ? 1.4 : 1) *
        (b.lame ? 0.5 : 1)
      : (a.M?.mv || 3) * (b.haste ? 1.35 : 1) * (b.slow ? 0.55 : 1) * (b.lame ? 0.5 : 1) * (b.pinned ? 0 : 1);
    if (this.world.map.g(Math.floor(a.x), Math.floor(a.z)) === 2) s *= 0.78;
    if (a.mag) s *= a.mag;
    return s;
  },
  move(a, dt) {
    let v = 0;
    if (!this.world.walkable(a.x, a.z, 0.22)) {
      const X = Math.floor(a.x),
        Z = Math.floor(a.z),
        c = this.world.blocked(X, Z) ? this.freeNear(a.x, a.z) : { x: X + 0.5, z: Z + 0.5 };
      if (c) {
        a.x = damp(a.x, c.x, 10, dt);
        a.z = damp(a.z, c.z, 10, dt);
        if (Math.hypot(a.x - c.x, a.z - c.z) < 0.05) {
          a.x = c.x;
          a.z = c.z;
        }
      }
    }
    if (a.path?.length && !a.act && !a.immobile) {
      const p = a.path[0],
        dx = p.x - a.x,
        dz = p.z - a.z,
        L = Math.hypot(dx, dz),
        s = this.speed(a),
        st = Math.min(L, s * dt);
      if (L < 0.08 || (a.path.length > 1 && L < 0.22)) {
        a.path.shift();
      } else {
        const nx = a.x + (dx / L) * st,
          nz = a.z + (dz / L) * st,
          w = this.world,
          X = Math.floor(nx + (dx / L) * 0.35),
          Z = Math.floor(nz + (dz / L) * 0.35),
          door = w.doorAt.get(w.map.i(X, Z));
        if (door && !door.isOpen && !door.hidden && !door.locked) {
          if (this.stopAt(door, a)) return;
          this.openDoor(door, a);
        }
        const ox = a.x,
          oz = a.z;
        if (w.walkable(nx, nz, 0.22)) {
          a.x = nx;
          a.z = nz;
        } else if (w.walkable(nx, a.z, 0.22)) a.x = nx;
        else if (w.walkable(a.x, nz, 0.22)) a.z = nz;
        else {
          a.stuck = (a.stuck || 0) + dt;
          if (a.stuck > 0.35) {
            a.stuck = 0;
            const l = a.path.at(-1);
            a.path = null;
            if (l && Math.hypot(l.x - a.x, l.z - a.z) > 0.8) this.goto(a, l);
          }
        }
        a.rotT = Math.atan2(dx, dz);
        v = s;
        if (a.foe) this.walkedIn(a, ox, oz);
        if (a.dead) return;
      }
    }
    a.vel = damp(a.vel, v, 14, dt);
    if (a.rotT !== undefined) a.rot = angDamp(a.rot, a.rotT, 13, dt);
    if (v > 0) {
      a.stepD = (a.stepD || 0) + v * dt;
      if (a.stepD > 1.25) {
        a.stepD = 0;
        if (a === this.lead || (a.side === 'party' && Math.random() < 0.3)) {
          const wt = this.world.map.g(Math.floor(a.x), Math.floor(a.z)) === 2;
          if (!a.buffs.stealth && !a.buffs.quiet) S.step(wt ? 'water' : '');
          if (wt) this.fx.spray(5, { x: a.x, y: 0, z: a.z, v: 0.6, dy: 0.8, c: '#5a7a88', b: 0.5, s: 0.04, g: 5, life: 0.35 });
        }
      }
    }
  },
  separate(dt) {
    const L = this.live;
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const a = L[i],
          b = L[j],
          dx = b.x - a.x,
          dz = b.z - a.z,
          m = (a.r + b.r) * 0.92,
          q = dx * dx + dz * dz;
        if (q < m * m) {
          for (const [c, o] of [
            [a, b],
            [b, a],
          ])
            if (o.npc && c.path?.length === 1 && Math.hypot(c.path[0].x - o.x, c.path[0].z - o.z) < m) c.path = null;
          const l = Math.sqrt(q) || 0.01,
            p = (m - l) * Math.min(1, dt * 9),
            nx = dx / l || 1,
            nz = dz / l;
          const wa = a.npc || a.immobile || a.boss ? 0 : a === this.lead ? 0.25 : 1,
            wb = b.npc || b.immobile || b.boss ? 0 : b === this.lead ? 0.25 : 1,
            t = wa + wb || 1;
          const W = this.world,
            may = (c, x, z) => W.walkable(x, z, 0.22) && (!W.onTrap(x, z, x, z) || W.onTrap(c.x, c.z, c.x, c.z)),
            push = (c, k) => {
              const x = c.x + nx * k,
                z = c.z + nz * k;
              if (may(c, x, c.z)) c.x = x;
              if (may(c, c.x, z)) c.z = z;
            };
          push(a, (-p * wa) / t);
          push(b, (p * wb) / t);
        }
      }
  },
  // ---- per-frame actor update ----
  /** `turn` is how much time passes for effects, wounds and healing. It is the same as `dt`, except in a turn-based fight, where it is a whole round at the end of the character's own turn and nothing in between. */
  tickActor(a, dt, turn = dt) {
    const T = this.turns,
      frame = dt;
    for (const k in a.buffs) {
      const b = a.buffs[k];
      dt = T && (k === 'wall' || k === 'holy') ? frame : T && b.st === T.stamp ? 0 : turn;
      b.t -= dt;
      // What is left of an effect after a turn is dropped if it is little more than half a round.
      if (T && dt === ROUND && b.t < ROUND * 0.55) b.t = 0;
      if (k === 'poison' || k === 'wound' || k === 'scald' || k === 'ablaze') {
        b.acc += b.dps * dt;
        if (b.acc >= 1) {
          const n = Math.floor(b.acc + 1e-6);
          b.acc -= n;
          this.damage(a, n, { type: k === 'wound' ? 'bleed' : k === 'scald' ? 'holy' : k === 'ablaze' ? 'fire' : 'poison' });
        }
      }
      if (k === 'acid') {
        b.acc += dt;
        if (b.acc >= ROUND) {
          b.acc = 0;
          this.fx.spell(a.x, 0.9, a.z, '#a7e04a', 8);
          this.damage(a, roll('2d4'), { src: b.src, type: 'acid' });
        }
      }
      if (k === 'chill') {
        b.acc += dt;
        if (b.acc >= ROUND && a.up && !a.immobile) this.chillReach(a, b);
      }
      if (k === 'hammer') {
        b.acc += dt;
        if (b.acc >= ROUND && !a.dead) {
          b.acc = 0;
          this.hammerHit(b.src, a);
        }
      }
      if (b.t <= 0) {
        delete a.buffs[k];
        a.refresh();
      }
      if (a.dead) return;
    }
    dt = turn;
    if (a.up) {
      this.deeds(a, turn);
      // What heals so much in every round only does it in a fight.
      if (a.st?.mend && this.inFight && a.hp < a.maxhp) {
        a.mended = (a.mended || 0) + (a.st.mend * dt) / ROUND + 1e-9;
        const n = Math.floor(a.mended);
        a.mended -= n;
        a.hp = Math.min(a.maxhp, a.hp + n);
      }
      const rg =
        (a.st?.regen || 0) +
        (a.M?.regen && !(a.burnt > 0) && !(this.rt < a.blood + ROUND * 3) ? a.M.regen * 2 : 0) * (a.buffs.held ? 0 : 1);
      if (rg && a.hp < a.maxhp) {
        a.rg = (a.rg || 0) + rg * dt * (a.ch ? 0.22 : 0.5);
        if (a.rg >= 1) {
          const n = Math.floor(a.rg);
          a.rg -= n;
          a.hp = Math.min(a.maxhp, a.hp + n);
          if (a.M?.regen) this.discover(a, 'regen');
        }
      }
      if (a.burnt > 0) a.burnt -= dt;
    }
    if (a.down && !this.safe && !a.dead) {
      a.bleed = (a.bleed || 0) + dt;
      if (a.bleed > 3.2) {
        a.bleed = 0;
        if (this.inFight) {
          a.hp--;
          if (a.hp <= -10) this.die(a);
        }
      }
    }
    dt = frame;
    a.cd -= dt;
    if (a.immobile) {
      a.path = null;
      if (a.act && !a.act.done) a.act = null;
    }
    if (a.act?.stop > 0) a.act.stop -= dt;
    else if (a.act) {
      a.act.t = Math.min(a.act.t + dt / a.act.dur, a.act.cap ?? 9);
      if (!a.act.done && a.act.t >= a.act.at) {
        a.act.done = true;
        a.act.fn?.();
      }
      if (a.act && a.act.t >= 1) a.act = null;
    }
    if (a.offT > 0) {
      a.offT -= dt;
      if (a.offT <= 0 && a.act) a.offT = 0.001; // It waits until the first blow is over.
      if (
        a.offT <= 0 &&
        a.up &&
        !a.immobile &&
        a.st?.offhand &&
        a.offTarget &&
        !a.offTarget.dead &&
        dist(a, a.offTarget) < this.reach(a, a.offTarget) + 0.4
      ) {
        const t = a.offTarget;
        this.begin(a, 'off', OFF, 0.46, () => {
          S.swing();
          this.strike(a, t, { off: true });
        });
      }
    }
  },
  poseActor(a, dt) {
    const R = a.rig,
      D = a.dead || a.down,
      w = this.world;
    if (D) a.deadT = Math.min(1, a.deadT + dt * 2.1);
    a.hurt = Math.max(0, a.hurt - dt * 4.5);
    const y = w.floorY(a.x, a.z);
    R.group.position.set(a.x, y, a.z);
    R.group.rotation.y = a.rot;
    const held = a.buffs.held || a.buffs.web,
      asleep = a.buffs.sleep || a.buffs.prone;
    const st = a.st;
    a.restT = damp(a.restT || 0, asleep && !D ? 1 : 0, 8, dt);
    R.update(held && !D ? 0 : dt, {
      move: held ? 0 : a.vel,
      act: a.act,
      gone: D,
      dead: D ? a.deadT : a.restT > 0.02 ? a.restT : 0,
      deadDir: a.deadDir || 1,
      hurt: a.hurt,
      guard: (a.side === 'party' ? this.inFight : a.alert) && !a.npc,
      two: st ? st.w.hands === 2 && !st.w.range : !a.npc && ['greatsword', 'bastard', 'halberd', 'maul', 'staff'].includes(a.M?.model.wpn),
      bow: st ? shoots(st.w) : a.M?.ai === 'archer',
      stealth: !!a.buffs.stealth,
      held,
      sit: a.sit && !D,
    });
    let vis = a.side === 'party' || w.sees(a.x, a.z) ? 1 : 0;
    if (a.dead && a.sink !== undefined) {
      a.sink += dt;
      vis = Math.max(0, 1 - a.sink);
      R.group.position.y -= a.sink * 0.3;
    }
    if (a.npc === 'ysolde') vis *= 0.82;
    const tg = vis * (a.unseen ? 0.38 : 1);
    a.op = damp(a.op, tg, 9, dt || this.rdt || 0);
    R.group.visible = a.op > 0.02;
    R.setOpacity(a.op);
    const h = a.hurt;
    const c = a.buffs;
    R.flash(h * h * 0.32, h * h * 0.1, h * h * 0.07);
    R.rim(
      this.hover === a
        ? a.foe
          ? '#c0301c'
          : '#c8a860'
        : c.held
          ? '#c8b060'
          : c.web
            ? '#8a8a8a'
            : c.slow
              ? '#4a6a9a'
              : c.haste
                ? '#6a5a20'
                : c.poison
                  ? '#3a6a20'
                  : c.stone
                    ? '#6a6050'
                    : c.shield && a.side === 'party'
                      ? '#1c2c50'
                      : a.foe && !a.dead && this.fight?.foes.includes(a)
                        ? this.paused
                          ? '#8a2413'
                          : a.champ
                            ? MARKS[a.champ[0]].c
                            : '#3c0e07'
                        : a.champ && !a.dead
                          ? MARKS[a.champ[0]].c
                          : '#000',
      this.hover === a ? 0.9 : 0.7,
    );
    if (a.buffs.mirror) this.images(a, dt);
    else if (a.img) a.images(0);
  },
  images(a) {
    const n = a.buffs.mirror.n;
    if (!a.img) a.img = [];
    while (a.img.length < n) {
      const m = a.rig.mesh.clone();
      m.skeleton = a.rig.mesh.skeleton;
      m.bindMode = 'detached';
      m.material = a.rig.mat.clone();
      m.material.onBeforeCompile = a.rig.mat.onBeforeCompile;
      m.material.customProgramCacheKey = a.rig.mat.customProgramCacheKey;
      m.material.transparent = true;
      m.material.opacity = 0.4;
      m.children.length = 0;
      m.castShadow = false;
      m.frustumCulled = false;
      const gp = new THREE.Group();
      gp.add(m);
      this.scene.add(gp);
      a.img.push(gp);
    }
    a.images(n);
    if (!a.img) return;
    a.img.forEach((m, i) => {
      const q = this.time * 0.9 + (i / n) * 6.283;
      m.position.set(Math.cos(q) * 0.75, 0, Math.sin(q) * 0.75);
    });
  },
  // ---- AI ----
  aiFoe(a, dt) {
    a.think -= dt;
    if (a.immobile) {
      a.rush = null;
      return;
    }
    if (a.act) return;
    const g = this,
      W = g.world,
      M = a.M;
    if (a.rush) return g.rushTick(a, dt);
    if (a.fear > 0) {
      a.fear -= g.slowly(dt);
      if (a.fear <= 0) g.settleDown(a);
      if (!a.path?.length) {
        const h = g.hero,
          an = Math.atan2(a.z - h.z, a.x - h.x) + rnd.f(-0.7, 0.7);
        for (const r of [8, 5, 3]) if (g.goto(a, { x: a.x + Math.cos(an) * r, z: a.z + Math.sin(an) * r })) break;
      }
      return;
    }
    if (!a.alert) {
      if (a.think > 0) return;
      a.think = rnd.f(0.25, 0.45);
      if (a.hold || a.buffs.sleep) return;
      for (const p of g.party) {
        const ms = p.st?.skills?.ms || 0;
        if (!p.up || (p.unseen && (dist(a, p) > 1.1 || rnd.chance(ms / 100)))) continue;
        const D = dist(a, p);
        // While the party fights somebody else, the others only notice it from half as far. Several groups at once are too much for anybody, and the pixel version has one at a time.
        if (D < M.sight * (g.fight ? 0.5 : 1) * (p.buffs.stealth ? 0.5 : 1) * (1 - ms / (p.buffs.quiet ? 125 : 250)) && W.los(a, p)) {
          g.alertPack(a);
          p.unbuff('quiet');
          a.target = p;
          return;
        }
      }
      if (a.idle || (rnd.chance(0.05) && M.ai !== 'caster' && !a.boss)) {
        if (!a.path?.length && rnd.chance(0.4)) {
          a.mag = 0.45;
          g.goto(a, { x: a.home.x + rnd.f(-2.5, 2.5), z: a.home.z + rnd.f(-2.5, 2.5) });
        }
      }
      return;
    }
    a.mag = 1;
    if (a.think <= 0 || !a.target || !a.target.up || a.target.unseen) {
      a.think = rnd.f(0.35, 0.6);
      let b = null,
        bs = 1e9;
      for (const p of a.boss || M.web || M.spells || M.breath ? g.party : [...g.party, ...g.thralls]) {
        if (!p.up || (p.unseen && dist(a, p) > 1.6)) continue;
        const D = dist(a, p) + (p === a.target ? -1.6 : 0) + (p.buffs.held ? 1 : 0) + (W.los(a, p) ? 0 : 4) + (p.ch ? g.taste(a, p) : 0);
        if (D < bs) {
          bs = D;
          b = p;
        }
      }
      a.target = b;
      a.repath = 0;
      if (!b) {
        a.path = null;
        return;
      }
    }
    const t = a.target;
    if (!t) return;
    const D = dist(a, t),
      los = W.los(a, t);
    if (a.boss || M.breath || M.web || M.spells) if (g.special(a, t, D, los, dt)) return;
    if (!a.boss && g.tactic(a, t, D, los, dt)) return;
    a.repath = (a.repath || 0) - dt;
    const rng = M.ai === 'archer' ? M.range : M.ai === 'caster' ? M.range : 0;
    if (rng) {
      if (los && D <= rng) {
        if (M.ai === 'archer') {
          if (D < 2.8 && a.repath <= 0 && rnd.chance(0.6)) {
            a.repath = 1.4;
            if (g.giveGround(a, t)) return;
          }
          if (a.path?.length && a.repath > 0.4) return;
          a.path = null;
          a.rotT = Math.atan2(t.x - a.x, t.z - a.z);
          g.tryAttack(a, t);
          return;
        }
        if (D < 3.4 && !a.boss && a.repath <= 0 && rnd.chance(0.6)) {
          a.repath = 1.8;
          if (g.giveGround(a, t)) return;
        }
        if (a.path?.length && a.repath > 0.4) return;
        if (D > g.reach(a, t)) {
          a.path = null;
          a.rotT = Math.atan2(t.x - a.x, t.z - a.z);
          return;
        }
      }
    }
    if (D <= g.reach(a, t) && los) {
      a.path = null;
      a.rotT = Math.atan2(t.x - a.x, t.z - a.z);
      g.tryAttack(a, t);
      return;
    }
    if (a.repath <= 0) {
      a.repath = D > 9 ? 0.9 : 0.38 + Math.random() * 0.15;
      if (los && W.direct(a.x, a.z, t.x, t.z)) {
        const q = g.flank(a, t, D);
        a.path = [{ x: q.x, z: q.z }];
      } else g.goto(a, t);
    }
  },
  /** Archers and casters back away from a blade, but only twice, and never out of sight. After that they stand and fight. */
  giveGround(a, t) {
    if ((a.backed || 0) >= 2) return false;
    for (const s of [0, 0.5, -0.5, 1, -1]) {
      const an = Math.atan2(a.z - t.z, a.x - t.x) + s + rnd.f(-0.2, 0.2),
        p = { x: a.x + Math.cos(an) * 4, z: a.z + Math.sin(an) * 4 };
      if (this.world.walkable(p.x, p.z, 0.3) && this.world.los(p, t) && this.world.los(p, a) && this.goto(a, p)) {
        a.backed = (a.backed || 0) + 1;
        return true;
      }
    }
    return false;
  },
  special(a, t, D, los, dt) {
    const g = this,
      M = a.M;
    a.spec -= g.slowly(dt);
    if (a.boss) {
      const f = a.hp / a.maxhp;
      const at = g.stages(a);
      if (M.summon && f < at[a.phase]) {
        a.phase++;
        if (!(a.mk === 'founder' && g.flag('founderShaken') && a.phase === 2)) {
          g.begin(a, 'raise', 1.2, 0.5, () => {
            S.toll(0.6);
            for (let i = 0; i < 2 + (a.mk === 'corvane' && g.party.length !== 2 ? 1 : 0); i++) {
              const q = rnd.f(0, 6.28),
                p = g.freeNear(a.x + Math.cos(q) * 2.6, a.z + Math.sin(q) * 2.6);
              if (p) {
                const m = g.spawnFoe({ m: M.summon, ...p, alert: true, grit: a.mk === 'corvane' ? 1.7 : 1 });
                m.op = 0;
                m.called = 1;
                g.fx.aura(p.x, p.z, '#9fd0ff', 40, 0.6);
                g.fx.dust(p.x, 0.2, p.z, 10);
              }
            }
            g.log(`${The(a)} calls for help, and more of the dead come`, 'warn');
          });
          g.ui.turn?.(
            ...{
              prior: [
                'The Prior calls the dead',
                'Two ghouls will answer him. Their claws can paralyse, so do not let them surround anybody.',
              ],
              corvane: [
                'The Abbot calls the dead',
                'He takes only half damage while any of the wights he has called is still standing. Destroy them first.',
              ],
              founder: [
                'The Bellfounder calls his smiths',
                'Two revenants will answer him. Deal with them first, and stay out of the marked circles.',
              ],
            }[a.mk],
            9,
          );
          return true;
        }
      }
    }
    if (a.boss && g.bossTactic(a, t, D, los, dt)) return true;
    if (M.toll && a.spec <= 0 && D < 9) {
      a.spec = f1(a) ? 6 : 8.5;
      const spots = g.party.filter(p => p.up).map(p => ({ x: p.x, z: p.z }));
      g.begin(a, 'raise', 1.7, 0.84, () => {
        S.toll(1);
        g.world.toll?.(0.2);
        g.fx.shake = 0.6;
        for (const s of spots) {
          g.fx.ring(s.x, s.z, 2.6, '#ffb060', 0.5);
          g.fx.explode(s.x, s.z, 2.0, '#ffb060');
          for (const p of g.party)
            if (p.up && Math.hypot(p.x - s.x, p.z - s.z) < 2.35) g.scald(p, roll('3d6+1'), SV.BREATH, 'the toll', { src: a });
        }
      });
      for (const s of spots) g.telegraph(s.x, s.z, 2.35, 1.42, { by: a });
      g.heed('toll', 'The Bellfounder raises his hammer', 'He is about to strike the bell. Get everybody out of the marked circles.');
      g.log('The Bellfounder raises his hammer to strike the bell. Move!', 'warn');
      g.ui.turn?.('He is about to strike the bell', 'Get everybody out of the marked circles.', 2.6);
      return true;
    }
    if (!los) return false;
    if (M.breath && a.spec <= 0 && D < 4.5 && D > 1) {
      a.spec = rnd.f(5, 9);
      g.discover(a, 'breath');
      a.rotT = Math.atan2(t.x - a.x, t.z - a.z);
      g.begin(a, 'cast', 0.8, 0.45, () => {
        S.fire();
        g.cone(a, a.rot, 4.8, '#ff7a22');
        for (const p of g.party)
          if (p.up && g.inCone(a, p, a.rot, 5, 0.55)) g.scald(p, roll(M.breath), SV.BREATH, 'fire', { src: a, type: 'fire' });
        g.kindled(g.oil(p => g.inCone(a, { ...p, r: 0.3 }, a.rot, 5, 0.55)));
      });
      return true;
    }
    if (M.web && a.spec <= 0 && D > 2.5 && D < 8) {
      a.spec = rnd.f(8, 13);
      g.discover(a, 'web');
      a.rotT = Math.atan2(t.x - a.x, t.z - a.z);
      g.begin(a, 'cast', 0.7, 0.5, () => {
        g.fx.shoot({
          k: 'stone',
          from: a.aim(),
          target: t,
          speed: 12,
          trail: '#c8ccd0',
          lit: 0,
          hit: () => {
            S.web();
            if (!t.up || t.st.free || t.buffs.freeact) return;
            if (!g.svt(t, SV.PETRI, 1, 'the web')) {
              t.buff('web', 2.6);
              g.fx.webZone(t.x, t.z, 0.8, 2.6, g.openFrom(t.x, t.z));
            }
          },
        });
      });
      return true;
    }
    if (M.spells && a.spec <= 0 && D < M.range + 1) {
      a.spec = a.boss ? 1.4 : rnd.f(3.2, 4.4);
      g.discover(a, 'spells');
      const sp = rnd.pick(M.spells);
      a.rotT = Math.atan2(t.x - a.x, t.z - a.z);
      if (sp === 'causewounds' && D > 2.2) {
        return false;
      }
      const spot = sp === 'fireball' && g.turns ? { x: t.x, z: t.z } : null;
      if (spot) {
        g.telegraph(spot.x, spot.z, 2.6, 1.6, { by: a });
        g.log(`${The(a)} begins to call up a ball of fire`, 'warn');
      }
      S.cast();
      g.fx.gather(a, sp === 'hold' ? '#ffd98a' : sp === 'causewounds' ? '#c02838' : '#ff6a2a', 1, a.boss ? 4 : 2, 2);
      g.begin(a, 'cast', a.boss ? 1.05 : 1.35, a.boss ? 0.62 : 0.75, () => {
        if (!t.up && !spot) return;
        const h = a.rig.hand(true);
        if (sp.startsWith('mm')) {
          for (let i = 0; i < (sp === 'mm5' ? 5 : 2); i++)
            g.fx.shoot({
              k: 'orb',
              from: h.clone(),
              target: t,
              speed: 9 + i,
              wob: i * 2,
              trail: '#ff9a5a',
              li: 6,
              hit: () => {
                if (t.buffs.shield) {
                  g.fx.text('shielded', t.x, 1.7, t.z, 'miss');
                  return;
                }
                g.damage(t, Math.ceil((d(4) + (a.boss ? 2 : 1)) * g.diff.dmg), { src: a });
              },
            });
          S.missile();
        } else if (sp === 'hold') {
          S.cold();
          for (const p of g.party)
            if (p.up && dist(p, t) < 2) {
              g.fx.aura(p.x, p.z, '#ffd98a');
              if (!p.st.free && !p.buffs.freeact && !g.svt(p, SV.SPELL, 1, 'hold')) {
                p.buff('held', 3.2);
                g.fx.text('held', p.x, 1.9, p.z, 'warn');
              }
            }
        } else if (sp === 'causewounds') {
          if (dist(a, t) < 2.8) {
            g.fx.strike(t.x, 1.1, t.z, '#ff3040', 1.5);
            g.damage(t, d(8) + 2, { src: a });
          }
        } else if (sp === 'fireball') {
          const q = spot || t,
            to = V3(q.x, 0.5, q.z);
          if (!spot) g.telegraph(q.x, q.z, 2.6, 1.0);
          g.fx.shoot({
            k: 'fire',
            from: h,
            to,
            speed: spot ? 15 : Math.max(4, dist(a, t) / 1.0),
            trail: '#ff8a30',
            hit: () => {
              S.boom();
              g.fx.explode(to.x, to.z, 2.6);
              for (const p of g.party)
                if (p.up && Math.hypot(p.x - to.x, p.z - to.z) < 2.6)
                  g.scald(p, roll(a.boss ? '6d6' : '5d6'), SV.SPELL, 'fireball', { src: a, type: 'fire' });
              g.kindle(to.x, to.z, 2.6);
            },
          });
        }
      });
      a.act.brk = a.boss ? 14 : 1;
      return true;
    }
    return false;
    function f1(q) {
      return q.hp < q.maxhp * 0.4;
    }
  },
  inCone(a, t, rot, len, half) {
    const dx = t.x - a.x,
      dz = t.z - a.z,
      L = Math.hypot(dx, dz);
    if (L > len + t.r) return false;
    let q = Math.atan2(dx, dz) - rot;
    while (q > Math.PI) q -= 6.2832;
    while (q < -Math.PI) q += 6.2832;
    return Math.abs(q) < half + t.r / Math.max(0.5, L) && this.world.los(a, t);
  },
  cone(a, rot, len, c, cold) {
    const h = a.aim();
    this.fx.fan(a.x, a.z, rot, len * 1.12, 0.55, c, cold ? 1 : 0, cold ? 0.95 : 0.8);
    this.fx.flare(a.x + Math.sin(rot) * 0.6, 1.2, a.z + Math.cos(rot) * 0.6, 0.9, c, 0.3);
    for (let i = 1; i < len; i += 1.3)
      this.fx.embers(a.x + Math.sin(rot) * i, a.z + Math.cos(rot) * i, 0.35 + i * 0.34, cold ? '#5ab0ff' : '#ff5a14', cold ? 2.6 : 2);
    for (let i = 0; i < 40; i++) {
      const q = rot + rnd.f(-0.45, 0.45),
        v = rnd.f(0.4, 1) * len * 2.6;
      this.fx.A.add({
        x: h.x,
        y: h.y,
        z: h.z,
        vx: Math.sin(q) * v,
        vy: rnd.f(-0.6, 0.7),
        vz: Math.cos(q) * v,
        c0: new THREE.Color(c).multiplyScalar(0.5),
        c1: new THREE.Color(cold ? '#4a90d8' : '#b02004'),
        s0: 0.15,
        s1: cold ? 0.35 : 0.55,
        life: rnd.f(0.35, 0.55),
        drag: 2.4,
      });
    }
    this.fx.light(a.x + Math.sin(rot) * 2, 1.2, a.z + Math.cos(rot) * 2, c, 13, 9, 0.6);
  },
  // ---- charmed creatures ----
  /** Whether Charm Person can work on something: people, and humanlike creatures that think for themselves. */
  charmable(f) {
    return !!f?.M && !f.boss && !f.champ && !f.M.rank && !!(f.M.human || f.M.person);
  },
  /** Takes a creature out of the enemy's ranks. It is kept in a list of its own, so that nothing the party does can harm it. */
  befriend(f, by) {
    this.foes = this.foes.filter(q => q !== f);
    if (this.fight) this.fight.foes = this.fight.foes.filter(q => q !== f);
    this.thralls.push(f);
    f.side = 'ally';
    f.by = by;
    f.paid = 1;
    f.target = f.path = f.act = f.rush = null;
    f.fear = 0;
    f.hold = f.pack = undefined;
    f.alert = true;
    f.buffs = {};
    f.buff('charm', 1e9);
    this.callOff(f);
    for (const p of this.party) {
      if (p.target === f) p.target = null;
      if (p.hunt?.t === f) p.hunt = null;
      if (p.order?.t === f || p.order?.at?.target === f) this.cancelOrder(p);
      p.queue = (p.queue || []).filter(o => o.t !== f && o.at?.target !== f);
    }
    if (this.hover === f) this.hover = null;
    this.ui.dirty = true;
  },
  /** Ends the charm. The creature goes back to being an enemy, and remembers who did this to it. */
  release(f, who) {
    this.thralls = this.thralls.filter(q => q !== f);
    f.side = 'foe';
    f.unbuff('charm');
    f.path = null;
    f.target = who;
    for (const q of this.foes)
      if (q.target === f) {
        q.target = null;
        q.think = 0;
      }
    this.foes.push(f);
  },
  aiThrall(a, dt) {
    a.think -= dt;
    if (a.immobile || a.act) return;
    const g = this,
      W = g.world,
      M = a.M,
      h = g.party.find(p => (p.cid || 'hero') === a.by && p.up) || g.lead;
    a.repath = (a.repath || 0) - dt;
    a.mag = 1;
    if (a.think <= 0 || !a.target || a.target.dead) {
      a.think = 0.5;
      a.target =
        g.foes
          .filter(f => !f.dead && f.alert && !(f.fear > 0) && W.sees(f.x, f.z) && dist(f, h) < 12)
          .sort((p, q) => dist(p, a) - dist(q, a))[0] || null;
    }
    const t = a.target;
    if (t) {
      const D = dist(a, t),
        los = W.los(a, t);
      if (los && D < (M.ai === 'archer' ? M.range : g.reach(a, t))) {
        a.path = null;
        a.rotT = Math.atan2(t.x - a.x, t.z - a.z);
        g.tryAttack(a, t);
        return;
      }
      if (a.repath <= 0) {
        a.repath = 0.4;
        if (los && W.direct(a.x, a.z, t.x, t.z)) a.path = [{ x: t.x, z: t.z }];
        else g.goto(a, t);
      }
      return;
    }
    const D = dist(a, h);
    if (g.hold || D < 2.6) {
      a.path = null;
      return;
    }
    if (D > 3.6 && a.repath <= 0) {
      a.repath = 0.45;
      a.mag = D > 7 ? 1.3 : 1;
      g.goto(a, h);
    }
  },
  // ---- chill touch ----
  chillReach(a, b) {
    const g = this,
      T = g.foes
        .filter(f => !f.dead && f.alert && !(f.fear > 0) && dist(a, f) < a.r + f.r + 1.1 && g.world.los(a, f))
        .sort((p, q) => dist(p, a) - dist(q, a))[0];
    if (!T) return;
    b.acc = 0;
    const r = attackRoll(a.st.thac0, a.st.arc ?? a.st.hit, T.ac()),
      q = `|rolled ${r.n}, needed ${clamp(r.need, 2, 20)}`,
      F = g.fx;
    a.unbuff('invis');
    a.unbuff('stealth');
    if (!a.act) {
      a.rotT = Math.atan2(T.x - a.x, T.z - a.z);
      g.begin(a, 'cast', 0.5, 0.5, null);
    }
    g.provoke(T, a);
    if (!r.hit) {
      g.log(`${a.name}'s cold hand misses ${the(T)}${q}`, 'dim');
      F.text('miss', T.x, T.rig.height, T.z, 'miss');
      return;
    }
    S.cold();
    F.strike(T.x, 1.1, T.z, '#8fe0ff', 1.2);
    F.wave(T.x, T.z, 1.2, '#8fe0ff', 0.9, 0.5);
    g.log(`${a.name}'s cold hand touches ${the(T)}${q}`, 'good');
    if (T.boss && T.M.rank) {
      F.text('defies you', T.x, T.rig.height, T.z, 'miss');
      return;
    }
    if (g.svt(T, SV.SPELL, has(a.ch, 'focus') ? -2 : 0, 'Chill Touch')) return;
    if (T.M.rank) {
      T.fear = ROUND * (d(4) + b.lv);
      T.path = T.act = T.rush = null;
      g.callOff(T);
      F.text('flees', T.x, T.rig.height + 0.2, T.z, 'heal');
      return;
    }
    T.buff('chilled', 999, { n: (T.buffs.chilled?.n || 0) + 1 });
    g.damage(T, d(4), { src: a });
  },
  // ---- companions ----
  aiAlly(a, dt) {
    a.think -= dt;
    if (a.immobile) return;
    const g = this,
      h = g.lead,
      W = g.world,
      D = dist(a, h),
      hold = g.hold || a.holdT > 0;
    if (a.act) return;
    const post = () => {
      const i = g.party.filter(p => p !== h).indexOf(a),
        s = i === 0 ? 1 : -1;
      let P;
      for (const k of [0.75, 1.6, 0.1]) {
        const q = h.rot + Math.PI + k * s;
        P = { x: h.x + Math.sin(q) * 1.7, z: h.z + Math.cos(q) * 1.7 };
        if (!g.world.onTrap(P.x, P.z, P.x, P.z)) break;
      }
      return P;
    };
    if (D > 22 && !hold) {
      const p = g.freeNear(h.x, h.z);
      if (p) {
        a.x = p.x;
        a.z = p.z;
        a.path = null;
      }
      return;
    }
    let foes = g.foes.filter(f => !f.dead && f.alert && W.sees(f.x, f.z) && (g.turns || dist(f, h) < 13));
    const rl = k => g.ruleOf(a, k),
      at = rl('where'),
      sip = +rl('drink');
    if (
      sip &&
      a.hp < (a.maxhp * sip) / 100 &&
      foes.length &&
      !(g.time < a.sipT) &&
      g.pack.some(i => i.base === 'potion' && ['heal', 'xheal'].includes(i.sub)) &&
      !g.turns
    ) {
      a.sipT = g.time + ROUND * 2;
      g.quaff(a);
    }
    if (at === 'near' && !g.turns) foes = foes.filter(f => dist(f, h) < 5 || dist(f, a) < g.reach(a, f));
    if (at === 'back' && foes.length && !hold && g.keepBack(a, foes)) return;
    if (foes.length && (D < 11 || hold)) {
      if (a.think <= 0) {
        a.think = 0.4;
        if (g.useOil(a, foes) || g.allyMagic(a, foes) || g.allySkill(a, foes)) return;
        if (!a.target || a.target.dead || !foes.includes(a.target) || rnd.chance(0.1)) {
          a.target = foes
            .map(f => [
              f,
              dist(a, f) +
                (f.target === a ? -2 : 0) +
                (f === h.target ? -1.5 : 0) +
                (f.M.magicOnly && !g.canHurt(a, f) ? 30 : 0) +
                (f.fear > 0 ? 8 : 0) +
                ({
                  weak: f.hp * 0.3,
                  strong: -Math.min(20, f.M.xp / 50),
                  mine: f === (h.order?.t || h.target) ? -14 : 0,
                }[rl('who')] || 0),
            ])
            .sort((p, q) => p[1] - q[1])[0][0];
        }
        if (isA(a.ch, 'thief') && !a.buffs.stealth && !foes.some(f => f.target === a) && rnd.chance(0.25) && D < 8) {
          g.skill(a, 'stealth');
        }
      }
      const t = a.target;
      if (t && !t.dead) {
        a.hunt = { t, until: g.time + 7 };
        const T = dist(a, t),
          w = a.st.w,
          los = W.los(a, t);
        if (w.range ? T < w.range && los : T < g.reach(a, t) && los) {
          if (w.range && T < 1.6 && a.cid && a !== h && at !== 'back' && a.ch.alt?.main) g.swap(a);
          a.path = null;
          a.rotT = Math.atan2(t.x - a.x, t.z - a.z);
          g.tryAttack(a, t);
          return;
        }
        if (hold && !w.range && T > 3) return;
        // Half a mage walks until there is something to aim at, and takes the last step towards an enemy who is close: see allyCantrip.
        if ((hold && w.range) || (at === 'back' && !w.range && !g.turns && (a.ch.cls === 'mage' || (los && T >= g.reach(a, t) + 0.5))))
          return;
        a.repath = (a.repath || 0) - dt;
        if (a.repath <= 0) {
          a.repath = 0.4;
          if (los && W.direct(a.x, a.z, t.x, t.z)) a.path = [{ x: t.x, z: t.z }];
          else g.goto(a, t);
        }
        return;
      }
    }
    // Somebody who runs round a corner, or shoots from beyond the light, is still worth chasing for a while.
    const q = a.hunt;
    if (q && !hold && !q.t.dead && g.time < q.until && dist(q.t, h) < 18 && D < 16) {
      a.target = q.t;
      const T = dist(a, q.t);
      if (W.los(a, q.t) && T < g.reach(a, q.t)) {
        a.path = null;
        g.tryAttack(a, q.t);
        return;
      }
      a.repath = (a.repath || 0) - dt;
      if (a.repath <= 0) {
        a.repath = 0.4;
        g.goto(a, q.t);
      }
      if (a.path?.length) return;
    }
    a.hunt = null;
    a.target = null;
    if (hold || a === h) {
      a.path = null;
      return;
    }
    if (a.think <= 0 && !g.inFight) {
      const dn = g.party.find(p => p.up && p.hp < p.maxhp * 0.55);
      if (dn && isA(a.ch, 'cleric') && (a.ch.ready?.cureLight || 0) > 0) {
        a.think = 1.5;
        g.castFor(a, 'cureLight', dn);
        return;
      }
    }
    a.repath = (a.repath || 0) - dt;
    if (D > 3.2 || (a.path?.length && D > 1.9)) {
      if (a.repath <= 0) {
        a.repath = 0.32;
        g.goto(a, post());
        a.mag = D > 6 ? 1.25 : 1;
      }
    } else if (a.repath <= 0) a.path = null;
  },
  /** Moves somebody who would rather not be hit away from the nearest enemy, and puts a missile weapon in their hands. True while walking away. */
  keepBack(a, foes) {
    const g = this,
      W = g.world,
      A = a.ch.alt?.main,
      h = g.lead;
    if (!a.st.w.range && A && BASES[A.base].range && !(g.time < a.swapT)) {
      a.swapT = g.time + 5;
      g.swap(a);
    }
    if (a.backT > g.time) return !!a.path?.length;
    const f = foes.filter(f => !f.immobile && !(f.fear > 0)).sort((p, q) => dist(p, a) - dist(q, a))[0];
    if (!f || dist(f, a) > 3 || a.act) return false;
    a.backT = g.time + ROUND * 1.3;
    let b = null,
      bs = dist(f, a) + 1;
    for (let i = 0; i < 16; i++) {
      const q = i * 0.3927,
        x = a.x + Math.cos(q) * 4,
        z = a.z + Math.sin(q) * 4;
      if (!W.walkable(x, z, 0.3) || !W.direct(a.x, a.z, x, z) || Math.hypot(x - h.x, z - h.z) > 10) continue;
      const s = Math.min(...foes.map(f => Math.hypot(f.x - x, f.z - z)));
      if (s > bs) {
        bs = s;
        b = { x, z };
      }
    }
    if (!b) return false;
    a.path = [b];
    return true;
  },
  canHurt(a, t, i = a.st.weaponItem) {
    return (
      !t.M.magicOnly ||
      !!(i && (i.plus > 0 || i.uniq || (i.props?.silver && t.M.silver) || ['fire', 'cold', 'vsUndead'].some(k => i.props?.[k])))
    );
  },
  allyMagic(a, foes) {
    const g = this,
      mg = g.ruleOf(a, 'magic'),
      hard = foes.length > 3 || foes.some(f => f.boss || f.M.xp > 350),
      R =
        mg === 'cant'
          ? {}
          : mg === 'save' && !hard
            ? Object.fromEntries(Object.entries(a.ch.ready || {}).filter(([k]) => k.startsWith('cure')))
            : a.ch.ready || {},
      has = k => (R[k] || 0) > 0,
      W = g.world;
    if (!isA(a.ch, 'cleric', 'mage', 'paladin')) return false;
    const near = foes.filter(f => dist(a, f) < 11 && W.los(a, f)),
      only = g.turns?.cur === a && g.turns.only;
    if (only) return only === 'can' ? g.allyCantrip(a, near) : false;
    if (!near.length && !isA(a.ch, 'cleric')) return false;
    if (isA(a.ch, 'cleric', 'paladin')) {
      const hurt = g.party.filter(p => !p.dead && (p.down || p.hp < p.maxhp * 0.42)).sort((p, q) => p.hp / p.maxhp - q.hp / q.maxhp)[0];
      if (hurt) {
        for (const k of ['cureCritical', 'cureSerious', 'cureLight']) if (has(k)) return g.castFor(a, k, hurt);
        if (a.ch.cls === 'paladin' && laysOn(a.ch)) return g.skill(a, 'layhands', hurt);
      }
      if (
        isA(a.ch, 'cleric') &&
        !(a.turnCd > 0) &&
        !g.unsaid(a, 'turn') &&
        near.filter(f => f.M.rank && !f.fear && !f.boss && turnTarget(a.st.lv, f.M.rank)).length > 1
      )
        return g.skill(a, 'turn');
      if (has('prayer') && foes.length > 3 && !a.buffs.prayer) return g.castFor(a, 'prayer');
      if (has('bless') && foes.length > 2 && !a.buffs.bless) return g.castFor(a, 'bless');
      const liv = near.filter(f => !f.M.rank && f.M.size !== 'L' && f.M.human | 0);
      if (has('holdPerson') && liv.length > 1) return g.castFor(a, 'holdPerson', liv[0]);
      if (has('flameStrike') && near.length > 2) return g.castFor(a, 'flameStrike', near[0]);
      if (has('spiritualHammer') && near.some(f => f.M.xp > 300 && !f.buffs.hammer))
        return g.castFor(
          a,
          'spiritualHammer',
          near.find(f => f.M.xp > 300 && !f.buffs.hammer),
        );
      // With prayers and spells, the prayers come first, and then what a mage would do.
      if (!isA(a.ch, 'mage') || !near.length) return g.allyCantrip(a, near);
    }
    const cl = (f, r) => near.filter(o => dist(o, f) < r).length,
      best = r => near.map(f => [f, cl(f, r), g.party.some(p => p.up && dist(p, f) < r + 0.6)]).sort((p, q) => q[1] - p[1]);
    const big = near.some(f => f.M.xp > 350);
    if (a.hp < a.maxhp * 0.6 && has('mirrorImage') && !a.buffs.mirror) return g.castFor(a, 'mirrorImage');
    if (big && has('stoneskin') && !a.buffs.stone) return g.castFor(a, 'stoneskin');
    for (const k of ['iceStorm', 'fireball'])
      if (has(k)) {
        const b = best(3.2).find(q => !q[2] && (q[1] > 2 || (q[1] > 0 && big)));
        if (b) return g.castFor(a, k, b[0]);
      }
    if (has('haste') && (big || foes.length > 4) && !a.buffs.haste) return g.castFor(a, 'haste');
    if (has('web')) {
      const b = best(2.6).find(q => !q[2] && q[1] > 2);
      if (b) return g.castFor(a, 'web', b[0]);
    }
    if (has('sleep')) {
      const s = near.filter(f => f.sleepy && !f.buffs.sleep);
      if (s.length > 1) return g.castFor(a, 'sleep', s[0]);
    }
    if (!a.buffs.chill && has('chillTouch') && near.some(f => f.target === a && dist(f, a) < 2.2 && !f.boss))
      return g.castFor(a, 'chillTouch');
    if (has('charmPerson') && near.length > 1 && !g.thralls.some(t => t.by === (a.cid || 'hero'))) {
      const c = near.find(f => g.charmable(f) && !(f.harm && g.rt - f.harm.t < ROUND));
      if (c) return g.castFor(a, 'charmPerson', c);
    }
    if (has('grease')) {
      const b = best(2).find(q => !q[2] && q[1] > 1);
      if (b && !g.zones.some(z => Math.hypot(z.x - b[0].x, z.z - b[0].z) < 3)) return g.castFor(a, 'grease', b[0]);
    }
    if (has('acidArrow') && big)
      return g.castFor(
        a,
        'acidArrow',
        near.find(f => f.M.xp > 350),
      );
    if (has('magicMissile')) return g.castFor(a, 'magicMissile', near.sort((p, q) => p.hp - q.hp)[0]);
    if (has('chromaticOrb')) return g.castFor(a, 'chromaticOrb', near.sort((p, q) => q.hp - p.hp)[0]);
    return g.allyCantrip(a, near);
  },
  /** The cantrips that a companion casts when there is no better spell to use. */
  allyCantrip(a, near) {
    const g = this,
      C = g.cantrips(a),
      ok = k => C.includes(k) && !(a[k + 'Cd'] > 0),
      low = L => L.sort((p, q) => p.hp - q.hp)[0],
      in_ = (p, r) => dist(p, a) < r && g.world.los(a, p),
      on = p => near.filter(f => f.target === p).length;
    if (ok('mend')) {
      const p = low(g.party.filter(p => p.up && p.hp < p.maxhp * 0.42 && in_(p, 7)));
      if (p) return g.castFor(a, 'mend', p);
    }
    if (!near.length) return false;
    const beside = near.filter(f => f.target === a && dist(f, a) < 2.4),
      hard = near.filter(f => f.target?.up && !f.boss).sort((p, q) => q.M.xp - p.M.xp)[0];
    if (ok('glimmer') && beside.length && !a.buffs.cover) return g.castFor(a, 'glimmer');
    if (ok('shove')) {
      const f = beside.find(f => !f.boss && !f.immobile);
      if (f) return g.castFor(a, 'shove', f);
    }
    if (ok('shelter')) {
      const p = g.party.filter(p => p.up && on(p) && !p.buffs.cover && in_(p, 9)).sort((p, q) => on(q) - on(p))[0];
      if (p) return g.castFor(a, 'shelter', p);
    }
    if (ok('guidance')) {
      const p = g.party.find(p => p.up && p !== a && inGroup(p.ch, 'warrior') && !p.buffs.guided && in_(p, 9));
      if (p) return g.castFor(a, 'guidance', p);
    }
    if (hard && !hard.immobile) {
      if (ok('dazzle') && !hard.buffs.dazzle) return g.castFor(a, 'dazzle', hard);
      if (ok('rime') && !hard.buffs.slow && dist(hard, hard.target) > 2) return g.castFor(a, 'rime', hard);
    }
    // Whoever has learned to use a weapon does so when an enemy is close, and half a warrior walks a few steps for it.
    if (a.ch.cls !== 'mage' && near.some(f => dist(f, a) < g.reach(a, f) + (inGroup(a.ch, 'warrior') ? 4 : 0.5))) return false;
    for (const k of C)
      if (ok(k) && SPELLS[k].again) {
        const f = low(near.filter(f => in_(f, SPELLS[k].range - 0.2)));
        if (f) return g.castFor(a, k, f);
      }
    return ok('rime') && near[0] ? g.castFor(a, 'rime', near[0]) : false;
  },
  /** The skills that companions have learned from talents. */
  allySkill(a, foes) {
    const T = a.ch.tal;
    if (this.allyFeat(a, foes)) return true;
    if (!T?.length) return false;
    const g = this,
      on = foes.filter(f => f.target === a).length,
      near = foes.filter(f => dist(f, a) < 6).length,
      can = k => T.includes(k) && !(a[k + 'Cd'] > 0);
    if (can('challenge') && a.hp > a.maxhp * 0.5 && near > 1 && foes.some(f => f.target && f.target !== a && dist(f, a) < 6))
      return g.skill(a, 'challenge');
    if (can('smoke') && a.hp < a.maxhp * 0.4 && on) return g.skill(a, 'smoke');
    if (can('sanctuary') && near > 1 && g.party.some(p => p.up && p.hp < p.maxhp * 0.6 && dist(p, a) < 3)) return g.skill(a, 'sanctuary');
    return false;
  },
  // ---- class skills ----
  skill(a, id, at) {
    const g = this,
      ch = a.ch,
      F = g.fx;
    if (a.immobile || !a.up || a.act) return false;
    if (id === 'stealth' && a.buffs.stealth) {
      a.unbuff('stealth');
      return true;
    }
    if (id === 'silent' && a.buffs.quiet) {
      a.unbuff('quiet');
      return true;
    }
    if (g.unsaid(a, id)) {
      if (a === g.lead) g.warn(SILENT);
      return false;
    }
    if (!g.mayAct(a, a === g.lead, id)) return false;
    const T = g.turns,
      cd = (k, t) => {
        if ((a[k + 'Cd'] || 0) > 0) {
          if (a === g.lead) g.warn('That is not ready yet');
          return false;
        }
        a[k + 'Cd'] = t;
        if (T && !g.costless(a, id)) T.acted = 1;
        return true;
      };
    if (id === 'stealth') {
      const watchers = g.foes.some(f => !f.dead && f.alert && f.target === a && g.world.los(f, a));
      if (watchers && !knows(ch, 'dusk')) {
        if (a === g.lead) g.warn('Something is watching you');
        return false;
      }
      if (!cd('stealth', 3)) return false;
      const bon = [...Object.values(ch.equip)].reduce((s, i) => s + (i?.props?.stealth || 0), 0),
        p = Math.min(97, a.st.skills.hs + bon + (g.inFight ? 0 : 25)),
        r = d(100);
      if (r <= p) {
        g.vanish(a, 45);
        g.log(`${a.name} hides in the shadows, rolling ${r} against ${p}%`, 'dim');
      } else {
        g.log(`${a.name} fails to hide, rolling ${r} against ${p}%`, 'dim');
        if (a === g.lead) F.text('not hidden', a.x, 1.9, a.z, 'miss');
      }
      return true;
    }
    if (id === 'silent') {
      a.buff('quiet', 9999);
      if (T) T.acted = 1;
      g.log(`${a.name} begins to move silently`, 'dim');
      return true;
    }
    if (id === 'traps') {
      if (!cd('traps', 5)) return false;
      g.begin(a, 'use', 0.9, 0.6, () => g.searchTraps(a));
      return true;
    }
    if (id === 'track') {
      if (!cd('track', 8)) return false;
      g.begin(a, 'use', 0.9, 0.6, () => g.track(a));
      return true;
    }
    if (id === 'turn') {
      if (!cd('turn', 14)) return false;
      let lv = ch.cls === 'paladin' ? a.st.lv - 2 : a.st.lv;
      if (lv < 1) return false;
      for (const i of Object.values(ch.equip)) lv += i?.props?.turn || 0;
      if (has(ch, 'radiance')) lv += 2;
      g.begin(a, 'raise', 1.1, 0.4, () => {
        S.turn();
        F.sigil(a.x, a.z, 4.5, '#ffe9b0', 2.4, 1);
        F.wave(a.x, a.z, 9.5, '#ffe9b0', 2, 1.1);
        F.beam(a.x, a.z, 1.1, 5, '#ffe9b0', 1.4);
        F.flare(a.x, 2, a.z, 2.6, '#ffe9b0', 0.7);
        F.light(a.x, 2, a.z, '#ffe2a0', 34, 14, 0.9);
        F.aura(a.x, a.z, '#ffe9b0', 40);
        const r = d20();
        let left = roll('2d6');
        const L = g.foes.filter(f => !f.dead && f.M.rank && dist(f, a) < 9.5 && g.world.los(a, f)).sort((p, q) => p.M.rank - q.M.rank);
        g.log(`${a.name} rolls ${r} to turn the undead, and can affect up to ${left} of them`, 'spell');
        if (!L.length) {
          g.log('There are no undead near enough to turn', 'dim');
          return;
        }
        if (knows(ch, 'scour')) for (const f of L) g.damage(f, roll('2d6'), { src: a });
        for (const f of L) {
          if (left <= 0) break;
          if (f.dead) continue;
          const t = turnTarget(lv, f.M.rank);
          if (t === null || f.boss) {
            F.text('defies you', f.x, f.rig.height, f.z, 'miss');
            g.provoke(f, a);
            continue;
          }
          if (t === 'D') {
            left--;
            F.beam(f.x, f.z, 0.7, 5, '#ffe9b0', 1);
            F.flare(f.x, 1, f.z, 1.6, '#ffe9b0', 0.5);
            F.spray(30, { x: f.x, y: 0.9, z: f.z, v: 2, dy: 1, c: '#ffe9b0', b: 2.4, s: 0.12, life: 0.8 });
            f.hp = 0;
            g.kill(f, a);
          } else if (t === 'T' || r >= t) {
            left--;
            f.fear = 9;
            f.path = null;
            f.act = null;
            f.alert = true;
            F.text('turned', f.x, f.rig.height, f.z, 'heal');
          } else {
            F.text(`needed ${t}`, f.x, f.rig.height, f.z, 'miss');
            if (has(ch, 'radiance')) g.damage(f, d(8), { src: a });
            g.provoke(f, a);
          }
        }
      });
      return true;
    }
    if (id === 'layhands') {
      if (!laysOn(ch)) {
        if (a === g.lead) g.warn('You must rest before you can lay on hands again');
        return false;
      }
      const t =
        at?.target?.side === 'party'
          ? at.target
          : at?.side === 'party'
            ? at
            : g.party.filter(p => !p.dead).sort((p, q) => p.hp / p.maxhp - q.hp / q.maxhp)[0];
      if (dist(a, t) > 4) {
        g.warn('You are too far away');
        return false;
      }
      ch.abilUsed.layhands = (ch.abilUsed.layhands || 0) + 1;
      g.begin(a, 'use', 0.8, 0.5, () => {
        S.heal();
        g.heal(t, ch.level * 2 + 2 + (knows(ch, 'grace') ? 6 : 0));
        g.beaded(a, t);
      });
      return true;
    }
    if (id === 'knock') {
      const t = at?.target?.foe ? at.target : g.foes.filter(f => !f.dead && dist(f, a) < 2.6).sort((p, q) => dist(p, a) - dist(q, a))[0];
      if (!t || dist(a, t) > g.reach(a, t) + 0.8) {
        if (a === g.lead) g.warn('There is no enemy within reach');
        return false;
      }
      if (!cd('knock', 9)) return false;
      a.rotT = Math.atan2(t.x - a.x, t.z - a.z);
      g.begin(a, 'thrust', 0.6, 0.45, () => {
        const r = attackRoll(a.st.thac0, a.st.hit + 2, t.ac());
        S.hit('B');
        if (!r.hit) {
          F.text('miss', t.x, t.rig.height, t.z, 'miss');
          g.provoke(t, a);
          return;
        }
        g.damage(t, d(4) + a.st.dmg, { src: a, melee: 1 });
        if (!t.dead && !t.boss && !g.svt(t, SV.DEATH, t.M.size === 'L' ? 4 : 0, 'knockdown')) {
          t.buff('prone', ROUND * 1.6);
          t.act = null;
          F.text('knocked down', t.x, t.rig.height, t.z, 'warn');
        }
        if (!t.dead && !t.boss && knows(ch, 'ram')) g.hurl(a, t);
      });
      return true;
    }
    if (id === 'sweep') {
      if (a.st.w.range) {
        g.warn('You need a melee weapon');
        return false;
      }
      const wide = knows(ch, 'whirl');
      if (!cd('sweep', wide ? ROUND * 3 : 11)) return false;
      a.unbuff('stealth');
      g.begin(a, 'swipe', 0.7, 0.46, () => {
        S.swing();
        F.ring(a.x, a.z, wide ? 2.9 : 2.1, '#c8b890', 0.3, 0.9);
        for (const f of g.foes.filter(f => !f.dead && dist(f, a) < g.reach(a, f) + (wide ? 1.5 : 0.75) && g.world.los(a, f)))
          g.strike(a, f, { chain: 1 });
      });
      a.cd = ROUND * 0.8;
      return true;
    }
    return g.talentSkill(a, id, at, cd);
  },
};
export const SKILLS = {
  stealth: {
    n: 'Hide in Shadows',
    desc: 'You move unseen until you attack or are discovered. Your first blow from hiding is a backstab, which gains +4 to hit and does at least double damage.',
    cd: 3,
  },
  turn: {
    n: 'Turn Undead',
    desc: 'You call upon your faith to drive back the undead. The weak will flee from you, and the weakest will be destroyed.',
    cd: 14,
  },
  layhands: { n: 'Lay on Hands', desc: 'You heal yourself or a companion by touch. You can do this once between rests.', cd: 0 },
  knock: {
    n: 'Knockdown',
    desc: 'You strike at +2 to hit, for 1d4 damage plus your damage bonus. The target must make a saving throw or be knocked down.',
    cd: 9,
  },
  sweep: { n: 'Sweep', desc: 'You make one attack against every enemy within reach.', cd: 11 },
  silent: {
    n: 'Move Silently',
    desc: 'You walk a little more slowly, and enemies who have not noticed you must be closer before they hear you. It lasts until you attack, are discovered or use this skill again.',
    cd: 0,
    lim: 'Use it again to stop',
  },
  locks: {
    n: 'Open Locks',
    desc: 'You walk to the nearest locked door or chest that you know of, or to the one you point at, and work on the lock.',
    cd: 0,
    lim: 'After seven wrong guesses a lock jams',
  },
  traps: {
    n: 'Find and Remove Traps',
    desc: 'You walk to the nearest marked trap and try to disarm it. If there is none, you search the floor within thirty-five feet for hidden traps.',
    cd: 5,
  },
  track: {
    n: 'Track',
    desc: 'You read the ground for signs of enemies, and learn how many are within two hundred feet, and where the nearest one is.',
    cd: 8,
  },
  challenge: {
    n: 'Challenge',
    desc: 'Every enemy within thirty feet turns on you. For eight seconds, your armour class is 3 points better.',
    cd: 18,
  },
  smoke: { n: 'Smoke Pellet', desc: 'You vanish at once, even if something is watching you. Your next attack is a backstab.', cd: 26 },
  sanctuary: {
    n: 'Sanctuary',
    desc: 'For ten seconds, allies who stand within fifteen feet of this spot have a better armour class, by 3, and heal 2 hit points a round.',
    cd: 30,
  },
  blink: { n: 'Blink', desc: 'You vanish, and appear at a place you can see, up to forty feet away.', cd: 14 },
  pin: {
    n: 'Crippling Shot',
    desc: 'You shoot or throw at the legs of one enemy. If it hits, it does its usual damage, and the enemy cannot walk for three rounds. A boss only slows down.',
    cd: ROUND * 3,
    lim: 'Ready again after three rounds',
  },
  volley: {
    n: 'Volley',
    desc: 'You shoot or throw at every enemy in a circle, and make one attack roll for each.',
    cd: ROUND * 4,
    lim: 'Ready again after four rounds',
    rad: 2.6,
  },
  smite: {
    n: 'Smite',
    desc: 'You strike one enemy beside you for 3d6+4 damage, if you hit.',
    cd: ROUND * 3,
    lim: 'Ready again after three rounds',
  },
  miracle: { n: 'Miracle', desc: 'Everybody in the party heals 15 hit points, and the fallen get up.', cd: 0 },
  light: { n: 'Pillar of Light', desc: 'Every enemy in a circle takes 5d6 damage. Your own people are spared.', cd: 0, rad: 3 },
  surge: {
    n: 'Second Breath',
    desc: 'It takes no action. You can move and act twice in this turn. In a free-flowing fight, you move and attack twice as fast for two rounds.',
    cd: ROUND * 3,
    lim: 'Ready again after three rounds',
  },
};
export const skillsOf = ch => [
  ...new Set(
    partsOf(ch.cls).flatMap(
      c =>
        ({
          fighter: ['knock', 'sweep'],
          ranger: ['knock', 'sweep', 'track'],
          paladin: ch.level >= 3 ? ['layhands', 'knock', 'turn'] : ['layhands', 'knock'],
          cleric: ['turn'],
          thief: ['stealth', 'silent', 'locks', 'traps'],
          mage: [],
        })[c],
    ),
  ),
  ...(ch.tal || []).filter(k => SKILLS[k]),
  ...(ch.talents || []).map(k => TALENTS[k]?.ab).filter(Boolean),
];
