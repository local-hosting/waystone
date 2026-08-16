import { IngestSourceAdapter } from '../../host/ingest/ingest-adapter.js';
import type { IngestContext } from '../../host/types/ingest-adapter.js';
import type { AdapterPhaseContext } from '../../host/types/adapter-lifecycle.js';
import { enrichmentAdapterPaths } from './paths.js';
import { ingestEnrichment } from './ingest.js';
import { cleanEnrichment } from './clean.js';

export { enrichmentAdapterPaths } from './paths.js';
export { ingestEnrichment } from './ingest.js';

export class EnrichmentIngestAdapter extends IngestSourceAdapter {
  readonly id = 'enrichment' as const;
  readonly description = 'Vendor enrichment APIs (ratings, reviews, behavioral, ESRI, weather forecast)';
  readonly paths = enrichmentAdapterPaths;
  readonly defaultIngest = false;

  run(ctx: IngestContext): Promise<void> {
    return ingestEnrichment(ctx);
  }

  clean(_ctx: AdapterPhaseContext = {}): void {
    cleanEnrichment();
  }
}

export const enrichmentAdapter = new EnrichmentIngestAdapter();
