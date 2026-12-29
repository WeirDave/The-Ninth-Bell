// How an attempt at a door is told. Each result has several texts, because a party stands before some forty doors in one game.
// Plain data and pure functions. What an attempt is, and what comes of it, is in approach.js, which also has the first text of each.
import { SKILLS } from './approach.js';
import { FOES } from './foes.js';

/**
 * By what is tried, and by how it went: `ok` or `bad`. For talking there are also `living`, which replaces `ok` for the Bell-Sworn, and
 * `girl` and `lost child`, which replace `ok` and `bad` for the dead once the party knows whom they are looking for.
 * Below the plain words about the fight there is room for four lines, with a long name in them.
 */
export const TOLD = {
  listen: {
    ok: [
      `{who} hears something moving in there, and listens until it is clear who it is.`,
      `{who} listens to the sounds behind the door, and counts how many there are.`,
    ],
    bad: [
      `{who} listens for a long time, but no sound comes through this door.`,
      `{who} hears somebody breathing, but it is only the rest of the party.`,
    ],
  },
  talk: {
    ok: [
      `{who} asks them what they want. They cannot explain it, but they put down their weapons and let the party through.`,
      `{who} greets them kindly and says that nobody has to fight. They think about it for a while. Then they let the party through.`,
      `{who} shows them two empty hands, so that they can see that nobody wants to hurt them. They let the party through.`,
    ],
    living: [
      `{who} asks what they were promised. As they tell it, they notice that they no longer believe it. They let the party through.`,
      `{who} sits down and lets them talk. One of them tells about a dead son called Peter. After that nobody wants to fight, and they put down their weapons.`,
    ],
    bad: [
      `{who} tells them to be reasonable, and they do not like to be spoken to like that. They are angry now, and this fight will be harder.`,
      `{who} calls one of them by the wrong name, and they are hurt by it. They are angry now, and this fight will be harder.`,
    ],
    girl: [
      `{who} tells them that the party is on its way to the lost girl. They all nod. They want her to be found, and they let the party through.`,
      `{who} promises them that the party will look after the girl. They believe it, and they let the party through.`,
      `{who} tells them where the girl is. They have looked for her everywhere else. They are grateful, and they let the party through.`,
    ],
    'lost child': [
      `{who} says that the child has been found. They want to see her, but she is not there. They are angry now, and this fight will be harder.`,
      `{who} tells them that the party is going to the child, but they do not believe it. They are angry now, and this fight will be harder.`,
      `{who} tells them not to worry about the child. They think that nobody cares about her. They are angry now, and this fight will be harder.`,
    ],
  },
  door: {
    ok: [
      `{who} runs at the door and breaks it down. It falls on those who stood nearest to it.`,
      `{who} kicks the door beside the lock, where the wood is rotten. It flies open and knocks down the closest of them.`,
    ],
    bad: [
      `{who} runs at the door, but it has to be pulled open. By the time that somebody notices, everybody inside is ready to fight.`,
      `{who} needs two blows to break the lock. Everybody inside has heard the first one, and they are ready to fight.`,
    ],
  },
  oath: {
    ok: [
      `{who} says the oath quietly and firmly. The weakest of them are afraid of it, and they back away for two rounds.`,
      `{who} has hardly begun to say the oath when the weakest of them turn away in fear. They stay away for two rounds.`,
    ],
    bad: [
      `{who} says the oath to the end, but it makes no difference to them.`,
      `{who} is in the middle of the oath when the bell rings. It is so loud that nobody inside hears the rest.`,
    ],
  },
  snare: {
    ok: [
      `{who} sees from the dust where they walk most often, and lays the snares there. Four of them are caught when the fight begins.`,
      `They always walk round the room in the same way, so {who} knows where to lay the snares. Four of them are caught when the fight begins.`,
    ],
    bad: [
      `{who} lays the snares with care, but in the wrong places. They catch nobody.`,
      `There are too many tracks here. The ones that {who} follows were made by a rat. The snares catch nobody.`,
    ],
  },
  prayer: {
    ok: [
      `{who} says the prayer slowly and clearly. The dead in there hear it, and at least one of them lies down for good.`,
      `{who} says a bedtime prayer that every child in Vessen knows. At least one of the dead remembers it, and lies down for good.`,
    ],
    bad: [
      `{who} forgets the words in the third verse and has to begin again. The dead have stopped listening.`,
      `{who} says the prayer and waits, but none of the dead lies down.`,
    ],
  },
  marks: {
    ok: [
      `{who} reads the spell on the door backwards, and that breaks it. It does not protect those inside any more.`,
      `{who} knows this spell. Every mage learns early how to break it. It does not protect those inside any more.`,
    ],
    bad: [
      `{who} reads the marks twice. They are no spell, and only say "Mind the step". Nothing happens.`,
      `{who} rubs out a part of the spell, but it writes itself again at once. Those inside are still protected.`,
    ],
  },
  sneak: {
    ok: [
      `{who} opens the lock quietly and pushes the door open very slowly. Nobody inside notices it until it is too late.`,
      `{who} lifts the door a little, so that the hinges do not creak. The party is inside before anybody notices.`,
    ],
    bad: [
      `{who} opens the door without a sound, but it knocks over a bucket that stands behind it. Everybody inside hears that.`,
      `{who} is about to open the door when one of the enemies opens it from inside. Now they all know that the party is here.`,
    ],
  },
};
const half = (r, of) => r.pack.filter(of).length * 2 >= r.pack.length;
/** Whether most of those inside are living people who have sworn themselves to the bell. */
export const areSworn = r => half(r, k => k === 'sworn');
/** Whether most of those inside are dead, and so are looking for the girl. */
export const areDead = r => !areSworn(r) && half(r, k => FOES[k].undead);

/** The texts for one result. "Nobody has ever asked" is only true once, so that one is left out here and told by `tell`. */
export const textsOf = (k, how) => [...(SKILLS[k][how] && !(k === 'talk' && how === 'ok') ? [SKILLS[k][how]] : []), ...TOLD[k][how]];
/** How it went, with a text that this game has not used for as long as possible. It uses no dice of the game, so nothing else in it changes. */
export function tell(S, r, k, ok, name, knows = false) {
  const H = (S.heard ||= {}),
    talk = k === 'talk';
  const how = talk && knows && areDead(r) ? (ok ? 'girl' : 'lost child') : talk && ok && areSworn(r) ? 'living' : ok ? 'ok' : 'bad';
  const at = `door*${k}*${how}`,
    n = H[at] || 0,
    L = textsOf(k, how);
  H[at] = n + 1;
  const first = talk && how === 'ok' && !n,
    start = S.seed % L.length;
  return (first ? SKILLS.talk.ok : L[(start + n) % L.length]).replaceAll('{who}', name);
}
