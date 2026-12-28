// What has to be done in the rooms with enemies: which goal each room gets, and the words for it. The rules are in rules.js, the pictures in stands.js.
//
// seal     strike the bell three times, and then nobody may be left standing
// slay     nobody may be left standing
// prior    the same, with a boss whose fall silences the bell
// candles  light three candles, which enemies can blow out
// glass    stand beside an hourglass until its sand has run out
//
// A room is also won when nobody is left in it, whatever its goal is. `Fight.seal` holds how much of the goal is still to do.

/** How often the bell is struck, how many candles there are, and how many rounds of sand. */
export const NEED = { seal: 3, candles: 3, glass: 4 };
/** The last round in which anybody comes to help the enemies. Without it, a Bonesetter behind the risen could keep a fight going for ever. */
export const LAST_TOLL = 30;
/** What stands on the square of the bell. */
export const STAND = { seal: 'bell', prior: 'bell', slay: 'chest', candles: 'candle', glass: 'glass' };
/** The goals that a level deals out to its ordinary rooms, as from a pack of cards. The first level keeps to the two that are easiest to understand. */
const DECK = { 1: ['seal', 'seal', 'seal', 'slay'], 2: ['seal', 'glass', 'seal', 'slay'] },
  DEEP = ['seal', 'candles', 'glass', 'slay'];
export const deckOf = depth => DECK[depth] || DEEP;

/** The line under the name of a room, before the fight. */
export const TASK = {
  seal: 'Strike the bell three times, and those who rose from it fall. Then finish whoever is left.',
  slay: 'Everybody in this room must fall.',
  candles: 'Light the three candles. Enemies blow out those that nobody stands beside.',
  glass: 'Stand beside the hourglass until the sand has run out. Then the dead lie down.',
};
export const taskOf = (goal, boss) => TASK[goal] || `${boss} must fall, and then whoever is left. More enemies come until he does.`;
/** What a new goal is about, for the first time that the party meets it. Two lines of 416 dots. */
export const LESSON = {
  candles: [
    'When all three candles burn, the fight is won.',
    'Anybody beside a candle can light it, and so can any fire. One enemy each round may blow out a candle that nobody stands beside.',
  ],
  glass: [
    'When the sand has run out, the fight is won.',
    'It runs only while one of the party stands beside the hourglass at the end of the round. The others can keep the enemies away.',
  ],
};
/** The words across the screen as the fight begins. */
export const AIM = {
  seal: 'Break the seal, and leave nobody standing',
  slay: 'Nobody may be left standing',
  prior: 'must fall',
  candles: 'Light all three candles',
  glass: 'Stand beside the hourglass',
};
/** Both lines at the upper right during a fight, and a warning or ''. `s` is what is shown just now, `left` how many enemies stand, `boss` the name of a boss. */
export function status(goal, s, left, boss, kept) {
  const standing = `Still standing: ${left}`,
    bell =
      s.round + s.toll > LAST_TOLL ? 'The bell tolls no more' : s.toll > 1 ? `Bell tolls in ${s.toll} rounds` : 'Bell tolls this round',
    n = s.seal,
    done = 'The room is quiet';
  if (goal === 'slay') return [standing, 'Everybody here must fall', ''];
  if (goal === 'prior') return n ? [`${boss} must fall`, bell, ''] : [standing, 'The bell is silent', ''];
  if (goal === 'candles') return [n ? `Light the candles: ${n} left` : 'All three candles burn', n ? bell : done, ''];
  if (goal === 'glass')
    return [n ? `Guard the hourglass: ${n} left` : 'The sand has run out', n ? bell : done, n && !kept ? 'Nobody stands beside it' : ''];
  return n ? [`Break the seal: ${n} left`, bell, ''] : [standing, 'The seal is broken', ''];
}
