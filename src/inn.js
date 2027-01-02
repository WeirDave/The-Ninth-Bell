// Hiring people at the Eighth Bell, the inn of Vessen. Who comes, their dice, the fees, the refund and what people say about themselves are the pixel version's.
import { PAIR_SAYS, crowd, feeOf } from '../pixel/party.js';
import { feeFrom } from '../pixel/standing.js';
import { isA, isPair, partsOf } from '../pixel/classes.js';
import { MOST } from '../pixel/market.js';
import { LINES } from '../pixel/story.js';
import { rnd } from './util.js';
import { START_SPELLS } from './data.js';
import { adopt } from './measure.js';
import { makeCharacter, canUse, specsFor, xpAt, CLASSES, RACES } from './rules.js';
import { lookOf } from './looks.js';
import { outfit, suggest, suitOf } from './classes.js';
import { mk } from './items.js';

export { MOST };
export const NAMES = {
  human: {
    f: [
      'Agna',
      'Bettrys',
      'Hild',
      'Joan',
      'Merrit',
      'Sibley',
      'Tamsin',
      'Wenna',
      'Hester',
      'Edith',
      'Rohese',
      'Avice',
      'Sunniva',
      'Gisela',
      'Petra',
      'Cecily',
    ],
    m: [
      'Alaric',
      'Bram',
      'Colm',
      'Garrick',
      'Hugh',
      'Osric',
      'Piers',
      'Walt',
      'Wystan',
      'Godwin',
      'Tobias',
      'Conrad',
      'Ranulf',
      'Warin',
      'Hamond',
      'Emeric',
    ],
  },
  elf: {
    f: [
      'Aelith',
      'Ithiel',
      'Naeris',
      'Sylvane',
      'Elaria',
      'Saelis',
      'Amarisse',
      'Vaelora',
      'Nimue',
      'Eirlys',
      'Ilyana',
      'Sylria',
      'Faelwen',
      'Orielle',
    ],
    m: [
      'Caelan',
      'Erevan',
      'Laurel',
      'Thaniel',
      'Aerion',
      'Vaelin',
      'Taeron',
      'Ithen',
      'Eldrin',
      'Maelor',
      'Aurelin',
      'Erolan',
      'Galinor',
      'Celorin',
    ],
  },
  halfelf: {
    f: [
      'Elspeth',
      'Linnet',
      'Maren',
      'Rhosyn',
      'Isolde',
      'Brenna',
      'Selene',
      'Wynne',
      'Tessaly',
      'Aveline',
      'Rosalind',
      'Seren',
      'Bronwyn',
      'Orla',
    ],
    m: [
      'Corin',
      'Darrow',
      'Ellis',
      'Rowan',
      'Tristan',
      'Gareth',
      'Lorcan',
      'Alden',
      'Evander',
      'Bastian',
      'Callum',
      'Merrick',
      'Ronan',
      'Ivor',
    ],
  },
  dwarf: {
    f: [
      'Brunna',
      'Dagna',
      'Helga',
      'Torva',
      'Sigrun',
      'Thyra',
      'Astrid',
      'Ingra',
      'Bergit',
      'Ragna',
      'Solveig',
      'Brynja',
      'Yrsa',
      'Torunn',
    ],
    m: [
      'Borin',
      'Durrim',
      'Hask',
      'Orsik',
      'Durgan',
      'Odrik',
      'Grimmar',
      'Kettil',
      'Rurik',
      'Borgar',
      'Hrolf',
      'Sindri',
      'Skarde',
      'Bjarni',
    ],
  },
  gnome: {
    f: [
      'Bimble',
      'Nissa',
      'Pip',
      'Tansy',
      'Tibby',
      'Dimity',
      'Bobbin',
      'Thimble',
      'Pepper',
      'Tuppence',
      'Tilly',
      'Mopsy',
      'Pernilla',
      'Trixie',
    ],
    m: [
      'Fizzwick',
      'Nob',
      'Quillon',
      'Tock',
      'Cogwin',
      'Cogsley',
      'Bodger',
      'Fipps',
      'Bodkin',
      'Fidget',
      'Fenwick',
      'Nackle',
      'Wendel',
      'Tobbin',
    ],
  },
  halfling: {
    f: [
      'Clover',
      'Marigold',
      'Posy',
      'Rosie',
      'Primrose',
      'Daisy',
      'Bryony',
      'Lavender',
      'Petunia',
      'Hazel',
      'Peony',
      'Willa',
      'Merrily',
      'Fennel',
    ],
    m: ['Barley', 'Milo', 'Tobble', 'Wick', 'Perrin', 'Tuck', 'Cob', 'Rufus', 'Toby', 'Osbert', 'Hobson', 'Wilfred', 'Barnaby', 'Dobbin'],
  },
};
/** A name that suits a race. */
export const nameFor = (race, sex, taken = []) => {
  const all = NAMES[race][sex],
    free = all.filter(n => !taken.includes(n));
  return rnd.pick(free.length ? free : all);
};
const TINT = ['#3a3f4a', '#4a3a30', '#34423a', '#52343a', '#3c3a52', '#5a4a30'],
  TOP = ['#6b6762', '#5a2f1c', '#2e2119', '#8a5a34', '#b8863a', '#7a3a1c'];

/** Somebody who would like to be paid for this. They are made at the first level, and join() raises them to `lv`. */
function stranger({ cls, race, ab }, level, taken, lines, maxHP, px) {
  const sex = rnd.pick(['f', 'm']);
  const name = nameFor(race, sex, taken);
  const align =
      cls === 'paladin' ? 'Lawful Good' : rnd.pick(['Neutral Good', ...(isA({ cls }, 'thief') ? ['Chaotic Good'] : ['Lawful Good'])]),
    spec = isA({ cls }, 'fighter') ? rnd.pick(specsFor(cls, race).filter(k => k !== 'bow')) : null;
  const look = lookOf(cls, race, sex, { hair: rnd.pick(TOP), cloth: rnd.pick(TINT) }),
    ch = makeCharacter({ name, race, cls, sex, align, spec, look, maxHP, ab });
  if (px) adopt(ch);
  const k = suggest(ch),
    o = outfit(ch, k);
  ch.equip = { ...o.one };
  ch.alt = { ...o.two };
  if (k.style) ch.style = k.style;
  if (k.sworn) ch.sworn = k.sworn;
  if (k.pts) ch.pts = k.pts;
  if (isA(ch, 'mage')) ch.known = [...START_SPELLS.mage];
  for (const b of suitOf(cls)) {
    const i = mk(b);
    if (canUse(ch, i)) ch.equip[b === 'helm' ? 'helm' : 'armor'] = i;
  }
  for (const E of [ch.equip, ch.alt]) for (const s in E) if (E[s] && !canUse(ch, E[s])) delete E[s];
  ch.hired = 1;
  const says = [...(PAIR_SAYS[cls]?.map(s => `"${s}"`) || LINES.hire.cls[cls]), ...LINES.hire.race[race]].filter(s => !lines.includes(s));
  return { id: 'r' + Math.floor(rnd.f(1e9)).toString(36), ch, lv: Math.max(1, level - (rnd.chance(0.3) ? 1 : 0)), line: rnd.pick(says) };
}

/** The jobs that a party needs done, the most pressing first: who can do each, and what it is for somebody who has never played. */
const JOBS = [
  [['fighter', 'paladin', 'ranger'], 'Stands in front and takes the blows, so that the others are safe.'],
  [['cleric'], 'Heals wounds, and can make the undead run.'],
  [['mage'], 'Casts spells from far away, but is easy to hurt.'],
  [['thief'], 'Finds traps, picks locks and stabs from behind.'],
];
/** Where the first of the classes of `ch` stands in a job, or -1. */
const fits = (L, ch) => L.findIndex(c => partsOf(ch.cls).includes(c));
/** What somebody of this class is good for in a party. With two classes that is two things. */
export const jobOf = cls =>
  JOBS.filter(([L]) => fits(L, { cls }) >= 0)
    .map(q => q[1])
    .join(' ');
/** The level that somebody of this class has with the experience of `ch`. Two classes take longer to learn than one. */
const levelOn = (cls, ch) => {
  let level = 1;
  while (level < ch.level && xpAt({ ...ch, cls, level: level + 1 }) <= Math.max(ch.xp, xpAt(ch))) level++;
  return level;
};

/** Mixed into Game. */
export const Inn = {
  /** The people at the inn. There are new ones whenever the party has been away. */
  atInn() {
    const trip = this.flags.trips || 0;
    if (this.flags.inn?.trip === trip) return this.flags.inn.list;
    const list = [],
      taken = [...this.party.map(p => p.name), ...Object.values(this.companions).map(c => c.ch.name)];
    for (const who of crowd(() => rnd.next())) {
      const { cls } = who,
        q = stranger(
          who,
          isPair(cls) ? levelOn(cls, this.hero.ch) : this.hero.ch.level,
          taken,
          list.map(e => e.line),
          this.diff.maxHP,
          this.px,
        );
      taken.push(q.ch.name);
      q.fee = feeOf({ cls, ab: q.ch.ab, level: q.lv }, { ab: this.hero.ch.ab });
      list.push(q);
    }
    this.flags.inn = { trip, list };
    return list;
  },
  /** Those who have served already wait here, and come along again for nothing. */
  waiting() {
    return Object.entries(this.companions)
      .filter(([id, c]) => c.ch.hired && !c.dead && !this.party.some(p => p.cid === id))
      .map(([id, c]) => ({
        id,
        ch: c.ch,
        lv: c.ch.level,
        fee: 0,
        line: 'They have been down there with you before, and they are ready to go again.',
      }));
  },
  /** Nobody goes down under the abbey alone. Whoever is dead does not count. */
  alone() {
    return this.party.filter(p => !p.dead).length < 2;
  },
  /** Whether somebody has used spells or prayers that only a night's sleep brings back. */
  tired() {
    return this.party.some(p => !p.dead && Object.entries(p.ch.memo || {}).some(([k, n]) => (p.ch.ready?.[k] || 0) < n));
  },
  /** How many more people the party could take and pay for. Nobody is invented for this: until somebody has been to the inn, it goes by the usual fee. */
  roomFor() {
    const q = this.flags.inn,
      L = q && q.trip === (this.flags.trips || 0) ? q.list : [],
      fee = L.length ? Math.min(...L.map(e => this.asking(e))) : 55;
    return fee <= this.goldN ? Math.max(0, MOST - this.party.length) : 0;
  },
  /** Somebody alone cannot begin a fight with a boss: he takes no notice of them, and nothing hurts him. Says so, but not at every step. */
  tooFew() {
    if (!this.alone()) return false;
    if (!(this.time < this.fewT)) {
      this.fewT = this.time + 6;
      this.warn('Nobody can win this fight alone. There are people for hire at the inn in Vessen');
    }
    return true;
  },
  /** What somebody asks for now. Joss pays the cheapest of them himself if nobody could go down otherwise. */
  asking(q) {
    const S = this.px && { fame: this.fame() },
      fee = e => (S ? feeFrom(S, { cls: e.ch.cls, fee: e.fee }) : e.fee),
      L = [...this.waiting(), ...this.atInn()];
    if (!this.alone() || L.some(e => fee(e) <= this.goldN)) return fee(q);
    return q.id === L.reduce((a, b) => (fee(b) < fee(a) ? b : a)).id ? 0 : fee(q);
  },
  /** Whom to hire so that every job in the party is done by somebody, as far as places and gold reach: { hire, cost }. Nobody in the party is replaced. */
  balanced() {
    const well = this.staff(() => 0),
      cheap = this.staff((a, b) => this.asking(a) - this.asking(b));
    return cheap.hire.length > well.hire.length ? cheap : well;
  },
  /** One person for every job that nobody does. Of those who can do it, the first who waits there suits it best, and `cheap` can put others before them. */
  staff(cheap) {
    const all = [...this.waiting(), ...this.atInn()],
      has = this.party.filter(p => !p.dead).map(p => p.ch),
      hire = [];
    let cost = 0;
    for (const [L] of JOBS) {
      if ([...has, ...hire.map(q => q.ch)].some(c => fits(L, c) >= 0)) continue;
      const [q] = all
        .filter(e => fits(L, e.ch) >= 0)
        .sort((a, b) => isPair(a.ch.cls) - isPair(b.ch.cls) || fits(L, a.ch) - fits(L, b.ch) || cheap(a, b));
      if (!q || this.party.length + hire.length >= MOST || cost + this.asking(q) > this.goldN) continue;
      hire.push(q);
      cost += this.asking(q);
    }
    return { hire, cost };
  },
  /** Hires all of them. */
  hireBalanced() {
    const { hire } = this.balanced();
    return hire.filter(q => this.hire(q.id)).length;
  },
  whyHire(q) {
    return this.party.length >= MOST ? 'The party is full' : this.goldN < this.asking(q) ? 'Not enough gold' : '';
  },
  hire(id) {
    const list = this.atInn(),
      q = [...this.waiting(), ...list].find(e => e.id === id);
    if (!q || this.whyHire(q)) return false;
    const old = !!this.companions[id],
      fee = this.asking(q);
    if (!old) this.companions[id] = { ch: q.ch, lv: q.lv };
    if (!this.join(id)) {
      if (!old) delete this.companions[id];
      return false;
    }
    this.goldN -= fee;
    this.flags.inn.list = list.filter(e => e !== q);
    if (!old) {
      q.ch.paid = fee;
      q.ch.asks = q.fee;
      q.ch.since = this.flags.trips || 0;
      q.ch.says = q.line;
    }
    this.save();
    return true;
  },
  /** The whole fee comes back until the party has left the town, so that a wrong click costs nothing. */
  refundOf(a) {
    return a.ch.hired && !a.dead && a.ch.since === (this.flags.trips || 0) ? a.ch.paid || 0 : 0;
  },
  /** Below the abbey, nobody sends away the last companion. */
  canPart(a) {
    return a.dead || this.levelId === 'town' || this.party.filter(p => !p.dead).length > 2;
  },
  partWith(a) {
    const fresh = a.ch.since === (this.flags.trips || 0) && !a.dead,
      back = this.refundOf(a),
      c = a.ch;
    this.dismiss(a);
    if (!fresh) return;
    delete this.companions[a.cid];
    this.atInn().push({ id: a.cid, ch: c, lv: c.level, fee: c.asks ?? back, line: c.says });
    this.goldN += back;
    this.ui.dirty = true;
  },
};
/** What somebody is, in a few words. */
export const trade = (ch, lv = ch.level) => `${RACES[ch.race].name} ${CLASSES[ch.cls].name.toLowerCase()}, level ${lv}`;
