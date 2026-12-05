/** Seed platform demographics + H3 zip index for provider unit tests. */

import {
  loadDemographicsData,
  loadH3ZipIndex,
} from '../../src/lib/demographics/index.js';

export function seedPlatformDemographicsFixtures(): void {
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
