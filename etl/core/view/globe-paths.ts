/** Short path helpers for the static shape viewer (direct edge imports — no index barrel). */

export {
  isShapesCdnBrowsePath as isBrowsePath,
  resolveShapesCdnBrowseJsonPath as resolveBrowseJsonPath,
} from '../../../app/edge/browse-view.js';
export {
  resolveShapesCdnShapeSrc as resolveShapeSrc,
} from '../../../app/edge/shape-view.js';
export {
  isShapesCdnSingleShapePath as isSingleShapePath,
} from '../../../app/edge/shape-routes.js';
export {
  isShapesCdnStateCitiesCatalogPath as isStateCitiesCatalogPath,
  isShapesCdnStateCountyCatalogPath as isStateCountyCatalogPath,
  isShapesCdnStateCatalogPath as isStateAdminCatalogPath,
} from '../../../app/edge/edge-routes.js';
export {
  isShapesCdnVenueH3AtomPath as isVenueH3AtomPath,
} from '../../../app/edge/venue-atom-routes.js';
export {
  canonicalizeGlobeBrowsePath,
  resolveGlobeLogicalBrowseTrail,
  resolveGlobeLogicalCanonicalPath,
  resolveGlobeLogicalParentBrowsePath,
} from '../../../app/edge/logical-routes.js';
