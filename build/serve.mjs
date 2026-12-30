// Development server: the web page as build/site.mjs writes it, with the game under /pixel/ and the 3D version under /3d/. A game is rebuilt on every page load. Usage: node build/serve.mjs [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { build, build3D } from './build.mjs';
import { choice, extras, marked } from './site.mjs';
const port = +(process.argv[2] || 5190),
  root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  tmp = path.relative(root, path.join(os.tmpdir(), `ninthbell-${port}.html`));
const TYPES = {
    html: 'text/html; charset=utf-8',
    png: 'image/png',
    jpg: 'image/jpeg',
    webmanifest: 'application/manifest+json',
    json: 'application/json',
  },
  fresh = async f => {
    await f(tmp);
    return fs.readFileSync(path.join(root, tmp), 'utf8');
  };
const PAGES = {
  '/': () => choice(fs.readFileSync(path.join(root, 'The Ninth Bell 3D.html'), 'utf8')),
  '/pixel/': async () => marked(await fresh(build), '3d'),
  '/3d/': async () => marked(await fresh(build3D), 'pixel'),
};
http
  .createServer(async (q, r) => {
    const at = q.url.split('?')[0],
      send = (type, data) => {
        r.writeHead(200, { 'content-type': TYPES[type], 'cache-control': 'no-store' });
        r.end(data);
      };
    try {
      const folder = Object.keys(PAGES).find(p => p === at + '/');
      if (PAGES[at]) return send('html', await PAGES[at]());
      if (folder) {
        r.writeHead(302, { location: folder });
        return r.end();
      }
      const name = at.slice(1),
        data = /^[\w-]+\.\w+$/.test(name) && extras()[name];
      if (data) return send(name.split('.').pop(), data);
      r.writeHead(404);
      r.end();
    } catch (e) {
      r.writeHead(500);
      r.end(String(e.message));
    }
  })
  .listen(port, '127.0.0.1', () => console.log('http://localhost:' + port));
