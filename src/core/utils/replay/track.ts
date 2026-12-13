import { geodesicMeters, pointsAlongLine } from '../interpolation/resample';
import type { Traveler } from '../logistics/traveler';
import type { MapReplayFrame, MapReplayInput, MapReplayTrack } from '../../types/replay';
import { MAP_REPLAY_ENCODING_PREFIX, MAP_REPLAY_PACKED_PREFIX, MAP_REPLAY_PATH_PREFIX, MAP_REPLAY_TRACK_VERSION } from '../../types/replay';
import { decodeReplayTrackBytes, encodeReplayTrackBytes } from './binary';
import { cloneMapReplayFrame } from './frame';
import { decodeMapReplayPath } from './h3-path';
import { replayEncodingFromMapUrl } from './map-url';
import { scopeCellCovers } from './map-scope';
import { framesUseRegion } from './region-table';
import { decodeMapReplayPacked } from './packed';

const MAP_REPLAY_JSON_ENCODING_PREFIX = 'wsr1.';

export function emptyMapReplayTrack(mapId = ''): MapReplayTrack {
  return { version: MAP_REPLAY_TRACK_VERSION, mapId, frames: [] };
}

export function cloneMapReplayTrack(track: MapReplayTrack): MapReplayTrack {
  return {
    version: track.version,
    mapId: track.mapId,
    frames: track.frames.map((frame) => cloneMapReplayFrame(frame)),
    ...(track.ease ? { ease: track.ease } : {}),
  };
}

export function appendMapReplayFrame(
  track: MapReplayTrack,
  frame: MapReplayFrame,
  maxFrames: number,
): MapReplayTrack {
  const frames = track.frames.concat(frame);
  const trimmed = frames.length > maxFrames ? frames.slice(frames.length - maxFrames) : frames;
  return { ...track, frames: trimmed };
}

export function mapReplayIndexAt(frames: readonly MapReplayFrame[], at: number): number {
  if (!Number.isFinite(at) || frames.length === 0 || at < frames[0].at) return -1;
  let lo = 0;
  let hi = frames.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (frames[mid].at <= at) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

export function mapReplayFrameAt(
  frames: readonly MapReplayFrame[],
  at: number,
): MapReplayFrame | null {
  const index = mapReplayIndexAt(frames, at);
  return index < 0 ? null : frames[index];
}

export function replayFrameGapMs(
  current: MapReplayFrame,
  next: MapReplayFrame,
  speed: number,
  elapsedMs: number,
): number {
  return Math.max(0, (next.at - current.at) / speed - elapsedMs);
}

export function readMapReplayTrack(value: unknown): MapReplayTrack {
  if (!isRecord(value)) throw new Error('Replay track must be an object');
  if (value.version !== MAP_REPLAY_TRACK_VERSION) {
    throw new Error('Unsupported replay track version');
  }
  if (typeof value.mapId !== 'string') throw new Error('Replay track mapId must be a string');
  if (!Array.isArray(value.frames)) throw new Error('Replay track frames must be an array');

  const frames = value.frames.map((frame) => readMapReplayFrame(frame));
  for (let index = 1; index < frames.length; index += 1) {
    if (frames[index].at < frames[index - 1].at) {
      throw new Error('Replay frames must be in time order');
    }
  }
  return { version: MAP_REPLAY_TRACK_VERSION, mapId: value.mapId, frames };
}

export function parseMapReplayTrack(text: string): MapReplayTrack {
  return readMapReplayTrack(JSON.parse(text));
}

export function serializeMapReplayTrack(track: MapReplayTrack): string {
  return JSON.stringify(track);
}

export function encodeMapReplayTrack(track: MapReplayTrack): string {
  return MAP_REPLAY_ENCODING_PREFIX + encodeBase64Url(encodeReplayTrackBytes(readMapReplayTrack(track)));
}

export function decodeMapReplayPlayback(input: MapReplayInput): MapReplayTrack {
  if (typeof input !== 'string') return readMapReplayTrack(input);
  const parsed = replayEncodingFromMapUrl(input);
  const track = decodeReplayEncoding(parsed.code);
  if (parsed.country && parsed.region && !framesUseRegion(parsed.country, parsed.region, track.frames)) {
    throw new Error('Replay playback encoding is invalid');
  }
  if (parsed.scope && !scopeCellCovers(parsed.scope, track.frames)) {
    throw new Error('Replay playback encoding is invalid');
  }
  return track;
}

function decodeReplayEncoding(text: string): MapReplayTrack {
  if (text.startsWith('{')) return parseMapReplayTrack(text);
  if (text.startsWith(MAP_REPLAY_JSON_ENCODING_PREFIX)) {
    return decodeJsonPayload(text.slice(MAP_REPLAY_JSON_ENCODING_PREFIX.length));
  }
  if (text.startsWith(MAP_REPLAY_PATH_PREFIX)) {
    try {
      return decodeMapReplayPath(text);
    } catch (error) {
      throw invalidEncoding(error);
    }
  }
  if (text.startsWith(MAP_REPLAY_PACKED_PREFIX)) {
    try {
      return readMapReplayTrack(decodeMapReplayPacked(text));
    } catch (error) {
      throw invalidEncoding(error);
    }
  }
  const payload = text.startsWith(MAP_REPLAY_ENCODING_PREFIX)
    ? text.slice(MAP_REPLAY_ENCODING_PREFIX.length)
    : text;
  try {
    return readMapReplayTrack(decodeReplayTrackBytes(decodeBase64Url(payload)));
  } catch (error) {
    if (text.startsWith(MAP_REPLAY_ENCODING_PREFIX)) throw invalidEncoding(error);
    try {
      return decodeJsonPayload(payload);
    } catch (jsonError) {
      throw invalidEncoding(jsonError);
    }
  }
}

function readMapReplayFrame(value: unknown): MapReplayFrame {
  if (!isRecord(value)) throw new Error('Replay frame must be an object');
  if (typeof value.at !== 'number' || !Number.isFinite(value.at)) {
    throw new Error('Replay frame time must be a finite number');
  }
  if (typeof value.theme !== 'string') throw new Error('Replay frame theme must be a string');
  return cloneMapReplayFrame({
    at: value.at,
    camera: readCamera(value.camera),
    viewport: readViewport(value.viewport),
    selection: readSelection(value.selection),
    layers: readLayers(value.layers),
    theme: value.theme,
  });
}

function readCamera(value: unknown): MapReplayFrame['camera'] {
  if (!isRecord(value) || !Array.isArray(value.center) || value.center.length < 2) {
    throw new Error('Replay frame camera is invalid');
  }
  const invalid = 'Replay frame camera is invalid';
  return {
    center: [readFinite(value.center[0], invalid), readFinite(value.center[1], invalid)],
    zoom: readFinite(value.zoom, invalid),
    pitch: readFinite(value.pitch, invalid),
    bearing: readFinite(value.bearing, invalid),
    at: isFiniteNumber(value.at) ? value.at : undefined,
  };
}

function readViewport(value: unknown): MapReplayFrame['viewport'] {
  if (value == null) return null;
  if (!isRecord(value)) throw new Error('Replay frame viewport is invalid');
  return {
    west: readFinite(value.west, 'Replay frame viewport is invalid'),
    south: readFinite(value.south, 'Replay frame viewport is invalid'),
    east: readFinite(value.east, 'Replay frame viewport is invalid'),
    north: readFinite(value.north, 'Replay frame viewport is invalid'),
  };
}

function readSelection(value: unknown): MapReplayFrame['selection'] {
  if (value == null) return null;
  if (!isRecord(value) || typeof value.id !== 'string') {
    throw new Error('Replay frame selection is invalid');
  }
  return {
    id: value.id,
    kind: typeof value.kind === 'string' ? value.kind : undefined,
    coordinates: readCoordinate(value.coordinates),
    properties: isRecord(value.properties) ? { ...value.properties } : undefined,
  };
}

function readLayers(value: unknown): MapReplayFrame['layers'] {
  if (!isRecord(value)) throw new Error('Replay frame layers must be an object');
  const layers: MapReplayFrame['layers'] = {};
  for (const [id, layer] of Object.entries(value)) {
    if (!isRecord(layer) || (layer.visible !== true && layer.visible !== false)) {
      throw new Error(`Replay frame layer "${id}" is invalid`);
    }
    const layerId = typeof layer.id === 'string' ? layer.id : id;
    layers[id] = { ...layer, id: layerId, visible: layer.visible };
  }
  return layers;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readFinite(value: unknown, message: string): number {
  if (!isFiniteNumber(value)) throw new Error(message);
  return value;
}

function readCoordinate(value: unknown): [number, number] | undefined {
  if (!Array.isArray(value) || value.length < 2) return undefined;
  if (!isFiniteNumber(value[0]) || !isFiniteNumber(value[1])) return undefined;
  return [value[0], value[1]];
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function decodeJsonPayload(payload: string): MapReplayTrack {
  try {
    return parseMapReplayTrack(new TextDecoder().decode(decodeBase64Url(payload)));
  } catch (error) {
    throw invalidEncoding(error);
  }
}

function invalidEncoding(error: unknown): Error {
  if (error instanceof Error && /^(Replay|Unsupported)/.test(error.message)) return error;
  return new Error('Replay playback encoding is invalid');
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export type TrackAlongLineOptions = {
  mapId?: string;
  spacingMeters?: number;
  stepMs?: number;
  /** When set, each frame's clock follows this person's ground speed. */
  traveler?: Traveler;
  zoom?: number;
  pitch?: number;
  bearing?: number;
  theme?: string;
};

/** Build a replay whose camera centers follow a road line instead of a straight chord. */
export function trackAlongLine(
  line: readonly [number, number][],
  options: TrackAlongLineOptions = {},
): MapReplayTrack {
  const spacingMeters = options.spacingMeters ?? 12_000;
  const stepMs = options.stepMs ?? 160;
  const zoom = options.zoom ?? 8.4;
  const pitch = options.pitch ?? 48;
  const theme = options.theme ?? 'light';
  const samples = pointsAlongLine(line, spacingMeters);
  const bearing = options.bearing ?? lineBearing(samples);
  const times = options.traveler
    ? sampleTimes(samples, options.traveler.metersPerSecond)
    : samples.map((_, index) => index * stepMs);
  const frames = samples.map((center, index) => {
    const at = times[index] ?? 0;
    return {
      at,
      camera: { center, zoom, pitch, bearing, at },
      viewport: null,
      selection: null,
      layers: {},
      theme,
    };
  });
  return readMapReplayTrack({
    version: MAP_REPLAY_TRACK_VERSION,
    mapId: options.mapId ?? '',
    frames,
  });
}

function sampleTimes(samples: readonly [number, number][], metersPerSecond: number): number[] {
  const speed = metersPerSecond > 0 ? metersPerSecond : 1;
  const times = [0];
  let traveled = 0;
  for (let index = 1; index < samples.length; index += 1) {
    const origin = samples[index - 1];
    const dest = samples[index];
    if (origin && dest) traveled += geodesicMeters(origin, dest);
    times.push(Math.round((traveled / speed) * 1000));
  }
  return times;
}

function lineBearing(line: readonly [number, number][]): number {
  const from = line[0];
  const to = line[line.length - 1];
  if (!from || !to) return 0;
  const east = to[0] - from[0];
  const north = to[1] - from[1];
  return Math.round(Math.atan2(east, north) * (180 / Math.PI) * 10) / 10;
}

function decodeBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
