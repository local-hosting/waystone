/**
 * Spawn the Vercel local dev server (cannot name this script *vercel*dev* — CLI rejects it).
 */
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const userArgs = process.argv.slice(2);
const hasListen = userArgs.some((arg, index) => {
  if (arg === '--listen' || arg === '-l') return true;
  return arg.startsWith('--listen=') || arg.startsWith('-l=');
});

const defaultPort = process.env.CDN_DEV_PORT?.trim() || process.env.PORT?.trim() || '3333';
const args = hasListen ? ['dev', ...userArgs] : ['dev', '--listen', defaultPort, ...userArgs];

const child = spawn('vercel', args, {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
