// "Report a problem" under "Help", for both versions: it writes the log to a file and opens the form on GitHub, filled in as far as the game can. No page can
// attach a file to a form of another one, so the form names the file and asks for it. The last lines of the log stand in the form as text as well, for whoever
// does not bring the file. The game itself sends nothing.
import { REPORT } from './credits.js';
import { PIXEL, download, timedName, unpack } from './keep.js';
import { fileOf, note, recent } from './playlog.js';
import { VERSION_NOW } from './versions.js';

const SHORT = 500,
  /** For somebody who has to sign in first, GitHub packs the address into another one, so it is measured as it is there. Tried out: 6000 letters work, and 6500 bring an error of the server. */
  MOST = 5500;
/** What the form asks under "Environment", with the last error if there was one. */
export function environment(L, solid) {
  const e = L.findLast(q => q.k === 'error');
  return [
    `Version  : ${VERSION_NOW}${solid ? ' (3D)' : ' (pixel)'}`,
    `Opened   : ${/^https?:$/.test(globalThis.location?.protocol || '') ? 'web page' : 'downloaded copy'}`,
    `Browser  : ${(globalThis.navigator?.userAgent || '').slice(0, 300)}`,
    `Window   : ${globalThis.innerWidth} x ${globalThis.innerHeight}`,
    ...(e ? [`Error    : ${e.s.slice(0, SHORT)}`] : []),
  ].join('\n');
}
/** What of the state of the game is told when it changes. The rest is in the file. */
const TOLD = ['page', 'stage', 'level', 'room', 'talk', 'trouble'];
/** The log in short lines for somebody to read, the oldest first, each with the time before the report. */
export function brief(L) {
  const out = [],
    end = L.at(-1)?.t ?? 0,
    cut = (s, n) => {
      const q = String(s).replace(/\s+/g, ' ').trim();
      return q.length > n ? q.slice(0, n - 1) + '~' : q;
    };
  let keys = null;
  for (const e of L) {
    // Keys pressed one after the other stand in one line.
    if (e.k === 'key') {
      if (!keys) out.push((keys = { t: e.t, k: 'keys', L: [] }));
      keys.L.push(e.s === ' ' ? 'Space' : e.s);
      continue;
    }
    const s =
      e.k === 'now'
        ? TOLD.filter(k => e[k])
            .map(k => `${k} ${cut(e[k], 40)}`)
            .join(', ')
        : e.k === 'begin'
          ? 'the game was opened'
          : e.k === 'button' || e.k === 'says' || e.k === 'fight' || e.k === 'over'
            ? cut(e.s, e.k === 'button' ? 40 : 90)
            : e.k === 'error'
              ? cut(e.s, 160)
              : e.k === 'stall'
                ? `${e.ms} ms`
                : '';
    if (!s) continue;
    keys = null;
    out.push({ t: e.t, k: e.k, s });
  }
  return out.map(q => `-${Math.max(0, Math.round((end - q.t) / 1000))}s ${q.k}: ${q.s ?? cut(q.L.slice(-20).join(' '), 80)}`);
}
/** The address of the form. The names are the ids in .github/ISSUE_TEMPLATE/bug_report.yml. */
export function formFor(L, solid, file) {
  const q = new URLSearchParams({ which: solid ? '3D version' : 'Pixel version', environment: environment(L, solid) });
  if (file)
    q.set(
      'log',
      `PLEASE ATTACH THE LOG FILE: the game has saved it to your downloads as "${file}". Drag it from there into this box, and wait until a link to it appears. Then delete this text.`,
    );
  const to = () => `${REPORT}&${q}`,
    lines = brief(L);
  // As many of the last lines as there is room for.
  for (let n = 1; n <= lines.length; n++) {
    const was = q.get('recent');
    q.set('recent', lines.slice(-n).join('\n'));
    if (encodeURIComponent(to()).length <= MOST) continue;
    if (was === null) q.delete('recent');
    else q.set('recent', was);
    break;
  }
  return to();
}
/** `kind` is the version of the game, and `toFile()` gives its saved games as the text of a file. It has to be called straight from a click or a tap, and it asks nothing on the way, or the browser would not open the form any more. `error` is what the game has failed with, if it has: the form names that one. Returns what to tell the player. */
export function report(kind, toFile, error) {
  if (error) note('error', { s: String(error.stack || error).slice(0, 2000) });
  const L = recent(),
    name = timedName('Report');
  let saves = {},
    file = '';
  // Something is wrong with the game already, so nothing here may keep the form from opening.
  try {
    saves = unpack(kind, toFile()).saves || {};
  } catch (e) {
    console.error(e);
  }
  try {
    download(name, fileOf(L, VERSION_NOW, saves, kind));
    file = name;
  } catch (e) {
    console.error(e);
  }
  window.open(formFor(L, kind !== PIXEL, file), '_blank', 'noopener,noreferrer');
  return file
    ? 'The log file is in your downloads. Drag it into the box "Log file" of the form, which opens in a new tab.'
    : 'The log file could not be saved. The form opens in a new tab, with the last lines of the log in it.';
}
