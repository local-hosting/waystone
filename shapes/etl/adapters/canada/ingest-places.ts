/**
 * Convert Statistics Canada CSD boundaries → per-province GeoJSON.
 *
 * Input (first match):
 *   adapters/canada/staging/csd-all.geojson (or csd-{pr}.geojson)
 *   adapters/canada/staging/lcsd000b21a_e.zip (or CANADA_CSD_SHAPEFILE)
 * Output: adapters/canada/data/places/{pr}/all.json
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
import { convertToGeoJSON } from '../../src/formats/index.js';
import { relFromRoot } from '../../src/adapters/root.js';
import { canadaAdapterPaths, resolveCanadaCsdGeoJsonPath } from './paths.js';
import { provinceCodeFromPruid } from './provinces.js';
import { ensureDir, writeJson } from '../../src/fs/io.js';
import { printSectionBox, printSuccess } from '../../src/pipeline/section-box.js';
import { c } from '../../src/pipeline/terminal-color.js';
import type { CdnPlaceProperties } from '../../../app/types/place-properties.js';
import { withCanadaPlaceDivisionCode } from '../../../app/types/place-properties.js';

const GEO_PRECISION = 5;
export const CANADA_PLACE_SIMPLIFY_TOLERANCE_M = 75;
const simplifyPlace = simplifyGeometryMeters(CANADA_PLACE_SIMPLIFY_TOLERANCE_M);

type PolyFeature = Feature<Polygon | MultiPolygon>;

function pickString(props: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = props[key];
    if (value != null && String(value).trim() !== '') return String(value).trim();
  }
  return undefined;
}

function slimPlaceProperties(
  props: Record<string, unknown> | null,
  provinceCode: string
): CdnPlaceProperties | null {
  const raw = props ?? {};
  const name = pickString(raw, 'CSDNAME', 'CSDNAMEE', 'NAME', 'NAMELSAD');
  const geoid = pickString(raw, 'CSDUID', 'GEOID', 'GEOIDFP', 'GEOID20');
  if (!name || !geoid) return null;

  const digits = geoid.replace(/\D/g, '');
  const placefp = digits.slice(-5).padStart(5, '0');

  return withCanadaPlaceDivisionCode(provinceCode, {
    name,
    geoid: digits || geoid,
    placefp,
  });
}

function optimizeGeometry(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
  const simplified = simplifyPlace(geometry);
  return roundGeometry(simplified, GEO_PRECISION) as Polygon | MultiPolygon;
}

function optimizeFeatureCollection(
  fc: FeatureCollection,
  provinceCode: string
): FeatureCollection<Polygon | MultiPolygon, CdnPlaceProperties> {
  const features: Array<Feature<Polygon | MultiPolygon, CdnPlaceProperties>> = [];
  for (const feature of fc.features) {
    const geom = feature.geometry;
    if (!geom || (geom.type !== 'Polygon' && geom.type !== 'MultiPolygon')) continue;
    const properties = slimPlaceProperties(
      feature.properties as Record<string, unknown> | null,
      provinceCode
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

function resolveCsdZipPath(zipPath?: string): string {
  if (zipPath) return path.resolve(zipPath);
  if (process.env.CANADA_CSD_SHAPEFILE) return path.resolve(process.env.CANADA_CSD_SHAPEFILE);
  return canadaAdapterPaths.csdZip;
}

function resolveCsdGeoJsonPath(province?: string): string {
  return resolveCanadaCsdGeoJsonPath(province);
}

function isZipFile(filePath: string): boolean {
  if (!fs.existsSync(filePath)) return false;
  const fd = fs.openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(4);
    fs.readSync(fd, header, 0, 4, 0);
    return header[0] === 0x50 && header[1] === 0x4b;
  } finally {
    fs.closeSync(fd);
  }
}

async function readSourceFeatureCollection(
  provinceFilter: string | undefined
): Promise<FeatureCollection> {
  const geoJsonPath = resolveCsdGeoJsonPath(provinceFilter);
  if (fs.existsSync(geoJsonPath)) {
    const raw = JSON.parse(fs.readFileSync(geoJsonPath, 'utf8')) as FeatureCollection;
    if (raw?.type === 'FeatureCollection' && Array.isArray(raw.features)) {
      return raw;
    }
  }

  const zipPath = resolveCsdZipPath();
  if (!isZipFile(zipPath)) {
    throw new Error(
      `Missing CSD source — run: yarn shapes sync canada-csd${provinceFilter ? ` --province ${provinceFilter}` : ''}`
    );
  }

  return convertToGeoJSON(
    zipPath,
    { zip: { tempDir: path.join(canadaAdapterPaths.staging, '.tmp', 'csd') } },
    { openShapefile, yauzl }
  );
}

export type IngestCanadaPlacesOptions = {
  zipPath?: string;
  /** Limit ingest to one province code (e.g. qc). */
  province?: string;
};

export async function ingestCanadaPlaces(
  options: IngestCanadaPlacesOptions = {}
): Promise<number> {
  const provinceFilter = options.province?.trim().toLowerCase();

  printSectionBox('Canada CSD', 'ingest census subdivisions → GeoJSON');
  const geoJsonPath = resolveCsdGeoJsonPath(provinceFilter);
  const zipPath = resolveCsdZipPath(options.zipPath);
  const input = fs.existsSync(geoJsonPath) ? geoJsonPath : zipPath;
  console.log(`  ${c.dim('input')}   ${input}`);
  console.log(`  ${c.dim('output')}  ${relFromRoot(canadaAdapterPaths.places)}/{pr}/all.json`);

  ensureDir(canadaAdapterPaths.places);

  const raw = await readSourceFeatureCollection(provinceFilter);
  const byProvince = new Map<string, FeatureCollection>();

  for (const feature of raw.features) {
    const geom = feature.geometry;
    if (!geom || (geom.type !== 'Polygon' && geom.type !== 'MultiPolygon')) continue;
    const props = (feature.properties ?? {}) as Record<string, unknown>;
    const pruid = pickString(props, 'PRUID', 'PRUID20');
    let provinceCode = pruid ? provinceCodeFromPruid(pruid) : null;
    if (!provinceCode) {
      provinceCode = pickString(props, 'state')?.toLowerCase() ?? null;
    }
    if (!provinceCode) continue;
    if (provinceFilter && provinceCode !== provinceFilter) continue;

    const bucket = byProvince.get(provinceCode) ?? { type: 'FeatureCollection', features: [] };
    bucket.features.push(feature);
    byProvince.set(provinceCode, bucket);
  }

  let totalFeatures = 0;
  for (const [provinceCode, collection] of [...byProvince.entries()].sort(([a], [b]) =>
    a.localeCompare(b)
  )) {
    const optimized = optimizeFeatureCollection(collection, provinceCode);
    const outDir = path.join(canadaAdapterPaths.places, provinceCode);
    ensureDir(outDir);
    writeJson(path.join(outDir, 'all.json'), optimized);
    totalFeatures += optimized.features.length;
    console.log(`  → ${optimized.features.length} places (${provinceCode})`);
  }

  if (totalFeatures === 0) {
    console.warn('  ⚠️  no places ingested — re-run with --force to refresh MapServer download');
  }

  printSuccess('Canada CSD ingest done', `${totalFeatures.toLocaleString()} places`);
  return totalFeatures;
}
