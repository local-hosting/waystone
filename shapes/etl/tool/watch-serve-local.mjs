/**
 * Restart serve-local when app edge routing changes (`yarn dev` server half).
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const serveScript = path.join(repoRoot, 'etl/tool/serve-local.ts');

const child = spawn(process.execPath, ['--import', 'tsx', '--watch', serveScript], {
  cwd: repoRoot,
  stdio: 'inherit',
  env: {
    ...process.env,
    GLOBE_DEV_MODE: 'live',
  },
});

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 0);
});

process.on('SIGINT', () => child.kill('SIGINT'));
process.on('SIGTERM', () => child.kill('SIGTERM'));
