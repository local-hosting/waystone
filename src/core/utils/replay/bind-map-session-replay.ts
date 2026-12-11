import type { MapSession } from '../../types/map-session';
import type {
  BindMapSessionReplayOptions,
  MapReplay,
  MapReplayFrame,
  MapReplayPlayOptions,
  MapSessionReplayBinding,
} from '../../types/replay';
import {
  applyMapReplayFrame,
  droneStoryboard,
  steadyStoryboardBearings,
  storyboardEasing,
} from './apply-map-replay-frame';
import { readAutoplay } from './play-map-replay';

export function bindMapSessionReplay(
  session: MapSession,
  replay: MapReplay,
  options: BindMapSessionReplayOptions = {},
): MapSessionReplayBinding {
  if (options.playback != null) replay.load(options.playback);
  let recording = false;
  let applying = false;
  const unsubscribe = session.subscribe((state) => {
    if (!recording || applying) return;
    replay.record(state);
  });

  const binding: MapSessionReplayBinding = {
    start() {
      recording = true;
      replay.record(session.getState());
    },
    stop() {
      recording = false;
    },
    isRecording: () => recording,
    play(options?: MapReplayPlayOptions) {
      recording = false;
      const frames = replay.getTrack().frames;
      const ease = options?.ease ?? replay.getTrack().ease ?? 'smooth';
      const shaped = options?.followFrames ? null : droneStoryboard(frames);
      const bearings = shaped
        ? null
        : steadyStoryboardBearings(frames.map((frame) => frame.camera.bearing));
      replay.play({
        ...options,
        onFrame: async (frame, index) => {
          applying = true;
          try {
            const previous = shaped
              ? shaped[index - 1] ?? null
              : frameWithBearing(frames[index - 1], bearings?.[index - 1]);
            const current = shaped?.[index] ?? frameWithBearing(frame, bearings?.[index]) ?? frame;
            await applyMapReplayFrame(session, current, previous, storyboardEasing(index, frames.length, ease));
            await options?.onFrame?.(current, index);
          } finally {
            applying = false;
          }
        },
      });
    },
    pause: () => replay.pause(),
    stopPlayback: () => replay.stop(),
    unbind() {
      recording = false;
      replay.stop();
      unsubscribe();
    },
  };

  const autoplay = readAutoplay(options.autoplay);
  if (autoplay) binding.play(autoplay);
  return binding;
}

function frameWithBearing(
  frame: MapReplayFrame | undefined,
  bearing: number | undefined,
): MapReplayFrame | null {
  if (!frame) return null;
  if (bearing == null || bearing === frame.camera.bearing) return frame;
  return { ...frame, camera: { ...frame.camera, bearing } };
}
