/**
 * Edge-safe Globe CDN routing helpers (no Node fs/path) for Vercel middleware.
 */

export {
  buildGlobeCdnEdgeRoutes,
  emptyGlobeCdnEdgeRoutes,
  GLOBE_CDN_COUNTY_FIPS_ALIAS_RE,
  GLOBE_CDN_LEGACY_REWRITES,
  GLOBE_CDN_SHORT_ALIAS_REWRITES,
  GLOBE_CDN_STATE_CITY_CATALOG_RE,
  isGlobeCdnLegacyCityStateCatalogPath,
  isGlobeCdnStateCityCatalogPath,
  isGlobeCdnStateCitiesCatalogPath,
  GLOBE_CDN_STATE_COUNTY_CATALOG_RE,
  GLOBE_CDN_STATE_ZIP_CATALOG_RE,
  isGlobeCdnStateCountyCatalogPath,
  isGlobeCdnStateZipCatalogPath,
  matchPatternRewrite,
  normalizeGlobeCdnPathname,
  resolveGlobeCdnIndexPath,
  resolveGlobeCdnPath,
  resolveGlobeCdnShortAliasPath,
  type EdgePatternRewrite,
  type GlobeCdnEdgeRoutes,
} from './edge-routes.js';
export {
  GLOBE_CDN_VIEW_BROWSE_PATH,
  isGlobeCdnBrowsePath,
  resolveGlobeCdnBrowseJsonPath,
} from './browse-view.js';
export {
  GLOBE_CDN_COUNTY_FIPS_RE,
  GLOBE_CDN_SHAPE_ROUTES,
  GLOBE_CDN_STATE_COUNTY_FIPS_RE,
  GLOBE_CDN_VIEW_SHAPE_PATH,
  GLOBE_CDN_ZIP_CODE_RE,
  globeCdnViewUrl,
  isGlobeCdnCountyShapePath,
  isGlobeCdnShapePath,
  isGlobeCdnZipDataPath,
  prefersHtmlResponse,
  resolveGlobeCdnJsonShapePath,
  resolveGlobeCdnMiddlewareRewrite,
  resolveGlobeCdnShapeSrc,
  type GlobeCdnMiddlewareRewrite,
} from './shape-view.js';
export {
  isGlobeCdnSingleShapePath,
  isGlobeCdnShapeRouteKind,
  resolveGlobeCdnShapeCanonicalPath,
  resolveGlobeCdnShapeStoragePath,
  resolveGlobeCdnStateCountyPath,
  resolveGlobeCdnStateBoundaryJsonPath,
  isGlobeCdnStateBoundaryShapePath,
} from './shape-routes.js';
export {
  GLOBE_CDN_VENUE_H3_ATOM_RE,
  isGlobeCdnVenueH3AtomPath,
  resolveGlobeCdnJsonVenueH3AtomPath,
  resolveGlobeCdnVenueH3AtomPath,
} from './venue-atom-routes.js';
export {
  extractBearerToken,
  extractGlobeCdnDmaMarketSlug,
  GLOBE_CDN_CORS_HEADERS,
  globeCdnPreflightResponse,
  globeCdnDmaUnauthorizedResponse,
  isGlobeCdnDmaAuthEnforced,
  isGlobeCdnDmaProtectedPath,
  mintGlobeCdnIdentityJwt,
  normalizeGlobeCdnDmaSlug,
  resolveGlobeCdnJwtSecret,
  verifyGlobeCdnIdentityJwt,
} from './dma-auth.js';
export {
  buildGlobeKvPath,
  buildGlobeLogicalBrowsePath,
  isGlobeLogicalDivisionLayerCatalogPath,
  isGlobeLogicalCityShapePath,
  isGlobeLogicalPlaceShapePath,
  parseGlobeLogicalRoute,
  resolveGlobeLogicalBrowseTrail,
  canonicalizeGlobeBrowsePath,
  resolveGlobeLogicalCanonicalPath,
  resolveGlobeLogicalParentBrowsePath,
  resolveGlobeLogicalDistPath,
  isGlobeLogicalBrowsePath,
  resolveGlobeLogicalStoragePath,
  normalizeGlobeKvSegments,
  splitGlobeKvPairs,
  type GlobeKvPair,
  type GlobeLogicalRoute,
} from './logical-routes.js';
// logical-routes exports used by middleware
