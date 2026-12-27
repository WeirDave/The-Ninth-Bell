// Writes the web page from the built files: the game at the address itself, the 3D version under 3d/.
// It needs no packages, so the release workflow can run it without installing any.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export function site(out = path.join(root, 'site')) {
  const game = fs.readFileSync(path.join(root, 'The Ninth Bell.html'), 'utf8');
  const tag = '<html lang="en">';
  if (!game.includes(tag)) throw new Error(`The game has no ${tag} to mark`);
  fs.mkdirSync(path.join(out, '3d'), { recursive: true });
  // The mark makes the title screen offer "3D version" in place of "Quit".
  fs.writeFileSync(path.join(out, 'index.html'), game.replace(tag, '<html lang="en" data-beside="3d/">'));
  fs.copyFileSync(path.join(root, 'The Ninth Bell 3D.html'), path.join(out, '3d', 'index.html'));
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log('Wrote', site());
