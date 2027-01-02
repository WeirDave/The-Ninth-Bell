// What people in the street say, and what is pinned to the notice board. Both follow the story.

import { leaderOf } from './classes.js';
import { standingOf } from './standing.js';
import { sells, threeForTwo } from './market.js';

const has = (S, k) => !!S.flags?.[k];
/** Each notice has a heading, a text of at most five lines of 200 dots, and who signed it. `if` says how long it hangs there. Four are shown. */
export const NOTICES = [
  {
    n: 'By order of the reeve',
    by: 'O. Marrick',
    if: S => !has(S, 'prior'),
    t: 'Bar your doors at sunset. If somebody knocks after the ninth bell, ask for a name first. If it is the name of a dead person, do not open.',
  },
  {
    n: 'Wanted',
    by: 'O. Marrick',
    if: S => !has(S, 'prior'),
    t: 'Prior Aldous. He is dead, but he has got up again, and he is dangerous. He was last seen on level 2, in the dining hall. The reeve pays well for laying him to rest.',
  },
  {
    n: 'Wanted',
    by: 'O. Marrick',
    if: S => has(S, 'prior') && !has(S, 'corvane'),
    t: 'Abbot Corvane, for waking the dead with his bells. He is on level 4. The reeve pays more for him than for the prior.',
  },
  {
    n: 'Wanted',
    by: 'O. Marrick',
    if: S => has(S, 'corvane') && !has(S, 'founder'),
    t: 'Halvard Morrow, bell founder. He is casting a tenth bell, and it must not be finished. He is on level 6. It is very hot there, so be prepared.',
  },
  // The bell still rings and the dead still walk until the story is over, so nobody is sent home yet.
  {
    n: 'It is quieter',
    by: 'O. Marrick',
    if: S => has(S, 'founder'),
    t: 'The hammer under the hill has stopped, but the bell still rings, and the dead may still knock at night. Please do not attack them. Answer them politely.',
  },
  {
    n: 'Graves',
    by: 'E. Harrow',
    if: S => !has(S, 'prior'),
    t: 'Old Miller has climbed out of his grave four times now. If he comes home to his family, please send him back to me.',
  },
  {
    n: 'Graves',
    by: 'E. Harrow',
    if: S => has(S, 'prior') && !has(S, 'paid2'),
    t: 'Fewer of the dead got up last night. It is getting better, but it is not over yet. Please keep your doors barred.',
  },
  {
    n: 'Graves',
    by: 'E. Harrow',
    if: S => has(S, 'paid2'),
    t: 'One of the dead brought my wheelbarrow back last night. They mean no harm. Please do not be afraid of them.',
  },
  {
    n: 'Special offer',
    by: 'Pell',
    if: threeForTwo,
    t: 'Three healing potions for the price of two, for anybody going down to the abbey for the first time. Come and see me in my shop.',
  },
  {
    n: 'I buy',
    by: 'Pell',
    if: S => S.deepest > 0 || !sells(S, 'potion'),
    t: "I buy whatever you find in the abbey: rings, weapons and anything else you don't need. I pay half of what it's worth.",
  },
  {
    n: 'Burning oil',
    by: 'Pell',
    if: S => S.deepest >= 3 && sells(S, 'potion'),
    t: 'I now have burning oil in stock. Put it on a weapon before a fight gets serious. Trolls hate it. Please keep it away from candles.',
  },
  {
    n: 'Good steel',
    by: 'Bastien Orr',
    if: S => S.deepest < 3,
    t: 'I can improve a weapon up to three times. Once you have reached the third level of the abbey, I can do it a fourth time.',
  },
  {
    n: 'Good steel',
    by: 'Bastien Orr',
    if: S => S.deepest >= 3 && S.deepest < 5,
    t: 'I can now improve a weapon up to four times. Once you have reached the Foundry, on the fifth level, I can do it a fifth time.',
  },
  {
    n: 'Good steel',
    by: 'Bastien Orr',
    if: S => S.deepest >= 5,
    t: 'I can now improve a weapon up to five times. I have learned how they work metal in the Foundry. This is the best work I have ever done.',
  },
  {
    n: 'Doors',
    by: 'the carpenter',
    if: S => has(S, 'giftdoors'),
    t: 'Every house gets a new oak door with a knocker. They have all been paid for. Please do not ask me who paid. I promised not to tell.',
  },
  {
    n: 'Bread',
    by: 'the baker',
    if: S => has(S, 'giftgrain'),
    t: 'We have plenty of flour again. Everybody in town gets a loaf of bread every morning, from now until the harvest.',
  },
  {
    n: 'School',
    by: 'Miss CJ',
    if: S => has(S, 'giftschool'),
    t: 'Lessons are held in the schoolhouse again. There is a new stove, and it is warm. Everybody is welcome, grown people too.',
  },
  {
    n: 'Lost',
    by: 'the baker',
    if: S => S.deepest < 5,
    t: 'My ladder. I think that one of the dead took it from the bakery at night. If you see it, please bring it back.',
  },
  {
    n: 'Found',
    by: 'the baker',
    if: S => S.deepest >= 5,
    t: 'My ladder. It was inside the churchyard, leaning against the wall. The dead had used it to climb out.',
  },
];
/** The first one stays, so does an offer that ends soon, and the others take turns from one visit to the next. Eight new people at the inn make a visit, and `visit` counts them. */
export function noticesFor(S) {
  const [a, ...rest] = NOTICES.filter(q => q.if(S)),
    // An offer that ends soon always hangs there.
    now = rest.filter(q => q.if === threeForTwo),
    L = rest.filter(q => !now.includes(q)),
    k = ((S.visit || 0) >> 3) % L.length;
  return [a, ...now, ...L.slice(k), ...L.slice(0, k)].slice(0, 4);
}

/** One line from somebody who walks by. `who` is a picture from townsfolk.js, `i` counts the clicks. */
const LINES = {
  villager: [
    [() => true, 'Are you really going down into the abbey? I would not dare.'],
    [() => true, 'Have the soup at the inn. Do not have the stew.'],
    [S => !has(S, 'prior'), 'My aunt knocked at our door last week. We had buried her in May.'],
    [S => !has(S, 'prior'), 'The abbey has eight bells. So where does the ninth one hang?'],
    [S => has(S, 'prior') && !has(S, 'corvane'), 'They say that you have laid the prior to rest. Well done!'],
    [S => has(S, 'corvane') && !has(S, 'founder'), 'I can feel the hammer under the hill. It makes my cups shake.'],
    [S => has(S, 'founder'), 'The hammer has stopped at last, and my cups do not shake any more.'],
    [S => has(S, 'giftdoors'), 'We all have new doors! I feel much safer at night now.'],
    [S => has(S, 'giftgrain'), 'We have bread every day now. Did you pay for that? Thank you!'],
    [S => has(S, 'giftschool'), 'The school is warm again, and my boy likes going there. Thank you!'],
    [S => S.party.length === 1, 'Are you alone? You can hire people to go with you at the inn.'],
  ],
  watchman: [
    [() => true, 'All is well! I have to call that every hour, even when it is not true.'],
    [() => true, 'Stay where the lamps are. It is safer in the light.'],
    [S => !has(S, 'prior'), 'Some of the people in the street at night are dead. I keep away from them.'],
    [S => has(S, 'prior'), 'It is a quiet night, but the dead may still come back.'],
    [S => S.deepest >= 5 && !has(S, 'founder'), 'There is smoke coming out of the hill. Something is burning down there.'],
  ],
};
/** What they say to a party that Vessen trusts, or does not. Every second remark is one of these, so that the others are still heard. */
const OPINION = {
  villager: {
    1: ['Good evening, {hero}! Thank you for all that you do for us.', '{hero}! My children play at being you.'],
    '-1': ['I have heard about you. Good night.', 'Please leave me alone.'],
  },
  watchman: {
    1: ['Good evening, {hero}. It is good to have you here.', 'Pass, {hero}, and thank you.'],
    '-1': ['I am watching you.', 'Keep your hands where I can see them.'],
  },
};
export function remark(S, who, i) {
  const O = OPINION[who][standingOf(S)];
  if (O && i % 2 === 0) return O[(i / 2) % O.length].replaceAll('{hero}', leaderOf(S.party)?.name || 'stranger');
  const L = LINES[who].filter(q => q[0](S));
  if (O) return L[(i >> 1) % L.length][1];
  return L[i % L.length][1];
}
