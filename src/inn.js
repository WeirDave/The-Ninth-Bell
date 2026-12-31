// Hiring people at the Eighth Bell, the inn of Vessen. The fees, the refund and what people say about themselves are the pixel version's.
import { feeOf } from '../pixel/party.js';
import { MOST } from '../pixel/market.js';
import { LINES } from '../pixel/story.js';
import { rnd } from './util.js';
import { START_SPELLS } from './data.js';
import { makeCharacter, rollFor, canUse, CLASSES, RACES } from './rules.js';
import { lookOf } from './looks.js';
import { outfit, suggest } from './classes.js';
import { mk } from './items.js';

export { MOST };
const NAMES = {
  human: {
    f: ['Agna', 'Bettrys', 'Hild', 'Joan', 'Merrit', 'Sibley', 'Tamsin', 'Wenna'],
    m: ['Alaric', 'Bram', 'Colm', 'Garrick', 'Hugh', 'Osric', 'Piers', 'Walt'],
  },
  elf: { f: ['Aelith', 'Ithiel', 'Naeris', 'Sylvane'], m: ['Caelan', 'Erevan', 'Laurel', 'Thaniel'] },
  halfelf: { f: ['Elspeth', 'Isolde', 'Maren', 'Rhosyn'], m: ['Corin', 'Darrow', 'Ellis', 'Rowan'] },
  dwarf: { f: ['Brunna', 'Dagna', 'Helga', 'Torva'], m: ['Borin', 'Durrim', 'Hask', 'Orsik'] },
  gnome: { f: ['Bimble', 'Nissa', 'Pip', 'Tansy'], m: ['Fizzwick', 'Nob', 'Quillon', 'Tock'] },
  halfling: { f: ['Clover', 'Marigold', 'Posy', 'Rosie'], m: ['Barley', 'Milo', 'Tobble', 'Wick'] },
};
/** A name that suits a race. */
export const nameFor = (race, sex, taken = []) => {
  const all = NAMES[race][sex],
    free = all.filter(n => !taken.includes(n));
  return rnd.pick(free.length ? free : all);
};
const TINT = ['#3a3f4a', '#4a3a30', '#34423a', '#52343a', '#3c3a52', '#5a4a30'],
  TOP = ['#6b6762', '#5a2f1c', '#2e2119', '#8a5a34', '#b8863a', '#7a3a1c'];
const SUIT = {
  fighter: ['scale', 'helm'],
  paladin: ['scale', 'helm'],
  ranger: ['studded'],
  cleric: ['scale'],
  thief: ['leather'],
  mage: ['robe'],
};

/** Somebody who would like to be paid for this. They are made at the first level, and join() raises them to `lv`. */
function stranger(cls, level, taken, lines, maxHP) {
  const L = Object.keys(RACES).filter(r => RACES[r].classes.includes(cls)),
    race = L.includes('human') && rnd.chance(0.45) ? 'human' : rnd.pick(L),
    sex = rnd.pick(['f', 'm']);
  const name = nameFor(race, sex, taken);
  const align = cls === 'paladin' ? 'Lawful Good' : rnd.pick(['Neutral Good', ...(cls === 'thief' ? ['Chaotic Good'] : ['Lawful Good'])]),
    spec = cls === 'fighter' ? rnd.pick(['sword', 'axe', 'blunt', ...(['halfling', 'gnome'].includes(race) ? [] : ['great'])]) : null;
  const look = lookOf(cls, race, sex, { hair: rnd.pick(TOP), cloth: rnd.pick(TINT) }),
    ch = makeCharacter({ name, race, cls, sex, align, spec, look, maxHP, ab: rollFor(cls, race) }),
    k = suggest(ch),
    o = outfit(ch, k);
  ch.equip = { ...o.one };
  ch.alt = { ...o.two };
  if (k.style) ch.style = k.style;
  if (k.sworn) ch.sworn = k.sworn;
  if (k.pts) ch.pts = k.pts;
  if (cls === 'mage') ch.known = [...START_SPELLS.mage];
  for (const b of SUIT[cls]) {
    const i = mk(b);
    if (canUse(ch, i)) ch.equip[b === 'helm' ? 'helm' : 'armor'] = i;
  }
  for (const E of [ch.equip, ch.alt]) for (const s in E) if (E[s] && !canUse(ch, E[s])) delete E[s];
  ch.hired = 1;
  const says = [...LINES.hire.cls[cls], ...LINES.hire.race[race]].filter(s => !lines.includes(s));
  return { id: 'r' + Math.floor(rnd.f(1e9)).toString(36), ch, lv: Math.max(1, level - (rnd.chance(0.3) ? 1 : 0)), line: rnd.pick(says) };
}

/** The jobs that a party needs done, the most pressing first: who can do each, and what it is for somebody who has never played. */
const JOBS = [
  [['fighter', 'paladin', 'ranger'], 'Stands in front and takes the blows, so that the others are safe.'],
  [['cleric'], 'Heals wounds, and can make the undead run.'],
  [['mage'], 'Casts spells from far away, but is easy to hurt.'],
  [['thief'], 'Finds traps, picks locks and stabs from behind.'],
];
/** What somebody of this class is good for in a party. */
export const jobOf = cls => JOBS.find(([L]) => L.includes(cls))[1];

/** Mixed into Game. */
export const Inn = {
  /** The people at the inn. There are new ones whenever the party has been away. */
  atInn() {
    const trip = this.flags.trips || 0;
    if (this.flags.inn?.trip === trip) return this.flags.inn.list;
    const list = [],
      taken = [...this.party.map(p => p.name), ...Object.values(this.companions).map(c => c.ch.name)],
      own = this.hero.ch.cls,
      classes = rnd.shuffle(['fighter', 'cleric', 'thief', 'mage']);
    classes.push(rnd.pick(['paladin', 'ranger'].filter(c => c !== own)), rnd.pick(['fighter', 'cleric', 'thief', 'mage']));
    for (const cls of classes) {
      const q = stranger(
        cls,
        this.hero.ch.level,
        taken,
        list.map(e => e.line),
        this.diff.maxHP,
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
    const L = [...this.waiting(), ...this.atInn()];
    if (!this.alone() || L.some(e => e.fee <= this.goldN)) return q.fee;
    return q.id === L.reduce((a, b) => (b.fee < a.fee ? b : a)).id ? 0 : q.fee;
  },
  /** Whom to hire so that every job in the party is done by somebody, as far as places and gold reach: { hire, cost }. Nobody in the party is replaced. */
  balanced() {
    const all = [...this.waiting(), ...this.atInn()],
      has = this.party.filter(p => !p.dead).map(p => p.ch.cls),
      hire = [];
    let cost = 0;
    for (const [L] of JOBS) {
      if (has.some(c => L.includes(c))) continue;
      const [q] = all
        .filter(e => L.includes(e.ch.cls))
        .sort((a, b) => L.indexOf(a.ch.cls) - L.indexOf(b.ch.cls) || this.asking(a) - this.asking(b));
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
    this.atInn().push({ id: a.cid, ch: c, lv: c.level, fee: back, line: c.says });
    this.goldN += back;
    this.ui.dirty = true;
  },
};
/** What somebody is, in a few words. */
export const trade = (ch, lv = ch.level) => `${RACES[ch.race].name} ${CLASSES[ch.cls].name.toLowerCase()}, level ${lv}`;
