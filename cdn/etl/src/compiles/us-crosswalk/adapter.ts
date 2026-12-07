import type { CompileAdapter } from '../types.js';
import { buildUsCrosswalkTables } from './crosswalk.js';
import { buildUsCrosswalkShapes } from './derive.js';
import { extractUsCrosswalk } from './extract.js';
import { normalizeUsCrosswalk } from './normalize.js';
import { validateUsCrosswalk } from './validate.js';

export const usCrosswalkCompileAdapter: CompileAdapter = {
  targetId: 'us-crosswalk',
  handlers: {
    extract: () => extractUsCrosswalk(),
    normalize: () => normalizeUsCrosswalk(),
    crosswalk: () => buildUsCrosswalkTables(),
    derive: () => buildUsCrosswalkShapes(),
    validate: validateUsCrosswalk,
  },
};
