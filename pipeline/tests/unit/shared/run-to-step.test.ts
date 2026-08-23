import { describe, expect, it } from 'vitest';
import {
  assertValidMaxStep,
  stepsThrough,
} from '../../../src/pipeline/run-to-step.js';

describe('run-to-step', () => {
  it('stepsThrough(1) is ingest only', () => {
    expect(stepsThrough(1).map((s) => s.id)).toEqual(['ingest']);
  });

  it('stepsThrough(7) runs ingest through validate', () => {
    expect(stepsThrough(7).map((s) => s.id)).toEqual([
      'ingest',
      'extract',
      'normalize',
      'crosswalk',
      'shard',
      'derive',
      'validate',
    ]);
  });

  it('rejects out-of-range max step', () => {
    expect(() => assertValidMaxStep(0)).toThrow(/1–7/);
    expect(() => assertValidMaxStep(8)).toThrow(/1–7/);
  });
});
