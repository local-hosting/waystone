/**
 * Fill gaps in h3→dma so every h3-r5 cell with ZIP coverage gets a DMA slug.
 */

import * as fs from 'fs';
import * as path from 'path';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import { point } from '@turf/helpers';
import { cellToLatLng, gridDisk } from 'h3-js';
import { compactH3CellId, expandH3CellId } from '@local-hosting/waystone/h3';
import { readJson } from '../../src/fs/io.js';
import { canonicalDmaSlug } from '../../../app/layers/dma-slug.js';
import type { CountyFeature } from '../../src/types/county-feature.js';
import { shortPath, stepLog } from '../../src/pipeline/log.js';
import { GEO_PIPELINE_ROOT } from '../../src/repo-paths.js';

export type CompleteH3ToDmaOptions = {
  h3R5ToZips: Record<string, string[]>;
  h3ToDma: Record<string, string>;
  countiesPath: string;
  countyToDma: Record<string, string>;
  zipToH3?: Record<string, string>;
};

function normalizeDma(slug: string | undefined | null): string {
  return canonicalDmaSlug(String(slug ?? '').trim().toLowerCase());
}

function compactH3ToDmaKeys(map: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [cell, slug] of Object.entries(map)) {
    const compact = compactH3CellId(cell);
    const dma = normalizeDma(slug);
    if (dma) out[compact] = dma;
  }
  return out;
}

export function flattenCountyToDmaJson(
  data: Record<string, { dmaSlug?: string } | string>
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [fips, row] of Object.entries(data)) {
    if (typeof row === 'string') out[fips] = normalizeDma(row);
    else if (row?.dmaSlug) out[fips] = normalizeDma(row.dmaSlug);
  }
  return out;
}

function buildZipToDma(dmaToZips: Record<string, string[]>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [dmaRaw, zips] of Object.entries(dmaToZips)) {
    const dma = normalizeDma(dmaRaw);
    if (!dma) continue;
    for (const zip of zips) {
      const key = zip.trim();
      if (!key) continue;
      if (!out[key]) out[key] = dma;
      const padded = key.padStart(5, '0');
      if (!out[padded]) out[padded] = dma;
    }
  }
  return out;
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
    const fromProps = normalizeDma(feature.properties?.dmaSlug);
    if (fromProps) return fromProps;
    const fips = String(feature.properties?.fips ?? '').trim();
    if (fips && countyToDma[fips]) return countyToDma[fips];
  }
  return null;
}

function dmaForZipFromH3Index(
  zips: readonly string[],
  h3R5ToZips: Record<string, string[]>,
  h3ToDma: Record<string, string>
): string | null {
  for (const zip of zips) {
    const key = zip.trim();
    if (!key) continue;
    for (const [raw, zipList] of Object.entries(h3R5ToZips)) {
      if (!zipList.includes(key)) continue;
      const dma = h3ToDma[compactH3CellId(raw)];
      if (dma) return dma;
    }
  }
  return null;
}

function dmaFromZipPrimaryH3(
  zips: readonly string[],
  zipToH3: Record<string, string>,
  h3ToDma: Record<string, string>
): string | null {
  for (const zip of zips) {
    const key = zip.trim();
    const h3 = zipToH3[key] ?? zipToH3[key.padStart(5, '0')];
    if (!h3) continue;
    const dma = h3ToDma[compactH3CellId(h3)] ?? h3ToDma[h3];
    if (dma) return dma;
  }
  return null;
}

function dmaFromZips(zips: readonly string[], zipToDma: Record<string, string>): string | null {
  for (const zip of zips) {
    const key = zip.trim();
    const dma = zipToDma[key] ?? zipToDma[key.padStart(5, '0')];
    if (dma) return dma;
  }
  return null;
}

function dmaFromNeighborCells(
  compact: string,
  h3ToDma: Record<string, string>,
  maxRing = 8
): string | null {
  const expanded = expandH3CellId(compact);
  for (let ring = 1; ring <= maxRing; ring += 1) {
    for (const neighbor of gridDisk(expanded, ring)) {
      const dma = h3ToDma[compactH3CellId(neighbor)];
      if (dma) return dma;
    }
  }
  return null;
}

/** Prefer derived shape counties on CDN; fall back to normalized census counties. */
export function resolveCountiesPathForCodegen(usCrosswalkBuild: string): string {
  const derived = path.join(usCrosswalkBuild, 'shapes/counties/all.json');
  if (fs.existsSync(derived)) return derived;
  const normalized = path.join(usCrosswalkBuild, 'normalized/counties/all.json');
  if (fs.existsSync(normalized)) return normalized;
  return derived;
}

export function completeH3ToDmaMap(options: CompleteH3ToDmaOptions): Record<string, string> {
  const log = stepLog('codegen', 'h3-to-dma-enrich');
  const out = compactH3ToDmaKeys(options.h3ToDma);
  const zipToH3 = options.zipToH3 ?? {};
  const h3Keys = Object.keys(options.h3R5ToZips);

  let countyFilled = 0;
  let zipFilled = 0;
  let neighborFilled = 0;

  let counties: readonly CountyFeature[] = [];
  if (fs.existsSync(options.countiesPath)) {
    const collection = readJson<{ features: CountyFeature[] }>(options.countiesPath);
    counties = collection.features ?? [];
  }

  for (const raw of h3Keys) {
    const compact = compactH3CellId(raw);
    if (out[compact]) continue;

    if (counties.length > 0) {
      const [lat, lon] = cellToLatLng(expandH3CellId(compact));
      const dma = dmaFromCountyPoint(lat, lon, counties, options.countyToDma);
      if (dma) {
        out[compact] = dma;
        countyFilled += 1;
        continue;
      }
    }

    const zips = options.h3R5ToZips[raw] ?? options.h3R5ToZips[compact] ?? [];
    const fromZipIndex = dmaForZipFromH3Index(zips, options.h3R5ToZips, out);
    if (fromZipIndex) {
      out[compact] = fromZipIndex;
      zipFilled += 1;
      continue;
    }
    const fromZipPrimary = dmaFromZipPrimaryH3(zips, zipToH3, out);
    if (fromZipPrimary) {
      out[compact] = fromZipPrimary;
      zipFilled += 1;
      continue;
    }

  }

  for (let pass = 0; pass < 4; pass += 1) {
    let filledThisPass = 0;
    for (const raw of h3Keys) {
      const compact = compactH3CellId(raw);
      if (out[compact]) continue;
      const fromNeighbor = dmaFromNeighborCells(compact, out, 8);
      if (!fromNeighbor) continue;
      out[compact] = fromNeighbor;
      neighborFilled += 1;
      filledThisPass += 1;
    }
    if (filledThisPass === 0) break;
  }

  const missing = h3Keys.filter((raw) => !out[compactH3CellId(raw)]).length;
  log.line(
    `h3→dma complete: county +${countyFilled}, zip +${zipFilled}, neighbor +${neighborFilled}, missing ${missing} (${shortPath(options.countiesPath, GEO_PIPELINE_ROOT)})`
  );

  return out;
}
