// The masteries: what somebody of one class learns with the point of the last level, when their tree has nothing left for it. One of two, and each
// changes how that person is played. The words are here. What they do in a fight is in feats.js, and the pictures are in icons-late.js.
export const MASTER_LEVEL = 8;
/** Somebody of two classes has two trees, and always something left to learn in them, so there is none for a pair. */
export const MASTERY = {
  fighter: ['sentry', 'surge'],
  paladin: ['shelter', 'triumph'],
  ranger: ['split', 'dawn'],
  cleric: ['notyet', 'swift'],
  thief: ['ghost', 'numb'],
  mage: ['after', 'rekindle'],
};
export const MASTERIES = {
  sentry: {
    n: 'Gatekeeper',
    d: 'Every second round, {name} strikes the first enemy that walks within reach. It takes no action, and Ready is not needed for it.',
  },
  surge: {
    n: 'Second Breath',
    ab: 'surge',
    d: 'A new action that takes no time, every third round: {name} can move and act twice in this turn.',
  },
  shelter: { n: 'Under My Shield', d: 'Whoever stands beside {name} takes 4 less damage from every blow and every arrow.' },
  triumph: { n: 'Give Thanks', d: 'When an enemy falls to {name}, everybody within three squares heals 5 hit points.' },
  split: {
    n: 'Split Arrow',
    d: 'A shot or a throw that hits also strikes the closest enemy within two squares of the first, for the same damage.',
  },
  dawn: { n: 'First Light', d: '{name} has two turns in the first round of every fight.' },
  notyet: {
    n: 'Not Yet',
    d: 'Once in every fight, when a companion falls while {name} is standing, they get up again at once with a third of their hit points.',
  },
  swift: { n: 'Unbidden Prayer', d: 'Once a round, {name} can still do something else after a prayer. It cannot be another prayer.' },
  ghost: {
    n: 'Nobody Was Here',
    d: 'Whenever an enemy falls to {name}, {name} is hidden again at once, without any cover, and can walk on.',
  },
  numb: {
    n: 'Cold Fingers',
    d: 'An enemy that {name} strikes from hiding cannot do anything in its next two turns. Bosses only slow down.',
  },
  after: { n: 'Loose Spark', d: 'Once a round, {name} can still use a cantrip after casting a spell.' },
  rekindle: { n: 'Rekindling', d: 'Twice in every fight, a spell that brings an enemy down is not used up.' },
};
export const isMastery = id => !!MASTERIES[id];
