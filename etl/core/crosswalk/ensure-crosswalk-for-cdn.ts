/**
 * Ensure us-geo-index crosswalk + derive artifacts exist before Globe CDN export.
 */

import * as fs from 'fs';
import * as path from 'path';
import { CROSSWALK_BUILD } from '../../src/repo-paths.js';
import { resolveCountiesPathForBuild } from '../../src/crosswalk/paths.js';
import { runCompileStepForTargets } from '../../src/pipeline/run.js';
import { printSectionBox } from '../../src/pipeline/section-box.js';

const GEO_INDEX_TARGET = 'geo-index';
const US_GEO_INDEX_TARGET = 'us-geo-index';

const REQUIRED_CROSSWALK_ARTIFACTS = [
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

export function crosswalkNeedsCompileForCdn(crosswalkBuild: string = CROSSWALK_BUILD): boolean {
  for (const rel of REQUIRED_CROSSWALK_ARTIFACTS) {
    if (!fs.existsSync(path.join(crosswalkBuild, rel))) {
      return true;
    }
  }

  const countySource = resolveCountiesPathForBuild();
  if (!fs.existsSync(countySource)) {
    return true;
  }

  const crosswalkMeta = path.join(crosswalkBuild, 'crosswalks/meta.json');
  return fileMtimeMs(countySource) > fileMtimeMs(crosswalkMeta);
}

export type EnsureCrosswalkForCdnOptions = {
  crosswalkBuild?: string;
  force?: boolean;
};

export async function ensureCrosswalkForCdn(
  options: EnsureCrosswalkForCdnOptions = {}
): Promise<{ ran: boolean }> {
  const crosswalkBuild = options.crosswalkBuild ?? CROSSWALK_BUILD;
  if (!options.force && !crosswalkNeedsCompileForCdn(crosswalkBuild)) {
    return { ran: false };
  }

  printSectionBox('Crosswalk compile', 'geo-index + us-geo-index for Globe CDN export');
  await runCompileStepForTargets('crosswalk', [GEO_INDEX_TARGET]);
  await runCompileStepForTargets('derive', [GEO_INDEX_TARGET]);
  await runCompileStepForTargets('crosswalk', [US_GEO_INDEX_TARGET]);
  await runCompileStepForTargets('derive', [US_GEO_INDEX_TARGET]);
  return { ran: true };
}
