// How a battle unfolds: who is in it, what the party knows about them, when and why the game pauses, and what came of it.
import * as THREE from 'three';
import { LORE, TRAITS, traitText, traitsOf, count, cap, list, an, plural } from './lore.js';
import { clamp, damp, dist, d20 } from './util.js';
import { inGroup } from './rules.js';
import { isA } from '../pixel/classes.js';

// The outline of someone who is behind a wall. It is drawn only where something hides them, and never over the part that can be seen.
const outline = c =>
  new THREE.MeshBasicMaterial({
    color: c,
    transparent: true,
    opacity: 0.62,
    fog: false,
    depthWrite: false,
    depthFunc: THREE.GreaterDepth,
    stencilWrite: true,
    stencilRef: 0,
    stencilFunc: THREE.EqualStencilFunc,
    stencilZPass: THREE.IncrementStencilOp,
  });
let OUT = null;
/** What a character does without being told, in free-flowing fights. The first choice in each list is what they do at the start, unless ruleOf says otherwise. */
export const RULES = {
  who: {
    n: 'Attacks',
    d: 'Whom to attack first.',
    o: {
      near: ['the nearest', 'Attacks whoever is closest.'],
      weak: ['the weakest', 'Finishes off the enemy with the fewest hit points.'],
      strong: ['the strongest', 'Goes for the most dangerous enemy.'],
      mine: ['your target', 'Attacks whoever the character you command is attacking.'],
    },
  },
  where: {
    n: 'Position',
    d: 'Where to stand.',
    o: {
      go: ['goes to the enemy', 'Walks up to an enemy, or close enough to shoot.'],
      near: ['stays near you', 'Fights only those enemies who come close to the character you command.'],
      back: ['keeps back', 'Uses a missile weapon if there is one, and moves away from enemies who come close.'],
      stay: ['stays put', 'Does not move without an order, and strikes only at enemies within reach.'],
    },
  },
  magic: {
    n: 'Spells',
    d: 'How freely to use memorised spells.',
    o: {
      free: ['whenever useful', 'Casts a spell whenever it would help.'],
      save: ['in hard fights', 'Saves spells for bosses, strong enemies and groups of four or more. Healing is always allowed.'],
      cant: ['cantrips only', 'Never uses up a memorised spell.'],
    },
  },
  drink: {
    n: 'Potions',
    d: 'When to drink a healing potion from the shared pack.',
    o: {
      0: ['never', 'Drinks only when you say so.'],
      25: ['below a quarter', 'Drinks when fewer than a quarter of the hit points are left.'],
      50: ['below half', 'Drinks when fewer than half of the hit points are left.'],
    },
  },
};
const GAP = 2.5; // Seconds of fighting that must pass before the game pauses by itself again, unless somebody is badly hurt.

export const Battle = {
  // ---- what the party knows ----
  know(mk) {
    return (this.lore[mk] ||= { seen: 0, name: LORE[mk]?.see ? 0 : 1, kills: 0, t: {} });
  },
  /** The name shown for an enemy: what it is, or only what it looks like until someone recognises it. */
  nameOf(f) {
    if (!f.M || f.boss || f.name !== f.M.n) return f.name;
    return this.know(f.mk).name ? f.M.n : LORE[f.mk].see;
  },
  /** Records something the party has just seen a creature do. */
  discover(f, k) {
    if (!f?.M || !TRAITS[k]) return;
    const K = this.know(f.mk);
    if (K.t[k]) return;
    K.t[k] = 1;
    const said = traitText(k, this.px);
    if (this.world?.sees(f.x, f.z))
      this.log(
        `You have learned something about ${f.boss ? this.nameOf(f) : plural(this.nameOf(f), f.mk)}: ${
          f.boss
            ? said
                .replace(/^Its\b/, 'His')
                .replace(/^It\b/, 'He')
                .replace(/\bit\b/g, 'him')
            : said
        }`,
        'lore',
      );
    this.ui.dirty = true;
  },
  /** On first meeting something strange, whoever is most likely to know makes an ability check to recognise it. */
  recognise(f) {
    const K = this.know(f.mk);
    if (!K.seen) {
      K.seen = 1;
      if (f.M.rank && K.name) K.t.rank = 1;
    }
    if (K.name || K.tried === this.fight) return;
    Object.defineProperty(K, 'tried', { value: this.fight, enumerable: false, configurable: true, writable: true });
    const ab = f.M.rank ? 'wis' : 'int',
      fit = { wis: ['cleric', 'paladin'], int: ['mage', 'ranger'] }[ab],
      v = p => p.ch.ab[ab] + (isA(p.ch, ...fit) ? 2 : 0),
      a = this.party.filter(p => p.up).sort((p, q) => v(q) - v(p))[0];
    if (!a) return;
    const see = LORE[f.mk].see,
      r = d20(),
      word = ab === 'wis' ? 'Wisdom' : 'Intelligence';
    if (r <= v(a)) {
      K.name = 1;
      for (const t of traitsOf(f.mk, this.px)) K.t[t] = 1;
      this.log(`${a.name} recognises the ${see}. It is ${an(f.M.n)}|${word} check: rolled ${r}, needed ${v(a)} or less`, 'lore');
      this.fight.told = `${a.name} knows what this is: ${an(f.M.n)}.`;
    } else {
      this.log(`Nobody in the party knows what the ${see} is|${a.name}'s ${word} check: rolled ${r}, needed ${v(a)} or less`, 'lore');
      this.fight.told ||= 'Nobody in the party has seen anything like this before.';
    }
  },
  /** Each creature killed teaches the party a little more about its kind. */
  study(f) {
    const K = this.know(f.mk);
    K.seen = 1;
    K.kills++;
    const P = plural(f.M.n, f.mk);
    if (f.boss) return;
    if (!K.name) {
      K.name = 1;
      this.log(`Now that one is dead, you can see that it was ${an(f.M.n)}`, 'lore');
    }
    if (K.kills === 1) this.log(`You now know how much punishment ${P} can take`, 'lore');
    if (K.kills === 3) this.log(`You now know the armour class and fighting skill of ${P}`, 'lore');
  },

  // ---- the course of a fight ----
  openFight() {
    for (const a of this.party) if (a.cid && !a.order && this.stance(a) === 'wait') a.path = a.hunt = null; // whoever waits for orders stops at once
    if (this.fight) return;
    this.fight = {
      t: this.time,
      foes: [],
      n: {},
      dead: [],
      xp: 0,
      hp: new Map(this.party.map(p => [p, Math.max(0, p.hp)])),
      first: this.struck && this.time - this.struck.t < 2 ? this.struck.a : null,
      door: this.doorBy && this.time - this.doorBy.t < 3 ? this.doorBy.a : null,
      side: this.drill ? 'party' : this.whoFirst(),
    };
    this.resumedT = -99;
    this.tally = {};
    for (const p of this.party) if (p.order?.loot) this.cancelOrder(p);
  },
  /** Adds enemies that have come into view. Returns the new ones. */
  enroll() {
    const F = this.fight;
    if (!F) return [];
    const add = this.foes.filter(
      f => !f.dead && f.alert && !F.foes.includes(f) && this.world.sees(f.x, f.z) && this.party.some(p => p.up && dist(p, f) < 15),
    );
    for (const f of add) {
      this.recognise(f);
      if (f.champ) this.meet(f);
      if (this.oil(p => Math.hypot(p.x - f.x, p.z - f.z) < 4).length)
        this.hint(
          'oil',
          'There is a barrel of lamp oil near an enemy. It has red hoops. Click it to set it alight. The explosion hurts everybody close to it, including your own party.',
        );
      const k = f.mk + f.name,
        G = (F.n[k] ||= { c: 0 });
      f.num = ++G.c;
      f.grp = G;
      F.foes.push(f);
    }
    if (add.length) this.ui.dirty = true;
    return add;
  },
  /** Enemies in words: "two Giant Rats and a Skeleton". */
  foeWords(L) {
    const M = new Map();
    for (const f of L) {
      const n = this.nameOf(f),
        e = M.get(n) || { n: 0, f };
      e.n++;
      M.set(n, e);
    }
    return list([...M].map(([n, e]) => (e.f.boss || e.f.name !== e.f.M.n ? n : e.n > 1 ? `${count(e.n)} ${plural(n, e.f.mk)}` : an(n))));
  },
  /** Why this fight has started, in one sentence. */
  cause(L) {
    const F = this.fight,
      sex = L.length > 1 ? 0 : { prior: 'He', corvane: 'He', founder: 'He', gnollchief: 'She' }[L[0]?.mk],
      it = L.length > 1 ? 'them' : sex === 'He' ? 'him' : sex === 'She' ? 'her' : 'it',
      t = L.find(f => f.target)?.target;
    if (F.first) return `${F.first.name} struck the first blow.`;
    if (F.door)
      return F.door.side === 'party'
        ? `${F.door.name} opened the door on ${it}.`
        : `${L.length > 1 ? 'They have' : (sex || 'It') + ' has'} come through the door.`;
    return `${L.length > 1 ? 'They have' : (sex || 'It') + ' has'} noticed ${t ? t.name : 'the party'}.`;
  },
  note(t, n, src) {
    const T = this.tally;
    if (!T || !this.fight) return;
    if (t.side === 'party') {
      const e = (T.lost ||= new Map());
      e.set(t, (e.get(t) || 0) + n);
    } else if (src?.side === 'party') {
      const e = (T.did ||= new Map());
      e.set(src, (e.get(src) || 0) + n);
    }
  },
  /** What has happened since the player last gave orders. */
  recap() {
    const T = this.tally || {},
      L = [],
      hp = n => (n === 1 ? '1 hit point' : `${n} hit points`);
    if (T.dead?.length) L.push(`${cap(list(T.dead))} ${T.dead.length > 1 ? 'are' : 'is'} dead.`);
    if (T.did) L.push(`${list([...T.did].map(([a, n], i) => `${a.name} did ${n}${i ? '' : ' damage'}`))}.`);
    if (T.lost) L.push(`${list([...T.lost].map(([a, n], i) => `${a.name} lost ${i ? n : hp(n)}`))}.`);
    return L.join(' ');
  },
  /** What a party earns on top by going on without resting, as a part of the experience for each enemy: more with every fight, and nothing again after a night's sleep. */
  unrested() {
    return Math.min(5, this.flags.streak || 0) * 0.05;
  },
  goOn() {
    if (this.drill) return; // Nothing of the practice fight is kept.
    const was = this.unrested();
    this.flags.streak = Math.min(5, (this.flags.streak || 0) + 1);
    const n = Math.round(this.unrested() * 100);
    if (this.unrested() > was) this.log(`Until the party rests, enemies are worth ${n}% more experience`, 'xp');
    this.hint(
      'streak',
      'Every fight that the party wins without resting makes the next enemies worth 5% more experience, up to 25%. Making camp or sleeping at the inn takes this bonus away.',
    );
  },
  closeFight() {
    const F = this.fight;
    if (!F) return;
    this.fight = null;
    for (const p of this.party) {
      if (F.dead.length) p.ch.fresh = [];
    }
    this.pan = null;
    for (const p of this.party) {
      p.queue = [];
      p.due = 0;
    }
    this.aim = null;
    this.ui.dirty = true;
    if (!F.dead.length || this.over) return;
    for (const p of this.party)
      if (p.up && p.ch.hired) {
        p.ch.fights = (p.ch.fights || 0) + 1;
        this.confide(p);
      }
    const lost = [...F.hp].map(([p, h]) => [p, Math.round(h - Math.max(0, p.hp))]).filter(([p, n]) => n > 0 && this.party.includes(p)),
      tail = lost.length
        ? `${list(lost.map(([p, n], i) => `${p.name} lost ${n}${i ? '' : n === 1 ? ' hit point' : ' hit points'}`))}.`
        : 'Nobody was hurt.';
    const s = `${cap(F.dead.length === 1 ? F.dead[0] : F.words || `${count(F.dead.length)} enemies`)} ${F.dead.length > 1 ? 'are' : 'is'} dead.`;
    this.log(`The fight is over. ${s} ${tail}`, 'after');
    if (this.party.some(p => !p.dead && p.hp < p.maxhp / 2))
      this.hint(
        'camp',
        'Somebody is badly hurt. A healing potion helps at once. Making camp heals wounds and brings back the spells that were used: click the tent at the lower right, when no enemies are near.',
      );
    this.goOn();
    this.ui.after(`${s} ${tail}`, F.xp);
  },
  fell(t, xp) {
    const F = this.fight,
      n = t.many ? t.shown : this.nameOf(t),
      art = t.many || t.boss || t.name !== t.M.n ? n : 'the ' + n;
    (this.tally ||= {}).dead = [...(this.tally.dead || []), art];
    t.deadAt = this.time;
    if (F) {
      F.dead.push(art);
      F.xp += xp;
      (F.gone ||= []).push(t);
    }
    this.study(t);
    if (F) F.words = this.foeWords(F.gone);
  },

  // ---- pausing, always with a reason ----
  watch() {
    const F = this.fight,
      A = this.opt.auto;
    if (F && this.inFight) {
      const add = this.enroll(),
        see = this.threat();
      if (!F.begun && !see && this.tally?.lost && this.mode === 'turns') this.startTurns(); // somebody is shooting from out of sight
      if (!F.begun && see) {
        F.wait = (F.wait || 0) + 1;
        if (F.wait > (this.mode === 'turns' ? 0 : 2)) {
          F.begun = 1;
          this.sooty();
          if (this.mode !== 'turns') for (const p of this.party) if (p.up) this.firstLight(p);
          this.comesDue();
          this.doorDue(F);
          const L = F.foes.filter(f => !f.dead);
          for (const p of this.party) if (p.buffs.quiet && L.some(f => this.world.los(f, p))) p.unbuff('quiet');
          /* there is nobody left to creep up on, and it slows the walk */ this.log(
            `${cap(this.foeWords(L))} ${L.length > 1 ? 'attack' : 'attacks'}. ${this.cause(L)}`,
            'fight',
          );
          if (this.wantPause && A.fight)
            this.autoPause(
              `${cap(this.foeWords(L))} ${L.length > 1 ? 'attack' : 'attacks'}`,
              [this.cause(L), F.told].filter(Boolean).join(' '),
            );
          this.wantPause = false;
          if (this.mode === 'turns') {
            this.ui.toast(
              `${cap(this.foeWords(L))} ${L.length > 1 ? 'attack' : 'attacks'}`,
              [this.cause(L), F.told].filter(Boolean).join(' '),
            );
            this.startTurns();
          }
        }
      } else if (F.begun) {
        if (add.length) F.late = [...(F.late || []), ...add];
        const L = (F.late || []).filter(f => !f.dead);
        if (L.length && this.time - this.resumedT > GAP) {
          F.late = null;
          const s = `${cap(this.foeWords(L))} ${L.length > 1 ? 'join' : 'joins'} the fight`;
          this.log(s, 'fight');
          if (A.fight) this.autoPause(s);
        }
      }
      if (A.done && this.time - this.resumedT > GAP) {
        const a = this.party.find(p => p.due && this.idle(p));
        if (a) {
          a.due = 0;
          if (this.autoPause(`${a.name} is waiting for an order`)) this.select(a);
        }
      }
    }
    for (const p of this.party) {
      const f = p.hp / p.maxhp;
      if (p.dead || f > 0.5) p.lowSeen = 0;
      else if ((f < 0.35 || p.down) && !p.lowSeen) {
        p.lowSeen = 1;
        if (this.inFight && A.hurt && this.threat())
          this.autoPause(
            p.down ? `${p.name} has fallen` : `${p.name} is badly hurt`,
            p.down ? 'Send somebody to help them up, or win the fight.' : `${Math.ceil(p.hp)} of ${p.maxhp} hit points are left.`,
          );
      }
    }
  },
  /** Someone who has been told to wait for orders and has nothing to do: no order, and no enemy close enough to strike. */
  idle(a) {
    return (
      a.up &&
      !a.order &&
      !a.pend &&
      !a.act &&
      !a.queue?.length &&
      !a.immobile &&
      this.stance(a) === 'wait' &&
      this.threat() &&
      !this.foes.some(f => !f.dead && f.alert && dist(a, f) < (a.st.w.range || this.reach(a, f)) && this.world.los(a, f))
    );
  },
  /** Whether a character fights freely or holds still until told what to do. The hero waits unless told otherwise. */
  stance(a) {
    return a.ch.stance || (a.cid || (this.mode === 'free' && a !== this.lead) ? 'free' : 'wait');
  },
  setStance(a, s) {
    a.ch.stance = s;
    if (s === 'wait' && !a.order) a.path = null;
    this.ui.dirty = true;
  },
  /** What a character has been told to do when nobody is commanding them. */
  ruleOf(a, k) {
    if (k === 'where' && this.stance(a) === 'wait' && !this.turns) return 'stay';
    return (
      a.ch.rules?.[k] ??
      (k === 'where' ? (isA(a.ch, 'mage') && !inGroup(a.ch, 'warrior') ? 'back' : 'go') : { who: 'near', magic: 'free', drink: '0' }[k])
    );
  },
  setRule(a, k, v) {
    if (k === 'where') this.setStance(a, v === 'stay' ? 'wait' : 'free');
    if (v !== 'stay') a.ch.rules = { ...a.ch.rules, [k]: v };
    this.ui.dirty = true;
  },
  /** What a character is about to do, for the portrait. */
  planText(a) {
    if (a.dead || a.down) return a.dead ? '' : 'Fallen';
    const o = this.orderText(a),
      n = a.queue?.length;
    if (o)
      return (
        o + (n ? `, then ${n > 1 ? `${n} more orders` : this.orderText({ order: a.queue[0] }).replace(/^./, c => c.toLowerCase())}` : '')
      );
    if (!this.fight) return '';
    if (this.turns) return this.turns.cur === a ? 'Acting now' : '';
    if (this.mode === 'free' && !this.paused) {
      const t = a.target && !a.target.dead ? a.target : null;
      return t ? `Fighting ${t.shown}` : cap(RULES.where.o[this.ruleOf(a, 'where')][0]);
    }
    if (this.stance(a) === 'wait' || (a === this.lead && !a.cid && this.stance(a) !== 'free')) return 'Waiting for your order';
    const t = a.target && !a.target.dead ? a.target : null;
    return t ? `Fighting ${t.shown}` : 'Fights freely';
  },
  /** The chance of an attack hitting, once the party knows the enemy's armour class. */
  hitChance(a, t) {
    if (t.boss || this.know(t.mk).kills < 3) return null;
    const n = clamp(a.st.thac0 - t.ac() - a.st.hit, 2, 20);
    return { need: n, pct: (21 - n) * 5 };
  },

  // ---- the view ----
  /** Moves the view while the player drags it or uses the walking keys in a pause. */
  panned(h, rdt) {
    const F = this.fight;
    if (this.paused && !this.modal && this.playing) {
      const { dx, dy } = this.way();
      if (dx || dy) {
        const P = (this.pan ||= { x: 0, z: 0 }),
          s = 11 * rdt * 0.7071;
        P.x = clamp(P.x + (dx - dy) * s, -14, 14);
        P.z = clamp(P.z + (-dx - dy) * s, -14, 14);
      }
      if (this.pan) this.pan.at = null;
    } else if (this.pan) {
      /* a view moved with Space stays until the character in it moves or changes */ const P = this.pan;
      if (this.modal) this.pan = null;
      else if (this.space) P.at = { h, F, x: h.x, z: h.z };
      else if (!P.at || P.at.h !== h || P.at.F !== F || Math.hypot(h.x - P.at.x, h.z - P.at.z) > 0.3) this.pan = null;
    }
  },
  /** The same without motion: the camera stays with the character in command, as near as the player has set it. If it has to go elsewhere, it is there at once. */
  steady(h, rdt) {
    let { x, z } = this.camping ? { x: this.camping.x + 1.5, z: this.camping.z + 1.5 } : h;
    this.panned(h, rdt);
    if (this.pan && !this.camping) {
      x += this.pan.x;
      z += this.pan.z;
    }
    const far = Math.hypot(x - this.focus.x, z - this.focus.z) > 1.5,
      k = far ? 1e3 : 12;
    this.focus.x = damp(this.focus.x, x, k, rdt || 1);
    this.focus.z = damp(this.focus.z, z, k, rdt || 1);
    return this.camping ? 11 : this.zoom;
  },
  /** Where the camera should look, and from how far, so that everyone in the fight is on screen. */
  frame(h, rdt) {
    if (this.still) return this.steady(h, rdt);
    const C0 = this.turns?.cur;
    if (C0 && !C0.dead && this.world.sees(C0.x, C0.z)) h = C0;
    let x = h.x,
      z = h.z,
      zoom = this.zoom;
    const F = this.fight;
    if (this.camping) {
      const C = this.camping;
      this.focus.x = damp(this.focus.x, C.x + 1.5, 5, rdt);
      this.focus.z = damp(this.focus.z, C.z + 1.5, 5, rdt);
      return 11;
    }
    if (this.intro) {
      const a = this.intro.a,
        k = 4.5;
      this.focus.x = damp(this.focus.x, a.x, k, rdt);
      this.focus.z = damp(this.focus.z, a.z, k, rdt);
      return 9 + (a.rig.height - 1.8) * 3;
    }
    if (F && this.inFight) {
      const L = [
          ...this.party.filter(p => p.up && dist(p, h) < 11),
          ...F.foes.filter(f => !f.dead && dist(f, h) < 13 && this.world.sees(f.x, f.z)),
        ],
        X = L.map(a => a.x),
        Z = L.map(a => a.z);
      if (L.length) {
        const x0 = Math.min(...X, h.x),
          x1 = Math.max(...X, h.x),
          z0 = Math.min(...Z, h.z),
          z1 = Math.max(...Z, h.z);
        let dx = (x0 + x1) / 2 - h.x,
          dz = (z0 + z1) / 2 - h.z;
        const l = Math.hypot(dx, dz),
          k = l > 5.5 ? 5.5 / l : 1;
        x += dx * k;
        z += dz * k;
        if (!F.scrolled) zoom = Math.max(zoom, Math.min(23, Math.hypot(x1 - x0, z1 - z0) * 1.35 + 9));
      }
    }
    this.panned(h, rdt);
    if (F && this.paused) {
      x -= 0.7;
      z -= 0.7;
    }
    if (this.pan) {
      x += this.pan.x;
      z += this.pan.z;
    }
    const sp = F ? 4.5 : 8;
    this.focus.x = damp(this.focus.x, x, sp, rdt);
    this.focus.z = damp(this.focus.z, z, sp, rdt);
    return zoom;
  },
  /** Everyone in a fight can be seen through walls and furniture as a plain coloured shape. */
  outlines() {
    const F = this.fight;
    OUT ||= { foe: outline('#e2452b'), party: outline('#c9a468') };
    for (const a of [...this.party, ...this.foes]) {
      const on = !!F && !a.dead && (a.side === 'party' || F.foes.includes(a)) && a.op > 0.3 && this.world.sees(a.x, a.z),
        src = a.rig.mesh;
      if (a.out && (!on || a.out.src !== src)) {
        a.out.parent?.remove(a.out);
        a.out = null;
        src.renderOrder = 0;
        a.rig.mat.stencilWrite = false;
      }
      if (!on || a.out || !src?.isSkinnedMesh) continue;
      const m = (a.out = new THREE.SkinnedMesh(src.geometry, a.foe ? OUT.foe : OUT.party));
      m.src = src;
      m.bind(src.skeleton, src.bindMatrix);
      m.frustumCulled = false;
      m.renderOrder = 4;
      a.rig.group.add(m);
      src.renderOrder = 1;
      Object.assign(a.rig.mat, { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp });
    }
  },
  /** A soft gold ring beneath everything that can be picked up, once the fighting is over. */
  lootRings() {
    const L = this.fight || this.modal || !this.playing ? [] : this.items.filter(i => this.world.sees(i.x, i.z)),
      P = (this.goldRings ||= []);
    while (P.length < L.length) {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.88, 1, 32).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: '#f0c566', transparent: true, depthWrite: false }),
      );
      this.scene.add(m);
      P.push(m);
    }
    const w = this.still ? 0.7 : 0.5 + 0.5 * Math.sin(performance.now() / 380);
    P.forEach((m, k) => {
      const i = L[k];
      m.visible = !!i;
      if (!i) return;
      const on = i === this.hover;
      m.position.set(i.x, this.world.floorY(i.x, i.z) + 0.03, i.z);
      m.scale.setScalar(on ? 0.42 : 0.28 + w * 0.04);
      m.material.opacity = on ? 1 : 0.3 + w * 0.35;
    });
  },
  /** A ring on the floor beneath every enemy in the fight. The brightest is the selected character's target. */
  rings() {
    const F = this.fight,
      L = F && !this.modal ? F.foes.filter(f => !f.dead && this.world.sees(f.x, f.z)) : [],
      P = (this.foeRings ||= []),
      h = this.lead,
      tg = h?.order?.t || h?.order?.at?.target || h?.target;
    while (P.length < L.length) {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: '#d8432c', transparent: true, depthWrite: false }),
      );
      this.scene.add(m);
      P.push(m);
    }
    P.forEach((m, i) => {
      const f = L[i];
      m.visible = !!f;
      if (!f) return;
      const on = f === this.hover || f === tg;
      m.position.set(f.x, this.world.floorY(f.x, f.z) + 0.035, f.z);
      m.scale.setScalar(f.r + 0.2 + (f === this.hover ? 0.06 : 0));
      m.material.color.set(on ? '#ff7a4a' : '#c4351f');
      m.material.opacity = on ? 1 : this.paused ? 0.85 : 0.5;
    });
  },
};
