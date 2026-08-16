#!/usr/bin/env node
/**
 * Yarn/npm bin entry — must load tsx before src/cli.ts (TypeScript + .js import specifiers).
 */
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const cli = join(packageRoot, 'src/cli.ts');

const env = {
  ...process.env,
  TR_NAMESPACE: process.env.TR_NAMESPACE ?? 'corio',
  DOPPLER_TRUSTBASE_NAMESPACE: process.env.DOPPLER_TRUSTBASE_NAMESPACE ?? 'corio',
};

const result = spawnSync(
  process.execPath,
  ['--import', 'tsx', cli, ...process.argv.slice(2)],
  { stdio: 'inherit', env, cwd: packageRoot },
);

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? (result.signal ? 1 : 0));
