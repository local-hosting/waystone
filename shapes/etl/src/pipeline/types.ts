/**
 * Pipeline types — compile targets, run options, compile/deliver step ids.
 */

import type { PublishContext } from './deliver-types.js';
import type { IngestSourceId } from '../ingest/types.js';

export type PipelineStepId =
  | 'ingest'
  | 'extract'
  | 'normalize'
  | 'crosswalk'
  | 'shard'
  | 'derive'
  | 'validate'
  | 'publish'
  | 'announce'
  | 'pack';

export type CompileStepId = Extract<
  PipelineStepId,
  'extract' | 'normalize' | 'crosswalk' | 'shard' | 'derive' | 'validate'
>;

export type DeliverStepId = Extract<PipelineStepId, 'publish' | 'announce' | 'pack'>;

export type CompileContext = {
  targetId: string;
  dryRun?: boolean;
};

export type { PublishContext };

export type PipelineRunOptions = {
  targets?: string[];
  ingest?: boolean | IngestSourceId[];
  ingestFetch?: boolean;
  ingestPassthrough?: string[];
  compile?: boolean;
  deliver?: DeliverStepId[];
  publish?: PublishContext;
};

export type IngestContext = {
  fetch?: boolean;
  passthrough?: string[];
};

export type CompileTarget = {
  id: string;
  description: string;
  dataRoot: string;
  defaultCompile: boolean;
  dependsOn?: string[];
  compile: CompileStepId[];
};

export type StepRunner = (ctx: CompileContext) => void | Promise<void>;

export type PublishStepRunner = (ctx: PublishContext) => Promise<unknown>;

export function defineCompileTarget(def: CompileTarget): CompileTarget {
  return def;
}

export {
  COMPILE_STEP_ORDER,
  DELIVER_STEP_ORDER,
  PIPELINE_STEPS,
} from './order.js';

export type { IngestSourceId };
