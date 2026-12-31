// The page "About", which "Help" leads to. It says the same as the one of the pixel version, and names what is included here.
import { credits, LICENSES } from '../pixel/credits.js';
import { VERSION_NOW } from '../pixel/versions.js';
import { go } from './helppage.js';

export function drawAbout(ui, m) {
  const p = ui.frameP(m, 'About The Ninth Bell', 'menu about'),
    list = document.createElement('dl');
  const add = (tag, s) => {
    const e = document.createElement(tag);
    e.textContent = s;
    list.append(e);
  };
  for (const [name, says] of [['Version', `3D version${VERSION_NOW ? ', ' + VERSION_NOW : ''}`], ...credits(true)]) {
    add('dt', name);
    add('dd', says);
  }
  p.append(
    list,
    ui.btn('Licenses', () => go(LICENSES), 'sm'),
    ui.btn('Back', () => ui.open('aid'), 'sm'),
  );
}
