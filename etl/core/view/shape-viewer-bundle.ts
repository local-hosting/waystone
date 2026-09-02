/**
 * Browser bundle for the globe shape viewer — shared by dist export and `yarn dev` watch.
 */
import * as esbuild from 'esbuild';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import {
  buildGeokitResolveAliases,
  resolveGeokitPackageRoot,
} from '../../src/lib/geokit-package-root.js';
import { ensureDir } from '../../src/fs/io.js';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));

const VIEW_MAP_EXTERNALS = ['@maptiler/sdk', 'maplibre-gl', 'mapbox-gl'] as const;

function geokitUiRoot(): string {
  return resolveGeokitPackageRoot('@doppler-group/geokit/ui');
}

function shapeViewerEntry(): string {
  return path.join(moduleDir, 'shape-viewer.entry.ts');
}

function shapeViewerEsbuildOptions(outFile: string): esbuild.BuildOptions {
  const uiRoot = geokitUiRoot();
  const preferSource = fs.existsSync(path.join(uiRoot, 'src', 'index.ts'));
  const uiSrc = (rel: string) => {
    const sourcePath = path.join(uiRoot, 'src', rel);
    if (fs.existsSync(sourcePath)) return sourcePath;
    const distPath = path.join(uiRoot, 'dist/esm', rel.replace(/\.ts$/, '.js'));
    if (fs.existsSync(distPath)) return distPath;
    return sourcePath;
  };
  const geokitAliases = buildGeokitResolveAliases({
    preferSource,
    extra: {
      '@doppler-group/geokit/core/geojson-loader': uiSrc('geojson-loader/index.ts'),
      '@doppler-group/geokit/ui/dev-proxy/maptiler': uiSrc('dev-proxy/maptiler-dev-proxy.ts'),
      '@doppler-group/geokit/ui/components/elements/map/map': uiSrc('components/elements/map/map.ts'),
      '@globe/polygon/register': uiSrc('components/elements/polygon.ts'),
    },
  });

  return {
    entryPoints: [shapeViewerEntry()],
    outfile: outFile,
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: ['es2022'],
    logLevel: 'info',
    sourcemap: true,
    treeShaking: true,
    external: [...VIEW_MAP_EXTERNALS],
    alias: geokitAliases,
  };
}

export function resolveShapeViewerBundlePath(destRoot: string): string {
  return path.join(destRoot, '_view', 'shape.js');
}

/** One-shot esbuild of `shape-viewer.entry.ts` (dist export and dev cold start). */
export function buildShapeViewerBundle(outFile: string): void {
  ensureDir(path.dirname(outFile));
  esbuild.buildSync({
    ...shapeViewerEsbuildOptions(outFile),
    logLevel: 'silent',
    sourcemap: false,
  });
}

/** Watch viewer sources and rewrite `outFile` on change (`yarn dev`). */
export async function watchShapeViewerBundle(
  outFile: string
): Promise<{ dispose: () => Promise<void> }> {
  ensureDir(path.dirname(outFile));
  const context = await esbuild.context(shapeViewerEsbuildOptions(outFile));
  await context.watch();
  return {
    dispose: async () => {
      await context.dispose();
    },
  };
}
