/**
 * County FIPS → Nielsen DMA slug crosswalk (`etl/layers/market/schemes/dma/reference/county-to-dma.json` or ingest `counties/index.json`).
 */

import * as fs from 'fs';
import { readJson } from '../fs/io.js';
import {
  canonicalDmaSlug,
  slugToDmaDisplayName,
} from '../../../app/layers/dma-slug.js';

export { canonicalDmaSlug, slugToDmaDisplayName };

/** TIGER 2024+ Connecticut planning regions (replace legacy 09001–09015 counties). */
export const CT_PLANNING_REGION_FIPS = [
  '09110',
  '09120',
  '09130',
  '09140',
  '09150',
  '09160',
  '09170',
  '09180',
  '09190',
] as const;

export type CountyDmaIndex = Record<string, readonly string[]>;

export type FipsDmaAssignment = {
  dmaSlug: string;
  dmaName: string;
};

/** DMA slug → county FIPS list from `counties/index.json` (canonical slugs). */
export function buildDmaToCountiesFromIndex(indexPath: string): Record<string, string[]> {
  const index = loadCountyDmaIndex(indexPath);
  if (!index) {
    throw new Error(`missing county DMA index at ${indexPath}`);
  }
  const out: Record<string, string[]> = {};
  for (const [slug, fipsList] of Object.entries(index)) {
    out[slug] = [...fipsList];
  }
  return out;
}

export function loadCountyDmaIndex(indexPath: string): CountyDmaIndex | null {
  if (!fs.existsSync(indexPath)) return null;
  const raw = readJson<Record<string, string[]>>(indexPath);
  const index: CountyDmaIndex = {};
  for (const [slug, fipsList] of Object.entries(raw)) {
    const canonical = canonicalDmaSlug(slug);
    const merged = new Set(index[canonical] ?? []);
    for (const fips of fipsList) {
      const key = String(fips).trim();
      if (key.length === 5) merged.add(key);
    }
    index[canonical] = [...merged].sort();
  }
  return index;
}

export function buildFipsToDmaMap(
  index: CountyDmaIndex,
  dmaNamesBySlug: ReadonlyMap<string, string> = new Map()
): Map<string, FipsDmaAssignment> {
  const byFips = new Map<string, FipsDmaAssignment>();
  for (const [slug, fipsList] of Object.entries(index)) {
    const dmaSlug = canonicalDmaSlug(slug);
    const dmaName = dmaNamesBySlug.get(dmaSlug) ?? slugToDmaDisplayName(dmaSlug);
    for (const fips of fipsList) {
      byFips.set(fips, { dmaSlug, dmaName });
    }
  }
  return byFips;
}

export function collectDmaNamesFromCounties(
  features: readonly { properties?: { dmaSlug?: string; dmaName?: string } }[]
): Map<string, string> {
  const names = new Map<string, string>();
  for (const feature of features) {
    const slug = feature.properties?.dmaSlug?.trim().toLowerCase();
    const name = feature.properties?.dmaName?.trim();
    if (slug && name) names.set(canonicalDmaSlug(slug), name);
  }
  return names;
}

export function applyCountyDmaFromIndex(
  properties: { fips: string; countyName: string; dmaSlug?: string; dmaName?: string },
  fipsToDma: ReadonlyMap<string, FipsDmaAssignment>
): { fips: string; countyName: string; dmaSlug?: string; dmaName?: string } {
  const assignment = fipsToDma.get(properties.fips);
  if (assignment) {
    return {
      ...properties,
      dmaSlug: assignment.dmaSlug,
      dmaName: assignment.dmaName,
    };
  }
  if (properties.dmaSlug?.trim()) {
    const slug = canonicalDmaSlug(properties.dmaSlug);
    return {
      ...properties,
      dmaSlug: slug,
      dmaName: properties.dmaName ?? slugToDmaDisplayName(slug),
    };
  }
  return properties;
}
