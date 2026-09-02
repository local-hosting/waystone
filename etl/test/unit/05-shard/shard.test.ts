import { stepRegistrySmoke } from '../../helpers/step-smoke.js';
import { describe, expect, it } from 'vitest';
import { runShard } from '../../../src/compiles/compile-registry.js';

stepRegistrySmoke(5, 'shard', '05-shard');

describe('05-shard runner', () => {
  it('exports runShard', () => {
    expect(typeof runShard).toBe('function');
  });
});
