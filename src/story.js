// The campaign's words: people, quests, books, banter and endings. What the pixel version tells as well comes from there, through saga.js.
// Dialogue: NPC -> node -> { t: text | fn(g), o: [[label, next, {if, do, tag, bar}]] }. `next` null closes.
// House style: complete sentences, a clear subject, and nothing left for the reader to decode.
import { SCENES, extend } from './scenes.js';
import { campfire } from './camp.js';
import { extendRenown } from './renown.js';
import { PRACTICE } from './drill.js';
import { TALK, BOSS, NOTES, HALLS, LIVES, tell, with_, here } from './saga.js';
const note = (g, k) => g.note_(k);
/** Sister Isaude is in the infirmary, and not with the party. */
const home = g => !!g.flag('isaudeTown') && !g.inParty('isaude') && !lost(g, 'isaude');
export const QUESTS = {
  main: {
    n: 'The Ninth Bell',
    s: {
      1: `Odile Marrick, the reeve of Vessen, has promised a rich reward to anyone who can silence the bell. The way down begins at the abbey door, on the north side of the green.`,
      2: `The stairs below the Ossuary are sealed by a bronze door. Prior Aldous carried the only key when he went down with the other monks, and he must have it still.`,
      3: `I have taken the Prior's key, and it will open the bronze door. Beyond it lies the old mine that the abbey was built to hide.`,
      4: `The mine runs far deeper than any seam of ore. Something huge has made its lair in the Deep Cut, and it stands between me and the only way down. I will need fire, because a troll's wounds close again unless they are burned.`,
      5: `There is a foundry beneath the mine, and its furnaces are burning. Abbot Corvane is there, and he knows more about the ninth bell than anybody.`,
      6: `The ninth bell hangs in a chamber below the foundry. Halvard Morrow, the man who cast it three hundred years ago, is still there beside it, and he is casting another.`,
      7: `The Bellfounder has fallen, but somebody is still ringing the bell. I must go to the girl at the rope, and decide what is to be done.`,
      8: `The ninth bell will trouble Vessen no longer.`,
    },
  },
  tam: {
    n: 'For the Whole of It',
    s: {
      1: `Edda Harrow's husband, Tam, dug graves for the abbey until he died this spring and was buried in the Undercroft. All the other dead come home to their families, and he never has. Edda would like his wedding ring back, and she wants him told to come in now, because it is late.`,
      2: `I have Tam Harrow's wedding ring. Edda is waiting by the churchyard wall in Vessen.`,
      3: `Edda has Tam's ring, and she knows what he was digging for.`,
    },
  },
  isaude: {
    n: 'The Sister Who Stayed',
    s: {
      1: `On the third night, Sister Isaude stood alone on the Ossuary stairs with a lamp and a mace, and held back the dead while Brother Anselm and the others escaped. No one has gone back to look for her.`,
      2: `I have found Sister Isaude alive. I should tell Brother Anselm.`,
      3: `Brother Anselm knows that Sister Isaude is alive.`,
    },
  },
  iron: {
    n: 'Storm-Coloured Iron',
    s: {
      1: `Bastien Orr, the smith, has told me about bell iron, a strange ore that hums when it touches stone. It was once dug from the drowned mine beneath the river. If I bring him a piece of it, he will forge me a weapon.`,
      2: `I have found a piece of bell iron. I must take it to Bastien Orr at his forge in Vessen.`,
      3: `Bastien has forged the bell iron into a weapon for me.`,
    },
  },
  ysolde: {
    n: 'A Name in the Burial Book',
    s: {
      1: `A girl of about nine went under the ice at the river gate, three hundred years ago. The clerk wrote down a number for her, and never asked who she was. Anything that belonged to her, or to Halvard Morrow the bellfounder, may give her name away. Miss CJ can do the rest.`,
      2: `The girl was called Ysolde Morrow. Miss CJ keeps the burial book, and she will want to put it right.`,
      3: `Miss CJ has written Ysolde Morrow's name in the burial book at last. The girl will not go with a stranger, but somebody who knows her name is not quite a stranger.`,
    },
  },
  clappers: {
    n: 'Eight Iron Tongues',
    s: {
      1: `I found the tongues of the eight abbey bells, and sent them up to the chapel on the kitchen hoist. Brother Anselm will wonder what they are.`,
      2: `Brother Anselm can hang the eight tongues again, and the eight bells would cover the ninth, as they always did. He will not touch a rope until I send word from below.`,
    },
  },
  beds: {
    n: 'Thirty-One Beds',
    s: {
      1: `Thirty-one children of the choir school had come home to their own beds, and nobody had said good night to them. They are asleep now. Brother Anselm knew them all.`,
      2: `Brother Anselm says that somebody must tell Father Corvane. He sat with every one of those children.`,
    },
  },
  soldiers: {
    n: 'The First Four Letters',
    s: {
      1: `The soldiers that Odile Marrick asked for did come, and they got further than anybody. She ought to know.`,
      2: `Odile knows that her soldiers came.`,
    },
  },
  pell: {
    n: 'Mrs Pell',
    s: {
      1: `Pell's mother is on the abbot's list. She still comes home at night, looks under the counter, and puts everything straight. Pell wishes that he knew what she has lost.`,
      2: `Pell knows that his mother is looking for a lost child, and he leaves her a lamp.`,
    },
  },
};
const sold = g => g.flag('founderDead');
const lost = (g, id) => g.party.some(p => p.cid === id && p.dead) || !!g.companions[id]?.dead;
/** The answers after a service that may have been refused for want of gold. The text sets `served` just before these are read. */
const served = no => [
  ['Thank you.', 'start', { if: g => g.served }],
  [no, 'start', { if: g => !g.served }],
];
export const NPCS = {
  odile: {
    n: 'Odile Marrick',
    role: 'Reeve of Vessen',
    look: {
      robe: '#3a4038',
      hair: '#6d6a66',
      sex: 'f',
      cloak: '#2a2f2c',
      hairdo: 'bun',
      face: { age: 0.9, jaw: -1, brow: -0.6, nose: -0.6, lips: 0.5 },
    },
    ...with_(
      TALK.odile,
      {
        first: [
          [
            g => g.flag('ending') === 'rope',
            `She does not come any nearer than she has to.\n\n"The dead are quiet," she says. "I can't say that you broke your word. But last night we all woke at the same moment, every one of us, and lay there listening." She looks at your hands. "I would rather not know what we were listening for."`,
          ],
          [
            g => g.flag('ended'),
            `Last night I lay awake waiting for the bell, and it never rang. The next thing I knew, it was morning, and I had slept the whole night through. I'd forgotten what that felt like.`,
          ],
        ],
        more: [['Who else here could help us?', 'help', { if: g => g.q('main') > 0 && !sold(g) }]],
      },
      {
        help: {
          t: `Bastien Orr will sell you weapons and armour at the forge. Brother Anselm looks after what's left of the infirmary, beside the chapel, and he can heal your wounds. Miss CJ taught everyone in this town to read, and if you find something strange down there, she'll know what it is.\n\nAll three will buy what you bring back, but each of them pays best for the things they deal in. Take blades to Bastien, potions to Anselm, and gems and scrolls to Miss CJ.\n\nYou should also speak to Edda Harrow, by the churchyard wall. She needs help more than any of us, and she's too proud to ask for it.`,
          o: [['Thank you.', null]],
        },
        reward: {
          t: g =>
            g.flag('ending') === 'rope'
              ? `She stops beside the well and will not come any closer to you.\n\n"The bell has stopped," she says. "The dead have stopped, too, every one of them. They're all facing this way." She sets the money down on the stones and steps back. "You're standing as still as they are. You look like one of them."`
              : `You came back. Listen to how quiet it is! I had forgotten that a night could be this quiet.\n\nThe rest of the town chest is yours, just as I promised.`,
          do: g => {
            if (!g.flag('paid')) {
              g.set('paid', 1);
              g.gold(g.flag('kind') ? 550 : 1100);
              g.party_xp(2000);
            }
          },
          o: [
            ['I meant what I said. Keep half of it for seed.', 'seed', { if: g => g.flag('kind') && g.flag('ending') !== 'rope' }],
            ['Goodbye, Odile.', null],
          ],
        },
        seed: {
          t: `She smiles, and it makes her look ten years younger.\n\n"I know you did," she says. "I only counted out half. The other half is already set aside for the spring planting."`,
          o: [['Goodbye, Odile.', null]],
        },
      },
    ),
    entry: g => (g.flag('ended') && !g.flag('paid') ? 'reward' : 'start'),
  },
  edda: {
    n: 'Edda Harrow',
    role: 'Gravedigger',
    look: { robe: '#40352c', hair: '#8a5a34', sex: 'f', apron: 1, hairdo: 'braid', face: { jaw: -0.8, cheek: 0.7, nose: -1.3 } },
    ...tell(TALK.edda, { late: ['tam', 'ring'] }),
  },
  bastien: {
    n: 'Bastien Orr',
    role: 'Smith',
    look: {
      robe: '#2f2a27',
      hair: '#1c1a19',
      sex: 'm',
      apron: 1,
      bulk: 1.15,
      face: { jaw: 1.1, brow: 1.2, nose: 1, broken: 1, neck: 1, age: 0.5 },
    },
    ...with_(
      TALK.bastien,
      {
        first: [
          [g => g.flag('tobinTold'), `He does not look up from the anvil. "Say what you need," he says, "and I'll get it for you."`],
          [
            g => g.flag('ended'),
            `No bell last night. I lay there waiting for it, and in the end I got up and made nails. Now, what can I get you?`,
          ],
          [
            g => g.q('iron') === 3 && g.q('main') < 5,
            `How is that weapon treating you? If the balance is off, lie to me. It's the finest thing I've ever made.`,
          ],
        ],
        // The Tobin of this version, the wares and the prices are told in this version's own way.
        drop: ['arms', 'odd', 'crack', 'tobin'],
        skip: ['tobin', 'prior'],
        when: Object.fromEntries(['bell', 'tenth', 'boy', 'metal', 'bones', 'place'].map(k => [k, g => !g.flag('tobinTold')])),
        top: [
          ['Show me what you have.', 'shop', { shop: 'smith' }],
          ['Coat my weapon with silver. (120 gp)', 'silver', { if: g => !g.px && g.canSilver() }],
          ['I found this in the mine.', 'forge', { if: g => g.q('iron') === 2 }],
          ['Can you improve what I am wearing?', 'temper'],
          [
            'The weapon you made is perfect.',
            'praise',
            {
              if: g => g.q('iron') === 3 && !g.flag('ironPraised') && !g.flag('tobinTold'),
            },
          ],
        ],
        more: [['What metal is that bell made of?', 'iron', { if: g => g.q('iron') === 0 && !g.flag('tobinTold') }]],
      },
      {
        praise: {
          t: `He goes rather red, and finds something to do with the tongs.\n\n"I said that you could lie to me," he says. "I didn't expect you to be so quick about it."`,
          do: g => g.set('ironPraised', 1),
          o: [['It was not a lie.', 'start']],
        },
        temper: {
          t: g =>
            `Put it on my bench, and I'll see what I can do. Gold is enough for the first improvement. After that, plain steel has nothing left to give, and I need bell iron to go any further.${g.flags.iron ? `\n\nHe turns the splinter over with a pair of tongs, and it hums. "Where did you pull this out of?" he says. "No, don't tell me. Just bring me every one that you find."` : `\n\nThey say that some of the things down there have splinters of it in them, and that those are the ones with names. I'd want to be well paid before I went to look.`}`,
          o: [
            ['Then let us begin.', 'shop', { shop: 'smith' }],
            ['I will think about it.', null],
          ],
        },
        silver: {
          t: g =>
            (g.served = g.silver())
              ? `He works the silver leaf into the metal with a soft cloth, and he takes his time over it.\n\n"There are things down there that ordinary iron passes straight through, as if they were smoke," he says. "They'll feel this."`
              : `You don't have enough gold. I'd do the work for nothing, but I had to pay for the silver.`,
          o: served('I will come back when I have the gold.'),
        },
        iron: {
          t: `My grandfather used to tell me about bell iron. It came from the old mine beneath the river, it was the colour of a storm cloud, and it hummed when you set it down on stone. The man who made that bell dug for more of it until the river broke through the roof and drowned the mine.\n\nIf there's a piece of it left down there, bring it to me. I'd like to make one thing from that metal that isn't a bell.`,
          o: [['I will look for it.', null, { do: g => g.quest('iron', 1) }]],
        },
        forge: {
          t: `He sets the iron down on the anvil. The anvil begins to sing, and he snatches his hand away as if something had bitten it.\n\n"So the old man was telling the truth," he says. "Well, there's only enough here for one weapon, and I'll only get one chance at it. What would you like it to be?"`,
          o: [
            ['A long sword.', 'done', { do: g => g.forge('longsword'), if: g => g.canWield('longsword') }],
            [
              'A two-handed sword.',
              'done',
              {
                do: g => g.forge('greatsword'),
                if: g => g.canWield('greatsword'),
              },
            ],
            ['A battle axe.', 'done', { do: g => g.forge('battleaxe'), if: g => g.canWield('battleaxe') }],
            ['A mace.', 'done', { do: g => g.forge('mace'), if: g => g.canWield('mace') }],
            ['A dagger.', 'done', { do: g => g.forge('dagger'), if: g => g.canWield('dagger') }],
            ['A longbow, bound with the iron.', 'done', { do: g => g.forge('longbow'), if: g => g.canWield('longbow') }],
            ['A staff, shod with the iron.', 'done', { do: g => g.forge('staff'), if: g => g.canWield('staff') }],
            ['Let me think about it first.', null],
          ],
        },
        done: {
          t: g =>
            `The work takes him all night. ${g.flag('ended') ? 'There is no bell to work against any more, and you can hear his hammer from one end of the town to the other.' : 'When the ninth bell rings, you hear his hammer carry on straight through it, and for once the hammer is the louder of the two.'}\n\nIn the morning, he comes out with soot to his elbows and offers you the weapon, grip first. "It hums a little," he says. "That's the iron. It won't do you any harm."`,
          o: [
            ['It is beautiful work.', null],
            ['What do I owe you?', 'owe'],
          ],
        },
        owe: {
          t: g =>
            g.flag('ended')
              ? `You don't owe me any gold. I had a full night's sleep, and I'd have paid you for that.`
              : `You don't owe me any gold. Just go down there and put a stop to that noise.`,
          o: [
            ['I mean to.', null, { if: g => !g.flag('ended') }],
            ['Thank you, Bastien.', null, { if: g => g.flag('ended') }],
          ],
        },
      },
    ),
    again: g => (g.flag('tobinTold') ? [`"Is that all?" he says, to the anvil.`, `He waits, with his back to you.`] : TALK.bastien.again),
    back: g =>
      g.flag('tobinTold')
        ? [
            `He sees who it is, and goes on hammering. After a while he says, "Well?"`,
            `"Buy something or don't," says Bastien. He does not turn around.`,
          ]
        : TALK.bastien.back,
  },
  anselm: {
    n: 'Brother Anselm',
    role: 'Infirmarian',
    look: { robe: '#4b4238', hair: '#b9b2a6', sex: 'm', tonsure: 1, face: { age: 1.2, jaw: -0.6, nose: 0.7, cheek: 0.6, stubble: 0.2 } },
    ...with_(
      TALK.anselm,
      {
        // Isaude may have come home by herself, or be standing beside the party, or have fallen since she was found.
        first: [
          [
            g => g.q('isaude') === 2 && !home(g),
            `Is it true? They're saying at the well that you found one of our sisters alive. Please, tell me plainly. I'm too old to have my hopes raised for nothing.`,
            `Please, tell me plainly. Which of our sisters did you find?`,
          ],
          [
            g => g.flag('ended') && g.q('isaude') !== 2,
            `Peace be with you. I slept through both of my prayers this morning, and nobody has complained. Sit down if you're bleeding.`,
          ],
        ],
        late: ['isaude', 'rest', 'small'],
        when: { isaude: home },
        top: [
          ['Please heal us.', 'heal', { do: g => g.templeHeal() }],
          ['Show me your remedies.', 'shop', { shop: 'temple' }],
          ['One of my companions is dead.', 'raise', { if: g => g.deadCompanion() }],
          [
            'Sister Isaude is alive.',
            'alive',
            {
              if: g => g.q('isaude') === 2 && !home(g) && !lost(g, 'isaude'),
            },
          ],
          [
            'It was Sister Isaude. She was alive when I found her, but she has fallen since.',
            'fell',
            { if: g => g.q('isaude') === 2 && lost(g, 'isaude') },
          ],
        ],
      },
      {
        heal: {
          t: `He washes his hands with great care, and then he hums an old hymn under his breath while he works. Your wounds close beneath his fingers. Wherever the dead have chilled you, the warmth creeps slowly back, prickling like an arm that has been slept on.`,
          o: [['Thank you.', 'start']],
        },
        raise: {
          t: g =>
            (g.served = g.raise())
              ? `He sends you outside to wait, and the wait is a long one. When the door finally opens, there are two people standing in the doorway. One of them is Brother Anselm. The other is pale, unsteady, and asking for a drink of water.`
              : g.oils() < 300
                ? `I can call them back. The holy oils for it cost three hundred crowns, but Odile has told me what you left for the seed, and the chapel will pay for half of them. That leaves a hundred and fifty. I'm sorry that I have to ask for any of it.`
                : `I can call them back, but the holy oils for it cost three hundred crowns, and I've already used the last of mine. I'm sorry. I would never ask you for money if I could make them myself.`,
          o: served('I will find the money.'),
        },
        alive: {
          t: `His legs seem to give way, and he sits down on the step.\n\n"I told the others that she was dead," he says, when he can speak. "I said it so that none of them would go back for her. I've prayed for her soul every night since."\n\nHe lifts a small bone charm from around his neck and presses it into your hand. "The abbey has sold hundreds of Saint Orrin's knucklebones to pilgrims, and I'm ashamed to say that nearly all of them came from pigs. This one is real. Please, take it."`,
          do: g => note(g, 'isaudetold'),
          o: [['She would like to see you.', null]],
        },
        fell: {
          t: `He shuts his eyes. "Isaude," he says. "Then she was alive, all that time."\n\nWhen he opens them again, he is already looking for his stole. "I left her once," he says. "I will not do it a second time. Ask me to call her back, and I'll try. I only wish that the oils cost less."`,
          o: [
            ['I have something else to ask first.', 'start'],
            ['I will come back.', null],
          ],
        },
      },
    ),
  },
  perpetua: {
    n: 'Miss CJ',
    role: 'Schoolmistress',
    look: {
      robe: '#2d3446',
      hair: '#d8d4cc',
      sex: 'f',
      cloak: '#1f2430',
      hairdo: 'bun',
      face: { age: 1.3, jaw: -1.7, cheek: 0.8, nose: -0.9, lips: 0.2 },
    },
    ...with_(
      TALK.perpetua,
      {
        first: [
          [
            g => g.flag('ended'),
            `Come in, and mind the globe. I have begun to correct it, now that there is time. It turns out that it is all wrong.`,
          ],
        ],
        top: [
          ['Show me your scrolls.', 'shop', { shop: 'sage' }],
          ['Identify the things I am carrying. (40 gp each)', 'ident', { if: g => g.unknowns() > 0 }],
        ],
        on: { whose: g => g.quest('ysolde', 1), how: g => g.quest('ysolde', 1) },
        more: [
          ['The girl was called Ysolde Morrow.', 'name', { if: g => g.flag('ended') && g.q('ysolde') === 2 }],
          ['What can you tell me about trolls?', 'troll', { if: g => g.q('main') >= 3 }],
          ['Why does iron pass through some of the dead?', 'silver', { if: g => g.q('main') >= 2 }],
        ],
      },
      {
        ident: {
          t: g => {
            const n = (g.served = g.identifyAll());
            return n
              ? `She examines everything twice, first with her spectacles on and then with them off, and writes you a neat label for each piece.\n\n"There you are," she says. "It's remarkable what people leave lying about in the dark."`
              : `I charge forty crowns for each item, my dear, and you don't have enough. I'd do it for nothing if this roof didn't leak.`;
          },
          o: served('I will come back when I have the gold.'),
        },
        name: {
          t: `She takes down the old burial book and opens a bottle of ink. She strikes out a number that was written three hundred years ago, and above it, in a steady hand, she writes the name Ysolde Morrow.\n\n"There," she says, and she blows on the ink until it is dry. "It is three hundred years late, but it is in the right place."`,
          do: g => note(g, 'written'),
          o: [['That is where it belongs.', null]],
        },
        troll: {
          t: `Their wounds heal almost as fast as you can make them. People believe that they've killed a troll, and they turn their backs on it. Then it gets up again and kills them.\n\nOnly fire or acid will stop the flesh from growing back. If you have no magic, take a weapon that burns. If you don't have one of those either, I'd advise you to go around.`,
          o: [['That is useful to know.', 'start']],
        },
        silver: {
          t: g =>
            g.px
              ? `You're thinking of the shadows. There is hardly anything left of their bodies, so ordinary iron passes straight through them.\n\nA weapon with a true enchantment on it will hurt them, and so will a spell. Bastien can improve a blade until it bites, and he charges far less than he should.`
              : `You're thinking of shadows and wights. There is hardly anything left of their bodies, so ordinary iron passes straight through them.\n\nA weapon with a true enchantment on it will hurt them both, and so will a spell. Silver will hurt a wight, but a shadow does not even notice it. Bastien can coat a blade with silver for you, and he charges far less than he should.`,
          o: [['That is useful to know.', 'start']],
        },
      },
    ),
  },
  brannoc: {
    n: 'Brannoc Thule',
    role: 'Retired Sergeant',
    companion: 1,
    d: {
      start: {
        t: g =>
          g.flag('brannocMet')
            ? `I'm ready to go whenever you are. If you're not going, that's fine as well. It's a comfortable chair.`
            : `I was a sergeant for nineteen years, so let me save you some trouble. I'm retired. I'm not looking for work, and I don't miss it. It's also pure chance that I put my chair where I can keep an eye on the abbey door.`,
        do: g => g.set('brannocMet', 1),
        o: [
          ['Why is your sword freshly sharpened?', 'sword', { if: g => !g.flag('brannocIn') && !g.flag('ended') }],
          ['Come with me.', 'join'],
          ['Enjoy your chair.', null],
        ],
      },
      sword: {
        t: `It gives me something to do in the evenings.\n\nLook, if you go down there alone, we'll be burying you by Thursday. On Friday you'll climb back out of the ground, and I'll be the one who has to put you down again. I'd rather not have to do that.`,
        o: [
          ['Then come with me.', 'join'],
          ['I will manage on my own.', null],
        ],
      },
      join: {
        t: g =>
          g.join('brannoc')
            ? `He gets to his feet, looks at the chair for a moment, and turns it around to face the wall.\n\n"Stay clear of my shield arm," he says. "We can work out everything else as we go."`
            : `You already have three people with you, and that's as many as I'd want to look after in a narrow corridor. Send one of them back here, and then we'll talk.`,
        do: g => g.set('brannocIn', 1),
        o: [['All right.', null]],
      },
    },
  },
  wren: {
    n: 'Wren',
    role: 'Of No Fixed Address',
    companion: 1,
    d: {
      start: {
        t: g =>
          g.flag('wrenMet')
            ? `You're back! I've been very well behaved while you were gone, or at least nobody can prove otherwise.`
            : `If you've lost a purse, I never saw it, and there was hardly anything in it.\n\nBut if you're going into the abbey, you and I should talk. Those monks were rich, and they put a lock on everything they owned. I've been thinking about those locks for a month.`,
        do: g => g.set('wrenMet', 1),
        o: [
          ['Are you not afraid of the dead?', 'dead', { if: g => !g.flag('wrenIn') && !g.flag('ended') }],
          ['Come with me.', 'join'],
          ['Not today.', null],
        ],
      },
      dead: {
        t: `I grew up in the plague houses at Carrow, so the dead don't frighten me. I've always gone through their pockets, and until now none of them has ever objected.\n\nThis lot will object, I suppose. That's why you'll be standing in front of them, and I'll be standing behind them with a knife.`,
        o: [
          ['Come with me, then.', 'join'],
          ['Not today.', null],
        ],
      },
      join: {
        t: g =>
          g.join('wren')
            ? `"Then here are the rules," says Wren. "I look at the floor before you step on it. Nobody touches a chest until I've checked it. And if I ever tell you to run, you'll have to catch up, because I'll already be running."`
            : `You already have three people with you, and I don't like crowds. I steal from crowds. I don't walk around in them.`,
        do: g => g.set('wrenIn', 1),
        o: [
          ['Agreed.', null, { if: g => g.inParty('wren') }],
          ['Another time, then.', null, { if: g => !g.inParty('wren') }],
        ],
      },
    },
  },
  isaude: {
    n: 'Sister Isaude',
    role: 'Of the Abbey of Saint Orrin',
    companion: 1,
    d: {
      start: {
        t: g =>
          g.flag('isaudeMet') && !g.flag('isaudeIn') && !g.flag('isaudeNine')
            ? `You haven't answered me about Brother Anselm. Did he get the others out?`
            : g.flag('isaudeMet')
              ? `I've had plenty of rest, thank you, and I find that I don't care for it. Is there something useful I can do?`
              : `A woman in a torn habit sits against the wall with a mace across her knees. Behind her, the days have been scratched into the stone in neat rows. She looks at your face, and then she looks very carefully at your hands.\n\n"You're breathing," she says. "That's good. You would be surprised how many of my visitors aren't. Tell me, did Brother Anselm get the others out?"`,
        do: g => {
          if (!g.flag('isaudeMet')) {
            g.set('isaudeMet', 1);
            g.quest('isaude', 2);
            g.party_xp(1200);
          }
        },
        o: [
          ['He did. All nine of them are safe.', 'nine', { if: g => !g.flag('isaudeIn') && !g.flag('isaudeNine') }],
          ['Come with me.', 'join'],
          ['Go up to the town. The way is clear.', 'up', { if: g => !g.flag('isaudeIn') && g.levelId !== 'town' }],
          ['Rest a while longer.', null],
        ],
      },
      nine: {
        t: `"Then it was worth it," she says, and she closes her eyes for the length of a breath.\n\n"I've been shut in this cell for thirty-six days, if I've counted the bells correctly. The Prior comes to my door every night, and he whispers the names of people I love. I have had a long time to think about what I would like to say to him in return."`,
        do: g => g.set('isaudeNine', 1),
        o: [
          ['Come with me.', 'join'],
          ['Go up to the town. The way is clear.', 'up'],
        ],
      },
      join: {
        t: g =>
          g.join('isaude')
            ? `She gets up slowly and stiffly, but by the time she is standing, she looks like someone you would not want to argue with.\n\n"I can heal you if you fall," she says, "but I would take it as a courtesy if you didn't make a habit of it."`
            : `You already have three companions to watch your back, and I would only get in their way. ${g.levelId === 'town' ? `I'll stay here` : `I'll wait for you in town`}, where I can be of some use to Brother Anselm.`,
        do: g => {
          g.set('isaudeIn', 1);
          if (!g.inParty('isaude')) g.set('isaudeTown', 1);
        },
        o: [
          ['Good.', null, { if: g => g.inParty('isaude') }],
          ['Then I know where to find you.', null, { if: g => !g.inParty('isaude') }],
        ],
      },
      up: {
        t: `"Then I'll go to the infirmary. Brother Anselm has never learned to tie a bandage properly, and somebody ought to be there to correct him. Come and find me if you change your mind about wanting my help."`,
        do: g => {
          g.set('isaudeTown', 1);
          g.set('isaudeIn', 1);
          g.sendHome('isaude');
        },
        o: [['Go safely.', null]],
      },
    },
  },
  corvin: {
    n: 'Corvin Ash',
    role: 'Lapsed Student of Magic',
    companion: 1,
    d: {
      start: {
        t: g =>
          g.flag('corvinMet')
            ? `Ah, it's you again. I was just beginning to enjoy an afternoon without anyone shooting at me.`
            : `Please don't step there! Or there, if you don't mind. Those are my notes.\n\nMy name is Corvin Ash. I came down here to study the sound of the bell, and I have spent the last four days studying it from behind this rock, because the tunnels are full of gnolls. I have two spells and one biscuit left.`,
        do: g => g.set('corvinMet', 1),
        o: [
          ['What have you learned about the bell?', 'learn', { if: g => !g.flag('corvinIn') }],
          ['Come with me.', 'join'],
          ['Stay behind your rock.', null, { if: g => g.levelId !== 'town' }],
          ['Go on with your notes.', null, { if: g => g.levelId === 'town' }],
        ],
      },
      learn: {
        t: `I've learned that everyone is wrong about it. They all say that the bell raises the dead, but a bell can't lift anything. All a bell can do is call. Some part of the dead can still hear it, and they answer.\n\nWhat nobody ever asks is what it is calling them for. They walk, they knock, and they look past you into the room. I have written the word 'why' in the margin eleven times.`,
        o: [
          ['Come with me.', 'join'],
          ['That is not very comforting.', 'join2'],
        ],
      },
      join2: {
        t: `No, I don't suppose it is. I did try to put it more cheerfully in my notes.`,
        o: [
          ['Come with me.', 'join'],
          ['Keep up the good work.', null],
        ],
      },
      join: {
        t: g =>
          g.join('corvin')
            ? `"Marvellous!" he says, gathering up his papers. "I have only two conditions. The first is that nobody is allowed to hit me, ever, for any reason. The second is that when I shout 'stand back', you do it at once, because you'll have about half a second."`
            : `I see that you already have three companions. In that case, I'll ${g.levelId === 'town' ? 'stay here with my books' : `follow the way you've cleared and go up to the town`}. Somebody has to live long enough to publish these notes.`,
        do: g => {
          g.set('corvinIn', 1);
          if (!g.inParty('corvin')) {
            g.set('corvinTown', 1);
            g.sendHome('corvin');
          }
        },
        o: [['Understood.', null]],
      },
    },
  },
  corvane: {
    n: 'Abbot Corvane',
    role: 'Abbot of Saint Orrin',
    ...with_(
      BOSS.corvane.before,
      {
        own: 1,
        shut: { n: 'Fight.', do: g => g.hostile('corvane') },
        on: { beds: g => g.set('corvaneShaken', 1) },
        more: [['Let Isaude speak to him.', 'isaude', { if: g => g.inParty('isaude') }]],
      },
      {
        isaude: {
          t: `"Father Abbot," says Isaude gently. "It's past the eighth bell. You should have come in to supper."\n\nFor a moment his face crumples, and he is only an old man who is a long way from home. Behind him, his followers glance at one another and step back.\n\n"You were always so punctual, child," he says. "I am sorry. I gave the children my word, and I cannot leave them in the dark."`,
          do: g => g.set('corvaneShaken', 1),
          o: [['Fight.', null, { do: g => g.hostile('corvane') }]],
        },
      },
    ),
  },
  founder: {
    n: 'Halvard Morrow',
    role: 'The Bellfounder',
    ...tell(BOSS.founder.before, { own: 1, shut: { n: 'Fight.', do: g => g.hostile('founder') } }),
  },
  ysolde: {
    n: g => (g.flag('name') ? 'Ysolde Morrow' : 'The Girl at the Rope'),
    role: '',
    look: { robe: '#7c8894', hair: '#c8c0b0', sex: 'f', child: 1, ghost: 1 },
    ...tell(TALK.ysolde, { own: 1 }),
  },
  prior_before: { n: 'Prior Aldous', role: 'At the head of the table', ...tell(BOSS.prior.before, { own: 1 }) },
  prior_after: { n: 'Prior Aldous', role: 'At rest', ...tell(BOSS.prior.after, { own: 1 }) },
  corvane_after: { n: 'Abbot Corvane', role: 'Dying', ...tell(BOSS.corvane.after, { own: 1 }) },
  founder_after: { n: 'Halvard Morrow', role: 'Dying', ...tell(BOSS.founder.after, { own: 1 }) },
  joss: {
    n: 'Joss Tully',
    role: 'Innkeeper',
    look: { robe: '#5a4632', hair: '#8a5a34', sex: 'm', apron: 1, bulk: 1.1, beard: 0.3, face: { cheek: 1, jaw: 0.7, nose: 0.6 } },
    ...tell(TALK.innkeeper, {
      // Jem has a house and a conversation of his own here.
      drop: ['jem'],
      first: [
        [
          g => g.flag('ended'),
          `Nobody knocked last night. I sat up with the poker until dawn, and then I felt foolish and made breakfast. There's plenty of it.`,
        ],
      ],
      top: [['Who is looking for work?', null, { do: g => g.ui.open('inn') }]],
    }),
  },
  ...HALLS,
  ...LIVES,
};
Object.assign(NPCS, SCENES);
extend(NPCS);
extendRenown(NPCS);
campfire(NPCS);
const P = k => [NOTES[k].n, here(NOTES[k].t)];
/** What can be read, by level. The first three of each keep their places, because the story asks whether some of them have been read. */
export const LORE = {
  l1: [P('roll'), P('rules'), P('pillar'), P('ducks'), P('lines'), P('socks')],
  l2: [P('bones'), P('aldous'), P('order'), P('menu'), P('mother'), P('tally'), P('ward'), P('reserved')],
  l3: [
    [
      'A shift record',
      `"Forty men went down this morning, and thirty-eight came up tonight. Master Morrow says that forty names are written in the book, and so forty men will be paid."`,
    ],
    [
      `A surveyor's report, stained with water`,
      `"The river is now only eleven feet above the roof of the tunnel. I went to warn Master Morrow, and he asked me whether I could hear her through the rock. I said that I could hear the river. He told me that he had not meant the river."`,
    ],
    P('shift'),
  ],
  l4: [
    [
      'Words carved with a pickaxe',
      `"THERE IS NO ORE HERE. THERE HAS BEEN NONE FOR A MONTH. HE TELLS US TO KEEP DIGGING. HE SAYS THAT SHE IS COLD."`,
    ],
    [
      'A logbook with teeth marks',
      `"Something is living in the lower cut. It took our mule, and then it took the boy we sent to look for the mule. We drove it off with burning lamp oil, but two nights later it came back, and it had grown."`,
    ],
    P('slate'),
  ],
  l5: [P('tenth'), P('list'), P('tablet'), P('ledger'), P('ambrose'), P('sworn'), P('floor'), P('gifts'), P('unsent')],
  l6: [P('wall')],
};
export const BANTER = {
  brannoc: {
    l1: `Keep your shields up and your voices down. I've lost good soldiers in safer places than this.`,
    l2: `Look at the skulls. Every one of them is facing the door, and somebody must have turned them that way.`,
    l3: `Those are boot prints, big ones, and they were made by something alive. I never thought that would cheer me up.`,
    l4: `I can't hear the river any more. We must be a very long way down.`,
    l5: `They're standing in ranks. Somebody has been training these farmers to fight, and it wasn't to keep them safe.`,
    l6: `I had a daughter once. I'm telling you now, in case you see me hesitate.`,
    low: `You're bleeding badly. Drink a potion.`,
    down: `Give me a moment. I can still stand.`,
  },
  wren: {
    l1: `Watch out for the big flat stones. They're newer than the others, and I don't like what that means.`,
    l2: `All right, I take it back. I'm not going through these people's pockets.`,
    l3: `There are three ways out of here, and I only trust one of them.`,
    l4: `Do you know what's worse than finding bones? Finding none at all. It means that something is eating those too.`,
    l5: `There's gold leaf on the ceiling, and not one good lock on the doors. They wanted people to come in.`,
    l6: `I'm not frightened. I'm standing behind you for tactical reasons.`,
    low: `You look awful. Please do something about that.`,
    down: `Ow! All right, that one was my fault.`,
  },
  isaude: {
    l1: `I used to sweep this floor every morning, and I was always so bored. I would give anything to be bored here again.`,
    l2: `Prior Aldous, I know that you can hear me. I have something to say to you.`,
    l3: `They always told us that this was a wine cellar.`,
    l4: `Would somebody please talk? It doesn't have to be interesting.`,
    l5: `That's Father Corvane's voice. He's singing the children's hymn. He always used to sing the low part for them.`,
    l6: `There's somebody holding the rope. Oh, no. She's only a child.`,
    low: `Hold still, and let me see that wound.`,
    down: `I'm only resting. Don't you dare start praying for me.`,
  },
  corvin: {
    l1: `This stonework is fascinating. Could we possibly be fascinated by it while walking a little faster?`,
    l2: `Can you feel that in your teeth? The bell is still sounding, but it's too low for us to hear.`,
    l3: `My rock is just over there. I only mention it in case anybody needs a good rock to hide behind.`,
    l4: `Trolls! At last, here is a problem that can actually be solved with fire.`,
    l5: `There's no fuel in those furnaces. Something is certainly burning, but I can't see what, and I don't like it.`,
    l6: `I've written eleven pages of theory about this place, and all of them are wrong.`,
    low: `You've gone a very worrying colour.`,
    down: `I did say that nobody was allowed to hit me. I was quite clear about it.`,
  },
};
/** What is shown while a level opens. Where there are two, the first is true by the older rules and the second by those of the pixel version. */
export const TIPS = [
  [
    'Skeletons take only half damage from swords, arrows and other sharp weapons. Use a mace or a hammer against them.',
    'A mace or a sling does 2 more damage to skeletons.',
  ],
  'A lower armour class is better. An armour class of 0 is very good, and anything below 0 is better still.',
  [
    'You gain experience for the gold you recover, as well as for the enemies you defeat.',
    'You gain experience for what you finish and find out, as well as for the enemies you defeat.',
  ],
  'Your spells return when you rest. Choose a place where nothing can walk in on you.',
  'A troll will keep healing unless it has been wounded by fire or acid.',
  'A thief who strikes while hidden does far more damage with that first blow.',
  'Light every pilgrim lantern you find. You can travel instantly between any two that are lit.',
  [
    'Wearing a helm turns a critical hit into an ordinary one.',
    'Armour protects you better only when the smith has improved it, or when it is magical.',
  ],
  'The touch of a ghoul can paralyse you, but elves are immune to it.',
  [
    'Ordinary iron cannot harm shadows or wights. Use spells or a magic weapon. Silver works on wights, but not on shadows.',
    'Ordinary iron cannot harm shadows. Use spells or a magic weapon.',
  ],
  'In a turn-based fight, you can move, act, and then use whatever is left of your move.',
  'Click a portrait to command that character. Double-click it to open their inventory.',
];
export const tipsOf = px => TIPS.map(t => (Array.isArray(t) ? t[+px] : t));
/** The other people of the town. They have no quests to give, only their own troubles. */
Object.assign(NPCS, {
  hob: {
    n: 'Hob Sallow',
    role: 'Gate Warden',
    look: { robe: '#3a3f46', hair: '#4a4038', sex: 'm', cloak: '#2c2f38', beard: 0.5, face: { jaw: 0.6, nose: 1.1, age: 0.7 } },
    d: {
      start: {
        t: g =>
          g.flag('ended')
            ? `I've taken the bar off. I keep walking over to look at it, lying there on the ground. I had forgotten how much light comes in under this gate.`
            : `The gate stays shut until morning, and I'm sorry if that's a trouble to you. I don't open it after dark for anybody. I made that mistake once already.`,
        o: [
          ['What happened?', 'once', { if: g => !g.flag('ended') }],
          ['Is anything out there now?', 'out', { if: g => !g.flag('ended') }],
          ['Good night, Hob.', null],
        ],
      },
      once: {
        t: `My brother knocked. I knew his voice, and he knew my name, so I lifted the bar.\n\nI had carried his coffin myself, nine days before.`,
        o: [
          ['Is anything out there now?', 'out'],
          ['I am sorry. I will leave you to your watch.', null],
        ],
      },
      out: {
        t: `They come up the road as far as the ditch, and then they stop and stand there in a line. They don't try to get in. They only listen.\n\nWhen the bell rings, they all turn their heads at the same moment. That's the part I can't get used to.`,
        o: [['Keep that gate shut.', null]],
      },
    },
  },
  dorrit: {
    n: 'Dorrit Vane',
    role: 'Chandler',
    look: { robe: '#4a3a34', hair: '#6a4a30', sex: 'f', apron: 1, hairdo: 'loose', face: { jaw: -1.2, cheek: 0.2, lips: 1.9, nose: -1.6 } },
    d: {
      start: {
        t: g =>
          g.flag('ended')
            ? `I'm letting it burn down. I've tended this fire for forty nights, and now I don't quite know what to do with my hands.`
            : `Stand on this side, out of the smoke. I used to make candles. Now I keep the fire going, because I'm the only one left who can stand the smell of tallow.`,
        o: [
          ['Who are you burning?', 'who', { if: g => !g.flag('ended') }],
          ['Goodbye, Dorrit.', null],
        ],
      },
      who: {
        t: `The ones nobody came to claim. Edda buries everyone who still has family here to ask for it, and she is very good about it. But there are whole houses in this street with no family left, and if I don't do this, they'll be up again by midnight.\n\nI say their names first. Miss CJ wrote them all down for me.`,
        o: [
          ['That is a kind thing to do.', null],
          ['I will leave you to it.', null],
        ],
      },
    },
  },
  nan: {
    n: 'Old Nan Tully',
    role: 'Washerwoman',
    look: {
      robe: '#3d4250',
      hair: '#c9c5bb',
      sex: 'f',
      cloak: '#2a2c36',
      kerchief: '#6a4a40',
      face: { age: 1.5, jaw: -0.8, cheek: -0.2, nose: 0.1, lips: -0.4, eye: 0 },
    },
    d: {
      start: {
        t: g =>
          g.flag('nanTold')
            ? `Ysolde. I say it every time I light one. My grandmother would have liked to know it.`
            : `I light the candles here every night, and I set the little shoes straight. It's for the little girl who went under the ice at the river gate. My grandmother lit them, and her grandmother did it before her, and not one of us ever knew what the child was called.`,
        o: [
          ['Whose shoes are those?', 'shoes'],
          ['The child was called Ysolde Morrow.', 'named', { if: g => g.flag('name') && !g.flag('nanTold') }],
          ['Good night, Nan.', null],
        ],
      },
      named: {
        t: `She stops with the taper in her hand, and it burns down almost to her fingers before she remembers it.\n\n"Ysolde," she says. "Ysolde. Well, there you are, my love." She bends down slowly and moves the smallest pair of shoes a little nearer to the light. "All those years, and we only ever called her 'the little girl'."`,
        do: g => g.set('nanTold', 1),
        o: [['Good night, Nan.', null]],
      },
      shoes: {
        t: `Nobody's. Somebody leaves a new pair every winter, always the same small size, and nobody has ever owned up to it.\n\nThis year there was no one left to do it, so I made a pair myself.`,
        o: [['They are good shoes.', null]],
      },
    },
  },
  pell: {
    n: 'Pell Garrow',
    role: 'Grocer',
    look: { robe: '#4a4a34', hair: '#8a7a5a', sex: 'm', apron: 1, bulk: 1, beard: 0.4, face: { cheek: 1, jaw: 1.1, nose: 0.9 } },
    ...with_(
      TALK.pell,
      {
        // He keeps a stall here, so only what concerns his mother is the same.
        first: [
          [
            g => g.flag('ended'),
            `Take an apple. Go on, take two! There'll be carts on the road again by the end of the week, and I'll have more apples than I know what to do with.`,
          ],
          [
            () => 1,
            `I'd sell you something if I could, but those apples are counted, and so are the turnips. Odile hands them out in the morning, the same amount to everyone, and that includes me.`,
          ],
        ],
        drop: ['shelves', 'window', 'napkin', 'feet', 'lamp', 'jars', 'brew', 'half', 'root', 'purse'],
        more: [['Why do you keep the stall open?', 'stall', { if: g => !g.flag('ended') }]],
      },
      {
        stall: {
          t: `It was my father's stall, and it has never once been shut on a market day. Besides, people like to see the awning when they look out of their windows. It makes the green look as if somebody still means to use it.`,
          o: [['I hope they do.', null]],
        },
        ...PRACTICE,
      },
    ),
    entry: g => (g.practice() ? 'call' : 'start'),
  },
});
