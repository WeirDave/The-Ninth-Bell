// News of a newer version in the 3D version: the line on the title, and the panel that says how to update. The check itself is shared with the pixel game.
import { check, newer, onDisk, PAGE, steps, VERSION_NOW, web } from '../pixel/versions.js';
import { S } from './audio.js';

const make = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  },
  SHOWN = 5;
export const News = {
  /** Asks when the game starts. The title may be on the screen before the answer comes. */
  async lookForNews() {
    await check(this.g.opt.updates !== false);
    this.tellNews();
  },
  tellNews() {
    if (this.panel === 'title' && newer().length) this.newsLine(document.querySelector('.title'));
  },
  newsLine(w) {
    const n = newer()[0];
    if (!n || !w || w.querySelector('.newer')) return;
    const b = make('button', 'newer', `Version ${n.v} is out. Click here to ${web() ? 'reload' : 'update'}.`);
    b.onclick = () => (web() ? location.reload() : this.open('update'));
    w.append(b);
  },
  p_update(m) {
    const N = newer(),
      p = this.frameP(m, `Version ${N[0]?.v || VERSION_NOW} is out`, 'menu news'),
      add = (...a) => {
        const e = make(...a);
        p.append(e);
        return e;
      };
    add('p', '', `This is version ${VERSION_NOW}. Saved games and settings stay as they are.`);
    add('h3', '', 'What is new');
    const L = add('dl');
    for (const r of N.slice(0, SHOWN)) L.append(make('dt', '', r.v), make('dd', '', r.s || 'See the release page'));
    if (N.length > SHOWN) add('p', '', `There are ${N.length - SHOWN} more on the release page.`);
    add('h3', '', 'How to update');
    const O = add('ol');
    for (const s of steps()) O.append(make('li', '', s));
    p.append(
      this.btn('Release page', () => {
        S.click();
        window.open(PAGE, '_blank', 'noopener,noreferrer');
      }),
      this.btn('Back', () => this.open('title')),
    );
  },
  /** The setting, which only a copy on disk has: the web page is always the latest release. */
  newsSetting(p) {
    const o = this.g.opt;
    if (onDisk())
      this.seg(
        p,
        'Look for new versions',
        [
          ['On', true],
          ['Off', false],
        ],
        () => o.updates !== false,
        x => {
          o.updates = x;
          check(x);
        },
      );
  },
};
