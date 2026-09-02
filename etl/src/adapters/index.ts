import type { IngestSourceId } from '../types/ingest-adapter.js';
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { nielsenAdapterPaths } from '../../adapters/nielsen/paths.js';
import type { AdapterWorkspace } from './types.js';

export { censusAdapterPaths, nielsenAdapterPaths };

const ADAPTER_PATHS: Record<IngestSourceId, AdapterWorkspace> = {
  census: censusAdapterPaths,
  nielsen: nielsenAdapterPaths,
};

export function getAdapterPaths(id: IngestSourceId): AdapterWorkspace {
  return ADAPTER_PATHS[id];
}
