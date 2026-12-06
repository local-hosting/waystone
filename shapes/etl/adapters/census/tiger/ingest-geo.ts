/**
 * Convert Census TIGER/Line shapefile ZIPs → GeoJSON for CDN export.
 *
 * Input:  adapters/census/staging/tiger/*.zip
 * Output: adapters/census/data/{zcta|tract}/all.json
 *
 * Does NOT convert:
 * - tab20_zcta520_tabblock20_natl.txt (block→ZCTA crosswalk, no geometry)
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
import { convertToGeoJSONStream } from '../../../src/formats/index.js';
import { relFromRoot } from '../../../src/adapters/root.js';
import { censusAdapterPaths } from '../paths.js';
import { ensureDir } from '../../../src/fs/io.js';
import { printSectionBox, printSuccess } from '../../../src/pipeline/section-box.js';
import { c } from '../../../src/pipeline/terminal-color.js';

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

/** @deprecated Use censusAdapterPaths.zctaAll */
export const TIGER_ZCTA_OUT = censusAdapterPaths.zctaAll;
/** @deprecated Use censusAdapterPaths.tractAll */
export const TIGER_TRACT_OUT = censusAdapterPaths.tractAll;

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


async function* optimizeFeatureStream(
  raw: AsyncIterable<Feature>,
  layer: 'zcta' | 'tract'
): AsyncGenerator<PolyFeature> {
  for await (const feature of raw) {
    const geom = feature.geometry;
    if (!geom || (geom.type !== 'Polygon' && geom.type !== 'MultiPolygon')) continue;
    yield {
      type: 'Feature',
      geometry: optimizeGeometry(geom, layer),
      properties: slimProperties(feature.properties as Record<string, unknown> | null, layer),
    };
  }
}

async function writeFeatureCollectionStream(
  outPath: string,
  features: AsyncIterable<PolyFeature>
): Promise<number> {
  let count = 0;
  await new Promise<void>((resolve, reject) => {
    const stream = fs.createWriteStream(outPath, { encoding: 'utf8' });
    stream.on('error', reject);
    stream.on('finish', () => resolve());

    void (async () => {
      try {
        stream.write('{"type":"FeatureCollection","features":[');
        for await (const feature of features) {
          if (count > 0) stream.write(',');
          stream.write(JSON.stringify(feature));
          count += 1;
          if (count % 2000 === 0) {
            console.log(`  … ${count.toLocaleString()} features`);
          }
        }
        stream.write(']}');
        stream.end();
      } catch (error) {
        stream.destroy(error instanceof Error ? error : new Error(String(error)));
      }
    })();
  });
  return count;
}

async function convertZip(zipPath: string, layer: 'zcta' | 'tract'): Promise<number> {
  console.log(`  converting ${path.basename(zipPath)}…`);
  const tempDir = path.join(censusAdapterPaths.tiger, '.tmp', layer);
  try {
    const raw = convertToGeoJSONStream(
      zipPath,
      { zip: { tempDir } },
      { openShapefile, yauzl }
    );
    const optimized = optimizeFeatureStream(raw, layer);
    ensureDir(path.dirname(layer === 'zcta' ? censusAdapterPaths.zctaAll : censusAdapterPaths.tractAll));
    const outPath = layer === 'zcta' ? censusAdapterPaths.zctaAll : censusAdapterPaths.tractAll;
    const count = await writeFeatureCollectionStream(outPath, optimized);
    console.log(`  → ${count.toLocaleString()} features`);
    return count;
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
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
  console.log(`  ${c.dim('output')}  data/ingest/census/{zcta,tract}/all.json`);

  ensureDir(censusAdapterPaths.tiger);

  if (!options.skipZcta) {
    const zctaZip = options.zctaZip ?? findTigerZip('zcta');
    if (!zctaZip) {
      console.warn('  ⚠️  skip zcta: no *zcta*.zip in adapters/census/staging/tiger/');
      console.warn('      Download: https://www2.census.gov/geo/tiger/TIGER2024/ZCTA520/');
    } else {
      await convertZip(zctaZip, 'zcta');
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
      await convertZip(tractZip, 'tract');
      const mb = (fs.statSync(censusAdapterPaths.tractAll).size / 1024 / 1024).toFixed(1);
      printSuccess(`${relFromRoot(censusAdapterPaths.tractAll)} (${mb} MB)`);
    }
  }

  printSuccess('tiger ingest complete', 'run yarn build to export shapes to Globe CDN');
}
