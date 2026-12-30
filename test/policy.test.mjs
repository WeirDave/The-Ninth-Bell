// What the pages may run and load.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { guide } from '../build/guide.mjs';
import { guarded, scriptsOf } from '../build/policy.mjs';
import { choice, marked } from '../build/site.mjs';

const game = fs.readFileSync('The Ninth Bell.html', 'utf8'),
  solid = fs.readFileSync('The Ninth Bell 3D.html', 'utf8');
const rulesOf = page =>
  Object.fromEntries(
    page
      .match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)[1]
      .split('; ')
      .map(r => {
        const [k, ...v] = r.split(' ');
        return [k, v];
      }),
  );

test('every page runs its own script and no other, and loads nothing from elsewhere', () => {
  for (const [name, page] of Object.entries({
    game,
    solid,
    'game on the web': marked(game, '3d'),
    '3D on the web': marked(solid, 'pixel'),
    choice: choice(solid),
    guide: guide(),
  })) {
    const R = rulesOf(page),
      scripts = scriptsOf(page);
    assert.equal(scripts.length, 1, name);
    assert.ok(!page.includes('<script '), name);
    assert.ok(
      R['script-src'].includes(`'sha256-${crypto.createHash('sha256').update(scripts[0]).digest('base64')}'`),
      `${name}: the script is the one that is allowed`,
    );
    assert.ok(!/unsafe|https?:|\*/.test(R['script-src'].join(' ')), name);
    assert.deepEqual(R['default-src'], ["'none'"]);
    const self = /web|choice/.test(name) ? ["'self'"] : [],
      hub = /game|solid|web/.test(name) ? ['https://api.github.com'] : [];
    assert.deepEqual(R['connect-src'] || [], [...self, ...hub], name);
    assert.ok(page.indexOf('Content-Security-Policy') < page.indexOf('<style>') && page.indexOf('<meta charset') < 200, name);
    assert.ok(!/ on(click|load|error|input)="/.test(page), `${name}: nothing runs from an attribute`);
  }
});
test('a script counts however its tags are written', () => {
  assert.deepEqual(scriptsOf('<script>1</script><SCRIPT>2</SCRIPT><script async>3</script >'), ['1', '2', '3']);
  assert.equal(rulesOf(guarded('<meta charset="utf-8"><script>1</script><SCRIPT>2</SCRIPT >'))['script-src'].length, 2);
});
test('a page without a script, or with a policy already, is refused', () => {
  assert.throws(() => guarded('<meta charset="utf-8"><p>'));
  assert.throws(() => guarded(guarded('<meta charset="utf-8"><script>1</script>')));
});
test('the other version is opened if it is there or if the browser does not let the page look, and not if it is missing', async () => {
  const { openOther } = await import('../pixel/other.js'),
    keep = [globalThis.document, globalThis.location],
    went = [],
    heard = new Set();
  let tag,
    missing = 0;
  globalThis.document = {
    createElement: () => (tag = { remove() {} }),
    head: { append() {} },
    addEventListener: (_, f) => heard.add(f),
    removeEventListener: (_, f) => heard.delete(f),
  };
  globalThis.location = { protocol: 'file:', replace: u => went.push(u) };
  const later = () => new Promise(r => setTimeout(r, 90));
  openOther('a', () => missing++);
  tag.onload();
  assert.deepEqual(went, ['a']);
  assert.equal(heard.size, 0);
  openOther('b', () => missing++);
  tag.onerror();
  await later();
  assert.equal(missing, 1);
  assert.deepEqual(went, ['a']);
  assert.equal(heard.size, 0);
  openOther('c', () => missing++);
  tag.onerror();
  for (const f of heard) f();
  await later();
  assert.equal(missing, 1);
  assert.deepEqual(went, ['a', 'c']);
  [globalThis.document, globalThis.location] = keep;
});
