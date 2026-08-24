import type { CompileAdapter } from '../types.js';
import { buildGeoIndexCrosswalks } from './crosswalk.js';
import { buildGeoIndexCatalog } from './derive.js';
import { validateGeoIndex } from './validate.js';

export const geoIndexCompileAdapter: CompileAdapter = {
  targetId: 'geo-index',
  handlers: {
    crosswalk: () => buildGeoIndexCrosswalks(),
    derive: () => buildGeoIndexCatalog(),
    validate: validateGeoIndex,
  },
};
