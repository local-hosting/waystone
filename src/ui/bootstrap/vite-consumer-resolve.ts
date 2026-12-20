import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Alias, Plugin } from 'vite';

const MAPLIBRE_WORKER_FILES = ['maplibre-gl-worker.mjs', 'maplibre-gl-shared.mjs'] as const;

function firstExistingPath(paths: string[]): string | null {
  for (const path of paths) {
    if (existsSync(path)) return path;
  }
  return null;
}

function nestedPackageRoot(waystonePackageRoot: string, ...segments: string[]): string | null {
  return firstExistingPath([
    resolve(waystonePackageRoot, 'node_modules', ...segments),
    resolve(waystonePackageRoot, '..', ...segments),
  ]);
}

/**
 * Resolve map SDK paths nested under waystone without adding maplibre / mapbox / maptiler as app deps.
 * MapTiler SDK expects a default export; the production UMD build does not provide one under native ESM.
 */
export function waystoneConsumerViteResolveAliases(waystonePackageRoot: string): Alias[] {
  const aliases: Alias[] = [];

  const maplibrePkg = nestedPackageRoot(waystonePackageRoot, 'maplibre-gl');
  if (maplibrePkg) {
    const maplibreDev = firstExistingPath([
      resolve(maplibrePkg, 'dist/maplibre-gl-dev.mjs'),
      resolve(maplibrePkg, 'dist/maplibre-gl-dev.js'),
      resolve(maplibrePkg, 'dist/maplibre-gl.mjs'),
    ]);
    const maplibreCss = resolve(maplibrePkg, 'dist/maplibre-gl.css');
    if (existsSync(maplibreCss)) {
      aliases.push({
        find: /^maplibre-gl\/dist\/maplibre-gl\.css$/,
        replacement: maplibreCss,
      });
    }
    if (maplibreDev) {
      aliases.push({ find: /^maplibre-gl$/, replacement: maplibreDev });
    }
  }

  const mapboxPkg = nestedPackageRoot(waystonePackageRoot, 'mapbox-gl');
  if (mapboxPkg) {
    const mapboxJs = resolve(mapboxPkg, 'dist/mapbox-gl.js');
    const mapboxCss = resolve(mapboxPkg, 'dist/mapbox-gl.css');
    if (existsSync(mapboxJs)) {
      aliases.push({ find: /^mapbox-gl$/, replacement: mapboxJs });
    }
    if (existsSync(mapboxCss)) {
      aliases.push({
        find: /^mapbox-gl\/dist\/mapbox-gl\.css$/,
        replacement: mapboxCss,
      });
    }
  }

  const maptilerPkg = nestedPackageRoot(waystonePackageRoot, '@maptiler', 'sdk');
  if (maptilerPkg) {
    const maptilerJs = resolve(maptilerPkg, 'dist/maptiler-sdk.mjs');
    const maptilerCss = resolve(maptilerPkg, 'dist/maptiler-sdk.css');
    if (existsSync(maptilerJs)) {
      aliases.push({ find: /^@maptiler\/sdk$/, replacement: maptilerJs });
    }
    if (existsSync(maptilerCss)) {
      aliases.push({
        find: /^@maptiler\/sdk\/dist\/maptiler-sdk\.css$/,
        replacement: maptilerCss,
      });
    }
  }

  return aliases;
}

const OPTIMIZE_DEPS_ALIAS_KEYS: Record<string, string> = {
  '^maplibre-gl$': 'maplibre-gl',
  '^maplibre-gl\\/dist\\/maplibre-gl\\.css$': 'maplibre-gl/dist/maplibre-gl.css',
  '^mapbox-gl$': 'mapbox-gl',
  '^mapbox-gl\\/dist\\/mapbox-gl\\.css$': 'mapbox-gl/dist/mapbox-gl.css',
  '^@maptiler\\/sdk$': '@maptiler/sdk',
  '^@maptiler\\/sdk\\/dist\\/maptiler-sdk\\.css$': '@maptiler/sdk/dist/maptiler-sdk.css',
};

/** esbuild alias map for optimizeDeps (same paths as {@link waystoneConsumerViteResolveAliases}). */
export function waystoneConsumerOptimizeDepsEsbuildAliases(
  waystonePackageRoot: string,
): Record<string, string> {
  const aliases = waystoneConsumerViteResolveAliases(waystonePackageRoot);
  const out: Record<string, string> = {};
  for (const entry of aliases) {
    if (typeof entry.find === 'string') {
      out[entry.find] = entry.replacement;
      continue;
    }
    if (!(entry.find instanceof RegExp)) continue;
    const key = OPTIMIZE_DEPS_ALIAS_KEYS[entry.find.source];
    if (key) out[key] = entry.replacement;
  }
  return out;
}

function replacementForFind(aliases: Alias[], id: string): string | null {
  for (const entry of aliases) {
    if (entry.find instanceof RegExp) {
      if (entry.find.test(id)) return entry.replacement;
      continue;
    }
    if (entry.find === id) return entry.replacement;
  }
  return null;
}

/** Pre-resolve nested map SDK ids (Vite alias alone can miss optimizeDeps edge cases). */
export function waystoneConsumerViteResolvePlugin(waystonePackageRoot: string): Plugin {
  const aliases = waystoneConsumerViteResolveAliases(waystonePackageRoot);
  const workerPlugin = waystoneMapLibreWorkerPlugin(waystonePackageRoot);
  return {
    name: 'waystone-map-sdk-resolve',
    enforce: 'pre',
    resolveId(source) {
      return replacementForFind(aliases, source) ?? null;
    },
    configureServer: workerPlugin.configureServer,
    generateBundle: workerPlugin.generateBundle,
  };
}

function maplibreDistFile(waystonePackageRoot: string, fileName: string): string | null {
  const packageRoot = nestedPackageRoot(waystonePackageRoot, 'maplibre-gl');
  if (!packageRoot) return null;
  const file = resolve(packageRoot, 'dist', fileName);
  return existsSync(file) ? file : null;
}

/** Emit MapLibre worker files as app assets so hosts never serve `/node_modules`. */
export function waystoneMapLibreWorkerPlugin(waystonePackageRoot: string): Plugin {
  return {
    name: 'waystone-maplibre-worker',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = (request.url ?? '').split('?')[0] ?? '';
        const fileName = MAPLIBRE_WORKER_FILES.find((name) => pathname.endsWith(`/assets/${name}`));
        if (!fileName) return next();
        const file = maplibreDistFile(waystonePackageRoot, fileName);
        if (!file) return next();
        response.setHeader('Content-Type', 'text/javascript');
        response.end(readFileSync(file));
      });
    },
    generateBundle() {
      for (const fileName of MAPLIBRE_WORKER_FILES) {
        const file = maplibreDistFile(waystonePackageRoot, fileName);
        if (!file) {
          throw new Error(`MapLibre worker asset missing: ${fileName}`);
        }
        this.emitFile({
          type: 'asset',
          fileName: `assets/${fileName}`,
          source: readFileSync(file),
        });
      }
    },
  };
}
