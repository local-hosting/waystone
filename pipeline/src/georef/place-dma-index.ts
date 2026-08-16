/**
 * Census place (city/CDP) → primary Nielsen DMA via county containment.
 */

import {
  isPointInPolygon,
  polygonCentroid,
  type LatLon,
  type MultiPolygon,
  type Polygon,
} from '@corio-platforms/geokit';
import { canonicalDmaSlug } from './county-dma-index.js';
import type { DmaRegionMap } from './dma-region.js';
import type { CountyFeature } from '../types/county-feature.js';
import { FIPS_TO_STATE } from '../../adapters/census/tiger/place-states.js';
import type { GeorefUsRegionId } from '../types/georef-regions.js';

export type PlaceDmaAssignment = {
  dmaSlug: string;
  region: GeorefUsRegionId;
};

export type PlaceDmaLookupInput = {
  state: string;
  slug: string;
  geometry: Polygon | MultiPolygon;
};

function polygonFromCoords(coords: number[][][]): Polygon {
  return { type: 'Polygon', coordinates: coords };
}

export function geometryCentroidLatLon(geometry: Polygon | MultiPolygon): LatLon | null {
  if (geometry.type === 'Polygon') {
    return polygonCentroid(geometry);
  }

  let best: LatLon | null = null;
  let bestRingLength = 0;
  for (const polygonCoords of geometry.coordinates) {
    const outer = polygonCoords[0];
    if (!outer?.length) continue;
    const centroid = polygonCentroid(polygonFromCoords(polygonCoords));
    if (!centroid) continue;
    if (outer.length > bestRingLength) {
      best = centroid;
      bestRingLength = outer.length;
    }
  }
  return best;
}

export function resolveCountyDmaForPoint(
  point: LatLon,
  counties: readonly CountyFeature[]
): { dmaSlug: string } | null {
  for (const county of counties) {
    const dmaSlugRaw = county.properties?.dmaSlug?.trim();
    if (!dmaSlugRaw || !county.geometry) continue;
    const dmaSlug = canonicalDmaSlug(dmaSlugRaw);
    const geometry = county.geometry;

    if (geometry.type === 'Polygon') {
      if (isPointInPolygon(point, geometry)) return { dmaSlug };
      continue;
    }

    for (const polygonCoords of geometry.coordinates) {
      if (isPointInPolygon(point, polygonFromCoords(polygonCoords))) {
        return { dmaSlug };
      }
    }
  }
  return null;
}

function stateFipsPrefix(stateCode: string): string | undefined {
  const code = stateCode.trim().toLowerCase();
  for (const [fips, abbr] of Object.entries(FIPS_TO_STATE)) {
    if (abbr === code) return fips;
  }
  return undefined;
}

export function placeDmaKey(state: string, slug: string): string {
  return `${state.trim().toLowerCase()}/${slug.trim().toLowerCase()}`;
}

export function buildPlaceToDmaIndex(
  counties: readonly CountyFeature[],
  places: readonly PlaceDmaLookupInput[],
  dmaRegion: DmaRegionMap
): Record<string, PlaceDmaAssignment> {
  const out: Record<string, PlaceDmaAssignment> = {};

  for (const place of places) {
    const centroid = geometryCentroidLatLon(place.geometry);
    if (!centroid) continue;

    const stateFips = stateFipsPrefix(place.state);
    const stateCounties = stateFips
      ? counties.filter((county) => county.properties?.fips?.padStart(5, '0').startsWith(stateFips))
      : counties;

    const match = resolveCountyDmaForPoint(
      centroid,
      stateCounties.length > 0 ? stateCounties : counties
    );
    if (!match) continue;

    out[placeDmaKey(place.state, place.slug)] = {
      dmaSlug: match.dmaSlug,
      region: dmaRegion[match.dmaSlug] ?? 'unknown',
    };
  }

  return out;
}
