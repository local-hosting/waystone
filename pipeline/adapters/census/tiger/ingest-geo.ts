/**
 * Convert Census TIGER/Line shapefile ZIPs → GeoJSON for platform-geo.
 *
 * Input:  adapters/census/staging/tiger/*.zip
 * Output: adapters/census/data/{zcta|tract}/all.json
 *
 * Does NOT convert:
 * - tab20_zcta520_tabblock20_natl.txt (block→ZCTA crosswalk, no geometry)
 * - adapters/census/data/zips.json (ZIP-keyed ACS demographics)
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
} from '@doppler-group/geokit';
import { convertToGeoJSON } from '../../../host/formats/index.js';
import { relFromRoot } from '../../../host/adapters/root.js';
import { censusAdapterPaths } from '../paths.js';
import { ensureDir, writeJson } from '../../../host/fs/io.js';
import { printSectionBox, printSuccess } from '../../../host/pipeline/section-box.js';
import { c } from '../../../host/pipeline/terminal-color.js';

const GEO_PRECISION = 5;
/** Tract / reference layers — coarse simplify for large national files. */
const TRACT_SIMPLIFY_TOLERANCE_M = 500;
/** ZCTA preview shapes — finer outline for per-ZIP CDN map pages (~26k shards). */
const ZCTA_SIMPLIFY_TOLERANCE_M = 50;

const simplifyByLayer: Record<'zcta' | 'tract', ReturnType<typeof simplifyGeometryMeters>> = {
  zcta: simplifyGeometryMeters(ZCTA_SIMPLIFY_TOLERANCE_M),
  tract: simplifyGeometryMeters(TRACT_SIMPLIFY_TOLERANCE_M),
};

export { censusAdapterPaths, ZCTA_SIMPLIFY_TOLERANCE_M, TRACT_SIMPLIFY_TOLERANCE_M };

type PolyFeature = Feature<Polygon | MultiPolygon>;

function optimizeGeometry(
  geometry: Polygon | MultiPolygon,
  layer: 'zcta' | 'tract'
): Polygon | MultiPolygon {
  const simplified = simplifyByLayer[layer](geometry);
  return roundGeometry(simplified, GEO_PRECISION) as Polygon | MultiPolygon;
}

function slimProperties(
  props: Record<string, unknown> | null,
  layer: 'zcta' | 'tract'
): Record<string, string> {
  const p = props ?? {};
  const pick = (...keys: string[]): string | undefined => {
    for (const key of keys) {
      const v = p[key];
      if (v != null && String(v).trim() !== '') return String(v).trim();
    }
    return undefined;
  };

  if (layer === 'zcta') {
    const zip = pick('ZCTA5CE20', 'ZCTA5CE10', 'GEOID20', 'GEOID10', 'ZCTA5');
    const state = pick('STATEFP20', 'STATEFP10', 'STATEFP');
    const out: Record<string, string> = {};
    if (zip) out.zip = zip.length >= 5 ? zip.slice(0, 5) : zip;
    if (state) out.statefp = state.padStart(2, '0');
    return out;
  }

  const geoid = pick('GEOID20', 'GEOID', 'GEOIDFP');
  const state = pick('STATEFP20', 'STATEFP');
  const county = pick('COUNTYFP20', 'COUNTYFP');
  const out: Record<string, string> = {};
  if (geoid) out.geoid = geoid;
  if (state && county) out.fips = `${state.padStart(2, '0')}${county.padStart(3, '0')}`;
  else if (geoid && geoid.length >= 5) out.fips = geoid.slice(0, 5);
  return out;
}

function optimizeFeatureCollection(
  fc: FeatureCollection,
  layer: 'zcta' | 'tract'
): FeatureCollection<Polygon | MultiPolygon> {
  const features: PolyFeature[] = [];
  for (const f of fc.features) {
    const geom = f.geometry;
    if (!geom || (geom.type !== 'Polygon' && geom.type !== 'MultiPolygon')) continue;
    features.push({
      type: 'Feature',
      geometry: optimizeGeometry(geom, layer),
      properties: slimProperties(f.properties as Record<string, unknown> | null, layer),
    });
  }
  return { type: 'FeatureCollection', features };
}

async function convertZip(zipPath: string, layer: 'zcta' | 'tract'): Promise<FeatureCollection> {
  console.log(`  converting ${path.basename(zipPath)}…`);
  const raw = await convertToGeoJSON(
    zipPath,
    { zip: { tempDir: path.join(censusAdapterPaths.tiger, '.tmp', layer) } },
    { openShapefile, yauzl }
  );
  const optimized = optimizeFeatureCollection(raw, layer);
  console.log(`  → ${optimized.features.length} features`);
  return optimized;
}

function findTigerZip(layer: 'zcta' | 'tract'): string | null {
  if (!fs.existsSync(censusAdapterPaths.tiger)) return null;
  const pattern = layer === 'zcta' ? /zcta/i : /tract/i;
  const zips = fs
    .readdirSync(censusAdapterPaths.tiger)
    .filter((name) => name.endsWith('.zip') && pattern.test(name))
    .map((name) => path.join(censusAdapterPaths.tiger, name));

  if (zips.length === 0) return null;
  if (zips.length > 1) {
    console.warn(`  multiple ${layer} zips; using ${path.basename(zips[0])}`);
  }
  return zips[0];
}

export type IngestTigerGeoOptions = {
  zctaZip?: string;
  tractZip?: string;
  skipZcta?: boolean;
  skipTract?: boolean;
};

export async function ingestTigerGeo(options: IngestTigerGeoOptions = {}): Promise<void> {
  printSectionBox('Census TIGER', 'ingest shapefile → GeoJSON');
  console.log(`  ${c.dim('input')}   ${censusAdapterPaths.tiger}`);
  console.log(`  ${c.dim('output')}  adapters/census/data/{zcta,tract}/`);

  ensureDir(censusAdapterPaths.tiger);

  if (!options.skipZcta) {
    const zctaZip = options.zctaZip ?? findTigerZip('zcta');
    if (!zctaZip) {
      console.warn('  ⚠️  skip zcta: no *zcta*.zip in adapters/census/staging/tiger/');
      console.warn('      Download: https://www2.census.gov/geo/tiger/TIGER2024/ZCTA520/');
    } else {
      const fc = await convertZip(zctaZip, 'zcta');
      ensureDir(path.dirname(censusAdapterPaths.zctaAll));
      writeJson(censusAdapterPaths.zctaAll, fc);
      const mb = (fs.statSync(censusAdapterPaths.zctaAll).size / 1024 / 1024).toFixed(1);
      printSuccess(`${relFromRoot(censusAdapterPaths.zctaAll)} (${mb} MB)`);
    }
  }

  if (!options.skipTract) {
    const tractZip = options.tractZip ?? findTigerZip('tract');
    if (!tractZip) {
      console.warn('  ⚠️  skip tract: no *tract*.zip in adapters/census/staging/tiger/');
      console.warn('      Download: https://www2.census.gov/geo/tiger/TIGER2024/TRACT/');
    } else {
      const fc = await convertZip(tractZip, 'tract');
      ensureDir(path.dirname(censusAdapterPaths.tractAll));
      writeJson(censusAdapterPaths.tractAll, fc);
      const mb = (fs.statSync(censusAdapterPaths.tractAll).size / 1024 / 1024).toFixed(1);
      printSuccess(`${relFromRoot(censusAdapterPaths.tractAll)} (${mb} MB)`);
    }
  }

  printSuccess('tiger ingest complete', 'deprecated: yarn geo build geo (platform-geo) — prefer Globe CDN for shapes');
}
