import type { CompileStepId, StackContext } from '../pipeline/types.js';

export type StackStepRunner = (ctx: StackContext) => void | Promise<void>;

/** Compile handlers for one stack — mirrors `IngestSourceAdapter` for steps 2–7. */
export type StackCompileAdapter = {
  stackId: string;
  handlers: Partial<Record<CompileStepId, StackStepRunner>>;
};
