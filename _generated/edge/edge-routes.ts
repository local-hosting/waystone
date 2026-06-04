/**
 * Globe CDN edge routing — alias lookup, legacy paths, extensionless indexes.
 * Middleware imports `@corio-platforms/geo/cdn/edge` — keep rules in shape-routes.ts / shape-view.ts.
 */

import type { GlobeCdnAliasesMap } from './globe-cdn-types.js';

export type EdgePatternRewrite = {
  source: string;
  destination: string;
};

export type GlobeCdnEdgeRoutes = {
  version: 1;
  /** Friendly path (leading /) → canonical path (leading /). */
  aliases: Record<string, string>;
  legacy: EdgePatternRewrite[];
};

export const GLOBE_CDN_LEGACY_REWRITES: EdgePatternRewrite[] = [
  { source: '/counties/all', destination: '/us/counties/all' },
];

const EMPTY_ALIASES: Record<string, string> = {};

export function normalizeGlobeCdnPathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const decoded = decodeURIComponent(pathname);
  const trimmed = decoded.replace(/\/+$/, '') || '/';
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

function splitPatternSegments(pattern: string): string[] {
  return pattern.split('/').filter(Boolean);
}

export function matchPatternRewrite(
  pathname: string,
  rules: EdgePatternRewrite[]
): string | null {
  for (const rule of rules) {
    const sourceParts = splitPatternSegments(rule.source);
    const pathParts = splitPatternSegments(pathname);
    if (sourceParts.length !== pathParts.length) continue;

    const params: Record<string, string> = {};
    let matched = true;
    for (let i = 0; i < sourceParts.length; i++) {
      const part = sourceParts[i]!;
      const segment = pathParts[i]!;
      if (part.startsWith(':')) {
        params[part.slice(1)] = segment;
        continue;
      }
      if (part !== segment) {
        matched = false;
        break;
      }
    }
    if (!matched) continue;

    const destParts = splitPatternSegments(rule.destination);
    const resolved = destParts
      .map((part) => (part.startsWith(':') ? params[part.slice(1)] ?? part : part))
      .join('/');
    return `/${resolved}`;
  }
  return null;
}

/** Extensionless browse paths → on-disk `.json` indexes. */
export function resolveGlobeCdnIndexPath(pathname: string): string | null {
  if (pathname === '/') return '/index.json';
  if (pathname === '/aliases') return '/aliases.json';
  if (pathname === '/us/counties') return '/us/counties/index.json';

  if (pathname.endsWith('/index') && !pathname.endsWith('.json')) {
    return `${pathname}.json`;
  }

  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 1 && !pathname.includes('.')) {
    return `${pathname}/index.json`;
  }

  return null;
}

export function resolveGlobeCdnAliasPath(
  pathname: string,
  aliases: Record<string, string>
): string | null {
  const normalized = normalizeGlobeCdnPathname(pathname);
  const direct = aliases[normalized];
  if (direct && direct !== normalized) return direct;

  const withSlash = normalized.endsWith('/') ? normalized.slice(0, -1) : `${normalized}/`;
  const trailing = aliases[withSlash];
  if (trailing && trailing !== normalized) return trailing;

  return null;
}

export function resolveGlobeCdnPath(
  pathname: string,
  routes: Pick<GlobeCdnEdgeRoutes, 'aliases' | 'legacy'>
): string | null {
  const normalized = normalizeGlobeCdnPathname(pathname);

  const aliasTarget = resolveGlobeCdnAliasPath(normalized, routes.aliases);
  if (aliasTarget && aliasTarget !== normalized) return aliasTarget;

  const legacyTarget = matchPatternRewrite(normalized, routes.legacy);
  if (legacyTarget && legacyTarget !== normalized) return legacyTarget;

  const indexTarget = resolveGlobeCdnIndexPath(normalized);
  if (indexTarget && indexTarget !== normalized) return indexTarget;

  return null;
}

export function normalizeAliasMapKey(
  alias: string,
  marketBasePath: string
): string {
  if (alias.startsWith('/')) return normalizeGlobeCdnPathname(alias);
  return normalizeGlobeCdnPathname(`/${marketBasePath}/${alias}`);
}

export function buildGlobeCdnEdgeRoutes(options: {
  aliasMap: GlobeCdnAliasesMap['map'];
  marketBasePath?: string;
  legacy?: EdgePatternRewrite[];
}): GlobeCdnEdgeRoutes {
  const aliases: Record<string, string> = {};
  if (options.marketBasePath) {
    for (const [alias, canonical] of Object.entries(options.aliasMap)) {
      const from = normalizeAliasMapKey(alias, options.marketBasePath);
      const to = normalizeGlobeCdnPathname(canonical);
      if (from !== to) aliases[from] = to;
    }
  }

  return {
    version: 1,
    aliases,
    legacy: options.legacy ?? GLOBE_CDN_LEGACY_REWRITES,
  };
}

export function emptyGlobeCdnEdgeRoutes(): GlobeCdnEdgeRoutes {
  return {
    version: 1,
    aliases: EMPTY_ALIASES,
    legacy: GLOBE_CDN_LEGACY_REWRITES,
  };
}
