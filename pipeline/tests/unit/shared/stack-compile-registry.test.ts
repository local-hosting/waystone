import { describe, expect, it } from 'vitest';
import { ALL_STACKS } from '../../../src/stacks/definitions.js';
import {
  getStackCompileAdapter,
  listStackCompileAdapters,
  STACK_COMPILE_ADAPTER_ORDER,
  STACK_COMPILE_ADAPTERS,
} from '../../../src/stacks/compile-registry.js';

describe('stack compile registry', () => {
  it('registers georef → demographics → platform-geo (platform-geo deprecated)', () => {
    expect(STACK_COMPILE_ADAPTER_ORDER).toEqual([
      'us-geo-index',
      'demographics-conus',
      'coverage-conus',
      'migration-conus',
      'weather-conus',
      'ratings-conus',
      'platform-geo',
    ]);
    expect(listStackCompileAdapters()).toHaveLength(7);
  });

  it('exposes a handler for every compile step on each stack', () => {
    for (const adapter of STACK_COMPILE_ADAPTERS) {
      const stack = ALL_STACKS.find((s) => s.id === adapter.stackId);
      expect(stack, `missing stack definition for ${adapter.stackId}`).toBeDefined();
      for (const stepId of stack!.compile) {
        expect(typeof adapter.handlers[stepId]).toBe('function');
      }
    }
  });

  it('loads adapters by stack id', () => {
    expect(getStackCompileAdapter('us-geo-index').handlers.extract).toBeTypeOf('function');
    expect(getStackCompileAdapter('platform-geo').handlers.shard).toBeTypeOf('function');
    expect(getStackCompileAdapter('coverage-conus').stackId).toBe('coverage-conus');
  });

  it('does not register handlers for steps outside stack compile list', () => {
    const demographics = getStackCompileAdapter('demographics-conus');
    expect(demographics.handlers.derive).toBeUndefined();
    expect(demographics.handlers.crosswalk).toBeUndefined();
  });
});
