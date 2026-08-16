import type { StackCompileAdapter } from '../types.js';
import { extractRatingsConus } from './extract.js';
import { buildRatingsConus } from './shard.js';
import { validateRatingsConus } from './validate.js';

export const ratingsConusCompileAdapter: StackCompileAdapter = {
  stackId: 'ratings-conus',
  handlers: {
    extract: () => extractRatingsConus(),
    shard: () => buildRatingsConus(),
    validate: validateRatingsConus,
  },
};
