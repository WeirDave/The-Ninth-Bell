// What Vessen thinks of the party, and the reeve's bounties on enemies with names.
// The standing is worked out from what has been done, never stored, so games saved before it existed have the right one.
import { LEVELS, MONSTERS } from './data.js';
import { MARKS } from './champions.js';
import { an } from './lore.js';
import { standingOf, heardOf, whyPrice, opinion } from '../pixel/standing.js';

/** Where a stranger begins. The scale runs from 1 to 20. */
const START = 10,
  MOST_BOUNTIES = 3,
  SHOWN = 3;
/** Things that the town would hear about: how much each counts, when it is true, how the journal puts it, and 1 if the pixel version does not have it. */
const REPUTE = [
  [1, g => g.flag('kind'), 'I offered to leave half of my reward for the spring planting.'],
  [2, g => g.q('tam') >= 3, 'I laid Tam Harrow to rest and brought his ring home.'],
  [2, g => g.q('isaude') >= 3, 'I found Sister Isaude alive.'],
  [1, g => g.q('ysolde') >= 3, 'I gave a drowned girl her name back.'],
  [2, g => ['rest', 'later'].includes(g.deed('wick')), 'I saved Jem Wick, and his parents are at peace.', 1],
  [1, g => g.deed('wick') === 'slain', 'I saved Jem Wick.', 1],
  [1, g => g.flag('eddaTold') === 1, 'I told Edda Harrow the truth about her graves.', 1],
  [-2, g => g.flag('eddaTold') === 2, 'I lied to Edda Harrow about her graves, and she knew it.', 1],
  [2, g => g.deed('watch') === 'hold', 'The dead no longer come up from the abbey at night.', 1],
  [1, g => g.deed('hermit') === 'home', 'I sent Master Ferrin home.', 1],
  [2, g => g.deed('apprentice') === 'home', 'I sent Tobin Orr home to his uncle.', 1],
  [-3, g => g.flag('tobinTold'), 'I killed Tobin Orr, and his uncle knows it.', 1],
  [3, g => g.deed('choirloft') === 'freed', 'I freed nine people who had been taken from Vessen.', 1],
  [-8, g => g.flag('ending') === 'rope', 'I kept the rope of the ninth bell.', 1],
];
/**
 * By the rules of the pixel version, answers count as they do there: see `pay` in saga.js, which adds them to `esteem`. From the list above, only what the pixel version
 * does not have is counted as well, and these. `kind` is a flag of this version. Before v4.137.0 nothing was noted down when Tam's ring came home.
 */
const THERE = [
  [2, g => g.flag('kind'), REPUTE[0][2]],
  [2, g => g.q('tam') >= 3 && !g.flag('tamHeard'), REPUTE[1][2]],
  // She is a companion here and has no encounter of her own, but there it counts to have found her.
  [2, g => g.q('isaude') >= 2, REPUTE[2][2]],
];
const ONLY_HERE = REPUTE.filter(r => r[3]);
const TIERS = [
  [17, 'Beloved'],
  [14, 'Trusted'],
  [11, 'Welcome'],
  [8, 'A stranger'],
  [5, 'Doubted'],
  [0, 'Feared'],
];
const OPINION = {
  Beloved: `Children in this town play at being you. They argue about who gets to do it, and the one who loses has to be a skeleton.\n\nNobody will take the full price from you now. I've stopped trying to talk them out of it.`,
  Trusted: `They say that you do what you tell people you will do. That may not sound like much, but this year it's the rarest thing in the valley. You'll have noticed that things cost you less than they used to.`,
  Welcome: `They've started to use your name, and they no longer say "that stranger". Pell asked me yesterday whether you had eaten. The merchants have taken a little off their prices, too.`,
  'A stranger': `They don't say very much yet. They've seen people go down those stairs before, and they have learned not to grow fond of them. Do something for them, and they'll remember it.`,
  Doubted: `They go quiet when I mention you. I won't ask you what happened, but the merchants have put their prices up, and I haven't told them to stop.`,
  Feared: `They cross the green when they see you coming. I'm the reeve, and so I can't. I'll deal with you honestly for as long as you go on fighting that bell, but please don't ask me to like it.`,
};
const wage = c => 100 * LEVELS[c.at].depth,
  sum = L => L.reduce((s, c) => s + wage(c), 0);
const list = L => (L.length < 2 ? L.join('') : `${L.slice(0, -1).join(', ')} and ${L.at(-1)}`);

/** Mixed into Game. */
export const Renown = {
  /** Everything that counts for or against the party, as [amount, sentence]. */
  repute() {
    const L = (this.px ? [...THERE, ...ONLY_HERE] : REPUTE).filter(r => r[1](this)).map(r => [r[0], r[2]]),
      n = this.px ? 0 : (this.flags.champs || []).filter(c => c.paid).length;
    // What the party has done in the pixel version, and nobody has written down here: see journey.js.
    if (this.flags.esteem)
      L.push([this.flags.esteem, this.px ? 'Vessen has heard how I behaved on the way.' : 'Vessen has heard what else I have done.']);
    if (n) L.push([Math.min(n, MOST_BOUNTIES), `I have collected ${n === 1 ? 'a bounty' : `${n} bounties`} from the reeve.`]);
    return L;
  },
  /** What Vessen thinks, counted as in the pixel version: from LIKED it trusts the party, and from WARY down it does not. */
  fame() {
    return this.repute().reduce((s, r) => s + r[0], 0);
  },
  /** 1 if the party is trusted by the rules of the pixel version, -1 if it is not, and 0 in between or by the older rules. */
  trust() {
    return this.px ? standingOf({ fame: this.fame() }) : 0;
  },
  /** An answer that Vessen hears about. */
  townHears(n) {
    const was = this.fame();
    this.flags.esteem = (this.flags.esteem || 0) + n;
    this.flags.standing = this.fame();
    this.log(heardOf({ fame: this.fame() }, was), n > 0 ? 'good' : 'bad');
  },
  /** One sentence for the journal. */
  opinionOf() {
    return opinion({ fame: this.fame() });
  },
  standing() {
    return Math.max(1, Math.min(20, START + this.repute().reduce((s, r) => s + r[0], 0)));
  },
  regard() {
    if (this.px) return ['Doubted', 'A stranger', 'Trusted'][this.trust() + 1];
    const n = this.standing();
    return TIERS.find(t => n >= t[0])[1];
  },
  /** The part of a price that the merchants take off, or add if it is below zero. At its best it is 15%, which keeps every price above what the same thing sells for. */
  favour() {
    if (this.px) return this.trust() * 0.1;
    return (this.standing() - START) * 0.015;
  },
  /** The favour in words, or nothing if the price is the usual one. */
  /** At the inn: why the fees are not the usual ones. */
  feeText() {
    return this.px ? whyPrice({ fame: this.fame() }, true) : '';
  },
  favourText() {
    const p = Math.round(Math.abs(this.favour()) * 1000) / 10;
    return p
      ? `Prices ${this.px ? 'outside the forge ' : ''}are ${p}% ${this.favour() > 0 ? 'lower' : 'higher'} because of ${this.px ? 'what Vessen thinks of you' : 'your standing in Vessen'}.`
      : '';
  },
  /** Says so when the town has changed its mind. */
  gossip() {
    if (this.levelId !== 'town') return;
    const now = this.px ? this.fame() : this.standing(),
      was = this.flags.standing;
    this.flags.standing = now;
    // A game from before v4.137.0 has a number from the other scale here.
    const other = this.px && !this.flags.pxStanding;
    if (this.px) this.flags.pxStanding = 1;
    if (was === undefined || was === now || other) return;
    if (this.px) return this.log(heardOf({ fame: now }, was), now > was ? 'good' : 'bad');
    this.log(
      `Your standing in Vessen has ${now > was ? 'risen' : 'fallen'} to ${now} out of 20: ${this.regard()}`,
      now > was ? 'good' : 'bad',
    );
    this.hint(
      'standing',
      'The people of Vessen remember what you do. When they think well of you, the merchants lower their prices, and when they do not, they raise them. Your journal lists what they have heard.',
    );
  },

  // ---- bounties ----
  /** Enemies with names that are still alive on a level the party has visited, but that the party has never met. */
  unheard() {
    const known = new Set((this.flags.champs || []).map(c => c.name));
    return Object.entries(this.levels)
      .filter(([id]) => id !== this.levelId)
      .flatMap(([id, L]) =>
        (L.foes || [])
          .filter(f => f.champ && !known.has(f.name))
          .map(f => ({
            name: f.name,
            m: f.m,
            at: id,
            marks: [...f.champ],
            told: 1,
          })),
      );
  },
  wanted() {
    return (this.flags.champs || []).filter(c => !c.dead);
  },
  earned() {
    return (this.flags.champs || []).filter(c => c.dead && !c.paid);
  },
  /** The reeve passes on what she has heard, and it goes into the journal. */
  postBounties() {
    const L = this.unheard();
    if (L.length) this.flags.champs = [...(this.flags.champs || []), ...L];
    return this.wanted();
  },
  claimBounties() {
    const L = this.earned(),
      n = sum(L);
    if (!L.length) return 0;
    for (const c of L) c.paid = 1;
    this.gold(n);
    this.log(`The reeve pays you ${n} gold in bounties`, 'loot');
    return n;
  },
};

/** What the reeve has to say about all this. */
export function extendRenown(N) {
  N.odile.d.start.o.splice(
    -1,
    0,
    ['I have come for a bounty.', 'claim', { if: g => g.earned().length > 0 }],
    ['Are there bounties to be had?', 'bounty', { if: g => g.q('main') > 0 && !g.flag('ended') }],
    ['What do people say about me?', 'opinion', { if: g => g.q('main') > 0 }],
  );
  Object.assign(N.odile.d, {
    opinion: {
      pure: 1,
      t: g =>
        OPINION[g.flag('ending') === 'rope' ? 'Feared' : g.regard()].replace(
          g.flag('ended') ? ' for as long as you go on fighting that bell' : '',
          '',
        ),
      o: [['I see.', 'start']],
    },
    // The text is worked out before `do` runs, so posting here is what lets it name them.
    bounty: {
      t: g => {
        const L = g.postBounties();
        return L.length
          ? `There are. Some of the things below have names of their own, and the people who got away from them remember those names very well.\n\n${L.slice(
              0,
              SHOWN,
            )
              .map(
                c =>
                  `${c.name} is ${an(MONSTERS[c.m].n.toLowerCase())} in ${LEVELS[c.at].n.replace(/^The /, 'the ')}, and I will pay ${wage(c)} gold for it. ${c.marks.map(k => MARKS[k].d).join(' ')}`,
              )
              .join(
                '\n\n',
              )}${L.length > SHOWN ? `\n\nThere are ${L.length - SHOWN} more besides. You will find them all in your journal.` : ''}\n\nBring me your word that it's done. That will be enough for me.`
          : `I pay for the ones that have names, because those are the ones that lead the others. A hundred gold for the first level, and more for every level below it.\n\nNobody has told me of one that is still alive, except perhaps in places where you haven't been yet. Ask me again when you have gone deeper.`;
      },
      o: [
        ['I will see what I can do.', null],
        ['I have another question.', 'start'],
      ],
    },
    claim: {
      t: g => {
        const L = g.earned(),
          n = g.claimBounties();
        return `She takes out a small book, and asks you to tell her how it happened. She writes down ${L.length > 1 ? 'every name' : 'the name'}: ${list(L.map(c => c.name))}. Then she draws a line through ${L.length > 1 ? 'each of them' : 'it'}, and presses quite hard.\n\n"That's ${n} gold," she says. "I'll have it read out on the green this evening. People ought to hear some good news before they go to bed."`;
      },
      o: [
        ['Thank you, Odile.', 'start'],
        ['Good night.', null],
      ],
    },
  });
}
/** The journal's note on the bounty for one enemy. */
export const bountyNote = c =>
  c.paid ? '' : c.dead ? ` The reeve owes me ${wage(c)} gold for it.` : ` The reeve will pay ${wage(c)} gold for it.`;
