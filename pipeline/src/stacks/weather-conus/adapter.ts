import type { StackCompileAdapter } from '../types.js';
import { extractWeatherConus } from './extract.js';
import { buildWeatherConus } from './shard.js';
import { validateWeatherConus } from './validate.js';

export const weatherConusCompileAdapter: StackCompileAdapter = {
  stackId: 'weather-conus',
  handlers: {
    extract: () => extractWeatherConus(),
    shard: () => buildWeatherConus(),
    validate: validateWeatherConus,
  },
};
