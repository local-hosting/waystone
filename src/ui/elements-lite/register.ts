/**
 * Side-effect entry: define ws-map, ws-point, and ws-h3 without the full UI barrel.
 *
 * Pair with `@local-hosting/waystone/ui/elements-lite` (configure, MapElement types, utilities).
 * Does not register ws-layer, isochrones, map-collection, or crosswalk-backed point layers.
 */

import '../components/elements/map/map';
import '../components/elements/point/point-visual';
import '../components/elements/h3';