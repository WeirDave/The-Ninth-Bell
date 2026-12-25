// Bundles everything, fonts included, into one HTML file that runs from disk.
import esbuild from 'esbuild'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export async function build(out = 'The Ninth Bell.html') {
  const r = await esbuild.build({ entryPoints: [path.join(root, 'src/main.js')], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none' }); const F = [['La Belle Aurore', 'la-belle-aurore', 400, 'normal'], ['IM Fell English', 'im-fell-english', 400, 'normal'], ['IM Fell English', 'im-fell-english', 400, 'italic'], ['IM Fell English SC', 'im-fell-english-sc', 400, 'normal'], ['Alegreya', 'alegreya', 400, 'normal'], ['Alegreya', 'alegreya', 400, 'italic'], ['Alegreya Sans', 'alegreya-sans', 400, 'normal'], ['Alegreya Sans', 'alegreya-sans', 500, 'normal'], ['Alegreya Sans', 'alegreya-sans', 700, 'normal']];
  const ff = F.map(([n, d, w, s]) => `@font-face{font-family:"${n}";font-weight:${w};font-style:${s};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(root, `node_modules/@fontsource/${d}/files/${d}-latin-${w}-${s}.woff2`)).toString('base64')}) format("woff2")}`).join('');
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'); const html = fs.readFileSync(path.join(root, 'src/index.html'), 'utf8').replace('/*CSS*/', () => ff + fs.readFileSync(path.join(root, 'src/style.css'), 'utf8')).replace('/*JS*/', () => js); fs.writeFileSync(path.join(root, out), html); return html.length;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log('Built The Ninth Bell.html,', Math.round(await build() / 1024), 'KB');
