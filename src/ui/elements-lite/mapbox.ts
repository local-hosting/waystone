/**
 * Mapbox-only slim UI entry: configure, Mapbox `ws-map`, and navigation.
 * Does not load MapTiler, MapLibre, or other provider SDKs.
 */

import '../components/elements/map/map-mapbox';
import '../components/controls/navigation-control';

export { configure } from '../providers/registry';
export { MapElement } from '../components/elements/map/map-mapbox';
export { NavigationControlElement } from '../components/controls/navigation-control';
