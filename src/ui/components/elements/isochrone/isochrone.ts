/**
 * Waystone Isochrone Component
 *
 * Travel-time polygons from a routing provider (Mapbox, etc.).
 * Default `render="polygon"` — smooth GeoJSON fill; no H3 dependency.
 *
 * Optional `render="h3"` tessellates into hex cells before first paint (lazy-loads h3-js).
 *
 * Usage:
 * <ws-isochrone lat="40.7128" lng="-74.0060" time="15" mode="driving"></ws-isochrone>
 * <ws-isochrone lat="40.7128" lng="-74.0060" time="15" mode="driving" render="h3" h3-resolution="7"></ws-isochrone>
 */

export type { IsochroneOptions } from './isochrone-static-factory';
export { IsochroneElement } from './isochrone-static-factory';
