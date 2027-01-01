type MapStyleProbe = {
  getStyle?: () => unknown;
  isStyleLoaded?: () => boolean | void;
  style?: unknown;
};

/**
 * Mapbox/MapLibre warn when `isStyleLoaded()` runs before a style document exists
 * (first paint, style swap, `map.remove()`, Vite HMR teardown).
 */
export function mapHasStyleDocument(map: MapStyleProbe | null | undefined): boolean {
  if (!map) return false;
  if (typeof map.getStyle === 'function') {
    try {
      return map.getStyle() != null;
    } catch {
      return false;
    }
  }
  if ('style' in map) return map.style != null;
  return true;
}

/** Read `isStyleLoaded()` only after a style document is attached. */
export function readMapStyleLoaded(map: MapStyleProbe | null | undefined): boolean {
  if (!map || !mapHasStyleDocument(map)) return false;
  if (typeof map.isStyleLoaded !== 'function') return false;
  try {
    return map.isStyleLoaded() === true;
  } catch {
    return false;
  }
}
