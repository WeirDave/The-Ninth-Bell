// The games, their pages and their guides are written in British English.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as esbuild from 'esbuild';

/** American spellings that are easily typed by habit. "License" stays, as in the name of the license. */
const US =
  /\b(colou?r(?<!colour)(s|ed|ful|less|ing)?|gray(er|ish)?|armor(y|ed|er)?|honor(ed|s|able)?|favor(s|ed|ite)?|neighbors?|rumors?|harbors?|labor(s|ed)?|behavior|defense|theater|scepter|center(s|ed)?|jewelry|judgment|catalog|plow|mold(y)?|smolder(s|ing)?|(recogn|memor|real|organ|apolog)iz(e|es|ed|ing)|travel(ed|er|ers|ing)|cancel(ed|ing)|modeled|toward)\b/gi;
const wrong = s => [...s.matchAll(US)].map(m => m[0]);

test('the search finds American spellings and leaves British ones', () => {
  assert.deepEqual(wrong('Bright colors, gray armor and a neighbor who recognized it'), [
    'colors',
    'gray',
    'armor',
    'neighbor',
    'recognized',
  ]);
  assert.deepEqual(wrong('Bright colours, grey armour and a neighbour who recognised it, towards the centre'), []);
});
test('pages and guides', () => {
  for (const f of [
    'README.md',
    'docs/getting-started.md',
    'docs/user-manual.md',
    'docs/3d-version.md',
    'build/choose.html',
    'build/guide.html',
  ]) {
    const t = fs
      .readFileSync(f, 'utf8')
      .replace(/<(style|script)>[\s\S]*?<\/\1>/g, ' ')
      .replace(/<[^>]*>|\]\([^)]*\)|`[^`]*`/g, ' ');
    assert.deepEqual(wrong(t), [], f);
  }
});
test('what the games say', () => {
  for (const d of ['pixel', 'src'])
    for (const f of fs.readdirSync(d).filter(n => n.endsWith('.js'))) {
      const js = esbuild.transformSync(fs.readFileSync(`${d}/${f}`, 'utf8'), { minifyWhitespace: true }).code;
      // Only strings with words in them, and not the ones for the graphics card or the style of an element.
      for (const [s] of js.matchAll(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\[\s\S])*`/g))
        if (/[A-Za-z] [A-Za-z]/.test(s) && !/uniform |gl_|texture2D|vec[234]|precision |#include/.test(s))
          assert.deepEqual(
            wrong(
              s
                .replace(/\$\{[^}]*\}/g, ' ')
                .replace(/<[^>]*>/g, ' ')
                .replace(/[\w-]+:[^;{}]*[;}]/g, ' '),
            ),
            [],
            `${d}/${f}: ${s.slice(0, 160)}`,
          );
    }
});
