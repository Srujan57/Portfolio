// Copies the static site into dist/. No bundler: what you write is what ships.
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

const include = [
  'index.html', 'projects.html', 'about.html', '404.html',
  'css', 'js', 'img', 'fonts', 'data',
  'favicon.ico', 'icon.svg', 'icon.png', 'robots.txt', 'sitemap.xml', 'site.webmanifest',
];

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);
for (const item of include) {
  const from = join(root, item);
  if (existsSync(from)) cpSync(from, join(dist, item), { recursive: true });
}
console.log('Built to dist/');
