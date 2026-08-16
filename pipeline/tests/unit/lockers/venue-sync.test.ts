import { describe, expect, it } from 'vitest';
import { censusCellLockerName } from '../../../host/lockers/constants.js';
import { compactH3CellId } from '../../../host/lockers/h3-cell-id.js';
import {
  censusLockerFromLatLng,
  DOPPLER_VORTEX_CODES,
  PLATFORM_SYNC_RES,
  vortexPlaceFromLatLng,
} from '../../../host/lockers/venue-sync.js';

describe('lockers venue-sync', () => {
  it('maps Augusta GA to r5 place and census locker', () => {
    const lat = 33.4735;
    const lng = -82.0105;
    const place = vortexPlaceFromLatLng(lat, lng);
    expect(place).toMatch(/^[0-9a-f]{15}$/i);
    expect(censusLockerFromLatLng(lat, lng)).toBe(
      censusCellLockerName(compactH3CellId(place))
    );
    expect(censusLockerFromLatLng(lat, lng)).toMatch(/^census-/);
  });

  it('exports Vortex codes and sync resolution', () => {
    expect(DOPPLER_VORTEX_CODES.census).toBe('DOPPLER-CENSUS');
    expect(DOPPLER_VORTEX_CODES.platform).toBe('DOPPLER-PLATFORM');
    expect(PLATFORM_SYNC_RES).toBe(1);
  });
});
