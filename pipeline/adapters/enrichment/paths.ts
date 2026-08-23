import * as path from 'path';
import { adapterRoot } from '../../src/adapters/root.js';
import type { AdapterWorkspace } from '../../src/adapters/types.js';
import { ingestPath } from '../../src/pipeline/workspace/data-home.js';

const root = adapterRoot('enrichment');

function resolveDataDir(): string {
  if (process.env.ENRICHMENT_DATA_DIR) return path.resolve(process.env.ENRICHMENT_DATA_DIR);
  return ingestPath('enrichment');
}

function resolveStagingDir(): string {
  if (process.env.ENRICHMENT_STAGING_DIR) return path.resolve(process.env.ENRICHMENT_STAGING_DIR);
  return ingestPath('enrichment', 'staging');
}

const data = resolveDataDir();
const staging = resolveStagingDir();

export const enrichmentAdapterPaths: AdapterWorkspace = {
  id: 'enrichment',
  root,
  data,
  staging,
};
