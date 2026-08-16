import { describe, expect, it } from 'vitest';
import {
  buildGlobeCdnBuildPlan,
  parseGlobeCdnPartialStep,
} from '../../../host/export/globe-cdn-build-plan.js';

describe('globe-cdn-build-plan', () => {
  it('includes dma steps by default', () => {
    const plan = buildGlobeCdnBuildPlan({ includeMarkets: true });
    expect(plan.activeStepIds.has('cell-layers')).toBe(true);
    expect(plan.activeStepIds.has('dma-markets')).toBe(true);
    expect(plan.steps.find((step) => step.id === 'dma-markets')?.skipReason).toBeUndefined();
  });

  it('skips dma when markets disabled', () => {
    const plan = buildGlobeCdnBuildPlan({ includeMarkets: false });
    expect(plan.activeStepIds.has('dma-markets')).toBe(false);
    expect(plan.steps.find((step) => step.id === 'dma-markets')?.skipReason).toBeTruthy();
  });

  it('parses partial step names', () => {
    expect(parseGlobeCdnPartialStep('cell-layers')).toBe('cell-layers');
    expect(() => parseGlobeCdnPartialStep('nope')).toThrow(/unknown cdn --only step/);
  });
});
