// The page the simulated game runs in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { page } from './sim/dom.mjs';

test('a tag that never ends is read in no time, and attributes are read with and without quotes', () => {
  page();
  const e = document.createElement('div');
  e.innerHTML = `<p id=a class="b c" title='d "e"' hidden>text</p>`;
  assert.deepEqual({ ...e.children[0].attrs }, { id: 'a', class: 'b c', title: 'd "e"', hidden: '' });
  const at = performance.now();
  e.innerHTML = '<a -=' + '"" -='.repeat(40);
  assert.ok(performance.now() - at < 1000);
});
