/**
 * Assign each Nielsen DMA slug to one of GEOREF_US_REGIONS.
 *
 * Assignment order (first match wins):
 * 1. Explicit slug overrides (`dma-region-overrides.json`)
 * 2. Primary state from Nielsen market name (e.g. "Austin, TX")
 * 3. County plurality with deterministic tie-break
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { nielsenAdapterPaths } from '../../adapters/nielsen/paths.js';
import { readJson } from '../fs/io.js';
import { GEOREF_BUILD, GEOREF_COUNTIES_DIR } from '../repo-paths.js';
import {
  GEOREF_US_REGIONS,
  type GeorefUsRegionId,
  isGeorefUsRegionId,
  normalizeGeorefRegionId,
} from '../types/georef-regions.js';
import {
  buildDmaToCountiesFromIndex,
  canonicalDmaSlug,
} from './county-dma-index.js';
import { regionForStateAbbr, regionForStateFips } from './region-from-state.js';

export { regionForStateFips } from './region-from-state.js';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const OVERRIDES_PATH = path.join(MODULE_DIR, 'dma-region-overrides.json');

export type DmaRegionMap = Record<string, GeorefUsRegionId>;

export type BuildDmaRegionMapOptions = {
  crosswalksDir?: string;
  countiesIndexPath?: string;
  nielsenDataDir?: string;
  /** When true (default), fail if any Nielsen slug lacks a region assignment. */
  requireFullCoverage?: boolean;
};

function stateFipsFromCounty(countyFips: string): string {
  return String(countyFips).padStart(5, '0').slice(0, 2);
}

export function listNielsenDmaSlugs(nielsenDataDir = nielsenAdapterPaths.data): string[] {
  if (!fs.existsSync(nielsenDataDir)) return [];
  return fs
    .readdirSync(nielsenDataDir)
    .filter((name) => name.endsWith('.json') && name !== 'index.json')
    .map((name) => canonicalDmaSlug(name.replace(/\.json$/i, '')))
    .sort();
}

export function loadDmaRegionOverrides(
  overridesPath = OVERRIDES_PATH
): Record<string, GeorefUsRegionId> {
  if (!fs.existsSync(overridesPath)) return {};
  const raw = readJson<Record<string, string>>(overridesPath);
  const out: Record<string, GeorefUsRegionId> = {};
  for (const [slug, region] of Object.entries(raw)) {
    const normalized = normalizeGeorefRegionId(region);
    if (!normalized) {
      throw new Error(`dma-region-overrides: invalid region "${region}" for ${slug}`);
    }
    out[canonicalDmaSlug(slug)] = normalized;
  }
  return out;
}

/** First USPS state abbreviation after a comma in the Nielsen display name. */
export function inferRegionFromMarketName(name: string): GeorefUsRegionId | null {
  const match = name.match(/,\s*([A-Z]{2})\b/);
  if (!match) return null;
  return regionForStateAbbr(match[1]!);
}

export function regionByCountyPlurality(counties: readonly string[]): GeorefUsRegionId | null {
  if (!counties.length) return null;
  const counts = new Map<GeorefUsRegionId, number>();
  for (const county of counties) {
    const region = regionForStateFips(stateFipsFromCounty(county));
    counts.set(region, (counts.get(region) ?? 0) + 1);
  }
  let best: GeorefUsRegionId = 'midwest';
  let bestN = -1;
  for (const region of GEOREF_US_REGIONS) {
    const n = counts.get(region) ?? 0;
    if (n > bestN || (n === bestN && region.localeCompare(best) < 0)) {
      best = region;
      bestN = n;
    }
  }
  return best;
}

export function assignDmaRegion(
  slug: string,
  options: {
    counties: readonly string[];
    marketName?: string;
    overrides?: Readonly<Record<string, GeorefUsRegionId>>;
  }
): GeorefUsRegionId {
  const canonical = canonicalDmaSlug(slug);
  const override = options.overrides?.[canonical];
  if (override) return override;

  const fromName = options.marketName ? inferRegionFromMarketName(options.marketName) : null;
  if (fromName) return fromName;

  const fromCounties = regionByCountyPlurality(options.counties);
  if (fromCounties) return fromCounties;

  return 'midwest';
}

export function assertDmaRegionMapCoverage(
  map: DmaRegionMap,
  slugs: readonly string[]
): void {
  const missing = slugs.filter((slug) => !map[canonicalDmaSlug(slug)]);
  if (missing.length > 0) {
    throw new Error(`dma-region: missing assignment for ${missing.join(', ')}`);
  }
  for (const region of Object.values(map)) {
    if (!isGeorefUsRegionId(region)) {
      throw new Error(`dma-region: invalid region id "${region}"`);
    }
  }
}

export function loadDmaToCounties(
  crosswalksDir = path.join(GEOREF_BUILD, 'crosswalks'),
  countiesIndexPath = path.join(GEOREF_COUNTIES_DIR, 'index.json')
): Record<string, string[]> {
  const crosswalkPath = path.join(crosswalksDir, 'dma-to-counties.json');
  if (fs.existsSync(crosswalkPath)) {
    return readJson<Record<string, string[]>>(crosswalkPath);
  }
  if (!fs.existsSync(countiesIndexPath)) {
    return {};
  }
  return buildDmaToCountiesFromIndex(countiesIndexPath);
}

export function buildDmaRegionMap(options: BuildDmaRegionMapOptions = {}): DmaRegionMap {
  const crosswalksDir = options.crosswalksDir ?? path.join(GEOREF_BUILD, 'crosswalks');
  const nielsenDataDir = options.nielsenDataDir ?? nielsenAdapterPaths.data;
  const requireFullCoverage = options.requireFullCoverage ?? true;

  const dmaToCounties = loadDmaToCounties(
    crosswalksDir,
    options.countiesIndexPath ?? path.join(GEOREF_COUNTIES_DIR, 'index.json')
  );
  const overrides = loadDmaRegionOverrides();
  const slugs = listNielsenDmaSlugs(nielsenDataDir);

  const marketNames = new Map<string, string>();
  const indexPath = path.join(nielsenDataDir, 'index.json');
  if (fs.existsSync(indexPath)) {
    const index = readJson<{ items?: Array<{ slug?: string; name?: string }> }>(indexPath);
    for (const item of index.items ?? []) {
      const slug = canonicalDmaSlug(String(item.slug ?? '').trim());
      const name = String(item.name ?? '').trim();
      if (slug && name) marketNames.set(slug, name);
    }
  }

  const map: DmaRegionMap = {};
  for (const slug of slugs) {
    map[slug] = assignDmaRegion(slug, {
      counties: dmaToCounties[slug] ?? [],
      marketName: marketNames.get(slug),
      overrides,
    });
  }

  if (requireFullCoverage) {
    assertDmaRegionMapCoverage(map, slugs);
  }

  return map;
}

export function writeDmaRegionMap(
  map: DmaRegionMap,
  outPath = path.join(GEOREF_BUILD, 'crosswalks/dma-region.json')
): void {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(map, null, 2)}\n`, 'utf8');
}

export function readDmaRegionMap(
  crosswalksDir = path.join(GEOREF_BUILD, 'crosswalks')
): DmaRegionMap {
  const filePath = path.join(crosswalksDir, 'dma-region.json');
  if (!fs.existsSync(filePath)) {
    return buildDmaRegionMap({ crosswalksDir });
  }
  const raw = readJson<Record<string, string>>(filePath);
  const map: DmaRegionMap = {};
  for (const [dma, region] of Object.entries(raw)) {
    const normalized = normalizeGeorefRegionId(region);
    if (normalized) map[dma] = normalized;
  }
  return map;
}
