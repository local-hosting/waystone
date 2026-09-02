/**
 * One-shot Globe build — us-geo-index compile then CDN export.
 */

import { runCompile } from '../../src/pipeline/run.js';
import { printSectionBox } from '../../src/pipeline/section-box.js';
import { runShapesCdn, type RunShapesCdnOptions } from './export-globe.js';

const US_GEO_INDEX_TARGET = 'us-geo-index';

export type RunGlobeBuildOptions = RunShapesCdnOptions;

export async function runGlobeBuild(options: RunGlobeBuildOptions = {}): Promise<void> {
  printSectionBox('Globe build', 'us-geo-index compile → Globe CDN export');
  await runCompile([US_GEO_INDEX_TARGET]);
  await runShapesCdn({ ...options, skipCrosswalkEnsure: true });
}
