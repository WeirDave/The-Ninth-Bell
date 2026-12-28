// What "About" says in both versions: who made the game, its licenses, what it sends, and where to get help. It draws nothing.
const HUB = 'https://github.com/WeirDave/The-Ninth-Bell';
export const HELP = `${HUB}/issues`,
  LICENSES = `${HUB}#license`;
/** Heading and text. The second version is in 3D and contains software and fonts of others. */
export const credits = solid => [
  ['Made by', 'R David Paine III, known as WeirDave'],
  ['License', 'Released under the MIT License. The full text is in the file "LICENSE" of the download.'],
  [
    'Included',
    solid
      ? 'three.js and the fonts Alegreya, Alegreya Sans, IM Fell English, IM Fell English SC and La Belle Aurore, each under its own license. The texts are in "THIRD-PARTY-NOTICES.txt" of the download.'
      : 'This version contains no software or fonts made by others. The 3D version does, and lists them in its own "About".',
  ],
  [
    'Privacy',
    'No account and no tracking. Saved games stay on this device. A downloaded copy asks GitHub for newer versions when it starts, and "Look for new versions" under "Settings" turns that off.',
  ],
  ['Help', 'Report a problem at github.com/WeirDave/The-Ninth-Bell/issues, with the version number.'],
  ['Independent', 'Not affiliated with, or endorsed by, the publisher of any tabletop game.'],
];
