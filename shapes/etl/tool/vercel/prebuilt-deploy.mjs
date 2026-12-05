/**
 * Vercel prebuilt deploy — pull settings, build .vercel/output, deploy archive.
 *
 * Usage: node etl/tool/vercel/prebuilt-deploy.mjs [--prod]
 *
 * Requires VERCEL_TOKEN (+ VERCEL_ORG_ID / VERCEL_PROJECT_ID in CI).
 * Run yarn verify:dist --strict before this script (publish tree in data/publish/).
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveShapesCdnRoot } from '../../../app/cdn-root.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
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

function patchProjectOutputDirectory() {
  const publishRoot = path.resolve(resolveShapesCdnRoot());
  const outputDirectory = path.relative(repoRoot, publishRoot) || '.';
  const projectJsonPath = path.join(repoRoot, '.vercel/project.json');
  if (!fs.existsSync(projectJsonPath)) {
    return;
  }

  const project = JSON.parse(fs.readFileSync(projectJsonPath, 'utf8'));
  project.settings ??= {};
  project.settings.outputDirectory = outputDirectory;
  fs.writeFileSync(projectJsonPath, `${JSON.stringify(project, null, 2)}\n`);
  console.log(`vercel-prebuilt-deploy: outputDirectory → ${outputDirectory}`);
}

run('vercel', ['pull', '--yes', `--environment=${vercelEnvironment}`]);
patchProjectOutputDirectory();

const buildArgs = ['build', '--standalone'];
if (production) {
  buildArgs.push('--prod');
}
run('vercel', buildArgs);

const patchScript = path.join(repoRoot, 'etl/core/deploy/vercel-patch-prebuilt-output.ts');
run('node', ['--import', 'tsx', patchScript]);

const deployArgs = ['deploy', '--prebuilt', '--archive=tgz', '--yes'];
if (production) {
  deployArgs.push('--prod');
}
run('vercel', deployArgs);

console.log(`vercel-prebuilt-deploy OK (${production ? 'production' : 'preview'})`);
