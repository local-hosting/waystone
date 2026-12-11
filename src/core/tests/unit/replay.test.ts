import { describe, expect, it } from 'vitest';
import type { MapDocument } from '../../utils/map-runtime';
import { createMapSession } from '../../utils/map-session';
import type { MapReplayClock } from '../../types/replay';
import {
  bindMapSessionReplay,
  createMapReplay,
  decodeMapReplayPlayback,
  parseMapReplayTrack,
  serializeMapReplayTrack,
} from '../../utils/replay';

function document(): MapDocument {
  return {
    id: 'replay-map',
    camera: { center: [-74.006, 40.7128], zoom: 12, pitch: 0, bearing: 0 },
    theme: 'light',
    layers: {
      places: { id: 'places', visible: true },
    },
    sources: {},
  };
}

function createManualClock(start = 0) {
  let time = start;
  const pending: { at: number; callback: () => void; cancelled: boolean }[] = [];
  const clock: MapReplayClock = {
    now: () => time,
    schedule(callback, delayMs) {
      const entry = { at: time + delayMs, callback, cancelled: false };
      pending.push(entry);
      return () => {
        entry.cancelled = true;
      };
    },
  };
  return {
    clock,
    advance(ms: number) {
      time += ms;
      const due = pending
        .filter((entry) => !entry.cancelled && entry.at <= time)
        .sort((a, b) => a.at - b.at);
      for (const entry of due) {
        const index = pending.indexOf(entry);
        if (index >= 0) pending.splice(index, 1);
        if (!entry.cancelled) entry.callback();
      }
    },
  };
}

async function flush(): Promise<void> {
  for (let step = 0; step < 100; step += 1) await Promise.resolve();
}

describe('map replay', () => {
  it('records distinct session states in time order and skips unchanged frames', async () => {
    const manual = createManualClock(1_000);
    const session = createMapSession({ document: document() });
    const replay = createMapReplay({ clock: manual.clock });
    const binding = bindMapSessionReplay(session, replay);

    binding.start();
    expect(binding.isRecording()).toBe(true);
    manual.advance(1_000);
    await session.dispatch({ type: 'selection.hover', id: 'place-1' });
    manual.advance(1_000);
    await session.dispatch({
      type: 'camera.move',
      camera: { center: [-73.9, 40.7], zoom: 13, pitch: 20, bearing: 5 },
      immediate: true,
    });
    await session.dispatch({
      type: 'selection.select',
      id: 'place-1',
      coordinates: [-73.9, 40.7],
    });
    binding.stop();

    const track = replay.getTrack();
    expect(track.mapId).toBe('replay-map');
    expect(track.frames.map((frame) => frame.at)).toEqual([1_000, 3_000, 3_000]);
    expect(track.frames[1]?.camera.center).toEqual([-73.9, 40.7]);
    expect(track.frames.at(-1)?.selection?.id).toBe('place-1');
    expect(replay.indexAt(2_000)).toBe(0);
    expect(replay.frameAt(3_000)?.camera.zoom).toBe(13);
    expect(replay.frameAt(500)).toBeNull();

    track.frames[0].camera.zoom = 1;
    expect(replay.getTrack().frames[0]?.camera.zoom).toBe(12);
    binding.unbind();
    session.dispose();
  });

  it('rejects a sample earlier than the previous one and trims to maxFrames', () => {
    const replay = createMapReplay({ mapId: 'trim', maxFrames: 2 });
    replay.record(
      {
        at: 10,
        camera: { center: [0, 0], zoom: 1, pitch: 0, bearing: 0 },
        viewport: null,
        selection: null,
        layers: {},
        theme: 'light',
      },
      10,
    );
    expect(() =>
      replay.record(
        {
          at: 5,
          camera: { center: [1, 1], zoom: 2, pitch: 0, bearing: 0 },
          viewport: null,
          selection: null,
          layers: {},
          theme: 'light',
        },
        5,
      ),
    ).toThrow('time order');

    replay.record(
      {
        at: 20,
        camera: { center: [1, 1], zoom: 2, pitch: 0, bearing: 0 },
        viewport: null,
        selection: null,
        layers: {},
        theme: 'light',
      },
      20,
    );
    replay.record(
      {
        at: 30,
        camera: { center: [2, 2], zoom: 3, pitch: 0, bearing: 0 },
        viewport: null,
        selection: null,
        layers: {},
        theme: 'dark',
      },
      30,
    );
    expect(replay.getTrack().frames.map((frame) => frame.at)).toEqual([20, 30]);
  });

  it('plays frames on the recorded gaps, pauses, and resumes', async () => {
    const manual = createManualClock(0);
    const replay = createMapReplay({ clock: manual.clock, mapId: 'play' });
    const seen: number[] = [];
    for (const at of [0, 1_000, 2_000]) {
      replay.record(
        {
          at,
          camera: { center: [at, 0], zoom: 2, pitch: 0, bearing: 0 },
          viewport: null,
          selection: null,
          layers: {},
          theme: 'light',
        },
        at,
      );
    }

    replay.play({
      speed: 2,
      onFrame: (frame) => {
        seen.push(frame.at);
      },
    });
    await flush();
    expect(seen).toEqual([0]);
    expect(replay.getPlayback()).toBe('playing');

    replay.pause();
    manual.advance(5_000);
    await flush();
    expect(seen).toEqual([0]);

    replay.play();
    await flush();
    manual.advance(500);
    await flush();
    expect(seen).toEqual([0, 1_000]);

    manual.advance(500);
    await flush();
    expect(seen).toEqual([0, 1_000, 2_000]);
    expect(replay.getPlayback()).toBe('paused');
  });

  it('round-trips a track and restores the session', async () => {
    const manual = createManualClock(0);
    const session = createMapSession({ document: document() });
    const replay = createMapReplay({ clock: manual.clock });
    const binding = bindMapSessionReplay(session, replay);
    binding.start();
    manual.advance(400);
    await session.dispatch({
      type: 'camera.move',
      camera: { center: [-71, 42], zoom: 8, pitch: 15, bearing: 10 },
      immediate: true,
    });
    await session.dispatch({ type: 'layer.setVisibility', id: 'places', visible: false });
    await session.dispatch({ type: 'theme.set', theme: 'dark' });
    await session.dispatch({
      type: 'selection.select',
      id: 'harbor',
      kind: 'place',
      coordinates: [-71, 42],
    });
    binding.stop();

    const restored = createMapReplay({ clock: manual.clock });
    restored.load(parseMapReplayTrack(serializeMapReplayTrack(replay.getTrack())));
    const playback = bindMapSessionReplay(session, restored);

    await session.dispatch({
      type: 'camera.move',
      camera: { center: [10, 10], zoom: 3, pitch: 0, bearing: 0 },
      immediate: true,
    });
    await session.dispatch({ type: 'selection.clear' });
    await session.dispatch({ type: 'theme.set', theme: 'light' });
    await session.dispatch({ type: 'layer.upsert', layer: { id: 'places', visible: true } });
    await session.dispatch({ type: 'layer.upsert', layer: { id: 'extra', visible: true } });

    playback.play();
    await flush();
    expect(session.getState().camera.center).toEqual([-74.006, 40.7128]);
    expect(session.getState().layers.extra).toBeUndefined();
    expect(session.getState().theme).toBe('light');

    manual.advance(400);
    await flush();
    expect(session.getState().camera).toMatchObject({
      center: [-71, 42],
      zoom: 8,
      pitch: 15,
      bearing: 10,
    });
    expect(session.getState().layers.places?.visible).toBe(false);
    expect(session.getState().selection).toMatchObject({ id: 'harbor', kind: 'place' });
    expect(session.getState().theme).toBe('dark');

    expect(() => restored.load({ version: 1, mapId: 'replay-map', frames: [] })).not.toThrow();
    expect(() => parseMapReplayTrack('{"version":2,"mapId":"x","frames":[]}')).toThrow(
      'Unsupported replay track version',
    );
    playback.unbind();
    binding.unbind();
    session.dispose();
  });

  it('encodes playback, accepts that input, and can autoplay it', async () => {
    const manual = createManualClock(0);
    const session = createMapSession({ document: document() });
    const replay = createMapReplay({ clock: manual.clock });
    const recording = bindMapSessionReplay(session, replay);
    recording.start();
    manual.advance(250);
    await session.dispatch({
      type: 'camera.move',
      camera: { center: [-70, 41], zoom: 9, pitch: 0, bearing: 0 },
      immediate: true,
    });
    recording.stop();

    const encoded = replay.encode();
    expect(encoded.startsWith('wsr1.')).toBe(true);
    expect(decodeMapReplayPlayback(encoded).frames).toHaveLength(2);

    await session.dispatch({
      type: 'camera.move',
      camera: { center: [1, 2], zoom: 4, pitch: 0, bearing: 0 },
      immediate: true,
    });

    const playback = bindMapSessionReplay(session, createMapReplay({ clock: manual.clock }), {
      playback: encoded,
      autoplay: true,
    });
    await flush();
    expect(session.getState().camera.center).toEqual([-74.006, 40.7128]);

    manual.advance(250);
    await flush();
    expect(session.getState().camera).toMatchObject({ center: [-70, 41], zoom: 9 });
    playback.unbind();

    const seen: number[] = [];
    const autoplay = createMapReplay({
      clock: createManualClock().clock,
      playback: serializeMapReplayTrack(replay.getTrack()),
      autoplay: {
        onFrame: (frame) => {
          seen.push(frame.at);
        },
      },
    });
    await flush();
    expect(seen).toEqual([0]);
    expect(autoplay.getPlayback()).toBe('playing');
    expect(() => decodeMapReplayPlayback('wsr1.%%%')).toThrow('Replay playback encoding is invalid');

    autoplay.stop();
    recording.unbind();
    session.dispose();
  });
});
