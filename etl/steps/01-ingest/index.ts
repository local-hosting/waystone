/**
 * Ingest — step 1 dispatch into registered source adapters (`adapters/`).
 */

export * from '../../src/ingest/index.js';

import {
  runIngest,
  runIngestForSources,
  listIngestSources,
  INGEST_SOURCE_ORDER,
} from '../../src/ingest/registry.js';

export { runIngest, runIngestForSources, listIngestSources, INGEST_SOURCE_ORDER };
