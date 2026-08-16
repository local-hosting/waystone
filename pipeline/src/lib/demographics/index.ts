export type {
  DemographicField,
  DemographicsOptions,
  DemographicsResult,
} from './types.js';

export {
  aggregateDemographics,
  filterDemographicsByBounds,
  filterDemographicsByPolygon,
  getPolygonBounds,
} from './aggregate.js';

export type { ZipCentroid } from './zipcode.js';
export {
  loadH3ZipIndex,
  loadH3ZipIndexFromUrl,
  isH3IndexLoaded,
  getH3IndexStats,
  findZipsInPolygonLocal,
  loadDemographicsData,
  isDemographicsDataLoaded,
  getLocalDemographics,
  getCachedDemographics,
  isDemographicsCacheLoaded,
  getZipForPoint,
  findZipsInRadius,
  filterZipsByPolygon,
  findZipsInPolygon,
  estimateTravelRadius,
  estimateTravelRadiusMiles,
  clearZipCache,
} from './zipcode.js';

export { initializeZipIndex, loadZipIndexData } from './zip-h3-index.js';
