/** Registered ingest source ids — each adapter owns `adapters/{id}/data`. */
export type IngestSourceId = 'census' | 'nielsen' | 'fcc' | 'enrichment';

export const INGEST_SOURCE_ORDER: IngestSourceId[] = ['census', 'nielsen', 'fcc', 'enrichment'];

import type { AdapterPhase } from './adapter-lifecycle.js';

export type IngestContext = {
  /** Download or regenerate from external APIs (default: verify local inputs only). */
  fetch?: boolean;
  /** Extra args (e.g. `--acs`, `--tiger`, `--market`, `--optional-tiger`). */
  passthrough?: string[];
  /** Lifecycle phase invoking this run (ingest pipeline vs adapter build). */
  phase?: AdapterPhase;
};
