import { describe, expect, it } from 'vitest';
import { PIPELINE_STEPS } from '../../host/pipeline/order.js';

/** Minimal registry test when a step has no dedicated behavior tests yet. */
export function stepRegistrySmoke(stepN: number, stepId: string, folder: string): void {
  describe(`pipeline step ${stepN} (${stepId})`, () => {
    it('is registered in PIPELINE_STEPS', () => {
      const row = PIPELINE_STEPS.find((s) => s.id === stepId);
      expect(row).toMatchObject({ n: stepN, id: stepId, folder });
    });
  });
}
