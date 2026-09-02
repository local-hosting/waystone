/**
 * Deploy fieldwise-shapes/dist/ to Vercel globe project.
 */

import { spawnSync } from 'node:child_process';
import * as path from 'node:path';
import { GEO_PIPELINE_ROOT } from '../../src/repo-paths.js';

/** Vercel project root (`fieldwise-shapes/`; contains `vercel.json`). */
const SHAPES_CDN_DEPLOY_ROOT = path.resolve(GEO_PIPELINE_ROOT, '..');

export type DeployShapesCdnOptions = {
  production?: boolean;
};


function runShapesCdnPreDeploySync(): void {
  const syncScript = path.resolve(SHAPES_CDN_DEPLOY_ROOT, 'etl/tool/sync-dist.mjs');
  const verifyScript = path.resolve(SHAPES_CDN_DEPLOY_ROOT, 'etl/tool/verify-dist-for-deploy.mjs');
  const sync = spawnSync(process.execPath, ['--import', 'tsx', syncScript], {
    cwd: SHAPES_CDN_DEPLOY_ROOT,
    stdio: 'inherit',
    env: process.env,
  });
  if (sync.status !== 0) {
    throw new Error('cdn deploy: sync:dist failed');
  }
  const verify = spawnSync(process.execPath, ['--import', 'tsx', verifyScript, '--strict'], {
    cwd: SHAPES_CDN_DEPLOY_ROOT,
    stdio: 'inherit',
    env: process.env,
  });
  if (verify.status !== 0) {
    throw new Error('cdn deploy: verify:dist failed');
  }
}

export function deployShapesCdn(options: DeployShapesCdnOptions = {}): void {
  runShapesCdnPreDeploySync();
  const production = options.production !== false;
  const deployScript = path.resolve(SHAPES_CDN_DEPLOY_ROOT, 'etl/tool/vercel/prebuilt-deploy.mjs');
  const args = ['--import', 'tsx', deployScript];
  if (production) {
    args.push('--prod');
  }

  const result = spawnSync(process.execPath, args, {
    cwd: SHAPES_CDN_DEPLOY_ROOT,
    stdio: 'inherit',
    env: process.env,
  });

  if (result.error) {
    throw new Error(
      `cdn deploy: failed to run vercel prebuilt deploy — ${result.error.message} (install Vercel CLI and run vercel login)`
    );
  }

  if (result.status !== 0) {
    throw new Error(`cdn deploy: vercel prebuilt deploy exited with code ${result.status ?? 'unknown'}`);
  }
}
