/**
 * Numbered shapes pipeline (GeoJSON CDN) — 7 compile steps under repo-root `steps/`.
 */

import type { CompileStepId } from './types.js';
import type { DeliverStepId } from './deliver-types.js';
import type { IngestSourceId } from '../ingest/types.js';

export type PipelineStepDef = {
  n: number;
  id: string;
  folder: string;
  label: string;
  summary?: string;
};

/** Steps 1–7 — folders at repo root (`steps/01-ingest` … `steps/10-pack`). */
export const PIPELINE_STEPS: readonly PipelineStepDef[] = [
  {
    n: 1,
    id: 'ingest',
    folder: '01-ingest',
    label: 'ingest',
    summary: 'External geo sources → adapters/*/data; compile crosswalks and shapes for CDN export.',
  },
  {
    n: 2,
    id: 'extract',
    folder: '02-extract',
    label: 'extract',
    summary: 'Verify raw inputs exist and report sizes — no build/ output yet.',
  },
  {
    n: 3,
    id: 'normalize',
    folder: '03-normalize',
    label: 'normalize',
    summary: 'Clean and canonicalize source data into build/ staging paths.',
  },
  {
    n: 4,
    id: 'crosswalk',
    folder: '04-crosswalk',
    label: 'crosswalk',
    summary: 'ZIP↔H3 r5 crosswalks — canonical join before cell shard.',
  },
  {
    n: 5,
    id: 'shard',
    folder: '05-shard',
    label: 'shard',
    summary: 'Assign records to H3 r5 cell files under build/*/cells/.',
  },
  {
    n: 6,
    id: 'derive',
    folder: '06-derive',
    label: 'derive',
    summary: 'Build derived county shapes and catalog into build/.',
  },
  {
    n: 7,
    id: 'validate',
    folder: '07-validate',
    label: 'validate',
    summary: 'Assert build/ artifacts match catalog contracts.',
  },
] as const;

export const INGEST_SOURCES: readonly {
  id: IngestSourceId;
  label: string;
  summary: string;
}[] = [
  {
    id: 'census',
    label: 'census',
    summary: 'TIGER counties, ZCTA, places, states — GeoJSON inputs for CDN export.',
  },
  {
    id: 'nielsen',
    label: 'nielsen',
    summary: 'DMA boundary polygons for map layers.',
  },
] as const;

export type NumberedCompileStep = PipelineStepDef & { id: CompileStepId };
export type NumberedDeliverStep = PipelineStepDef & { id: DeliverStepId };

export const NUMBERED_COMPILE_STEPS = PIPELINE_STEPS.filter(
  (s): s is NumberedCompileStep =>
    s.n >= 2 && s.n <= 7
) as NumberedCompileStep[];

export const NUMBERED_DELIVER_STEPS = PIPELINE_STEPS.filter(
  (s): s is NumberedDeliverStep => s.n >= 8 && s.n <= 10
) as NumberedDeliverStep[];

const compileById = new Map(NUMBERED_COMPILE_STEPS.map((s) => [s.id, s] as const));
const deliverById = new Map(NUMBERED_DELIVER_STEPS.map((s) => [s.id, s] as const));
const ingestById = new Map(INGEST_SOURCES.map((s) => [s.id, s] as const));

export function formatStepLabel(stepId: CompileStepId | DeliverStepId): string {
  const compile = compileById.get(stepId as CompileStepId);
  if (compile) return `${compile.n}. ${compile.label}`;
  const deliver = deliverById.get(stepId as DeliverStepId);
  if (deliver) return `${deliver.n}. ${deliver.label}`;
  return stepId;
}

export function formatIngestSourceLabel(sourceId: IngestSourceId): string {
  return ingestById.get(sourceId)?.label ?? sourceId;
}

export function compileStepSummary(stepId: CompileStepId): string | undefined {
  return compileById.get(stepId)?.summary;
}

export function ingestSourceSummary(sourceId: IngestSourceId): string | undefined {
  return ingestById.get(sourceId)?.summary;
}

export function stepFolder(stepId: string): string | undefined {
  return PIPELINE_STEPS.find((s) => s.id === stepId)?.folder;
}

export const COMPILE_STEP_ORDER: CompileStepId[] = NUMBERED_COMPILE_STEPS.map((s) => s.id);

export const DELIVER_STEP_ORDER: DeliverStepId[] = NUMBERED_DELIVER_STEPS.map((s) => s.id);

export const PIPELINE_MAX_STEP = PIPELINE_STEPS.length;
export const PIPELINE_MIN_STEP = 1;
