/**
 * Deploy fieldwise-shapes/dist/ to Vercel globe project.
 */

import { spawnSync } from 'node:child_process';
import * as path from 'node:path';
import { GEO_PIPELINE_ROOT } from '../repo-paths.js';

/** Vercel project root (`fieldwise-shapes/`; contains `vercel.json`). */
const SHAPES_CDN_DEPLOY_ROOT = path.resolve(GEO_PIPELINE_ROOT, '..');

export type DeployShapesCdnOptions = {
  production?: boolean;
};

export function deployShapesCdn(options: DeployShapesCdnOptions = {}): void {
  const production = options.production !== false;
  const args = production ? ['--prod', '--archive=tgz'] : ['--archive=tgz'];

  const result = spawnSync('vercel', args, {
    cwd: SHAPES_CDN_DEPLOY_ROOT,
    stdio: 'inherit',
    env: process.env,
  });

  if (result.error) {
    throw new Error(
      `cdn deploy: failed to run vercel — ${result.error.message} (install Vercel CLI and run vercel login)`
    );
  }

  if (result.status !== 0) {
    throw new Error(`cdn deploy: vercel exited with code ${result.status ?? 'unknown'}`);
  }
}
