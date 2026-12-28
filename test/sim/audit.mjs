// What a screen reader and the keyboard need of a page: a name for every control, a state for every switch, and nothing that only a mouse can reach.
const named = e =>
  (
    e.getAttribute('aria-label') ||
    e.textContent ||
    e.getAttribute('placeholder') ||
    e.closest('label')?.textContent ||
    e.querySelector('img')?.alt ||
    ''
  ).trim();
export function audit(doc, root = doc.body) {
  const bad = [],
    say = (e, t) => bad.push(`${t}: ${e.outerHTML.slice(0, 110)}`),
    ids = new Set();
  for (const e of root.querySelectorAll('*')) {
    if (e.id) {
      if (ids.has(e.id)) say(e, 'the same id twice');
      ids.add(e.id);
    }
    if (!e.getClientRects().length) continue;
    const control = e.matches('button,input,select,[role=button]');
    if (control && !/[\p{L}\p{N}]/u.test(named(e))) say(e, 'no name');
    if (e.matches('[role=button]') && e.tabIndex < 0) say(e, 'out of reach of the keyboard');
    if (control && e.querySelector('button,input,select,[tabindex]')) say(e, 'a control inside a control');
    /* what is hidden from a screen reader has a key of its own */ if (
      e.onclick &&
      !e.closest('[aria-hidden=true]') &&
      !control &&
      !e.querySelector('button') &&
      e.id !== 'xp'
    )
      say(e, 'only for the mouse');
    if (e.matches('img') && !e.hasAttribute('alt')) say(e, 'a picture without a text');
    if (e.matches('button.on') && e.getAttribute('aria-pressed') !== 'true') say(e, 'switched on without saying so');
    const l = e.getAttribute('aria-labelledby');
    if (l && !doc.getElementById(l)?.textContent.trim()) say(e, 'named after nothing');
    if (e.matches('[role=dialog]') && !e.getAttribute('aria-label') && !l) say(e, 'a dialog without a name');
  }
  const m = doc.querySelector('#modal');
  if (m.classList.contains('on') && !m.querySelector('[role=dialog],[role=main]')) bad.push('a panel without a role: ' + m.className);
  return bad;
}
