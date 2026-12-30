import type { Feature, FeatureCollection } from 'geojson';
import {
  ensureGeocodingRouterReady,
  ensurePlaceSearchRouterReady,
} from './builtins';
import { getServiceForCapability } from './services/registry';
import type { PlaceSearchResult } from './services/types';
import type { CapabilityRouterEnvOverrides } from './types/api-composite';
import { geocodeFeaturesToPlaceSearchResults } from './geocode-to-place-search';

const CITY_PLACE_TYPES = new Set([
  'municipality',
  'place',
  'locality',
  'joint_municipality',
  'joint_submunicipality',
  'region',
  'district',
]);

export type SearchPlacesWithGeocodeFallbackOptions = {
  query: string;
  /** Map center `[lng, lat]` when available. */
  ll?: [number, number];
  limit?: number;
  /** Passed to `ensurePlaceSearchRouterReady`. */
  placeSearch?: CapabilityRouterEnvOverrides;
  /** When set, geocode matching cities even if venue search already has hits. */
  maptilerApiKey?: string;
};

/**
 * Venue `placeSearch`, then MapTiler geocode so matching cities rank above
 * same-query venue hits and empty venue searches still resolve addresses.
 */
export async function searchPlacesWithGeocodeFallback(
  options: SearchPlacesWithGeocodeFallbackOptions,
): Promise<PlaceSearchResult[]> {
  const query = options.query.trim();
  if (!query) {
    return [];
  }

  await ensurePlaceSearchRouterReady(options.placeSearch);
  const provider = getServiceForCapability('placeSearch');
  if (!provider?.placeSearch) {
    throw new Error(
      'Place search is not configured. Set FOURSQUARE_SERVICE_API_KEY or GOOGLE_PLACES_API_KEY.',
    );
  }

  const limit = options.limit ?? 8;
  const maptilerApiKey = options.maptilerApiKey?.trim();
  const venuePromise = provider.placeSearch({
    query,
    ll: options.ll,
    limit,
    sort: 'RELEVANCE',
  });
  const geocodePromise = maptilerApiKey
    ? geocodePlaceCollection(query, limit, options.ll, maptilerApiKey).then(
        (collection) => collection,
        () => null,
      )
    : Promise.resolve(null);

  const venueResults = await venuePromise;
  if (!maptilerApiKey) {
    return venueResults;
  }

  const geocoded = await geocodePromise;
  if (!geocoded) {
    return venueResults;
  }
  if (venueResults.length === 0) {
    return geocodeFeaturesToPlaceSearchResults(geocoded, limit);
  }
  const cityHits = geocodeFeaturesToPlaceSearchResults(
    cityGeocodeFeatures(geocoded),
    limit,
  );
  return mergeNamedGeocodeHits(query, cityHits, venueResults, limit);
}

type GeocodeFeature = Feature & {
  place_type?: unknown;
};

function featurePlaceTypes(feature: GeocodeFeature): string[] {
  const props = feature.properties as { place_type?: unknown } | null;
  const raw = Array.isArray(feature.place_type) ? feature.place_type : props?.place_type;
  return Array.isArray(raw) ? raw.filter((value): value is string => typeof value === 'string') : [];
}

function cityGeocodeFeatures(collection: FeatureCollection): FeatureCollection {
  return {
    ...collection,
    features: (collection.features ?? []).filter((feature) =>
      featurePlaceTypes(feature).some((placeType) => CITY_PLACE_TYPES.has(placeType)),
    ),
  };
}

function namesMatchQuery(name: string, query: string): boolean {
  return name.trim().toLowerCase() === query.trim().toLowerCase();
}

function mergeNamedGeocodeHits(
  query: string,
  geocoded: readonly PlaceSearchResult[],
  venues: readonly PlaceSearchResult[],
  limit: number,
): PlaceSearchResult[] {
  const namedHits = geocoded.filter((row) => namesMatchQuery(row.name, query));
  const merged: PlaceSearchResult[] = [];
  const seen = new Set<string>();
  for (const row of [...namedHits, ...venues]) {
    const key = row.id || `${row.name}:${row.location[0]}:${row.location[1]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(row);
    if (merged.length >= limit) break;
  }
  return merged;
}

async function geocodePlaceCollection(
  query: string,
  limit: number,
  ll: [number, number] | undefined,
  maptilerApiKey: string,
): Promise<FeatureCollection> {
  await ensureGeocodingRouterReady({ maptilerApiKey });
  const geocoder = getServiceForCapability('geocoding');
  if (!geocoder?.geocode) {
    return { type: 'FeatureCollection', features: [] };
  }

  return geocoder.geocode({
    query,
    limit,
    proximity: ll,
  });
}
