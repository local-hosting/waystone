/**
 * Vercel prebuilt deploy — pull settings, build .vercel/output, deploy archive.
 *
 * Usage: node scripts/vercel-prebuilt-deploy.mjs [--prod]
 *
 * Requires VERCEL_TOKEN (+ VERCEL_ORG_ID / VERCEL_PROJECT_ID in CI).
 * Run yarn sync:dist && yarn verify:dist --strict before this script.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const production = process.argv.includes('--prod');
const vercelEnvironment = production ? 'production' : 'preview';

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    stdio: 'inherit',
    env: process.env,
  });

  if (result.error) {
    throw new Error(`vercel-prebuilt-deploy: ${command} — ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`vercel-prebuilt-deploy: ${command} exited with code ${result.status ?? 'unknown'}`);
  }
}

run('vercel', ['pull', '--yes', `--environment=${vercelEnvironment}`]);

const buildArgs = ['build', '--standalone'];
if (production) {
  buildArgs.push('--prod');
}
run('vercel', buildArgs);

const patchScript = path.join(repoRoot, 'pipeline/src/export/vercel-patch-prebuilt-output.ts');
run('node', ['--import', 'tsx', patchScript]);

const deployArgs = ['deploy', '--prebuilt', '--archive=tgz', '--yes'];
if (production) {
  deployArgs.push('--prod');
}
run('vercel', deployArgs);

console.log(`vercel-prebuilt-deploy OK (${production ? 'production' : 'preview'})`);
