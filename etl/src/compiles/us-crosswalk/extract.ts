/**
 * Extract us-crosswalk — verify canonical shape + ZIP↔H3 index exist.
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  CENSUS_COUNTIES_DIR,
  ZIP_H3_INDEX,
} from '../../repo-paths.js';
import { readJson } from '../../fs/io.js';
import { stepLog } from '../../pipeline/log.js';

export function extractUsCrosswalk(): void {
  const log = stepLog('extract', 'us-crosswalk', {
    purpose:
      'Geography compile — verify committed shapes and ZIP↔H3 index before crosswalk build.',
  });
  const missing: string[] = [];

  if (!fs.existsSync(ZIP_H3_INDEX)) {
    missing.push(ZIP_H3_INDEX);
  }

  const countiesAll = path.join(CENSUS_COUNTIES_DIR, 'all.json');
  if (!fs.existsSync(countiesAll)) {
    missing.push(countiesAll);
  }

  if (missing.length > 0) {
    throw new Error(
      `extract us-crosswalk: missing inputs:\n${missing.map((p) => `  - ${p}`).join('\n')}`
    );
  }

  log.heading('inputs checked');

  const h3Cells = readJson<Record<string, unknown>>(ZIP_H3_INDEX);
  log.file(
    'zip-h3 index',
    ZIP_H3_INDEX,
    `${Object.keys(h3Cells).length} H3-r5 cells`
  );

  const countyData = readJson<{ features: unknown[] }>(countiesAll);
  log.file('counties', countiesAll, `${countyData.features.length} features`);

  const countiesIndex = path.join(CENSUS_COUNTIES_DIR, 'index.json');
  if (fs.existsSync(countiesIndex)) {
    const dmaToCounties = readJson<Record<string, string[]>>(countiesIndex);
    log.file(
      'dma index',
      countiesIndex,
      `${Object.keys(dmaToCounties).length} DMAs`
    );
  } else {
    log.line('dma index: (optional, not present)');
  }

  log.done('inputs verified', 'normalize → crosswalk → derive');
}
