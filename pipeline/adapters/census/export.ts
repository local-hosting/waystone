/**
 * Census adapter export — county and ZIP shapes for Globe CDN (DMA is nielsen adapter).
 */

import * as fs from 'fs';
import * as path from 'path';
import type { AdapterPhaseContext } from '../../host/types/adapter-lifecycle.js';
import { GEOREF_BUILD } from '../../host/repo-paths.js';
import { resolveGlobeCdnCountiesSrc } from '../../host/export/counties-source.js';
import { toCdnCountyFeature } from '../../host/export/county-cdn-feature.js';
import { writeGeoJsonFeatureShards } from '../../host/export/export-shards.js';
import { ensureDir, writeJson } from '../../host/fs/io.js';
import type { CountyFeature } from '../../host/types/county-feature.js';
import { stepLog } from '../../host/pipeline/log.js';
import { censusAdapterPaths } from './paths.js';

function readFeatureCollection(filePath: string): CountyFeature[] {
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
    features?: CountyFeature[];
  };
  return raw.features ?? [];
}

export function exportCensusCounties(options: {
  georefBuild?: string;
  destDir?: string;
  dryRun?: boolean;
  countiesSrc?: string;
  extensionless?: boolean;
  /** Copy bulk all.json/all alongside shards (default true). */
  writeBulk?: boolean;
} = {}): { destFile: string; countyCount?: number } {
  const georefBuild = options.georefBuild ?? GEOREF_BUILD;
  const destDir = options.destDir ?? path.join(censusAdapterPaths.deliverBuild, 'counties');
  const dryRun = options.dryRun ?? false;
  const extensionless = options.extensionless ?? false;
  const writeBulk = options.writeBulk ?? true;

  const countiesSrc =
    options.countiesSrc ??
    (() => {
      const compiled = path.join(georefBuild, 'shapes/counties/all.json');
      if (fs.existsSync(compiled)) return compiled;
      return resolveGlobeCdnCountiesSrc(georefBuild);
    })();

  if (!fs.existsSync(countiesSrc)) {
    throw new Error('census export: missing county shapes — run: yarn build');
  }

  const destFile = path.join(destDir, extensionless ? 'all' : 'all.json');
  let countyCount: number | undefined;
  if (!dryRun) {
    ensureDir(destDir);
    if (writeBulk) {
      fs.copyFileSync(countiesSrc, destFile);
    }
    if (extensionless) {
      countyCount = writeGeoJsonFeatureShards(
        destDir,
        readFeatureCollection(countiesSrc).map(toCdnCountyFeature),
        (properties) => {
          const fips = properties?.fips;
          return typeof fips === 'string' && fips.length > 0 ? fips : undefined;
        }
      );
    }
  }

  return { destFile, countyCount };
}

/** Geo-only ZIP shards for Globe CDN — ACS attributes live on platform lockers. */
export function exportCensusZips(options: {
  zctaSrc?: string;
  destDir?: string;
  dryRun?: boolean;
} = {}): { zipCount: number; zipCodes: string[] } {
  const zctaSrc = options.zctaSrc ?? censusAdapterPaths.zctaAll;
  const destDir =
    options.destDir ?? path.join(censusAdapterPaths.deliverBuild, 'us', 'zip');
  const dryRun = options.dryRun ?? false;

  if (!fs.existsSync(zctaSrc)) {
    throw new Error(
      'census export: missing ZCTA shapes — run: yarn geo sync tiger-zcta'
    );
  }

  const features: CountyFeature[] = [];
  const zipCodes: string[] = [];
  for (const feature of readFeatureCollection(zctaSrc)) {
    const zip = feature.properties?.zip;
    if (typeof zip !== 'string' || zip.length !== 5) continue;
    zipCodes.push(zip);
    features.push({
      type: 'Feature',
      geometry: feature.geometry,
      properties: { zip },
    });
  }

  zipCodes.sort();

  if (!dryRun && features.length > 0) {
    writeGeoJsonFeatureShards(destDir, features, (properties) => {
      const zip = properties?.zip;
      return typeof zip === 'string' && zip.length === 5 ? zip : undefined;
    });
  }

  return { zipCount: features.length, zipCodes };
}

export async function exportCensus(ctx: AdapterPhaseContext = {}): Promise<void> {
  if (ctx.publish || ctx.preview !== undefined) {
    const { runGlobeCdn } = await import('../../host/export/export-globe.js');
    await runGlobeCdn({
      dryRun: ctx.dryRun,
      publish: ctx.publish,
      preview: ctx.preview,
    });
    return;
  }

  const log = stepLog('export', 'census', {
    purpose: 'County shapes → adapters/census/deliver/dist/counties/all.json',
  });

  const { destFile } = exportCensusCounties({ dryRun: ctx.dryRun });
  log.file('counties', destFile);
  log.done(ctx.dryRun ? 'census export dry-run' : 'census export done');
}

/** Geo-only place shards for Globe CDN — requires ingestTigerPlaces output. */
export { exportCensusPlaces } from '../../host/export/export-census-places.js';
export type { StatePlaceCatalog, PlaceCatalogEntry } from '../../host/export/export-census-places.js';
