// Hand-made encounters: what is said, what can be tried, and what comes of it afterwards.
// Same dialogue format as story.js, plus `chk: [ability, modifier]` and `fail: node` on an option, for an ability check on a d20.
// Outcomes are kept in flags.sc, one word per encounter. 'fight' means that it has come to blows and is not over.
import { rnd, d, d20, dist, roll, clamp } from './util.js';
import { MONSTERS } from './data.js';
import { an } from './lore.js';
import { S } from './audio.js';
import { DEEP, DEEP_REMARKS, extendDeep } from './deep.js';
import { ABIL_NAME } from './rules.js';
import { isA } from '../pixel/classes.js';

const faith = g => g.who('cleric') || g.who('paladin') || (g.inParty('isaude') && g.party.find(p => p.cid === 'isaude'));
const priorDead = g => g.q('main') >= 3;
const leave = (t = 'Leave them alone.') => [t, null];
const fight = t => ({ t, o: [['Fight.', null]] });

export const SCENES = {
  // ---- the Undercroft ----
  choir: {
    n: 'The Choir of Saint Orrin',
    again: [
      `The hymn has come round to the same place again. The hoods turn towards the gap in the front row, and this time you know which line is missing.`,
    ],
    back: g =>
      g.flag('choirHeard')
        ? [
            `The dead monks are still singing. They stop where they always stop, and you could tell them which line comes next.`,
            `The five hoods turn towards the empty place once more. You know the line that they are waiting for.`,
          ]
        : [
            `The dead monks are still singing, and they still stop at the end of the same verse. Nobody has filled the empty place in the front row.`,
            `The hymn breaks off, and five hoods turn towards the empty place. Then they begin again.`,
          ],
    fig: 'Dead Monk',
    role: 'At their evening prayers',
    foes: 'monk',
    near: 'Several voices are singing ahead of you, very softly.',
    d: {
      start: {
        t: `Five dead monks stand in two rows, singing. Their voices are cracked and dry, but they keep perfect time. At the end of a verse they all stop together. There is an empty place in the front row, and every hood turns towards it.\n\nNobody sings the next line. After a moment, they go back to the beginning and start again.`,
        o: [
          ['Listen to the hymn for a while.', 'listen', { if: g => !g.flag('choirHeard') }],
          [
            'Stand in the empty place and sing the missing line. You know this hymn.',
            'sung',
            { if: g => faith(g), tag: 'Cleric or paladin' },
          ],
          [
            'Stand in the empty place and sing.',
            'sung',
            {
              if: g => !faith(g),
              chk: ['cha', g => (g.flag('choirHeard') ? 1 : -5)],
              fail: 'wrong',
            },
          ],
          ['Attack them while they are singing.', 'attack'],
          leave(),
        ],
      },
      listen: {
        t: `You listen to it four times. It is the last hymn of the day, the one that is sung just before the lamps are put out. The monks always stop at the same line, and by the third time you could sing it yourself.\n\nThey cannot sleep until the hymn is finished, and they cannot finish it without the man who should be standing in that empty place.`,
        do: g => g.set('choirHeard', 1),
        o: [['Go closer.', 'start'], leave('Walk away quietly.')],
      },
      sung: {
        t: `Your voice sounds very loud and very much alive. You sing the missing line, and for a moment nothing happens.\n\nThen all five of them join you for the last verse. When it is over, the oldest monk closes his book, bows to you, and lies down on the floor with his hands folded. One by one, the others do the same. The last of them pauses to put out a lamp that is not there.\n\nHe has left his cloak folded neatly in the empty place.`,
        do: g => {
          S.heal();
          g.settle('choir', 'rest', 550);
          g.gift('cloakp', 'prot1');
        },
        o: [['Good night, brothers.', null]],
      },
      wrong: {
        do: g => g.wake('choir'),
        ...fight(
          `You sing the wrong words.\n\nThe silence that follows is dreadful. Five hoods turn slowly to face you, and you see that they have finally understood. You are not the man they have been waiting for, and he is never going to come.`,
        ),
      },
      attack: {
        do: g => g.wake('choir', 'prone', 2.5),
        ...fight(
          `They do not defend themselves at first. They are in the middle of a verse, and it takes them a moment to understand that they have been interrupted.`,
        ),
      },
    },
    j: {
      rest: 'I sang the last line of the evening hymn for the dead monks of the Undercroft, and they lay down to sleep.',
      slain: 'I destroyed the dead monks who were singing in the Undercroft. They never finished their hymn.',
    },
  },

  wick: {
    n: 'The Knocking Coffin',
    back: g =>
      g.flag('wickMet')
        ? [
            `The dead man and the dead woman are still standing beside the coffin. Nobody is knocking. Jem has heard your footsteps, and he is holding his breath.`,
            `Thomas and Anne Wick have not left the coffin, and their son has not left the inside of it.`,
          ]
        : [
            `The knocking goes on, quick and quiet. The dead man and the dead woman have not moved away from the coffin.`,
            `Whoever is in the coffin is still knocking. It sounds more tired than it did.`,
          ],
    role: 'Someone is inside it',
    fig: 'Patient Corpse',
    foes: 'zombie',
    near: 'Something is knocking nearby. It is quick and quiet, and it does not sound like the dead.',
    d: {
      start: {
        t: g =>
          `Somebody is knocking on the inside of this coffin. A dead man and a dead woman stand on either side of it, looking down at the lid. They are not trying to open it. They look like people waiting for someone to wake up.\n\n"Is somebody out there?" whispers a boy's voice. "Somebody alive, I mean?"`,
        o: [
          ['I am alive. Who are you?', 'who', { if: g => !g.flag('wickMet') }],
          ['Jem? It is me again.', 'who', { if: g => g.flag('wickMet') }],
          ['Attack the dead.', 'attack'],
          leave('Walk away.'),
        ],
      },
      who: {
        t: `"I'm Jem Wick," says the voice. "I came down here to look for my mum and dad. I thought that if I could just see them once, I'd be all right. But they saw me first.\n\nThey haven't hurt me. They just want me to stay here with them. I got into this box to hide, and now they won't go away."`,
        do: g => g.set('wickMet', 1),
        back: [
          `"You came back!" whispers Jem. "They're still here. I don't think that they get tired."`,
          `"Is that you?" says Jem's voice, very low. "I've been counting, so that I wouldn't fall asleep. Can I come out yet?"`,
        ],
        o: [
          [
            'Thomas and Anne Wick, your place is in the ninth row, beside your youngest.',
            'rest',
            {
              if: g => g.flag('read_l1_0'),
              tag: 'You have read the burial roll',
            },
          ],
          ['Tell them that it is late, and that their son must go home to bed.', 'sent', { chk: ['cha', g => -1], fail: 'grieve' }],
          ['In the name of Saint Orrin, stand aside.', 'sent', { if: g => faith(g), tag: 'Cleric or paladin' }],
          ['Stay down, Jem. I will deal with them.', 'attack'],
          ['I will come back for you.', null],
        ],
      },
      rest: {
        t: `The dead woman lifts her head. She looks at her empty arms, as if she has just remembered that she ought to be carrying something.\n\n"The little one," she says. It is hardly a voice at all.\n\nHer husband takes her hand. They walk away together between the pillars, towards the ninth row, and they do not look back. When the lid finally moves, the boy who climbs out is about twelve years old. He stands and listens until he cannot hear their footsteps any longer.\n\n"They'd forgotten about the baby," he says. "They'll be all right now, won't they?"`,
        do: g => {
          g.openLid('wick');
          g.settle('wick', 'rest', 550);
          g.set('jem', 1);
        },
        o: [['Yes, they will. Go home, Jem. The way is clear.', null]],
      },
      sent: {
        t: `The dead man considers this for a long time. Then he pats the lid of the coffin twice, very gently, and leads his wife away into the dark. They are walking in the direction of the stairs.\n\nThe lid scrapes open, and a boy of about twelve climbs out. His parents are on their way home to Vessen, but he is running before you can tell him so.`,
        do: g => {
          g.openLid('wick');
          g.settle('wick', 'sent', 350);
          g.set('jem', 1);
        },
        o: [['Watch him go.', null]],
      },
      grieve: {
        do: g => g.wake('wick'),
        ...fight(
          `The dead woman shakes her head. She spreads both her arms across the lid of the coffin, and her husband steps in front of her with his fists closed.\n\n"Please don't," says the boy inside. You can't tell which of you he is talking to.`,
        ),
      },
      attack: {
        do: g => g.wake('wick'),
        ...fight(
          `They turn towards you, and they do not step away from the coffin. Whatever else they may have lost, they have not forgotten what they are guarding.`,
        ),
      },
    },
    after: g => {
      g.openLid('wick');
      g.set('jem', 1);
      g.log('Jem Wick climbs out of the coffin. He looks at what is left of his parents, says nothing, and runs for the stairs', 'warn');
    },
    j: {
      rest: 'I sent Thomas and Anne Wick back to their grave by name, and their son Jem went home safely.',
      sent: "I persuaded Jem Wick's dead parents to leave him. They walked away in the direction of the stairs.",
      slain: 'I rescued Jem Wick from his dead parents. He heard me do it.',
      later: "I laid Jem Wick's parents to rest beside their own fire in Vessen.",
    },
  },

  cistern: {
    n: 'The Old Cistern',
    again: [
      `You are standing at the edge again, with the black water in front of you and the iron wheel at your side.`,
      `The water has closed over without a ripple. The strongbox and the wheel are where they were.`,
    ],
    back: g =>
      g.drained()
        ? [`The chamber is still empty. Water drips from the walls, and the wheel is waiting to be turned back.`]
        : [
            `The cistern is full, just as the wall says that it should be. The lid of the strongbox shows above the water.`,
            `Nothing has disturbed the black water. The wheel has a little more rust on it than you remember.`,
          ],
    role: 'Three words are carved above the wheel: KEEP IT FULL',
    near: 'You can smell cold, still water.',
    d: {
      start: {
        t: g =>
          g.drained()
            ? `The chamber is empty now, and the walls are still dripping. The iron wheel would turn the other way if you leaned on it.`
            : `Black water fills this chamber from one wall to the other. In the middle of it, the lid of a strongbox stands just above the surface. An iron wheel has been set into the wall on this side.\n\nSomeone has carved three words above it, in letters as long as your hand: KEEP IT FULL.`,
        o: [
          [
            'Look carefully into the water.',
            'looked',
            { if: g => !g.drained() && !g.flag('cisternLook'), chk: ['wis', g => (g.who('thief') ? 2 : -1)], fail: 'nothing' },
          ],
          [
            'Swim out to the strongbox.',
            'swam',
            {
              if: g => !g.drained() && !g.flag('swam'),
              chk: ['con', g => (g.flag('cisternLook') === 2 ? 0 : -4)],
              fail: 'caught',
            },
          ],
          ['Turn the wheel, and let the water out.', null, { if: g => !g.drained(), do: g => g.drain(true) }],
          ['Turn the wheel back, and fill the chamber again.', null, { if: g => g.drained(), do: g => g.drain(false) }],
          leave('Leave the wheel alone.'),
        ],
      },
      looked: {
        t: `There are no weeds in the water. There is no slime on the walls, and there are no rats.\n\nThen your eyes grow used to the dark, and you see the bones. There are a great many of them on the bottom, and every one has been cleaned perfectly white. A patch of water beside them is a little too clear, and it has corners. It is a creature, and it is not moving. You think that the cold is keeping it asleep.`,
        do: g => {
          g.set('cisternLook', 2);
          g.party_xp(100);
        },
        o: [['Step back from the edge.', 'start']],
      },
      nothing: {
        t: `It is black, cold and perfectly still. You can see your own face in it, and nothing else at all.`,
        do: g => g.set('cisternLook', 1),
        o: [['Step back from the edge.', 'start']],
      },
      swam: {
        t: `The cold takes your breath away. You swim as smoothly as you can, without splashing, and you work the lid open by touch.\n\nOn the way back, something soft brushes against the sole of your foot. You do not stop to find out what it was.`,
        do: g => {
          g.set('swam', 1);
          g.party_xp(300);
          g.raid();
        },
        o: [['Climb out and dry off.', null]],
      },
      caught: {
        t: `You are halfway to the strongbox when your leg goes numb. It is not the cold. Something has closed around your foot, as gently as a hand, and it burns.\n\nYou tear yourself free and reach the edge with most of the skin gone from your ankle. You will not be trying that again.`,
        do: g => {
          g.set('swam', 1);
          g.set('cisternLook', 2);
          g.scathe(g.best('con'), roll('1d8') + 2);
        },
        o: [['Get your breath back.', 'start']],
      },
    },
    j: {
      drained:
        'I drained the old cistern under the abbey, although the carving on the wall said to keep it full. The town well is fed from the same spring, and it has run dry.',
      full: 'I drained the old cistern under the abbey, and then I filled it again.',
    },
  },

  // ---- the Ossuary ----
  odo: {
    n: 'Brother Odo',
    again: [
      `Odo smooths a crease out of the shroud with the side of his hand, and waits.`,
      `"As you like," says Odo, and he takes the next shroud from the pile. "I'm not going anywhere."`,
    ],
    back: g =>
      g.flag('odoDeal')
        ? [
            `Odo nods to you over his folding. He looks well fed, and you know what he has been eating.`,
            `"Good evening," says Odo. "I've kept to my side of it."`,
          ]
        : [
            `"You again," says Odo. "Thank you for not shouting." He goes on folding.`,
            `Brother Odo has got through half of the pile since you were last here. He looks up at you politely.`,
          ],
    role: 'Cellarer of Saint Orrin',
    fig: 'Brother Odo',
    foes: 'ghoul',
    extra: ['ghoul', 'ghoul'],
    near: 'Someone ahead is humming, and folding cloth.',
    d: {
      start: {
        t: g =>
          g.flag('odoDeal')
            ? `"You're back," says the ghoul. He brushes something off the front of his robe. "I hope that nothing has happened to our arrangement."`
            : `The ghoul sees you first. He is folding a shroud, and he finishes the last fold before he speaks.\n\n"Please don't shout," he says. "Shouting brings the others, and they would attack you at once. I'm Brother Odo. I was the cellarer here. I kept the keys, the wine and the accounts. Now I'm a ghoul, as you can see, and I'm not proud of it."`,
        o: [
          ['What do you want?', 'want', { if: g => !g.flag('odoDeal') }],
          ['You could still make your confession, brother.', 'absolve', { if: g => faith(g), tag: 'Cleric or paladin' }],
          [
            'You could still make your confession, brother.',
            'absolve',
            {
              if: g => !faith(g) && !g.flag('odoAsked'),
              chk: ['wis', g => -2],
              fail: 'refuse',
            },
          ],
          ['What is the word for the guards?', 'word', { if: g => g.flag('odoDeal') && !g.flag('word') }],
          ['You are a monster, and this ends now.', 'attack'],
          leave('Goodbye, Odo.'),
        ],
      },
      want: {
        pure: 1,
        t: g =>
          `"I want to be left alone, that's all. I only eat what is already dead. I've managed to keep that much of my vows.\n\n${priorDead(g) ? `Let me stay here, and I'll give you what's left of the medicine. I'll give you the word for the old guard, too, and that will save you a fight.` : `Let me stay here, and I'll tell you something about Prior Aldous that is worth more to you than a good sword. I'll even give you what's left of the medicine.`}"\n\nHe smiles, and then he remembers his teeth and stops.`,
        o: [
          [
            'Is that the whole truth?',
            'truth',
            {
              if: g => !g.flag('odoTruth'),
              chk: ['wis', g => 0],
              fail: 'smooth',
            },
          ],
          ['Very well. We have a bargain.', 'deal'],
          ['No. I will not bargain with you.', 'start'],
        ],
      },
      smooth: {
        t: `"Every word of it," he says pleasantly. He sounds honest, but he is a ghoul, and you are not sure.`,
        o: [
          ['Very well. We have a bargain.', 'deal'],
          ['No. I will not bargain with you.', 'start'],
        ],
      },
      truth: {
        t: `He looks down at the shroud in his hands. There is fresh earth on it, and the snow caught in the hem has not melted yet.\n\n"There are fewer of the dead down here than there used to be," he says at last. "They will keep getting up. So lately I have been going a little further, through the old drain. It comes out by the churchyard wall. I dig up the new graves there. I always leave everything tidy."`,
        do: g => {
          g.set('odoTruth', 1);
          g.party_xp(150);
        },
        o: [
          ['We have a bargain, all the same.', 'deal'],
          ['I cannot allow that.', 'start'],
        ],
      },
      deal: {
        t: g =>
          priorDead(g)
            ? `"You're a sensible person," says Odo. "I heard that you have already met Aldous. His mother called him Wat, you know. It might have been kinder if somebody had said it to him.\n\nIf you meet the old guard, give them the word. It's 'Compline'. Nobody has ever told them that they can stop."`
            : `"You're a sensible person," says Odo. "Now, listen. Aldous took that name when he took his vows. Before that he was a carter's son from Dunmow, and his mother called him Wat. He hated it. Say it to his face, and for a moment he'll have to remember being someone else.\n\nAnd if you meet the old guard, give them the word. It's 'Compline'. Nobody has ever told them that they can stop."`,
        do: g => {
          g.set('odoDeal', 1);
          g.set('priorName', 1);
          g.set('word', 1);
          g.potion('xheal', 2);
          g.settle('odo', 'deal', 350, true);
        },
        o: [['Go back to your folding.', null]],
      },
      word: { t: `"It's 'Compline'," says Odo.`, do: g => g.set('word', 1), o: [['Thank you.', null]] },
      refuse: {
        t: `"That's kind of you," he says, "but I kept the accounts here for twenty years. I know what I owe, and I know that you can't pay it for me."`,
        do: g => g.set('odoAsked', 1),
        o: [['Then what do you want?', 'want', { if: g => !g.flag('odoDeal') }], leave('Goodbye, Odo.')],
      },
      absolve: {
        t: g =>
          `He puts the shroud down.\n\n"I didn't think that anyone would offer," he says. He gets to his knees, slowly, like an old man in a cold church, and he tells you all of it. It takes a long time. He does not make any excuses.\n\nWhen it is done, he takes the ring of keys from his belt. "The medicine is in the blue jar," he says. "The guards want the word 'Compline'. ${priorDead(g) ? `When you say your prayers, say one for Aldous. His mother called him Wat.` : `And if you mean to face Aldous, his mother called him Wat. He'll listen to that.`} He always wanted to go home, you know. We all did."\n\nHe wraps the shroud around his own shoulders, and he lies down and does not move again.`,
        do: g => {
          S.heal();
          g.set('priorName', 1);
          g.set('word', 1);
          g.potion('xheal', 3);
          g.settle('odo', 'rest', 800);
        },
        o: [['Go in peace, brother.', null]],
      },
      attack: {
        do: g => g.wake('odo'),
        ...fight(
          `"Oh, dear," says Odo. He puts the shroud somewhere safe, and then he shouts.\n\nThe other ghouls have heard him, and they come running.`,
        ),
      },
    },
    j: {
      deal: 'I made a bargain with Brother Odo, a ghoul who was once the cellarer of the abbey. He gave me a name to use against the Prior, and I agreed to leave him alone.',
      rest: "I heard Brother Odo's confession, and he is at rest.",
      slain: 'I killed Brother Odo, a ghoul who was once the cellarer of the abbey.',
      edda: 'I told Edda Harrow about Brother Odo, and she went down the old drain with her spade.',
    },
  },

  tomb: {
    n: 'The Tomb of the First Abbot',
    again: [
      `"It was given to me before I could ask for it," says the stone. "It was mine, and yet other people used it far more often than I did. They still have it. What is it?"`,
      `The stone face waits. "It was mine for all of my life," it says, more slowly, "and other people used it more than I did."`,
    ],
    back: [
      `The stone eyes are open already. "It was mine, and other people used it more than I did," says the old man. "Have you thought about it?"`,
      `"I've had three hundred years to get used to waiting," says the stone. "What was given to me before I could ask for it, and is still used now that I'm gone?"`,
    ],
    role: 'Its eyes are open',
    near: 'You have the feeling that somebody is watching you.',
    d: {
      start: {
        t: g =>
          `The figure carved on this lid is an old man, with a sword on one side of him and a mace on the other. As your shadow falls across his face, he opens his eyes.\n\n"I hung eight bells to keep one quiet," says the stone. "I would like to know whether you understand why. Answer me, and I will open.\n\nIt was given to me before I could ask for it. It was mine for all of my life, and yet other people used it far more often than I did. I am gone, and they still have it. What is it?"`,
        o: [
          ['Think about it carefully.', 'hint', { if: g => !g.flag('tombHint'), chk: ['int', g => 0], fail: 'blank' }],
          ['Your soul.', 'wrong'],
          ['Your name.', 'right'],
          ['Your money.', 'wrong'],
          ['Your faith.', 'wrong'],
          [
            'Break the lid open.',
            'broken',
            {
              if: g => !g.flag('tombTried'),
              chk: ['str', g => -4],
              fail: 'stuck',
            },
          ],
          leave('Leave the dead man in peace.'),
        ],
      },
      hint: {
        t: `Other people use it, even now that he is dead. You think about the burial books upstairs, and the letters cut into every stone you have passed. You think about how angry people become when it is written down wrongly, or not written down at all.`,
        do: g => g.set('tombHint', 1),
        o: [['Look up at the stone face.', 'start']],
      },
      blank: {
        t: `You think about it for a long time, but you do not find the answer. The stone face waits.`,
        do: g => g.set('tombHint', 1),
        o: [['Look up at the stone face.', 'start']],
      },
      wrong: {
        t: g =>
          `"No," says the stone, quite gently.\n\nThe cold comes up through the floor and goes straight through you. When it has passed, you feel older, and there is something you used to know how to do that you can't quite remember.\n\n"That was the price," it says. "You may try again."`,
        do: g => {
          S.cold();
          g.wither();
        },
        o: [['Listen to the question again.', 'start'], leave('Step away from the tomb.')],
      },
      right: {
        t: `"Yes," says the stone, and it sounds relieved. "Below you there is a child who was buried without one. Everything that has happened here began with that.\n\nI had two weapons made to guard this door. Matins is the sword, and Vespers is the mace. I need to keep one of them beside me. The other is yours."\n\nThe lid slides back without a sound.`,
        do: g => {
          g.openLid('tomb');
          g.party_xp(600);
          g.settle('tomb', 'open', 0, true);
        },
        o: [
          ['Take Matins, the sword.', 'took', { do: g => g.arm('matins') }],
          ['Take Vespers, the mace.', 'took', { do: g => g.arm('vespers') }],
          ['Take them both.', 'greed'],
          ['Keep them. You need them more than I do.', 'gave'],
        ],
      },
      choose: {
        t: `The tomb is still open, and the stone eyes are watching you. The sword and the mace lie side by side on the dead man's chest.\n\n"One of them is yours," he says.`,
        back: [
          `The sword and the mace are still lying in the open tomb. The old man looks from one of them to the other, and then at you.`,
        ],
        o: [
          ['Take Matins, the sword.', 'took', { do: g => g.arm('matins') }],
          ['Take Vespers, the mace.', 'took', { do: g => g.arm('vespers') }],
          ['Take them both.', 'greed'],
          ['Keep them. You need them more than I do.', 'gave'],
        ],
      },
      took: {
        t: `The metal is warm, as if someone had only just put it down.\n\n"Use it well," says the stone. "When you meet the child, be kind to her. None of this was her doing." The carved eyes close.`,
        do: g => g.settle('tomb', 'one', 0),
        o: [['Rest well, Father Abbot.', null]],
      },
      gave: {
        t: `For the first time in three hundred years, the stone face changes. The old man is smiling.\n\n"Then take some of my wisdom instead," he says, and a cold thumb touches your forehead. "I no longer need it."`,
        do: g => {
          S.heal();
          g.wiser();
          g.settle('tomb', 'gave', 900);
        },
        o: [['Rest well, Father Abbot.', null]],
      },
      greed: {
        t: `You take the sword in one hand and the mace in the other.\n\n"I asked you for one thing," says the stone. It does not sound angry. It only sounds tired. "Guards."`,
        do: g => {
          g.arm('matins');
          g.arm('vespers');
          g.settle('tomb', 'both', 0);
          g.rouse(['skelguard', 'skelguard', 'shadow']);
        },
        o: [['Fight.', null]],
      },
      broken: {
        t: `The lid cracks from one side to the other, and the stone face breaks in two. There is a sword inside, and a mace, and a very old man who was only ever trying to help.\n\nSomewhere behind you, armour begins to move.`,
        do: g => {
          S.smash();
          g.openLid('tomb');
          g.arm('matins');
          g.arm('vespers');
          g.settle('tomb', 'broken', 0);
          g.rouse(['skelguard', 'skelguard', 'shadow']);
        },
        o: [['Fight.', null]],
      },
      stuck: {
        t: `The lid does not move by so much as a hair. The stone face looks at your hands, and then at you.\n\n"People have tried to break it before," it says. "It cannot be done like that."`,
        do: g => {
          g.set('tombTried', 1);
          g.scathe(g.best('str'), d(4));
        },
        o: [['Listen to the question again.', 'start'], leave('Step away from the tomb.')],
      },
    },
    j: {
      open: "I answered the first abbot's riddle, and his tomb is open.",
      one: "I answered the first abbot's riddle, and he gave me one of his two weapons.",
      gave: "I answered the first abbot's riddle, and I left him both of his weapons. He gave me some of his wisdom instead.",
      both: "I answered the first abbot's riddle, and then I took both of his weapons when he had offered me one.",
      broken: "I broke open the first abbot's tomb and took his weapons.",
    },
  },

  watch: {
    n: 'The Old Guard',
    again: [`"Well?" says the captain. The four weapons are still raised. "The word, or go back the way you came."`],
    back: [
      `The line is as straight as you left it. Four weapons come up together. "The word," says the captain.`,
      `"Who goes there?" says the captain. He looks at you more closely. "You have been here before. You did not have the word then, either."`,
    ],
    role: 'Still on duty',
    fig: 'Abbey Guard',
    near: 'Metal scrapes on stone ahead of you. It sounds like a line of soldiers standing to attention.',
    d: {
      start: {
        t: `Four armoured skeletons stand in a line, as straight as a ruled edge. As you come closer, they all raise their weapons together.\n\n"Who goes there?" says their captain. His jaw moves a little after the words do. "These vaults are closed by order of the abbot. Give me the word, or go back the way you came."`,
        o: [
          ['The word is "Compline".', 'orders', { if: g => g.flag('word') && g.flag('priorName'), tag: 'Odo told you' }],
          ['The word is "Compline".', 'orders', { if: g => g.flag('word') && !g.flag('priorName'), tag: 'You overheard it' }],
          ['Let Brannoc speak to them.', 'brannoc', { if: g => g.inParty('brannoc') }],
          [
            'Stand up straight when you speak to me! I bring new orders from the abbot.',
            'orders',
            { if: g => !g.flag('word'), chk: ['cha', g => (g.who('fighter') || g.who('paladin') ? -1 : -4)], fail: 'caught' },
          ],
          [
            'Hide, and listen for the word when they change places.',
            'spied',
            {
              if: g => !g.flag('word') && !g.flag('spied') && g.who('thief'),
              chk: ['dex', g => -2],
              fail: 'seen',
              tag: 'Thief',
            },
          ],
          ['Attack them.', 'attack'],
          leave('Go back the way you came.'),
        ],
      },
      brannoc: {
        t: `Brannoc walks slowly along the line. He straightens one dead man's collar. He taps another on the breastplate, and shakes his head at the rust.\n\n"How long since you were relieved, Captain?" he asks.\n\n"We have not been relieved, Sergeant," says the skeleton.\n\n"No," says Brannoc. "I didn't think so." He clears his throat, and his voice fills the whole vault. "Guard! Your relief is here. Well done, all of you. What are your orders, Captain?"\n\n"We await them, Sergeant," says the captain, and he turns to you.`,
        o: [['Give them their orders.', 'orders']],
      },
      spied: {
        t: `You wait in the dark until your feet go numb. At last, two of the guards change places. The captain asks a question, and an answer comes back as dry as paper: "Compline."`,
        do: g => {
          g.set('spied', 1);
          g.set('word', 1);
        },
        o: [['Step out into the light.', 'start'], leave('Stay hidden, and slip away.')],
      },
      seen: {
        t: `You are certain that you did not make a sound. The captain turns his head and looks straight at you anyway.\n\n"I can hear you breathing," he says. "Give me the word."`,
        do: g => g.set('spied', 1),
        o: [['Step out into the light.', 'start'], leave('Go back the way you came.')],
      },
      orders: {
        t: `Four swords come down, and four heels strike the floor.\n\n"The guard is ready," says the captain. "What are our orders?"`,
        back: [
          `The guard is still standing to attention. "We await our orders," says the captain.`,
          `"Still ready," says the captain. None of the four has moved since you left.`,
        ],
        do: g => g.settle('watch', 'ready', 200, true),
        o: [
          ['Your watch is over. You may rest.', 'rest'],
          ['The Prior has betrayed the abbey. March on him.', 'march', { if: g => !priorDead(g) }],
          ['Hold these vaults. Let nothing past you that is not alive.', 'hold'],
          ['Wait here.', null],
        ],
      },
      rest: {
        t: `The captain does not seem to understand you at first. Then he lowers his sword, and the point of it rattles against the stone.\n\n"All of us, sir?" he asks.\n\n"All of you."\n\nHe unbuckles his cloak pin and presses it into your palm. It takes the four of them a long time to sit down, because they have forgotten how. By the time the last one has managed it, there is nothing in the armour except dust.`,
        do: g => {
          S.heal();
          g.settle('watch', 'rest', 900);
          g.gift('prot1', 'cloakp', 'cloake');
        },
        o: [['Well done, Captain.', null]],
      },
      march: {
        t: `"Prior Aldous," says the captain. He sounds neither surprised nor sorry. "We heard him go past us every night. We had no orders."\n\nHe turns on his heel, and the line turns with him. You listen to their footsteps going away through the vaults, perfectly in time, until they are too far off to hear.`,
        do: g => g.settle('watch', 'march', 500),
        o: [['Follow them down.', null]],
      },
      hold: {
        t: `"Nothing that is not alive," repeats the captain, and he looks along his line of bones. "We are dead ourselves, sir. We shall take it that you don't mean us."\n\nThey are already spreading out through the vaults as you leave.`,
        do: g => g.settle('watch', 'hold', 500),
        o: [['Carry on, Captain.', null]],
      },
      caught: {
        do: g => g.wake('watch'),
        ...fight(
          `The captain looks at you for what feels like a year.\n\n"The abbot has been dead for two hundred and sixty years," he says. "I buried him."`,
        ),
      },
      attack: {
        do: g => g.wake('watch'),
        ...fight(`"Thank you," says the captain, as he raises his shield. "It has been a very long watch."`),
      },
    },
    j: {
      ready: 'The old guard in the Ossuary is waiting for my orders.',
      rest: 'I told the old guard in the Ossuary that their watch was over.',
      march: 'I sent the old guard in the Ossuary to march on Prior Aldous.',
      hold: 'I ordered the old guard to hold the Ossuary. Nothing will disturb my sleep on that level.',
      slain: 'I destroyed the old guard in the Ossuary. They were still at their posts.',
    },
  },
};

/** What companions say when they first come near each encounter. */
const REMARKS = {
  choir: {
    brannoc: `Swords down for a moment. They haven't even looked at us.`,
    wren: `Dead people singing. All right. I've decided that I hate it.`,
    isaude: `That's the evening hymn. Oh, they've lost their place.`,
  },
  wick: {
    brannoc: `That's a living hand. The dead don't knock as if they're afraid of being heard.`,
    wren: `There's somebody alive in that box. I know what it sounds like when you're trying not to cry.`,
    isaude: `Look at the way they're standing. They're not guarding a prisoner. They're watching over a child.`,
  },
  cistern: {
    brannoc: `When a soldier takes the trouble to carve an order in stone, I like to know why.`,
    wren: `There's a strongbox in the middle of all that water, and a warning on the wall. I love it here.`,
    isaude: `We were never allowed to touch that wheel. Nobody would tell us the reason.`,
  },
  odo: {
    brannoc: `It's folding laundry. I was a soldier for nineteen years, and I never saw a ghoul do that.`,
    wren: `He's very polite. I don't trust him.`,
    isaude: `Brother Odo? He used to save me the heel of the loaf.`,
  },
  tomb: {
    brannoc: `That stone face is looking at us. I don't like it.`,
    wren: `I could open that. I'm just not sure that I should.`,
    isaude: `That is Abbot Ambrose. He built everything that you've walked through today.`,
  },
  watch: {
    brannoc: `Look at that line. Whoever trained those men knew his business. Let me talk to them.`,
    wren: `Four of them, and all facing this way. I could listen from the shadows for a while, if you like.`,
    isaude: `The old guard! We used to dust them on feast days.`,
  },
};

/** People and conversations in town that exist because of the encounters. */
export function extend(N) {
  extendDeep(N);
  const add = (id, at, ...o) => N[id].d[at].o.splice(-1, 0, ...o);
  N.jem = {
    n: 'Jem Wick',
    role: "The cooper's son",
    look: { robe: '#4a4230', hair: '#7a5a34', sex: 'm', child: 1 },
    d: {
      start: {
        t: g =>
          g.flag('ended') && g.deed('wick') === 'sent'
            ? `They were sitting by the fire when the bell stopped. I had hold of Mum's hand. She looked all round the room, as if she was making sure that I'd swept it, and then she just went to sleep. Dad did too.\n\nEdda came for them in the morning. They're in the ninth row now.`
            : {
                rest: g.flag('jemGift')
                  ? `I've been to the ninth row. Edda let me put the flowers down myself.`
                  : `It's you! I ran all the way home, and I didn't stop once.\n\nI've got something for you. I wore these when I went down there, and I walked past dozens of the dead without a single one of them hearing me. I think you need them more than I do.`,
                sent: `They came home last night. They knocked, and I knew who it was, and I let them in.\n\nThey just sat down by the fire. Mum even tried to sweep the floor. But the reeve says that they change on the second night, and that's tonight.`,
                slain: `I know you had to do it. Everybody keeps telling me that you had to.\n\nI could hear it, though. I was in the box, and I could hear all of it.`,
                later: `The house is very quiet. Bastien says I can come and work the bellows, if I like. I think I might.`,
              }[g.deed('wick')] || `I'm all right, thank you.`,
        o: [
          ['Thank you, Jem.', 'gift', { if: g => g.deed('wick') === 'rest' && !g.flag('jemGift') }],
          [
            'Take me to them. I know where they belong.',
            'later',
            {
              if: g => g.deed('wick') === 'sent' && !g.flag('ended') && g.flag('read_l1_0'),
              tag: 'You have read the burial roll',
            },
          ],
          ['Go and wait by the well, Jem. I will see to it.', 'hard', { if: g => g.deed('wick') === 'sent' && !g.flag('ended') }],
          ['I am sorry, Jem.', null, { if: g => g.deed('wick') === 'slain' || (g.deed('wick') === 'sent' && g.flag('ended')) }],
          ['Look after yourself.', null],
        ],
      },
      gift: {
        t: `He sits down on the grass and pulls off his boots. They are much too fine for a cooper's son, and he goes rather red when you look at them.\n\n"I took them from somebody who was dead," he says.`,
        do: g => {
          g.set('jemGift', 1);
          g.gift('elvenb');
        },
        o: [['I will not ask who it was.', null]],
      },
      later: {
        t: `They are sitting on either side of the hearth, with their hands in their laps. You tell them about the ninth row, and about the child who has been lying there without them.\n\nAnne Wick gets up at once. Thomas takes his hat from the hook beside the door, and then he stops and gives it to his son. You walk with them as far as the churchyard wall, where Edda Harrow is already holding the lantern.`,
        do: g => {
          g.sceneSet('wick', 'later');
          g.party_xp(400);
        },
        o: [['Good night, Thomas. Good night, Anne.', null]],
      },
      hard: {
        t: `It does not take long. They do not try to stop you. Afterwards you put the chairs straight, and you wash your hands in the bucket by the door.\n\nJem is waiting by the well, exactly where you told him to be. He looks at your hands, and he doesn't ask you anything.`,
        do: g => {
          g.sceneSet('wick', 'slain');
          g.party_xp(150);
        },
        o: [['Go home, Jem.', null]],
      },
    },
  };
  add('edda', 'start', [
    'Has something happened to the graves?',
    'graves',
    { if: g => g.deed('odo') === 'deal' && g.q('main') >= 3 && !g.flag('eddaTold') },
  ]);
  Object.assign(N.edda.d, {
    graves: {
      t: `Something's been at the new ones. It isn't the bell, because these people aren't climbing out. Something is digging its way in.\n\nThe strangest thing is that it tidies up afterwards. It rakes the earth flat, and it leaves the shrouds behind. They've been folded, as neat as you like. What sort of animal folds a shroud?`,
      o: [
        ['I know who it is. I let him live, and I am sorry.', 'told'],
        ['I have no idea.', 'lied'],
        ['I will think about it.', null],
      ],
    },
    told: {
      t: `She doesn't shout at you. It would be easier if she did.\n\n"Where does he come up?" she asks. You tell her about the old drain by the wall, and she picks up her spade and tests the edge with her thumb.\n\nShe is gone for an hour. When she comes back, she cleans the spade carefully and hangs it on its hook. "He's dead now," she says. "He asked me to bury him in a clean shroud, so I did. Next time you make a bargain with my dead, you come and ask me first."`,
      do: g => {
        g.set('eddaTold', 1);
        g.sceneSet('odo', 'edda');
        g.party_xp(500);
      },
      o: [['I will.', null]],
    },
    lied: {
      t: `"No," she says, watching your face. "No, I didn't suppose that you would."\n\nShe goes back to her digging. She doesn't look at you again.`,
      do: g => g.set('eddaTold', 2),
      o: [['Leave her to her work.', null]],
    },
  });
  add(
    'odile',
    'start',
    ['What has happened to the well?', 'well', { if: g => g.deed('cistern') === 'drained' }],
    ['Were the last few nights any quieter?', 'quiet', { if: g => g.deed('watch') === 'hold' && !g.flag('ended') }],
  );
  Object.assign(N.odile.d, {
    well: {
      t: `It ran dry, all in one night. The children are carrying water up from the river now, and Brother Anselm has to boil every drop of it before he can use it. His remedies are costing him half as much again.\n\nMy grandmother used to say that the well was fed by an old cistern under the abbey. If you should happen to pass it, I'd be grateful if you looked to see whether anything is wrong.`,
      o: [['I may know something about that.', null]],
    },
    quiet: {
      t: `They were, and I didn't dare to say it aloud. Hardly anything has come up from the abbey since you were last here. The gate watchman swears he heard marching, deep down, going back and forth all night long.\n\nI told him that it was the wind. I'd like to believe that it was something better.`,
      o: [['It was something better.', null]],
    },
  });
}

Object.assign(SCENES, DEEP);
Object.assign(REMARKS, DEEP_REMARKS);

// Semitones above the reciting note. The silence at the end is the line that nobody sings.
const HYMN = [0, 0, 2, 3, 2, 0, -2, 0, 0, 3, 5, 7, 5, 3, 2, 0, null, null, null, null, null];

/** Mixed into Game. */
export const Scenes = {
  deed(id) {
    return this.flags.sc?.[id];
  },
  sceneSet(id, v) {
    this.flags.sc = { ...this.flags.sc, [id]: v };
  },
  who(cls) {
    return this.party.find(p => p.up && isA(p.ch, cls));
  },
  best(ab, cls) {
    const up = this.party.filter(p => p.up),
      L = up.filter(p => !cls || isA(p.ch, cls));
    return (L.length ? L : up).sort((a, b) => b.st.ab[ab] - a.st.ab[ab])[0] || this.hero;
  },
  /** The number to roll or less on a d20, and who will be rolling. */
  odds([ab, mod, cls]) {
    const a = this.best(ab, cls),
      m = typeof mod === 'function' ? mod(this) : mod || 0;
    return { a, ab, need: clamp(a.st.ab[ab] + m, 1, 19) };
  },
  check(c) {
    const { a, ab, need } = this.odds(c),
      r = d20(),
      ok = r <= need;
    S.dice();
    this.log(`${a.name} makes ${an(ABIL_NAME[ab])} check, rolling ${r} and needing ${need} or less`, ok ? 'good' : 'warn');
    this.rolled = { ok, text: `${a.name} rolled ${r} on ${ABIL_NAME[ab]}, needing ${need} or less` };
    return ok;
  },
  /** Follows a dialogue option, making its ability check if it has one. Returns the next node. */
  follow([, nx, o = {}]) {
    this.rolled = null;
    return o.chk && !this.check(o.chk) ? o.fail : nx;
  },
  /** The encounter has ended peacefully, or at least its people have gone. `stay` keeps them where they are. */
  settle(id, how, xp = 0, stay = false) {
    if (this.deed(id) === how) return;
    this.sceneSet(id, how);
    if (!stay) {
      for (const n of this.npcs.filter(n => n.npc === id)) {
        this.fx.dust(n.x, 0.4, n.z, 8);
        n.dispose();
      }
      this.npcs = this.npcs.filter(n => n.npc !== id);
    }
    if (xp) this.party_xp(xp);
    this.ui.dirty = true;
    this.markers();
  },
  /** The people of an encounter become enemies where they stand. */
  wake(id, buff, t) {
    const D = SCENES[id],
      here = this.npcs.filter(n => n.npc === id);
    this.sceneSet(id, 'fight');
    let first = true;
    const mk = (m, x, z, rot, name) => {
      const f = this.spawnFoe({ m, x, z, rot, alert: true, unique: 'sc_' + id, name, pack: 'sc_' + id });
      f.op = 1;
      f.target = this.lead;
      if (buff) f.buff(buff, t);
      return f;
    };
    for (const n of here) {
      mk(
        n.mon || D.foes,
        n.x,
        n.z,
        n.rot,
        first ? { odo: 'Brother Odo', apprentice: 'Tobin Orr', paybook: 'The Paymaster' }[id] : undefined,
      );
      first = false;
      n.dispose();
    }
    this.npcs = this.npcs.filter(n => n.npc !== id);
    if (here[0])
      for (const m of D.extra || []) {
        const p = this.freeNear(here[0].x + rnd.f(-3, 3), here[0].z + rnd.f(-3, 3)) || this.freeNear(here[0].x, here[0].z);
        if (p) mk(m, p.x, p.z);
      }
    S.voice(MONSTERS[D.foes || 'skelguard'].snd);
  },
  /** Called when anything dies: the last of an encounter's people settles it. */
  sceneKill(t) {
    const id = t.unique?.startsWith?.('sc_') && t.unique.slice(3);
    if (!id || this.deed(id) !== 'fight' || this.foes.some(f => !f.dead && f.unique === t.unique)) return;
    this.sceneSet(id, 'slain');
    SCENES[id].after?.(this);
  },
  /** Guards that come from nowhere in particular. */
  rouse(L) {
    for (const m of L) {
      const a = rnd.f(0, 6.28),
        h = this.lead,
        p = this.freeNear(h.x + Math.cos(a) * 4, h.z + Math.sin(a) * 4) || this.freeNear(h.x, h.z);
      if (p) {
        const f = this.spawnFoe({ m, ...p, alert: true });
        f.op = 0;
        f.target = h;
      }
    }
  },
  gift(...L) {
    const k = L.find(k => !this.found.has(k));
    if (k) this.named(k);
    else this.potion('xheal', 2);
  },
  arm(k) {
    if (!this.found.has(k)) this.named(k);
  },
  scathe(a, n) {
    a.hp = Math.max(1, a.hp - n);
    a.hurt = 1;
    S.hurt(a.ch.sex === 'f');
    this.log(`${a.name} loses ${n} hit points`, 'bad');
    this.ui.dirty = true;
  },
  wither() {
    const a = this.lead;
    if (this.px) this.scathe(a, Math.ceil(a.maxhp / 3));
    else if (a.st.lv > 1) {
      a.ch.drained++;
      a.refresh();
      this.log(`${a.name} has been drained of a level. Rest may restore it, and so can Brother Anselm`, 'bad');
    } else this.scathe(a, 99);
    this.ui.dirty = true;
  },
  wiser() {
    const c = this.hero.ch;
    c.ab.wis = Math.min(18, c.ab.wis + 1);
    this.hero.refresh();
    this.log(`${c.name}'s Wisdom is now ${c.ab.wis}`, 'good');
  },
  openLid(id) {
    const D = this.world.dyn.find(q => q.p.scene === id);
    if (!D) return;
    this.levels[this.levelId].props[D.p.i] = 1;
    S.stone();
    D.anim = D.lid;
    D.t = 0;
  },
  // ---- the cistern ----
  drained() {
    return !!this.levels.l1?.drained;
  },
  /** Takes what is in the strongbox while it is still under water. */
  raid() {
    const p = this.world.map.props.find(q => q.deep),
      L = this.levels[this.levelId],
      h = this.lead;
    if (!p || L.props[p.i]) return;
    L.props[p.i] = 1;
    this.chestLoot({ q: p.q, x: h.x, z: h.z - 1 });
  },
  drain(out) {
    const L = this.levels[this.levelId],
      w = this.world.map.scenes.find(s => s.id === 'cistern'),
      at = { x: w.x, z: w.z };
    this.ui.fade(out ? 'The water drains away' : 'The water rises again', () => {
      S.stone();
      const asleep = this.foes.find(f => f.unique === 'cistern' && !f.dead);
      if (!out) {
        if (asleep) {
          asleep.dispose();
          this.foes = this.foes.filter(f => f !== asleep);
          L.woke = 0;
          this.log('Whatever was down there has stopped moving', 'good');
        }
        const P = this.world.map.pool,
          under = o => P.some(([x, z]) => x === Math.floor(o.x) && z === Math.floor(o.z));
        for (const f of this.foes)
          if (!f.dead && under(f)) {
            f.x = at.x;
            f.z = at.z;
          }
        for (const i of this.items)
          if (under(i)) {
            i.x = at.x + rnd.f(-0.4, 0.4);
            i.z = at.z + rnd.f(-0.4, 0.4);
          }
      }
      L.drained = out ? 1 : 0;
      this.sceneSet('cistern', out ? 'drained' : 'full');
      this.hush = true;
      this.enter(this.levelId, at);
      this.hush = false;
      if (out && !L.woke) {
        L.woke = 1;
        const p = this.world.map.props.find(q => q.deep),
          f = this.freeNear(p.x + 1, p.z) || at;
        const c = this.spawnFoe({ m: this.px ? 'jelly' : 'cube', ...f, unique: 'cistern', alert: true });
        c.op = 0;
        this.log('Something that was asleep under the water is not asleep any more', 'warn');
        this.save();
      }
    });
  },
  // ---- approaching, and what comes of it ----
  /** The hymn and the knocking, which can be heard through the walls. */
  hear() {
    const M = this.world.map.scenes;
    if (!M || this.time < (this.hearT || 0)) return;
    this.hearT = this.time + 0.95;
    this.beat = ((this.beat || 0) + 1) % HYMN.length;
    for (const s of M) {
      const v = 1 - dist(s, this.lead) / 18;
      if (v <= 0 || this.deed(s.id)) continue;
      if (s.id === 'choir' && HYMN[this.beat] !== null) S.hymn(HYMN[this.beat], v);
      if (s.id === 'wick' && this.beat % 5 === 0) S.knock(v);
    }
  },
  /** Says that something is ahead, the first time the selected character comes near it. */
  notice() {
    this.hear();
    const M = this.world.map.scenes;
    if (!M || this.inFight) return;
    for (const s of M) {
      if (this.deed(s.id) || this.flags.scSeen?.[s.id] || dist(s, this.lead) > 8 || !this.world.sees(s.x, s.z)) continue;
      this.flags.scSeen = { ...this.flags.scSeen, [s.id]: 1 };
      const near = SCENES[s.id].near;
      this.log(near, 'warn');
      const c = this.party.filter(p => p.cid && p.up && REMARKS[s.id][p.cid]);
      const a = c.length ? rnd.pick(c) : this.lead,
        q = REMARKS[s.id][a.cid] || '';
      if (q) this.say(a, q);
      S.quest();
      this.spot(a, near, q);
      return;
    }
  },
  /** What the party has done in the Undercroft and the Ossuary catches up with the Prior. */
  omens(t) {
    if (this.flag('omens')) return;
    this.set('omens', 1);
    const cut = k => {
      t.hp = Math.max(1, Math.round(t.hp - t.maxhp * k));
    };
    let n = 0;
    if (this.deed('watch') === 'march') {
      for (const f of this.foes)
        if (f.mk === 'ghoul' && !f.dead && dist(f, t) < 12) {
          f.dead = true;
          f.alert = false;
          f.hp = 0;
        }
      cut(0.15);
      n++;
      this.log(
        "The old guard has been here before you. The Prior's servants lie dead around him, and there are four broken swords in his side",
        'good',
      );
    }
    if (this.deed('choir') === 'rest') {
      t.buff('held', 4);
      n++;
      this.log('Far above you, five voices are singing the evening hymn. The Prior stops to listen', 'good');
    }
    if (this.flag('priorName')) {
      cut(0.15);
      // By the rules of the pixel version, a first stage would make him fight harder and not less.
      if (!this.px) t.phase = Math.max(t.phase, 1);
      n++;
      this.say(this.lead, 'Wat! Your mother is calling you, Wat.');
      this.log(
        `The Prior flinches as though he has been struck, and ${this.px ? 'some of his anger leaves him' : 'he stops calling up the dead'}`,
        'good',
      );
    }
    if (n) this.toast('The Prior hesitates', 'What you did on your way here is helping you now');
  },
};
