// The page "About", which the title leads to. It says the same as the one of the pixel version, and names what is included here.
import { credits, HELP, LICENSES } from '../pixel/credits.js';
import { VERSION_NOW } from '../pixel/versions.js';

export function drawAbout(ui, m) {
  const p = ui.frameP(m, 'About The Ninth Bell', 'menu about'),
    list = document.createElement('dl'),
    nav = document.createElement('p');
  const add = (tag, s) => {
    const e = document.createElement(tag);
    e.textContent = s;
    list.append(e);
  };
  for (const [name, says] of [['Version', `3D version${VERSION_NOW ? ', ' + VERSION_NOW : ''}`], ...credits(true)]) {
    add('dt', name);
    add('dd', says);
  }
  for (const [name, to] of [
    ['Get help', HELP],
    ['Licenses', LICENSES],
  ]) {
    const a = document.createElement('a');
    a.href = to;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = name;
    nav.append(a);
  }
  p.append(
    list,
    nav,
    ui.btn('Back', () => ui.open('title'), 'sm'),
  );
}
