import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const tile = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

const providers = [
  { name: 'protomaps', className: 'ProtomapsUIProvider' },
  { name: 'mapbox', className: 'MapboxUIProvider' },
  { name: 'maptiler', className: 'MapTilerUIProvider' },
];

async function testOfflineProvider(provider) {
  const bundle = await build({
    entryPoints: ['src/ui/storage/map-offline-tile-cache.ts'],
    alias: {
      '@local-hosting/waystone/core/contract/offline': resolve('src/core/contract/offline.ts'),
    },
    bundle: true,
    format: 'esm',
    write: false,
    platform: 'browser',
  });
  const providerBundle = await build({
    entryPoints: [`src/ui/providers/${provider.name}-provider.ts`],
    bundle: true,
    format: 'esm',
    write: false,
    platform: 'browser',
    loader: { '.css': 'empty' },
  });
  const maplibreWorker = await readFile('node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs');
  const maplibreShared = await readFile('node_modules/maplibre-gl/dist/maplibre-gl-shared.mjs');
  const html = `<!doctype html><style>body{margin:0}#map{width:256px;height:256px}.mapboxgl-canary{background-color:salmon}</style>
    <div id="map"></div><script type="module">
    import { MapOfflineTileCache } from '/cache.js';
    import { ${provider.className} } from '/provider.js';
    window.setup = async () => {
      await navigator.serviceWorker.register('/sw.js', { type: 'module' });
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
      }
    };
    window.prefetch = () => MapOfflineTileCache.getInstance().prefetch(
      { mapId: 'offline-test', bounds: { south: -10, west: -10, north: 10, east: 10 },
        zoomRange: { minZoom: 0, maxZoom: 0 } },
      { urlTemplate: location.origin + '/tiles/{z}/{x}/{y}.png' }
    );
    window.renderMap = async () => {
      const provider = new ${provider.className}();
      const styleUrl = location.origin + '/style.json';
      await provider.initialize({ styleUrl, apiKey: 'offline-test', accessToken: 'offline-test' });
      if (provider.getName() === 'maptiler') {
        provider.getSDK().setWorkerUrl(location.origin + '/maplibre-gl-worker.mjs');
      }
      const map = await provider.createMap(document.getElementById('map'), {
        lat: 0, lng: 0, zoom: 0, style: styleUrl, extra: { zoom: 0 }
      });
      return new Promise((resolve, reject) => {
        let tileLoaded = false;
        map.on('sourcedata', event => { if (event.tile?.state === 'loaded') tileLoaded = true; });
        map.on('error', event => reject(event.error));
        map.on('idle', () => resolve(tileLoaded));
      });
    };
    </script>`;
  const worker = `import { MapOfflineTileCache } from '/cache.js';
    self.addEventListener('install', event => event.waitUntil(
      caches.open('test-app').then(cache => cache.addAll([
        '/', '/cache.js', '/provider.js', '/style.json', '/maplibre-gl-worker.mjs', '/maplibre-gl-shared.mjs'
      ]))
    ));
    self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
    self.addEventListener('fetch', event => {
      const url = new URL(event.request.url);
      if (url.pathname.startsWith('/tiles/')) {
        event.respondWith(MapOfflineTileCache.getInstance().fetchTile(event.request));
      } else {
        event.respondWith(caches.match(event.request).then(hit => hit || fetch(event.request)));
      }
    });`;
  let tileRequests = 0;
  const server = createServer((request, response) => {
    if (request.url === '/') {
      response.writeHead(200, { 'content-type': 'text/html' }).end(html);
    } else if (request.url === '/sw.js') {
      response.writeHead(200, { 'content-type': 'text/javascript' }).end(worker);
    } else if (request.url === '/cache.js' || request.url === '/provider.js') {
      const body = request.url === '/cache.js' ? bundle.outputFiles[0].contents : providerBundle.outputFiles[0].contents;
      response.writeHead(200, { 'content-type': 'text/javascript' }).end(body);
    } else if (request.url === '/maplibre-gl-worker.mjs' || request.url === '/maplibre-gl-shared.mjs') {
      const body = request.url === '/maplibre-gl-worker.mjs' ? maplibreWorker : maplibreShared;
      response.writeHead(200, { 'content-type': 'text/javascript' }).end(body);
    } else if (request.url === '/style.json') {
      response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({
        version: 8,
        sources: { tiles: {
          type: 'raster',
          tiles: [`http://127.0.0.1:${server.address().port}/tiles/{z}/{x}/{y}.png`],
          tileSize: 256,
          maxzoom: 0,
        } },
        layers: [{ id: 'tiles', type: 'raster', source: 'tiles' }],
      }));
    } else if (request.url === '/tiles/0/0/0.png') {
      tileRequests += 1;
      response.writeHead(200, { 'content-type': 'image/png' }).end(tile);
    } else {
      response.writeHead(404).end();
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  let browser;
  try {
    browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
    const context = await browser.newContext();
    await context.route('**/*', (route) => {
      if (new URL(route.request().url()).hostname === '127.0.0.1') return route.continue();
      return route.abort();
    });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => typeof window.setup === 'function');
    await page.evaluate(() => window.setup());
    const coverage = await page.evaluate(() => window.prefetch());
    assert.equal(coverage.tilesCached, 1);
    assert.equal(tileRequests, 1);
    await context.setOffline(true);
    await page.reload();
    await page.waitForFunction(() => typeof window.renderMap === 'function');
    assert.equal(await page.evaluate(() => window.renderMap()), true);
    assert.equal(tileRequests, 1);
  } finally {
    await browser?.close();
    server.close();
    await once(server, 'close');
  }
}

for (const provider of providers) {
  test(`${provider.name} renders prefetched tiles after an offline reload`, { timeout: 60000 },
    () => testOfflineProvider(provider));
}
