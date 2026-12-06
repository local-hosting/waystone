import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { nielsenAdapterPaths } from '../../../adapters/nielsen/paths.js';
import { buildDmaToCountiesFromIndex } from '../../../src/crosswalk/county-dma-index.js';
import {
  assignDmaRegion,
  buildDmaRegionMap,
  inferRegionFromMarketName,
  listNielsenDmaSlugs,
  loadDmaRegionOverrides,
  regionByCountyPlurality,
} from '../../../src/crosswalk/dma-region.js';
import { US_MAP_REGIONS } from '../../../src/types/us-map-regions.js';
import { CENSUS_COUNTIES_DIR } from '../../../src/repo-paths.js';

const COUNTIES_INDEX = path.join(CENSUS_COUNTIES_DIR, 'index.json');
const OVERRIDES = loadDmaRegionOverrides();

describe('buildDmaToCountiesFromIndex', () => {
  it('canonicalizes slugs and includes flagstaff when present in counties index', () => {
    if (!fs.existsSync(COUNTIES_INDEX)) return;
    const map = buildDmaToCountiesFromIndex(COUNTIES_INDEX);
    expect(Object.keys(map).length).toBeGreaterThanOrEqual(211);
    if (map.flagstaff) {
      expect(map.flagstaff.length).toBeGreaterThan(0);
    }
  });
});

describe('assignDmaRegion', () => {
  it('prefers explicit overrides over market name and county plurality', () => {
    expect(
      assignDmaRegion('new-york', {
        counties: ['36061', '34003'],
        marketName: 'New York, NY',
        overrides: OVERRIDES,
      })
    ).toBe('ny');
  });

  it('infers region from Nielsen market name before county plurality', () => {
    expect(
      assignDmaRegion('austin', {
        counties: [],
        marketName: 'Austin, TX',
        overrides: {},
      })
    ).toBe('texas-la');
  });

  it('uses deterministic county plurality tie-break', () => {
    expect(regionByCountyPlurality(['39035', '39017'])).toBe('great-lakes');
    expect(regionByCountyPlurality(['29095', '17163'])).toBe('great-lakes');
  });

  it('maps primary state from market name for border DMAs', () => {
    expect(inferRegionFromMarketName('Boston, MA (Manchester, NH)')).toBe('northeast');
    expect(inferRegionFromMarketName('Paducah, KY-Cape Girardeau, MO-Harrisburg, IL')).toBe('south');
  });
});

describe('buildDmaRegionMap', () => {
  it('assigns every Nielsen slug and uses only valid region ids', () => {
    const slugs = listNielsenDmaSlugs();
    if (slugs.length === 0 || !fs.existsSync(COUNTIES_INDEX)) return;

    const map = buildDmaRegionMap();
    expect(Object.keys(map).sort()).toEqual(slugs);
    for (const region of Object.values(map)) {
      expect(US_MAP_REGIONS).toContain(region);
    }
  });

  it('matches golden border overrides', () => {
    if (listNielsenDmaSlugs().length === 0 || !fs.existsSync(COUNTIES_INDEX)) return;
    const map = buildDmaRegionMap();
    for (const [slug, region] of Object.entries(OVERRIDES)) {
      expect(map[slug], `override ${slug}`).toBe(region);
    }
  });

  it('places California DMAs in west after state FIPS fix', () => {
    if (!fs.existsSync(COUNTIES_INDEX)) return;
    const dmaToCounties = buildDmaToCountiesFromIndex(COUNTIES_INDEX);
    const caOnly = Object.entries(dmaToCounties).filter(([, counties]) =>
      counties.every((fips) => String(fips).padStart(5, '0').startsWith('06'))
    );
    if (caOnly.length === 0) return;

    const map = buildDmaRegionMap();
    for (const [slug] of caOnly) {
      expect(map[slug], slug).toBe('west');
    }
  });
});
