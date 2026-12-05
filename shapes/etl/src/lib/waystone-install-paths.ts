import fs from 'node:fs';
import path from 'node:path';
import { GEO_PIPELINE_ROOT } from '../repo-paths.js';

const WAYSTONE_PACKAGE = '@local-hosting/waystone';

const SHAPES_REPO_ROOT = path.resolve(GEO_PIPELINE_ROOT, '..');

function resolveWaystoneRoot(): string | null {
  const candidates = [
    path.resolve(SHAPES_REPO_ROOT, '..'),
    path.join(SHAPES_REPO_ROOT, 'node_modules', WAYSTONE_PACKAGE),
  ];
  return candidates.find((candidate) =>
    fs.existsSync(path.join(candidate, 'package.json')),
  ) ?? null;
}

function requireWaystoneInstallRoot(): string {
  const root = resolveWaystoneRoot();
  if (!root) {
    throw new Error(`Missing ${WAYSTONE_PACKAGE} — run yarn install.`);
  }
  return root;
}

/** Installed Waystone root — sibling checkout or `node_modules`. */
export function waystoneInstallRoot(): string {
  return requireWaystoneInstallRoot();
}

export function resolveSiblingWaystoneCrosswalkRoot(): string | null {
  const srcCrosswalk = path.join(waystoneInstallRoot(), 'src/crosswalk');
  return fs.existsSync(srcCrosswalk) ? srcCrosswalk : null;
}

function resolveExportSpecifier(root: string, specifier: string): string | null {
  const manifestPath = path.join(root, 'package.json');
  if (!fs.existsSync(manifestPath)) return null;
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
    exports?: Record<string, string | { [key: string]: string }>;
  };
  const entry = manifest.exports?.[specifier];
  if (!entry) return null;
  const target = typeof entry === 'string'
    ? entry
    : entry.development ?? entry.types ?? entry.import ?? entry.default;
  if (!target) return null;
  const resolved = path.resolve(root, target);
  return fs.existsSync(resolved) ? resolved : null;
}

/** Directory for `@local-hosting/waystone/{module}` via export map when possible. */
export function resolveWaystonePackageRoot(specifier: `@local-hosting/waystone/${string}`): string {
  const root = waystoneInstallRoot();
  const resolved = resolveExportSpecifier(root, specifier);
  if (resolved) return path.dirname(resolved);
  const moduleName = specifier.slice(`${WAYSTONE_PACKAGE}/`.length).split('/')[0];
  const srcModule = path.join(root, 'src', moduleName);
  if (fs.existsSync(srcModule)) return srcModule;
  throw new Error(`Cannot resolve waystone package root for ${specifier}`);
}

export function resolveWaystoneModuleRoot(module: string): string {
  return resolveWaystonePackageRoot(`@local-hosting/waystone/${module}` as `@local-hosting/waystone/${string}`);
}

export function resolveWaystoneSpecifier(specifier: string): string | null {
  const root = waystoneInstallRoot();
  return resolveExportSpecifier(root, specifier);
}