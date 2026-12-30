// Bundles each version of the game into one HTML file that runs from disk: the game itself from pixel/, and the 3D version from src/, each with its fonts.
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
/** The one of them that the pixel game has too, for names signed by hand. */
const HAND = PACKAGES.at(-1);
const line = '='.repeat(72),
  notice = ([n, dir, c]) =>
    `${line}\n${n}\n${line}\n\n${c ? c + '\n' : ''}${fs
      .readFileSync(path.join(root, 'node_modules', dir, 'LICENSE'), 'utf8')
      .replace(/\r\n/g, '\n')
      .trim()}\n`;
export function notices() {
  return [
    `Both versions of The Ninth Bell use names of spells, items, creatures and skills from the following rules. What they do has been changed.\n\n${line}\nSystem Reference Document 5.1\n${line}\n\n${SRD}\n`,
    `${line}\n\nThe 3D version of The Ninth Bell includes the following third-party software and fonts.\nEach is distributed under its own license, given in full below.\nThe pixel version includes one of them, the font La Belle Aurore.\n`,
    ...PACKAGES.map(notice),
  ].join('\n');
}
const license = () => fs.readFileSync(path.join(root, 'LICENSE'), 'utf8').replace(/\r\n/g, '\n'),
  script = s => s.replace(/<\/script/g, '<\\/script'),
  face = ([n, d, w, s]) =>
    `@font-face{font-family:"${n}";font-weight:${w};font-style:${s};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(root, `node_modules/@fontsource/${d}/files/${d}-latin-${w}-${s}.woff2`)).toString('base64')}) format("woff2")}`,
  AURORE = ['La Belle Aurore', 'la-belle-aurore', 400, 'normal'];
/** The license notices at the end of a page, as a comment. */
function legal(more) {
  const s = `\n<!--\nThe Ninth Bell\n\n${license()}\n${more}-->\n`;
  if (s.slice(5, -4).match(/--!?>/)) throw new Error('A license notice would end the HTML comment early');
  return s;
}
/** The game. One font is all it contains that was made by somebody else. */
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
        .replace('/*FONT*/', () => face(AURORE))
        .replace('/*GAME*/', () => script(r.outputFiles[0].text))
        .trimEnd(),
      GAME,
    ) + legal(notice(HAND));
  fs.writeFileSync(path.join(root, out), html);
  return html.length;
}
/**
 * three.js names its objects with numbers from Math.random(). That is harmless, but CodeQL takes them for secrets and calls every one a security problem
 * in the built file. Here they come from the browser's secure source. If a new three.js writes this in another way, the build stops and says so.
 */
export const safeIds = {
  name: 'safe-ids',
  setup(b) {
    b.onLoad({ filter: /three[\\/]build[\\/]three\.core\.js$/ }, async ({ path: file }) => {
      const s = await fs.promises.readFile(file, 'utf8'),
        weak = /const d0 = Math\.random\(\) \* 0xffffffff \| 0;\s*const d1 = [^;]+;\s*const d2 = [^;]+;\s*const d3 = [^;]+;/;
      if (!weak.test(s)) throw new Error('generateUUID in three.js has changed. See safeIds in build/build.mjs');
      return { contents: s.replace(weak, 'const [d0, d1, d2, d3] = crypto.getRandomValues(new Int32Array(4));'), loader: 'js' };
    });
  },
};
/** The 3D version, which was the whole game up to version 1.5.0. */
export async function build3D(out = 'The Ninth Bell 3D.html') {
  const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version,
    r = await esbuild.build({
      define: { VERSION: JSON.stringify(version) },
      entryPoints: [path.join(root, 'src/main.js')],
      plugins: [safeIds],
      bundle: true,
      minify: true,
      format: 'iife',
      target: 'es2022',
      write: false,
      legalComments: 'none',
    });
  const F = [
    AURORE,
    ['IM Fell English', 'im-fell-english', 400, 'normal'],
    ['IM Fell English', 'im-fell-english', 400, 'italic'],
    ['IM Fell English SC', 'im-fell-english-sc', 400, 'normal'],
    ['Alegreya', 'alegreya', 400, 'normal'],
    ['Alegreya', 'alegreya', 400, 'italic'],
    ['Alegreya Sans', 'alegreya-sans', 400, 'normal'],
    ['Alegreya Sans', 'alegreya-sans', 500, 'normal'],
    ['Alegreya Sans', 'alegreya-sans', 700, 'normal'],
  ];
  const ff = F.map(face).join('');
  const js = script(r.outputFiles[0].text);
  const html =
    guarded(
      fs
        .readFileSync(path.join(root, 'src/index.html'), 'utf8')
        .replace('/*CSS*/', () => ff + fs.readFileSync(path.join(root, 'src/style.css'), 'utf8'))
        .replace('/*JS*/', () => js)
        .trimEnd(),
      GAME,
    ) + legal(notices()); // At the end, because browsers look for the charset in the first 1024 bytes.
  fs.writeFileSync(path.join(root, out), html);
  return html.length;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log('Built The Ninth Bell.html,', Math.round((await build()) / 1024), 'KB');
  console.log('Built The Ninth Bell 3D.html,', Math.round((await build3D()) / 1024), 'KB');
  fs.writeFileSync(path.join(root, 'THIRD-PARTY-NOTICES.txt'), notices());
}
