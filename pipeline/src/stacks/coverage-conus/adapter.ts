import type { StackCompileAdapter } from '../types.js';
import { extractCoverageConus } from './extract.js';
import { buildCoverageConus } from './shard.js';
import { validateCoverageConus } from './validate.js';

export const coverageConusCompileAdapter: StackCompileAdapter = {
  stackId: 'coverage-conus',
  handlers: {
    extract: () => extractCoverageConus(),
    shard: () => buildCoverageConus(),
    validate: validateCoverageConus,
  },
};
