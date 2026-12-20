/**
 * Overture Maps places search.
 *
 * Overture publishes data files, not a hosted search API, so this service calls a
 * configured `placesUrl` (self-hosted or proxied). Request contract:
 *   GET {placesUrl}?lat&lng&radius&q&categories&limit → Overture places FeatureCollection
 */

import { CachedService, fetchWithRetry } from '@local-hosting/waystone/service';
import { type ServiceCapability, type PlaceSearchOptions, type PlaceSearchResult } from '@local-hosting/waystone/service/types';
import { distance } from '@local-hosting/waystone/core/distance';
import {
  type OvertureAddress,
  type OverturePlaceFeature,
  type OverturePlacesResponse,
  type OvertureProviderConfig,
} from './types/overture-places';

const SERVICE_LABEL = 'Overture Places';

type LngLat = NonNullable<PlaceSearchOptions['ll']>;

export function overturePlacesHeaders(apiKey: string | null): HeadersInit {
  return apiKey ? { Authorization: `Bearer ${apiKey}` } : {};
}

export function buildOverturePlacesUrl(placesUrl: string, options: PlaceSearchOptions): string {
  const params = new URLSearchParams({ limit: String(options.limit ?? 20) });

  if (options.ll) {
    const [lng, lat] = options.ll;
    params.set('lat', String(lat));
    params.set('lng', String(lng));
    params.set('radius', String(options.radius ?? 1000));
  }

  if (options.query) {
    params.set('q', options.query);
  }

  if (options.categories?.length) {
    params.set('categories', options.categories.join(','));
  }

  const separator = placesUrl.includes('?') ? '&' : '?';
  return `${placesUrl}${separator}${params.toString()}`;
}

export function formatOvertureAddress(address: OvertureAddress | undefined): string | undefined {
  if (!address) {
    return undefined;
  }
  const parts = [address.freeform, address.locality, address.region].filter(
    (part): part is string => Boolean(part)
  );
  return parts.length ? parts.join(', ') : undefined;
}

export function normalizeOverturePlace(
  feature: OverturePlaceFeature,
  origin?: LngLat
): PlaceSearchResult | null {
  const props = feature.properties ?? {};
  const id = feature.id ?? props.id;
  const [lng, lat] = feature.geometry?.type === 'Point' ? (feature.geometry.coordinates ?? []) : [];
  if (!id || lng == null || lat == null) {
    return null;
  }

  const categories = [props.categories?.primary, ...(props.categories?.alternate ?? [])].filter(
    (value): value is string => Boolean(value)
  );
  const phone = props.phones?.[0];
  const website = props.websites?.[0];

  return {
    id,
    name: props.names?.primary ?? props.brand?.names?.primary ?? 'Unnamed place',
    location: [lng, lat],
    categories: categories.length ? categories : undefined,
    address: formatOvertureAddress(props.addresses?.[0]),
    distance: origin ? distance(origin[1], origin[0], lat, lng) : undefined,
    contact: phone || website ? { phone, website } : undefined,
    raw: feature,
  };
}

export class OverturePlacesService extends CachedService<PlaceSearchResult[]> {
  private placesUrl: string | null = null;

  constructor() {
    super({ cacheName: 'OverturePlacesCache' });
  }

  getName(): string {
    return 'overture-places';
  }

  getCapabilities(): ServiceCapability[] {
    return ['placeSearch'];
  }

  async initialize(config: OvertureProviderConfig): Promise<void> {
    if (!config.placesUrl) {
      throw new Error(`${SERVICE_LABEL} service: placesUrl is required`);
    }
    this.config = config;
    this.placesUrl = config.placesUrl;
    this.apiKey = config.apiKey ?? null;
  }

  async placeSearch(options: PlaceSearchOptions): Promise<PlaceSearchResult[]> {
    const placesUrl = this.placesUrl;
    if (!placesUrl) {
      throw new Error(`${SERVICE_LABEL} service: not initialized with a placesUrl`);
    }
    return this.cachedPlaceSearch(options, 'overture', [placesUrl], () =>
      this.placeSearchInternal(placesUrl, options)
    );
  }

  private async placeSearchInternal(
    placesUrl: string,
    options: PlaceSearchOptions
  ): Promise<PlaceSearchResult[]> {
    const url = buildOverturePlacesUrl(placesUrl, options);
    const response = await fetchWithRetry(
      () => fetch(url, { headers: overturePlacesHeaders(this.apiKey) }),
      SERVICE_LABEL
    );

    const payload = (await response.json()) as OverturePlacesResponse;
    const results = (payload.features ?? [])
      .map((feature) => normalizeOverturePlace(feature, options.ll))
      .filter((result): result is PlaceSearchResult => result !== null);

    return results.slice(0, options.limit ?? results.length);
  }
}
