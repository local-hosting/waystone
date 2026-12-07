/**
 * Static CDN server — mirrors middleware.ts without `vercel dev` edge workers.
 * Use `yarn stage` for production-parity preview; `yarn dev` for live viewer + edge reload.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { requireLocalViewMaptilerKey, resolveMaptilerKey, writeShapesCdnViewAssets } from '../core/view/write-view-assets.ts';
import { resolveShapesCdnRoot } from '../../app/cdn-root.mjs';
import {
  WAYSTONE_SHAPES_VIEW_BROWSE_PATH,
  WAYSTONE_SHAPES_VIEW_SHAPE_PATH,
  shapesCdnPreflightResponse,
  normalizeShapesCdnPathname,
  prefersHtmlResponse,
  resolveShapesCdnIndexPath,
  resolveShapesCdnMiddlewareRewrite,
  resolveShapesCdnShapeStoragePath,
  type ShapesCdnEdgeRoutes,
} from '../../app/edge/index.js';

const logPrefix = process.env.GLOBE_DEV_MODE === 'live' ? '[shapes dev:serve]' : '[shapes stage]';

const distRoot = resolveShapesCdnRoot();

const indexPath = path.join(distRoot, 'index.json');
const shapeHtmlPath = path.join(distRoot, '_view', 'shape.html');
const shapeBundlePath = path.join(distRoot, '_view', 'shape.js');
const publishDataAvailable = fs.existsSync(indexPath);
const viewShellAvailable = fs.existsSync(shapeHtmlPath);

async function ensureLocalViewShell(): Promise<void> {
  if (viewShellAvailable && fs.existsSync(shapeBundlePath)) return;
  if (process.env.WAYSTONE_SHAPES_AUTO_BUILD !== '1') return;
  await writeShapesCdnViewAssets(distRoot, {});
  console.log(`${logPrefix} built local view shell`);
}

function ensureLocalPublishCache(): void {
  if (fs.existsSync(indexPath)) return;
  if (process.env.WAYSTONE_SHAPES_AUTO_BUILD !== '1') return;

  const repoRoot = path.resolve(distRoot, '..', '..');
  const statesSrc = path.join(repoRoot, 'data', 'ingest', 'census', 'states', 'all.json');
  const countiesSrc = path.join(repoRoot, 'data', 'ingest', 'census', 'counties', 'all.json');
  if (!fs.existsSync(statesSrc) && !fs.existsSync(countiesSrc)) return;

  const cli = path.resolve(repoRoot, 'etl', 'src', 'cli.ts');
  const result = spawnSync(process.execPath, ['--import', 'tsx', cli, 'dist', '--skip-crosswalk', '--no-markets'], {
    cwd: repoRoot,
    stdio: 'inherit',
    env: process.env,
  });
  if (result.status !== 0) {
    throw new Error(`publish cache build exited with status ${result.status ?? 'unknown'}`);
  }
}

if (!publishDataAvailable) {
  console.warn(
    `${logPrefix} publish data missing (${indexPath}); shape/catalog JSON will be unavailable`,
  );
}

const port = Number(process.env.CDN_DEV_PORT?.trim() || process.env.PORT?.trim() || '3333');
if (!Number.isFinite(port) || port <= 0) {
  console.error(`${logPrefix} CDN_DEV_PORT or PORT must be a positive integer`);
  process.exit(1);
}

const VIEW_CONFIG_PATH = '/_view/config.json';
const MAPTILER_API_PREFIX = '/__maptiler-api/';
const MAPTILER_CDN_PREFIX = '/__maptiler-cdn/';

const GLOBE_DEV_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Accept, Content-Type',
};

const GLOBE_SHAPE_SRC_TAG = '<script type="application/json" id="globe-shape-src"></script>';
const GLOBE_VIEW_CONFIG_TAG = '<script type="application/json" id="globe-view-config"></script>';

const routesPath = path.join(distRoot, '_edge', 'routes.json');
const routes: ShapesCdnEdgeRoutes = fs.existsSync(routesPath)
  ? (JSON.parse(fs.readFileSync(routesPath, 'utf8')) as ShapesCdnEdgeRoutes)
  : { version: 1, legacy: [] };

function maptilerProxyReferer(): string | undefined {
  const explicit = process.env.MAPTILER_PROXY_REFERER?.trim();
  if (explicit) return explicit.endsWith('/') ? explicit : `${explicit}/`;
  return `http://localhost:${port}/`;
}

async function proxyMaptiler(
  request: http.IncomingMessage,
  upstreamOrigin: string,
  stripPrefix: string
): Promise<{ status: number; headers: Record<string, string>; body: Buffer }> {
  const url = new URL(request.url ?? '/', `http://localhost:${port}`);
  const upstreamPath = url.pathname.startsWith(stripPrefix)
    ? url.pathname.slice(stripPrefix.length)
    : url.pathname.replace(/^\//, '');
  const targetUrl = `${upstreamOrigin}/${upstreamPath}${url.search}`;
  const headers = new Headers();
  const referer = maptilerProxyReferer();
  if (referer) {
    headers.set('Referer', referer);
    headers.set('Origin', referer.replace(/\/$/, ''));
  }
  const upstream = await fetch(targetUrl, { method: request.method, headers });
  const body = Buffer.from(await upstream.arrayBuffer());
  console.log(`${logPrefix} maptiler proxy`, upstream.status, upstreamPath);
  return {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('Content-Type') ?? 'application/octet-stream',
      'Cache-Control': upstream.headers.get('Cache-Control') ?? 'public, max-age=3600, stale-while-revalidate=86400',
      'Access-Control-Allow-Origin': '*',
    },
    body,
  };
}

function injectShapeSrc(html: string, shapePath: string): string {
  const filled = `<script type="application/json" id="globe-shape-src">${JSON.stringify(shapePath)}</script>`;
  if (html.includes(GLOBE_SHAPE_SRC_TAG)) return html.replace(GLOBE_SHAPE_SRC_TAG, filled);
  return html.replace(
    '<script type="module" src="/_view/shape.js">',
    `${filled}\n  <script type="module" src="/_view/shape.js">`
  );
}

function injectViewConfig(html: string): string {
  const maptilerKey = resolveMaptilerKey();
  if (!maptilerKey) return html;
  const filled = `<script type="application/json" id="globe-view-config">${JSON.stringify({ maptilerKey }).replace(/</g, '\\u003c')}</script>`;
  if (html.includes(GLOBE_VIEW_CONFIG_TAG)) return html.replace(GLOBE_VIEW_CONFIG_TAG, filled);
  return html.replace(
    '<script type="module" src="/_view/shape.js">',
    `${filled}\n  <script type="module" src="/_view/shape.js">`
  );
}

function injectShapePage(html: string, shapePath: string): string {
  return injectViewConfig(injectShapeSrc(html, shapePath));
}

function resolveDistFile(urlPath: string): string | null {
  const decoded = decodeURIComponent(urlPath.split('?')[0] || '/');
  const relative = decoded === '/' ? '/index.html' : decoded;
  const withoutJson = relative.endsWith('.json') ? relative.slice(0, -'.json'.length) : null;
  const candidates = [
    relative,
    withoutJson,
    `${relative}.json`,
    withoutJson ? `${withoutJson}.json` : null,
    path.posix.join(relative, 'index.json'),
    path.posix.join(relative, 'index.html'),
    withoutJson ? path.posix.join(withoutJson, 'index.json') : null,
  ].filter((candidate): candidate is string => Boolean(candidate));

  for (const candidate of candidates) {
    const filePath = path.join(distRoot, candidate);
    if (!filePath.startsWith(distRoot)) continue;
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      return filePath;
    }
  }
  return null;
}

function contentType(filePath: string): string {
  const ext = path.extname(filePath);
  if (ext === '.html') return 'text/html; charset=utf-8';
  if (ext === '.json') return 'application/json; charset=utf-8';
  if (ext === '.pmtiles') return 'application/vnd.pmtiles';
  if (ext === '.js' || ext === '.mjs') return 'text/javascript; charset=utf-8';
  if (ext === '.css') return 'text/css; charset=utf-8';
  if (ext === '.svg') return 'image/svg+xml';
  const relative = path.relative(distRoot, filePath);
  if (relative && !relative.startsWith('..') && !path.isAbsolute(relative) && ext === '') {
    if (/^(us|ca)\//.test(relative)) {
      return 'application/json; charset=utf-8';
    }
  }
  return 'application/octet-stream';
}

function sendFile(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  filePath: string,
  extraHeaders: Record<string, string> = {},
): void {
  const stat = fs.statSync(filePath);
  res.setHeader('Content-Type', contentType(filePath));
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Accept-Ranges', 'bytes');
  if (filePath.includes(`${path.sep}_view${path.sep}`) || filePath.endsWith('.html')) {
    res.setHeader('Cache-Control', 'no-store');
  }
  for (const [key, value] of Object.entries(extraHeaders)) {
    res.setHeader(key, value);
  }

  const range = req.headers.range;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match) {
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
      if (Number.isFinite(start) && start <= end && start >= 0) {
        res.statusCode = 206;
        res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
        res.setHeader('Content-Length', String(end - start + 1));
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
      }
    }
  }

  res.statusCode = 200;
  res.setHeader('Content-Length', String(stat.size));
  fs.createReadStream(filePath).pipe(res);
}

function sendText(
  res: http.ServerResponse,
  status: number,
  body: string,
  headers: Record<string, string>
): void {
  res.statusCode = status;
  for (const [key, value] of Object.entries({ ...GLOBE_DEV_CORS_HEADERS, ...headers })) {
    res.setHeader(key, value);
  }
  res.end(body);
}

function sendBuffer(
  res: http.ServerResponse,
  status: number,
  body: Buffer,
  headers: Record<string, string>
): void {
  res.statusCode = status;
  for (const [key, value] of Object.entries({ ...GLOBE_DEV_CORS_HEADERS, ...headers })) {
    res.setHeader(key, value);
  }
  res.end(body);
}

function serveShapeHtml(res: http.ServerResponse, shapePath: string): void {
  const shapeHtml = path.join(distRoot, '_view', 'shape.html');
  if (!fs.existsSync(shapeHtml)) {
    sendText(res, 404, 'shape.html not found — run yarn build first', {
      'Content-Type': 'text/plain; charset=utf-8',
    });
    return;
  }
  const html = injectShapePage(fs.readFileSync(shapeHtml, 'utf8'), shapePath);
  sendText(res, 200, html, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
  });
}

function serveShapeJson(req: http.IncomingMessage, res: http.ServerResponse, shapePath: string): void {
  const storagePath = resolveShapesCdnShapeStoragePath(shapePath);
  const filePath = resolveDistFile(storagePath);
  if (!filePath) {
    sendText(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
    return;
  }
  sendFile(req, res, filePath, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
  });
}

async function handleRequest(
  req: http.IncomingMessage,
  res: http.ServerResponse
): Promise<void> {
  const url = new URL(req.url ?? '/', `http://localhost:${port}`);

  if (req.method === 'OPTIONS') {
    const preflight = shapesCdnPreflightResponse();
    sendText(res, preflight.status, await preflight.text(), Object.fromEntries(preflight.headers));
    return;
  }

  if (url.pathname === '/health') {
    sendText(res, 200, JSON.stringify({ ok: true }), {
      'Content-Type': 'application/json; charset=utf-8',
    });
    return;
  }

  if (url.pathname === '/' || url.pathname === '/index.json') {
    const filePath = resolveDistFile(url.pathname);
    if (filePath) {
      sendFile(req, res, filePath);
      return;
    }
    sendText(res, 404, 'Root publish index not built', {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
    });
    return;
  }

  if (url.pathname === '/country/us/indexes/zip-state.json') {
    const filePath = resolveDistFile(url.pathname);
    if (filePath) {
      sendFile(req, res, filePath);
      return;
    }
    sendText(res, 404, 'ZIP state index not built', {
      'Content-Type': 'text/plain; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
    });
    return;
  }

  if (url.pathname === VIEW_CONFIG_PATH) {
    const maptilerKey = resolveMaptilerKey();
    if (maptilerKey) {
      sendText(res, 200, JSON.stringify({ maptilerKey }), {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'private, no-store',
        'Access-Control-Allow-Origin': '*',
      });
      return;
    }
    const filePath = resolveDistFile(url.pathname);
    if (filePath) {
      sendFile(req, res, filePath);
      return;
    }
    sendText(res, 404, 'MapTiler config unavailable', {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'Access-Control-Allow-Origin': '*',
    });
    return;
  }

  if (url.pathname.startsWith(MAPTILER_API_PREFIX) || url.pathname.startsWith('/__geo/maptiler-api/')) {
    const prefix = url.pathname.startsWith('/__geo/maptiler-api/')
      ? '/__geo/maptiler-api/'
      : MAPTILER_API_PREFIX;
    const proxied = await proxyMaptiler(req, 'https://api.maptiler.com', prefix);
    sendBuffer(res, proxied.status, proxied.body, proxied.headers);
    return;
  }

  if (url.pathname.startsWith(MAPTILER_CDN_PREFIX) || url.pathname.startsWith('/__geo/maptiler-cdn/')) {
    const prefix = url.pathname.startsWith('/__geo/maptiler-cdn/')
      ? '/__geo/maptiler-cdn/'
      : MAPTILER_CDN_PREFIX;
    const proxied = await proxyMaptiler(req, 'https://cdn.maptiler.com', prefix);
    sendBuffer(res, proxied.status, proxied.body, proxied.headers);
    return;
  }

  if (url.pathname === WAYSTONE_SHAPES_VIEW_SHAPE_PATH || url.pathname === WAYSTONE_SHAPES_VIEW_BROWSE_PATH) {
    const src = url.searchParams.get('src')?.trim();
    if (!src) {
      res.statusCode = 302;
      res.setHeader('Location', '/');
      res.end();
      return;
    }
    serveShapeHtml(res, src);
    return;
  }

  const pathname = normalizeShapesCdnPathname(url.pathname);


  const prefersHtml = prefersHtmlResponse(req.headers.accept ?? null, pathname);
  const rewritePlan = resolveShapesCdnMiddlewareRewrite({ pathname, routes, prefersHtml });

  if (rewritePlan?.kind === 'redirect') {
    res.statusCode = 302;
    res.setHeader('Location', rewritePlan.targetPath);
    res.end();
    return;
  }

  if (rewritePlan?.kind === 'view') {
    serveShapeHtml(res, rewritePlan.canonicalShapePath);
    return;
  }

  if (rewritePlan?.kind === 'json') {
    serveShapeJson(req, res, rewritePlan.canonicalShapePath);
    return;
  }

  if (rewritePlan?.kind === 'path') {
    const filePath = resolveDistFile(rewritePlan.targetPath);
    if (filePath) {
      sendFile(req, res, filePath);
      return;
    }
  }

  const indexTarget = resolveShapesCdnIndexPath(pathname);
  if (indexTarget && indexTarget !== pathname) {
    const filePath = resolveDistFile(indexTarget);
    if (filePath) {
      sendFile(req, res, filePath);
      return;
    }
  }

  const filePath = resolveDistFile(url.pathname);
  if (!filePath) {
    sendText(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
    return;
  }
  sendFile(req, res, filePath);
}

Promise.resolve()
  .then(() => requireLocalViewMaptilerKey(path.join(distRoot, '_view'), resolveMaptilerKey()))
  .then(() => ensureLocalPublishCache())
  .then(() => ensureLocalViewShell())
  .then(() => http
  .createServer((req, res) => {
    handleRequest(req, res).catch((error: unknown) => {
      console.error(`${logPrefix} request failed`, error);
      if (!res.headersSent) {
        sendText(res, 500, 'Internal server error', { 'Content-Type': 'text/plain; charset=utf-8' });
      }
    });
  })
  .listen(port, () => {
    console.log(`${logPrefix} serving ${distRoot} on http://localhost:${port}`);
  }))
  .catch((error: unknown) => {
    console.error(`${logPrefix} startup failed`, error);
    process.exit(1);
    console.log(`${logPrefix} edge routing enabled (no vercel dev)`);
  });
