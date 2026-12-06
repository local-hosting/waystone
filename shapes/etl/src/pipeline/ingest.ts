import { resetStepSections } from './log.js';
import { runIngest } from '../ingest/registry.js';
import type { IngestContext, IngestSourceId } from '../types/ingest-adapter.js';

export type IngestResult = {
  sources: IngestSourceId[];
  fetch: boolean;
};

export async function ingestSources(
  sourceIds: IngestSourceId[],
  ctx: IngestContext = {}
): Promise<IngestResult> {
  resetStepSections();

  for (const sourceId of sourceIds) {
    await runIngest(sourceId, ctx);
  }

  return { sources: sourceIds, fetch: ctx.fetch === true };
}

export { runIngest };
