/**
 * Build slim public place geopoints by geotype from places-data brand indexes.
 */

import { partitionFeaturesByGeotype } from '@corio-platforms/geotypes';
import type { LockerItemEntry } from './read-build.js';
import { listVenueBrandSlugs, readPlacesDataVenueGeopoints } from './places-data-venues.js';
import { PLATFORM_LOCKER_KEYS } from '../lockers/constants.js';
import {
  encodePublicPlacesEnvelope,
  toPublicPlacePoint,
} from '../lockers/public-places-codec.js';
import { placesGeotypeLockerName } from '../lockers/constants.js';
import type {
  PublicPlacePoint,
  PublicPlacesGeotypeCatalogV1,
} from '../lockers/types/public-place-geopoint.js';

export type PublicPlacesByGeotype = Map<string, PublicPlacePoint[]>;

export function buildPublicPlacesByGeotype(options?: {
  brandSlugs?: string[];
}): PublicPlacesByGeotype {
  const brandSlugs = listVenueBrandSlugs(options);
  const buckets = new Map<string, PublicPlacePoint[]>();
  const seen = new Map<string, Set<string>>();

  for (const brandSlug of brandSlugs) {
    const collection = readPlacesDataVenueGeopoints(brandSlug);
    if (!collection?.features?.length) continue;
    const byGeotype = partitionFeaturesByGeotype(
      collection.features as Array<{
        properties?: Record<string, unknown>;
        geometry?: { coordinates?: unknown };
      }>,
      brandSlug
    );
    for (const [geotype, features] of byGeotype) {
      const list = buckets.get(geotype) ?? [];
      const slugSet = seen.get(geotype) ?? new Set<string>();
      for (const feature of features) {
        const point = toPublicPlacePoint(feature);
        if (!point) continue;
        if (slugSet.has(point.slug)) continue;
        slugSet.add(point.slug);
        list.push(point);
      }
      buckets.set(geotype, list);
      seen.set(geotype, slugSet);
    }
  }

  for (const [geotype, list] of buckets) {
    list.sort((a, b) => a.slug.localeCompare(b.slug));
    buckets.set(geotype, list);
  }
  return buckets;
}

export function publicPlacesGeotypeCatalog(
  buckets: PublicPlacesByGeotype
): PublicPlacesGeotypeCatalogV1 {
  const entries = [...buckets.entries()]
    .map(([geotype, points]) => ({
      geotype,
      locker: placesGeotypeLockerName(geotype),
      count: points.length,
    }))
    .sort((a, b) => a.geotype.localeCompare(b.geotype));
  return { version: 1, geotypeCount: entries.length, entries };
}

export function placesGeotypeLockerItem(
  geotype: string,
  points: PublicPlacePoint[]
): LockerItemEntry {
  return {
    key: PLATFORM_LOCKER_KEYS.platformRefPlaces,
    value: encodePublicPlacesEnvelope(geotype, points),
  };
}

export function placesGeotypeCatalogLockerItem(
  buckets: PublicPlacesByGeotype
): LockerItemEntry {
  return {
    key: PLATFORM_LOCKER_KEYS.platformRefPlacesGeotypes,
    value: publicPlacesGeotypeCatalog(buckets),
  };
}
