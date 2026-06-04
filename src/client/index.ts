export type { GlobeCdnClient } from '../paths.js';
export { createGlobeCdnClient } from '../paths.js';
export {
  loadGeorefCrosswalkFromCdn,
  loadMarketDemographicsFromCdn,
  prefetchCdnDemographicsIndexes,
  type GlobeCdnClientLog,
  type LoadMarketDemographicsFromCdnOptions,
} from './demographics.js';
