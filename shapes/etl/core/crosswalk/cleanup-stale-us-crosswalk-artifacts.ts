/**
 * Remove H3 rollup artifacts mistakenly left under us-crosswalk after h3-index split.
 * Also drops legacy etl/build/us-crosswalk trees from pre-data/compile layouts.
 */

import * as fs from 'fs';
import * as path from 'path';
import { GEO_PIPELINE_ROOT } from '../../src/repo-paths.js';

/** Crosswalk stems that belong only under data/compile/h3-index. */
export const US_CROSSWALK_STALE_CROSSWALK_STEMS = [
  'meta',
  'h3-r5-to-zips',
  'h3-r4-to-zips',
  'h3-r3-to-zips',
] as const;

/** Legacy compile roots (relative to GEO_PIPELINE_ROOT) — removed when present. */
export const LEGACY_US_CROSSWALK_BUILD_REL_PATHS = [
  'build/us-crosswalk',
  'adapters/census/build/us-crosswalk',
] as const;

export type CleanupStaleUsCrosswalkArtifactsOptions = {
  usCrosswalkBuild: string;
  pipelineRoot?: string;
  dryRun?: boolean;
};

export type CleanupStaleUsCrosswalkArtifactsResult = {
  removedCrosswalkFiles: string[];
  removedLegacyRoots: string[];
  dryRun: boolean;
};

function removePath(targetPath: string, dryRun: boolean): boolean {
  if (!fs.existsSync(targetPath)) return false;
  if (dryRun) return true;
  fs.rmSync(targetPath, { recursive: true, force: true });
  return true;
}

export function cleanupStaleUsCrosswalkArtifacts(
  options: CleanupStaleUsCrosswalkArtifactsOptions
): CleanupStaleUsCrosswalkArtifactsResult {
  const dryRun = options.dryRun === true;
  const crosswalksDir = path.join(options.usCrosswalkBuild, 'crosswalks');
  const removedCrosswalkFiles: string[] = [];
  const removedLegacyRoots: string[] = [];

  for (const stem of US_CROSSWALK_STALE_CROSSWALK_STEMS) {
    const filePath = path.join(crosswalksDir, `${stem}.json`);
    if (!removePath(filePath, dryRun)) continue;
    removedCrosswalkFiles.push(filePath);
  }

  const pipelineRoot = options.pipelineRoot ?? GEO_PIPELINE_ROOT;
  for (const rel of LEGACY_US_CROSSWALK_BUILD_REL_PATHS) {
    const legacyRoot = path.join(pipelineRoot, rel);
    if (!removePath(legacyRoot, dryRun)) continue;
    removedLegacyRoots.push(legacyRoot);
  }

  return { removedCrosswalkFiles, removedLegacyRoots, dryRun };
}
