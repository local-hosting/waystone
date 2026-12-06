import * as path from 'path';
import { adapterRoot } from '../../src/adapters/root.js';
import type { AdapterWorkspace } from '../../src/adapters/types.js';
import { ingestPath } from '../../src/pipeline/workspace/data-home.js';

const root = adapterRoot('japan');

function resolveDataDir(): string {
  if (process.env.JAPAN_DATA_DIR) return path.resolve(process.env.JAPAN_DATA_DIR);
  return ingestPath('japan');
}

function resolveStagingDir(): string {
  if (process.env.JAPAN_STAGING_DIR) return path.resolve(process.env.JAPAN_STAGING_DIR);
  return ingestPath('japan', 'staging');
}

const data = resolveDataDir();
const staging = resolveStagingDir();

export function resolveJapanPrefecturesGeoJsonPath(): string {
  return path.join(staging, 'prefectures-all.geojson');
}

export const japanAdapterPaths: AdapterWorkspace & {
  readonly states: string;
  readonly statesAll: string;
  readonly prefecturesGeoJson: string;
} = {
  id: 'japan',
  root,
  data,
  staging,
  states: path.join(data, 'states'),
  statesAll: path.join(data, 'states', 'all.json'),
  prefecturesGeoJson: resolveJapanPrefecturesGeoJsonPath(),
};
