/** Short path helpers for the static shape viewer (direct edge imports — no index barrel). */

export {
  isShapesCdnBrowsePath as isBrowsePath,
  resolveShapesCdnBrowseJsonPath as resolveBrowseJsonPath,
} from '../../../../src/edge/browse-view.js';
export {
  resolveShapesCdnShapeSrc as resolveShapeSrc,
} from '../../../../src/edge/shape-view.js';
export {
  isShapesCdnSingleShapePath as isSingleShapePath,
} from '../../../../src/edge/shape-routes.js';
export {
  isShapesCdnStateCitiesCatalogPath as isStateCitiesCatalogPath,
} from '../../../../src/edge/edge-routes.js';
export {
  isShapesCdnVenueH3AtomPath as isVenueH3AtomPath,
} from '../../../../src/edge/venue-atom-routes.js';
export {
  canonicalizeGlobeBrowsePath,
  resolveGlobeLogicalBrowseTrail,
  resolveGlobeLogicalCanonicalPath,
  resolveGlobeLogicalParentBrowsePath,
} from '../../../../src/edge/logical-routes.js';
