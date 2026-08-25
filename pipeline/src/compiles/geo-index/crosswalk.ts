/**
 * Crosswalk geo-index — global H3 cell rollups (country-agnostic grid).
 */

import * as path from 'path';
import { ZIP_H3_INDEX, GEO_PIPELINE_ROOT } from '../../repo-paths.js';
import { GEO_INDEX_BUILD } from '../../repo-paths.js';
import { buildH3CrosswalkRollups } from '../../crosswalk/h3-crosswalk-build.js';
import { shortPath, stepLog } from '../../pipeline/log.js';

export function buildGeoIndexCrosswalks(): void {
  const log = stepLog('crosswalk', 'geo-index');
  log.line(`output: ${shortPath(GEO_INDEX_BUILD, GEO_PIPELINE_ROOT)}`);

  const result = buildH3CrosswalkRollups({
    zipH3IndexPath: ZIP_H3_INDEX,
    outputDir: GEO_INDEX_BUILD,
  });

  for (const stem of result.stems) {
    log.file(stem, path.join(result.crosswalksDir, `${stem}.json`));
  }

  log.done(
    `H3 r${result.meta.h3R5Resolution} × ${result.meta.h3R5CellCount} cells, ${result.meta.zipCount} postal keys`
  );
}
