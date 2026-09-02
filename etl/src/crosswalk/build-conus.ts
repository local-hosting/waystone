/**
 * Legacy us-crosswalk — crosswalk + derive in one call. Prefer per-step CLI for new flows.
 */

import { buildUsCrosswalkTables } from '../compiles/us-crosswalk/crosswalk.js';
import { buildUsCrosswalkShapes } from '../compiles/us-crosswalk/derive.js';

export { buildUsCrosswalkTables } from '../compiles/us-crosswalk/crosswalk.js';
export { buildUsCrosswalkShapes } from '../compiles/us-crosswalk/derive.js';

export function buildCrosswalkConus(): void {
  buildUsCrosswalkTables();
  buildUsCrosswalkShapes();
}
