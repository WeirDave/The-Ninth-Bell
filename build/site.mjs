// Writes the web page from the built files: a choice of version at the address itself, the game under pixel/, the 3D version under 3d/.
// It needs no packages, so the release workflow can run it without installing any.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cover, icon, readPng, writePng } from './pictures.mjs';
import { guarded } from './policy.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Where the page is. A link to a picture has to be complete, or nobody who shows a link finds it. */
const ADDRESS = 'https://weirdave.github.io/The-Ninth-Bell/',
  NAME = 'The Ninth Bell';
const ABOUT =
  'A pixel-art dungeon game for one player. Create a character, hire a party in a snowbound town, and go down to silence a bell that should not be there.';
const DARK = '#09080e',
  ICONS = [192, 512];

/** What a phone needs to put the game on its home screen and to open it from there without the bars of the browser. */
const manifest = () => ({
  name: NAME,
  short_name: 'Ninth Bell',
  description: ABOUT,
  start_url: './',
  scope: './',
  display: 'fullscreen',
  orientation: 'landscape',
  background_color: DARK,
  theme_color: DARK,
  icons: ICONS.flatMap(n => ['any', 'maskable'].map(purpose => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose }))),
});
/** What only the web page has in its head. The downloaded file stays one file that asks for nothing. */
const head = ({ w, h }, up = '') =>
  [
    ...Object.entries({
      'og:type': 'website',
      'og:title': NAME,
      'og:description': ABOUT,
      'og:url': ADDRESS,
      'og:image': ADDRESS + 'cover.png',
      'og:image:width': w,
      'og:image:height': h,
      'og:image:alt': 'The snowy town of Vessen at night, with the abbey glowing on the hill',
    }).map(([k, v]) => `<meta property="${k}" content="${v}">`),
    ...Object.entries({
      'twitter:card': 'summary_large_image',
      'theme-color': DARK,
      'mobile-web-app-capable': 'yes',
      'apple-mobile-web-app-capable': 'yes',
      'apple-mobile-web-app-status-bar-style': 'black-translucent',
      'apple-mobile-web-app-title': 'Ninth Bell',
    }).map(([k, v]) => `<meta name="${k}" content="${v}">`),
    `<link rel="canonical" href="${ADDRESS}">`,
    `<link rel="manifest" href="${up}game.webmanifest">`,
    `<link rel="apple-touch-icon" href="${up}icon-192.png">`,
    '',
  ].join('\n');

/** The version that is on the web page. An open page reads it from there and offers to load itself again when it is older: see pixel/versions.js. */
const version = () => JSON.parse(fs.readFileSync(file('package.json'), 'utf8')).version;
const file = (...p) => path.join(root, ...p),
  picture = () => cover(readPng(fs.readFileSync(file('docs', 'images', 'title.png'))));
/** A built game as it is on the web. The mark says where the other version is, and each game then offers a way there in place of "Quit". */
export function marked(game, other) {
  const tag = '<html lang="en">',
    style = '<style>';
  for (const t of [tag, style]) if (!game.includes(t)) throw new Error(`The game has no ${t} to mark`);
  // On the web the icon lies beside the page.
  if (game.split('img-src ').length !== 2) throw new Error('The game has no policy for pictures');
  if (game.split('connect-src ').length !== 2) throw new Error('The game has no policy for requests');
  return game
    .replace('connect-src ', "connect-src 'self' ")
    .replace('img-src ', "img-src 'self' ")
    .replace(tag, `<html lang="en" data-beside="../${other}/">`)
    .replace(style, () => head(picture(), '../') + style);
}
/** The page on which a version is chosen. Its font is taken from the built 3D version, which also carries the license of it, because no packages are installed here. */
export function choice(solid) {
  const font = solid.match(/@font-face\{font-family:"IM Fell English SC"[^}]*\}/)?.[0];
  if (!font) throw new Error('The 3D version has no font for the headings');
  return (
    guarded(
      fs
        .readFileSync(file('build', 'choose.html'), 'utf8')
        .replace('/*ABOUT*/', ABOUT)
        .replaceAll('/*VERSION*/', version())
        .replace('<!--HEAD-->', () => head(picture()).trimEnd())
        .replace('/*FONT*/', () => font)
        .trimEnd(),
      { 'img-src': ["'self'"], 'connect-src': ["'self'"] },
    ) + fontNotice()
  );
}
/** The notice of the one font on that page, which has to go with every copy of it. */
function fontNotice() {
  const name = 'IM Fell English SC (font)',
    L = fs
      .readFileSync(file('THIRD-PARTY-NOTICES.txt'), 'utf8')
      .replace(/\r\n/g, '\n')
      .split(/^={20,}\n/m),
    at = L.findIndex(s => s.trim() === name);
  if (at < 0) throw new Error('There is no notice for the font');
  const text = `${name}\n\n${L[at + 1].trim()}\n`;
  if (/--!?>/.test(text)) throw new Error('The notice would end the HTML comment early');
  return `\n<!--\n${text}-->\n`;
}
/** Every other file of the web page, by name. */
export const extras = () => ({
  'pixel.png': fs.readFileSync(file('docs', 'images', 'town.png')),
  '3d.jpg': fs.readFileSync(file('docs', 'images', '3d-town.jpg')),
  'cover.png': writePng(picture()),
  ...Object.fromEntries(ICONS.map(n => [`icon-${n}.png`, writePng(icon(n))])),
  'version.json': JSON.stringify({ version: version() }) + '\n',
  'game.webmanifest': JSON.stringify(manifest(), null, 2) + '\n',
});

export function site(out = path.join(root, 'site')) {
  const solid = fs.readFileSync(file('The Ninth Bell 3D.html'), 'utf8'),
    pages = { '.': choice(solid), pixel: marked(fs.readFileSync(file('The Ninth Bell.html'), 'utf8'), '3d'), '3d': marked(solid, 'pixel') };
  for (const [k, page] of Object.entries(pages)) {
    fs.mkdirSync(path.join(out, k), { recursive: true });
    fs.writeFileSync(path.join(out, k, 'index.html'), page);
  }
  for (const [name, data] of Object.entries(extras())) fs.writeFileSync(path.join(out, name), data);
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log('Wrote', site());
