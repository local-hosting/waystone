/**
 * Browser bundle for the globe shape viewer — shared by dist export and `yarn dev` watch.
 */
import { createConsumerPortalResolve } from 'foothold/vite';
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { geokitInstallRoot } from '../../src/lib/geokit-install-paths.js';
import { GEO_PIPELINE_ROOT } from '../../src/repo-paths.js';
import { ensureDir } from '../../src/fs/io.js';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const shapesRoot = path.resolve(GEO_PIPELINE_ROOT, '..');

const VIEW_MAP_EXTERNALS = [
  '@maptiler/sdk',
  'maplibre-gl',
  'mapbox-gl',
  '@protomaps/basemaps',
] as const;

const { esbuildPlugin } = createConsumerPortalResolve(shapesRoot, {
  scopePattern: /^@local-hosting\/geokit/,
  name: 'shapes-geokit-exports',
});

function shapeViewerEntry(): string {
  return path.join(moduleDir, 'shape-viewer.entry.ts');
}

/** Published geokit ships `src/ui/dist` only; sibling/portal installs may have sources. */
function resolvePolygonRegisterEntry(): string {
  const root = geokitInstallRoot();
  const candidates = [
    path.join(root, 'src/ui/src/components/elements/polygon.ts'),
    path.join(root, 'src/ui/dist/esm/components/elements/polygon.js'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(
    `Missing geokit polygon register under ${root} (tried src + dist). Run yarn install.`,
  );
}

function shapeViewerEsbuildOptions(outFile: string): esbuild.BuildOptions {
  const polygonEntry = resolvePolygonRegisterEntry();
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
    alias: {
      '@globe/polygon/register': polygonEntry,
    },
    plugins: [esbuildPlugin],
  };
}

export function resolveShapeViewerBundlePath(destRoot: string): string {
  return path.join(destRoot, '_view', 'shape.js');
}

/** One-shot esbuild of `shape-viewer.entry.ts` (dist export and dev cold start). */
export async function buildShapeViewerBundle(outFile: string): Promise<void> {
  ensureDir(path.dirname(outFile));
  await esbuild.build({
    ...shapeViewerEsbuildOptions(outFile),
    logLevel: 'silent',
    sourcemap: false,
  });
}

/** Watch viewer sources and rewrite `outFile` on change (`yarn dev`). */
export async function watchShapeViewerBundle(
  outFile: string,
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