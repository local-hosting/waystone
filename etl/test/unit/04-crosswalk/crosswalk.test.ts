import { stepRegistrySmoke } from '../../helpers/step-smoke.js';
import { describe, expect, it } from 'vitest';
import { runCrosswalk } from '../../../src/compiles/compile-registry.js';

stepRegistrySmoke(4, 'crosswalk', '04-crosswalk');

describe('04-crosswalk runner', () => {
  it('exports runCrosswalk', () => {
    expect(typeof runCrosswalk).toBe('function');
  });
});
