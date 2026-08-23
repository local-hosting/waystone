/**
 * One-shot Globe build — us-geo-index compile then CDN export.
 */

import { runCompile } from '../pipeline/run.js';
import { printSectionBox } from '../pipeline/section-box.js';
import { runShapesCdn, type RunShapesCdnOptions } from './export-globe.js';

const GEOREF_TARGET = 'us-geo-index';

export type RunGlobeBuildOptions = RunShapesCdnOptions;

export async function runGlobeBuild(options: RunGlobeBuildOptions = {}): Promise<void> {
  printSectionBox('Globe build', 'us-geo-index compile → Globe CDN export');
  await runCompile([GEOREF_TARGET]);
  await runShapesCdn({ ...options, skipGeorefEnsure: true });
}
