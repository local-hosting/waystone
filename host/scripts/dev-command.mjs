/**
 * Vercel `devCommand` — serves pre-built `dist/` when middleware calls `next()`.
 * Production uses the CDN output directly; local `vercel dev` forwards here after edge routing.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const port = Number(process.env.PORT);
if (!Number.isFinite(port) || port <= 0) {
  console.error('[cdn dev] PORT env var is required');
  process.exit(1);
}

const distRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist');

function resolveDistFile(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0] || '/');
  const relative = decoded === '/' ? '/index.html' : decoded;
  const candidates = [
    relative,
    `${relative}.json`,
    path.posix.join(relative, 'index.json'),
    path.posix.join(relative, 'index.html'),
  ];

  for (const candidate of candidates) {
    const filePath = path.join(distRoot, candidate);
    if (!filePath.startsWith(distRoot)) continue;
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      return filePath;
    }
  }

  return null;
}

function contentType(filePath) {
  const ext = path.extname(filePath);
  if (ext === '.html') return 'text/html; charset=utf-8';
  if (ext === '.json') return 'application/json; charset=utf-8';
  if (ext === '.js') return 'text/javascript; charset=utf-8';
  if (ext === '.css') return 'text/css; charset=utf-8';
  if (ext === '.svg') return 'image/svg+xml';
  return 'application/json; charset=utf-8';
}

http
  .createServer((req, res) => {
    const filePath = resolveDistFile(new URL(req.url ?? '/', 'http://localhost').pathname);
    if (!filePath) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Not found');
      return;
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', contentType(filePath));
    res.setHeader('Access-Control-Allow-Origin', '*');
    fs.createReadStream(filePath).pipe(res);
  })
  .listen(port, () => {
    console.log(`[cdn dev] serving ${distRoot} on port ${port}`);
  });
