/**
 * Build the standalone demo, serve it as a static site, and exercise the
 * provider, route, chat, and street-descent flows used on GitHub Pages.
 */
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../../..');
const DIST = path.join(REPO_ROOT, 'demo-dist');
const PORT = 4177;
const BASE_PATH = normalizeBase(process.env.WAYSTONE_DEMO_BASE || '/');
const ORIGIN = `http://127.0.0.1:${PORT}`;

const MIME: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
};

function normalizeBase(value: string): string {
  const trimmed = value.trim() || '/';
  const withSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withSlash.endsWith('/') ? withSlash : `${withSlash}/`;
}

function buildDemo(): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn('yarn', ['build:demo'], {
      cwd: REPO_ROOT,
      stdio: 'inherit',
      env: process.env,
    });
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`demo build failed with code ${code ?? 'unknown'}`));
    });
  });
}

function contentType(file: string): string {
  return MIME[path.extname(file)] ?? 'application/octet-stream';
}

function startStaticServer(): Promise<Server> {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', ORIGIN);
    let pathname = decodeURIComponent(url.pathname);
    if (BASE_PATH !== '/' && pathname.startsWith(BASE_PATH.slice(0, -1))) {
      pathname = pathname.slice(BASE_PATH.length - 1) || '/';
    }
    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const file = path.join(DIST, relative);
    if (!file.startsWith(DIST) || !existsSync(file) || !statSync(file).isFile()) {
      response.statusCode = 404;
      response.end('Not found');
      return;
    }
    response.setHeader('Content-Type', contentType(file));
    createReadStream(file).pipe(response);
  });
  return new Promise((resolve, reject) => {
    server.listen(PORT, '127.0.0.1', () => resolve(server));
    server.on('error', reject);
  });
}

async function waitForMap(page: Page): Promise<void> {
  await page.waitForSelector('#ws-map-workspace-map canvas', { timeout: 30_000 });
  await page.waitForFunction(() => {
    const lat = document.getElementById('ws-map-lat');
    return lat instanceof HTMLInputElement && lat.value.trim().length > 0;
  }, undefined, { timeout: 30_000 });
}

async function exerciseDemo(page: Page): Promise<void> {
  const response = await page.goto(`${ORIGIN}${BASE_PATH}`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  if (!response || !response.ok()) {
    throw new Error(`demo page HTTP ${response?.status() ?? 'no response'}`);
  }
  await waitForMap(page);
  const worker = await page.request.get(`${ORIGIN}${BASE_PATH}assets/maplibre-gl-worker.mjs`);
  if (!worker.ok()) {
    throw new Error(`MapLibre worker HTTP ${worker.status()} at ${BASE_PATH}assets/maplibre-gl-worker.mjs`);
  }

  await page.locator('[data-provider="carto"]').click();
  await page.waitForFunction(() => new URL(location.href).searchParams.get('provider') === 'carto');
  await page.locator('[data-provider="osm"]').click();
  await page.waitForFunction(() => new URL(location.href).searchParams.get('provider') === 'osm');
  await page.locator('[data-provider="overture"]').click();
  await page.waitForFunction(() => new URL(location.href).searchParams.get('provider') === 'overture');
  await page.locator('[data-provider="open-maps"]').click();
  await page.waitForFunction(() => {
    const provider = new URL(location.href).searchParams.get('provider');
    return provider === 'open-maps' || provider === null;
  });

  await page.locator('#ws-replay-routes').selectOption({ label: 'Seattle → Portland' });
  await page.waitForFunction(() => {
    const status = document.getElementById('ws-replay-status')?.textContent ?? '';
    return status.startsWith('Playing');
  }, undefined, { timeout: 30_000 });
  await page.locator('#ws-replay-stop').click();

  await page.locator('#ws-chat-input').fill('move to New York');
  await page.locator('#ws-chat-form button[type="submit"]').click();
  await page.waitForFunction(() => {
    const messages = [...document.querySelectorAll('.ws-chat-message')].map((node) => node.textContent ?? '');
    const lat = document.getElementById('ws-map-lat');
    return messages.some((text) => text.includes('move to New York'))
      && lat instanceof HTMLInputElement
      && Math.abs(Number(lat.value) - 40.71) < 0.2;
  }, undefined, { timeout: 20_000 });

  await page.locator('#ws-replay-routes').selectOption({ label: 'San Francisco street dip' });
  await page.waitForFunction(() => {
    const pitch = document.getElementById('ws-map-pitch');
    const lat = document.getElementById('ws-map-lat');
    return pitch instanceof HTMLInputElement
      && Number(pitch.value) >= 60
      && lat instanceof HTMLInputElement
      && Math.abs(Number(lat.value) - 37.78) < 0.2;
  }, undefined, { timeout: 20_000 });
}

async function main(): Promise<void> {
  await buildDemo();
  if (!existsSync(path.join(DIST, 'index.html'))) {
    throw new Error('demo build did not write demo-dist/index.html');
  }
  const server = await startStaticServer();
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await exerciseDemo(page);
    if (errors.length > 0) throw new Error(errors.join('\n'));
    process.stdout.write('Standalone demo passed provider, route, chat, and street descent checks.\n');
  } finally {
    await browser.close();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
