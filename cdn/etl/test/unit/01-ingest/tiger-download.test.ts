import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TIGER_YEAR,
  tigerZipFilename,
  tigerZipUrl,
} from '../../../adapters/census/tiger/download.js';

describe('census tiger download', () => {
  it('builds national zcta url', () => {
    expect(tigerZipUrl('zcta', '2024')).toBe(
      'https://www2.census.gov/geo/tiger/TIGER2024/ZCTA520/tl_2024_us_zcta520.zip'
    );
    expect(tigerZipFilename('zcta', '2024')).toBe('tl_2024_us_zcta520.zip');
  });

  it('builds national county url', () => {
    expect(tigerZipUrl('county', '2024')).toBe(
      'https://www2.census.gov/geo/tiger/TIGER2024/COUNTY/tl_2024_us_county.zip'
    );
    expect(tigerZipFilename('county', '2024')).toBe('tl_2024_us_county.zip');
  });

  it('builds state tract url', () => {
    expect(tigerZipUrl('tract', '2024', '48')).toBe(
      'https://www2.census.gov/geo/tiger/TIGER2024/TRACT/tl_2024_48_tract.zip'
    );
    expect(tigerZipFilename('tract', '2024', '48')).toBe('tl_2024_48_tract.zip');
  });

  it('requires state for tract', () => {
    expect(() => tigerZipUrl('tract', DEFAULT_TIGER_YEAR)).toThrow(/requires --state/);
  });
});
