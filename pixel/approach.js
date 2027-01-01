// What can be tried at the door of a room before a fight, and what it does to that fight: talking to whoever is inside, and one skill for each class.
// Plain data and no drawing. The steps of a game that use it are in skills.js.
import { COST, FOES } from './foes.js';
import { END_ROOMS } from './endrooms.js';
import { isSilent } from './themes.js';

/** Those with nothing left in them that could follow a sentence. */
const DUMB = ['hound', 'heap', 'cinder', 'slag', 'iron', 'rat', 'jelly', 'spiderling', 'spider', 'cube', 'hellhound', 'mimic', 'marrow'];
const undead = r => r.pack.filter(k => FOES[k].undead && !FOES[k].boss);
/** How many of the dead a prayer lays to rest. Somebody always stays, because a fight against nobody would never end, unless the room `mayEmpty`. */
export const restless = r =>
  Math.min(r.pack.length - (r.mayEmpty ? 0 : 1), undead(r).length, Math.max(1, Math.floor(undead(r).length / 4)));

/**
 * `opens` marks the two that open the door, in the words of their button. One of them is the last thing that is done at a door, and the party goes in after it. All others come before that.
 * `cls` is who can do it, and without it anybody can. `check` is the ability, and `p` the chance for an average score, as in story.js. `d` says what it brings,
 * `no` why it cannot work in a room, which nobody is told before trying it, and `vain` the story of that, or `deaf` if it is the silence in there, `ok` and `bad` how it went as a story, and `won` and `lost` what that means for the fight in plain words. What a success does to the enemies is in `prepare`.
 */
export const SKILLS = {
  // The only way to know what is inside before the door opens. A thief's ears are `keen`, and one is asked first.
  listen: {
    n: '{who} listens at the door',
    check: 'wis',
    p: 45,
    keen: 75,
    d: 'Tells who is inside. One person listens at each door, for free.',
    ok: '{who} puts an ear to the wood. Everybody keeps still, and soon {who} can tell who is inside.',
    bad: '{who} puts an ear to the wood, but the door is too thick. There is nothing to be heard.',
    won: 'It worked. The party knows who is inside.',
    lost: 'It failed. Nothing can be made out. Nothing else changes.',
  },
  talk: {
    n: '{who} talks to them',
    check: 'cha',
    p: 40,
    d: 'If they listen: no fight, and no gold. If not: a harder fight.',
    // Once the abbot has said whom the dead are looking for, there is something to tell them. This says nothing about who is inside.
    told: 60,
    news: 'News of the girl may stop the dead: no fight, no gold. Or a harder fight.',
    no: r =>
      r.kind !== 'crypt'
        ? 'They will not leave their post'
        : r.pack.filter(k => DUMB.includes(k)).length * 2 >= r.pack.length
          ? 'They do not understand words'
          : '',
    vain: '{who} talks to them through the closed door for a while, but nobody in there understands a word.',
    ok: '{who} asks them what they want. Nobody has ever asked them that before. They cannot explain it, but they put down their weapons and let the party through.',
    // The Bell-Sworn are alive, and have signed for what they do.
    living:
      '{who} asks them who they are doing this for. They name the people whom they have lost. Then they put down their weapons and let the party through.',
    bad: '{who} tries to be kind, but they feel insulted. They are angry now. This fight will be harder.',
    won: 'It worked. There is no fight, and the room is clear.',
    lost: 'It failed. The enemies are now stronger in this fight.',
  },
  door: {
    n: '{who} breaks the door in',
    cls: 'fighter',
    opens: 'breaks it in',
    check: 'str',
    p: 60,
    d: 'Knocks four down, and the party moves first. If it fails, the enemies do.',
    ok: 'The door bursts open and hits those who stand behind it. The closest enemies are on the floor when the fight begins.',
    bad: 'The door is strong. {who} gets it open in the end, but by then everybody inside is ready to fight.',
    won: 'It worked. The enemies are surprised. The party moves first, and the four closest enemies start the fight knocked down.',
    lost: 'It failed. Everybody inside has heard it, and the enemies move first.',
  },
  oath: {
    n: '{who} says the oath aloud',
    cls: 'paladin',
    check: 'cha',
    p: 60,
    d: 'The four weakest enemies flee for two rounds.',
    ok: '{who} says the oath in a loud voice. The weakest of them are afraid, and will not come near for two rounds.',
    bad: '{who} says the whole oath, but nobody in there is afraid of it.',
    won: 'It worked. The four weakest enemies flee for the first two rounds.',
    lost: 'It failed. No enemies flee. Nothing else changes.',
  },
  snare: {
    n: '{who} reads the tracks, and lays snares',
    cls: 'ranger',
    check: 'wis',
    p: 60,
    d: 'Four enemies are caught where they stand.',
    ok: 'The tracks in the dust show where they always walk. {who} lays snares there. Four of them are caught when the fight begins.',
    bad: 'There are no tracks here, so {who} has to guess where to lay the snares. They catch nobody.',
    won: 'It worked. Four enemies start the fight caught in snares.',
    lost: 'It failed. No enemies are caught. Nothing else changes.',
  },
  prayer: {
    n: '{who} prays for the dead',
    cls: 'cleric',
    check: 'wis',
    p: 60,
    d: 'One in four of the undead lies down for good, and at least one.',
    no: r => (isSilent(r.name) ? 'No prayer can be heard in this room' : restless(r) < 1 ? 'Nobody here can be laid to rest' : ''),
    deaf: '{who} says the whole prayer, but a spell of silence lies on the room behind the door, and nobody in there can hear it.',
    vain: '{who} says the whole prayer, but there is nobody in there whom it could lay to rest.',
    ok: '{who} says the prayer for the dead, which nobody has ever said for them. At least one of them lies down and does not get up again.',
    bad: '{who} prays through the keyhole, but the bell is so loud that the dead cannot hear it.',
    won: 'It worked. Some of the undead lie down for good, and are not in the fight.',
    lost: 'It failed. All of the undead are still there. Nothing else changes.',
  },
  marks: {
    n: '{who} reads the marks on the door',
    cls: 'mage',
    check: 'int',
    p: 60,
    d: 'Enemies are hit 10% more often, and resist spells 10% less.',
    // Only the pixel version has a screen before the fight that can show the room.
    pixel: 'Tells which room it is, and makes the enemies easier to hit.',
    ok: 'The marks are a spell that protects those inside. {who} rubs out a part of it, and the spell is broken.',
    bad: '{who} cannot read the marks, and rubs out one of them on the chance that it helps. Nothing happens.',
    won: 'It worked. Enemies are hit 10% more often, and resist spells 10% less.',
    lost: 'It failed. Enemies are no easier to hit. Nothing else changes.',
  },
  sneak: {
    n: '{who} opens the door without a sound',
    cls: 'thief',
    opens: 'opens it silently',
    check: 'dex',
    p: 60,
    d: 'The party begins unseen and moves first. If it fails, the enemies do.',
    ok: '{who} puts a drop of oil on each hinge, and the door opens without a sound. The party is inside before anybody notices.',
    bad: 'The hinges are old and rusty. They screech loudly, and everybody inside hears it.',
    won: 'It worked. The enemies are surprised. The party moves first and is unseen, and the first attack hits 20% more often.',
    lost: 'It failed. Everybody inside has heard it, and the enemies move first.',
  },
};
const BROUGHT = {
  door: 'The closest enemies will be on the floor.',
  oath: 'The weakest enemies will flee for two rounds.',
  snare: 'Four enemies will be caught in snares.',
  prayer: 'Some of the dead have lain down for good.',
  marks: 'The ward that protected them is broken.',
  sneak: 'Everybody will begin unseen, and the party moves first.',
};
/** Whether the door already stands open, because somebody has broken it in or oiled its hinges. */
export const ajar = r => triesOf(r).some(t => SKILLS[t.k]?.opens);
/** Every attempt at the door of a room so far: { k, ok, who }, and `vain` if it could not have worked there. */
export const triesOf = r => r.tries || [];
/** Whether `k` has worked at this door. */
export const worked = (r, k) => triesOf(r).some(t => t.k === k && t.ok);
/** Whether the enemies are taken by surprise. Only what is done to the door itself does that, or hardly any fight would begin with the dice. */
export const surprised = r => worked(r, 'sneak') || worked(r, 'door');
/** Whether somebody made a noise at the door for nothing, so that the enemies are ready. */
export const warned = r => !surprised(r) && triesOf(r).some(t => (t.k === 'door' || t.k === 'sneak') && !t.ok);
/** Whether the party has stood in this room already. A boss speaks to them before the fight, and after a lost fight they know whom they met. */
const wasIn = r => r.kind === 'boss' || !!r.met || !!r.worn;
/** Whether the party knows who is in the room: somebody has listened, or they were in there. */
export const knowsFoes = r => wasIn(r) || worked(r, 'listen');
/** Whether the party knows which room it is and what has to be done there: a mage has read it on the door, or they were in there. Anybody can see whose lair it is, as a party without a mage needs the warning most. */
export const knowsRoom = r => wasIn(r) || END_ROOMS[r.end]?.plain || worked(r, 'marks');
/** Each kind of enemy behind the door, with how many there are, as [kind, number]. */
export const kindsIn = pack => {
  const n = {};
  for (const k of pack) n[k] = (n[k] || 0) + 1;
  return Object.entries(n);
};
/** Who is behind the door, for a party that knows it, or ''. */
export const heard = r =>
  knowsFoes(r)
    ? kindsIn(r.pack)
        .map(([k, n]) => FOES[k].name + (n > 1 ? ` x${n}` : ''))
        .join(', ')
    : '';
/** Whether somebody has talked to them and made them angry. */
export const angry = r => triesOf(r).some(t => t.k === 'talk' && !t.ok && !t.vain);
/** What the attempts at this door mean for the fight, for the screen before it, or ''. */
export const outlook = r =>
  !triesOf(r).length
    ? ''
    : [
        ...(angry(r) ? ['They are angry, and harder to beat.'] : []),
        ...(warned(r) ? ['They have heard the party, and move first.'] : []),
        ...Object.keys(BROUGHT)
          .filter(k => worked(r, k))
          .map(k => BROUGHT[k]),
      ].join(' ') || (worked(r, 'listen') ? '' : 'Nothing that was tried has worked.');

const FOUR = 4,
  weak = (a, b) => a.max - b.max;
/** Who is still standing behind the door: a prayer that worked has laid the weakest of the undead to rest. */
export const stillUp = r => split(r)[0];
/** Whom a prayer has laid to rest, and what they were worth. */
export function laidToRest(r) {
  const pack = split(r)[1];
  return { pack, worth: pack.reduce((n, k) => n + (COST[k] || 12), 0) };
}
function split(r) {
  if (!worked(r, 'prayer')) return [r.pack, []];
  const gone = r.pack
    .map((k, i) => [k, i])
    .filter(([k]) => FOES[k].undead && !FOES[k].boss)
    .sort((a, b) => FOES[a[0]].hp - FOES[b[0]].hp)
    .slice(0, restless(r))
    .map(q => q[1]);
  return [r.pack.filter((_, i) => !gone.includes(i)), r.pack.filter((_, i) => gone.includes(i))];
}
/** Changes a new fight by everything that was achieved at the door. The dead lie down first, so that nothing else is spent on them, and snares catch those who still stand. */
export function prepare(F, r) {
  const did = k => worked(r, k);
  if (did('prayer')) {
    const gone = F.foes
      .filter(f => !f.boss && f.undead)
      .sort(weak)
      .slice(0, restless(r));
    F.units = F.units.filter(u => !gone.includes(u));
  }
  const [x, y] = F.door || [0, 0],
    L = F.foes.filter(f => !f.boss),
    near = [...L].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  if (did('door')) for (const f of near.slice(0, FOUR)) f.prone = 1;
  if (did('snare')) for (const f of [...near.filter(f => !f.prone), ...near.filter(f => f.prone)].slice(0, FOUR)) f.stuck = 1;
  if (did('oath')) for (const f of L.sort(weak).slice(0, FOUR)) f.turned = 2;
  if (did('marks'))
    for (const f of F.foes) {
      f.ac += 2;
      f.sv = Math.max(5, f.sv - 10);
    }
  if (did('sneak')) for (const h of F.heroes) h.hidden = 1;
  return F;
}
