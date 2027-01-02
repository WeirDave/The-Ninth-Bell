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
//   The fifth letter went out with a bank note for 10 gold pieces, which is what a new game begins with. It promises 160 more, and Odile
//   pays them as soon as she meets the party: see WELCOME. The potions come from her as well, once the party has agreed to help.
//   Halvard's tenth bell, which is nearly finished, will be loud enough to call the living as well.
//
// A conversation: { n, who, area, start, nodes: { id: { t, o: [option] } } }. TALK, EVENTS and BOSS all use this format.
//   t       text, or a list of { if, t, b } of which the first that fits is used. `b` is what is said instead of `t` once that has been
//           heard, where the answers would make no sense without a reminder. Past the first words it is only for parts that are asked for again.
//   again, back  beside `nodes`: short lines for coming back to the first words, within one visit and on a later one. They are used in
//           turn, so that nobody gives the same greeting twice. They have to be true at any time in the story.
//           An event has them if the party can come back to it, and then they say enough for the answers to make sense.
//   liked, wary  beside `back`: said instead of it by people in town who trust the party, or who do not. See standing.js.
//   since   beside `nodes`: the event or the note came with a later version, so games that began before it leave it out. See `deal`.
//   re      on one of the first words in town and on an option: the option answers those words. It is shown only while they are, and nothing
//           else is offered beside it. What else can be asked comes after that. With a `b` they are asked until they answer.
//   only    on the first words in town: the part that answers them, where that answer also has to be possible at other times.
//   How many answers: one, if they would all lead to the same. Two or more only for a list of things to ask about, for a decision that has
//           consequences, and for a way out of something that can wait. A test holds every conversation to that.
//   option  { n, to, if, need, p, check, ok, bad, fx, later }
//           if: hidden unless it holds. need: { cls | gold | potion | flag }; a missing flag hides the answer, the others only bar it.
//           p: chance of `ok`, or else `bad`, always a multiple of 5, so that it is a roll on a twenty-sided die; `ok` without p always happens. Both close the conversation after what they say.
//           check: the ability that `p` is a check of, as in party.js. `p` is the chance for an average score. Every `p` has one.
//           fx: happens when the answer is chosen, without a word, so what it leads to must tell it. A price is a negative number in
//           an effect, never taken by `need` itself.
//           later: 1 on a way out means that the party can come back, so the thing in the hall is not used up. On `ok` or `bad` it counts for that end only.
//           fx.fame: what Vessen will think of it, see standing.js. It counts once if the answer sets a flag or a mark as well, and has to have
//           one if it can be given again.
//           fx.mark: one more flag, for what somebody in town may ask about later. In the 3D version, games by its older rules have neither this nor fx.fame.
//           fx.pool: only in the cistern, see saga.js.
//           fx.past, only in past.js: the party gets what an earlier game has left.
//           own: 1, only in tales.js: the one whose story it is acts, and nobody else.
//   a condition { flag, not, depth, cls, many, fame } holds when all of its parts do. depth is the deepest level reached, and `many` asks for two or more
//           living people in the party. fame is 1 for a party that Vessen trusts, and -1 for one that it does not. `flag` and `not` can be lists:
//           then all of those flags are needed, or none of them may be set.
import { isA, partsOf, leaderOf } from './classes.js';
import { standingOf } from './standing.js';
import { TALES, taleIn, ownerOf, named, talesAfter } from './tales.js';
import { PAST, waiting, named as withPast } from './past.js';
import { LESSON, calls } from './lesson.js';

/** The fifth letter, in Odile's own words, one page for each picture. She wrote it days before anybody came, so it does not count the nights. */
export const INTRO = [
  `To anybody who will come,\nMy name is Odile Marrick, and I look after the town of Vessen. For three hundred years, the eight bells of our abbey have told us when to get up, when to pray and when to go to bed. I never asked why there were so many of them, or why they had to be so loud. I wish I had.`,
  `On the night of the first snow, all eight bells fell silent, and a ninth bell began to ring. There is no ninth bell in our tower. The sound comes from deep under the ground, and it has not stopped since.`,
  `The abbot and his monks went down to look for it, and hardly any of them came back. Then the dead got up. They walk to the houses where they used to live, and they knock. On the second night they knocked harder. I know how this sounds. I would not believe it either.`,
  `I have written four letters to ask for soldiers, and no soldiers have come. So I am writing this with the hope of finding someone to help us. I have enclosed a bank note for 10 gold pieces for the journey. Bring me this letter, and I will give you 160 more. Come because you want to help us, or come for the money. I don't mind which. Please hurry. It is the middle of winter, and nobody here sleeps.`,
];
/** Who signs the last page. */
export const SIGNED = 'Odile Marrick';
/** Told once there is somebody to tell it about. It accounts for the gold that a new game begins with. */
export const ARRIVAL = `{hero} has walked through the snow for three days, with Odile Marrick's letter and the bank note for 10 gold pieces. It is getting dark when the gate of Vessen comes into sight. Somewhere under the ground, a bell is ringing.`;

/** What Odile promised in the letter. She pays it once, when she first meets the party. */
export const WELCOME = { flag: 'welcome', gold: 160 };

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
  say: `She counts the coins into two bags, and puts one of them back into the chest. "That half is for seed," she says. "I have told Brother Anselm that it was your idea. He was very moved."`,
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
      `Ask, while I'm standing still. It doesn't happen often.`,
      `Is there more? I have time, as long as nobody knocks.`,
      `Go on. I'd rather answer questions than sit here and worry.`,
    ],
    back: [
      `There you are. What do you need?`,
      `She looks up from a list of names, and puts it away. "Yes?" she says.`,
      `Still here, and still in one piece. Good. What is it?`,
    ],
    liked: [
      `Come in, {hero}. People here speak well of you. What do you need?`,
      `"{hero}," says Odile, and she smiles. "Good. What can I do for you?"`,
    ],
    wary: [`You again. What is it?`, `She puts her list away before anybody can read it. "Yes?" she says.`],
    nodes: {
      a: {
        t: [
          {
            only: 'child',
            if: { flag: 'corvane', not: 'paid2' },
            t: `The small bells stopped last night, but the big one is still ringing: two short strokes and a rest, all night long. Tell me what you found down there, and don't spare me.`,
            b: `You still haven't told me who's ringing it.`,
          },
          {
            only: 'key',
            if: { flag: 'prior', not: 'paid1' },
            t: `Sit down, there's soup. I can see by your face that something happened down there. Tell me who you had to fight.`,
            b: `You were going to tell me who you fought down there.`,
          },
          {
            re: 'father',
            k: 'f',
            if: { flag: 'founder' },
            t: `The hammering under the ground has stopped. I only noticed it when it was gone. But the bell is still ringing, two short strokes and a rest. So the girl is still waiting for somebody, and I don't think it's me.`,
          },
          {
            re: 'deep',
            if: { depth: 5 },
            t: `Nobody has ever come back from that deep. I'd like to ask what it's like, but I'm afraid of the answer.`,
          },
          {
            re: 'count',
            if: { depth: 1 },
            t: `You came back! Every morning I count the people who are still alive, and I was hoping to count you.`,
          },
          {
            re: 'gate',
            if: { flag: 'odile' },
            t: `Still here? I'm not hurrying you. The abbey gate is open, by the way. We tried locking it, but that didn't help.`,
          },
          // Whoever goes to the inn first does not come to her alone. It is the same greeting, so it is not said again to a party that has grown since.
          {
            re: 'what',
            k: '5',
            if: { many: 1 },
            t: `You came! Welcome to Vessen. I'm Odile Marrick, and I wrote that letter. Four others went out asking for soldiers, and nobody answered. But you did, and you didn't just take the 10 gold and run! You even found company! Here's your 160 gold.\nDarn it, I had a whole speech ready, and now I can't remember a word of it. Sorry. Nobody here has slept since the bell started.\nSo tell me, how much do you already know?`,
            b: `There you are. So, how much do you already know?`,
          },
          {
            re: 'what',
            t: `You came! Welcome to Vessen. I'm Odile Marrick, and I wrote that letter. Four others went out asking for soldiers, and nobody answered. But you did, and you didn't just take the 10 gold and run! Here are the 160 I promised you.\nDarn it, I had a whole speech ready, and now I can't remember a word of it. Sorry. Nobody here has slept since the bell started.\nSo tell me, how much do you already know?`,
            b: `There you are. So, how much do you already know?`,
          },
        ],
        o: [
          { re: 'what', n: 'Only what was in your letter.', to: 'what', if: { first: 1 }, fx: { flag: 'letter' } },
          { re: 'what', n: "More than your letter said. I've been down there.", to: 'task', if: { depth: 1 } },
          { re: 'father', n: "It's her father she's waiting for.", to: 'father' },
          { re: 'deep', n: "It's hot down there, and very loud.", to: 'deep' },
          { re: 'count', n: 'Count me again tomorrow.', to: 'count' },
          { re: 'gate', n: "Why didn't locking it help?", to: 'gate' },
          { n: 'Prior Aldous has fallen. I have his key.', to: 'key', if: { flag: 'prior', not: 'paid1' } },
          { n: "It's a child who's ringing the bell.", to: 'child', if: { flag: 'corvane', not: 'paid2' } },
          { n: 'I found your soldiers.', to: 'soldiers', if: { flag: 'soldiers', not: 'toldsoldiers' }, fx: { flag: 'toldsoldiers' } },
          {
            n: 'Keep half for seed. I still mean it, after what I saw.',
            to: 'still',
            if: { flag: ['founder', 'kind'], not: 'stillkind' },
            fx: { flag: 'stillkind' },
          },
          { n: 'What needs to be done?', to: 'task', if: { not: 'odile' } },
          { n: 'What is happening here?', to: 'what', if: { not: 'corvane' } },
          { n: 'How is the town?', to: 'town', if: { flag: 'odile' } },
          { n: 'What happened to the monks?', to: 'monks', if: { not: 'corvane' } },
          { n: 'I have gold to spare. What does the town need?', to: 'needs', if: { flag: 'corvane' } },
          { n: 'Goodbye for now.', to: null, later: 1 },
        ],
      },
      gate: {
        t: `The dead knocked on it until the hinges broke. It took them one night. The carpenter was standing right there with his hammer, and they walked past him as if he were a post, up the street to their own front doors. In the morning he hung the gate again, and he asked me not to lock it any more.`,
        o: [{ n: 'So they only wanted to go home.', to: 'a' }],
      },
      count: {
        t: `"I will," says Odile. She takes out her list and makes a small tick beside every name. "That's the best thing I have written all week," she says. "Come back up whenever somebody is hurt. Any stairs that you've found stay open, and a bell that has rung for forty nights can wait until you've slept."`,
        o: [{ n: "I'll come up when I need to.", to: 'a' }],
      },
      deep: {
        t: `"I've been cold since the first snow," says Odile. "But don't tell anybody else that it's warm down there. Some people are so cold that they'd go. And talk to Bastien. He has smelled furnace smoke for weeks, and it isn't his."`,
        o: [{ n: 'Then somebody has lit a fire down there.', to: 'a' }],
      },
      father: {
        t: `Odile looks out towards the abbey. "The dead have knocked at my door for forty nights, and I was afraid every time," she says. "And all that time the girl has been waiting for her father, and he never came. Go back down to her. Nobody should have to wait like that."`,
        o: [{ n: "I'll go to her.", to: 'a' }],
      },
      what: {
        // The party has read the letter, so this is only what was not in it.
        t: [
          {
            if: { flag: 'letter' },
            t: `Then here is what I left out of it. That was forty nights ago, and the dead who knock are our own people. Everybody who is buried near enough to hear that bell gets up and goes home. My uncle did. We buried him nine years ago. And the sound carries further every night. There are other towns out there, and they have graves too.`,
          },
          {
            t: `Here is what I left out of my letter. It began forty nights ago, and the dead who knock are our own people. Everybody who is buried near enough to hear that bell gets up and goes home. My uncle did. We buried him nine years ago. And the sound carries further every night. There are other towns out there, and they have graves too.`,
          },
        ],
        o: [
          { n: 'How can it be stopped?', to: 'task', if: { not: 'odile' } },
          { n: 'Then it has to stop here.', to: 'a', if: { flag: 'odile' } },
        ],
      },
      monks: {
        t: `Abbot Corvane took fifty-two of them down with him on the first night, to look for the ninth bell. Nine came back, and Brother Anselm at the chapel is one. And here is an odd thing. The eight bells in the abbey tower rang every day of my life. They stopped on the night when the ninth began, and nobody has rung them since.`,
        o: [{ n: "I'll ask Brother Anselm about that.", to: 'a' }],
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
            t: `Somebody has to go down and silence it. Prior Aldous has the key to the lower stairs. He died down there and got up again, and he is on the second level. Abbot Corvane is somewhere below him. You'll also find small bells in the rooms, which pass the sound up to us. Strike one three times, and it stops.`,
          },
        ],
        o: [
          { n: "I'll see what I can do.", to: 'pay', if: { not: 'odile' } },
          // An old saved game can have the task already, and be welcomed after it.
          { n: "I'll see what I can do.", to: 'a', if: { flag: 'odile' } },
        ],
      },
      // The one decision of this conversation: what is taken here is missing in the spring, and the town hears of it.
      pay: {
        t: `Thank you. And I won't ask you to do it for nothing. There is gold in the town chest. Everybody in Vessen pays into it, for roofs and grain and bad winters, and this is a bad winter. You get one part for laying Prior Aldous to rest, and the other for Abbot Corvane. It isn't much, but it's all that we have.`,
        o: [
          { n: "That's fair. I'll take it.", to: 'go', if: { not: 'odile' } },
          {
            n: "Keep half of it. You'll need seed in the spring.",
            to: 'kind',
            if: { not: 'odile' },
            fx: { flag: 'kind', fame: 2 },
          },
        ],
      },
      kind: {
        t: [
          {
            if: { depth: 1 },
            t: `She looks at {hero} for a long moment. "You've seen what is down there, and you can still say that," she says. "Say it to me again when it's over."`,
          },
          {
            t: `She looks at {hero} for a long moment. "Say that to me again when you've seen what is down there," she says. "I'd like to hear it from somebody who still means it."`,
          },
        ],
        o: [{ n: "You'll hear it again then.", to: 'go', if: { not: 'odile' } }],
      },
      still: {
        t: `"I was ashamed of the fifth letter," says Odile. "I asked for anybody at all, because I didn't expect anybody good to come. I was wrong." She shakes {hero}'s hand. "I'll tell people who paid for their seed," she says. "They'll want to send you beans."`,
        o: [{ n: 'I like beans.', to: 'a' }],
      },
      // The numbers keep the names that these texts have in saved games. Nobody who has company is told to look for some.
      go: {
        t: [
          {
            k: '0',
            if: { depth: 1, many: 1 },
            t: `Then here are 40 gold pieces more, and three healing potions that Brother Anselm made. You have been down there without them, so I will not tell you what it is like. Stay together, and count each other on the stairs. I shall be counting up here.`,
          },
          {
            k: '0',
            if: { depth: 1 },
            t: `Then here are 40 gold pieces more, and three healing potions that Brother Anselm made. You have been down there without them, so I will not tell you what it is like. If you are short of help, there is always somebody new at the inn. Do not go down alone.`,
          },
          {
            k: '1',
            if: { many: 1 },
            t: `Then here are 40 gold pieces more, and three healing potions that Brother Anselm made. You've been to the inn already, I see. Good. Stay together down there, and look after each other. The abbey gate is at the end of the street, past the chapel.`,
          },
          {
            k: '1',
            t: `Then here are 40 gold pieces more, and three healing potions that Brother Anselm made. Go and see Joss at the inn, and hire some help. Do not go down alone. Nobody who did has come back. When you have a party, the abbey gate is at the end of the street, past the chapel.`,
          },
        ],
        o: [
          {
            n: 'Thank you, Odile.',
            to: null,
            if: { not: 'odile' },
            ok: {
              say: `She hands everything over at once. "Come back and tell me what you find," says Odile. "I would like somebody to come back."`,
              fx: { flag: 'odile', gold: 40, potion: 3 },
            },
          },
        ],
      },
      key: {
        t: [
          {
            if: { flag: 'corvane' },
            t: `Aldous! He taught me to read, and he used to give me crusts of bread for the ducks. I'm glad he's at rest now. Here is the first part of the money.`,
          },
          {
            t: `Aldous! He taught me to read, and he used to give me crusts of bread for the ducks. I'm glad he's at rest now. Here is the first part of the money. The abbot is the next one down. If anybody knows what this is about, he does. Talk to him before you fight him.`,
          },
        ],
        // Whoever told her to keep half is paid half. The rest goes back into the chest for seed, and the last pages tell of it.
        o: [
          { n: "I'll find the abbot.", to: null, if: { flag: 'kind', not: 'corvane' }, ok: KEPT },
          { n: 'Thank you, Odile.', to: null, if: { flag: ['kind', 'corvane'] }, ok: KEPT },
          {
            n: "I'll find the abbot.",
            to: null,
            if: { not: ['corvane', 'kind'] },
            ok: { say: `She counts the coins twice, puts them into a bag, and gives it to {hero}.`, fx: { flag: 'paid1', gold: 80 } },
          },
          {
            n: 'Thank you, Odile.',
            to: null,
            if: { flag: 'corvane', not: 'kind' },
            ok: { say: `She counts the coins twice, puts them into a bag, and gives it to {hero}.`, fx: { flag: 'paid1', gold: 80 } },
          },
        ],
      },
      child: {
        t: `She sits down. "Then the dead weren't haunting us," she says. "They came to tell us that a child was lost, and I had the doors nailed shut." She counts out the money. "Find out what she's called," she says. "When I was nine, I wouldn't have gone with somebody who didn't know my name."`,
        o: [
          {
            n: "I'll find out her name.",
            to: null,
            if: { flag: 'kind', not: 'name' },
            ok: {
              say: `There are two bags. She puts one of them back into the chest, for seed, and gives the other to {hero}. "Be kind to the girl," she says. "I know that you can be."`,
              fx: { flag: 'paid2', gold: 60 },
            },
          },
          {
            n: "I know her name. It's Ysolde Morrow.",
            to: null,
            if: { flag: ['kind', 'name'] },
            ok: {
              say: `"Ysolde," says Odile slowly, to get it right. "Then she'll come with you." There are two bags. She puts one of them back into the chest, for seed, and gives the other to {hero}. "Be kind to her," she says. "I know that you can be."`,
              fx: { flag: 'paid2', gold: 60 },
            },
          },
          {
            n: "I'll find out her name.",
            to: null,
            if: { not: ['name', 'kind'] },
            ok: {
              say: `She gives the bag to {hero}. "Be kind to the girl," she says.`,
              fx: { flag: 'paid2', gold: 120 },
            },
          },
          {
            n: "I know her name. It's Ysolde Morrow.",
            to: null,
            if: { flag: 'name', not: 'kind' },
            ok: {
              say: `"Ysolde," says Odile slowly, to get it right. She gives the bag to {hero}. "Then she'll come with you," she says. "Be kind to her."`,
              fx: { flag: 'paid2', gold: 120 },
            },
          },
        ],
      },
      soldiers: {
        t: `"All four letters? Then the soldiers did come. They came at night and went straight down into the abbey, because I had written that it was urgent." She folds the letters. "For a month I've told everybody that they were cowards," she says. "And they died because they wanted to help us."`,
        o: [
          { n: 'They got further than anybody.', to: 'a', if: { not: 'supper' } },
          {
            n: 'They left a purse, to pay for their supper.',
            to: null,
            if: { flag: 'supper' },
            ok: {
              say: `Odile reads the label on the purse. "They wanted to pay for their supper," she says, "and they never even had any here." She puts the money into the town chest, and writes down who it came from.`,
              fx: { gold: -20, fame: 1 },
            },
          },
          {
            n: 'Say nothing about the purse that they left.',
            to: null,
            if: { flag: 'supper' },
            ok: {
              say: `Nobody mentions the purse. Odile thanks the party for the letters, and puts them away carefully.`,
              fx: { fame: -2 },
            },
          },
        ],
      },
      town: {
        t: [
          {
            if: { flag: 'paid2' },
            t: `I've had the nails taken out of the doors. When they knock now, people open and say "She isn't here. Try further down." And they nod, and go. I don't think I'll ever be frightened of anything again.`,
          },
          {
            if: { flag: 'prior' },
            t: `Two families have come back from the hills. They heard that somebody went in there and walked out again. You've given these people some hope, so please be careful with it.`,
          },
          {
            t: `There are fewer of us every week, and in the middle of winter people have nowhere else to go. I used to count the dead as well. I gave it up, because many of them keep coming back, and I counted them twice.`,
          },
        ],
        o: [
          { n: 'How do people get through the nights?', to: 'night', if: { not: ['prior', 'paid2'] } },
          { n: "I'll be careful with it.", to: 'a', if: { flag: 'prior', not: 'paid2' } },
          { n: "That's good to hear.", to: 'a', if: { flag: 'paid2' } },
        ],
      },
      night: {
        t: `We nail the doors shut, put out the lights, and sit together, so that nobody is alone when the knocking starts. Joss sings, to cover the noise. He's a terrible singer, and I've never been so grateful to anybody. And when the knocking stops, they stand there and wait, as if it were our turn to say something.`,
        o: [{ n: 'Perhaps they want an answer.', to: 'a' }],
      },
      // Something to do with the gold of the last levels. It makes nobody stronger, and AFTER tells what became of it.
      needs: {
        t: [
          {
            if: { flag: ['giftdoors', 'giftgrain', 'giftschool'] },
            t: `Nothing. You have paid for everything that was on my list. Go and buy something nice for yourself, and that's an order from the reeve.`,
          },
          {
            t: `She opens a drawer and takes out a long list. "I wrote this in the first week, and I never thought that we could pay for any of it," she says. "We need doors, grain, and a roof for the school, in that order."`,
          },
        ],
        o: [
          {
            n: 'A sound door for every house: 250 gold.',
            to: null,
            if: { not: 'giftdoors' },
            need: { gold: 250 },
            ok: {
              say: `She signs for the 250 gold and sends for the carpenter. "Oak doors," he says. "With knockers?" Odile thinks about it. "Yes," she says. "With knockers. If the dead want to knock, let them knock."`,
              fx: { gold: -250, flag: 'giftdoors', fame: 2 },
            },
          },
          {
            n: 'Grain until the harvest: 350 gold.',
            to: null,
            if: { not: 'giftgrain' },
            need: { gold: 350 },
            ok: {
              say: `Odile takes the 350 gold, to buy three carts of grain in Carrow. "I'd already made a list of the people who would have to go without," she says. She takes it out of the drawer and throws it into the fire.`,
              fx: { gold: -350, flag: 'giftgrain', fame: 2 },
            },
          },
          {
            n: 'A roof and a stove for the school: 500 gold.',
            to: null,
            if: { not: 'giftschool' },
            need: { gold: 500 },
            ok: {
              say: `"500 gold!" says Odile. "It's so cold in the school that Miss CJ teaches in her hat." She sends a boy across the green with the news. A moment later a shout of joy can be heard from the schoolhouse.`,
              fx: { gold: -500, flag: 'giftschool', fame: 2 },
            },
          },
          { n: 'Let me think about that.', to: 'a' },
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
      `Anything else? Talking is free. It's the only thing here that is.`,
      `He wipes a mug that was already clean. "What else?" he says.`,
      `Go on, I'm listening. The ale won't get any worse.`,
      `Was there something more?`,
    ],
    back: [
      `Shut the door! Oh, it's you. What can I do for you?`,
      `Back again? It must be the company, because I know it isn't the pies.`,
      `He waves a cloth from across the room. "What will it be?" he says.`,
    ],
    liked: [
      `{hero}! Everybody in this room speaks well of you. What will it be?`,
      `He waves a cloth from across the room. "There is {hero}!" he says. "What can I do for you?"`,
    ],
    wary: [`People have told me things about you. What do you want?`, `He does not put down his mug. "What is it?" he says.`],
    nodes: {
      a: {
        t: [
          {
            if: { flag: 'paid2' },
            t: `So it's a little girl who rings the bell. My gran used to talk about her. But Gran talked about a great many things, and so we didn't listen.`,
          },
          {
            re: 'hills',
            k: 'p',
            if: { flag: 'prior', not: 'corvane' },
            t: `Two families came back from the hills this morning. They had heard that somebody went into the abbey and came out alive. The inn is filling up again. If this goes on, I'll have to clean the rooms.`,
          },
          {
            re: 'rooms',
            if: { depth: 1 },
            t: `You're back! I kept a room for you. I haven't cleaned it, though. I wasn't certain you'd need it again.`,
          },
          {
            t: `Come in, and shut the door before the snow gets in! Welcome to the Eighth Bell. I'm Joss Tully. You must be the one with Odile's letter.\nThe people at the tables are for hire, and you can take up to three of them. If you change your mind before you set out, you get your gold back. Once you have your party, go back into town and talk to people. Some of them know about that abbey.`,
          },
        ],
        o: [
          { re: 'hills', n: 'What exactly did they hear?', to: 'hills' },
          { re: 'rooms', n: "I wasn't certain either.", to: 'rooms' },
          { n: 'What did your gran say about the girl?', to: 'her', if: { flag: 'paid2' } },
          { n: 'Did you ever hear of a girl who was lost here?', to: 'her', if: { flag: 'corvane', not: 'paid2' } },
          { n: 'What sort of help should I hire?', to: 'who' },
          { n: 'Who are the people at the tables?', to: 'them', if: { first: 1 } },
          { n: 'A boy called Jem ran home. Is he well?', to: 'jem', if: { flag: 'jem', not: 'jemtold' } },
          { n: 'Does anybody here know about a ninth bell?', to: 'gran', if: { not: 'corvane' } },
          { n: "What if I can't pay for three people?", to: 'poor' },
          { n: "That's all for now. Thank you, Joss.", to: null, later: 1 },
        ],
      },
      rooms: {
        t: `"Well, I'm glad you're here," says Joss. "I'll go up and sweep now. There's one clean sheet left in this house, and I've been saving it for you. Use it before you go down again. Nobody's spells come back without a night's sleep."`,
        o: [{ n: "A night's sleep first, then. Thank you, Joss.", to: 'a' }],
      },
      hills: {
        t: `They heard that there are twelve of you, that you're all seven feet tall, and that one of you breathes fire. I didn't tell them the truth. They'd already paid for two nights. But they told me one thing that I don't like. They can hear the bell up there in the hills now, and a week ago they couldn't.`,
        o: [{ n: "Then I'd better not take too long.", to: 'a' }],
      },
      them: {
        t: `All sorts. Some of them heard that there was money to be made here, and some only stopped for the night and got snowed in. Then they heard that bell. They'd like to do something about it, but nobody wants to go down there alone. So you need them, and they need you.`,
        o: [{ n: 'What sort of help should I hire?', to: 'who' }],
      },
      who: {
        t: `You want somebody strong in front, and a cleric who can heal the rest. If you're one of those yourself, so much the better. After that, take whoever you like. But don't take only thieves. Four of them went down together last month. Three came back with some candlesticks, and the fourth didn't come back at all.`,
        o: [{ n: 'Somebody strong, and somebody who can heal.', to: 'a' }],
      },
      poor: {
        t: `Then hire one person, go down, and come back up when you have some gold. Nobody will think less of you for it. Any stairs that you've found stay open, so you won't have to start from the beginning again. And there will be new faces at these tables. Now have a pie before you go.`,
        o: [{ n: "What's in the pie?", to: 'pie' }],
      },
      pie: {
        t: `He thinks about it for a little too long. "Turnip," he says. "It really is only turnip. You should see your face! Prior Aldous used to eat three of them, and then he put the crusts in his sleeve, for the ducks. If you meet him down there, I hope that he still remembers the ducks."`,
        o: [{ n: "I'll have one, too. And I'll remember the ducks.", to: 'a' }],
      },
      gran: {
        t: `My gran may have known something. Every winter she put a pair of small shoes by the river gate, as her own gran had done. They were for a girl who drowned under the ice before the abbey was built. Nobody knew her name. Gran said that we must never talk about her near the bells. She wouldn't say why.`,
        o: [
          { n: 'Would anybody here know her name?', to: 'girl', if: { not: 'name' } },
          { n: 'She sounds like a wise woman.', to: 'a', if: { flag: 'name' } },
        ],
      },
      her: {
        t: `My gran used to talk about her. She drowned under the ice at the river gate, before there was an abbey. Every winter Gran put a pair of small shoes out there for her, in case she came back with cold feet. I stopped doing it when Gran died. I think I'd better start again.`,
        o: [
          { n: "It isn't too late for that. Who would know her name?", to: 'girl', if: { not: 'name' } },
          { n: "It isn't too late for that.", to: 'a', if: { flag: 'name' } },
        ],
      },
      girl: {
        t: `If it was ever written down, Miss CJ has it, at the schoolhouse. She has read every book in this town. She has even read mine, and that one is only a list of who owes me for ale.`,
        o: [{ n: "I'll ask her.", to: 'a' }],
      },
      jem: {
        t: `He's well. He sleeps in my loft, helps me with the sweeping, and eats like a horse. He says that he'd still be in that coffin if you hadn't come. He found this in the abbey, and he wants you to have it.`,
        o: [
          {
            n: 'Tell him thank you from me.',
            to: null,
            ok: {
              say: `It is a healing potion. Jem has tried to open it with his teeth, but it is still good.`,
              fx: { flag: 'jemtold', potion: 1 },
            },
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
      `Anything more? I can talk and hammer, if you don't mind shouting.`,
      `Well? You didn't come here only for that.`,
    ],
    back: [
      `Mind the sparks. What is it this time?`,
      `He nods, and finishes the stroke before he puts the hammer down. "Yes?" he says.`,
      `You again. Ask, then. I'm only making nails.`,
    ],
    liked: [
      `{hero}. I hear that you deal fairly with people. What do you need?`,
      `He puts down the hammer to say hello, and he does not do that for everybody. "What is it, {hero}?" he says.`,
    ],
    wary: [`What do you want? Be quick.`, `He looks up, and goes on hammering. "Well?" he says.`],
    nodes: {
      a: {
        t: [
          {
            only: 'tobin',
            if: { flag: 'tobin', not: 'tobintold' },
            t: `There's a boy asleep in my coal shed. He walked in at dawn, black with soot, said "Hello, uncle", and fell over. It's my nephew Tobin, and he's alive! I haven't been able to do any work since.`,
            b: `Tobin is still asleep in there. He talks about bellows in his sleep.`,
          },
          {
            re: 'place',
            k: 'f',
            if: { flag: 'founder' },
            t: `The smoke has stopped coming up through the ground. So Halvard Morrow has stopped working at last. He was the best bellfounder there ever was, but I wouldn't have changed places with him for a day.`,
          },
          {
            re: 'metal',
            if: { depth: 5 },
            t: `You smell of furnace smoke, and it isn't from any furnace of mine. Who is working metal down there?`,
            b: `That smoke is still in your coats, and I still want to know. Who is working metal down there?`,
          },
          {
            re: 'crack',
            k: 'p',
            if: { flag: 'prior' },
            t: `I heard you down there. The sound of the small bells carries up to us. There was a crack, and then one of them was silent. I've made things all my life, and I never knew that breaking one could sound so good.`,
          },
          {
            re: 'bones',
            if: { depth: 1 },
            t: `Let me see that edge. What have you been hitting, bones? Yes. I can see that it was bones.`,
          },
          { t: `I'm Bastien Orr, and this is my forge. I'll tell you my prices, and then you can complain about them. Everybody does.` },
        ],
        o: [
          { re: 'place', n: 'He never heard his daughter ringing the bell.', to: 'place' },
          { re: 'metal', n: 'Halvard Morrow, the old bellfounder.', to: 'metal' },
          { re: 'crack', n: 'What did you do when you heard it?', to: 'crack' },
          { re: 'bones', n: 'Bones, mostly. They hit back.', to: 'bones' },
          { n: "He pumped the bellows for a month. He's brave.", to: 'tobin', if: { flag: 'tobin', not: 'tobintold' } },
          { n: 'Could I have a different weapon?', to: 'arms', if: { first: 1 } },
          { n: 'What do you know about the tenth bell?', to: 'tenth', if: { flag: 'corvane', not: 'founder' } },
          { n: 'Do you have anything unusual?', to: 'odd' },
          { n: 'Is something troubling you?', to: 'boy', if: { not: 'tobin' } },
          { n: 'What do you make of the bell?', to: 'bell' },
          { n: 'Goodbye, Bastien.', to: null, later: 1 },
        ],
      },
      bones: {
        t: `"Bones are hard on a blade," says Bastien. He runs his thumb along the edge. "You can't cut what has no flesh on it. You have to break it. Give somebody a mace or a hammer, and hit them with that."`,
        o: [{ n: 'Something heavy, then.', to: 'a' }],
      },
      crack: {
        t: `I stood here and listened. It was so quiet that I could hear my own fire again. I listened until the iron was cold, and it was worth it. And there was a clatter, as if a whole crowd had sat down at once. So when a bell keeps calling them up, don't waste your strength on the bones. Strike the bell, three times.`,
        o: [{ n: 'The bell first, and then the bones.', to: 'a' }],
      },
      metal: {
        t: `Bastien puts his tongs down slowly. "Halvard Morrow died long before my grandfather was born," he says. "So it's a dead man's smoke that comes up through the ground. I've wondered about it for weeks, and I was hoping for a simpler reason."`,
        o: [{ n: 'So was I.', to: 'a' }],
      },
      place: {
        t: `He turns the hammer over in his hands. "He made bells for three hundred years so that she'd hear him," says Bastien, "and all that time she was ringing right behind him. I'm going to stop work early tonight, and go and sit with other people."`,
        o: [{ n: "That's a good idea.", to: 'a' }],
      },
      arms: {
        t: `You're going in there to stop that noise, so this is free. Bring me the weapon you came with, and you can swap it for another one from the wall. So can anybody you've hired. I'll do it once for each of you, and only before you go down for the first time.`,
        o: [{ n: "That's generous.", to: 'a' }],
      },
      odd: {
        t: `Look at the back wall. Some people pay me with things instead of money, and I sell those, so there's always something new. There are some very good old blades among them.`,
        o: [{ n: "I'll have a look.", to: 'a' }],
      },
      bell: {
        t: `It isn't made of bronze. Bronze has a waver in it, and this sound is perfectly even. And whoever is ringing it is weak, or tired, or both. Two short pulls and then a rest. It can't be a monk. Monks are taught to keep time.`,
        o: [
          { n: 'Who would ring like that?', to: 'ring', if: { not: 'corvane' } },
          { n: "It's a little girl. She's lost.", to: 'nine', if: { flag: 'corvane' } },
        ],
      },
      nine: {
        t: `He looks at his hands. "When my sister's boy was small, he got hold of the rope at the market," he says. "He could only pull it twice before he had to stop and breathe. I thought of him on the very first night. Then I told myself not to be a fool, and I went back to bed."`,
        o: [{ n: 'You were no fool, Bastien.', to: 'a' }],
      },
      ring: {
        t: `Do you want to know what it made me think of? When my sister's boy was small he got hold of the rope at the market. He could only pull it twice before he had to stop and breathe. But that's a foolish thing to say about a noise from a grave.`,
        o: [{ n: "Perhaps it isn't so foolish.", to: 'a' }],
      },
      tenth: {
        t: `A bell calls those that it was made for. Halvard Morrow wants to make one that calls everybody. Then everybody will go down there, the living as well. Don't let him pour it. And don't waste your breath shouting at him. No old bellfounder can hear a thing.`,
        o: [{ n: "He's deaf?", to: 'deaf' }],
      },
      deaf: {
        t: `They all are, in the end. My grandfather made bells, and in his last years you had to stamp on the floor to get his attention. If you want to tell Morrow something, show it to him. Or write it down.`,
        o: [{ n: "Then I'll show it to him.", to: 'a' }],
      },
      boy: {
        t: `My nephew Tobin. He's fourteen. He went down on the third night to see how the furnace smoke could come up through solid rock. It was a good question, and I told him so. That's why he went.`,
        o: [{ n: 'How will I know him?', to: 'like' }],
      },
      like: {
        t: `He's as thin as a poker, and there's soot behind his ears that no soap has ever moved. But you'll know him by his questions. If somebody down there wants to know how your boots were made, that's Tobin.`,
        o: [{ n: "I'll look for him.", to: 'a' }],
      },
      tobin: {
        t: `He's a fool, and he's brave, and he's getting the best bed in the house. Leave your things here tonight, and I'll make one of them better. No, put your purse away. I won't take any money from you for this.`,
        o: [
          {
            n: 'Thank you, Bastien.',
            to: null,
            ok: {
              say: `He works until dawn, and he hums while he works. Nobody in Vessen has ever heard him do that.`,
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
      `Was there something else? I'm only counting corks.`,
      `He wipes the counter where nobody has touched it. "Yes?" he says.`,
      `Ask away. Questions are the one thing I don't sell.`,
      `What else would you like to know?`,
    ],
    back: [
      `Welcome back. Buying, selling, or only getting warm?`,
      `He pushes his hat back. "There you are," he says. "What can I do for you?"`,
      `Mind the step, it's icy. What is it today?`,
    ],
    liked: [
      `{hero}! I take a little off the price for you. What can I get you?`,
      `"People here like you, {hero}," says Pell. "So do I. What do you need?"`,
    ],
    wary: [
      `You pay a little more here than other people do. I think you know why.`,
      `He moves the jars further back on the shelf. "What do you want?" he says.`,
    ],
    nodes: {
      a: {
        t: [
          {
            re: 'window',
            if: { flag: 'corvane' },
            t: `One of the dead came into my shop last night. He looked behind the counter, shook his head, and held the door open for the next customer. I put a lamp in the window for them now, so that they can see where they're going.`,
          },
          {
            re: 'shelves',
            if: { depth: 3 },
            t: `You've been down among the bones. I can tell, because you haven't touched anything in here. Everybody touches the things on my shelves, except people who have seen the shelves down there.`,
          },
          {
            re: 'napkin',
            k: 'p',
            if: { flag: 'prior' },
            t: `One of the dead came in last night. He folded a napkin, laid it on the counter, bowed to me and went home. It's a napkin from the abbey. Has something happened to Prior Aldous? He was always so fond of his supper.`,
            b: `I still have that napkin from the abbey here. Has something happened to Prior Aldous?`,
          },
          {
            re: 'feet',
            if: { depth: 1 },
            t: `You came back on your own feet! Forgive me for sounding surprised. Most of the things that I buy from the abbey belonged to people who didn't come back.`,
          },
          {
            t: `Come in, and welcome. I'm Pell. I make the potions myself, and everything else was found in the abbey. Please don't lean on that shelf. I put the jars straight every evening, and every night somebody comes in and moves them.`,
          },
        ],
        o: [
          { re: 'window', n: 'Do they come to the light?', to: 'window' },
          { re: 'shelves', n: "I've seen enough shelves for one day.", to: 'shelves' },
          { re: 'napkin', n: "Prior Aldous has died. He's at rest now.", to: 'napkin' },
          { re: 'feet', n: 'Who sells you their things?', to: 'feet' },
          { n: "Who is the Mrs Pell on the abbot's list?", to: 'mrs', if: { flag: 'list' }, fx: { flag: 'mrspell' } },
          {
            n: 'Your mother is looking for a lost child.',
            to: 'child',
            if: { flag: 'corvane', not: 'childtold' },
            need: { flag: 'mrspell' },
            fx: { flag: 'childtold' },
          },
          { n: 'Tell me about the old lanterns in the abbey.', to: 'lamp', if: { flag: 'lantern', not: 'lanterns' } },
          { n: 'Who moves the jars?', to: 'jars', if: { not: 'mrspell' } },
          { n: 'Where do the potions come from?', to: 'brew' },
          { n: 'Why do you pay only half?', to: 'half' },
          { n: "Where did the gold for Odile's letter come from?", to: 'purse' },
          { n: 'Goodbye, Pell.', to: null, later: 1 },
        ],
      },
      feet: {
        t: `The people who did come back. They put a dead friend's sword on the counter, and they don't argue about the price. I count out the money, and they look at it as if they didn't know what it was. And they all tell me the same thing. They went down one flight of stairs more than they should have.`,
        o: [{ n: "I'll turn round before that.", to: 'a' }],
      },
      napkin: {
        t: `Pell unfolds the napkin and folds it again. "The Prior used to buy honey here for his guests," he says. "That dead man must have been one of them. Now the supper is over, and he came here to say thank you."`,
        o: [{ n: 'So the dead remember who was kind to them.', to: 'a' }],
      },
      shelves: {
        t: `"Brother Anselm says that the monks kept every skull with its face to the wall," says Pell. "And now they all look at the stairs. So either somebody turned them round, or they did it themselves. I lie awake at night and wonder which would be worse."`,
        o: [{ n: 'It looked as if they wanted to go up.', to: 'a' }],
      },
      window: {
        t: `They stop and look at it for a while, and then they go on down the street. Nobody has knocked hard since I put it there. Two of the neighbours have lamps in their windows now as well. I gave them away for nothing, but please don't tell anybody.`,
        o: [{ n: 'Your secret is safe.', to: 'a' }],
      },
      jars: {
        t: `He looks at the shelf. "Somebody comes in after dark, when the bell rings," he says. "She looks behind the counter, and then under it. Then she turns my jars round, and goes. She does no harm. She never did." He counts the same cork twice, and he does not want to say who she is.`,
        o: [{ n: "You don't have to tell me.", to: 'a' }],
      },
      lamp: {
        t: [
          {
            if: { flag: 'pellno' },
            t: `"I've said no," says Pell, and he goes on wrapping a bottle. "Win another fight down there, so that I can see what sort of people I'm dealing with. Then ask me again."`,
            b: `"It's still no," says Pell. "One more fight, and then we can talk about lanterns."`,
          },
          {
            t: `He puts down his cork. "So you've found one," he says. "They've been dark since before I was born. The way to light them is written on the back of Brother Anselm's recipe. I promised him not to tell it to just anybody." He looks at the door. "Why do you want to know?"`,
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
              say: `Pell looks at {who} for a long time. "One drop of potion on the wick," he says quietly, "and then you tell it about home. It'll bring you to the door of the inn. The abbey gate leads back to every lantern that's lit." He picks up his cork again. "I've told you nothing."`,
              fx: { flag: 'lanterns' },
            },
            bad: {
              say: `It does not sound honest to Pell. "That was very nice," he says, and he goes back to his corks. "But no. Win another fight down there, and then ask me again."`,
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
              say: `{who} pretends to look at a jar on the top shelf, and reads the back of the recipe. Put one drop of potion on the wick, and tell it about home. Then the lantern leads to the door of the inn, and the abbey gate leads back to every lantern that is lit.`,
              fx: { flag: 'lanterns', mark: 'peeked', fame: -1 },
            },
            bad: {
              say: `Pell notices it and turns the recipe over. "My mother used to read over my shoulder, too," he says. "Win another fight down there, and then ask me again."`,
              fx: { flag: 'pellno', mark: 'peeked', fame: -1 },
            },
          },
          { n: '"Never mind. It can wait."', to: 'a', if: { not: 'pellno' } },
          { n: "I'll ask again after the next fight.", to: 'a', if: { flag: 'pellno' } },
        ],
      },
      brew: {
        t: `I make them in the back room. The recipe is Brother Anselm's, and I had to promise that I'd never change it. He gives his potions away, and I sell mine. So he's poor, and I'm not. We've agreed not to talk about it.`,
        o: [{ n: 'What is in them?', to: 'root' }],
      },
      root: {
        t: `Honey, willow bark, and a red root that has to be dug up at night. There's one more thing in them, but you'll enjoy them more if I don't tell you what it is. It burns very well, too. I spilled a drop on a cold wick once, and it gave light all night.`,
        o: [{ n: "That's a useful thing to know.", to: 'a' }],
      },
      half: {
        t: `Because sooner or later somebody comes in and says, "That's my grandfather's sword." It has happened twice. I gave the swords back and took no money for them, so I lost what I had paid. Don't tell anybody, or they'll all say that.`,
        o: [{ n: 'Your secret is safe.', to: 'a' }],
      },
      purse: {
        t: `From all of us. Odile came to the door with a purse, and I put in four gold pieces. She didn't say a word. She only stood there in the snow and looked at me, until I put in forty. You've met her. You know that look.`,
        o: [{ n: 'Yes, I know that look.', to: 'a' }],
      },
      mrs: {
        t: `He takes his hat off. "My mother," says Pell. "She lived upstairs. On the third night somebody knocked next door, and she went out in the snow to see who needed help. She was killed. I never knew that anybody had written her name down. And she hasn't stayed in her grave, either."`,
        o: [{ n: "I'm sorry, Pell. What was she like?", to: 'nag' }],
      },
      nag: {
        t: `She wanted me to get married, and she wanted me to be a success. Most of all she wanted me to be a cleric. "Brother Anselm makes potions, and people kneel to him," she used to say. "You make potions, and people ask you for change." I heard that every day for twenty years. It is very quiet in here now.`,
        o: [{ n: 'And what does she do when she comes home?', to: 'home' }],
      },
      home: {
        t: [
          {
            k: 'c',
            if: { flag: 'childtold' },
            t: `She takes the lamp that I leave out for her, and looks behind the counter, and then under it. Afterwards she turns every jar until the label faces the front, and she looks at my hand, to see whether there's a ring on it yet. I tell her that there's no child here tonight. She nods, and I say good night.`,
          },
          {
            t: `She looks behind the counter, and then under it. She turns every jar until the label faces the front, which I always forget. Then she looks at my hand, to see whether there's a ring on it yet, and she shakes her head. At first I shouted. Now I say good night. I wish I knew what she has lost.`,
          },
        ],
        o: [
          { n: "She's looking for a lost child.", to: 'child', if: { flag: 'corvane', not: 'childtold' }, fx: { flag: 'childtold' } },
          { n: 'Keep saying good night to her.', to: 'a', if: { not: 'corvane' } },
          { n: 'Keep saying good night to her.', to: 'a', if: { flag: ['corvane', 'childtold'] } },
        ],
      },
      child: {
        t: `He sits down on a crate. "Of course she is," says Pell. "She always went out to help other people, and being dead hasn't stopped her." After a while he gets up and fills a lamp. "I'll leave this out for her tonight," he says, "so that she can see better when she's searching."`,
        o: [{ n: "She'd be proud of you.", to: 'proud' }],
      },
      proud: {
        t: `"She'd say that a cleric would have thought of it sooner," says Pell. But he sets the lamp down where she will find it, and he turns the jars to the front himself.`,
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
      `Ask whatever you like. It's a relief to talk to somebody who answers.`,
      `What else can I tell you?`,
    ],
    back: [
      `Come in, come in. What can I do for you?`,
      `He moves a cat off the bench to make room. "Sit, please," he says. "What is it?"`,
      `Peace be with you. Is there something you need?`,
    ],
    liked: [
      `Come in, {hero}. I've heard how good you were to people, and I thank you for it.`,
      `"{hero}!" says Brother Anselm. "I remembered you in my prayers this morning. What can I do for you?"`,
    ],
    wary: [`Come in. The chapel turns nobody away.`, `I've heard what you did down there, and I'm sorry for it. What do you need?`],
    nodes: {
      a: {
        t: [
          {
            only: 'isaude',
            if: { flag: 'isaude', not: 'isaudetold' },
            t: `Sister Isaude is in my infirmary! She's folding all my bandages again, because I do it badly. I told everybody that she was dead. She says that a party of strangers found her.`,
            b: `Listen to that! Sister Isaude is counting my bandages now. How did she ever live through it?`,
          },
          {
            only: 'eight',
            if: { flag: 'clappers', not: 'clapperstold' },
            t: `Something came up on the kitchen hoist last night, wrapped in an altar cloth. It's eight iron bell tongues. Would somebody please tell me what is going on?`,
            b: `Those eight bell tongues are still lying on my kitchen table. Whose are they?`,
          },
          {
            re: 'bowl',
            k: 'p',
            if: { flag: 'prior', not: 'corvane' },
            t: `You've met the Prior. I can see it in your face. He was a hungry boy, and he grew into a kind man, and he always saved his crusts for the ducks. I've put out a bowl of soup for him tonight, to remember him.`,
          },
          {
            re: 'arms',
            if: { depth: 1 },
            t: `Let me look at you. Two arms, two legs, and nobody had to carry you in here. That doesn't happen often.`,
          },
          {
            t: `Peace be with you. I'm Brother Anselm. Sit down if you're bleeding. I have eleven bandages left, and a great deal of vinegar.`,
          },
        ],
        o: [
          { re: 'bowl', n: 'Did you grow up together?', to: 'bowl' },
          { re: 'arms', n: 'I look for wounds after every fight.', to: 'arms' },
          { n: 'Sister Isaude held out for thirty-six days.', to: 'isaude', if: { flag: 'isaude', not: 'isaudetold' } },
          { n: 'They belong to the eight bells in the tower.', to: 'eight', if: { flag: 'clappers', not: 'clapperstold' } },
          { n: 'Did you go down there with the abbot?', to: 'down', if: { not: 'isaude' } },
          { n: 'What sort of man is the abbot?', to: 'abbot', if: { not: 'corvane' } },
          {
            n: 'The choir school children are at rest in their beds.',
            to: 'small',
            if: { flag: 'beds', not: 'bedstold' },
            fx: { flag: 'bedstold' },
          },
          { n: 'The abbot is at rest now.', to: 'rest', if: { flag: 'corvane', not: 'resttold' }, fx: { flag: 'resttold' } },
          { n: 'Peace be with you, brother.', to: null, later: 1 },
        ],
      },
      arms: {
        t: `"Good. Do that every time," says Brother Anselm. "People don't always notice how badly they're hurt. So look before you go on, and come back here if there's any blood."`,
        o: [{ n: "I'll do that. Thank you.", to: 'a' }],
      },
      bowl: {
        t: `We came to the abbey in the same winter, two boys with one blanket. He gave me the larger half of it. Then he talked about dinner all night, and I told him to be quiet. I'm sorry for that now.`,
        o: [{ n: 'It was kind of you to put out the bowl.', to: 'a' }],
      },
      down: {
        t: `I did, and on the third night I ran away. Nine of us got out, because Sister Isaude stood on the Ossuary stairs with a lamp and a mace and held the dead back. I never went back for her. I've thought of many excuses, and I'm ashamed of every one.`,
        o: [{ n: "I'll look for her.", to: 'look' }],
      },
      look: {
        t: `If she's still there, she'll be on the third level, where the cells are. She'll be angry with me. Please tell her that I kept the lamp lit for her.`,
        o: [{ n: "I'll tell her. What did you see down there?", to: 'saw', fx: { flag: 'lamp' } }],
      },
      saw: {
        t: `I saw our own dead brothers walking about. They opened cupboards and chests, and they looked behind the altar and under the benches. They must have been searching for something. I still wonder what it was.`,
        o: [
          { n: "It's a strange thing for the dead to do.", to: 'a', if: { not: 'corvane' } },
          { n: "A child. They're still looking for her.", to: 'lost', if: { flag: 'corvane' } },
        ],
      },
      lost: {
        t: `He stops rolling his bandage. "Under the benches," he says. "Of course. That's where a child would hide." He is quiet for a while. "They were our own brothers, and I took them for thieves. I must ask them to forgive me."`,
        o: [{ n: "They'll forgive you.", to: 'a' }],
      },
      abbot: {
        t: `He isn't a wicked man, whatever you may find down there. Last winter a fever killed thirty-one children of our choir school, and he sat with every one of them. In the spring he began to read the oldest books in the library. I thought it was doing him good.`,
        o: [{ n: 'What was in those books?', to: 'books' }],
      },
      books: {
        t: `I only looked once. It said that there was a bell under the abbey which the dead can hear. The next evening he sent all the bell-ringers to bed early, with a cup of wine each. He said that they deserved a rest. That was forty nights ago.`,
        o: [{ n: "That's the night when the eight bells stopped.", to: 'a' }],
      },
      isaude: {
        t: `He takes a small bundle from under his pillow. "This was meant for her grave," he says. "But I had nobody to bury, so I kept it. She says that I should give it to somebody who is going back down." "I can hear you," says Sister Isaude from the next room.`,
        o: [
          {
            n: "I'm glad she's home.",
            to: null,
            ok: { say: `The bundle is heavy, and what is in it has been kept very clean.`, fx: { flag: 'isaudetold', find: 1 } },
          },
        ],
      },
      eight: {
        t: `Then it was the abbot who silenced them. I can hang the tongues again. The eight bells would drown out the ninth, as they always did, and the dead would lie down. But whoever is ringing it would go on, and nobody would ever hear. I'll wait until you send me word from below.`,
        o: [
          {
            n: 'Wait until you hear from me.',
            to: null,
            ok: { say: `He says a blessing over everybody, and then he gets his tools ready.`, fx: { flag: 'clapperstold', blessed: 1 } },
          },
        ],
      },
      small: {
        t: [
          {
            if: { flag: 'corvane' },
            t: `He sits down beside the cat. "All thirty-one?" he asks. "In their own beds?" He cannot speak for a while. "The abbot searched every grave in the valley for them," says Brother Anselm. "And I never thought of looking in their beds either."`,
          },
          {
            t: `He sits down beside the cat. "All thirty-one?" he asks. "In their own beds?" He cannot speak for a while. "Then somebody must tell Abbot Corvane," he says. "He sat with every one of them when they were dying. If he still listens to anything, he'll listen to that."`,
          },
        ],
        o: [
          { n: "I'll tell him.", to: 'a', if: { not: 'corvane' } },
          { n: "Nobody thought of it. They're asleep now.", to: 'a', if: { flag: 'corvane' } },
        ],
      },
      rest: {
        t: `Thank you for telling me. I had a sermon about forgiveness ready, in case he came home. Now nobody will hear it except the cat.`,
        o: [{ n: "I'm sorry, brother.", to: 'a' }],
      },
    },
  },

  perpetua: {
    n: 'Miss CJ',
    role: 'Schoolmistress',
    who: 'perpetua',
    start: 'a',
    again: [
      `Next question. Don't be shy. I was a teacher for fifty years, and I've heard every question.`,
      `Yes? You look as if you want to ask something.`,
      `She keeps one finger on her page. "And what else?" she says.`,
      `Is that all? There's no shame in asking twice.`,
    ],
    back: [
      `Ah, my grown-up class. What is it today?`,
      `She puts a ribbon in her book and closes it. "Well?" she says. "What would you like to know?"`,
      `Wipe your feet, please. Now, what is the question?`,
    ],
    liked: [
      `Come in, {hero}. I've heard good things about you, and I believe them.`,
      `She puts a ribbon in her book to keep her place. "What can I do for you, {hero}?" she says.`,
    ],
    wary: [`Yes? Please be brief.`, `She closes her book. "What is it?" she says.`],
    nodes: {
      a: {
        t: [
          // The shoe can be read long before anybody knows who is ringing the bell. Until then nobody may speak as if the girl could be met.
          {
            re: 'father',
            if: { flag: 'written', not: 'corvane' },
            t: `She has a name in the burial book now, and not only a number. I keep wondering what became of her father. If you find any of Halvard Morrow's papers down there, I'd like to hear about them.`,
          },
          {
            re: 'use',
            if: { flag: 'written' },
            t: `Her name is in the book now. Go down and tell it to her, before she has to wait another night.`,
          },
          {
            only: 'write',
            if: { flag: 'name' },
            t: `You've found something. I taught children for fifty years, and I know when somebody has the answer. What was she called?`,
            b: `I'm still waiting for that answer. What was she called?`,
          },
          {
            if: { flag: 'corvane' },
            t: `So it's a lost child. Then the dead aren't monsters. They knocked because they wanted to tell us something, and they knocked harder because nobody listened.`,
          },
          {
            re: 'step',
            if: { depth: 1 },
            t: `You're back, and you still have all your fingers. If you've found any papers, I'll read them to you. If you've found any bones, please leave them outside.`,
          },
          {
            t: `Come in out of the cold, and mind the globe. Half of the countries on it are in the wrong place, but it's the only one we have. I'm Miss CJ. I taught this whole town to read, so if you find anything written down in that abbey, I'm the person to ask.`,
          },
        ],
        o: [
          { n: 'What heals as fast as I can hurt it?', to: 'troll', if: { depth: 3 } },
          { re: 'father', n: 'What do the old books say about him?', to: 'father' },
          { re: 'use', n: "I'm going down to her now.", to: 'use' },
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
          { n: 'What do the dead want?', to: 'want', if: { not: 'corvane' } },
          { n: "She's Halvard Morrow's child. How can I learn her name?", to: 'how', if: { flag: 'corvane', not: 'name' } },
          {
            n: 'Pay 30 gold for a lesson: one more cast of every spell.',
            need: { gold: 30 },
            if: { cls: 'mage', not: 'lesson' },
            ok: {
              say: `She wipes the blackboard and makes everybody say the hard words again, slowly, until nobody mumbles. It takes an hour. Every spell can be cast one more time in the next fight.`,
              fx: { gold: -30, casts: 1, flag: 'lesson' },
            },
          },
          { n: 'Goodbye, Miss CJ.', to: null, later: 1 },
        ],
      },
      troll: {
        t: `"That'll be a troll," says Miss CJ. "Their wounds close almost as fast as you can make them, and the oldest of them are the worst. Only fire or acid stops it. A mage can see to that. If you have none, throw burning oil at it. Pell sells it in his shop."`,
        o: [{ n: "Thanks. I'll pick up a few flasks from Pell.", to: 'flasks' }],
      },
      flasks: {
        t: `"Buy more than one," says Miss CJ. "Somebody always misses. And give them to whoever throws best: a thief, a ranger or a mage." She taps her desk. "And don't stop when the troll falls back. As soon as the fire is out, its wounds start to close again."`,
        o: [{ n: 'Does acid work too?', to: 'acid' }],
      },
      acid: {
        t: `"Just as well as fire," says Miss CJ. "But acid is a mage's spell, and you can't buy it in a bottle. If nobody with you knows that spell, take oil."`,
        o: [{ n: 'Fire or acid, and no stopping.', to: 'a' }],
      },
      step: {
        t: `"I'm glad to hear it," says Miss CJ. "The last party left a jawbone on my step. In the morning it was gone. I hope that its owner came to fetch it."`,
        o: [{ n: "I won't leave any bones on your step.", to: 'a' }],
      },
      use: {
        t: `"Then go slowly when you get there," says Miss CJ. "Children who have waited for a long time don't like to be hurried. And stand where she can see you. I learned that in my first week, and nobody had told me."`,
        o: [{ n: 'Slowly, and where she can see me.', to: 'a' }],
      },
      father: {
        t: `They say that he cast the finest bells in the valley, and that his wife was called Agnes. After the winter when the girl died there isn't one line about him: no grave, no debts, and no new master at the foundry. Somebody must have stopped writing about him on purpose.`,
        o: [{ n: "I'll look for his papers.", to: 'a' }],
      },
      rec: {
        t: `There was a bell foundry on that hill before there was an abbey, and it was the best in the valley. One winter a girl went through the ice at the river gate. The clerk did not trouble to ask who she was. He wrote, "Girl, about nine. Number 41." A year later the abbey was built, in a great hurry.`,
        o: [
          { n: 'Whose child was she?', to: 'whose', if: { not: 'corvane' } },
          { n: "She was Halvard Morrow's. How do I find her name?", to: 'how', if: { flag: 'corvane', not: 'name' } },
          { n: "I'll keep my eyes open.", to: 'a', if: { flag: ['corvane', 'name'] } },
        ],
      },
      whose: {
        t: `I don't know, and it has annoyed me for fifty years. A child isn't a number. If you find anything of hers down there, or any of the old bellfounder's papers, bring me word. I have the old christening book, but it's no use without a letter or two to begin from.`,
        o: [
          {
            n: 'I have this shoe. There are letters in it.',
            to: 'letters',
            if: { flag: 'shoe', not: ['name', 'corvane', 'letters'] },
            fx: { flag: 'letters' },
          },
          { n: "I'll bring you what I find.", to: 'a', if: { not: 'shoe' } },
          { n: "I'll bring you what I find.", to: 'a', if: { flag: ['shoe', 'letters'] } },
        ],
      },
      // Two letters are not enough until the abbot has said whose child she is.
      letters: {
        t: `She runs one finger down the christening book. "Y and M," she says. "Five girls had those letters. There was a baker's, a smith's, two shepherds' and a bellfounder's." She closes the book. "I could guess. But I won't write a guess in a burial book. Find out whose child she was, and I'll do the rest."`,
        o: [{ n: "I'll find out whose child she was.", to: 'a' }],
      },
      loud: {
        t: `Somebody who wanted to hear something else. One bell is enough to tell the time, and this town had eight. When my grandfather was dying, my mother put a very loud clock outside his door. Years later I understood why. It was there so that we wouldn't hear him.`,
        o: [{ n: 'So the eight bells covered a sound.', to: 'a' }],
      },
      want: {
        t: `That's the right question, and nobody has asked me before. The dead come to the door and look past you, into the room. They seem to be waiting for an answer. They only become angry when nobody gives them one. If I knew what they were asking, my dear, I'd go outside and tell them.`,
        o: [{ n: "Then I'll find out what they're asking.", to: 'a' }],
      },
      how: {
        t: `Morrow must have written it somewhere. Look for his daybook on the fifth level, where he cast his bells. Look for anything of hers as well. A shoe, a toy, a spoon. Mothers mark things. Bring me a letter or two, and I'll do the rest.`,
        o: [
          { n: 'I have this shoe. There are letters in it.', to: 'shoe', if: { flag: 'shoe', not: 'name' }, fx: { flag: 'name' } },
          { n: "I'll look for it.", to: 'a', if: { not: 'shoe' } },
        ],
      },
      shoe: {
        t: `Y and M! Give me the christening book. "Ysolde, daughter of Halvard Morrow, bellfounder, and of Agnes, who died at her birth." And here is the burial book, nine years later. "Girl, about nine, drowned at the river gate. Number 41." So he lost both of them, and nobody even asked who she was.`,
        o: [{ n: 'Then write her name in the burial book.', to: 'write' }],
      },
      write: {
        t: [
          {
            if: { not: 'corvane' },
            t: `She opens the burial book, strikes out a number that is three hundred years old, and writes the name above it. "There," she says. "Remember it when you go back down. Her father made bells on that hill, and now a bell keeps us all awake. I don't think that's chance."`,
          },
          {
            t: `She opens the burial book, strikes out a number that is three hundred years old, and writes the name above it. "There," she says. "Tell it to the girl. She'll have been taught not to go with strangers. But if you know her name, she'll trust you."`,
          },
        ],
        o: [
          {
            n: "I'll tell her.",
            to: null,
            if: { flag: 'corvane' },
            ok: { say: `She blots the page. "And do up her coat, if she has one," says Miss CJ.`, fx: { flag: 'written', casts: 1 } },
          },
          {
            n: "I'll remember it.",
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
      `Ask, if you want to. The dead won't get up for another hour or two.`,
      `What more do you want to know?`,
    ],
    back: [
      `Oh, it's you. I listened to the footsteps first, to hear whether they were living ones.`,
      `She pushes the spade into the ground and wipes her hands. "Yes?" she says.`,
      `Mind the edge there. What is it?`,
    ],
    liked: [
      `It's you, {hero}. I'm glad. You've been good to people, both the living and the dead.`,
      `She leans on her spade and smiles. "What is it, {hero}?" she says.`,
    ],
    wary: [`I've heard about you. Say what you want.`, `She does not put down her spade. "What?" she says.`],
    nodes: {
      a: {
        t: [
          {
            re: 'row',
            if: { flag: 'ringback', not: 'paid2' },
            t: `I've dug a new row of graves on the east side, where the sun comes in. I hope nobody will need it for a long time.`,
          },
          {
            re: 'spade',
            if: { flag: 'ringback' },
            t: `They told me about the little girl. So that's what my Tam was doing. He wasn't digging graves at all. The others knocked on doors to find her, and he took his spade and looked for her in the ground.`,
          },
          {
            only: 'ring',
            if: { flag: 'tam' },
            t: `You have something in your hand, and you won't look at me. Show me what it is.`,
            b: `Open your hand, please. I'd rather know.`,
          },
          { re: 'yet', if: { flag: 'edda', depth: 1 }, t: `You haven't found him yet. It's all right, you don't need to say it.` },
          {
            t: `I'm Edda Harrow, and I dig the graves in this churchyard. Lately I dig them again and again. The dead climb out at night and walk home, and in the morning we carry them back. I've filled in the same row four times now.`,
          },
        ],
        o: [
          { re: 'row', n: 'I hope it stays empty.', to: 'row' },
          { re: 'spade', n: 'He looked harder than anybody.', to: 'spade' },
          { re: 'yet', n: "I'm still looking for him.", to: 'yet' },
          { n: 'Give her the ring.', to: 'ring', if: { flag: 'tam', not: 'ringback' } },
          { n: 'Is somebody of yours down there?', to: 'tam', if: { not: 'tam' } },
          { n: 'What do the dead do when they come up?', to: 'dead' },
          { n: "I'll let you work.", to: null, later: 1 },
        ],
      },
      yet: {
        t: `She nods. "Listen for a spade," she says. "He always sighed when he had finished a grave, and for twenty-six years I teased him about it. If you hear somebody digging and sighing, that's him."`,
        o: [{ n: "I'll listen for it.", to: 'a' }],
      },
      spade: {
        t: `"He'll have searched in rows, from one corner to the other," says Edda. "My Tam did everything properly." She wipes her nose on her glove. "When you see that child, tell her that he was looking for her."`,
        o: [{ n: "I'll tell her.", to: 'a' }],
      },
      row: {
        t: `"So do I," says Edda. "But I've dug it straight, as Tam would have wanted it." She looks along the row, and moves one stone a little.`,
        o: [{ n: "It's a very straight row.", to: 'a' }],
      },
      tam: {
        t: `My husband, Tam. We dug the graves here together for twenty-six years. His heart gave out in the spring, and the monks put him in the Undercroft, as a kindness to me. All the others got up and came home. I left the door open, and he never came. He'll be on the first level, if he's anywhere.`,
        o: [{ n: "I'll look for him.", to: 'ask', fx: { flag: 'edda' } }],
      },
      ask: {
        t: `He wears a wedding ring. I'd like it back. And if he's still on his feet, please tell him that Edda says to come in now, it's late. He never would listen to anybody else.`,
        o: [{ n: "I'll tell him.", to: null }],
      },
      dead: {
        t: [
          {
            k: 'c',
            if: { flag: 'paid2' },
            t: `They still go home first, and then they come back here and look about. But I know what they're looking for now. So I hold the lantern while they sweep the snow off the pond, and I move the wheelbarrow out of the way for them.`,
          },
          {
            t: `They go home first. If nobody helps them there, they come back here and look about. They sweep the snow off the pond and look down through the ice. They move my wheelbarrow and look behind it. I've shouted at them for it. I wouldn't mind so much if they put it back.`,
          },
        ],
        o: [
          { n: 'What are they looking for?', to: 'look', if: { not: 'corvane' } },
          { n: "They're looking for a lost child.", to: 'lost', if: { flag: 'corvane', not: 'paid2' } },
          { n: "They'll be glad of the light.", to: 'a', if: { flag: 'paid2' } },
        ],
      },
      lost: {
        t: `She lets go of the spade. "So that's why they look under the ice and behind my wheelbarrow," says Edda. "And I shouted at them for it." She tips the wheelbarrow on its side, so that they can see at once that there is no child behind it.`,
        o: [{ n: "You couldn't have known.", to: 'a' }],
      },
      look: {
        t: `Something small, I think. They always look low down, under things and behind them, where no grown man would ever fit.`,
        o: [{ n: "Something small. I'll keep my eyes open.", to: 'a' }],
      },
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
          { n: 'Yes. He stopped when he heard your name.', to: 'yes', if: { flag: 'called', not: 'ringtaken' } },
          { n: 'Yes. The row was perfectly straight.', to: 'yes', if: { not: ['called', 'ringtaken'] } },
          { n: 'Yes. The row was perfectly straight.', to: 'how', if: { flag: 'ringtaken' } },
        ],
      },
      how: {
        t: `She nods, and closes her hand around the ring. "He never took it off, not even to dig," she says. "How did you get it from him?"`,
        o: [
          { n: "I took it off his hand. He didn't give it to me.", to: 'truth' },
          { n: 'He gave it to me, to bring to you.', to: 'lie' },
        ],
      },
      truth: {
        t: `She is quiet for a while. "Thank you for telling me," says Edda. "I'd rather know it than wonder." She fetches something heavy from her shed, wrapped in a sack. "We dug this up years ago, and nobody ever asked for it. You did bring his ring home, so you can have it."`,
        o: [
          {
            n: "I'm sorry, Edda.",
            to: null,
            ok: {
              say: `Edda puts the ring on, beside her own. It is too big for her, so she holds that hand closed. "He's lying down now, and that's what matters," she says.`,
              fx: { flag: 'ringback', find: 1, fame: 1 },
            },
          },
        ],
      },
      lie: {
        t: `"Did he?" says Edda. "That isn't like him. But I'm glad." She wipes her eyes. Then she fetches something heavy from her shed, wrapped in a sack. "We dug this up years ago, and nobody ever asked for it. Take it, because you were good to him."`,
        o: [
          {
            n: 'Goodbye, Edda.',
            to: null,
            ok: {
              say: `Edda puts the ring on, beside her own, and goes back to work. She believes the lie. Not everybody in the party can look at her.`,
              fx: { flag: 'ringback', find: 1, fame: -1 },
            },
          },
        ],
      },
      yes: {
        t: `She laughs, and then she has to press the back of her hand to her mouth. "Of course he was," she says. "Twenty-six years, and I never once saw him leave a job until the morning." She fetches something heavy from her shed, wrapped in a sack. "We dug this up years ago, and nobody ever asked for it. You need it more than I do."`,
        o: [
          {
            n: 'Goodbye, Edda.',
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
          { n: 'A man called Tam has been digging for you.', to: 'tam', if: { flag: 'ringback' } },
          { n: "Wait here. I'll come back.", to: null, later: 1, fx: { flag: 'met' } },
        ],
      },
      why: {
        t: `"Papa taught me," she says. "If you are lost, find a bell and ring it, two and a rest, and stay where you are. Then he comes. He promised." She looks at her hands. "So I have stayed here all the time. Lots of other people came, but none of them was him."`,
        o: [{ n: 'He could not hear it. He was deaf.', to: 'deaf' }],
      },
      deaf: {
        t: `She thinks about it. "He did always say 'what?'," she says. Then she adds quietly, "I thought that he was angry with me, and did not want to come. I was not allowed to go on the ice."`,
        o: [{ n: "He wasn't angry. He made bells, for you to hear.", to: 'a' }],
      },
      tam: {
        t: `"Did he look in the corners?" she asks. She is told that he began in one corner, and went on from there in rows. She nods. "That is the right way," she says. "Most people only look in the middle." She pulls the rope twice, and rests, and seems to stand a little straighter.`,
        o: [{ n: 'He looked for you properly.', to: 'a' }],
      },
      ask: {
        t: `She takes half a step back. "I am not supposed to tell that to strangers," she says. "And I must not go anywhere with somebody who does not know it. If you were from my father, you would know." It must have been her father who taught her that rule.`,
        o: [{ n: "Then I'll find it out.", to: 'hint' }],
      },
      hint: {
        t: `The name must be written down somewhere. Halvard Morrow worked on the floor above, and he kept a daybook. In Vessen, Miss CJ has the old christening book, and one small thing of the girl's would be enough for her to begin from.`,
        o: [{ n: 'Go back to the girl.', to: 'a' }],
      },
      end: {
        t: `The rope sways. In the abbey and in every street of Vessen, the dead stand still and listen. What is done here cannot be undone, and it decides how the story ends.`,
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
            t: `She stares. Then somebody behind the party says her name too. It is Halvard Morrow. He has crawled the whole way from the furnace, and he is holding out his hand. "Two and a rest," he says. "I felt it in the floor. I am sorry, my love. I am so late."`,
          },
          {
            t: `She stares. Nobody has called her by her name for three hundred years. "That is me," she says. Slowly she lets go of the rope. Then she puts a small, cold hand in {hero}'s. "Is it far?" she asks.`,
          },
        ],
        o: [
          { n: 'It is not far now.', to: null, if: { not: 'knew' }, fx: { flag: 'end_home' } },
          { n: 'Let the two of them go home.', to: null, if: { flag: 'knew' }, fx: { flag: 'end_home' } },
          { n: 'Ask her to wait a little longer.', to: 'a' },
        ],
      },
      eight: {
        t: `The message goes up on the kitchen hoist. The eight bells will ring over Vessen again every night, and nobody will hear the ninth. The dead will lie down. But the girl will go on ringing and waiting, and nobody will ever come for her. "Is that my father?" she asks, when the hoist creaks.`,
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
        t: `She does not want to give it up, but {hero} takes it. The rope is warm. All the dead from here to the sea turn this way and wait. They obey whoever holds this rope, and they will do anything that they are told to do.`,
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
          t: `A long table is laid for fifty-two people, and all the plates are empty. Prior Aldous sits at the head of it with a napkin in his collar. "Supper is at the eighth bell," he says. "But it doesn't ring any more, so I never know whether I've eaten. I'm always hungry."`,
          o: [
            { n: 'I need the key to the Ossuary stairs.', to: 'key' },
            { n: 'Your mother called you Wat.', to: 'wat', need: { flag: 'wat' } },
            { n: 'Fight.', to: null },
          ],
        },
        key: {
          t: `"Father Abbot gave it to me," he says, and he touches the cord around his neck. "Nobody is to follow him. He'll send for me when he's found the children. I let some soldiers through, but they wouldn't stay for supper." He looks at the party as if they were food. "Do sit down," he says.`,
          o: [{ n: 'Why did the eight bells stop?', to: 'why' }],
        },
        why: {
          t: `"He told me not to say." He licks his fingers, although there is nothing on them. "When the eight bells stopped, it was quiet. Then I heard the other one, and I've been so hungry ever since." He gets up, and he means to eat the party. "I'll say grace first," says the Prior.`,
          o: [{ n: 'Fight.', to: null }],
        },
        wat: {
          t: `For a moment his face changes, and he is himself again: a carter's son, a long way from home. "She made a very good pie," he whispers. "Please be quick. There's something in me that wants to eat you, and I can't hold it back for long." The next fight begins with Bless.`,
          o: [
            {
              n: "I'll be quick.",
              to: null,
              ok: { say: `He shuts his eyes. When he opens them again, he is only hungry.`, fx: { blessed: 1 } },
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
          t: `Prior Aldous lies where he fell. He is dying, and this time he will not get up again. He is not hungry any more. "I took the tongues out of the eight bells," he whispers. "Father Abbot told me to, so that he could hear the other one. I thought he was only grieving."`,
          o: [{ n: 'Take the key to the Ossuary.', to: 'b' }],
        },
        b: {
          t: `He lets go of the key, and then he is dead. So the ninth bell did not begin forty nights ago. Before that, the eight bells had always covered it. Somebody has been ringing it for a very long time. The abbot will know more. He is in the Ossuary, on the fourth level.`,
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
          t: `The old man finishes his prayer before he turns round. He is tired and polite, and he is not mad. "Thirty-one children died," he says. "The youngest was four. I told their mothers that it was the will of heaven. Then I read about a bell that the dead can hear, and I wanted to call them back."`,
          o: [
            { n: "The children did come. I've seen them.", to: 'beds', need: { flag: 'beds' } },
            { n: 'Your bells are killing the living.', to: 'cost' },
            { n: 'Fight.', to: null },
          ],
        },
        cost: {
          t: `"I know. I write down everybody who dies." He shows the party a long list, in beautiful writing. "I hung the small bells so that the sound would reach every grave. I thought that if it was only loud enough, one of my children would come to me."`,
          o: [
            { n: "The children did come. I've seen them.", to: 'beds', if: { flag: 'beds' } },
            { n: 'Then stop ringing them, and come home.', to: 'stop', if: { not: 'beds' } },
          ],
        },
        stop: {
          t: `"If I stop now, they'll all have died for nothing," says the abbot. "You must see that. I'm sorry, but I can't let you go back up." He adds the party to the bottom of his list of the dead.`,
          o: [{ n: 'Fight.', to: null }],
        },
        beds: {
          t: `"They went home," {hero} tells the abbot. "They were in their own beds, waiting for somebody to say good night." The abbot cannot speak. Behind him his followers look at one another. He had searched every grave in the valley, but he had never looked in the children's beds.`,
          o: [{ n: "It's not too late to stop.", to: 'late' }],
        },
        late: {
          t: `"It's too late," he says gently. "I've done this for forty nights, and people have died because of it. If I stop, I'll have to think about that." His hand shakes as he raises the staff. The next fight begins with Bless, and every spell can be cast one more time.`,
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
          t: `The small bells stop, one after another, but the great one goes on: two short strokes, and a rest. Abbot Corvane is dying. "You thought it was me," he says. "I only silenced the eight bells, so that I could hear the ninth. Listen to how weakly it's rung. Those are very small hands."`,
          o: [{ n: "Who's ringing it?", to: 'b' }],
        },
        b: {
          t: `"A child. She's lost, and she's ringing for somebody to come. The dead heard her, and they got up to help. They went from door to door to ask whether anybody had seen her. They were never coming home. They were out looking for her, and I didn't understand it."`,
          o: [{ n: 'Whose child is she?', to: 'c' }],
        },
        c: {
          t: `"Halvard Morrow's. He's below, on the sixth level, and he's casting a tenth bell. It'll call the living as well as the dead. Stop him. Then go to the girl. But find out what she's called first. She won't go with a stranger. I should have asked her," he says, and then he is dead.`,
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
          t: `Halvard Morrow is much too tall. Whenever a part of his body wore out, he made himself a new one of bronze. He stands with his back to the door, and he does not notice the great bell that is ringing right beside him. Then he sees the shadows of the party. "NOT FINISHED," he says, far too loudly.`,
          o: [
            { n: 'Shout at him to stop.', to: 'shout' },
            { n: 'Hold up the little shoe.', to: 'shoe', need: { flag: 'shoe' } },
            { n: 'Write "Ysolde" on his slate, and show it to him.', to: 'slate', need: { flag: 'name' } },
            { n: 'Fight.', to: null },
          ],
        },
        shout: {
          t: `He sees that somebody is shouting, and shakes his head. "NINE BELLS," he says. "SHE HAS NOT HEARD ONE OF THEM. THE TENTH WILL BE LOUD ENOUGH." Behind him the ninth bell rings, twice and a rest. He does not notice it. He has not heard anything for three hundred years.`,
          o: [{ n: 'Fight.', to: null }],
        },
        shoe: {
          t: `He puts down his tongs and takes the shoe in a hand made of bronze. He does up the buckle, as he did for her every morning. "SHE HAD THE OTHER ONE ON," he says. Then, more quietly, "Where did you get this?" The next fight begins with Bless.`,
          o: [{ n: 'Point at the bell behind him.', to: 'turn', fx: { flag: 'knew', blessed: 1 } }],
        },
        slate: {
          t: `He reads it. He wipes his eyes, and he reads it again. "I chose that name," he says. "Her mother wanted to call her Agnes." It is the first thing that he has said without shouting. Every spell can be cast one more time in the next fight.`,
          o: [{ n: 'Point at the bell behind him.', to: 'turn', fx: { flag: 'knew', casts: 1 } }],
        },
        turn: {
          t: `He will not look. "It's nearly finished," he says. "I only need another hour, and then she'll hear me." He has worked on this for three hundred years, and he cannot stop now. He picks up his hammer, and he is crying.`,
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
          t: `The mould of the tenth bell breaks, and the metal runs away down the drains. Halvard Morrow lies on the floor. The ninth bell rings. He cannot hear it, but now he feels it in the stone under his hand. "What's that?" he says. "How long has that been going on?"`,
          o: [{ n: 'Tap it out for him: two, and a rest.', to: 'b' }],
        },
        b: {
          t: [
            {
              if: { flag: 'knew' },
              t: `He knows it at once, because he taught it to her. He looks at the bell, only a few steps from his own bench, and he sees who is holding the rope. He cannot stand up, but he begins to crawl towards her. Somebody will have to reach her first, and say the right thing.`,
            },
            {
              t: `He lies very still. "That's what I taught her," he says. "In case she was ever lost." He tries to say her name, but he has forgotten it, as he has forgotten everything except his work. He closes his eyes. The girl is still pulling the rope.`,
            },
          ],
          o: [
            { n: 'Write "Ysolde" in the dust beside his hand.', to: 'c', if: { flag: 'name', not: 'knew' }, fx: { flag: 'knew' } },
            { n: 'Go to the girl at the rope.', to: null, fx: { flag: 'founder' } },
          ],
        },
        // The last time that somebody can tell him. The party may have learned the name after it had begun to fight him.
        c: {
          t: `He feels the writing beside his hand, and opens his eyes. He moves a bronze finger along under the word, letter by letter. "Ysolde," says Halvard Morrow. He looks up, and he sees who is holding the rope. He cannot stand up, but he begins to crawl towards her. Somebody will have to reach her first.`,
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
            n: '{who} takes it, and steals a coin from the lining',
            need: { cls: 'thief' },
            ok: {
              say: `Two letters are stitched under the lining, a Y and an M, and there is an old silver coin worth 25 gold. Miss CJ at the schoolhouse might know whose letters they are. {who} wraps the shoe up, and the party takes it along.`,
              fx: { flag: 'shoe', gold: 25, fame: -2 },
            },
          },
          {
            n: '{who} says a prayer for the owner',
            need: { cls: 'cleric' },
            if: { not: 'prayed' },
            to: 'c',
            fx: { flag: 'prayed', blessed: 1, fame: 1 },
          },
          { n: 'Leave it where it is.', to: null, later: 1 },
        ],
      },
      // A prayer is not a decision about the shoe, so that is still asked afterwards.
      c: {
        t: `{who} says a short prayer for the child, whose name nobody knows. The buckle grows warm. The next fight begins with Bless. The shoe is still in its niche, and the card still says to keep it safe for her father.`,
        o: [
          { n: 'Take the shoe along.', to: 'b', fx: { flag: 'shoe' } },
          { n: 'Leave it where it is.', to: null, later: 1 },
        ],
      },
      b: {
        t: `The party takes the shoe. Two letters are stitched inside it, a Y and an M. Miss CJ at the schoolhouse might know whose they are. The monks have kept this shoe clean for three hundred years, but nobody wrote down who the child was.`,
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
          { n: '"Edda says to come in now. It\'s late."', to: 'b', need: { flag: 'edda' }, fx: { flag: 'called' } },
          {
            n: '{who} picks up a second spade',
            need: { cls: 'fighter' },
            ok: {
              say: `{who} digs beside him for an hour, and they find nothing. The dead man nods, as one worker to another. He gives {who} his ring to keep, lies down in the new grave, and rests at last. The ring says "Edda and Tam" inside.`,
              fx: { flag: 'tam', xp: 60, fame: 1 },
            },
          },
          {
            n: '{who} steals the ring from his finger, unnoticed',
            need: { cls: 'thief' },
            p: 70,
            check: 'dex',
            ok: {
              say: `{who} shakes the dead man's hand and slips the ring off at the same time. The dead man looks at his bare finger, puts down the spade, and lies down in the grave. The ring says "Edda and Tam" inside.`,
              fx: { flag: 'tam', mark: 'ringtaken', xp: 60, fame: -2 },
            },
            bad: {
              say: `The ring sticks, and the dead man notices. He hits {who} with the flat of his spade before the ring comes off. It says "Edda and Tam" inside.`,
              fx: { flag: 'tam', mark: 'ringtaken', hp: -6, fame: -2 },
            },
          },
          {
            n: 'Pull the ring off his hand by force.',
            p: 40,
            check: 'str',
            ok: {
              say: `He looks at his bare finger. Then he sits down slowly, as if he has remembered something, and does not get up again. The ring says "Edda and Tam" inside.`,
              fx: { flag: 'tam', mark: 'ringtaken', fame: -3 },
            },
            bad: {
              say: `He fights to keep the ring, and he is strong after twenty-six years of digging graves. Everybody loses 5 hit points before it comes off. It says "Edda and Tam" inside.`,
              fx: { flag: 'tam', mark: 'ringtaken', all: -5, fame: -3 },
            },
          },
        ],
      },
      b: {
        t: `The dead man stops digging. "Late?" he says, so quietly that it can hardly be heard. He looks along the row of graves and wipes his spade clean. Then he takes off his ring, puts it into {hero}'s hand for Edda, and lies down in the last grave that he dug.`,
        o: [
          {
            n: 'Take the ring to Edda, in the churchyard.',
            to: null,
            ok: {
              say: `The ring says "Edda and Tam" inside. Edda can be found in the churchyard in Vessen.`,
              fx: { flag: 'tam', xp: 60, fame: 1 },
            },
          },
        ],
      },
    },
  },

  poorbox: {
    n: 'The Poor Box',
    who: null,
    area: 'undercroft',
    start: 'a',
    back: [
      `The iron poor box is still bolted to its pillar. Something still rattles inside it.`,
      `Nobody has opened the poor box while the party was away.`,
    ],
    nodes: {
      a: {
        t: `An iron box for gifts to the poor is bolted to a pillar. The words "For the Poor" are on its lid. Under them somebody has scratched, "Brother Odo, this means you too. Pay up." Something rattles inside the box.`,
        o: [
          {
            n: '{who} picks the lock and steals the money',
            need: { cls: 'thief' },
            p: 65,
            check: 'dex',
            ok: {
              say: `The lock opens easily. There are 60 gold pieces inside, and an angry note about whoever keeps stealing from the box.`,
              fx: { gold: 60, fame: -2 },
            },
            bad: { say: `The lock is a trap. It snaps shut on {who}'s thumb, and {who} loses 7 hit points.`, fx: { hp: -7, fame: -2 } },
          },
          {
            n: '{who} breaks it open and steals the money',
            need: { cls: 'fighter' },
            ok: {
              say: `The box comes off, together with a piece of the pillar that hits {who}. {who} loses 3 hit points, and the party finds 35 gold in the box.`,
              fx: { hp: -3, gold: 35, fame: -2 },
            },
          },
          { n: 'Put 10 gold in it', need: { gold: 10 }, to: 'b' },
          { n: 'Leave the box alone.', to: null, later: 1 },
        ],
      },
      b: {
        t: `The coins fall for a long time before they land, much longer than the box is deep. Giving something to the poor makes everybody feel better. The next fight begins with Bless.`,
        o: [
          {
            n: 'Go on.',
            to: null,
            ok: { say: `From far below, a surprised voice says "Thank you."`, fx: { gold: -10, blessed: 1, fame: 1 } },
          },
        ],
      },
    },
  },

  choir: {
    n: 'The Unfinished Hymn',
    who: null,
    area: 'undercroft',
    start: 'a',
    back: [
      `The five dead monks reach the end of the third verse and stop again. They all look at the empty place in the front row.`,
      `The monks still stop at the same line. The singer who knew the next one is still missing.`,
    ],
    nodes: {
      a: {
        t: `Five dead monks are singing a hymn. At the end of the third verse they stop and look at an empty place in the front row. The monk who used to stand there sang the next line, and none of the others knows it. They sigh, and start again from the beginning.`,
        o: [
          {
            n: '{who} knows the line, and sings it',
            need: { cls: 'cleric' },
            ok: {
              say: `{who} sings the missing line, the five monks join in, and they finish the hymn at last. They bow to {who}, fold their hands, and lie down to rest. The next fight begins with Bless.`,
              fx: { blessed: 1, xp: 60, fame: 1 },
            },
          },
          {
            n: '{who} reads it from the hymn book',
            need: { cls: 'mage' },
            p: 75,
            check: 'int',
            ok: {
              say: `{who} sings badly, but the words are right, and the monks can finish their hymn. They lie down to rest. They give {who} the 30 gold pieces in their collection plate.`,
              fx: { gold: 30, xp: 60, fame: 1 },
            },
            bad: {
              say: `{who} reads out the wrong page. The monks are so angry that they scream, and everybody loses 4 hit points.`,
              fx: { all: -4, fame: 1 },
            },
          },
          {
            n: 'Stand in the empty place and hum the line.',
            p: 40,
            check: 'cha',
            ok: {
              say: `The tune is close enough, and the monks can finish their hymn. The oldest of them pats {who} on the shoulder, and all five lie down to rest.`,
              fx: { blessed: 1, fame: 1 },
            },
            bad: { say: `The tune is wrong. The monks scream at {who}, and everybody loses 5 hit points.`, fx: { all: -5, fame: 1 } },
          },
          { n: 'Leave them to their singing.', to: null, later: 1 },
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
      `The thirty-one dead children are still lying awake in their beds, and waiting.`,
      `Thirty-one dead children look at the door. Nobody has come to say good night to them yet.`,
    ],
    nodes: {
      a: {
        t: `The children of the choir school slept in this room. There are thirty-one small beds, and a dead child lies in every one, with the covers pulled up. They died of the fever. All of them are awake, and they are lying very still, as if they were waiting for somebody.`,
        o: [
          { n: 'Say good night to them.', to: 'b' },
          {
            n: '{who} tells them a story',
            need: { cls: 'ranger' },
            ok: {
              say: `{who} tells them about a bear that finds its way home. By the end, all thirty-one children are asleep. They had only wanted somebody to say good night to them. Abbot Corvane was looking for them and ought to know. Everybody heals 6 hit points.`,
              fx: { flag: 'beds', all: 6, xp: 60, fame: 1 },
            },
          },
          {
            n: '{who} tucks them in, one by one',
            need: { cls: 'paladin' },
            ok: {
              say: `{who} tucks in all thirty-one children, and they fall asleep. They had only wanted somebody to say good night to them. Abbot Corvane was looking for them and ought to know. The next fight begins with Bless.`,
              fx: { flag: 'beds', blessed: 1, xp: 60, fame: 1 },
            },
          },
          { n: 'Close the door quietly.', to: null, later: 1 },
        ],
      },
      b: {
        t: `"Good night," says {hero}. "Good night," say thirty-one voices together. Then all the children close their eyes and sleep. Abbot Corvane went down into the vaults to look for them, but they had only gone back to their beds. Somebody ought to tell him.`,
        o: [
          {
            n: 'Go out on tiptoe.',
            to: null,
            ok: { say: `Behind the door a child giggles, and another one says "Hush."`, fx: { flag: 'beds', xp: 60, fame: 1 } },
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
      `"Are you still there?" asks Jem Wick from inside the coffin. His dead parents are still standing guard beside it.`,
      `Jem Wick is still knocking inside the coffin, but more weakly. His dead mother and father are still watching the lid.`,
    ],
    nodes: {
      a: {
        t: `Somebody is knocking inside a coffin. A dead man and a dead woman stand guard beside it. "Is anybody there?" asks a boy. "I'm Jem Wick, and I'm alive. Those are my mother and father. I came down here to see them again, and now they won't let me go."`,
        o: [
          {
            n: '{who} promises to see the boy home',
            need: { cls: 'paladin' },
            ok: {
              say: `{who} promises to bring Jem home safely. The dead woman looks at {who} for a long time. Then she straightens her son's collar and lets him go. His parents walk away hand in hand, and Jem runs for the stairs.`,
              fx: { flag: 'jem', xp: 60, fame: 2 },
            },
          },
          {
            n: '{who} gets the boy out behind their backs',
            need: { cls: 'thief' },
            p: 75,
            check: 'dex',
            ok: {
              say: `One board at the end of the coffin is loose, and {who} pulls Jem out there. When his parents lift the lid, he is already halfway up the stairs. His mother looks relieved.`,
              fx: { flag: 'jem', fame: 2 },
            },
            bad: {
              say: `One board at the end of the coffin is loose, but it squeaks. The parents attack, and {who} loses 8 hit points holding them off while Jem runs up the stairs.`,
              fx: { flag: 'jem', hp: -8, fame: 2 },
            },
          },
          {
            n: "Tell his parents that it's past his bedtime.",
            p: 50,
            check: 'cha',
            ok: {
              say: `The dead man thinks about it and agrees. He lifts the lid and points at the stairs, and Jem goes home to bed.`,
              fx: { flag: 'jem', fame: 2 },
            },
            bad: {
              say: `His parents do not want a stranger to tell them what to do, and they attack. Everybody loses 4 hit points before Jem gets out and runs away.`,
              fx: { flag: 'jem', all: -4, fame: 2 },
            },
          },
          { n: 'Leave them alone for now.', to: null, later: 1 },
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
      `The ropes of the bells still hang from the ceiling, over the benches and the wine cups.`,
      `It is quiet in the ringers' room. Nobody has touched the eight ropes or the wine.`,
    ],
    nodes: {
      a: {
        t: `Eight bell ropes hang down through holes in the ceiling. They lead up to the bells in the tower. There are benches here for the bell-ringers, and eight wine cups. A card says, "Drink up, and sleep well. You have earned it. Abbot Corvane."`,
        o: [
          { n: 'Pull one of the ropes.', to: 'b' },
          {
            n: '{who} climbs up to have a look',
            need: { cls: 'ranger' },
            p: 75,
            check: 'str',
            ok: {
              say: `{who} climbs up to the bell and finds that its tongue has been unscrewed and taken away. Without it the bell cannot ring. Somebody wanted the eight bells to be silent. There are 40 gold pieces in a jackdaw's nest inside the bell.`,
              fx: { gold: 40 },
            },
            bad: {
              say: `The rope is rotten and breaks. {who} falls and loses 9 hit points, but did see that the tongue of the bell is missing. Without it the bell cannot ring.`,
              fx: { hp: -9 },
            },
          },
          {
            n: '{who} sniffs at the wine',
            need: { cls: 'mage' },
            ok: {
              say: `There is a sleeping drug in the wine, strong enough for all eight bell-ringers. The abbot must have wanted them to sleep while somebody climbed up to the bells. {who} makes a healing potion out of what is left.`,
              fx: { potion: 1 },
            },
          },
          { n: 'Touch nothing.', to: null, later: 1 },
        ],
      },
      b: {
        t: `High above, a heavy bell swings to and fro, but it makes no sound. It is the same with all eight ropes. So the bell-ringers did not stop ringing the bells of Saint Orrin. Somebody took the tongues out of the bells, so that they cannot ring.`,
        o: [
          {
            n: 'Remember that, and go on.',
            to: null,
            ok: { say: `The bells go on swinging for a while, without a sound.`, fx: { xp: 40 } },
          },
        ],
      },
    },
  },

  cistern: {
    n: 'The Flooded Chamber',
    who: null,
    area: 'undercroft',
    start: 'a',
    back: [
      `The chamber is still full of black water, and the chest still stands in the middle. The wheel on the wall would let the water out.`,
      `The chamber is still flooded, and the chest is still out of reach.`,
    ],
    nodes: {
      a: {
        t: `This chamber is flooded with black water. A chest stands in the middle, and only its lid is above the surface. A wheel on the wall would let the water out. Somebody has carved a warning above it: KEEP IT FULL.`,
        o: [
          {
            n: '{who} swims out to the chest',
            if: { not: 'cisternswim' },
            need: { cls: 'fighter' },
            p: 65,
            check: 'con',
            ok: {
              say: `The water is freezing, but {who} swims out and comes back with the chest. There are 55 gold pieces in it, and a live newt.`,
              fx: { gold: 55, pool: 'chest' },
            },
            bad: {
              say: `Something under the water grabs {who} by the ankle, and its touch burns. {who} loses 10 hit points, has to turn back without the chest, and will not swim out again.`,
              fx: { hp: -10, flag: 'cisternswim' },
              later: 1,
            },
          },
          {
            n: '{who} draws it in with a line and hook',
            if: { not: 'cisternline' },
            need: { cls: 'ranger' },
            p: 80,
            check: 'wis',
            ok: {
              say: `It takes six tries, but {who} hooks the chest and pulls it in. There are two healing potions in it, and nobody got wet.`,
              fx: { potion: 2, pool: 'chest' },
            },
            bad: {
              say: `Something under the water takes the hook and the line, and then attacks {who}, who loses 6 hit points. There is no second hook.`,
              fx: { hp: -6, flag: 'cisternline' },
              later: 1,
            },
          },
          {
            n: 'Turn the wheel, and let the water out.',
            p: 45,
            check: 'str',
            ok: {
              say: `The wheel turns, and the water begins to drain away with a loud gurgle. Steps lead down to the chest. A great many clean bones lie round it, so something in the water must have eaten people.`,
              fx: { pool: 'drain' },
            },
            bad: {
              say: `The water drains away, and the creature that lived in it is left behind: a block of clear jelly as tall as a person, with bones inside it. The noise of the wheel has woken it, and it attacks.`,
              fx: { pool: 'rouse' },
            },
          },
          { n: 'Leave the water and the chest alone.', to: null, later: 1 },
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
      `Brother Pim has made another small loaf. He draws a smile on it with a spoon and puts it with the others.`,
      `Brother Pim is still baking. There is one more little loaf now, and still nobody to eat them.`,
    ],
    nodes: {
      a: {
        t: `A dead monk is kneading dough beside a hot oven. He ran out of flour long ago and uses dust instead. He makes small loaves with smiling faces, the kind that is baked for a child. They are as hard as bricks. After each one he looks down the passage, as if somebody were coming to eat it.`,
        o: [
          {
            n: '{who} helps him to knead the dough',
            need: { cls: 'fighter' },
            p: 75,
            check: 'str',
            ok: {
              say: `Brother Pim watches with his arms folded and nods, because it is good work. He fetches a healing potion from behind the flour bin and gives it to {who} as thanks.`,
              fx: { potion: 1, xp: 40, fame: 1 },
            },
            bad: {
              say: `{who} does it so badly that Brother Pim uses the rolling pin on {who}. He is sorry afterwards, and gives the next loaf a face that looks like {who}.`,
              fx: { hp: -6, fame: 1 },
            },
          },
          {
            n: '{who} says grace over the loaves',
            need: { cls: 'cleric' },
            ok: {
              say: `Nobody has said grace in this kitchen for a very long time. For a moment it smells of real bread, and everybody feels better.`,
              fx: { blessed: 1, xp: 40, fame: 1 },
            },
          },
          {
            n: 'Taste one of them.',
            p: 60,
            check: 'con',
            ok: {
              say: `It tastes of dust, but there is a little honey in it as well, and it was made with care. It does everybody good.`,
              fx: { all: 5 },
            },
            bad: { say: `The loaf is so hard that {who} breaks a tooth on it, but thanks the baker anyway.`, fx: { hp: -4 } },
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
      `The dead porter is still sitting at his counter, in front of shelves full of lost things. He dips his pen as the party comes in.`,
      `"Next," says the dead porter, though there is no queue. The ledger is still open in front of him.`,
    ],
    nodes: {
      a: {
        t: `A dead porter sits behind the counter of the lost property office. The shelves are full of gloves, umbrellas and boots that people lost over three hundred years, and each has a label. He opens a thick ledger. "What have you lost?" he asks. "Describe it, please."`,
        o: [
          {
            n: "{who} claims somebody else's purse",
            need: { cls: 'thief' },
            p: 70,
            check: 'cha',
            ok: {
              say: `{who} can read the label on a purse from here and describes it exactly. The porter believes it and hands over the purse. There are 45 gold pieces in it.`,
              fx: { gold: 45, fame: -2 },
            },
            bad: {
              say: `"That's my own purse," says the porter. He takes a long ruler from under the counter and hits {who} with it.`,
              fx: { hp: -7, fame: -2 },
            },
          },
          {
            n: '{who} asks for a sword, to return it to its owner',
            need: { cls: 'paladin' },
            ok: {
              say: `{who} saw the name on its label on a grave nearby. The party carries the sword there and lays it down. Something under the stone knocks twice, to say thank you.`,
              fx: { blessed: 1, xp: 60, fame: 1 },
            },
          },
          { n: 'Ask what has been missing for the longest time.', to: 'b' },
          { n: 'Say that nothing is missing.', to: null, later: 1 },
        ],
      },
      b: {
        t: `The porter turns back to the first page of the ledger. "One daughter," it says. "Nine years old. Not found." Somebody has come every winter since then to ask for her. Every time a porter has written "Not found" again.`,
        o: [
          {
            n: 'Ask him to go on looking out for her.',
            to: null,
            ok: {
              say: `"I always do," says the dead porter, and he leaves the ledger open at that page.`,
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
      `The three hives are still humming. The dead beekeeper is still waiting for somebody to tell the bees about him.`,
      `Nobody has told the bees yet that their keeper is dead. He is tidying the straw round the hives while he waits.`,
    ],
    nodes: {
      a: {
        t: `Bees are humming in three straw hives, although it is winter. A dead monk in a beekeeper's veil stands beside them and looks helpless. There is an old custom: when a beekeeper dies, somebody has to tell the bees. Nobody has done it, and he cannot rest until then.`,
        o: [
          {
            n: '{who} tells the bees in the proper way',
            need: { cls: 'cleric' },
            ok: {
              say: `{who} knocks three times on each hive and tells the bees that their keeper has died. The humming stops for a moment and then goes on more quietly. The dead monk takes off his veil. He is free to rest now.`,
              fx: { blessed: 1, xp: 60, fame: 1 },
            },
          },
          {
            n: '{who} robs the hives',
            need: { cls: 'thief' },
            p: 70,
            check: 'dex',
            ok: {
              say: `{who} lifts out a honeycomb very slowly, and the bees do not wake. Behind it is a healing potion that the monk had hidden there.`,
              fx: { potion: 1, fame: -2 },
            },
            bad: { say: `One of the bees wakes up, and then all of them do. {who} is stung many times.`, fx: { hp: -6, fame: -2 } },
          },
          {
            n: 'Tell the bees that their keeper has died.',
            p: 60,
            check: 'cha',
            ok: {
              say: `"Your keeper has died," says {who}. "We're sorry." The bees seem to understand. One of them lands on {who}'s hand and leaves a little honey there. There is enough in the hive to do everybody good.`,
              fx: { all: 6, fame: 1 },
            },
            bad: {
              say: `{who} has to sneeze in the middle of the sentence. The bees take it as an insult and sting everybody.`,
              fx: { all: -4, fame: 1 },
            },
          },
          { n: 'Leave the bees alone.', to: null, later: 1 },
        ],
      },
    },
  },

  copyist: {
    n: 'The Missing Word',
    who: null,
    area: 'undercroft',
    since: 2,
    start: 'a',
    back: [
      `The dead monk is still sitting at his desk. He has read the page again, and the word "not" is still missing.`,
      `"Brothers must steal," reads the dead monk. He still does not know what to do about his mistake.`,
    ],
    nodes: {
      a: {
        t: `A dead monk sits at a desk with his head in his hands. In his life he made forty copies of the rules for monks, and sent them to other abbeys. Now he has found a mistake. The rule should say, "Brothers must not steal." He left out the word "not" in all forty copies.`,
        o: [
          {
            n: '{who} adds the missing word to the page',
            need: { cls: 'mage' },
            p: 80,
            check: 'int',
            ok: {
              say: `{who} writes in a small "not" that looks just like the monk's own writing. Now he knows how to correct the other copies. He shakes {who}'s hand, and gets ink all over it.`,
              fx: { casts: 1, xp: 40, fame: 1 },
            },
            bad: {
              say: `{who} puts the "not" into the wrong line. Now the rules say that brothers must not pray. The dead monk bangs the lid of his desk in despair, and it hits {who}.`,
              fx: { hp: -4, fame: 1 },
            },
          },
          {
            n: '{who} says that nobody would have obeyed it',
            need: { cls: 'paladin' },
            ok: {
              say: `"They were monks," says {who}. "They'll have known it was a mistake." The dead monk thinks about that, and then he laughs for the first time in sixty years. Everybody laughs with him.`,
              fx: { all: 6, xp: 40 },
            },
          },
          { n: 'Ask him whether anybody noticed.', to: 'b' },
          { n: 'Leave him with his page.', to: null, later: 1 },
        ],
      },
      b: {
        t: `"One abbey did," he whispers. "They wrote that stealing came hard to them, but they'd done their best. They even sent me what they'd stolen, as proof." He opens the desk. There are eleven silver spoons in it, and nine of them were stolen from this abbey.`,
        o: [
          {
            n: 'Offer to take the spoons back.',
            to: null,
            ok: {
              say: `There is a drawer for spoons in the abbey kitchen, with nine empty places in it. The other two can go home when the roads are clear. When the party comes back, the monk is writing forty letters to say sorry.`,
              fx: { xp: 40, fame: 1 },
            },
          },
          {
            n: 'Steal the silver spoons.',
            to: null,
            ok: {
              say: `The dead monk had hoped that somebody would take them back to their owners. He looks into the empty desk, and says nothing. The spoons are worth 40 gold pieces.`,
              fx: { gold: 40, fame: -2 },
            },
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
      `The forty-three pairs of sandals are still on their rack, and the monks are still snoring behind the door.`,
      `The dead monks are still asleep. The notice beside the door still says, "Brothers are asleep. Take off your shoes."`,
    ],
    nodes: {
      a: {
        t: `Forty-three pairs of sandals stand on a rack beside a low door. They are covered with thick dust. A notice says, "Brothers are asleep. Take off your shoes." Behind the door, dead monks are snoring.`,
        o: [
          {
            n: '{who} sneaks in to rob the sleeping monks',
            need: { cls: 'thief' },
            p: 80,
            check: 'dex',
            ok: {
              say: `Forty-three dead monks are asleep in two rows. One of them has a purse for a pillow. {who} swaps it for a rolled-up sock and gets out again without waking anybody.`,
              fx: { gold: 50, fame: -2 },
            },
            bad: {
              say: `A floorboard creaks. All forty-three dead monks sit up and say "Shh!" so loudly that it knocks {who} down.`,
              fx: { hp: -7, fame: -2 },
            },
          },
          {
            n: '{who} mends the straps of the worst pair',
            need: { cls: 'ranger' },
            ok: {
              say: `{who} mends them with a bit of cord and puts them back. One of the monks must have been awake, because there is suddenly a healing potion in the next pair of sandals.`,
              fx: { potion: 1, xp: 40, fame: 1 },
            },
          },
          {
            n: 'Take off your boots, and tiptoe past.',
            p: 70,
            check: 'wis',
            ok: {
              say: `Nobody wakes up. It is quiet and peaceful here, and the short rest does everybody good.`,
              fx: { all: 5 },
            },
            bad: {
              say: `Somebody bumps into the rack, and all the sandals fall down. The snoring stops. The noise has woken more than the monks, and the next fight will be harder.`,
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
      `The snowman still has no face. The four dead people are still wondering what to use for it.`,
      `A little more snow has fallen down the shaft. The four dead people still have nothing to make a face with.`,
    ],
    nodes: {
      a: {
        t: `Snow has fallen down an old shaft and lies in a heap on the floor. Three dead men and a dead woman are building a snowman with it. The body and the head are finished, but they have nothing to make a face with, and they do not know what to do.`,
        o: [
          {
            n: '{who} finds a hat for the snowman',
            need: { cls: 'fighter' },
            ok: {
              say: `{who} puts an old cooking pot on its head. The dead men step back to look and are delighted. One of them shakes hands with everybody and gives the party 30 gold pieces.`,
              fx: { gold: 30, fame: 1 },
            },
          },
          {
            n: '{who} casts a spell so that it never melts',
            need: { cls: 'mage' },
            p: 75,
            check: 'int',
            ok: {
              say: `The spell works, and the snowman will still be here in the summer. {who} has learned something from it, too.`,
              fx: { casts: 1, xp: 40, fame: 1 },
            },
            bad: { say: `The snowman will never melt now, but the spell has frozen {who}'s foot as well.`, fx: { hp: -5, fame: 1 } },
          },
          { n: 'Give them two buttons for the eyes.', to: 'b' },
          { n: 'Leave them to their snowman.', to: null, later: 1 },
        ],
      },
      b: {
        t: `The dead woman takes the buttons from {hero} and presses them in as eyes. Now the snowman has a face. She steps back to look at it, and all four of them smile.`,
        o: [
          {
            n: 'Wave goodbye and go on.',
            to: null,
            ok: {
              say: `The party is still smiling at the next corner. It has done everybody good.`,
              fx: { all: 6, fame: 1 },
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
      `"You again," says Sister Isaude through the bars of the cell door. "Did Brother Anselm get the others out or not?"`,
      `Sister Isaude is still locked in her cell. "I haven't gone anywhere," she says. "Well? Have you made up your mind?"`,
    ],
    nodes: {
      a: {
        t: `A cell with an iron door is blocked from the outside with thigh bones. A living woman with a mace looks out through the bars. The scratches on the wall say that she has been in here for thirty-six days. "You're breathing," she says. "Good. Did Brother Anselm get the others out?"`,
        o: [
          { n: 'He did. Would you like to go home too?', to: 'b' },
          {
            n: '{who} takes the bones away quietly',
            need: { cls: 'thief' },
            ok: {
              say: `{who} does it without a sound. "Very quiet. I like that," says Sister Isaude. She gives {who} two healing potions from her bag and goes up to the chapel to help Brother Anselm.`,
              fx: { flag: 'isaude', potion: 2, xp: 60, fame: 2 },
            },
          },
          {
            n: '{who} blesses her through the bars',
            need: { cls: 'cleric' },
            ok: {
              say: `She blesses {who} in return. Then she kicks the door open from inside. "I could have done that any time," says Sister Isaude. "I just had to know it was safe out there." The next fight begins with Bless.`,
              fx: { flag: 'isaude', blessed: 1, xp: 60, fame: 2 },
            },
          },
          { n: 'Come back for her later.', to: null, later: 1 },
        ],
      },
      b: {
        t: `"Very much," she says. "And I've found something out. The dead tried this door every night for a week. Then they looked in, saw I wasn't who they wanted, and left me alone. They're looking for somebody." She takes her lamp. "Is the way up to the chapel clear?"`,
        o: [
          {
            n: 'It is. Brother Anselm has kept the lamp lit for you.',
            to: null,
            if: { flag: 'lamp' },
            ok: {
              say: `"Has he?" says Sister Isaude. She is touched, and tries not to show it. She binds up everybody's wounds before she goes up to him.`,
              fx: { flag: 'isaude', all: 8, xp: 80, fame: 2 },
            },
          },
          {
            n: 'It is. You can go straight up to Brother Anselm.',
            to: null,
            if: { not: 'lamp' },
            ok: {
              say: `She binds up everybody's wounds first, and then she goes up to the chapel by herself.`,
              fx: { flag: 'isaude', all: 8, xp: 60, fame: 2 },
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
      `The eight iron tongues of the bells still lie on the altar cloth, beside the hoist that goes up to the chapel.`,
      `The tongues of the eight bells are still here. The hoist beside them could take them up to the chapel.`,
    ],
    nodes: {
      a: {
        t: `Eight iron rods lie in a row on an altar cloth. Each is as long as an arm and ends in a ball. They are the tongues of the abbey bells, and the bells cannot ring without them. Labels say which belongs to which bell. The kitchen hoist beside them goes up to the chapel.`,
        o: [
          { n: 'Send them up to Brother Anselm on the hoist.', to: 'b' },
          {
            n: '{who} sends them all up in one go',
            need: { cls: 'fighter' },
            ok: {
              say: `It is a very heavy load, but {who} gets all of it up to the chapel at once. A purse with 30 gold pieces was lying behind the tongues. Anselm can hang the eight bells again now, whenever the party sends him word.`,
              fx: { flag: 'clappers', gold: 30, xp: 40 },
            },
          },
          { n: '{who} listens to one of them', need: { cls: 'mage' }, if: { not: 'hummed' }, to: 'c', fx: { flag: 'hummed', casts: 1 } },
          { n: 'Leave them on the altar.', to: null, later: 1 },
        ],
      },
      // Listening is not a decision about the bells, so that is still asked afterwards.
      c: {
        t: `The iron tongues hum quietly, all on the same note. The eight bells were made to drown out the sound of another bell. Every spell can be cast one more time in the next fight. The eight iron tongues are still on the altar cloth, and the hoist is still waiting.`,
        o: [
          { n: 'Send them up to Brother Anselm on the hoist.', to: 'b' },
          { n: 'Leave them on the altar.', to: null, later: 1 },
        ],
      },
      b: {
        t: `The hoist creaks and goes up. The writing on the labels is the abbot's, so it was he who silenced the eight bells. Anselm can hang the tongues again now, whenever the party sends him word. The eight bells would drown out the ninth, but they would not stop it.`,
        o: [
          {
            n: 'Go on.',
            to: null,
            ok: {
              say: `Far above, Brother Anselm opens the hatch, sees what has arrived, and swears with surprise.`,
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
        t: `A ghoul is folding a burial sheet. "Please don't shout," he says. "It brings the others. I'm Brother Odo. I used to look after the kitchen stores. I'm a ghoul now, but I only eat people who are already dead, and I tidy up afterwards."`,
        o: [
          { n: 'What should we look out for down here?', to: 'b', fx: { flag: 'word' } },
          {
            n: '{who} hears his confession',
            need: { cls: 'cleric' },
            ok: {
              say: `Brother Odo confesses for an hour, and makes no excuses. Then he gives {who} the last two healing potions from his stores. "The old guard on the next floor will let you pass if you say 'Compline'," he says. He wraps himself in the sheet and lies down to rest.`,
              fx: { flag: 'word', potion: 2, xp: 60, fame: 1 },
            },
          },
          {
            n: '{who} asks what the Prior was like',
            need: { cls: 'thief' },
            ok: {
              say: `"Always hungry," says Odo. "His mother called him Wat, and he missed her badly. I saved 40 gold for his birthday. You can have it now. And when you meet the old guard on the next floor, say 'Compline'. That's the password."`,
              fx: { flag: 'word', gold: 40 },
            },
          },
          { n: 'Back away politely.', to: null, later: 1 },
        ],
      },
      b: {
        t: `"The old guard," says Odo. "There are four of them on the next floor, and they let nobody pass without the password. It's 'Compline'. That's the last prayer of the day, and after it everybody can go to bed. Nobody's ever said it to them. Nobody's said it to me either."`,
        o: [
          {
            n: '"Compline, Brother Odo."',
            to: null,
            ok: {
              say: `"Is it really time for bed?" asks Odo. He puts the last sheet on the pile and straightens it. Then he lies down on a shelf, pulls a sheet up to his chin, and is at rest.`,
              fx: { xp: 60, fame: 1 },
            },
          },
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
        t: `Four skeletons in armour stand in a line and block the passage. "These vaults are closed by order of the abbot," says their captain. "Give me the password, or go back the way you came."`,
        o: [
          { n: '"Compline."', to: 'b', need: { flag: 'word' } },
          {
            n: '{who} inspects the line like an officer',
            need: { cls: 'fighter' },
            p: 75,
            check: 'cha',
            ok: {
              say: `{who} complains about two buckles and a crooked kneecap. "At once!" says the captain happily. They have waited two hundred years for an officer to inspect them. They leave their best armour for {who} and go off duty.`,
              fx: { better: 'a', xp: 60 },
            },
            bad: {
              say: `"You are not our officer," says the captain. "He had a moustache." The guards attack, and everybody loses 5 hit points before the party gets past.`,
              fx: { all: -5 },
            },
          },
          {
            n: '{who} announces that the war is over',
            need: { cls: 'paladin' },
            p: 70,
            check: 'cha',
            ok: {
              say: `"Did we win?" asks the captain. "Yes," says {who}. The guards cheer. The captain hands over his own sword, and all four of them sit down to rest.`,
              fx: { better: 'w', xp: 60 },
            },
            bad: {
              say: `"Which war?" asks the captain, and {who} does not know what to say. The guards attack, and everybody loses 5 hit points before the party gets past.`,
              fx: { all: -5 },
            },
          },
          { n: 'Find another way round.', to: null },
        ],
      },
      b: {
        t: `The four guards lower their swords. "Compline," repeats the captain. "Then our watch is over." They take off their helmets and sit down for the first time in two hundred years. There are 50 gold pieces in their pay chest, and they do not need them any more.`,
        o: [
          {
            n: 'Well done, Captain.',
            to: null,
            ok: { say: `When the last of them has sat down, all four crumble to dust inside their armour.`, fx: { gold: 50, xp: 80 } },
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
      `"It belongs to me, and yet other people use it more often than I do," says the stone. "What is it?"`,
      `The stone face waits. "It belongs to me, but others use it more. I was given it as a baby," it says, a little more slowly.`,
    ],
    back: [
      `The stone eyes are open already. "It belongs to me, and yet other people use it more often than I do," says the first abbot. "Do you know what it is?"`,
      `"I am still here," says the stone. "I was given it as a baby, and other people use it more often than I do. What is it?"`,
    ],
    nodes: {
      a: {
        t: `The stone face on the lid opens its eyes. "I am the first abbot," it says. "I hung eight bells to drown out a ninth. Answer my riddle, and I will help you. I was given it as a baby. It belongs to me, and yet other people use it more often than I do. What is it?"`,
        o: [
          { n: '"Your name."', to: 'b' },
          { n: '"Your soul."', to: 'c', fx: { all: -4 } },
          { n: '"Your money."', to: 'd', fx: { all: -4 } },
          { n: 'Leave the old man in peace.', to: null, later: 1 },
        ],
      },
      b: {
        t: `"Yes," says the stone, and it sounds relieved. "A child was buried below without her name. I could not put that right, so I hung bells to drown out the one that rings for her. It was wrong of me, and people made me a saint for it. Take what is under my left hand, and do better."`,
        o: [
          {
            n: 'Take it, and thank him.',
            to: null,
            ok: { say: `The stone hand opens and lets go of what it was holding.`, fx: { find: 1, xp: 60 } },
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
        t: `"Nobody else uses my soul," says the stone. That was the wrong answer. A terrible cold comes up through the floor, and everybody loses 4 hit points. "You may try again," it adds.`,
        o: [
          { n: 'Think again.', to: 'a' },
          { n: 'Step away from the tomb.', to: null, later: 1 },
        ],
      },
      d: {
        t: `"I was a monk. I had no money," says the stone. That was the wrong answer. A terrible cold comes up through the floor, and everybody loses 4 hit points. "You may try again," it adds.`,
        o: [
          { n: 'Think again.', to: 'a' },
          { n: 'Step away from the tomb.', to: null, later: 1 },
        ],
      },
    },
  },

  soldiers: {
    n: 'The Empty Camp',
    who: null,
    area: 'ossuary',
    start: 'a',
    back: [
      `The soldiers' camp is still empty. Odile's four letters are still lying under their stone.`,
      `None of the soldiers has come back to the camp. Odile's four letters are still here.`,
    ],
    nodes: {
      a: {
        t: `Soldiers have camped here. Their beds and pots are in good order, but nobody is left. Four opened letters lie under a stone. In each of them Odile Marrick asks for soldiers to help Vessen. So they did come, but they went straight down here, and nobody in the town knew.`,
        o: [
          {
            n: 'Take the letters back to Odile.',
            to: null,
            ok: {
              say: `A purse with 20 gold pieces lies under the letters. Its label says, "To pay the town for our supper." Odile ought to hear what happened to the soldiers.`,
              fx: { flag: 'soldiers', mark: 'supper', gold: 20 },
            },
          },
          {
            n: '{who} takes the letters and follows the tracks',
            need: { cls: 'ranger' },
            p: 75,
            check: 'wis',
            ok: {
              say: `Nine soldiers marched down the passage, and none came back. {who} finds the packs that they left, with one good piece of equipment, and a note: "For whoever comes next." The party takes the letters for Odile.`,
              fx: { flag: 'soldiers', better: 'any' },
            },
            bad: {
              say: `The tracks lead to a room where something attacks {who}. {who} loses 8 hit points, but gets away with the letters for Odile.`,
              fx: { flag: 'soldiers', hp: -8 },
            },
          },
          {
            n: '{who} takes the letters, and loots the camp',
            need: { cls: 'fighter' },
            ok: {
              say: `{who} goes through the soldiers' beds and packs, and takes the two healing potions that they had saved. The party takes the letters for Odile.`,
              fx: { flag: 'soldiers', potion: 2, fame: -1 },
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
      `The skull of Brother Leofric is still facing the wall and counting. He has lost his place and started again.`,
      `"Nine hundred and twelve," says the skull. "Nine hundred and thirteen. Please don't interrupt me."`,
    ],
    nodes: {
      a: {
        t: `Thousands of skulls stand on the shelves and look at the passage. Only one of them faces the wall. Its label says, "Brother Leofric. He counted the bones and would not stop." He is still counting: "Three thousand and six. Three thousand and seven."`,
        o: [
          {
            n: '{who} tells him the total',
            need: { cls: 'mage' },
            p: 75,
            check: 'int',
            ok: {
              say: `"It's 4,112," says {who}, who has seen the number on the door. "Oh, thank heaven," says the skull. He can stop counting at last. Every spell can be cast one more time in the next fight.`,
              fx: { casts: 1, xp: 40, fame: 1 },
            },
            bad: {
              say: `{who} gets the number wrong. The skull is furious, because he has lost his place and must start again. He bites {who}, who loses 6 hit points.`,
              fx: { hp: -6, fame: 1 },
            },
          },
          {
            n: '{who} looks at the wall in front of him',
            need: { cls: 'thief' },
            ok: {
              say: `There is a loose brick right in front of the skull, and 55 gold pieces are hidden behind it.`,
              fx: { gold: 55 },
            },
          },
          {
            n: 'Turn him round.',
            p: 50,
            check: 'dex',
            ok: {
              say: `"Ah," says the skull. "That's a much better view." He stops counting and thanks {who}. That cheers everybody up, and everybody heals 5 hit points.`,
              fx: { all: 5, fame: 1 },
            },
            bad: {
              say: `The skull loses count and groans, and all the other skulls groan with him. It can be heard far away. The next fight will be harder.`,
              fx: { dread: 1, fame: 1 },
            },
          },
          { n: "Don't interrupt him.", to: null, later: 1 },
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
      `The chained book hears footsteps and pulls at its chain like an angry dog.`,
      `The chained book lies still on its desk, but it is watching the party.`,
    ],
    nodes: {
      a: {
        t: `A large book is chained to a desk, and it is alive. When the light falls on it, it growls like a dog. The wood round it is scratched, and a broken pair of spectacles lies on the floor. A label on the desk says, "Do not take away."`,
        o: [
          {
            n: '{who} reads something aloud to the book',
            need: { cls: 'mage' },
            p: 75,
            check: 'int',
            ok: {
              say: `{who} only has a shopping list, but reads it with a different voice for every line. The book likes it and falls open. {who} learns something useful from the page.`,
              fx: { casts: 1, xp: 40 },
            },
            bad: {
              say: `The book does not like the story. It snaps shut on {who}'s finger.`,
              fx: { hp: -6 },
            },
          },
          {
            n: '{who} treats it like a dog',
            need: { cls: 'ranger' },
            ok: {
              say: `The book sniffs at {who}'s hand. Then it rolls over to have its back scratched, and 50 gold pieces fall out. A monk had hidden them between the pages.`,
              fx: { gold: 50 },
            },
          },
          {
            n: 'Undo the chain, and let it go.',
            p: 55,
            check: 'dex',
            ok: {
              say: `The book flaps round the room like a bird and flies out of the door. It leaves behind a bookmark of gold thread, worth 35 gold.`,
              fx: { gold: 35, fame: 1 },
            },
            bad: {
              say: `The book flies round the room and bumps into everybody. It is heavy, and its corners are made of metal.`,
              fx: { all: -4, fame: 1 },
            },
          },
          { n: 'Leave the book alone.', to: null, later: 1 },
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
      `The dead barber is still sharpening his razor and waiting for a customer.`,
    ],
    nodes: {
      a: {
        t: `A dead monk in a clean apron is sharpening a razor beside an empty chair. He was the barber of the abbey, and he also treated the wounded. He turns the chair towards the party. "Next, please," he says. His hands are perfectly steady.`,
        o: [
          {
            n: '{who} sits down in the chair without fear',
            need: { cls: 'fighter' },
            ok: {
              say: `{who} gets a shave, and the barber sews up a wound as well. Then he treats everybody else. He is very good at it, and everybody feels much better.`,
              fx: { all: 9 },
            },
          },
          {
            n: '{who} asks to see his instruments',
            need: { cls: 'cleric' },
            ok: {
              say: `They talk about wounds and bandages for half an hour. The barber enjoys it so much that he gives {who} a healing potion.`,
              fx: { potion: 1, xp: 40 },
            },
          },
          {
            n: 'Ask him for a haircut.',
            p: 60,
            check: 'wis',
            ok: {
              say: `It is the best haircut that {who} has ever had. There are 30 gold pieces in the towel, which an earlier customer must have lost.`,
              fx: { gold: 30 },
            },
            bad: {
              say: `"Hold still," says the barber, but {who} moves, and the razor slips.`,
              fx: { hp: -7 },
            },
          },
          { n: 'Say that nobody needs a haircut today.', to: null, later: 1 },
        ],
      },
    },
  },

  legs: {
    n: 'The Mixed-Up Legs',
    who: null,
    area: 'ossuary',
    since: 2,
    start: 'a',
    back: [
      `"We're still sitting here," says the tall skeleton. "We still have the wrong legs," says the short one.`,
      `The two skeletons have tried to walk again. Their footprints go round in a circle and back to the bench.`,
    ],
    nodes: {
      a: {
        t: `A tall skeleton and a short one sit on a bench. Each of them has one long leg and one short one. "They buried us on the same day," says the tall one, "and somebody mixed up our legs." The short one is angry. "Two hundred years," he says, "and all I can do is walk in circles!"`,
        o: [
          {
            n: '{who} gives each of them the right legs',
            need: { cls: 'cleric' },
            ok: {
              say: `{who} swaps the two legs with care. The skeletons get up and walk to the end of the passage and back in a straight line. They are so happy that they bless the whole party.`,
              fx: { blessed: 1, xp: 60, fame: 1 },
            },
          },
          {
            n: '{who} swaps the legs with one good pull',
            need: { cls: 'fighter' },
            p: 75,
            check: 'str',
            ok: {
              say: `Two legs come off with a loud click, and {who} puts each on the right skeleton. "Oh, that's nice," says the short one. They insist on paying for it.`,
              fx: { gold: 45, fame: 1 },
            },
            bad: { say: `The legs do not move, but {who}'s back gives a loud crack.`, fx: { hp: -6, fame: 1 } },
          },
          {
            n: 'Suggest that they walk arm in arm.',
            p: 60,
            check: 'wis',
            ok: {
              say: `They link arms, and it works. It looks more like dancing than walking, but they are going straight ahead. The short one hums a tune, and everybody feels better for it.`,
              fx: { all: 6, fame: 1 },
            },
            bad: {
              say: `They try it at once, but now they go round in an even bigger circle and knock everybody over.`,
              fx: { all: -4, fame: 1 },
            },
          },
          { n: 'Say that it hardly shows, and go.', to: null, later: 1 },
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
      `The dead novice still cannot decide which skulls should have his twelve candles.`,
      `"There are 4,112 skulls," says the novice, "and I still have only twelve candles."`,
    ],
    nodes: {
      a: {
        t: `A dead novice stands in front of shelves full of skulls, with a box under his arm. He was told to light a candle for every skull. There are 4,112 skulls, and he has only twelve candles. He cannot decide who should have one, so he has never lit any of them.`,
        o: [
          {
            n: '{who} helps him to choose',
            need: { cls: 'paladin' },
            ok: {
              say: `They choose the twelve skulls at the very back, where nobody ever goes, and {who} reads their names aloud. The novice lights a candle for each of them. He is very grateful.`,
              fx: { blessed: 1, xp: 60, fame: 1 },
            },
          },
          {
            n: '{who} makes a light for every skull by magic',
            need: { cls: 'mage' },
            p: 70,
            check: 'int',
            ok: {
              say: `A small magic light appears in front of every one of the 4,112 skulls. They only last for a moment, but the novice has done what he was told to do. He is speechless with joy.`,
              fx: { casts: 1, xp: 40, fame: 1 },
            },
            bad: { say: `The spell goes wrong and sets fire to the box, and {who} is burned.`, fx: { hp: -7, fame: 1 } },
          },
          { n: 'Cut the candles into smaller ones.', to: 'b' },
          { n: 'Wish him luck with it.', to: null, later: 1 },
        ],
      },
      b: {
        t: `They cut the candles into 144 small pieces. "It's still not enough," says the novice, "but it's a lot more than twelve." He puts the first one down in front of a skull, and this time he leaves it there.`,
        o: [
          {
            n: 'Light the first row for him.',
            to: null,
            ok: {
              say: `In the light of the candles a purse can be seen behind one of the skulls. The novice says that the party should have it.`,
              fx: { gold: 35, xp: 40, fame: 1 },
            },
          },
        ],
      },
    },
  },

  mason: {
    n: "Anselm's Gravestone",
    who: null,
    area: 'ossuary',
    since: 2,
    start: 'a',
    back: [
      `"Is Brother Anselm still well?" asks the dead mason at once.`,
      `The dead mason is polishing the gravestone for Brother Anselm. There is still no date of death on it.`,
    ],
    nodes: {
      a: {
        t: `A dead mason has carved a gravestone for Brother Anselm, who is still alive, up in the chapel. "He was kind," it says, "and he was late for everything." Only the date of his death is missing. "I didn't like to ask him when it would be," says the mason. "Is he well?"`,
        o: [
          { n: '"He\'s quite well. It\'ll be years."', to: 'b' },
          {
            n: '{who} hides the gravestone at the back',
            need: { cls: 'fighter' },
            ok: {
              say: `The stone is very heavy, but {who} pushes it behind the last row, where nobody has to look at it for many years. Somebody had left a healing potion there.`,
              fx: { potion: 1, xp: 40 },
            },
          },
          {
            n: '{who} finds another grave that needs a stone',
            need: { cls: 'cleric' },
            ok: {
              say: `A grave nearby has only a number and no stone. {who} finds out the name of the dead person. The mason starts on the new stone at once, and he is happy to have work.`,
              fx: { blessed: 1, xp: 60, fame: 1 },
            },
          },
          { n: "Say that you'll ask.", to: null, later: 1 },
        ],
      },
      b: {
        t: `"Years," says the mason. He puts the chisel down and is very relieved. "He used to bring me soup," he says. "I'm glad he doesn't need this yet. I'll polish the edges again. There's no hurry."`,
        o: [
          {
            n: 'Leave him to his work.',
            to: null,
            ok: {
              say: `The mason runs after the party with a purse. He was paid in advance, he says, and he does not want the money until the stone is needed.`,
              fx: { gold: 40 },
            },
          },
        ],
      },
    },
  },

  walter: {
    n: 'The Wrong Skull',
    who: null,
    area: 'ossuary',
    since: 2,
    start: 'a',
    back: [
      `The dead woman still has the wrong skull in her lap. "I've told you all my secrets," she says to it.`,
      `"Brother Cuthbert," reads the dead woman again. She still cannot believe that it is not her husband.`,
    ],
    nodes: {
      a: {
        t: `A dead woman has a skull in her lap. For fifty years she has cleaned it every Sunday and talked to it, because its label said "Walter", like her husband. Tonight the label came off, and there was another name under it: "Brother Cuthbert". "I've been telling all my secrets to a stranger," she says.`,
        o: [
          {
            n: '{who} looks for the skull of her husband',
            need: { cls: 'ranger' },
            p: 80,
            check: 'wis',
            ok: {
              say: `{who} finds Walter a few shelves away. She knows him at once by his chipped tooth, and she tells him the whole story. She keeps Brother Cuthbert beside her as well, so that he is not lonely.`,
              fx: { all: 7, xp: 60, fame: 1 },
            },
            bad: {
              say: `{who} finds Walter, but his skull was holding up a shelf. When it is pulled out, the shelf falls on everybody.`,
              fx: { all: -4, fame: 1 },
            },
          },
          {
            n: "{who} quietly puts Walter's name back",
            need: { cls: 'thief' },
            ok: {
              say: `When she looks again, the label says "Walter". "There," she says. "I must have read it wrong." The dead woman may have noticed what {who} did, because she gives {who} 40 gold pieces and a smile.`,
              fx: { gold: 40 },
            },
          },
          { n: 'Say that Cuthbert must be a good listener.', to: 'b' },
          { n: 'Leave her to think about it.', to: null, later: 1 },
        ],
      },
      b: {
        t: `She thinks about it. "He is," she says. "Walter never listened to me. He always went out to feed the pig." She turns the skull round so that it can see her. "Fifty years," she tells it. "You should have said something." But she is smiling.`,
        o: [
          {
            n: 'Leave the two of them to talk.',
            to: null,
            ok: {
              say: `The party can still hear her laughing from a long way off. She is happy with Brother Cuthbert.`,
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
      `The nine broken moulds are still standing in their row. Each says COME HOME, and a name under the words has been worn away.`,
      `The nine moulds are still here. Somebody has touched the name in the clay so often that it can hardly be read.`,
    ],
    nodes: {
      a: {
        t: `Nine broken clay moulds stand in a row, each bigger than the last. Bells were cast in them. The words COME HOME are pressed into the clay, so that they would stand out on the bell. A name stood under them, but a thumb has rubbed over it so often that it is worn away.`,
        o: [
          { n: 'Look inside the oldest one.', to: 'b' },
          {
            n: '{who} makes the name visible by magic',
            need: { cls: 'mage' },
            p: 85,
            check: 'int',
            ok: {
              say: `For a moment the letters are sharp again: COME HOME, YSOLDE. The man who made the bells made them for his daughter, and Ysolde was her name. Every spell can be cast one more time in the next fight.`,
              fx: { flag: 'name', casts: 1, xp: 60 },
            },
            bad: {
              say: `The clay grows as hot as on the day the bell was cast, and {who} loses 6 hit points. But one word glows for a moment: YSOLDE. That was the name of the bell founder's daughter.`,
              fx: { flag: 'name', hp: -6, xp: 60 },
            },
          },
          {
            n: '{who} reads the letters by touch',
            need: { cls: 'cleric' },
            ok: {
              say: `{who} feels the letters under the worn clay: YSOLDE. That was the name of the bell founder's daughter. {who} blesses the moulds and the name. The next fight begins with Bless.`,
              fx: { flag: 'name', blessed: 1, xp: 60 },
            },
          },
          { n: 'Leave them alone.', to: null, later: 1 },
        ],
      },
      b: {
        t: `The name can still be read in the oldest mould: COME HOME, YSOLDE. She was the bell founder's daughter. In every later mould the name is fainter, and in the ninth it is gone. He kept touching it because he was forgetting it, and in the end he had forgotten it.`,
        o: [
          {
            n: 'Ysolde. Remember the name.',
            to: null,
            ok: {
              say: `Somebody says the name aloud, and far below the great bell misses a beat.`,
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
      `Tobin Orr is still pumping the bellows. "I can hold on," he says, "but not for much longer."`,
      `"Still here!" says Tobin Orr. He is out of breath and red in the face.`,
    ],
    nodes: {
      a: {
        t: `A living boy of about fourteen is pumping a huge bellows, black with soot. "Don't stop me!" he says. "If the fire goes down, the master will notice. I'm Tobin Orr. I only wanted to see where the smoke was coming from, and now I can't get away."`,
        o: [
          {
            n: '{who} makes the bellows work by itself',
            need: { cls: 'thief' },
            ok: {
              say: `{who} fixes the bellows with a wedge, a bootlace and a kettle lid, and it goes on pumping by itself. Tobin runs for the stairs and home. He leaves behind his wages of 35 gold pieces.`,
              fx: { flag: 'tobin', gold: 35, xp: 60, fame: 2 },
            },
          },
          {
            n: '{who} leads him out by the drains',
            need: { cls: 'ranger' },
            ok: {
              say: `{who} finds the way out through the drains by the smell of the river, and Tobin climbs up into the open air. On the way back {who} finds a healing potion in a workman's locker.`,
              fx: { flag: 'tobin', potion: 1, xp: 60, fame: 2 },
            },
          },
          {
            n: 'Take over the bellows while he runs.',
            p: 60,
            check: 'con',
            ok: {
              say: `It is hot work, but nobody notices that somebody else is pumping. When Tobin has reached the stairs, the party lets go of the bellows and slips away.`,
              fx: { flag: 'tobin', xp: 60, fame: 2 },
            },
            bad: {
              say: `The party pumps too slowly, and the fire flares out of the furnace. Everybody loses 6 hit points, but Tobin gets away.`,
              fx: { flag: 'tobin', all: -6, xp: 60, fame: 2 },
            },
          },
          { n: 'Tell him to hold on a little longer.', to: null, later: 1 },
        ],
      },
    },
  },

  paymaster: {
    n: 'The Unpaid Wages',
    who: null,
    area: 'foundry',
    start: 'a',
    back: [
      `The dead clerk is still calling two names: "Davin Pike! Col Pike!" Nobody comes for their wages.`,
      `The clerk looks up, but it is not the Pike brothers. Their two envelopes are still in front of him.`,
    ],
    nodes: {
      a: {
        t: `A dead clerk sits behind a crate with a ledger and a cash box. "Forty workmen to pay," he says, "and two haven't come for their wages. Davin Pike, and his brother Col. They were in the lower tunnel when the water came in. I expect they're just late."`,
        o: [
          {
            n: '{who} signs, and promises to tell the family',
            need: { cls: 'paladin' },
            ok: {
              say: `{who} explains that the brothers are dead and promises to write to their family. The clerk can close his book at last, after three hundred years. He gives {who} the two envelopes, with 60 gold pieces in them.`,
              fx: { gold: 60, xp: 60, fame: 1 },
            },
          },
          {
            n: 'Pretend to be Col Pike, and take his wages.',
            p: 45,
            check: 'cha',
            ok: {
              say: `The clerk looks at {who} for a long time. "There you are at last!" he says. He is very relieved, and pays out 50 gold pieces.`,
              fx: { gold: 50, fame: -2 },
            },
            bad: {
              say: `"Col Pike has only one ear," says the clerk. He hits {who} with an iron ruler. {who} loses 9 hit points.`,
              fx: { hp: -9, fame: -2 },
            },
          },
          {
            n: '{who} checks the sums in his ledger',
            need: { cls: 'mage' },
            p: 80,
            check: 'int',
            ok: {
              say: `{who} finds a mistake: one man was paid twice. "I knew there was something wrong!" cries the clerk. He is so grateful that he gives {who} the difference, 45 gold pieces.`,
              fx: { gold: 45, xp: 40, fame: 1 },
            },
            bad: {
              say: `There are no mistakes in the ledger. The clerk is insulted and throws an inkwell at {who}, who loses 5 hit points.`,
              fx: { hp: -5, fame: 1 },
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
        t: `A melting pot has tipped over, and a stream of molten iron blocks the passage. It is as wide as a cart. On the other side stands a rack of finished armour and weapons, and nobody is guarding it.`,
        o: [
          {
            n: '{who} freezes a path across',
            need: { cls: 'mage' },
            p: 75,
            check: 'int',
            ok: {
              say: `The iron cools and turns black, and the party can walk across. There is a better piece of armour on the rack.`,
              fx: { better: 'a' },
            },
            bad: {
              say: `The path does not reach all the way. {who} steps into hot iron at the end of it, loses 8 hit points, and has to turn back.`,
              fx: { hp: -8 },
            },
          },
          {
            n: '{who} shoots a rope over the beam',
            need: { cls: 'ranger' },
            p: 80,
            check: 'dex',
            ok: {
              say: `The rope holds, and {who} swings across and comes back with the best weapon on the rack.`,
              fx: { better: 'w' },
            },
            bad: {
              say: `The rope holds, but the old beam breaks. {who} falls near the hot iron and loses 9 hit points.`,
              fx: { hp: -9 },
            },
          },
          {
            n: '{who} jumps over it',
            need: { cls: 'fighter' },
            p: 60,
            check: 'str',
            ok: {
              say: `It is a long jump, but {who} gets across, takes one good piece from the rack, and jumps back.`,
              fx: { better: 'any' },
            },
            bad: {
              say: `The jump is a little too short. {who} lands with one foot in the hot iron and loses 12 hit points.`,
              fx: { hp: -12 },
            },
          },
          { n: 'Go round by the cold passage.', to: 'b' },
        ],
      },
      b: {
        t: `The way round is long, but it is cool. The party stops to rest and to drink some water. Everybody heals 4 hit points.`,
        o: [
          {
            n: 'Go on.',
            to: null,
            ok: { say: `The party goes on and leaves the rack of armour and weapons behind.`, fx: { all: 4 } },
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
      `The great scales have not moved. The gold is still in one pan, and the other is still empty.`,
      `The slate on the scales still says NOT ENOUGH.`,
    ],
    nodes: {
      a: {
        t: `A pair of scales stands here, as tall as a door. In one pan lie gold rings, spoons and buckles that people gave for the great bell. The other pan is empty. On a slate the bell founder has written, "How much gold is my daughter worth?" and below it, "NOT ENOUGH. NOT ENOUGH."`,
        o: [
          {
            n: '{who} steals some gold, and swaps in a brick',
            need: { cls: 'thief' },
            p: 70,
            check: 'dex',
            ok: {
              say: `{who} takes out 70 gold pieces and puts in a brick at the same moment. The scales do not notice.`,
              fx: { gold: 70, fame: -2 },
            },
            bad: {
              say: `The brick has the wrong weight. A bronze arm swings round and hits {who}, who loses 9 hit points and gets away with 15 gold.`,
              fx: { hp: -9, gold: 15, fame: -2 },
            },
          },
          { n: 'Add 30 gold to the heap', need: { gold: 30 }, to: 'b' },
          {
            n: '{who} blesses the people who gave the gold',
            need: { cls: 'cleric' },
            ok: {
              say: `People gave their gold because a neighbour had lost his child. {who} says a blessing for their kindness. The room feels lighter, and everybody heals 10 hit points.`,
              fx: { all: 10, fame: 1 },
            },
          },
          { n: 'Leave the scales alone.', to: null, later: 1 },
        ],
      },
      b: {
        t: `The needle moves to the middle for the first time, and a drawer opens at the bottom of the scales. Something is in it, wrapped in a baby's blanket. The bell founder left it there for the first person who gave something and took nothing.`,
        o: [
          {
            n: 'Take it, and close the drawer.',
            to: null,
            ok: { say: `When the party looks at the slate again, the words NOT ENOUGH are gone.`, fx: { gold: -30, find: 1, fame: 1 } },
          },
        ],
      },
    },
  },

  prints: {
    n: 'Wet Footprints',
    who: null,
    area: 'foundry',
    depth: 6,
    start: 'a',
    nodes: {
      a: {
        t: `A child's wet footprints cross the hot floor, and they do not dry. She wore a shoe on her left foot, and her right foot was bare. The prints stop at every door in the passage and then go on. She must have been lost, and tried all the doors.`,
        o: [
          {
            n: '{who} follows them to the end',
            need: { cls: 'ranger' },
            ok: {
              say: `They end at a drain. Through it {who} can see the great bell far below, and a child's hand on the rope. She pulls twice and rests, and nobody else is ringing it. The water has washed 40 gold pieces into the drain.`,
              fx: { gold: 40, xp: 60 },
            },
          },
          {
            n: '{who} walks beside them for a while',
            need: { cls: 'paladin' },
            ok: {
              say: `New footprints appear beside {who}, step by step. Then a small cold hand that nobody can see takes hold of {who}'s finger. It lets go at the last door. Everybody heals 8 hit points.`,
              fx: { all: 8, xp: 60, fame: 1 },
            },
          },
          { n: 'Leave a light burning for her.', to: 'b' },
        ],
      },
      b: {
        t: `{hero} puts a candle on the floor beside the last footprint. When the party looks back, it has been moved out of the draught. Somebody who cannot be seen is looking after it.`,
        o: [{ n: 'Go on.', to: null, ok: { say: `The next fight begins with Bless.`, fx: { blessed: 1, fame: 1 } } }],
      },
    },
  },

  canary: {
    n: 'The Skeleton Canary',
    who: null,
    area: 'foundry',
    since: 1,
    start: 'a',
    back: [`The skeleton of the canary is still singing in its cage.`, `The bird stops, looks at the party, and goes on singing.`],
    nodes: {
      a: {
        t: `A cage hangs from the rock, as miners use it to warn them of bad air. The canary in it is only a skeleton now, but it is still singing. A board says, "While she sings, dig. If she stops, run." The miners are long gone, and she is still doing her work.`,
        o: [
          {
            n: '{who} whistles the song back',
            need: { cls: 'ranger' },
            p: 80,
            check: 'cha',
            ok: {
              say: `The canary is delighted. She hops along her perch and taps on the rock three times. There is a hollow behind it, where the miners hid 55 gold pieces.`,
              fx: { gold: 55 },
            },
            bad: {
              say: `{who} gets one note wrong, and the canary is insulted. She pecks {who} much harder than such a small bird should be able to.`,
              fx: { hp: -5 },
            },
          },
          {
            n: '{who} opens the cage and sets it free',
            need: { cls: 'thief' },
            ok: {
              say: `The canary sits in the open door for a moment. Then she flies up the shaft towards the sky, singing. Everybody is glad for her.`,
              fx: { blessed: 1, xp: 60, fame: 1 },
            },
          },
          {
            n: 'Sit down and listen for a while.',
            p: 75,
            check: 'wis',
            ok: {
              say: `The canary sings one song after another, and the party has a rest. It does everybody good.`,
              fx: { all: 7 },
            },
            bad: {
              say: `The canary stops singing, and that means bad air. Everybody is listening so happily that nobody notices at first. They all breathe some of it before they get away.`,
              fx: { all: -5 },
            },
          },
          { n: "Go on while it's still singing.", to: null, later: 1 },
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
        t: `A dead apprentice stands at a bench and holds out a piece of finished work. An apprentice has to make one masterpiece. When a master has said that it is good enough, he may go home. This one has been waiting for three hundred years, but no master has ever come.`,
        o: [
          {
            n: '{who} tries it out and judges it',
            need: { cls: 'fighter' },
            p: 75,
            check: 'wis',
            ok: {
              say: `"The balance is right," says {who}, "and the edge will hold." It is true, and it is what the dead man has waited to hear. He gives the weapon to {who}.`,
              fx: { better: 'w', xp: 40, fame: 1 },
            },
            bad: {
              say: `{who} swings the weapon carelessly and hits the bench, the wall and one knee. "It's sharp," says {who}. The dead man is not satisfied with that answer.`,
              fx: { hp: -8, xp: 40, fame: 1 },
            },
          },
          {
            n: "{who} says that he's passed, as a master would",
            need: { cls: 'paladin' },
            ok: {
              say: `{who} shakes his hand and tells him that he has passed. The dead man takes off his apron, folds it, and walks out. After three hundred years he may go home.`,
              fx: { blessed: 1, xp: 80, fame: 1 },
            },
          },
          {
            n: "Tell him that it's very good work.",
            p: 60,
            check: 'cha',
            ok: {
              say: `"Which part of it?" he asks at once. "All of it," says {who}. The dead man is so happy to hear it that he gives his work to {who}.`,
              fx: { better: 'any' },
            },
            bad: {
              say: `"Which part of it?" he asks at once, and {who} does not know what to say. He slams his work down on the bench in anger, and it lands on {who}'s fingers.`,
              fx: { hp: -6 },
            },
          },
          { n: 'Lie, and say that the master is on his way.', to: 'b' },
        ],
      },
      b: {
        t: `It is a lie, but the dead man believes it. He stands up straighter and polishes his work once more for the master, who will never come. Nobody feels good about it.`,
        o: [
          {
            n: 'Go on.',
            to: null,
            ok: {
              say: `The money for his dinner lies on another bench further on. He is looking the other way, and the party takes it.`,
              fx: { gold: 20, fame: -2 },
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
      `The six dead workmen stamp three times and wait for the master. He does not come, so they are going to do it again.`,
      `The iron floor is still shaking. The master has not come, and the six workmen are about to stamp again.`,
    ],
    nodes: {
      a: {
        t: `Six dead workmen stand in a ring on an iron floor. All together they stamp three times. It is the signal that the furnace is ready, and the master should feel it and come. Then they wait, but nobody comes, and so they do it again.`,
        o: [
          {
            n: '{who} steps into the ring, and stamps',
            need: { cls: 'fighter' },
            p: 75,
            check: 'str',
            ok: {
              say: `With {who} the stamp is so strong that a shelf falls off the wall. "That's more like it," says the oldest workman. Something useful was on the shelf, and the party may keep it.`,
              fx: { better: 'any' },
            },
            bad: {
              say: `The old floor breaks under {who}, who falls through it. Two of the workmen have to pull {who} out again.`,
              fx: { hp: -9 },
            },
          },
          {
            n: '{who} tells them that the shift is over',
            need: { cls: 'cleric' },
            ok: {
              say: `Nobody had ever told them. They sit down, take off their boots and stretch their toes. They are so grateful that they collect 40 gold pieces for {who}.`,
              fx: { gold: 40, xp: 40, fame: 1 },
            },
          },
          {
            n: 'Join in, all together.',
            p: 65,
            check: 'dex',
            ok: {
              say: `It is like dancing. After ten times everybody is laughing, and everybody feels better.`,
              fx: { all: 6 },
            },
            bad: { say: `At the third stamp somebody's boot comes down on {who}'s foot.`, fx: { hp: -4 } },
          },
          { n: 'Leave them to it.', to: null, later: 1 },
        ],
      },
    },
  },

  coats: {
    n: 'Eleven Winter Coats',
    who: null,
    area: 'foundry',
    since: 2,
    start: 'a',
    back: [
      `The eleven coats are still on their pegs, from the smallest to the largest.`,
      `The eleven coats are still here. Nobody has ever worn them.`,
    ],
    nodes: {
      a: {
        t: `Eleven winter coats hang in a row. They are all the same, but the first would fit a small child, and each is a little larger than the one before. The last would fit a grown woman. Somebody made a new coat every winter for a girl who should have grown up. None of them was ever worn.`,
        o: [
          {
            n: '{who} mends what the moths have done',
            need: { cls: 'ranger' },
            ok: {
              say: `The moths have made many holes, and {who} mends every one. The others sit down and help. It is a peaceful hour, and everybody feels better for it.`,
              fx: { all: 8, xp: 60, fame: 1 },
            },
          },
          {
            n: '{who} steals from the pockets',
            need: { cls: 'thief' },
            ok: {
              say: `There is a gold piece for luck in the pocket of each coat. {who} takes ten of them, and puts the one from the smallest coat back.`,
              fx: { gold: 10, xp: 60, fame: -2 },
            },
          },
          { n: 'Look at the labels in the collars.', to: 'b' },
          { n: 'Close the door on them.', to: null, later: 1 },
        ],
      },
      b: {
        t: `Somebody sewed a name into the smallest coat, but it has been rubbed so often that nobody can read it. In the second only a few stitches are left. The labels in all the others are blank. Whoever made them had forgotten the name.`,
        o: [
          {
            n: 'Hang them up again as they were.',
            to: null,
            ok: { say: `The party hangs the coats back on their pegs, and nobody says anything for a while.`, fx: { xp: 60 } },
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
      `The dinner pails of the Pike brothers are still full, under a clean cloth.`,
      `The two dinners are still on the shelf. The note still says, "Keep warm. The brothers are always late."`,
    ],
    nodes: {
      a: {
        t: `Forty workmen left their dinner pails on this shelf, each with a name on the lid. Thirty-eight came back to eat. The pails of Davin and Col Pike are still full, because the two brothers drowned at their work. Somebody still lays a clean cloth over them, with a note: "Keep warm. The brothers are always late."`,
        o: [
          {
            n: "{who} eats the brothers' dinner",
            need: { cls: 'fighter' },
            p: 70,
            check: 'con',
            ok: {
              say: `It is a meat pie. It is three hundred years old, but it is still good, and there is enough for everybody.`,
              fx: { all: 9, fame: -1 },
            },
            bad: { say: `It was a meat pie three hundred years ago. Now it makes {who} very sick.`, fx: { hp: -7, fame: -1 } },
          },
          {
            n: '{who} searches the pails for money to steal',
            need: { cls: 'thief' },
            ok: {
              say: `Davin Pike's pail has a false bottom. He had hidden 40 gold pieces there, with a list of what he was saving for. The first thing on it is "Boots for Col".`,
              fx: { gold: 40, fame: -2 },
            },
          },
          {
            n: '{who} says grace for the two of them',
            need: { cls: 'cleric' },
            ok: {
              say: `{who} says a short prayer over the two dinners. When {who} looks up, the food is warm again, and steam comes from under the cloth.`,
              fx: { blessed: 1, xp: 60, fame: 1 },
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
      `The whistle in the speaking tube blows again. "It's only us," says Davin Pike. "Is the shift over yet?"`,
      `Water can be heard in the speaking tube. Davin and Col Pike are still waiting down there for somebody to say that they may go.`,
    ],
    nodes: {
      a: {
        t: `A brass tube for talking to the workers below goes down to a tunnel that was flooded long ago. Its whistle blows. "This is Davin Pike, at the bottom," says a dead man. "My brother Col and I would like to know if the shift is over. Nobody's told us we can go."`,
        o: [
          { n: '"It\'s over. Come up, both of you."', to: 'b' },
          {
            n: '{who} tells them the way out',
            need: { cls: 'ranger' },
            ok: {
              say: `{who} describes the way: left at the pump, and then towards the fresh air. After a while two very wet dead men come past. They are on their way home at last, and they give {who} what they had saved.`,
              fx: { gold: 35, xp: 60, fame: 1 },
            },
          },
          {
            n: '{who} opens the big valve to drain the tunnel',
            need: { cls: 'fighter' },
            p: 65,
            check: 'str',
            ok: {
              say: `The water runs out of the tunnel. "Oh," says the voice in the tube. "Look, Col! There were stairs here." The brothers can go home now. A healing potion hangs behind the valve, for accidents.`,
              fx: { potion: 1, xp: 60, fame: 1 },
            },
            bad: { say: `The valve breaks off, and a rush of water knocks {who} over.`, fx: { hp: -8, fame: 1 } },
          },
          { n: "Don't answer for now.", to: null, later: 1 },
        ],
      },
      b: {
        t: `For a moment there is only the sound of water. "I told you so hours ago," says his brother. Then two people climb out of the water. "Thank you very much," says Davin Pike. "We didn't want to leave without asking."`,
        o: [
          {
            n: 'Put the whistle back.',
            to: null,
            ok: {
              say: `Later the party finds wet footprints of two pairs of boots on the stairs. They lead up. The brothers are going home.`,
              fx: { blessed: 1, xp: 40, fame: 1 },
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
      `The dead man strikes the bells again, one after another. At the nineteenth he shuts his eyes, because it still sounds wrong.`,
      `"One of these sounds wrong," says the dead man in spectacles. "I still can't work out why."`,
    ],
    nodes: {
      a: {
        t: `Twenty-four hand bells stand in a row. A dead man in spectacles strikes them one after another with a little hammer and listens. At the nineteenth he stops. "Something's out of tune here," he says. "I noticed it three hundred years ago, and I've never dared tell the master."`,
        o: [
          {
            n: "{who} finds the bell that's out of tune",
            need: { cls: 'mage' },
            p: 80,
            check: 'int',
            ok: {
              say: `It is not the nineteenth bell but the eighteenth, which makes the next one sound wrong. The dead man is very relieved, because now he can put it right. {who} has learned something from it, too.`,
              fx: { casts: 1, xp: 40, fame: 1 },
            },
            bad: {
              say: `{who} points to the wrong bell. To prove it, the dead man rings it loudly, right beside {who}'s ear.`,
              fx: { hp: -5, fame: 1 },
            },
          },
          {
            n: '{who} secretly steals the bad one',
            need: { cls: 'thief' },
            ok: {
              say: `The dead man strikes them all again, and now every one of them sounds right. He is happy and does not notice that one is missing. The bell is worth 45 gold.`,
              fx: { gold: 45, fame: -1 },
            },
          },
          {
            n: 'Tell him that it sounds lovely.',
            p: 60,
            check: 'cha',
            ok: {
              say: `"Does it?" he asks. He plays all of them for {who}, and it is almost a tune. In the end he agrees that it sounds lovely. Everybody feels better.`,
              fx: { all: 6 },
            },
            bad: {
              say: `He is insulted, because he knows that it does not. He throws the hand bells at the party, and he has a good aim.`,
              fx: { all: -4 },
            },
          },
          { n: "Say that you can't hear anything wrong, and go.", to: null, later: 1 },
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
      `The abbey cat is still sitting in the middle of the passage.`,
      `The abbey cat opens one eye, sees who it is, and does not get up.`,
    ],
    nodes: {
      a: {
        t: `A large grey cat is sitting in the middle of the passage. It is alive, and it is rather fat. It looks at the party as if it owned the abbey.`,
        o: [
          {
            n: '{who} asks it for directions',
            need: { cls: 'ranger' },
            ok: {
              say: `The cat walks ahead and stops beside an old purse that somebody lost long ago. There are 30 gold pieces in it. {who} thanks it with a piece of bacon.`,
              fx: { gold: 30 },
            },
          },
          {
            n: '{who} opens the prayer book beside it',
            need: { cls: 'cleric' },
            ok: {
              say: `The cat sits down on the open book, as cats do. Its paw points to a prayer that {who} had forgotten. The next fight begins with Bless.`,
              fx: { blessed: 1 },
            },
          },
          {
            n: 'Scratch it behind the ears.',
            p: 75,
            check: 'wis',
            ok: { say: `The cat purrs. That makes everybody feel better, and everybody heals 5 hit points.`, fx: { all: 5 } },
            bad: { say: `The cat does not like it and scratches. {who} loses 3 hit points.`, fx: { hp: -3 } },
          },
          { n: 'Walk round the cat.', to: null, later: 1 },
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
            n: '{who} cheats them with a pair of loaded dice',
            need: { cls: 'thief' },
            p: 80,
            check: 'dex',
            ok: {
              say: `The skeletons are delighted to have dice with spots again. They do not notice that the dice are loaded, and {who} wins 50 gold from them.`,
              fx: { gold: 50, fame: -2 },
            },
            bad: {
              say: `The skeletons notice that the dice are loaded, and they hit {who} for cheating. {who} loses 7 hit points.`,
              fx: { hp: -7, fame: -2 },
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
      `The dead man has carried his door a little further. He puts it down, knocks, and waits for somebody to answer.`,
      `The door is still standing by itself in the middle of the passage. The dead man is still waiting for somebody to open it.`,
    ],
    nodes: {
      a: {
        t: `A dead man comes along the passage. He is carrying a door on his back, with its frame. He puts it down in the middle of the floor, knocks on it, and waits politely for somebody to open it. There is nothing behind it except the rest of the passage.`,
        o: [
          { n: 'Go round to the other side and open it.', to: 'b' },
          {
            n: '{who} picks the lock for him',
            need: { cls: 'thief' },
            p: 80,
            check: 'dex',
            ok: {
              say: `{who} opens the lock, and the door swings open. The dead man walks through it proudly, as if he had come home. He leaves 35 gold pieces behind as thanks.`,
              fx: { gold: 35, fame: 1 },
            },
            bad: { say: `The door is made of heavy oak. It swings open suddenly and hits {who}.`, fx: { hp: -6, fame: 1 } },
          },
          {
            n: '{who} carries the door for him for a while',
            need: { cls: 'fighter' },
            ok: {
              say: `The door is very heavy, and the dead man is glad to rest his arms. At the next corner he takes it back and bows to say thank you.`,
              fx: { blessed: 1, xp: 60, fame: 1 },
            },
          },
          { n: 'Leave him to wait.', to: null, later: 1 },
        ],
      },
      b: {
        t: `The dead man bows to {hero}. Then he looks through the open door and behind it. He is looking for somebody, but not for anybody in the party. He shakes his head politely and puts his hat back on.`,
        o: [
          {
            n: 'Wish him a good evening.',
            to: null,
            ok: {
              say: `He puts the door on his back again and walks on. Much later there is a knock, far away. He is still looking.`,
              fx: { xp: 60, fame: 1 },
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
        t: `Seven dead people come round a corner and stop. They carry lanterns that are not lit, and they do not attack. The first of them holds his hand out flat, at the height of a child, and looks at the party. He seems to be asking whether anybody has seen somebody of that size.`,
        o: [
          { n: 'Say no, and let them pass.', to: 'b' },
          {
            n: '{who} lights their lanterns',
            need: { cls: 'paladin' },
            ok: {
              say: `{who} lights the lanterns, and the dead woman at the back puts her hand on her heart to say thank you. They go on with their search. Everybody feels warmer and heals 7 hit points.`,
              fx: { all: 7, fame: 1 },
            },
          },
          {
            n: '{who} draws a question mark on the floor',
            need: { cls: 'mage' },
            ok: {
              say: `The dead man understands. He draws an answer beside it: a small girl in a skirt. That is who they are looking for. Then they go on. He leaves 25 gold pieces beside the drawing, to say thank you.`,
              fx: { gold: 25, xp: 40 },
            },
          },
          {
            n: "Attack them while they're standing there.",
            p: 60,
            check: 'str',
            ok: {
              say: `It is over quickly. They had no weapons, and they were only asking for help. The party finds 35 gold pieces, but nobody is proud of it.`,
              fx: { gold: 35, fame: -3 },
            },
            bad: {
              say: `They have no weapons, but they hit back hard with their lanterns. Everybody loses 5 hit points, and the next fight will be harder.`,
              fx: { all: -5, dread: 1, fame: -3 },
            },
          },
        ],
      },
      b: {
        t: [
          {
            k: 'c',
            if: { flag: 'corvane' },
            t: `The dead man nods. He says something that might be "thank you", and they go on. At the next door they knock and listen. They are looking for her, the bell founder's daughter. They have searched for forty nights, and they have knocked at every door.`,
          },
          {
            t: `The dead man nods. He says something that might be "thank you", and they go on. At the next door they knock and listen. They are clearly searching for somebody.`,
          },
        ],
        o: [
          {
            n: 'Go on.',
            to: null,
            ok: { say: `They go on knocking at one door after another, until they are too far away to be heard.`, fx: { xp: 40 } },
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
    t: `"They were polite at first. They knocked, and they waited, and they looked past me into the room, as if they were looking for somebody. Then I hit one of them with the poker. It was my own father. He was not angry. He only looked sad."`,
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
    t: `"My mother has written again. She still calls me Wat, though I have asked her not to. On the third night I ate a full supper and was hungry again at once. On the fourth night I caught myself thinking about which of the brothers would taste best. I am afraid of myself."`,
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
    t: `"Candles, two boxes. Onions. One ham, missing since Monday. Wine for the bell-ringers, eight cups, by order of the abbot. He has never given anybody wine before, and I do not like it. Brother Odo."`,
  },
  ducks: {
    n: 'A Note in the Bread Basket',
    area: 'undercroft',
    since: 2,
    t: `"Prior Aldous, I know that you take the bread crusts at night, and I know that they are for the ducks. I cut them thicker for you now. You do not have to come in secret. You could simply ask me. Brother Odo."`,
  },
  lines: {
    n: "Lines, in a Child's Hand",
    area: 'undercroft',
    since: 2,
    t: `"I must not ask why we have eight bells. I must not ask why we have eight bells. I must not ask Brother Fenn either. I must not ask why we have eight bells. I must not draw ducks in my book." There is a duck beside the last line.`,
  },
  socks: {
    n: 'Tied to a Coffin Handle',
    area: 'undercroft',
    since: 2,
    t: `"Harold, I have put your warm socks in with you. Our boy has mended the roof the way you showed him, and it still leaks. On your last morning I was angry with you, only because the gate squeaked. I have oiled it now. I am sorry. Your Meg."`,
  },
  bones: {
    n: 'An Inventory of Bones',
    area: 'ossuary',
    depth: 3,
    t: `"We hold 4,112 skulls. On the first night of the bell, 212 of them rolled off the shelves. We found them at the foot of the stairs, all facing up. It looked as if they had wanted to go up with the other dead and help."`,
  },
  list: {
    n: "The Abbot's List",
    area: 'ossuary',
    depth: 3,
    fx: { flag: 'list' },
    t: `"Mrs Pell. The Dunmow baby. Both of the Askew brothers. A man who drove a cart. I do not know his name, because I never asked him. They all died because of what I have done, and so I write down every one of them."`,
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
    t: `"I understand it now. The eight bells were hung to drown out a ninth. For three hundred years we rang them as loudly as we could, and nobody ever told us what was ringing under the floor. I wish that I had asked before I silenced them."`,
  },
  ledger: {
    n: "Corvane's Last Page",
    area: 'ossuary',
    depth: 4,
    t: `"I have rung for forty nights, and not one of my children has come. Hundreds of other dead have come, and they all want the same thing. They hold out a hand to show how tall somebody is, and they look at me. I do not know what they mean, and so they go away again."`,
  },
  tally: {
    n: "A Digger's Tally",
    area: 'ossuary',
    since: 2,
    t: `"Graves dug. Monday, two. Tuesday, none. Wednesday, nine. After that I stopped writing down the days. Edda says that every grave must be just as deep as the others, however tired we are. Tam Harrow."`,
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
    t: `"This shelf is reserved for Brother Leofric. He is not dead yet, but he has asked for a place from which he can see all the other skulls, so that he can go on counting them."`,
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
    t: `"The master cannot hear the furnace any more, so we stamp on the floor when it is ready. He lost his left hand when he cast the sixth bell, and he made himself a new one of bronze. Today he asked me for the date. When I told him, he said that his daughter would be thirty now."`,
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
    t: `"The baker, six spoons. Widow Orr, a ring. The smith, a bucket of old iron, which we could not use. Davin and Col Pike, a day's wages each. A small boy, one brass button. Everything except the iron went into the bell."`,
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
        '"I stand in front and take the blows. That\'s hard work, so I\'m not cheap."',
        '"I\'ve fought in three wars. A few walking dead don\'t worry me."',
        '"I wanted to retire, but everything\'s so expensive now. I need the work."',
      ],
      paladin: [
        '"I took a vow to help people in need. This town needs it, so I\'ll come."',
        "\"I don't drink, I don't lie, and I don't run away from a fight.\"",
        '"People are still alive down there, and they need help. I want to go."',
      ],
      ranger: [
        '"I can follow a deer over bare rock. I can probably find some stairs."',
        '"I don\'t like being underground. I\'ll come with you all the same."',
        '"I hunted alone for years, and I was lonely. I\'d like some company."',
      ],
      cleric: [
        '"I can heal your wounds. Come to me early, before it\'s too late."',
        '"I\'ll pray for you and heal you, but I\'d like my money first."',
        '"The dead should be resting in their graves. I want to help them do that."',
      ],
      thief: [
        '"I can open any lock. If there\'s something behind the door, you go first."',
        '"I used to steal for a living. I promise not to steal from you."',
        '"I don\'t fight fairly. I go round behind them and stab them in the back."',
      ],
      mage: [
        '"I have spells, but no armour. Please stand in front of me."',
        "\"When I shout 'get down', do it at once. It means I'm throwing fire.\"",
        '"The college threw me out. I set fire to part of it, but only by mistake."',
      ],
    },
    race: {
      human: [
        '"My dead grandmother knocked at our door last week. I was afraid, and I hid."',
        '"I\'m here for the money. I have debts to pay."',
      ],
      elf: [
        '"I have two hundred years left to live. I can spare a few days for this."',
        '"My mother remembers when that abbey was built. She never liked the place."',
      ],
      halfelf: [
        '"I think this is a bad idea, but I\'ve packed my things anyway."',
        '"I\'ve never really had a home, so I go wherever there\'s work."',
      ],
      dwarf: [
        '"I know about stone. I can tell you when a ceiling is about to fall."',
        '"Somebody is running a forge under that hill, and running it badly."',
      ],
      gnome: [
        '"I just want to know how a bell can ring with nobody near it."',
        '"I bring my own lamp and my own rope, and I\'ve packed enough food."',
      ],
      halfling: [
        '"I\'m small, I\'m quiet, and I expect to be back in time for supper."',
        '"I\'m so small nobody notices me. That\'s very useful in my work."',
      ],
    },
  },
  hall: {
    cls: {
      fighter: [
        'Shields up, voices down.',
        'Remember the way back, in case we have to run.',
        'There are four good places for an ambush here. Watch the corners.',
      ],
      paladin: [
        "Some of these dead don't want to fight. They only seem to be lost.",
        "Let me go first. It's my duty to protect you.",
        'People are buried here. We should try not to break anything.',
      ],
      ranger: [
        "These footprints stop at every door. I think they're looking for somebody.",
        "There's a bad smell from the left. Something dead has been there.",
        "I don't like it down here. I miss the sky and the wind.",
      ],
      cleric: [
        "The dead don't sound angry to me. They sound worried.",
        'There are so many graves here. I wish I could pray at every one.',
        'If anybody is hurt, please tell me now, and not later.',
      ],
      thief: [
        'Look out for loose stones in the floor. There may be a trap under them.',
        "I've robbed tombs before, but the dead in those didn't walk about.",
        "Somebody's already searched these bodies. We're not the first.",
      ],
      mage: [
        "The bell rings twice and then rests. That's no spell. Somebody's ringing it.",
        'I could light up this whole passage, but then everything would see us.',
        "There's old magic in this wall. Don't touch it, and keep walking.",
      ],
    },
    race: {
      human: [
        "I heard stories about this place as a child. It's worse than the stories.",
        before('corvane', 'Is it just me, or does it seem to be ringing for somebody?'),
      ],
      elf: [
        'Listen. When the bell stops for a moment, I can hear a small voice.',
        "For an elf, three hundred years isn't long. You can still miss somebody.",
      ],
      halfelf: [
        'I think somebody is counting along with the bell. One, two, rest.',
        "Elves and humans both lie here. I'd like to be respectful to all of them.",
      ],
      dwarf: [
        'This wall is older than the abbey. There was another building here before it.',
        "That bell has iron in it, and it's a kind of iron that I don't know.",
      ],
      gnome: [
        'The small bells pass the sound on from room to room. We should break them.',
        "Be careful where you stand. I think there's a trap in this floor.",
      ],
      halfling: ["It's past supper time, and I'm hungry.", 'The dead keep looking under things, as if they had lost something small.'],
    },
    area: {
      undercroft: [
        'These candles are new. One of the dead must still be changing them.',
        'That grave is empty. Whoever was in it has got up and left it tidy.',
        'All these urns have been moved. The dead have been looking behind them.',
        "Mind the steps. They're worn, and it's dark.",
        'These are the names of people from Vessen. Their families still live there.',
        "It's even colder in here than it was outside in the snow.",
        'I smell onions. Who cooks down here?',
        "Somebody's lifted these stones and put them back, and not long ago.",
      ],
      ossuary: [
        "Somebody's turned all the skulls to face the stairs.",
        before('corvane', "I can hear the abbot praying. He doesn't sound mad at all."),
        after('corvane', "It's quiet now that the abbot has stopped praying."),
        'There must be the bones of four thousand people in here.',
        'The monks have sorted all the bones by size. That must have taken years.',
        "If one of these skulls moves, please don't scream.",
        'I keep saying "excuse me" to the bones. I can\'t help it.',
        'The wax on the floor is still soft. Somebody was here a moment ago.',
        "If I die, please bury me whole, and don't sort my bones like this.",
      ],
      foundry: [
        before('founder', 'That hammer never stops. Does the bell founder never rest?'),
        before('founder', "The bell rings, and he goes on hammering. I think he can't hear it."),
        after('founder', 'I can hear the bell clearly without the hammer. The girl must be very tired.'),
        after('founder', 'The fires are going out, now that nobody looks after them.'),
        "It's far too hot in here. I can hardly breathe.",
        'My boots are smoking. Is anybody else smoking?',
        'This was all cast in one piece. Whoever made it was a master.',
        "There's a child's coat on that hook. Somebody still keeps it clean.",
        "Don't touch the rails or the walls. They're hot enough to burn you.",
        'The bell is so loud down here that I can feel it in my teeth.',
      ],
    },
  },
  low: [
    "I'm badly hurt. I can't take many more blows.",
    'I could use a potion, if anybody is asking.',
    "I'm in a bad way. Can somebody heal me?",
    "If I sit down now, I won't get up again.",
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
          t: `Halvard Morrow takes his daughter's hand, and the two of them walk out past the furnaces. She is telling him about the ice. He cannot hear a word of it, but he nods, and he does not take his eyes off her face.`,
        },
        {
          if: { flag: 'knew' },
          t: `Halvard Morrow puts the small black shoe on his daughter's foot and does up the buckle. Then he takes her hand, and the two of them walk out past the furnaces. She is telling him about the ice. He cannot hear a word of it, but he nods, and he does not take his eyes off her face.`,
        },
        {
          t: `{hero} and the girl walk out past the furnaces, up through the bones, and past the long table. She asks a great many questions. At the river gate it is just getting light. "I can see my house from here," she says. Nobody else can see a house. When {hero} looks down, she is gone.`,
        },
      ],
      `The dead pass on the news, up every stair and along every street. They are not good at talking, but they can manage one word. "Found," they say. "She is found." A dead man on Odile Marrick's doorstep raises his hat, turns round, and goes back to his grave.`,
      `By sunrise all the dead are back in their graves, and they have even smoothed the earth over themselves. The ninth bell hangs perfectly still. When Bastien Orr strikes it with his hammer, to try it, it makes no sound at all.`,
      [
        {
          if: { flag: 'clappers', not: 'knew' },
          t: `That evening the eight bells ring over the town. They ring for supper and for bed, and for no other reason. Afterwards people stand at their doors for a while and listen to how quiet it is. Somewhere down by the river, a child laughs.`,
        },
        {
          if: { flag: 'clappers' },
          t: `That evening the eight bells ring over the town. They ring for supper and for bed, and for no other reason. Afterwards people stand at their doors for a while and listen to how quiet it is. Somewhere down by the river, a child laughs, and her father laughs with her.`,
        },
        {
          if: { not: 'knew' },
          t: `That evening there is no bell at all. The eight bells in the tower still have no tongues, and for once nobody minds. People stand at their doors for a while and listen to how quiet it is. Somewhere down by the river, a child laughs.`,
        },
        {
          t: `That evening there is no bell at all. The eight bells in the tower still have no tongues, and for once nobody minds. People stand at their doors for a while and listen to how quiet it is. Somewhere down by the river, a child laughs, and her father laughs with her.`,
        },
      ],
    ],
  },
  eight: {
    n: 'The Eight Bells',
    if: { flag: 'end_eight' },
    pages: [
      `Brother Anselm hangs the eight tongues in their bells again, and he swears a good deal while he does it. At dusk, eight people who have never rung a bell before take hold of eight ropes and pull.`,
      `It is a terrible noise, and everybody in Vessen is happy to hear it. All through the valley the dead stop and look about them. They cannot hear the ninth bell any more. They wait a little longer, to be sure. Then they go back and lie down.`,
      `The town can sleep. But now the eight bells have to be rung every night, for ever, and not one night may be missed. There is a list of ringers on the inn door. When the new ringers ask why it is so important, they are only told that it is a tradition.`,
      `The people who were there do not talk about it. But there is a short gap between the seventh bell and the last, and they have all learned to cough in it. If you do not cough, you can hear the girl. She is still ringing: two short strokes, and a rest.`,
    ],
  },
  rope: {
    n: 'The One Who Holds the Rope',
    if: { flag: 'end_rope' },
    pages: [
      `{hero} rings the ninth bell once, only to try it. The sound is very clear, and it goes a long way. All the dead who hear it stop what they are doing and turn round.`,
      `The girl looks at her empty hands. "Will you wait here, then?" she asks. "Instead of me?" She goes off among the furnaces to look for her father, and tries all the doors. After a while nobody can hear her any more.`,
      `The dead wait for an order. {hero} tells them to lie down, and all of them lie down at once, from here to the sea. Vessen is saved, exactly as promised. {hero} means to let go of the rope after that, and does not do it.`,
      `Odile Marrick sends the money down on the kitchen hoist. It comes up again untouched. The ninth bell does not ring any more. But some nights the whole valley wakes at the same moment and lies still in the dark, because {hero} is still down there, and still holding the rope.`,
    ],
  },
  break: {
    n: 'The Broken Bell',
    if: { flag: 'end_break' },
    pages: [
      `It takes eleven blows. At the last of them the ninth bell gives a cry that rattles every window in Vessen, and it splits from top to bottom.`,
      `The dead fall where they stand, on the stairs and in the lanes, some with their hands still raised to knock. It is not a peaceful end, but they do not get up again. Edda Harrow works until the spring to bury them all once more, and she is gentle with every one of them.`,
      `The party looks for the girl for a long time, and does not find her. The rope is still swinging. Beside it is one wet footprint on the stone, and it takes a whole day to dry.`,
      `People can sleep again, and they are grateful. Bastien makes the pieces of the bell into door hinges. But on some nights, very late, all the doors in Vessen move by themselves: twice, and then a rest. The girl is still looking for her father.`,
    ],
  },
};

/** What became of the others. Each of them is one paragraph, told after the ending if its condition holds. */
export const AFTER = [
  {
    if: { flag: 'written' },
    t: `In the burial book of Vessen, a number has been struck out. Above it, in Miss CJ's handwriting, it says, "Ysolde Morrow, aged nine." Miss CJ has found six more people in the book who only have a number, and she is trying to find out their names.`,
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
    t: `Every evening, at bedtime, somebody goes down and says good night at the thirty-one small beds. The children are at rest now, and they do not answer, but nobody wants to stop.`,
  },
  {
    if: { flag: 'jem' },
    t: `Jem Wick takes over the stables at the inn. Every Sunday he takes flowers to the grave of his parents, and tells them everything, even the things that they would have scolded him for.`,
  },
  {
    if: { flag: 'tobin' },
    t: `Tobin Orr makes his first good hinge that winter. His uncle looks at it for a long time and says that he has seen worse. From Bastien that is high praise, and Tobin tells people about it for years.`,
  },
  {
    if: { flag: 'toldsoldiers' },
    t: `Odile Marrick has hung the four letters in a frame in her hall, with the names of the nine soldiers under them. On the first night of every winter she reads the names aloud, before anybody is allowed to eat.`,
  },
  {
    if: { flag: 'knew', not: 'end_home' },
    t: `Halvard Morrow is found a few steps from the rope, face down, with one bronze hand held out in front of him. He had crawled the whole way from the furnace.`,
  },
  {
    if: { flag: 'childtold' },
    t: `Pell's mother is at rest, and nobody comes at night to straighten the jars in his shop. He does it himself now, every evening. Then he says good night to her, and puts a lamp in the window all the same.`,
  },
  {
    if: { flag: 'giftdoors' },
    t: `Every house in Vessen has a new oak door with a brass knocker. For a long time people are afraid whenever somebody knocks. Then, one evening in May, it is only a neighbour who wants to borrow an egg, and nobody is afraid any more.`,
  },
  {
    if: { flag: 'giftgrain' },
    t: `Three carts of grain come over the hill from Carrow before the snow has melted. Nobody in Vessen goes hungry that spring. The families who fled to the hills hear of it, and come back to live in the town.`,
  },
  {
    if: { flag: 'giftschool' },
    t: `The school has a roof, a stove, and eleven new pupils. The first thing that Miss CJ teaches every one of them is what to do if they are ever lost. Stay where you are, she says, and make a noise, and somebody will come.`,
  },
  {
    if: { fame: 1 },
    t: `The people of Vessen talk about the party for years, and most of all about who was helped, and who was told the truth. Two children who are born that spring are named after {hero}.`,
  },
  {
    if: { fame: -1 },
    t: `Vessen can sleep again, and the people are glad of it. But they have heard how the party behaved down there, and they do not like to talk about it. When somebody asks who saved the town, they only say that it was strangers.`,
  },
  {
    if: { flag: 'kind' },
    t: `Odile only ever counted out half of the money. She had put the rest aside for seed on the first evening. "I could see that you meant it," she says.`,
  },
];

// ---- helpers ----

/** A boss has fallen as soon as the room is cleared, even if the words afterwards were never read. */
export function fallen(S, id) {
  const d = BOSS[id].depth;
  return !!(S?.flags?.[id] || S?.flags?.['boss' + d] || S?.levels?.[d]?.rooms?.some(q => q.kind === 'boss' && q.cleared));
}
const has = (S, f) => (BOSS[f] ? fallen(S, f) : !!S?.flags?.[f]);
const hero = S => leaderOf(S?.party)?.name || 'The stranger';
/** In the pixel version everybody is. The 3D version asks here as well, and gives whoever has fallen no hit points. */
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
  if (c.fame && standingOf(S) !== c.fame) return false;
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
  return (o?.need?.cls ? L[0] : leaderOf(S?.party)) || null;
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
  if (typeof node.t === 'string') return undefined;
  const q = node.t.find(t => check(t.if, S)),
    brief = S.talk?.brief;
  // Somebody who went down before they came to Odile hears her welcome in place of the greeting that would be due.
  return q && (!brief || brief === q.b) ? q : node.t.find(t => t.t === brief);
};

/** What Odile says to somebody she has never met. `due` is set if her greeting would be another one, because the party went down before it came to her. */
export function welcomeOf(S) {
  const L = TALK.odile.nodes.a.t,
    q = L.find(t => t.re === 'what' && check(t.if, S));
  return { t: q.t, due: L.find(t => check(t.if, S)) !== q };
}

/** What the saved game calls the text that is shown here now. One place can have several, and each is new until it has been read. */
const heardAs = (node, S) => {
  const L = typeof node.t === 'string' ? [{}] : node.t,
    i = L.findIndex(q => check(q.if, S));
  return `${node.at}:${L[i]?.k ?? L.slice(0, i).filter(q => !q.k).length}`;
};
/** Whether somebody in town has something to say that has not been heard: a new greeting, or an answer that only what the party has done has opened. */
export const hasNews = (S, id) => {
  if ((id === 'innkeeper' && waiting(S)) || (id === 'pell' && calls(S))) return true;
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
    stands = standingOf(S),
    L = first ? (stands > 0 && talk.liked) || (stands < 0 && talk.wary) || talk.back : talk.again;
  let brief = null;
  if (k === talk.start && L && (!first || H[at])) {
    const n = `${talk.id}*${first ? 'back' : 'again'}`;
    brief = remind() || L[(H[n] || 0) % L.length];
    if (L.includes(brief)) H[n] = (H[n] || 0) + 1;
  } else {
    if (H[at]) brief = remind();
    H[at] = 1;
  }
  // Odile pays what her letter promised, once. A party that has been down there before it meets her is greeted and paid all the same.
  if (first && talk.id === 'odile' && !S.flags?.[WELCOME.flag]) {
    const { t, due } = welcomeOf(S);
    if (due) {
      brief = t;
      H['odile/a:5'] = 1;
    }
    S.flags = { ...S.flags, [WELCOME.flag]: 1 };
    S.gold = (S.gold || 0) + WELCOME.gold;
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
  const all = node.o.map((o, i) => ({ o, i })).filter(({ o }) => check(o.if, S) && (!o.need?.flag || has(S, o.need.flag))),
    g = greeting(node, S),
    reply = all.filter(({ o }) => (g?.re && o.re === g.re) || (g?.only && o.to === g.only)),
    L = reply.length ? reply : all.filter(({ o }) => !o.re);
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
  return b
    ? a === 'past'
      ? PAST[b] || null
      : a === 'lesson'
        ? LESSON[b] || null
        : BOSS[a]?.[b] || TALES[a]?.[b] || null
    : TALK[a] || EVENTS[a] || null;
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
    if (!S.deepest && S.party.length === 1) return 'Go to the inn, and hire some help.';
    if (f('tam') && !f('ringback')) return "Give Tam's wedding ring to Edda Harrow, the gravedigger.";
    if (C && !f('paid2')) return 'Tell Odile Marrick who is ringing the bell.';
    if (P && !C && !f('paid1')) return 'Tell Odile Marrick that Prior Aldous has fallen, and be paid.';
    if (C && f('shoe') && !f('name')) return "Show the little shoe to Miss CJ. She can find the girl's name.";
    if (S.party.length < 2) return 'Go to the inn, and hire some help.';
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
