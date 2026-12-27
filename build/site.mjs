// Writes the web page from the built files: the game at the address itself, the 3D version under 3d/.
// It needs no packages, so the release workflow can run it without installing any.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cover, icon, readPng, writePng } from './pictures.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Where the page is. A link to a picture has to be complete, or nobody who shows a link finds it. */
const ADDRESS = 'https://weirdave.github.io/The-Ninth-Bell/', NAME = 'The Ninth Bell';
const ABOUT = 'A pixel-art dungeon game for one player. Create a character, hire a party in a snowbound town, and go down to silence a bell that should not be there.';
const DARK = '#09080e', ICONS = [192, 512];

/** What a phone needs to put the game on its home screen and to open it from there without the bars of the browser. */
const manifest = () => ({
  name: NAME, short_name: 'Ninth Bell', description: ABOUT, start_url: './', scope: './', display: 'fullscreen', orientation: 'landscape',
  background_color: DARK, theme_color: DARK,
  icons: ICONS.flatMap(n => ['any', 'maskable'].map(purpose => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose }))),
});
/** What only the web page has in its head. The downloaded file stays one file that asks for nothing. */
const head = ({ w, h }) => [
  ...Object.entries({
    'og:type': 'website', 'og:title': NAME, 'og:description': ABOUT, 'og:url': ADDRESS, 'og:image': ADDRESS + 'cover.png', 'og:image:width': w, 'og:image:height': h,
    'og:image:alt': 'The snowy town of Vessen at night, with the abbey glowing on the hill',
  }).map(([k, v]) => `<meta property="${k}" content="${v}">`),
  ...Object.entries({ 'twitter:card': 'summary_large_image', 'theme-color': DARK, 'mobile-web-app-capable': 'yes', 'apple-mobile-web-app-capable': 'yes', 'apple-mobile-web-app-status-bar-style': 'black-translucent', 'apple-mobile-web-app-title': 'Ninth Bell' })
    .map(([k, v]) => `<meta name="${k}" content="${v}">`),
  `<link rel="canonical" href="${ADDRESS}">`, '<link rel="manifest" href="game.webmanifest">', '<link rel="apple-touch-icon" href="icon-192.png">', '',
].join('\n');

export function site(out = path.join(root, 'site')) {
  const game = fs.readFileSync(path.join(root, 'The Ninth Bell.html'), 'utf8');
  const tag = '<html lang="en">', style = '<style>';
  for (const t of [tag, style]) if (!game.includes(t)) throw new Error(`The game has no ${t} to mark`);
  const picture = cover(readPng(fs.readFileSync(path.join(root, 'docs', 'images', 'title.png'))));
  fs.mkdirSync(path.join(out, '3d'), { recursive: true });
  // The mark makes the title screen offer "3D version" in place of "Quit".
  fs.writeFileSync(path.join(out, 'index.html'), game.replace(tag, '<html lang="en" data-beside="3d/">').replace(style, () => head(picture) + style));
  fs.writeFileSync(path.join(out, 'cover.png'), writePng(picture));
  for (const n of ICONS) fs.writeFileSync(path.join(out, `icon-${n}.png`), writePng(icon(n)));
  fs.writeFileSync(path.join(out, 'game.webmanifest'), JSON.stringify(manifest(), null, 2) + '\n');
  fs.copyFileSync(path.join(root, 'The Ninth Bell 3D.html'), path.join(out, '3d', 'index.html'));
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log('Wrote', site());
