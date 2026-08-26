import type { IngestSourceId } from '../types/ingest-adapter.js';
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { fccAdapterPaths } from '../../adapters/fcc/paths.js';
import { nielsenAdapterPaths } from '../../adapters/nielsen/paths.js';
import { enrichmentAdapterPaths } from '../../adapters/enrichment/paths.js';
import type { AdapterWorkspace } from './types.js';

export { GEO_PIPELINE_ROOT, adapterRoot, relFromRoot } from './root.js';
export type { AdapterDeliverWorkspace, AdapterWorkspace } from './types.js';
export { censusAdapterPaths, fccAdapterPaths, nielsenAdapterPaths, enrichmentAdapterPaths };

const ADAPTER_PATHS: Record<IngestSourceId, AdapterWorkspace> = {
  census: censusAdapterPaths,
  fcc: fccAdapterPaths,
  nielsen: nielsenAdapterPaths,
  enrichment: enrichmentAdapterPaths,
};

export function getAdapterPaths(id: IngestSourceId): AdapterWorkspace {
  return ADAPTER_PATHS[id];
}
