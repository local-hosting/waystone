import { describe, expect, it } from 'vitest';
import { deliverContextFromOptions } from '../../../host/cli/deliver-options.js';

describe('deliverContextFromOptions', () => {
  it('--georef-only publishes catalog + crosswalks without cell shards', () => {
    const ctx = deliverContextFromOptions({ georefOnly: true });
    expect(ctx.georef).toBe(true);
    expect(ctx.demographics).toBe(false);
    expect(ctx.markets).toBe(false);
    expect(ctx.cells).toBe(false);
    expect(ctx.georefCells).toBe(false);
  });

  it('defaults to DMA market lockers, not legacy cell shards', () => {
    const ctx = deliverContextFromOptions({});
    expect(ctx.markets).toBe(true);
    expect(ctx.cells).toBe(false);
  });

  it('--cells opts into legacy per-H3 census cell lockers', () => {
    const ctx = deliverContextFromOptions({ cells: true });
    expect(ctx.cells).toBe(true);
  });

  it('--catalog-only skips census and georef cell lockers', () => {
    const ctx = deliverContextFromOptions({ catalogOnly: true });
    expect(ctx.markets).toBe(false);
    expect(ctx.cells).toBe(false);
    expect(ctx.georefCells).toBe(false);
  });
});
