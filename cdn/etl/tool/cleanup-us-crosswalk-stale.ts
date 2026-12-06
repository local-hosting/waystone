/**
 * One-shot: drop h3-index crosswalk duplicates and legacy build/us-crosswalk trees.
 *
 * Usage: node --import tsx etl/tool/cleanup-us-crosswalk-stale.ts [--dry-run]
 */

import { cleanupStaleUsCrosswalkArtifacts } from '../core/crosswalk/cleanup-stale-us-crosswalk-artifacts.js';
import { US_CROSSWALK_BUILD } from '../src/repo-paths.js';

const dryRun = process.argv.includes('--dry-run');

const result = cleanupStaleUsCrosswalkArtifacts({
  usCrosswalkBuild: US_CROSSWALK_BUILD,
  dryRun,
});

if (result.removedCrosswalkFiles.length === 0 && result.removedLegacyRoots.length === 0) {
  console.log('us-crosswalk compile tree is clean — nothing to remove');
} else {
  const prefix = dryRun ? '[dry-run] would remove' : 'removed';
  for (const filePath of result.removedCrosswalkFiles) {
    console.log(`  ${prefix} ${filePath}`);
  }
  for (const root of result.removedLegacyRoots) {
    console.log(`  ${prefix} legacy tree ${root}`);
  }
}
