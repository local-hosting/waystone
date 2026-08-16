import type { StackCompileAdapter } from '../types.js';
import { extractDemographicsConus } from './extract.js';
import { buildDemographicsConus } from './shard.js';
import { validateDemographicsConus } from './validate.js';

export const demographicsConusCompileAdapter: StackCompileAdapter = {
  stackId: 'demographics-conus',
  handlers: {
    extract: () => extractDemographicsConus(),
    shard: () => buildDemographicsConus(),
    validate: validateDemographicsConus,
  },
};
