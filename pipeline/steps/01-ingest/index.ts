/**
 * Ingest — step 1 dispatch into registered source adapters (`adapters/`).
 */

export * from '../../host/ingest/index.js';

import {
  runIngest,
  runIngestForSources,
  listIngestSources,
  INGEST_SOURCE_ORDER,
} from '../../host/ingest/registry.js';

export { runIngest, runIngestForSources, listIngestSources, INGEST_SOURCE_ORDER };
