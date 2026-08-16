import type { StackCompileAdapter } from '../types.js';
import { extractPlatformGeo } from './extract.js';
import { buildPlatformGeo } from './platform-geo.js';
import { validatePlatformGeo } from './validate.js';

export const platformGeoCompileAdapter: StackCompileAdapter = {
  stackId: 'platform-geo',
  handlers: {
    extract: () => extractPlatformGeo(),
    shard: () => {
      buildPlatformGeo();
    },
    validate: validatePlatformGeo,
  },
};
