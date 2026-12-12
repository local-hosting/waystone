import { describe, expect, it } from 'vitest';
import { trackAlongLine } from '../../../utils/replay/track';
import { CYCLING, DRIVING, WALKING, travelerFor } from '../../../utils/logistics/traveler';

describe('travelers', () => {
  it('moves a person at walking, cycling, and driving speeds', () => {
    const kilometer = 1000;
    expect(WALKING.durationMs(kilometer)).toBeCloseTo(720_000, 0);
    expect(CYCLING.durationMs(kilometer)).toBeCloseTo(240_000, 0);
    expect(DRIVING.durationMs(kilometer)).toBeCloseTo(40_000, 0);
    expect(WALKING.marker).toBe('●');
    expect(CYCLING.marker).toBe('◆');
    expect(DRIVING.marker).toBe('▲');
  });

  it('places the marker by distance covered, and stops at the end of the path', () => {
    expect(WALKING.progress(1000, WALKING.durationMs(500))).toBeCloseTo(0.5, 5);
    expect(DRIVING.progress(1000, DRIVING.durationMs(5000))).toBe(1);
    expect(travelerFor('hoverboard')).toBe(DRIVING);
  });

  it('clocks a replay from the traveler speed instead of a fixed step', () => {
    const north = [
      [-97.7431, 30.2672],
      [-97.7431, 30.2762],
    ] as [number, number][];
    const track = trackAlongLine(north, { traveler: WALKING, spacingMeters: 200 });
    const last = track.frames[track.frames.length - 1];
    const distance = WALKING.distanceMeters(last?.at ?? 0);
    expect(distance).toBeGreaterThan(900);
    expect(distance).toBeLessThan(1100);
    expect(WALKING.progress(distance, last?.at ?? 0)).toBeCloseTo(1, 2);
  });
});