// What people in the street say, and what is pinned to the notice board. Both follow the story.

const has = (S, k) => !!S.flags?.[k];
/** Each notice has a heading, a text of at most five lines of 200 dots, and who signed it. `if` says how long it hangs there. Four are shown. */
export const NOTICES = [
  {
    n: 'By order of the reeve',
    by: 'O. Marrick',
    if: S => !has(S, 'prior'),
    t: 'Doors are to be barred at sunset. Whoever knocks after the ninth bell is to be asked for a name. If it is a name from the churchyard, do not open.',
  },
  {
    n: 'Wanted',
    by: 'O. Marrick',
    if: S => !has(S, 'prior'),
    t: 'Prior Aldous, who is dead, and will not hear of it. Last seen at the head of his own table on level 2. Good pay for whoever sees him back to bed.',
  },
  {
    n: 'Wanted',
    by: 'O. Marrick',
    if: S => has(S, 'prior') && !has(S, 'corvane'),
    t: 'Abbot Corvane, for the ringing of bells at night. Level 4. The pay is better than for the prior, because the stairs are longer.',
  },
  {
    n: 'Wanted',
    by: 'O. Marrick',
    if: S => has(S, 'corvane') && !has(S, 'founder'),
    t: 'Halvard Morrow, bell founder. He is making another one, and nobody has ordered it. Level 6. Bring something against the heat.',
  },
  // The bell still rings and the dead still walk until the story is over, so nobody is sent home yet.
  {
    n: 'It is quieter',
    by: 'O. Marrick',
    if: S => has(S, 'founder'),
    t: 'The hammer under the hill has stopped. The bell has not. Doors are to be left on the latch. Whoever knocks is to be given a polite answer.',
  },
  {
    n: 'Graves',
    by: 'E. Harrow',
    if: S => !has(S, 'prior'),
    t: 'I have filled in the Miller plot four times now. Would the family please talk to him.',
  },
  {
    n: 'Graves',
    by: 'E. Harrow',
    if: S => has(S, 'prior') && !has(S, 'paid2'),
    t: 'Fewer of them got up last night. I have put the good spade away. I have not put it far away.',
  },
  {
    n: 'Graves',
    by: 'E. Harrow',
    if: S => has(S, 'paid2'),
    t: 'The wheelbarrow was back in its place this morning. Thank you, whoever you were.',
  },
  {
    n: 'Special offer',
    by: 'Pell',
    if: S => S.deepest < 3,
    t: 'Healing potions. Two people have come back to complain, and that is the point: they came back.',
  },
  {
    n: 'Special offer',
    by: 'Pell',
    if: S => S.deepest >= 3,
    t: 'Pell buys rings, blades and curiosities from below. Half price, no questions. Items that whisper are to be handed over in a closed box.',
  },
  {
    n: 'Good steel',
    by: 'Bastien Orr',
    if: S => S.deepest < 3,
    t: 'I improve a blade three times and no more. Bring me proof of the third level, and we will see about a fourth.',
  },
  {
    n: 'Good steel',
    by: 'Bastien Orr',
    if: S => S.deepest >= 3 && S.deepest < 5,
    t: 'Four times, for those who have been to the Ossuary. For a fifth I would need to know what they burn in that Foundry.',
  },
  {
    n: 'Good steel',
    by: 'Bastien Orr',
    if: S => S.deepest >= 5,
    t: 'Five times. So that is how he does it. I have not slept, and I have never been so happy.',
  },
  {
    n: 'Doors',
    by: 'the carpenter',
    if: S => has(S, 'giftdoors'),
    t: 'Oak, with a knocker. Every house gets one, and it has been paid for. Please stop asking me who paid. I promised, and I am bad at it.',
  },
  {
    n: 'Bread',
    by: 'the baker',
    if: S => has(S, 'giftgrain'),
    t: 'There is flour. There is so much flour. One loaf for every head, every morning, and that is until the harvest.',
  },
  {
    n: 'School',
    by: 'P. Lisle',
    if: S => has(S, 'giftschool'),
    t: 'Lessons are held indoors again. There is a stove. Anybody who only comes for the stove will be taught something by accident.',
  },
  {
    n: 'Lost',
    by: 'the baker',
    if: S => S.deepest < 5,
    t: 'One ladder, borrowed from the bakery at night by somebody with very cold hands. No questions, but please wash it.',
  },
  { n: 'Found', by: 'the baker', if: S => S.deepest >= 5, t: 'One ladder. It was leaning on the churchyard wall, on the inside.' },
];
/** The first one stays, and the others take turns from one visit to the next. Eight new people at the inn make a visit, and `visit` counts them. */
export function noticesFor(S) {
  const [a, ...L] = NOTICES.filter(q => q.if(S)),
    k = ((S.visit || 0) >> 3) % L.length;
  return [a, ...L.slice(k), ...L.slice(0, k)].slice(0, 4);
}

/** One line from somebody who walks by. `who` is a picture from townsfolk.js, `i` counts the clicks. */
const LINES = {
  villager: [
    [() => true, 'Is it true that you go down there on purpose?'],
    [() => true, 'The soup at the inn is safe. The stew has opinions.'],
    [S => !has(S, 'prior'), 'My aunt came home last week. We buried her in May.'],
    [S => !has(S, 'prior'), 'I count the bells every night. There should be eight.'],
    [S => has(S, 'prior') && !has(S, 'corvane'), 'They say the prior is lying down again. Well done.'],
    [S => has(S, 'corvane') && !has(S, 'founder'), 'You can feel the hammer through the floor. My cups walk.'],
    [S => has(S, 'founder'), 'My cups have stopped walking. I almost miss it.'],
    [S => has(S, 'giftdoors'), 'I have knocked on my own door all morning. Listen to it!'],
    [S => has(S, 'giftgrain'), 'Bread, two days running. Was that you?'],
    [S => has(S, 'giftschool'), 'My boy came home and corrected me. Lovely, that stove.'],
    [S => S.party.length === 1, 'All alone? Joss at the inn knows people.'],
    [S => S.party.some(m => m.hp <= 0), 'You look one short. Brother Anselm may still help.'],
  ],
  watchman: [
    [() => true, 'All is well. I say that every hour. It is in the contract.'],
    [() => true, 'Keep to the lamps.'],
    [S => !has(S, 'prior'), 'If I nod at somebody and they do not nod back, I run.'],
    [S => has(S, 'prior'), 'A quiet night. I do not trust it.'],
    [S => S.deepest >= 5 && !has(S, 'founder'), 'There is smoke from the hill, and no chimney up there.'],
  ],
};
export function remark(S, who, i) {
  const L = LINES[who].filter(q => q[0](S));
  return L[i % L.length][1];
}
