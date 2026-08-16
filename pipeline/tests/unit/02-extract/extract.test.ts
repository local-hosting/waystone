import { stepRegistrySmoke } from '../../helpers/step-smoke.js';

stepRegistrySmoke(2, 'extract', '02-extract');

import { describe, expect, it } from 'vitest';
import { runExtract } from '../../../steps/02-extract/index.js';

describe('02-extract runner', () => {
  it('exports runExtract', () => {
    expect(typeof runExtract).toBe('function');
  });
});
