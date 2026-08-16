import * as path from 'path';
import { adapterRoot } from '../../host/adapters/root.js';
import type { AdapterWorkspace } from '../../host/adapters/types.js';

const root = adapterRoot('fcc');

function resolveDataDir(): string {
  if (process.env.FCC_DATA_DIR) return path.resolve(process.env.FCC_DATA_DIR);
  const legacy = process.env.GEO_PIPELINE_INGEST_ROOT ?? process.env.DOPPLER_INGEST_ROOT;
  if (legacy) return path.join(path.resolve(legacy), 'fcc');
  return path.join(root, 'data');
}

function resolveStagingDir(): string {
  if (process.env.FCC_STAGING_DIR) return path.resolve(process.env.FCC_STAGING_DIR);
  const legacy = process.env.GEO_PIPELINE_STAGING_ROOT;
  if (legacy) return path.join(path.resolve(legacy), 'fcc');
  return path.join(root, 'staging');
}

const data = resolveDataDir();
const staging = resolveStagingDir();

/** FCC adapter workspace. */
export const fccAdapterPaths: AdapterWorkspace & {
  readonly fixed: string;
  readonly mobile: string;
  readonly satellite: string;
  readonly stagingFixed: string;
  readonly providerBenchmarks: string;
} = {
  id: 'fcc',
  root,
  data,
  staging,
  fixed: path.join(data, 'fixed'),
  mobile: path.join(data, 'mobile'),
  satellite: path.join(data, 'satellite'),
  stagingFixed: path.join(staging, 'fixed'),
  providerBenchmarks: path.join(data, 'provider-benchmarks.json'),
};
