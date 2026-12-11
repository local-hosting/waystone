import { describe, expect, it } from 'vitest';
import { createMapReplay, decodeMapReplayPlayback, encodeMapReplayPath, encodeMapReplayTrack } from '../../utils/replay';
import { US_ROUTES, usRouteTrack, type UsRoute } from './us-route-fixtures';

describe('united states route paths', () => {
  it.each(US_ROUTES)('$name encodes as a shorter h3 walk', (route: UsRoute) => {
    const track = usRouteTrack(route);
    const path = encodeMapReplayPath(track);
    const snapshot = encodeMapReplayTrack(track);
    expect(path?.startsWith('wsr3.')).toBe(true);
    expect(path!.length).toBeLessThan(snapshot.length);

    const decoded = decodeMapReplayPlayback(path!);
    const start = decoded.frames[0]?.camera.center;
    const end = decoded.frames[decoded.frames.length - 1]?.camera.center;
    expect(start).toBeDefined();
    expect(end).toBeDefined();
    expect(degreesBetween(start!, route.from)).toBeLessThan(0.2);
    expect(degreesBetween(end!, route.to)).toBeLessThan(0.2);
    expect(Math.sign(end![0] - start![0])).toBe(Math.sign(route.to[0] - route.from[0]));
    expect(Math.sign(end![1] - start![1])).toBe(Math.sign(route.to[1] - route.from[1]));
    expect(decoded.frames[0]?.camera.zoom).toBeCloseTo(8.4, 2);
    expect(decoded.frames[0]?.camera.pitch).toBeCloseTo(48, 1);

    const replay = createMapReplay();
    replay.load(path!);
    const roundTrip = decodeMapReplayPlayback(replay.encode());
    expect(roundTrip.frames.map((frame) => frame.camera.center)).toEqual(
      decoded.frames.map((frame) => frame.camera.center),
    );
  });
});

function degreesBetween(center: readonly [number, number], city: readonly [number, number]): number {
  return Math.hypot(center[0] - city[0], center[1] - city[1]);
}
