/**
 * Edge-safe Globe CDN routing helpers (no Node fs/path) for Vercel middleware.
 */

export {
  buildShapesCdnEdgeRoutes,
  emptyShapesCdnEdgeRoutes,
  WAYSTONE_SHAPES_COUNTY_FIPS_ALIAS_RE,
  WAYSTONE_SHAPES_LEGACY_REWRITES,
  WAYSTONE_SHAPES_SHORT_ALIAS_REWRITES,
  WAYSTONE_SHAPES_STATE_CITY_CATALOG_RE,
  isShapesCdnLegacyCityStateCatalogPath,
  isShapesCdnStateCityCatalogPath,
  isShapesCdnStateCitiesCatalogPath,
  WAYSTONE_SHAPES_STATE_COUNTY_CATALOG_RE,
  WAYSTONE_SHAPES_STATE_ZIP_CATALOG_RE,
  isShapesCdnStateCountyCatalogPath,
  isShapesCdnStateZipCatalogPath,
  matchPatternRewrite,
  normalizeShapesCdnPathname,
  resolveShapesCdnIndexPath,
  resolveShapesCdnPath,
  resolveShapesCdnShortAliasPath,
  type EdgePatternRewrite,
  type ShapesCdnEdgeRoutes,
} from './edge-routes.js';
export {
  WAYSTONE_SHAPES_VIEW_BROWSE_PATH,
  isShapesCdnBrowsePath,
  resolveShapesCdnBrowseJsonPath,
} from './browse-view.js';
export {
  WAYSTONE_SHAPES_COUNTY_FIPS_RE,
  WAYSTONE_SHAPES_SHAPE_ROUTES,
  WAYSTONE_SHAPES_STATE_COUNTY_FIPS_RE,
  WAYSTONE_SHAPES_VIEW_SHAPE_PATH,
  WAYSTONE_SHAPES_ZIP_CODE_RE,
  shapesCdnViewUrl,
  isShapesCdnCountyShapePath,
  isShapesCdnShapePath,
  isShapesCdnZipDataPath,
  prefersHtmlResponse,
  resolveShapesCdnJsonShapePath,
  resolveShapesCdnMiddlewareRewrite,
  resolveShapesCdnShapeSrc,
  type ShapesCdnMiddlewareRewrite,
} from './shape-view.js';
export {
  isShapesCdnSingleShapePath,
  isShapesCdnShapeRouteKind,
  resolveShapesCdnShapeCanonicalPath,
  resolveShapesCdnTierCanonicalRedirectPath,
  resolveShapesCdnShapeStoragePath,
  resolveShapesCdnStateCountyPath,
  resolveShapesCdnStateBoundaryJsonPath,
  isShapesCdnStateBoundaryShapePath,
} from './shape-routes.js';
export {
  WAYSTONE_SHAPES_VENUE_H3_ATOM_RE,
  isShapesCdnVenueH3AtomPath,
  resolveShapesCdnJsonVenueH3AtomPath,
  resolveShapesCdnVenueH3AtomPath,
} from './venue-atom-routes.js';
export {
  extractShapesCdnDmaMarketSlug,
  WAYSTONE_SHAPES_CORS_HEADERS,
  shapesCdnPreflightResponse,
  isShapesCdnDmaAuthEnforced,
  isShapesCdnDmaProtectedPath,
  normalizeShapesCdnDmaSlug,
} from './dma-auth.js';
export {
  WAYSTONE_SHAPES_LEGACY_COMPAT_ENV,
  WAYSTONE_SHAPES_LEGACY_COMPAT_TAG,
  WAYSTONE_SHAPES_LEGACY_MARKETS_DMA_PATH_RE,
  isShapesCdnLegacyCompatEnabled,
  isLegacyCellLayersDistPath,
  resolveLegacyMarketsDmaPath,
} from './legacy-compat.js';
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
