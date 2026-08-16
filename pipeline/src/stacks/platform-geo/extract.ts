/**
 * Extract platform-geo — verify ZCTA/tract GeoJSON exist (ingest converts TIGER first).
 */

import * as fs from 'fs';
import { TIGER_TRACT_OUT, TIGER_ZCTA_OUT } from '../../repo-paths.js';
import { stepLog } from '../../pipeline/log.js';

export function extractPlatformGeo(): void {
  const log = stepLog('extract', 'platform-geo', {
    purpose: 'Map layers — verify ZCTA and tract GeoJSON before shard build.',
  });

  const missing: string[] = [];
  for (const filePath of [TIGER_ZCTA_OUT, TIGER_TRACT_OUT]) {
    log.file('source', filePath);
    if (!fs.existsSync(filePath)) missing.push(filePath);
  }

  if (missing.length > 0) {
    throw new Error(
      `extract platform-geo: missing GeoJSON — run ingest first:\n${missing.map((p) => `  - ${p}`).join('\n')}\n` +
        '  yarn ingest platform-geo --fetch'
    );
  }

  log.done('platform-geo sources verified', 'normalize');
}
