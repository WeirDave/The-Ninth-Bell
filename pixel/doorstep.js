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
      `There are sounds in there that a wall does not make. {who} tells them apart, one by one, without hurrying.`,
      `{who} listens, and counts on one hand, and then on the other. It is better to know beforehand.`,
    ],
    bad: [
      `{who} listens for a long time. It is a thick door, and it keeps things to itself.`,
      `{who} hears somebody breathing, and is quite sure of it, until the party is asked to hold its breath.`,
    ],
  },
  talk: {
    ok: [
      `{who} asks them what they want. They have no words for it, but they put down what they are holding, and let the party through.`,
      `{who} says good evening, and means it. They look past the party, one after another, and then at the floor. Then they move over.`,
      `{who} holds out two empty hands. They look at the hands, and then behind {who}, and then at one another. They stand aside.`,
    ],
    living: [
      `{who} asks what they were promised. They tell it, one after another, and it sounds different out loud. After a while somebody opens the door, and they stand aside.`,
      `{who} sits down on the step and waits. In the end one of them comes over, and talks about a boy called Peter. The others put down their weapons to listen.`,
    ],
    bad: [
      `{who} asks them to be reasonable. They were, for a long time, and it did not help. They are angry now, and this fight will be harder.`,
      `{who} gets a name wrong. It is a small thing, but they have very few things left. They are angry now, and this fight will be harder.`,
    ],
    girl: [
      `{who} tells them that it is a girl of nine, and that the party is on its way to her. They nod, all together. One of them holds out a hand, to show how tall. Then they make room.`,
      `{who} says that somebody is going to fetch her. They look at the party's boots, as people look at the boots of those who go out on the ice. Then they stand aside.`,
      `{who} tells them where she is. They have looked everywhere else. They let the party through, and somebody pats {who} on the shoulder with a very cold hand.`,
    ],
    'lost child': [
      `{who} says that the child has been found. They crowd round to see her, and she is not there. They are angry now, and this fight will be harder.`,
      `{who} tells them that somebody is going to her. They have been told that before. They are angry now, and this fight will be harder.`,
      `{who} tells them not to worry. They have worried for forty nights, and it is all that they have. They are angry now, and this fight will be harder.`,
    ],
  },
  door: {
    ok: [
      `{who} asks everybody to stand back, and then there is no door. It is lying on the floor inside, and so are those who stood nearest.`,
      `{who} kicks it once beside the lock, where the wood is oldest. The door meets the closest of them, and keeps going.`,
    ],
    bad: [
      `{who} takes a run at it. The door opens outwards. By the time that this has been understood, everybody inside is on their feet.`,
      `The first blow breaks the silence, and the second one breaks the lock. In between, everybody inside has got up to see who it is.`,
    ],
  },
  oath: {
    ok: [
      `{who} says it quietly, and the whole passage goes still. The weakest of them seem to remember something, and back away from it.`,
      `{who} gets as far as the second line. The weakest of them once swore something themselves, and they cannot look. They turn away for two rounds.`,
    ],
    bad: [
      `{who} says every word of it. Somebody inside coughs. It has not changed their minds.`,
      `{who} is halfway through when the bell rings. Two strokes, and a rest. Nobody inside has heard the end of it.`,
    ],
  },
  snare: {
    ok: [
      `{who} finds the places where the dust is thin, and lays a cord across each of them. Four of them walk into it, as they walk into everything.`,
      `There is a worn path round the room, and it never changes. {who} has known deer with more sense. Four of them are caught when the fight begins.`,
    ],
    bad: [
      `{who} lays the loops very neatly, just where anybody would walk who was alive. The snares catch nobody.`,
      `There are too many tracks, and they all cross. {who} picks the best of them, and it belongs to a rat. The snares catch nobody.`,
    ],
  },
  prayer: {
    ok: [
      `{who} says it slowly, with a pause wherever a name should be. In one of the pauses somebody inside lies down, as if a bed had been offered.`,
      `{who} says the prayer for those who have stayed up too late. It is meant for children. Inside, something is put down with great care, and is not picked up again.`,
    ],
    bad: [
      `{who} loses the thread in the third verse, and begins again. Inside, they have stopped listening.`,
      `{who} prays, and waits. Somebody inside clears a throat, politely, as if to say that they are busy.`,
    ],
  },
  marks: {
    ok: [
      `{who} reads the ward backwards, and it comes undone like a knitted sleeve. Whatever protected them in there is gone.`,
      `{who} knows this ward. It is on page nine of the first book that every mage is given, and page ten says how to break it.`,
    ],
    bad: [
      `{who} reads the marks twice, to be sure. They say "Mind the step". Nothing happens.`,
      `{who} rubs out one letter, and the next one moves up to take its place. It goes on like that for some time.`,
    ],
  },
  sneak: {
    ok: [
      `{who} talks to the lock for a moment, and leans on the door as one leans on a friend. Nobody inside turns round until it is too late.`,
      `{who} lifts the door a little on its hinges, so that it has nothing to complain about. Everybody is inside before anybody turns round.`,
    ],
    bad: [
      `{who} opens the door without a sound. The bucket behind it does not take part in this.`,
      `{who} has one hand on the latch when it opens from the other side. For a moment nobody moves. Then everybody does.`,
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
