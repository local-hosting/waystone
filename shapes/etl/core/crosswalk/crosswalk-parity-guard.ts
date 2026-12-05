/**
 * Build-time guard: tabular crosswalk (H3 / geohash) vs county Nielsen assignment.
 */

import * as fs from 'fs';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import { point } from '@turf/helpers';
import { cellToLatLng } from 'h3-js';
import { compactH3CellId, expandH3CellId } from '@local-hosting/waystone/h3';
import { readJson } from '../../src/fs/io.js';
import { canonicalDmaSlug } from '../../../app/layers/dma-slug.js';
import type { CountyFeature } from '../../src/types/county-feature.js';

export type CrosswalkParityMismatch = {
  kind: 'h3-missing' | 'h3-centroid' | 'geohash-dma' | 'county-table' | 'county-inverse';
  detail: Record<string, string | number | undefined>;
};

export type CrosswalkParityReport = {
  h3R5Cells: number;
  h3ToDmaCells: number;
  h3MissingDma: number;
  h3CentroidChecked: number;
  h3CentroidMismatch: number;
  geohashChecked: number;
  geohashMismatch: number;
  countyTableMismatch: number;
  countyInverseMismatch: number;
  samples: CrosswalkParityMismatch[];
};

export type CrosswalkParityTables = {
  h3R5ToZips: Record<string, string[]>;
  h3ToDma: Record<string, string>;
  countyToDma: Record<string, string>;
  dmaToCounties: Record<string, string[]>;
  geohashToDma?: Record<string, string>;
  geohashP8ToZips?: Record<string, string[]>;
  zipToH3?: Record<string, string>;
};

export type RunCrosswalkParityGuardOptions = {
  tables: CrosswalkParityTables;
  countiesPath?: string;
  counties?: GeoJSON.FeatureCollection;
  maxSamples?: number;
  h3SampleSize?: number;
};

function normalizeSlug(slug: string | undefined | null): string {
  return canonicalDmaSlug(String(slug ?? '').trim().toLowerCase());
}

function loadCounties(path: string): GeoJSON.FeatureCollection {
  const data = readJson<GeoJSON.FeatureCollection>(path);
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
    throw new Error(`crosswalk-parity-guard: invalid counties FeatureCollection at ${path}`);
  }
  return data;
}

function dmaFromCountyPoint(
  lat: number,
  lon: number,
  features: readonly CountyFeature[],
  countyToDma: Record<string, string>
): string | null {
  const pt = point([lon, lat]);
  for (const feature of features) {
    if (!feature.geometry) continue;
    if (!booleanPointInPolygon(pt, feature.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon)) {
      continue;
    }
    const fromProps = normalizeSlug(feature.properties?.dmaSlug);
    if (fromProps) return fromProps;
    const fips = String(feature.properties?.fips ?? '').trim();
    if (fips && countyToDma[fips]) return normalizeSlug(countyToDma[fips]);
  }
  return null;
}

function pushSample(
  samples: CrosswalkParityMismatch[],
  maxSamples: number,
  entry: CrosswalkParityMismatch
): void {
  if (samples.length < maxSamples) samples.push(entry);
}

function geohashToDmaViaZipChain(
  geohash: string,
  geohashP8ToZips: Record<string, string[]>,
  zipToH3: Record<string, string>,
  h3ToDma: Record<string, string>
): string | null {
  const zips = geohashP8ToZips[geohash] ?? [];
  for (const zip of zips) {
    const h3 = zipToH3[zip] ?? zipToH3[zip.padStart(5, '0')];
    if (!h3) continue;
    const dma = h3ToDma[compactH3CellId(h3)] ?? h3ToDma[h3];
    if (dma) return normalizeSlug(dma);
  }
  return null;
}

export function runCrosswalkParityGuard(
  options: RunCrosswalkParityGuardOptions
): CrosswalkParityReport {
  const maxSamples = options.maxSamples ?? 40;
  const samples: CrosswalkParityMismatch[] = [];
  const { tables } = options;

  const h3ToDma: Record<string, string> = {};
  for (const [cell, slug] of Object.entries(tables.h3ToDma)) {
    h3ToDma[compactH3CellId(cell)] = normalizeSlug(slug);
  }

  const countyToDma: Record<string, string> = {};
  for (const [fips, slug] of Object.entries(tables.countyToDma)) {
    countyToDma[fips] = normalizeSlug(slug);
  }

  let counties: readonly CountyFeature[] = [];
  if (options.counties) {
    counties = options.counties.features as CountyFeature[];
  } else if (options.countiesPath && fs.existsSync(options.countiesPath)) {
    counties = loadCounties(options.countiesPath).features as CountyFeature[];
  }

  const h3R5Keys = Object.keys(tables.h3R5ToZips);
  let h3MissingDma = 0;
  for (const raw of h3R5Keys) {
    const compact = compactH3CellId(raw);
    if (h3ToDma[compact]) continue;
    h3MissingDma += 1;
    pushSample(samples, maxSamples, {
      kind: 'h3-missing',
      detail: { cell: compact },
    });
  }

  let h3CentroidChecked = 0;
  let h3CentroidMismatch = 0;
  if (counties.length > 0) {
    const sampleSize = options.h3SampleSize ?? 0;
    const keys =
      sampleSize > 0 && sampleSize < h3R5Keys.length
        ? [...h3R5Keys]
            .sort(() => Math.random() - 0.5)
            .slice(0, sampleSize)
        : h3R5Keys;

    for (const raw of keys) {
      const compact = compactH3CellId(raw);
      const tabular = h3ToDma[compact];
      if (!tabular) continue;
      h3CentroidChecked += 1;
      const [lat, lon] = cellToLatLng(expandH3CellId(compact));
      const expected = dmaFromCountyPoint(lat, lon, counties, countyToDma);
      if (!expected || expected === tabular) continue;
      h3CentroidMismatch += 1;
      pushSample(samples, maxSamples, {
        kind: 'h3-centroid',
        detail: {
          cell: compact,
          tabular,
          county: expected,
          lat,
          lon,
        },
      });
    }
  }

  let geohashChecked = 0;
  let geohashMismatch = 0;
  const geohashToDma = tables.geohashToDma ?? {};
  const geohashP8ToZips = tables.geohashP8ToZips ?? {};
  const zipToH3 = tables.zipToH3 ?? {};
  if (Object.keys(geohashToDma).length > 0 && Object.keys(geohashP8ToZips).length > 0) {
    for (const [geohash, tabularRaw] of Object.entries(geohashToDma)) {
      const tabular = normalizeSlug(tabularRaw);
      geohashChecked += 1;
      const viaChain = geohashToDmaViaZipChain(geohash, geohashP8ToZips, zipToH3, h3ToDma);
      if (!viaChain || viaChain === tabular) continue;
      geohashMismatch += 1;
      pushSample(samples, maxSamples, {
        kind: 'geohash-dma',
        detail: { geohash, tabular, viaZipChain: viaChain },
      });
    }
  }

  let countyTableMismatch = 0;
  let countyInverseMismatch = 0;
  if (counties.length > 0) {
    for (const feature of counties) {
      const fips = String(feature.properties?.fips ?? '').trim();
      if (!fips) continue;
      const fromFeature = normalizeSlug(feature.properties?.dmaSlug);
      const fromTable = countyToDma[fips];
      if (fromFeature && fromTable && fromFeature !== fromTable) {
        countyTableMismatch += 1;
        pushSample(samples, maxSamples, {
          kind: 'county-table',
          detail: { fips, feature: fromFeature, table: fromTable },
        });
      }
    }
  }

  for (const [fips, dma] of Object.entries(countyToDma)) {
    const list = tables.dmaToCounties[dma] ?? [];
    if (list.includes(fips)) continue;
    countyInverseMismatch += 1;
    pushSample(samples, maxSamples, {
      kind: 'county-inverse',
      detail: { fips, dma },
    });
  }

  return {
    h3R5Cells: h3R5Keys.length,
    h3ToDmaCells: Object.keys(h3ToDma).length,
    h3MissingDma,
    h3CentroidChecked,
    h3CentroidMismatch,
    geohashChecked,
    geohashMismatch,
    countyTableMismatch,
    countyInverseMismatch,
    samples,
  };
}

export function formatCrosswalkParityReport(report: CrosswalkParityReport): string {
  const lines = [
    `h3-r5 cells: ${report.h3R5Cells}`,
    `h3→dma cells: ${report.h3ToDmaCells}`,
    `h3 missing dma: ${report.h3MissingDma}`,
    `h3 centroid checked: ${report.h3CentroidChecked}, mismatches: ${report.h3CentroidMismatch}`,
    `geohash checked: ${report.geohashChecked}, mismatches: ${report.geohashMismatch}`,
    `county feature vs table: ${report.countyTableMismatch}`,
    `county inverse (dma→counties): ${report.countyInverseMismatch}`,
  ];
  if (report.samples.length > 0) {
    lines.push('samples:', JSON.stringify(report.samples.slice(0, 10), null, 2));
  }
  return lines.join('\n');
}

export function crosswalkParityGuardFailed(report: CrosswalkParityReport): boolean {
  return (
    report.h3MissingDma > 0 ||
    report.h3CentroidMismatch > 0 ||
    report.geohashMismatch > 0 ||
    report.countyTableMismatch > 0 ||
    report.countyInverseMismatch > 0
  );
}
