import { describe, expect, it, vi } from 'vitest';
import {
  bindMapMoveendUrlSync,
  buildHashFromGeohash,
  buildHashFromState,
  clampMapZoom,
  parseGeohashUrlHash,
  sanitizeMapHashFlatView,
} from '../../../../components/elements/map/map-url-sync';

describe('map url sync helpers', () => {
  it('clampMapZoom respects min and max navigation limits', () => {
    expect(clampMapZoom(2, { minZoom: 4, maxZoom: 16 })).toBe(4)
    expect(clampMapZoom(20, { minZoom: 4, maxZoom: 16 })).toBe(16)
    expect(clampMapZoom(9.25, { minZoom: 4, maxZoom: 16 })).toBe(9.25)
  })

  it('sanitizeMapHashFlatView strips pitch and bearing', () => {
    window.location.hash = '#map=5/40/-90/30/45';
    sanitizeMapHashFlatView({ terrainEnabled: false });
    expect(window.location.hash).toBe('#map=5/40/-90');
  });

  it('keeps pitch and bearing in #map= hashes when they are 0', () => {
    expect(
      buildHashFromState({
        zoom: 5,
        lat: 40,
        lng: -90,
        pitch: 0,
        bearing: 0,
      }),
    ).toBe('#map=5/40/-90/0/0');
  });

  it('bindMapMoveendUrlSync updates hash on moveend', () => {
    vi.useFakeTimers();
    const map = {
      handlers: {} as Record<string, () => void>,
      on(event: string, handler: () => void) {
        this.handlers[event] = handler;
      },
      off(event: string) {
        delete this.handlers[event];
      },
      getCenter: () => ({ lat: 40, lng: -90 }),
      getZoom: () => 5,
      getPitch: () => 0,
      getBearing: () => 0,
    };
    const handle = bindMapMoveendUrlSync(map);
    map.handlers.moveend();
    vi.advanceTimersByTime(300);
    expect(window.location.hash).toBe('#map=5/40/-90/0/0');
    handle.unbind();
    vi.useRealTimers();
  });

  it('parses and builds geohash URL hashes', () => {
    const parsed = parseGeohashUrlHash('#geohash=dr5regw3p9/5/10/20');
    expect(parsed?.geohash).toBe('dr5regw3p9');
    expect(parsed?.zoom).toBe(5);
    expect(parsed?.pitch).toBe(10);
    expect(parsed?.bearing).toBe(20);
    expect(buildHashFromGeohash('dr5regw3p9', {
      zoom: 5,
      pitch: 10,
      bearing: 20,
    })).toBe('#geohash=dr5regw3p9/5/10/20');
    expect(buildHashFromGeohash('dr5regw3p9', {
      zoom: 5,
      pitch: 0,
      bearing: 0,
    })).toBe('#geohash=dr5regw3p9/5/0/0');
  });
});
