/**
 * Ensure us-crosswalk crosswalk + derive artifacts exist before Globe CDN export.
 */

import * as fs from 'fs';
import * as path from 'path';
import { US_CROSSWALK_BUILD, H3_INDEX_BUILD } from '../../src/repo-paths.js';
import { resolveCountiesPathForBuild } from '../../src/crosswalk/paths.js';
import { runCompileStepForTargets } from '../../src/pipeline/run.js';
import { printSectionBox } from '../../src/pipeline/section-box.js';

const H3_INDEX_TARGET = 'h3-index';
const US_H3_INDEX_TARGET = 'us-crosswalk';

const REQUIRED_H3_INDEX_ARTIFACTS = [
  'crosswalks/meta.json',
  'crosswalks/h3-r5-to-zips.json',
] as const;

const REQUIRED_US_CROSSWALK_ARTIFACTS = [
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

export function crosswalkNeedsCompileForCdn(
  usCrosswalkBuild: string = US_CROSSWALK_BUILD,
  h3IndexBuild: string = H3_INDEX_BUILD
): boolean {
  for (const rel of REQUIRED_H3_INDEX_ARTIFACTS) {
    if (!fs.existsSync(path.join(h3IndexBuild, rel))) {
      return true;
    }
  }
  for (const rel of REQUIRED_US_CROSSWALK_ARTIFACTS) {
    if (!fs.existsSync(path.join(usCrosswalkBuild, rel))) {
      return true;
    }
  }

  const countySource = resolveCountiesPathForBuild();
  if (!fs.existsSync(countySource)) {
    return true;
  }

  const countyToDma = path.join(usCrosswalkBuild, 'crosswalks/county-to-dma.json');
  return fileMtimeMs(countySource) > fileMtimeMs(countyToDma);
}

export type EnsureCrosswalkForCdnOptions = {
  usCrosswalkBuild?: string;
  force?: boolean;
};

export async function ensureCrosswalkForCdn(
  options: EnsureCrosswalkForCdnOptions = {}
): Promise<{ ran: boolean }> {
  const usCrosswalkBuild = options.usCrosswalkBuild ?? US_CROSSWALK_BUILD;
  if (!options.force && !crosswalkNeedsCompileForCdn(usCrosswalkBuild)) {
    return { ran: false };
  }

  printSectionBox('Crosswalk compile', 'h3-index + us-crosswalk for Globe CDN export');
  await runCompileStepForTargets('crosswalk', [H3_INDEX_TARGET]);
  await runCompileStepForTargets('derive', [H3_INDEX_TARGET]);
  await runCompileStepForTargets('crosswalk', [US_H3_INDEX_TARGET]);
  await runCompileStepForTargets('derive', [US_H3_INDEX_TARGET]);
  return { ran: true };
}
