/**
 * One-shot Globe build — us-crosswalk compile then CDN export.
 */

import { runCompile } from '../../src/pipeline/run.js';
import { printSectionBox } from '../../src/pipeline/section-box.js';
import { runShapesCdn, type RunShapesCdnOptions } from './export-globe.js';

const US_H3_INDEX_TARGET = 'us-crosswalk';

export type RunGlobeBuildOptions = RunShapesCdnOptions;

export async function runGlobeBuild(options: RunGlobeBuildOptions = {}): Promise<void> {
  printSectionBox('Globe build', 'us-crosswalk compile → Globe CDN export');
  await runCompile([US_H3_INDEX_TARGET]);
  await runShapesCdn({ ...options, skipCrosswalkEnsure: true });
}
