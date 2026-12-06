/**
 * Live globe dev — watch-rebuild `/_view/shape.js` and restart CDN server on app/edge changes.
 *
 * `yarn stage` serves prebuilt publish output only (production parity).
 */
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveShapesCdnRoot } from '../../app/cdn-root.mjs';
import {
  buildShapeViewerBundle,
  resolveShapeViewerBundlePath,
  watchShapeViewerBundle,
} from '../core/view/shape-viewer-bundle.ts';
import { requireLocalViewMaptilerKey, resolveMaptilerKey, writeShapeViewStyles, writeShapesCdnViewAssets } from '../core/view/write-view-assets.ts';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const destRoot = resolveShapesCdnRoot();
const shapeBundlePath = resolveShapeViewerBundlePath(destRoot);
const watchServeScript = path.join(repoRoot, 'etl/tool/watch-serve-local.mjs');

async function ensurePublishViewShell(): Promise<void> {
  const viewDir = path.join(destRoot, '_view');
  const shapeHtml = path.join(viewDir, 'shape.html');
  const shapeCss = path.join(viewDir, 'shape.css');

  if (!fs.existsSync(shapeCss) && fs.existsSync(shapeHtml)) {
    writeShapeViewStyles(viewDir);
    console.log(`[shapes dev] wrote missing ${shapeCss}`);
  }

  if (fs.existsSync(shapeHtml)) return;

  console.warn(
    `[shapes dev] missing ${shapeHtml} — writing view shell (run yarn dist once for full shape data)`
  );

  let rootManifest: unknown;
  const indexPath = path.join(destRoot, 'index.json');
  if (fs.existsSync(indexPath)) {
    rootManifest = JSON.parse(fs.readFileSync(indexPath, 'utf8')) as unknown;
  }

  await writeShapesCdnViewAssets(destRoot, rootManifest ? { rootManifest } : {});
}

function spawnServe(): ChildProcess {
  return spawn(process.execPath, [watchServeScript], {
    cwd: repoRoot,
    stdio: 'inherit',
    env: {
      ...process.env,
      GLOBE_DEV_MODE: 'live',
    },
  });
}

async function main(): Promise<void> {
  requireLocalViewMaptilerKey(path.join(destRoot, '_view'), resolveMaptilerKey());
  await ensurePublishViewShell();

  console.log(`[shapes dev] building viewer → ${shapeBundlePath}`);
  await buildShapeViewerBundle(shapeBundlePath);

  const watcher = await watchShapeViewerBundle(shapeBundlePath);
  console.log('[shapes dev] watching etl/core/view for viewer changes');

  let serve = spawnServe();

  const shutdown = async (signal: NodeJS.Signals) => {
    serve.kill(signal);
    await watcher.dispose();
    process.exit(0);
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });

  serve.on('exit', (code, signal) => {
    if (signal) return;
    void watcher.dispose().then(() => process.exit(code ?? 0));
  });
}

main().catch((error: unknown) => {
  console.error('[shapes dev] failed', error);
  process.exit(1);
});
