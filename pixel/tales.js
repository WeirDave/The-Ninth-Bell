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
//   strong  the place is the door of a strongroom beside that room, which opens once the story is over: see OMENS['kit:place'] for who is in it.
//   lead    what is said about the level once the party has agreed to look, with {d} for its number.
//   seek, late   for the journal: what is looked for, before "on level 3", and how it ended, as { a, b }.
//   after   the paragraph at the end of the game, as { a, b }.
import { partsOf, leaderOf } from './classes.js';

const go = { tale: 'go' },
  done = { tale: 'done' },
  LATER = { n: 'Not now.', to: null, later: 1 };

export const TALES = {
  reed: {
    cls: 'fighter',
    n: 'Until sundown',
    where: 'The place where Corporal Reed stands guard',
    lead: 'Corporal Reed should be somewhere on level {d}.',
    seek: 'Corporal Reed was left holding a bridge, and was buried in the abbey. {own} would like to be there this time.',
    late: { a: '{own} took over the guard from Corporal Reed.', b: 'Corporal Reed was told that the sun had gone down.' },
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
          t: `"They buried Reed here, because this was the nearest abbey. And now the bell wakes everybody who is buried here." {own} looks at a dent in the old helmet. "Reed asked me for help, and I did not listen. This time I want to be there. That is all."`,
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
          t: `A dead soldier blocks the passage with a spear, standing a little crooked because of a bad leg. "Nobody crosses before sundown," says the soldier. {own} has gone pale. "That is Reed," says {own}. "And that is the order that I gave."`,
          o: [
            {
              n: '{own} takes over the guard from Reed',
              own: 1,
              p: 65,
              check: 'cha',
              ok: {
                say: `"Corporal Reed, I relieve you," says {own}. Reed salutes. "I stand relieved," says Reed, who has waited eleven years for that order, and lies down and is at rest. {own} stays on guard there for a while.`,
                fx: { tale: 'a', xp: 40 },
              },
              bad: {
                say: `{own} gets the words wrong, and Reed strikes with the blunt end of the spear. Then Reed looks closer, sees who it is, and starts to laugh. "You took your time," says Reed, hands over the spear, and is at rest.`,
                fx: { tale: 'a', hp: -5, flag: 'reedwrong' },
              },
            },
            {
              n: 'Tell Reed that the sun has gone down.',
              ok: {
                say: `It is always dark down here, so Reed believes it. "Did we hold the bridge?" asks Reed. "We held it," says {own}. Reed sits down on the floor, takes off both boots with a long sigh, and is at rest.`,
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
              if: { end: 'a', flag: 'reedwrong' },
              t: `"I had prepared a whole speech for Reed," says {own}, "and then I got five words wrong. Reed laughed at me, and took the order anyway." {own} has hammered the dent out of the helmet. "I do not need it any more to remember Reed."`,
            },
            {
              if: { end: 'a' },
              t: `"I had prepared a whole speech for Reed," says {own}. "In the end I only needed five words, the ones for taking over a guard, and they were the right ones." {own} has hammered the dent out of the helmet. "I do not need it any more to remember Reed."`,
            },
            {
              t: `"I lied to Reed," says {own}. "We did not hold the bridge. The enemy had crossed the river somewhere else at noon, and nobody told us. I have never said so to anybody. But Reed was so pleased. I would tell that lie again."`,
            },
          ],
          o: [{ n: 'You could not help Reed at the bridge, but you helped now.', to: null, fx: done }],
        },
      },
    },
  },

  wil: {
    cls: 'fighter',
    n: 'Good work, with singing',
    where: 'The room where the new ones sleep',
    room: 'The Beds of the Newly Sworn',
    lead: 'Wil should be somewhere on level {d}.',
    seek: 'Wil, the younger brother of {own}, has joined those who serve the bell. He must be somewhere among them.',
    late: { a: 'Wil has gone home.', b: 'Wil stayed, to talk the others round.' },
    after: {
      a: `Wil is learning to be a baker. {own} visits him on Sundays, eats the loaves that have gone wrong, and says that they are delicious. Wil knows that it is not true, and he is too kind to say so.`,
      b: `Fourteen of the Bell-Sworn leave the abbey with Wil, and go home to their villages. {own} tells everybody at the inn whose brother that was.`,
    },
    tell: {
      back: ['"It is about my brother," says {own}, and gets out the letter again.'],
      nodes: {
        a: {
          t: `{own} has a letter, folded very small. "It is from my brother Wil. He is nineteen. He writes that he has found good work at last, with meals, and singing. He never says what the work is. And he has drawn something at the bottom. Look."`,
          o: [{ n: 'What has he drawn?', to: 'b' }, LATER],
        },
        b: {
          t: `It is a bell with a smiling face. "He drew faces on everything when he was small," says {own}. "I told him that I would send for him as soon as I had a house. I never had one. So he has joined the people who serve that bell, because they wanted him."`,
          o: [
            { n: 'We will find him before he finds us.', to: null, fx: go },
            { n: 'And what will you say to him?', to: 'c' },
          ],
        },
        c: {
          t: `"I thought that I would shout at him," says {own}. "I have been practising. But whenever I say his name, I am not angry any more."`,
          o: [{ n: 'That sounds like a good beginning.', to: null, fx: go }],
        },
      },
    },
    place: {
      back: ['Wil is still hiding under his blanket. "Are you still there?" he asks.'],
      nodes: {
        a: {
          t: `There is a row of straw beds, and somebody is hiding under the last blanket. The boots stick out. "Wil," says {own}. "There is nobody here called Wil," says a voice under the blanket. Then it asks, "Are you very angry?"`,
          o: [
            {
              n: '{own} says sorry first',
              own: 1,
              p: 70,
              check: 'wis',
              ok: {
                say: `"I should have sent for you, even without a house," says {own}. Wil comes out from under the blanket and hugs {own} for a long time. Then he goes home by the kitchen stairs, with a sandwich.`,
                fx: { tale: 'a', xp: 50 },
              },
              bad: {
                say: `It turns into a quarrel. Wil shouts back and throws a boot, and it hits {own}. After that they both feel better, and they make up. Wil goes home by the kitchen stairs, with a sandwich.`,
                fx: { tale: 'a', hp: -4 },
              },
            },
            {
              n: 'Ask Wil what he wants to do.',
              ok: {
                say: `Nobody has ever asked him that. "There are others here like me," he says. "They only came because they were cold. If I go now, nobody will tell them to leave." {own} would like to say no, but lets him stay, and gives him a warm scarf.`,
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
              t: `"I have been thinking about a house," says {own}. "A small one, with two beds and a stove. With what we earn down here, I could buy it by the summer." {own} looks at the smiling bell in the letter. "He really cannot draw, you know."`,
            },
            {
              t: `"He is only nineteen," says {own}, "and he has gone back in there without a weapon, to talk to people. At his age I only did what I was told." {own} is proud of him, and very worried. "I do not know where he gets it from."`,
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
    lead: 'Brother Fenn should be somewhere on level {d}.',
    seek: '{own} once let a lamp go out, and never told Brother Fenn, who is buried in the abbey.',
    late: { a: '{own} has confessed about the lamp. Brother Fenn knew.', b: 'The lamp of Brother Fenn is burning again.' },
    after: {
      a: `The lamp at Holm is lit again every evening. {own} has put up a small notice beside it. It says, "If you are tired, go to sleep. Somebody will light it again in the morning."`,
      b: `{own} still wakes up in the middle of every night and looks to see whether a lamp is burning. There always is one. Nobody at the inn will say who lights it.`,
    },
    tell: {
      back: ['"There is something that I ought to confess," says {own}, sitting up very straight.'],
      nodes: {
        a: {
          t: `"I never lie," says {own}. "People think that it is a vow, but it is because of a lamp. When I was fifteen, I had to keep the lamp in the chapel at Holm burning for one night. That was all I had to do."`,
          o: [{ n: 'And it went out?', to: 'b' }, LATER],
        },
        b: {
          t: `"I fell asleep. When I woke, old Brother Fenn was lighting it again. He said good morning, and I told him that it had been a quiet night." {own} is red with shame. "I have told the truth every day since. But I never told him, and now he is buried down here."`,
          o: [
            { n: 'Then we had better find him.', to: null, fx: go },
            { n: 'It was only a lamp.', to: 'c' },
          ],
        },
        c: {
          t: `"Yes," says {own}. "That is why I am so ashamed to talk about it."`,
          o: [{ n: 'We will keep our eyes open for him.', to: null, fx: go }],
        },
      },
    },
    place: {
      back: ['Brother Fenn is still looking for something to light his lamp with.'],
      nodes: {
        a: {
          t: `A small dead monk walks round and round with a lamp that has gone out. He looks in his sleeves for something to light it with. "It was my turn to look after it," he says. It is Brother Fenn, and {own} does not dare to move.`,
          o: [
            {
              n: '{own} tells him the truth about that night',
              own: 1,
              p: 65,
              check: 'cha',
              ok: {
                say: `"Oh, that," says Brother Fenn. "I blew it out myself. You had not slept for two days, child, and you would not lie down while it was burning." He pats {own} on the arm, laughs quietly, and goes to his rest. The lamp lights by itself.`,
                fx: { tale: 'a', xp: 40 },
              },
              bad: {
                say: `It takes {own} most of an hour to say it, on a cold stone floor. "I know," says Brother Fenn at last, very gently. "I blew it out myself. You needed the sleep." Then he goes to his rest.`,
                fx: { tale: 'a', hp: -4 },
              },
            },
            {
              n: 'Light the lamp for him, and say no more.',
              ok: {
                say: `{own} fills the lamp and lights it. Brother Fenn looks at the flame, and then at {own}, for a long time. "Good morning," he says, just as he did on that day, and he winks. Then he lies down and is at rest.`,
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
              t: `"He blew it out himself," says {own}, for the fourth time. "For fifteen years I was ashamed because of that lamp. I gave my last coin to beggars because of it. I will go on doing that. But now I can enjoy it."`,
            },
            {
              t: `"I did not tell him," says {own}. "I was going to. Then I saw how glad he was of the light, and I would only have done it to feel better myself. But he winked at me. Do you think that he knew?"`,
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
    lead: 'Sir Aumery should be somewhere on level {d}.',
    seek: 'Sir Aumery rode to the abbey on the third night, and only the horse came back. {own} was once his squire.',
    late: { a: 'Sir Aumery heard the end of his vow, and is at rest.', b: '{own} has taken over the watch of Sir Aumery, and his sword.' },
    after: {
      a: `The old grey horse lives in the stable at the inn, and is ridden by nobody. On fine days {own} walks beside it, down to the river gate and back, and tells it how the day went.`,
      b: `{own} hangs an old sword over the door of the chapel in Vessen, and it is not for show. Whenever somebody knocks there at night, it is {own} who gets up and opens.`,
    },
    tell: {
      back: ['"I want to tell you about my horse," says {own}.'],
      nodes: {
        a: {
          t: `"The horse is not mine," says {own}. "It belongs to Sir Aumery, who taught me everything. On the third night he heard about the bell, and he rode here to see who needed help. He was seventy-one. The horse came home on the sixth day. It knew the way."`,
          o: [{ n: 'And nobody has seen him since?', to: 'b' }, LATER],
        },
        b: {
          t: `"He will be near a door," says {own}. "He always stood there to hold it, so that the others could get away. If he is alive, he is hungry. If he is dead, he has not noticed it. He would think that it was wrong to stop."`,
          o: [
            { n: 'We will look by the doors.', to: null, fx: go },
            { n: 'You think that he is dead.', to: 'c' },
          ],
        },
        c: {
          t: `"The horse will not eat," says {own}. "I think that it knows."`,
          o: [{ n: 'Then we will find him, for both of you.', to: null, fx: go }],
        },
      },
    },
    place: {
      back: ['Sir Aumery is still on his knees, and he still cannot remember the end of his vow.'],
      nodes: {
        a: {
          t: `An old dead knight kneels by the wall, leaning on his sword. It is Sir Aumery. He has laid out eleven of the dead around him and folded their hands. "I will stand," he says, "until..." He cannot remember how his vow goes on. "I will stand, until..."`,
          o: [
            {
              n: '{own} kneels down and says the vow with him',
              own: 1,
              p: 65,
              check: 'wis',
              ok: {
                say: `"I will stand until I am relieved," says {own}, "and then I will rest, and be glad of it." The old man listens. "I always forgot that there was more," he says. He lets go of his sword, smiles, and is at rest.`,
                fx: { tale: 'a', blessed: 1 },
              },
              bad: {
                say: `{own} gets the middle of it wrong. Sir Aumery makes {own} say it again from the start, kneeling on the hard floor, until it is right. It is just like old times. Then he puts down his sword and is at rest.`,
                fx: { tale: 'a', hp: -4 },
              },
            },
            {
              n: 'Tell him that somebody else has the watch now.',
              ok: {
                say: `He looks up at {own} and nods. "Good," he says. He holds out his sword with the handle first. As soon as {own} has taken it, the old knight is gone.`,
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
              t: `"He taught me that vow," says {own}, "but he always stopped after the first half. I only found out later that the second half is about resting. I am going to learn that properly as well. I have never been any good at it."`,
            },
            {
              t: `{own} has cleaned the old sword, but is not wearing it. "It is too heavy for me," says {own}. "It was too heavy for him as well, these last ten years, and he never said so. I will hang it over the door of a chapel."`,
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
    lead: 'Bracken should be somewhere on level {d}.',
    seek: 'Bracken, the dog of {own}, ran into the abbey after the tracks, and has not come out.',
    late: { a: 'Bracken has gone up to the inn, to be fed.', b: 'Bracken has stayed with the shepherd.' },
    after: {
      a: `Bracken sleeps on the feet of {own}, wherever {own} sleeps. The dog has grown fat on what the inn gives away. Every night, at the hour when the bell used to ring, one ear goes up, and then it goes down again.`,
      b: `In the spring Bracken comes out of the abbey gate, a little stiff, and lies down across the boots of {own} as if nothing had happened. She smells of sheep, although there is not one sheep in the abbey.`,
    },
    tell: {
      back: ['{own} is whistling again, and listening. "It is about Bracken," says {own}.'],
      nodes: {
        a: {
          t: `Whenever the party stops, {own} whistles two notes and listens. "It is for my dog," says {own} at last. "I always say that I hunted alone for years. That is not true. Bracken was with me all the time."`,
          o: [{ n: 'Where is Bracken now?', to: 'b' }, LATER],
        },
        b: {
          t: `"In here," says {own}. "We followed the tracks to the gate. I stopped to think, and Bracken ran in. That was twelve nights ago. There are paw prints on the stairs, and they go down. She was not running away from anything. I think that she has found somebody to look after."`,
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
          t: `A brown dog lies against the wall with her head on a dead man's knee. It is Bracken. The dead man was a shepherd, and he is stroking her ears. When she sees {own}, she wags her tail, but she does not get up. She does not want to leave him alone.`,
          o: [
            {
              n: '{own} asks the shepherd to let her go',
              own: 1,
              p: 65,
              check: 'wis',
              ok: {
                say: `The dead man looks at {own}, and then at the dog, and sees that they belong together. He takes his hand away and whistles. Bracken jumps up and runs to {own} so fast that they both nearly fall over.`,
                fx: { tale: 'a', xp: 40 },
              },
              bad: {
                say: `He does not want to, and he hits {own} with his crook. Then Bracken licks the dead man's hand to say goodbye, and after that he lets her go.`,
                fx: { tale: 'a', hp: -5 },
              },
            },
            {
              n: 'Let her stay with him for now.',
              ok: {
                say: `"He is not used to being dead yet," says {own}, "and she keeps him company. She did the same for me when I had a fever." {own} leaves her some ham and a blanket, and shows her the way out. She will come when he does not need her any more.`,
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
              t: `"She is at the inn," says {own}. "She has stolen a pie, and I have paid for it." {own} looks happy. "I did not whistle to call her, you know, all those nights. I whistled so that she would know where I was."`,
            },
            {
              t: `"I keep turning round to tell her things," says {own}. "People think that you train a dog. But she has taught me just as much." {own} whistles the two notes, and far below a dog barks once. "There. She is well."`,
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
    lead: 'The tracks should end somewhere on level {d}.',
    seek: 'One of the tracks into the abbey was made by somebody alive. {own} wants to know whose it is.',
    late: { a: 'Marit Aske has gone home.', b: 'Marit Aske is staying until her husband has fallen asleep.' },
    after: {
      a: `There is smoke from the chimney of the Aske farm again. {own} was asked to supper there, and has been back twice since. It is good to have somebody to talk to.`,
      b: `Marit Aske comes up on the first day of the thaw, with her knitting under her arm. {own} is waiting for her at the gate. "He fell asleep while I was talking," she says. "He always did."`,
    },
    tell: {
      back: ['"I was going to tell you about those tracks," says {own}.'],
      nodes: {
        a: {
          t: `"Before we met, I followed the tracks back to this abbey," says {own}. "There were hundreds of them. The dead are cold, and their feet do not melt the snow. But one set of tracks had melted it. Somebody alive walked in here with them, in small boots."`,
          o: [{ n: 'Was somebody taken?', to: 'b' }, LATER],
        },
        b: {
          t: `"No. There were no signs of a struggle. A pair of big bare feet walked beside the boots, in step with them. They even stopped together to look at the river." {own} shrugs. "I can read any track. But I do not understand this one, and I want to know what it means."`,
          o: [
            { n: 'We will see where the tracks end.', to: null, fx: go },
            { n: 'Perhaps they were a couple.', to: 'c' },
          ],
        },
        c: {
          t: `"Oh," says {own}, and blushes a little. "I had not thought of that. Then somebody ought to see how they are."`,
          o: [{ n: 'We will.', to: null, fx: go }],
        },
      },
    },
    place: {
      back: ['"You again," says Marit Aske. "Mind the wool."'],
      nodes: {
        a: {
          t: `Somebody has swept the floor and uses a tomb as a table. A living woman with grey plaits is knitting there, and a dead man holds the wool for her. "Wipe your feet," she says. "I am Marit Aske, and this is my husband. He came home and knocked, so I got my coat and went with him."`,
          o: [
            {
              n: '{own} tells her how the farm is without her',
              own: 1,
              p: 65,
              check: 'cha',
              ok: {
                say: `{own} tells her about the well, the goat, and the neighbour who has to feed it. Marit begins to miss her home. The dead man puts down the wool and holds out her coat for her. She kisses him goodbye, and lets {own} show her the way out.`,
                fx: { tale: 'a', gold: 40 },
              },
              bad: {
                say: `Marit does not like to be told what to do, and she chases {own} round the tomb with a knitting needle. The dead man laughs until his jaw falls off. Then she has to laugh as well, kisses him goodbye, and goes home.`,
                fx: { tale: 'a', hp: -4 },
              },
            },
            {
              n: 'Leave them bread, and let them be.',
              ok: {
                say: `"He never could fall asleep alone," says Marit. "I will come up when he is asleep." {own} leaves her bread and candles, and marks the way to the stairs with chalk arrows.`,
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
              t: `"I walked with her to the gate," says {own}. "She cried a little, and I looked the other way. I have lived in the woods for years, because nobody there asks you how you are. She asked me three times." {own} coughs. "I liked it."`,
            },
            {
              t: `"I went back to look at my chalk arrows," says {own}. "Somebody has drawn a small heart after the last one. It must have been one of those two." {own} smiles. "I can read any track. I should have understood theirs at once."`,
            },
          ],
          o: [
            { n: 'You could go and ask her how she is.', to: null, if: { end: 'a' }, fx: done },
            { n: 'You understand it now.', to: null, if: { end: 'b' }, fx: done },
          ],
        },
      },
    },
  },

  boards: {
    cls: 'cleric',
    n: 'The wrong board',
    where: 'The place where two men are quarrelling about a grave',
    lead: 'Harl and Dunstan should be somewhere on level {d}.',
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
          t: `"I buried some of these people myself," says {own}, "and I made a mistake. It was the week of the fever, and I had not slept. I had two dead men, and two boards with their names on them. I put both boards down to blow my nose..."`,
          o: [{ n: 'So you do not know which was which?', to: 'b' }, LATER],
        },
        b: {
          t: `"They were called Harl and Dunstan. For six years I may have prayed for each of them at the wrong grave. They were neighbours, and they could not stand each other. Now the dead have got up, and those two will have seen what is written on their boards."`,
          o: [
            { n: 'We will find them, and you will ask.', to: null, fx: go },
            { n: 'They may have forgotten all about it.', to: 'c' },
          ],
        },
        c: {
          t: `"Dunstan once went to court about a hedge," says {own}, "and he kept it up for nineteen years. He does not forget anything."`,
          o: [{ n: 'Then we will listen for shouting.', to: null, fx: go }],
        },
      },
    },
    place: {
      back: ['"Mine!" says one dead man. "Mine!" says the other. They are still fighting over the board.'],
      nodes: {
        a: {
          t: `Two dead men are fighting over a board from a grave. "It has my name on it!" shouts one. "But it was on my grave!" shouts the other. Then they see {own}. "You!" they say together. It is the first time that they have ever agreed about anything.`,
          o: [
            {
              n: '{own} admits it, and asks who is who',
              own: 1,
              p: 65,
              check: 'wis',
              ok: {
                say: `{own} asks them about the hedge. One of them gets angry at once, so he must be Dunstan. {own} gives each of them the right name, and says the prayers again for both. They listen politely, and then they are at rest.`,
                fx: { tale: 'a', blessed: 1 },
              },
              bad: {
                say: `{own} guesses who is who, and guesses wrong, and they both hit {own} with the board. But now it is clear. {own} says the prayers again with the right names, and then they are at rest.`,
                fx: { tale: 'a', hp: -5 },
              },
            },
            {
              n: 'Suggest that they share.',
              ok: {
                say: `There is a terrible silence. "With him?" says Harl. "With him?" says Dunstan. Then they begin to argue about who gets the left side. {own} leaves quietly. The two of them have not enjoyed themselves so much for years.`,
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
              t: `"I thought that I would feel forgiven," says {own}. "I only feel tired, but in a good way." {own} has two small boards and a pot of paint. "This time I will not put them down until each of them is on the right grave."`,
            },
            {
              t: `"I came down here to put right a mistake," says {own}, "and they have done it for me." {own} has to laugh. "I slept badly for six years because of those two, and they only wanted somebody to quarrel with."`,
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
    lead: 'Dunn should be somewhere on level {d}.',
    seek: '{own} once healed a robber called Dunn, who went on robbing. He has been seen going into the abbey with a sack.',
    late: { a: '{own} healed Dunn a second time.', b: 'Dunn went away with a bandage, and without his sack.' },
    after: {
      a: `In the summer a man with a limp comes to the chapel and mends the roof. He will not take any money, and he does not say his name. {own} knows very well who he is, and holds the ladder for him.`,
      b: `Eleven people in four villages find something on their doorstep that they had long given up: a clock, a pair of silver spoons, a wedding ring. {own} was up very early that week.`,
    },
    tell: {
      back: ['"I was going to tell you about Dunn," says {own}.'],
      nodes: {
        a: {
          t: `"I can heal wounds," says {own}. "I used to think that it was always a good thing. Two winters ago they brought me a man with a knife in him. His name was Dunn. I sat up with him for five nights, and I was so proud when he walked out of the door."`,
          o: [{ n: 'What did he do then?', to: 'b' }, LATER],
        },
        b: {
          t: `"He robbed the farm next to the chapel, and three more that month. He hurt an old man to get a clock. He could only do that because I had healed him. And now Joss says that a man with a sack and a scar went into the abbey, a day before we did."`,
          o: [
            { n: 'We will find him.', to: null, fx: go },
            { n: 'What will you do, if we find him?', to: 'c' },
          ],
        },
        c: {
          t: `"I do not know," says {own}. "I want to help him, and I want to be angry with him, and I cannot do both."`,
          o: [{ n: 'You can decide when we find him.', to: null, fx: go }],
        },
      },
    },
    place: {
      back: ['Dunn is still lying across his sack. "Have you come to heal me or not?" he asks.'],
      nodes: {
        a: {
          t: `A man lies on the floor and holds on to a sack. He has an old scar on one side, and a new wound on the other. It is Dunn. "Oh, no," he says, when he sees {own}. "Not you." He tries to laugh, but it hurts him. "Are you going to heal me a second time?"`,
          o: [
            {
              n: '{own} heals him, all the same',
              own: 1,
              p: 70,
              check: 'wis',
              ok: {
                say: `It takes all night. In the morning Dunn gets up and looks at his sack, but he leaves it where it is. "Why did you do it?" he asks. "Because you were bleeding," says {own}. Dunn goes away, and he looks thoughtful.`,
                fx: { tale: 'a', gold: 50 },
              },
              bad: {
                say: `The wound is infected, and healing it costs {own} a lot of strength. Dunn sees that. In the end he pushes his sack across the floor. "Take it," he says. "I cannot keep it after that."`,
                fx: { tale: 'a', hp: -8, gold: 50 },
              },
            },
            {
              n: 'Bandage him, and take the sack back.',
              ok: {
                say: `{own} puts a bandage on the wound. "You will live, if you lie still for a month," says {own}, "and nobody can rob a farm lying down." Then {own} takes the sack, to give everything back to its owners. Dunn swears, but he lies still.`,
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
              t: `"He may well do it again," says {own}. "I cannot choose what people do after I have healed them. I can only choose whether I help them. Last night I slept well, for the first time in two years."`,
            },
            {
              t: `{own} has a list. "The clock belongs to the Bray farm. The spoons belong to the mill. I still have to find out about the ring." It is a long list, and {own} is enjoying it. "It was right to heal him," says {own}. "And now I can put right what he did afterwards."`,
            },
          ],
          o: [{ n: 'That sounds right to us.', to: null, fx: done }],
        },
      },
    },
  },

  kit: {
    cls: 'thief',
    n: 'The lookout',
    where: 'The strongroom that Kit is locked in',
    room: 'The Counting House',
    strong: 1,
    lead: 'I last saw him on level {d}.',
    seek: 'Kit went in for the gold of the monks, while {own} was the lookout. {own} heard a noise, and ran.',
    late: { a: 'Kit is free, and knows who ran.', b: 'Kit is free, and thinks that {own} fetched help.' },
    after: {
      a: `Kit and {own} work together again. They have a locksmith's shop now, and it is honest work. Kit is the lookout these days, and never lets {own} forget why.`,
      b: `Kit tells the story in every inn from here to the coast: how {own} went for help, and came back through all those dead. It gets better every year. {own} always goes outside before the end of it.`,
    },
    tell: {
      back: ['"It is about a friend of mine," says {own}, and looks to see who is listening.'],
      nodes: {
        a: {
          t: `"I have not been honest with you," says {own}. "I was here once before, on the tenth night, with a friend called Kit. We wanted to steal the gold of the monks. Kit opens the locks, and I am the lookout."`,
          o: [{ n: 'Where is Kit now?', to: 'b' }, LATER],
        },
        b: {
          t: `"I heard something on the stairs. I should have whistled to warn Kit, but I ran away. I was over the river before I noticed that I was alone." {own} looks at the floor. "I did not come with you for the money. I came to get Kit out."`,
          o: [
            { n: 'We will find Kit.', to: null, fx: go },
            { n: 'You came back. Most would not.', to: null, fx: go },
          ],
        },
      },
    },
    place: {
      back: ['"Hello?" calls Kit from the strongroom. "Have you gone away again?"'],
      nodes: {
        a: {
          t: `Somebody is singing behind an iron door. {own} turns pale. It is Kit. "Is somebody there?" calls Kit. "I have been locked in here for a month! There is nothing but wine and wafers, and I am sick of wafers!" The lock has jammed.`,
          o: [
            {
              n: '{own} picks the lock, and tells Kit who ran',
              own: 1,
              p: 65,
              check: 'dex',
              ok: {
                say: `The door opens, and {own} admits everything, without looking up. Kit is quiet for a moment. "I know that you ran away," says Kit. "I heard you." Then they hug each other for a long time. Kit has found the gold, and shares it with everybody.`,
                fx: { tale: 'a', gold: 60 },
              },
              bad: {
                say: `{own} gets a finger caught in the old lock, and admits everything through the keyhole. "I know," says Kit. "I heard you run. Now turn it to the left and push." The door opens. Kit is thin, but smiling, and shares the gold with everybody.`,
                fx: { tale: 'a', hp: -4, gold: 60 },
              },
            },
            {
              n: 'Break the door, and say that {own} fetched help.',
              ok: {
                say: `"I knew it!" shouts Kit, and hugs {own}. "I always said that you had gone for help!" {own} looks at the party over Kit's shoulder. It is a grateful look, but not a happy one. That lie will be hard to live with. Kit has found the gold, and shares it with everybody.`,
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
              t: `"Kit is not even angry with me," says {own}. "I had three excuses ready, and I did not need one of them. And just now I heard something on the stairs, and I whistled. Did you notice?"`,
            },
            {
              t: `"I ought to thank you for lying for me," says {own}. "You did it very well. I shall tell Kit the truth one day, when we are old." {own} thinks about it. "No. Sooner than that."`,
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
    lead: 'Mrs Crane should be somewhere on level {d}.',
    seek: 'As a child {own} stole a music box from Widow Crane, who has got up again and is looking for it.',
    late: { a: 'Widow Crane has her music box back, and an apology with it.', b: 'Widow Crane found her music box in the last drawer.' },
    after: {
      a: `{own} pays for things now, and finds it very strange. "You just give them the money," {own} tells people, "and they let you have it." The shopkeepers of Vessen still count their spoons, out of habit.`,
      b: `All over the valley people find things that were stolen from them, always in the last place where they look. Nobody knows who brings them back. {own} says that it is much harder than stealing, and far more fun.`,
    },
    tell: {
      back: ['"Do you want to hear about the music box, or not?" asks {own}.'],
      nodes: {
        a: {
          t: `{own} has a small music box, but never winds it up. "It is the first thing that I ever stole," says {own}. "I was seven. I sold everything that I stole after that, but nobody ever wanted this. It plays three notes, and then it sticks."`,
          o: [{ n: 'Who did it belong to?', to: 'b' }, LATER],
        },
        b: {
          t: `"To a widow in Tanner's Row, called Mrs Crane. She used to give me apples. She searched the whole house for it, and I helped her look, and said nothing." {own} puts it away. "She is buried here. They say that she goes from house to house now, and opens drawers."`,
          o: [
            { n: 'Then you had better bring it back.', to: null, fx: go },
            { n: 'I thought that they were looking for a child.', to: 'c' },
          ],
        },
        c: {
          t: `"The others are," says {own}. "But she only looks in the drawers. And she always leaves an apple behind."`,
          o: [{ n: 'We will look out for apples.', to: null, fx: go }],
        },
      },
    },
    place: {
      back: ['Widow Crane is still searching. She has started again with the top drawer.'],
      nodes: {
        a: {
          t: `A tiny dead woman in an apron is opening one drawer after another. She looks in, sighs, and shuts it again. There are apples in a bowl beside her. "Good evening, dear," she says to {own}. "You helped me look for my music box. You have not seen it, I suppose?"`,
          o: [
            {
              n: '{own} holds out the music box',
              own: 1,
              p: 65,
              check: 'cha',
              ok: {
                say: `"I took it," says {own}. "I was seven. I am sorry." Widow Crane winds it up, and this time it plays the whole tune. "I knew that you had it, dear," she says. "I was only waiting for you to tell me." She shuts the last drawer and is at rest.`,
                fx: { tale: 'a', xp: 40 },
              },
              bad: {
                say: `She hits {own} on the ear, much harder than such a small woman should be able to. "Twenty years!" says Widow Crane. Then she gives {own} an apple for being honest, winds up the music box, and dances away.`,
                fx: { tale: 'a', hp: -4 },
              },
            },
            {
              n: 'Slip it into the last drawer, and help her look.',
              ok: {
                say: `{own} does it so quickly that nobody sees it. Then they look through the drawers together, as they did before. She opens the last one. "Oh!" says Widow Crane. "It was here all the time!" She is very happy, and {own} is close to tears.`,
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
              t: `"I always said that I never steal from friends," says {own}. "I made that rule when I was seven, in that same week. I never told anybody why." {own} bites into one of Widow Crane's apples. "It is a bit dusty," says {own}, "but it is very good."`,
            },
            {
              t: `"That was the best piece of work that I ever did," says {own}. "I put it into the drawer, and she was standing right beside me. I came away with less than I had before, and I feel better for it. I would like to do it again."`,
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
    lead: 'Tinder should be somewhere on level {d}.',
    seek: '{own} once made a flame that could think, and it ran away. The dead have been seen warming their hands at something.',
    late: { a: 'Tinder has come back to {own}.', b: 'Tinder has stayed to keep the dead warm.' },
    after: {
      a: `The college has taken {own} back, on trial. There is a bucket of sand outside the door, to be safe. Tinder sits on the edge of the desk, and reads every book along with {own}.`,
      b: `When all the dead have lain down, Tinder goes from grave to grave and looks in on every one. Then it goes to find {own}. In that year the snow in the churchyard melts three weeks early.`,
    },
    tell: {
      back: ['"It is about the college," says {own}. "And the fire."'],
      nodes: {
        a: {
          t: `"I had to leave the college of magic," says {own}, "because a part of it burned down. It was not a fireball. I had made a very small flame that could think, and I called it Tinder."`,
          o: [{ n: 'What went wrong?', to: 'b' }, LATER],
        },
        b: {
          t: `"Tinder did nothing wrong. It was only curious about the curtains. Everybody shouted at it, and so did I, and it ran away through the keyhole. That was six years ago. I have heard that the dead down here warm their hands at something. And dead men do not light fires."`,
          o: [
            { n: 'We will look for a small, clever light.', to: null, fx: go },
            { n: 'And if it is still curious about curtains?', to: 'c' },
          ],
        },
        c: {
          t: `"Then we will keep it away from curtains," says {own}, "and be nice to it. I ought to have tried that the first time."`,
          o: [{ n: 'We will find it.', to: null, fx: go }],
        },
      },
    },
    place: {
      back: ['Tinder looks out from behind the stone, and hides again.'],
      nodes: {
        a: {
          t: `Six of the dead sit in a ring and warm their hands at a flame no bigger than a thumb. It is Tinder, and it is telling them a story with shadows on the wall. Then it sees {own}. It shrinks to a spark and hides behind a stone.`,
          o: [
            {
              n: '{own} calls it by its name',
              own: 1,
              p: 65,
              check: 'int',
              ok: {
                say: `"Tinder," says {own}, "I should not have shouted at you. You did nothing wrong." The spark comes out again. It runs up {own}'s sleeve and settles on the shoulder. Only the sleeve is a little burnt.`,
                fx: { tale: 'a', casts: 1 },
              },
              bad: {
                say: `Tinder is so happy that it forgets that it is a flame, and jumps up at {own} like a puppy. {own} is burned, and has to pat out the smoke. "It is all right," says {own}. "It is all right. Good flame."`,
                fx: { tale: 'a', hp: -6 },
              },
            },
            {
              n: 'Ask it to stay, and to look after them.',
              ok: {
                say: `Nobody has ever asked Tinder to do anything before. People have only told it to stop. It is so proud that it grows as tall as a candle. The dead make room for the party, and they all listen to the end of the story.`,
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
              t: `"It has asked me nineteen questions since breakfast," says {own}, "and I have answered every one." Tinder looks out of a pocket and goes in again. "The college wrote that I was careless with fire. That is not true. I was careless with Tinder."`,
            },
            {
              t: `"I always wanted to make something that would last," says {own}. "I thought of a tower, or a famous book. Now six dead men would like to know when I am coming back. Tinder has told them about me, and it said only good things."`,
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
    lead: 'Magister Quill should be somewhere on level {d}.',
    seek: 'Magister Quill died in the middle of a joke. {own} has been wondering about the end of it ever since.',
    late: { a: 'Magister Quill has got to the end of his joke.', b: '{own} told Magister Quill a better ending.' },
    after: {
      a: `{own} tells the joke at the inn, on the first warm evening of the year. Nobody laughs. In the middle of the night people all over Vessen suddenly understand it, and wake up laughing.`,
      b: `{own} gives lessons at the inn now, on Tuesdays. The pupils learn one spell and one joke in every lesson. People complain more about the jokes than about the spells.`,
    },
    tell: {
      back: ['"A bishop, a ferryman and a goose," says {own}. "You will want to know."'],
      nodes: {
        a: {
          t: `"I know a great many spells, and the first half of one joke," says {own}. "My teacher, Magister Quill, never made a joke in his life. And then, on his last evening, he sat up in bed, and said, 'A bishop, a ferryman and a goose come to a river.'"`,
          o: [{ n: 'And then?', to: 'b' }, LATER],
        },
        b: {
          t: `"He told it very well, for ten minutes. The bishop had just got into the boat. Then he held up one finger, and he died before he could tell me the end. He is buried here, beside his books. I have tried four hundred endings of my own. None of them has the goose in it."`,
          o: [
            { n: 'We have to know this as well.', to: null, fx: go },
            { n: 'We will find out about the goose.', to: null, fx: go },
          ],
        },
      },
    },
    place: {
      back: ['Magister Quill is still holding up one finger, and trying to remember the end of his joke.'],
      nodes: {
        a: {
          t: `A dead man in spectacles sits at a desk with one finger in the air. It is Magister Quill, and he is delighted to see {own}. "You have come back!" he says. "Now, where was I? The bishop has just got into the boat..." He stops. "Oh dear," he says. "How does it go on?"`,
          o: [
            {
              n: '{own} tells him the joke from the beginning',
              own: 1,
              p: 65,
              check: 'int',
              ok: {
                say: `{own} tells it word for word. When the bishop gets into the boat, Quill remembers the rest. "And the goose says, 'I thought that he was with you!'" he shouts. {own} laughs until it hurts. The old man is still laughing when he goes to his rest.`,
                fx: { tale: 'a', casts: 1 },
              },
              bad: {
                say: `{own} forgets a part of it, twice, and has to start again. It takes an hour, standing in a cold draught. "And the goose says, 'I thought that he was with you!'" cries Quill at last. They both laugh until it hurts, and then he goes to his rest.`,
                fx: { tale: 'a', hp: -4 },
              },
            },
            {
              n: 'Say that {own} has an ending for him.',
              ok: {
                say: `{own} tells him one of the four hundred. It has no goose in it, but it does have a second bishop. Quill laughs, and slaps the desk so hard that his hand comes off. "Much better!" he says. "Write that down!" Then he goes to his rest.`,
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
              t: `"'I thought that he was with you,'" says {own}, and has to laugh again. "It is not even clever. He taught me for nine years, and I was afraid of him for eight of them. And on his last evening he only wanted to make me laugh."`,
            },
            {
              t: `"He never once said that my work was good," says {own}. "He always wrote 'adequate' at the bottom, in red." {own} unrolls the sheet of paper with the joke on it. Quill has written something at the bottom, in fresh red ink. It says, "Good."`,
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
  if (m.tale || m === leaderOf(S.party)) return;
  const parts = partsOf(m.cls),
    left = c => Object.keys(TALES).filter(id => TALES[id].cls === c && !S.told.includes('tale:' + id)),
    // Somebody of two classes has more to choose from, and leaves a story for each of those who have only the one class.
    needed = c => S.party.filter(q => q !== m && q !== leaderOf(S.party) && !q.tale && q.cls === c).length,
    spare = parts.length > 1 ? parts.filter(c => left(c).length > needed(c)) : parts,
    from = spare.some(c => left(c).length) ? spare : parts,
    L = Object.keys(TALES).filter(id => from.some(c => left(c).includes(id)));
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
