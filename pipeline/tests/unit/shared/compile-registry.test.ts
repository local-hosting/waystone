import { describe, expect, it } from 'vitest';
import { COMPILE_TARGETS } from '../../../src/compiles/definitions.js';
import {
  getCompileAdapter,
  listCompileAdapters,
  COMPILE_ADAPTER_ORDER,
  COMPILE_ADAPTERS,
} from '../../../src/compiles/compile-registry.js';

describe('compile registry', () => {
  it('registers CDN compile targets only (attribute layers: fieldwise-feeds)', () => {
    expect(COMPILE_ADAPTER_ORDER).toEqual(['geo-index', 'us-geo-index']);
    expect(listCompileAdapters()).toHaveLength(2);
  });

  it('exposes a handler for every compile step on each target', () => {
    for (const adapter of COMPILE_ADAPTERS) {
      const target = COMPILE_TARGETS.find((s) => s.id === adapter.targetId);
      expect(target, `missing compile target definition for ${adapter.targetId}`).toBeDefined();
      for (const stepId of target!.compile) {
        expect(typeof adapter.handlers[stepId]).toBe('function');
      }
    }
  });

  it('loads us-geo-index adapter handlers', () => {
    expect(getCompileAdapter('us-geo-index').handlers.extract).toBeTypeOf('function');
    expect(getCompileAdapter('us-geo-index').handlers.crosswalk).toBeTypeOf('function');
    expect(getCompileAdapter('us-geo-index').handlers.derive).toBeTypeOf('function');
  });
});
