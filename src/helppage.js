// The page "Help", which the title and the pause menu lead to. It has the cards of the one in the pixel version, but its guides are about this version.
import { SOLID, SUPPORT } from '../pixel/credits.js';
import { DEEP } from '../pixel/keep.js';
import { report } from '../pixel/report.js';
import { VERSION_NOW } from '../pixel/versions.js';
import { Game } from './game.js';

/** Opens a page on the web beside the game. */
export const go = to => window.open(to, '_blank', 'noopener,noreferrer');
/** Heading, and its cards as [drawing, color, name, what is there, what a click does]. */
const parts = ui => [
  [
    'Learn to play',
    [
      'M9 6h6l2 3v9H7V9zM9 6a3 3 0 0 1 6 0M6 20.500h12M12 10.500c1.500 2 2 3 2 4a2 2 0 0 1-4 0c0-1 .5-2 2-4z',
      '#ffc46a',
      'How to play',
      'Controls, fights and rest, for somebody new to this version.',
      () => ui.open('help', 'aid'),
    ],
    [
      'M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14',
      '#d8c08a',
      'User manual',
      'The guide to the 3D version: keys, the party, fights and settings.',
      () => go(SOLID),
    ],
  ],
  [
    'Problems and questions',
    [
      'M12 3 2.500 20h19zM12 9v5.500M12 17.300v.2',
      '#e8876a',
      'Report a problem',
      'Opens a form and saves a log file. Drag the file into the form. Needs a free GitHub account.',
      () => {
        const says = document.querySelector('.aid .note');
        says.textContent = report(DEEP, () => Game.toFile());
        says.scrollIntoView?.({ block: 'nearest' }); // A low window does not show it otherwise.
      },
    ],
    [
      'M8.700 9.200a3.300 3.300 0 1 1 4.900 2.900c-1.100.6-1.600 1.300-1.600 2.700M12 17.600v.2M12 2.500a9.500 9.500 0 1 1 0 19 9.500 9.500 0 0 1 0-19z',
      '#a9b8e8',
      'Get help',
      'Answers to common problems, and where to ask.',
      () => go(SUPPORT),
    ],
  ],
  [
    'The game',
    [
      'M12 3c4 0 5 4 5 8 0 3 1 4 2 6H5c1-2 2-3 2-6 0-4 1-8 5-8zM10 20a2 2 0 0 0 4 0',
      '#d8a05a',
      'About',
      `3D version${VERSION_NOW ? ' ' + VERSION_NOW : ''}. Who made it, the licenses, and what the game sends.`,
      () => ui.open('about'),
    ],
  ],
];
const make = (tag, cls, s = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.innerHTML = s;
  return e;
};
export function drawHelpPage(ui, m) {
  const p = ui.frameP(m, 'Help', 'menu aid');
  for (const [head, ...L] of parts(ui)) {
    const row = make('div', 'cards');
    for (const [d, color, name, says, f] of L)
      row.append(
        ui.btn(
          `<svg style="color:${color}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg><span><b>${name}</b> <small>${says}</small></span>`,
          f,
          'card',
        ),
      );
    p.append(make('h3', '', head), row);
  }
  const note = make('p', 'note', '"User manual", "Report a problem" and "Get help" open on the web, in a new tab.');
  // It also says what became of a report.
  note.setAttribute('role', 'status');
  p.append(
    note,
    ui.btn('Back', () => ui.open(ui.g.playing ? 'menu' : 'title'), 'sm'),
  );
}
