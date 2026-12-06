/**
 * Census adapter export — county and ZIP shapes for Globe CDN (DMA is nielsen adapter).
 */

import * as fs from 'fs';
import * as path from 'path';
import type { AdapterPhaseContext } from '../../src/types/adapter-lifecycle.js';
import { US_CROSSWALK_BUILD } from '../../src/repo-paths.js';
import { resolveShapesCdnCountiesSrc } from '../../layers/county/counties-source.js';
import { toCdnCountyFeature } from '../../layers/county/county-cdn-feature.js';
import { writeGeoJsonFeatureShards } from '../../layers/cell/export-shards.js';
import { ensureDir, isDestOlderThan, writeJson } from '../../src/fs/io.js';
import type { CountyFeature } from '../../src/types/county-feature.js';
import { stepLog } from '../../src/pipeline/log.js';
import { censusAdapterPaths } from './paths.js';

function readFeatureCollection(filePath: string): CountyFeature[] {
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
    features?: CountyFeature[];
  };
  return raw.features ?? [];
}

export function exportCensusCounties(options: {
  usCrosswalkBuild?: string;
  destDir?: string;
  dryRun?: boolean;
  countiesSrc?: string;
  extensionless?: boolean;
  /** Copy bulk all.json/all alongside shards (default true). */
  writeBulk?: boolean;
} = {}): { destFile: string; countyCount?: number } {
  const usCrosswalkBuild = options.usCrosswalkBuild ?? US_CROSSWALK_BUILD;
  const destDir = options.destDir ?? path.join(censusAdapterPaths.deliverBuild, 'counties');
  const dryRun = options.dryRun ?? false;
  const extensionless = options.extensionless ?? false;
  const writeBulk = options.writeBulk ?? true;

  const countiesSrc =
    options.countiesSrc ??
    (() => {
      const compiled = path.join(usCrosswalkBuild, 'shapes/counties/all.json');
      if (fs.existsSync(compiled)) return compiled;
      return resolveShapesCdnCountiesSrc(usCrosswalkBuild);
    })();

  if (!fs.existsSync(countiesSrc)) {
    throw new Error('census export: missing county shapes — run: yarn build');
  }

  const destFile = path.join(destDir, extensionless ? 'all' : 'all.json');
  const sourceMtimeMs = fs.statSync(countiesSrc).mtimeMs;
  let countyCount: number | undefined;
  if (!dryRun) {
    ensureDir(destDir);
    if (writeBulk && isDestOlderThan(destFile, sourceMtimeMs)) {
      fs.copyFileSync(countiesSrc, destFile);
    }
    if (extensionless) {
      const shardResult = writeGeoJsonFeatureShards(
        destDir,
        readFeatureCollection(countiesSrc).map((feature) => toCdnCountyFeature(feature)),
        (properties) => {
          const fips = properties?.fips;
          return typeof fips === 'string' && fips.length > 0 ? fips : undefined;
        },
        { sourceMtimeMs }
      );
      countyCount = shardResult.written + shardResult.skipped;
      if (shardResult.skipped > 0) {
        console.log(`  ${shardResult.skipped.toLocaleString()} county shards preserved (source unchanged)`);
      }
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
      'census export: missing ZCTA shapes — run: yarn shapes sync tiger-zcta'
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
    const sourceMtimeMs = fs.statSync(zctaSrc).mtimeMs;
    const shardResult = writeGeoJsonFeatureShards(
      destDir,
      features,
      (properties) => {
        const zip = properties?.zip;
        return typeof zip === 'string' && zip.length === 5 ? zip : undefined;
      },
      { sourceMtimeMs }
    );
    if (shardResult.skipped > 0) {
      console.log(`  ${shardResult.skipped.toLocaleString()} ZIP shards preserved (source unchanged)`);
    }
  }

  return { zipCount: features.length, zipCodes };
}

export async function exportCensus(ctx: AdapterPhaseContext = {}): Promise<void> {
  if (ctx.publish || ctx.preview !== undefined) {
    const { runShapesCdn } = await import('../../core/publish/export-globe.js');
    await runShapesCdn({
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
export { exportCensusPlaces, hasUsPlacesIngest } from '../../layers/city/export-census-places.js';
export type { StatePlaceCatalog, PlaceCatalogEntry } from '../../layers/city/export-census-places.js';
