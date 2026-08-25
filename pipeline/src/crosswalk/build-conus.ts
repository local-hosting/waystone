/**
 * Legacy us-geo-index — crosswalk + derive in one call. Prefer per-step CLI for new flows.
 */

import { buildUsCrosswalkTables } from '../compiles/us-geo-index/crosswalk.js';
import { buildUsCrosswalkShapes } from '../compiles/us-geo-index/derive.js';

export { buildUsCrosswalkTables } from '../compiles/us-geo-index/crosswalk.js';
export { buildUsCrosswalkShapes } from '../compiles/us-geo-index/derive.js';

export function buildCrosswalkConus(): void {
  buildUsCrosswalkTables();
  buildUsCrosswalkShapes();
}
