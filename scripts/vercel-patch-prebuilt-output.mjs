/**
 * Replace middleware.func/package.json after `vercel build`.
 *
 * Vercel copies the repo package.json (with Yarn portal: geokit deps) into the
 * prebuilt middleware bundle, then runs npm install on the server. npm cannot
 * resolve portal: URLs, so deploy fails. Middleware only needs edge runtime deps.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const middlewareFuncDir = path.join(repoRoot, '.vercel/output/functions/middleware.func');
const packageJsonPath = path.join(middlewareFuncDir, 'package.json');

const EDGE_DEPENDENCIES = {
  '@vercel/functions': '^2.2.12',
  jose: '^6.2.3',
};

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    env: process.env,
  });

  if (result.error) {
    throw new Error(`vercel-patch-prebuilt-output: ${command} — ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`vercel-patch-prebuilt-output: ${command} exited with code ${result.status ?? 'unknown'}`);
  }
}

export function patchMiddlewarePackageJson(targetDir = middlewareFuncDir) {
  const targetPackageJson = path.join(targetDir, 'package.json');
  if (!fs.existsSync(targetDir)) {
    return false;
  }

  fs.writeFileSync(
    targetPackageJson,
    `${JSON.stringify(
      {
        name: 'fieldwise-shapes-middleware',
        private: true,
        type: 'module',
        dependencies: EDGE_DEPENDENCIES,
      },
      null,
      2
    )}\n`
  );
  return true;
}

export function installMiddlewareDependencies(targetDir = middlewareFuncDir) {
  const nodeModulesDir = path.join(targetDir, 'node_modules');
  if (fs.existsSync(nodeModulesDir)) {
    fs.rmSync(nodeModulesDir, { recursive: true, force: true });
  }
  run('npm', ['install', '--no-package-lock'], targetDir);
}

function main() {
  if (!patchMiddlewarePackageJson()) {
    console.log('vercel-patch-prebuilt-output: no middleware.func — skip');
    return;
  }

  installMiddlewareDependencies();
  console.log('vercel-patch-prebuilt-output OK');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
