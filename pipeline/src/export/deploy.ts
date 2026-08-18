/**
 * Deploy fieldwise-shapes/dist/ to Vercel globe project.
 */

import { spawnSync } from 'node:child_process';
import { CDN_ROOT } from '../repo-paths.js';

export type DeployGlobeCdnOptions = {
  production?: boolean;
};

export function deployGlobeCdn(options: DeployGlobeCdnOptions = {}): void {
  const production = options.production !== false;
  const args = production ? ['--prod', '--archive=tgz'] : ['--archive=tgz'];

  const result = spawnSync('vercel', args, {
    cwd: CDN_ROOT,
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
