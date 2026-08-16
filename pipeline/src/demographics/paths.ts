import { CENSUS_ZIPS_PATH } from '../paths.js';

/** @deprecated ingest demographics live in CENSUS_ZIPS_PATH — use loadCensusZipDemographics() */
export function resolveDemographicsSourceDir(): string {
  return CENSUS_ZIPS_PATH;
}
