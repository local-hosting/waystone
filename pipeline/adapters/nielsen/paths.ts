import * as path from 'path';
import { adapterRoot } from '../../host/adapters/root.js';
import type { AdapterDeliverWorkspace } from '../../host/adapters/types.js';

const root = adapterRoot('nielsen');

function resolveDataDir(): string {
  if (process.env.NIELSEN_DATA_DIR) return path.resolve(process.env.NIELSEN_DATA_DIR);
  const legacy = process.env.GEO_PIPELINE_INGEST_ROOT ?? process.env.DOPPLER_INGEST_ROOT;
  if (legacy) return path.join(path.resolve(legacy), 'nielsen');
  return path.join(root, 'data');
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
