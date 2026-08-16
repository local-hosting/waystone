import type { IngestContext } from './ingest-adapter.js';

export type AdapterPhase = 'clean' | 'stage' | 'build' | 'export';

export type AdapterCleanTarget = 'data' | 'staging' | 'compile' | 'deliver';

export type AdapterPhaseContext = IngestContext & {
  dryRun?: boolean;
  /** clean: dirs to remove (default: data + staging + compile + deliver when present). */
  clean?: AdapterCleanTarget[] | 'all';
  /** clean: allow removing committed reference data (nielsen). */
  force?: boolean;
  /** export: deploy after writing deliver/build (census CDN). */
  publish?: boolean;
  /** export: preview deploy instead of production. */
  preview?: boolean;
};
