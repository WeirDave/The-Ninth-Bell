// What can be tried at the door of a room before a fight, and what it does to that fight: talking to whoever is inside, and one skill for each class.
// Plain data and no drawing. The steps of a game that use it are in skills.js.
import { FOES } from './foes.js';

/** Those with nothing left in them that could follow a sentence. */
const DUMB = ['hound', 'heap', 'cinder', 'slag', 'iron'];
const undead = r => r.pack.filter(k => FOES[k].undead && !FOES[k].boss);
/** How many of the dead a prayer lays to rest. Somebody always stays, because a fight against nobody would never end. */
export const restless = r => Math.min(r.pack.length - 1, undead(r).length, Math.max(1, Math.floor(undead(r).length / 4)));

/**
 * `cls` is who can do it, and without it anybody can. `check` is the ability, and `p` the chance for an average score, as in story.js. `d` says what it brings,
 * `no` why it cannot work in a room, which nobody is told before trying it, and `vain` the story of that, `ok` and `bad` how it went as a story, and `won` and `lost` what that means for the fight in plain words. What a success does to the enemies is in `prepare`.
 */
export const SKILLS = {
  // The only way to know what is inside before the door opens. A thief's ears are `keen`, and one is asked first.
  listen: {
    n: '{who} listens at the door', check: 'wis', p: 45, keen: 75, d: 'Tells who is inside. Free: whoever listens can still try something else.',
    ok: '{who} puts an ear to the wood, and holds up a hand. Everybody stops breathing. Some of those inside stopped long ago.',
    bad: '{who} puts an ear to the wood, and hears a heart beating. It is the one that came along.',
    won: 'It worked. The party knows who is inside.',
    lost: 'It failed. Nothing can be made out. Nothing else changes.',
  },
  talk: {
    n: '{who} talks to them', check: 'cha', p: 40, d: 'If they listen: no fight, and no gold. If not: a harder fight.',
    no: r => r.kind !== 'crypt' ? 'They will not leave their post' : r.pack.filter(k => DUMB.includes(k)).length * 2 >= r.pack.length ? 'They do not understand words' : '',
    vain: '{who} talks to the closed door for a while. The door is a good listener. Nobody else is.',
    ok: '{who} asks them what they want. Nobody has ever asked. They have no words for it, but they put down what they are holding, stand aside, and let the party through.',
    // The Bell-Sworn are alive, and have signed for what they do.
    living: '{who} asks them who they are doing this for. It takes a while, and there are a good many names. Then they put down what they are holding, stand aside, and let the party through.',
    bad: '{who} says something kind, and it is the wrong thing. They are angry now. This fight will be harder.',
    won: 'It worked. There is no fight, and the room is clear.',
    lost: 'It failed. The enemies are now stronger in this fight.',
  },
  door: {
    n: '{who} breaks the door in', cls: 'fighter', check: 'str', p: 65, d: 'The four enemies closest to the door are knocked down.',
    ok: 'The door goes in, and takes everybody behind it along. The closest enemies are on the floor when the fight begins.',
    bad: 'It is a very good door. {who} gets it open in the end, but by then nobody inside is surprised.',
    won: 'It worked. The four closest enemies start the fight knocked down.',
    lost: 'It failed. No enemies are knocked down. Nothing else changes.',
  },
  oath: {
    n: '{who} says the oath aloud', cls: 'paladin', check: 'cha', p: 65, d: 'The four weakest enemies flee for two rounds.',
    ok: '{who} says every word of it, and means every word. The weakest of them back away, and will not come near for two rounds.',
    bad: '{who} says every word of it. They wait politely until it is over. It has not changed their minds.',
    won: 'It worked. The four weakest enemies flee for the first two rounds.',
    lost: 'It failed. No enemies flee. Nothing else changes.',
  },
  snare: {
    n: '{who} reads the tracks, and lays snares', cls: 'ranger', check: 'wis', p: 65, d: 'Four enemies are caught where they stand.',
    ok: 'They walk the same way every night, and the dust shows it. {who} lays a loop of cord on each path. Four of them are caught when the fight begins.',
    bad: 'The dust has been swept. {who} guesses, and guesses wrong. The snares catch nobody.',
    won: 'It worked. Four enemies start the fight caught in snares.',
    lost: 'It failed. No enemies are caught. Nothing else changes.',
  },
  prayer: {
    n: '{who} prays for the dead', cls: 'cleric', check: 'wis', p: 65, d: 'One in four of the undead lies down for good, and at least one.',
    no: r => restless(r) < 1 ? 'Nobody here can be laid to rest' : '',
    vain: '{who} says the whole prayer through the keyhole. Inside, nobody lies down.',
    ok: '{who} says the prayer that somebody should have said long ago. Inside, there is a sigh, and something settles on the floor and does not get up again.',
    bad: '{who} prays through the keyhole. The bell is louder.',
    won: 'It worked. Some of the undead are gone before the fight.',
    lost: 'It failed. All of the undead are still there. Nothing else changes.',
  },
  marks: {
    n: '{who} reads the marks on the door', cls: 'mage', check: 'int', p: 65, d: 'Enemies are hit 10% more often, and resist spells 10% less.',
    ok: 'It is a ward, and there is a spelling mistake in it. {who} rubs out one letter. Whatever protected them in there is gone.',
    bad: 'It is a ward, or a list of vegetables. {who} rubs out one letter to be safe. Nothing happens.',
    won: 'It worked. Enemies are hit 10% more often, and resist spells 10% less.',
    lost: 'It failed. Enemies are no easier to hit. Nothing else changes.',
  },
  sneak: {
    n: '{who} opens the door without a sound', cls: 'thief', check: 'dex', p: 65, d: 'Everybody begins unseen. The first attack hits 20% more often.',
    ok: 'A drop of oil on each hinge, and a hand held up for silence. Everybody is inside before anybody turns round.',
    bad: 'The hinge has waited three hundred years for this moment, and it screams.',
    won: 'It worked. Everybody starts the fight unseen, and the first attack hits 20% more often.',
    lost: 'It failed. Nobody starts the fight unseen. Nothing else changes.',
  },
};
const BROUGHT = {
  listen: 'The party heard who is inside.',
  door: 'The closest enemies will be on the floor.', oath: 'The weakest enemies will flee for two rounds.', snare: 'Four enemies will be caught in snares.',
  prayer: 'Some of the dead have lain down for good.', marks: 'The ward that protected them is broken.', sneak: 'Everybody will begin unseen.',
};
/** Every attempt at the door of a room so far: { k, ok, who }, and `vain` if it could not have worked there. */
export const triesOf = r => r.tries || [];
/** Whether `k` has worked at this door. */
export const worked = (r, k) => triesOf(r).some(t => t.k === k && t.ok);
/** Whether something that worked at the door takes the enemies by surprise. Listening alone does not. */
export const surprised = r => triesOf(r).some(t => t.ok && t.k !== 'listen');
/** Who is behind the door, for a party that has heard them, or ''. */
export const heard = r => { if (!worked(r, 'listen')) return ''; const n = {}; for (const k of r.pack) n[k] = (n[k] || 0) + 1; return Object.keys(n).map(k => FOES[k].name + (n[k] > 1 ? ` x${n[k]}` : '')).join(', '); };
/** Whether somebody has talked to them and made them angry. */
export const angry = r => triesOf(r).some(t => t.k === 'talk' && !t.ok && !t.vain);
/** What the attempts at this door mean for the fight, for the screen before it, or ''. */
export const outlook = r => !triesOf(r).length ? '' : [...(angry(r) ? ['They are angry, and harder to beat.'] : []), ...Object.keys(BROUGHT).filter(k => worked(r, k)).map(k => BROUGHT[k])].join(' ') || 'Nothing that was tried has worked.';

const FOUR = 4, weak = (a, b) => a.max - b.max;
/** Changes a new fight by everything that was achieved at the door. The dead lie down first, so that nothing else is spent on them, and snares catch those who still stand. */
export function prepare(F, r) {
  const did = k => worked(r, k);
  if (did('prayer')) { const gone = F.foes.filter(f => !f.boss && f.undead).sort(weak).slice(0, restless(r)); F.units = F.units.filter(u => !gone.includes(u)); }
  const [x, y] = F.door || [0, 0], L = F.foes.filter(f => !f.boss), near = [...L].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  if (did('door')) for (const f of near.slice(0, FOUR)) f.prone = 1;
  if (did('snare')) for (const f of [...near.filter(f => !f.prone), ...near.filter(f => f.prone)].slice(0, FOUR)) f.stuck = 1;
  if (did('oath')) for (const f of L.sort(weak).slice(0, FOUR)) f.turned = 2;
  if (did('marks')) for (const f of F.foes) { f.ac += 2; f.sv = Math.max(5, f.sv - 10); }
  if (did('sneak')) for (const h of F.heroes) h.hidden = 1;
  return F;
}
