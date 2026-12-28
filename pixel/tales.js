// The stories of the people for hire, as plain data, with the few pure helpers that read it.
//
// Each of them is told in three conversations, in the format of story.js:
//   tell    after some fights together, somebody asks for a word. Whatever is answered, `fx: { tale: 'go' }` ends it, unless it waits for later.
//   place   what it was about lies in the halls, on the level that `tale.d` names. Every way out has the effect `tale: 'a'` or `tale: 'b'`, or `later`.
//   last    after another fight or back in town. It depends on how it went, and ends with `tale: 'done'`.
// {own} is the one whose story it is, and an answer with `own: 1` is acted on by nobody else. A condition { end } holds when the story went that way.
//
// Both ends of a story are good ones. A roll decides what it costs, and only the choice decides how it ends, or else reading on would be punished.
// Nothing here may guess the sex of {own}, or say where {own} comes from, because the same story is given to a dwarf and to an elf.
//   cls     the class that it belongs to. Somebody with two classes may have a story of either.
//   room    the place is in a room whose guards have to be beaten first, and that room gets this name.
//   seek, late   for the journal: what is looked for, before "on level 3", and how it ended, as { a, b }.
//   after   the paragraph at the end of the game, as { a, b }.
import { partsOf } from './classes.js';

const go = { tale: 'go' },
  done = { tale: 'done' },
  LATER = { n: 'Not now.', to: null, later: 1 };

export const TALES = {
  reed: {
    cls: 'fighter',
    n: 'Until sundown',
    where: 'The place where Corporal Reed stands guard',
    seek: 'Corporal Reed was left holding a bridge, and was buried in the abbey. {own} would like to be there this time.',
    late: { a: '{own} relieved Corporal Reed, by the book.', b: 'Corporal Reed was told that the sun had gone down.' },
    after: {
      a: `{own} goes to Carrow in the spring, and stands on a bridge there until sundown. Nothing comes. At the end of it {own} salutes the empty road, and goes to find some supper.`,
      b: `A new stone stands in the abbey yard. It says, "Corporal Reed. Held until sundown." {own} paid for it by the letter, and says that it was worth every one.`,
    },
    tell: {
      back: ['"It is about that bridge," says {own}. "It will not take long."'],
      nodes: {
        a: {
          t: `"I held a bridge once," says {own}. "There were two of us. The other was Corporal Reed, who was hurt, and asked to be carried back. I said that we would go at sundown. Those were the orders. It was a long afternoon."`,
          o: [{ n: 'What became of Reed?', to: 'b' }, LATER],
        },
        b: {
          t: `"They buried Reed here. This was the nearest abbey. And now I hear who gets up when that bell rings." {own} turns the helmet round, and looks at one of the dents. "I was not listening, the last time. I should like to be there this time. That is all."`,
          o: [
            { n: 'Then we will look for Corporal Reed.', to: null, fx: go },
            { n: 'Orders are orders. But we will look.', to: null, fx: go },
          ],
        },
      },
    },
    place: {
      back: ['Corporal Reed is still on guard. "Nobody crosses before sundown."'],
      nodes: {
        a: {
          t: `A dead soldier stands across the passage with a spear, very straight, and a little to the left, to spare a bad leg. "Nobody crosses before sundown," says the soldier. {own} has gone quite pale. "That is Reed," {own} says. "That is what I said. Those are my words."`,
          o: [
            {
              n: '{own} relieves the guard, by the book',
              own: 1,
              p: 65,
              check: 'cha',
              ok: {
                say: `"Corporal Reed, I relieve you." The spear comes up in salute. "I stand relieved," says Reed, who has waited eleven years to say it, and lies down. {own} stands guard over the place for a while, although nobody asked for it.`,
                fx: { tale: 'a', xp: 40 },
              },
              bad: {
                say: `{own} forgets the password, and gets the blunt end of the spear for it. Quite right, too. Then Reed looks closer, and starts to laugh, and hands the spear over. "You took your time," says Reed.`,
                fx: { tale: 'a', hp: -5 },
              },
            },
            {
              n: 'Tell Reed that the sun has gone down.',
              ok: {
                say: `It is always dark down here, so it might even be true. "Did we hold it?" asks Reed. "We held it," says {own}. The soldier sits down on the floor, takes both boots off with a long sigh, and does not get up again.`,
                fx: { tale: 'b', xp: 40 },
              },
            },
            LATER,
          ],
        },
      },
    },
    last: {
      nodes: {
        a: {
          t: [
            {
              if: { end: 'a' },
              t: `"I kept thinking what I would say to Reed," says {own}. "I had a whole speech. And then it was four words out of the drill book, and they were the right ones." {own} has knocked the dent out of the helmet. "I do not need it to remember."`,
            },
            {
              t: `"We did not hold it," says {own}. "They came over at noon by the ford, and nobody had told us. I never said so to anybody." {own} thinks about it. "Reed looked so pleased, though. I would do it again. I think that I am allowed that one."`,
            },
          ],
          o: [{ n: 'You were there this time.', to: null, fx: done }],
        },
      },
    },
  },

  wil: {
    cls: 'fighter',
    n: 'Good work, with singing',
    where: 'The room where the new ones sleep',
    room: 'The Beds of the Newly Sworn',
    seek: 'Wil, the younger brother of {own}, has joined those who serve the bell. He must be somewhere among them.',
    late: { a: 'Wil has gone home.', b: 'Wil stayed, to talk the others round.' },
    after: {
      a: `Wil is learning to be a baker. {own} visits on Sundays, eats what has gone wrong, and says that it is delicious. Nobody in that family has ever been able to lie, but Wil is kind enough not to mention it.`,
      b: `Fourteen of the Bell-Sworn walk out of the abbey behind Wil, blinking, and ask the way to various villages. {own} counts them twice, and tells everybody at the inn whose brother that was.`,
    },
    tell: {
      back: ['"It is about my brother," says {own}, and gets out the letter again.'],
      nodes: {
        a: {
          t: `{own} has a letter, folded very small. "It is from my brother Wil. He is nineteen. He writes that he has found good work at last, with meals, and singing. He never says what the work is. And he has drawn something at the bottom. Look."`,
          o: [{ n: 'What has he drawn?', to: 'b' }, LATER],
        },
        b: {
          t: `It is a bell, with a face on it, smiling. "He put faces on everything when he was small," says {own}. "I went to be a soldier, and I told him that I would send for him when I had a house. I have not got a house. So he found somebody else who wanted him."`,
          o: [
            { n: 'We will find him before he finds us.', to: null, fx: go },
            { n: 'And what will you say to him?', to: 'c' },
          ],
        },
        c: {
          t: `"I thought that I would shout," says {own}. "I have been practising. But I always get as far as his name, and then I do not want to shout any more."`,
          o: [{ n: 'That sounds like a good beginning.', to: null, fx: go }],
        },
      },
    },
    place: {
      back: ['Wil is still under his blanket. "Are you still there?" he asks it.'],
      nodes: {
        a: {
          t: `A row of straw beds, and somebody is hiding under the last blanket. The boots stick out. "Wil," says {own}. The blanket says that there is nobody of that name here. Then it says, "Are you very angry?"`,
          o: [
            {
              n: '{own} says sorry first',
              own: 1,
              p: 70,
              check: 'wis',
              ok: {
                say: `"I should have sent for you, house or no house." The blanket thinks this over. Then Wil comes out of it, all elbows, and holds on to {own} for some time. He leaves by the kitchen stairs, with a sandwich, and strict instructions.`,
                fx: { tale: 'a', xp: 50 },
              },
              bad: {
                say: `It comes out as shouting after all. Wil shouts back, and throws a boot, and it is a good throw. After that they both feel better. He leaves by the kitchen stairs, with a sandwich and one boot in his hand.`,
                fx: { tale: 'a', hp: -4 },
              },
            },
            {
              n: 'Ask Wil what he wants to do.',
              ok: {
                say: `Nobody has asked him before. "There are others here like me," he says slowly. "They only came because it was cold. If I go now, nobody will tell them." {own} opens a mouth to say no, and closes it, and gives him the good scarf instead.`,
                fx: { tale: 'b', xp: 50 },
              },
            },
            LATER,
          ],
        },
      },
    },
    last: {
      nodes: {
        a: {
          t: [
            {
              if: { end: 'a' },
              t: `"I have been thinking about a house," says {own}. "Nothing large. Two beds and a stove. With what we earn down here, I could do it by the summer." {own} unfolds the letter, and looks at the smiling bell. "He really cannot draw, you know."`,
            },
            {
              t: `"He is nineteen," says {own}. "At nineteen I walked behind whoever had the flag. And he has gone back in there, without so much as a stick, to talk to people." {own} shakes a proud and very worried head. "I do not know where he gets it from."`,
            },
          ],
          o: [
            { n: 'Leave room on the wall for his drawings.', to: null, if: { end: 'a' }, fx: done },
            { n: 'I think that he gets it from you.', to: null, if: { end: 'b' }, fx: done },
          ],
        },
      },
    },
  },

  fenn: {
    cls: 'paladin',
    n: 'The lamp at Holm',
    where: 'The place where Brother Fenn is looking for a light',
    seek: '{own} once let a lamp go out, and never told Brother Fenn, who is buried in the abbey.',
    late: { a: '{own} has confessed about the lamp. Brother Fenn knew.', b: 'The lamp of Brother Fenn is burning again.' },
    after: {
      a: `The lamp at Holm is lit again every evening. {own} has had a small notice put up beside it. It says, "If you are tired, sleep. Somebody will light it in the morning."`,
      b: `{own} still wakes up in the middle of every night and looks to see whether a lamp is burning. There always is one. Nobody at the inn will say who lights it.`,
    },
    tell: {
      back: ['"There is something that I ought to confess," says {own}, sitting up very straight.'],
      nodes: {
        a: {
          t: `"I do not lie," says {own}. "People think that it is a vow. It is not. It is because of a lamp." It was in the chapel at Holm. {own} was fifteen, and had one thing to do, for one night: to keep the lamp alight until the morning.`,
          o: [{ n: 'And it went out?', to: 'b' }, LATER],
        },
        b: {
          t: `"I fell asleep. When I woke, old Brother Fenn was lighting it again. He looked at me, and said good morning. I said that it had been a quiet night." {own} is red to the ears. "I have told the truth every day since. But I never told him. And he is buried down here."`,
          o: [
            { n: 'Then we had better find him.', to: null, fx: go },
            { n: 'It was only a lamp.', to: 'c' },
          ],
        },
        c: {
          t: `"Yes," says {own}. "That is what makes it so hard to bring up."`,
          o: [{ n: 'We will keep our eyes open for him.', to: null, fx: go }],
        },
      },
    },
    place: {
      back: ['Brother Fenn is still trying to strike a light, and patting his sleeves.'],
      nodes: {
        a: {
          t: `A small dead monk is going round and round with a lamp, looking for something to light it with. He pats his sleeves, and then he pats them again. "It is no good," he says. "It has gone out, and it was my turn." {own} is standing as stiff as a post.`,
          o: [
            {
              n: '{own} tells him the truth about that night',
              own: 1,
              p: 65,
              check: 'cha',
              ok: {
                say: `"Oh, that," says Brother Fenn. "I blew it out. You had been awake for two days, child, and you would not lie down while it burned." He pats {own} on the arm, and goes off to bed, chuckling. The lamp comes on by itself.`,
                fx: { tale: 'a', xp: 40 },
              },
              bad: {
                say: `{own} begins at the beginning, and the beginning is a long way back. It takes most of an hour, on a cold stone floor. "I know," says Fenn at last, very gently. "I blew it out myself. You needed the sleep."`,
                fx: { tale: 'a', hp: -4 },
              },
            },
            {
              n: 'Light the lamp for him, and say no more.',
              ok: {
                say: `{own} fills the lamp and strikes a light, and it burns up clear and yellow. Brother Fenn looks at the flame, and then at {own}, for rather a long time. "Good morning," he says, and winks, and lies down.`,
                fx: { tale: 'b', xp: 40 },
              },
            },
            LATER,
          ],
        },
      },
    },
    last: {
      nodes: {
        a: {
          t: [
            {
              if: { end: 'a' },
              t: `"He blew it out himself," says {own}, for the fourth time. "Fifteen years I have carried that about. I have given my last coin to beggars because of that lamp." There is a pause. "I do not think that I will stop. But I might enjoy it now."`,
            },
            {
              t: `"I did not tell him," says {own}. "I had the words ready. Then I saw how glad he was of the light, and it would only have been for my own sake." {own} frowns. "He winked at me. What do you suppose he meant by that?"`,
            },
          ],
          o: [{ n: 'Get some sleep. We will watch the lamp.', to: null, fx: done }],
        },
      },
    },
  },

  aumery: {
    cls: 'paladin',
    n: 'The horse came back',
    where: 'The place where Sir Aumery is praying',
    room: "Sir Aumery's Last Stand",
    seek: 'Sir Aumery rode to the abbey on the third night, and only the horse came back. {own} was once his squire.',
    late: { a: 'Sir Aumery heard the end of his vow, and is at rest.', b: '{own} has taken over the watch of Sir Aumery, and his sword.' },
    after: {
      a: `The old grey horse lives in the stable at the inn, and is ridden by nobody. On fine days {own} walks beside it, down to the river gate and back, and tells it how the day went.`,
      b: `{own} hangs an old sword over the door of the chapel in Vessen, and it is not for show. Whenever somebody knocks there at night, it is {own} who gets up and opens.`,
    },
    tell: {
      back: ['"You asked about my horse," says {own}. Nobody did, but it is time that somebody did.'],
      nodes: {
        a: {
          t: `"The horse is not mine," says {own}. "It belongs to Sir Aumery, who taught me everything. On the third night he heard about the bell, and he rode here to see who needed help. He was seventy-one. The horse came home on the sixth day. It knew the way."`,
          o: [{ n: 'And nobody has seen him since?', to: 'b' }, LATER],
        },
        b: {
          t: `"He will be near a door," says {own}. "He always stood where the others had to run past him. If he is alive, he is hungry. And if he is not, then he does not know it, because he would think that it was bad manners to stop."`,
          o: [
            { n: 'We will look by the doors.', to: null, fx: go },
            { n: 'You think that he is dead.', to: 'c' },
          ],
        },
        c: {
          t: `"The horse will not eat," says {own}. "It is a sensible horse."`,
          o: [{ n: 'Then we will find him, for both of you.', to: null, fx: go }],
        },
      },
    },
    place: {
      back: ['Sir Aumery is still on his knees, at the same line. "I will stand," he says, "until..."'],
      nodes: {
        a: {
          t: `An old knight kneels by the wall, leaning on his sword. There are eleven of the dead around him, and he has laid every one of them out straight, and folded their hands. He is dead himself. "I will stand," he says, "until..." He stops. "I will stand, until..."`,
          o: [
            {
              n: '{own} kneels down and says the vow with him',
              own: 1,
              p: 65,
              check: 'wis',
              ok: {
                say: `"I will stand until I am relieved," says {own}, "and then I will rest, and be glad of it." The old man listens to that last part twice. "I always forgot there was more," he says. His hands come off the sword. He was smiling.`,
                fx: { tale: 'a', blessed: 1 },
              },
              bad: {
                say: `{own} gets the middle of it wrong. Sir Aumery makes {own} say it again from the start, on both knees, with a straight back, until it is right. It is just like old times. Then he puts down his sword, and is gone.`,
                fx: { tale: 'a', hp: -4 },
              },
            },
            {
              n: 'Tell him that somebody else has the watch now.',
              ok: {
                say: `He looks up at {own}, and at how {own} is standing, and nudges one foot a little further out. "Better," he says. He holds out the sword with the handle first. By the time {own} has taken it, there is nobody on the other end.`,
                fx: { tale: 'b', xp: 50 },
              },
            },
            LATER,
          ],
        },
      },
    },
    last: {
      nodes: {
        a: {
          t: [
            {
              if: { end: 'a' },
              t: `"He taught me that vow," says {own}. "He always stopped after the standing. I thought that was all of it, until I read it for myself." {own} rubs both knees. "I am going to learn the second half properly. I have never been any good at it."`,
            },
            {
              t: `{own} has cleaned the old sword, and is not wearing it. "It is too heavy for me," says {own}. "It was too heavy for him as well, these last ten years, and he never said. I will carry it as far as a chapel door. I think that is what it is for."`,
            },
          ],
          o: [{ n: 'We should tell the horse.', to: null, fx: done }],
        },
      },
    },
  },

  bracken: {
    cls: 'ranger',
    n: 'A dog called Bracken',
    where: 'The place where a dog is keeping watch',
    seek: 'Bracken, the dog of {own}, ran into the abbey after the tracks, and has not come out.',
    late: { a: 'Bracken has gone up to the inn, to be fed.', b: 'Bracken has stayed with the shepherd.' },
    after: {
      a: `Bracken sleeps on the feet of {own}, wherever {own} sleeps. The dog has grown fat on what the inn gives away. Every night, at the hour when the bell used to ring, one ear goes up, and then it goes down again.`,
      b: `In the spring a dog comes out of the abbey gate, a little stiff, and lies down across the boots of {own} as if nothing had happened. It smells of sheep. There has not been a sheep in that abbey for a hundred years.`,
    },
    tell: {
      back: ['{own} is whistling again, and listening. "It is about Bracken," says {own}.'],
      nodes: {
        a: {
          t: `Whenever the party stops, {own} whistles, two notes, very quietly, and listens. "It is for my dog," says {own}, when it can no longer be helped. "I always say that I hunted alone for years. I never count Bracken. Bracken would be offended."`,
          o: [{ n: 'Where is Bracken now?', to: 'b' }, LATER],
        },
        b: {
          t: `"In here. We followed the tracks to the gate, and I stopped to think about it, and Bracken did not." {own} looks along the hall. "That was twelve nights ago. There are paw prints on the stairs. They go down, and they are not running. That is a dog who has found some work to do."`,
          o: [
            { n: 'We will follow the paw prints.', to: null, fx: go },
            { n: 'Whistle again. We will wait.', to: null, fx: go },
          ],
        },
      },
    },
    place: {
      back: ['Bracken thumps the floor with her tail, and stays where she is.'],
      nodes: {
        a: {
          t: `A brown dog is lying against the wall with her head on a dead man's knee. He was a shepherd, to judge by the crook. He is stroking her ears, slowly, over and over. When she sees {own}, her whole back half begins to wag. The front half does not get up.`,
          o: [
            {
              n: '{own} asks the shepherd for his leave',
              own: 1,
              p: 65,
              check: 'wis',
              ok: {
                say: `The dead man considers {own}, and the dog, and which way the ears are pointing. Then he takes his hand away. He gives a whistle of his own, three notes, and Bracken is up and leaning on {own} so hard that they both nearly fall over.`,
                fx: { tale: 'a', xp: 40 },
              },
              bad: {
                say: `He does not want to. There is a crook, and a short argument with it. It is Bracken who settles things. She licks the dead man's hand all over, very thoroughly, to say goodbye. After that he lets go by himself.`,
                fx: { tale: 'a', hp: -5 },
              },
            },
            {
              n: 'Let her finish her work.',
              ok: {
                say: `"He is not used to being dead," says {own}. "She can tell. She was the same with me, when I had the fever." {own} leaves her the ham, and a blanket, and shows her twice which way is out. She knows. She is only being polite.`,
                fx: { tale: 'b', xp: 40 },
              },
            },
            LATER,
          ],
        },
      },
    },
    last: {
      nodes: {
        a: {
          t: [
            {
              if: { end: 'a' },
              t: `"She is at the inn," says {own}. "She has eaten a pie, and it was not her pie. I have paid for it." For once {own} is not listening for anything. "I did not whistle for her, you know, all those nights. I whistled so that she would know where I was."`,
            },
            {
              t: `"I keep turning round to tell her things," says {own}. "People think that you train a dog. You do not. You go about together, and after some years one of you is better for it." {own} whistles the two notes, and far below something barks, once. "There. She is busy."`,
            },
          ],
          o: [{ n: 'That is a good dog.', to: null, fx: done }],
        },
      },
    },
  },

  marit: {
    cls: 'ranger',
    n: 'One set of warm feet',
    where: 'The place where the tracks of Marit Aske end',
    room: 'The House of the Askes',
    seek: 'One of the tracks into the abbey was made by somebody alive. {own} wants to know whose it is.',
    late: { a: 'Marit Aske has gone home.', b: 'Marit Aske is staying until her husband has fallen asleep.' },
    after: {
      a: `There is smoke from the chimney of the Aske farm again. {own} was asked in to supper there, and has been back twice since, to look at the roof. There is nothing wrong with the roof.`,
      b: `Marit Aske comes up on the first day of the thaw with her knitting under her arm. {own} is sitting on the wall by the gate. "He dropped off in the middle of a sentence," she says. "It was one of mine."`,
    },
    tell: {
      back: ['"I was going to tell you about those tracks," says {own}.'],
      nodes: {
        a: {
          t: `"I followed the tracks back to this abbey, before we met," says {own}. "There were hundreds, and all of them were cold. The dead do not melt the snow. But one set did. Small boots, new heels. Somebody alive walked in here in the middle of them."`,
          o: [{ n: 'Was somebody taken?', to: 'b' }, LATER],
        },
        b: {
          t: `"No. Nobody was pulling. There was a pair of big bare feet beside the boots, and the two of them kept in step. They even stopped to look at the river." {own} shrugs. "I can read anything that walks. But I cannot make sense of that, and I do not like to leave it."`,
          o: [
            { n: 'We will see where the tracks end.', to: null, fx: go },
            { n: 'I think that I can make sense of it.', to: 'c' },
          ],
        },
        c: {
          t: `{own} thinks about it for some time. "Oh," says {own}, and pulls the hood down a little. "Then somebody ought to look in on them."`,
          o: [{ n: 'We will.', to: null, fx: go }],
        },
      },
    },
    place: {
      back: ['"You again," says Marit Aske. "Mind the wool."'],
      nodes: {
        a: {
          t: `Somebody has swept the floor, and made a table out of a tomb. A woman with grey plaits is knitting beside a candle. The dead man opposite holds the wool for her on his two hands. "Wipe your feet," she says. "I am Marit Aske. This is my husband. He knocked, so I got my coat."`,
          o: [
            {
              n: '{own} tells her how the farm is without her',
              own: 1,
              p: 65,
              check: 'cha',
              ok: {
                say: `The well, the goat, the neighbour who feeds it and calls it by the wrong name. "What does she call it?" asks Marit sharply. The dead man puts down the wool, and holds out her coat for her. She kisses him, and lets {own} show her the way.`,
                fx: { tale: 'a', gold: 40 },
              },
              bad: {
                say: `She is halfway into the coat when she decides that she is being managed, and {own} is chased twice round the tomb with a needle. The dead man laughs until his jaw comes off. That does it. She goes home. It takes a while.`,
                fx: { tale: 'a', hp: -4 },
              },
            },
            {
              n: 'Leave them bread, and let them be.',
              ok: {
                say: `"He was never any good at going to bed alone," says Marit. "I will come up when he has dropped off." {own} leaves her bread, and candles, and marks the way to the stairs in chalk, with small neat arrows, all the way up.`,
                fx: { tale: 'b', xp: 50 },
              },
            },
            LATER,
          ],
        },
      },
    },
    last: {
      nodes: {
        a: {
          t: [
            {
              if: { end: 'a' },
              t: `"She walked in front the whole way to the stairs," says {own}, "and told me about my posture. At the gate she stopped, and I looked somewhere else for a bit." {own} coughs. "I have lived in woods for years because nobody there asks how you are. She asked. Three times."`,
            },
            {
              t: `"I went back to look at the chalk," says {own}. "Somebody has drawn a small heart after the last arrow. It is on the inside of the wall, so it was one of them." {own} thinks. "I can read anything that walks. I should have known that one straight away."`,
            },
          ],
          o: [
            { n: 'You could go and ask her how she is.', to: null, if: { end: 'a' }, fx: done },
            { n: 'You can read them now.', to: null, if: { end: 'b' }, fx: done },
          ],
        },
      },
    },
  },

  boards: {
    cls: 'cleric',
    n: 'The wrong board',
    where: 'The place where two men are quarrelling about a grave',
    seek: 'In the week of the fever {own} buried two men, and is no longer sure which of them was which.',
    late: { a: 'Harl and Dunstan have each got their own name back.', b: 'Harl and Dunstan have decided to share a grave.' },
    after: {
      a: `Two boards in the churchyard have changed places. {own} painted both of them again by hand, and has asked Edda Harrow to check the spelling.`,
      b: `{own} has painted one board with two names, and a line drawn down the middle. Edda Harrow says that she can hear them on quiet evenings. They are getting on much better, now that there is something to complain about.`,
    },
    tell: {
      back: ['"It is about two graves," says {own}. "I shall say it quickly."'],
      nodes: {
        a: {
          t: `"I buried some of these people myself," says {own}. "And I made a mess of it. There was a week of fever. I had not slept, and I had two men, and two boards with names on them. And I had put both boards down to blow my nose."`,
          o: [{ n: 'You do not know which was which.', to: 'b' }, LATER],
        },
        b: {
          t: `"Harl and Dunstan. I have prayed for Harl over Dunstan for six years. Or not. They were neighbours, and they could not stand each other. I have not had a peaceful night since those graves came open. They will have read the boards on the way out."`,
          o: [
            { n: 'We will find them, and you will ask.', to: null, fx: go },
            { n: 'They may have forgotten all about it.', to: 'c' },
          ],
        },
        c: {
          t: `"Dunstan went to court about a hedge," says {own}. "For nineteen years."`,
          o: [{ n: 'Then we will listen for shouting.', to: null, fx: go }],
        },
      },
    },
    place: {
      back: ['"Mine!" says one dead man. "Mine!" says the other. They have been at it all this time.'],
      nodes: {
        a: {
          t: `Two dead men are pulling at the ends of a grave board. "It says Harl!" shouts one. "It was on top of me!" shouts the other. Then both of them see {own}, and stop, and point. "You," they say together. It is the first thing that they have ever agreed on.`,
          o: [
            {
              n: '{own} owns up, and asks who is who',
              own: 1,
              p: 65,
              check: 'wis',
              ok: {
                say: `It takes courage, and it takes a story about a hedge that only one of them tells with his teeth clenched. That one is Dunstan. {own} gives each of them his own name, and says the whole prayer again, twice, and slowly. They listen very politely.`,
                fx: { tale: 'a', blessed: 1 },
              },
              bad: {
                say: `{own} guesses, and guesses wrong, and both ends of the board come round at once. But that is at least an honest answer. {own} says the prayers again from the floor, one for each, with the right names. Nobody interrupts.`,
                fx: { tale: 'a', hp: -5 },
              },
            },
            {
              n: 'Suggest that they share.',
              ok: {
                say: `There is an awful silence. "With him?" says Harl. "With him?" says Dunstan. Then they begin to talk about who would have the left side. {own} creeps away backwards. They have not had so much to look forward to in years.`,
                fx: { tale: 'b', xp: 40 },
              },
            },
            LATER,
          ],
        },
      },
    },
    last: {
      nodes: {
        a: {
          t: [
            {
              if: { end: 'a' },
              t: `"I thought that I would feel forgiven," says {own}. "I only feel tired. In a good way, like after washing a floor." {own} has two small boards ready, and a pot of paint. "I am going to write the names on first, this time. Then I shall blow my nose."`,
            },
            {
              t: `"I came down here to put right a mistake," says {own}, "and they have taken it off my hands, and made something out of it." There is a snort that a kinder person would call a cough. "Six years of bad nights. And they only wanted somebody to quarrel with."`,
            },
          ],
          o: [{ n: 'You came down here to tell them. That counts.', to: null, fx: done }],
        },
      },
    },
  },

  dunn: {
    cls: 'cleric',
    n: 'The man I healed',
    where: 'The place where Dunn has crawled to',
    room: "Dunn's Hiding Place",
    seek: '{own} once healed a robber called Dunn, who went on robbing. He has been seen going into the abbey with a sack.',
    late: { a: '{own} healed Dunn a second time.', b: 'Dunn went away with a bandage, and without his sack.' },
    after: {
      a: `In the summer a man with a limp comes to the chapel, and mends the roof, and will not take any money. He does not give his name. {own} holds the ladder, and does not ask for it.`,
      b: `Eleven people in four villages find something on their doorstep that they had long given up: a clock, a pair of silver spoons, a wedding ring. {own} was up very early that week.`,
    },
    tell: {
      back: ['"I was going to tell you about Dunn," says {own}.'],
      nodes: {
        a: {
          t: `"I can close wounds," says {own}. "I say it as if it were always a good thing. Two winters ago they brought me a man with a knife in him. His name was Dunn. I sat up with him for five nights, and I was so proud when he walked out of the door."`,
          o: [{ n: 'What did he do then?', to: 'b' }, LATER],
        },
        b: {
          t: `"He robbed the farm next to the chapel, and three more that month. He hurt an old man over a clock." {own} looks at two empty hands. "I did that, in a way. And now Joss says that a man with a sack and a scar went in at the abbey gate, a day before we did."`,
          o: [
            { n: 'We will find him.', to: null, fx: go },
            { n: 'What will you do, if we find him?', to: 'c' },
          ],
        },
        c: {
          t: `"I have written two sermons about it," says {own}, "and they do not agree."`,
          o: [{ n: 'Then we will see which of them fits.', to: null, fx: go }],
        },
      },
    },
    place: {
      back: ['Dunn is still lying across his sack. "Come to have another look?" he asks.'],
      nodes: {
        a: {
          t: `A man lies curled round a sack, with a scar on one side of him, and a new hole in the other. "Oh, no," he says, when he sees who it is. "Not you." Then he tries to laugh, and it hurts him. "Go on, then. You are going to be good at me again, are you?"`,
          o: [
            {
              n: '{own} heals him, all the same',
              own: 1,
              p: 70,
              check: 'wis',
              ok: {
                say: `It takes all night, and neither of them says a word. In the morning Dunn gets up, and looks at the sack, and leaves it where it is. "Why?" he asks from the door. "Because you were bleeding," says {own}. He seems to find that hard to carry.`,
                fx: { tale: 'a', gold: 50 },
              },
              bad: {
                say: `The wound has gone bad, and {own} has to put a good deal into it that will be missed later. Dunn watches all of it. In the end he pushes the sack across with one foot. "Take it," he says. "I cannot carry that as well."`,
                fx: { tale: 'a', hp: -8, gold: 50 },
              },
            },
            {
              n: 'Bandage him, and take the sack back.',
              ok: {
                say: `{own} ties a good tight bandage, and says how often to change it. "You will live, if you lie still for a month, and nobody can rob a farm lying down." Then {own} picks up the sack. Dunn swears for some time. He does lie still, though.`,
                fx: { tale: 'b', xp: 50 },
              },
            },
            LATER,
          ],
        },
      },
    },
    last: {
      nodes: {
        a: {
          t: [
            {
              if: { end: 'a' },
              t: `"He may well do it again," says {own}. "I lay awake over that, and then I noticed that I had been asleep. I do not get to choose what they do with it. I only get to choose whether there is somebody at the door with a bandage." That appears to be the third sermon.`,
            },
            {
              t: `{own} has a list. "The clock is from the Bray farm. The spoons are from the mill. The ring I have still to find out." It is a long list, and {own} is enjoying it. "I always thought that mercy was the soft part of the work. It has a great many addresses in it."`,
            },
          ],
          o: [{ n: 'That sounds like the right sermon.', to: null, fx: done }],
        },
      },
    },
  },

  kit: {
    cls: 'thief',
    n: 'The lookout',
    where: 'The strongroom that Kit is locked in',
    room: 'The Counting House',
    seek: 'Kit went in for the gold of the monks, while {own} was the lookout. {own} heard a noise, and ran.',
    late: { a: 'Kit is free, and knows who ran.', b: 'Kit is free, and thinks that {own} fetched help.' },
    after: {
      a: `Kit and {own} are in business again. It is a locksmith's shop, with a sign, and regular hours. It is Kit who keeps the lookout now, and it is always Kit who brings that up.`,
      b: `Kit tells the story in every inn from here to the coast: how {own} went for help, and came back through all those dead. It gets better every year. {own} always goes out for some air before the end.`,
    },
    tell: {
      back: ['"It is about a friend of mine," says {own}, and looks to see who is listening.'],
      nodes: {
        a: {
          t: `"I have not been quite honest with you," says {own}. "I know. Try to look surprised." For once there is no smile behind it. "I was here before, on the tenth night, with a friend. Kit does the locks, and I am the lookout. There was talk of gold."`,
          o: [{ n: 'Where is Kit now?', to: 'b' }, LATER],
        },
        b: {
          t: `"That is just it. I heard something on the stairs. A lookout has one thing to do, and it is to whistle. I did not whistle. I ran. I was over the river before I noticed that I was by myself." {own} counts the exits again, without looking at them. "I did not hire on for the money."`,
          o: [
            { n: 'We will find Kit.', to: null, fx: go },
            { n: 'You came back. Most would not.', to: null, fx: go },
          ],
        },
      },
    },
    place: {
      back: ['"Hello?" says the strongroom. "Did somebody go away again?"'],
      nodes: {
        a: {
          t: `Behind an iron door, somebody is singing, badly, about a sailor. {own} goes white, and then red. "Is somebody there?" calls the voice. "I have been in here for a month! There is nothing but wine and wafers! I am sick of wafers!" The lock has jammed from the inside.`,
          o: [
            {
              n: '{own} picks the lock, and tells Kit who ran',
              own: 1,
              p: 65,
              check: 'dex',
              ok: {
                say: `The door opens. {own} says it all in one breath, looking at the floor. Kit is quiet for a moment. "I know you ran," says Kit. "I heard you. You run like a cow." Then there is a good deal of hugging. The pockets of both have been picked by the end of it.`,
                fx: { tale: 'a', gold: 60 },
              },
              bad: {
                say: `The lock bites, as old ones do. {own} confesses through the keyhole, with a finger stuck in it. "I know," says the voice, after a while. "I heard you go. Left a bit. Now push." The door opens, and Kit is grinning all over a thin face.`,
                fx: { tale: 'a', hp: -4, gold: 60 },
              },
            },
            {
              n: 'Break the door, and say that {own} fetched help.',
              ok: {
                say: `"I knew it!" shouts Kit, and falls on {own}, and will not let go. "I told the wine so every day. I said, somebody has gone for help!" Over Kit's shoulder {own} looks at the party. It is a look that says thank you, and also that this will hurt for years.`,
                fx: { tale: 'b', gold: 60 },
              },
            },
            LATER,
          ],
        },
      },
    },
    last: {
      nodes: {
        a: {
          t: [
            {
              if: { end: 'a' },
              t: `"Kit is not even angry," says {own}. "I was ready for angry. I had three excuses, and one of them had a limp in it." {own} sits down with a wall behind, and then moves, and sits with a friend behind instead. "I heard something on the stairs just now. I whistled. Did you notice?"`,
            },
            {
              t: `"I ought to thank you," says {own}. "You lie very well, for amateurs." A coin goes over the knuckles, and back. "I shall tell Kit myself, one day. When we are old, and I am sitting nearer to the door." The coin stops. "No. Sooner than that."`,
            },
          ],
          o: [
            { n: 'We noticed.', to: null, if: { end: 'a' }, fx: done },
            { n: 'Sooner would be better.', to: null, if: { end: 'b' }, fx: done },
          ],
        },
      },
    },
  },

  crane: {
    cls: 'thief',
    n: 'The first thing I stole',
    where: 'The place where Widow Crane is going through the drawers',
    seek: 'As a child {own} stole a music box from Widow Crane, who has got up again and is looking for it.',
    late: { a: 'Widow Crane has her music box back, and an apology with it.', b: 'Widow Crane found her music box in the last drawer.' },
    after: {
      a: `{own} pays for things now, and finds it very strange. "You just give them the money," {own} tells people, "and they let you have it." The shopkeepers of Vessen still count their spoons, out of habit.`,
      b: `All over the valley, people find things that they had lost, always in the last place where they look. Nobody knows who does it. {own} says that it is much harder than taking them, and far more fun.`,
    },
    tell: {
      back: ['"Do you want to hear about the music box, or not?" asks {own}.'],
      nodes: {
        a: {
          t: `{own} has a small music box, and turns it over and over, and never winds it up. "The first thing that I ever stole," says {own}. "I was seven. I have stolen better things since, and sold them all. Nobody ever wanted this one. It plays three notes, and then it sticks."`,
          o: [{ n: 'Who did it belong to?', to: 'b' }, LATER],
        },
        b: {
          t: `"A Mrs Crane, a widow, in Tanner's Row. She used to give me apples. She turned the whole house upside down for it, and I sat there eating an apple and helped her look." {own} puts it away. "She is buried here. They say that she goes from house to house now, and opens drawers."`,
          o: [
            { n: 'Then you had better bring it back.', to: null, fx: go },
            { n: 'I thought that they were looking for a child.', to: 'c' },
          ],
        },
        c: {
          t: `"The others are," says {own}. "But she does it so thoroughly. And she always leaves an apple."`,
          o: [{ n: 'We will look out for apples.', to: null, fx: go }],
        },
      },
    },
    place: {
      back: ['Widow Crane has started again with the top drawer.'],
      nodes: {
        a: {
          t: `A tiny dead woman in an apron is standing at a chest of drawers. She opens a drawer, looks in, sighs, and shuts it. There are apples in a bowl. "Good evening, dear," she says to {own}. "You are the one who helped me look. You have not seen it, I suppose?"`,
          o: [
            {
              n: '{own} holds out the music box',
              own: 1,
              p: 65,
              check: 'cha',
              ok: {
                say: `"I took it," says {own}. "I am sorry. I was seven." She winds it up. It plays three notes, and does not stick, and plays all the rest. "I knew that you had it, dear," she says. "I only wondered whether you did." She shuts the last drawer, and is gone.`,
                fx: { tale: 'a', xp: 40 },
              },
              bad: {
                say: `She boxes {own} on the ear, and it is a surprisingly good one, for somebody of her size. "Twenty years!" says Widow Crane. Then she gives {own} an apple for being honest, and winds up the box, and dances out through the wall.`,
                fx: { tale: 'a', hp: -4 },
              },
            },
            {
              n: 'Slip it into the last drawer, and help her look.',
              ok: {
                say: `Nobody sees it happen, and the whole party was watching. They look together, drawer by drawer, as they did before. She opens the last one. "Oh!" says Widow Crane. "It was here all the time! And I blamed the cat." {own} has to look at the ceiling.`,
                fx: { tale: 'b', xp: 40 },
              },
            },
            LATER,
          ],
        },
      },
    },
    last: {
      nodes: {
        a: {
          t: [
            {
              if: { end: 'a' },
              t: `"I always said that I never steal from friends," says {own}. "It is a good rule. I made it that same week, when I was seven, and I never told anybody why." {own} has an apple, and looks at it for a while before biting into it. "It is a bit dusty," says {own}. "It is very good."`,
            },
            {
              t: `"That was the best piece of work that I ever did," says {own}. "In and out, and she had her hand on the drawer. And I came away with less than I had before." {own} thinks that over from several sides. "I do not understand it. I would like to do it again."`,
            },
          ],
          o: [{ n: 'We could make an honest thief of you yet.', to: null, fx: done }],
        },
      },
    },
  },

  ember: {
    cls: 'mage',
    n: 'A flame with a name',
    where: 'The place where something small is burning',
    seek: '{own} once made a flame that could think, and it ran away. The dead have been seen warming their hands at something.',
    late: { a: 'Tinder has come back to {own}.', b: 'Tinder has stayed to keep the dead warm.' },
    after: {
      a: `The college has {own} back, on trial. There is a bucket of sand outside the door. Inside, a small flame sits on the edge of the desk, and has to be told not to read over people's shoulders.`,
      b: `When the dead lie down, a small flame goes from grave to grave and looks in on every one. Then it goes to find {own}. The snow in the churchyard melted three weeks early that year.`,
    },
    tell: {
      back: ['"It is about the college," says {own}. "And the fire."'],
      nodes: {
        a: {
          t: `"I was asked to leave the college," says {own}. "It has been rebuilt since. You will draw your own conclusions. It was not a fireball. I made a flame. A very small one, that could think. I called it Tinder. I know. I was tired."`,
          o: [{ n: 'What went wrong?', to: 'b' }, LATER],
        },
        b: {
          t: `"Nothing! It was perfect. It was curious about curtains." {own} looks away. "Everybody shouted. I shouted as well, and it had never been shouted at. It went out through the keyhole, and that was six years ago. I am told that the dead down here warm their hands at something. Dead men do not light fires."`,
          o: [
            { n: 'We will look for a small, clever light.', to: null, fx: go },
            { n: 'And if it is still curious about curtains?', to: 'c' },
          ],
        },
        c: {
          t: `"Then we shall stand well back," says {own}, "and be nice to it. I ought to have tried that the first time."`,
          o: [{ n: 'We will find it.', to: null, fx: go }],
        },
      },
    },
    place: {
      back: ['The small flame peeps out from behind the stone, and ducks again.'],
      nodes: {
        a: {
          t: `Six of the dead sit in a ring, holding out their hands. In the middle, on a bare stone, dances a flame no bigger than a thumb. It is telling them a story, all in shadows on the wall. Then it sees {own}. It shrinks to a spark, and hides behind the stone.`,
          o: [
            {
              n: '{own} calls it by its name',
              own: 1,
              p: 65,
              check: 'int',
              ok: {
                say: `"Tinder," says {own}. "I should not have shouted. You were very good at being a flame." The spark thinks it over. It hops onto a sleeve, and runs up it, and settles on {own}'s shoulder. Nothing is burnt, except for the sleeve.`,
                fx: { tale: 'a', casts: 1 },
              },
              bad: {
                say: `It is so glad to be called that it forgets what it is, and jumps up at {own} like a puppy. The beard, the eyebrows, or whatever was there before, will grow again. "It is all right," says {own}, patting out the smoke. "It is all right. Good flame."`,
                fx: { tale: 'a', hp: -6 },
              },
            },
            {
              n: 'Ask it to stay, and to look after them.',
              ok: {
                say: `It has never been asked to do anything before. It has only been told not to. It grows as tall as a candle with pride, and one of the dead moves up to make room for {own}. The party sits with them until the end of the story. It is about a keyhole.`,
                fx: { tale: 'b', xp: 40 },
              },
            },
            LATER,
          ],
        },
      },
    },
    last: {
      nodes: {
        a: {
          t: [
            {
              if: { end: 'a' },
              t: `"It has asked me nineteen questions since breakfast," says {own}. "I answered every one, and I was not even cross." Something bright looks out of a pocket, and goes in again. "The college wrote that I was careless. I was. But not with the fire. I was careless with Tinder."`,
            },
            {
              t: `"I always wanted to make something that would last," says {own}. "I thought of a tower. Or a theorem." {own} rubs two hands that are quite warm. "Six dead bricklayers would like to know when I am coming back. It has told them about me. Apparently I come out of it rather well."`,
            },
          ],
          o: [{ n: 'It has a good teacher.', to: null, fx: done }],
        },
      },
    },
  },

  quill: {
    cls: 'mage',
    n: 'One good joke',
    where: 'The desk of Magister Quill',
    room: "Magister Quill's Study",
    seek: 'Magister Quill died in the middle of a joke. {own} has been wondering about the end of it ever since.',
    late: { a: 'Magister Quill has got to the end of his joke.', b: '{own} told Magister Quill a better ending.' },
    after: {
      a: `{own} tells the joke at the inn, on the first warm evening of the year. Nobody laughs. {own} waits, with great confidence. At a quarter past three in the morning, all over Vessen, people sit up in bed.`,
      b: `{own} gives lessons at the inn now, on Tuesdays. The pupils learn one spell and one joke in every lesson. It is the jokes that they practise at home, and it is the jokes that people complain about.`,
    },
    tell: {
      back: ['"A bishop, a ferryman and a goose," says {own}. "You will want to know."'],
      nodes: {
        a: {
          t: `"I know a great many spells, and the first half of one joke," says {own}. "My teacher, Magister Quill, never made a joke in his life. And then, on his last evening, he sat up in bed, and said, 'A bishop, a ferryman and a goose come to a river.'"`,
          o: [{ n: 'And then?', to: 'b' }, LATER],
        },
        b: {
          t: `"And then he told it, very well, for ten minutes. The bishop had just got into the boat. He held up one finger, like that, and he died." {own} is still holding up the finger. "He left his books to the abbey, and he is buried beside them. I have tried four hundred endings. None of them has the goose in it."`,
          o: [
            { n: 'We have to know this as well.', to: null, fx: go },
            { n: 'We will find out about the goose.', to: null, fx: go },
          ],
        },
      },
    },
    place: {
      back: ['Magister Quill is still holding up one finger.'],
      nodes: {
        a: {
          t: `A dead man in spectacles is sitting at a desk, with one finger in the air. There is dust on the finger. He sees {own}, and his whole skull lights up. "Ah!" he says. "You have come back! Now, where was I? The bishop has just got into the boat..." He stops. "Oh dear," he says.`,
          o: [
            {
              n: '{own} tells him the joke from the beginning',
              own: 1,
              p: 65,
              check: 'int',
              ok: {
                say: `Word for word, with all the voices. When the bishop gets into the boat, Quill shouts, "And the goose says, 'I thought that he was with you!'" There is a long silence. Then {own} has to sit down on the floor. The old man goes out still laughing.`,
                fx: { tale: 'a', casts: 1 },
              },
              bad: {
                say: `{own} leaves out the ferryman's hat, and has to go back for it, twice. It takes an hour, standing in a draught. "And the goose says, 'I thought that he was with you!'" cries Quill. It was not worth it. It was completely worth it.`,
                fx: { tale: 'a', hp: -4 },
              },
            },
            {
              n: 'Say that {own} has an ending for him.',
              ok: {
                say: `{own} tells him number two hundred and twelve. It has no goose in it, but it does have a second bishop. Quill stares. Then he slaps the desk so hard that his hand comes off. "Better!" he wheezes. "Much better! Write that down!" There is ink in the pot.`,
                fx: { tale: 'b', xp: 50 },
              },
            },
            LATER,
          ],
        },
      },
    },
    last: {
      nodes: {
        a: {
          t: [
            {
              if: { end: 'a' },
              t: `"'I thought that he was with you,'" says {own}, and has to stop walking for a moment. "It is not even clever. He taught me for nine years, and I was afraid of him for eight of them. He just wanted to make me laugh before he went. I could have laughed at the bishop."`,
            },
            {
              t: `"He never once said that my work was good," says {own}. "He used to write 'adequate' at the bottom, in red." {own} unrolls a sheet of paper with a joke on it. At the bottom, in fresh red ink, in a hand that is not very steady, it says, "Good."`,
            },
          ],
          o: [
            { n: 'Tell us the one with the goose again.', to: null, if: { end: 'a' }, fx: done },
            { n: 'Read us the one with the two bishops.', to: null, if: { end: 'b' }, fx: done },
          ],
        },
      },
    },
  },
};

const PARTS = ['tell', 'place', 'last'];
for (const id in TALES)
  for (const k of PARTS) {
    const T = TALES[id][k];
    T.id = `${id}:${k}`;
    T.start = 'a';
    T.n = k === 'place' ? TALES[id].n : '{own}';
    T.who = null;
    T.back ||= [];
    for (const q in T.nodes) T.nodes[q].at = `${T.id}/${q}`;
  }

/** The story that a conversation or a thing in the halls belongs to, or undefined. */
export const taleIn = id => {
  const [a, b] = (id || '').split(':');
  return PARTS.includes(b) && Object.hasOwn(TALES, a) ? a : undefined;
};
/** Everybody who has been with the party and may still come back. */
const known = S => [...(S?.party || []), ...(S?.friends || []), ...(S?.recruits || [])];
/** Whose story it is, wherever that person is now. */
export const ownerOf = (S, tale) => tale && known(S).find(m => m.tale?.id === tale);
/** Whether that person is here, and can do something about it. */
export const isHere = (S, tale) => !!S.party.find(m => m.tale?.id === tale && m.hp > 0);
/** Puts the name of the one whose story it is into a text. */
export const named = (t, m) => t.replaceAll('{own}', m?.name || 'Somebody');

/** How many fights somebody waits before the story is begun, and how many lie between two people who begin. */
export const WAIT = 2;
/** Gives somebody a story who has none, one that nobody has had in this game. It uses no dice, so that nothing else in a game changes because of it. */
export function begin(S, m) {
  if (m.tale || m === S.party[0]) return;
  const parts = partsOf(m.cls),
    L = Object.keys(TALES).filter(id => parts.includes(TALES[id].cls) && !S.told.includes('tale:' + id));
  if (!L.length) return;
  const id = L[(S.seed + S.party.indexOf(m) + S.told.length) % L.length],
    F = S.tally.fights,
    due = Math.max(F, ...S.party.map(q => (q.tale?.at === 0 ? q.tale.due : 0))) + WAIT;
  S.told.push('tale:' + id);
  m.tale = { id, at: 0, due };
}
/** The conversation that somebody of the party would like to have now, as { m, id }, or undefined. Whoever has news from the halls comes first. */
export function wish(S) {
  const F = S.tally.fights,
    ready = m => m.hp > 0 && m.tale && (m.tale.at === 2 ? !S.depth || F >= m.tale.due : m.tale.at === 0 && F >= m.tale.due);
  const m = S.party.filter(ready).sort((a, b) => b.tale.at - a.tale.at)[0];
  return m && { m, id: `${m.tale.id}:${m.tale.at ? 'last' : 'tell'}` };
}
/** The stories that the party knows about, for the journal: { id, n, t, done }. */
export const talesOf = S =>
  known(S)
    .filter(m => m.tale?.at > 0)
    .map(m => {
      const T = TALES[m.tale.id],
        here = S.party.includes(m),
        t =
          m.tale.at === 1
            ? `${T.seek} ${T.where} should be on level ${m.tale.d}.${m.hp <= 0 ? ' But {own} is dead.' : here ? '' : ' But {own} is not with us now.'}`
            : T.late[m.tale.end] + (m.tale.at === 2 ? ' {own} would like to talk about it.' : '');
      return { id: 'tale:' + m.tale.id, n: T.n, t: named(t, m), done: m.tale.at === 3 };
    });
/** What became of those who are still with the party at the end. */
export const talesAfter = S => S.party.filter(m => m.hp > 0 && m.tale?.end).map(m => named(TALES[m.tale.id].after[m.tale.end], m));
