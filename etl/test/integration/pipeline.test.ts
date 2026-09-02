import { describe, expect, it } from 'vitest';
import { COMPILE_ADAPTER_ORDER } from '../../src/compiles/compile-registry.js';
import { getCompileTarget } from '../../src/compiles/definitions.js';

describe('pipeline integration', () => {
  it('registers us-geo-index only for CDN compile', () => {
    expect(COMPILE_ADAPTER_ORDER).toEqual(['geo-index', 'us-geo-index']);
  });

  it('us-geo-index target has crosswalk compile steps', () => {
    const target = getCompileTarget('us-geo-index');
    expect(target.compile).toEqual(['extract', 'normalize', 'crosswalk', 'derive', 'validate']);
  });
});
