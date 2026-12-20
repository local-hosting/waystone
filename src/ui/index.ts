/**
 * UI Components and Providers
 *
 * Main entry point for UI system
 * Exports all components, providers, and utilities
 */

// Re-export UI providers (types, registry, implementations)
export * from './providers';

// Provider-neutral headless/DOM map runtime mounting
export {
  mountWaystoneMap,
  type MountWaystoneMapOptions,
  type MountedWaystoneMap,
} from './runtime';

export {
  bindMapControlEvents,
  bindMapSessionView,
  createMapSessionView,
  type BindMapControlEventsOptions,
  type BindMapSessionViewOptions,
  type MapControlActionDetail,
  type MapControlToggleDetail,
} from './map-session';

// Re-export base classes
export { BaseElement } from './components/base-element';
export { MapChildElement } from './components/map-child-element';
export { BaseControl } from './components/base-control';

// Re-export controls
export * from './components/controls';

// Re-export elements
export * from './components/elements';

// Re-export utilities
export * from './utils';
export { makiDataUrl, makiImageId, makiImagePrefix, makiSvg } from './icons/maki';
// Explicit re-exports so bundlers (Rollup/Vite) resolve them from the barrel
export { createScrollIdle } from './utils/scroll-idle';
export {
  onMapReadyInContainer,
  onMapUnloadInContainer,
  onMapUnfreezeInContainer,
} from './utils/map-utils';
export { MapElement } from './components/elements/map/map';
export { parseUrlHashState } from './components/elements/map/surface/map-url-sync';

// Auto-register all components (side-effects)
import './components/controls/navigation-control';
import './components/controls/scale-control';
import './components/controls/fullscreen-control';
import './components/controls/geolocate-control';
import './components/controls/terrain-control';
import './components/controls/buildings-control';
import './components/controls/actions-control';
import './components/elements/map/map';
import './components/elements/marker';
import './components/elements/point/point';
import './components/elements/point/point-layer';
import './components/elements/polygon';
import './components/elements/polyline';
import './components/elements/route';
import './components/elements/popup/popup';
import './components/elements/layer/layer';
import './components/elements/h3';
import './components/elements/isochrone/isochrone';
import './components/elements/map-collection/map-collection';
