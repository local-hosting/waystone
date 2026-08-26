/**
 * Ingest census — ZIP↔H3 index, counties, flat ZIP demographics, optional TIGER.
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  consolidateLegacyZipDemographics,
  countCensusZipRows,
} from '../../src/census/load-zip-demographics.js';
import {
  censusAdapterPaths,
} from './paths.js';
import { ingestTigerGeo } from './tiger/ingest-geo.js';
import { ingestTigerPlaces } from './tiger/ingest-place.js';
import { downloadTigerPlaces, downloadTigerTract, downloadTigerZcta } from './tiger/download.js';
import { formatBytes, stepLog } from '../../src/pipeline/log.js';
import { passthroughFlags } from '../../src/ingest/passthrough.js';
import { IngestSourceAdapter } from '../../src/ingest/ingest-adapter.js';
import type { IngestContext } from '../../src/types/ingest-adapter.js';
import type { AdapterPhaseContext } from '../../src/types/adapter-lifecycle.js';
import { ingestZipDemographics } from './demographics/ingest-zip-demographics.js';
import { ingestZipH3Index } from './zip-h3-index.js';
import { cleanCensus } from './clean.js';
import { exportCensus } from './export.js';

export { censusAdapterPaths } from './paths.js';

export { cleanCensus, CENSUS_CLEAN_TARGETS, resolveCensusCleanTargets } from './clean.js';
export { exportCensus, exportCensusCounties } from './export.js';
export { ingestZipH3Index, type IngestZipH3Result } from './zip-h3-index.js';
export { ingestZipDemographics } from './demographics/ingest-zip-demographics.js';
export {
  downloadTigerZcta,
  downloadTigerCounty,
  downloadTigerTract,
  downloadTigerPlace,
  downloadTigerPlaces,
  downloadTigerZip,
  tigerZipUrl,
  DEFAULT_TIGER_YEAR,
} from './tiger/download.js';
export { ingestTigerPlaces, type IngestTigerPlaceOptions } from './tiger/ingest-place.js';
export { ingestTigerCounties, type IngestTigerCountyOptions } from './tiger/ingest-county.js';
export { ingestTigerGeo, type IngestTigerGeoOptions } from './tiger/ingest-geo.js';

const TIGER_DOWNLOAD_HINT =
  'Run: yarn download:tiger-zcta  (or yarn geo sync tiger-zcta for download + GeoJSON)\n' +
  '  ZCTA: https://www2.census.gov/geo/tiger/TIGER2024/ZCTA520/\n' +
  '  Tract (per state): yarn download:tiger-tract --state 48\n' +
  '  Place (per state or all): yarn download:tiger-place --all';

function parseStateFips(ctx: IngestContext): string | undefined {
  const args = ctx.passthrough ?? [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--state' && args[i + 1]) return args[i + 1].trim();
  }
  return undefined;
}

function parseZipDemoOptions(ctx: IngestContext): { market?: string; all?: boolean } {
  const args = ctx.passthrough ?? [];
  let market: string | undefined;
  let all = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--all') all = true;
    if (args[i] === '--market' && args[i + 1]) market = args[i + 1].trim();
  }
  return { market, all };
}

function wantsZipDemographicsFetch(flags: Set<string>): boolean {
  return flags.has('--zips') || flags.has('--acs') || flags.has('--demographics');
}

function hasTigerZip(layer: 'zcta' | 'tract' | 'place'): boolean {
  if (!fs.existsSync(censusAdapterPaths.tiger)) return false;
  const needle = layer === 'zcta' ? 'zcta' : layer === 'tract' ? 'tract' : 'place';
  return fs.readdirSync(censusAdapterPaths.tiger).some((name) => {
    const lower = name.toLowerCase();
    return lower.endsWith('.zip') && lower.includes(needle);
  });
}

function verifyTigerLayers(log: ReturnType<typeof stepLog>, optional: boolean): void {
  log.heading('tiger layers (optional)');
  log.file('zcta', censusAdapterPaths.zctaAll);
  log.file('tract', censusAdapterPaths.tractAll);
  const missing: string[] = [];
  if (!fs.existsSync(censusAdapterPaths.zctaAll)) missing.push(censusAdapterPaths.zctaAll);
  if (!fs.existsSync(censusAdapterPaths.tractAll)) missing.push(censusAdapterPaths.tractAll);
  if (missing.length === 0) {
    log.line('ZCTA + tract GeoJSON present');
    return;
  }
  const hasZips = hasTigerZip('zcta') || hasTigerZip('tract');
  if (optional) {
    log.warn('ZCTA/tract GeoJSON missing — optional for ZCTA/tract CDN layers (yarn ingest:us:zcta)');
    if (hasZips) {
      log.line('TIGER ZIPs found — run: yarn geo sync tiger-zcta');
    }
    return;
  }
  if (hasZips) {
    throw new Error(
      'ingest census: missing GeoJSON but TIGER ZIPs found — run: yarn geo sync tiger-zcta'
    );
  }
  throw new Error(
    `ingest census: missing TIGER outputs:\n${missing.map((p) => `  - ${p}`).join('\n')}\n${TIGER_DOWNLOAD_HINT}`
  );
}

export async function stageCensus(ctx: IngestContext = {}): Promise<void> {
  const flags = passthroughFlags(ctx);
  const log = stepLog('stage', 'census', {
    purpose: 'Download TIGER shapefiles → adapters/census/staging/tiger',
  });

  if (flags.has('--place')) {
    const stateFips = parseStateFips(ctx);
    const all = flags.has('--all');
    if (!stateFips && !all) {
      throw new Error('stage census: --place requires --state <fips> or --all after --');
    }
    log.line(
      all
        ? 'Downloading place shapefiles for all states…'
        : `Downloading place shapefile for state ${stateFips}…`
    );
    await downloadTigerPlaces({ stateFips, all, force: flags.has('--force') });
  } else if (flags.has('--tract')) {
    const stateFips = parseStateFips(ctx);
    if (!stateFips) {
      throw new Error('stage census: --tract requires --state <fips> after --');
    }
    log.line(`Downloading tract shapefile for state ${stateFips}…`);
    await downloadTigerTract({ stateFips, force: flags.has('--force') });
  } else {
    log.line('Downloading national ZCTA520 shapefile…');
    await downloadTigerZcta({ force: flags.has('--force') });
  }

  log.done('census stage complete', 'yarn geo adapter build census --fetch -- --tiger');
}

export async function ingestCensus(ctx: IngestContext = {}): Promise<void> {
  const flags = passthroughFlags(ctx);
  const fetchPlace = flags.has('--place');
  const fetchTiger = flags.has('--tiger');
  const fetchZips = wantsZipDemographicsFetch(flags);
  const optionalTiger = flags.has('--optional-tiger');

  const log = stepLog(ctx.phase ?? 'ingest', 'census', {
    purpose: 'ZIP↔H3 index, counties, census/zips.json → H3 r5 at shard.',
  });

  if (ctx.fetch) {
    if (fetchPlace) {
      log.heading('tiger place → geojson');
      await ingestTigerPlaces({ stateFips: parseStateFips(ctx) });
    } else if (fetchTiger) {
      if (!hasTigerZip('zcta')) {
        log.heading('tiger zcta download');
        await downloadTigerZcta();
      }
      if (!hasTigerZip('zcta') && !hasTigerZip('tract')) {
        throw new Error(`ingest census: TIGER download failed — check network\n${TIGER_DOWNLOAD_HINT}`);
      }
      log.heading('tiger → geojson');
      await ingestTigerGeo();
    } else if (fetchZips) {
      const opts = parseZipDemoOptions(ctx);
      log.heading('zip demographics');
      log.line(
        opts.market
          ? `Fetching ACS for ZIPs in DMA ${opts.market}…`
          : opts.all
            ? 'Refreshing all ZIPs from ACS…'
            : 'Fetching missing ZIPs from ACS…'
      );
      const result = await ingestZipDemographics(opts);
      log.stat('zip rows', String(result.zipCount));
      log.stat('fetched', String(result.fetched));
      log.file('output', censusAdapterPaths.zips);
    } else {
      log.heading('zip↔h3 index');
      log.line('Fetching ZIP centroids and building H3 res-5 index…');
      const result = await ingestZipH3Index();
      log.stat('cells', String(result.cellCount));
      log.stat('zips', String(result.zipCount));
      log.file('output', result.outputPath, formatBytes(result.bytes));
    }
  } else {
    log.file('zip-h3', censusAdapterPaths.zipH3Index);
    if (!fs.existsSync(censusAdapterPaths.zipH3Index)) {
      throw new Error(
        `ingest census: missing ${censusAdapterPaths.zipH3Index} — run: yarn ingest census --fetch`
      );
    }
  }

  log.file('counties', censusAdapterPaths.countiesAll);
  if (!fs.existsSync(censusAdapterPaths.countiesAll)) {
    throw new Error(`ingest census: missing ${censusAdapterPaths.countiesAll}`);
  }

  if (!fs.existsSync(censusAdapterPaths.zips)) {
    consolidateLegacyZipDemographics();
  }

  const zipCount = countCensusZipRows();
  log.file('zips', censusAdapterPaths.zips, `${zipCount} ZIP rows`);
  if (zipCount === 0) {
    throw new Error(
      `No ZIP demographics — run: yarn ingest census --fetch -- --zips`
    );
  }

  if (optionalTiger || fetchTiger) {
    verifyTigerLayers(log, optionalTiger && !fetchTiger);
  }

  log.done(
    ctx.fetch ? 'census ingest fetch complete' : `census verified (${zipCount} ZIP rows)`,
    'yarn build'
  );
}

export class CensusIngestAdapter extends IngestSourceAdapter {
  readonly id = 'census' as const;
  readonly description = 'ZIP↔H3 index, counties, zips.json';
  readonly paths = censusAdapterPaths;

  run(ctx: IngestContext): Promise<void> {
    return ingestCensus(ctx);
  }

  stage(ctx: AdapterPhaseContext): Promise<void> {
    return stageCensus(ctx);
  }

  clean(ctx: AdapterPhaseContext): void {
    cleanCensus(ctx);
  }

  export(ctx: AdapterPhaseContext): Promise<void> {
    return exportCensus(ctx);
  }
}

export const censusAdapter = new CensusIngestAdapter();
