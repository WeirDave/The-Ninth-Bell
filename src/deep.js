// The encounters below the Ossuary, in the same form as those in scenes.js.
import { S } from './audio.js';
import { laysOn } from './talents.js';

const leave = (t = 'Leave them alone.') => [t, null],
  fight = t => ({ t, o: [['Fight.', null]] });
const healer = g =>
  g.party.find(p => p.up && ((p.ch.cls === 'cleric' && (p.ch.ready?.cureLight || 0) > 0) || (p.ch.cls === 'paladin' && laysOn(p.ch))));
/** Old Marrow can be killed before Master Ferrin is ever met. */
const marrowDead = g => g.levelId === 'l4' && !g.foes.some(f => f.mk === 'grummoch' && !f.dead);
const PRIME = { fighter: 'str', paladin: 'str', ranger: 'dex', cleric: 'wis', thief: 'dex', mage: 'int' };

const ferrin = [
  ['I am going to kill it.', 'plan', { if: g => !marrowDead(g) }],
  ['I have already killed it.', 'dead', { if: marrowDead }],
  ['Come with me. I will show you the way out.', 'out'],
];

export const DEEP = {
  // ---- the Drowned Workings ----
  paybook: {
    n: 'The Paymaster',
    again: [`The clerk has gone back to his list. "Davin Pike," he calls. "Col Pike." The three miners look at their boots.`],
    back: [
      `The dead clerk is still behind his crate, and the three miners are still in line. "Two men short," he says, without looking up.`,
      `The forty stacks of silver have not been touched. The clerk has started to count the names again from the top.`,
    ],
    role: 'He has the wages here',
    fig: 'Drowned Miner',
    foes: 'zombie',
    near: 'Coins are being counted somewhere ahead, slowly and very carefully.',
    d: {
      start: {
        t: g =>
          `A dead clerk is sitting behind an upturned crate. His ink dried up long ago, but he is still holding his pen. In front of him are a ledger, a cash box, and forty small stacks of silver. Three drowned miners are waiting in line, with their caps in their hands.\n\n"Forty names," says the clerk, without looking up. "Thirty-eight men. I cannot pay until every man has answered to his name, and I cannot close the book until I have paid."\n\nThe miners sigh. They have obviously heard this before.`,
        o: [
          [
            'Two of the forty never came up. The shift record says so.',
            'truth',
            {
              if: g => g.flag('read_l3_0'),
              tag: 'You have read the shift record',
            },
          ],
          ['Answer for the missing men yourself.', 'answer', { chk: ['cha', -2], fail: 'liar' }],
          ['Ask who the missing men were.', 'who'],
          ['Take the silver.', 'rob'],
          leave('Leave him to his counting.'),
        ],
      },
      who: {
        t: `"Davin Pike, and his brother Col," the clerk says at once. "They were on the lower face when the water came in. They are late. Master Morrow says that nobody is ever lost. He says that they are only late."\n\nOne of the miners shakes his head at you, very slightly, behind the clerk's back.`,
        o: [
          ['Tell the clerk that they drowned.', 'truth'],
          ['Go back.', 'start'],
        ],
      },
      truth: {
        t: `"Drowned," says the clerk. He tries the word again, as though it were in a foreign language. "Then the entry is not 'late'. The entry is 'deceased'. There is a column for that. There has always been a column for that."\n\nHe draws two neat lines, and his shoulders come down by an inch. Then he pays the three men. Each of them takes his coins, touches his forehead, and walks away into the water. None of them comes up on the other side.\n\nThe clerk closes the book and pushes the last two stacks across the crate to you. "Next of kin," he says, and he puts down his pen.`,
        do: g => {
          S.gold();
          g.settle('paybook', 'closed', 1600);
          g.gold(240);
          g.gift('prot1', 'cloakp');
        },
        o: [['The book is closed.', null]],
      },
      answer: {
        t: g =>
          `"Davin Pike?" asks the clerk.\n\n"Here," you say.\n\n"Col Pike?"\n\n${g.party.length > 1 ? `There is a pause. "Here," says ${g.party[1].name}, sounding embarrassed.` : 'You wait for a moment, and then you say "Here" again, in a slightly deeper voice.'}\n\nThe clerk looks up for the first time. He knows perfectly well. You can see that he knows. But the book will balance, and he has waited a very long time for that. He counts out the money, and his hand hardly shakes at all.`,
        do: g => {
          S.gold();
          g.settle('paybook', 'closed', 1200);
          g.gold(240);
        },
        o: [['Thank you, sir.', null]],
      },
      liar: {
        do: g => g.wake('paybook'),
        ...fight(
          `"No," says the clerk. "I knew Davin Pike. I went to his wedding."\n\nThe pen snaps in his hand. Behind you, the men in the line have put their caps back on.`,
        ),
      },
      rob: {
        do: g => {
          g.gold(400);
          g.wake('paybook');
        },
        ...fight(
          `You sweep the silver into your pack. There is a good deal of it.\n\n"That is not yours," says the clerk quietly. "That is wages." All four of them get up.`,
        ),
      },
    },
    j: {
      closed:
        'I helped a dead paymaster in the Drowned Workings to close his book. His miners were paid, and they have gone to their rest.',
      slain: 'I fought a dead paymaster and his miners in the Drowned Workings. The wages were never paid.',
    },
  },

  parley: {
    n: 'Gnolls at a Fire',
    back: g =>
      g.deed('parley') === 'left'
        ? [`The old gnoll watches you over the fire, and she shows her teeth a little. She has not forgotten what you said.`]
        : [
            `The old gnoll is still beside the fire, with her hand pressed against the young one's side. She looks up at you, and says nothing.`,
            `The fire has burned lower. The young gnoll is breathing quickly, and the old one has not moved from her side.`,
          ],
    role: 'One of them has raised an empty hand',
    fig: 'Gnoll',
    foes: 'gnoll',
    near: 'There is firelight ahead, and a sound like an animal trying not to whimper.',
    d: {
      start: {
        t: `Three gnolls are crouching around a fire. The oldest of them has seen you, and she lifts one hand to show that it is empty. The other hand is pressed against the side of a much younger one, who is lying on the ground. There is a lot of blood.\n\n"Not hunt," says the old one. She is choosing her words with great care. "Not today. Pack-Mother is angry. She sends the small ones to fight the big thing below. This is my sister's daughter. Go around us, soft-foot. Please."`,
        o: [
          ['Heal the young one.', 'heal', { if: healer, tag: 'A healing spell' }],
          [
            'Give them a healing potion.',
            'potion',
            {
              if: g => g.pack.some(i => i.base === 'potion' && ['heal', 'xheal'].includes(i.sub)),
              tag: 'One potion',
            },
          ],
          ['Tell her that no pack-mother is worth this.', 'words', { chk: ['cha', -4], fail: 'proud' }],
          ['Attack them while they are weak.', 'attack'],
          leave('Go around them.'),
        ],
      },
      heal: {
        t: g =>
          `${healer(g)?.name || 'Your healer'} kneels down in the blood beside the fire. The old gnoll shows all her teeth, and then she moves her hand out of the way.\n\nWhen it is done, the young one sits up and looks at her own side in astonishment. The old one looks at you for much longer. "Nobody does this," she says at last. "Nobody has ever done this."`,
        do: g => {
          const a = healer(g);
          if (a) {
            if (a.ch.cls === 'cleric') a.ch.ready.cureLight--;
            else a.ch.abilUsed.layhands = (a.ch.abilUsed.layhands || 0) + 1;
          }
          S.heal();
        },
        o: [['What will you do now?', 'truce']],
      },
      potion: {
        t: `The old gnoll sniffs at the bottle, drinks a little of it herself, and waits to see whether she will die. Then she pours the rest between the young one's teeth, one drop at a time.\n\nThe bleeding stops. She turns the empty bottle over in her fingers, and then tucks it carefully into her belt.`,
        do: g => {
          const it =
            g.pack.find(i => i.base === 'potion' && i.sub === 'heal') || g.pack.find(i => i.base === 'potion' && i.sub === 'xheal');
          if (it && --it.qty <= 0) g.pack.splice(g.pack.indexOf(it), 1);
          S.drink();
        },
        o: [['What will you do now?', 'truce']],
      },
      words: {
        t: `She doesn't answer you for some time. The fire cracks, and the young one whimpers.\n\n"I had eleven sisters," she says. "She has spent nine of them." She says something short and hard to the others, and they begin to stamp out the fire.`,
        o: [['Where will you go?', 'truce']],
      },
      truce: {
        t: `"Up," she says, "and then far. There is a hole beside the river that is big enough for us. I will take the ones who are tired of her. There are many."\n\nShe lifts the young one on to her back as if she weighed nothing. "Pack-Mother howls when she is afraid," she says. "It makes the others brave. Kill her first, and they will run." She seems to search for another word, and gives up. She puts her hand flat against your chest for a moment instead, and then they are gone.`,
        do: g => {
          g.settle('parley', 'truce', 1500);
          const n = g.thin(['gnoll', 'gnollbow'], 0.5);
          if (n) g.log(`${n} gnolls have left the mine with her`, 'good');
        },
        o: [['Good hunting.', null]],
      },
      proud: {
        t: `Her ears go flat. "She is my mother's mother," she says. "You do not say her name with your small teeth."\n\nNobody reaches for a weapon, but nobody is asking you for anything any more, either.`,
        o: [
          ['Leave them alone.', null, { do: g => g.settle('parley', 'left', 0, true) }],
          ['Attack them.', 'attack'],
        ],
      },
      attack: {
        do: g => g.wake('parley'),
        ...fight(
          `The old one does not look surprised. She only looks tired. She steps over the young one, and stands between the two of you.`,
        ),
      },
    },
    j: {
      truce: 'I helped a wounded gnoll in the Drowned Workings. Her aunt has left the mine, and has taken half of the pack with her.',
      left: 'I met some gnolls who did not want to fight, and I left them at their fire.',
      slain: 'I killed three gnolls who had asked me to leave them in peace.',
    },
  },

  // ---- the Deep Cut ----
  hermit: {
    n: 'Master Ferrin',
    back: [
      `"Mind the third level!" says Master Ferrin, and then he sees who it is. "Oh, good. You're still real."`,
      `Master Ferrin has covered another yard of the wall with chalk. He waves at you with it.`,
    ],
    role: 'Surveyor of the Deep Cut',
    fig: 'Old Man',
    look: { robe: '#4a4236', hair: '#c4c0b8', sex: 'm', bulk: 0.98, beard: 1.4, face: { age: 1.4, nose: 1.1, cheek: 0.6 } },
    near: 'Somebody is humming, badly out of tune. It is the most cheerful sound you have heard for days.',
    d: {
      start: {
        t: `An old man with a beard down to his belt is drawing on the wall with a piece of chalk. The whole wall is covered in maps, and so is the floor, and so are most of his clothes.\n\n"Don't step on the third level!" he says sharply. Then he turns around, and the chalk falls out of his hand. "You're real. You're not one of the ones that isn't. What year is it? No, don't tell me. Tell me whether there's still cheese."`,
        o: [['There is still cheese.', 'cheese'], ['How have you survived down here?', 'live'], leave('Leave him to his maps.')],
      },
      live: {
        t: `"By knowing where it is," he says, tapping the largest map. A thick black line goes round and round through every tunnel. "Old Marrow. It walks the same path every day, like a bishop. I'm always wherever it isn't. I've been doing that for six years.\n\nMy brother Aldwin wasn't as good at maps as I was."`,
        o: ferrin,
      },
      cheese: {
        t: `He has to sit down. "Well," he says, wiping his eyes with a chalky hand. "Well, then. It's all been worth it."\n\nWhen he has recovered, he shows you his maps with great pride. A thick black line runs through every one of them. "That's Old Marrow," he says. "It walks the same path every day. I just make sure that I'm somewhere else."`,
        o: ferrin,
      },
      dead: {
        t: `"Dead?" he says. He looks at the black line on the largest map, and follows it all the way round with one finger.\n\nThen he licks his thumb and rubs out a small piece of it, very carefully, as if it might object. "Six years," says Master Ferrin. "I shall have to do the whole thing again without it." He does not sound at all sorry.`,
        o: [['Come with me. I will show you the way out.', 'out']],
      },
      plan: {
        t: `He looks you up and down, like a man pricing a horse. Then he goes to the wall and puts his finger on a narrow place, just outside the creature's lair.\n\n"The roof is bad here," he says. "I've been saving it. Knock out two props, and forty tons will come down. The only trouble is getting the beast to stand underneath while you do it. Somebody has to be there for it to look at." He clears his throat. "I'm old, and I'm slow, and I smell like dinner. I've thought about it a good deal."`,
        o: [
          ['We can do it without bait, if we time it by your map.', 'clever', { chk: ['int', 0], fail: 'half' }],
          ['Then you will be the bait.', 'bait'],
          ['No. I will fight it fairly. You are going home.', 'out'],
        ],
      },
      clever: {
        t: `You work it out together on the floor, in chalk. It walks past at the same hour every day. The rest is only arithmetic.\n\nYou hear the fall from two tunnels away. After it comes a roar that makes the dust jump off the walls. When it finally stops, Ferrin is grinning like a boy.\n\n"Not dead," he says, listening. "But I shouldn't think that it's happy. Now, about that cheese."`,
        do: g => {
          S.boom();
          g.fx.shake = 0.8;
          g.maim(0.3);
          g.settle('hermit', 'home', 2600);
        },
        o: [['The stairs are clear all the way up. Go home, Master Ferrin.', null]],
      },
      half: {
        t: `You are out by about a minute. The roof comes down just behind the beast and not on top of it, though a good deal of rock hits it on the way past.\n\n"Hm," says Ferrin, when the roaring has moved further off. "I'd have given that a pass, but only just." He pats your arm. "You've hurt it, and now it's limping. That's more than anybody else ever managed."`,
        do: g => {
          S.boom();
          g.fx.shake = 0.7;
          g.maim(0.12);
          g.settle('hermit', 'home', 2000);
        },
        o: [['The stairs are clear all the way up. Go home, Master Ferrin.', null]],
      },
      bait: {
        t: `"Yes," he says. "I thought that you might say so. I would have, too."\n\nHe stands exactly where he told you that somebody should stand. He is humming. You see the shape come around the corner, enormous and quite silent, and you see him look up at it with interest, like a man who has drawn something a thousand times and never had a proper look.\n\nYou knock out the props.\n\nThe maps are still there when you go back. The last one has a small cross on it, in the right place, with today's date. He must have asked somebody for the year after all.`,
        do: g => {
          S.boom();
          g.fx.shake = 1;
          g.maim(0.5);
          g.settle('hermit', 'bait', 900);
          g.disgust('That was a cold thing to do.');
        },
        o: [['Say nothing.', null]],
      },
      out: {
        t: `He packs one bag. It contains eleven maps, a tin cup, and a man's boot, and he doesn't explain the boot.\n\n"You'll want this," he says, and presses a roll of paper into your hand. "It's this whole level. I'm quite proud of it." At the bend in the tunnel he turns around and waves. You can hear him humming for a long time afterwards.`,
        do: g => {
          g.world.known.fill(1);
          g.ui.mapDirty = true;
          g.settle('hermit', 'home', 2200);
          g.log('The map now shows the whole of the Deep Cut', 'good');
        },
        o: [['Safe journey, Master Ferrin.', null]],
      },
    },
    j: {
      home: 'I met Master Ferrin, a surveyor who had lived in the Deep Cut for six years. I have sent him home to Vessen.',
      bait: 'I used Master Ferrin, a harmless old man, as bait for Old Marrow. The trap worked.',
    },
  },

  glass: {
    n: 'The Listening Glass',
    back: [
      `Your reflection is already waiting for you. "One thing," it says. "One memory. You would hardly miss it."`,
      `The figure in the crystal turns its head a moment before you do. "Have you chosen a memory?" it asks.`,
    ],
    role: 'It is only a crystal',
    fig: 'Your Reflection',
    foes: 'shadow',
    near: 'One of the crystals ahead is brighter than the others. Somebody is standing in front of it.',
    d: {
      start: {
        t: g =>
          `The figure standing in front of the crystal is you. It has your face, your scars and your way of standing. It raises its hand a moment before you do.\n\n"I remember everything," says your reflection. Its lips do not move. "You will forget it all in the end. That is a waste. Give me one thing now, while it is still whole, and I will give you something that you can use."\n\n"It need not be anything important," it adds. "A song, perhaps, or the smell of your mother's kitchen."`,
        o: [['Give it the memory.', 'give'], ['Ask what it does with them.', 'ask'], ['Break the crystal.', 'smash'], leave('Walk away.')],
      },
      ask: {
        t: `"I keep them," it says. "The founder gave me his daughter's laugh. He wanted to hear it whenever he liked, and so he gave it to me, and afterwards he could not remember what he had come here to listen to."\n\nFrom somewhere inside the stone, very faintly, a little girl laughs.`,
        o: [['Give it a memory of your own.', 'give'], ['Break the crystal, and let them out.', 'smash'], leave('Walk away.')],
      },
      give: {
        t: g =>
          `It does not hurt. That is the worst part of it.\n\nYou are standing in front of a crystal, and you feel wonderful. You feel quicker and clearer and stronger than you have for years. There was something that you meant to be sad about. You look for it, the way you feel for a missing tooth, and there is only a smooth place.\n\nYour reflection is smiling. It has started to hum a tune, and you have never heard it before in your life.`,
        do: g => {
          const a = g.hero,
            k = PRIME[a.ch.cls];
          a.ch.ab[k] = Math.min(19, a.ch.ab[k] + 1);
          a.refresh();
          S.magic();
          g.settle('glass', 'gave', 800);
          g.log(`${a.name} gains a point of ${{ str: 'Strength', dex: 'Dexterity', wis: 'Wisdom', int: 'Intelligence' }[k]}`, 'good');
        },
        o: [['Go on your way.', null]],
      },
      smash: {
        do: g => {
          S.crit();
          g.set('laugh', 1);
          g.wake('glass');
        },
        ...fight(
          `It breaks like ice on a pond. For a moment the whole cavern is full of voices, with people singing, and someone calling a dog, and a little girl laughing until she gets the hiccups. Then they are gone, up through the rock, as if somebody had opened a window.\n\nWhat is left in the glass is what was keeping them there. It has not been anybody's reflection for a very long time.`,
        ),
      },
    },
    extra: ['shadow', 'shadow'],
    j: {
      gave: 'I gave a memory to something that lives in a crystal in the Deep Cut. I do not know what the memory was.',
      slain: "I broke a crystal in the Deep Cut that had been keeping people's memories. One of them belonged to the Bellfounder.",
    },
  },

  // ---- the Foundry ----
  apprentice: {
    n: 'Tobin',
    role: 'Bell-Sworn, for the last eleven days',
    fig: 'Young Man',
    foes: 'cultist',
    near: 'Someone ahead is arguing with himself in a whisper, and he appears to be losing.',
    d: {
      start: {
        t: `He cannot be more than eighteen. He is wearing the red robe of the Bell-Sworn, and it is much too big for him. He points a mace at you with both hands. The end of it is shaking.\n\n"I'm supposed to shout," he says. "If anybody comes, I'm supposed to shout, and then the others come." He looks over his shoulder, and then back at you. "I haven't shouted yet. I want you to notice that."`,
        o: [
          ['I have noticed. What is your name?', 'name'],
          ['Why did you swear to the bell?', 'why'],
          ['Put that down before you hurt yourself.', 'down', { chk: ['cha', 0], fail: 'shout' }],
          ['Kill him before he can shout.', 'kill'],
        ],
      },
      name: {
        t: `"Tobin," he says. "Tobin Orr. My uncle's the smith up in Vessen. He told me not to come. He said that anything which is given away for nothing is worth exactly that." His lip trembles. "He was right, wasn't he? He's always right. It's horrible."`,
        o: [
          ['Your uncle would want you home, and he will not say that he told you so.', 'home'],
          ['He will certainly say that he told you so. Go home anyway.', 'home'],
          ['Why did you swear to the bell?', 'why'],
        ],
      },
      why: {
        t: `"My sister," he says. "She was one of the thirty-one. The abbot said that he could wake them up again. He said it so kindly." He wipes his nose on the enormous sleeve. "And then I helped to carry the metal, and I saw what they're putting into it. It's wedding rings, and little spoons. And I started to think that she wouldn't like it. She was only five, but she was very firm about things."`,
        o: [
          ['Listen to her, then, and go home.', 'home'],
          ['Put the mace down.', 'down', { chk: ['cha', 3], fail: 'shout' }],
        ],
      },
      down: {
        t: `He puts it down. Then he seems to realise that he has, and he looks more relieved than anybody you have ever seen.`,
        o: [['Go home.', 'home']],
      },
      home: {
        t: g =>
          `He pulls the robe off over his head, and gets stuck in it for a moment. Underneath he is wearing a jersey that somebody has knitted for him.\n\n"There are two patrols on this floor that don't really want to be here either," he says. "They're farmers, mostly. If I tell them that I'm going, I think they'll come."${g.flag('corvaneDead') ? '' : ` He hesitates. "The abbot calls up the dead when he's hurt. While they're standing, you can hardly scratch him. Get rid of them first. I heard him telling the ringers."`}`,
        do: g => {
          g.settle('apprentice', 'home', 3200);
          const n = g.thin(['cultist'], 0.4);
          if (n) g.log(`${n} of the Bell-Sworn have thrown away their robes and gone home`, 'good');
        },
        o: [['Run, Tobin.', null]],
      },
      shout: {
        do: g => g.wake('apprentice'),
        ...fight(
          `You take one step too many. He shouts.\n\nHe looks horrified at the noise that has come out of his mouth, but it is too late. There are running feet on the stairs.`,
        ),
      },
      kill: {
        do: g => {
          g.wake('apprentice', 'stun', 2);
          g.disgust('He was only a boy.');
        },
        ...fight(
          `He doesn't understand what is happening until you are already moving. Even then, he doesn't shout. He says, "Oh."\n\nSomebody else has heard you, though.`,
        ),
      },
    },
    extra: ['cultist', 'cultist'],
    j: {
      home: "I met Tobin Orr, the smith's nephew, among the Bell-Sworn. He has gone home, and some of the others have gone with him.",
      slain: "I killed Tobin Orr, who was the smith's nephew. He was eighteen.",
    },
  },

  choirloft: {
    n: 'The Unsworn',
    back: [
      `The nine prisoners look up all together when they hear you, and the chain clinks. The sand is still running.`,
      `"Not yet," whispers the grey-haired woman. "The ringer hasn't been back yet." She looks at the sandglass, and so do all the others.`,
    ],
    role: 'Nine people on one chain',
    fig: 'Prisoner',
    looks: [
      ['#4a4038', '#8a8780', 'f'],
      ['#3a3f4a', '#3a2618', 'm'],
      ['#54483a', '#1c1a19', 'f'],
      ['#3e4638', '#6d6a66', 'm'],
      ['#4a3434', '#8a5a34', 'f'],
      ['#38342e', '#c8c4ba', 'm'],
      ['#44424a', '#2a1c12', 'm'],
      ['#4c4430', '#5a4030', 'f'],
      ['#3a3a36', '#a8a49a', 'm'],
    ].map(([robe, hair, sex]) => ({ robe, hair, sex })),
    near: 'You can hear people breathing ahead of you. There are many of them, and they are trying to be quiet.',
    d: {
      start: {
        t: `Nine people from Vessen are sitting in the dark, with a single long chain running through the cuffs on their wrists. They were taken on the road, or out of their beds. A woman with grey hair puts her finger to her lips.\n\n"The ringer comes back when the sand runs out," she whispers. A sandglass is standing on the floor, just beyond the end of the chain. "We have to swear to the bell, or else we go into it. We've had four nights to think it over. Nobody has sworn yet."\n\nThere is not much sand left.`,
        o: [
          ['Pick the lock.', 'freed', { if: g => g.who('thief'), tag: 'Thief' }],
          ['Break the chain.', 'freed', { chk: ['str', -3], fail: 'loud' }],
          ['Turn the sandglass on its side.', 'sand'],
          ['Wait in the dark for the ringer.', 'ambush'],
          leave('There is nothing you can do for them now.'),
        ],
      },
      sand: {
        t: `You lay the sandglass gently on its side. The sand stops.\n\nThe grey-haired woman stares at it. "Four nights," she says. "Four nights we've been looking at that thing." Somebody at the far end of the chain starts to laugh, and has to put his sleeve in his mouth.`,
        o: [
          ['Now, let us see about that chain.', 'freed', { chk: ['int', 2], fail: 'loud' }],
          ['Wait in the dark for the ringer.', 'ambush'],
        ],
      },
      freed: {
        t: `The chain slides out through nine pairs of cuffs, link by link, and you lower the end of it to the floor as if it were asleep.\n\nThey go past you in the dark, one behind the other. Every one of them touches your arm. The last is a very old man, who stops in front of you. "I baked bread for thirty years," he whispers. "You'll never pay for a loaf again as long as you live. I wanted you to know that somebody was going to say something practical."`,
        do: g => {
          g.settle('choirloft', 'freed', 3600);
        },
        o: [['Go quickly, and stay together.', null]],
      },
      loud: {
        do: g => {
          g.settle('choirloft', 'freed', 3000);
          g.rouse(['ringer', 'cultist', 'cultist']);
        },
        ...fight(
          `The chain breaks, and the noise of it goes all through the building like a dropped tray.\n\n"Run," says the grey-haired woman calmly, and nine people do. You had better make sure that nobody follows them.`,
        ),
      },
      ambush: {
        do: g => {
          g.settle('choirloft', 'freed', 3200);
          g.rouse(['ringer', 'cultist']);
          for (const f of g.foes.slice(-2)) f.buff('stun', 3);
        },
        ...fight(
          `You put out the lamp. When the ringer comes in, he is carrying a small bell and a list of names. He says, "Well, my friends?" to a row of empty places.\n\nThen he turns around.`,
        ),
      },
    },
    j: { freed: 'I freed nine people of Vessen who had been chained up in the Foundry. They are on their way home.' },
  },
};

export const DEEP_REMARKS = {
  paybook: {
    brannoc: `A pay parade. I'd know that shuffle anywhere.`,
    wren: `That's forty stacks of silver, and I'm not going to touch any of them. Look at me, growing as a person.`,
    isaude: `The poor man. He's still trying to make it come out right.`,
    corvin: `He's been adding up the same column for a hundred years. I've had tutors like that.`,
  },
  parley: {
    brannoc: `That's an open hand. It means the same thing in every army.`,
    wren: `They've got a fire, and nobody's trying to eat us. I'm suspicious, but I'm also cold.`,
    isaude: `Somebody is hurt. I don't mind who it is. Let me through.`,
    corvin: `They talk! I read that they didn't. I'm going to write a very stiff letter to somebody.`,
  },
  hermit: {
    brannoc: `Six years alone, and he's kept his kit in order. That's discipline.`,
    wren: `Oh, I like him. Can we keep him?`,
    isaude: `I had five weeks alone in the dark. He's had six years. Be gentle with him.`,
    corvin: `Those maps are superb! And he did them in chalk!`,
  },
  glass: {
    brannoc: `That thing moved before I did. I don't like it, and I'm not going to pretend otherwise.`,
    wren: `Nobody gives you something for nothing. I ought to know.`,
    isaude: `Don't listen to it. Whatever it wants, it isn't yours to spare.`,
    corvin: `Memory held in a crystal lattice. That's extraordinary, and I should like to leave now.`,
  },
  apprentice: {
    brannoc: `Put your sword away. I've trained a hundred lads like that one, and I wrote to the mothers of too many.`,
    wren: `He hasn't shouted. That's a boy who badly wants somebody to give him a reason not to.`,
    isaude: `That's Tobin. He used to bring us the mended kettles.`,
    corvin: `That robe is at least two sizes too big. Nobody ought to join anything that can't even give you the right robe.`,
  },
  choirloft: {
    brannoc: `Civilians. We get them out first, and we do everything else afterwards.`,
    wren: `That's a plain old ward lock. I could open it in my sleep. Give me a moment.`,
    isaude: `I know every one of those faces. I taught two of them to read.`,
    corvin: `They were going to melt people down. I've been trying to find another way to read that sentence.`,
  },
};

/** What the encounters change in town. */
export function extendDeep(N) {
  const add = (id, at, ...o) => N[id].d[at].o.splice(-1, 0, ...o);
  add(
    'bastien',
    'start',
    ['Did Tobin come home?', 'tobin', { if: g => g.deed('apprentice') === 'home' }],
    [
      'It is about your nephew.',
      'tobindead',
      {
        if: g => g.deed('apprentice') === 'slain' && !g.flag('tobinTold'),
      },
    ],
  );
  Object.assign(N.bastien.d, {
    tobin: {
      t: `"He did," says Bastien. He jerks his head at the back of the forge, where someone is working the bellows with much more energy than skill.\n\n"He walked in and said, 'You were right, Uncle Bastien.' I've waited eighteen years to hear that boy say it. And do you know, I didn't enjoy it at all?" He clears his throat, and hits something that does not need to be hit. "I said I was glad that he was home. That's all I said. You tell me if he ever says anything different."`,
      o: [['He was very brave.', null]],
    },
    tobindead: {
      t: `You tell him. You try to find a good way to say it, and there isn't one.\n\nHe goes on looking at you for a while after you have stopped speaking. Then he turns his back, takes a small hammer down from the wall, a boy's hammer, and puts it into the fire.\n\n"I'll go on selling to you," he says at last. "You're the only one who's doing anything about it. But I'd be obliged if you didn't talk to me."`,
      do: g => g.set('tobinTold', 1),
      o: [['Leave him.', null]],
    },
  });
  add('odile', 'start', ['Did the nine prisoners reach you?', 'nine', { if: g => g.deed('choirloft') === 'freed' }]);
  N.odile.d.nine = {
    t: `They did, all of them. They came through the gate in a line, holding hands like children on an outing.\n\nDo you know what the whole town has decided? Nobody is going to charge you the full price for anything ever again. I told them that we couldn't afford it, and they told me to be quiet. It's the first time in a year that anybody has argued with me about something pleasant.`,
    o: [['I am glad that they are safe.', null]],
  };
  add('perpetua', 'start', ['Have you met Master Ferrin?', 'ferrin', { if: g => g.deed('hermit') === 'home' }]);
  N.perpetua.d.ferrin = {
    t: `Met him? He's in my back room, and he has eaten an entire cheese. He's redrawing my map of the valley, because he says that whoever made it ought to be ashamed of himself.\n\nI made it. I haven't told him that yet. I'm enjoying the company too much.`,
    o: [['I am sure that he is, too.', null]],
  };
}
