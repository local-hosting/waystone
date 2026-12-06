/**
 * Run pipeline steps 1..maxStep in global numbered order.
 */

import { resolveIngestRequest } from '../ingest/request.js';
import { resolveCompileIds } from '../compiles/domains.js';
import {
  COMPILE_STEP_ORDER,
  DELIVER_STEP_ORDER,
  NUMBERED_COMPILE_STEPS,
  NUMBERED_DELIVER_STEPS,
  PIPELINE_STEPS,
  type PipelineStepDef,
} from './order.js';
import { ingestSources } from './ingest.js';
import { runCompileStepForTargets } from './run.js';
import { deliverSteps } from './run.js';
import type { CompileStepId, DeliverStepId } from './types.js';
import type { PublishContext } from './deliver-types.js';
import { printSectionBox } from './section-box.js';
import { resetStepSections } from './log.js';

export const PIPELINE_MAX_STEP = PIPELINE_STEPS.length;
export const PIPELINE_MIN_STEP = 1;

export type RunToStepOptions = {
  /** Run steps 1 through this number (inclusive). */
  maxStep: number;
  targets?: string[];
  ingestFetch?: boolean;
  ingestPassthrough?: string[];
  /** Ingest source arg (census, nielsen, all, …). Default: all default sources. */
  ingestSource?: string;
  publish?: PublishContext;
};

export type RunToStepEntry = {
  n: number;
  id: string;
  folder: string;
};

export type RunToStepResult = {
  maxStep: number;
  targetIds: string[];
  steps: RunToStepEntry[];
  results: Record<string, unknown>;
};

export function assertValidMaxStep(maxStep: number): void {
  if (!Number.isInteger(maxStep) || maxStep < PIPELINE_MIN_STEP || maxStep > PIPELINE_MAX_STEP) {
    throw new Error(
      `max step must be an integer ${PIPELINE_MIN_STEP}–${PIPELINE_MAX_STEP}, got ${maxStep}`
    );
  }
}

/** Steps that would run for `run --to N` (pure, for tests). */
export function stepsThrough(maxStep: number): PipelineStepDef[] {
  assertValidMaxStep(maxStep);
  return PIPELINE_STEPS.filter((s) => s.n <= maxStep);
}

export async function runPipelineToStep(options: RunToStepOptions): Promise<RunToStepResult> {
  assertValidMaxStep(options.maxStep);
  const maxStep = options.maxStep;
  const targetIds = resolveCompileIds(options.targets?.[0]);
  const steps: RunToStepEntry[] = [];
  const results: Record<string, unknown> = {};

  printSectionBox('Geo Pipeline', `through step ${maxStep}`);
  resetStepSections();

  if (maxStep >= 1) {
    const { sources, passthrough } = resolveIngestRequest(
      options.ingestSource,
      options.ingestPassthrough ?? []
    );
    results.ingest = await ingestSources(sources, {
      fetch: options.ingestFetch,
      passthrough: passthrough.length ? passthrough : undefined,
    });
    steps.push({ n: 1, id: 'ingest', folder: '01-ingest' });
  }

  for (const stepId of COMPILE_STEP_ORDER) {
    const meta = NUMBERED_COMPILE_STEPS.find((s) => s.id === stepId);
    if (!meta || meta.n > maxStep) continue;
    results[stepId] = await runCompileStepForTargets(stepId as CompileStepId, targetIds);
    steps.push({ n: meta.n, id: stepId, folder: meta.folder });
  }

  for (const stepId of DELIVER_STEP_ORDER) {
    const meta = NUMBERED_DELIVER_STEPS.find((s) => s.id === stepId);
    if (!meta || meta.n > maxStep) continue;
    results[stepId] = await deliverSteps([stepId as DeliverStepId], options.publish ?? {});
    steps.push({ n: meta.n, id: stepId, folder: meta.folder });
  }

  return { maxStep, targetIds, steps, results };
}

export function formatStepsList(): string {
  return PIPELINE_STEPS.map(
    (s) => `  ${s.n}. ${s.label.padEnd(10)} steps/${s.folder}${s.summary ? ` — ${s.summary}` : ''}`
  ).join('\n');
}
