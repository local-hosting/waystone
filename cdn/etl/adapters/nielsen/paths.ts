import * as path from 'path';
import { adapterRoot } from '../../src/adapters/root.js';
import type { AdapterDeliverWorkspace } from '../../src/adapters/types.js';
import { ingestPath } from '../../src/pipeline/workspace/data-home.js';

const root = adapterRoot('nielsen');

function resolveDataDir(): string {
  if (process.env.NIELSEN_DATA_DIR) return path.resolve(process.env.NIELSEN_DATA_DIR);
  return ingestPath('nielsen');
}

function resolveStagingDir(): string {
  if (process.env.NIELSEN_STAGING_DIR) return path.resolve(process.env.NIELSEN_STAGING_DIR);
  return ingestPath('nielsen', 'staging');
}

function resolveDeliverDir(): string {
  if (process.env.NIELSEN_DELIVER_DIR) return path.resolve(process.env.NIELSEN_DELIVER_DIR);
  return ingestPath('nielsen', 'deliver');
}

/** Nielsen adapter workspace — DMA shapes + globe CDN deliver. */
export const nielsenAdapterPaths: AdapterDeliverWorkspace = {
  id: 'nielsen',
  root,
  get data() {
    return resolveDataDir();
  },
  get staging() {
    return resolveStagingDir();
  },
  get deliver() {
    return resolveDeliverDir();
  },
  get deliverBuild() {
    return path.join(resolveDeliverDir(), 'dist');
  },
};
