import { stepRegistrySmoke } from '../../helpers/step-smoke.js';
import { describe, expect, it } from 'vitest';
import { runValidate } from '../../../steps/07-validate/index.js';

stepRegistrySmoke(7, 'validate', '07-validate');

describe('07-validate runner', () => {
  it('exports runValidate', () => {
    expect(typeof runValidate).toBe('function');
  });
});
