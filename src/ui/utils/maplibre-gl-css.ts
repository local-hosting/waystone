/**
 * MapLibre layout CSS for MapTiler, Protomaps, and MapLibre style providers.
 */

let maplibreCssPromise: Promise<void> | null = null;

export function ensureMaplibreGlCss(): Promise<void> {
  if (!maplibreCssPromise) {
    maplibreCssPromise = import('maplibre-gl/dist/maplibre-gl.css').then(() => undefined);
  }
  return maplibreCssPromise;
}
