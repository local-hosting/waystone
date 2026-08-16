import { describe, expect, it } from 'vitest';
import { COMPILE_STEP_ORDER, DELIVER_STEP_ORDER, PIPELINE_STEPS } from '../../../host/pipeline/order.js';

describe('shared pipeline order', () => {
  it('defines 10 numbered steps', () => {
    expect(PIPELINE_STEPS).toHaveLength(10);
    expect(PIPELINE_STEPS.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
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

  it('maps deliver steps 8–10', () => {
    expect(DELIVER_STEP_ORDER).toEqual(['publish', 'announce', 'pack']);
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
      '08-publish',
      '09-announce',
      '10-pack',
    ]);
  });
});
