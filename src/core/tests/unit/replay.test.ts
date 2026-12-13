import { describe, expect, it } from 'vitest';
import type { MapDocument } from '../../utils/map-runtime';
import { createMapSession } from '../../utils/map-session';
import type { MapReplayClock } from '../../types/replay';
import {
  bindMapSessionReplay,
  createMapReplay,
  decodeMapReplayPlayback,
  activeReplayMark,
  droneStoryboard,
  encodeMapReplayPath,
  encodeMapReplayPacked,
  replayRouteMarks,
  encodeMapReplayTrack,
  toMapUrl,
  parseMapReplayTrack,
  readMapReplayTrack,
  serializeMapReplayTrack,
  steadyStoryboardBearings,
  storyboardEasing,
  storyboardMotionMs,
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

  it('freezes the camera in place when playback stops', async () => {
    const manual = createManualClock(0);
    const session = createMapSession({ document: document() });
    const moves: { immediate?: boolean; center: [number, number] }[] = [];
    const stopped: string[] = [];
    let shown: [number, number] = [-74.006, 40.7128];
    session.attachView({
      stopCamera() {
        stopped.push('stop');
      },
      applyCamera(camera, options) {
        moves.push({
          immediate: options?.immediate,
          center: [camera.center[0], camera.center[1]],
        });
        shown = options?.immediate ? [camera.center[0], camera.center[1]] : [-70, 41];
      },
      readCamera: () => ({ center: shown, zoom: 12, pitch: 0, bearing: 0 }),
    });
    const replay = createMapReplay({ clock: manual.clock, mapId: 'replay-map' });
    replay.record({
      mapId: 'replay-map',
      camera: { center: [-74.006, 40.7128], zoom: 12, pitch: 0, bearing: 0 },
      viewport: null,
      selection: null,
      layers: {},
      theme: 'light',
      hoverId: null,
    }, 0);
    replay.record({
      mapId: 'replay-map',
      camera: { center: [-122.4, 37.8], zoom: 12, pitch: 0, bearing: 0 },
      viewport: null,
      selection: null,
      layers: {},
      theme: 'light',
      hoverId: null,
    }, 1_000);
    replay.record({
      mapId: 'replay-map',
      camera: { center: [-118.2, 34.0], zoom: 12, pitch: 0, bearing: 0 },
      viewport: null,
      selection: null,
      layers: {},
      theme: 'light',
      hoverId: null,
    }, 2_000);
    const binding = bindMapSessionReplay(session, replay);
    binding.play({ followFrames: true });
    await flush();
    manual.advance(1_000);
    await flush();
    binding.stopPlayback();
    await flush();
    expect(stopped).toEqual(['stop']);
    expect(moves.at(-1)).toEqual({ immediate: true, center: [-70, 41] });
    expect(session.getState().camera.center).toEqual([-70, 41]);
    binding.unbind();
    session.dispose();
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
    expect(encoded.startsWith('wsr2.')).toBe(true);
    expect(encoded.length).toBeLessThan(serializeMapReplayTrack(replay.getTrack()).length);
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
    expect(() => decodeMapReplayPlayback('wsr2.%%%')).toThrow('Replay playback encoding is invalid');

    autoplay.stop();
    recording.unbind();
    session.dispose();
  });

  it('packs steps into a smaller binary track and still reads the json encoding', () => {
    const track = readMapReplayTrack({
      version: 1,
      mapId: 'demo',
      frames: [
        {
          at: 1000,
          camera: { center: [-74.006, 40.7128], zoom: 12, pitch: 45, bearing: -20, at: 1000 },
          viewport: { west: -75, south: 40, east: -73, north: 41 },
          selection: {
            id: 'harbor',
            kind: 'place',
            coordinates: [-74, 40.7],
            properties: { name: 'Harbor' },
          },
          layers: { places: { id: 'places', visible: false, type: 'symbol' } },
          theme: 'dark',
        },
        {
          at: 1800,
          camera: { center: [-73.9, 40.8], zoom: 13, pitch: 45, bearing: -20, at: 1800 },
          viewport: null,
          selection: null,
          layers: {},
          theme: 'dark',
        },
      ],
    });
    const encoded = encodeMapReplayTrack(track);
    const json = serializeMapReplayTrack(track);
    expect(encoded.startsWith('wsr2.')).toBe(true);
    expect(encoded.length).toBeLessThan(json.length);
    expect(decodeMapReplayPlayback(encoded)).toEqual(track);
    const legacy = `wsr1.${btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')}`;
    expect(decodeMapReplayPlayback(legacy)).toEqual(track);

    const packed = encodeMapReplayPacked(track);
    const decoded = decodeMapReplayPlayback(packed);
    expect(packed.startsWith('wsr4.')).toBe(true);
    expect(decoded.frames[0]?.selection).toEqual(track.frames[0]?.selection);
    expect(decoded.frames[0]?.layers).toEqual(track.frames[0]?.layers);
    expect(decoded.frames[0]?.camera.zoom).toBe(12);
    expect(decoded.frames[1]?.viewport).toBeNull();
    expect(decoded.frames[0]?.viewport?.west).toBeCloseTo(-75, 5);
  });

  it('reads a map:// url as the same track', () => {
    const track = readMapReplayTrack({
      version: 1,
      mapId: 'demo',
      frames: [{
        at: 0,
        camera: { center: [-74.006, 40.7128], zoom: 11, pitch: 0, bearing: 0 },
        viewport: null,
        selection: null,
        layers: {},
        theme: 'light',
      }],
    });
    const encoded = encodeMapReplayTrack(track);
    const url = toMapUrl(encoded, track.frames);
    expect(url.startsWith('map://ny.us/')).toBe(true);
    const token = url.slice('map://ny.us/'.length);
    expect(token.includes('/')).toBe(false);
    expect(() => decodeMapReplayPlayback(`map://ks.us/${token}`)).toThrow('Replay playback encoding is invalid');
    expect(decodeMapReplayPlayback(`map://us/ny/${token}`)).toEqual(decodeMapReplayPlayback(encoded));
    expect(token?.length).toBeGreaterThan(0);
    expect(url.includes('wsr')).toBe(false);
    expect(decodeMapReplayPlayback(url)).toEqual(decodeMapReplayPlayback(encoded));
    expect(decodeMapReplayPlayback(`map://replay/${encoded}`)).toEqual(decodeMapReplayPlayback(encoded));
    expect(() => decodeMapReplayPlayback(`map://832a11/${token}`)).toThrow('Replay playback encoding is invalid');
    expect(() => decodeMapReplayPlayback('map://other/wsr2.abc')).toThrow('Replay playback encoding is invalid');
  });

  it('opens every scoped map:// url it writes', () => {
    const walks: [number, number][][] = [
      [[111.5, 52.5], [111.44768, 52.47132], [111.39612, 52.45436], [111.34065, 52.44911], [111.26837, 52.46225], [111.20574, 52.45879]],
      [[-99.5, 19.5], [-99.496, 19.48544], [-99.50136, 19.46572], [-99.51, 19.45544], [-99.52606, 19.44536]],
      [[14.5, -6.5], [14.52125, -6.47389]],
      [[33.5, -13.5], [33.47844, -13.52902], [33.47323, -13.57198]],
    ];
    for (const walk of walks) {
      for (const zoom of [12, 13, 14, 15]) {
        const frames = walk.map((center, index) => ({
          at: index * 800,
          camera: { center, zoom, pitch: 0, bearing: 0 },
          viewport: null,
          selection: null,
          layers: {},
          theme: 'light',
        }));
        const track = readMapReplayTrack({ version: 1, mapId: 'walk', frames });
        const url = toMapUrl(encodeMapReplayTrack(track), track.frames);
        expect(decodeMapReplayPlayback(url).frames.length, url).toBe(walk.length);
      }
    }
  });

  it('packs a long cruise into a shorter wsr4 string', () => {
    const source = 'wsr2.CAESBGRlbW8aJAiI8bC0pjQQg-zorAgYyMz-vgIgoIMBKIBLMM9LWgVsaWdodBoMCKABELuHiwEY3u0RGgwIoAEQraydARiVpwYaDAigARDjuoIBGLz3GhoMCKABEOTnBhjmn4MBGgsIoAEQ6IkHGLrHeRoLCKABEJG6cxjcl1oaCwigARCHunQYnKlZGgsIoAEQgYpbGIS2ZhoLCKABEM-_YRjU-F8aCwigARD_xH4Y9oNOGgsIoAEQy-B5GNTjVBoLCKABEK-WehikylMaCwigARC9qEIY2Kd2GgsIoAEQ_55gGNrfZhoLCKABENXGcRiKpVcaDAigARCB8IcBGKbBOxoLCKABEKvBZRiI-VYaCwigARDrgGsYpNJbGgsIoAEQv8g5GNTRdhoMCKABEJ2RGhjUr4ABGgsIoAEQnaYmGLKqfxoMCKABEKiSBBighoMBGgsIoAEQ3eolGIz3dxoMCKABEKGSlgEYvKsmGgwIoAEQmZCeARje_xMaDAigARDZ5pABGOWdCxoLCKABEO__bhj41kkaCwigARC3nFIY4q5xGgsIoAEQtfVRGJjHcRoLCKABEIuvTxiE5nIaCwigARCfo1MY-MNwGgsIoAEQraVLGLq9cxoLCKABENusTRjmh3MaCwigARCdgV0Y_rVnGgsIoAEQkapfGJbHYRoLCKABEPeTchi6tQgaCwigARCnl1wYv7c9GgsIoAEQt7F0GKrzSRoLCKABEIPCXxiStGQaCwigARCX4kIYhJRoGgsIoAEQz-0tGPLHAhoLCN4zEISjMxjr-woaJQirARCDozMY7PsKQhgIj5zD2ggQhpH40gIYy_q-wggg0vXq5QIaKQiBjxwQwbdrGJaqGiCrBEIYCO-W794IEPC07tECGOed3MEIIL6T4OgCGiAIlgsgzw9CGAj5oOvyCBC2i8HKAhjprsW4CCDklYL4Ag';
    const track = decodeMapReplayPlayback(source);
    const replay = createMapReplay();
    replay.load(source);
    const encoded = replay.encode();
    expect(encoded.startsWith('wsr4.')).toBe(true);
    expect(encoded.length).toBeLessThan(source.length / 2);
    const decoded = decodeMapReplayPlayback(encoded);
    expect(decoded.mapId).toBe('demo');
    expect(decoded.frames).toHaveLength(track.frames.length);
    decoded.frames.forEach((frame, index) => {
      const original = track.frames[index];
      expect(frame.at).toBe(original?.at);
      expect(frame.theme).toBe(original?.theme);
      expect(frame.camera.zoom).toBeCloseTo(original?.camera.zoom ?? 0, 3);
      expect(frame.camera.pitch).toBeCloseTo(original?.camera.pitch ?? 0, 2);
      expect(frame.camera.bearing).toBeCloseTo(original?.camera.bearing ?? 0, 2);
      expect(frame.camera.center[0]).toBeCloseTo(original?.camera.center[0] ?? 0, 5);
      expect(frame.camera.center[1]).toBeCloseTo(original?.camera.center[1] ?? 0, 5);
      if (original?.viewport) {
        expect(frame.viewport?.west).toBeCloseTo(original.viewport.west, 5);
        expect(frame.viewport?.north).toBeCloseTo(original.viewport.north, 5);
      } else {
        expect(frame.viewport).toBeNull();
      }
    });
    expect(() => decodeMapReplayPlayback('wsr4.%%%')).toThrow('Replay playback encoding is invalid');
  });

  it('flies the camera between storyboard beats', async () => {
    const manual = createManualClock(0);
    const session = createMapSession({ document: document() });
    const moves: { immediate?: boolean; duration?: number }[] = [];
    session.attachView({
      applyCamera(_camera, options) {
        moves.push(options ?? {});
      },
    });
    const replay = createMapReplay({ clock: manual.clock });
    replay.record({
      mapId: 'replay-map',
      camera: { center: [-74.006, 40.7128], zoom: 12, pitch: 0, bearing: 0 },
      viewport: null,
      selection: null,
      layers: {},
      theme: 'light',
      hoverId: null,
    }, 0);
    manual.advance(900);
    replay.record({
      mapId: 'replay-map',
      camera: { center: [-122.3321, 47.6062], zoom: 11, pitch: 30, bearing: 20 },
      viewport: null,
      selection: null,
      layers: {},
      theme: 'light',
      hoverId: null,
    }, 900);
    const frames = replay.getTrack().frames;
    expect(storyboardMotionMs(frames[0], frames[1])).toBe(900);
    expect(steadyStoryboardBearings([10, 14, 6, 12, 8, 11])).toEqual([10, 10, 10, 10, 10, 10]);
    expect(steadyStoryboardBearings([90, 110, 92, 88, 91, 90])).toEqual([90, 90, 90, 90, 90, 90]);
    expect(steadyStoryboardBearings([0, 20, 22, 21, 19, 20])[1]).toBe(20);

    moves.length = 0;
    const playback = bindMapSessionReplay(session, replay);
    playback.play();
    await flush();
    manual.advance(900);
    await flush();
    expect(storyboardEasing(1, 3)).toBe('linear');
    expect(storyboardEasing(2, 3)).toBe('out');
    expect(moves.at(-1)).toMatchObject({ duration: 900, easing: 'out' });
    playback.unbind();
    session.dispose();
  });

  it('guides a flat path with a drone shot', () => {
    const frames = Array.from({ length: 9 }, (_, index) => ({
      at: index * 400,
      camera: {
        center: [-118.24, 34.05 + index * 0.08] as [number, number],
        zoom: 8.4,
        pitch: 48,
        bearing: -20,
        at: index * 400,
      },
      viewport: null,
      selection: null,
      layers: {},
      theme: 'light',
    }));
    const track = readMapReplayTrack({ version: 1, mapId: 'demo', frames });
    const shaped = droneStoryboard(track.frames);
    expect(shaped).not.toBeNull();
    const shots = shaped ?? [];
    expect(shots[0]?.camera.zoom).toBeLessThan(8.4);
    expect(shots[0]?.camera.pitch).toBeLessThan(30);
    expect(shots[4]?.camera.zoom).toBeGreaterThan(shots[0]?.camera.zoom ?? 0);
    expect(shots[4]?.camera.pitch).toBeGreaterThan(50);
    expect(shots[8]?.camera.zoom).toBeLessThan(shots[4]?.camera.zoom ?? 0);
    expect(shots[8]?.camera.pitch).toBeLessThan(30);
    expect(Math.abs(shots[4]?.camera.bearing ?? 90)).toBeLessThan(25);
    let yaw = 0;
    for (let index = 1; index < shots.length; index += 1) {
      const previous = shots[index - 1]?.camera.bearing ?? 0;
      const current = shots[index]?.camera.bearing ?? 0;
      yaw = Math.max(yaw, Math.abs(((current - previous + 540) % 360) - 180));
    }
    expect(yaw).toBeLessThanOrEqual(6);
    const jagged = track.frames.map((frame, index) => ({
      ...frame,
      camera: {
        ...frame.camera,
        center: [frame.camera.center[0] + (index === 4 ? -0.08 : 0), frame.camera.center[1]] as [number, number],
      },
    }));
    const smoothed = droneStoryboard(jagged);
    expect(Math.abs((smoothed?.[4]?.camera.center[0] ?? -118) + 118.24)).toBeLessThan(0.02);
    const zigzag = track.frames.map((frame, index) => ({
      ...frame,
      camera: {
        ...frame.camera,
        center: [frame.camera.center[0] + (index % 2 === 0 ? 0.08 : -0.08), frame.camera.center[1]] as [number, number],
      },
    }));
    const stabilized = droneStoryboard(zigzag) ?? [];
    let reversal = 0;
    let previousStep = 0;
    for (let index = 1; index < stabilized.length; index += 1) {
      const previous = stabilized[index - 1]?.camera.center ?? [0, 0];
      const current = stabilized[index]?.camera.center ?? previous;
      const step = current[0] - previous[0];
      if (index > 1 && Math.sign(step) !== Math.sign(previousStep)) {
        reversal += Math.min(Math.abs(step), Math.abs(previousStep));
      }
      previousStep = step;
    }
    expect(reversal).toBeLessThan(0.01);
    expect(droneStoryboard(track.frames.map((frame, index) => ({
      ...frame,
      camera: { ...frame.camera, zoom: frame.camera.zoom + index },
    })))).toBeNull();
  });

  it('places marks along a route and emphasizes the one being passed', () => {
    const centers = Array.from({ length: 21 }, (_, index) => [-118, 34 + index * 0.05] as [number, number]);
    const marks = replayRouteMarks(centers, 40);
    expect(marks[0]).toEqual([-118, 34]);
    expect(marks[marks.length - 1]?.[1]).toBeCloseTo(35, 5);
    expect(marks.length).toBeGreaterThan(2);
    expect(marks.length).toBeLessThan(centers.length);
    const passed = marks[1] ?? marks[0];
    expect(activeReplayMark(marks, [passed[0], passed[1] + 0.01])).toBe(1);
    expect(activeReplayMark([], [-118, 34])).toBe(-1);
  });

  it('encodes a steady camera path as a shorter h3 cell walk', () => {
    const frames = Array.from({ length: 12 }, (_, index) => ({
      at: index * 650,
      camera: {
        center: [-118.2437 - index * 0.04, 34.0522 + index * 0.06] as [number, number],
        zoom: 8.4,
        pitch: 48,
        bearing: -58.4,
        at: index * 650,
      },
      viewport: { west: -119, south: 33, east: -117, north: 35 },
      selection: null,
      layers: { places: { id: 'places', visible: true } },
      theme: 'light',
    }));
    const track = readMapReplayTrack({ version: 1, mapId: 'demo', frames });
    const path = encodeMapReplayPath(track);
    const snapshot = encodeMapReplayTrack(track);
    expect(path?.startsWith('wsr3.')).toBe(true);
    expect(path!.length).toBeLessThan(snapshot.length);
    const decoded = decodeMapReplayPlayback(path!);
    expect(decoded.mapId).toBe('demo');
    expect(decoded.frames.length).toBeGreaterThan(1);
    expect(decoded.frames[0].camera.zoom).toBeCloseTo(8.4, 2);
    expect(decoded.frames[0].camera.pitch).toBeCloseTo(48, 1);
    expect(decoded.frames[0].camera.bearing).toBeCloseTo(-58.4, 1);
    expect(decoded.frames[0].layers).toEqual({ places: { id: 'places', visible: true } });
    expect(decoded.frames[0].viewport).toBeNull();
    const lats = decoded.frames.map((frame) => frame.camera.center[1]);
    expect(lats[lats.length - 1]).toBeGreaterThan(lats[0]);
    expect(decoded.frames[decoded.frames.length - 1].at).toBeGreaterThan(6000);
    const gaps = decoded.frames.slice(1).map((frame, index) => frame.at - decoded.frames[index].at);
    const opening = gaps[0] ?? 0;
    const cruise = gaps[Math.floor(gaps.length / 2)] ?? 0;
    const arrival = gaps[gaps.length - 1] ?? 0;
    expect(opening).toBeGreaterThan(cruise);
    expect(arrival).toBeGreaterThan(cruise);
    expect(decoded.ease).toBe('smooth');
    expect(storyboardEasing(1, 9, 'linear')).toBe('linear');
    expect(storyboardEasing(1, 9, 'in')).toBe('in');
    expect(storyboardEasing(8, 9, 'out')).toBe('out');
    const linear = decodeMapReplayPlayback(encodeMapReplayPath({ ...track, ease: 'linear' })!);
    const linearGaps = linear.frames.slice(1).map((frame, index) => frame.at - linear.frames[index].at);
    const linearSpread = Math.max(...linearGaps) - Math.min(...linearGaps);
    expect(linear.ease).toBe('linear');
    expect(linearSpread).toBeLessThan(Math.max(...gaps) - Math.min(...gaps));
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(50);
    const replay = createMapReplay();
    replay.load(path!);
    expect(replay.encode().startsWith('wsr3.')).toBe(true);
    expect(replay.encode().length).toBeLessThan(snapshot.length);
    expect(replay.getTrack().frames.map((frame) => frame.camera.center)).toEqual(
      decoded.frames.map((frame) => frame.camera.center),
    );
    expect(encodeMapReplayPath({
      ...track,
      frames: track.frames.map((frame, index) => ({
        ...frame,
        camera: { ...frame.camera, zoom: frame.camera.zoom + index },
      })),
    })).toBeNull();
    expect(() => decodeMapReplayPlayback('wsr3.%%%')).toThrow('Replay playback encoding is invalid');
  });
});
