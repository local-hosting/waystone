import type { FeatureCollection } from 'geojson';

export { coordinateInIsochrone } from './contains';

export type IsochroneTravelMode = 'driving' | 'walking' | 'cycling';
export type IsochroneRenderMode = 'polygon' | 'h3';

export function isIsochroneTravelMode(value: unknown): value is IsochroneTravelMode {
  return value === 'driving' || value === 'walking' || value === 'cycling';
}

export type IsochroneDrawParams = {
  lat: number;
  lng: number;
  sourceId: string;
  time: number;
  mode: IsochroneTravelMode;
  render: IsochroneRenderMode;
  h3Resolution: number;
  beforeLayer?: string;
  color?: string;
  opacity?: string;
  strokeWidth?: string;
  strokeColor?: string;
  data?: FeatureCollection;
};

export class IsochroneDrawParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IsochroneDrawParseError';
  }
}

export const DEFAULT_ISOCHRONE_TIME_MINUTES = 15;
export const DEFAULT_ISOCHRONE_H3_RESOLUTION = 7;

function finiteNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new IsochroneDrawParseError(`${field} must be a finite number`);
  }
  return value;
}

function optionalString(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string' || !value.trim()) {
    throw new IsochroneDrawParseError(`${field} must be a non-empty string`);
  }
  return value.trim();
}

export function parseIsochroneDrawParams(raw: unknown): IsochroneDrawParams {
  if (!raw || typeof raw !== 'object') {
    throw new IsochroneDrawParseError('params must be an object');
  }
  const record = raw as Record<string, unknown>;
  const lat = finiteNumber(record.lat, 'lat');
  const lng = finiteNumber(record.lng, 'lng');
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw new IsochroneDrawParseError('lat/lng is outside WGS84 bounds');
  }
  const sourceId = optionalString(record.sourceId, 'sourceId');
  if (!sourceId) throw new IsochroneDrawParseError('sourceId is required');

  const time =
    record.time === undefined
      ? DEFAULT_ISOCHRONE_TIME_MINUTES
      : finiteNumber(record.time, 'time');
  if (time < 0) throw new IsochroneDrawParseError('time must be non-negative');

  const mode =
    record.mode === undefined
      ? 'driving'
      : record.mode;
  if (mode !== 'driving' && mode !== 'walking' && mode !== 'cycling') {
    throw new IsochroneDrawParseError('mode must be one of: driving, walking, cycling');
  }

  const render =
    record.render === undefined
      ? 'polygon'
      : record.render;
  if (render !== 'polygon' && render !== 'h3') {
    throw new IsochroneDrawParseError('render must be one of: polygon, h3');
  }

  const h3Resolution =
    record.h3Resolution === undefined
      ? DEFAULT_ISOCHRONE_H3_RESOLUTION
      : Math.max(0, Math.min(15, Math.round(finiteNumber(record.h3Resolution, 'h3Resolution'))));

  let data: FeatureCollection | undefined;
  if (record.data !== undefined) {
    if (!record.data || typeof record.data !== 'object') {
      throw new IsochroneDrawParseError('data must be a GeoJSON FeatureCollection');
    }
    const candidate = record.data as FeatureCollection;
    if (candidate.type !== 'FeatureCollection') {
      throw new IsochroneDrawParseError('data must be a GeoJSON FeatureCollection');
    }
    data = candidate;
  }

  return {
    lat,
    lng,
    sourceId,
    time,
    mode,
    render,
    h3Resolution,
    beforeLayer: optionalString(record.beforeLayer, 'beforeLayer'),
    color: optionalString(record.color, 'color'),
    opacity: optionalString(record.opacity, 'opacity'),
    strokeWidth: optionalString(record.strokeWidth, 'strokeWidth'),
    strokeColor: optionalString(record.strokeColor, 'strokeColor'),
    data,
  };
}
