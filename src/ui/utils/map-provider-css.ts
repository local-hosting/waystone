/**
 * Provider CSS detection for Vite (injected `<style>` tags have no `href`).
 * Mapbox detects its own CSS via `.mapboxgl-canary { background-color: salmon }`.
 *
 * Mapbox and MapLibre CSS live in separate modules so a Mapbox host can import
 * only Mapbox layout CSS.
 */

export {
  ensureMapboxGlCss,
  isMapboxGlCssApplied,
  isMapboxGlCssLoaded,
  waitForMapboxGlCssApplied,
} from './mapbox-gl-css';
export { ensureMaplibreGlCss } from './maplibre-gl-css';
