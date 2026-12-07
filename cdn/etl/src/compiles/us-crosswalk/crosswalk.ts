/**
 * Crosswalk us-crosswalk — US ZIP/DMA/county JSON (H3 rollups in h3-index).
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  US_CROSSWALK_BUILD,
  CENSUS_COUNTIES_DIR,
  H3_INDEX_BUILD,
  H3_RES_PLATFORM,
  H3_RES_REFERENCE,
  GEO_PIPELINE_ROOT,
} from '../../repo-paths.js';
import { ensureDir, readJson, writeJson } from '../../fs/io.js';
import { buildDmaToCountiesFromIndex } from '../../crosswalk/county-dma-index.js';
import { buildH3ToDmaMap } from '../../crosswalk/h3-dma-index.js';
import { invertH3ToZips, type H3ToZips } from '../../crosswalk/crosswalks.js';
import { resolveCountiesPathForBuild } from '../../crosswalk/paths.js';
import type { CountyFeature } from '../../types/county-feature.js';
import { shortPath, stepLog } from '../../pipeline/log.js';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import { assignPlaceSlugs } from '../../../layers/city/place-slug.js';
import { buildPlaceToDmaIndex, type PlaceDmaLookupInput } from '../../crosswalk/place-dma-index.js';
import { readDmaRegionMap } from '../../crosswalk/dma-region.js';
import type { Polygon, MultiPolygon } from 'geojson';
import { cleanupStaleUsCrosswalkArtifacts } from '../../../core/crosswalk/cleanup-stale-us-crosswalk-artifacts.js';
import {
  buildTractToH3R1FromFile,
  buildTractToH3R1FromGazetteerSync,
  invertTractToH3R1,
} from '../../crosswalk/tract-h3-index.js';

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

export function buildUsCrosswalkTables(): void {
  const log = stepLog('crosswalk', 'us-crosswalk');
  const crosswalksDir = path.join(US_CROSSWALK_BUILD, 'crosswalks');
  log.line(`output: ${shortPath(crosswalksDir, GEO_PIPELINE_ROOT)}`);

  const geoH3Path = path.join(H3_INDEX_BUILD, 'crosswalks/h3-r5-to-zips.json');
  const geoMetaPath = path.join(H3_INDEX_BUILD, 'crosswalks/meta.json');
  if (!fs.existsSync(geoH3Path) || !fs.existsSync(geoMetaPath)) {
    throw new Error(
      `Missing h3-index crosswalks — run: yarn shapes compile h3-index crosswalk (${geoH3Path})`
    );
  }

  ensureDir(crosswalksDir);

  const staleCleanup = cleanupStaleUsCrosswalkArtifacts({ usCrosswalkBuild: US_CROSSWALK_BUILD });
  for (const removed of staleCleanup.removedCrosswalkFiles) {
    log.line(`removed stale ${shortPath(removed, GEO_PIPELINE_ROOT)}`);
  }
  for (const removed of staleCleanup.removedLegacyRoots) {
    log.line(`removed legacy ${shortPath(removed, GEO_PIPELINE_ROOT)}`);
  }

  const h3R5ToZips = readJson<H3ToZips>(geoH3Path);
  const zipToH3R5 = invertH3ToZips(h3R5ToZips);
  writeJson(path.join(crosswalksDir, 'zip-to-h3-r5.json'), zipToH3R5);

  const meta = readJson<{
    h3R5Resolution: number;
    h3R4Resolution: number;
    h3R5CellCount: number;
    h3R4CellCount: number;
    zipCount: number;
    zipH3Index: string;
  }>(geoMetaPath);

  const crosswalkStems = ['zip-to-h3-r5'];

  const marketCellsPath = path.join(censusAdapterPaths.demographicsBuild, 'market-cells.json');
  if (fs.existsSync(marketCellsPath)) {
    const marketCells = readJson<Record<string, string[]>>(marketCellsPath);
    writeJson(path.join(crosswalksDir, 'h3-to-dma.json'), buildH3ToDmaMap(marketCells));
    crosswalkStems.push('h3-to-dma');
    log.line(`h3-to-dma: ${Object.keys(marketCells).length} DMAs from ${shortPath(marketCellsPath, GEO_PIPELINE_ROOT)}`);
  } else {
    log.line(
      `h3-to-dma: skipped — missing market-cells (${shortPath(marketCellsPath, GEO_PIPELINE_ROOT)})`
    );
  }

  const countiesIndex = path.join(CENSUS_COUNTIES_DIR, 'index.json');
  if (fs.existsSync(countiesIndex)) {
    const dmaToCounties = buildDmaToCountiesFromIndex(countiesIndex);
    writeJson(path.join(crosswalksDir, 'dma-to-counties.json'), dmaToCounties);
    crosswalkStems.push('dma-to-counties');
    log.line(`dma-to-counties: ${Object.keys(dmaToCounties).length} DMAs`);
  }

  const countiesPath = resolveCountiesPathForBuild();
  if (!fs.existsSync(countiesPath)) {
    throw new Error(
      `crosswalk us-crosswalk: missing counties — run extract/normalize first (${countiesPath})`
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

  const tractAllPath = censusAdapterPaths.tractAll;
  const tractGazetteerPath = censusAdapterPaths.tractGazetteer;
  let tractToH3R1: Record<string, string>;
  let tractSource: string;
  if (fs.existsSync(tractAllPath)) {
    tractToH3R1 = buildTractToH3R1FromFile(tractAllPath);
    tractSource = tractAllPath;
  } else if (fs.existsSync(tractGazetteerPath)) {
    tractToH3R1 = buildTractToH3R1FromGazetteerSync(tractGazetteerPath);
    tractSource = tractGazetteerPath;
  } else {
    throw new Error(
      `crosswalk us-crosswalk: missing tract centroids — run: yarn shapes sync tiger-tract (${tractGazetteerPath})`,
    );
  }
  if (Object.keys(tractToH3R1).length === 0) {
    throw new Error(`crosswalk us-crosswalk: tract-to-h3-r1 produced no assignments from ${tractSource}`);
  }
  writeJson(path.join(crosswalksDir, 'tract-to-h3-r1.json'), tractToH3R1);
  writeJson(path.join(crosswalksDir, 'h3-r1-to-tracts.json'), invertTractToH3R1(tractToH3R1));
  crosswalkStems.push('tract-to-h3-r1', 'h3-r1-to-tracts');
  log.line(`tract-to-h3-r1: ${Object.keys(tractToH3R1).length.toLocaleString()} tracts from ${shortPath(tractSource, GEO_PIPELINE_ROOT)}`);

  logCrosswalkFiles(log, crosswalksDir, crosswalkStems);
  log.done(
    `${meta.h3R5CellCount} H3-r${H3_RES_PLATFORM} cells, ${meta.h3R4CellCount} H3-r${H3_RES_REFERENCE} rollup, ${meta.zipCount} ZCTA5s`
  );
}
