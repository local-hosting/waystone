import type { StackCompileAdapter } from '../types.js';
import { buildGeorefCrosswalks } from './crosswalk.js';
import { buildGeorefShapes } from './derive.js';
import { extractGeorefConus } from './extract.js';
import { normalizeGeorefConus } from './normalize.js';
import { validateGeorefConus } from './validate.js';

export const georefConusCompileAdapter: StackCompileAdapter = {
  stackId: 'georef-conus',
  handlers: {
    extract: () => extractGeorefConus(),
    normalize: () => normalizeGeorefConus(),
    crosswalk: () => buildGeorefCrosswalks(),
    derive: () => buildGeorefShapes(),
    validate: validateGeorefConus,
  },
};
