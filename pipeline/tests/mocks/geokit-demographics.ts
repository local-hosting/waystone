/** Seed geokit demographics + H3 zip index for provider unit tests. */

import {
  clearZipCache,
  loadDemographicsData,
  loadH3ZipIndex,
} from '@corio-platforms/geokit/demographics';

export function seedPlatformDemographicsFixtures(): void {
  clearZipCache();
  loadDemographicsData({
    '10001': {
      totalPopulation: 1000,
      medianHouseholdIncome: 80000,
      medianAge: 35,
    },
  });
  loadH3ZipIndex({
    '852a107ffffffff': ['10001'],
  });
}
