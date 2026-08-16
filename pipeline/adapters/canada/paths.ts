import * as path from 'path';
import { adapterRoot } from '../../src/adapters/root.js';
import type { AdapterWorkspace } from '../../src/adapters/types.js';

const root = adapterRoot('canada');

function resolveDataDir(): string {
  if (process.env.CANADA_DATA_DIR) return path.resolve(process.env.CANADA_DATA_DIR);
  return path.join(root, 'data');
}

function resolveStagingDir(): string {
  if (process.env.CANADA_STAGING_DIR) return path.resolve(process.env.CANADA_STAGING_DIR);
  return path.join(root, 'staging');
}

const data = resolveDataDir();
const staging = resolveStagingDir();

export function resolveCanadaCsdGeoJsonPath(provinceCode?: string): string {
  if (provinceCode?.trim()) {
    return path.join(staging, `csd-${provinceCode.trim().toLowerCase()}.geojson`);
  }
  return path.join(staging, 'csd-all.geojson');
}

export const canadaAdapterPaths: AdapterWorkspace & {
  readonly places: string;
  readonly csdZip: string;
  readonly csdGeoJson: string;
} = {
  id: 'canada',
  root,
  data,
  staging,
  places: path.join(data, 'places'),
  csdZip: path.join(staging, 'lcsd000b21a_e.zip'),
  csdGeoJson: path.join(staging, 'csd-all.geojson'),
};
