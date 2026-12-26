// What can be tried at the door of a room before a fight, and what it does to that fight: talking to whoever is inside, and one skill for each class.
// Plain data and no drawing. The steps of a game that use it are in skills.js.
import { FOES } from './foes.js';

/** Those with nothing left in them that could follow a sentence. */
const DUMB = ['hound', 'heap', 'cinder', 'slag', 'iron'];
const undead = r => r.pack.filter(k => FOES[k].undead && !FOES[k].boss);
/** How many of the dead a prayer lays to rest. Somebody always stays, because a fight against nobody would never end. */
export const restless = r => Math.min(r.pack.length - 1, undead(r).length, Math.max(1, Math.floor(undead(r).length / 4)));

/**
 * `s` is the name in short. `cls` is who can do it, and without it anybody can. `check` is the ability, and `p` the chance for an average score, as in story.js. `d` says what it brings,
 * `no` why it cannot be tried in a room, and `ok` and `bad` how it went. What a success does to the enemies is in `prepare`.
 */
export const SKILLS = {
  talk: {
    s: 'Talk', n: '{who} talks to them', check: 'cha', p: 40, d: 'If they listen: no fight, and no gold. If not: a harder fight.',
    no: r => r.kind !== 'crypt' ? 'They will not leave their post' : r.pack.filter(k => DUMB.includes(k)).length * 2 >= r.pack.length ? 'They do not understand words' : '',
    ok: '{who} asks them what they want. Nobody has ever asked. They have no words for it, but they put down what they are holding, stand aside, and let the party through.',
    bad: '{who} says something kind, and it is the wrong thing. They are angry now. This fight will be harder.',
  },
  door: {
    s: 'Door', n: '{who} breaks the door in', cls: 'fighter', check: 'str', p: 65, d: 'The four enemies closest to the door are knocked down.',
    ok: 'The door goes in, and takes everybody behind it along. The closest enemies are on the floor when the fight begins.',
    bad: 'It is a very good door. {who} gets it open in the end, but by then nobody inside is surprised.',
  },
  oath: {
    s: 'Oath', n: '{who} says the oath aloud', cls: 'paladin', check: 'cha', p: 65, d: 'The four weakest enemies flee for two rounds.',
    ok: '{who} says every word of it, and means every word. The weakest of them back away, and will not come near for two rounds.',
    bad: '{who} says every word of it. They wait politely until it is over. It has not changed their minds.',
  },
  snare: {
    s: 'Snares', n: '{who} reads the tracks, and lays snares', cls: 'ranger', check: 'wis', p: 65, d: 'Four enemies are caught where they stand.',
    ok: 'They walk the same way every night, and the dust shows it. {who} lays a loop of cord on each path. Four of them are caught when the fight begins.',
    bad: 'The dust has been swept. {who} guesses, and guesses wrong. The snares catch nobody.',
  },
  prayer: {
    s: 'Prayer', n: '{who} prays for the dead', cls: 'cleric', check: 'wis', p: 65, d: 'One in four of the undead lies down for good, and at least one.',
    no: r => restless(r) < 1 ? 'Nobody here can be laid to rest' : '',
    ok: '{who} says the prayer that somebody should have said long ago. Inside, there is a sigh, and something settles on the floor and does not get up again.',
    bad: '{who} prays through the keyhole. The bell is louder.',
  },
  marks: {
    s: 'Marks', n: '{who} reads the marks on the door', cls: 'mage', check: 'int', p: 65, d: 'Enemies are hit 10% more often, and resist spells 10% less.',
    ok: 'It is a ward, and there is a spelling mistake in it. {who} rubs out one letter. Whatever protected them in there is gone.',
    bad: 'It is a ward, or a list of vegetables. {who} rubs out one letter to be safe. Nothing happens.',
  },
  sneak: {
    s: 'Silence', n: '{who} opens the door without a sound', cls: 'thief', check: 'dex', p: 65, d: 'Everybody begins unseen. The first attack hits 20% more often.',
    ok: 'A drop of oil on each hinge, and a hand held up for silence. Everybody is inside before anybody turns round.',
    bad: 'The hinge has waited three hundred years for this moment, and it screams.',
  },
};
/** What the attempt at this door means for the fight, for the screen before it, or ''. */
export const outlook = r => !r.tried ? '' : r.tried.ok ? {
  door: 'The closest enemies will be on the floor.', oath: 'The weakest enemies will flee for two rounds.', snare: 'Four enemies will be caught in snares.',
  prayer: 'Some of the dead have lain down for good.', marks: 'The ward that protected them is broken.', sneak: 'Everybody will begin unseen.',
}[r.tried.k] || '' : r.tried.k === 'talk' ? 'They are angry, and harder to beat.' : 'That did not work. There is only one attempt for each room.';

const FOUR = 4, weak = (a, b) => a.max - b.max;
/** Changes a new fight by what was achieved at the door. */
export function prepare(F, r) {
  const T = r.tried; if (!T?.ok) return F; const [x, y] = F.door || [0, 0], L = F.foes.filter(f => !f.boss), near = [...L].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  if (T.k === 'door') for (const f of near.slice(0, FOUR)) f.prone = 1;
  if (T.k === 'snare') for (const f of near.slice(0, FOUR)) f.stuck = 1;
  if (T.k === 'oath') for (const f of L.sort(weak).slice(0, FOUR)) f.turned = 2;
  if (T.k === 'prayer') { const gone = L.filter(f => f.undead).sort(weak).slice(0, restless(r)); F.units = F.units.filter(u => !gone.includes(u)); }
  if (T.k === 'marks') for (const f of F.foes) { f.ac += 2; f.sv = Math.max(5, f.sv - 10); }
  if (T.k === 'sneak') for (const h of F.heroes) h.hidden = 1;
  return F;
}
