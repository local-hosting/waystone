/**
 * Convert Census TIGER/Line national county shapefile → counties/all.json.
 *
 * Preserves dmaSlug/dmaName from the existing counties file by FIPS match, then
 * fills gaps from counties/index.json (survives TIGER vintages e.g. CT planning regions).
 *
 * Counties are rounded, then simplified once at the topology level (shared arcs)
 * for TopoJSON DMA dissolve in rebuild-dma.
 */

import * as path from 'path';
import { open as openShapefile } from 'shapefile';
import yauzl from 'yauzl';
import {
  roundGeometry,
  simplifyFeatureCollectionTopology,
  type Feature,
  type FeatureCollection,
  type MultiPolygon,
  type Polygon,
} from '@local-hosting/waystone/core';
import { convertToGeoJSON } from '../../../src/formats/index.js';
import { relFromRoot } from '../../../src/adapters/root.js';
import {
  applyCountyDmaFromIndex,
  buildFipsToDmaMap,
  collectDmaNamesFromCounties,
  loadCountyDmaIndex,
} from '../../../src/crosswalk/county-dma-index.js';
import { censusAdapterPaths } from '../paths.js';
import { ensureDir, readJson, writeJson } from '../../../src/fs/io.js';
import { printSectionBox, printSuccess } from '../../../src/pipeline/section-box.js';
import { c } from '../../../src/pipeline/terminal-color.js';
import type { CountyFeature } from '../../../src/types/county-feature.js';
import * as fs from 'node:fs';
import { resolveDmaReferenceIndexCandidates } from '../../../layers/market/schemes/dma/index.js';

const GEO_PRECISION = 5;
/** County admin boundaries — topology-level simplify preserves shared TIGER arcs. */
export const COUNTY_SIMPLIFY_TOLERANCE_M = 50;

const COUNTY_TOPO_OBJECT = 'counties';

function pickString(props: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = props[key];
    if (value != null && String(value).trim() !== '') return String(value).trim();
  }
  return undefined;
}

function countyFipsFromProps(props: Record<string, unknown> | null): string | undefined {
  const raw = props ?? {};
  const geoid = pickString(raw, 'GEOID20', 'GEOID', 'GEOIDFP');
  if (geoid && geoid.length >= 5) return geoid.slice(0, 5);
  const state = pickString(raw, 'STATEFP20', 'STATEFP');
  const county = pickString(raw, 'COUNTYFP20', 'COUNTYFP');
  if (state && county) return `${state.padStart(2, '0')}${county.padStart(3, '0')}`;
  return undefined;
}

function optimizeGeometry(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
  return roundGeometry(geometry, GEO_PRECISION) as Polygon | MultiPolygon;
}

function loadExistingCountyMeta(
  countiesPath: string
): Map<string, CountyFeature['properties']> {
  if (!fs.existsSync(countiesPath)) return new Map();
  const raw = readJson<{ features?: CountyFeature[] }>(countiesPath);
  const byFips = new Map<string, CountyFeature['properties']>();
  for (const feature of raw.features ?? []) {
    const fips = feature.properties?.fips;
    if (typeof fips === 'string' && fips.length === 5) {
      byFips.set(fips, { ...feature.properties });
    }
  }
  return byFips;
}

function loadFipsToDmaFromIndex(
  existingByFips: Map<string, CountyFeature['properties']>
): Map<string, { dmaSlug: string; dmaName: string }> {
  const indexPath = resolveDmaReferenceIndexCandidates().find((candidate) => fs.existsSync(candidate))
    ?? path.join(censusAdapterPaths.counties, 'index.json');
  const index = loadCountyDmaIndex(indexPath);
  if (!index) return new Map();
  const dmaNames = collectDmaNamesFromCounties(
    [...existingByFips.values()].map((properties) => ({ properties }))
  );
  return buildFipsToDmaMap(index, dmaNames);
}

function optimizeFeatureCollection(
  fc: FeatureCollection,
  existingByFips: Map<string, CountyFeature['properties']>,
  fipsToDma: Map<string, { dmaSlug: string; dmaName: string }>
): FeatureCollection<Polygon | MultiPolygon, CountyFeature['properties']> {
  const features: CountyFeature[] = [];
  let indexFilled = 0;
  for (const feature of fc.features) {
    const geom = feature.geometry;
    if (!geom || (geom.type !== 'Polygon' && geom.type !== 'MultiPolygon')) continue;

    const fips = countyFipsFromProps(feature.properties as Record<string, unknown> | null);
    if (!fips) continue;

    const existing = existingByFips.get(fips);
    const countyName =
      existing?.countyName ??
      pickString(feature.properties as Record<string, unknown>, 'NAME', 'NAMELSAD') ??
      fips;

    const hadDma = Boolean(existing?.dmaSlug?.trim());
    const properties = applyCountyDmaFromIndex(
      {
        ...(existing ?? {}),
        fips,
        countyName,
      },
      fipsToDma
    );
    if (!hadDma && properties.dmaSlug) indexFilled++;

    features.push({
      type: 'Feature',
      geometry: optimizeGeometry(geom),
      properties,
    });
  }
  if (indexFilled > 0) {
    console.log(`  → ${indexFilled} counties assigned dma from index.json`);
  }

  const rounded: FeatureCollection<Polygon | MultiPolygon, CountyFeature['properties']> = {
    type: 'FeatureCollection',
    features: features.map((feature) => ({
      ...feature,
      geometry: optimizeGeometry(feature.geometry),
    })),
  };

  if (COUNTY_SIMPLIFY_TOLERANCE_M <= 0) {
    return rounded;
  }

  const simplified = simplifyFeatureCollectionTopology(
    rounded,
    COUNTY_TOPO_OBJECT,
    COUNTY_SIMPLIFY_TOLERANCE_M
  );

  return {
    type: 'FeatureCollection',
    features: simplified.features.map((feature) => ({
      ...feature,
      geometry: roundGeometry(feature.geometry, GEO_PRECISION) as Polygon | MultiPolygon,
    })),
  };
}

async function convertCountyZip(zipPath: string): Promise<FeatureCollection> {
  console.log(`  converting ${path.basename(zipPath)}…`);
  const raw = await convertToGeoJSON(
    zipPath,
    { zip: { tempDir: path.join(censusAdapterPaths.tiger, '.tmp', 'county') } },
    { openShapefile, yauzl }
  );
  const existingByFips = loadExistingCountyMeta(censusAdapterPaths.countiesAll);
  const fipsToDma = loadFipsToDmaFromIndex(existingByFips);
  const optimized = optimizeFeatureCollection(raw, existingByFips, fipsToDma);
  console.log(
    `  → ${optimized.features.length} counties (${existingByFips.size} dma meta merged)`
  );
  return optimized;
}

function findCountyZip(): string | null {
  if (!fs.existsSync(censusAdapterPaths.tiger)) return null;
  const zips = fs
    .readdirSync(censusAdapterPaths.tiger)
    .filter((name) => name.endsWith('.zip') && /county/i.test(name))
    .map((name) => path.join(censusAdapterPaths.tiger, name));
  if (zips.length === 0) return null;
  if (zips.length > 1) {
    console.warn(`  multiple county zips; using ${path.basename(zips[0])}`);
  }
  return zips[0];
}

export type IngestTigerCountyOptions = {
  countyZip?: string;
};

export async function ingestTigerCounties(
  options: IngestTigerCountyOptions = {}
): Promise<number> {
  printSectionBox('Census TIGER', 'ingest county shapefile → GeoJSON');
  console.log(`  ${c.dim('input')}   ${censusAdapterPaths.tiger}`);
  console.log(`  ${c.dim('output')}  ${relFromRoot(censusAdapterPaths.countiesAll)}`);

  ensureDir(censusAdapterPaths.tiger);
  ensureDir(censusAdapterPaths.counties);

  const countyZip = options.countyZip ?? findCountyZip();
  if (!countyZip) {
    console.warn('  ⚠️  no *county*.zip in adapters/census/staging/tiger/');
    console.warn('      Download: yarn shapes download tiger-county');
    return 0;
  }

  const fc = await convertCountyZip(countyZip);
  writeJson(censusAdapterPaths.countiesAll, fc);
  const mb = (fs.statSync(censusAdapterPaths.countiesAll).size / 1024 / 1024).toFixed(1);
  printSuccess(
    `${relFromRoot(censusAdapterPaths.countiesAll)} (${mb} MB, ${fc.features.length} counties)`
  );
  return fc.features.length;
}
