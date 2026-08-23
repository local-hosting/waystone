/** US map regions — single source of truth for geo-region groupings. */

export const GEOREF_US_REGIONS = [
  'northeast',
  'southeast',
  'mid-south',
  'great-lakes',
  'midwest',
  'texas-la',
  'west',
  'northwest',
  'ny',
  'south',
] as const;

export type GeorefUsRegionId = (typeof GEOREF_US_REGIONS)[number];

export function isGeorefUsRegionId(value: string): value is GeorefUsRegionId {
  return (GEOREF_US_REGIONS as readonly string[]).includes(value);
}

export function normalizeGeorefRegionId(value: string): GeorefUsRegionId | null {
  const key = value.trim().toLowerCase().replace(/\s+/g, '-');
  return isGeorefUsRegionId(key) ? key : null;
}
