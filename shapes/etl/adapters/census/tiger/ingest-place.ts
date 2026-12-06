/**
 * Convert Census TIGER/Line place shapefile ZIPs → per-state GeoJSON.
 *
 * Input:  adapters/census/staging/tiger/tl_*_{state}_place.zip
 * Output: adapters/census/data/places/{state}/all.json
 */

import * as fs from 'fs';
import * as path from 'path';
import { open as openShapefile } from 'shapefile';
import yauzl from 'yauzl';
import {
  roundGeometry,
  simplifyGeometryMeters,
  type Feature,
  type FeatureCollection,
  type MultiPolygon,
  type Polygon,
} from '@local-hosting/waystone/core';
import { convertToGeoJSON } from '../../../src/formats/index.js';
import { relFromRoot } from '../../../src/adapters/root.js';
import { censusAdapterPaths } from '../paths.js';
import { ensureDir, writeJson } from '../../../src/fs/io.js';
import { printSectionBox, printSuccess } from '../../../src/pipeline/section-box.js';
import { c } from '../../../src/pipeline/terminal-color.js';
import { parsePlaceZipStateFips, stateCodeFromFips } from './place-states.js';

const GEO_PRECISION = 5;
/** Place boundaries — simplify for CDN + MapLibre vertex limits. */
export const PLACE_SIMPLIFY_TOLERANCE_M = 75;

const simplifyPlace = simplifyGeometryMeters(PLACE_SIMPLIFY_TOLERANCE_M);

type PolyFeature = Feature<Polygon | MultiPolygon>;

import type { CdnPlaceProperties } from '../../../../app/types/place-properties.js';
import { withUsPlaceStateCode } from '../../../../app/types/place-properties.js';

export type { CdnPlaceProperties };

function pickString(props: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = props[key];
    if (value != null && String(value).trim() !== '') return String(value).trim();
  }
  return undefined;
}

function slimPlaceProperties(
  props: Record<string, unknown> | null,
  stateCode: string
): CdnPlaceProperties | null {
  const raw = props ?? {};
  const name = pickString(raw, 'NAME', 'NAMELSAD', 'BASENAME');
  const geoid = pickString(raw, 'GEOID20', 'GEOID', 'GEOIDFP');
  const placefp = pickString(raw, 'PLACEFP20', 'PLACEFP');
  if (!name || !geoid || !placefp) return null;

  const lsad = pickString(raw, 'LSAD20', 'LSAD');
  return withUsPlaceStateCode(stateCode, {
    name,
    geoid,
    placefp: placefp.padStart(5, '0'),
    ...(lsad ? { lsad } : {}),
  });
}

function optimizeGeometry(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
  const simplified = simplifyPlace(geometry);
  return roundGeometry(simplified, GEO_PRECISION) as Polygon | MultiPolygon;
}

function optimizeFeatureCollection(
  fc: FeatureCollection,
  stateCode: string
): FeatureCollection<Polygon | MultiPolygon, CdnPlaceProperties> {
  const features: Array<Feature<Polygon | MultiPolygon, CdnPlaceProperties>> = [];
  for (const feature of fc.features) {
    const geom = feature.geometry;
    if (!geom || (geom.type !== 'Polygon' && geom.type !== 'MultiPolygon')) continue;
    const properties = slimPlaceProperties(
      feature.properties as Record<string, unknown> | null,
      stateCode
    );
    if (!properties) continue;
    features.push({
      type: 'Feature',
      geometry: optimizeGeometry(geom),
      properties,
    });
  }
  return { type: 'FeatureCollection', features };
}

async function convertPlaceZip(zipPath: string, stateCode: string): Promise<FeatureCollection> {
  console.log(`  converting ${path.basename(zipPath)}…`);
  const raw = await convertToGeoJSON(
    zipPath,
    { zip: { tempDir: path.join(censusAdapterPaths.tiger, '.tmp', 'place', stateCode) } },
    { openShapefile, yauzl }
  );
  const optimized = optimizeFeatureCollection(raw, stateCode);
  console.log(`  → ${optimized.features.length} places (${stateCode})`);
  return optimized;
}

function listPlaceZips(): string[] {
  if (!fs.existsSync(censusAdapterPaths.tiger)) return [];
  return fs
    .readdirSync(censusAdapterPaths.tiger)
    .filter((name) => /_place\.zip$/i.test(name))
    .map((name) => path.join(censusAdapterPaths.tiger, name))
    .sort();
}

export type IngestTigerPlaceOptions = {
  stateFips?: string;
};

export async function ingestTigerPlaces(options: IngestTigerPlaceOptions = {}): Promise<number> {
  printSectionBox('Census TIGER', 'ingest place shapefiles → GeoJSON');
  console.log(`  ${c.dim('input')}   ${censusAdapterPaths.tiger}`);
  console.log(`  ${c.dim('output')}  adapters/census/data/places/{state}/all.json`);

  ensureDir(censusAdapterPaths.tiger);
  ensureDir(censusAdapterPaths.places);

  const zips = listPlaceZips().filter((zipPath) => {
    if (!options.stateFips) return true;
    const fips = parsePlaceZipStateFips(path.basename(zipPath));
    return fips === options.stateFips.trim().padStart(2, '0');
  });

  if (zips.length === 0) {
    console.warn('  ⚠️  no *_place.zip in adapters/census/staging/tiger/');
    console.warn('      Download: yarn shapes download tiger-place --all');
    return 0;
  }

  let totalFeatures = 0;
  for (const zipPath of zips) {
    const stateFips = parsePlaceZipStateFips(path.basename(zipPath));
    const stateCode = stateFips ? stateCodeFromFips(stateFips) : undefined;
    if (!stateCode) {
      console.warn(`  skip ${path.basename(zipPath)} — unknown state FIPS ${stateFips ?? '?'}`);
      continue;
    }

    const fc = await convertPlaceZip(zipPath, stateCode);
    const destDir = path.join(censusAdapterPaths.places, stateCode);
    ensureDir(destDir);
    const destFile = path.join(destDir, 'all.json');
    writeJson(destFile, fc);
    totalFeatures += fc.features.length;
    const mb = (fs.statSync(destFile).size / 1024 / 1024).toFixed(1);
    printSuccess(`${relFromRoot(destFile)} (${mb} MB, ${fc.features.length} places)`);
  }

  printSuccess(`tiger place ingest complete (${totalFeatures.toLocaleString()} places)`);
  return totalFeatures;
}
