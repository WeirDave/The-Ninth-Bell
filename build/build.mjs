// Bundles each version of the game into one HTML file that runs from disk: the game itself from pixel/, and the 3D version, fonts included, from src/.
import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAME, guarded } from './policy.mjs';
import { SRD } from '../pixel/credits.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// License notices of everything bundled into the game. The licenses require them to travel with every copy.
const PACKAGES = [
  ['three.js', 'three'],
  ['Alegreya (font)', '@fontsource/alegreya'],
  ['Alegreya Sans (font)', '@fontsource/alegreya-sans'],
  // The packaged license names only Google. These lines come from the font files themselves.
  [
    'IM Fell English (font)',
    '@fontsource/im-fell-english',
    '(c) 2007 Igino Marini (www.iginomarini.com) With Reserved Font Name IM FELL English Roman',
  ],
  [
    'IM Fell English SC (font)',
    '@fontsource/im-fell-english-sc',
    '(c) 2007 Igino Marini (www.iginomarini.com) With Reserved Font Name IM FELL English SC',
  ],
  ['La Belle Aurore (font)', '@fontsource/la-belle-aurore'],
];
export function notices() {
  const line = '='.repeat(72);
  return [
    `Both versions of The Ninth Bell use names of spells, items, creatures and skills from the following rules. What they do has been changed.\n\n${line}\nSystem Reference Document 5.1\n${line}\n\n${SRD}\n`,
    `${line}\n\nThe 3D version of The Ninth Bell includes the following third-party software and fonts.\nEach is distributed under its own license, given in full below.\n`,
    ...PACKAGES.map(
      ([n, dir, c]) =>
        `${line}\n${n}\n${line}\n\n${c ? c + '\n' : ''}${fs
          .readFileSync(path.join(root, 'node_modules', dir, 'LICENSE'), 'utf8')
          .replace(/\r\n/g, '\n')
          .trim()}\n`,
    ),
  ].join('\n');
}
const license = () => fs.readFileSync(path.join(root, 'LICENSE'), 'utf8').replace(/\r\n/g, '\n'),
  script = s => s.replace(/<\/script/g, '<\\/script');
/** The game. It contains no software or fonts made by anybody else. */
export async function build(out = 'The Ninth Bell.html') {
  const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
  const r = await esbuild.build({
    define: { VERSION: JSON.stringify(version) },
    entryPoints: [path.join(root, 'pixel/view.js')],
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'es2022',
    write: false,
    legalComments: 'none',
  });
  const html =
    guarded(
      fs
        .readFileSync(path.join(root, 'pixel/page.html'), 'utf8')
        .replace('/*VERSION*/', version)
        .replace('/*GAME*/', () => script(r.outputFiles[0].text))
        .trimEnd(),
      GAME,
    ) + `\n<!--\nThe Ninth Bell\n\n${license()}-->\n`;
  fs.writeFileSync(path.join(root, out), html);
  return html.length;
}
/** The 3D version, which was the whole game up to version 1.5.0. */
export async function build3D(out = 'The Ninth Bell 3D.html') {
  const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version,
    r = await esbuild.build({
      define: { VERSION: JSON.stringify(version) },
      entryPoints: [path.join(root, 'src/main.js')],
      bundle: true,
      minify: true,
      format: 'iife',
      target: 'es2022',
      write: false,
      legalComments: 'none',
    });
  const F = [
    ['La Belle Aurore', 'la-belle-aurore', 400, 'normal'],
    ['IM Fell English', 'im-fell-english', 400, 'normal'],
    ['IM Fell English', 'im-fell-english', 400, 'italic'],
    ['IM Fell English SC', 'im-fell-english-sc', 400, 'normal'],
    ['Alegreya', 'alegreya', 400, 'normal'],
    ['Alegreya', 'alegreya', 400, 'italic'],
    ['Alegreya Sans', 'alegreya-sans', 400, 'normal'],
    ['Alegreya Sans', 'alegreya-sans', 500, 'normal'],
    ['Alegreya Sans', 'alegreya-sans', 700, 'normal'],
  ];
  const ff = F.map(
    ([n, d, w, s]) =>
      `@font-face{font-family:"${n}";font-weight:${w};font-style:${s};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(root, `node_modules/@fontsource/${d}/files/${d}-latin-${w}-${s}.woff2`)).toString('base64')}) format("woff2")}`,
  ).join('');
  const js = script(r.outputFiles[0].text);
  const legal = `\n<!--\nThe Ninth Bell\n\n${license()}\n${notices()}-->\n`;
  if (legal.slice(5, -4).match(/--!?>/)) throw new Error('A license notice would end the HTML comment early');
  const html =
    guarded(
      fs
        .readFileSync(path.join(root, 'src/index.html'), 'utf8')
        .replace('/*CSS*/', () => ff + fs.readFileSync(path.join(root, 'src/style.css'), 'utf8'))
        .replace('/*JS*/', () => js)
        .trimEnd(),
      GAME,
    ) + legal; // At the end, because browsers look for the charset in the first 1024 bytes.
  fs.writeFileSync(path.join(root, out), html);
  return html.length;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log('Built The Ninth Bell.html,', Math.round((await build()) / 1024), 'KB');
  console.log('Built The Ninth Bell 3D.html,', Math.round((await build3D()) / 1024), 'KB');
  fs.writeFileSync(path.join(root, 'THIRD-PARTY-NOTICES.txt'), notices());
}
