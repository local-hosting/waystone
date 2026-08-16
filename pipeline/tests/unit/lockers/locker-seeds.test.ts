import { describe, expect, it } from 'vitest';
import {
  censusCellLockerName,
  censusDmaLockerName,
  isCensusCellLockerName,
  isCensusDmaLockerName,
  PLATFORM_CENSUS_CATALOG_NAME,
  PLATFORM_MANIFEST_NAME,
  PLATFORM_GEOREF_CATALOG_NAME,
  PLATFORM_GEOREF_CROSSWALKS_NAME,
  platformSeedEntropy,
  seedSuffixForPlatformName,
} from '../../../host/lockers/index.js';

describe('locker names and seeds', () => {
  it('derives distinct entropy per compact cell suffix', async () => {
    const a = await platformSeedEntropy('8444c21');
    const b = await platformSeedEntropy('8444c23');
    const georef = await platformSeedEntropy('georef');
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(false);
    expect(Buffer.from(a).equals(Buffer.from(georef))).toBe(false);
  });

  it('rotates locker DIDs when publish owner seed changes', async () => {
    const prev = process.env.PLATFORM_PUBLISH_OWNER_SEED;
    process.env.PLATFORM_PUBLISH_OWNER_SEED = 'corio-platform-owner-v1';
    const v1 = await platformSeedEntropy('georef');
    process.env.PLATFORM_PUBLISH_OWNER_SEED = 'corio-platform-owner-v2';
    const v2 = await platformSeedEntropy('georef');
    if (prev === undefined) {
      delete process.env.PLATFORM_PUBLISH_OWNER_SEED;
    } else {
      process.env.PLATFORM_PUBLISH_OWNER_SEED = prev;
    }
    expect(Buffer.from(v1).equals(Buffer.from(v2))).toBe(false);
  });

  it('maps catalog and compact cell names to seed suffixes', () => {
    expect(seedSuffixForPlatformName(PLATFORM_GEOREF_CATALOG_NAME)).toBe('georef');
    expect(seedSuffixForPlatformName(PLATFORM_GEOREF_CROSSWALKS_NAME)).toBe('georef-crosswalks');
    expect(seedSuffixForPlatformName(PLATFORM_CENSUS_CATALOG_NAME)).toBe('census');
    expect(seedSuffixForPlatformName(PLATFORM_MANIFEST_NAME)).toBe('manifest');
    expect(seedSuffixForPlatformName('census-84485b7')).toBe('84485b7');
    expect(seedSuffixForPlatformName('fw-census-h3-5-84485b7')).toBe('84485b7');
    expect(censusCellLockerName('84485b7ffffffff')).toBe('census-84485b7');
    expect(censusDmaLockerName('Salt Lake City')).toBe('census-salt-lake-city');
    expect(isCensusCellLockerName('census-catalog')).toBe(false);
    expect(isCensusCellLockerName('census-84485b7')).toBe(true);
    expect(isCensusDmaLockerName('census-salt-lake-city')).toBe(true);
    expect(isCensusDmaLockerName('census-84485b7')).toBe(false);
    expect(seedSuffixForPlatformName('census-salt-lake-city')).toBe('dma:salt-lake-city');
  });
});
