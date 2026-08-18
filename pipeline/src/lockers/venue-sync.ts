/**
 * Venue coordinates → H3 sync cell, Vortex place, census locker name.
 */

import { coordinatesToH3 } from '@doppler-group/geokit';
import {
  censusCellLockerName,
  PLATFORM_VORTEX_CODES,
  PLATFORM_SYNC_RES,
} from './constants.js';
import { compactH3CellId } from '@doppler-group/geokit/h3';

export { PLATFORM_VORTEX_CODES, PLATFORM_SYNC_RES };

export function syncCellFromLatLng(
  lat: number,
  lng: number,
  resolution = PLATFORM_SYNC_RES
): string {
  return coordinatesToH3(resolution)([lat, lng]);
}

/** Full H3 index string for Vortex pairing `place` rule (exact match at sync resolution). */
export function vortexPlaceFromLatLng(
  lat: number,
  lng: number,
  resolution = PLATFORM_SYNC_RES
): string {
  return syncCellFromLatLng(lat, lng, resolution);
}

export function censusLockerFromLatLng(
  lat: number,
  lng: number,
  resolution = PLATFORM_SYNC_RES
): string {
  return censusCellLockerName(compactH3CellId(syncCellFromLatLng(lat, lng, resolution)));
}
