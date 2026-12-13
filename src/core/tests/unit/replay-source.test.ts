import { describe, expect, it } from 'vitest';
import {
  createMapReplay,
  decodeMapReplayPlayback,
  readMapReplaySource,
  trackAlongLine,
} from '../../utils/replay';
import { WALKING } from '../../utils/logistics/traveler';

const north: [number, number][] = [
  [-73.99, 40.7],
  [-73.99, 40.75],
  [-73.99, 40.8],
];

function centers(track: { frames: { camera: { center: [number, number] } }[] }): [number, number][] {
  return track.frames.map((frame) => frame.camera.center);
}

describe('replay route and marker sources', () => {
  it('keeps trackAlongLine as the single route line case', () => {
    const line = trackAlongLine(north, { spacingMeters: 1000, stepMs: 100 });
    const source = readMapReplaySource(north, { spacingMeters: 1000, stepMs: 100 });
    expect(source).toEqual(line);
    expect(line.frames[0]?.at).toBe(0);
    expect(line.frames[1]?.at).toBe(100);
    expect(line.frames.map((frame) => frame.at)).toEqual([...line.frames.map((frame) => frame.at)].sort((a, b) => a - b));
  });

  it('follows a GeoJSON LineString the same way as its positions', () => {
    const geometry = { type: 'LineString', coordinates: north };
    const feature = { type: 'Feature', geometry, properties: { name: 'Broadway' } };
    const expected = trackAlongLine(north, { spacingMeters: 1000 });
    expect(readMapReplaySource(geometry, { spacingMeters: 1000 })).toEqual(expected);
    expect(readMapReplaySource(feature, { spacingMeters: 1000 })).toEqual(expected);
    expect(decodeMapReplayPlayback(JSON.stringify(feature), { spacingMeters: 1000 })).toEqual(expected);
  });

  it('visits markers in order and pauses at each one', () => {
    const track = readMapReplaySource(
      [
        { lng: -73.99, lat: 40.7 },
        { lon: -73.98, lat: 40.72, at: 5000 },
        { longitude: -73.97, latitude: 40.74, zoom: 15, pitch: 60 },
      ],
      { mapId: 'tour', stopMs: 2000 },
    );
    expect(track.mapId).toBe('tour');
    expect(centers(track)).toEqual([
      [-73.99, 40.7],
      [-73.98, 40.72],
      [-73.97, 40.74],
    ]);
    expect(track.frames.map((frame) => frame.at)).toEqual([0, 5000, 7000]);
    expect(track.frames[2]?.camera.zoom).toBe(15);
    expect(track.frames[2]?.camera.pitch).toBe(60);
    expect(track.frames[0]?.camera.zoom).toBeCloseTo(8.4, 2);
  });

  it('reads GeoJSON points, trail waypoints, and camera stops', () => {
    const collection = {
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', geometry: { type: 'Point', coordinates: [-73.99, 40.7] }, properties: { at: 250, zoom: 12 } },
        { type: 'Feature', geometry: null, properties: {} },
        { type: 'Feature', geometry: { type: 'MultiPoint', coordinates: [[-73.98, 40.71]] }, properties: null },
      ],
    };
    const trail = [
      { position: [-73.99, 40.7], at: 250, view: { zoom: 12 } },
      { position: [-73.98, 40.71] },
    ];
    const cameras = [{ center: [-73.99, 40.7], at: 250, zoom: 12, bearing: 90 }, { center: [-73.98, 40.71] }];
    expect(readMapReplaySource(trail)).toEqual(readMapReplaySource(collection));
    expect(readMapReplaySource(cameras).frames.map((frame) => frame.at)).toEqual([250, 1850]);
    expect(readMapReplaySource(cameras).frames[0]?.camera.bearing).toBe(90);
  });

  it('joins MultiLineString parts into one trip with a pause between parts', () => {
    const track = readMapReplaySource(
      { type: 'MultiLineString', coordinates: [north.slice(0, 2), north.slice(1)] },
      { spacingMeters: 100_000, stepMs: 100, stopMs: 900 },
    );
    expect(centers(track)).toEqual([north[0], north[1], north[1], north[2]]);
    expect(track.frames.map((frame) => frame.at)).toEqual([0, 100, 1000, 1100]);
  });

  it('times route samples by a traveler ground speed', () => {
    const track = readMapReplaySource({ type: 'LineString', coordinates: north }, { spacingMeters: 500, traveler: WALKING });
    const last = track.frames[track.frames.length - 1];
    expect(WALKING.distanceMeters(last?.at ?? 0)).toBeGreaterThan(10_000);
  });

  it('still decodes recorded tracks and rejects sources without positions', () => {
    const track = trackAlongLine(north, { mapId: 'demo' });
    expect(decodeMapReplayPlayback(track)).toEqual(track);
    expect(decodeMapReplayPlayback(JSON.stringify(track))).toEqual(track);
    expect(() => readMapReplaySource([])).toThrow('Replay source has no positions');
    expect(() => readMapReplaySource({ label: 'nowhere' } as never)).toThrow('Replay source must be a route or marker');
    expect(() => readMapReplaySource([{ lng: 200, lat: 0 }])).toThrow('out of range');
  });

  it('loads a marker list through the replay control', () => {
    const replay = createMapReplay({ mapId: 'tour' });
    replay.load([{ lng: -73.99, lat: 40.7 }, { lng: -73.98, lat: 40.72 }]);
    const loaded = replay.getTrack();
    expect(loaded.mapId).toBe('tour');
    expect(loaded.frames).toHaveLength(2);
  });
});
