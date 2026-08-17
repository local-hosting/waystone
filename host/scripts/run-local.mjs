/**
 * Spawn the Vercel local dev server (cannot name this script *vercel*dev* — CLI rejects it).
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const localVercel = join(root, 'node_modules', '.bin', 'vercel');
const vercelCmd = existsSync(localVercel) ? localVercel : 'vercel';
const userArgs = process.argv.slice(2);
const hasListen = userArgs.some((arg, index) => {
  if (arg === '--listen' || arg === '-l') return true;
  return arg.startsWith('--listen=') || arg.startsWith('-l=');
});

const defaultPort = process.env.CDN_DEV_PORT?.trim() || process.env.PORT?.trim() || '3333';
const args = hasListen ? ['dev', ...userArgs] : ['dev', '--listen', defaultPort, ...userArgs];

const scope = process.env.VERCEL_SCOPE?.trim();
const hasScopeFlag = args.some(
  (arg, index) =>
    arg === '--scope' ||
    arg === '-S' ||
    arg.startsWith('--scope=') ||
    (index > 0 && (args[index - 1] === '--scope' || args[index - 1] === '-S'))
);
if (scope && !hasScopeFlag) {
  args.push('--scope', scope);
}

const skipConfirm = process.env.VERCEL_DEV_CONFIRM?.trim() !== '0';
const hasYesFlag = args.includes('--yes');
if (skipConfirm && !hasYesFlag) {
  args.push('--yes');
}

const child = spawn(vercelCmd, args, {
  cwd: root,
  stdio: 'inherit',
  env: {
    ...process.env,
    VERCEL_TELEMETRY_DISABLED: process.env.VERCEL_TELEMETRY_DISABLED ?? '1',
  },
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
