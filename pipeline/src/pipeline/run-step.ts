/**
 * Run a single compile-phase pipeline step for a compile target.
 */

import {
  runCrosswalk,
  runDerive,
  runExtract,
  runNormalize,
  runShard,
  runValidate,
} from '../compiles/compile-registry.js';
import { COMPILE_STEP_ORDER, type CompileStepId, type CompileContext } from './types.js';

export type StepRunner = (ctx: CompileContext) => void | Promise<void>;

const COMPILE_RUNNERS: Record<CompileStepId, StepRunner> = {
  extract: runExtract,
  normalize: runNormalize,
  crosswalk: runCrosswalk,
  shard: runShard,
  derive: runDerive,
  validate: runValidate,
};

export function runCompileStep(stepId: CompileStepId, ctx: CompileContext): void | Promise<void> {
  return COMPILE_RUNNERS[stepId](ctx);
}

export function listCompileSteps(): CompileStepId[] {
  return [...COMPILE_STEP_ORDER];
}

export function targetsForCompileStep(
  stepId: CompileStepId,
  targetIds: string[],
  targetCompileSteps: Map<string, CompileStepId[]>
): string[] {
  const requested = new Set(targetIds);
  return [...requested].filter((id) => targetCompileSteps.get(id)?.includes(stepId));
}

export { COMPILE_STEP_ORDER };
