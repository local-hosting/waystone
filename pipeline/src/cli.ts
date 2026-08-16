#!/usr/bin/env node
/**
 * globe — globe-static pipeline CLI (Doppler).
 */

import { runCli } from './cli/program.js';

/** Trustbase SDK is only required for locker publish / --push paths. */
function argvNeedsTrustbase(argv: string[]): boolean {
  const positional = argv.filter((arg) => !arg.startsWith('-'));
  if (positional[0] === 'lockers') return true;
  if (positional[0] === 'release') return true;
  return argv.includes('--push');
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  if (argvNeedsTrustbase(argv)) {
    const { requireDopplerTrustbaseNamespace } = await import('@doppler-group/geo/tenant');
    requireDopplerTrustbaseNamespace();
  }
  await runCli();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
