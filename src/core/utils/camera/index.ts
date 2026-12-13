import { easeInCubic, easeLinear, easeOutCubic } from '../easing';

export type MapCameraMotion = 'linear' | 'in' | 'out';

export type MapCamera = {
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
  at?: number;
};

export type CameraMap = {
  getCenter?: () => { lng: number; lat: number };
  getZoom?: () => number;
  getPitch?: () => number;
  getBearing?: () => number;
  jumpTo?: (options: Record<string, unknown>) => void;
  easeTo?: (options: Record<string, unknown>) => void;
  flyTo?: (options: Record<string, unknown>) => void;
  once?: (event: string, handler: () => void) => void;
  off?: (event: string, handler: () => void) => void;
};

export type ApplyMapCameraOptions = {
  immediate?: boolean;
  duration?: number;
  easing?: ((time: number) => number) | MapCameraMotion;
  essential?: boolean;
};

export const DEFAULT_MAP_CAMERA_APPLY_DURATION_MS = 400;

export function cameraEasingInOutCubic(time: number): number {
  const t = Math.max(0, Math.min(1, time));
  return t < 0.5
    ? 4 * t * t * t
    : 1 - (-2 * t + 2) ** 3 / 2;
}

export function readMapCamera(
  map: CameraMap | null | undefined,
  at: number = Date.now(),
): MapCamera | null {
  const center = map?.getCenter?.();
  if (!center) return null;

  const zoom = map?.getZoom?.();
  if (typeof zoom !== 'number' || !Number.isFinite(zoom)) return null;

  const pitch = map?.getPitch?.() ?? 0;
  const bearing = map?.getBearing?.() ?? 0;
  if (
    !Number.isFinite(center.lng) ||
    !Number.isFinite(center.lat) ||
    !Number.isFinite(pitch) ||
    !Number.isFinite(bearing)
  ) {
    return null;
  }

  return {
    center: [center.lng, center.lat],
    zoom,
    pitch,
    bearing,
    at,
  };
}

export function applyMapCamera(
  map: CameraMap,
  camera: MapCamera,
  options: ApplyMapCameraOptions = {},
): void {
  const moveOptions: Record<string, unknown> = {
    center: camera.center,
    zoom: camera.zoom,
    pitch: camera.pitch,
    bearing: camera.bearing,
  };

  if (options.immediate || (!map.easeTo && !map.flyTo)) {
    map.jumpTo?.(moveOptions);
    return;
  }

  const move = map.easeTo ?? map.flyTo;
  move?.call(map, {
    ...moveOptions,
    duration: options.duration ?? DEFAULT_MAP_CAMERA_APPLY_DURATION_MS,
    easing: resolveMapCameraEasing(options.easing),
    essential: options.essential ?? true,
  });
}

function resolveMapCameraEasing(
  easing: ApplyMapCameraOptions['easing'],
): (time: number) => number {
  if (typeof easing === 'function') return easing;
  switch (easing) {
    case 'linear':
      return easeLinear;
    case 'in':
      return easeInCubic;
    case 'out':
      return easeOutCubic;
    case undefined:
      return cameraEasingInOutCubic;
    default: {
      const unreachable: never = easing;
      return unreachable;
    }
  }
}

export function isSameMapCamera(
  a: MapCamera | null | undefined,
  b: MapCamera | null | undefined,
  epsilon = 1e-6,
): boolean {
  if (!a || !b) return false;
  return (
    Math.abs(a.center[0] - b.center[0]) <= epsilon &&
    Math.abs(a.center[1] - b.center[1]) <= epsilon &&
    Math.abs(a.zoom - b.zoom) <= epsilon &&
    Math.abs(a.pitch - b.pitch) <= epsilon &&
    Math.abs(a.bearing - b.bearing) <= epsilon
  );
}

export function isMapViewDirty(
  live: MapCamera | null | undefined,
  saved: MapCamera | null | undefined,
): boolean {
  if (!live) return false;
  if (!saved) return true;
  return !isSameMapCamera(live, saved);
}

export function parseMapCameraHash(
  hash: string,
): MapCamera | null {
  if (!hash.startsWith('#map=')) return null;

  const parts = hash.slice(5).split('/');
  if (parts.length < 3) return null;

  const zoom = Number.parseFloat(parts[0] ?? '');
  const lat = Number.parseFloat(parts[1] ?? '');
  const lng = Number.parseFloat(parts[2] ?? '');
  const pitch = parts.length > 3 ? Number.parseFloat(parts[3] ?? '') : 0;
  const bearing = parts.length > 4 ? Number.parseFloat(parts[4] ?? '') : 0;

  if ([zoom, lat, lng, pitch, bearing].some((value) => Number.isNaN(value))) return null;
  if (!Number.isFinite(zoom) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  if (!Number.isFinite(pitch) || !Number.isFinite(bearing)) return null;

  return {
    center: [lng, lat],
    zoom,
    pitch,
    bearing,
  };
}

export function serializeMapCameraHash(camera: MapCamera): string | null {
  const [lng, lat] = camera.center;
  if (
    !Number.isFinite(lng) ||
    !Number.isFinite(lat) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180 ||
    !Number.isFinite(camera.zoom) ||
    !Number.isFinite(camera.pitch) ||
    !Number.isFinite(camera.bearing)
  ) {
    return null;
  }

  return `#map=${camera.zoom}/${lat}/${lng}/${camera.pitch}/${camera.bearing}`;
}
