/**
 * Map replay model: a time-ordered series of view frames and playback control.
 */

import type { MapCamera } from '../utils/camera';
import type { MapLayerDocument, MapSelection } from '../utils/map-runtime';
import type { ViewportBounds } from '../utils/viewport';

export const MAP_REPLAY_TRACK_VERSION = 1;

export const MAP_REPLAY_ENCODING_PREFIX = 'tm2.';

/** Discrete H3 cell walk. Smaller than `tm2` when only the camera path changes. */
export const MAP_REPLAY_PATH_PREFIX = 'tm3.';

/** Packed camera deltas. Smaller than `tm2` on a long cruise with a steady pose. */
export const MAP_REPLAY_PACKED_PREFIX = 'tm4.';

export type MapReplayFrame = {
  at: number;
  camera: MapCamera;
  viewport: ViewportBounds | null;
  selection: MapSelection | null;
  layers: Record<string, MapLayerDocument>;
  theme: string;
};

export type MapReplayEase = 'smooth' | 'linear' | 'in' | 'out';

export type MapReplayTrack = {
  version: typeof MAP_REPLAY_TRACK_VERSION;
  mapId: string;
  frames: MapReplayFrame[];
  ease?: MapReplayEase;
};

export type MapReplayPlayback = 'idle' | 'playing' | 'paused';

export type MapReplayClock = {
  now: () => number;
  schedule: (callback: () => void, delayMs: number) => () => void;
};

/** `[lng, lat]` in degrees. */
export type MapReplayPosition = [number, number];

/** Camera pose for one stop. Options fill in anything left out. */
export type MapReplayStopView = {
  zoom?: number;
  pitch?: number;
  bearing?: number;
};

/** A marker or waypoint the camera visits. `at` is milliseconds from the start. */
export type MapReplayStop = {
  position: MapReplayPosition;
  at?: number;
  view?: MapReplayStopView;
};

export type MapReplayPointLike =
  | { lng: number; lat: number; at?: number }
  | { lon: number; lat: number; at?: number }
  | { longitude: number; latitude: number; at?: number };

export type MapReplayCameraStop = MapReplayStopView & { center: MapReplayPosition; at?: number };

export type MapReplayGeometry =
  | { type: 'Point'; coordinates: number[] }
  | { type: 'MultiPoint' | 'LineString'; coordinates: number[][] }
  | { type: 'MultiLineString'; coordinates: number[][][] }
  | { type: 'GeometryCollection'; geometries: MapReplayGeometry[] };

/** `properties.at`, `zoom`, `pitch`, and `bearing` apply to the feature's stops. */
export type MapReplayFeature = {
  type: 'Feature';
  geometry: MapReplayGeometry | null;
  properties?: Record<string, unknown> | null;
};

export type MapReplayFeatureCollection = { type: 'FeatureCollection'; features: MapReplayFeature[] };

/**
 * Any route or marker a replay can follow. A list of positions is one route line;
 * a list of anything else visits each item in order.
 */
export type MapReplaySource =
  | MapReplayStop
  | MapReplayPosition
  | MapReplayPointLike
  | MapReplayCameraStop
  | MapReplayGeometry
  | MapReplayFeature
  | MapReplayFeatureCollection
  | readonly MapReplaySource[];

/** A recorded track, a `tm` encoding, JSON text, or any route or marker source. */
export type MapReplayInput = MapReplayTrack | string | MapReplaySource;

export type CreateMapReplayOptions = {
  mapId?: string;
  maxFrames?: number;
  clock?: MapReplayClock;
  playback?: MapReplayInput;
  autoplay?: boolean | MapReplayPlayOptions;
};

export type MapReplayPlayOptions = {
  speed?: number;
  ease?: MapReplayEase;
  from?: number;
  /** Keep each frame center. Otherwise a flat path is reshaped into a drone shot. */
  followFrames?: boolean;
  onFrame?: (frame: MapReplayFrame, index: number) => void | Promise<void>;
  onEnd?: () => void;
};

export type MapReplay = {
  record: (input: MapReplayRecordInput, at?: number) => MapReplayFrame | null;
  getTrack: () => MapReplayTrack;
  encode: () => string;
  load: (playback: MapReplayInput) => void;
  clear: () => void;
  frameAt: (at: number) => MapReplayFrame | null;
  indexAt: (at: number) => number;
  play: (options?: MapReplayPlayOptions) => void;
  pause: () => void;
  stop: () => void;
  getPlayback: () => MapReplayPlayback;
};

export type MapReplayRecordInput = MapReplayFrame | MapReplaySessionInput;

export type MapReplaySessionInput = {
  mapId: string;
  camera: MapCamera;
  viewport: ViewportBounds | null;
  selection: MapSelection | null;
  layers: Record<string, MapLayerDocument>;
  theme: string;
  hoverId: string | null;
};

export type BindMapSessionReplayOptions = {
  playback?: MapReplayInput;
  autoplay?: boolean | MapReplayPlayOptions;
};

export type MapSessionReplayBinding = {
  start: () => void;
  stop: () => void;
  isRecording: () => boolean;
  play: (options?: MapReplayPlayOptions) => void;
  pause: () => void;
  stopPlayback: () => void;
  unbind: () => void;
};
