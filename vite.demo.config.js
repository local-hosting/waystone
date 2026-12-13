import { defineConfig, loadEnv } from 'vite';
import { createReadStream, existsSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { ensureWaystoneSelfLink } from './scripts/link-self-for-dev.mjs';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const MAPLIBRE_DIST_PATH = '/node_modules/maplibre-gl/dist';
const maplibreDist = resolve(repoRoot, `.${MAPLIBRE_DIST_PATH}`);
ensureWaystoneSelfLink();

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, repoRoot, '');
  const maptilerKey =
    env.MAPTILER_KEY ||
    env.WAYSTONE_MAPTILER_KEY ||
    env.VITE_MAPTILER_KEY ||
    '';
  const mapboxToken =
    env.MAPBOX_TOKEN ||
    env.MAPBOX_ACCESS_TOKEN ||
    env.WAYSTONE_MAPBOX_KEY ||
    env.VITE_MAPBOX_TOKEN ||
    '';

  return {
    root: resolve(repoRoot, 'demo'),
    base: process.env.WAYSTONE_DEMO_BASE || '/',
    build: {
      outDir: resolve(repoRoot, 'demo-dist'),
      emptyOutDir: true,
    },
    plugins: [{
      name: 'waystone-demo-env',
      configureServer(server) {
        // The demo root is demo/, so /node_modules is not served; hand MapLibre its worker files from the repo install.
        server.middlewares.use(MAPLIBRE_DIST_PATH, (request, response, next) => {
          const name = (request.url ?? '').split('?')[0].replace(/^\/+/, '');
          const file = resolve(maplibreDist, name);
          if (!/^[\w.-]+\.mjs$/.test(name) || !existsSync(file)) return next();
          response.setHeader('Content-Type', 'text/javascript');
          createReadStream(file).pipe(response);
        });
        server.middlewares.use('/__waystone-env', (_request, response) => {
          const runtimeEnv = loadEnv(mode, repoRoot, '');
          const maptilerKey =
            runtimeEnv.MAPTILER_KEY ||
            runtimeEnv.WAYSTONE_MAPTILER_KEY ||
            runtimeEnv.VITE_MAPTILER_KEY ||
            '';
          const mapboxToken =
            runtimeEnv.MAPBOX_TOKEN ||
            runtimeEnv.MAPBOX_ACCESS_TOKEN ||
            runtimeEnv.WAYSTONE_MAPBOX_KEY ||
            runtimeEnv.VITE_MAPBOX_TOKEN ||
            '';
          const readKey = (...names) => names.map((name) => runtimeEnv[name]).find((value) => value?.trim()) || '';
          response.setHeader('Content-Type', 'application/json');
          response.setHeader('Cache-Control', 'no-store');
          response.end(JSON.stringify({
            maptilerKey,
            mapboxToken,
            stadiaKey: readKey('STADIA_API_KEY', 'STADIA_KEY', 'WAYSTONE_STADIA_KEY'),
            hereKey: readKey('HERE_API_KEY', 'WAYSTONE_HERE_API_KEY'),
            tomtomKey: readKey('TOMTOM_API_KEY', 'TOMTOM_KEY', 'WAYSTONE_TOMTOM_KEY'),
            azureKey: readKey('AZURE_MAPS_KEY', 'AZURE_MAPS_API_KEY', 'AZURE_SUBSCRIPTION_KEY', 'WAYSTONE_AZURE_MAPS_KEY'),
            esriKey: readKey('ESRI_API_KEY', 'WAYSTONE_ESRI_API_KEY'),
            protomapsKey: readKey('PROTOMAPS_KEY', 'WAYSTONE_PROTOMAPS_KEY'),
            protomapsPmtilesUrl: readKey('PROTOMAPS_PMTILES_URL', 'WAYSTONE_PROTOMAPS_PMTILES_URL'),
          }));
        });
        server.middlewares.use('/__geo/maptiler-api/', async (request, response) => {
          const requestUrl = request.url ?? '';
          const remainder = requestUrl.startsWith('/__geo/maptiler-api/')
            ? requestUrl.slice('/__geo/maptiler-api/'.length)
            : requestUrl.replace(/^\/+/, '');
          const upstream = `https://api.maptiler.com/${remainder}`;
          try {
            const result = await fetch(upstream);
            response.statusCode = result.status;
            const contentType = result.headers.get('content-type');
            if (contentType) response.setHeader('Content-Type', contentType);
            response.setHeader('Cache-Control', 'no-store');
            response.end(Buffer.from(await result.arrayBuffer()));
          } catch (error) {
            response.statusCode = 502;
            response.setHeader('Content-Type', 'application/json');
            response.end(JSON.stringify({
              error: error instanceof Error ? error.message : 'MapTiler proxy failed',
            }));
          }
        });

        server.middlewares.use('/__geo/maptiler-cdn/', async (request, response) => {
          const requestUrl = request.url ?? '';
          const remainder = requestUrl.startsWith('/__geo/maptiler-cdn/')
            ? requestUrl.slice('/__geo/maptiler-cdn/'.length)
            : requestUrl.replace(/^\/+/, '');
          const upstream = `https://cdn.maptiler.com/${remainder}`;
          try {
            const result = await fetch(upstream);
            response.statusCode = result.status;
            const contentType = result.headers.get('content-type');
            if (contentType) response.setHeader('Content-Type', contentType);
            response.setHeader('Cache-Control', 'no-store');
            response.end(Buffer.from(await result.arrayBuffer()));
          } catch (error) {
            response.statusCode = 502;
            response.setHeader('Content-Type', 'application/json');
            response.end(JSON.stringify({
              error: error instanceof Error ? error.message : 'MapTiler CDN proxy failed',
            }));
          }
        });

      },
    }],
    resolve: {
      alias: {
        'maplibre-gl/dist/maplibre-gl.css': resolve(
          repoRoot,
          'node_modules/maplibre-gl/dist/maplibre-gl.css'
        ),
      },
      preserveSymlinks: false,
    },
    optimizeDeps: {
      include: ['@maptiler/sdk', 'events'],
      exclude: ['maplibre-gl', '@protomaps/basemaps', 'pmtiles'],
    },
    server: {
      port: 3001,
      open: env.WAYSTONE_DEV_OPEN || '/index.html',
      host: true,
      fs: { allow: [repoRoot] },
    },
    define: {
      'import.meta.env.MAPTILER_KEY': JSON.stringify(maptilerKey),
      'import.meta.env.MAPBOX_TOKEN': JSON.stringify(mapboxToken),
    },
  };
});
