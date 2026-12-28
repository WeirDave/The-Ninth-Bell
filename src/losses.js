// What a new game says about losing, before it begins.
import { DIFF } from './data.js';
import { STRENGTH } from './measure.js';

/**
 * Everything that a game with this strength can take away for good, for whoever begins one. The rules are in `carried` and `raise` in game.js, and in
 * `fall` and `die` in combat.js.
 */
export const losses = id => [
  ...(DIFF[id]?.maxHP || STRENGTH[id]
    ? [
        'Nobody in the party can die. Whoever falls gets up again after the fight.',
        'If the whole party falls, it is carried back to Vessen, and that costs half of your gold.',
      ]
    : [
        'Somebody who has fallen in a fight bleeds, and dies at −10 hit points. Brother Anselm can raise a companion for gold, and each time it costs that companion 1 point of Constitution for good.',
        'If your own character dies or the whole party falls, everybody is carried back to Vessen, and that costs half of your gold. The first two times, your own character also loses 1 point of Constitution for good.',
      ]),
  'Race, class, ability scores, alignment, fighting style, sworn enemy and talents cannot be chosen again. The difficulty stays as it is too.',
  'What you say and do in the abbey stands. Some people can only be helped once.',
];
