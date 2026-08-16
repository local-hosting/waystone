import {
  ALL_STACKS,
  defaultCompileStackIds,
  getStack,
  resolveStackOrder,
} from '../stacks/definitions.js';
import { runCompileStep } from './compile-steps.js';
import { runDeliverStep } from './deliver-steps.js';
import { ingestSources as runIngestSources } from './ingest.js';
import {
  formatStepLabel,
  compileStepSummary,
} from './order.js';
import { resetStepSections, printSectionBox } from './log.js';
import { c } from './terminal-color.js';
import {
  ingestSourcesOrdered,
  resolveIngestRequest,
  resolveIngestSourceIds,
} from '../ingest/request.js';
import type {
  CompileStepId,
  DeliverStepId,
  IngestSourceId,
  PipelineRunOptions,
  PublishContext,
} from './types.js';
import type { IngestResult } from './ingest.js';

export type CompileResult = {
  stackIds: string[];
  stepsRun: Array<{ stackId: string; stepId: CompileStepId }>;
};

export type DeliverResult = {
  steps: DeliverStepId[];
  results: unknown[];
};

export type { IngestResult };

function printCompileStepHeader(stepId: CompileStepId, stackIds: string[]): void {
  const summary = compileStepSummary(stepId);
  printSectionBox(formatStepLabel(stepId), stackIds.join(', '));
  if (summary) {
    console.log(`  ${c.dim(summary)}`);
  }
  resetStepSections();
}

export function listStacks(): typeof ALL_STACKS {
  return ALL_STACKS;
}

export async function runCompileStepForStacks(
  stepId: CompileStepId,
  stackIds: string[]
): Promise<CompileResult> {
  const stacks = resolveStackOrder(stackIds);
  const stepsRun: CompileResult['stepsRun'] = [];

  const activeStacks = stacks.filter((s) => s.compile.includes(stepId));
  if (activeStacks.length > 0) {
    printCompileStepHeader(
      stepId,
      activeStacks.map((s) => s.id)
    );
  }

  for (const stack of stacks) {
    if (!stack.compile.includes(stepId)) {
      continue;
    }
    await runCompileStep(stepId, { stackId: stack.id });
    stepsRun.push({ stackId: stack.id, stepId });
  }

  return { stackIds: stacks.map((s) => s.id), stepsRun };
}

export async function compileStacks(stackIds?: string[]): Promise<CompileResult> {
  const ids = stackIds ?? defaultCompileStackIds();
  const stacks = resolveStackOrder(ids);
  const stepsRun: CompileResult['stepsRun'] = [];

  for (const stack of stacks) {
    for (const step of stack.compile) {
      printCompileStepHeader(step, [stack.id]);
      await runCompileStep(step, { stackId: stack.id });
      stepsRun.push({ stackId: stack.id, stepId: step });
    }
  }

  return { stackIds: stacks.map((s) => s.id), stepsRun };
}

export async function deliverSteps(
  steps: DeliverStepId[],
  ctx: PublishContext = {}
): Promise<DeliverResult> {
  const results: unknown[] = [];
  for (const step of steps) {
    results.push(await runDeliverStep(step, ctx));
  }
  return { steps, results };
}

export async function runPipeline(options: PipelineRunOptions = {}): Promise<{
  ingest?: IngestResult;
  compile?: CompileResult;
  deliver?: DeliverResult;
}> {
  const out: {
    ingest?: IngestResult;
    compile?: CompileResult;
    deliver?: DeliverResult;
  } = {};

  if (options.ingest) {
    const sourceIds: IngestSourceId[] = Array.isArray(options.ingest)
      ? options.ingest
      : ingestSourcesOrdered({ defaultOnly: true });
    out.ingest = await runIngestSources(sourceIds, {
      fetch: options.ingestFetch,
      passthrough: options.ingestPassthrough,
    });
  }

  if (options.compile !== false) {
    out.compile = await compileStacks(options.stacks);
  }

  if (options.deliver?.length) {
    out.deliver = await deliverSteps(options.deliver, options.publish ?? {});
  }

  return out;
}

export {
  defaultCompileStackIds,
  getStack,
  resolveStackOrder,
};

export { ingestSources } from './ingest.js';
