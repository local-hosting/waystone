/** Short path helpers for the static shape viewer (re-exported from edge). */
export {
  isShapesCdnBrowsePath as isBrowsePath,
  isShapesCdnSingleShapePath as isSingleShapePath,
  isShapesCdnStateCitiesCatalogPath as isStateCitiesCatalogPath,
  isShapesCdnVenueH3AtomPath as isVenueH3AtomPath,
  resolveShapesCdnBrowseJsonPath as resolveBrowseJsonPath,
  resolveShapesCdnShapeSrc as resolveShapeSrc,
} from '../../../../host/edge/index.js';

export {
  canonicalizeGlobeBrowsePath,
  resolveGlobeLogicalBrowseTrail,
  resolveGlobeLogicalCanonicalPath,
  resolveGlobeLogicalParentBrowsePath,
} from '../../../../host/edge/logical-routes.js';
