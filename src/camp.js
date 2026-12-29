// The campfire: resting in the dungeon, what the companions talk about there, and what becomes of everyone in the end.
import { S } from './audio.js';
import { TALES } from '../pixel/tales.js';
import { LEVELS } from './data.js';
import { dist, rnd } from './util.js';

const back = (t = 'Sit quietly for a while.') => [t, 'fire'];
/** Each companion has three things to say, in order. `at` is how deep the party must have been. A choice is kept in flags.bond. */
export const STORIES = {
  brannoc: [
    {
      at: 1,
      ask: 'Ask Brannoc about his chair.',
      d: {
        a: {
          t: `"What about it?" says Brannoc. He turns his cup around in his hands. "It's a chair."\n\nThen he says nothing for a long time.\n\n"I could have put it anywhere," he says finally. "There's a nice wall by the smithy that gets the sun until four. But you can't see the churchyard gate from there."`,
          o: [
            ['Who is in the churchyard?', 'b'],
            ['You do not have to tell me.', 'c'],
          ],
        },
        b: {
          t: `"Maud," he says. "She was eight. It was the fever, two winters ago, before the bad one. So they put her by the wall, where the snowdrops are."\n\nHe drinks what is left in the cup. "All the others have got up and walked about. She hasn't, not yet. I thought that if she did, somebody ought to be there who knew her. She doesn't like strangers."`,
          o: [
            ['Then she would have been glad to see you there.', 'end'],
            ['Say nothing, and put another piece of wood on the fire.', 'end'],
          ],
        },
        c: {
          t: `"No," he agrees. "I don't."\n\nA good while later, when you had thought that he was asleep, he says, "I had a daughter. She's by the wall, where the snowdrops are. I sit there in case she comes out. That's all it is."`,
          o: [['Good night, Brannoc.', 'end']],
        },
      },
    },
    {
      at: 2,
      ask: 'Brannoc is staring at his hands.',
      d: {
        a: {
          t: `"Harrow Ford," he says, as if you had asked him something. "It was nineteen years ago, in my first month with stripes. We had to hold the bridge until dark. By the middle of the afternoon there were thirty of us left, and I had an order from a man on a horse, four miles away, telling me to stay where I was. I didn't obey it.\n\nI took nineteen of them out through the reeds. Eleven were too badly hurt to be moved. I told them that we'd come back for them."`,
          o: [['And did you?', 'b']],
        },
        b: {
          t: `"It took two days," says Brannoc. "When we came back, all eleven were dead.\n\nI got a medal for the nineteen. Nobody ever asked me about the eleven. You're the first." He looks at you across the fire, quite steadily. "So. You're the officer here, more or less. What would you have said to me?"`,
          o: [
            ['That nineteen people went home because of you.', 'kind', { bond: 'brannoc:kind' }],
            ['That you should have told those eleven the truth.', 'hard', { bond: 'brannoc:hard' }],
          ],
        },
        kind: {
          t: `He nods slowly. "That's what the medal said." After a moment he adds, "But it means more from somebody who has fought as well."`,
          o: [['Get some sleep, Sergeant.', 'end']],
        },
        hard: {
          t: `You think for a moment that he is going to stand up. Then he lets out a long breath, and he looks relieved.\n\n"Yes," he says. "I should have. I've waited nineteen years for somebody to say it." He holds out his hand, and you shake it.`,
          o: [['Get some sleep, Sergeant.', 'end']],
        },
      },
    },
    {
      at: 4,
      ask: 'Brannoc wants a word in private.',
      d: {
        a: {
          t: `He waits until nobody else is listening.\n\n"We're close to the bell now," he says. "So I need to ask you for something, and I'd like you to think before you answer.\n\nIf the bell rings and Maud comes, then I'll stop fighting. I know I will. I'll drop my shield and pick her up, even though she's one of the dead. I need somebody to make sure that I don't."`,
          o: [
            ['I will not let you stop. I promise.', 'swear', { bond: 'brannoc:swear' }],
            ['If she comes, pick her up. I will cover you.', 'let', { bond: 'brannoc:let' }],
          ],
        },
        swear: {
          t: `"Good," he says. His voice is rough. "Good. Do it hard, if you need to. I'm heavier than I look."\n\nHe checks the straps of his shield twice, and lies down with it beside him, where he can reach it. For the first time since you met him, he is asleep before you are.`,
          bond: 1,
          o: [['Good night, Brannoc.', 'end']],
        },
        let: {
          t: `He starts to speak, and finds that he can't. He puts one large hand over his eyes.\n\n"That's not good tactics," he says, after some time.\n\n"No," you say.\n\n"No," says Brannoc. He takes the hand away. "I'd follow you into anything. I think I ought to have mentioned that before."`,
          bond: 1,
          o: [['Good night, Brannoc.', 'end']],
        },
      },
    },
  ],
  wren: [
    {
      at: 1,
      ask: 'Ask Wren where she learned to pick locks.',
      d: {
        a: {
          t: `"My father was a locksmith," says Wren promptly. "He was the finest in the south. He made the lock on the king's own jewel house, and then they put out his eyes so that he could never make another."\n\nShe watches your face, and grins. "No? All right. I was stolen by river pirates."`,
          o: [
            ['Try again.', 'b'],
            ['What were the pirates like?', 'p'],
          ],
        },
        p: {
          t: `"Damp," says Wren. "They were mostly kind to me. The captain had a wooden leg with a clock in it, and we were never late for anything."\n\nShe laughs at her own joke, but not for long. "You know that I made that up," she says. "Most people keep asking until I tell them the truth. You don't, and I like that. Maybe I'll tell you one day."`,
          o: [['Whenever you like.', 'end']],
        },
        b: {
          t: `"You're no fun," she says. "I just taught myself. I was small and hungry, and there was bread behind a locked door. So I learned quickly."\n\nShe looks into the fire. "That one's true," she says. "I don't know why I told you that. I don't tell people, as a rule."`,
          o: [['Thank you for telling me.', 'end']],
        },
      },
    },
    {
      at: 2,
      ask: 'Wren keeps looking back at the stairs.',
      d: {
        a: {
          t: `"I've been in this abbey before," says Wren suddenly. "I did steal from it once, but I don't mean that. I mean long before.\n\nSomebody left me on the kitchen step in the middle of January, in a fish basket. The brothers kept me until I was six. They called me Wren because I was brown, and because I'd lived through the cold when I really shouldn't have. Then a family from the coast wanted a girl to work, and so I was given to them. I stayed there for nine days."`,
          o: [['What did you come back for?', 'b']],
        },
        b: {
          t: g =>
            `"There's a book," she says. "It's got all the foundlings in it. I saw it once. They wrote down whatever was in the basket, and whether anybody had left a note. I don't want to know what it says. I'd just like it to stop being down here, where anyone could read it."\n\n${g.inParty('isaude') ? `"There was a blanket in the basket," says Isaude quietly, from the other side of the fire. "It was a blue one. I was the cook's girl then. I used to push crusts through the bars for you."\n\nWren opens her mouth, and for once nothing comes out of it.` : `She picks up a pebble and throws it into the dark. You hear it bounce for a long time.`}`,
          o: [
            ['If we find the book, it is yours.', 'yours', { bond: 'wren:yours' }],
            ['Whoever left you there must have loved you.', 'love', { bond: 'wren:love' }],
          ],
        },
        yours: {
          t: `"Just like that?" she says. "You don't want to read it first?" She looks at you with her head on one side, very much like a small brown bird. "You're a peculiar sort of person. I'm glad that I didn't rob you."`,
          o: [['So am I.', 'end']],
        },
        love: {
          t: `"Don't," says Wren. She says it quite gently. "I made up a hundred stories about that when I was little. They were good ones, too. In every single one of them, my mother comes back for me. She never did."`,
          o: [['Sit with her until the fire burns down.', 'end']],
        },
      },
    },
    {
      at: 4,
      ask: 'Wren is holding a book that you have not seen before.',
      d: {
        a: {
          t: `"It was in with the founder's accounts," she says. "It must have come down with the abbot's things. I've been carrying it since this morning."\n\nIt is a thin book with a grey cover. She has her thumb in one of the pages, and she is holding it very tightly. "It says who left me here," she says. "I'm afraid to read it. So you do it. Read it to me, or put it on the fire. You choose, and I won't complain."`,
          o: [
            ['Read it to her.', 'read', { bond: 'wren:read' }],
            ['Put it on the fire.', 'burn', { bond: 'wren:burn' }],
            ['Give it back. It has to be you.', 'self', { bond: 'wren:self' }],
          ],
        },
        read: {
          t: `You read it aloud. "One girl, about three weeks old. In a fish basket. One blue blanket, good wool. One note, as follows: 'I have been sick since she came, and they say that I will not see the spring. Her father is drowned. She laughs when you sing to her. Please sing to her. Ellen.'"\n\nBelow it, in a different hand, one of the monks has written: "We sing to her every day."\n\nWren doesn't move for a long time. "Ellen," she says, trying it out. Then she puts her head down on your shoulder and cries, and she stays there until the fire is nearly out.`,
          bond: 1,
          o: [['Sing something, very quietly.', 'end']],
        },
        burn: {
          t: `It burns blue at the edges. She watches it until there is nothing left to see.\n\n"There," says Wren. She breathes in, and then out again. "I thought I'd feel terrible. I feel as if I've put down something heavy." She rubs her nose with the back of her hand. "From now on, I was a pirate princess. Nobody can prove that I wasn't."`,
          bond: 1,
          o: [['Your Highness.', 'end']],
        },
        self: {
          t: `She glares at you. Then she takes the book, turns her back, and opens it.\n\nIt is a very short page. She reads it several times. When she turns around, her face is wet, and she is smiling.\n\n"Her name was Ellen," says Wren. "She asked them to sing to me." She closes the book and puts it inside her jacket, on the left. "I'm not telling you the rest. But thank you for being so annoying."`,
          bond: 1,
          o: [['Good night, Wren.', 'end']],
        },
      },
    },
  ],
  isaude: [
    {
      at: 1,
      ask: 'Ask Isaude how she survived for five weeks.',
      d: {
        a: {
          t: `"I lived as we always do in the abbey," says Isaude. "The day has eight parts, and there is something to do in each of them. I washed when it was time to wash. I ate when it was time to eat, even when there was nothing to eat. I scratched each day on the wall.\n\nAnd in the evenings, I talked to Prior Aldous through the door."`,
          o: [['Did he answer?', 'b']],
        },
        b: {
          t: `"Always," she says. "He was very lonely. He asked me about the weather, and I had to make it up. I told him that it was a beautiful autumn. He used to say, 'You should come and tell me about it in here, child, where I can hear you better.'"\n\nShe pulls her cloak a little closer. "He was one of the dead by then," she says. "He only wanted me to open the door."`,
          o: [
            ['You are not alone now.', 'end'],
            ['You are braver than anyone I know.', 'end'],
          ],
        },
      },
    },
    {
      at: 2,
      ask: 'Isaude has not said her evening prayers.',
      d: {
        a: {
          t: `"You noticed," says Isaude. She has her beads in her lap, but she isn't holding them.\n\n"Everyone thinks that I held the stairs," she says. "I did, afterwards. But first I locked the door. The prior had begun to change. He knew it, and he begged me to. He put the key into my hand himself.\n\nThere were four brothers in there with him. They were asleep. I knew that they were there. If I had stopped to wake them, he would have come out."`,
          o: [
            ['You saved everyone on the other side of that door.', 'saved', { bond: 'isaude:saved' }],
            ['It was a terrible thing. You had to do it, and it was still terrible.', 'both', { bond: 'isaude:both' }],
          ],
        },
        saved: {
          t: `"Nine of them," she says. "Nine lived, and four died. I tell myself that nine is more than four. It doesn't help."\n\nShe picks up the beads. After a while you hear her begin, very softly, and she is praying for the four brothers by name.`,
          o: [['Listen until she has finished.', 'end']],
        },
        both: {
          t: `She looks up at once. "Yes," she says. "That's it. I had to do it, and it was terrible. Nobody else has ever said both to me."\n\nShe wipes her eyes, and laughs a little, and picks up her beads. "Would you stay while I do this? You needn't say anything. I'd only like somebody to hear the names."`,
          o: [['Stay with her.', 'end']],
        },
      },
    },
    {
      at: 4,
      ask: 'Isaude has taken off her veil.',
      d: {
        a: {
          t: `Her hair is quite short, and it is going grey at the sides. She has folded the veil into a neat square.\n\n"I have been a sister since I was sixteen," she says. "I thought that if I did everything properly, God would look after us. Down here, nobody did. We had only ever looked after each other. We cooked, and we washed, and we nursed the sick.\n\nI don't know whether I am still a sister. I don't know whether to put this back on in the morning. What do you think?"`,
          o: [
            ['Looking after people is what a sister does. Put it on.', 'keep', { bond: 'isaude:keep' }],
            ['You do not need it to be who you are. Leave it off.', 'leave', { bond: 'isaude:leave' }],
          ],
        },
        keep: {
          t: `She smooths the cloth with one finger. "Yes," she says slowly. "Yes, it is. Perhaps nothing else matters as much."\n\nIn the morning she is up before anyone else. The veil is perfectly straight, and somehow she has found enough hot water for everybody to wash.`,
          bond: 1,
          o: [['Good morning, Sister.', 'end']],
        },
        leave: {
          t: `She sits very still. Then she lays the veil on the fire, and watches until it has burned.\n\n"Isaude Carrow," she says. "I haven't said that name for twenty-six years. How do you do?"`,
          bond: 1,
          o: [['I am very pleased to meet you.', 'end']],
        },
      },
    },
  ],
  corvin: [
    {
      at: 1,
      ask: 'Ask Corvin why he left the college.',
      d: {
        a: {
          t: `"I say that I left," says Corvin. "The college says that it threw me out."\n\nHe feeds a twig to the fire. "In my third year, I put forward a theory that a sufficiently large fire will always burn towards the most valuable object in the room. The masters laughed. So I arranged a demonstration."`,
          o: [['What did it burn towards?', 'b']],
        },
        b: {
          t: `"The library," says Corvin miserably. "I was right! Nobody has ever been so sorry to be right about anything. I carried out four hundred books, and I went back for more until my hair caught fire.\n\nThey let me keep my notes. I think it was meant to be a punishment."`,
          o: [
            ['It is a very interesting theory.', 'end'],
            ['Please stay away from my scrolls.', 'end'],
          ],
        },
      },
    },
    {
      at: 4,
      ask: 'Corvin has been walking around the fire for an hour.',
      d: {
        a: {
          t: `"I have to tell you something," says Corvin. "I've written it down in several different ways, and it's dreadful in all of them.\n\nLast autumn, a gentleman wrote to me. He had some old papers in a dead language, and he wanted them translated. He paid twelve silver a page. I thought it was marvellous. I sent him all of it, with footnotes." He stops walking. "It was about casting a bell. The gentleman signed himself 'C', and I never asked who he was, or what he wanted it for. I found my own handwriting in the abbot's desk this morning. He'd underlined the footnotes."`,
          o: [
            ['You could not have known.', 'mercy', { bond: 'corvin:mercy' }],
            ['You should have asked.', 'blame', { bond: 'corvin:blame' }],
          ],
        },
        mercy: {
          t: `"I could have asked," he says. "It would have taken one sentence. I'm supposed to be curious. It's the only thing I'm any good at."\n\nHe sits down at last, all at once, like a dropped puppet. "But thank you," he says. "I'm going to fix it. I'd like you to know that this is why I'm still here. It certainly isn't the food."`,
          o: [['Then let us fix it.', 'end']],
        },
        blame: {
          t: `He flinches, and then he nods several times. "Yes," he says. "Yes, that's exactly it. One question would have been enough."\n\nHe sits down. "You're the first person who hasn't tried to make me feel better," he says, "and I do feel a little better. How very odd. I must make a note of it."`,
          o: [['Then help me to put it right.', 'end']],
        },
      },
    },
    {
      at: 5,
      ask: 'Corvin is sitting beside the fire with a thick bundle of paper.',
      d: {
        a: {
          t: `"This is all of it," says Corvin. "It's eleven pages of theory, all wrong, and forty more that are right. I know how the bell was made. I know how it could be destroyed, and I know how somebody could make another.\n\nThe college would take me back for this. They would even name a staircase after me." He holds the bundle a little nearer to the flames, and then pulls it away again. "It's the best work that I'll ever do. Tell me what you think. I can't seem to see it straight."`,
          o: [
            ['Burn it. Nobody should ever read that.', 'burn', { bond: 'corvin:burn' }],
            ['Keep it. One day somebody may need to destroy another one.', 'keep', { bond: 'corvin:keep' }],
          ],
        },
        burn: {
          t: `He puts it on the fire himself, one page at a time, and he reads each of them before he lets it go.\n\nWhen it is finished, he watches the place where it was. The sparks go up, and then they lean over, all together, and drift towards him. He puts out his hand in wonder, and they go out one by one against his palm.\n\n"That was my theory," says Corvin, in a very small voice. "A fire burns towards the most valuable object in the room. But there's only me here. That can't be right."`,
          bond: 1,
          o: [['I think that it is right.', 'end']],
        },
        keep: {
          t: `He ties up the bundle again, in three different directions. Then he takes out his pen and writes something across the front in large letters, and blows on it until it is dry.\n\nIt says: "ASK WHY." He underlines it. "I didn't ask, when the abbot wrote to me," he says. "Whoever reads this had better do it."`,
          bond: 1,
          o: [['Good night, Corvin.', 'end']],
        },
      },
    },
  ],
};
/** What two companions say to each other when nobody has started a conversation. */
const TALK = {
  'brannoc,wren': [
    `Wren is teaching Brannoc a card game. He has lost nine hands in a row, and he has begun to look at her sleeves.`,
    `"You snore," Wren tells Brannoc. "I don't," says Brannoc. "I'm on watch, and I'm frightening things off." Wren thinks about this. "It works," she admits.`,
  ],
  'brannoc,isaude': [
    `Brannoc and Isaude are mending things together without speaking. He passes her the needle before she asks for it.`,
    `"Nineteen years," Brannoc says to Isaude, "and I never once met a chaplain who carried anything heavier than a cup." Isaude goes on oiling her mace. "How careless of them," she says.`,
  ],
  'brannoc,corvin': [
    `Corvin is explaining something to Brannoc with the help of a burning stick. Brannoc is nodding, and moving the bedding further away.`,
    `"When you shout 'stand back'," says Brannoc, "you're meant to do it before the fire." Corvin writes this down.`,
  ],
  'isaude,wren': [
    `Isaude is combing the knots out of Wren's hair. Wren is complaining the whole time, and she has not moved an inch.`,
    `"I counted the spoons," Isaude says to nobody in particular. Wren sighs, and takes four spoons out of her boot. "It was only to stay in practice," she says.`,
  ],
  'corvin,wren': [
    `Wren and Corvin are arguing about the best way to open a locked door. Wren would pick the lock. Corvin would burn the door down.`,
    `"Do the sparks again," says Wren. Corvin makes sparks jump between his fingers once more, and Wren laughs.`,
  ],
  'corvin,isaude': [
    `Isaude is bandaging Corvin's fingers. "It was a very small explosion," he says. "They always are," says Isaude.`,
    `Corvin has asked Isaude whether she believes that everything happens for a reason. "Eat your soup," says Isaude. He seems to find this helpful.`,
  ],
};
const SOLO = [
  `The fire is small, and you have only yourself to talk to. You check the edge of your weapon, and you listen to the water dripping somewhere, and you count the drips until you lose your place.`,
  `You think about the people up in the town, asleep behind their shutters. You wonder whether any of them is awake, and thinking about you.`,
];
const PLACE = {
  l1: 'You have made a fire where the smoke can find its way up through the old stones.',
  l2: 'You have made a fire, with your backs to the wall and the skulls looking the other way.',
  l3: 'It takes some time to find a place that is dry. The smoke hangs under the roof of the mine.',
  l4: 'It is so quiet down here that the fire seems very loud.',
  l5: 'There is no need for a fire in the Foundry, but somebody has lit one anyway.',
};

const teller = (g, id, k) => g.party.find(p => p.ch.tale?.id === id && g.wish(p) === k);
/** The camp uses the ordinary conversation window. */
export function campfire(N) {
  const d = {};
  N.camp = { n: 'The Camp', role: g => LEVELS[g.levelId].n, d };
  const asks = Object.entries(STORIES).flatMap(([id, L]) =>
    L.map((c, i) => [c.ask, `${id}${i}a`, { if: g => g.chapter(id)?.i === i, tag: 'They want to talk' }]),
  );
  // Whoever was hired at the inn has a story too, told in a conversation of its own.
  for (const id of Object.keys(TALES))
    for (const k of ['tell', 'last'])
      asks.push([
        g => `Listen to ${teller(g, id, k)?.name}.`,
        null,
        {
          if: g => !!teller(g, id, k),
          do: g => g.ui.dialog(`${id}:${k}`, 'start'),
          tag: 'They want to talk',
        },
      ]);
  d.start = d.fire = {
    t: g => `${g.campText()}`,
    o: [
      ...asks,
      ['Sleep until morning.', null, { do: g => g.sleep() }],
      ['Put out the fire and go on.', null, { do: g => g.strikeCamp() }],
    ],
  };
  for (const id in STORIES)
    STORIES[id].forEach((c, i) => {
      for (const k in c.d) {
        const n = c.d[k],
          K = `${id}${i}`;
        d[K + k] = {
          t: n.t,
          do: g => {
            if (k === 'a') g.heard(id, i);
            if (n.bond) g.bondWith(id);
          },
          o: n.o.map(([t, nx, o = {}]) => [t, nx === 'end' ? 'fire' : K + nx, o.bond ? { do: g => g.bondSet(...o.bond.split(':')) } : {}]),
        };
      }
    });
}

export const Camp = {
  /** How deep the party has ever been. */
  deepest() {
    return Math.max(0, ...Object.keys(this.levels).map(l => LEVELS[l].depth));
  },
  /** The next thing that a companion would like to talk about, if there is one. Nobody opens up twice in one night. */
  chapter(id) {
    const B = this.flags.told?.[id] || 0,
      c = STORIES[id]?.[B];
    if (id === 'brannoc' && B === 2 && this.flag('ended')) return null;
    return this.inParty(id) && this.party.some(p => p.cid === id && p.up) && c && this.deepest() >= c.at && !this.camping?.told?.has(id)
      ? { i: B, c }
      : null;
  },
  heard(id, i) {
    this.flags.told = { ...this.flags.told, [id]: i + 1 };
    this.camping?.told?.add(id);
  },
  bondSet(id, v) {
    this.flags.bond = { ...this.flags.bond, [id]: [...(this.flags.bond?.[id] || []), v] };
  },
  bond(id, v) {
    return !!this.flags.bond?.[id]?.includes(v);
  },
  /** Someone who has told you everything fights better at your side. */
  bondWith(id) {
    const a = this.party.find(p => p.cid === id);
    if (!a || a.ch.bond) return;
    a.ch.bond = 1;
    a.refresh();
    S.level();
    this.fx.aura(a.x, a.z, '#ffe2a0', 40, 0.7);
    this.log(`${a.name} trusts you completely, and gains +1 to hit and +1 on every saving throw`, 'good');
    this.toast(`${a.name} trusts you completely`, '+1 to hit, and +1 on every saving throw');
  },
  campText() {
    const C = this.camping,
      L = this.party
        .filter(p => p.cid && p.up)
        .map(p => p.cid)
        .sort(),
      P = TALK[L.join()];
    if (C && !C.text)
      C.text = `${PLACE[this.levelId] || 'You have made a fire.'}\n\n${P ? P[(this.flags.nights || 0) % P.length] : L.length ? `${this.party.find(p => p.cid === L[0]).name} is sitting on the other side of the fire, and seems glad of the company.` : SOLO[(this.flags.nights || 0) % SOLO.length]}`;
    return C?.text || PLACE.l1;
  },
  /** The most open piece of floor nearby, so that nobody has to sit inside a wall. */
  pitchAt(h) {
    const W = this.world;
    let b = null,
      bs = -1;
    for (let r = 0; r < 6.5; r += 0.9)
      for (let i = 0; i < (r ? 12 : 1); i++) {
        const x = h.x + Math.cos(i * 0.524) * r,
          z = h.z + Math.sin(i * 0.524) * r;
        if (!W.walkable(x, z, 0.5) || !W.los(h, { x, z })) continue;
        let n = 0;
        for (let k = 0; k < 16; k++) {
          const q = k * 0.393,
            R = k % 2 ? 1.5 : 2.1;
          if (W.walkable(x + Math.cos(q) * R, z + Math.sin(q) * R, 0.2)) n++;
        }
        const s = n - r * 0.35 - (this.npcs.some(p => Math.hypot(p.x - x, p.z - z) < 2.4) ? 6 : 0);
        if (s > bs) {
          bs = s;
          b = { x, z };
        }
      }
    return b || h;
  },
  /** Lights a fire, sits everybody down around it, and opens the conversation. */
  camp() {
    const h = this.hero,
      f = this.pitchAt(h);
    this.ui.fade('', () => {
      this.camping = { x: f.x, z: f.z, told: new Set(), fire: this.world.pitch(f.x, f.z) };
      const n = this.party.filter(p => !p.dead).length;
      this.party
        .filter(p => !p.dead)
        .forEach((p, i) => {
          const q = 2.5 + (i / n) * 6.283 * (n > 2 ? 1 : 0.8);
          for (const r of [1.35, 1.15, 1.6, 1.0]) {
            const x = f.x + Math.cos(q) * r,
              z = f.z + Math.sin(q) * r;
            if (this.world.walkable(x, z, 0.2)) {
              p.x = x;
              p.z = z;
              break;
            }
          }
          p.path = p.order = p.act = null;
          p.queue = [];
          p.rot = p.rotT = Math.atan2(f.x - p.x, f.z - p.z);
          p.sit = p.up ? 1 : 0;
        });
      this.ui.dialog('camp', 'start');
    });
  },
  fireside() {
    if (this.camping) this.ui.dialog('camp', 'fire');
  },
  strikeCamp() {
    const C = this.camping;
    if (!C) return;
    this.camping = null;
    for (const p of this.party) p.sit = 0;
    C.fire?.();
  },
  /** The night passes. */
  sleep() {
    this.flags.nights = (this.flags.nights || 0) + 1;
    this.night(true);
  },
  /** Closing the conversation in any other way puts out the fire. */
  campTick() {
    const C = this.camping;
    if (C && !this.ui.dlg && !this.ui.fading) {
      C.shut = (C.shut || 0) + 1;
      if (C.shut > 3) this.strikeCamp();
    } else if (C) C.shut = 0;
  },

  // ---- things that encounters do ----
  /** Sends away some of the enemies on this level. Returns how many. */
  thin(kinds, frac) {
    const L = this.foes.filter(f => !f.dead && !f.alert && kinds.includes(f.mk) && !f.drop && !f.unique && !f.hold),
      n = Math.floor(L.length * frac),
      go = new Set(L.sort((a, b) => dist(a, this.hero) - dist(b, this.hero)).slice(0, n));
    for (const f of go) f.dispose();
    this.foes = this.foes.filter(f => !go.has(f));
    return n;
  },
  /** Wounds Old Marrow before the fight. */
  maim(k) {
    const f = this.foes.find(f => f.mk === 'grummoch' && !f.dead);
    if (f) {
      f.hp = Math.max(1, Math.round(f.maxhp * (1 - k)));
    }
    this.set('maimed', k);
  },
  /** Something that the companions will not forget. */
  disgust(s) {
    const a = rnd.pick(this.party.filter(p => p.cid && p.up));
    this.set('cold', (this.flag('cold') || 0) + 1);
    if (a) this.later(1, () => this.say(a, s));
  },
};

/** What became of everyone. Each part is a paragraph, with the name of whoever it is about. */
export function epilogue(g, kind) {
  const L = [],
    rope = kind === 'rope',
    D = id => g.deed(id),
    dead = id => g.companions[id]?.dead || g.party.some(p => p.cid === id && p.dead),
    knew = id => g.companions[id] || g.inParty(id),
    add = (id, t) => L.push({ who: id, t });
  if (D('wick') === 'rest' || D('wick') === 'later')
    L.push(
      `Jem Wick starts work at the forge that spring. He is clumsy, and always early. Once a week he goes to the ninth row with flowers, and he tells his parents everything that has happened, including the parts that he ought to leave out.`,
    );
  if (D('choir') === 'rest')
    L.push(
      `On still evenings, people who pass the abbey sometimes stop to listen. The dead monks no longer sing there. They have finished their hymn, and they are at rest.`,
    );
  if (D('parley') === 'truce')
    L.push(
      `In the week of the thaw, somebody leaves a dead stag outside the gates of Vessen. The tracks around it are enormous. Beside it, set down with great care, is an empty potion bottle with a wild flower in it. It is a present from the gnolls whom you helped.`,
    );
  if (D('hermit') === 'home')
    L.push(
      `Master Ferrin finishes his new map of the valley in the spring. It is perfect, except that there is a small extra island in the river, labelled "Aldwin". When Miss CJ asks him about it, he says that he has named it after his brother, who died in the mine.`,
    );
  else if (D('hermit') === 'bait')
    L.push(
      `Nobody in Vessen ever asks what happened to Master Ferrin, because nobody there knows that he was still alive. You never tell them that you used him as bait.`,
    );
  if (D('apprentice') === 'home')
    L.push(
      `Tobin Orr makes his first good hinge before the winter is out. His uncle looks at it for a long time, and says that he has seen worse. Tobin hangs it on the churchyard gate, beside his sister's grave, and it has never squeaked.`,
    );
  else if (D('apprentice') === 'slain')
    L.push(
      `The small hammer that belonged to Tobin hangs in the forge, burned black. Bastien Orr does not use it, and he does not take it down.`,
    );
  if (D('choirloft') === 'freed')
    L.push(
      `Nine people come home to houses that had already been given away. Nobody argues. For the rest of that year, every loaf that leaves the bakery has a small bell scored into the crust, with a line through it, because the ninth bell is silent.`,
    );
  if (D('odo') === 'deal')
    L.push(
      `Edda Harrow still finds a grave disturbed, now and then. The earth is always raked flat again afterwards, and the shroud is always folded. Brother Odo is still eating the dead, as you agreed.`,
    );
  if (D('watch') === 'hold')
    L.push(
      `The Abbey Guard were never relieved. If you put your ear to the stones on a winter night, you can hear them marching, very far down, in perfect step.`,
    );
  if (g.flag('laugh') && kind === 'home')
    L.push(
      `Sometimes, near the river, people hear a little girl laughing until she gets the hiccups. They look around, and there is nobody there. It is the laugh that you freed from the crystal.`,
    );
  if (D('glass') === 'gave')
    L.push(
      `There is a song that you used to know, before you gave the memory of it to the crystal. Your friends still sing it, and they tell you that it was your favourite. You do not remember it.`,
    );
  if (dead('brannoc'))
    add(
      'brannoc',
      `They bury Brannoc Thule by the churchyard wall, where the snowdrops are. Somebody has moved his chair there. Nobody has admitted to it, and nobody sits in it.`,
    );
  else if (knew('brannoc'))
    add(
      'brannoc',
      rope
        ? `Brannoc carries his chair back to the abbey door, and he sits down facing it with his shield across his knees. When people ask what he is guarding, he says that he is waiting for you to come back.`
        : g.bond('brannoc', 'let') || g.bond('brannoc', 'swear')
          ? `Maud Thule never did wake up. On the first warm day of the year, Brannoc moves his chair to the wall by the smithy, the one that gets the sun until four. ${g.bond('brannoc', 'hard') ? 'He has begun to write letters, eleven of them, and he is taking a long time over each one.' : 'He says that he can still see the gate from there, if he leans.'}`
          : `Brannoc goes back to his chair. By the summer he has turned it around, so that it faces the road. He says that the view is better.`,
    );
  if (dead('wren'))
    add(
      'wren',
      `Wren has no family that anybody knows of, and yet the whole of Vessen comes to her funeral. Afterwards, eleven people find that their purses are missing, and then find them again in their other pockets. Nobody can explain it.`,
    );
  else if (knew('wren'))
    add(
      'wren',
      rope
        ? `Wren leaves on the first night, without a word to anyone. On your pillow, there is a hairpin and a note. The note says: "I can open any lock, but I can't free you from that bell. I'm sorry."`
        : g.bond('wren', 'read') || g.bond('wren', 'self')
          ? `Wren stays. She says that it is only until the roads are dry. She has a room above the bakery, with a blue blanket on the bed, and in the evenings, when she thinks that nobody can hear, she sings.`
          : g.bond('wren', 'burn')
            ? `Wren leaves in the spring, and comes back in the autumn with a parrot, a limp and an extraordinary hat. She says that the pirates send their regards.`
            : `Wren is gone by the end of the week. So are the silver candlesticks from the abbey. A month later the candlesticks come back, in a parcel, with the money for a new roof.`,
    );
  if (dead('isaude'))
    add(
      'isaude',
      `Brother Anselm keeps Sister Isaude's lamp burning on the infirmary step. He fills it himself every evening, at the eighth bell, and he has not missed one yet.`,
    );
  else if (knew('isaude'))
    add(
      'isaude',
      rope
        ? `Isaude comes down as near to the bell as she dares every evening, and she tells you about the weather. She says that it has been a beautiful autumn. You hear her, but you cannot answer.`
        : g.bond('isaude', 'keep')
          ? `Sister Isaude opens the abbey again, with a bucket and a brush. There are only four of them to begin with. ${kind === 'eight' ? 'They have taken the first eight places on the list of ringers, and nobody has ever had to call them.' : 'They ring eight bells a day, very small ones, and they always stop at eight.'}`
          : g.bond('isaude', 'leave')
            ? `Isaude Carrow runs the infirmary now. She has taught Brother Anselm to tie a proper bandage. On market days she wears yellow, and it suits her.`
            : `Isaude goes back to the infirmary, and corrects Brother Anselm's bandages. She sleeps with the door open and a lamp lit. By midsummer she has begun to close the door.`,
    );
  if (dead('corvin'))
    add(
      'corvin',
      `The college sends a letter of regret, and a bill for the library. Miss CJ pays it out of her own pocket, and she has one of its shelves named after him.`,
    );
  else if (knew('corvin'))
    add(
      'corvin',
      rope
        ? `Corvin writes a twelfth page of theory, and then a hundredth. He is quite sure that the bell can be destroyed. He has moved into the ruined gatehouse, so that he can be close to it. He still calls you a friend, in the footnotes.`
        : g.bond('corvin', 'burn')
          ? `Corvin opens a school in the old choir house. He has nine pupils, two of whom still have their eyebrows. On the first day, he teaches them to ask why, and on the second he teaches them where the buckets are.`
          : g.bond('corvin', 'keep')
            ? `The college takes Corvin back, and names a staircase after him. The manuscript is locked in a box, inside another box, and across the front of it are the two words that every student is made to copy out: "ASK WHY."`
            : `Corvin goes home by the long road, writing as he walks. He does not look where he is going, and falls into two ditches. In one village he walks into the middle of a wedding, and they ask him to stay.`,
    );
  if ((g.flag('cold') || 0) > 1 && !rope)
    L.push(
      `People thank you in the street, and they mean it. But the ones who were there with you are sometimes quiet when you come into a room. They saw what you did down there, and they have not forgotten the people who were hurt by it.`,
    );
  return L;
}
