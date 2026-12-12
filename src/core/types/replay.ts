/**
 * Map replay model: a time-ordered series of view frames and playback control.
 */

import type { MapCamera } from '../utils/camera';
import type { MapLayerDocument, MapSelection } from '../utils/map-runtime';
import type { ViewportBounds } from '../utils/viewport';

export const MAP_REPLAY_TRACK_VERSION = 1;

export const MAP_REPLAY_ENCODING_PREFIX = 'wsr2.';

/** Discrete H3 cell walk. Smaller than `wsr2` when only the camera path changes. */
export const MAP_REPLAY_PATH_PREFIX = 'wsr3.';

/** Packed camera deltas. Smaller than `wsr2` on a long cruise with a steady pose. */
export const MAP_REPLAY_PACKED_PREFIX = 'wsr4.';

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

export type MapReplayInput = MapReplayTrack | string;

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
