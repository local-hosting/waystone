import { describe, expect, it } from 'vitest';
import {
  createMapReplay,
  decodeMapReplayPlayback,
  droneStoryboard,
  encodeMapReplayPath,
  encodeMapReplayTrack,
  trackAlongLine,
} from '../../utils/replay';
import { STREET_DIP_ROUTE, streetDipTrack, US_ROUTES, usRouteTrack, type UsRoute } from './us-route-fixtures';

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

  it(`plays ${STREET_DIP_ROUTE} down to the street and back out`, () => {
  const track = streetDipTrack();
  const zooms = track.frames.map((frame) => frame.camera.zoom);
  const pitches = track.frames.map((frame) => frame.camera.pitch);
  expect(zooms[0]).toBeLessThan(13);
  expect(pitches[0]).toBeLessThan(30);
  expect(Math.max(...zooms)).toBeGreaterThan(17);
  expect(Math.max(...pitches)).toBeGreaterThan(70);
  expect(zooms[zooms.length - 1]).toBeLessThan(13);
  expect(pitches[pitches.length - 1]).toBeLessThan(30);
  const street = track.frames.filter((frame) => frame.camera.zoom > 17);
  const enter = street[0]?.camera.center;
  const leave = street[street.length - 1]?.camera.center;
  expect(street.length).toBeGreaterThan(8);
  expect(enter).toBeDefined();
  expect(leave).toBeDefined();
  expect(Math.hypot((leave?.[0] ?? 0) - (enter?.[0] ?? 0), (leave?.[1] ?? 0) - (enter?.[1] ?? 0))).toBeGreaterThan(0.003);
  expect(encodeMapReplayPath(track)).toBeNull();
  expect(droneStoryboard(track.frames)).toBeNull();
  });

  it('builds a replay that stays on a bent road', () => {
    const road: [number, number][] = [
      [-122.4, 37.8],
      [-122.4, 37.9],
      [-122.2, 37.9],
    ];
    const track = trackAlongLine(road, { mapId: 'demo', spacingMeters: 1000 });
    const centers = track.frames.map((frame) => frame.camera.center);
    const mid = centers[Math.floor(centers.length / 2)];
    expect(centers[0]).toEqual([-122.4, 37.8]);
    expect(centers[centers.length - 1]).toEqual([-122.2, 37.9]);
    expect(mid?.[1]).toBeGreaterThan(37.88);
    expect(mid?.[0]).toBeLessThan(-122.25);
    expect(track.frames[0]?.camera.zoom).toBeCloseTo(8.4, 2);
  });
});

function degreesBetween(center: readonly [number, number], city: readonly [number, number]): number {
  return Math.hypot(center[0] - city[0], center[1] - city[1]);
}
