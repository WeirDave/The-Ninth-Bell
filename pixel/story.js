// Every word of the campaign, as plain data, with the few pure helpers that read it.
//
// What is true, so that a new line does not contradict an old one:
//   Three hundred years ago Ysolde Morrow, aged nine, drowned at the river gate. Her father Halvard had taught her what to do
//   if she was lost: find a bell, ring it (two short pulls and a rest), and stay there until he comes. She has been ringing the
//   ninth bell ever since. He never came, because casting bells had made him deaf. He works a few steps away from her, making
//   louder and louder bells for her to hear. The first abbot hung eight bells in the tower to cover the sound.
//   Forty nights ago Abbot Corvane had the tongues of the eight taken out, so that he could hear the ninth. The dead heard it too.
//   They are not attacking Vessen: a child is lost, and they have come out to look for her. They knock, and nobody understands.
//   The abbot's list names the living who have died since then. Mrs Pell on it is the mother of Pell, and wanted him to be a cleric. She went
//   out on the third night to see who was knocking, and since then she comes home and looks for the child under the counter.
//   It is the middle of winter, and it stays winter until the story ends: the eight fell silent with the first snow.
//   Every level has an old lantern. A lit one carries people to the door of the inn, and the abbey gate leads back to it. Only Pell knows how
//   they are lit, because it is written on the back of the recipe for his potions, and he does not tell just anybody.
//   The flag `lantern` is set in saga.js when the party looks at a dark one. `pellno` and `lesson` last until the next room is won.
//   The fifth letter went out with a purse of 160 gold pieces and two healing potions, which is what a new game begins with.
//   Halvard's tenth bell, which is nearly finished, will be loud enough to call the living as well.
//
// A conversation: { n, who, area, start, nodes: { id: { t, o: [option] } } }. TALK, EVENTS and BOSS all use this format.
//   t       text, or a list of { if, t, b } of which the first that fits is used. `b` is what is said instead of `t` once that has been
//           heard, where the answers would make no sense without a reminder. Past the first words it is only for parts that are asked for again.
//   again, back  beside `nodes`: short lines for coming back to the first words, within one visit and on a later one. They are used in
//           turn, so that nobody gives the same greeting twice. They have to be true at any time in the story.
//           An event has them if the party can come back to it, and then they say enough for the answers to make sense.
//   since   beside `nodes`: the event or the note came with a later version, so games that began before it leave it out. See `deal`.
//   re      on one of the first words in town and on an option: the option answers those words. It is shown only while they are, and it comes
//           first. Without it the party would be asked something and could only change the subject. With a `b` they are asked until they answer.
//   option  { n, to, if, need, p, check, ok, bad, fx, later }
//           if: hidden unless it holds. need: { cls | gold | potion | flag }; a missing flag hides the answer, the others only bar it.
//           p: chance of `ok`, or else `bad`, always a multiple of 5, so that it is a roll on a twenty-sided die; `ok` without p always happens. Both close the conversation after what they say.
//           check: the ability that `p` is a check of, as in party.js. `p` is the chance for an average score. Every `p` has one.
//           fx: happens when the answer is chosen, without a word, so what it leads to must tell it. A price is a negative number in
//           an effect, never taken by `need` itself.
//           later: 1 on a way out means that the party can come back, so the thing in the hall is not used up.
//           fx.past, only in past.js: the party gets what an earlier game has left.
//           own: 1, only in tales.js: the one whose story it is acts, and nobody else.
//   a condition { flag, not, depth, cls, many } holds when all of its parts do. depth is the deepest level reached, and `many` asks for two or more
//           living people in the party. `flag` and `not` can be lists:
//           then all of those flags are needed, or none of them may be set.
import { isA, partsOf } from './classes.js';
import { TALES, taleIn, ownerOf, named, talesAfter } from './tales.js';
import { PAST, waiting, named as withPast } from './past.js';

export const INTRO = [
  `For three hundred years, the eight bells of the Abbey of Saint Orrin told the town of Vessen when to get up, when to pray and when to go to bed. Nobody ever asked why there were so many of them, or why they were so loud.`,
  `Forty nights ago, on the night of the first snow, the eight bells fell silent, and a ninth bell began to ring. There is no ninth bell in the tower. The sound came from deep under the ground.`,
  `The abbot and his monks went down to look for it, and hardly any came back. Then the dead got up. They walked to the houses where they used to live, and they knocked. On the second night they knocked harder.`,
  `Odile Marrick, the reeve of Vessen, wrote five letters. Four of them asked for soldiers, and no soldiers came. The fifth asked for anybody at all. Now it is the middle of winter, and the river is frozen from bank to bank. This evening, one person came in through the gate, out of the snow, with that letter. Who was it?`,
];
/** Told once there is somebody to tell it about. It accounts for the gold and the potions that a new game begins with. */
export const ARRIVAL = `{hero} has carried the fifth letter through the snow for three days. It came in a parcel, with 160 gold pieces that were collected from door to door, and two healing potions from the chapel. "This is for hiring help," Odile Marrick had written. "If you have not run off with it, you are the person we need."`;

export const AREAS = {
  undercroft: { n: 'The Undercroft', d: 'Where the abbey buried its monks, its neighbours and its secrets.' },
  ossuary: { n: 'The Ossuary', d: 'Where the bones go when the Undercroft is full. It has been full for a long time.' },
  foundry: { n: 'The Foundry', d: 'Older than the abbey, which was built on top of it as a lid is put on a pot.' },
};

export const LEVELS = {
  1: { n: 'The Ninth Row', area: 'undercroft', d: 'Most of the graves are open, and the earth has been pushed out from below.' },
  2: { n: "The Prior's Table", area: 'undercroft', d: 'Somebody has swept the floor here. Somewhere ahead, a chair scrapes on stone.' },
  3: { n: 'The House of Bones', area: 'ossuary', d: 'The skulls on the shelves have all been turned to face the stairs.' },
  4: { n: "The Abbot's Choir", area: 'ossuary', d: 'Small bells hang from the ceiling by the dozen. An old man is praying, not far away.' },
  5: { n: 'The Casting Floor', area: 'foundry', d: 'The air is hot, and the furnaces are lit. A hammer is falling, slow and steady.' },
  6: { n: 'The Ninth Bell', area: 'foundry', d: 'Two short strokes and a rest. The bell is very close now, and so is the hammer.' },
};

// ---- the town ----
/** What Odile says and pays for the prior, once she has been told to keep half. From then on a blessing at the chapel is free: see market.js. */
const KEPT = {
  say: `She counts the coins into two bags, and one of them goes back into the chest. "Seed," she says. "I have told Brother Anselm whose idea it was. He was very nearly speechless."`,
  fx: { flag: 'paid1', gold: 40 },
};
export const TALK = {
  odile: {
    n: 'Odile Marrick',
    role: 'Reeve of Vessen',
    who: 'odile',
    start: 'a',
    again: [
      `What else do you need from me?`,
      `Ask, while I am standing still. It does not happen often.`,
      `Is there more? I have time, as long as nobody knocks.`,
      `Go on. I would rather answer questions than count doors.`,
    ],
    back: [
      `There you are. What do you need?`,
      `She looks up from a list of names, and puts it away. "Yes?" she says.`,
      `Still here, all of you. Good. What is it?`,
    ],
    nodes: {
      a: {
        t: [
          {
            if: { flag: 'corvane', not: 'paid2' },
            t: `The small bells stopped last night, and the big one did not. I sat up and counted. Two short strokes and a rest, all night long. Tell me what you found down there, and do not make it gentle.`,
            b: `You still have not told me who is ringing it.`,
          },
          {
            if: { flag: 'prior', not: 'paid1' },
            t: `Sit down, all of you. There is soup. I can see by your faces that somebody has died who was dead already, and I would like to know who.`,
            b: `You were going to tell me who has died down there.`,
          },
          {
            re: 'father',
            k: 'f',
            if: { flag: 'founder' },
            t: `The hammer has stopped. I had never noticed it until it did. But the bell has not. Two short strokes and a rest. She is still waiting for somebody, then, and I do not think that it is me.`,
          },
          {
            re: 'deep',
            if: { depth: 5 },
            t: `Nobody has ever come back from as deep as that. I would ask what it is like, but I have to stand on this green every evening and look calm.`,
          },
          { re: 'count', if: { depth: 1 }, t: `You came back up. I count the living every morning now, and I was hoping to count you.` },
          {
            re: 'gate',
            if: { flag: 'odile' },
            t: `You have not gone yet, and I am not hurrying you. The gate is not locked, by the way. We did try locking it.`,
          },
          // Whoever goes to the inn first does not come to her alone. It is the same greeting, so it is not said again to a party that has grown since.
          {
            k: '5',
            if: { many: 1 },
            t: `So somebody did answer the fifth letter, and brought the money along with it. I asked for anybody at all, and I had got as far as hoping for one. Forgive me for counting you twice. I have not slept through a night since the bell began, and I no longer trust my own sums.`,
          },
          {
            t: `So somebody did answer the fifth letter, and brought the money along with it. I had hoped there would be more of you. Forgive me, that was unkind. I have not slept through a night since the bell began, and I no longer notice when I am being rude.`,
          },
        ],
        o: [
          { re: 'father', n: 'It is her father she is waiting for.', to: 'father' },
          { re: 'deep', n: 'It is hot down there, and very loud.', to: 'deep' },
          { re: 'count', n: 'Count us again tomorrow.', to: 'count' },
          { re: 'gate', n: 'Why did locking the gate not help?', to: 'gate' },
          { n: 'Prior Aldous has fallen. We have his key.', to: 'key', if: { flag: 'prior', not: 'paid1' } },
          { n: 'It is a child who is ringing the bell.', to: 'child', if: { flag: 'corvane', not: 'paid2' } },
          { n: 'We found your soldiers.', to: 'soldiers', if: { flag: 'soldiers', not: 'toldsoldiers' }, fx: { flag: 'toldsoldiers' } },
          {
            n: 'Keep half. We have seen it now, and we still mean it.',
            to: 'still',
            if: { flag: ['founder', 'kind'], not: 'stillkind' },
            fx: { flag: 'stillkind' },
          },
          { n: 'What should we do?', to: 'task', if: { not: 'odile' } },
          { n: 'What is happening here?', to: 'what', if: { not: 'corvane' } },
          { n: 'How is the town?', to: 'town', if: { flag: 'odile' } },
          { n: 'We have gold to spare. What does the town need?', to: 'needs', if: { flag: 'corvane' } },
          { n: 'We should go.', to: null, later: 1 },
        ],
      },
      gate: {
        t: `They knocked on it until the hinges gave way. It took them one night. The carpenter hung it again in the morning, and he asked me, very politely, whether I would mind not locking it any more.`,
        o: [{ n: 'That sounds sensible.', to: 'a' }],
      },
      count: {
        t: `"I intend to," says Odile. She takes out her list, finds the right place, and makes a small neat tick beside every name. "That is the best thing I have written all week," she says.`,
        o: [{ n: 'We will try to keep it that way.', to: 'a' }],
      },
      deep: {
        t: `She holds out her hands, as if some of the heat might have come up with the party. "I have been cold since the first snow," she says. "Do not tell anybody else that it is warm down there. Some of them would go."`,
        o: [{ n: 'We will keep it to ourselves.', to: 'a' }],
      },
      father: {
        t: `Odile looks out towards the abbey. "I have had a knock at my door every night for forty nights, and I was afraid of every one," she says. "She has been listening for one all this time, and it never came. Go back down to her. Nobody should have to wait like that."`,
        o: [{ n: 'We will go to her.', to: 'a' }],
      },
      what: {
        t: `When that bell rings, everybody who is buried within the sound of it gets up. They go home and knock. My uncle sat down in his old chair and looked at me as if I ought to say something. On the second night he broke the chair. The sound carries further every time, and there are other towns.`,
        o: [
          { n: 'What should we do?', to: 'task', if: { not: 'odile' } },
          { n: 'What happened to the monks?', to: 'monks' },
          { n: 'We have heard enough.', to: null, later: 1 },
        ],
      },
      monks: {
        t: `Abbot Corvane took fifty-two of them down with him on the first night, to look for the ninth bell. Nine came back, and Brother Anselm at the chapel is one. And here is an odd thing. The eight bells in the abbey tower rang every day of my life. They stopped on the night when the ninth began, and nobody has rung them since.`,
        o: [
          { n: 'What should we do?', to: 'task', if: { not: 'odile' } },
          { n: 'We will ask Brother Anselm about it.', to: 'a' },
        ],
      },
      // Nobody has to see Odile first, and several bosses can fall between two visits. She may not send anybody to one who has fallen.
      task: {
        t: [
          {
            if: { flag: 'corvane' },
            t: `Silence the ninth bell. You have been deeper than anybody, so I will not tell you the way. It is still ringing, and whatever is at the end of that rope is further down. Small bells hang in the rooms and pass the sound up to us. Strike one three times, and it stops.`,
          },
          {
            if: { flag: 'prior' },
            t: `Silence the ninth bell. You have the key to the lower stairs already, and that is more than I had dared to hope for. Abbot Corvane is somewhere down there. Small bells hang in the rooms and pass the sound up to us. Strike one three times, and it stops.`,
          },
          {
            t: `Silence the ninth bell. The way down starts at the abbey gate. Prior Aldous has the key to the lower stairs, and he is on the second level. Abbot Corvane is somewhere below him. Small bells hang in the rooms and pass the sound up to us. Strike one three times, and it stops.`,
          },
        ],
        o: [
          { n: 'We will do it.', to: 'go', if: { not: 'odile' } },
          { n: 'What does it pay?', to: 'pay', if: { not: 'odile' } },
        ],
      },
      pay: {
        t: `Everything that is left in the town chest. I will not call it generous. It is simply what there is, and I will pay it in parts, so that you have a reason to come back up. If the bell keeps ringing, there will be nobody here to spend it.`,
        o: [
          { n: 'That will do.', to: 'go', if: { not: 'odile' } },
          { n: 'Keep half. Winter ends, and you will need seed in spring.', to: 'kind', if: { not: 'odile' }, fx: { flag: 'kind' } },
        ],
      },
      kind: {
        t: [
          {
            if: { depth: 1 },
            t: `She looks at {hero} for a long moment. "You have seen what is down there, and you can still say that," she says. "Say it to me again when it is over."`,
          },
          {
            t: `She looks at {hero} for a long moment. "Say that to me again when you have seen what is down there," she says. "I would like to hear it from somebody who still means it."`,
          },
        ],
        o: [{ n: 'You will hear it again then.', to: 'go', if: { not: 'odile' } }],
      },
      still: {
        t: `"I was ashamed of the fifth letter," says Odile. "It asked for anybody at all, and I thought that anybody at all was what we would get." She puts out her hand, and {hero} shakes it. "I will tell people who paid for the seed," she says. "They will want to send you beans."`,
        o: [{ n: 'We like beans.', to: 'a' }],
      },
      // The numbers keep the names that these texts have in saved games. Nobody who has company is told to look for some.
      go: {
        t: [
          {
            k: '0',
            if: { depth: 1, many: 1 },
            t: `Then take 40 gold pieces more, and a healing potion from Brother Anselm. You have been down there without them, so I will not tell you what it is like. Stay together, and count each other on the stairs. I shall be counting up here.`,
          },
          {
            k: '0',
            if: { depth: 1 },
            t: `Then take 40 gold pieces more, and a healing potion from Brother Anselm. You have been down there without them, so I will not tell you what it is like. If you are short of help, there is always somebody new at the inn. Do not go down alone.`,
          },
          {
            k: '1',
            if: { many: 1 },
            t: `Then take 40 gold pieces more, and a healing potion from Brother Anselm. You have been to the inn already, I see. Half the people there came to get rich, and the other half to get away from something, and I will not ask which of you is which. Stay together. The abbey gate is past the chapel.`,
          },
          {
            k: '1',
            t: `Then take 40 gold pieces more, and a healing potion from Brother Anselm. Put the gold with what came in the parcel, and hire help at the inn. Do not go down alone. Half the people there came to get rich, and the other half to get away from something. Either sort will do. The abbey gate is past the chapel.`,
          },
        ],
        o: [
          {
            n: 'We will come back.',
            to: null,
            if: { not: 'odile' },
            ok: {
              say: `She hands it all over at once, before she can change her mind. "I will hold you to that," says Odile. She has clearly heard it before.`,
              fx: { flag: 'odile', gold: 40, potion: 1 },
            },
          },
        ],
      },
      key: {
        t: [
          {
            if: { flag: 'corvane' },
            t: `Aldous. He taught me my letters, and he used to give me the crusts for the ducks. I am glad that somebody has let him leave the table. Here is the first part of the money. It is late, but so were you, and I had stopped expecting either.`,
          },
          {
            t: `Aldous. He taught me my letters, and he used to give me the crusts for the ducks. Here is the first part of the money. The abbot is the next one down, then. He knows what this is about, if anybody does. Ask him before you hit him.`,
          },
        ],
        // Whoever told her to keep half is paid half. The rest goes back into the chest for seed, and the last pages tell of it.
        o: [
          { n: 'We will find the abbot.', to: null, if: { flag: 'kind', not: 'corvane' }, ok: KEPT },
          { n: 'Thank you, Odile.', to: null, if: { flag: ['kind', 'corvane'] }, ok: KEPT },
          {
            n: 'We will find the abbot.',
            to: null,
            if: { not: ['corvane', 'kind'] },
            ok: { say: `She counts the coins into a bag twice, and ties it with a very good knot.`, fx: { flag: 'paid1', gold: 80 } },
          },
          {
            n: 'Thank you, Odile.',
            to: null,
            if: { flag: 'corvane', not: 'kind' },
            ok: { say: `She counts the coins into a bag twice, and ties it with a very good knot.`, fx: { flag: 'paid1', gold: 80 } },
          },
        ],
      },
      child: {
        t: `She sits down. "Then they were not haunting us," she says. "They came to tell us that a child was lost, and I had the doors nailed shut." She counts out the money very exactly. "Find out what she is called. If I were nine, I would not come out for somebody who said 'you there'."`,
        o: [
          {
            n: 'We will find out her name.',
            to: null,
            if: { flag: 'kind', not: 'name' },
            ok: {
              say: `There are two bags, and one of them goes back into the chest, for seed. She holds on to the other for a moment before she lets it go. "Be kind," she says. "You have had some practice."`,
              fx: { flag: 'paid2', gold: 60 },
            },
          },
          {
            n: 'We know her name. It is Ysolde Morrow.',
            to: null,
            if: { flag: ['kind', 'name'] },
            ok: {
              say: `"Ysolde," says Odile, slowly, so as to get it right. There are two bags, and one of them goes back into the chest, for seed. She holds on to the other for a moment. "Then she will come out for you," she says. "Be kind. You have had some practice."`,
              fx: { flag: 'paid2', gold: 60 },
            },
          },
          {
            n: 'We will find out her name.',
            to: null,
            if: { not: ['name', 'kind'] },
            ok: {
              say: `She holds on to the bag for a moment before she lets it go. "Be kind," she says.`,
              fx: { flag: 'paid2', gold: 120 },
            },
          },
          {
            n: 'We know her name. It is Ysolde Morrow.',
            to: null,
            if: { flag: 'name', not: 'kind' },
            ok: {
              say: `"Ysolde," says Odile, slowly, so as to get it right. She holds on to the bag for a moment before she lets it go. "Then she will come out for you," she says. "Be kind."`,
              fx: { flag: 'paid2', gold: 120 },
            },
          },
        ],
      },
      soldiers: {
        t: `"All four letters? Then they came. They came at night, and went straight past us and down, because I had written that it was urgent." She folds the letters along the old creases. "I have been calling them cowards for a month," she says. "At supper. Out loud."`,
        o: [{ n: 'They got further than anybody.', to: 'a' }],
      },
      town: {
        t: [
          {
            if: { flag: 'paid2' },
            t: `I have had the nails taken out of the doors. When they knock now, people open and say "She is not here. Try further down." And they nod, and go. I do not think that I will ever be frightened of anything again.`,
          },
          {
            if: { flag: 'prior' },
            t: `Two families have come back from the hills. They heard that somebody went in there and walked out again. You have given these people some hope, so please be careful with it.`,
          },
          {
            t: `We are fewer every week, and in the middle of winter there is nowhere for them to go. I used to keep a count of the dead as well, but I gave it up when I found that I was counting some of them twice.`,
          },
        ],
        o: [
          { n: 'Hold on a little longer.', to: 'a', if: { not: 'prior' } },
          { n: 'We will be careful with it.', to: 'a', if: { flag: 'prior', not: 'paid2' } },
          { n: 'That is good to hear.', to: 'a', if: { flag: 'paid2' } },
        ],
      },
      // Something to do with the gold of the last levels. It makes nobody stronger, and AFTER tells what became of it.
      needs: {
        t: [
          {
            if: { flag: ['giftdoors', 'giftgrain', 'giftschool'] },
            t: `Nothing. I have gone through the list twice, and there is nothing left on it. I had it framed. Go and spend the rest on yourselves, and that is an order from the reeve.`,
          },
          {
            t: `She stares, and then she opens a drawer and takes out a very long list. "I wrote this in the first week, and then I stopped looking at it," she says. "Doors, grain, and the school. In that order, if I may choose. I do not think that I have ever been allowed to choose."`,
          },
        ],
        o: [
          {
            n: 'A sound door for every house: 250 gold.',
            to: null,
            if: { not: 'giftdoors' },
            need: { gold: 250 },
            ok: {
              say: `She signs for the 250 gold and sends for the carpenter, who has to sit down. "Oak," he says. "With a knocker?" Odile thinks about it. "Yes," she says. "With a knocker. Let them knock."`,
              fx: { gold: -250, flag: 'giftdoors' },
            },
          },
          {
            n: 'Grain until the harvest: 350 gold.',
            to: null,
            if: { not: 'giftgrain' },
            need: { gold: 350 },
            ok: {
              say: `Odile counts the 350 gold into three bags, for three carts from Carrow. "I had worked out who could go without," she says. She takes a second list out of the drawer, a short one, and puts it into the fire.`,
              fx: { gold: -350, flag: 'giftgrain' },
            },
          },
          {
            n: 'A roof and a stove for the school: 500 gold.',
            to: null,
            if: { not: 'giftschool' },
            need: { gold: 500 },
            ok: {
              say: `"500 gold," says Odile. "Miss CJ has been teaching in her hat since the first snow." She writes a note and sends a boy across the green with it. A moment later, somebody over there can be heard dropping a slate.`,
              fx: { gold: -500, flag: 'giftschool' },
            },
          },
          { n: 'We will think about it.', to: 'a' },
        ],
      },
    },
  },

  innkeeper: {
    n: 'Joss Tully',
    role: 'Innkeeper',
    who: 'innkeeper',
    start: 'a',
    again: [
      `Anything else? Talking is free. It is the only thing here that is.`,
      `He wipes a mug that was already clean. "What else?" he says.`,
      `Go on, I am listening. The ale will not get any worse.`,
      `Was there something more?`,
    ],
    back: [
      `Shut the door! Oh, it is you. What can I do for you?`,
      `Back again? It must be the company, because I know it is not the pies.`,
      `He waves a cloth from across the room. "What will it be?" he says.`,
    ],
    nodes: {
      a: {
        t: [
          {
            if: { flag: 'paid2' },
            t: `So it is a little girl. My gran always said so, you know. She said a great many things, and most of them were about my cooking, so we did not listen.`,
          },
          {
            re: 'hills',
            k: 'p',
            if: { flag: 'prior', not: 'corvane' },
            t: `Two families came down from the hills this morning, because they had heard that somebody went into the abbey and walked out again. I have had to find the other tablecloth. If this goes on, I shall have to start cleaning the rooms.`,
          },
          {
            re: 'rooms',
            if: { depth: 1 },
            t: `You are back! I have kept your rooms. I had not cleaned them, mind. I did not want to look as if I was certain.`,
          },
          {
            t: `Welcome to the Eighth Bell. Shut the door, you are letting the snow in. The people at the tables are for hire. There can be four of you in all, and you get your gold back if you change your mind before you set out. Once you have your party, go back into town and talk to people. Some of them know about that abbey.`,
          },
        ],
        o: [
          { re: 'hills', n: 'What did they hear about us?', to: 'hills' },
          { re: 'rooms', n: 'We were not certain either.', to: 'rooms' },
          { n: 'What did your gran say about the girl?', to: 'her', if: { flag: 'paid2' } },
          { n: 'Did you ever hear of a girl who was lost here?', to: 'her', if: { flag: 'corvane', not: 'paid2' } },
          { n: 'What sort of help should we hire?', to: 'who' },
          { n: 'A boy called Jem ran home. Is he well?', to: 'jem', if: { flag: 'jem', not: 'jemtold' } },
          { n: 'Does anybody here know about a ninth bell?', to: 'gran', if: { not: 'corvane' } },
          { n: 'Nothing more, thank you.', to: null, later: 1 },
        ],
      },
      rooms: {
        t: `"Then that makes all of us," says Joss. "I will go up and sweep now. There is a clean sheet somewhere in this house, and I have been saving it for somebody who was going to need it twice."`,
        o: [{ n: 'We look forward to it.', to: 'a' }],
      },
      hills: {
        t: `That there are twelve of you, that you are all seven feet tall, and that one of you breathes fire. I did not like to correct them. They had already paid for two nights.`,
        o: [{ n: 'We will try to look taller.', to: 'a' }],
      },
      who: {
        t: `Somebody large to stand in front. Somebody holy to put the large one back together. After that it is a matter of taste. I had four thieves go down together last month, and three came up again with candlesticks. They said that the fourth was still thinking about a door.`,
        o: [
          { n: 'And if we cannot pay for all that?', to: 'poor' },
          { n: 'That is good advice.', to: 'a' },
        ],
      },
      poor: {
        t: `Then take one friend and bring back some gold. There is always somebody new in here after a bad night. Go down, come back, look again. The stairs you have opened stay open, and nobody will think less of you. I will sell you a pie.`,
        o: [
          { n: 'What is in the pie?', to: 'pie' },
          { n: 'That is good advice.', to: 'a' },
        ],
      },
      pie: {
        t: `He thinks about this for longer than is comfortable. "Turnip," he says. "It is honestly turnip. I wish you could see your faces."`,
        o: [{ n: 'We will take your word for it.', to: 'a' }],
      },
      gran: {
        t: `My gran did. She put a pair of shoes by the river gate every winter, and so did her gran. Small ones. It was for a girl who went under the ice before the abbey was built. Nobody knew what she was called. Gran said that one must never talk about her near the bells, and then she would ask for more gravy.`,
        o: [
          { n: "Who would know the girl's name?", to: 'girl', if: { not: 'name' } },
          { n: 'She sounds like a wise woman.', to: 'a' },
        ],
      },
      her: {
        t: `My gran used to talk about her. She went under the ice at the river gate, before there was an abbey. Every winter Gran put a pair of small shoes out there, as her own gran had done. "In case she comes back with cold feet," she used to say. I let it drop when Gran died. I think that I had better start again.`,
        o: [
          { n: "Who would know the girl's name?", to: 'girl', if: { not: 'name' } },
          { n: 'It is not too late for that.', to: 'a' },
        ],
      },
      girl: {
        t: `If it was ever written down, Miss CJ has it, at the schoolhouse. She has read every book in this town. She has even read mine, and that one is only a list of who owes me for ale.`,
        o: [{ n: 'We will ask her.', to: 'a' }],
      },
      jem: {
        t: `He sleeps in my loft. He eats like a horse, and he sweeps like one too. He says that he would still be in that box if it were not for you. He found this in the abbey and wants you to have it. I did not ask where.`,
        o: [
          {
            n: 'Give him our thanks.',
            to: null,
            ok: { say: `It is a healing potion. There are small teeth marks in the cork.`, fx: { flag: 'jemtold', potion: 1 } },
          },
        ],
      },
    },
  },

  bastien: {
    n: 'Bastien Orr',
    role: 'Smith',
    who: 'bastien',
    start: 'a',
    again: [
      `What else? The iron is getting cold.`,
      `He turns the piece in the fire over. "Go on," he says.`,
      `Anything more? I can talk and hammer, if you do not mind shouting.`,
      `Well? You did not come here only for that.`,
    ],
    back: [
      `Mind the sparks. What is it this time?`,
      `He nods, and finishes the stroke before he puts the hammer down. "Yes?" he says.`,
      `You again. Ask, then. I am only making nails.`,
    ],
    nodes: {
      a: {
        t: [
          {
            if: { flag: 'tobin', not: 'tobintold' },
            t: `There is a boy asleep in my coal shed. He walked in at dawn, black from head to foot, and he said "Hello, uncle," and then he fell over. I have been standing here ever since, holding this hammer. I do not think I have hit anything.`,
            b: `The boy is still asleep in there. He talks in his sleep, and it is all about bellows.`,
          },
          {
            re: 'place',
            k: 'f',
            if: { flag: 'founder' },
            t: `The smoke has stopped coming up through the rock. I went out and stood on the spot. It was only a cold bit of ground. Halvard Morrow was the best there ever was at this trade, and I would not have changed places with him for a day.`,
          },
          {
            re: 'metal',
            if: { depth: 5 },
            t: `You smell of furnace smoke, and it is not from any furnace of mine. Who is working metal down there?`,
            b: `That smoke is still in your coats, and I still want to know. Who is working metal down there?`,
          },
          {
            re: 'crack',
            k: 'p',
            if: { flag: 'prior' },
            t: `I heard you, you know. The small bells carry up here. There was a crack, and then there was a hole in the noise, about the size of a room. I have made things all my life. I never knew that breaking one could sound so good.`,
          },
          {
            re: 'bones',
            if: { depth: 1 },
            t: `Let me see that edge. What have you been hitting, bones? Yes. I can see that it was bones.`,
          },
          { t: `This is the forge. I name a price, you call it robbery, and then we can all get on with the evening.` },
        ],
        o: [
          { re: 'place', n: 'He never heard her ringing.', to: 'place' },
          { re: 'metal', n: 'Halvard Morrow, the old bellfounder.', to: 'metal' },
          { re: 'crack', n: 'What did you do when you heard it?', to: 'crack' },
          { re: 'bones', n: 'Bones, mostly. They hit back.', to: 'bones' },
          { n: 'He pumped the bellows for a month. He is brave.', to: 'tobin', if: { flag: 'tobin', not: 'tobintold' } },
          { n: 'Could we have other weapons?', to: 'arms', if: { first: 1 } },
          { n: 'What do you know about the tenth bell?', to: 'tenth', if: { flag: 'corvane', not: 'founder' } },
          { n: 'Do you have anything unusual?', to: 'odd' },
          { n: 'Is something troubling you?', to: 'boy', if: { not: 'tobin' } },
          { n: 'What do you make of the bell?', to: 'bell' },
          { n: 'Good evening, Bastien.', to: null, later: 1 },
        ],
      },
      bones: {
        t: `"They do that," says Bastien. He runs his thumb along the edge, and sighs. "It will do. I have seen worse come back from cutting cheese. Bring it home in one piece, and bring yourselves home the same way."`,
        o: [{ n: 'We will do our best.', to: 'a' }],
      },
      crack: {
        t: `I stood here like a fool. I could hear my own fire, and I had forgotten that it crackles. I listened to it until the iron was cold, and then I had to start the whole horseshoe again. It was worth it.`,
        o: [{ n: 'We are glad to hear it.', to: 'a' }],
      },
      metal: {
        t: `Bastien puts his tongs down slowly. "Morrow was dead long before my grandfather was born," he says, "and my grandfather swore by him. So it is his smoke that comes up through the rock. I have wondered about that for weeks, and I was hoping for a duller answer."`,
        o: [{ n: 'So were we.', to: 'a' }],
      },
      place: {
        t: `He turns the hammer over in his hands. "Three hundred years at the bench, and the one sound that he wanted was right behind him," says Bastien. "I am going to put the fire out early tonight. I think I will go and sit with people, and listen to them."`,
        o: [{ n: 'That is a good idea.', to: 'a' }],
      },
      arms: {
        t: `For people who are going in there to stop that noise? Put down what you brought, take what you like from the wall, and keep your purse shut. Once for each of you, mind, and before you go down. I am a smith, not a wardrobe.`,
        o: [{ n: 'That is generous.', to: 'a' }],
      },
      odd: {
        t: `On the back wall. People leave things with me instead of paying, so there is always something new. Those I sell. A blade that has been to three wars and come home is worth more than an apology.`,
        o: [{ n: 'We will have a look.', to: 'a' }],
      },
      bell: {
        t: `It is not made of bronze. Bronze has a waver in it. That thing rings as straight as a drawn line. And whoever is pulling the rope is weak, or tired, or both. Two short pulls and then a rest. A monk would never ring like that. They are taught to keep time.`,
        o: [
          { n: 'Who would ring like that?', to: 'ring', if: { not: 'corvane' } },
          { n: 'It is a little girl. She is lost.', to: 'nine', if: { flag: 'corvane' } },
          { n: 'That is useful to know.', to: 'a' },
        ],
      },
      nine: {
        t: `He looks at his hands. "When my sister's boy was small, he got hold of the rope at the market," he says. "He could only pull it twice before he had to stop and breathe. I thought of him on the very first night. Then I told myself not to be a fool, and I went back to bed."`,
        o: [{ n: 'You were no fool, Bastien.', to: 'a' }],
      },
      ring: {
        t: `Do you want to know what it made me think of? When my sister's boy was small he got hold of the rope at the market. He could only pull it twice before he had to stop and breathe. But that is a foolish thing to say about a noise from a grave.`,
        o: [{ n: 'Perhaps it is not so foolish.', to: 'a' }],
      },
      tenth: {
        t: `A bell calls whoever it was made to call. If Halvard Morrow has made one loud enough for everybody, then everybody will go. You, me, the reeve, the hens. I would not let him pour it. And I would not waste breath shouting at him. No old bellfounder can hear a thing.`,
        o: [{ n: 'He is deaf?', to: 'deaf' }],
      },
      deaf: {
        t: `They all are, in the end. My grandfather made bells, and in his last years you had to stamp on the floor to get his attention. If you want to tell Morrow something, show it to him. Or write it down.`,
        o: [{ n: 'We will remember that.', to: 'a' }],
      },
      boy: {
        t: `My nephew Tobin. He is fourteen. He went down on the third night to see how the furnace smoke could come up through solid rock. It was a good question, and I told him so. That is why he went.`,
        o: [{ n: 'We will look for him.', to: 'a' }],
      },
      tobin: {
        t: `Brave. He is an idiot, and he is brave, and he is having the best bed in the house. Put something on the bench, whichever piece has let you down the most. No, put your purse away. If you try to pay me for this one, I will throw you in the trough.`,
        o: [
          {
            n: 'Thank you, Bastien.',
            to: null,
            ok: {
              say: `He works until dawn, and he hums. Nobody in Vessen has ever heard him hum.`,
              fx: { flag: 'tobintold', better: 'any' },
            },
          },
        ],
      },
    },
  },

  pell: {
    n: 'Pell',
    role: 'Shopkeeper',
    who: 'pell',
    start: 'a',
    again: [
      `Was there something else? I am only counting corks.`,
      `He wipes the counter where nobody has touched it. "Yes?" he says.`,
      `Ask away. Questions are the one thing I do not sell.`,
      `What else would you like to know?`,
    ],
    back: [
      `Good evening. Buying, selling, or only getting warm?`,
      `He pushes his hat back. "There you are," he says. "What can I do for you?"`,
      `Mind the step, it is icy. What is it today?`,
    ],
    nodes: {
      a: {
        t: [
          {
            re: 'window',
            if: { flag: 'corvane' },
            t: `One of them came in this evening. He looked behind the counter, shook his head, and held the door for the next customer. I have started leaving a lamp in the window for them. It seems rude not to.`,
          },
          {
            re: 'shelves',
            if: { depth: 3 },
            t: `You have been down among the bones. I can tell, because you came in and did not touch anything. Everybody touches things in here, until they have been down there.`,
          },
          {
            re: 'napkin',
            k: 'p',
            if: { flag: 'prior' },
            t: `One of the dead came in last night with a napkin. He folded it very small, laid it on the counter, bowed to me and went home. I have had worse customers. Has something happened to somebody who was fond of his supper?`,
            b: `I still have that napkin here, folded very small. Has something happened to somebody who was fond of his supper?`,
          },
          {
            re: 'feet',
            if: { depth: 1 },
            t: `You walked in on your own feet! Forgive me for sounding surprised. Most of what I buy from the abbey is brought in by somebody else.`,
          },
          {
            t: `Come in, and welcome. The potions are mine, and everything else came out of the abbey. Please do not lean on that shelf. I put the jars straight every evening, and every morning somebody has done it better.`,
          },
        ],
        o: [
          { re: 'window', n: 'Do they come to the light?', to: 'window' },
          { re: 'shelves', n: 'We have seen enough full shelves for now.', to: 'shelves' },
          { re: 'napkin', n: 'Prior Aldous has died. He is at rest now.', to: 'napkin' },
          { re: 'feet', n: 'Who brings in what the others leave?', to: 'feet' },
          { n: "Who is the Mrs Pell on the abbot's list?", to: 'mrs', if: { flag: 'list' }, fx: { flag: 'mrspell' } },
          {
            n: 'Your mother is looking for a lost child.',
            to: 'child',
            if: { flag: 'corvane', not: 'childtold' },
            need: { flag: 'mrspell' },
            fx: { flag: 'childtold' },
          },
          { n: 'Tell us about the old lanterns in the abbey.', to: 'lamp', if: { flag: 'lantern', not: 'lanterns' } },
          { n: 'Who moves the jars?', to: 'jars', if: { not: 'mrspell' } },
          { n: 'Where do the potions come from?', to: 'brew' },
          { n: 'Why do you pay only half?', to: 'half' },
          { n: 'Good evening, Pell.', to: null, later: 1 },
        ],
      },
      feet: {
        t: `Whoever is left. They put a sword on the counter, and they do not haggle. I always say that it is a good sword. Then I count out the money, and they look at it as if I had handed them a fish.`,
        o: [{ n: 'We will carry in our own things.', to: 'a' }],
      },
      napkin: {
        t: `Pell unfolds the napkin, and folds it again along the same lines. "He used to buy honey here, and he always said that it was for his guests," he says. "Then that was one of them, and supper is over. He came to say thank you, and he got the wrong door."`,
        o: [{ n: 'Perhaps it was the right door.', to: 'a' }],
      },
      shelves: {
        t: `"No, do not tell me what was on them," says Pell. "I have to look at mine all day." He moves a jar of buttons a little further from the edge. "Touch whatever you like. It would do me good to see it."`,
        o: [{ n: 'Perhaps one button.', to: 'a' }],
      },
      window: {
        t: `They stop in front of it, and look at it for a while, and then they go on down the street. Nobody has knocked hard since I put it there. Two of the neighbours have bought lamps as well. I gave them away, really, but please do not tell anybody.`,
        o: [{ n: 'Your secret is safe.', to: 'a' }],
      },
      jars: {
        t: `He looks at the shelf for a while. "Somebody who comes in after dark, when the bell rings," he says. "She does no harm. She never did." Then he finds that he has some corks to count.`,
        o: [{ n: 'We will leave you to your corks.', to: 'a' }],
      },
      lamp: {
        t: [
          {
            if: { flag: 'pellno' },
            t: `"I have said no," says Pell, and he goes on wrapping a bottle. "Win another fight down there, so that I can see what sort of people I am dealing with. Then ask me again."`,
            b: `"It is still no," says Pell. "One more fight, and then we can talk about lanterns."`,
          },
          {
            t: `He puts down his cork. "So you have found one," he says. "They have been dark since before I was born. How they are lit is written on the back of Brother Anselm's recipe, and I had to promise not to read it out to everybody who walks in." He looks at the door. "Why do you want to know?"`,
            b: `"The lanterns again," says Pell. He looks at the door, and then he looks at his recipe. "And why should I tell you?"`,
          },
        ],
        o: [
          {
            n: '"Because people should come home from there."',
            if: { not: 'pellno' },
            p: 40,
            check: 'cha',
            ok: {
              say: `Pell looks at {who} for a long time. "One drop of potion on the wick," he says quietly, "and then you tell it about home. It will bring you to the door of the inn. The abbey gate leads back to every lantern that is lit." He picks up his cork again. "I have told you nothing."`,
              fx: { flag: 'lanterns' },
            },
            bad: {
              say: `It sounds like something that {who} has practised. "That was very nice," says Pell, and he goes back to his corks. "No. Win another fight down there, and then ask me again."`,
              fx: { flag: 'pellno' },
            },
          },
          {
            n: '{who} reads the recipe over his shoulder',
            if: { not: 'pellno' },
            need: { cls: 'thief' },
            p: 45,
            check: 'dex',
            ok: {
              say: `{who} admires a jar on the top shelf, and reads the back of the recipe on the way past. One drop of potion on the wick, and a word about home. It leads to the door of the inn, and the abbey gate leads back to every lantern that is lit.`,
              fx: { flag: 'lanterns' },
            },
            bad: {
              say: `Pell turns the recipe over without looking up. "My mother had eyes like yours," he says. "I could never keep a birthday from her. Win another fight down there, and then ask me again."`,
              fx: { flag: 'pellno' },
            },
          },
          { n: '"Never mind. It can wait."', to: 'a', if: { not: 'pellno' } },
          { n: 'We will ask again after the next fight.', to: 'a', if: { flag: 'pellno' } },
        ],
      },
      brew: {
        t: `I make them in the back room. The recipe is Brother Anselm's, and I had to promise that I would never change it. He gives his away, and I sell mine. He has eleven bandages, and I have a roof that does not leak. We have agreed not to talk about it.`,
        o: [
          { n: 'What is in them?', to: 'root' },
          { n: 'That sounds wise.', to: 'a' },
        ],
      },
      root: {
        t: `Honey, willow bark, and a red root that has to be dug up at night. There is one more thing, and I only tell people what it is after they have swallowed it. You look so much better for not knowing.`,
        o: [{ n: 'We will drink them quickly.', to: 'a' }],
      },
      half: {
        t: `Because sooner or later somebody comes in and says, "That is my grandfather's sword." It has happened twice. I gave the swords back, and I took no money for them. If you tell anybody, they will all have had grandfathers.`,
        o: [
          { n: 'Did you pay into the purse for the fifth letter?', to: 'purse' },
          { n: 'Your secret is safe.', to: 'a' },
        ],
      },
      purse: {
        t: `Odile came to the door with the purse, and I put in four gold pieces. She did not say a word. She stood there in the snow and looked at me. So I put in forty. You have met her. You know the look.`,
        o: [{ n: 'We know the look.', to: 'a' }],
      },
      mrs: {
        t: `He takes his hat off. "My mother," says Pell. "She had the room upstairs. On the third night there was knocking next door, and she went out in the snow with a lamp to see who needed help. So the abbot wrote her name down. I never knew that anybody had." He turns a jar to the left. "She has not stayed in her grave, either."`,
        o: [
          { n: 'What was she like?', to: 'nag' },
          { n: 'What does she do when she comes home?', to: 'home' },
          { n: 'We are sorry, Pell.', to: 'a' },
        ],
      },
      nag: {
        t: `She wanted me to get married, and she wanted me to be a success. Most of all she wanted me to be a cleric. "Brother Anselm makes potions, and people kneel to him," she used to say. "You make potions, and people ask you for change." I heard that every day for twenty years. It is very quiet in here now.`,
        o: [
          { n: 'What does she do when she comes home?', to: 'home' },
          { n: 'She only wanted the best for you.', to: 'a' },
        ],
      },
      home: {
        t: [
          {
            k: 'c',
            if: { flag: 'childtold' },
            t: `She takes the lamp that I leave out for her, and looks behind the counter, and then under it. Afterwards she turns every jar until the label faces the front, and she looks at my hand, to see whether there is a ring on it yet. I tell her that there is no child here tonight. She nods, and I say good night.`,
          },
          {
            t: `She looks behind the counter, and then under it. She turns every jar until the label faces the front, which I always forget. Then she looks at my hand, to see whether there is a ring on it yet, and she shakes her head. At first I shouted. Now I say good night. I wish I knew what she has lost.`,
          },
        ],
        o: [
          { n: 'She is looking for a lost child.', to: 'child', if: { flag: 'corvane', not: 'childtold' }, fx: { flag: 'childtold' } },
          { n: 'Keep saying good night to her.', to: 'a' },
        ],
      },
      child: {
        t: `He sits down on a crate. "Of course she is," says Pell. "She went out in the snow because somebody else was knocking, and being dead has not stopped her." After a while he gets up and fills a lamp. "She had better have this tonight," he says. "Nobody can find a child under a counter in the dark."`,
        o: [{ n: 'She would be proud of you.', to: 'proud' }],
      },
      proud: {
        t: `"She would say that a cleric would have thought of it sooner," says Pell. But he sets the lamp down where she will find it, and he turns the jars to the front himself.`,
        o: [{ n: 'Perhaps she would.', to: 'a' }],
      },
    },
  },

  anselm: {
    n: 'Brother Anselm',
    role: 'Infirmarian',
    who: 'anselm',
    start: 'a',
    again: [
      `Is there anything else on your mind?`,
      `He rolls up a bandage while he waits for the next question.`,
      `Ask whatever you like. It is a relief to talk to somebody who answers.`,
      `What else can I tell you?`,
    ],
    back: [
      `Come in, come in. What can I do for you?`,
      `He moves a cat off the bench to make room. "Sit, please," he says. "What is it?"`,
      `Peace be with you. Is there something you need?`,
    ],
    nodes: {
      a: {
        t: [
          {
            if: { flag: 'isaude', not: 'isaudetold' },
            t: `There is a woman in my infirmary, folding my bandages properly and tutting. I told everybody that she was dead. She says that a party of strangers found her, and that they dithered a good deal less than we did.`,
            b: `Listen. She is counting my bandages now, out loud. How did she ever live through it?`,
          },
          {
            if: { flag: 'clappers', not: 'clapperstold' },
            t: `Something came up on the kitchen hoist last night, wrapped in an altar cloth. I thought that it was bodies. It is bell tongues. Eight of them. Would somebody please tell me what is going on?`,
            b: `Those eight bell tongues are still lying on my kitchen table. Whose are they?`,
          },
          {
            re: 'bowl',
            k: 'p',
            if: { flag: 'prior', not: 'corvane' },
            t: `You have met the Prior. I can tell, because not one of you will look at my soup. He was a hungry boy, and he grew into a kind man, and he always saved his crusts for the ducks. I have put a bowl out for him tonight. Somebody should.`,
          },
          {
            re: 'arms',
            if: { depth: 1 },
            t: `Let me look at you. Two arms each, and nobody is being carried. You would be surprised how seldom I can say that.`,
          },
          { t: `Peace be with you. Sit down if you are bleeding. I have eleven bandages left, and a great deal of vinegar.` },
        ],
        o: [
          { re: 'bowl', n: 'Did you know him well?', to: 'bowl' },
          { re: 'arms', n: 'We counted them on the way up.', to: 'arms' },
          { n: 'Sister Isaude held out for thirty-six days.', to: 'isaude', if: { flag: 'isaude', not: 'isaudetold' } },
          { n: 'They belong to the eight bells in the tower.', to: 'eight', if: { flag: 'clappers', not: 'clapperstold' } },
          { n: 'Did you go down there with the abbot?', to: 'down', if: { not: 'isaude' } },
          { n: 'What sort of man is the abbot?', to: 'abbot', if: { not: 'corvane' } },
          {
            n: 'The children of the choir school are asleep.',
            to: 'small',
            if: { flag: 'beds', not: 'bedstold' },
            fx: { flag: 'bedstold' },
          },
          { n: 'The abbot is at rest now.', to: 'rest', if: { flag: 'corvane', not: 'resttold' }, fx: { flag: 'resttold' } },
          { n: 'Peace be with you, brother.', to: null, later: 1 },
        ],
      },
      arms: {
        t: `"Good. Do that every time," says Brother Anselm. "It is the ones who do not count that come home with a surprise. Last week a man asked me for his boot back, and I had to tell him what was in it."`,
        o: [{ n: 'We will keep counting.', to: 'a' }],
      },
      bowl: {
        t: `We came here in the same winter, two boys with one blanket. He gave me the larger half of it, and then he talked about dinner until it was light. I used to tell him to be quiet. I would not say it now.`,
        o: [{ n: 'It was kind of you to put out the bowl.', to: 'a' }],
      },
      down: {
        t: `I did, and on the third night I ran. Nine of us got out, because Sister Isaude stood on the Ossuary stairs with a lamp and a mace and told us to stop dithering. I have never gone back for her. I have thought of many good reasons, and I am ashamed of every one.`,
        o: [
          { n: 'We will look for her.', to: 'look' },
          { n: 'What did you see down there?', to: 'saw' },
        ],
      },
      look: {
        t: `If there is anything left of her, it will be on the third level, where the cells are. She will be cross. Please tell her that I kept the lamp lit.`,
        o: [{ n: 'We will tell her.', to: 'a', fx: { flag: 'lamp' } }],
      },
      saw: {
        t: `Our own brothers, walking about and opening things. Cupboards. Chests. The space behind the altar. They looked under the benches, too. I have wondered since what it was that they thought they had lost.`,
        o: [
          { n: 'It is a strange thing for the dead to do.', to: 'a', if: { not: 'corvane' } },
          { n: 'A child. They are still looking for her.', to: 'lost', if: { flag: 'corvane' } },
        ],
      },
      lost: {
        t: `He stops with the bandage half rolled. "Under the benches," he says. "Of course. That is where I would have looked, too." He is quiet for a while. "They were our own brothers, and I took them for thieves. I must remember to beg their pardon."`,
        o: [{ n: 'They will forgive you.', to: 'a' }],
      },
      abbot: {
        t: `He is not a wicked man. I tell you now, because before this is over you will want to think so. Last winter a fever took thirty-one children from our choir school, and he sat with every one. In the spring he began to read the oldest books in the library. I thought it was doing him good.`,
        o: [
          { n: 'What was in those books?', to: 'books' },
          { n: 'We will remember that.', to: 'a' },
        ],
      },
      books: {
        t: `I only looked once. It said that there was a bell under the abbey which the dead can hear. The next evening he sent all the bell-ringers to bed early, with a cup of wine each. He said that they deserved a rest. That was forty nights ago.`,
        o: [{ n: 'The night when the eight bells stopped.', to: 'a' }],
      },
      isaude: {
        t: `He takes a small bundle from under his pillow. "This was for her funeral," he says. "I had nobody to bury, so I kept it. She says that I am to stop being sentimental and give it to somebody who is going back down." From the next room, a voice says that it can hear him.`,
        o: [
          {
            n: 'We are glad that she is home.',
            to: null,
            ok: { say: `The bundle is heavier than it looks, and it has been kept very clean.`, fx: { flag: 'isaudetold', find: 1 } },
          },
        ],
      },
      eight: {
        t: `Then nobody silenced them from below. He did it himself, from above. I could hang them again. They would drown out the ninth, as they always did, and the dead would lie down. But then nobody would ever hear who is ringing. I will not touch a rope until you send word from below.`,
        o: [
          {
            n: 'Wait for our word.',
            to: null,
            ok: { say: `He says a blessing over everybody, and then one over the spanner.`, fx: { flag: 'clapperstold', blessed: 1 } },
          },
        ],
      },
      small: {
        t: [
          {
            if: { flag: 'corvane' },
            t: `He sits down beside the cat. "All thirty-one?" he asks. "In their own beds?" For a while he rolls up a bandage, and unrolls it, and rolls it up again. "He searched every grave in the valley," says Brother Anselm. "And I never thought to look downstairs either."`,
          },
          {
            t: `He sits down beside the cat. "All thirty-one?" he asks. "In their own beds?" For a while he rolls up a bandage, and unrolls it, and rolls it up again. "Then somebody must tell Father Corvane," he says. "He sat with every one of them. If he will listen to anything now, he will listen to that."`,
          },
        ],
        o: [
          { n: 'We will tell him.', to: 'a', if: { not: 'corvane' } },
          { n: 'Nobody thought of it. They are asleep now.', to: 'a', if: { flag: 'corvane' } },
        ],
      },
      rest: {
        t: `Thank you for telling me. I had a sermon ready about forgiveness, in case he came home. I have been reading it to the cat. It turns out to be a much shorter sermon than I thought.`,
        o: [{ n: 'We are sorry, brother.', to: 'a' }],
      },
    },
  },

  perpetua: {
    n: 'Miss CJ',
    role: 'Schoolmistress',
    who: 'perpetua',
    start: 'a',
    again: [
      `Next question. Do not be shy, I marked worse for fifty years.`,
      `Yes? You have the look of somebody with a hand half raised.`,
      `She keeps one finger on her page. "And what else?" she says.`,
      `Is that all? There is no shame in asking twice.`,
    ],
    back: [
      `Ah, my evening class. What is it today?`,
      `She puts a ribbon in her book and closes it. "Well?" she says. "What would you like to know?"`,
      `Wipe your feet, please. Now, what is the question?`,
    ],
    nodes: {
      a: {
        t: [
          // The shoe can be read long before anybody knows who is ringing the bell. Until then nobody may speak as if the girl could be met.
          {
            re: 'father',
            if: { flag: 'written', not: 'corvane' },
            t: `She has a name in the book now, and not a number. I keep wondering what became of her father. If you find any of Halvard Morrow's papers down there, I should like to hear about them.`,
          },
          {
            re: 'use',
            if: { flag: 'written' },
            t: `Her name is in the book. I have looked at it four times today, to be sure that it was still there. Go and use it, before she has to wait another night.`,
          },
          {
            if: { flag: 'name' },
            t: `You have found something. I taught children for fifty years, and I know the look of somebody who has the answer. Well? Do not make me guess.`,
            b: `I am still waiting for that answer. What was she called?`,
          },
          {
            if: { flag: 'corvane' },
            t: `A lost child. Of course. Have you ever known a monster to knock? People knock when they want to tell you something, and they knock harder when you do not listen.`,
          },
          {
            re: 'step',
            if: { depth: 1 },
            t: `You are back, and you have all your fingers. If you have found any papers, I will read them to you. If you have found any bones, please leave them on the step.`,
          },
          {
            t: `Come in out of the cold, and mind the globe. Half of the countries on it are in the wrong place, but it is the only one we have.`,
          },
        ],
        o: [
          { re: 'father', n: 'What do the old books say about him?', to: 'father' },
          { re: 'use', n: 'We are going down to her now.', to: 'use' },
          { re: 'step', n: 'No bones this time.', to: 'step' },
          { n: 'She was called Ysolde Morrow.', to: 'write', if: { flag: 'name', not: 'written' } },
          {
            n: 'Her father was Halvard Morrow. And here is her shoe.',
            to: 'shoe',
            if: { flag: ['shoe', 'corvane'], not: 'name' },
            fx: { flag: 'name' },
          },
          {
            n: 'Whose letters are these, in this shoe from the abbey?',
            to: 'letters',
            if: { flag: 'shoe', not: ['name', 'corvane', 'letters'] },
            fx: { flag: 'letters' },
          },
          { n: 'What do the old books say about a bell?', to: 'rec', if: { not: 'name' } },
          { n: 'Who would take the tongues out of eight bells?', to: 'loud', if: { flag: 'prior', not: 'corvane' } },
          { n: 'What do the dead want from us?', to: 'want', if: { not: 'corvane' } },
          { n: "She is Halvard Morrow's child. How can we learn her name?", to: 'how', if: { flag: 'corvane', not: 'name' } },
          {
            n: 'Pay 30 gold for a lesson: one more cast of every spell.',
            need: { gold: 30 },
            if: { cls: 'mage', not: 'lesson' },
            ok: {
              say: `She wipes the blackboard and makes everybody say the hard words again, slowly, until nobody mumbles. It takes an hour. Every spell can be cast one more time in the next fight.`,
              fx: { gold: -30, casts: 1, flag: 'lesson' },
            },
          },
          { n: 'Good evening, Miss CJ.', to: null, later: 1 },
        ],
      },
      step: {
        t: `"I am glad to hear it," says Miss CJ. "The last party left me a jaw. I wrote 'see me' on a label, tied it on, and put it back on the step. In the morning it was gone." She seems quite pleased about this.`,
        o: [{ n: 'We will wipe our feet as well.', to: 'a' }],
      },
      use: {
        t: `"Then go slowly when you get there," says Miss CJ. "Children who have waited for a long time do not like to be hurried. And stand where she can see you. I learned that in my first week, and nobody had told me."`,
        o: [{ n: 'We will remember that.', to: 'a' }],
      },
      father: {
        t: `That he cast the finest bells in the valley, and that his wife was called Agnes. After the winter when the girl died there is not one line about him. No grave, no debts, and no new master at the foundry. A man does not simply stop, my dear. Somebody stopped writing.`,
        o: [{ n: 'We will look for his papers.', to: 'a' }],
      },
      rec: {
        t: `There was a bell foundry on that hill before there was an abbey, and it was the best in the valley. One winter a girl went through the ice at the river gate. The clerk did not trouble to ask who she was. He wrote, "Girl, about nine. Number 41." A year later the abbey was built, in a great hurry.`,
        o: [
          { n: 'Whose child was she?', to: 'whose', if: { not: 'corvane' } },
          { n: "She was Halvard Morrow's. How do we find her name?", to: 'how', if: { flag: 'corvane', not: 'name' } },
          { n: 'We will keep our eyes open.', to: 'a' },
        ],
      },
      whose: {
        t: `I do not know, and it has annoyed me for fifty years. A child is not a number. If you find anything of hers down there, or any of the old bellfounder's papers, bring me word. I have the old christening book, but it is no use without a letter or two to begin from.`,
        o: [
          {
            n: 'We have this shoe. There are letters in it.',
            to: 'letters',
            if: { flag: 'shoe', not: ['name', 'corvane', 'letters'] },
            fx: { flag: 'letters' },
          },
          { n: 'We will bring you what we find.', to: 'a' },
        ],
      },
      // Two letters are not enough until the abbot has said whose child she is.
      letters: {
        t: `She runs one finger down the christening book. "Y and M," she says. "Five girls had those letters. There was a baker's, a smith's, two shepherds' and a bellfounder's." She closes the book. "I could guess. But I will not write a guess in a burial book. Find out whose child she was, and I will do the rest."`,
        o: [{ n: 'We will find out whose child she was.', to: 'a' }],
      },
      loud: {
        t: `Somebody who wanted to hear something else. Think, please. One bell is enough to tell the time, and this town had eight. When my grandfather was dying, my mother put a very loud clock on the landing. It was years before I understood that it was not there to tell us the time.`,
        o: [{ n: 'It was there to cover a sound.', to: 'a' }],
      },
      want: {
        t: `That is the first sensible question that anybody has asked me about it. They come to the door. They look behind you, into the room. They seem to be waiting for an answer. It is only when nobody gives them one that they become angry. I have parents like that.`,
        o: [
          { n: 'Then what is the question?', to: 'quest' },
          { n: 'We will think about it.', to: 'a' },
        ],
      },
      quest: { t: `If I knew that, my dear, I would go outside and answer it.`, o: [{ n: 'We will try to find out.', to: 'a' }] },
      how: {
        t: `Morrow must have written it somewhere. Look for his daybook on the fifth level, where he cast his bells. Look for anything of hers as well. A shoe, a toy, a spoon. Mothers mark things. Bring me a letter or two, and I will do the rest.`,
        o: [
          { n: 'We have this shoe. There are letters in it.', to: 'shoe', if: { flag: 'shoe', not: 'name' }, fx: { flag: 'name' } },
          { n: 'We will look for it.', to: 'a' },
        ],
      },
      shoe: {
        t: `Y and M. Give me the christening book. "Ysolde, daughter of Halvard Morrow, founder of bells, and of Agnes, who died of it." And here is the burial book, nine years later. "Girl, about nine, drowned at the river gate. Number 41." Nobody asked who she was. Oh, my dear. He lost both of them.`,
        o: [{ n: 'Then write her name in the burial book.', to: 'write' }],
      },
      write: {
        t: [
          {
            if: { not: 'corvane' },
            t: `She opens the burial book, strikes out a number that is three hundred years old, and writes the name above it in a steady hand. "There," she says. "Remember it when you go back down. Her father was the bellfounder on that hill, and it is a bell that keeps us all awake. I do not think that is chance."`,
          },
          {
            t: `She opens the burial book, strikes out a number that is three hundred years old, and writes the name above it in a steady hand. "There," she says. "Tell it to the girl. She will have been taught not to go with strangers. But somebody who knows your name is not quite a stranger."`,
          },
        ],
        o: [
          {
            n: 'We will tell her.',
            to: null,
            if: { flag: 'corvane' },
            ok: { say: `She blots the page. "And do up her coat, if she has one," says Miss CJ.`, fx: { flag: 'written', casts: 1 } },
          },
          {
            n: 'We will remember it.',
            to: null,
            if: { not: 'corvane' },
            ok: { say: `She blots the page. "Ysolde Morrow," says Miss CJ, to hear how it sounds.`, fx: { flag: 'written', casts: 1 } },
          },
        ],
      },
    },
  },

  edda: {
    n: 'Edda Harrow',
    role: 'Gravedigger',
    who: 'edda',
    start: 'a',
    again: [
      `Was there something else? I can dig and listen.`,
      `She leans on her spade and waits.`,
      `Ask, if you want to. They are not going anywhere for an hour or two.`,
      `What more do you want to know?`,
    ],
    back: [
      `Oh, it is you. I listened for the footsteps, and they were the right sort.`,
      `She pushes the spade into the ground and wipes her hands. "Yes?" she says.`,
      `Mind the edge there. What is it?`,
    ],
    nodes: {
      a: {
        t: [
          {
            re: 'row',
            if: { flag: 'ringback', not: 'paid2' },
            t: `I have started a new row on the east side, where the sun comes in. For once I am in no hurry to fill it.`,
          },
          {
            re: 'spade',
            if: { flag: 'ringback' },
            t: `They told me about the little girl. So that is what he was doing. He was not digging graves at all. Everybody else went and knocked on doors, and my Tam got his spade and started looking.`,
          },
          {
            if: { flag: 'tam' },
            t: `You have something in your hand. You have been holding it tightly ever since you came through the gate, and not one of you will look at me.`,
            b: `Open your hand, please. I would rather know.`,
          },
          { re: 'yet', if: { flag: 'edda', depth: 1 }, t: `You have not found him yet. It is all right, you do not need to say it.` },
          {
            t: `I am Edda Harrow, and I dig the graves in this churchyard. Lately I dig them again and again. The dead climb out at night and walk home, and in the morning we carry them back. I have filled in the same row four times now.`,
          },
        ],
        o: [
          { re: 'row', n: 'We hope that it stays empty.', to: 'row' },
          { re: 'spade', n: 'He looked harder than anybody.', to: 'spade' },
          { re: 'yet', n: 'We are still looking for him.', to: 'yet' },
          { n: 'Give her the ring.', to: 'ring', if: { flag: 'tam', not: 'ringback' } },
          { n: 'Is somebody of yours down there?', to: 'tam', if: { not: 'tam' } },
          { n: 'What do the dead do when they come up?', to: 'dead' },
          { n: 'We will let you work.', to: null, later: 1 },
        ],
      },
      yet: {
        t: `She nods. "Listen for a spade," she says. "If you hear somebody digging, and then stopping, and then sighing, that is him. He sighed over every single one, and for twenty-six years I told him about it."`,
        o: [{ n: 'We will listen for it.', to: 'a' }],
      },
      spade: {
        t: `"He will have gone about it in rows," says Edda. "Everybody else ran from door to door, and my Tam began in one corner." She wipes her nose on her glove. "When you see that child, tell her that somebody was looking for her properly."`,
        o: [{ n: 'We will tell her.', to: 'a' }],
      },
      row: {
        t: `"So do I," says Edda. "But I have dug it straight, in case. He would have come up and told me if it was crooked." She looks along the row, and moves one stone by the width of a finger.`,
        o: [{ n: 'It is a very straight row.', to: 'a' }],
      },
      tam: {
        t: `My husband, Tam. We dug the graves here together for twenty-six years. His heart gave out in the spring, and the monks put him in the Undercroft, as a kindness to me. All the others got up and came home. I left the door open, and he never came. He will be on the first level, if he is anywhere.`,
        o: [
          { n: 'We will look for him.', to: 'ask', fx: { flag: 'edda' } },
          { n: 'We cannot promise anything.', to: 'ask', fx: { flag: 'edda' } },
        ],
      },
      ask: {
        t: `He wears a wedding ring. I would like it back. And if he is still on his feet, please tell him that Edda says to come in now, it is late. He never would listen to anybody else.`,
        o: [{ n: 'We will tell him.', to: null }],
      },
      dead: {
        t: [
          {
            k: 'c',
            if: { flag: 'paid2' },
            t: `The same as before. They go home, and then they come back here and look about. But I know what they are looking for now. So I hold the lantern while they sweep the snow off the pond, and I move the wheelbarrow for them. They have begun to put it back.`,
          },
          {
            t: `They go home first. If nobody helps them there, they come back here and look about. They sweep the snow off the pond and look down through the ice. They move my wheelbarrow and look behind it. I have shouted at them for it. I would not mind so much if they put it back.`,
          },
        ],
        o: [
          { n: 'What are they looking for?', to: 'look', if: { not: 'corvane' } },
          { n: 'They are looking for a lost child.', to: 'lost', if: { flag: 'corvane', not: 'paid2' } },
          { n: 'That must be hard.', to: 'a', if: { not: 'paid2' } },
          { n: 'They will be glad of the light.', to: 'a', if: { flag: 'paid2' } },
        ],
      },
      lost: {
        t: `She lets go of the spade. "So that is why they sweep the pond," says Edda. "And I stood there and shouted at them about a wheelbarrow." She looks at it for a while. Then she tips it on its side, so that anybody can see that there is nothing behind it.`,
        o: [{ n: 'You could not have known.', to: 'a' }],
      },
      look: { t: `Something small, I think. They always look low down.`, o: [{ n: 'Thank you, Edda.', to: 'a' }] },
      ring: {
        t: [
          {
            if: { not: 'edda' },
            t: `She turns the ring to the light and reads the words inside it, though she must know them by heart. "My husband's," she says. "The monks buried him down there in the spring. All the others came home, and he never did. Was he digging?"`,
          },
          {
            t: `She turns the ring to the light and reads the words inside it, though she must know them by heart. "Was he digging?" she asks.`,
          },
        ],
        o: [
          { n: 'Yes. The row was perfectly straight.', to: 'yes' },
          { n: 'He stopped when we said your name.', to: 'yes', if: { flag: 'called' } },
        ],
      },
      yes: {
        t: `She laughs, and then she has to press the back of her hand to her mouth. "Of course he was," she says. "Twenty-six years, and I never once saw him leave a job until the morning." She fetches something heavy from her shed, wrapped in a sack. "We dug this up years ago, and nobody ever asked for it. You need it more than I do."`,
        o: [
          {
            n: 'Good night, Edda.',
            to: null,
            ok: {
              say: `Edda puts the ring on, beside her own. It is too big for her, so she holds that hand closed. Then she picks up her spade and goes back to work.`,
              fx: { flag: 'ringback', find: 1 },
            },
          },
        ],
      },
    },
  },

  ysolde: {
    n: 'The Girl at the Rope',
    who: 'ysolde',
    start: 'a',
    again: [
      `She pulls twice, and rests, and looks at the party again.`,
      `She waits politely, as she has been taught to.`,
      `She shifts her one bare foot on the wet stone. She does not let go of the rope.`,
      `"You can think about it," she says. "I do not mind. I am used to waiting."`,
    ],
    back: [
      `"It is you again," says the girl. She seems glad of it, but she does not stop ringing.`,
      `She has not moved. She pulls twice, and rests, and then she nods to the party as if to neighbours.`,
      `"I counted while you were gone," she says. "I lost my place, so I began again."`,
    ],
    nodes: {
      a: {
        t: [
          {
            if: { flag: 'met' },
            t: `She is still there, and she is still holding the rope. "You came back," she says. "People do not usually."`,
          },
          {
            t: `The bell hangs over a floor of wet stone. A girl of about nine holds the end of its rope. Her hair is dripping, and she has only one shoe. She pulls twice, rests, and pulls again. Then she sees the party. "Oh," she says. "The hammer stopped. I thought that it was Papa, coming to fetch me."`,
          },
        ],
        o: [
          { n: 'Why are you ringing the bell?', to: 'why' },
          { n: 'What is your name?', to: 'ask', if: { not: 'name' } },
          { n: 'Decide what is to be done about the bell.', to: 'end' },
          { n: 'Wait here. We will come back.', to: null, later: 1, fx: { flag: 'met' } },
        ],
      },
      why: {
        t: `"It is what you do," she says. "If you are lost, you find a bell and ring it, two and a rest, and you stay where you are. Then he comes. He promised." She looks at her hands. "I have stayed where I am. I have been very good about it. Lots of other people came, but none of them was him."`,
        o: [
          { n: 'He could not hear it. He was deaf.', to: 'deaf' },
          { n: 'A man called Tam has been digging for you.', to: 'tam', if: { flag: 'ringback' } },
          { n: 'Talk about something else.', to: 'a' },
        ],
      },
      deaf: {
        t: `She thinks about it. "He did always say 'what?'," she says. Then, in a smaller voice, "I thought that he was cross with me about the ice."`,
        o: [{ n: 'He was never cross. He was looking for you.', to: 'a' }],
      },
      tam: {
        t: `"Did he look in the corners?" she asks. She is told that he began in one corner, and went on from there in rows. She nods. "That is the right way," she says. "Most people only look in the middle." She pulls the rope twice, and rests, and seems to stand a little straighter.`,
        o: [{ n: 'He looked for you properly.', to: 'a' }],
      },
      ask: {
        t: `She takes half a step back. "I am not supposed to tell that to strangers," she says. "And I must not go anywhere with somebody who does not know it. If you were from my father, you would know." It is a good rule. Somebody took trouble over teaching it to her.`,
        o: [{ n: 'Then we will find it out.', to: 'hint' }],
      },
      hint: {
        t: `The name must be written down somewhere. Halvard Morrow worked on the floor above, and he kept a daybook. In Vessen, Miss CJ has the old christening book, and one small thing of the girl's would be enough for her to begin from.`,
        o: [{ n: 'Go back to the girl.', to: 'a' }],
      },
      end: {
        t: `The rope sways. Above, on every stair and in every street of Vessen, the dead are standing still and listening. Whatever is done here will be done once.`,
        o: [
          { n: '"Ysolde. It is time to go home."', to: 'home', need: { flag: 'name' } },
          { n: 'Send word to Anselm to ring the eight bells.', to: 'eight', need: { flag: 'clappers' } },
          { n: 'Break the ninth bell.', to: 'break' },
          { n: 'Take the rope from her hands.', to: 'rope' },
        ],
      },
      home: {
        t: [
          {
            if: { flag: 'knew' },
            t: `She stares. Then somebody behind the party says it too, in a voice like a cracked bell. He has crawled the whole way from the furnace, and he is holding out his hand. "Two and a rest," says Halvard Morrow. "I felt it in the floor. I am sorry, my love. I am so late."`,
          },
          {
            t: `She stares. Nobody has said it for three hundred years. "That is me," she says. She lets go of the rope, one finger at a time, as if it might be a trick. Then she puts a small, cold hand in {hero}'s. "Is it far?" she asks.`,
          },
        ],
        o: [
          { n: 'It is not far now.', to: null, if: { not: 'knew' }, fx: { flag: 'end_home' } },
          { n: 'Let the two of them go home.', to: null, if: { flag: 'knew' }, fx: { flag: 'end_home' } },
          { n: 'Ask her to wait a little longer.', to: 'a' },
        ],
      },
      eight: {
        t: `The message goes up on the kitchen hoist. Eight bells will ring over Vessen again, every night, and nobody will hear the ninth. The dead will lie down. The girl will go on ringing, and she will never know that it makes no sound. "Is that my father?" she asks, when the hoist creaks.`,
        o: [
          { n: 'Tell her to be patient, and go.', to: null, fx: { flag: 'end_eight' } },
          { n: 'Stop the hoist. Not yet.', to: 'a' },
        ],
      },
      break: {
        t: `{hero} picks up Halvard Morrow's own hammer. The girl lets go of the rope and puts her hands over her ears. "But how will he find me?" she asks.`,
        o: [
          { n: 'Strike the bell.', to: null, fx: { flag: 'end_break' } },
          { n: 'Put the hammer down.', to: 'a' },
        ],
      },
      rope: {
        t: `She does not want to give it up. When she does, the rope is warm, and it fits {hero}'s hand as though it had been made for it. Every dead ear from here to the sea turns this way. They will look for whatever they are told to look for. They will do anything at all.`,
        o: [
          { n: 'Ring it.', to: null, fx: { flag: 'end_rope' } },
          { n: 'Give the rope back to her.', to: 'a' },
        ],
      },
    },
  },
};

// ---- the bosses: `before` is said in the doorway, and `after` when the fight is won ----
export const BOSS = {
  prior: {
    n: 'Prior Aldous',
    depth: 2,
    before: {
      n: 'Prior Aldous',
      who: 'aldous',
      start: 'a',
      nodes: {
        a: {
          t: `A long table is laid for fifty-two. Prior Aldous sits at the head of it with a napkin tucked into his collar, and all the plates are clean. "Supper is at the eighth bell," he says. "But the eighth bell does not ring any more. So I never know whether I have eaten."`,
          o: [
            { n: 'We need the key to the Ossuary stairs.', to: 'key' },
            { n: 'Your mother called you Wat.', to: 'wat', need: { flag: 'wat' } },
            { n: 'Fight.', to: null },
          ],
        },
        key: {
          t: `"Father Abbot gave it to me," he says, and he touches the cord around his neck. "Nobody is to follow him. He will send for me when he has found the children. I did let some soldiers by. They asked so politely, but they would not stay for supper." He looks the party over from one end to the other. "Do sit down," he says.`,
          o: [
            { n: 'Ask him why the eight bells stopped.', to: 'why' },
            { n: 'Fight.', to: null },
          ],
        },
        why: {
          t: `"I should not say. He told me not to say." He licks his fingers, although there is nothing on them. "It was so quiet afterwards. And then it was not. And then I was so hungry." He folds his napkin and gets up. "I shall say grace," says the Prior.`,
          o: [{ n: 'Fight.', to: null }],
        },
        wat: {
          t: `His face goes slack, and then for a moment it is somebody else's: a carter's son with flour on his chin, a long way from home. "She made a very good pie," he whispers. "Please be quick. I do not think I can hold him off for long." The next fight begins with Bless.`,
          o: [
            {
              n: 'We will be quick.',
              to: null,
              ok: { say: `He shuts his eyes. When he opens them again, they are not his.`, fx: { blessed: 1 } },
            },
          ],
        },
      },
    },
    after: {
      n: 'Prior Aldous',
      who: 'aldous',
      start: 'a',
      nodes: {
        a: {
          t: `Prior Aldous lies where he fell. He is dying, and this time he will not get up again. The hunger has gone out of his face. "It was the tongues," he whispers. "Father Abbot had me take them out of the eight bells, so that he could hear the other one. I thought, well, he is grieving."`,
          o: [{ n: 'Take the key to the Ossuary.', to: 'b' }],
        },
        b: {
          t: `He lets go of the key, and then he is dead. So the ninth bell did not begin forty nights ago. That was only when the eight bells stopped covering it. Somebody has been ringing it for a very long time. The abbot will know more. He is in the Ossuary, on the fourth level.`,
          o: [{ n: 'Go on.', to: null, fx: { flag: 'prior' } }],
        },
      },
    },
  },

  corvane: {
    n: 'Abbot Corvane',
    depth: 4,
    before: {
      n: 'Abbot Corvane',
      who: 'corvane',
      start: 'a',
      nodes: {
        a: {
          t: `The old man does not turn round until he has finished his prayer. He is tired, polite and entirely sane. "Thirty-one children," he says. "The youngest was four. I told thirty-one mothers that it was the will of heaven. Then I read that there was a bell which the dead can hear."`,
          o: [
            { n: 'The children did come. We have seen them.', to: 'beds', need: { flag: 'beds' } },
            { n: 'Your bells are killing the living.', to: 'cost' },
            { n: 'Stop ringing them, and come home.', to: 'stop' },
            { n: 'Fight.', to: null },
          ],
        },
        cost: {
          t: `"I know. I have a list. I write down everybody." He shows it to them. It is a long list, in beautiful writing. "I hung the small bells so that the sound would reach every grave. I thought that if it were only loud enough, the next one through the door would be a child who knew me."`,
          o: [
            { n: 'The children did come. We have seen them.', to: 'beds', need: { flag: 'beds' } },
            { n: 'Nobody else is going to pay for that.', to: 'stop' },
            { n: 'Fight.', to: null },
          ],
        },
        stop: {
          t: `"If I stop now, then they all died for nothing," says the abbot. "You must see that. I am sorry. I am going to be sorry about you, too." He writes something at the bottom of the list, and blows on the ink to dry it.`,
          o: [{ n: 'Fight.', to: null }],
        },
        beds: {
          t: `"They went home," {hero} tells the abbot. "To their own beds. They waited there for somebody to say good night." The abbot opens his mouth, and nothing comes out. Behind him his followers look at one another. He had searched every grave in the valley. He had not looked upstairs.`,
          o: [{ n: 'It is not too late to stop.', to: 'late' }],
        },
        late: {
          t: `"It is, though," he says gently. "I have been doing this for forty nights. If I put it down, I shall have to look at it." His hand shakes as he raises the staff. The next fight begins with Bless, and every spell can be cast one more time.`,
          o: [{ n: 'Fight.', to: null, ok: { say: `"Thank you for telling me," says Abbot Corvane.`, fx: { blessed: 1, casts: 1 } } }],
        },
      },
    },
    after: {
      n: 'Abbot Corvane',
      who: 'corvane',
      start: 'a',
      nodes: {
        a: {
          t: `The small bells stop, one after another. The great one does not. Two short strokes, and a rest. Abbot Corvane lies where he fell, and he is dying. "You thought that it was me," he says. "I only silenced the eight bells, so that I could hear the ninth. Listen. Those are very small hands."`,
          o: [{ n: 'Who is ringing it?', to: 'b' }],
        },
        b: {
          t: `"A child. She is lost, and she is ringing for somebody to come. The dead heard her, and they did what neighbours do. They got up and went from door to door to ask for help. They were never coming home. They were out looking for her. And I wrote down that they were mine."`,
          o: [{ n: 'Whose child is she?', to: 'c' }],
        },
        c: {
          t: `"Halvard Morrow's. He is below, on the sixth level, and he is casting a tenth bell. It will call the living as well as the dead. Stop him. Then go to the girl. But find out what she is called first. She will not go with a stranger." "I ought to have asked," he says, and then he is dead.`,
          o: [{ n: 'Go down to the Foundry.', to: null, fx: { flag: 'corvane' } }],
        },
      },
    },
  },

  founder: {
    n: 'Halvard Morrow',
    depth: 6,
    before: {
      n: 'Halvard Morrow',
      who: 'halvard',
      start: 'a',
      nodes: {
        a: {
          t: `He is much too tall. As each part of him wore out, he made a new one in bronze. He has his back to the door and he does not turn round, not even when the great bell rings beside him. Then the party's shadows fall across his work. "NOT FINISHED," says Halvard Morrow, far too loudly.`,
          o: [
            { n: 'Shout at him to stop.', to: 'shout' },
            { n: 'Hold up the little shoe.', to: 'shoe', need: { flag: 'shoe' } },
            { n: 'Write "Ysolde" on his slate, and show it to him.', to: 'slate', need: { flag: 'name' } },
            { n: 'Fight.', to: null },
          ],
        },
        shout: {
          t: `He watches their mouths move, and shakes his head. "NINE BELLS," he says. "SHE HAS NOT HEARD ONE OF THEM. THE TENTH WILL BE LOUD ENOUGH." Behind him the ninth bell rings, twice and a rest. He does not so much as blink. He cannot hear it. He has not heard anything for three hundred years.`,
          o: [{ n: 'Fight.', to: null }],
        },
        shoe: {
          t: `He puts down his tongs. He takes the shoe in a hand made of bronze, and he does up the buckle without looking, as one who has done it every morning. "SHE HAD THE OTHER ONE ON," he says. Then, more quietly, "Where did you get this?" The next fight begins with Bless.`,
          o: [{ n: 'Point at the bell behind him.', to: 'turn', fx: { flag: 'knew', blessed: 1 } }],
        },
        slate: {
          t: `He reads it. He wipes his eyes with the back of a bronze wrist, and he reads it again. "I made it up," he says. "The name. Her mother wanted Agnes." It is the first thing he has said that was not a shout. Every spell can be cast one more time in the next fight.`,
          o: [{ n: 'Point at the bell behind him.', to: 'turn', fx: { flag: 'knew', casts: 1 } }],
        },
        turn: {
          t: `He will not look. "It is nearly cool," he says. "An hour. I only need another hour, and then she will hear me." A man who has worked at one thing for three hundred years cannot put it down because somebody asks him to. He picks up his hammer, and he is crying.`,
          o: [{ n: 'Fight.', to: null }],
        },
      },
    },
    after: {
      n: 'Halvard Morrow',
      who: 'halvard',
      start: 'a',
      nodes: {
        a: {
          t: `The mould of the tenth bell cracks from top to bottom, and the metal runs away down the drains. Halvard Morrow lies with his cheek against the floor. The ninth bell rings. He puts his palm flat on the stone, and he frowns. "What is that?" he says. "How long has that been going on?"`,
          o: [{ n: 'Tap it out for him: two, and a rest.', to: 'b' }],
        },
        b: {
          t: [
            {
              if: { flag: 'knew' },
              t: `He knows it at once. He taught it to her. He looks at the bell, a few steps from his own bench, and at the rope, and he sees who is holding it. He cannot get up. He begins to crawl. Somebody will have to reach her first, and say the right thing.`,
            },
            {
              t: `He goes very still. "That is what I taught her," he says. "If she was ever lost." He tries to say a name, and he finds that it is gone. He used up everything else to make the bells, and that must have gone in with the rest. He closes his eyes. The rope is still moving.`,
            },
          ],
          o: [
            { n: 'Write "Ysolde" in the dust beside his hand.', to: 'c', if: { flag: 'name', not: 'knew' }, fx: { flag: 'knew' } },
            { n: 'Go to the girl at the rope.', to: null, fx: { flag: 'founder' } },
          ],
        },
        // The last time that somebody can tell him. The party may have learned the name after it had begun to fight him.
        c: {
          t: `The scratching makes him open his eyes. He puts a bronze finger under the word and moves it along, letter by letter, like a child who is learning to read. "Ysolde," says Halvard Morrow. He looks up, and he sees who is holding the rope. He cannot get up. He begins to crawl. Somebody will have to reach her first.`,
          o: [{ n: 'Go to the girl at the rope.', to: null, fx: { flag: 'founder' } }],
        },
      },
    },
  },
};

// ---- met in the halls ----
export const EVENTS = {
  // the Undercroft
  shoe: {
    n: 'A Small Shoe',
    who: null,
    area: 'undercroft',
    depth: 1,
    start: 'a',
    back: [
      `The little shoe is still in its niche. Its buckle shines when the light comes near.`,
      `Nobody has moved the shoe. The card beside it still asks for it to be kept safe for her father.`,
    ],
    nodes: {
      a: {
        t: `One niche in a wall of urns holds no urn. It holds a child's shoe, black with age, with a brass buckle that somebody has kept polished. A card beside it says, "Found at the river gate. Keep it safe for her father."`,
        o: [
          { n: 'Take the shoe along.', to: 'b', fx: { flag: 'shoe' } },
          {
            n: '{who} takes it, and feels under the lining',
            need: { cls: 'thief' },
            ok: {
              say: `There are two letters stitched there, a Y and an M, and an old silver coin for luck. Miss CJ at the schoolhouse might know whose letters they are. {who} wraps the shoe up, and the party takes it along.`,
              fx: { flag: 'shoe', gold: 25 },
            },
          },
          {
            n: '{who} says a prayer for the owner',
            need: { cls: 'cleric' },
            if: { not: 'prayed' },
            to: 'c',
            fx: { flag: 'prayed', blessed: 1 },
          },
          { n: 'Leave it where it is.', to: null, later: 1 },
        ],
      },
      // A prayer is not a decision about the shoe, so that is still asked afterwards.
      c: {
        t: `It is a short prayer, as nobody knows what name to put in it. The buckle grows warm. The next fight begins with Bless. The shoe is still in its niche, and the card still says to keep it safe for her father.`,
        o: [
          { n: 'Take the shoe along.', to: 'b', fx: { flag: 'shoe' } },
          { n: 'Leave it where it is.', to: null, later: 1 },
        ],
      },
      b: {
        t: `The party takes the shoe. Two letters are stitched inside it, a Y and an M. Miss CJ at the schoolhouse might know whose they are. Three hundred years of monks have dusted this shoe, and not one of them wrote down why.`,
        o: [{ n: 'Wrap it up carefully.', to: null }],
      },
    },
  },

  tam: {
    n: 'The Straight Row',
    who: 'tam',
    area: 'undercroft',
    depth: 1,
    start: 'a',
    nodes: {
      a: {
        t: [
          {
            if: { flag: 'edda' },
            t: `A dead man in a gravedigger's apron is digging a grave. There is a whole row of them behind him, all empty, and as straight as a ruler. He wears a wedding ring. This is Tam Harrow, whom Edda asked the party to look for. He sifts each spadeful of earth through his fingers, as if he had lost something in it.`,
          },
          {
            t: `A dead man in a gravedigger's apron is digging a grave. There is a whole row of them behind him, all empty, and as straight as a ruler. He sifts each spadeful of earth through his fingers, as if he had lost something in it. He wears a wedding ring. Somebody in Vessen may be missing him.`,
          },
        ],
        o: [
          { n: '"Edda says to come in now. It is late."', to: 'b', need: { flag: 'edda' }, fx: { flag: 'called' } },
          {
            n: '{who} picks up a second spade',
            need: { cls: 'fighter' },
            ok: {
              say: `They dig side by side for an hour. Nothing turns up. The dead man nods, as one worker to another, gives {who} his ring to hold, and lies down in the new grave to rest his eyes. The ring says "Edda and Tam" inside.`,
              fx: { flag: 'tam', xp: 60 },
            },
          },
          {
            n: '{who} slips the ring off his finger, unnoticed',
            need: { cls: 'thief' },
            p: 70,
            check: 'dex',
            ok: {
              say: `{who} shakes his hand in greeting, as one shakes hands with anybody. When the hand is let go, the ring has gone with it. The dead man looks at his bare finger, puts down the spade, and lies down in the grave. The ring says "Edda and Tam" inside.`,
              fx: { flag: 'tam', xp: 60 },
            },
            bad: {
              say: `The ring sticks at the knuckle, and the dead man looks up. {who} has it in the end, but gets the flat of the spade first. The ring says "Edda and Tam" inside.`,
              fx: { flag: 'tam', hp: -6 },
            },
          },
          {
            n: 'Pull the ring off his hand by force.',
            p: 40,
            check: 'str',
            ok: {
              say: `He looks at his bare finger, and then he sits down, slowly, like a man who has remembered something. He does not get up again. The ring says "Edda and Tam" inside.`,
              fx: { flag: 'tam' },
            },
            bad: {
              say: `He does not let it go easily, and he has dug graves for twenty-six years. Everybody loses 5 hit points. The ring says "Edda and Tam" inside.`,
              fx: { flag: 'tam', all: -5 },
            },
          },
        ],
      },
      b: {
        t: `The dead man stops with his foot on the spade. "Late?" he says. It is hardly a voice at all. He looks along the row of graves, and wipes his spade clean. Then he takes off his ring, puts it into {hero}'s hand for Edda, and lies down in the last grave that he dug.`,
        o: [
          {
            n: 'Take the ring to Edda, in the churchyard.',
            to: null,
            ok: { say: `The ring says "Edda and Tam" inside. It is still warm, though he was not.`, fx: { flag: 'tam', xp: 60 } },
          },
        ],
      },
    },
  },

  poorbox: {
    n: 'For the Poor',
    who: null,
    area: 'undercroft',
    start: 'a',
    back: [
      `The iron alms box is still bolted to its pillar. It rattles when somebody walks past.`,
      `The poor box has not been emptied while the party was away.`,
    ],
    nodes: {
      a: {
        t: `An iron alms box is bolted to a pillar. The words "For the Poor" are cast into its lid, and under them somebody has scratched, "That means you, Brother Odo." Something inside it rattles.`,
        o: [
          {
            n: '{who} picks the lock',
            need: { cls: 'thief' },
            p: 65,
            check: 'dex',
            ok: { say: `It opens like a book. There are 60 gold pieces inside, and a note that says, "I knew it. O."`, fx: { gold: 60 } },
            bad: { say: `The box has teeth. {who} loses 7 hit points, most of them out of one thumb.`, fx: { hp: -7 } },
          },
          {
            n: '{who} pulls it off the pillar',
            need: { cls: 'fighter' },
            ok: {
              say: `The pillar comes too, a little. {who} loses 3 hit points, and the party gains 35 gold and a good deal of dust.`,
              fx: { hp: -3, gold: 35 },
            },
          },
          { n: 'Put 10 gold in it', need: { gold: 10 }, to: 'b' },
          { n: 'Walk on.', to: null, later: 1 },
        ],
      },
      b: {
        t: `The coins fall for much longer than the box is deep. Nothing else happens, except that everybody feels a little better about the evening. The next fight begins with Bless.`,
        o: [
          {
            n: 'Go on.',
            to: null,
            ok: { say: `Far below, something says "Thank you" in a surprised voice.`, fx: { gold: -10, blessed: 1 } },
          },
        ],
      },
    },
  },

  choir: {
    n: 'An Empty Place',
    who: null,
    area: 'undercroft',
    start: 'a',
    back: [
      `The five dead monks have reached the end of the third verse again. The hoods turn to the empty place, and nobody sings.`,
      `The hymn stops at the same line as before. The place in the front row is still empty.`,
    ],
    nodes: {
      a: {
        t: `Five dead monks stand in two rows, singing the last hymn of the day. At the end of the third verse they stop. There is an empty place in the front row, and every hood turns towards it. Nobody sings the next line. They sigh, and go back to the beginning.`,
        o: [
          {
            n: '{who} knows the line, and sings it',
            need: { cls: 'cleric' },
            ok: {
              say: `The five of them join in, and for once the hymn has an end. They bow to {who}, fold their hands, and lie down. The next fight begins with Bless.`,
              fx: { blessed: 1, xp: 60 },
            },
          },
          {
            n: '{who} reads it from the hymn book',
            need: { cls: 'mage' },
            p: 75,
            check: 'int',
            ok: {
              say: `{who} cannot sing at all, but the words are right, and the monks are too polite to mention it. They lie down. There are 30 gold pieces in the collection plate.`,
              fx: { gold: 30, xp: 60 },
            },
            bad: {
              say: `That was the index. The hoods turn, the singing becomes something else, and everybody loses 4 hit points.`,
              fx: { all: -4 },
            },
          },
          {
            n: 'Step into the empty place and hum.',
            p: 40,
            check: 'cha',
            ok: {
              say: `It is close enough. The oldest monk pats {who} on the shoulder with three fingers, and all five of them lie down to sleep.`,
              fx: { blessed: 1 },
            },
            bad: { say: `It is not close enough. The scream is in perfect harmony. Everybody loses 5 hit points.`, fx: { all: -5 } },
          },
          { n: 'Let them practise.', to: null, later: 1 },
        ],
      },
    },
  },

  beds: {
    n: 'Thirty-One Small Beds',
    who: null,
    area: 'undercroft',
    depth: 2,
    start: 'a',
    back: [
      `The thirty-one children have not moved. Their eyes are still open, and they are still being very good.`,
      `Thirty-one pairs of eyes turn to the door. Nobody has come to say good night yet.`,
    ],
    nodes: {
      a: {
        t: `The choir school slept down here in the winter, beside the kitchen chimney. There are thirty-one small beds, and there is somebody in every one. They have been dead since the fever. The covers are pulled up to their chins. All of their eyes are open, and they are being very good.`,
        o: [
          { n: 'Say good night to them.', to: 'b' },
          {
            n: '{who} tells them a story',
            need: { cls: 'ranger' },
            ok: {
              say: `It has a bear in it. It is a long story, and at the end the bear gets home. By then there are thirty-one pairs of closed eyes. They only came home and wanted somebody to say good night. The abbot ought to know. Everybody heals 6 hit points.`,
              fx: { flag: 'beds', all: 6, xp: 60 },
            },
          },
          {
            n: '{who} tucks them in, one by one',
            need: { cls: 'paladin' },
            ok: {
              say: `It takes a long time to do it properly. They only came home and wanted somebody to say good night. The abbot ought to know. The next fight begins with Bless.`,
              fx: { flag: 'beds', blessed: 1, xp: 60 },
            },
          },
          { n: 'Close the door quietly.', to: null, later: 1 },
        ],
      },
      b: {
        t: `"Good night," says {hero}. Thirty-one voices answer, all together, as they were taught. Then the eyes close, along the row, like candles being put out. Abbot Corvane went down to look for these children. They had only gone home to bed. Somebody ought to tell him.`,
        o: [
          {
            n: 'Go out on tiptoe.',
            to: null,
            ok: { say: `Behind the door, somebody very small giggles, and is told to hush.`, fx: { flag: 'beds', xp: 60 } },
          },
        ],
      },
    },
  },

  coffin: {
    n: 'The Knocking Coffin',
    who: null,
    area: 'undercroft',
    start: 'a',
    back: [
      `"Are you still there?" whispers Jem Wick from inside the coffin. His mother and father have not moved.`,
      `The knocking has grown tired. The dead man and the dead woman are still looking down at the lid, and Jem is still under it.`,
    ],
    nodes: {
      a: {
        t: `Somebody is knocking on the inside of a coffin. A dead man and a dead woman stand beside it and look down at the lid. "Is anybody there?" whispers a boy. "I am Jem Wick. That is my mum and dad. I only wanted to see them. Now they will not let me out of their sight."`,
        o: [
          {
            n: '{who} promises to see the boy home',
            need: { cls: 'paladin' },
            ok: {
              say: `The dead woman searches {who}'s face, and then she straightens the boy's collar and steps back. They walk away hand in hand. Jem runs for the stairs, and he does not look round until he is nearly there.`,
              fx: { flag: 'jem', xp: 60 },
            },
          },
          {
            n: '{who} slips the boy out behind them',
            need: { cls: 'thief' },
            p: 75,
            check: 'dex',
            ok: {
              say: `The coffin has a loose end board. By the time the parents lift the lid, Jem is halfway up the stairs. They look into the empty box, and his mother seems relieved.`,
              fx: { flag: 'jem' },
            },
            bad: {
              say: `The board squeaks. {who} loses 8 hit points keeping four dead hands busy, but Jem is away up the stairs.`,
              fx: { flag: 'jem', hp: -8 },
            },
          },
          {
            n: 'Tell his parents that it is past his bedtime.',
            p: 50,
            check: 'cha',
            ok: {
              say: `The dead man thinks it over. He pats the lid twice, lifts it, and points at the stairs in a way that every child knows. Jem goes.`,
              fx: { flag: 'jem' },
            },
            bad: {
              say: `They do not care to be told so by a stranger. Everybody loses 4 hit points before Jem is out and running.`,
              fx: { flag: 'jem', all: -4 },
            },
          },
          { n: 'Leave the family to it.', to: null, later: 1 },
        ],
      },
    },
  },

  ropes: {
    n: "The Ringers' Room",
    who: null,
    area: 'undercroft',
    depth: 2,
    start: 'a',
    back: [
      `The eight ropes hang where they hung before, over the benches and the wine cups.`,
      `It is quiet in the ringers' room. One of the eight ropes is swaying a little, but there is a draught.`,
    ],
    nodes: {
      a: {
        t: `Eight bell ropes hang down through eight holes in the ceiling. They go all the way up to the tower. There are benches here for the ringers, and eight wine cups, and a card that says, "Drink up, and sleep well. You have earned it. Corvane."`,
        o: [
          { n: 'Pull one of the ropes.', to: 'b' },
          {
            n: '{who} climbs up to have a look',
            need: { cls: 'ranger' },
            p: 75,
            check: 'str',
            ok: {
              say: `The bell is there, and there is nothing inside it. Its tongue has been taken out with a spanner. Somebody wanted the eight bells silent. A jackdaw has nested in the empty place, on 40 gold pieces.`,
              fx: { gold: 40 },
            },
            bad: {
              say: `The rope is as rotten as the abbot's conscience. {who} loses 9 hit points, but did see that the bell up there has no tongue in it.`,
              fx: { hp: -9 },
            },
          },
          {
            n: '{who} sniffs at the wine',
            need: { cls: 'mage' },
            ok: {
              say: `Poppy. Enough to make eight strong men sleep through anything, such as somebody climbing past them with a spanner. The rest of the bottle makes a fair healing potion.`,
              fx: { potion: 1 },
            },
          },
          { n: 'Touch nothing.', to: null, later: 1 },
        ],
      },
      b: {
        t: `The rope moves. High above, something heavy swings to and fro, and there is no sound at all. All eight of them are the same. It is not that nobody has been ringing the bells of Saint Orrin. They have had their tongues taken out.`,
        o: [
          {
            n: 'Go on, and think about that.',
            to: null,
            ok: { say: `The empty bells swing for a long time after the rope has been let go.`, fx: { xp: 40 } },
          },
        ],
      },
    },
  },

  cistern: {
    n: 'Keep It Full',
    who: null,
    area: 'undercroft',
    start: 'a',
    back: [
      `The black water has not moved, and neither has the chest in the middle. The wheel is still on the wall, under its three words.`,
      `The chamber is still as full as the wall says that it should be. The lid of the chest is just out of reach.`,
    ],
    nodes: {
      a: {
        t: `Black water fills this chamber to the brim. The lid of a chest stands just above it, out in the middle. Three words are carved over the wheel on the wall, in letters as long as a hand: KEEP IT FULL.`,
        o: [
          {
            n: '{who} swims out to the chest',
            need: { cls: 'fighter' },
            p: 65,
            check: 'con',
            ok: {
              say: `The water is so cold that it is loud. {who} comes back with the whole chest under one arm. There are 55 gold pieces in it, and a surprised newt.`,
              fx: { gold: 55 },
            },
            bad: {
              say: `Something soft closes round one ankle, as gently as a hand, and burns. {who} loses 10 hit points and comes back without the chest.`,
              fx: { hp: -10 },
            },
          },
          {
            n: '{who} draws it in with a line and hook',
            need: { cls: 'ranger' },
            p: 80,
            check: 'wis',
            ok: {
              say: `It takes six casts and a great deal of patience. The chest holds two healing potions, and nobody has so much as got wet.`,
              fx: { potion: 2 },
            },
            bad: {
              say: `Something takes the hook, and then the line, and then has a try at {who}, who loses 6 hit points.`,
              fx: { hp: -6 },
            },
          },
          {
            n: 'Turn the wheel, and let the water out.',
            p: 45,
            check: 'str',
            ok: {
              say: `The water goes down with a rude noise. There are 50 gold pieces in the chest, and a great many very clean bones round it.`,
              fx: { gold: 50 },
            },
            bad: {
              say: `The water goes down, and what lived in it comes out to see who did that. Everybody loses 5 hit points, and the next fight will be harder.`,
              fx: { all: -5, dread: 1 },
            },
          },
          { n: 'Keep it full.', to: null, later: 1 },
        ],
      },
    },
  },

  bread: {
    n: 'Brother Pim Is Baking',
    who: null,
    area: 'undercroft',
    since: 1,
    start: 'a',
    back: [
      `Brother Pim has shaped another small loaf. He gives it a smile with the back of a spoon, and puts it on the sill.`,
      `The oven is still lit. The row of little loaves has grown by one, and there is still nobody to eat them.`,
    ],
    nodes: {
      a: {
        t: `An oven is lit, and a dead monk is kneading dough. The flour ran out long ago, so he is using dust. He makes very small loaves with faces on them, the sort that is baked for a child. A dozen stand on the sill, as hard as bricks. After each one he looks down the passage, and listens.`,
        o: [
          {
            n: '{who} kneads the next one properly',
            need: { cls: 'fighter' },
            p: 75,
            check: 'str',
            ok: {
              say: `The dead monk watches with his arms folded, and at last he nods. From behind the flour bin he brings out what he has been saving for a good pair of hands.`,
              fx: { potion: 1, xp: 40 },
            },
            bad: {
              say: `The dough wins. So does the rolling pin. The dead monk is sorry afterwards, and makes a face on the next loaf that looks a good deal like {who}.`,
              fx: { hp: -6 },
            },
          },
          {
            n: '{who} says grace over the loaves',
            need: { cls: 'cleric' },
            ok: {
              say: `Nobody has said grace in this kitchen for a very long time. For a moment there is a smell of real bread, and everybody remembers somebody who used to bake it.`,
              fx: { blessed: 1, xp: 40 },
            },
          },
          {
            n: 'Taste one of them.',
            p: 60,
            check: 'con',
            ok: {
              say: `It is dust. But there is honey in it, very faintly, and somebody took great care over the smile. It does more good than it should.`,
              fx: { all: 5 },
            },
            bad: { say: `There is a crack, and it was not the loaf. {who} thanks the baker with one hand over the mouth.`, fx: { hp: -4 } },
          },
          { n: 'Leave him to his baking.', to: null, later: 1 },
        ],
      },
    },
  },

  porter: {
    n: 'Lost and Found',
    who: null,
    area: 'undercroft',
    since: 1,
    start: 'a',
    back: [
      `The dead porter is still at his counter, behind the gloves and the umbrellas. He dips his pen as the party comes in.`,
      `"Next," says the dead porter, though there is no queue. The ledger is still open in front of him.`,
    ],
    nodes: {
      a: {
        t: `A dead porter sits behind a counter. The shelves at his back hold three hundred years of gloves, umbrellas and single boots, each with a label and a date. He opens a thick ledger and dips his pen. "What have you lost?" he says. "Describe it. Everybody says that it is brown."`,
        o: [
          {
            n: '{who} describes a purse',
            need: { cls: 'thief' },
            p: 70,
            check: 'cha',
            ok: {
              say: `"Leather, heavy, with a drawstring," says {who}, reading the label upside down. "Brown." The porter slides it across the counter. He seems glad to be rid of it.`,
              fx: { gold: 45 },
            },
            bad: {
              say: `"That," says the porter, "is my purse." He keeps a long ruler under the counter for such occasions.`,
              fx: { hp: -7 },
            },
          },
          {
            n: '{who} asks for a sword, to give it back',
            need: { cls: 'paladin' },
            ok: {
              say: `The label has a name on it, and {who} saw the same name on a grave two rooms back. They carry the sword there and lay it down. When they turn to go, somebody underneath knocks twice, politely.`,
              fx: { blessed: 1, xp: 60 },
            },
          },
          { n: 'Ask what has been missing the longest.', to: 'b' },
          { n: 'Say that nothing is missing.', to: null, later: 1 },
        ],
      },
      b: {
        t: `He does not have to look it up. He turns back to the very first page, where the ink has gone brown. "One daughter," it says. "Aged nine. Not handed in." Somebody has asked again every winter, and every time a porter has written the same three words under it.`,
        o: [
          {
            n: 'Tell him to keep the page open.',
            to: null,
            ok: {
              say: `"I always do," says the dead porter. He blots the page, although it has been dry for three hundred years.`,
              fx: { xp: 40 },
            },
          },
        ],
      },
    },
  },

  bees: {
    n: 'Tell the Bees',
    who: null,
    area: 'undercroft',
    since: 2,
    start: 'a',
    back: [
      `The three hives are still humming. The monk in the veil looks at the party, and then at the bees, and then at his hands.`,
      `Nobody has told the bees yet. The dead monk has tidied the straw round the hives in the meantime.`,
    ],
    nodes: {
      a: {
        t: `Three straw hives stand under an old air shaft. Something is humming in them, although it is the middle of winter. A dead monk in a veil stands beside them, and he does not seem to know what to do with his hands. When a beekeeper dies, somebody has to tell the bees. Nobody has told them.`,
        o: [
          {
            n: '{who} tells them, as it ought to be done',
            need: { cls: 'cleric' },
            ok: {
              say: `{who} knocks three times on each hive, and says it softly. The humming stops for as long as a breath. Then it goes on, a little lower. The dead monk takes off his veil, like somebody who has been allowed to put down two full buckets.`,
              fx: { blessed: 1, xp: 60 },
            },
          },
          {
            n: '{who} lifts out a comb without waking them',
            need: { cls: 'thief' },
            p: 70,
            check: 'dex',
            ok: {
              say: `It is done with two fingers, and without breathing. Behind the comb there is a small jar, sealed with wax, that the monk had put by for the infirmary.`,
              fx: { potion: 1 },
            },
            bad: { say: `One bee was awake. It told the others.`, fx: { hp: -6 } },
          },
          {
            n: 'Knock on the first hive, and tell them.',
            p: 60,
            check: 'cha',
            ok: {
              say: `"Your keeper has died," says {who}. "We are sorry." It feels foolish for about as long as it takes to say. Then a bee settles on {who}'s hand, and walks about on it, and leaves a little honey behind.`,
              fx: { all: 6 },
            },
            bad: { say: `{who} gets as far as "died", and sneezes. Bees are strict about manners.`, fx: { all: -4 } },
          },
          { n: 'Leave them humming.', to: null, later: 1 },
        ],
      },
    },
  },

  copyist: {
    n: 'One Word Short',
    who: null,
    area: 'undercroft',
    since: 2,
    start: 'a',
    back: [
      `The dead monk is still sitting at his high desk. He has read the page once more, in case it had changed.`,
      `"Brothers must steal," reads the dead monk, very quietly, and he puts his head back in his hands.`,
    ],
    nodes: {
      a: {
        t: `A dead monk sits at a high desk with his head in his hands. For sixty years he copied out the rules of the house, and every copy went to another abbey. Last night he read one of them through. "Brothers must steal," it says. He had left out the word "not". He made forty copies, and it is missing from every one of them.`,
        o: [
          {
            n: '{who} puts the word back in',
            need: { cls: 'mage' },
            p: 80,
            check: 'int',
            ok: {
              say: `It is a very small "not", in the same brown ink, and nobody would ever guess. There are thirty-nine more to do, but the dead monk has the time. He shakes hands, and gets ink on everybody.`,
              fx: { casts: 1, xp: 40 },
            },
            bad: {
              say: `It is the right word in the wrong line. Now brothers must not pray. The dead monk puts his head down on the desk, rather suddenly, and the lid of the desk goes up.`,
              fx: { hp: -4 },
            },
          },
          {
            n: '{who} says that nobody can have obeyed it',
            need: { cls: 'paladin' },
            ok: {
              say: `"They were monks," says {who}. "They would have asked somebody first." He thinks about that for a long time, and then he laughs. It sounds like a drawer that has been stuck for sixty years.`,
              fx: { all: 6, xp: 40 },
            },
          },
          { n: 'Ask him whether anybody noticed.', to: 'b' },
          { n: 'Leave him with his page.', to: null, later: 1 },
        ],
      },
      b: {
        t: `"Saint Wystan's did," he whispers. "They wrote to say that it did not come easily to them, but that they were doing their best. They sent this, to show that they had tried." He opens the desk. There are eleven silver spoons in it, and nine of them belong to this abbey.`,
        o: [
          {
            n: 'Take them, as the rule says.',
            to: null,
            ok: { say: `He enters it in the accounts, under Obedience, and he seems to feel a little better.`, fx: { gold: 40 } },
          },
        ],
      },
    },
  },

  sandals: {
    n: 'Forty-Three Pairs',
    who: null,
    area: 'undercroft',
    since: 2,
    start: 'a',
    back: [
      `The forty-three pairs of sandals are still on their rack. Behind the low door the snoring goes on, up and down, like a saw.`,
      `Nobody has got up yet. The notice beside the low door still says, "Brothers are asleep. Take them off."`,
    ],
    nodes: {
      a: {
        t: `A long rack stands beside a low door. There are forty-three pairs of sandals on it, and each pair has been set down with great care. A notice says, "Brothers are asleep. Take them off." The dust on the sandals is as thick as a finger. Behind the door, somebody is snoring.`,
        o: [
          {
            n: '{who} goes in, in stockinged feet',
            need: { cls: 'thief' },
            p: 80,
            check: 'dex',
            ok: {
              say: `Forty-three dead monks lie in two rows with their hands folded, and one of them has a purse for a pillow. {who} is in and out again between two snores, and has left him a rolled-up sock instead.`,
              fx: { gold: 50 },
            },
            bad: {
              say: `There is one loose board. Forty-three dead monks sit up together and say "Shh", and it is like being hit by a door.`,
              fx: { hp: -7 },
            },
          },
          {
            n: '{who} mends the straps of the worst pair',
            need: { cls: 'ranger' },
            ok: {
              say: `It takes a bit of cord and ten minutes. When {who} puts them back, there is something in the next pair that was not there before. The snoring has become a good deal more contented.`,
              fx: { potion: 1, xp: 40 },
            },
          },
          {
            n: 'Take off your boots, and tiptoe past.',
            p: 70,
            check: 'wis',
            ok: {
              say: `The floor is cold, and it is very quiet. Everybody had forgotten what it is like when nobody is shouting.`,
              fx: { all: 5 },
            },
            bad: {
              say: `Somebody's toe meets the leg of the rack. Eighty-six sandals come down, one after the other. Behind the door, the snoring stops.`,
              fx: { dread: 1 },
            },
          },
          { n: 'Go round by another way.', to: null, later: 1 },
        ],
      },
    },
  },

  snow: {
    n: 'A Little Snow',
    who: null,
    area: 'undercroft',
    since: 2,
    start: 'a',
    back: [
      `The snowman still has no face. The four of them have swept the floor round it while they were thinking.`,
      `A little more snow has come down the shaft. The dead are still looking at the place where a face should be.`,
    ],
    nodes: {
      a: {
        t: `Snow has come down an old shaft, and it lies on the floor in a heap, as white as teeth. Three dead men and a dead woman stand round it. They have rolled two balls out of it and put one on top of the other. Now they have stopped, and are looking at the place where a face should be.`,
        o: [
          {
            n: '{who} finds it a hat',
            need: { cls: 'fighter' },
            ok: {
              say: `It is only an old pot from the kitchen, but {who} sets it on straight. The dead men step back to look, as people do. One of them shakes hands all round, and then he hunts through his pockets for something to give.`,
              fx: { gold: 30 },
            },
          },
          {
            n: '{who} makes sure that it will not melt',
            need: { cls: 'mage' },
            p: 75,
            check: 'int',
            ok: {
              say: `It takes one word and a little frost. It will still be here in the summer, which is more than most people can say.`,
              fx: { casts: 1, xp: 40 },
            },
            bad: { say: `It will not melt now. Nor will {who}'s left boot, which was standing too close.`, fx: { hp: -5 } },
          },
          { n: 'Give them two buttons for the eyes.', to: 'b' },
          { n: 'Leave them to think about it.', to: null, later: 1 },
        ],
      },
      b: {
        t: `The dead woman takes the buttons from {hero}, and presses them in with her thumb, first one and then the other. She turns the head a little to the left. Then she bends down, and tucks in the ends of a scarf that is not there.`,
        o: [
          {
            n: 'Go on, quietly.',
            to: null,
            ok: {
              say: `Nobody says anything until the next corner. Then somebody begins to laugh, and it does everybody good.`,
              fx: { all: 6 },
            },
          },
        ],
      },
    },
  },

  // the Ossuary
  isaude: {
    n: 'The Sister Who Stayed',
    who: 'isaude',
    area: 'ossuary',
    depth: 3,
    start: 'a',
    back: [
      `"You again," says Sister Isaude through the grating. "I asked you whether Brother Anselm got the others out."`,
      `The bars are still across the cell door. "I have not gone anywhere," says Sister Isaude. "Have you decided something?"`,
    ],
    nodes: {
      a: {
        t: `A cell door is barred on the outside with half a dozen thigh bones, and thirty-six lines are scratched beside it. A woman looks out through the grating. She has a mace. She studies everybody's hands with care. "You are breathing," she says. "Good. Did Brother Anselm get the others out?"`,
        o: [
          { n: 'He did. Would you like to go home, too?', to: 'b' },
          {
            n: '{who} takes the bars down quietly',
            need: { cls: 'thief' },
            ok: {
              say: `Not one of them so much as clicks. "How restful," says Sister Isaude. She empties her medicine bag into {who}'s hands and goes up to correct Brother Anselm's bandages.`,
              fx: { flag: 'isaude', potion: 2, xp: 60 },
            },
          },
          {
            n: '{who} blesses her through the grating',
            need: { cls: 'cleric' },
            ok: {
              say: `She returns the blessing, with a small correction. Then she kicks out the door from inside. "I could have done that at any time," says Sister Isaude. "I was waiting for a reason." The next fight begins with Bless.`,
              fx: { flag: 'isaude', blessed: 1, xp: 60 },
            },
          },
          { n: 'Come back for her later.', to: null, later: 1 },
        ],
      },
      b: {
        t: `"Very much," she says. "I have had a long time to think, and I will tell you what I think. They tried this door every night for a week. Then they looked in, saw that I was not whoever they wanted, and went on to the next one." She takes her lamp. "The way is clear? Then stop dithering, and move."`,
        o: [
          {
            n: 'Brother Anselm has kept the lamp lit for you.',
            to: null,
            if: { flag: 'lamp' },
            ok: {
              say: `"Has he?" says Sister Isaude. She looks at her own lamp for a moment, and turns it up a little. Then she binds up everybody's cuts, and she is hardly rude at all.`,
              fx: { flag: 'isaude', all: 8, xp: 80 },
            },
          },
          {
            n: 'Let her out. She will find her own way up.',
            to: null,
            ok: {
              say: `She binds up everybody's cuts first, and is quite rude about the last person who tried.`,
              fx: { flag: 'isaude', all: 8, xp: 60 },
            },
          },
        ],
      },
    },
  },

  clappers: {
    n: 'Eight Iron Tongues',
    who: null,
    area: 'ossuary',
    depth: 3,
    start: 'a',
    back: [
      `The eight iron tongues still lie in their row on the altar cloth, beside the kitchen hoist.`,
      `Nobody has come for the tongues of the eight bells. The hoist is still waiting beside them.`,
    ],
    nodes: {
      a: {
        t: `Eight lengths of iron lie in a row on an altar cloth. Each of them is as long as an arm and ends in a ball, and each has a label: First Bell, Second Bell, and so on to the Eighth. They are the tongues of the abbey bells. The kitchen hoist beside them still runs up to the chapel.`,
        o: [
          { n: 'Send them up to Brother Anselm on the hoist.', to: 'b' },
          {
            n: '{who} sends them all up in one go',
            need: { cls: 'fighter' },
            ok: {
              say: `It is a foolish thing to do, and it is very impressive. Behind the last one there is a purse with 30 gold pieces. The hoist goes up to the chapel. Anselm can hang the eight bells again now, whenever the party sends him word.`,
              fx: { flag: 'clappers', gold: 30, xp: 40 },
            },
          },
          { n: '{who} listens to one of them', need: { cls: 'mage' }, if: { not: 'hummed' }, to: 'c', fx: { flag: 'hummed', casts: 1 } },
          { n: 'Leave them on the altar.', to: null, later: 1 },
        ],
      },
      // Listening is not a decision about the bells, so that is still asked afterwards.
      c: {
        t: `They hum all the time, one note, like a hand held over a mouth. They were made to hide a sound. Every spell can be cast one more time in the next fight. The eight iron tongues are still on the altar cloth, and the hoist is still waiting.`,
        o: [
          { n: 'Send them up to Brother Anselm on the hoist.', to: 'b' },
          { n: 'Leave them on the altar.', to: null, later: 1 },
        ],
      },
      b: {
        t: `The hoist complains, and goes. So it was the abbot who silenced the eight bells, and he labelled them neatly, as if he meant to put them back. Anselm can hang them again now, whenever the party sends him word. Eight bells would cover the ninth. They would not stop it.`,
        o: [
          {
            n: 'Go on.',
            to: null,
            ok: {
              say: `Far above, somebody opens the hatch, and says a word that monks are not supposed to know.`,
              fx: { flag: 'clappers', xp: 40 },
            },
          },
        ],
      },
    },
  },

  odo: {
    n: 'Brother Odo Is Folding',
    who: 'odo',
    area: 'ossuary',
    depth: 3,
    start: 'a',
    back: [
      `Brother Odo has started on another shroud. "Come in," he says, "but mind the clean ones."`,
      `"Back so soon?" says Brother Odo. He finishes the fold before he looks up.`,
    ],
    nodes: {
      a: {
        t: `A ghoul is folding a shroud. He finishes the last fold before he looks up. "Please do not shout," he says. "It brings the others, and they have no conversation. Brother Odo. I was the cellarer. I only eat what is already dead, and I tidy up afterwards. One has standards."`,
        o: [
          { n: 'What should we look out for down here?', to: 'b', fx: { flag: 'word' } },
          {
            n: '{who} hears his confession',
            need: { cls: 'cleric' },
            ok: {
              say: `It takes an hour, and he makes no excuses. Then he gives {who} the last of the medicine. "The old guard want the word 'Compline'," he says. He wraps the shroud round his own shoulders, and folds in the last corner himself.`,
              fx: { flag: 'word', potion: 2, xp: 60 },
            },
          },
          {
            n: '{who} asks what the Prior was like',
            need: { cls: 'thief' },
            ok: {
              say: `"Hungry, even then. His mother called him Wat, and he would have given anything to hear it once more." Odo sighs. "I had 40 gold put by for his birthday. You have it. And the old guard want the word 'Compline'."`,
              fx: { flag: 'word', gold: 40 },
            },
          },
          { n: 'Back away politely.', to: null, later: 1 },
        ],
      },
      b: {
        t: `"The old guard. Four of them, on the floor below, and very particular. Say 'Compline' to them. It is the last prayer of the day, and it means that one may go to bed. Nobody ever thought to tell them." He picks up another shroud. "You might tell me, too, one of these days," says Odo.`,
        o: [
          {
            n: '"Compline, Brother Odo."',
            to: null,
            ok: {
              say: `He looks up. "Is it?" he says. "Is it really?" He sets the last shroud on the pile and lines up the corners. Then he lies down on the shelf that he had kept for himself, and pulls the sheet up to his chin.`,
              fx: { xp: 60 },
            },
          },
          { n: 'Good night, Brother Odo.', to: null },
        ],
      },
    },
  },

  guard: {
    n: 'The Old Guard',
    who: null,
    area: 'ossuary',
    depth: 4,
    start: 'a',
    nodes: {
      a: {
        t: `Four skeletons in armour stand across the passage in a line as straight as a ruled edge. "These vaults are closed by order of the abbot," says their captain. His jaw moves a little after the words do. "Give me the word, or go back the way you came."`,
        o: [
          { n: '"Compline."', to: 'b', need: { flag: 'word' } },
          {
            n: '{who} inspects the line like an officer',
            need: { cls: 'fighter' },
            p: 75,
            check: 'cha',
            ok: {
              say: `{who} finds fault with two buckles and a kneecap. "Yes, sir," says the captain, with deep contentment. They have waited two hundred years for that. They leave their best things in a neat pile, and fall out.`,
              fx: { better: 'a', xp: 60 },
            },
            bad: {
              say: `"The last officer had a moustache," says the captain. Everybody loses 5 hit points, and the line opens afterwards with no hard feelings.`,
              fx: { all: -5 },
            },
          },
          {
            n: '{who} announces that the war is over',
            need: { cls: 'paladin' },
            p: 70,
            check: 'cha',
            ok: {
              say: `"Did we win?" asks the captain. {who} says that they did. There is a small dry cheer. He hands over his own sword, hilt first, before he sits down.`,
              fx: { better: 'w', xp: 60 },
            },
            bad: {
              say: `"Which war?" says the captain. It is a fair question, and there is no good answer. Everybody loses 5 hit points getting past.`,
              fx: { all: -5 },
            },
          },
          { n: 'Find another way round.', to: null },
        ],
      },
      b: {
        t: `Four swords go down. "Compline," says the captain. "All of us, sir?" All of them. He puts his helmet on the floor and the others copy him. It takes them a long time to sit down, because they have forgotten how. There are 50 gold pieces in the pay chest, and nobody has ever touched it.`,
        o: [
          {
            n: 'Well done, Captain.',
            to: null,
            ok: { say: `By the time the last of them is sitting, there is nothing in the armour but dust.`, fx: { gold: 50, xp: 80 } },
          },
        ],
      },
    },
  },

  tomb: {
    n: 'The Tomb of the First Abbot',
    who: null,
    area: 'ossuary',
    depth: 4,
    start: 'a',
    again: [
      `"It was mine from the beginning, and other people used it more than I did," says the stone. "What is it?"`,
      `The stone face waits. "It was given to me before I could ask for it," it says, a little more slowly.`,
    ],
    back: [
      `The stone eyes are open already. "It was mine, and other people used it more often than I did," says the first abbot. "Have you thought about it?"`,
      `"I have not gone away," says the stone. "It was given to me before I could ask for it. What is it?"`,
    ],
    nodes: {
      a: {
        t: `The stone face on the lid opens its eyes. "I hung eight bells to hide one," it says. "Tell me that you know why. It was given to me before I could ask for it. It was mine all my life, and yet other people used it more often than I did. What is it?"`,
        o: [
          { n: '"Your name."', to: 'b' },
          { n: '"Your soul."', to: 'c', fx: { all: -4 } },
          { n: '"Your money."', to: 'd', fx: { all: -4 } },
          { n: 'Leave the old man in peace.', to: null, later: 1 },
        ],
      },
      b: {
        t: `"Yes," says the stone, and it sounds relieved. "There is a child below who was buried without one. I could not put it right, so I put bells on top of it. That is the worst thing I ever did, and they made me a saint for it. There is something under my left hand. Take it, and do better."`,
        o: [
          {
            n: 'Take it, and thank him.',
            to: null,
            ok: { say: `The stone hand opens. It has been holding on to this for a very long time.`, fx: { find: 1, xp: 60 } },
          },
          {
            n: '{who} promises to put it right',
            need: { cls: 'paladin' },
            to: null,
            ok: {
              say: `"I believe you," says the stone. The hand opens, and then it is raised in blessing.`,
              fx: { find: 1, blessed: 1, xp: 60 },
            },
          },
        ],
      },
      c: {
        t: `"I should hope that other people did not use that," says the stone. The cold comes up through the floor, and everybody loses 4 hit points. "You may try again," it adds.`,
        o: [
          { n: 'Think again.', to: 'a' },
          { n: 'Step away from the tomb.', to: null, later: 1 },
        ],
      },
      d: {
        t: `"I was a monk," says the stone. The cold comes up through the floor, and everybody loses 4 hit points. "You may try again," it adds, "though I do not hold out much hope."`,
        o: [
          { n: 'Think again.', to: 'a' },
          { n: 'Step away from the tomb.', to: null, later: 1 },
        ],
      },
    },
  },

  soldiers: {
    n: 'Four Letters',
    who: null,
    area: 'ossuary',
    start: 'a',
    back: [
      `The empty camp is as neat as it was before. The four letters to the soldiers are still under their stone.`,
      `Nobody has come back to the camp. Odile's four letters have not moved.`,
    ],
    nodes: {
      a: {
        t: `A camp has been made here in good order, with the bedrolls square and the pots clean. There is nobody in it. Four opened letters lie under a stone. They are in Odile Marrick's writing, and each one asks for soldiers. So they did come. They came down here first, and did not knock.`,
        o: [
          {
            n: 'Take the letters back to Odile.',
            to: null,
            ok: {
              say: `There is a purse under them, with a label: "For the reeve, for our supper." It holds 20 gold pieces.`,
              fx: { flag: 'soldiers', gold: 20 },
            },
          },
          {
            n: '{who} takes the letters, and tracks them',
            need: { cls: 'ranger' },
            p: 75,
            check: 'wis',
            ok: {
              say: `Nine of them went down the passage in step, and nobody came back. {who} finds where they left their packs, and one good piece of kit. The party takes the letters for Odile.`,
              fx: { flag: 'soldiers', better: 'any' },
            },
            bad: {
              say: `The tracks end in a room where something was waiting. {who} gets out again with the letters, and loses 8 hit points.`,
              fx: { flag: 'soldiers', hp: -8 },
            },
          },
          {
            n: '{who} takes the letters and the stores',
            need: { cls: 'fighter' },
            ok: {
              say: `{who} salutes first. A soldier would want the stores used. There are two healing potions. The bedrolls are squared off again, and the letters go back to Odile.`,
              fx: { flag: 'soldiers', potion: 2 },
            },
          },
          { n: 'Leave the camp as it is.', to: null, later: 1 },
        ],
      },
    },
  },

  skull: {
    n: 'The Skull That Faces the Wall',
    who: null,
    area: 'ossuary',
    start: 'a',
    back: [
      `Brother Leofric is still facing the wall, and he is still counting. He seems to have lost his place, and begun again.`,
      `"Nine hundred and twelve," says the skull to the wall. "Nine hundred and thirteen. Do not speak to me."`,
    ],
    nodes: {
      a: {
        t: `There are four thousand skulls on the shelves, and all of them face the passage except for one. It is looking at the wall. A label says, "Brother Leofric. He counted the bones, and would not stop." From the shelf comes a small, dry mutter: "Three thousand and six. Three thousand and seven."`,
        o: [
          {
            n: '{who} tells him the total',
            need: { cls: 'mage' },
            p: 75,
            check: 'int',
            ok: {
              say: `"Four thousand, one hundred and twelve," says {who}, who read it on the door. There is a long pause. "Oh, thank heaven," says the skull. Every spell can be cast one more time in the next fight.`,
              fx: { casts: 1, xp: 40 },
            },
            bad: {
              say: `"That does not include me," says the skull coldly, and it begins again from one, with violence. {who} loses 6 hit points.`,
              fx: { hp: -6 },
            },
          },
          {
            n: '{who} looks at what he is looking at',
            need: { cls: 'thief' },
            ok: {
              say: `There is a loose brick, exactly at eye level. Behind it are 55 gold pieces. "Three thousand and eight," says the skull, sounding hurt.`,
              fx: { gold: 55 },
            },
          },
          {
            n: 'Turn him round.',
            p: 50,
            check: 'dex',
            ok: {
              say: `"Ah," says the skull. "That is a much better view." Everybody feels oddly cheered, and heals 5 hit points.`,
              fx: { all: 5 },
            },
            bad: {
              say: `He loses count. Four thousand skulls groan together, and it is not a sound that stays in one room. The next fight will be harder.`,
              fx: { dread: 1 },
            },
          },
          { n: 'Do not interrupt him.', to: null, later: 1 },
        ],
      },
    },
  },

  book: {
    n: 'The Book on the Chain',
    who: null,
    area: 'ossuary',
    since: 1,
    start: 'a',
    back: [
      `The book hears footsteps, and pulls its chain tight. It has torn up a little more of the carpet.`,
      `The chained book is lying quite still on its desk. One corner of the cover is lifted, just enough to see out.`,
    ],
    nodes: {
      a: {
        t: `A large book is chained to a reading desk. When the light falls on it, it growls. It has scratched the wood all round it, as far as the chain will reach, and the remains of a pair of spectacles are lying on the floor. The label on the desk says, "Reference only."`,
        o: [
          {
            n: '{who} reads to it, not from it',
            need: { cls: 'mage' },
            p: 75,
            check: 'int',
            ok: {
              say: `It is a shopping list, but {who} does all the voices. By the turnips, the book has fallen open. The page is a good one, and it sticks in the mind.`,
              fx: { casts: 1, xp: 40 },
            },
            bad: {
              say: `It has heard that one. The covers close with a snap, and {who} was still holding the place with a finger.`,
              fx: { hp: -6 },
            },
          },
          {
            n: '{who} lets it sniff a hand first',
            need: { cls: 'ranger' },
            ok: {
              say: `It sniffs. Then it leans, as heavy as a dog, and turns over so that somebody can scratch its spine. Fifty gold pieces fall out from between the pages, where a monk was hiding them.`,
              fx: { gold: 50 },
            },
          },
          {
            n: 'Undo the chain, and stand well back.',
            p: 55,
            check: 'dex',
            ok: {
              say: `It flaps twice round the ceiling, shedding dust, and out by the door. It has left behind a bookmark. It is a good one, with gold thread.`,
              fx: { gold: 35 },
            },
            bad: { say: `There was not enough room to stand well back in. It was a heavy book, with metal corners.`, fx: { all: -4 } },
          },
          { n: 'Let sleeping books lie.', to: null, later: 1 },
        ],
      },
    },
  },

  barber: {
    n: 'The Barber Is In',
    who: null,
    area: 'ossuary',
    since: 1,
    start: 'a',
    back: [
      `"Next, please," says the dead barber. He shakes out the cloth. The chair is still empty.`,
      `The dead barber has sharpened the razor again. It is very bright by now, and there is not much of it left.`,
    ],
    nodes: {
      a: {
        t: `A chair, a basin, and a shelf of small bottles. A dead monk in a clean apron is sharpening a razor. He was the barber of the abbey, and its surgeon as well, as was usual. He turns the chair round and flicks a crumb off the seat. "Next, please," he says. His hands are perfectly steady.`,
        o: [
          {
            n: '{who} sits down without blinking',
            need: { cls: 'fighter' },
            ok: {
              say: `A shave, a stitch, and a hot towel from somewhere. He sees to the others as well, since they are here. Nobody has cut themselves on anything by the end, and {who} smells of lavender.`,
              fx: { all: 9 },
            },
          },
          {
            n: '{who} asks to see his instruments',
            need: { cls: 'cleric' },
            ok: {
              say: `They talk about bandages for half an hour, as only two people in the trade can. He would like his best medicine to go to somebody who still has patients.`,
              fx: { potion: 1, xp: 40 },
            },
          },
          {
            n: 'Somebody has to be next.',
            p: 60,
            check: 'wis',
            ok: {
              say: `It is the best haircut that {who} has ever had. In the towel there are 30 gold pieces, which the last customer must have dropped.`,
              fx: { gold: 30 },
            },
            bad: {
              say: `"Hold still," says the barber. {who} does not hold still. It is nobody's fault, really, but it is mostly on one side.`,
              fx: { hp: -7 },
            },
          },
          { n: 'Say that nobody needs a haircut today.', to: null, later: 1 },
        ],
      },
    },
  },

  legs: {
    n: 'A Matter of Legs',
    who: null,
    area: 'ossuary',
    since: 2,
    start: 'a',
    back: [
      `"Still sitting," says the tall skeleton. "There is not much point in the other thing," says the short one.`,
      `The two skeletons have been trying again. There is a neat round track in the dust in front of their bench.`,
    ],
    nodes: {
      a: {
        t: `A very tall skeleton and a very short one are sitting on a bench. Each of them has one long leg and one short one. "We were put away on the same day," says the tall one, "by somebody who was talking." The short one folds his arms. "I have been walking in circles," he says, "for two hundred years."`,
        o: [
          {
            n: '{who} sets the two of them right',
            need: { cls: 'cleric' },
            ok: {
              say: `It is no worse than a bad knee, and they hold hands while it is done. Then they get up, and walk to the end of the passage and back in a straight line, only for the pleasure of it.`,
              fx: { blessed: 1, xp: 60 },
            },
          },
          {
            n: '{who} takes hold, and pulls',
            need: { cls: 'fighter' },
            p: 75,
            check: 'str',
            ok: {
              say: `There are two loud clicks. "Oh," says the short one. "Oh, that is nice." They insist on paying. They have had nothing to spend it on.`,
              fx: { gold: 45 },
            },
            bad: { say: `There is a loud click. It was {who}'s back.`, fx: { hp: -6 } },
          },
          {
            n: 'Ask whether they have tried it arm in arm.',
            p: 60,
            check: 'wis',
            ok: {
              say: `Long, short, short, long. It is still not walking, but it is certainly a dance. They go off down the passage doing it, and the short one is humming.`,
              fx: { all: 6 },
            },
            bad: {
              say: `They try it at once, and go round in a much larger circle. Unfortunately, everybody was standing in it.`,
              fx: { all: -4 },
            },
          },
          { n: 'Say that it hardly shows.', to: null, later: 1 },
        ],
      },
    },
  },

  candles: {
    n: 'Twelve Candles',
    who: null,
    area: 'ossuary',
    since: 2,
    start: 'a',
    back: [
      `The novice has set down a candle in front of the first skull. He looks along the shelves, and picks it up again.`,
      `"Four thousand, one hundred and twelve," says the novice to his box. There are still twelve candles in it.`,
    ],
    nodes: {
      a: {
        t: `A dead novice clergyman is standing in front of the shelves with a box under his arm. He has been told to light a candle for every skull. There are 4,112 skulls, and he has twelve candles. He has put the first one down and picked it up again so often that the wax has taken the shape of his fingers.`,
        o: [
          {
            n: '{who} helps him to choose',
            need: { cls: 'paladin' },
            ok: {
              say: `They take the twelve at the very back, where nobody ever walks past, and {who} reads the names aloud. The novice stands up straighter for each one. It takes most of an hour, and nobody minds.`,
              fx: { blessed: 1, xp: 60 },
            },
          },
          {
            n: '{who} lights all of them at once',
            need: { cls: 'mage' },
            p: 70,
            check: 'int',
            ok: {
              say: `Four thousand small lights run along the shelves, like wind through barley. They last for about as long as a breath. The novice sits down on his box. He has forgotten to close his mouth.`,
              fx: { casts: 1, xp: 40 },
            },
            bad: { say: `{who} lights the box.`, fx: { hp: -7 } },
          },
          { n: 'Cut the candles into smaller ones.', to: 'b' },
          { n: 'Wish him luck with it.', to: null, later: 1 },
        ],
      },
      b: {
        t: `They come to a hundred and forty-four stubs, and none of them is longer than a thumbnail. The novice counts them twice. "It is still not enough," he says. "But it is a great deal more than twelve." He sets the first one down, and this time he leaves it there.`,
        o: [
          {
            n: 'Light the first row for him.',
            to: null,
            ok: {
              say: `Halfway along, behind a skull that nobody has moved for years, the light falls on a purse. The novice says that the skull would like them to have it.`,
              fx: { gold: 35, xp: 40 },
            },
          },
        ],
      },
    },
  },

  mason: {
    n: 'No Date Yet',
    who: null,
    area: 'ossuary',
    since: 2,
    start: 'a',
    back: [
      `"Is he still well?" asks the dead mason at once. He has put the chisel behind his back.`,
      `The dead mason is polishing the stone with Brother Anselm's name on it. The space underneath is still empty.`,
    ],
    nodes: {
      a: {
        t: `A dead mason has carved a gravestone for Brother Anselm, who is alive, and up in the chapel at this moment. "He was kind," it says, "and he was late for everything." Only the day of his death is missing. "I have not liked to ask him when it will be," says the mason. "Is he well?"`,
        o: [
          { n: '"He is quite well. It will be years."', to: 'b' },
          {
            n: '{who} moves the stone right to the back',
            need: { cls: 'fighter' },
            ok: {
              say: `It takes a good deal of strength, and some language. Behind the last row there is a gap of just the right size, where nobody will have to look at it for forty years. Somebody had left a bottle there.`,
              fx: { potion: 1, xp: 40 },
            },
          },
          {
            n: '{who} finds him another one to carve',
            need: { cls: 'cleric' },
            ok: {
              say: `Three graves along there is one that has no stone at all, only a number. {who} looks it up. The mason has begun to measure before the name is finished, and he is whistling.`,
              fx: { blessed: 1, xp: 60 },
            },
          },
          { n: 'Say that you will ask.', to: null, later: 1 },
        ],
      },
      b: {
        t: `"Years," says the mason. He puts the chisel down, and he looks very much relieved. "He used to bring me soup," he says. He rubs his sleeve along the top of the stone, where there was no dust. "I shall do the edges again, then. There is no hurry about the edges."`,
        o: [
          {
            n: 'Leave him to his edges.',
            to: null,
            ok: {
              say: `He comes after the party with a purse. He was paid in advance, he says, and it would not be honest to keep it until the job is done.`,
              fx: { gold: 40 },
            },
          },
        ],
      },
    },
  },

  walter: {
    n: 'Not Walter',
    who: null,
    area: 'ossuary',
    since: 2,
    start: 'a',
    back: [
      `The dead woman still has the skull in her lap. "I told you about my sister," she says to it. "I told you about the pig."`,
      `"Brother Cuthbert," reads the dead woman, and she rubs at the name with her thumb. It does not come off.`,
    ],
    nodes: {
      a: {
        t: `A dead woman has a skull in her lap. Every skull here has a paper with a name on its forehead. On hers it said "Walter". He was her husband, and she has polished him every Sunday for fifty years. Tonight it came off, and there was another name under it. "Brother Cuthbert," she reads. "I have been telling this man everything."`,
        o: [
          {
            n: '{who} looks for the right one',
            need: { cls: 'ranger' },
            p: 80,
            check: 'wis',
            ok: {
              say: `Walter is four shelves along, with a chipped tooth that she knows at once. She tells him the whole story. She keeps one hand on Brother Cuthbert all the while, so that he does not feel left out.`,
              fx: { all: 7, xp: 60 },
            },
            bad: { say: `Walter is four shelves along, and he was holding up the fifth.`, fx: { all: -4 } },
          },
          {
            n: "{who} quietly puts Walter's name back",
            need: { cls: 'thief' },
            ok: {
              say: `When she looks again, the paper is back on his forehead, and it says "Walter". "There," she says. "I thought so." She looks at {who} for a little longer than is comfortable, and presses something into {who}'s hand.`,
              fx: { gold: 40 },
            },
          },
          { n: 'Say that he must be a good listener.', to: 'b' },
          { n: 'Leave her to think about it.', to: null, later: 1 },
        ],
      },
      b: {
        t: `She considers it. "He is," she says. "Walter never was. Walter used to go out and see to the pig." She turns the skull round a little, so that it can see down the passage. "Fifty years," she tells it. "You might have said something."`,
        o: [
          {
            n: 'Leave the two of them to talk.',
            to: null,
            ok: {
              say: `Some way further on, they can hear her laughing. It sounds like a much younger woman.`,
              fx: { blessed: 1, xp: 40 },
            },
          },
        ],
      },
    },
  },

  // the Foundry
  moulds: {
    n: 'Nine Broken Moulds',
    who: null,
    area: 'foundry',
    depth: 5,
    start: 'a',
    back: [
      `The nine broken moulds are still standing in their row. COME HOME, they say, and there is something under the words.`,
      `The clay of the nine moulds is still worn smooth in the same place. Whatever was written there, somebody could not leave it alone.`,
    ],
    nodes: {
      a: {
        t: `Nine moulds stand in a row, each one bigger than the last, and all of them have been broken open. They are for bells. Words were pressed into the clay inside, so that they would stand out on the metal: COME HOME. There is something else under the words, but it has been worn away by a thumb.`,
        o: [
          { n: 'Look inside the oldest one.', to: 'b' },
          {
            n: '{who} makes the clay remember',
            need: { cls: 'mage' },
            p: 85,
            check: 'int',
            ok: {
              say: `For a moment the mould is new, and the letters are sharp: COME HOME, YSOLDE. He made the first bell for his daughter. That was her name. Every spell can be cast one more time in the next fight.`,
              fx: { flag: 'name', casts: 1, xp: 60 },
            },
            bad: {
              say: `The clay remembers being very hot. {who} loses 6 hit points, and sees one word glow and go out: YSOLDE. That was his daughter's name.`,
              fx: { flag: 'name', hp: -6, xp: 60 },
            },
          },
          {
            n: '{who} reads the letters by touch',
            need: { cls: 'cleric' },
            ok: {
              say: `A blessing has been said over these so many times that the clay is smooth. Under the thumb marks there are six letters: YSOLDE. A daughter's name. The next fight begins with Bless.`,
              fx: { flag: 'name', blessed: 1, xp: 60 },
            },
          },
          { n: 'Leave them alone.', to: null, later: 1 },
        ],
      },
      b: {
        t: `The first mould is small, and nobody has touched the clay at the very bottom. COME HOME, YSOLDE, it says. In the second, the name is a little fainter. By the ninth there is only a smooth place, worn by a man who kept feeling for a word that he could no longer remember.`,
        o: [
          {
            n: 'Ysolde. Remember the name.',
            to: null,
            ok: {
              say: `It is a good name. It sounds strange, said aloud in this place, and somewhere below the bell misses a beat.`,
              fx: { flag: 'name', xp: 60 },
            },
          },
        ],
      },
    },
  },

  tobin: {
    n: 'The Boy at the Bellows',
    who: 'tobin',
    area: 'foundry',
    depth: 5,
    start: 'a',
    back: [
      `Tobin Orr is still pumping. "I am holding on," he says. "I have been holding on for some time."`,
      `"Still here!" says Tobin Orr, between two strokes of the bellows. He has gone rather red under the soot.`,
    ],
    nodes: {
      a: {
        t: `A boy of about fourteen is pumping a bellows three times his own size. He is black with soot, and very much alive. "Do not stop me!" he says. "If the fire goes down, he notices. I am Tobin Orr. I came to see where the smoke was coming from. I have seen it now, thank you."`,
        o: [
          {
            n: '{who} jams the bellows so that it blows on',
            need: { cls: 'thief' },
            ok: {
              say: `A wedge, a bootlace and a kettle lid. It wheezes along by itself. Tobin looks at it with real love, and then he runs for the stairs. He has left behind 35 gold pieces of wages.`,
              fx: { flag: 'tobin', gold: 35, xp: 60 },
            },
          },
          {
            n: '{who} leads him out by the drains',
            need: { cls: 'ranger' },
            ok: {
              say: `{who} smells the way: soot, then river, then turnips. The boy goes up like a cork. On the way back there is a healing potion in a dead man's locker.`,
              fx: { flag: 'tobin', potion: 1, xp: 60 },
            },
          },
          {
            n: 'Take over the bellows while he runs.',
            p: 60,
            check: 'con',
            ok: {
              say: `It is hot work, but nobody notices the change of hands. By the time the fire sinks, Tobin is on the stairs and the party is somewhere else.`,
              fx: { flag: 'tobin', xp: 60 },
            },
            bad: {
              say: `The rhythm is wrong. A furnace door swings open to see who is there, and everybody loses 6 hit points. But Tobin is away.`,
              fx: { flag: 'tobin', all: -6, xp: 60 },
            },
          },
          { n: 'Tell him to hold on a little longer.', to: null, later: 1 },
        ],
      },
    },
  },

  paymaster: {
    n: 'Forty Names in the Book',
    who: null,
    area: 'foundry',
    start: 'a',
    back: [
      `The dead clerk has not closed his book. "Davin Pike," he calls. "Col Pike." He waits, and makes a small mark, and calls them again.`,
      `The clerk looks up hopefully, and then he looks down again. The two envelopes are still on the crate.`,
    ],
    nodes: {
      a: {
        t: `A dead clerk sits behind a crate with a ledger and a cash box. "Forty names in the book, and forty men will be paid," he says. "I have two envelopes left. Davin Pike, and Col Pike, his brother. They were on the lower face when the water came in. I expect they are only late."`,
        o: [
          {
            n: '{who} signs for them, and promises to tell',
            need: { cls: 'paladin' },
            ok: {
              say: `"You will see that they get it?" {who} will write to the family. The clerk closes his book. He has waited three hundred years to do that, and he does it gently. There are 60 gold pieces in the envelopes.`,
              fx: { gold: 60, xp: 60 },
            },
          },
          {
            n: '"I am Col Pike. Sorry I am late."',
            p: 45,
            check: 'cha',
            ok: {
              say: `The clerk looks {who} up and down. "You have not changed a bit," he says, with enormous relief, and he counts out 50 gold pieces.`,
              fx: { gold: 50 },
            },
            bad: { say: `"Col Pike has one ear," says the clerk. His ruler is made of iron. {who} loses 9 hit points.`, fx: { hp: -9 } },
          },
          {
            n: '{who} checks his arithmetic',
            need: { cls: 'mage' },
            p: 80,
            check: 'int',
            ok: {
              say: `He has paid the same man twice, in the year of the flood. "I knew it!" cries the clerk. "I knew that it was somebody!" He gives {who} the difference, which is 45 gold pieces, and his second best pen.`,
              fx: { gold: 45, xp: 40 },
            },
            bad: {
              say: `The books are perfect. The clerk is deeply offended, and {who} loses 5 hit points to a thrown inkwell.`,
              fx: { hp: -5 },
            },
          },
          { n: 'Leave him to wait.', to: null, later: 1 },
        ],
      },
    },
  },

  slag: {
    n: 'The Spilled Iron',
    who: null,
    area: 'foundry',
    start: 'a',
    nodes: {
      a: {
        t: `A crucible has tipped over, and a stream of molten iron lies across the passage. It is as wide as a cart. On the far side a rack of finished work is shining, armour and blades, and nobody is watching it.`,
        o: [
          {
            n: '{who} freezes a path across',
            need: { cls: 'mage' },
            p: 75,
            check: 'int',
            ok: {
              say: `The iron goes black with a noise like a dropped tray. Everybody walks over, and somebody comes back a good deal better dressed.`,
              fx: { better: 'a' },
            },
            bad: {
              say: `Most of the way across, it turns out to be most of a path. {who} loses 8 hit points and both bootlaces.`,
              fx: { hp: -8 },
            },
          },
          {
            n: '{who} shoots a rope over the beam',
            need: { cls: 'ranger' },
            p: 80,
            check: 'dex',
            ok: {
              say: `One arrow, one rope, and a short, warm swing. {who} comes back with the best blade on the rack.`,
              fx: { better: 'w' },
            },
            bad: {
              say: `The rope is good. The beam is three hundred years old. {who} loses 9 hit points in the last yard.`,
              fx: { hp: -9 },
            },
          },
          {
            n: '{who} takes a run at it',
            need: { cls: 'fighter' },
            p: 60,
            check: 'str',
            ok: {
              say: `For somebody in that much metal, it is a beautiful jump. {who} picks out one good piece and then has to do it again.`,
              fx: { better: 'any' },
            },
            bad: { say: `It is very nearly a beautiful jump. {who} loses 12 hit points and does not wish to discuss it.`, fx: { hp: -12 } },
          },
          { n: 'Go round by the cold passage.', to: 'b' },
        ],
      },
      b: {
        t: `It is a long way round, and it is blessedly cool. Everybody drinks some water and says nothing for a while. Everybody heals 4 hit points.`,
        o: [
          {
            n: 'Go on.',
            to: null,
            ok: { say: `On the far side, the iron is still shining, and still nobody has touched the rack.`, fx: { all: 4 } },
          },
        ],
      },
    },
  },

  scales: {
    n: "The Founder's Scales",
    who: null,
    area: 'foundry',
    start: 'a',
    back: [
      `The great scales have not moved. The gold is still in one pan, and there is still nothing in the other.`,
      `The slate still says NOT ENOUGH. Somebody has gone over the letters again in fresh chalk.`,
    ],
    nodes: {
      a: {
        t: `A pair of scales as tall as a door stands by itself. In one pan there is a heap of gold rings, buckles, spoons and teeth. It is what people gave towards the bell. The other pan is empty, and a slate says, "WEIGH OUT WHAT SHE IS WORTH." Below it, in chalk: "NOT ENOUGH. NOT ENOUGH."`,
        o: [
          {
            n: '{who} takes some, and swaps in a brick',
            need: { cls: 'thief' },
            p: 70,
            check: 'dex',
            ok: {
              say: `The brick goes in as the gold comes out, and the needle never moves. {who} has 70 gold pieces and an expression of great innocence.`,
              fx: { gold: 70 },
            },
            bad: {
              say: `The needle moves. A great bronze arm swings round. {who} loses 9 hit points and keeps 15 gold.`,
              fx: { hp: -9, gold: 15 },
            },
          },
          { n: 'Add 30 gold to the heap', need: { gold: 30 }, to: 'b' },
          {
            n: '{who} blesses the givers, and the gift',
            need: { cls: 'cleric' },
            ok: {
              say: `They gave their spoons because a neighbour had lost his child. It ought to be said aloud that it was kind. The air grows lighter, and everybody heals 10 hit points.`,
              fx: { all: 10 },
            },
          },
          { n: 'Leave the scales alone.', to: null, later: 1 },
        ],
      },
      b: {
        t: `The needle trembles and comes to rest in the middle, for the first time since it was made. A drawer slides open at the bottom of the scales. There is something in it, wrapped in a baby's blanket. He must have meant to give it to the first person who understood.`,
        o: [
          {
            n: 'Take it, and close the drawer.',
            to: null,
            ok: { say: `Somebody has wiped the slate clean while nobody was looking.`, fx: { gold: -30, find: 1 } },
          },
        ],
      },
    },
  },

  prints: {
    n: 'One Shoe On',
    who: null,
    area: 'foundry',
    depth: 6,
    start: 'a',
    nodes: {
      a: {
        t: `Small wet footprints cross the hot floor, and they do not dry. The left foot wears a shoe, and the right is bare. They go to every door in the passage, and stop, and go on. They are the prints of somebody who tried all the doors before she remembered that she had been told to stay in one place.`,
        o: [
          {
            n: '{who} follows them with a lamp',
            need: { cls: 'ranger' },
            ok: {
              say: `They end at a drain that looks down on a great bell. There is a very small hand on the rope: two pulls, and a rest. Nobody else is ringing it. In the drain there is a glint of 40 gold pieces, thrown in for wishes.`,
              fx: { gold: 40, xp: 60 },
            },
          },
          {
            n: '{who} walks beside them for a while',
            need: { cls: 'paladin' },
            ok: {
              say: `After a few steps, the prints keep pace. After a few more, something cold takes hold of one of {who}'s fingers. It lets go at the last door. Everybody heals 8 hit points.`,
              fx: { all: 8, xp: 60 },
            },
          },
          { n: 'Leave a light burning for her.', to: 'b' },
        ],
      },
      b: {
        t: `{hero} sets a candle on the floor beside the last print. When the party looks back from the corner, somebody has moved it a little closer to the wall, out of the draught.`,
        o: [{ n: 'Go on.', to: null, ok: { say: `The next fight begins with Bless.`, fx: { blessed: 1 } } }],
      },
    },
  },

  canary: {
    n: 'Still Singing',
    who: null,
    area: 'foundry',
    since: 1,
    start: 'a',
    back: [
      `The little skeleton in the cage has begun its song again from the beginning. The air must still be good.`,
      `The bird stops, looks at the party with its head on one side, and goes on singing where it had left off.`,
    ],
    nodes: {
      a: {
        t: `A small cage hangs from a hook in the rock, as they do in mines. The bird inside it is a skeleton no longer than a thumb, and it is singing. A board under it says, "While she sings, dig. If she stops, run." It has a very good voice. There is nobody left to hear it, and it has not stopped.`,
        o: [
          {
            n: '{who} whistles the song back',
            need: { cls: 'ranger' },
            p: 80,
            check: 'cha',
            ok: {
              say: `It is delighted. It hops along its perch and taps on the rock, just there, three times. The miners had a hiding place behind it, and a rule that the bird was never to tell.`,
              fx: { gold: 55 },
            },
            bad: {
              say: `One note is wrong. In bird, it is a very rude one. It is surprising how hard something of that size can peck.`,
              fx: { hp: -5 },
            },
          },
          {
            n: '{who} opens the little lock',
            need: { cls: 'thief' },
            ok: {
              say: `It sits in the open door for a while, to make sure. Then it flies up the shaft, singing, towards wherever it thinks the sky is. It feels like the best lock that {who} has ever opened.`,
              fx: { blessed: 1, xp: 60 },
            },
          },
          {
            n: 'Sit down and listen for a while.',
            p: 75,
            check: 'wis',
            ok: {
              say: `It sings the one about the river, and then the one about the summer. Nobody has thought about the summer for weeks.`,
              fx: { all: 7 },
            },
            bad: {
              say: `It is so pretty that nobody notices at once when it stops. Everybody runs. Not everybody runs fast enough.`,
              fx: { all: -5 },
            },
          },
          { n: 'Go on while it is still singing.', to: null, later: 1 },
        ],
      },
    },
  },

  journeyman: {
    n: 'The Masterpiece',
    who: null,
    area: 'foundry',
    since: 1,
    start: 'a',
    nodes: {
      a: {
        t: `A dead man in a scorched apron stands at a bench, as straight as a poker. He is holding out a piece of finished work on both hands. An apprentice makes one masterpiece, and when a master has passed it, he may go home. The master has never come. The bench is worn where his elbows have been.`,
        o: [
          {
            n: '{who} tries it, and says what it is worth',
            need: { cls: 'fighter' },
            p: 75,
            check: 'wis',
            ok: {
              say: `"The balance is right," says {who}, "and the edge will hold." It is what he has waited to hear, and it is also true. He gives it to the first person who has asked to use it.`,
              fx: { better: 'w', xp: 40 },
            },
            bad: {
              say: `{who} swings it once and takes a piece out of the bench, the wall, and one knee. "It is sharp," says {who}. The dead man writes that down.`,
              fx: { hp: -8, xp: 40 },
            },
          },
          {
            n: '{who} passes it, and shakes his hand',
            need: { cls: 'paladin' },
            ok: {
              say: `It is done as it should be, with the right words and a firm grip. The dead man takes off his apron and folds it. He walks out like somebody who has been told that he may go home.`,
              fx: { blessed: 1, xp: 80 },
            },
          },
          {
            n: 'Tell him that it is very good work.',
            p: 60,
            check: 'cha',
            ok: {
              say: `"Which part?" he says at once. There is a short silence. "All of it," says {who}. He breathes out, for the first time in three hundred years, and holds it out a little further.`,
              fx: { better: 'any' },
            },
            bad: {
              say: `"Which part?" he says at once. There is a long silence. He puts the work down on the bench, rather hard, and there were fingers there.`,
              fx: { hp: -6 },
            },
          },
          { n: 'Say that the master is on his way.', to: 'b' },
        ],
      },
      b: {
        t: `He nods, and stands up a little straighter, though it did not seem possible. As the party goes, he is polishing the piece once more with his sleeve. Behind the next corner, nobody quite likes to look at anybody else.`,
        o: [
          {
            n: 'Go on.',
            to: null,
            ok: {
              say: `On the way there is a bench with a clean cloth on it, and his dinner money, which he will not need now.`,
              fx: { gold: 20 },
            },
          },
        ],
      },
    },
  },

  stampers: {
    n: 'Three Stamps',
    who: null,
    area: 'foundry',
    since: 2,
    start: 'a',
    back: [
      `The six dead workmen stamp three times, and wait. Then they look at one another, and lift their boots again.`,
      `The iron floor is still shaking a little. Nobody has come, so the six workmen are going to do it once more.`,
    ],
    nodes: {
      a: {
        t: `Six dead workmen are standing in a ring on an iron floor. The one with the lamp lifts his hand, and they all stamp three times. It means that the furnace is ready, and the master ought to feel it through his boots. Then they wait. Nobody comes. They look down at their feet, and lift them again.`,
        o: [
          {
            n: '{who} steps into the ring, and stamps',
            need: { cls: 'fighter' },
            p: 75,
            check: 'str',
            ok: {
              say: `Seven pairs of boots come down together, and a whole shelf of finished work jumps off the wall. "That is more like it," says the oldest of them. One of the things on the floor is well worth picking up.`,
              fx: { better: 'any' },
            },
            bad: {
              say: `The floor was three hundred years old, and that was the last stamp that it had in it. It takes two of the dead to fish {who} out again.`,
              fx: { hp: -9 },
            },
          },
          {
            n: '{who} tells them that the shift is over',
            need: { cls: 'cleric' },
            ok: {
              say: `Nobody had ever thought to say so. They sit down where they are, and take off their boots, and wriggle what is left of their toes. Then they pass round a cap for the person who told them.`,
              fx: { gold: 40, xp: 40 },
            },
          },
          {
            n: 'Join in, all together.',
            p: 65,
            check: 'dex',
            ok: {
              say: `It is like a dance with only one step. After the tenth time everybody is grinning, and nobody could say why.`,
              fx: { all: 6 },
            },
            bad: { say: `One. Two. The third one was somebody's foot.`, fx: { hp: -4 } },
          },
          { n: 'Walk on, in step.', to: null, later: 1 },
        ],
      },
    },
  },

  coats: {
    n: 'One for Every Winter',
    who: null,
    area: 'foundry',
    since: 2,
    start: 'a',
    back: [
      `The eleven coats are still on their pegs, from the smallest to the largest. One of the sleeves is moving, but there is a draught.`,
      `Nobody has come for the coats. The smallest still has its collar turned up, as if somebody had just been told to wrap up warmly.`,
    ],
    nodes: {
      a: {
        t: `There is a row of pegs along the wall. On the first one hangs a child's winter coat with a fur collar. On the next is the same coat, a little larger, and then the same again, larger still. There are eleven of them, and the last one would fit a grown woman. Not one of them has ever been worn.`,
        o: [
          {
            n: '{who} mends what the moths have done',
            need: { cls: 'ranger' },
            ok: {
              say: `There are a great many holes, and {who} does not leave out one of them. The others sit down along the wall and thread the needles. It is the most peaceful hour that anybody has had for days.`,
              fx: { all: 8, xp: 60 },
            },
          },
          {
            n: '{who} goes through the pockets',
            need: { cls: 'thief' },
            ok: {
              say: `There is a gold piece in every one of them, wrapped in paper, for luck. {who} counts all eleven, and looks at the smallest coat for some time, and puts one of them back.`,
              fx: { gold: 10, xp: 60 },
            },
          },
          { n: 'Look at the labels in the collars.', to: 'b' },
          { n: 'Close the door on them.', to: null, later: 1 },
        ],
      },
      b: {
        t: `There was a name in the first of them, but somebody has rubbed at the thread until nobody could read it. In the second there are two or three stitches left. In all the others there is only a square of clean white tape, sewn in very neatly, with nothing on it.`,
        o: [
          {
            n: 'Hang them up again as they were.',
            to: null,
            ok: { say: `The fur on the smallest one is still soft. Everybody has noticed, and nobody says so.`, fx: { xp: 60 } },
          },
        ],
      },
    },
  },

  pails: {
    n: 'Forty Dinners',
    who: null,
    area: 'foundry',
    since: 2,
    start: 'a',
    back: [
      `Thirty-eight dinner pails are clean and empty. The last two are still full, and somebody has straightened the cloth over them.`,
      `The two dinners are still on the shelf. The note on the cloth still says, "Keep warm. The brothers are always late."`,
    ],
    nodes: {
      a: {
        t: `Forty workmen left their dinner pails on this shelf, each with a name on the lid. Thirty-eight came back to eat. The pails of Davin and Col Pike are still full, because the two brothers drowned at their work. Somebody still lays a clean cloth over them, with a note: "Keep warm. The brothers are always late."`,
        o: [
          {
            n: '{who} takes a very careful bite',
            need: { cls: 'fighter' },
            p: 70,
            check: 'con',
            ok: {
              say: `It is a pasty. It is three hundred years old, and it is still better than the ones at the inn. There is enough for everybody, if they are quick about it.`,
              fx: { all: 9 },
            },
            bad: { say: `It was a pasty once.`, fx: { hp: -7 } },
          },
          {
            n: '{who} looks under the false bottom',
            need: { cls: 'thief' },
            ok: {
              say: `Davin Pike did not trust the paymaster. Under his dinner there are 40 gold pieces, in small coin, and a list of what they were for. The first thing on it is "Boots for Col".`,
              fx: { gold: 40 },
            },
          },
          {
            n: '{who} says grace for the two of them',
            need: { cls: 'cleric' },
            ok: {
              say: `It is a short one, the sort that is said by hungry people. When {who} looks up, there is a little steam coming from under the cloth.`,
              fx: { blessed: 1, xp: 60 },
            },
          },
          { n: 'Leave their dinner on the shelf.', to: null, later: 1 },
        ],
      },
    },
  },

  tube: {
    n: 'The Speaking Tube',
    who: null,
    area: 'foundry',
    since: 2,
    start: 'a',
    back: [
      `The whistle in the brass tube blows again, but not very loudly. "Only us," says the voice behind it. "Is it over yet?"`,
      `There is a sound of water in the brass tube, and of two people telling each other not to make a fuss.`,
    ],
    nodes: {
      a: {
        t: `A brass speaking tube goes down through the floor, to a tunnel that was flooded long ago. The whistle in the end of it blows. Behind it there is a sound of water, and a dead man clears his throat. "Davin Pike here, at the bottom," he says. "Col and I were wondering. Is the shift over? Nobody has told us."`,
        o: [
          { n: '"It is over. Come up, both of you."', to: 'b' },
          {
            n: '{who} tells them the way out',
            need: { cls: 'ranger' },
            ok: {
              say: `Left at the pump, and then towards the draught. After a while two very wet men come past. One of them has only one ear. They touch their caps, and the other one gives {who} what they had saved for the way home.`,
              fx: { gold: 35, xp: 60 },
            },
          },
          {
            n: '{who} turns the big valve',
            need: { cls: 'fighter' },
            p: 65,
            check: 'str',
            ok: {
              say: `The water goes down with a long sigh. "Oh," says the tube. "Col. Look. There were stairs." A box for accidents hangs behind the valve, and nobody down there needs it any more.`,
              fx: { potion: 1, xp: 60 },
            },
            bad: { say: `The valve comes off in {who}'s hands, and a good deal of the river comes after it.`, fx: { hp: -8 } },
          },
          { n: 'Put the whistle back for now.', to: null, later: 1 },
        ],
      },
      b: {
        t: `For a moment there is only the water. "I told you so," says another voice, some way off. "Hours ago, I said." There is a splash, and then a second one. "Right you are," says Davin Pike. "Much obliged. It is just that we did not like to walk off without asking."`,
        o: [
          {
            n: 'Put the whistle back.',
            to: null,
            ok: {
              say: `Later there are wet footprints on the stairs. They are two pairs of large boots, side by side, and they are going up.`,
              fx: { blessed: 1, xp: 40 },
            },
          },
        ],
      },
    },
  },

  tuner: {
    n: 'Two Dozen Hand Bells',
    who: null,
    area: 'foundry',
    since: 2,
    start: 'a',
    back: [
      `The dead man strikes the eighteenth bell, and then the nineteenth, and shuts his eyes as if he had bitten on something.`,
      `"One of these is flat," says the dead man in spectacles. He has moved the lamp closer, but it does not seem to help.`,
    ],
    nodes: {
      a: {
        t: `Two dozen hand bells stand in a row on a white cloth. A dead man in spectacles strikes them with a little hammer, one after the other, and listens. At the nineteenth he stops, and shuts his eyes. "One of these is flat," he says. "It went out like that. I have never dared to tell the master."`,
        o: [
          {
            n: '{who} works out which one it is',
            need: { cls: 'mage' },
            p: 80,
            check: 'int',
            ok: {
              say: `It is not the nineteenth. It is the eighteenth, and it makes its neighbour sound wrong. The dead man looks at {who} as if somebody had at last offered him a chair.`,
              fx: { casts: 1, xp: 40 },
            },
            bad: {
              say: `{who} points to one of them with great confidence. The dead man strikes it beside {who}'s ear, to make quite sure.`,
              fx: { hp: -5 },
            },
          },
          {
            n: '{who} pockets the flat one',
            need: { cls: 'thief' },
            ok: {
              say: `He strikes them all again, from the first to the last, and every one of them is right. He smiles, and he does not count them. It is good bronze, and it will fetch a good price.`,
              fx: { gold: 45 },
            },
          },
          {
            n: 'Tell him that it sounds lovely.',
            p: 60,
            check: 'cha',
            ok: {
              say: `"Does it?" he says. He plays the whole row for {who}, to find out what other people hear. It is very nearly a tune, and by the end of it he is nodding.`,
              fx: { all: 6 },
            },
            bad: {
              say: `"Lovely," he repeats. "Lovely!" There are two dozen hand bells, and he turns out to have a very good arm.`,
              fx: { all: -4 },
            },
          },
          { n: 'Say that you did not hear anything.', to: null, later: 1 },
        ],
      },
    },
  },

  // anywhere
  cat: {
    n: 'The Abbey Cat',
    who: null,
    area: null,
    start: 'a',
    back: [
      `The cat is still in the middle of the passage. It has turned round once, and is facing the other way.`,
      `The abbey cat opens one eye, sees who it is, and does not get up.`,
    ],
    nodes: {
      a: {
        t: `A large grey cat is sitting in the middle of the passage. It is alive. It is, if anything, fat. It looks at the party as a landlord looks at people who have come about the room.`,
        o: [
          {
            n: '{who} asks it for directions',
            need: { cls: 'ranger' },
            ok: {
              say: `The cat walks off with its tail in the air, waits for {who} to catch up, and stops beside a dead man's purse. There are 30 gold pieces in it. It accepts some bacon and leaves.`,
              fx: { gold: 30 },
            },
          },
          {
            n: '{who} opens the holy book for it',
            need: { cls: 'cleric' },
            ok: {
              say: `It sits down on the open page, as they do. Under its left paw is a prayer that {who} had quite forgotten. The next fight begins with Bless.`,
              fx: { blessed: 1 },
            },
          },
          {
            n: 'Scratch it behind the ears.',
            p: 75,
            check: 'wis',
            ok: { say: `It purrs. Everything seems a little less terrible, and everybody heals 5 hit points.`, fx: { all: 5 } },
            bad: { say: `Not there. {who} loses 3 hit points and has learned something about boundaries.`, fx: { hp: -3 } },
          },
          { n: 'Walk round it respectfully.', to: null, later: 1 },
        ],
      },
    },
  },

  dice: {
    n: 'Two Skeletons Playing Dice',
    who: null,
    area: null,
    start: 'a',
    back: [
      `The two skeletons are still playing with their blank dice, and still arguing. "Nine," says one. "Liar," says the other. The third stool is still free.`,
      `The two skeletons are still playing dice. One of them points at the empty stool.`,
    ],
    nodes: {
      a: {
        t: `Two skeletons are playing dice on a coffin lid. The dice are so old that the spots have worn off, so nobody can tell what was thrown. "Seven," says one skeleton. "Liar," says the other. Then they notice the party. One of them pulls out a third stool and offers a seat in the game.`,
        o: [
          {
            n: 'Join the game and bet 20 gold',
            need: { gold: 20 },
            p: 50,
            check: 'cha',
            ok: {
              say: `{who} throws the blank dice and says, "Eleven." The skeletons look at the dice, then at {who}, and decide to believe it. The party wins 30 gold.`,
              fx: { gold: 30 },
            },
            bad: {
              say: `{who} throws the blank dice and says, "Eleven." Neither skeleton believes it. The party loses the 20 gold it bet.`,
              fx: { gold: -20 },
            },
          },
          {
            n: '{who} offers them a pair of loaded dice',
            need: { cls: 'thief' },
            p: 80,
            check: 'dex',
            ok: {
              say: `The skeletons are delighted to have dice with spots again. They do not notice that the dice are loaded, and {who} wins 50 gold from them.`,
              fx: { gold: 50 },
            },
            bad: {
              say: `The skeletons notice that the dice are loaded, and they hit {who} for cheating. {who} loses 7 hit points.`,
              fx: { hp: -7 },
            },
          },
          {
            n: '{who} settles the argument',
            need: { cls: 'fighter' },
            ok: {
              say: `"It was seven," says {who}, and leans on the coffin lid until it creaks. Neither skeleton wants to argue with a fighter. The one who said seven is grateful and gives the party a healing potion.`,
              fx: { potion: 1 },
            },
          },
          { n: 'Wish them luck and move on.', to: null, later: 1 },
        ],
      },
    },
  },

  door: {
    n: 'The Man With the Door',
    who: null,
    area: null,
    since: 2,
    start: 'a',
    back: [
      `The dead man has carried his door a little way along the passage. He sets it down, wipes his feet, and knocks.`,
      `The door is still standing by itself in the middle of the floor. The dead man is waiting in front of it with his hat in his hands.`,
    ],
    nodes: {
      a: {
        t: `A dead man comes along the passage with a door on his back. It is still in its frame. He sets it down in the middle of the floor, wipes his feet, and knocks. Then he steps back and waits, with his hat in his hands. He looks at the door, and at the party, and at the door.`,
        o: [
          { n: 'Go round behind it, and open it.', to: 'b' },
          {
            n: '{who} picks the lock for him',
            need: { cls: 'thief' },
            p: 80,
            check: 'dex',
            ok: {
              say: `It is an old lock, and a proud one. The door swings open, and behind it is the rest of the passage. The dead man walks through with enormous dignity, and leaves something on the step for the porter.`,
              fx: { gold: 35 },
            },
            bad: { say: `It opens outwards. It is made of oak.`, fx: { hp: -6 } },
          },
          {
            n: '{who} carries it for him for a while',
            need: { cls: 'fighter' },
            ok: {
              say: `It is a good deal heavier than it looks. The dead man walks alongside, and opens and shuts his hands, as if he had forgotten that they could do that. At the corner he takes it back, and bows.`,
              fx: { blessed: 1, xp: 60 },
            },
          },
          { n: 'Leave him to wait.', to: null, later: 1 },
        ],
      },
      b: {
        t: `He bows. He looks past {hero}, first on one side and then on the other, and then he bends down and looks behind the door as well. He shakes his head, not at all unkindly, and puts his hat back on.`,
        o: [
          {
            n: 'Wish him a good evening.',
            to: null,
            ok: {
              say: `He gets the door on to his back again, and goes on. A long time afterwards, somewhere far off, there is a knock.`,
              fx: { xp: 60 },
            },
          },
        ],
      },
    },
  },

  search: {
    n: 'People With Lanterns',
    who: null,
    area: null,
    start: 'a',
    nodes: {
      a: {
        t: `Seven of the dead come round a corner, and they all stop. They carry lanterns with no light in them. They do not attack. The one in front holds out a flat hand, at about the height of a table, and raises what is left of his eyebrows. He seems to be asking something.`,
        o: [
          { n: 'Shake your heads, and let them pass.', to: 'b' },
          {
            n: '{who} lights their lanterns',
            need: { cls: 'paladin' },
            ok: {
              say: `The dead woman at the back looks at the flame and puts her hand over her heart. They go on, calling out softly, and a warm feeling stays behind. Everybody heals 7 hit points.`,
              fx: { all: 7 },
            },
          },
          {
            n: '{who} draws a question mark in the dust',
            need: { cls: 'mage' },
            ok: {
              say: `The dead man thinks. Then he draws under it: a small stick figure, with a triangle for a skirt. He taps it twice, and rests, and goes on. He has dropped 25 gold pieces, and he does not care.`,
              fx: { gold: 25, xp: 40 },
            },
          },
          {
            n: 'Attack them while they are standing there.',
            p: 60,
            check: 'str',
            ok: {
              say: `It is over quickly. They had 35 gold pieces between them, and not one of them was armed. Nobody says much for the next hour.`,
              fx: { gold: 35 },
            },
            bad: {
              say: `Seven lanterns are quite heavy, as it turns out. Everybody loses 5 hit points, and the next fight will be harder.`,
              fx: { all: -5, dread: 1 },
            },
          },
        ],
      },
      b: {
        t: [
          {
            k: 'c',
            if: { flag: 'corvane' },
            t: `The dead man nods. He says something that might be "thank you", and they go on. At the next door they stop, and one of them knocks, and they all lean in to listen. They have been looking for her for forty nights, and they have not left out one door.`,
          },
          {
            t: `The dead man nods. He says something that might be "thank you", and they go on. At the next door they stop, and one of them knocks, and they all lean in to listen. If it were anybody else, it would look exactly like a search.`,
          },
        ],
        o: [
          {
            n: 'Go on.',
            to: null,
            ok: { say: `The knocking goes on, door after door, until it is too far away to hear.`, fx: { xp: 40 } },
          },
        ],
      },
    },
  },
};

// ---- found and read in the halls ----
export const NOTES = {
  rules: {
    n: 'Rules of the House',
    area: 'undercroft',
    depth: 1,
    t: `"Brothers must not run in the Undercroft. Brothers must not sing in the Undercroft. If a brother hears a bell in the Undercroft, he must go upstairs at once and ring all eight until it stops. He must not ask why."`,
  },
  pillar: {
    n: 'Scratched on a Pillar',
    on: 'pillar',
    area: 'undercroft',
    depth: 1,
    t: `"They were polite at first. They knocked, and they waited, and they looked past me into the room. I think now that they were asking me something. I hit him with the poker. He was my own father, and he only looked disappointed."`,
  },
  roll: {
    n: 'A Page of the Burial Roll',
    area: 'undercroft',
    depth: 1,
    t: `"Thomas Wick, cooper. Anne Wick, his wife. Thirty-one children of the choir school, in the warm corner by the chimney, since they never liked the cold. Graves dug by T. and E. Harrow, who would not take payment for the small ones."`,
  },
  small: {
    n: 'How to Hang a Small Bell',
    area: 'undercroft',
    t: `"One in every room, on the high step. It will take up the sound from below and pass it on. No living hand may touch it. If it is struck three times it cracks, and that room falls silent. The dead do not like to lose one, so expect company. By order, C."`,
  },
  aldous: {
    n: "Prior Aldous's Notebook",
    area: 'undercroft',
    depth: 2,
    fx: { flag: 'wat' },
    t: `"My mother wrote. She still calls me Wat, though I have asked her not to. On the third night I ate a full supper and was hungry again at once. On the fourth night I found that I had made a list of the brothers, in order of weight. I do not remember why."`,
  },
  order: {
    n: 'An Order From the Abbot',
    area: 'undercroft',
    depth: 2,
    t: `"Prior Aldous. Tonight, when the ringers are asleep, go up to the tower with a spanner. Take the tongues out of all eight bells and send them down to me. I must be able to hear. Lock the Ossuary door behind me, keep the key, and let nobody follow. C."`,
  },
  menu: {
    n: "The Cellarer's List",
    area: 'undercroft',
    depth: 2,
    t: `"Candles, two boxes. Onions. One ham, which was here on Monday. Wine for the ringers, eight cups, by order of the abbot, who has never bought anybody a drink in his life. I do not like it. I have put it in the accounts under Miscellaneous. Odo."`,
  },
  ducks: {
    n: 'A Note in the Bread Basket',
    area: 'undercroft',
    since: 2,
    t: `"Prior Aldous. I know who has been taking the crusts, and I know that it is for the ducks. I have begun to cut them thicker. You need not come at night, in your socks. You could simply ask. But I dare say it tastes the same to the ducks. Odo."`,
  },
  lines: {
    n: "Lines, in a Child's Hand",
    area: 'undercroft',
    since: 2,
    t: `"I must not ask why we have eight bells. I must not ask why we have eight bells. I must not ask Brother Fenn instead. I must not ask why we have eight bells. I must not draw in the margin. I must not ask why." There is a duck in the margin.`,
  },
  socks: {
    n: 'Tied to a Coffin Handle',
    area: 'undercroft',
    since: 2,
    t: `"Harold. I have put in your other socks. The roof is mended. The boy did it, just as you showed him, so it still leaks. I was sharp with you on that last morning, about the gate. I have oiled it now. It was only a gate. Your Meg."`,
  },
  bones: {
    n: 'An Inventory of Bones',
    area: 'ossuary',
    depth: 3,
    t: `"We hold 4,112 skulls. On the first night of the bell, 212 of them rolled off the shelves. We found them at the foot of the stairs, all facing up. It was as if they had wanted to go and help, and had done what they could."`,
  },
  list: {
    n: "The Abbot's List",
    area: 'ossuary',
    depth: 3,
    fx: { flag: 'list' },
    t: `"Mrs Pell. The Dunmow baby. Both of the Askew brothers. A man who drove a cart. I had to write 'a man who drove a cart' because I never asked what he was called. I am beginning to think that this has all been about the things that nobody asked."`,
  },
  sworn: {
    n: 'An Oath, Signed With Crosses',
    area: 'ossuary',
    depth: 3,
    t: `"We are living men of this valley, and we swear to keep the small bells ringing for the abbot. He will bring back our Peter, our Ann, our two Johns, and the baby. We will not let anybody stop him. We are sorry to anybody who tries."`,
  },
  mother: {
    n: 'A Letter, Never Opened',
    area: 'ossuary',
    depth: 4,
    t: `"Father Abbot, you sat with our Peter to the end, and we will never forget it. But please come home now. There are other children here who would like to learn to sing. We do not blame you. Nobody ever blamed you. We should have said so sooner. Mary Askew."`,
  },
  tablet: {
    n: 'A Wax Tablet',
    area: 'ossuary',
    depth: 4,
    t: `"I understand it now. The eight bells were hung to drown out a ninth. For three hundred years we have been singing a lullaby at the top of our voices to something under the floor, and nobody ever told us what it was. I only wish that I had stopped to ask before I made it quiet."`,
  },
  ledger: {
    n: "Corvane's Last Page",
    area: 'ossuary',
    depth: 4,
    t: `"I have rung for forty nights, and not one of my children has come. Hundreds of the dead have come, and they all want the same thing. They look at me, and hold out a hand to show how tall. Then they see that I do not know, and they go away. I cannot think what they mean."`,
  },
  tally: {
    n: "A Digger's Tally",
    area: 'ossuary',
    since: 2,
    t: `"Monday, two. Tuesday none, and we sat in the sun. Wednesday, nine. After that I stopped writing down the days. E. says that they must all be the same depth, however tired we are, so that nobody need feel that they came at the end of the day. T. H."`,
  },
  ward: {
    n: 'Rules for the Infirmary',
    area: 'ossuary',
    since: 2,
    t: `"One. Wash your hands. Two. Now wash them properly. Three. Do not tell people that they look well when they do not. Four. Visitors may cry, but not on the clean sheets. Five. Sit with them. It cures nothing. Do it all the same. Sister Isaude."`,
  },
  reserved: {
    n: 'A Label on an Empty Shelf',
    area: 'ossuary',
    since: 2,
    t: `"Reserved for Brother Leofric. He is not dead, but he has asked for a place from which he can see all the others, in case any of them are missing. He has been told that this is not what the shelf is for. He has counted the shelf. He says that there is one."`,
  },
  daybook: {
    n: "Halvard Morrow's Daybook",
    area: 'foundry',
    depth: 5,
    fx: { flag: 'name' },
    t: `"The rule is this, and I have made her say it back to me. If you are lost, Ysolde, find a bell. Ring it twice and rest, and stay where you are. I will always come. She asked, what if you do not hear it? I said, my love, I make bells. Hearing them is all I am good for."`,
  },
  ambrose: {
    n: "The First Abbot's Letter",
    area: 'foundry',
    depth: 5,
    t: `"To whoever comes after me. It is not a devil. It is a little girl, and I cannot make her leave. She says that I do not know her name, and she is right. The clerk never wrote it down, and her father cannot hear me when I ask. God forgive me, I have ordered eight bells."`,
  },
  slate: {
    n: "A Foreman's Slate",
    area: 'foundry',
    depth: 5,
    t: `"MASTER MORROW. THE NINTH BELL IS RINGING. NOBODY IS PULLING IT THAT WE CAN SEE. PLEASE COME AND LOOK." Underneath, in another hand: "Do not play tricks on a deaf man. Get on with the tenth."`,
  },
  shift: {
    n: 'A Shift Record',
    area: 'foundry',
    depth: 5,
    t: `"The Master cannot hear the furnace now, so we stamp on the floor when it is ready. He lost his left hand on the sixth bell and made a new one that same night. He says that it does not hurt. He asked me what the date was. I told him, and he said that she would be thirty."`,
  },
  spoon: {
    n: 'A Christening Spoon',
    area: 'foundry',
    depth: 6,
    fx: { flag: 'name' },
    t: `A small silver spoon, wrapped in a page torn from a daybook. The handle says "Ysolde". The page says, "I found this today. I knew that it was important, and I could not think whose it was. I have put it here, so that I shall see it if I remember."`,
  },
  tenth: {
    n: 'The Order for the Tenth Bell',
    area: 'foundry',
    depth: 6,
    t: `"It must be heard by everybody. The living as well. If the whole valley comes, then she must be among them, and I shall look at every face until I find her. When I have found her, the rest of them can go home. If there is any way to send them home."`,
  },
  wall: {
    n: 'Chalk on the Wall, Very Low Down',
    on: 'wall',
    area: 'foundry',
    depth: 6,
    t: `"I am here. I am still here. A man came and asked my name, but he was a stranger. A lot of people came but they were all dead. I can see Papa from here. I rang and rang, and he did not turn round. I think he is still angry about the ice."`,
  },
  floor: {
    n: 'Rules of the Casting Floor',
    area: 'foundry',
    since: 2,
    t: `"No running. No whistling. No wet boots near the metal, if you are fond of your feet. Do not speak to the master while he is pouring. Do not speak to him from behind, since he will not know that you did. If you must fetch him, walk round to where he can see you."`,
  },
  gifts: {
    n: 'What Was Given for the Bell',
    area: 'foundry',
    since: 2,
    t: `"The baker, six spoons. Widow Orr, a ring, and she did not say whose. The smith, a bucket of old iron, refused with thanks. Both of the Pikes, a day's wages. A small boy, one brass button, his own. It all went in. If it rings a little high, that is the button."`,
  },
  unsent: {
    n: 'A Letter, Not Sent',
    area: 'foundry',
    since: 2,
    t: `"Dear Mother. The work is hot, and I am well. The master cannot hear us, so I have learned to come in slowly, with the lamp held up, so that he can see sooner that it is only me. He looks up so quickly whenever the door opens. I do not think that I am the one he hopes for."`,
  },
};

/** A remark on the way that is only true until somebody has fallen, or only from then on. */
const before = (not, t) => ({ if: { not }, t }),
  after = (flag, t) => ({ if: { flag }, t });
/** Short remarks. `hire` is said at the inn, `hall` on the way, `low` when badly hurt. All of them suit anybody of that class or race. */
export const LINES = {
  hire: {
    cls: {
      fighter: [
        '"I stand in front. It is not complicated, and it is not cheap."',
        '"I have been hit by experts. The dead do not worry me."',
        '"I was going to retire. Then I saw what people charge for turnips."',
      ],
      paladin: [
        '"I took a vow to help the helpless. You will do."',
        '"I do not drink, lie or run. The other two are negotiable. No, they are not."',
        '"There are people in need down there, and some of them are even alive."',
      ],
      ranger: [
        '"I can follow a deer over bare rock. I can probably find some stairs."',
        '"I do not like ceilings. I will go, but I want that understood."',
        '"I hunted alone for years. It turns out that nobody laughs at your jokes."',
      ],
      cleric: [
        '"I can close a wound and bury a friend. I would sooner do the first."',
        '"I have prayed about it, and I was told to ask for my money first."',
        '"The dead should lie down. I intend to be quite firm about it."',
      ],
      thief: [
        '"I open doors. I am very fond of doors. I am not fond of who is behind them."',
        '"If anything is missing, I was with you the whole time."',
        '"I stab people in the back. I find it saves a great deal of argument."',
      ],
      mage: [
        '"I have four spells and no armour. Please stand where I can hide behind you."',
        '"When I say get down, do not ask me why. There will not be time for why."',
        '"I was asked to leave the college. The college is fine. Most of it is fine."',
      ],
    },
    race: {
      human: ['"My grandmother is buried in there. She knocked last week. I hid."', '"I came for the money. I will stay for the soup."'],
      elf: [
        '"I have two hundred good years left, and I am lending you a few of them."',
        '"My mother remembers when that abbey was built. They were in a hurry even then."',
      ],
      halfelf: [
        '"Half of me thinks that this is a bad idea. The other half has packed."',
        '"I am always half a stranger, so I may as well be paid for it."',
      ],
      dwarf: [
        '"That stonework is a disgrace. I would like to see the rest of it."',
        '"Somebody is running a forge under that hill, and running it badly."',
      ],
      gnome: [
        '"I want to know how a bell can ring with nobody near it. That is all."',
        '"I bring my own lamp, my own rope and my own sandwiches."',
      ],
      halfling: [
        '"I am small, I am quiet, and I expect to be back in time for supper."',
        '"I can walk into any room and nobody looks down. It is a career."',
      ],
    },
  },
  hall: {
    cls: {
      fighter: [
        'Shields up, voices down.',
        'That door opens outwards. Good. I like to know which way I am running.',
        'I have counted four places where I would wait for us, if I were them.',
      ],
      paladin: [
        'Some of them only look lost. Remember that, before you swing.',
        'I will go first. No, really. I insist.',
        'Whoever lies here, we are sorry for the noise.',
      ],
      ranger: [
        'These prints go to every door, stop, and go on. That is not how a thing hunts.',
        'The draught comes from the left. So does the smell.',
        'No birds, no wind, no sky. I would like it noted that I came anyway.',
      ],
      cleric: [
        'They sound the way a sickroom sounds, when everybody is waiting.',
        'Rest well, whoever you were. And you. And, dear me, you.',
        'If anybody is bleeding, I would rather know now than find out later.',
      ],
      thief: [
        'Do not step on the big flat stone. It is cleaner than its neighbours.',
        'I have been in richer tombs. I have not been in busier ones.',
        'Somebody has already been through these pockets. Amateurs.',
      ],
      mage: [
        'Two strokes and a rest. That is not a spell. Spells do not get tired.',
        'I could light this whole passage. I am told that I should not.',
        'Interesting! No, do not come and look. Walk faster.',
      ],
    },
    race: {
      human: [
        'I grew up on stories about this place. They left out the smell.',
        before('corvane', 'Is it just me, or does it seem to be ringing for somebody?'),
      ],
      elf: [
        'Listen. There is a voice under the bell. A small one.',
        'Three hundred years is not so long. Not long enough to stop missing somebody.',
      ],
      halfelf: [
        'I keep thinking that I can hear somebody counting. One, two, rest.',
        'I never know whose dead I ought to be polite to. I am being polite to all of them.',
      ],
      dwarf: [
        'This wall is older than the abbey. They built on top of something, and did not say so.',
        'There is iron in that sound, and not a kind that I ever worked.',
      ],
      gnome: [
        'The small bells pass it along, from room to room. It is rather clever. I hate it.',
        'If I am right about this mechanism, we are standing on it.',
      ],
      halfling: ['It is past supper time. I only mention it.', 'They all look so low down. A person my size notices that.'],
    },
    area: {
      undercroft: [
        'The candles are fresh. Somebody down here still changes the candles.',
        'That grave is empty, and somebody has made the bed.',
        'They have looked behind every one of these urns.',
        'Mind the step. No, the other one.',
        "Every name on this wall is somebody's neighbour.",
        'It is colder than it was outside, and outside there is snow.',
        'I smell onions. Who cooks down here?',
        'These flagstones were lifted and laid again, and not long ago.',
      ],
      ossuary: [
        'All those skulls are facing the stairs, as if they were waiting for news.',
        before('corvane', 'Somebody is praying. It would be easier if he sounded mad.'),
        after('corvane', 'Nobody is praying any more. I did not think that I would notice.'),
        'Four thousand people, and not one of them can tell us anything.',
        'They are stacked by size. Somebody took a great deal of care.',
        'If one of them rolls, nobody screams. Agreed?',
        'I keep saying excuse me. I do not know why.',
        'The wax on the floor is still soft.',
        'I would like to be buried in one piece, if anybody asks.',
      ],
      foundry: [
        before('founder', 'That hammer never stops. Does he never rest?'),
        before('founder', 'There is a bell ringing right beside him, and the hammer does not even miss a beat.'),
        after('founder', 'It is so quiet without the hammer. You can hear how tired she is.'),
        after('founder', 'The fires are going out. Nobody is telling them not to.'),
        'It is warm, at least. I wish that it were not.',
        'My boots are smoking. Is anybody else smoking?',
        'This was cast in one pour. Whoever did it was very good, or very alone.',
        'There is a small coat on that hook. It has been dusted.',
        'Do not touch the rails. Or the walls. Or anything.',
        'I can feel the bell in my teeth down here.',
      ],
    },
  },
  low: [
    'I am fine. It is mostly my own blood.',
    'I could use a potion, if anybody is asking.',
    'I have felt better. I have also felt worse, but not today.',
    'If I sit down now, I shall not get up again.',
  ],
};

// ---- the endings ----
export const ENDINGS = {
  home: {
    n: 'Gone Home',
    if: { flag: 'end_home' },
    pages: [
      [
        {
          if: { flag: 'knew', not: 'shoe' },
          t: `Halvard Morrow takes his daughter's hand, and the two of them walk out past the furnaces. She is telling him about the ice. He cannot hear a word of it. He nods in all the right places, because he has not taken his eyes off her face.`,
        },
        {
          if: { flag: 'knew' },
          t: `Halvard Morrow does up the buckle of a small black shoe. Then he takes his daughter's hand, and the two of them walk out past the furnaces. She is telling him about the ice. He cannot hear a word of it. He nods in all the right places, because he has not taken his eyes off her face.`,
        },
        {
          t: `{hero} and the girl walk out past the furnaces, up through the bones, and past the long table. She has a great many questions. At the river gate it is just getting light. She says that she can see her house from here. Nobody else can see a house. When {hero} looks down, there is nobody there.`,
        },
      ],
      `Behind them, the news goes from one to the next, up every stair and along every street. The dead are not good at talking, but they can manage one word. "Found," they say. "She is found." A dead man on Odile Marrick's doorstep raises his hat, and turns, and goes back to bed.`,
      `By sunrise there is nobody left to bury. Every grave in Vessen has been filled in from the inside, and somebody has even smoothed the earth. The ninth bell hangs perfectly still. When Bastien Orr strikes it with his hammer, to see, it makes no sound at all.`,
      [
        {
          if: { flag: 'clappers', not: 'knew' },
          t: `That evening the eight bells ring over the town. They ring for supper and for bed, and for no other reason. Afterwards people stand at their doors for a while and listen to how quiet it is. Somewhere down by the river, a child laughs.`,
        },
        {
          if: { flag: 'clappers' },
          t: `That evening the eight bells ring over the town. They ring for supper and for bed, and for no other reason. Afterwards people stand at their doors for a while and listen to how quiet it is. Somewhere down by the river, a child laughs, and somebody much older laughs too.`,
        },
        {
          if: { not: 'knew' },
          t: `That evening there is no bell at all. The eight bells in the tower still have no tongues, and for once nobody minds. People stand at their doors for a while and listen to how quiet it is. Somewhere down by the river, a child laughs.`,
        },
        {
          t: `That evening there is no bell at all. The eight bells in the tower still have no tongues, and for once nobody minds. People stand at their doors for a while and listen to how quiet it is. Somewhere down by the river, a child laughs, and somebody much older laughs too.`,
        },
      ],
    ],
  },
  eight: {
    n: 'The Eight Bells',
    if: { flag: 'end_eight' },
    pages: [
      `Brother Anselm hangs the eight tongues again, with a spanner and a good deal of language that he did not learn in the abbey. At dusk, eight people who have never rung a bell before take hold of eight ropes and pull.`,
      `It is a terrible noise, and it is the best thing that anybody in Vessen has ever heard. All through the valley the dead stop and look about them. Whatever they were listening for, they have lost it. They wait a little longer, to be sure. Then they go back and lie down.`,
      `The town sleeps. There is a list of ringers on the inn door, and there always will be, because it can never be missed, not for a single night. The new ringers ask what would happen if it were. They are told that it is a tradition.`,
      `The people who were there do not talk about it. But there is a gap between the seventh bell and the eighth, no longer than a breath, and every one of them has learned to cough in it. If you do not cough, you can hear her. Two short strokes, and a rest.`,
    ],
  },
  rope: {
    n: 'The One Who Holds the Rope',
    if: { flag: 'end_rope' },
    pages: [
      `{hero} rings the ninth bell once, only to see. From this side it is not a cruel sound. It is very clear, and it goes a long way, and everything that hears it stops what it is doing and turns round.`,
      `The girl looks at her empty hands. "Will you wait here, then?" she asks. "Instead of me?" She wanders off among the furnaces, trying the doors. After a while nobody can hear her any more.`,
      `The dead want to be told what to look for. {hero} tells them to lie down, and all of them lie down at once, from here to the sea. Vessen is saved, exactly as promised. {hero} fully intends to let go of the rope after that.`,
      `Odile Marrick sends the money down on the kitchen hoist. It comes up again untouched. The ninth bell does not ring any more. But late at night, the whole valley wakes at the same moment and lies still in the dark, because somebody far below is thinking about it.`,
    ],
  },
  break: {
    n: 'The Broken Bell',
    if: { flag: 'end_break' },
    pages: [
      `It takes eleven blows. At the eleventh the ninth bell gives a cry that rattles every window in Vessen, and it splits from top to bottom.`,
      `The dead fall where they stand, on the stairs, in the lanes, with their hands still raised to knock. It is not a peaceful end, but it is an end, and it will do. Edda Harrow works until the spring to put them all back. She lays each one down as if it had only been tired.`,
      `The party looks for the girl afterwards, for much longer than anybody can afford. The rope is still swinging. There is a wet footprint on the stone, and it takes a whole day to dry.`,
      `People sleep again, and they are grateful, and they say so. Bastien makes the pieces into door hinges. They are good hinges. But on some nights, very late, the doors of Vessen move a little on their own. Twice, and then a rest. There is never anybody there.`,
    ],
  },
};

/** What became of the others. Each of them is one paragraph, told after the ending if its condition holds. */
export const AFTER = [
  {
    if: { flag: 'written' },
    t: `In the burial book of Vessen, a number has been struck out. Above it, in Miss CJ's handwriting, it says, "Ysolde Morrow, aged nine." Miss CJ has begun to go through the rest of the book for other numbers. She has found six.`,
  },
  {
    if: { flag: 'ringback' },
    t: `Edda Harrow plants snowdrops along Tam's trench. They come up in a line so straight that people walk over from Carrow to look at it.`,
  },
  {
    if: { flag: 'isaude' },
    t: `Sister Isaude opens the abbey again, with a bucket and a brush. She has the door of one cell on the third level taken off its hinges, and uses it as a table.`,
  },
  {
    if: { flag: 'beds' },
    t: `Somebody goes down every evening, at bedtime, and says good night to thirty-one small beds. Nobody ever answers now. It does not seem right to stop.`,
  },
  {
    if: { flag: 'jem' },
    t: `Jem Wick takes over the stables at the inn. He takes flowers to the ninth row every Sunday, and tells his parents everything, including the parts that he ought to leave out.`,
  },
  {
    if: { flag: 'tobin' },
    t: `Tobin Orr makes his first good hinge that winter. His uncle looks at it for a long time and says that he has seen worse. Tobin tells people about it for years.`,
  },
  {
    if: { flag: 'toldsoldiers' },
    t: `Four letters hang in a frame in the reeve's hall. Under them is a list of nine names, and Odile Marrick reads it aloud on the first night of every winter, before anybody is allowed to eat.`,
  },
  {
    if: { flag: 'knew', not: 'end_home' },
    t: `Halvard Morrow is found a few steps from the rope, face down, with one bronze hand held out in front of him. He had crawled the whole way from the furnace.`,
  },
  {
    if: { flag: 'childtold' },
    t: `Nobody straightens the jars in Pell's shop any more. He does it himself now, every evening, until each label faces the front. Then he says good night, and puts a lamp in the window all the same.`,
  },
  {
    if: { flag: 'giftdoors' },
    t: `Every house in Vessen has a new oak door with a brass knocker. For a long time nobody can hear one without holding their breath. Then, one evening in May, it is only a neighbour who wants to borrow an egg.`,
  },
  {
    if: { flag: 'giftgrain' },
    t: `Three carts come over the hill from Carrow before the snow has melted. Nobody in Vessen goes hungry that spring. The families from the hills hear of it, and bring their beds.`,
  },
  {
    if: { flag: 'giftschool' },
    t: `The school has a roof, a stove, and eleven new pupils. The first thing that Miss CJ teaches every one of them is what to do if they are ever lost. Stay where you are, she says, and make a noise, and somebody will come.`,
  },
  {
    if: { flag: 'kind' },
    t: `Odile only ever counted out half of the money. The rest had been put aside for seed since the first evening. "You had the look of somebody who meant it," she says.`,
  },
];

// ---- helpers ----

/** A boss has fallen as soon as the room is cleared, even if the words afterwards were never read. */
export function fallen(S, id) {
  const d = BOSS[id].depth;
  return !!(S?.flags?.[id] || S?.flags?.['boss' + d] || S?.levels?.[d]?.rooms?.some(q => q.kind === 'boss' && q.cleared));
}
const has = (S, f) => (BOSS[f] ? fallen(S, f) : !!S?.flags?.[f]);
const hero = S => S?.party?.[0]?.name || 'The stranger';
const alive = m => !(m.hp <= 0);
/** The one whose own story is being told now, or undefined. */
const owner = S => ownerOf(S, taleIn(S?.talk?.id));

/** Whether a condition holds. Every part of it must. No condition always holds. */
export function check(c, S) {
  if (!c) return true;
  if (c.flag && [c.flag].flat().some(f => !has(S, f))) return false;
  if (c.not && [c.not].flat().some(f => has(S, f))) return false;
  if (c.depth && (S?.deepest || 0) < c.depth) return false;
  if (c.many && (S?.party || []).filter(alive).length < 2) return false;
  if (c.first && S?.deepest) return false;
  if (c.end && owner(S)?.tale.end !== c.end) return false;
  if (c.cls && !S?.party?.some(m => isA(m, c.cls) && alive(m))) return false;
  return true;
}

/** The one who acts: a living member of the class that the answer needs, or the player's own character. For a check it is whoever has the best score,
 *  within that class if there is one, and the first of them if two are equal. Null if nobody fits. */
export const actor = (o, S) => {
  if (o?.own) return owner(S) || null;
  const L = (S?.party || []).filter(m => alive(m) && (!o?.need?.cls || isA(m, o.need.cls))),
    score = m => m.ab?.[o.check] ?? 10;
  if (o?.check && L.length) return L.reduce((a, b) => (score(b) > score(a) ? b : a));
  return (o?.need?.cls ? L[0] : S?.party?.[0]) || null;
};

/** Puts the names into a text. */
export function say(t, S, o = null) {
  const m = actor(o, S),
    who = m ? m.name : o?.need?.cls ? `A ${o.need.cls}` : hero(S);
  return withPast(named(t.replaceAll('{who}', who).replaceAll('{hero}', hero(S)), owner(S)), S);
}

/** The first text of a list that fits, or the text itself. */
const pickText = (t, S) => (typeof t === 'string' ? t : t.find(q => check(q.if, S))?.t || '');
/** What is said here now. The first words of a conversation are cut short when they have been heard, which arrive() decides. */
export const textOf = (node, S) => say(S.talk?.brief && node.at === `${S.talk.id}/${S.talk.node}` ? S.talk.brief : pickText(node.t, S), S);

/** The greeting that is being said here now, or undefined if a line for coming back has taken its place. */
const greeting = (node, S) => {
  const q = typeof node.t !== 'string' && node.t.find(t => check(t.if, S));
  return q && (!S.talk?.brief || S.talk.brief === q.b) ? q : undefined;
};

/** What the saved game calls the text that is shown here now. One place can have several, and each is new until it has been read. */
const heardAs = (node, S) => {
  const L = typeof node.t === 'string' ? [{}] : node.t,
    i = L.findIndex(q => check(q.if, S));
  return `${node.at}:${L[i]?.k ?? L.slice(0, i).filter(q => !q.k).length}`;
};
/** Whether somebody in town has something to say that has not been heard: a new greeting, or an answer that only what the party has done has opened. */
export const hasNews = (S, id) => {
  if (id === 'innkeeper' && waiting(S)) return true;
  const H = S.heard || {};
  return newIn(S, id).some(k => !H[k] && !H[SHOWN + k]);
};
/** What somebody has to say that only what has happened could open: the greeting, and the answers that wait for a flag. */
function newIn(S, id) {
  const N = TALK[id].nodes,
    a = N[TALK[id].start];
  return [
    heardAs(a, S),
    ...a.o
      .filter(o => (o.if?.flag || o.need?.flag) && o.to && check(o.if, S) && (!o.need?.flag || has(S, o.need.flag)))
      .map(o => heardAs(N[o.to], S)),
  ];
}
/** Stands before what was offered in a conversation and not asked about. It can still be asked, but it is no news any more. */
const SHOWN = '~';
/** After a conversation in town. Its own answers often open the next greeting or question, and nobody should be called back at once for those. */
export function noNews(S, id) {
  if (!TALK[id]) return;
  S.heard ||= {};
  for (const k of newIn(S, id)) if (!S.heard[k]) S.heard[SHOWN + k] = 1;
}
/**
 * Goes to one part of a conversation, and returns what S.talk has to remember about it. `S.heard` holds what has been read in this game.
 * Without it everybody would greet the party in full after every single question, and again on every visit.
 */
export function arrive(S, talk, k, first = false) {
  // A greeting that has been answered needs no reminder.
  const remind = () => {
    const q = typeof node.t !== 'string' && node.t.find(t => check(t.if, S));
    return (q && !(q.re && H[heardAs(talk.nodes[q.re], S)]) && q.b) || null;
  };
  const node = talk?.nodes[k];
  if (!node?.at) return { node: k, said: null, to: null, ok: true, brief: null };
  const H = (S.heard ||= {}),
    at = heardAs(node, S),
    L = first ? talk.back : talk.again;
  let brief = null;
  if (k === talk.start && L && (!first || H[at])) {
    const n = `${talk.id}*${first ? 'back' : 'again'}`;
    brief = remind() || L[(H[n] || 0) % L.length];
    if (L.includes(brief)) H[n] = (H[n] || 0) + 1;
  } else {
    if (H[at]) brief = remind();
    H[at] = 1;
  }
  return { node: k, said: null, to: null, ok: true, brief };
}

/** Why an answer cannot be given now, or ''. */
export function barred(o, S) {
  const n = o.need || {};
  if (n.cls && !actor(o, S)) return `Needs a ${n.cls}`;
  if (n.gold && (S?.gold || 0) < n.gold) return `Needs ${n.gold} gold`;
  if (n.potion && (S?.potions || 0) < n.potion) return n.potion > 1 ? `Needs ${n.potion} potions` : 'Needs a potion';
  return '';
}

/**
 * The answers to show, at most four. Each is the option with the names filled in, once more as `o`, with `i` (its place in node.o), `live`
 * (whether it can be chosen), `why` (the reason if not), `who` (the one who acts) and `asked` (a question whose answer has been read).
 * Questions that have been asked come after the new ones. When more than four fit, the first three are shown with the way out. The first
 * are the most urgent, and the others have their turn once those have been said.
 */
export function optionsOf(node, S) {
  const L = node.o
    .map((o, i) => ({ o, i }))
    .filter(({ o }) => check(o.if, S) && (!o.re || o.re === greeting(node, S)?.re) && (!o.need?.flag || has(S, o.need.flag)));
  const [id] = node.at?.split('/') || [],
    N = TALK[id]?.nodes,
    asked = ({ o }) => !!(N?.[o.to] && o.n.endsWith('?') && S?.heard?.[heardAs(N[o.to], S)]);
  // The way out stays last.
  const out = L.length > 1 ? L.pop() : null;
  L.sort((a, b) => asked(a) - asked(b));
  if (out) L.push(out);
  const shown = L.length > 4 ? [...L.slice(0, 3), L.at(-1)] : L;
  return shown.map(({ o, i }) => {
    const why = barred(o, S),
      q = { ...o, n: say(o.n, S, o) };
    for (const k of ['ok', 'bad']) if (o[k]) q[k] = { ...o[k], say: say(o[k].say, S, o) };
    return { ...q, o: q, i, asked: asked({ o }), live: !why, why, who: actor(o, S) };
  });
}

// Every conversation knows its own id, because the saved game remembers it.
for (const T of [TALK, EVENTS]) for (const id in T) T[id].id = id;
for (const id in BOSS) for (const k of ['before', 'after']) BOSS[id][k].id = `${id}:${k}`;
for (const T of [...Object.values(TALK), ...Object.values(EVENTS), ...Object.values(BOSS).flatMap(b => [b.before, b.after])])
  for (const k in T.nodes) T.nodes[k].at = `${T.id}/${k}`;
/** Finds a conversation by its id: a person, an event, a boss as 'prior:before' and 'prior:after', or part of somebody's own story as 'reed:tell'. */
export function talkOf(id) {
  const [a, b] = id.split(':');
  return b ? (a === 'past' ? PAST[b] || null : BOSS[a]?.[b] || TALES[a]?.[b] || null) : TALK[a] || EVENTS[a] || null;
}

export const bossAt = depth => Object.keys(BOSS).find(k => BOSS[k].depth === depth) || null;

/** The ending that has been chosen at the rope, or null. */
export const endingOf = S => Object.keys(ENDINGS).find(k => check(ENDINGS[k].if, S)) || null;
/** The pages to show for it, and after them what became of the others, one paragraph each: first the people of the party, and then those of Vessen. */
export function endingPages(S) {
  const k = endingOf(S);
  return k
    ? [...ENDINGS[k].pages.map(t => say(pickText(t, S), S)), ...talesAfter(S), ...AFTER.filter(a => check(a.if, S)).map(a => say(a.t, S))]
    : [];
}

/** Something for this member to say. `where` is 'hire', 'hall' or 'low'. `r` is a function that returns 0..1. Without a game `S` nothing has happened yet. */
const lately = [];
export function remark(r, m, where = 'hall', area = null, S = null) {
  const L = LINES[where],
    all = where === 'low' ? L : [...partsOf(m.cls).flatMap(c => L.cls[c] || []), ...(L.race[m.race] || []), ...(L.area?.[area] || [])];
  const P = all.filter(q => check(q.if, S)).map(q => q.t || q);
  // Nobody hears the same line twice in a row of twelve.
  const F = P.filter(s => !lately.includes(s)),
    s = (F.length ? F : P)[Math.floor(r() * (F.length || P.length))];
  lately.push(s);
  if (lately.length > 12) lately.shift();
  return s;
}

/** What the story leans on. Each of these comes first on its level, so that a level with little room still has it. */
export const FIRST = [
  'shoe',
  'tam',
  'beds',
  'clappers',
  'isaude',
  'odo',
  'guard',
  'moulds',
  'tobin',
  'prints',
  'order',
  'aldous',
  'daybook',
  'spoon',
  'list',
];
/** What a new game is told: everything up to this number in `since`. */
export const TALES_NOW = 2;
/**
 * Deals every event and note out to the six levels, each of them once: { 1: { events: [id], notes: [id] }, ... }.
 * Those in FIRST lead, and the rest follow in an order that is different in every game. `tales` is the kind of game that it is
 * for: whatever has a higher number in `since` came later, and is left out, so that a game goes on with what it was dealt.
 * Whatever is in `seen` was shown in an earlier game, and comes after everything that is new. With nothing in it, the order is what it always was.
 */
export function deal(r, tales = TALES_NOW, seen = []) {
  const D = {},
    old = id => +seen.includes(id);
  for (let d = 1; d <= 6; d++) D[d] = { events: [], notes: [] };
  const lay = (kind, all) => {
    const ids = Object.keys(all).filter(id => (all[id].since || 0) <= tales);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    // What fits in the fewest places is laid first, and the rest fills up the levels that have least.
    const free = id => (all[id].depth ? 0 : all[id].area ? 1 : 2),
      first = id => (FIRST.includes(id) ? FIRST.indexOf(id) : 99);
    for (const id of [...ids].sort((a, b) => free(a) - free(b) || old(a) - old(b))) {
      const { depth, area } = all[id],
        fits = Object.keys(D).filter(d => (depth ? +d === depth : !area || LEVELS[d].area === area));
      const least = Math.min(...fits.map(d => D[d][kind].length));
      D[fits.find(d => D[d][kind].length === least)][kind].push(id);
    }
    for (const d in D) D[d][kind].sort((a, b) => first(a) - first(b) || old(a) - old(b) || ids.indexOf(a) - ids.indexOf(b));
  };
  lay('events', EVENTS);
  lay('notes', NOTES);
  return D;
}

/** One sentence: what to do now. Short enough for one line of the screen. */
export function GOALS(S) {
  if (endingOf(S)) return 'The ninth bell is silent, and the story of Vessen is told.';
  const f = k => has(S, k),
    P = f('prior'),
    C = f('corvane'),
    H = f('founder'),
    d = S.depth;
  if (!d) {
    if (!f('odile') && !S.deepest) return 'Speak to Odile Marrick, the reeve who sent for help.';
    if (!S.deepest && S.party.length === 1) return 'Hire some help at the inn, then go down through the abbey gate.';
    if (f('tam') && !f('ringback')) return "Give Tam's wedding ring to Edda Harrow, the gravedigger.";
    if (C && !f('paid2')) return 'Tell Odile Marrick who is ringing the bell.';
    if (P && !C && !f('paid1')) return 'Tell Odile Marrick that Prior Aldous has fallen, and be paid.';
    if (C && f('shoe') && !f('name')) return "Show the little shoe to Miss CJ. She can find the girl's name.";
    if (S.party.filter(m => m.hp > 0).length < 2) return 'Hire some help at the inn, then go down through the abbey gate.';
    if (H)
      return f('name')
        ? 'Go back to level 6, to the girl at the rope.'
        : "Find out the girl's name, or go back to level 6 and decide without it.";
    if (C) return 'Go down to level 6, and stop Halvard Morrow before he casts the tenth bell.';
    if (P) return 'Go down to the Ossuary, and find Abbot Corvane on level 4.';
    return 'Go down through the abbey gate, and find Prior Aldous on level 2. He has the key.';
  }
  if (H) {
    // It does not say what to do there: that is the last choice of the game, and the party has not made it yet.
    if (d === 6) return 'Go to the girl at the rope. What becomes of the bell is for the party to decide.';
    return f('name') ? 'Go down to level 6, to the girl at the rope.' : "Find out the girl's name, then go to her at the rope on level 6.";
  }
  if (C) {
    if (d < 5) return 'Go down to the Foundry, where Halvard Morrow is casting a tenth bell.';
    if (d === 5)
      return f('name')
        ? 'Find the stairs down to Halvard Morrow and the ninth bell.'
        : "Look for the name of Morrow's daughter, then find the stairs to level 6.";
    return f('name')
      ? 'Stop Halvard Morrow before he casts the tenth bell.'
      : 'Stop Halvard Morrow, and look for the name of his daughter.';
  }
  if (P)
    return d === 4
      ? 'Find Abbot Corvane, and ask him why the ninth bell rings.'
      : 'Find Abbot Corvane on level 4. He knows about the ninth bell.';
  return d === 2
    ? 'Find Prior Aldous, and take his key to the Ossuary.'
    : 'Find the stairs to level 2. Prior Aldous has the key to the Ossuary.';
}
