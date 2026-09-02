import { createStepProgress, type StepProgress } from '../../src/cli/progress.js';
import type { GlobeBuildPlan, GlobeBuildStepId } from './globe-build-plan.js';

export type DistExportProgress = StepProgress & {
  isActive: (stepId: GlobeBuildStepId) => boolean;
  stepLabel: (stepId: GlobeBuildStepId) => string;
};

export function createDistExportProgress(plan: GlobeBuildPlan): DistExportProgress {
  const activeSteps = plan.steps.filter(
    (step) => plan.activeStepIds.has(step.id) && !step.skipReason
  );
  const stepProgress = createStepProgress({
    label: 'dist',
    totalSteps: activeSteps.length,
  });
  const labelById = new Map(plan.steps.map((step) => [step.id, step.label]));

  return {
    ...stepProgress,
    isActive(stepId: GlobeBuildStepId): boolean {
      const step = plan.steps.find((entry) => entry.id === stepId);
      return plan.activeStepIds.has(stepId) && !step?.skipReason;
    },
    stepLabel(stepId: GlobeBuildStepId): string {
      return labelById.get(stepId) ?? stepId;
    },
  };
}

export async function runDistExportStep(
  progress: DistExportProgress | null,
  stepId: GlobeBuildStepId,
  fn: () => void | Promise<void>,
  detail?: string | (() => string | undefined)
): Promise<void> {
  if (!progress?.isActive(stepId)) {
    await fn();
    return;
  }
  const label = progress.stepLabel(stepId);
  progress.begin(label);
  try {
    await fn();
    const resolvedDetail = typeof detail === 'function' ? detail() : detail;
    progress.complete(resolvedDetail);
  } catch (error) {
    progress.fail(label, error instanceof Error ? error.message : String(error));
    throw error;
  }
}
