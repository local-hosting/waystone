/**
 * UI Providers
 * 
 * Exports all UI providers for map rendering
 */

// Re-export types and registry
export * from './types';
export * from './registry';

// Export provider implementations
export { MapTilerUIProvider } from './maptiler-provider';
export { MapboxUIProvider } from './mapbox-provider';
export {
  ProtomapsUIProvider,
  sanitizeProtomapsStyleObject,
  buildPmtilesStyle,
  buildProtomapsHostedStyleUrl,
  protomapsFlavorForStyle,
  protomapsLabelLanguage,
} from './protomaps-provider';
export { MapLibreStyleUIProvider } from './maplibre-style-provider';
export {
  MAPLIBRE_PROVIDER_PRESETS,
  presetForProvider,
  resolvePresetStyle,
} from './provider-presets';
export {
  OVERTURE_BASEMAP_RELEASE,
  buildOvertureBasemapStyle,
  overtureBasemapTheme,
  type OvertureBasemapStyleOptions,
  type OvertureBasemapTheme,
} from './overture-basemap';

