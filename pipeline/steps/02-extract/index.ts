/**
 * Extract — verify or pull raw geographic inputs.
 */

export * from '../../src/formats/index.js';
export {
  ingestTigerGeo,
  censusAdapterPaths,
  TIGER_ZCTA_OUT,
  TIGER_TRACT_OUT,
} from '../../adapters/census/tiger/ingest-geo.js';
export {
  runExtract,
  extractGeorefConus,
  extractDemographicsConus,
  extractPlatformGeo,
} from '../../src/stacks/compile-registry.js';
