import type { CreateMapReplayOptions, MapReplay } from '../../types/replay';
import {
  assertReplayTime,
  cloneMapReplayFrame,
  frameFromMapSessionState,
  isMapReplaySessionInput,
  sameMapReplayContent,
} from './frame';
import { createMapReplayPlayer, createSystemMapReplayClock, readAutoplay } from './play-map-replay';
import { encodeMapReplayPath } from './h3-path';
import { encodeMapReplayPacked } from './packed';
import { decodeMapReplayPlayback } from './source';
import {
  appendMapReplayFrame,
  cloneMapReplayTrack,
  emptyMapReplayTrack,
  encodeMapReplayTrack,
  mapReplayFrameAt,
  mapReplayIndexAt,
} from './track';

export function createMapReplay(options: CreateMapReplayOptions = {}): MapReplay {
  const clock = options.clock ?? createSystemMapReplayClock();
  const maxFrames = readMaxFrames(options.maxFrames);
  let track = options.playback == null
    ? emptyMapReplayTrack(options.mapId ?? '')
    : cloneMapReplayTrack(decodeMapReplayPlayback(options.playback, { mapId: options.mapId }));
  const player = createMapReplayPlayer({
    clock,
    readFrames: () => track.frames,
  });

  const replay: MapReplay = {
    record(input, at) {
      const time = at ?? clock.now();
      assertReplayTime(time);
      const frame = isMapReplaySessionInput(input)
        ? frameFromMapSessionState(input, time)
        : frameFromMapSessionState(
            {
              mapId: track.mapId,
              camera: input.camera,
              viewport: input.viewport,
              selection: input.selection,
              layers: input.layers,
              theme: input.theme,
              hoverId: null,
            },
            time,
          );
      const last = track.frames[track.frames.length - 1];
      if (last && frame.at < last.at) {
        throw new Error('Replay frames must be recorded in time order');
      }
      if (last && sameMapReplayContent(last, frame)) return null;
      if (track.mapId === '' && isMapReplaySessionInput(input)) {
        track = { ...track, mapId: input.mapId };
      }
      track = appendMapReplayFrame(track, frame, maxFrames);
      const stored = track.frames[track.frames.length - 1];
      return stored ? cloneMapReplayFrame(stored) : null;
    },
    getTrack: () => cloneMapReplayTrack(track),
    encode: () => encodeReplay(track),
    load(playback) {
      player.stop();
      track = cloneMapReplayTrack(decodeMapReplayPlayback(playback, { mapId: track.mapId }));
    },
    clear() {
      player.stop();
      track = emptyMapReplayTrack(options.mapId ?? '');
    },
    frameAt: (at) => {
      const frame = mapReplayFrameAt(track.frames, at);
      return frame ? cloneMapReplayFrame(frame) : null;
    },
    indexAt: (at) => mapReplayIndexAt(track.frames, at),
    play: (playOptions) => player.play(playOptions),
    pause: () => player.pause(),
    stop: () => player.stop(),
    getPlayback: () => player.getPlayback(),
  };

  const autoplay = readAutoplay(options.autoplay);
  if (autoplay) replay.play(autoplay);
  return replay;
}

function encodeReplay(track: ReturnType<typeof cloneMapReplayTrack>): string {
  const snapshot = encodeMapReplayTrack(track);
  const packed = encodeMapReplayPacked(track);
  const path = encodeMapReplayPath(track);
  let best = packed.length < snapshot.length ? packed : snapshot;
  if (path && path.length < best.length) best = path;
  return best;
}

function readMaxFrames(maxFrames: number | undefined): number {
  const value = maxFrames ?? 2000;
  if (!Number.isInteger(value) || value < 1) {
    throw new Error('maxFrames must be a positive integer');
  }
  return value;
}
