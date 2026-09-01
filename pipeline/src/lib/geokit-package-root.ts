import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { GEO_PIPELINE_ROOT } from '../repo-paths.js';

const require = createRequire(path.join(GEO_PIPELINE_ROOT, 'package.json'));

export type PackageExportEntry =
  | string
  | { source?: string; import?: string; default?: string };

export function resolveGeokitPackageRoot(packageName: `@geokit/${string}`): string {
  const pkgJsonPath = require.resolve(`${packageName}/package.json`);
  return path.dirname(pkgJsonPath);
}

export function resolvePackageExportPath(
  packageRoot: string,
  entry: PackageExportEntry,
  preferSource = true
): string | null {
  if (typeof entry === 'string') {
    if (entry.startsWith('@')) return null;
    const resolved = path.join(packageRoot, entry);
    return fs.existsSync(resolved) ? resolved : null;
  }

  const candidates = preferSource
    ? [entry.source, entry.import, entry.default]
    : [entry.import, entry.default, entry.source];

  for (const rel of candidates) {
    if (!rel || typeof rel !== 'string' || !/\.(?:[cm]?[jt]s|css)$/.test(rel)) continue;
    const resolved = path.join(packageRoot, rel);
    if (fs.existsSync(resolved)) return resolved;
  }

  return null;
}

export function readPackageExports(packageRoot: string): Record<string, PackageExportEntry> {
  const pkgPath = path.join(packageRoot, 'package.json');
  if (!fs.existsSync(pkgPath)) return {};
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as {
    exports?: Record<string, PackageExportEntry>;
  };
  return pkg.exports ?? {};
}

export function packageExportAliases(
  packageName: string,
  packageRoot: string,
  preferSource = true
): Record<string, string> {
  const aliases: Record<string, string> = {};
  for (const [key, entry] of Object.entries(readPackageExports(packageRoot))) {
    if (key === '.') continue;
    const resolved = resolvePackageExportPath(packageRoot, entry, preferSource);
    if (!resolved) continue;
    aliases[`${packageName}/${key.slice(2)}`] = resolved;
  }
  return aliases;
}

export function resolveSiblingGeokitCrosswalkRoot(): string | null {
  const sibling = path.resolve(GEO_PIPELINE_ROOT, '../../geokit/packages/crosswalk');
  return fs.existsSync(path.join(sibling, 'package.json')) ? sibling : null;
}
