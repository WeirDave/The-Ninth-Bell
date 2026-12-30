// The Content-Security-Policy of every page: what it may run and load, so that nothing slipped into a page, a saved game or a name could run or send anything away.
import crypto from 'node:crypto';

/** The one script of a page, named by its SHA-256. A browser reads line ends as \n, whatever the file has. */
const hash = s => `'sha256-${crypto.createHash('sha256').update(s.replace(/\r\n?/g, '\n')).digest('base64')}'`;
/** What stands in each script of a page. A browser also reads <SCRIPT> and </script > as tags, so these count too. */
export const scriptsOf = page => [...page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\b[^>]*>/gi)].map(m => m[1]);
/** `more` adds to a rule. Styles may stand in the page, because the panels of the 3D version set widths and colors that way. */
export function guarded(page, more = {}) {
  const scripts = scriptsOf(page).map(hash),
    mark = '<meta charset="utf-8">';
  if (!scripts.length || page.split(mark).length < 2 || page.includes('Content-Security-Policy"'))
    throw new Error('The page cannot be given a policy');
  const rules = {
    'default-src': ["'none'"],
    'script-src': scripts,
    'style-src': ["'unsafe-inline'"],
    'img-src': ['data:', 'blob:'],
    'font-src': ['data:'],
    'manifest-src': ["'self'"],
    'base-uri': ["'none'"],
    'form-action': ["'none'"],
  };
  for (const [k, v] of Object.entries(more)) rules[k] = [...(rules[k] || []), ...v];
  return page.replace(
    mark,
    () =>
      `${mark}<meta http-equiv="Content-Security-Policy" content="${Object.entries(rules)
        .map(([k, v]) => `${k} ${v.join(' ')}`)
        .join('; ')}">`,
  );
}
/** A game asks GitHub for newer versions. A copy on disk also looks whether the other version lies beside it: see pixel/other.js. */
export const GAME = { 'connect-src': ['https://api.github.com'], 'script-src': ['file:'] };
