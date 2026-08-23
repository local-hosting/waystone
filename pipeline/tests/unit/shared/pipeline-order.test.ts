import { describe, expect, it } from 'vitest';
import { COMPILE_STEP_ORDER, DELIVER_STEP_ORDER, PIPELINE_STEPS } from '../../../src/pipeline/order.js';

describe('shared pipeline order', () => {
  it('defines 7 numbered compile steps (deliver moved to fieldwise-feeds)', () => {
    expect(PIPELINE_STEPS).toHaveLength(7);
    expect(PIPELINE_STEPS.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('maps compile steps 2–7', () => {
    expect(COMPILE_STEP_ORDER).toEqual([
      'extract',
      'normalize',
      'crosswalk',
      'shard',
      'derive',
      'validate',
    ]);
  });

  it('has no deliver steps in shapes repo', () => {
    expect(DELIVER_STEP_ORDER).toEqual([]);
  });

  it('folder names match steps/ layout', () => {
    expect(PIPELINE_STEPS.map((s) => s.folder)).toEqual([
      '01-ingest',
      '02-extract',
      '03-normalize',
      '04-crosswalk',
      '05-shard',
      '06-derive',
      '07-validate',
    ]);
  });
});
