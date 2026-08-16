/** Platform locker naming — census vs geo layers share the same H3 cell suffix. */

import { compactH3CellId } from '../../lockers/index.js';

export const PLATFORM_MANIFEST_LOCKER = 'fw-platform-manifest';
export const PLATFORM_CROSSWALKS_LOCKER = 'fw-platform-crosswalks';

export const PLATFORM_CENSUS_PREFIX = 'fw-platform-census-';
export const PLATFORM_GEO_PREFIX = 'fw-platform-geo-';

export type PlatformGeoLayer = 'h3' | 'counties';

export function censusLockerName(cellId: string): string {
  return `${PLATFORM_CENSUS_PREFIX}${compactH3CellId(cellId)}`;
}

export function geoLockerName(layer: PlatformGeoLayer, cellId: string): string {
  return `${PLATFORM_GEO_PREFIX}${layer}-${compactH3CellId(cellId)}`;
}
