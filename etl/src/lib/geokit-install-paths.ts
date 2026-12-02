import { resolvePackageExport } from 'foothold/vite';
import {
  loadConsumerScopesForRepo,
  manifestOrEmpty,
  resolveSiblingInstallPath,
} from 'foothold';
import fs from 'node:fs';
import path from 'node:path';
import { GEO_PIPELINE_ROOT } from '../repo-paths.js';

const GEOKIT_PACKAGE = '@local-hosting/geokit';

const SHAPES_REPO_ROOT = path.resolve(GEO_PIPELINE_ROOT, '..');

function resolveGeokitRoot(): string | null {
  const manifest = manifestOrEmpty(loadConsumerScopesForRepo(SHAPES_REPO_ROOT, process.env));
  const sibling = resolveSiblingInstallPath(SHAPES_REPO_ROOT, GEOKIT_PACKAGE, manifest);
  if (sibling) return sibling;

  const fromNodeModules = path.join(SHAPES_REPO_ROOT, 'node_modules', GEOKIT_PACKAGE);
  if (fs.existsSync(path.join(fromNodeModules, 'package.json'))) {
    return fromNodeModules;
  }

  return null;
}

function requireGeokitInstallRoot(): string {
  const root = resolveGeokitRoot();
  if (!root) {
    throw new Error(`Missing ${GEOKIT_PACKAGE} — run yarn install or foothold install.`);
  }
  return root;
}

/** Installed geokit root — foothold sibling layout, else `node_modules`. */
export function geokitInstallRoot(): string {
  return requireGeokitInstallRoot();
}

export function resolveSiblingGeokitCrosswalkRoot(): string | null {
  const resolved = resolvePackageExport(
    { packageName: GEOKIT_PACKAGE, packageRoot: geokitInstallRoot() },
    '@local-hosting/geokit/crosswalk',
  );
  if (resolved) return path.dirname(resolved);
  const srcCrosswalk = path.join(geokitInstallRoot(), 'src/crosswalk');
  return fs.existsSync(srcCrosswalk) ? srcCrosswalk : null;
}

/** Directory for `@local-hosting/geokit/{module}` via export map when possible. */
export function resolveGeokitPackageRoot(specifier: `@local-hosting/geokit/${string}`): string {
  const root = geokitInstallRoot();
  const file = resolvePackageExport({ packageName: GEOKIT_PACKAGE, packageRoot: root }, specifier);
  if (file) return path.dirname(file);
  throw new Error(`Cannot resolve geokit package root for ${specifier}`);
}

export function resolveGeokitModuleRoot(module: string): string {
  return resolveGeokitPackageRoot(`@local-hosting/geokit/${module}` as `@local-hosting/geokit/${string}`);
}

export function resolveGeokitSpecifier(specifier: string): string | null {
  return resolvePackageExport(
    { packageName: GEOKIT_PACKAGE, packageRoot: geokitInstallRoot() },
    specifier,
  );
}