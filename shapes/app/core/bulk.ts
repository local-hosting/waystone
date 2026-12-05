import type { ShapesCdnFetchOptions } from './fetch.js';
import { fetchShapesCdnJson } from './fetch.js';
import { resolveShapesCdnBaseUrl } from './config.js';
import { countiesBulkUrl, statesBulkUrl } from '../paths.js';

let cachedCounties: GeoJSON.FeatureCollection | null = null;
let cachedStates: GeoJSON.FeatureCollection | null = null;
let inflightCounties: Promise<GeoJSON.FeatureCollection | null> | null = null;
let inflightStates: Promise<GeoJSON.FeatureCollection | null> | null = null;

function isFeatureCollection(value: unknown): value is GeoJSON.FeatureCollection {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as GeoJSON.FeatureCollection).type === 'FeatureCollection' &&
    Array.isArray((value as GeoJSON.FeatureCollection).features) &&
    (value as GeoJSON.FeatureCollection).features.length > 0
  );
}

async function loadBulkCollection(
  url: string,
  options?: ShapesCdnFetchOptions
): Promise<GeoJSON.FeatureCollection | null> {
  const geojson = await fetchShapesCdnJson<GeoJSON.FeatureCollection>(url, options);
  if (!isFeatureCollection(geojson)) return null;
  return geojson;
}

export function clearBoundaryOutlineCache(): void {
  cachedCounties = null;
  cachedStates = null;
  inflightCounties = null;
  inflightStates = null;
}

export async function fetchCountiesBulkGeoJson(
  options?: ShapesCdnFetchOptions
): Promise<GeoJSON.FeatureCollection | null> {
  if (cachedCounties) return cachedCounties;
  if (inflightCounties) return inflightCounties;

  const base = resolveShapesCdnBaseUrl(options?.baseUrl);
  const url = countiesBulkUrl(base);

  inflightCounties = loadBulkCollection(url, options).then((geojson) => {
    if (geojson) cachedCounties = geojson;
    return geojson;
  });

  try {
    return await inflightCounties;
  } finally {
    inflightCounties = null;
  }
}

export async function fetchStatesBulkGeoJson(
  options?: ShapesCdnFetchOptions
): Promise<GeoJSON.FeatureCollection | null> {
  if (cachedStates) return cachedStates;
  if (inflightStates) return inflightStates;

  const base = resolveShapesCdnBaseUrl(options?.baseUrl);
  const url = statesBulkUrl(base);

  inflightStates = loadBulkCollection(url, options).then((geojson) => {
    if (geojson) cachedStates = geojson;
    return geojson;
  });

  try {
    return await inflightStates;
  } finally {
    inflightStates = null;
  }
}

/** Warm `/us/indexes/states.json` (state namespace). */
export function prefetchStateBoundaries(options?: ShapesCdnFetchOptions): void {
  void fetchStatesBulkGeoJson(options);
}

/** Warm `/us/indexes/counties.json` (county namespace). */
export function prefetchCountyBoundaries(options?: ShapesCdnFetchOptions): void {
  void fetchCountiesBulkGeoJson(options);
}

/** Start outline downloads (module cache shared across callers). */
export function prefetchBoundaryOutlines(
  options?: ShapesCdnFetchOptions & { counties?: boolean }
): void {
  prefetchStateBoundaries(options);
  if (options?.counties === true) prefetchCountyBoundaries(options);
}
