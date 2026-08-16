/**
 * Extract — verify or pull raw geographic inputs.
 */

export * from '../../host/formats/index.js';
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
} from '../../host/stacks/compile-registry.js';
