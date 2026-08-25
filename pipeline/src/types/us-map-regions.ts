/** US map regions — single source of truth for geo-region groupings. */

export const US_MAP_REGIONS = [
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

export type UsMapRegionId = (typeof US_MAP_REGIONS)[number];

export function isUsMapRegionId(value: string): value is UsMapRegionId {
  return (US_MAP_REGIONS as readonly string[]).includes(value);
}

export function normalizeUsMapRegionId(value: string): UsMapRegionId | null {
  const key = value.trim().toLowerCase().replace(/\s+/g, '-');
  return isUsMapRegionId(key) ? key : null;
}
