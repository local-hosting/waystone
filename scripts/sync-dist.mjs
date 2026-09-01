/**
 * Verify repo dist/publish tree is ready for Vercel CLI archive deploys.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveShapesCdnRoot } from '../src/cdn-root.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publishRoot = resolveShapesCdnRoot();
const expectedPublishRoot = path.join(repoRoot, 'dist', 'publish');

if (!fs.existsSync(path.join(publishRoot, 'index.json'))) {
  console.error('sync:dist missing publish tree — run yarn dist first');
  process.exit(1);
}

if (path.resolve(publishRoot) !== path.resolve(expectedPublishRoot)) {
  console.warn(
    `sync:dist publish root is ${publishRoot} (expected ${expectedPublishRoot}) — deploy will use FW_SHAPES_PUBLISH_ROOT`
  );
}

console.log(`sync:dist OK — publish tree at ${publishRoot}`);
