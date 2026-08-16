/**
 * Copy edge-safe CDN routing modules into apps/cdn for Vercel deploy.
 * Vercel archives only globe-cdn — workspace: deps are not available at install time.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CDN_ROOT } from '../paths.js';

const EDGE_LIB_REL = '_generated/edge';

const EDGE_FILES = [
  'edge-routes.ts',
  'shape-routes.ts',
  'venue-atom-routes.ts',
  'browse-view.ts',
  'shape-view.ts',
  'dma-auth.ts',
  'index.ts',
] as const;

export function syncGlobeCdnEdgeLib(): string {
  const pipelineCdnDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../src/edge');
  const pipelineCdnRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../src');
  const destDir = path.join(CDN_ROOT, EDGE_LIB_REL);

  fs.rmSync(destDir, { recursive: true, force: true });
  fs.mkdirSync(destDir, { recursive: true });

  fs.copyFileSync(
    path.join(pipelineCdnRoot, 'h3-cell-id.ts'),
    path.join(destDir, 'h3-cell-id.ts')
  );

  for (const file of EDGE_FILES) {
    const srcPath = path.join(pipelineCdnDir, file);
    let content = fs.readFileSync(srcPath, 'utf8');
    if (file === 'venue-atom-routes.ts') {
      content = content.replace("from '../h3-cell-id.js'", "from './h3-cell-id.js'");
    }
    if (file === 'index.ts') {
      content = content.replace(
        'for Vercel middleware.',
        'for Vercel middleware.\n * Synced from apps/cdn/src/edge — do not edit by hand.'
      );
    }
    fs.writeFileSync(path.join(destDir, file), content);
  }

  return destDir;
}
