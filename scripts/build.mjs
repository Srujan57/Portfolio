// Copies the static site into dist/. No bundler: what you write is what ships.
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { include } from './shipped.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');


// The CSP blocks inline styles and scripts in production, so fail the build instead of breaking silently.
const bad = [];
(function scan(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { scan(p); continue; }
    if (!/\.(html|js)$/.test(name)) continue;
    const t = readFileSync(p, 'utf8');
    if (name.endsWith('.html') && (/\sstyle\s*=/.test(t) || /<style[\s>]/.test(t) || /<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>/.test(t) || /\son[a-z]+\s*=/.test(t))) bad.push(p);
    if (name.endsWith('.js') && /setAttribute\(\s*['"]style['"]/.test(t)) bad.push(p);
  }
})(root);
if (bad.length) { console.error('CSP would block inline code in:\n  ' + bad.join('\n  ')); process.exit(1); }

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);
for (const item of include) {
  const from = join(root, item);
  if (existsSync(from)) cpSync(from, join(dist, item), { recursive: true });
}
console.log('Built to dist/');
