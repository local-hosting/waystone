import type { CompileStepId, CompileContext } from '../pipeline/types.js';

export type CompileStepRunner = (ctx: CompileContext) => void | Promise<void>;

/** Compile handlers for one target — mirrors `IngestSourceAdapter` for steps 2–7. */
export type CompileAdapter = {
  targetId: string;
  handlers: Partial<Record<CompileStepId, CompileStepRunner>>;
};
