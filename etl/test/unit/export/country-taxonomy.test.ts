import { describe, expect, it } from 'vitest';
import {
  admin1ShardSegment,
  canadaDivisionKind,
  COUNTRY_TAXONOMY,
  GLOBE_COUNTRIES,
  isGlobeCountry,
} from '../../../../src/types/country-taxonomy.js';

describe('country taxonomy', () => {
  it('includes us, ca, and gb', () => {
    expect(GLOBE_COUNTRIES).toEqual(['us', 'ca', 'gb']);
    expect(isGlobeCountry('gb')).toBe(true);
    expect(isGlobeCountry('uk')).toBe(false);
  });

  it('routes admin-1 shards per country', () => {
    expect(admin1ShardSegment('us', 'tx')).toBe('state');
    expect(admin1ShardSegment('gb', 'eng')).toBe('nation');
    expect(admin1ShardSegment('ca', 'qc')).toBe('province');
    expect(admin1ShardSegment('ca', 'yt')).toBe('territory');
  });

  it('keeps canada province/territory split', () => {
    expect(canadaDivisionKind('yt')).toBe('territory');
    expect(canadaDivisionKind('on')).toBe('province');
  });

  it('defines browse layers for each country', () => {
    expect(COUNTRY_TAXONOMY.gb.browseLayers.map((layer) => layer.segment)).toEqual(['nation']);
    expect(COUNTRY_TAXONOMY.us.browseLayers.some((layer) => layer.segment === 'county')).toBe(true);
  });
});
