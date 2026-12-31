// What "About" says in both versions: who made the game, its licenses, what it sends, and where to get help. It draws nothing.
const HUB = 'https://github.com/WeirDave/The-Ninth-Bell';
export const HELP = `${HUB}/issues`,
  LICENSES = `${HUB}#license`,
  FIRST = `${HUB}/blob/main/docs/getting-started.md`,
  MANUAL = `${HUB}/blob/main/docs/user-manual.md`,
  REPORT = `${HUB}/issues/new?template=bug_report.yml`,
  SUPPORT = `${HUB}#help-and-support`;
/** The words that the license of these rules asks for. They must not be changed. */
export const SRD =
  'This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.';
/** Heading and text. `solid` is the 3D version, which contains more software and fonts of others. */
export const credits = solid => [
  ['Made by', 'R David Paine III, known as WeirDave'],
  ['License', 'The MIT License, in the file "LICENSE" of the download.'],
  [
    'Included',
    solid
      ? 'three.js and the fonts Alegreya, Alegreya Sans, IM Fell English, IM Fell English SC and La Belle Aurore, each under its own license. The texts are in "THIRD-PARTY-NOTICES.txt" of the download.'
      : 'The font La Belle Aurore, under the SIL Open Font License.',
  ],
  ['Rules', SRD],
  [
    'Privacy',
    'No account and no tracking. Saved games stay on this device. A downloaded copy asks GitHub for newer versions when it starts, and "Look for new versions" under "Settings" turns that off.',
  ],
  // The pixel version has a page for it, which leads here.
  ...(solid ? [['Help', 'Report a problem at github.com/WeirDave/The-Ninth-Bell/issues.']] : []),
  ['Independent', 'Not affiliated with, or endorsed by, the publisher of any tabletop game.'],
];
