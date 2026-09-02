import { describe, expect, it } from 'vitest';
import { COMPILE_ADAPTER_ORDER } from '../../src/compiles/compile-registry.js';
import { getCompileTarget } from '../../src/compiles/definitions.js';

describe('pipeline integration', () => {
  it('registers us-crosswalk only for CDN compile', () => {
    expect(COMPILE_ADAPTER_ORDER).toEqual(['h3-index', 'us-crosswalk']);
  });

  it('us-crosswalk target has crosswalk compile steps', () => {
    const target = getCompileTarget('us-crosswalk');
    expect(target.compile).toEqual(['extract', 'normalize', 'crosswalk', 'derive', 'validate']);
  });
});
