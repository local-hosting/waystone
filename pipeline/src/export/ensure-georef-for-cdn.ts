/**
 * Ensure us-geo-index crosswalk + derive artifacts exist before Globe CDN export.
 */

import * as fs from 'fs';
import * as path from 'path';
import { GEOREF_BUILD } from '../repo-paths.js';
import { resolveCountiesPathForBuild } from '../georef/paths.js';
import { runCompileStepForTargets } from '../pipeline/run.js';
import { printSectionBox } from '../pipeline/section-box.js';

const GEO_INDEX_TARGET = 'geo-index';
const GEOREF_TARGET = 'us-geo-index';

const REQUIRED_GEOREF_ARTIFACTS = [
  'crosswalks/meta.json',
  'crosswalks/county-to-dma.json',
  'crosswalks/dma-region.json',
  'shapes/counties/all.json',
] as const;

function fileMtimeMs(filePath: string): number {
  try {
    return fs.statSync(filePath).mtimeMs;
  } catch {
    return 0;
  }
}

export function georefNeedsCompileForCdn(georefBuild: string = GEOREF_BUILD): boolean {
  for (const rel of REQUIRED_GEOREF_ARTIFACTS) {
    if (!fs.existsSync(path.join(georefBuild, rel))) {
      return true;
    }
  }

  const countySource = resolveCountiesPathForBuild();
  if (!fs.existsSync(countySource)) {
    return true;
  }

  const crosswalkMeta = path.join(georefBuild, 'crosswalks/meta.json');
  return fileMtimeMs(countySource) > fileMtimeMs(crosswalkMeta);
}

export type EnsureGeorefForCdnOptions = {
  georefBuild?: string;
  force?: boolean;
};

export async function ensureGeorefForCdn(
  options: EnsureGeorefForCdnOptions = {}
): Promise<{ ran: boolean }> {
  const georefBuild = options.georefBuild ?? GEOREF_BUILD;
  if (!options.force && !georefNeedsCompileForCdn(georefBuild)) {
    return { ran: false };
  }

  printSectionBox('Georef compile', 'geo-index + us-geo-index for Globe CDN export');
  await runCompileStepForTargets('crosswalk', [GEO_INDEX_TARGET]);
  await runCompileStepForTargets('derive', [GEO_INDEX_TARGET]);
  await runCompileStepForTargets('crosswalk', [GEOREF_TARGET]);
  await runCompileStepForTargets('derive', [GEOREF_TARGET]);
  return { ran: true };
}
