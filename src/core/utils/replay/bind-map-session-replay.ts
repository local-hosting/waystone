import type { MapSession } from '../../types/map-session';
import type {
  BindMapSessionReplayOptions,
  MapReplay,
  MapReplayPlayOptions,
  MapSessionReplayBinding,
} from '../../types/replay';
import { applyMapReplayFrame } from './apply-map-replay-frame';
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
      replay.play({
        ...options,
        onFrame: async (frame, index) => {
          applying = true;
          try {
            await applyMapReplayFrame(session, frame);
            await options?.onFrame?.(frame, index);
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
