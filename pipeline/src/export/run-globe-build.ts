/**
 * One-shot Globe build — georef-conus compile then CDN export.
 */

import { compileStacks } from '../pipeline/run.js';
import { printSectionBox } from '../pipeline/section-box.js';
import { runGlobeCdn, type RunGlobeCdnOptions } from './export-globe.js';

const GEOREF_STACK = 'georef-conus';

export type RunGlobeBuildOptions = RunGlobeCdnOptions;

export async function runGlobeBuild(options: RunGlobeBuildOptions = {}): Promise<void> {
  printSectionBox('Globe build', 'georef-conus compile → Globe CDN export');
  await compileStacks([GEOREF_STACK]);
  await runGlobeCdn({ ...options, skipGeorefEnsure: true });
}
