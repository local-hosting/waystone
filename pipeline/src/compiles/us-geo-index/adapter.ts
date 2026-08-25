import type { CompileAdapter } from '../types.js';
import { buildUsCrosswalkTables } from './crosswalk.js';
import { buildUsCrosswalkShapes } from './derive.js';
import { extractUsGeoIndex } from './extract.js';
import { normalizeUsGeoIndex } from './normalize.js';
import { validateUsGeoIndex } from './validate.js';

export const usGeoIndexCompileAdapter: CompileAdapter = {
  targetId: 'us-geo-index',
  handlers: {
    extract: () => extractUsGeoIndex(),
    normalize: () => normalizeUsGeoIndex(),
    crosswalk: () => buildUsCrosswalkTables(),
    derive: () => buildUsCrosswalkShapes(),
    validate: validateUsGeoIndex,
  },
};
