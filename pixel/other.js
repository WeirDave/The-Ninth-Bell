// The way from one version of the game to the other. Both versions use it: see leave() in view.js and in src/ui.js.

/** Where the other version is, or nothing. build/site.mjs marks the copies on the web with it. In a downloaded copy it is the file beside this one, and nothing is known about any other place. */
export const otherAt = file =>
  document.documentElement?.dataset?.beside || (globalThis.location?.protocol === 'file:' ? encodeURI(file) : undefined);
/**
 * Opens it in place of this page. A single HTML file may have been copied without the other one, and the browser would then show an error page in a
 * window that may have no "Back". A page on disk may not ask whether a file is there, but it is told whether one could be loaded as a script. The
 * other version is no script, so nothing in it runs: the browser gives up at its first character.
 * The policy of the page allows that (see build/policy.mjs). A browser that refuses it all the same has not said that the file is missing, so the way is tried.
 * On disk it takes the place of this page in the history as well, because a window may only close itself while its history holds a single page, and "Quit" would do nothing any more.
 */
export function openOther(to, missing) {
  if (location.protocol !== 'file:') {
    location.href = to;
    return;
  }
  const s = document.createElement('script'),
    go = () => location.replace(to);
  let refused = false;
  const heard = () => {
    refused = true;
  };
  const done = f => {
    s.remove();
    document.removeEventListener('securitypolicyviolation', heard);
    f();
  };
  document.addEventListener('securitypolicyviolation', heard);
  s.onload = () => done(go);
  // What the policy refused is told a moment after the error itself.
  s.onerror = () => setTimeout(() => done(refused ? go : missing), 60);
  s.src = to.replace(/#.*$/, '');
  document.head.append(s);
}
