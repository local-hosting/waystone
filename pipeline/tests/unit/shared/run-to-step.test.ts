import { describe, expect, it } from 'vitest';
import {
  assertValidMaxStep,
  stepsThrough,
} from '../../../host/pipeline/run-to-step.js';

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

  it('stepsThrough(10) includes deliver steps', () => {
    expect(stepsThrough(10).map((s) => s.id)).toEqual([
      'ingest',
      'extract',
      'normalize',
      'crosswalk',
      'shard',
      'derive',
      'validate',
      'publish',
      'announce',
      'pack',
    ]);
  });

  it('rejects out-of-range max step', () => {
    expect(() => assertValidMaxStep(0)).toThrow(/1–10/);
    expect(() => assertValidMaxStep(11)).toThrow(/1–10/);
  });
});
