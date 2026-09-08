/**
 * Extract us-crosswalk — verify canonical shape + ZIP↔H3 index exist.
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  CENSUS_COUNTIES_DIR,
  TIGER_TRACT_OUT,
  ZIP_H3_INDEX,
} from '../../repo-paths.js';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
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

  if (!fs.existsSync(TIGER_TRACT_OUT) && !fs.existsSync(censusAdapterPaths.tractGazetteer)) {
    missing.push(censusAdapterPaths.tractGazetteer);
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

  if (fs.existsSync(TIGER_TRACT_OUT)) {
    const tractData = readJson<{ features: unknown[] }>(TIGER_TRACT_OUT);
    log.file('tracts', TIGER_TRACT_OUT, `${tractData.features.length} features`);
  } else {
    const gazetteerLines = fs
      .readFileSync(censusAdapterPaths.tractGazetteer, 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.trim()).length - 1;
    log.file(
      'tract gazetteer',
      censusAdapterPaths.tractGazetteer,
      `${Math.max(gazetteerLines, 0).toLocaleString()} tracts`,
    );
  }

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
