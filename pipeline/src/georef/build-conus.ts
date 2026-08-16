/**
 * Legacy georef-conus — crosswalk + derive in one call. Prefer per-step CLI for new flows.
 */

import { buildGeorefCrosswalks } from '../stacks/georef-conus/crosswalk.js';
import { buildGeorefShapes } from '../stacks/georef-conus/derive.js';

export { buildGeorefCrosswalks } from '../stacks/georef-conus/crosswalk.js';
export { buildGeorefShapes } from '../stacks/georef-conus/derive.js';

export function buildGeorefConus(): void {
  buildGeorefCrosswalks();
  buildGeorefShapes();
}
