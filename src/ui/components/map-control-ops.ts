/**
 * MapLibre / Mapbox control APIs require `this` = the map instance.
 * Always invoke via `.call(map, …)` — never extract and call unbound.
 */

export type MapWithControls = {
  removeControl?: (control: unknown) => void;
  addControl?: (control: unknown, position: string) => void;
  hasControl?: (control: unknown) => boolean;
  /** MapLibre internal list. Used when `hasControl` is missing. */
  _controls?: unknown[];
  getRoll?: () => number;
  getCanvas?: () => unknown;
  isStyleLoaded?: () => boolean | void;
  _transform?: unknown;
  transform?: unknown;
  _map?: { _transform?: unknown; transform?: unknown };
};

export function mapSupportsAddControl(map: MapWithControls): boolean {
  return typeof map.addControl === 'function';
}

/**
 * MapTiler controls need a live transform. MapLibre keeps transform private and
 * still accepts controls once the canvas exists, including while the camera moves.
 */
export function mapControlSurfaceReady(map: MapWithControls): boolean {
  if (typeof map.isStyleLoaded === 'function' && map.isStyleLoaded() === true) return true;
  const nested = map._map;
  const transform = map._transform || map.transform || nested?._transform || nested?.transform;
  if (transform) return true;
  const hidesTransform = !('_transform' in map) && !('transform' in map);
  return hidesTransform && typeof map.getCanvas === 'function' && !!map.getCanvas();
}

export function controlIsCompatibleWithMap(
  map: MapWithControls,
  control: unknown,
): boolean {
  if (typeof window === 'undefined') return true;
  const globals = window as unknown as {
    maplibregl?: { NavigationControl?: new (...args: unknown[]) => unknown };
    mapboxgl?: { NavigationControl?: new (...args: unknown[]) => unknown };
  };

  if (typeof map.getRoll !== 'function') {
    const controlRecord =
      control != null && (typeof control === 'object' || typeof control === 'function')
        ? control as Record<string, unknown>
        : null;
    if (
      controlRecord &&
      (typeof controlRecord._rotateCompassArrow === 'function' ||
        typeof (controlRecord.constructor as { prototype?: Record<string, unknown> } | undefined)
          ?.prototype?._rotateCompassArrow === 'function')
    ) {
      return false;
    }
    const MapLibreNavigation =
      globals.maplibregl?.NavigationControl;
    if (
      typeof MapLibreNavigation === 'function' &&
      control instanceof MapLibreNavigation
    ) {
      return false;
    }
  } else {
    const MapboxNavigation =
      globals.mapboxgl?.NavigationControl;
    if (
      typeof MapboxNavigation === 'function' &&
      control instanceof MapboxNavigation
    ) {
      return false;
    }
  }
  return true;
}

export function removeControlFromMap(map: MapWithControls, control: unknown): void {
  map.removeControl?.call(map, control);
}

/** True when this control instance is already in the map's control list. */
export function mapHasControl(map: MapWithControls, control: unknown): boolean {
  if (typeof map.hasControl === 'function') {
    return map.hasControl(control);
  }
  return Array.isArray(map._controls) && map._controls.includes(control);
}

export function addControlToMapInstance(
  map: MapWithControls,
  control: unknown,
  position: string
): void {
  if (!controlIsCompatibleWithMap(map, control)) {
    return;
  }
  // MapLibre addControl always calls onAdd and appends a new corner node.
  // A second call (demo surface + element lifecycle) duplicates the buttons.
  if (mapHasControl(map, control)) {
    return;
  }
  map.addControl?.call(map, control, position);
}
