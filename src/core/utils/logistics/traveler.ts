/**
 * A person moving through space.
 * Speed is the sustained average used for reach estimates:
 * walking 5 km/h, cycling 15 km/h, driving 90 km/h.
 */

export type TravelerMode = 'walking' | 'cycling' | 'driving';

export type Traveler = {
  mode: TravelerMode;
  /** Glyph drawn at the person. The route rotates it along the path. */
  marker: string;
  kilometersPerHour: number;
  metersPerSecond: number;
  /** Time to cover a distance at this speed. */
  durationMs: (distanceMeters: number) => number;
  /** Distance covered after an elapsed time. */
  distanceMeters: (elapsedMs: number) => number;
  /**
   * Fraction of a path the person has covered.
   * 1 once elapsed time would carry them past the end.
   */
  progress: (pathMeters: number, elapsedMs: number) => number;
};

const SPEED_KMH: Record<TravelerMode, number> = {
  walking: 5,
  cycling: 15,
  driving: 90,
};

const MARKER: Record<TravelerMode, string> = {
  walking: '●',
  cycling: '◆',
  driving: '▲',
};

function createTraveler(mode: TravelerMode): Traveler {
  const kilometersPerHour = SPEED_KMH[mode];
  const metersPerSecond = (kilometersPerHour * 1000) / 3600;
  return {
    mode,
    marker: MARKER[mode],
    kilometersPerHour,
    metersPerSecond,
    durationMs(distanceMeters: number): number {
      if (!(distanceMeters > 0)) return 0;
      return (distanceMeters / metersPerSecond) * 1000;
    },
    distanceMeters(elapsedMs: number): number {
      if (!(elapsedMs > 0)) return 0;
      return metersPerSecond * (elapsedMs / 1000);
    },
    progress(pathMeters: number, elapsedMs: number): number {
      if (!(pathMeters > 0)) return 1;
      return Math.min(1, this.distanceMeters(elapsedMs) / pathMeters);
    },
  };
}

export const WALKING: Traveler = createTraveler('walking');
export const CYCLING: Traveler = createTraveler('cycling');
export const DRIVING: Traveler = createTraveler('driving');

const TRAVELERS: Record<TravelerMode, Traveler> = {
  walking: WALKING,
  cycling: CYCLING,
  driving: DRIVING,
};

export function isTravelerMode(value: string): value is TravelerMode {
  return value === 'walking' || value === 'cycling' || value === 'driving';
}

/** Unknown modes use driving, matching reach estimates. */
export function travelerFor(mode: string): Traveler {
  return isTravelerMode(mode) ? TRAVELERS[mode] : DRIVING;
}
