/** Short path helpers for the static shape viewer (re-exported from edge). */
export {
  isGlobeCdnBrowsePath as isBrowsePath,
  isGlobeCdnSingleShapePath as isSingleShapePath,
  isGlobeCdnStateCitiesCatalogPath as isStateCitiesCatalogPath,
  isGlobeCdnVenueH3AtomPath as isVenueH3AtomPath,
  resolveGlobeCdnBrowseJsonPath as resolveBrowseJsonPath,
  resolveGlobeCdnShapeSrc as resolveShapeSrc,
} from '../../../../host/edge/index.js';

export {
  canonicalizeGlobeBrowsePath,
  resolveGlobeLogicalBrowseTrail,
  resolveGlobeLogicalCanonicalPath,
  resolveGlobeLogicalParentBrowsePath,
} from '../../../../host/edge/logical-routes.js';
