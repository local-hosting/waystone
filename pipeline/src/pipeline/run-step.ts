/**
 * Run a single compile-phase pipeline step for a stack.
 */

import {
  runCrosswalk,
  runDerive,
  runExtract,
  runNormalize,
  runShard,
  runValidate,
} from '../stacks/compile-registry.js';
import { COMPILE_STEP_ORDER, type CompileStepId, type StackContext } from './types.js';

export type StepRunner = (ctx: StackContext) => void | Promise<void>;

const COMPILE_RUNNERS: Record<CompileStepId, StepRunner> = {
  extract: runExtract,
  normalize: runNormalize,
  crosswalk: runCrosswalk,
  shard: runShard,
  derive: runDerive,
  validate: runValidate,
};

export function runCompileStep(stepId: CompileStepId, ctx: StackContext): void | Promise<void> {
  return COMPILE_RUNNERS[stepId](ctx);
}

export function listCompileSteps(): CompileStepId[] {
  return [...COMPILE_STEP_ORDER];
}

export function stacksForCompileStep(
  stepId: CompileStepId,
  stackIds: string[],
  stackCompileSteps: Map<string, CompileStepId[]>
): string[] {
  const requested = new Set(stackIds);
  return [...requested].filter((id) => stackCompileSteps.get(id)?.includes(stepId));
}

export { COMPILE_STEP_ORDER };
