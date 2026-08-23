/**
 * Serve pipeline Globe CDN build from the geokit demo dev server (same origin).
 */
import { existsSync, readFileSync, statSync } from 'fs';
import { join, normalize, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

export const DEFAULT_LOCAL_CDN_BUILD = resolve(__dirname, '../../dist');

const LOCAL_DMA_INDEX = join('markets', 'dma', 'regions', 'index.json');

const MIME = {
  '.json': 'application/json; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function localDmaIndexPath(buildRoot) {
  return join(buildRoot, LOCAL_DMA_INDEX);
}

export function hasLocalShapesCdnMarkets(buildRoot = DEFAULT_LOCAL_CDN_BUILD) {
  return existsSync(localDmaIndexPath(buildRoot));
}

function shouldServeShapesCdnPath(pathname) {
  if (!pathname || pathname === '/') return false;
  if (
    pathname.startsWith('/maps') ||
    pathname.startsWith('/cdn') ||
    pathname.startsWith('/@') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/node_modules') ||
    pathname.startsWith('/src')
  ) {
    return false;
  }
  return (
    pathname.startsWith('/markets/') ||
    pathname.startsWith('/cell/') ||
    pathname.startsWith('/us/') ||
    pathname.startsWith('/_edge/') ||
    pathname.startsWith('/_view/') ||
    pathname === '/index.json' ||
    pathname === '/aliases.json'
  );
}

function contentType(filePath) {
  const dot = filePath.lastIndexOf('.');
  const ext = dot >= 0 ? filePath.slice(dot) : '';
  if (MIME[ext]) return MIME[ext];
  // Pipeline writes extensionless GeoJSON shards (e.g. /us/place/ny/accord).
  if (!ext) return 'application/json; charset=utf-8';
  return 'application/octet-stream';
}

const FW_SHAPES_PUBLISH_ROOT_ENV_KEYS = [
  'FW_SHAPES_PUBLISH_ROOT',
  'SHAPES_PUBLISH_ROOT',
  'LOCAL_FW_SHAPES_PUBLISH',
  'LOCAL_GLOBE_CDN_BUILD',
  'GEOKIT_LOCAL_CDN_BUILD',
];

function firstEnvValue(env, keys) {
  for (const key of keys) {
    const value = env[key]?.trim();
    if (value) return value;
  }
  return undefined;
}

export function resolveLocalShapesCdnBuildRoot(env = process.env) {
  const fromEnv = firstEnvValue(env, FW_SHAPES_PUBLISH_ROOT_ENV_KEYS);
  return fromEnv ? resolve(fromEnv) : DEFAULT_LOCAL_CDN_BUILD;
}

export function demoLocalShapesCdnPlugin(options = {}) {
  const buildRoot = resolveLocalShapesCdnBuildRoot(options.env);
  const active = hasLocalShapesCdnMarkets(buildRoot);

  return {
    name: 'fieldwise-shapes-demo-local-cdn',
    configureServer(server) {
      if (!active) {
        console.warn(
          '[fieldwise-shapes demo] local Globe CDN inactive — run: cd services/fieldwise-shapes && yarn export:markets'
        );
        console.warn(`[fieldwise-shapes demo] expected ${localDmaIndexPath(buildRoot)}`);
        return;
      }

      console.log(`[fieldwise-shapes demo] serving local Globe CDN from ${buildRoot}`);

      server.middlewares.use((req, res, next) => {
        const pathname = new URL(req.url || '/', 'http://localhost').pathname;
        if (!shouldServeShapesCdnPath(pathname)) {
          next();
          return;
        }

        const relative = pathname.replace(/^\//, '');
        const filePath = join(buildRoot, relative);
        const normalizedRoot = normalize(buildRoot);
        const normalizedFile = normalize(filePath);
        if (!normalizedFile.startsWith(normalizedRoot)) {
          next();
          return;
        }

        if (!existsSync(filePath) || !statSync(filePath).isFile()) {
          next();
          return;
        }

        res.statusCode = 200;
        res.setHeader('Content-Type', contentType(filePath));
        res.setHeader('Cache-Control', 'no-store');
        res.end(readFileSync(filePath));
      });
    },
  };
}
