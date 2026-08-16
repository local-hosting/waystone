/**
 * Roll FCC ZIP metrics into DMA bundles aligned with demographics marketCells.
 */

import * as fs from 'fs';
import * as path from 'path';
import { fccAdapterPaths } from '../../../adapters/fcc/paths.js';
import { readJson, writeJson, ensureDir } from '../../fs/io.js';
import { compactH3CellId } from '../../lockers/h3-cell-id.js';
import type { CoverageCatalogV1, CoverageDmaPayloadV1 } from '../../lockers/types/coverage-catalog.js';
import type { DemographicsCatalogV1 } from '../../lockers/types/catalog.js';
import { DEMOGRAPHICS_BUILD, COVERAGE_BUILD, H3_RES_SYNC } from '../../repo-paths.js';
import { stepLog } from '../../pipeline/log.js';

const METRIC_FILES = [
  ['penetration', 'penetration.json'],
  ['households', 'households.json'],
  ['providerShare', 'provider-share.json'],
  ['internetType', 'internet-type.json'],
] as const;

function loadZipMetric(fileName: string): Record<string, Record<string, unknown>> {
  const filePath = path.join(fccAdapterPaths.fixed, 'by-zip', fileName);
  if (!fs.existsSync(filePath)) return {};
  return readJson<Record<string, Record<string, unknown>>>(filePath);
}

export function buildCoverageConus(): void {
  const log = stepLog('shard', 'coverage-conus');
  const catalogPath = path.join(DEMOGRAPHICS_BUILD, 'catalog.json');
  if (!fs.existsSync(catalogPath)) {
    throw new Error('Run demographics build first (missing catalog.json)');
  }
  const demographics = readJson<DemographicsCatalogV1>(catalogPath);
  const metrics = Object.fromEntries(
    METRIC_FILES.map(([key, file]) => [key, loadZipMetric(file)])
  ) as Record<(typeof METRIC_FILES)[number][0], Record<string, Record<string, unknown>>>;

  const marketsDir = path.join(DEMOGRAPHICS_BUILD, 'markets');
  if (!fs.existsSync(marketsDir)) {
    throw new Error(`Missing demographics markets at ${marketsDir}`);
  }

  ensureDir(COVERAGE_BUILD);
  const outMarkets = path.join(COVERAGE_BUILD, 'markets');
  ensureDir(outMarkets);
  for (const file of fs.readdirSync(outMarkets)) {
    if (file.endsWith('.json')) fs.unlinkSync(path.join(outMarkets, file));
  }

  let zipCount = 0;
  const markets: Record<string, number> = {};

  for (const dmaSlug of Object.keys(demographics.marketCells ?? {}).sort()) {
    const marketPath = path.join(marketsDir, `${dmaSlug}.json`);
    if (!fs.existsSync(marketPath)) continue;
    const market = readJson<{ zips?: Record<string, unknown>; cells?: string[] }>(marketPath);
    const zips = Object.keys(market.zips ?? {});
    if (zips.length === 0) continue;

    const byZip: CoverageDmaPayloadV1['byZip'] = {};
    for (const zip of zips) {
      const entry: CoverageDmaPayloadV1['byZip'][string] = {};
      for (const [metricKey, file] of METRIC_FILES) {
        const row = metrics[metricKey][zip];
        if (row) entry[metricKey] = row;
      }
      if (Object.keys(entry).length > 0) {
        byZip[zip] = entry;
        zipCount++;
      }
    }

    const cells = (demographics.marketCells[dmaSlug] ?? market.cells ?? []).map(cell =>
      compactH3CellId(cell)
    );
    const payload: CoverageDmaPayloadV1 = {
      dmaSlug,
      resolution: H3_RES_SYNC,
      cells,
      byZip,
    };
    writeJson(path.join(outMarkets, `${dmaSlug}.json`), payload);
    markets[dmaSlug] = Object.keys(byZip).length;
  }

  const catalog: CoverageCatalogV1 = {
    packageId: 'coverage-conus',
    version: 1,
    vintage: process.env.COVERAGE_VINTAGE?.trim() || 'fcc-fixed-2024',
    description: 'FCC fixed broadband metrics by ZCTA, bundled by Nielsen DMA (H3 r5 index).',
    dependsOn: ['demographics-conus', 'georef-conus'],
    deliveryUnit: 'dma',
    lockerKeys: {
      catalog: 'coverage.catalog.v1',
      market: 'coverage.dma.v1',
    },
    markets,
    marketCells: demographics.marketCells ?? {},
    marketCount: Object.keys(markets).length,
    zipCount,
  };
  writeJson(path.join(COVERAGE_BUILD, 'catalog.json'), catalog);
  log.done(
    `${catalog.marketCount} DMA coverage bundles, ${zipCount} ZIP rows`,
    'publish coverage-{dma} lockers'
  );
}
