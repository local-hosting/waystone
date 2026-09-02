import { stepRegistrySmoke } from '../../helpers/step-smoke.js';
import { describe, expect, it } from 'vitest';
import { runDerive } from '../../../src/compiles/compile-registry.js';

stepRegistrySmoke(6, 'derive', '06-derive');

describe('06-derive runner', () => {
  it('exports runDerive', () => {
    expect(typeof runDerive).toBe('function');
  });
});
