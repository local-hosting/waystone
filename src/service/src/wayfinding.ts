import type { FeatureCollection, Position } from 'geojson';
import {
  isIsochroneTravelMode,
  type IsochroneTravelMode,
} from '@local-hosting/waystone/core/isochrone';
import { getCapabilityRouter } from './services/registry';
import { ensureDirectionsRouterReady, ensureIsochroneRouterReady } from './builtins';

export type WayfindingTravelMode = IsochroneTravelMode;

export type WayfindingRequest = {
  waypoints: Position[];
  mode: WayfindingTravelMode;
  alternatives?: boolean;
  departureTime?: string;
};

export type WayfindingRoute = {
  geometry: FeatureCollection | null;
  durationSeconds?: number;
  distanceMeters?: number;
  provider?: string;
  raw?: unknown;
};

export type IsochroneRequest = {
  origin: Position;
  timeMinutes: number[];
  mode: WayfindingTravelMode;
  render: 'polygon' | 'h3';
  h3Resolution?: number;
};

export type IsochroneResult = {
  geometry: FeatureCollection | null;
  timeMinutes: number[];
  provider?: string;
  raw?: unknown;
};

export type WayfindingCapabilityErrorCode =
  | 'providerUnavailable'
  | 'unsupportedMode'
  | 'invalidRequest';

export class WayfindingCapabilityError extends Error {
  constructor(
    public readonly code: WayfindingCapabilityErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'WayfindingCapabilityError';
  }
}

export function validateWayfindingRequest(request: WayfindingRequest): void {
  if (!Array.isArray(request.waypoints) || request.waypoints.length < 2) {
    throw new WayfindingCapabilityError('invalidRequest', 'At least two waypoints are required');
  }
  if (!isWayfindingTravelMode(request.mode)) {
    throw new WayfindingCapabilityError('unsupportedMode', 'Travel mode is not supported');
  }
  for (const point of request.waypoints) {
    if (
      !Array.isArray(point) ||
      point.length < 2 ||
      !Number.isFinite(point[0]) ||
      !Number.isFinite(point[1]) ||
      point[0]! < -180 ||
      point[0]! > 180 ||
      point[1]! < -90 ||
      point[1]! > 90
    ) {
      throw new WayfindingCapabilityError('invalidRequest', 'Waypoint is outside WGS84 bounds');
    }
  }
}

export function isWayfindingTravelMode(value: unknown): value is WayfindingTravelMode {
  return isIsochroneTravelMode(value);
}

function isFeatureCollection(value: unknown): value is FeatureCollection {
  return (
    !!value &&
    typeof value === 'object' &&
    (value as FeatureCollection).type === 'FeatureCollection' &&
    Array.isArray((value as FeatureCollection).features)
  );
}

export async function fetchWayfindingRoute(
  request: WayfindingRequest,
): Promise<WayfindingRoute> {
  validateWayfindingRequest(request);
  await ensureDirectionsRouterReady();
  const service = getCapabilityRouter('directions');
  if (!service?.directions) {
    throw new WayfindingCapabilityError('providerUnavailable', 'Directions provider is unavailable');
  }

  const result = await service.directions({
    waypoints: request.waypoints,
    mode: request.mode,
    alternatives: request.alternatives,
  });
  if (!isFeatureCollection(result)) {
    throw new WayfindingCapabilityError('providerUnavailable', 'Directions provider returned invalid geometry');
  }
  return { geometry: result, provider: service.getName(), raw: result };
}

export async function fetchWayfindingIsochrone(
  request: IsochroneRequest,
): Promise<IsochroneResult> {
  if (
    !Array.isArray(request.origin) ||
    request.origin.length < 2 ||
    !Number.isFinite(request.origin[0]) ||
    !Number.isFinite(request.origin[1]) ||
    request.origin[0]! < -180 ||
    request.origin[0]! > 180 ||
    request.origin[1]! < -90 ||
    request.origin[1]! > 90
  ) {
    throw new WayfindingCapabilityError('invalidRequest', 'Origin is outside WGS84 bounds');
  }
  const [lng, lat] = request.origin;
  if (!isWayfindingTravelMode(request.mode)) {
    throw new WayfindingCapabilityError('unsupportedMode', 'Travel mode is not supported');
  }
  if (
    !Array.isArray(request.timeMinutes) ||
    request.timeMinutes.length === 0 ||
    request.timeMinutes.some((minutes) => !Number.isFinite(minutes) || minutes <= 0)
  ) {
    throw new WayfindingCapabilityError('invalidRequest', 'At least one positive travel time is required');
  }

  await ensureIsochroneRouterReady();
  const service = getCapabilityRouter('isochrone');
  if (!service?.fetchIsochrone) {
    throw new WayfindingCapabilityError('providerUnavailable', 'Isochrone provider is unavailable');
  }

  const result = await service.fetchIsochrone({
    lat: lat!,
    lng: lng!,
    minutes: request.timeMinutes,
    mode: request.mode,
  });
  if (!isFeatureCollection(result)) {
    throw new WayfindingCapabilityError('providerUnavailable', 'Isochrone provider returned invalid geometry');
  }
  return {
    geometry: result,
    timeMinutes: request.timeMinutes,
    provider: service.getName(),
    raw: result,
  };
}
