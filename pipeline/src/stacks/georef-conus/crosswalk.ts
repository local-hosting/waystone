/**
 * Crosswalk georef-conus — H3/ZIP/county/DMA relationship JSON (no shapes).
 */

import * as fs from 'fs';
import * as path from 'path';
import { loadH3ZipIndex } from '@doppler-group/geokit';
import {
  GEOREF_BUILD,
  GEOREF_COUNTIES_DIR,
  ZIP_H3_INDEX,
  H3_RES_GEOREF,
  H3_RES_REFERENCE,
  GEO_PIPELINE_ROOT,
} from '../../repo-paths.js';
import { ensureDir, readJson, writeJson } from '../../fs/io.js';
import { buildDmaToCountiesFromIndex } from '../../georef/county-dma-index.js';
import { invertH3ToZips, rollupH3ToZips, type H3ToZips } from '../../georef/crosswalks.js';
import { resolveCountiesPathForBuild } from '../../georef/paths.js';
import type { CountyFeature } from '../../types/county-feature.js';
import { shortPath, stepLog } from '../../pipeline/log.js';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import { assignPlaceSlugs } from '../../export/place-slug.js';
import { buildPlaceToDmaIndex, type PlaceDmaLookupInput } from '../../georef/place-dma-index.js';
import { readDmaRegionMap } from '../../georef/dma-region.js';
import type { Polygon, MultiPolygon } from 'geojson';

function buildCountyToDma(countiesPath: string): Record<
  string,
  { dmaSlug: string; dmaName: string; countyName: string }
> {
  const { features } = readJson<{ features: CountyFeature[] }>(countiesPath);
  const out: Record<string, { dmaSlug: string; dmaName: string; countyName: string }> =
    {};
  for (const feat of features) {
    const fips = feat.properties?.fips;
    const dmaSlug = feat.properties?.dmaSlug;
    if (!fips || !dmaSlug) continue;
    out[fips] = {
      dmaSlug,
      dmaName: feat.properties?.dmaName ?? '',
      countyName: feat.properties?.countyName ?? '',
    };
  }
  return out;
}

function logCrosswalkFiles(
  log: ReturnType<typeof stepLog>,
  crosswalksDir: string,
  stems: string[]
): void {
  for (const stem of stems) {
    log.file(stem, path.join(crosswalksDir, `${stem}.json`));
  }
}

export function buildGeorefCrosswalks(): void {
  const log = stepLog('crosswalk', 'georef-conus');
  const crosswalksDir = path.join(GEOREF_BUILD, 'crosswalks');
  log.line(`output: ${shortPath(crosswalksDir, GEO_PIPELINE_ROOT)}`);

  if (!fs.existsSync(ZIP_H3_INDEX)) {
    throw new Error(`Missing ZIP↔H3 index: ${ZIP_H3_INDEX}`);
  }

  ensureDir(crosswalksDir);

  const h3R5ToZips = readJson<H3ToZips>(ZIP_H3_INDEX);
  loadH3ZipIndex(h3R5ToZips);

  writeJson(path.join(crosswalksDir, 'h3-r5-to-zips.json'), h3R5ToZips);
  const zipToH3R5 = invertH3ToZips(h3R5ToZips);
  writeJson(path.join(crosswalksDir, 'zip-to-h3-r5.json'), zipToH3R5);

  const h3R3ToZips = rollupH3ToZips(h3R5ToZips, 3);
  writeJson(path.join(crosswalksDir, 'h3-r3-to-zips.json'), h3R3ToZips);

  const h3R4ToZips = rollupH3ToZips(h3R5ToZips, H3_RES_REFERENCE);
  writeJson(path.join(crosswalksDir, 'h3-r4-to-zips.json'), h3R4ToZips);

  const meta = {
    h3R5Resolution: H3_RES_GEOREF,
    h3R4Resolution: H3_RES_REFERENCE,
    h3R5CellCount: Object.keys(h3R5ToZips).length,
    h3R4CellCount: Object.keys(h3R4ToZips).length,
    zipCount: Object.keys(zipToH3R5).length,
    zipH3Index: ZIP_H3_INDEX,
  };
  writeJson(path.join(crosswalksDir, 'meta.json'), meta);

  const crosswalkStems = ['h3-r5-to-zips', 'zip-to-h3-r5', 'h3-r3-to-zips', 'h3-r4-to-zips', 'meta'];

  const countiesIndex = path.join(GEOREF_COUNTIES_DIR, 'index.json');
  if (fs.existsSync(countiesIndex)) {
    const dmaToCounties = buildDmaToCountiesFromIndex(countiesIndex);
    writeJson(path.join(crosswalksDir, 'dma-to-counties.json'), dmaToCounties);
    crosswalkStems.push('dma-to-counties');
    log.line(`dma-to-counties: ${Object.keys(dmaToCounties).length} DMAs`);
  }

  const countiesPath = resolveCountiesPathForBuild();
  if (!fs.existsSync(countiesPath)) {
    throw new Error(
      `crosswalk georef-conus: missing counties — run extract/normalize first (${countiesPath})`
    );
  }

  const countyData = readJson<{ features: CountyFeature[] }>(countiesPath);
  writeJson(path.join(crosswalksDir, 'county-to-dma.json'), buildCountyToDma(countiesPath));
  crosswalkStems.push('county-to-dma');
  log.line(`county-to-dma: ${countyData.features.length} counties from ${shortPath(countiesPath, GEO_PIPELINE_ROOT)}`);
  const dmaRegion = readDmaRegionMap(crosswalksDir);
  const placeInputs: PlaceDmaLookupInput[] = [];
  const placesRoot = censusAdapterPaths.places;
  if (fs.existsSync(placesRoot)) {
    for (const stateDir of fs.readdirSync(placesRoot, { withFileTypes: true })) {
      if (!stateDir.isDirectory()) continue;
      const stateCode = stateDir.name.toLowerCase();
      const allPath = path.join(placesRoot, stateCode, 'all.json');
      if (!fs.existsSync(allPath)) continue;
      const collection = readJson<{ features: Array<{ properties?: { name?: string; placefp?: string; slug?: string }; geometry?: Polygon | MultiPolygon }> }>(allPath);
      const features = collection.features ?? [];
      const slugByIndex = assignPlaceSlugs(
        features.map((feature) => ({
          name: String(feature.properties?.name ?? ''),
          placefp: String(feature.properties?.placefp ?? ''),
        }))
      );
      features.forEach((feature, index) => {
        const slug = (feature.properties?.slug ?? slugByIndex.get(index) ?? '').trim().toLowerCase();
        if (!slug || !feature.geometry) return;
        placeInputs.push({ state: stateCode, slug, geometry: feature.geometry });
      });
    }
  }
  if (placeInputs.length > 0) {
    writeJson(path.join(crosswalksDir, 'place-to-dma.json'), buildPlaceToDmaIndex(countyData.features, placeInputs, dmaRegion));
    crosswalkStems.push('place-to-dma');
    log.line(`place-to-dma: ${placeInputs.length} places`);
  }


  logCrosswalkFiles(log, crosswalksDir, crosswalkStems);
  log.done(
    `${meta.h3R5CellCount} H3-r${H3_RES_GEOREF} cells, ${meta.h3R4CellCount} H3-r${H3_RES_REFERENCE} rollup, ${meta.zipCount} ZCTA5s`
  );
}
