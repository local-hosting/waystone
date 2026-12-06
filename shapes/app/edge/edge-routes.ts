/**
 * Globe CDN edge routing — shortcuts and extensionless indexes.
 * Middleware imports `./edge/index.js` — keep rules in shape-routes.ts / shape-view.ts.
 */

import { canadaDivisionKind } from '../layers/canada-provinces.js';
import { buildGlobeKvPath, resolveGlobeLogicalDistPath } from './logical-routes.js';
import {
  WAYSTONE_SHAPES_LEGACY_COMPAT_CATALOG_JSON_ALIASES,
  WAYSTONE_SHAPES_LEGACY_COMPAT_CATALOG_INDEX_PATHS,
  isShapesCdnDmaSubcatalogPath,
  isLegacyCellLayersDistPath,
  isShapesCdnLegacyCompatEnabled,
  resolveLegacyMarketsDmaPath,
  resolveLegacyUsDmaPath,
} from './legacy-compat.js';

export type EdgePatternRewrite = {
  source: string;
  destination: string;
};

export type ShapesCdnEdgeRoutes = {
  version: 1;
  legacy: EdgePatternRewrite[];
};

/** Optional extra rewrites merged into `_edge/routes.json` (empty by default). */
export const WAYSTONE_SHAPES_LEGACY_REWRITES: EdgePatternRewrite[] = [];

/** Singular shortcuts → canonical browse paths (entity + nested city browse). */
export const WAYSTONE_SHAPES_SHORT_ALIAS_REWRITES: EdgePatternRewrite[] = [
  { source: '/state/:code', destination: '/country/us/state/:code' },
  { source: '/county/:state/:city', destination: '/country/us/layer/city' },
  { source: '/city/:state/:slug', destination: '/country/us/state/:state/city/:slug' },
  { source: '/zip/:zip', destination: '/country/us/zip/:zip' },
  { source: '/zipcode/:zip', destination: '/country/us/zip/:zip' },
];

/** `/county/{fips}` when fips is five digits (distinct from `/county/{state}/{city}`). */
export const WAYSTONE_SHAPES_COUNTY_FIPS_ALIAS_RE = /^\/county\/(\d{5})$/;

export function resolveShapesCdnShortAliasPath(pathname: string): string | null {
  const normalized = normalizeShapesCdnPathname(pathname);
  const countyFips = WAYSTONE_SHAPES_COUNTY_FIPS_ALIAS_RE.exec(normalized);
  if (countyFips?.[1]) return `/country/us/county/${countyFips[1]}`;

  for (const rule of WAYSTONE_SHAPES_SHORT_ALIAS_REWRITES) {
    const target = matchPatternRewrite(normalized, [rule]);
    if (target) return target;
  }
  return null;
}

function globeCanadaDivisionCityBrowseUrl(code: string): string {
  const kind = canadaDivisionKind(code);
  return buildGlobeKvPath('country', 'ca', kind, code.toLowerCase(), 'city');
}

export function normalizeShapesCdnPathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const decoded = decodeURIComponent(pathname);
  const trimmed = decoded.replace(/\/+$/, '') || '/';
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

/** Map legacy `/us/…` and `/ca/…` storage paths to `/country/{cc}/…`. */
export function resolveLegacyCountryScopedPath(pathname: string): string | null {
  const normalized = normalizeShapesCdnPathname(pathname);
  if (normalized.startsWith('/country/')) return null;
  if (normalized === '/us' || normalized.startsWith('/us/')) {
    const rest = normalized === '/us' ? '' : normalized.slice(4);
    return rest ? `/country/us/${rest}` : '/country/us';
  }
  if (normalized === '/ca' || normalized.startsWith('/ca/')) {
    const rest = normalized === '/ca' ? '' : normalized.slice(4);
    return rest ? `/country/ca/${rest}` : '/country/ca';
  }
  return null;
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
export const WAYSTONE_SHAPES_CATALOG_INDEX_PATHS = new Set([
  '/country',
  '/country/us/county',
  '/country/us/state',
  '/country/us/city',
  '/country/us/zip',
  '/country/ca/province',
  '/country/ca/territory',
  '/country/ca/city',
  '/h3',
  '/gh',
  '/country/us/venues',
  '/country/us/market',
  '/country/us/market/dma',
  '/country/us/dma',
]);

/** Venue type browse catalogs: `/country/us/venues/types/{type}` → `…/index.json`. */
export const WAYSTONE_SHAPES_VENUE_TYPE_CATALOG_RE = /^\/(?:country\/)?us\/venues\/types\/[^/]+$/;

export function isShapesCdnVenueTypeCatalogPath(pathname: string): boolean {
  return WAYSTONE_SHAPES_VENUE_TYPE_CATALOG_RE.test(pathname);
}

/** Cell crosswalk tier catalogs: `/h3/r2` → `/h3/r2/index.json`. */
export const WAYSTONE_SHAPES_H3_TIER_CATALOG_RE = /^\/h3\/r\d+$/;
/** @deprecated Use WAYSTONE_SHAPES_H3_TIER_CATALOG_RE */
export const WAYSTONE_SHAPES_CELL_TIER_CATALOG_RE = /^\/cell\/r\d+$/;

export function isShapesCdnH3TierCatalogPath(pathname: string): boolean {
  return WAYSTONE_SHAPES_H3_TIER_CATALOG_RE.test(pathname) || WAYSTONE_SHAPES_CELL_TIER_CATALOG_RE.test(pathname);
}

/** Geohash crosswalk tier catalogs: `/gh/p6` → `/gh/p6/index.json`. */
export const WAYSTONE_SHAPES_GEOHASH_TIER_CATALOG_RE = /^\/gh\/p\d+$/;

/** Legacy geohash tier catalogs: `/geohash/p6` → `/gh/p6`. */
export const WAYSTONE_SHAPES_LEGACY_GEOHASH_TIER_CATALOG_RE = /^\/geohash\/p\d+$/;

/** Map legacy `/geohash/…` browse paths to `/gh/…`. */

export function resolveLegacyGeohashPath(pathname: string): string | null {
  const normalized = normalizeShapesCdnPathname(pathname);
  if (normalized === '/geohash') return '/gh';
  if (WAYSTONE_SHAPES_LEGACY_GEOHASH_TIER_CATALOG_RE.test(normalized)) {
    return normalized.replace(/^\/geohash/, '/gh');
  }
  if (/^\/geohash\/p\d+\//.test(normalized)) {
    return normalized.replace(/^\/geohash/, '/gh');
  }
  if (normalized.startsWith('/geohash/')) {
    return `/gh${normalized.slice('/geohash'.length)}`;
  }
  return null;
}

/** Legacy cell tier catalogs: `/cell/r2` → `/h3/r2`. */
export const WAYSTONE_SHAPES_LEGACY_CELL_TIER_CATALOG_RE = /^\/cell\/r\d+$/;

/** Map legacy `/cell/…` browse paths to `/h3/…`. */
export function resolveLegacyCellPath(pathname: string): string | null {
  const normalized = normalizeShapesCdnPathname(pathname);
  if (isLegacyCellLayersDistPath(normalized)) return null;
  if (normalized === '/cell') return '/h3';
  if (WAYSTONE_SHAPES_LEGACY_CELL_TIER_CATALOG_RE.test(normalized)) {
    return normalized.replace(/^\/cell/, '/h3');
  }
  if (/^\/cell\/r\d+\//.test(normalized)) {
    return normalized.replace(/^\/cell/, '/h3');
  }
  if (normalized.startsWith('/cell/')) {
    return `/h3${normalized.slice('/cell'.length)}`;
  }
  return null;
}


export function isShapesCdnGeohashTierCatalogPath(pathname: string): boolean {
  return WAYSTONE_SHAPES_GEOHASH_TIER_CATALOG_RE.test(pathname);
}

/** @deprecated Use isShapesCdnH3TierCatalogPath */
export function isShapesCdnCellTierCatalogPath(pathname: string): boolean {
  return isShapesCdnH3TierCatalogPath(pathname);
}

/** Per-US-state catalogs: `/country/us/state/{code}` → `…/index.json`. */
export const WAYSTONE_SHAPES_STATE_CATALOG_RE = /^\/(?:country\/)?us\/state\/[a-z]{2}$/;

/** Per-Canada province or territory catalogs. */
export const WAYSTONE_SHAPES_CA_DIVISION_CATALOG_RE = /^\/(?:country\/)?ca\/(?:province|territory)\/[a-z]{2}$/;

/** Legacy city state list: `/us/city/ca` (national index links to /us/state). */
export const WAYSTONE_SHAPES_LEGACY_CITY_STATE_CATALOG_RE = /^\/(?:country\/)?us\/city\/[a-z]{2}$/;

/** Legacy province subdivision list: `/ca/city/qc` → `/country/ca/province/qc/city/index.json`. */
export const WAYSTONE_SHAPES_LEGACY_CA_CITY_PROVINCE_CATALOG_RE = /^\/(?:country\/)?ca\/city\/[a-z]{2}$/;

export function isShapesCdnLegacyCityStateCatalogPath(pathname: string): boolean {
  return WAYSTONE_SHAPES_LEGACY_CITY_STATE_CATALOG_RE.test(pathname);
}

export function isShapesCdnLegacyCaCityProvinceCatalogPath(pathname: string): boolean {
  return WAYSTONE_SHAPES_LEGACY_CA_CITY_PROVINCE_CATALOG_RE.test(pathname);
}

/** State or Canada division place catalog. */
export const WAYSTONE_SHAPES_STATE_CITY_CATALOG_RE =
  /^\/(?:country\/)?(?:us\/state|ca\/(?:province|territory))\/[a-z]{2}\/city$/;

/** State county catalog: `/country/us/state/{st}/county` → `…/county/index.json`. */
export const WAYSTONE_SHAPES_STATE_COUNTY_CATALOG_RE = /^\/(?:country\/)?us\/state\/[a-z]{2}\/county$/;

/** State ZIP catalog: `/{cc}/state/{st}/zip` → `…/zip/index.json`. */
export const WAYSTONE_SHAPES_STATE_ZIP_CATALOG_RE = /^\/(?:country\/)?us\/state\/[a-z]{2}\/zip$/;

/** @deprecated Prefer `/{cc}/state/{st}/city` or `/ca/{province|territory}/{code}/city` */
export const WAYSTONE_SHAPES_STATE_CITIES_INDEX_RE =
  /^\/(?:country\/)?(?:us\/state\/[a-z]{2}|ca\/(?:province|territory)\/[a-z]{2})\/cities-index$/;

export function isShapesCdnStateCityCatalogPath(pathname: string): boolean {
  return WAYSTONE_SHAPES_STATE_CITY_CATALOG_RE.test(pathname);
}

export function isShapesCdnStateCountyCatalogPath(pathname: string): boolean {
  return WAYSTONE_SHAPES_STATE_COUNTY_CATALOG_RE.test(pathname);
}

export function isShapesCdnStateZipCatalogPath(pathname: string): boolean {
  return WAYSTONE_SHAPES_STATE_ZIP_CATALOG_RE.test(pathname);
}

export function isShapesCdnStateCitiesCatalogPath(pathname: string): boolean {
  return (
    isShapesCdnStateCityCatalogPath(pathname) ||
    WAYSTONE_SHAPES_STATE_CITIES_INDEX_RE.test(pathname)
  );
}

export function isShapesCdnStateCatalogPath(pathname: string): boolean {
  return WAYSTONE_SHAPES_STATE_CATALOG_RE.test(pathname) || WAYSTONE_SHAPES_CA_DIVISION_CATALOG_RE.test(pathname);
}

export function isShapesCdnCaDivisionCatalogPath(pathname: string): boolean {
  return WAYSTONE_SHAPES_CA_DIVISION_CATALOG_RE.test(pathname);
}

/** Singular catalog `.json` aliases → `index.json`. */
export const WAYSTONE_SHAPES_CATALOG_JSON_ALIASES: Record<string, string> = {
  '/us.json': '/country/us/index.json',
  '/country/us.json': '/country/us/index.json',
  '/us/county.json': '/country/us/county/index.json',
  '/country/us/county.json': '/country/us/county/index.json',
  '/us/state.json': '/country/us/state/index.json',
  '/country/us/state.json': '/country/us/state/index.json',
  '/us/city.json': '/country/us/city/index.json',
  '/country/us/city.json': '/country/us/city/index.json',
  '/us/zip.json': '/country/us/zip/index.json',
  '/country/us/zip.json': '/country/us/zip/index.json',
  '/ca.json': '/country/ca/index.json',
  '/country/ca.json': '/country/ca/index.json',
  '/ca/province.json': '/country/ca/province/index.json',
  '/country/ca/province.json': '/country/ca/province/index.json',
  '/ca/territory.json': '/country/ca/territory/index.json',
  '/country/ca/territory.json': '/country/ca/territory/index.json',
  '/ca/city.json': '/country/ca/city/index.json',
  '/country/ca/city.json': '/country/ca/city/index.json',
  '/h3.json': '/h3/index.json',
  '/gh.json': '/gh/index.json',
  '/geohash.json': '/gh/index.json',
  '/us/venues.json': '/country/us/venues/index.json',
  '/country/us/venues.json': '/country/us/venues/index.json',
  '/country/us/dma.json': '/country/us/market/dma/index.json',
  '/country/us/market/dma.json': '/country/us/market/dma/index.json',
};

/** Extensionless browse paths → on-disk `.json` indexes. */
export function resolveShapesCdnIndexPath(pathname: string): string | null {
  const legacyMarketsScoped =
    isShapesCdnLegacyCompatEnabled() ? resolveLegacyMarketsDmaPath(pathname) : null;
  const scoped =
    legacyMarketsScoped ??
    resolveLegacyUsDmaPath(pathname) ??
    resolveLegacyGeohashPath(pathname) ??
    resolveLegacyCellPath(pathname) ??
    resolveLegacyCountryScopedPath(pathname) ??
    pathname;
  if (scoped === '/') return '/index.json';

  const divisionBoundaryJson =
    /^\/country\/(us|ca)\/(state|province|territory)\/[a-z]{2}\.json$/.test(scoped);
  if (divisionBoundaryJson) {
    const boundaryDist = resolveGlobeLogicalDistPath(scoped);
    if (boundaryDist) return boundaryDist;
  }

  if (isShapesCdnLegacyCompatEnabled()) {
    const legacyAlias = WAYSTONE_SHAPES_LEGACY_COMPAT_CATALOG_JSON_ALIASES[scoped];
    if (legacyAlias) return legacyAlias;
  }

  const alias = WAYSTONE_SHAPES_CATALOG_JSON_ALIASES[scoped];
  if (alias) return alias;

  if (WAYSTONE_SHAPES_CATALOG_INDEX_PATHS.has(scoped)) {
    return `${scoped}/index.json`;
  }

  if (isShapesCdnLegacyCompatEnabled()) {
    if (WAYSTONE_SHAPES_LEGACY_COMPAT_CATALOG_INDEX_PATHS.has(scoped)) {
      return `${scoped}/index.json`;
    }
    if (isShapesCdnDmaSubcatalogPath(scoped)) {
      return `${scoped}/index.json`;
    }
  }

  if (scoped.endsWith('/index') && !scoped.endsWith('.json')) {
    return `${scoped}.json`;
  }

  const browsePath = scoped.endsWith('.json') ? scoped.slice(0, -5) : scoped;
  const logicalDist = resolveGlobeLogicalDistPath(browsePath);
  if (logicalDist) {
    if (logicalDist.endsWith('.json')) return logicalDist;
    return `${logicalDist}/index.json`;
  }

  if (isShapesCdnStateCatalogPath(scoped)) {
    return `${scoped}/index.json`;
  }

  if (isShapesCdnStateCityCatalogPath(scoped)) {
    return `${scoped}/index.json`;
  }

  if (WAYSTONE_SHAPES_STATE_CITIES_INDEX_RE.test(scoped)) {
    return scoped.replace(/\/cities-index$/, '/city/index.json');
  }

  if (isShapesCdnLegacyCityStateCatalogPath(scoped)) {
    const state = scoped.split('/').pop();
    if (state) return `/country/us/state/${state}/city/index.json`;
    return `${scoped}/index.json`;
  }

  if (isShapesCdnLegacyCaCityProvinceCatalogPath(scoped)) {
    const province = scoped.split('/').pop();
    if (province) return resolveShapesCdnIndexPath(globeCanadaDivisionCityBrowseUrl(province));
    return `${scoped}/index.json`;
  }

  if (isShapesCdnStateCountyCatalogPath(scoped)) {
    return `${scoped}/index.json`;
  }

  if (isShapesCdnStateZipCatalogPath(scoped)) {
    return `${scoped}/index.json`;
  }

  if (isShapesCdnVenueTypeCatalogPath(scoped)) {
    return `${scoped}/index.json`;
  }

  if (isShapesCdnH3TierCatalogPath(scoped) || isShapesCdnGeohashTierCatalogPath(scoped)) {
    return `${scoped}/index.json`;
  }

  const segments = scoped.split('/').filter(Boolean);
  if (segments.length === 1 && !scoped.includes('.')) {
    return `${scoped}/index.json`;
  }

  return null;
}

export function resolveShapesCdnPath(
  pathname: string,
  routes: Pick<ShapesCdnEdgeRoutes, 'legacy'>
): string | null {
  const normalized = normalizeShapesCdnPathname(pathname);

  const shortAlias = resolveShapesCdnShortAliasPath(normalized);
  if (shortAlias && shortAlias !== normalized) return shortAlias;

  const legacyTarget = matchPatternRewrite(normalized, routes.legacy);
  if (legacyTarget && legacyTarget !== normalized) return legacyTarget;

  if (isShapesCdnLegacyCompatEnabled()) {
    const legacyMarkets = resolveLegacyMarketsDmaPath(normalized);
    if (legacyMarkets && legacyMarkets !== normalized) {
      const marketsIndex = resolveShapesCdnIndexPath(legacyMarkets);
      if (marketsIndex && marketsIndex !== normalized) return marketsIndex;
    }
  }

  const legacyCell = resolveLegacyCellPath(normalized);
  if (legacyCell && legacyCell !== normalized) {
    const legacyIndex = resolveShapesCdnIndexPath(legacyCell);
    if (legacyIndex && legacyIndex !== normalized) return legacyIndex;
    return legacyCell;
  }

  const legacyGeohash = resolveLegacyGeohashPath(normalized);
  if (legacyGeohash && legacyGeohash !== normalized) {
    const legacyIndex = resolveShapesCdnIndexPath(legacyGeohash);
    if (legacyIndex && legacyIndex !== normalized) return legacyIndex;
    return legacyGeohash;
  }

  const legacyCountry = resolveLegacyCountryScopedPath(normalized);
  if (legacyCountry && legacyCountry !== normalized) {
    const legacyIndex = resolveShapesCdnIndexPath(legacyCountry);
    if (legacyIndex && legacyIndex !== normalized) return legacyIndex;
    return legacyCountry;
  }

  const indexTarget = resolveShapesCdnIndexPath(normalized);
  if (indexTarget && indexTarget !== normalized) return indexTarget;

  return null;
}

export function buildShapesCdnEdgeRoutes(options?: {
  legacy?: EdgePatternRewrite[];
  /** @legacy-compat — when false, skips flag-gated dist manifest (runtime uses env). */
  legacyCompat?: boolean;
}): ShapesCdnEdgeRoutes {
  void (options?.legacyCompat ?? isShapesCdnLegacyCompatEnabled());
  return {
    version: 1,
    legacy: options?.legacy ?? WAYSTONE_SHAPES_LEGACY_REWRITES,
  };
}

export function emptyShapesCdnEdgeRoutes(): ShapesCdnEdgeRoutes {
  return {
    version: 1,
    legacy: WAYSTONE_SHAPES_LEGACY_REWRITES,
  };
}
