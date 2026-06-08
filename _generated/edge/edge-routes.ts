/**
 * Globe CDN edge routing — shortcuts and extensionless indexes.
 * Middleware imports `@corio-platforms/cdn/edge` — keep rules in shape-routes.ts / shape-view.ts.
 */

export type EdgePatternRewrite = {
  source: string;
  destination: string;
};

export type GlobeCdnEdgeRoutes = {
  version: 1;
  legacy: EdgePatternRewrite[];
};

/** Optional extra rewrites merged into `_edge/routes.json` (empty by default). */
export const GLOBE_CDN_LEGACY_REWRITES: EdgePatternRewrite[] = [];

/** Singular shortcuts → canonical /us/… paths (entity + nested city browse). */
export const GLOBE_CDN_SHORT_ALIAS_REWRITES: EdgePatternRewrite[] = [
  { source: '/state/:code', destination: '/us/state/:code' },
  { source: '/county/:state/:city', destination: '/us/city/:state/:city' },
  { source: '/city/:state/:slug', destination: '/us/city/:state/:slug' },
  { source: '/zip/:zip', destination: '/us/zip/:zip' },
  { source: '/zipcode/:zip', destination: '/us/zip/:zip' },
];

/** `/county/{fips}` when fips is five digits (distinct from `/county/{state}/{city}`). */
export const GLOBE_CDN_COUNTY_FIPS_ALIAS_RE = /^\/county\/(\d{5})$/;

export function resolveGlobeCdnShortAliasPath(pathname: string): string | null {
  const normalized = normalizeGlobeCdnPathname(pathname);
  const countyFips = GLOBE_CDN_COUNTY_FIPS_ALIAS_RE.exec(normalized);
  if (countyFips?.[1]) return `/us/county/${countyFips[1]}`;

  for (const rule of GLOBE_CDN_SHORT_ALIAS_REWRITES) {
    const target = matchPatternRewrite(normalized, [rule]);
    if (target) return target;
  }
  return null;
}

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

/** Catalog browse roots that ship `index.json` shards (not `{path}.json`). */
export const GLOBE_CDN_CATALOG_INDEX_PATHS = new Set([
  '/us/county',
  '/us/state',
  '/us/city',
  '/us/zip',
  '/cell',
  '/us/venues',
  '/markets',
  '/markets/dma',
  '/markets/dma/regions',
]);

/** Venue type browse catalogs: `/us/venues/types/{type}` → `…/index.json`. */
export const GLOBE_CDN_VENUE_TYPE_CATALOG_RE = /^\/us\/venues\/types\/[^/]+$/;

export function isGlobeCdnVenueTypeCatalogPath(pathname: string): boolean {
  return GLOBE_CDN_VENUE_TYPE_CATALOG_RE.test(pathname);
}
/** Cell crosswalk tier catalogs: `/cell/r2` → `/cell/r2/index.json`. */
export const GLOBE_CDN_CELL_TIER_CATALOG_RE = /^\/cell\/r\d+$/;

export function isGlobeCdnCellTierCatalogPath(pathname: string): boolean {
  return GLOBE_CDN_CELL_TIER_CATALOG_RE.test(pathname);
}


/** Per-state county catalogs: `/us/state/ca` → `/us/state/ca/index.json`. */
export const GLOBE_CDN_STATE_CATALOG_RE = /^\/us\/state\/[a-z]{2}$/;


/** Legacy city state list: `/us/city/ca` (national index links to /us/state). */
export const GLOBE_CDN_LEGACY_CITY_STATE_CATALOG_RE = /^\/us\/city\/[a-z]{2}$/;

export function isGlobeCdnLegacyCityStateCatalogPath(pathname: string): boolean {
  return GLOBE_CDN_LEGACY_CITY_STATE_CATALOG_RE.test(pathname);
}

/** State place catalog: `/us/state/tx/cities-index` → `…/cities-index.json`. */
export const GLOBE_CDN_STATE_CITIES_INDEX_RE = /^\/us\/state\/[a-z]{2}\/cities-index$/;

export function isGlobeCdnStateCitiesCatalogPath(pathname: string): boolean {
  return GLOBE_CDN_STATE_CITIES_INDEX_RE.test(pathname);
}

export function isGlobeCdnStateCatalogPath(pathname: string): boolean {
  return GLOBE_CDN_STATE_CATALOG_RE.test(pathname);
}

/** Singular catalog `.json` aliases → `index.json`. */
export const GLOBE_CDN_CATALOG_JSON_ALIASES: Record<string, string> = {
  '/us.json': '/us/index.json',
  '/us/county.json': '/us/county/index.json',
  '/us/state.json': '/us/state/index.json',
  '/us/city.json': '/us/city/index.json',
  '/us/zip.json': '/us/zip/index.json',
  '/cell.json': '/cell/index.json',
  '/us/venues.json': '/us/venues/index.json',
  '/markets.json': '/markets/index.json',
  '/markets/dma.json': '/markets/dma/index.json',
  '/markets/dma/regions.json': '/markets/dma/regions/index.json',
};

/** Extensionless browse paths → on-disk `.json` indexes. */
export function resolveGlobeCdnIndexPath(pathname: string): string | null {
  if (pathname === '/') return '/index.json';

  const alias = GLOBE_CDN_CATALOG_JSON_ALIASES[pathname];
  if (alias) return alias;

  if (GLOBE_CDN_CATALOG_INDEX_PATHS.has(pathname)) {
    return `${pathname}/index.json`;
  }

  if (pathname.endsWith('/index') && !pathname.endsWith('.json')) {
    return `${pathname}.json`;
  }

  if (isGlobeCdnStateCatalogPath(pathname)) {
    return `${pathname}/index.json`;
  }

  if (isGlobeCdnStateCitiesCatalogPath(pathname)) {
    return `${pathname}.json`;
  }

  if (isGlobeCdnLegacyCityStateCatalogPath(pathname)) {
    return `${pathname}/index.json`;
  }

  if (isGlobeCdnVenueTypeCatalogPath(pathname)) {
    return `${pathname}/index.json`;
  }

  if (isGlobeCdnCellTierCatalogPath(pathname)) {
    return `${pathname}/index.json`;
  }

  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 1 && !pathname.includes('.')) {
    return `${pathname}/index.json`;
  }

  return null;
}

export function resolveGlobeCdnPath(
  pathname: string,
  routes: Pick<GlobeCdnEdgeRoutes, 'legacy'>
): string | null {
  const normalized = normalizeGlobeCdnPathname(pathname);

  const shortAlias = resolveGlobeCdnShortAliasPath(normalized);
  if (shortAlias && shortAlias !== normalized) return shortAlias;

  const legacyTarget = matchPatternRewrite(normalized, routes.legacy);
  if (legacyTarget && legacyTarget !== normalized) return legacyTarget;

  const indexTarget = resolveGlobeCdnIndexPath(normalized);
  if (indexTarget && indexTarget !== normalized) return indexTarget;

  return null;
}

export function buildGlobeCdnEdgeRoutes(options?: {
  legacy?: EdgePatternRewrite[];
}): GlobeCdnEdgeRoutes {
  return {
    version: 1,
    legacy: options?.legacy ?? GLOBE_CDN_LEGACY_REWRITES,
  };
}

export function emptyGlobeCdnEdgeRoutes(): GlobeCdnEdgeRoutes {
  return {
    version: 1,
    legacy: GLOBE_CDN_LEGACY_REWRITES,
  };
}
