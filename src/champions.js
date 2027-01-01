// Named enemies: one of a pack, made stronger by a splinter of bell iron, with marks that each call for a different way of fighting.
// Which ones a level holds is decided on the first visit and saved with them. g.flags.champs lists those the party has heard of.
import { MONSTERS, LEVELS, SPELLS } from './data.js';
import { raised } from './pixfinds.js';
import { BASES, mk, enchant, genItem, isMagic, displayName } from './items.js';
import { SV } from './rules.js';
import { rnd, roll, dist } from './util.js';
import { an } from './lore.js';
import { S } from './audio.js';

export const MARKS = {
  burning: {
    n: 'Burning',
    c: '#ff6a1a',
    d: 'Its blows burn as well as wound. Fire cannot harm it, but cold does half as much damage again.',
  },
  bursting: {
    n: 'Bursting',
    c: '#8fc030',
    d: 'It explodes when it dies. Finish it from a distance, or lure other enemies close to it first.',
  },
  swift: { n: 'Swift', c: '#e0c040', d: 'It moves and strikes faster than others of its kind. Slow it, hold it, or let it come to you.' },
  ironhide: {
    n: 'Ironhide',
    c: '#8a94a8',
    d: 'Its armour class is 4 better than usual. Spells and fire do not have to get past its hide.',
  },
  thirsting: {
    n: 'Thirsting',
    c: '#c01830',
    d: 'It heals itself with half of the damage that its blows do. Keep it away from anyone who is easy to hit.',
  },
  commanding: { n: 'Commanding', c: '#b070e0', d: 'Enemies near it have +2 to hit, and will not run while it lives. Kill it first.' },
  thorned: { n: 'Thorned', c: '#40a080', d: 'Whoever strikes it at close quarters is hurt as well. Use arrows and spells.' },
};
const NAMES = [
  'Gristle',
  'Hollowjaw',
  'Old Tallow',
  'Cinderlip',
  'Rake',
  'Mother Knuckle',
  'Wormsong',
  'Blackthumb',
  'Sorrel',
  'Tithe',
  'Grindle',
  'Lackbell',
  'Pale Hob',
  'Nailbiter',
  'Ushabel',
  'Skewgallows',
];
/** Too small, too strange or too hard to hurt to carry a name. */
const PLAIN = new Set(['rat', 'spiderling', 'cube', 'shadow', 'mimic', 'chorister', 'mender', 'cinder', 'copy', 'jelly', 'friar', 'bard']);
/** The Undercroft is where new characters learn to fight, so nothing there explodes or strikes twice. */
const GENTLE = ['burning', 'ironhide', 'thirsting', 'commanding', 'thorned'];
const COUNT = { l1: 1, l2: 2, l3: 2, l4: 2, l5: 3 };

/** The creature that a champion is: a stronger copy of its kind. The kind itself must stay as it is, because all the others share it. */
export function crowned(M, L) {
  const has = k => L.includes(k),
    C = { ...M, xp: M.xp * 3, thac0: M.thac0 - 2, morale: 20, model: { ...M.model, scale: (M.model.scale || 1) * 1.16 } };
  if (has('ironhide')) C.ac -= 4;
  if (has('swift')) {
    C.mv = (M.mv || 3) * 1.3;
    C.apr = (M.apr || 1) + 0.5;
  }
  if (has('burning')) {
    C.warm = 1;
    C.coldImm = 0;
  }
  return C;
}
export const tougher = hp => Math.round(hp * 2.2 + 6);

export const Champions = {
  /** Chooses the champions of a level on the first visit, and gives the deeper levels larger and hardier packs. */
  muster(id, spawns) {
    const D = LEVELS[id].depth,
      out = spawns.map(s => ({ ...s })),
      plain = s => !s.unique && !s.boss && !s.name && !s.hold && !s.odd && s.pack;
    if (D > 2)
      for (const s of [...out])
        if (plain(s)) {
          s.grit = 1 + (D - 2) * 0.12;
          if (D > 3 && rnd.chance(0.3)) {
            const p = this.freeNear(s.x + rnd.f(-1.5, 1.5), s.z + rnd.f(-1.5, 1.5));
            if (p) out.push({ ...s, ...p, crowd: 1 });
          }
        }
    const used = new Set((this.flags.champs || []).map(c => c.name.split(' the ')[0])),
      packs = new Set(),
      free = () => out.filter(s => plain(s) && !s.crowd && !PLAIN.has(s.m) && !packs.has(s.pack));
    for (let n = 0; n < (COUNT[id] || 0); n++) {
      const L = free();
      if (!L.length) break;
      const s = rnd.pick(L),
        names = NAMES.filter(q => !used.has(q)),
        pool = rnd
          .shuffle([...(D < 2 ? GENTLE : Object.keys(MARKS))])
          .filter(k => k !== 'commanding' || out.filter(q => q.pack === s.pack).length > 1);
      packs.add(s.pack);
      s.champ = pool.slice(0, D > 3 ? 2 : 1);
      const nm = names.length ? rnd.pick(names) : 'Nobody';
      used.add(nm);
      s.name = `${nm} the ${MARKS[s.champ[0]].n}`;
      s.grit = 1;
    }
    return out;
  },
  /** On arrival: whether anything with a name is still alive here. */
  rumour() {
    const n = this.foes.filter(f => f.champ && !f.dead).length;
    if (!n) return;
    this.log(`${n > 1 ? 'Enemies with names of their own are' : 'An enemy with a name of its own is'} somewhere on this level`, 'warn');
  },
  /** The first sight of a champion in a fight. */
  meet(f) {
    const L = (this.flags.champs ||= []);
    const e = L.find(c => c.name === f.name);
    if (e && !e.told) return;
    if (e) delete e.told;
    else L.push({ name: f.name, m: f.mk, at: this.levelId, marks: [...f.champ] });
    const s = f.champ.map(k => MARKS[k].d).join(' ');
    this.log(`This is ${f.name}. ${s}`, 'warn');
    this.ui.toast(f.name, s);
    this.hint(
      'champ',
      'Some enemies carry a splinter of bell iron, which makes them far stronger than others of their kind. Each has its own strengths. Point at one to read about them. The smith in Vessen can use the splinters to improve your weapons and armour.',
    );
    S.roar();
    this.fx.ring(f.x, f.z, 1.3, MARKS[f.champ[0]].c, 1);
  },
  /** Bonus to hit for enemies that fight beside a commanding champion. */
  led(a) {
    return this.foes.some(f => f !== a && !f.dead && f.champ?.includes('commanding') && dist(f, a) < 7) ? 2 : 0;
  },
  /** Bonus to hit for the packs of the deeper levels, which keeps pace with armour that the smith has improved. Levels made before there were champions do not have it. */
  keen(a, t) {
    const L = this.levels[this.levelId],
      D = LEVELS[this.levelId].depth;
    return !(L?.v > 5) ? 0 : (a.boss ? 0 : Math.max(0, D - 3)) + (D > 4 && t?.ch ? this.pierce(t) : 0);
  },
  /** In the Foundry and beside the ninth bell, armour better than -2 helps only half as much. Otherwise nothing there could hit a party that the smith has served well. */
  pierce(t) {
    return Math.max(0, Math.floor((-2 - t.ac()) / 2));
  },
  /** What a champion's marks make of a wound that it is about to take. Returns the damage. */
  marked(t, n, o) {
    const D = LEVELS[this.levelId].depth;
    if (t.champ.includes('burning')) {
      if (o.type === 'fire') {
        this.fx.text('immune', t.x, t.rig.height, t.z, 'miss');
        return 0;
      }
      if (o.type === 'cold') n *= 1.5;
    }
    if (o.melee && o.src?.up && o.src.ch && t.champ.includes('thorned')) {
      this.fx.text('thorns', t.x, t.rig.height + 0.3, t.z, 'warn');
      this.damage(o.src, 1 + (D >> 1));
    }
    return n;
  },
  /** What a champion's blow does besides the wound. */
  scar(a, t, n) {
    const D = LEVELS[this.levelId].depth;
    if (a.champ.includes('thirsting') && a.hp < a.maxhp) this.heal(a, Math.ceil(n / 2));
    if (a.champ.includes('burning') && t.up) {
      this.fx.embers(t.x, t.z, 0.5, '#ff5a14', 2);
      this.damage(t, Math.max(1, Math.round(roll(D < 3 ? '1d4' : D < 5 ? '1d6' : '1d8') * this.diff.dmg)), { src: a, type: 'fire' });
    }
  },
  /** The end of a champion: the splinter, the treasure, and the blast if it was full of one. */
  uncrown(t) {
    const D = LEVELS[this.levelId].depth,
      F = this.flags;
    F.iron = (F.iron || 0) + 1;
    const e = F.champs?.find(c => c.name === t.name);
    if (e) e.dead = 1;
    this.log(
      `You take a splinter of bell iron from ${t.name}. ${F.iron > 1 ? `You have ${F.iron} of them now` : 'The smith in Vessen may know what to do with it'}`,
      'good',
    );
    S.toll(0.25);
    let it = null;
    for (let k = 0; k < 24 && !it; k++) {
      const q = genItem(D, 1, SPELLS, this.found);
      if (BASES[q.base].slot && isMagic(q)) it = q;
    }
    this.dropAt(it || enchant(mk(rnd.pick(['longsword', 'mace', 'chain', 'shield'])), 1), t.x, t.z);
    this.dropAt(null, t.x, t.z, roll('3d6') * (3 + D * 2));
    if (t.champ.includes('bursting')) {
      const { x, z } = t;
      this.fx.ring(x, z, 2.4, MARKS.bursting.c, 0.5);
      this.later(0.45, () => this.blast(x, z, 2.4, `${1 + D}d6`, `${t.name} explodes`));
    }
  },
  /** An explosion that spares nobody. A saving throw halves the damage. */
  blast(x, z, r, dice, what, src) {
    const at = { x, z },
      hit = (a, k) => !a.dead && Math.hypot(a.x - x, a.z - z) < r + k && this.world.los(at, a),
      n = roll(dice);
    S.boom();
    this.fx.explode(x, z, r);
    this.fx.decal(x, z, r * 0.8, '#1a120c');
    this.fx.shake = Math.max(this.fx.shake, 0.45);
    this.log(`${what} for ${n} damage, or half to anyone who makes a saving throw`, 'warn');
    for (const f of [...this.foes, ...this.thralls])
      if (hit(f, f.r))
        this.damage(f, this.svt(f, SV.BREATH, 0, 'the blast') ? Math.ceil(n / 2) : n, { src: f.foe ? src : undefined, type: 'fire' });
    for (const p of [...this.party]) if (p.up && hit(p, 0)) this.scald(p, n, SV.BREATH, 'the blast', { type: 'fire' });
    this.kindle(x, z, r);
  },

  // ---- lamp oil ----
  oil(test) {
    const L = this.levels[this.levelId];
    return this.world ? this.world.dyn.filter(D => D.kind === 'oil' && !L.props[D.p.i] && test(D.p)) : [];
  },
  /** Fire has reached this part of the floor. Any oil there goes up a moment later, so that a row of barrels goes one after another. */
  kindle(x, z, r) {
    this.kindled(this.oil(p => Math.hypot(p.x - x, p.z - z) < r + 0.4));
  },
  kindled(L) {
    for (const D of L)
      if (!D.lit) {
        D.lit = 1;
        this.later(0.22, () => this.burst(D));
      }
  },
  /** Somebody throws a light at a barrel. It is an action, like an attack. */
  ignite(a, D) {
    if (D.lit || this.levels[this.levelId].props[D.p.i] || a.act || !this.mayAct(a, 1)) return false;
    a.rotT = Math.atan2(D.p.x - a.x, D.p.z - a.z);
    a.path = null;
    if (a.buffs.stealth) a.unbuff('stealth');
    this.begin(a, 'throw', 0.7, 0.46, () => {
      const from = a.rig.hand(),
        to = from.clone();
      to.set(D.p.x, 0.5, D.p.z);
      S.fire();
      this.fx.shoot({
        k: 'fire',
        from,
        to,
        speed: 13,
        arc: 0.3,
        trail: '#ff8a30',
        hit: () => {
          if (!D.lit) {
            D.lit = 1;
            this.burst(D, a);
          }
        },
      });
    });
    this.log(`${a.name} sets light to a barrel of lamp oil`, 'spell');
    return true;
  },
  burst(D, src) {
    const L = this.levels[this.levelId],
      { x, z, i } = D.p;
    if (L.props[i]) return;
    L.props[i] = 1;
    this.breakProp(D, true);
    this.blast(x, z, 2.6, `${2 + LEVELS[this.levelId].depth}d6`, 'The lamp oil explodes', src);
    this.smashNear(x, z, 1.7);
  },
  /** A companion sets fire to oil only when it catches two enemies or more, or a very strong one, and no friend. */
  useOil(a, foes) {
    if (this.turns && !this.mayAct(a)) return false;
    const R = 2.6,
      near = (q, p, r) => Math.hypot(q.x - p.x, q.z - p.z) < r;
    for (const D of this.oil(p => near(p, a, 7) && this.world.los(a, p))) {
      if (D.lit || [...this.party, ...this.thralls].some(p => !p.dead && near(p, D.p, R + 0.7))) continue;
      const L = foes.filter(f => near(f, D.p, R) && !f.M.fireImm && !f.champ?.includes('burning'));
      if (L.length > 1 || L.some(f => f.hp > 40)) return this.ignite(a, D);
    }
    return false;
  },

  // ---- the smith ----
  /** What it would take to improve something by one, or null if that cannot be done. */
  temper(i) {
    // What has a name of its own in the pixel version cannot be improved there either.
    if (!i?.known || (i.pix && i.uniq) || !['weapon', 'armor', 'shield'].includes(BASES[i.base].t)) return null;
    // What protects in a robe is not its cloth, so its number stands in `props`, where a robe +1 has two.
    const woven = i.base === 'robe' && !i.uniq && i.props?.ac ? i.props.ac - 1 : 0,
      to = woven + (i.plus || 0) + 1,
      W = { 1: [600, 0], 2: [2000, 1], 3: [5000, 2], 4: [10000, 3] }[to];
    return W ? { to, gold: W[0], iron: W[1] } : null;
  },
  mayTemper(i) {
    const T = this.temper(i);
    return !!T && this.goldN >= T.gold && (this.flags.iron || 0) >= T.iron;
  },
  improve(i) {
    const T = this.temper(i);
    if (!T || !this.mayTemper(i)) {
      S.deny();
      return false;
    }
    this.goldN -= T.gold;
    this.flags.iron = (this.flags.iron || 0) - T.iron;
    i.plus = (i.plus || 0) + 1;
    i.name = `${i.name.replace(/ \+\d+$/, '')} +${T.to}`;
    i.value += Math.round(T.gold * 0.4);
    raised(i);
    S.clang();
    this.refreshAll();
    this.log(`Bastien Orr has finished his work: ${displayName(i)}`, 'good');
    return true;
  },
};
/** The journal's account of the champions that the party has met. */
export const hunted = L =>
  (L || []).map(c => {
    const K = `${an(MONSTERS[c.m].n)} in ${LEVELS[c.at].n}`;
    return c.dead ? `I killed ${c.name}, ${K}.` : `${c.name} is still alive. It is ${K}. ${c.marks.map(k => MARKS[k].d).join(' ')}`;
  });
