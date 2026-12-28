/**
 * Mapbox-only map element. Import this instead of `ui/elements/map` when the
 * host always uses Mapbox, so MapTiler and MapLibre stay out of the bundle.
 */

import './register-mapbox-map-provider';
import { MapElement } from './map-static-factory';

export { MapElement };
