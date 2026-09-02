/**
 * Ingest census — ZIP↔H3 index, counties, optional TIGER GeoJSON for CDN export.
 */

import * as fs from 'fs';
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
import { ingestZipH3Index } from './zip-h3-index.js';
import { cleanCensus } from './clean.js';
import { exportCensus } from './export.js';

export { censusAdapterPaths } from './paths.js';

export { cleanCensus, CENSUS_CLEAN_TARGETS, resolveCensusCleanTargets } from './clean.js';
export { exportCensus, exportCensusCounties } from './export.js';
export { ingestZipH3Index, type IngestZipH3Result } from './zip-h3-index.js';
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
  'Run: yarn download:tiger-zcta  (or yarn shapes sync tiger-zcta for download + GeoJSON)\n' +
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

  const hasZctaZip = hasTigerZip('zcta');
  const hasTractZip = hasTigerZip('tract');
  const hasZctaJson = fs.existsSync(censusAdapterPaths.zctaAll);
  const hasTractJson = fs.existsSync(censusAdapterPaths.tractAll);

  const pending: string[] = [];
  if (hasZctaZip && !hasZctaJson) pending.push('zcta');
  if (hasTractZip && !hasTractJson) pending.push('tract');

  if (pending.length === 0) {
    if (hasZctaJson && hasTractJson) log.line('ZCTA + tract GeoJSON present');
    else if (hasZctaJson) log.line('ZCTA GeoJSON present');
    else if (hasTractJson) log.line('tract GeoJSON present');
    else log.line('no ZCTA/tract GeoJSON staged');
    return;
  }

  if (optional) {
    log.warn(
      `ZCTA/tract GeoJSON missing for: ${pending.join(', ')} — optional for CDN zip layers`
    );
    log.line('TIGER ZIPs found — run: yarn shapes sync tiger-zcta');
    return;
  }

  throw new Error(
    `ingest census: missing GeoJSON for ${pending.join(', ')} — run: yarn shapes sync tiger-zcta`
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

  log.done('census stage complete', 'yarn shapes adapter build census --fetch -- --tiger');
}

export async function ingestCensus(ctx: IngestContext = {}): Promise<void> {
  const flags = passthroughFlags(ctx);
  const fetchPlace = flags.has('--place');
  const fetchTiger = flags.has('--tiger');
  const optionalTiger = flags.has('--optional-tiger');

  const log = stepLog(ctx.phase ?? 'ingest', 'census', {
    purpose: 'ZIP↔H3 index, counties, optional TIGER GeoJSON for CDN export.',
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

  if (optionalTiger || fetchTiger) {
    verifyTigerLayers(log, optionalTiger && !fetchTiger);
  }

  log.done(
    ctx.fetch ? 'census ingest fetch complete' : 'census inputs verified',
    'yarn build'
  );
}

export class CensusIngestAdapter extends IngestSourceAdapter {
  readonly id = 'census' as const;
  readonly description = 'ZIP↔H3 index, counties, optional TIGER GeoJSON';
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
