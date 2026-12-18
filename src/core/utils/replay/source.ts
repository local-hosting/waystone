import { geodesicMeters, pointsAlongLine } from '../interpolation/resample';
import type { Traveler } from '../logistics/traveler';
import type {
  MapReplayFrame,
  MapReplayInput,
  MapReplayPosition,
  MapReplaySource,
  MapReplayStop,
  MapReplayStopView,
  MapReplayTrack,
} from '../../types/replay';
import { MAP_REPLAY_TRACK_VERSION } from '../../types/replay';
import { decodeMapReplayEncoding, readMapReplayTrack } from './track';

export type MapReplaySourceOptions = {
  mapId?: string;
  /** Sample spacing along route lines, in geodesic meters. */
  spacingMeters?: number;
  /** Gap between samples on one route line. */
  stepMs?: number;
  /** Gap before each marker stop and at the start of each new line. */
  stopMs?: number;
  /** When set, each frame's clock follows this person's ground speed. */
  traveler?: Traveler;
  zoom?: number;
  pitch?: number;
  bearing?: number;
  theme?: string;
};

export type TrackAlongLineOptions = Omit<MapReplaySourceOptions, 'stopMs'>;

type ReplayLeg =
  | { kind: 'line'; line: MapReplayPosition[] }
  | { kind: 'stop'; stop: MapReplayStop };

type ReplayPoint = {
  center: MapReplayPosition;
  gapMs: number;
  at?: number;
  view?: MapReplayStopView;
};

const UNSUPPORTED_SOURCE = 'Replay source must be a route or marker';

/** Decode a recorded track, a `tm` encoding, JSON text, or any route or marker source. */
export function decodeMapReplayPlayback(
  input: MapReplayInput,
  options: MapReplaySourceOptions = {},
): MapReplayTrack {
  if (typeof input === 'string') return decodeReplayText(input, options);
  if (isTrackLike(input)) return readMapReplayTrack(input);
  return readMapReplaySource(input as MapReplaySource, options);
}

/** Build a replay that follows route lines and visits markers in order. */
export function readMapReplaySource(
  source: MapReplaySource,
  options: MapReplaySourceOptions = {},
): MapReplayTrack {
  const legs = readLegs(source);
  if (legs.length === 0) throw new Error('Replay source has no positions');
  return trackFromLegs(legs, options);
}

/** Build a replay whose camera centers follow a road line instead of a straight chord. */
export function trackAlongLine(
  line: readonly [number, number][],
  options: TrackAlongLineOptions = {},
): MapReplayTrack {
  return trackFromLegs([{ kind: 'line', line: line.map(([lng, lat]) => [lng, lat]) }], options);
}

function decodeReplayText(text: string, options: MapReplaySourceOptions): MapReplayTrack {
  const trimmed = text.trim();
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const value = parseJson(trimmed);
    if (value !== undefined && !isTrackLike(value)) {
      return readMapReplaySource(value as MapReplaySource, options);
    }
  }
  return decodeMapReplayEncoding(text);
}

function readLegs(value: unknown): ReplayLeg[] {
  if (Array.isArray(value)) {
    const items: unknown[] = value;
    if (isPosition(value)) return [stopLeg(readPosition(value))];
    if (items.length > 0 && items.every(isPosition)) {
      return [{ kind: 'line', line: items.map(readPosition) }];
    }
    return items.flatMap((item) => readLegs(item));
  }
  if (!isRecord(value)) throw new Error(UNSUPPORTED_SOURCE);
  if (value.type === 'FeatureCollection') return readArray(value.features).flatMap(readLegs);
  if (value.type === 'Feature') {
    if (value.geometry == null) return [];
    const props = isRecord(value.properties) ? value.properties : {};
    return readGeometry(value.geometry, props) ?? unsupported();
  }
  return readGeometry(value, {}) ?? [readStop(value)];
}

function readGeometry(value: unknown, props: Record<string, unknown>): ReplayLeg[] | null {
  if (!isRecord(value)) return unsupported();
  const view = readView(props);
  switch (value.type) {
    case 'Point':
      return [stopLeg(readPosition(value.coordinates), readAt(props.at), view)];
    case 'MultiPoint':
      return readArray(value.coordinates).map((position) => stopLeg(readPosition(position), undefined, view));
    case 'LineString':
      return [{ kind: 'line', line: readLine(value.coordinates) }];
    case 'MultiLineString':
      return readArray(value.coordinates).map((line): ReplayLeg => ({ kind: 'line', line: readLine(line) }));
    case 'GeometryCollection':
      return readArray(value.geometries).flatMap((geometry) => readGeometry(geometry, props) ?? unsupported());
    default:
      return null;
  }
}

function readStop(value: Record<string, unknown>): ReplayLeg {
  const at = readAt(value.at);
  if ('position' in value) return stopLeg(readPosition(value.position), at, readView(value.view));
  if ('center' in value) return stopLeg(readPosition(value.center), at, readView(value));
  if ('coordinates' in value) return stopLeg(readPosition(value.coordinates), at, readView(value));
  const lng = value.lng ?? value.lon ?? value.longitude;
  const lat = value.lat ?? value.latitude;
  if (lng === undefined || lat === undefined) throw new Error(UNSUPPORTED_SOURCE);
  return stopLeg(readPosition([lng, lat]), at, readView(value));
}

function stopLeg(position: MapReplayPosition, at?: number, view?: MapReplayStopView): ReplayLeg {
  return { kind: 'stop', stop: { position, at, view } };
}

function trackFromLegs(legs: readonly ReplayLeg[], options: MapReplaySourceOptions): MapReplayTrack {
  const points = replayPoints(legs, options);
  const times = pointTimes(points, options.traveler);
  const zoom = options.zoom ?? 8.4;
  const pitch = options.pitch ?? 48;
  const bearing = options.bearing ?? lineBearing(points.map((point) => point.center));
  const theme = options.theme ?? 'light';
  const frames: MapReplayFrame[] = points.map((point, index) => {
    const at = times[index] ?? 0;
    return {
      at,
      camera: {
        center: point.center,
        zoom: point.view?.zoom ?? zoom,
        pitch: point.view?.pitch ?? pitch,
        bearing: point.view?.bearing ?? bearing,
        at,
      },
      viewport: null,
      selection: null,
      layers: {},
      theme,
    };
  });
  return readMapReplayTrack({ version: MAP_REPLAY_TRACK_VERSION, mapId: options.mapId ?? '', frames });
}

function replayPoints(legs: readonly ReplayLeg[], options: MapReplaySourceOptions): ReplayPoint[] {
  const spacingMeters = options.spacingMeters ?? 12_000;
  const stepMs = options.stepMs ?? 160;
  const stopMs = options.stopMs ?? 1_600;
  return legs.flatMap((leg): ReplayPoint[] => {
    switch (leg.kind) {
      case 'line':
        return pointsAlongLine(leg.line, spacingMeters).map((center, index) => ({
          center,
          gapMs: index === 0 ? stopMs : stepMs,
        }));
      case 'stop':
        return [{ center: leg.stop.position, gapMs: stopMs, at: leg.stop.at, view: leg.stop.view }];
      default: {
        const never: never = leg;
        return never;
      }
    }
  });
}

function pointTimes(points: readonly ReplayPoint[], traveler: MapReplaySourceOptions['traveler']): number[] {
  const speed = traveler && traveler.metersPerSecond > 0 ? traveler.metersPerSecond : 1;
  let clock = 0;
  return points.map((point, index) => {
    const prev = points[index - 1];
    if (prev) {
      clock += traveler ? (geodesicMeters(prev.center, point.center) / speed) * 1000 : point.gapMs;
    }
    if (point.at !== undefined) clock = point.at;
    return Math.round(clock);
  });
}

function lineBearing(line: readonly MapReplayPosition[]): number {
  const from = line[0];
  const to = line[line.length - 1];
  if (!from || !to) return 0;
  const east = to[0] - from[0];
  const north = to[1] - from[1];
  return Math.round(Math.atan2(east, north) * (180 / Math.PI) * 10) / 10;
}

function readLine(value: unknown): MapReplayPosition[] {
  const line = readArray(value).map(readPosition);
  if (line.length === 0) throw new Error('Replay source line has no positions');
  return line;
}

function readPosition(value: unknown): MapReplayPosition {
  if (!isPosition(value)) throw new Error('Replay source position must be [lng, lat]');
  const [lng, lat] = value;
  if (Math.abs(lng) > 180 || Math.abs(lat) > 90) {
    throw new Error(`Replay source position [${lng}, ${lat}] is out of range`);
  }
  return [lng, lat];
}

function readView(value: unknown): MapReplayStopView | undefined {
  if (!isRecord(value)) return undefined;
  const view: MapReplayStopView = {};
  if (isFiniteNumber(value.zoom)) view.zoom = value.zoom;
  if (isFiniteNumber(value.pitch)) view.pitch = value.pitch;
  if (isFiniteNumber(value.bearing)) view.bearing = value.bearing;
  return Object.keys(view).length > 0 ? view : undefined;
}

function readAt(value: unknown): number | undefined {
  return isFiniteNumber(value) ? value : undefined;
}

function readArray(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error(UNSUPPORTED_SOURCE);
  return value;
}

function isPosition(value: unknown): value is [number, number, ...number[]] {
  return Array.isArray(value) && value.length >= 2 && isFiniteNumber(value[0]) && isFiniteNumber(value[1]);
}

function isTrackLike(value: unknown): boolean {
  return isRecord(value) && 'version' in value && 'frames' in value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

function unsupported(): never {
  throw new Error(UNSUPPORTED_SOURCE);
}
