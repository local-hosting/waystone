import { describe, expect, it } from 'vitest';
import {
  buildGlobeBuildPlan,
  parseGlobePartialStep,
} from '../../../core/publish/globe-build-plan.js';

describe('globe-build-plan', () => {
  it('includes dma steps by default', () => {
    const plan = buildGlobeBuildPlan({ includeMarkets: true });
    expect(plan.activeStepIds.has('cell-layers')).toBe(true);
    expect(plan.activeStepIds.has('dma-markets')).toBe(true);
    expect(plan.steps.find((step) => step.id === 'dma-markets')?.skipReason).toBeUndefined();
  });

  it('uses canada-only steps when US disabled', () => {
    const plan = buildGlobeBuildPlan({ includeUs: false, includeCanada: true });
    expect(plan.steps.some((step) => step.id === 'canada-places')).toBe(true);
    expect(plan.steps.some((step) => step.id === 'counties')).toBe(false);
    expect(plan.activeStepIds.has('canada-places')).toBe(true);
  });

  it('skips dma when markets disabled', () => {
    const plan = buildGlobeBuildPlan({ includeMarkets: false });
    expect(plan.activeStepIds.has('dma-markets')).toBe(false);
    expect(plan.steps.find((step) => step.id === 'dma-markets')?.skipReason).toBeTruthy();
  });

  it('parses partial step names', () => {
    expect(parseGlobePartialStep('cell-layers')).toBe('cell-layers');
    expect(parseGlobePartialStep('cities')).toBe('cities');
    expect(() => parseGlobePartialStep('nope')).toThrow(/unknown cdn --only step/);
  });
});
