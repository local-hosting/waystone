/**
 * Rebundle `/_view/shape.js` only — no full `yarn dist`.
 */
import { resolveShapesCdnRootWithLegacyFallback } from '../../app/cdn-root.mjs';
import {
  buildShapeViewerBundle,
  resolveShapeViewerBundlePath,
} from '../core/view/shape-viewer-bundle.ts';

const destRoot = resolveShapesCdnRootWithLegacyFallback();
const outFile = resolveShapeViewerBundlePath(destRoot);
await buildShapeViewerBundle(outFile);
console.log(`[build:view] wrote ${outFile}`);
