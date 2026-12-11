import type {
  MapReplayClock,
  MapReplayFrame,
  MapReplayPlayOptions,
  MapReplayPlayback,
} from '../../types/replay';
import { cloneMapReplayFrame } from './frame';
import { mapReplayIndexAt, replayFrameGapMs } from './track';

export type MapReplayPlayer = {
  play: (options?: MapReplayPlayOptions) => void;
  pause: () => void;
  stop: () => void;
  getPlayback: () => MapReplayPlayback;
};

type PlayWait = {
  dueAt: number;
  nextIndex: number;
};

type ActivePlay = {
  options: MapReplayPlayOptions;
  speed: number;
  generation: number;
};

export function createMapReplayPlayer(input: {
  clock: MapReplayClock;
  readFrames: () => readonly MapReplayFrame[];
}): MapReplayPlayer {
  let playback: MapReplayPlayback = 'idle';
  let appliedIndex = -1;
  let finished = false;
  let generation = 0;
  let wait: PlayWait | null = null;
  let cancelTimer: (() => void) | null = null;
  let active: ActivePlay | null = null;

  const clearTimer = (): void => {
    cancelTimer?.();
    cancelTimer = null;
  };

  const arm = (): void => {
    if (!wait || !active) return;
    const due = wait;
    const generationAtArm = active.generation;
    clearTimer();
    cancelTimer = input.clock.schedule(() => {
      wait = null;
      if (!active || active.generation !== generationAtArm) return;
      launch(due.nextIndex, 0);
    }, Math.max(0, due.dueAt - input.clock.now()));
  };

  const finish = (): void => {
    finished = true;
    playback = 'paused';
    wait = null;
    active?.options.onEnd?.();
  };

  async function step(index: number, elapsedMs: number): Promise<void> {
    let cursor = index;
    let elapsed = elapsedMs;
    while (active && active.generation === generation && playback === 'playing') {
      const frame = input.readFrames()[cursor];
      if (!frame) {
        finish();
        return;
      }
      appliedIndex = cursor;
      const started = input.clock.now();
      await active.options.onFrame?.(cloneMapReplayFrame(frame), cursor);
      if (!active || active.generation !== generation || playback !== 'playing') return;
      const current = input.readFrames()[cursor];
      const next = input.readFrames()[cursor + 1];
      if (!current || !next) {
        finish();
        return;
      }
      const gap = replayFrameGapMs(
        current,
        next,
        active.speed,
        elapsed + (input.clock.now() - started),
      );
      if (gap > 0) {
        wait = { dueAt: input.clock.now() + gap, nextIndex: cursor + 1 };
        arm();
        return;
      }
      cursor += 1;
      elapsed = 0;
    }
  }

  function launch(index: number, elapsedMs: number): void {
    void step(index, elapsedMs).catch((error: unknown) => {
      const cancelled = !active || active.generation !== generation || playback !== 'playing';
      if (cancelled) return;
      playback = 'paused';
      clearTimer();
      wait = null;
      queueMicrotask(() => {
        throw error;
      });
    });
  }

  return {
    getPlayback: () => playback,
    pause() {
      if (playback !== 'playing') return;
      playback = 'paused';
      clearTimer();
    },
    stop() {
      generation += 1;
      playback = 'idle';
      appliedIndex = -1;
      finished = false;
      wait = null;
      active = null;
      clearTimer();
    },
    play(options: MapReplayPlayOptions = {}) {
      const speed = readReplaySpeed(options.speed);
      const resuming = options.from == null && playback === 'paused' && appliedIndex >= 0 && !finished;
      const previous = active;
      generation += 1;
      clearTimer();
      active = {
        options: resuming && previous ? { ...previous.options, ...options } : options,
        speed: resuming && options.speed == null && previous ? previous.speed : speed,
        generation,
      };
      const frames = input.readFrames();
      if (frames.length === 0) {
        playback = 'idle';
        active = null;
        return;
      }
      if (resuming && wait) {
        playback = 'playing';
        arm();
        return;
      }
      if (resuming) {
        playback = 'playing';
        const gapStart = frames[appliedIndex];
        const next = frames[appliedIndex + 1];
        if (!gapStart || !next) {
          finish();
          return;
        }
        wait = {
          dueAt: input.clock.now() + replayFrameGapMs(gapStart, next, speed, 0),
          nextIndex: appliedIndex + 1,
        };
        arm();
        return;
      }
      finished = false;
      playback = 'playing';
      const index = options.from == null ? 0 : Math.max(0, mapReplayIndexAt(frames, options.from));
      const elapsed = options.from == null ? 0 : Math.max(0, options.from - frames[index].at);
      launch(index, elapsed);
    },
  };
}

export function readAutoplay(
  autoplay: boolean | MapReplayPlayOptions | undefined,
): MapReplayPlayOptions | null {
  if (autoplay === true) return {};
  if (autoplay && typeof autoplay === 'object') return autoplay;
  return null;
}

export function readReplaySpeed(speed: number | undefined): number {
  const value = speed ?? 1;
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error('Replay speed must be a positive number');
  }
  return value;
}

export function createSystemMapReplayClock(): MapReplayClock {
  return {
    now: () => Date.now(),
    schedule(callback, delayMs) {
      const timer = setTimeout(callback, delayMs);
      return () => clearTimeout(timer);
    },
  };
}
