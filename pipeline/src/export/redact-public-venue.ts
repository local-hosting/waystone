import { latLngToCell } from 'h3-js';

/** Platform grid resolution (@doppler-group/fieldwise-shapes-build/h3-resolution). */
import { VENUE_H3_RESOLUTION } from '../h3-resolution.js';

export { VENUE_H3_RESOLUTION };

export type RawVenuePointFeature = {
  type: string;
  geometry: unknown;
  properties?: Record<string, unknown>;
};

export type PublicVenuePointFeature = {
  type: 'Feature';
  geometry: { type: 'Point'; coordinates: [number, number] };
  properties: { h3: string; type: string };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Strip brand identity; keep coordinates plus H3 cell and POI type. */
export function redactPublicVenueFeature(
  feature: RawVenuePointFeature,
  type: string
): PublicVenuePointFeature | null {
  const geometry = feature.geometry;
  if (!isRecord(geometry) || geometry.type !== 'Point') return null;
  const coords = geometry.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const lng = coords[0];
  const lat = coords[1];
  if (typeof lng !== 'number' || typeof lat !== 'number') return null;

  const h3 = latLngToCell(lat, lng, VENUE_H3_RESOLUTION);
  return {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [lng, lat] },
    properties: { h3, type },
  };
}

/** One anonymous dot per H3 cell within a type slice. */
export function dedupePublicVenueFeatures(
  features: PublicVenuePointFeature[]
): PublicVenuePointFeature[] {
  const seen = new Set<string>();
  const out: PublicVenuePointFeature[] = [];
  for (const feature of features) {
    const key = feature.properties.h3;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(feature);
  }
  return out;
}
