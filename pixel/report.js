// "Report a problem" under "Help", for both versions: it writes the log to a file and opens the form on GitHub, filled in as far as the game can. No page can
// attach a file to a form of another one, so the form names the file and asks for it. The game itself sends nothing.
import { REPORT } from './credits.js';
import { PIXEL, download, timedName, unpack } from './keep.js';
import { fileOf, note, recent } from './playlog.js';
import { VERSION_NOW } from './versions.js';

/** An address must not grow long: GitHub refuses it, and packs it into another one for somebody who has to sign in first. */
const SHORT = 500;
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
/** The address of the form. The names are the ids in .github/ISSUE_TEMPLATE/bug_report.yml. */
export function formFor(L, solid, file) {
  const q = new URLSearchParams({ which: solid ? '3D version' : 'Pixel version', environment: environment(L, solid) });
  if (file) q.set('log', `Replace this line with the file "${file}". It is in your downloads: drag it into this box.`);
  return `${REPORT}&${q}`;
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
    ? 'The log is with the downloads of the browser. Drag it into the form, which opens in a new tab.'
    : 'The log could not be saved. Copy the details below into the form, which opens in a new tab.';
}
