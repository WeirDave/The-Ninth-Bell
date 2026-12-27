// The way from one version of the game to the other. Both versions use it: see leave() in view.js and in src/ui.js.

/** Where the other version is, or nothing. build/site.mjs marks the copies on the web with it. In a downloaded copy it is the file beside this one, and nothing is known about any other place. */
export const otherAt = file => document.documentElement?.dataset?.beside || (globalThis.location?.protocol === 'file:' ? encodeURI(file) : undefined);
/**
 * Opens it in place of this page. A single HTML file may have been copied without the other one, and the browser would then show an error page in a
 * window that may have no "Back". A page on disk may not ask whether a file is there, but it is told whether one could be loaded as a script. The
 * other version is no script, so nothing in it runs: the browser gives up at its first character.
 */
export function openOther(to, missing) {
  const go = () => { location.href = to; }; if (location.protocol !== 'file:') { go(); return; }
  const s = document.createElement('script'); s.onload = () => { s.remove(); go(); }; s.onerror = () => { s.remove(); missing(); }; s.src = to; document.head.append(s);
}
