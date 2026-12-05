import * as path from 'path';
import { adapterRoot } from '../../src/adapters/root.js';
import type { AdapterWorkspace } from '../../src/adapters/types.js';
import { ingestPath } from '../../src/pipeline/workspace/data-home.js';

const root = adapterRoot('uk');

function resolveDataDir(): string {
  if (process.env.UK_DATA_DIR) return path.resolve(process.env.UK_DATA_DIR);
  return ingestPath('uk');
}

function resolveStagingDir(): string {
  if (process.env.UK_STAGING_DIR) return path.resolve(process.env.UK_STAGING_DIR);
  return ingestPath('uk', 'staging');
}

const data = resolveDataDir();
const staging = resolveStagingDir();

export function resolveUkNationsGeoJsonPath(): string {
  return path.join(staging, 'nations-all.geojson');
}

export const ukAdapterPaths: AdapterWorkspace & {
  readonly states: string;
  readonly statesAll: string;
  readonly nationsGeoJson: string;
} = {
  id: 'uk',
  root,
  data,
  staging,
  states: path.join(data, 'states'),
  statesAll: path.join(data, 'states', 'all.json'),
  nationsGeoJson: resolveUkNationsGeoJsonPath(),
};
