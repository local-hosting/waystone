/**
 * MapLibre / Mapbox control APIs require `this` = the map instance.
 * Always invoke via `.call(map, …)` — never extract and call unbound.
 */

export type MapWithControls = {
  removeControl?: (control: unknown) => void;
  addControl?: (control: unknown, position: string) => void;
  getRoll?: () => number;
};

export function mapSupportsAddControl(map: MapWithControls): boolean {
  return typeof map.addControl === 'function';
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

export function addControlToMapInstance(
  map: MapWithControls,
  control: unknown,
  position: string
): void {
  if (!controlIsCompatibleWithMap(map, control)) {
    return;
  }
  map.addControl?.call(map, control, position);
}
