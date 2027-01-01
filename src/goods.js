// Things: what lies on the floor, what the party carries and wears, and what is bought and sold.
import * as THREE from 'three';
import { rnd, roll, d, dist } from './util.js';
import { LEVELS, SPELLS } from './data.js';
import { mk, named, potion, scroll, genItem, enchant, BASES, HEALS, POTIONS, displayName, isForged, isMagic, sellPrice } from './items.js';
import { itemName, an } from './lore.js';
import { putOn, canUse, learnPct, reaction, slotsOf } from './rules.js';
import { isA } from '../pixel/classes.js';
import { S } from './audio.js';
import { Builder, mat, box, sph, cyl, loft, weaponParts } from './models.js';

/** What a shop has had since a version of its list. An older list is made again. */
const SINCE = { sage: 2, temple: 3 };
export const Goods = {
  // ---- treasure ----
  dropAt(item, x, z, gold, exact) {
    const p = exact ? { x, z } : this.freeNear(x + rnd.f(-0.5, 0.5), z + rnd.f(-0.5, 0.5)) || { x, z };
    Object.assign(p, this.offLid(p.x, p.z));
    const b = new Builder();
    let c = null;
    if (gold) {
      for (let i = 0; i < Math.min(16, 4 + gold / 12); i++)
        b.add(
          cyl(1, 1, 9),
          mat(rnd.f(-0.13, 0.13), 0.012 + i * 0.004, rnd.f(-0.13, 0.13), rnd.f(-0.3, 0.3), 0, rnd.f(-0.3, 0.3), 0.032, 0.009, 0.032),
          '#d8a83a',
          [1, 0.3, 0.12, 0],
        );
    } else {
      const B = BASES[item.base];
      if (B.t === 'weapon') weaponParts(b, item.base, mat(-0.25, 0.05, 0, 0, 0.5, -1.5), 0, { plus: item.plus, glow: item.glow });
      else if (B.t === 'potion') {
        const q = POTIONS[item.sub].color;
        b.add(
          loft(
            [
              [0, 0.06, 0.06],
              [0.05, 0.085, 0.085],
              [0.11, 0.075, 0.075],
              [0.15, 0.03, 0.03],
              [0.21, 0.028, 0.028],
              [0.22, 0.036, 0.036],
            ],
            12,
          ),
          mat(),
          q,
          [0, 0.12, 0.7, 0],
        );
        b.add(cyl(1, 1, 7), mat(0, 0.235, 0, 0, 0, 0, 0.024, 0.04, 0.024), '#6a4a2c', [0, 0.9, 0, 0]);
      } else if (B.t === 'scroll' || item.look === 'letter') {
        b.add(cyl(1, 1, 9), mat(0, 0.05, 0, 0, 0.5, 1.57, 0.042, 0.32, 0.042), '#cdbb8c', [0, 0.85, 0.16, 4]);
        b.add(cyl(1, 1, 9), mat(0, 0.05, 0, 0, 0.5, 1.57, 0.046, 0.045, 0.046), '#7a2620', [0, 0.6, 0, 0]);
      } else if (B.t === 'gem') b.add(sph(5, 3), mat(0, 0.06, 0, 0, 0, 0, 0.06), '#b04a6a', [0.1, 0.08, 0.7, 0]);
      else if (['ring', 'amulet'].includes(B.t) || item.look === 'ring' || item.look === 'key')
        b.add(
          loft(
            [
              [0, 0.07, 0.07],
              [0.025, 0.07, 0.07],
            ],
            14,
            false,
          ),
          mat(),
          '#d8b04a',
          [1, 0.2, 0.5, 0],
        );
      else if (B.t === 'armor')
        b.add(
          loft(
            [
              [0, 0.24, 0.17],
              [0.1, 0.26, 0.19],
              [0.2, 0.2, 0.14],
              [0.24, 0.1, 0.08],
            ],
            12,
          ),
          mat(0, 0, 0, 0, 0.5, 0),
          B.metal ? '#9a9fa8' : '#5b3d26',
          [B.metal ? 1 : 0, 0.4, 0, B.metal ? 1 : 0],
        );
      else if (B.t === 'shield') b.add(cyl(1, 1, 14), mat(0, 0.04, 0, 0.1, 0, 0, 0.25, 0.04, 0.3), '#6a3a2c', [0.2, 0.5, 0, 2]);
      else if (B.t === 'helm')
        b.add(
          loft(
            [
              [0, 0.11, 0.12],
              [0.09, 0.11, 0.12],
              [0.16, 0.07, 0.08],
              [0.19, 0.01, 0.01],
            ],
            12,
          ),
          mat(),
          B.metal ? '#a9aeb6' : '#4a3220',
          [B.metal ? 1 : 0, 0.35, 0, 0],
        );
      else b.add(box(), mat(0, 0.06, 0, 0, 0.5, 0, 0.28, 0.1, 0.2), '#6a4a2e', [0, 0.7, 0, 0]);
      if (isMagic(item) || item.quest) c = item.uniq || item.quest ? '#ffb84a' : '#7fa8ff';
    }
    const mesh = new THREE.Mesh(b.geometry(), this.fx.pmat);
    mesh.castShadow = true;
    mesh.position.set(p.x, 0.02, p.z);
    this.scene.add(mesh);
    this.items.push({ item, gold, x: p.x, z: p.z, mesh, glow: c, t: 0 });
    if (!exact) (gold ? S.gold : item && isMagic(item) ? S.magic : S.pick)();
  },
  /** What lies on the floor nearby for the party to take, nearest first. Things the player has put down are left out. */
  loot() {
    const h = this.lead,
      L = this.items.filter(i => !i.item?.left && dist(i, h) < 12 && this.world.sees(i.x, i.z)),
      out = [];
    let p = h;
    while (L.length) {
      const [i] = L.splice(
        L.reduce((b, q, k) => (dist(q, p) < dist(L[b], p) ? k : b), 0),
        1,
      );
      out.push(i);
      p = i;
    }
    return out;
  },
  /** Sends the selected character to pick up everything nearby. */
  collect() {
    const h = this.lead;
    if (!h?.up || this.paused) return;
    if (this.inFight) return this.warn('Finish the fight first');
    const L = this.loot();
    if (!L.length) return this.warn('There is nothing to pick up here');
    S.click();
    const os = L.map(i => ({
      k: 'use',
      loot: 1,
      o: {
        x: i.x,
        z: i.z,
        range: 1.15,
        verb: 'Pick up',
        act: () => {
          if (!this.items.includes(i)) return;
          this.take(i);
          if (this.items.includes(i)) h.queue = [];
        },
      },
    }));
    this.give(h, os[0]);
    h.queue = os.slice(1);
  },
  scatter(x, z, gold, items, q = 0) {
    if (gold) this.dropAt(null, x, z, gold);
    for (let i = 0; i < items; i++) this.dropAt(genItem(LEVELS[this.levelId].depth || 1, q, SPELLS, this.found), x, z);
  },
  chestLoot(p) {
    const D = LEVELS[this.levelId].depth,
      q = p.q;
    const n = (roll('3d6') * (4 + D * 3) * (1 + q * 0.5)) | 0,
      was = new Set(this.items);
    this.scatter(p.x, p.z + 1, p.broken ? Math.ceil(n / 2) : n, q === 2 ? 2 : 1 + (rnd.chance(0.35) ? 1 : 0), q);
    // Somebody has broken the lid, and every bottle under it.
    if (p.broken)
      for (const i of this.items.filter(i => !was.has(i) && i.item?.base === 'potion')) {
        this.scene.remove(i.mesh);
        i.mesh.geometry.dispose();
        this.items.splice(this.items.indexOf(i), 1);
      }
  },
  dropLoot(t) {
    if (t.champ || t.risen) return;
    const D = LEVELS[this.levelId].depth;
    if (t.drop) {
      const n = named(t.drop);
      this.dropAt(n, t.x, t.z);
    }
    if (t.loot2) {
      this.scatter(t.x, t.z, roll('4d6') * 6 * D, 2, 1);
      return;
    }
    if (t.M.boss) {
      this.scatter(t.x, t.z, roll('6d6') * 6 * D, t.mk === 'prior' ? 3 : 4, 2);
      return;
    }
    if (t.mk === 'gnollchief') {
      this.scatter(t.x, t.z, 200, 1, 2);
      return;
    }
    if (['quad', 'spider'].includes(t.M.model.kind)) return;
    if (rnd.chance(0.34)) this.dropAt(null, t.x, t.z, Math.ceil(roll('2d6') * (1 + D * 0.8)));
    if (rnd.chance(0.09 + Math.min(0.1, t.M.xp / 8000))) this.dropAt(genItem(D, 0, SPELLS, this.found), t.x, t.z);
    else if (rnd.chance(0.05)) this.dropAt(potion('heal'), t.x, t.z);
  },
  take(i) {
    if (!this.items.includes(i)) return;
    if (i.gold) {
      this.gold(i.gold);
      this.log(`You pick up ${i.gold} gold`, 'loot');
      this.fx.text(`${i.gold} gp`, i.x, 0.7, i.z, 'gold');
    } else {
      if (!this.addItem(i.item)) return;
      if (i.item.quest) this.onQuestItem(i.item.key);
    }
    this.items.splice(this.items.indexOf(i), 1);
    this.scene.remove(i.mesh);
    i.mesh.geometry.dispose();
  },
  addItem(it) {
    const B = BASES[it.base];
    delete it.left;
    if (B.stack) {
      const s = this.pack.find(p => p.base === it.base && p.name === it.name);
      if (s) {
        s.qty += it.qty;
        this.log(`You pick up ${itemName(it, B.t === 'gem' ? it.name + ' gem' : it.name)}`, 'loot');
        S.pick();
        this.ui.dirty = true;
        return true;
      }
    }
    if (this.pack.length >= 48 && !it.quest) {
      this.warn('Your packs are full');
      return false;
    }
    this.pack.push(it);
    S.pick();
    this.log(`You pick up ${itemName(it, B.t === 'gem' ? it.name + ' gem' : displayName(it), B.t === 'weapon')}`, 'loot');
    if (!it.known && !this.appraise(it))
      this.hint(
        'ident',
        'Some items must be identified before you can see what they do. Somebody with enough lore will recognise them. Otherwise, read a Scroll of Identify, or take them to Miss CJ in Vessen.',
      );
    this.ui.dirty = true;
    return true;
  },
  hasItem(k) {
    return this.pack.some(i => i.key === k);
  },
  takeQuest(k) {
    this.pack = this.pack.filter(i => i.key !== k);
    this.ui.dirty = true;
  },
  onQuestItem(k) {
    if (k === 'ringq') this.quest('tam', 2);
    if (k === 'belliron') this.quest('iron', 2);
    if (k === 'aldouskey') this.quest('main', 3);
    if (k.startsWith('letter')) {
      this.ui.read(named(k).name, named(k).desc);
      this.quest('ysolde', 1);
      if (k !== 'letter1') this.note_('name');
    }
  },
  // ---- items in use ----
  quaff(h = this.lead) {
    const need = h.maxhp - h.hp,
      o = ['heal', 'xheal'];
    if (need > 14) o.reverse();
    for (const k of o) if (this.pack.some(i => i.sub === k && i.base === 'potion')) return this.usePotion(k, h);
    this.warn('You have no healing potions left');
  },
  usePotion(k, a = this.lead) {
    const it = this.pack.find(i => i.base === 'potion' && i.sub === k);
    if (!it || !a.up || !this.mayDrink(a)) return false;
    if (this.turns) this.turns.drank = 1;
    if (--it.qty <= 0) this.pack.splice(this.pack.indexOf(it), 1);
    S.drink();
    if (k === 'heal') this.heal(a, roll(this.px ? HEALS : '2d4+2'));
    if (k === 'xheal') this.heal(a, roll('6d4+6'));
    if (k === 'giant') a.buff('giant', 120);
    if (k === 'speed') a.buff('haste', 30);
    if (k === 'invis') a.buff('invis', 60);
    if (k === 'fire') a.buff('fireres', 120);
    if (k === 'oil') a.buff('oiled', 120);
    if (k === 'antidote') for (const b of ['poison', 'held', 'weak', 'slow']) a.unbuff(b);
    this.log(k === 'oil' ? `${a.name} rubs burning oil on a weapon` : `${a.name} drinks ${an(it.name)}`, 'good');
    this.ui.dirty = true;
    return true;
  },
  useItem(it, a) {
    const B = BASES[it.base];
    if (B.t === 'potion') return this.usePotion(it.sub, a);
    if (B.t === 'quest') {
      this.ui.read(it.name, it.desc);
      return;
    }
    if (B.t !== 'scroll') return;
    const use = () => {
      if (--it.qty <= 0) this.pack.splice(this.pack.indexOf(it), 1);
      this.ui.dirty = true;
    };
    if (it.sub === 'identify') {
      this.ui.identify(i => {
        i.known = true;
        use();
        S.magic();
        this.log(`The item is identified as ${i.name}`, 'good');
        this.refreshAll();
      });
      return;
    }
    if (it.sub === 'recall') {
      if (this.inFight) {
        this.warn('You cannot do that in the middle of a fight');
        return;
      }
      if (this.levelId === 'town') {
        this.warn('You are already in Vessen');
        return;
      }
      use();
      this.flags.recall = { id: this.levelId, x: this.hero.x, z: this.hero.z };
      this.ui.closeAll();
      S.magic();
      this.travel('town', 'lantern');
      return;
    }
    const s = SPELLS[it.sub];
    if (!isA(a.ch, s.cls) && !(isA(a.ch, 'thief') && a.ch.level >= 5)) {
      this.warn(`${a.name} cannot read ${s.cls} scrolls`);
      return;
    }
    this.ui.closeAll();
    if (
      this.cast(
        a,
        it.sub,
        s.target === 'enemy'
          ? {
              target: this.foes.filter(f => !f.dead && this.world.sees(f.x, f.z)).sort((p, q) => dist(p, a) - dist(q, a))[0],
              x: a.x,
              z: a.z,
            }
          : (() => {
              const f = this.foes.filter(f => !f.dead && this.world.sees(f.x, f.z)).sort((p, q) => dist(p, a) - dist(q, a))[0];
              return f && s.target !== 'self' && s.target !== 'ally' ? { x: f.x, z: f.z } : { x: a.x, z: a.z };
            })(),
        true,
      )
    )
      use();
  },
  learn(it, a) {
    const s = SPELLS[it.sub],
      c = a.ch;
    if (!isA(c, 'mage') || s.cls !== 'mage') return this.warn('Only a mage can copy this into a spellbook');
    if (c.known.includes(it.sub)) return this.warn('That spell is already in the spellbook');
    if (s.lvl > slotsOf(a.st, 'mage').length) return this.warn(`${a.name} cannot cast spells of level ${s.lvl} yet`);
    const p = learnPct(a.st.ab.int),
      r = d(100);
    if (--it.qty <= 0) this.pack.splice(this.pack.indexOf(it), 1);
    if (r <= p) {
      c.known.push(it.sub);
      c.copied = (c.copied || 0) + 1;
      S.magic();
      this.log(`${a.name} copies ${s.n} into the spellbook, rolling ${r} against ${p}%`, 'good');
      this.toast('You have learned a new spell', s.n);
      this.gainXP(100 * s.lvl);
      if (a.ch.bar && a.ch.bar.length < 9) a.ch.bar.push({ t: 'spell', id: it.sub });
    } else {
      S.deny();
      this.log(`${a.name} fails to learn ${s.n}, rolling ${r} against ${p}%. The scroll is used up`, 'bad');
      this.toast('The spell could not be learned', `The roll was ${r}, and it had to be ${p} or less`);
    }
    this.ui.dirty = true;
  },
  /** Whether putting this on would only take off another of exactly the same. The two would change places, which looks as if nothing had happened. */
  twin(it, a) {
    const { back } = putOn(a.ch, it);
    return back.length === 1 && it.known && back[0].known && back[0].base === it.base && back[0].name === it.name;
  },
  equip(it, a, slot) {
    const B = BASES[it.base];
    if (!B.slot) return;
    if (!canUse(a.ch, it)) {
      S.deny();
      this.warn(`${a.name} cannot use that`);
      return;
    }
    const { E, back } = putOn(a.ch, it, slot);
    this.pack = this.pack.filter(i => i !== it).concat(back);
    Object.assign(a.ch.equip, E);
    B.metal || B.t === 'weapon' ? S.clang() : S.pick();
    a.rebuild();
    this.ui.dirty = true;
  },
  /** Puts a weapon from the pack into the second set. Whatever it replaces goes back into the pack. */
  reserve(it, a) {
    const B = BASES[it.base];
    if (B.t !== 'weapon') return;
    if (!canUse(a.ch, it)) {
      S.deny();
      this.warn(`${a.name} cannot use that`);
      return;
    }
    const A = (a.ch.alt ||= {}),
      back = [A.main, B.hands === 2 && A.off].filter(Boolean);
    this.pack = this.pack.filter(i => i !== it).concat(back);
    A.main = it;
    if (B.hands === 2) A.off = null;
    S.clang();
    this.toast(`In reserve: ${displayName(it)}`, `Press ${this.ui.keyOf?.('swap') || 'X'} to change to it`);
    this.ui.dirty = true;
  },
  unequip(a, s) {
    if (!a.ch.equip[s]) return;
    if (this.pack.length >= 48) return this.warn('Your packs are full');
    this.pack.push(a.ch.equip[s]);
    a.ch.equip[s] = null;
    S.pick();
    a.rebuild();
    this.ui.dirty = true;
  },
  drop(it) {
    if (it.quest) return this.warn('You had better keep that');
    this.pack = this.pack.filter(i => i !== it);
    it.left = 1;
    this.dropAt(it, this.lead.x, this.lead.z);
    this.ui.dirty = true;
  },
  canSilver() {
    const m = this.hero.ch.equip.main;
    return !!m && m.known && !m.plus && !m.uniq && !m.props.silver;
  },
  silver() {
    if (this.goldN < 120) return false;
    const m = this.hero.ch.equip.main;
    this.goldN -= 120;
    m.props = { ...m.props, silver: 1 };
    m.name = 'Silvered ' + m.name;
    m.value += 100;
    S.clang();
    this.refreshAll();
    return true;
  },
  canWield(b) {
    return canUse(this.hero.ch, mk(b));
  },
  forge(b) {
    this.takeQuest('belliron');
    const i = enchant(mk(b), 2);
    Object.assign(i, {
      name: {
        longsword: 'Unrung',
        greatsword: 'The Quiet',
        battleaxe: 'Eighth Hour',
        mace: 'Clapper',
        dagger: 'Undertone',
        longbow: 'Curfew',
        staff: 'Compline',
      }[b],
      uniq: true,
      known: true,
      props: { fire: '1d6', vsUndead: 1, ...(b === 'staff' ? { slots: 1 } : {}) },
      glow: '#7fb0ff',
      value: 6000,
      desc: 'Bastien Orr forged this weapon from bell iron. It hums softly when it is moved. It burns whatever it strikes, although it is cool to the touch.',
    });
    this.addItem(i);
    this.quest('iron', 3);
    this.party_xp(2500);
    S.clang();
  },
  /** Everything the party owns: in the pack, worn, and in each second weapon set. */
  owned() {
    return [...this.pack, ...this.party.flatMap(p => [...Object.values(p.ch.equip), ...Object.values(p.ch.alt || {})])].filter(Boolean);
  },
  unknowns() {
    return this.owned().filter(i => !i.known).length;
  },
  identifyAll() {
    let n = 0;
    for (const i of this.owned())
      if (!i.known && this.goldN >= 40) {
        this.goldN -= 40;
        i.known = true;
        n++;
      }
    if (n) S.magic();
    this.refreshAll();
    return n;
  },
  shopStock(k) {
    const D = Math.max(1, ...Object.keys(this.levels).map(l => LEVELS[l].depth));
    const s = this.shops[k];
    if (s && s.d === D && (s.v || 0) >= (SINCE[k] || 0)) return s.i;
    const r = rnd;
    let i;
    if (k === 'smith') {
      i = [
        'dagger',
        'shortsword',
        'longsword',
        'broadsword',
        'greatsword',
        'halberd',
        'battleaxe',
        'mace',
        'hammer',
        'morningstar',
        'staff',
        'shortbow',
        'longbow',
        'sling',
        'dart',
        'leather',
        'studded',
        'scale',
        'chain',
        'splint',
        'plate',
        'buckler',
        'shield',
        'cap',
        'helm',
        'greathelm',
      ].map(b => mk(b));
      for (let n = 0; n < 3 + D; n++) {
        const w = enchant(
          mk(
            r.pick([
              'longsword',
              'mace',
              'battleaxe',
              'shortsword',
              'greatsword',
              'longbow',
              'shortbow',
              'chain',
              'plate',
              'studded',
              'leather',
              'shield',
              'flail',
              'staff',
            ]),
          ),
          D > 3 && r.chance(0.4) ? 2 : 1,
          r,
          r.chance(0.25),
        );
        w.known = true;
        i.push(w);
      }
      // Last, so that the dice above fall as they always have.
      i.push(
        ...Object.keys(BASES)
          .filter(b => BASES[b].rare)
          .map(b => mk(b)),
      );
    } else if (k === 'temple')
      i = [
        potion('heal', 20),
        potion('xheal', 3 + D * 2),
        potion('antidote', 8),
        potion('fire', 3),
        potion('speed', 2),
        potion('giant', 2),
        ...(D > 2 ? [potion('oil', 4)] : []),
      ];
    else {
      i = [scroll('identify', SPELLS, 12), scroll('recall', SPELLS, 8)];
      for (const s of Object.keys(SPELLS))
        if (SPELLS[s].lvl > 0 && SPELLS[s].lvl <= Math.min(5, D + 1) && (SPELLS[s].cls === 'mage' || r.chance(0.3)))
          i.push(scroll(s, SPELLS));
      if (D > 1) i.push(potion('invis', 2));
    }
    this.shops[k] = { d: D, i, v: 3 };
    return i;
  },
  /** By the rules of the pixel version, Bastien asks everybody the same, whatever Vessen thinks. */
  price(i) {
    const favour = this.px && isForged(i) ? 0 : this.favour();
    return Math.max(
      1,
      Math.round(
        i.value *
          (i.base === 'potion' && this.deed('cistern') === 'drained' ? 1.5 : 1) *
          (1 - reaction(this.hero.st.ab.cha) * 0.025 - favour),
      ),
    );
  },
  buy(k, i, n = 1) {
    const p = this.price(i) * n;
    if (this.goldN < p) {
      S.deny();
      this.warn('You cannot afford that');
      return;
    }
    const c = { ...structuredClone(i), qty: n, id: i.id + Math.random().toString(36).slice(2, 6) };
    if (!this.addItem(c)) return;
    this.goldN -= p;
    S.gold(p);
    if (BASES[i.base].stack && i.qty > n) i.qty -= n;
    else if (isMagic(i) || BASES[i.base].stack) this.shops[k].i = this.shops[k].i.filter(q => q !== i);
    this.ui.dirty = true;
  },
  /** Undoes a sale made during this visit, at the price that was paid. */
  buyBack(e) {
    if (this.goldN < e.p) {
      S.deny();
      this.warn('You cannot afford that');
      return;
    }
    if (!this.addItem({ ...e.i, id: e.i.id + Math.random().toString(36).slice(2, 6) })) return;
    this.goldN -= e.p;
    this.sold = this.sold.filter(q => q !== e);
    S.gold(e.p);
    this.ui.dirty = true;
  },
  /** What it costs to buy something, put it on, and sell whatever it replaces to the same merchant. */
  swapCost(k, i, a) {
    const old = putOn(a.ch, i).back,
      paid = old.reduce((s, q) => s + this.offer(q, k), 0);
    return { old, paid, net: this.price(i) - paid };
  },
  swapBuy(k, i, a) {
    const { old, paid, net } = this.swapCost(k, i, a),
      had = new Set(this.pack),
      g0 = this.goldN;
    if (net > g0) {
      S.deny();
      this.warn('You cannot afford that');
      return false;
    }
    this.goldN += paid;
    this.buy(k, i);
    const it = this.pack.find(q => !had.has(q));
    if (!it) {
      this.goldN = g0;
      return false;
    }
    this.equip(it, a);
    this.goldN -= paid;
    for (const q of old) this.sell(q, k);
    return true;
  },
  /** What merchant k will pay for one of these. Without k, it is the merchant who pays best. */
  offer(i, k) {
    return sellPrice(i, k, reaction(this.hero.st.ab.cha));
  },
  sell(i, k) {
    if (i.quest) return;
    const p = this.offer(i, k);
    (this.sold ||= []).unshift({ i: { ...structuredClone(i), qty: 1 }, p });
    this.sold.length = Math.min(this.sold.length, 40);
    if (i.qty > 1) i.qty--;
    else this.pack = this.pack.filter(q => q !== i);
    this.goldN += p;
    S.gold(p);
    this.ui.dirty = true;
  },
};
