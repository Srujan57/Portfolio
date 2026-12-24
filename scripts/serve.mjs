// Tiny local static server for development. It mirrors production: it serves only the
// files that ship (same list as the build) and sends the security headers from vercel.json,
// so a Content Security Policy problem shows up here, not after deploy.
// `--lan` also exposes it to your network so you can open it on a real phone (same Wi-Fi).
// Default: localhost only.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lan = process.argv.includes('--lan');
const port = Number(process.env.PORT) || 5173;

// Never serve .git, scripts, config, dotfiles, or anything outside the site itself.
const shipped = new Set(['index.html', 'projects.html', 'about.html', '404.html', 'css', 'js', 'img', 'fonts', 'data',
  'favicon.ico', 'icon.svg', 'icon.png', 'robots.txt', 'sitemap.xml', 'site.webmanifest']);

let securityHeaders = {};
try {
  const cfg = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
  const all = (cfg.headers || []).find((h) => h.source === '/(.*)');
  for (const { key, value } of (all && all.headers) || []) securityHeaders[key] = value;
} catch { /* no vercel.json: serve without extra headers */ }
// Dev-only: EMBED=1 drops the framing/CSP headers so a phone-width test page can put the site in iframes.
// Never use it for anything public; production headers come from vercel.json.
if (process.env.EMBED === '1') { delete securityHeaders['Content-Security-Policy']; delete securityHeaders['X-Frame-Options']; }

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
};

async function notFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', ...securityHeaders });
  res.end(await readFile(join(root, '404.html')).catch(() => 'Not found'));
}

createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(root, path));
    const top = file.slice(root.length + 1).split(sep)[0];
    if (!file.startsWith(root + sep) || !shipped.has(top)) return notFound(res);
    const info = await stat(file);
    if (!info.isFile()) return notFound(res);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', ...securityHeaders });
    res.end(req.method === 'HEAD' ? undefined : await readFile(file));
  } catch {
    notFound(res);
  }
}).listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`http://localhost:${port}`);
  if (lan) for (const list of Object.values(networkInterfaces()))
    for (const n of list) if (n.family === 'IPv4' && !n.internal) console.log(`On your phone: http://${n.address}:${port}`);
});
