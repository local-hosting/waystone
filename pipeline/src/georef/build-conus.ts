/**
 * Legacy us-geo-index — crosswalk + derive in one call. Prefer per-step CLI for new flows.
 */

import { buildGeorefCrosswalks } from '../stacks/us-geo-index/crosswalk.js';
import { buildGeorefShapes } from '../stacks/us-geo-index/derive.js';

export { buildGeorefCrosswalks } from '../stacks/us-geo-index/crosswalk.js';
export { buildGeorefShapes } from '../stacks/us-geo-index/derive.js';

export function buildGeorefConus(): void {
  buildGeorefCrosswalks();
  buildGeorefShapes();
}
