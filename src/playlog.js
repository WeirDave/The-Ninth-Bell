// What this version writes into the log of pixel/playlog.js: what is clicked and pressed, the lines of the game, and how the party stands. The last
// part of it goes into the file of "Report a problem".
import { note, watch } from '../pixel/playlog.js';
import { VERSION_NOW } from '../pixel/versions.js';

const people = L => L.map(a => `${a.ch?.cls || a.mk || a.name} ${a.ch?.level || ''}:${Math.round(a.hp)}/${a.maxhp}`).join(' ');
/** The state of the game in a few words and numbers, by the names that the log of the pixel version uses as well. */
export function gist(g, ui) {
  const page = ui.panel || (ui.dlg ? 'dialog' : 'game');
  if (!g.playing) return { page, trouble: ui.trouble || '' };
  const a = g.lead;
  return {
    page,
    stage: g.inFight ? 'fight' : g.mode === 'turns' ? 'walk, turns' : 'walk',
    seed: g.seed,
    level: g.levelId,
    gold: g.goldN,
    party: people(g.party),
    round: g.turns?.n || 0,
    heroes: g.inFight ? people(g.party) : '',
    foes: g.inFight ? people(g.foes.filter(f => !f.dead && f.alert)) : '',
    pos: a ? `${Math.round(a.x)},${Math.round(a.z)}` : '',
  };
}
const nameOf = b => (b.getAttribute('aria-label') || b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
/** Listens before the game does, because a click often takes its own button off the page. */
export function listen() {
  addEventListener(
    'click',
    e => {
      const b = e.target?.closest?.('button,select,input,[role=button]');
      if (b) note('button', { s: nameOf(b) || b.localName });
      else note('nothing', { at: [Math.round(e.clientX), Math.round(e.clientY)] });
    },
    true,
  );
  addEventListener(
    'keydown',
    e => {
      // What is typed into a field, such as the name of a hero, is nobody's business.
      if (!e.repeat && !e.target?.closest?.('input,textarea')) note('key', { s: e.key });
    },
    true,
  );
}
/** Called with every picture. `ms` is how long the last one took. */
export const look = (ms, g, ui) => watch(ms, VERSION_NOW, g.opt, () => ({ is: gist(g, ui) }));
