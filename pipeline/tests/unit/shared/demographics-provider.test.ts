import { beforeEach, describe, expect, it } from 'vitest';
import { PlatformDemographicsProvider } from '../../../host/demographics/provider/platform-demographics-provider.js';
import { seedPlatformDemographicsFixtures } from '../../mocks/geokit-demographics.js';

describe('shared demographics provider', () => {
  let provider: PlatformDemographicsProvider;

  beforeEach(() => {
    seedPlatformDemographicsFixtures();
    provider = new PlatformDemographicsProvider();
  });

  it('has platform-demographics name', () => {
    expect(provider.getName()).toBe('platform-demographics');
  });

  it('returns local zip row', async () => {
    const row = await provider.fetchZipDemographics('10001');
    expect(row?.totalPopulation).toBe(1000);
    expect(row?.dataSource).toBe('platform-local');
  });

  it('returns null for unknown zip (no live API)', async () => {
    const row = await provider.fetchZipDemographics('99999');
    expect(row).toBeNull();
  });

  it('returns null for polygon without center', async () => {
    const result = await provider.fetchDemographics({
      polygon: {
        type: 'Polygon',
        coordinates: [
          [
            [-74.006, 40.7128],
            [-74.005, 40.7128],
            [-74.005, 40.713],
            [-74.006, 40.713],
            [-74.006, 40.7128],
          ],
        ],
      },
    });
    expect(result).toBeNull();
  });
});
