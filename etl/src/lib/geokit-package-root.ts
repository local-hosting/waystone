import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { GEO_PIPELINE_ROOT } from '../repo-paths.js';

const require = createRequire(path.join(GEO_PIPELINE_ROOT, 'package.json'));

const GEOKIT_MODULES = ['core', 'ui', 'crosswalk', 'env', 'h3', 'service'] as const;
export type GeokitModule = (typeof GEOKIT_MODULES)[number];

export type PackageExportEntry =
  | string
  | { source?: string; import?: string; default?: string };

export function resolveGeokitMonorepoRoot(): string {
  const candidate = path.join(GEO_PIPELINE_ROOT, '../node_modules/@doppler-group/geokit/package.json');
  if (!fs.existsSync(candidate)) {
    throw new Error('Missing @doppler-group/geokit — run yarn install with GitHub Packages auth');
  }
  return path.dirname(candidate);
}

export function parseGeokitModuleRef(packageRef: string): GeokitModule {
  const match = packageRef.match(/(?:@geokit|@doppler-group\/geokit)\/([\w-]+)/);
  if (!match || !GEOKIT_MODULES.includes(match[1] as GeokitModule)) {
    throw new Error(`Invalid geokit module ref: ${packageRef}`);
  }
  return match[1] as GeokitModule;
}

export function resolveGeokitModuleRoot(module: GeokitModule): string {
  return path.join(resolveGeokitMonorepoRoot(), 'src', module);
}

export function resolveGeokitPackageRoot(
  packageRef: `@doppler-group/geokit/${string}` | `@doppler-group/geokit/${string}`
): string {
  return resolveGeokitModuleRoot(parseGeokitModuleRef(packageRef));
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

export function readModulePackageExports(module: GeokitModule): Record<string, PackageExportEntry> {
  const all = readPackageExports(resolveGeokitMonorepoRoot());
  const prefix = `./${module}`;
  const out: Record<string, PackageExportEntry> = {};
  for (const [key, entry] of Object.entries(all)) {
    if (key === prefix) out['.'] = entry;
    else if (key.startsWith(`${prefix}/`)) {
      out[`./${key.slice(prefix.length + 1)}`] = entry;
    }
  }
  return out;
}

export function packageModuleExportAliases(
  publishedPrefix: string,
  module: GeokitModule,
  preferSource = true
): Record<string, string> {
  const root = resolveGeokitMonorepoRoot();
  const aliases: Record<string, string> = {};
  for (const [key, entry] of Object.entries(readModulePackageExports(module))) {
    if (key === '.') continue;
    const resolved = resolvePackageExportPath(root, entry, preferSource);
    if (!resolved) continue;
    aliases[`${publishedPrefix}/${key.slice(2)}`] = resolved;
  }
  return aliases;
}

export function packageExportAliases(
  packageName: string,
  _packageRoot: string,
  preferSource = true
): Record<string, string> {
  return packageModuleExportAliases(packageName, parseGeokitModuleRef(packageName), preferSource);
}

export function resolveSiblingGeokitMonorepoRoot(): string | null {
  const sibling = path.resolve(GEO_PIPELINE_ROOT, '../../geokit');
  return fs.existsSync(path.join(sibling, 'package.json')) ? sibling : null;
}

export function resolveSiblingGeokitCrosswalkRoot(): string | null {
  const sibling = path.resolve(GEO_PIPELINE_ROOT, '../../geokit/src/crosswalk');
  return fs.existsSync(path.join(sibling, 'package.json')) ? sibling : null;
}

function geokitServiceManualAliases(monorepoRoot: string): Record<string, string> {
  const serviceRoot = path.join(monorepoRoot, 'src/service/src');
  return {
    '@geokit/service/registry': path.join(serviceRoot, 'services/registry.ts'),
    '@geokit/service/types': path.join(serviceRoot, 'services/types.ts'),
    '@geokit/service/types/api-composite': path.join(serviceRoot, 'types/api-composite.ts'),
  };
}

function mirrorLegacyGeokitAliases(aliases: Record<string, string>): void {
  for (const [find, replacement] of Object.entries({ ...aliases })) {
    if (!find.startsWith('@doppler-group/geokit/')) continue;
    aliases[find.replace('@doppler-group/geokit/', '@geokit/')] = replacement;
  }
}

export function buildGeokitResolveAliases(
  options: { preferSource?: boolean; extra?: Record<string, string> } = {}
): Record<string, string> {
  const monorepoRoot = resolveGeokitMonorepoRoot();
  const preferSource =
    options.preferSource ??
    fs.existsSync(path.join(resolveGeokitModuleRoot('ui'), 'src', 'index.ts'));
  const aliases: Record<string, string> = { ...options.extra };

  for (const module of GEOKIT_MODULES) {
    for (const [key, entry] of Object.entries(readModulePackageExports(module))) {
      const resolved = resolvePackageExportPath(monorepoRoot, entry, preferSource);
      if (!resolved) continue;
      const suffix = key === '.' ? '' : `/${key.slice(2)}`;
      aliases[`@doppler-group/geokit/${module}${suffix}`] = resolved;
    }
  }

  Object.assign(aliases, geokitServiceManualAliases(monorepoRoot));
  mirrorLegacyGeokitAliases(aliases);
  return aliases;
}

export function buildGeokitViteAliases(
  options: { preferSource?: boolean; extra?: Record<string, string> } = {}
): Array<{ find: string; replacement: string }> {
  return Object.entries(buildGeokitResolveAliases(options))
    .map(([find, replacement]) => ({ find, replacement }))
    .sort((a, b) => b.find.length - a.find.length);
}

