import { GLOBE_DEFAULT_COUNTRY, placeShapeUrl, stateCitiesBulkUrl, stateCitiesCatalogUrl } from '../paths.js';
import type { GlobeCountry } from '../types/globe.js';
import type { ShapesCdnFetchOptions } from '../core/fetch-options.js';
import { fetchShapesCdnJson } from '../core/fetch.js';
import { normalizeCdnPlaceProperties } from './place-properties.js';
import { resolveShapesCdnBaseUrl } from '../core/config.js';

export type StatePlaceCatalogEntry = {
  slug: string;
  name?: string;
  geoid?: string;
  url?: string;
  bbox?: [number, number, number, number];
};

type StatePlaceCatalog = {
  version?: number;
  entries?: StatePlaceCatalogEntry[];
};

const catalogCache = new Map<string, StatePlaceCatalogEntry[]>();
const citiesBulkCache = new Map<string, GeoJSON.FeatureCollection>();

function resolveCountry(options?: ShapesCdnFetchOptions): GlobeCountry {
  return options?.country ?? GLOBE_DEFAULT_COUNTRY;
}

function normalizeState(state: string): string {
  return state.trim().toLowerCase();
}

function normalizePlaceSlug(slug: string): string {
  return slug.trim().toLowerCase();
}

function catalogCacheKey(country: GlobeCountry, state: string): string {
  return `${country}:${state}`;
}

export async function fetchStatePlaceCatalog(
  stateCode: string,
  options?: ShapesCdnFetchOptions
): Promise<StatePlaceCatalogEntry[]> {
  const country = resolveCountry(options);
  const state = normalizeState(stateCode);
  const cacheKey = catalogCacheKey(country, state);
  const cached = catalogCache.get(cacheKey);
  if (cached) return cached;

  const base = resolveShapesCdnBaseUrl(options?.baseUrl);
  const catalogUrl = stateCitiesCatalogUrl(base, state, country);
  const catalog = await fetchShapesCdnJson<StatePlaceCatalog>(catalogUrl, options);
  const entries: StatePlaceCatalogEntry[] = [];
  for (const entry of catalog?.entries ?? []) {
    const slug = entry.slug?.trim().toLowerCase() ?? '';
    if (!slug) continue;
    entries.push({ slug, name: entry.name, geoid: entry.geoid, url: entry.url, bbox: entry.bbox });
  }

  catalogCache.set(cacheKey, entries);
  return entries;
}

export async function findStatePlaceEntry(
  stateCode: string,
  placeSlug: string,
  options?: ShapesCdnFetchOptions
): Promise<StatePlaceCatalogEntry | null> {
  const state = normalizeState(stateCode);
  const slug = normalizePlaceSlug(placeSlug);
  const catalog = await fetchStatePlaceCatalog(state, options);
  return (
    catalog.find((entry) => entry.slug === slug) ??
    catalog.find((entry) => entry.name?.trim().toLowerCase() === slug) ??
    null
  );
}

export async function fetchStateCitiesGeoJson(
  stateCode: string,
  options?: ShapesCdnFetchOptions
): Promise<GeoJSON.FeatureCollection | null> {
  const country = resolveCountry(options);
  const state = normalizeState(stateCode);
  const cacheKey = catalogCacheKey(country, state);
  const cached = citiesBulkCache.get(cacheKey);
  if (cached) return cached;

  const base = resolveShapesCdnBaseUrl(options?.baseUrl);
  const bulkUrl = stateCitiesBulkUrl(base, state, country);
  const geojson = await fetchShapesCdnJson<GeoJSON.FeatureCollection>(bulkUrl, options);
  if (geojson?.type !== 'FeatureCollection' || !geojson.features?.length) {
    return null;
  }
  citiesBulkCache.set(cacheKey, geojson);
  return geojson;
}

function featureMatchesPlace(feature: GeoJSON.Feature, entry: StatePlaceCatalogEntry): boolean {
  const props = feature.properties as { slug?: string; geoid?: string; name?: string } | null;
  const slug = props?.slug?.trim().toLowerCase();
  if (slug && slug === entry.slug) return true;
  if (entry.geoid && String(props?.geoid ?? '') === entry.geoid) return true;
  if (entry.name && props?.name?.trim().toLowerCase() === entry.name.trim().toLowerCase()) {
    return true;
  }
  return false;
}

function bboxIntersectsViewport(
  bbox: [number, number, number, number],
  west: number,
  south: number,
  east: number,
  north: number
): boolean {
  return bbox[0] <= east && bbox[2] >= west && bbox[1] <= north && bbox[3] >= south;
}

function withNormalizedPlaceProperties(
  feature: GeoJSON.Feature,
  options?: ShapesCdnFetchOptions
): GeoJSON.Feature {
  const normalized = normalizeCdnPlaceProperties(
    feature.properties as Record<string, unknown> | null | undefined,
    { country: options?.country }
  );
  if (!normalized) return feature;
  return { ...feature, properties: normalized };
}

export async function fetchStatePlaceFeatureFromUrl(
  placeUrl: string,
  options?: ShapesCdnFetchOptions
): Promise<GeoJSON.Feature | null> {
  const feature = await fetchShapesCdnJson<GeoJSON.Feature>(placeUrl, options);
  if (!feature?.geometry) return null;
  return withNormalizedPlaceProperties(feature, options);
}

export async function fetchStatePlacesForViewport(
  stateCode: string,
  west: number,
  south: number,
  east: number,
  north: number,
  options?: ShapesCdnFetchOptions & { limit?: number }
): Promise<GeoJSON.FeatureCollection> {
  const country = resolveCountry(options);
  const state = normalizeState(stateCode);
  const catalog = await fetchStatePlaceCatalog(state, options);
  const limit = options?.limit ?? 200;
  const base = resolveShapesCdnBaseUrl(options?.baseUrl);

  const matches = catalog
    .filter((entry) => entry.bbox && bboxIntersectsViewport(entry.bbox, west, south, east, north))
    .slice(0, limit);

  const features: GeoJSON.Feature[] = [];
  for (const entry of matches) {
    const url = entry.url ?? placeShapeUrl(base, state, entry.slug, country);
    const feature = await fetchStatePlaceFeatureFromUrl(url, options);
    if (feature) features.push(feature);
  }

  return { type: 'FeatureCollection', features };
}

export async function fetchStatePlaceFeature(
  stateCode: string,
  placeSlug: string,
  options?: ShapesCdnFetchOptions
): Promise<GeoJSON.Feature | null> {
  const country = resolveCountry(options);
  const entry = await findStatePlaceEntry(stateCode, placeSlug, options);
  if (!entry) return null;

  if (entry.url) {
    return await fetchStatePlaceFeatureFromUrl(entry.url, options);
  }

  const state = normalizeState(stateCode);
  const base = resolveShapesCdnBaseUrl(options?.baseUrl);
  const shardUrl = placeShapeUrl(base, state, entry.slug, country);
  const shard = await fetchStatePlaceFeatureFromUrl(shardUrl, options);
  if (shard) return shard;

  const collection = await fetchStateCitiesGeoJson(stateCode, options);
  if (!collection) return null;

  const feature = collection.features.find((f) => featureMatchesPlace(f, entry));
  return feature?.geometry ? feature : null;
}
