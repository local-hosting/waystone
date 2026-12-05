import {
  COMPILE_TARGETS,
  defaultCompileTargetIds,
  getCompileTarget,
  resolveCompileOrder,
} from '../compiles/definitions.js';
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
  targetIds: string[];
  stepsRun: Array<{ targetId: string; stepId: CompileStepId }>;
};

export type DeliverResult = {
  steps: DeliverStepId[];
  results: unknown[];
};

export type { IngestResult };

function printCompileStepHeader(stepId: CompileStepId, targetIds: string[]): void {
  const summary = compileStepSummary(stepId);
  printSectionBox(formatStepLabel(stepId), targetIds.join(', '));
  if (summary) {
    console.log(`  ${c.dim(summary)}`);
  }
  resetStepSections();
}

export function listCompileTargets(): typeof COMPILE_TARGETS {
  return COMPILE_TARGETS;
}

export async function runCompileStepForTargets(
  stepId: CompileStepId,
  targetIds: string[]
): Promise<CompileResult> {
  const targets = resolveCompileOrder(targetIds);
  const stepsRun: CompileResult['stepsRun'] = [];

  const activeTargets = targets.filter((s) => s.compile.includes(stepId));
  if (activeTargets.length > 0) {
    printCompileStepHeader(
      stepId,
      activeTargets.map((s) => s.id)
    );
  }

  for (const target of targets) {
    if (!target.compile.includes(stepId)) {
      continue;
    }
    await runCompileStep(stepId, { targetId: target.id });
    stepsRun.push({ targetId: target.id, stepId });
  }

  return { targetIds: targets.map((s) => s.id), stepsRun };
}

export async function runCompile(targetIds?: string[]): Promise<CompileResult> {
  const ids = targetIds ?? defaultCompileTargetIds();
  const targets = resolveCompileOrder(ids);
  const stepsRun: CompileResult['stepsRun'] = [];

  for (const target of targets) {
    for (const step of target.compile) {
      printCompileStepHeader(step, [target.id]);
      await runCompileStep(step, { targetId: target.id });
      stepsRun.push({ targetId: target.id, stepId: step });
    }
  }

  return { targetIds: targets.map((s) => s.id), stepsRun };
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
    out.compile = await runCompile(options.targets);
  }

  if (options.deliver?.length) {
    out.deliver = await deliverSteps(options.deliver, options.publish ?? {});
  }

  return out;
}

export {
  defaultCompileTargetIds,
  getCompileTarget,
  resolveCompileOrder,
};

export { ingestSources } from './ingest.js';
