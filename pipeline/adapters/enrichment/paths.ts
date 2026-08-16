import * as path from 'path';
import { adapterRoot } from '../../src/adapters/root.js';
import type { AdapterWorkspace } from '../../src/adapters/types.js';

const root = adapterRoot('enrichment');
const data = process.env.ENRICHMENT_DATA_DIR
  ? path.resolve(process.env.ENRICHMENT_DATA_DIR)
  : path.join(root, 'data');

export const enrichmentAdapterPaths: AdapterWorkspace = {
  id: 'enrichment',
  root,
  data,
  staging: path.join(root, 'staging'),
};
