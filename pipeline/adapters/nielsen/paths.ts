import * as path from 'path';
import { adapterRoot } from '../../src/adapters/root.js';
import type { AdapterDeliverWorkspace } from '../../src/adapters/types.js';
import { ingestPath } from '../../src/pipeline/workspace/data-home.js';

const root = adapterRoot('nielsen');

function resolveDataDir(): string {
  if (process.env.NIELSEN_DATA_DIR) return path.resolve(process.env.NIELSEN_DATA_DIR);
  return ingestPath('nielsen');
}

const data = resolveDataDir();
const deliver = path.join(root, 'deliver');

/** Nielsen adapter workspace — DMA shapes + globe CDN deliver. */
export const nielsenAdapterPaths: AdapterDeliverWorkspace = {
  id: 'nielsen',
  root,
  data,
  staging: path.join(root, 'staging'),
  deliver,
  deliverBuild: path.join(deliver, 'dist'),
};
