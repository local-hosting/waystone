/**
 * Derive h3-index — catalog for global H3 crosswalk CDN paths.
 */

import * as fs from 'fs';
import * as path from 'path';
import { H3_INDEX_BUILD, H3_RES_SYNC, GEO_PIPELINE_ROOT } from '../../repo-paths.js';
import { readJson, writeJson } from '../../fs/io.js';
import type { H3CrosswalkBuildMeta } from '../../crosswalk/h3-crosswalk-build.js';
import { shortPath, stepLog } from '../../pipeline/log.js';

export type H3IndexCatalogV1 = {
  packageId: 'h3-index';
  version: 1;
  description: string;
  waystone: string;
  cdn: {
    cellCrosswalkIndex: string;
    crosswalkByStem: string;
  };
  crosswalks: string[];
  syncShard: {
    resolution: number;
    cells: number;
  };
  meta: H3CrosswalkBuildMeta;
};

export function buildH3IndexCatalog(): void {
  const log = stepLog('derive', 'h3-index');
  const crosswalkMetaPath = path.join(H3_INDEX_BUILD, 'crosswalks/meta.json');
  if (!fs.existsSync(crosswalkMetaPath)) {
    throw new Error(`derive h3-index: run crosswalk first — missing ${crosswalkMetaPath}`);
  }
  const meta = readJson<H3CrosswalkBuildMeta>(crosswalkMetaPath);

  const catalog: H3IndexCatalogV1 = {
    packageId: 'h3-index',
    version: 1,
    description: 'Global H3 cell crosswalk index (resolution rollups).',
    waystone: '@local-hosting/waystone/core',
    cdn: {
      cellCrosswalkIndex: '/h3/index.json',
      crosswalkByStem: '/h3/crosswalks/{stem}.json',
    },
    crosswalks: ['h3-r5-to-zips', 'h3-r3-to-zips', 'h3-r4-to-zips', 'meta'],
    syncShard: {
      resolution: H3_RES_SYNC,
      cells: meta.h3R5CellCount,
    },
    meta,
  };

  const catalogPath = path.join(H3_INDEX_BUILD, 'catalog.json');
  writeJson(catalogPath, catalog);
  log.line(`output: ${shortPath(catalogPath, GEO_PIPELINE_ROOT)}`);
  log.file('catalog', catalogPath);
  log.done(`h3-index catalog v${catalog.version}`);
}
