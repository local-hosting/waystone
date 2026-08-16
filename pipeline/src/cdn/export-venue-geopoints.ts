/**
 * Export anonymous venue H3 cell sets to Globe CDN.
 * Source: places-data build/{external|public}/venues/{brand}/index.json (redacted on export)
 *
 * Public layout:
 *   /us/venues                                   — type catalog (browse)
 *   /us/venues/types/{type}/cells.json         — H3 cell set (map boot)
 *   /us/venues/types/{type}                    — per-type H3 browse catalog
 *   /us/venues/h3/{h3}                         — cell atom (GeoJSON FeatureCollection)
 *
 * Labeled brand indexes stay on entitled places-data / lockers — not exported here.
 */

import * as fs from 'fs';
import * as path from 'path';
import { validateGeoJSON } from '@corio-platforms/geokit/geojson';
import type { GlobeCdnAssetEntry, GlobeCdnCatalogIndex } from '@corio-platforms/globe-static/types';
import {
  globeCountryRelPath,
  globeVenueTypeBrowseUrl,
  globeVenueTypeCellsUrl,
} from '@corio-platforms/globe-static/paths/node';
import { writeJson } from '../fs/io.js';
import { GEO_PIPELINE_ROOT } from '../paths.js';
import { partitionFeaturesByGeotype } from '@corio-platforms/geotypes';
import {
  dedupePublicVenueFeatures,
  redactPublicVenueFeature,
  type PublicVenuePointFeature,
  type RawVenuePointFeature,
} from './redact-public-venue.js';
import {
  buildTypeCatalogEntry,
  buildTypeCellCatalogEntries,
  writeCatalogIndex,
  writeVenueH3Atom,
  writeVenueH3CellSet,
} from './venue-h3-cells.js';

export type ExportVenueGeopointsOptions = {
  sourceDir: string;
  destRoot: string;
  /** Validate FeatureCollection + Point geometries (default: true). */
  validate?: boolean;
};

export type VenueBrandMeta = {
  slug: string;
  featureCount: number;
  geotypes: string[];
};

export type VenueGeotypeMeta = {
  slug: string;
  featureCount: number;
  brands: string[];
};

export type VenueGeopointsCatalogV4 = {
  version: 4;
  label: string;
  count: number;
  entries: GlobeCdnCatalogIndex['entries'];
};

type VenueFeature = RawVenuePointFeature;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readFeatureCollection(
  srcFile: string,
  label: string,
  validate: boolean
): VenueFeature[] {
  const raw = JSON.parse(fs.readFileSync(srcFile, 'utf8')) as unknown;
  if (validate) {
    const err = assertVenueGeopointsDocument(raw, label);
    if (err) throw new Error(`cdn export venues: ${err}`);
  }
  if (!isRecord(raw) || !Array.isArray(raw.features)) return [];
  return raw.features as VenueFeature[];
}

function assertVenueGeopointsDocument(raw: unknown, label: string): string | null {
  if (!isRecord(raw) || raw.type !== 'FeatureCollection') {
    return `${label}: expected FeatureCollection`;
  }
  const features = raw.features;
  if (!Array.isArray(features)) {
    return `${label}: missing features array`;
  }
  const result = validateGeoJSON(raw);
  if (!result.valid) {
    return result.error ?? `${label}: invalid GeoJSON`;
  }
  for (let i = 0; i < features.length; i++) {
    const feature = features[i];
    if (!isRecord(feature) || feature.type !== 'Feature') {
      return `${label}: feature[${i}] is not a Feature`;
    }
    const geometry = feature.geometry;
    if (!isRecord(geometry) || geometry.type !== 'Point') {
      return `${label}: feature[${i}] geometry must be Point`;
    }
  }
  return null;
}

function cellsFromFeatures(features: PublicVenuePointFeature[]): string[] {
  return features.map((f) => f.properties.h3).sort();
}

function placesDataVenueDirs(buildRoot: string): string[] {
  return ['external', 'public'].map((tier) => path.join(buildRoot, tier, 'venues'));
}

function hasVenueBrandIndexes(dir: string): boolean {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return false;
  return listVenueBrandDirs(dir).length > 0;
}

/** Resolve places-data venues build directory (external preferred; public often omitted). */
export function resolvePlacesDataVenuesDir(): string | null {
  const envVenues = process.env.PLACES_DATA_VENUES_DIR?.trim();
  const envRoot = process.env.PLACES_DATA_BUILD?.trim();
  const siblingPlacesBuild = path.resolve(GEO_PIPELINE_ROOT, '../../../places-data/build');
  const siblingScFeedsBuild = path.resolve(GEO_PIPELINE_ROOT, '../../../sc-feeds/build');
  const candidates = [
    envVenues,
    ...(envRoot ? placesDataVenueDirs(envRoot) : []),
    ...placesDataVenueDirs(siblingPlacesBuild),
    ...placesDataVenueDirs(siblingScFeedsBuild),
    ...placesDataVenueDirs(path.resolve(process.cwd(), '../../places-data/build')),
    ...placesDataVenueDirs(path.resolve(process.cwd(), '../places-data/build')),
    ...placesDataVenueDirs(path.resolve(process.cwd(), '../../sc-feeds/build')),
    ...placesDataVenueDirs(path.resolve(process.cwd(), '../sc-feeds/build')),
  ].filter((value): value is string => Boolean(value?.trim()));

  for (const dir of candidates) {
    if (hasVenueBrandIndexes(dir)) return dir;
  }
  return null;
}

export function listVenueBrandDirs(sourceDir: string): string[] {
  return fs
    .readdirSync(sourceDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name.toLowerCase())
    .filter((slug) => fs.existsSync(path.join(sourceDir, slug, 'index.json')))
    .sort();
}

export function exportVenueGeopoints(options: ExportVenueGeopointsOptions): {
  assets: GlobeCdnAssetEntry[];
  brands: VenueBrandMeta[];
  geotypes: VenueGeotypeMeta[];
} {
  const { sourceDir, destRoot } = options;
  const validate = options.validate ?? true;

  if (!fs.existsSync(sourceDir)) {
    throw new Error(`cdn export: missing venue source dir ${sourceDir}`);
  }

  const brands = listVenueBrandDirs(sourceDir);
  if (brands.length === 0) {
    throw new Error(`cdn export: no venue brand indexes in ${sourceDir}`);
  }

  const assets: GlobeCdnAssetEntry[] = [];
  const brandMeta: VenueBrandMeta[] = [];
  const typeFeatures = new Map<string, PublicVenuePointFeature[]>();
  const typeBrands = new Map<string, Set<string>>();
  const globalH3Types = new Map<string, Set<string>>();

  const venuesRoot = path.join(destRoot, globeCountryRelPath('us', 'venues'));
  fs.mkdirSync(venuesRoot, { recursive: true });

  for (const brand of brands) {
    const srcFile = path.join(sourceDir, brand, 'index.json');
    const features = readFeatureCollection(srcFile, brand, validate);
    const byGeotype = partitionFeaturesByGeotype(features, brand);
    const geotypeSlugs = [...byGeotype.keys()].sort();

    for (const [geotype, slice] of byGeotype) {
      const brandSet = typeBrands.get(geotype) ?? new Set<string>();
      brandSet.add(brand);
      typeBrands.set(geotype, brandSet);

      const merged = typeFeatures.get(geotype) ?? [];
      for (const feature of slice) {
        const redacted = redactPublicVenueFeature(feature, geotype);
        if (redacted) merged.push(redacted);
      }
      typeFeatures.set(geotype, merged);
    }

    brandMeta.push({ slug: brand, featureCount: features.length, geotypes: geotypeSlugs });
  }

  const typeCatalogEntries: GlobeCdnCatalogIndex['entries'] = [];
  const geotypeMeta: VenueGeotypeMeta[] = [];

  for (const geotype of [...typeFeatures.keys()].sort()) {
    const features = dedupePublicVenueFeatures(typeFeatures.get(geotype) ?? []);
    const cells = cellsFromFeatures(features);

    for (const h3 of cells) {
      const typeSet = globalH3Types.get(h3) ?? new Set<string>();
      typeSet.add(geotype);
      globalH3Types.set(h3, typeSet);
    }

    const cellsRel = globeCountryRelPath('us', 'venues', 'types', geotype, 'cells');
    const cellsBytes = writeVenueH3CellSet(destRoot, cellsRel, geotype, cells);
    const cellsUrl = globeVenueTypeCellsUrl(geotype);

    const typeIndexRel = globeCountryRelPath('us', 'venues', 'types', geotype, 'index');
    const typeIndexBytes = writeCatalogIndex(
      destRoot,
      typeIndexRel,
      `${geotype} H3 cells`,
      buildTypeCellCatalogEntries(geotype, cells)
    );

    assets.push({
      kind: 'venue-geopoints',
      country: 'us',
      slug: `types/${geotype}/cells`,
      url: cellsUrl,
      bytes: cellsBytes,
      name: geotype,
    });

    typeCatalogEntries.push(
      buildTypeCatalogEntry(geotype, cells.length, cellsBytes + typeIndexBytes)
    );
    geotypeMeta.push({
      slug: geotype,
      featureCount: cells.length,
      brands: [...(typeBrands.get(geotype) ?? [])].sort(),
    });
  }

  for (const [h3, types] of [...globalH3Types.entries()].sort()) {
    writeVenueH3Atom(destRoot, h3, [...types]);
  }

  const catalog: VenueGeopointsCatalogV4 = {
    version: 4,
    label: 'Venue H3 cells',
    count: typeCatalogEntries.length,
    entries: typeCatalogEntries.sort((a, b) => a.slug.localeCompare(b.slug)),
  };
  writeJson(path.join(venuesRoot, 'index.json'), catalog);
  writeJson(path.join(venuesRoot, 'types', 'index.json'), {
    version: 1,
    label: 'By type',
    count: typeCatalogEntries.length,
    entries: catalog.entries,
  });

  return { assets, brands: brandMeta, geotypes: geotypeMeta };
}
