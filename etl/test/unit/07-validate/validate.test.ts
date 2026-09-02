import { stepRegistrySmoke } from '../../helpers/step-smoke.js';
import { describe, expect, it } from 'vitest';
import { runValidate } from '../../../src/compiles/compile-registry.js';

stepRegistrySmoke(7, 'validate', '07-validate');

describe('07-validate runner', () => {
  it('exports runValidate', () => {
    expect(typeof runValidate).toBe('function');
  });
});
