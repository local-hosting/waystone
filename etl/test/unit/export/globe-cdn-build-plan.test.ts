import { describe, expect, it } from 'vitest';
import {
  buildShapesCdnBuildPlan,
  parseShapesCdnPartialStep,
} from '../../../core/publish/globe-cdn-build-plan.js';

describe('globe-cdn-build-plan', () => {
  it('includes dma steps by default', () => {
    const plan = buildShapesCdnBuildPlan({ includeMarkets: true });
    expect(plan.activeStepIds.has('cell-layers')).toBe(true);
    expect(plan.activeStepIds.has('dma-markets')).toBe(true);
    expect(plan.steps.find((step) => step.id === 'dma-markets')?.skipReason).toBeUndefined();
  });

  it('uses canada-only steps when US disabled', () => {
    const plan = buildShapesCdnBuildPlan({ includeUs: false, includeCanada: true });
    expect(plan.steps.some((step) => step.id === 'canada-places')).toBe(true);
    expect(plan.steps.some((step) => step.id === 'counties')).toBe(false);
    expect(plan.activeStepIds.has('canada-places')).toBe(true);
  });

  it('skips dma when markets disabled', () => {
    const plan = buildShapesCdnBuildPlan({ includeMarkets: false });
    expect(plan.activeStepIds.has('dma-markets')).toBe(false);
    expect(plan.steps.find((step) => step.id === 'dma-markets')?.skipReason).toBeTruthy();
  });

  it('parses partial step names', () => {
    expect(parseShapesCdnPartialStep('cell-layers')).toBe('cell-layers');
    expect(() => parseShapesCdnPartialStep('nope')).toThrow(/unknown cdn --only step/);
  });
});
